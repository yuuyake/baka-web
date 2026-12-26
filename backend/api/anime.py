"""Anime API routes - search, details, episodes.

Reuses baka_cli.providers and baka_cli.meta directly.
"""
import sys
import time
import requests
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeoutError
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

REPO_ROOT = Path(__file__).resolve().parents[3]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from baka_cli.providers import PROVIDERS
from baka_cli import meta
from baka_cli.cli import ep_num as _ep_num

router = APIRouter(tags=["anime"])

# Simple in-memory cache for AniList lookups (title -> info).
_ANILIST_CACHE: dict[str, Optional[dict]] = {}
_CACHE_TTL: dict[str, float] = {}
CACHE_TTL_SECONDS = 300

ANILIST_API = "https://graphql.anilist.co"

ANILIST_POPULAR_QUERY = """
query ($perPage: Int) {
  Page(perPage: $perPage, sort: POPULARITY_DESC) {
    media(type: ANIME) {
      id
      title { romaji english }
      coverImage { large }
      averageScore
      genres
      episodes
      status
    }
  }
}
"""


def _fetch_meta_cached(title: str) -> Optional[dict]:
    """Fetch AniList metadata with a short in-memory cache."""
    now = time.time()
    if title in _ANILIST_CACHE and now - _CACHE_TTL.get(title, 0) < CACHE_TTL_SECONDS:
        return _ANILIST_CACHE[title]
    try:
        info = meta.fetch(title)
    except Exception:
        info = None
    _ANILIST_CACHE[title] = info
    _CACHE_TTL[title] = now
    return info


def _fetch_anilist_popular(limit: int = 12) -> list[dict]:
    """Fetch popular anime directly from AniList GraphQL (fast, no provider scraping)."""
    try:
        r = requests.post(
            ANILIST_API,
            json={"query": ANILIST_POPULAR_QUERY, "variables": {"perPage": limit}},
            timeout=10,
        )
        r.raise_for_status()
        data = r.json()
        return data["data"]["Page"]["media"] or []
    except Exception:
        return []


class SearchResult(BaseModel):
    provider: str
    title: str
    aid: str
    year: Optional[str] = None
    episodes: Optional[str] = None
    cover: Optional[str] = None
    score: Optional[float] = None
    anilist_id: Optional[int] = None


class AnimeDetail(BaseModel):
    title: str
    romaji: Optional[str] = None
    english: Optional[str] = None
    synopsis: Optional[str] = None
    genres: List[str] = []
    score: Optional[float] = None
    studio: Optional[str] = None
    year: Optional[int] = None
    status: Optional[str] = None
    format: Optional[str] = None
    episodes: Optional[int] = None
    duration: Optional[int] = None
    cover: Optional[str] = None
    url: Optional[str] = None
    id: Optional[int] = None


class Episode(BaseModel):
    label: str
    ep_id: str
    number: Optional[float] = None


@router.get("/providers", response_model=List[str])
async def list_providers():
    return list(PROVIDERS.keys())


