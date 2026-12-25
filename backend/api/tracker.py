"""Tracker API routes - AniList, MyAnimeList, Kitsu sync and status.

Reuses baka_cli.sync directly. Credentials stay server-side.
"""
import sys
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import os
BAKA_CLI_PATH = os.environ.get("BAKA_CLI_PATH", "/home/bighy/baka-cli")
if str(BAKA_CLI_PATH) not in sys.path:
    sys.path.insert(0, str(BAKA_CLI_PATH))

from baka_cli.sync import TRACKERS, login as sync_login, logout as sync_logout
from baka_cli.sync import Syncer
from baka_cli import config

router = APIRouter(tags=["tracker"])


class TrackerStatus(BaseModel):
    name: str
    logged_in: bool
    user: Optional[str] = None


class LoginRequest(BaseModel):
    tracker: str
    token: Optional[str] = None


class ProgressEntry(BaseModel):
    tracker: str
    anime_id: str
    title: str
    progress: int
    total: Optional[int] = None


@router.get("/trackers", response_model=List[TrackerStatus])
async def list_trackers():
    cfg = config.load()
    out = []
    for name, cls in TRACKERS.items():
        logged_in = name in cfg.get("auth", {})
        user = None
        if logged_in:
            try:
                user = cls(cfg).whoami()
            except Exception:
                user = None
        out.append(TrackerStatus(name=name, logged_in=logged_in, user=user))
    return out


@router.post("/trackers/login")
async def login_tracker(body: LoginRequest):
    name = body.tracker
    if name not in TRACKERS:
        raise HTTPException(status_code=404, detail="Unknown tracker")
    try:
        # For AniList, allow passing a token directly to skip the interactive prompt.
        if name == "anilist" and body.token:
            import os
            os.environ["BAKA_TOKEN"] = body.token
        sync_login(name)
    except SystemExit:
        raise HTTPException(status_code=400, detail="Login cancelled")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Login failed: {e}")
    return {"status": "ok", "tracker": name}


@router.post("/trackers/logout/{tracker}")
async def logout_tracker(tracker: str):
    if tracker not in TRACKERS:
        raise HTTPException(status_code=404, detail="Unknown tracker")
    try:
        sync_logout(tracker)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Logout failed: {e}")
    return {"status": "ok", "tracker": tracker}


@router.get("/trackers/status")
async def tracker_status():
    # Reuse the CLI status logic but return structured data.
    cfg = config.load()
    out = []
    for name, cls in TRACKERS.items():
        if name not in cfg.get("auth", {}):
            out.append({"tracker": name, "status": "not logged in"})
            continue
        try:
            user = cls(cfg).whoami()
            out.append({"tracker": name, "status": f"logged in as {user}"})
        except Exception as e:
            out.append({"tracker": name, "status": f"error: {e}"})
    return out


@router.get("/trackers/progress/{provider}/{aid:path}", response_model=List[ProgressEntry])
async def get_progress(provider: str, aid: str):
    """Read current progress from all logged-in trackers for this anime."""
    cfg = config.load()
    auth = cfg.get("auth", {})
    trackers = [cls(cfg) for n, cls in TRACKERS.items() if n in auth]
    if not trackers:
        return []
    out = []
    for t in trackers:
        ck = f"{t.name}|{provider}|{aid}"
        m = cfg.get("map", {}).get(ck)
        if not m:
            continue
        try:
            e = t.entry(m["id"])
            out.append(
                ProgressEntry(
                    tracker=t.name,
                    anime_id=m["id"],
                    title=m.get("title", aid),
                    progress=e.get("progress") or 0,
                    total=m.get("total"),
                )
            )
        except Exception:
            continue
    return out


@router.post("/trackers/progress/{provider}/{aid:path}")
async def update_progress(provider: str, aid: str, episode: int):
    """Update progress on all logged-in trackers."""
    title = aid  # best-effort title
    sy = Syncer(provider, aid, title, remap=False)
    if not sy.active:
        raise HTTPException(status_code=400, detail="No trackers logged in")
    try:
        sy.resolve()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to resolve tracker match: {e}")
    try:
        sy.update(episode)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to sync progress: {e}")
    return {"status": "ok", "episode": episode}
