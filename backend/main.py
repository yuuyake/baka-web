"""baka-web - Web interface for baka-cli.

Reuses the existing baka-cli Python modules (providers, meta, sync, config, settings)
as the backend for a browser-based anime streaming application.
"""
import os
import sys
from pathlib import Path

# Make the baka_cli package importable.
# baka-cli is expected at ../baka-cli relative to this repo, or installed as a package.
import os
BAKA_CLI_PATH = os.environ.get("BAKA_CLI_PATH", "/home/bighy/baka-cli")
if str(BAKA_CLI_PATH) not in sys.path:
    sys.path.insert(0, str(BAKA_CLI_PATH))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from api.anime import router as anime_router
from api.stream import router as stream_router
from api.settings import router as settings_router
from api.tracker import router as tracker_router
from api.system import router as system_router
from api.history import router as history_router
from api.ws import router as ws_router

app = FastAPI(title="baka-web", version="1.0.0")

# CORS for local development / self-hosting. Tighten as needed for production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(anime_router, prefix="/api")
app.include_router(stream_router, prefix="/api")
app.include_router(settings_router, prefix="/api")
app.include_router(tracker_router, prefix="/api")
app.include_router(system_router, prefix="/api")
app.include_router(history_router, prefix="/api")
app.include_router(ws_router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok"}


# Serve the built frontend (if present) at the root, but never shadow /api.
FRONTEND_DIST = Path(__file__).resolve().parent / "frontend" / "dist"
if FRONTEND_DIST.exists():

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        # Let FastAPI handle /api routes; everything else falls back to index.html (SPA).
        if full_path.startswith("api/"):
            from fastapi import HTTPException

            raise HTTPException(status_code=404, detail="Not found")
        file_path = FRONTEND_DIST / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(str(file_path))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
