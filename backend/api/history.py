"""Watch history API.

Tracks watch history and continue-watching state server-side in the baka-cli config.
"""
import sys
import time
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import os
BAKA_CLI_PATH = os.environ.get("BAKA_CLI_PATH", "/home/bighy/baka-cli")
if str(BAKA_CLI_PATH) not in sys.path:
    sys.path.insert(0, str(BAKA_CLI_PATH))

from baka_cli import config
from baka_cli.cli import ep_num as _ep_num

router = APIRouter(tags=["history"])

HISTORY_KEY = "web_history"


def _cfg():
    return config.load()


class WatchEntry(BaseModel):
    provider: str
    aid: str
    title: str
    episode_label: str
    episode_number: Optional[float] = None
    cover: Optional[str] = None
    updated_at: float


class HistoryItem(BaseModel):
    provider: str
    aid: str
    title: str
    episode_label: str
    episode_number: Optional[float] = None
    cover: Optional[str] = None
    updated_at: float


@router.get("/history", response_model=List[HistoryItem])
async def list_history():
    cfg = _cfg()
    history = cfg.get(HISTORY_KEY, [])
    # Sort newest first
    return sorted(history, key=lambda h: h.get("updated_at", 0), reverse=True)


@router.post("/history")
async def add_history(entry: WatchEntry):
    cfg = _cfg()
    history = cfg.get(HISTORY_KEY, [])
    now = time.time()
    # Remove existing entry for same provider/aid/episode
    history = [
        h
        for h in history
        if not (h.get("provider") == entry.provider and h.get("aid") == entry.aid and h.get("episode_label") == entry.episode_label)
    ]
    history.append(
        {
            "provider": entry.provider,
            "aid": entry.aid,
            "title": entry.title,
            "episode_label": entry.episode_label,
            "episode_number": entry.episode_number,
            "cover": entry.cover,
            "updated_at": now,
        }
    )
    # Keep last 200
    history = history[-200:]
    cfg[HISTORY_KEY] = history
    config.save(cfg)
    return {"status": "ok"}


@router.delete("/history/{provider}/{aid:path}")
async def clear_history(provider: str, aid: str):
    cfg = _cfg()
    history = cfg.get(HISTORY_KEY, [])
    history = [h for h in history if not (h.get("provider") == provider and h.get("aid") == aid)]
    cfg[HISTORY_KEY] = history
    config.save(cfg)
    return {"status": "ok"}


@router.get("/continue-watching", response_model=List[HistoryItem])
async def continue_watching():
    """Alias of history - the frontend treats the most recent as continue-watching."""
    return await list_history()
