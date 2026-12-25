"""System / diagnostics API routes.

Reuses baka-cli --doctor logic and exposes version, provider health, etc.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import List

from fastapi import APIRouter
from pydantic import BaseModel

import os
BAKA_CLI_PATH = os.environ.get("BAKA_CLI_PATH", "/home/bighy/baka-cli")
if str(BAKA_CLI_PATH) not in sys.path:
    sys.path.insert(0, str(BAKA_CLI_PATH))

from baka_cli import __version__
from baka_cli.providers import PROVIDERS
from baka_cli.cli import _check_provider
from baka_cli import config

router = APIRouter(tags=["system"])


class ProviderHealth(BaseModel):
    name: str
    search: str
    episodes: str
    stream: str
    notes: str


class SystemInfo(BaseModel):
    version: str
    provider_health: List[ProviderHealth]
    config_path: str
    trackers: List[str]


@router.get("/system/info", response_model=SystemInfo)
async def system_info():
    rows = []
    with ThreadPoolExecutor(max_workers=len(PROVIDERS) or 1) as pool:
        outcomes = list(pool.map(_check_provider, PROVIDERS.items()))
    for name, cells, note in outcomes:
        rows.append(
            ProviderHealth(
                name=name,
                search=cells[0] if len(cells) > 0 else "-",
                episodes=cells[1] if len(cells) > 1 else "-",
                stream=cells[2] if len(cells) > 2 else "-",
                notes=note,
            )
        )
    cfg = config.load()
    return SystemInfo(
        version=__version__,
        provider_health=rows,
        config_path=str(config.DIR / config.FILE.name),
        trackers=list(cfg.get("auth", {}).keys()),
    )


@router.get("/system/version")
async def version():
    return {"version": __version__}
