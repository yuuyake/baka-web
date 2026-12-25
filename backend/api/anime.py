"""Anime API routes - search, details, episodes.

Reuses baka_cli.providers and baka_cli.meta directly.
"""
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

import os
BAKA_CLI_PATH = os.environ.get("BAKA_CLI_PATH", "/home/bighy/baka-cli")
if str(BAKA_CLI_PATH) not in sys.path:
    sys.path.insert(0, str(BAKA_CLI_PATH))

from baka_cli.providers import PROVIDERS, DEFAULT
from baka_cli import meta
from baka_cli.cli import ep_num as _ep_num

router = APIRouter(tags=["anime"])

# Simple in-memory cache for AniList lookups (title -> info).
# Prevents repeated slow GraphQL calls for the same anime.
_ANILIST_CACHE: dict[str, Optional[dict]] = {}
_CACHE_TTL: dict[str, float] = {}
CACHE_TTL_SECONDS = 300  # 5 minutes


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


class SearchResult(BaseModel):
    provider: str
    title: str
    aid: str
    year: Optional[str] = None
    episodes: Optional[str] = None
    cover: Optional[str] = None
    score: Optional[float] = None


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
    enrich: bool = Query(True, description="Fetch AniList covers/scores (slower)"),
    limit: int = Query(20, description="Max results to return"),
):
    results = []
    errors = []

    def _search(name):
        try:
            found = PROVIDERS[name]().search(q)
            return name, found, None
        except (Exception, SystemExit) as e:  # providers call sys.exit on hard failure
            return name, [], str(e)

    if all_providers:
        names = [n for n, c in PROVIDERS.items() if getattr(c, "in_all", False)]
        with ThreadPoolExecutor(max_workers=len(names) or 1) as pool:
            outcomes = list(pool.map(_search, names))
    else:
        names = [provider or DEFAULT] + [n for n in PROVIDERS if n != (provider or DEFAULT)]
        outcomes = [_search(n) for n in names]

    # Build a list of (provider, clean_title, aid, year, eps) to enrich.
    enrich_items = []
    for name, found, err in outcomes:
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
            enrich_items.append((name, clean_title or title, aid, year, eps))
        if not all_providers:
            break

    if not enrich_items:
        raise HTTPException(status_code=404, detail="No results found")

    # Limit results
    enrich_items = enrich_items[:limit]

    if not enrich:
        # Return immediately without AniList enrichment - fast!
        for name, clean_title, aid, year, eps in enrich_items:
            results.append(
                SearchResult(
                    provider=name,
                    title=clean_title,
                    aid=aid,
                    year=str(year) if year else None,
                    episodes=eps,
                    cover=None,
                    score=None,
                )
            )
        return results

    # Enrich with AniList metadata concurrently (covers, scores).
    # Short timeout per request to avoid hanging.
    def _enrich(item):
        name, clean_title, aid, year, eps = item
        info = _fetch_meta_cached(clean_title)
        return SearchResult(
            provider=name,
            title=clean_title,
            aid=aid,
            year=str(year) if year else None,
            episodes=eps,
            cover=(info or {}).get("cover") if info else None,
            score=(info or {}).get("score") if info else None,
        )

    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = [pool.submit(_enrich, item) for item in enrich_items]
        for future in as_completed(futures, timeout=15):
            try:
                results.append(future.result())
            except Exception:
                pass

    return results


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
