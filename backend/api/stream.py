"""Stream API routes - resolve streaming URLs and subtitles.

Reuses baka_cli.providers stream() and baka_cli.cli.ep_num.
"""
import sys
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional

REPO_ROOT = Path(__file__).resolve().parents[3]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from baka_cli.providers import PROVIDERS
from baka_cli.cli import ep_num as _ep_num

router = APIRouter(tags=["stream"])


class StreamResponse(BaseModel):
    url: str
    headers: dict = {}
    subtitle: Optional[str] = None
    provider: str
    quality: int
    dub: bool


@router.get("/stream/{provider}/{aid:path}", response_model=StreamResponse)
async def get_stream(
    provider: str,
    aid: str,
    ep_id: str,
    quality: int = Query(720, ge=144, le=2160),
    dub: bool = Query(False),
):
    if provider not in PROVIDERS:
        raise HTTPException(status_code=404, detail="Unknown provider")

    try:
        prov = PROVIDERS[provider]()
        url, headers, sub = prov.stream(aid, ep_id, quality, dub)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to resolve stream: {e}")

    return StreamResponse(
        url=url,
        headers=headers or {},
        subtitle=sub,
        provider=provider,
        quality=quality,
        dub=dub,
    )


@router.get("/stream/qualities")
async def available_qualities():
    return [360, 480, 720, 1080]
