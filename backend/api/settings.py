"""Settings API routes - read/write baka-cli configuration.

Reuses baka_cli.config and baka_cli.settings directly.
"""
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import os
BAKA_CLI_PATH = os.environ.get("BAKA_CLI_PATH", "/home/bighy/baka-cli")
if str(BAKA_CLI_PATH) not in sys.path:
    sys.path.insert(0, str(BAKA_CLI_PATH))

from baka_cli import config, settings
from baka_cli.settings import SCHEMA, get as cfg_get, set_ as cfg_set

router = APIRouter(tags=["settings"])


class SettingValue(BaseModel):
    value: Any


class SettingInfo(BaseModel):
    key: str
    value: Any
    default: Any
    kind: str
    choices: Optional[List[Any]] = None
    description: str


@router.get("/settings", response_model=List[SettingInfo])
async def list_settings():
    out = []
    for key, (default, kind, choices, desc) in SCHEMA.items():
        out.append(
            SettingInfo(
                key=key,
                value=cfg_get(key),
                default=default,
                kind=kind,
                choices=choices,
                description=desc,
            )
        )
    return out


@router.get("/settings/{key}")
async def get_setting(key: str):
    if key not in SCHEMA:
        raise HTTPException(status_code=404, detail="Unknown setting")
    default, kind, choices, desc = SCHEMA[key]
    return {"key": key, "value": cfg_get(key), "default": default, "kind": kind, "choices": choices, "description": desc}


@router.put("/settings/{key}")
async def put_setting(key: str, body: SettingValue):
    if key not in SCHEMA:
        raise HTTPException(status_code=404, detail="Unknown setting")
    default, kind, choices, desc = SCHEMA[key]
    val = body.value
    if kind == "choice" and choices is not None and val not in choices:
        raise HTTPException(status_code=400, detail=f"Invalid choice. Allowed: {choices}")
    if kind == "number":
        try:
            val = float(val) if "." in str(val) else int(val)
        except (ValueError, TypeError):
            raise HTTPException(status_code=400, detail="Must be a number")
    if kind == "bool" and not isinstance(val, bool):
        raise HTTPException(status_code=400, detail="Must be a boolean")
    cfg_set(key, val)
    return {"key": key, "value": cfg_get(key)}


@router.get("/config")
async def get_config():
    """Return the full raw config (minus sensitive auth tokens)."""
    cfg = config.load()
    safe = {k: v for k, v in cfg.items() if k != "auth"}
    safe["settings"] = cfg.get("settings", {})
    safe["mirrors"] = cfg.get("mirrors", {})
    # Mask tokens but indicate presence
    if "auth" in cfg:
        safe["auth"] = {k: {"logged_in": True} for k in cfg["auth"]}
    return safe