@router.get("/search", response_model=List[SearchResult])
async def search_anime(
    q: str = Query(..., min_length=1),
    provider: Optional[str] = Query(None),
    all_providers: bool = Query(False, alias="all"),
    limit: int = Query(20, description="Max results to return"),
):
    """Search anime. Returns provider results immediately without AniList enrichment for speed."""
    results = []
    errors = []

    def _search(name):
        try:
            found = PROVIDERS[name]().search(q)
            return name, found, None
        except (Exception, SystemExit) as e:
            return name, [], str(e)

    if all_providers:
        names = [n for n, c in PROVIDERS.items() if getattr(c, "in_all", False)]
    else:
        default = provider or "hianime"
        names = [default] + [n for n in PROVIDERS if n != default]

    with ThreadPoolExecutor(max_workers=len(names) or 1) as pool:
        futures = {pool.submit(_search, n): n for n in names}
        for future in futures:
            try:
                name, found, err = future.result(timeout=10)
            except FutureTimeoutError:
                name = futures[future]
                found, err = [], "timeout"
            except Exception as e:
                name = futures[future]
                found, err = [], str(e)

            if err:
                errors.append((name, err))
                continue
            if not found:
                errors.append((name, "no results"))
                continue
            for title, aid in found:
                year = None
                eps = None
                clean_title = title
                if "(" in title and ")" in title:
                    try:
                        inner = title[title.index("(") + 1 : title.index(")")]
                        parts = [p.strip() for p in inner.split(",")]
                        if parts and parts[0].isdigit():
                            year = int(parts[0])
                        for p in parts:
                            if "eps" in p:
                                eps = p.replace("eps", "").strip()
                        clean_title = title[: title.index("(")].strip()
                    except Exception:
                        pass
                results.append(
                    SearchResult(
                        provider=name,
                        title=clean_title or title,
                        aid=aid,
                        year=str(year) if year else None,
                        episodes=eps,
                        cover=None,
                        score=None,
                    )
                )
            if not all_providers:
                break

    if not results:
        raise HTTPException(status_code=404, detail="No results found")

    return results[:limit]


@router.get("/home", response_model=List[SearchResult])
async def home_anime(limit: int = Query(12, ge=1, le=50)):
    """Home page: popular anime from AniList with provider IDs resolved."""
    anilist_media = _fetch_anilist_popular(limit)
    if not anilist_media:
        raise HTTPException(status_code=404, detail="No home data")

    results = []

    def _enrich(item):
        aid_anilist = item.get("id")
        title_obj = item.get("title") or {}
        title = title_obj.get("english") or title_obj.get("romaji") or str(aid_anilist)
        cover = (item.get("coverImage") or {}).get("large")
        score = item.get("averageScore")
        if score is not None:
            score = score / 10  # AniList is 0-100, convert to 0-10

        # Try to find a provider ID for this title so the detail page works directly
        provider = "hianime"
        prov_aid = None
        try:
            prov = PROVIDERS[provider]()
            found = prov.search(title)
            if found:
                prov_aid = found[0][1]
        except Exception:
            pass

        if not prov_aid:
            return None  # skip if we can't resolve a playable ID

        return SearchResult(
            provider=provider,
            title=title,
            aid=prov_aid,
            year=None,
            episodes=item.get("episodes"),
            cover=cover,
            score=score,
            anilist_id=aid_anilist,
        )

    with ThreadPoolExecutor(max_workers=8) as pool:
        outcomes = list(pool.map(_enrich, anilist_media))

    results = [r for r in outcomes if r is not None]
    return results[:limit]


@router.get("/anime/{provider}/{aid:path}", response_model=AnimeDetail)
async def anime_detail(
    provider: str,
    aid: str,
    title: Optional[str] = Query(None, description="Anime title for AniList metadata lookup"),
):
    if provider not in PROVIDERS:
        raise HTTPException(status_code=404, detail="Unknown provider")

    lookup = title or aid
    info = _fetch_meta_cached(lookup)

    if info:
        return AnimeDetail(
            title=info.get("title", aid),
            romaji=info.get("romaji"),
            english=info.get("english") or info.get("title"),
            synopsis=info.get("synopsis"),
            genres=info.get("genres") or [],
            score=info.get("score"),
            studio=info.get("studio"),
            year=info.get("year"),
            status=info.get("status"),
            format=info.get("format"),
            episodes=info.get("episodes"),
            duration=info.get("duration"),
            cover=info.get("cover"),
            url=info.get("url"),
            id=info.get("id"),
        )

    return AnimeDetail(title=aid)


@router.get("/episodes/{provider}/{aid:path}", response_model=List[Episode])
async def anime_episodes(provider: str, aid: str):
    if provider not in PROVIDERS:
        raise HTTPException(status_code=404, detail="Unknown provider")
    try:
        prov = PROVIDERS[provider]()
        eps = prov.episodes(aid)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to load episodes: {e}")

    out = []
    for label, ep_id in eps:
        out.append(Episode(label=label, ep_id=ep_id, number=_ep_num(label)))
    return out
