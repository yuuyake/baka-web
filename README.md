# baka-web

A beautiful, minimalist web interface for [baka-cli](https://github.com/yuuyake/baka-cli) — the terminal anime player.

baka-web turns baka-cli into a self-hosted anime streaming web application. It reuses the existing baka-cli Python modules (providers, metadata, tracker sync, settings) as its backend, so the CLI and the web app share the same underlying functionality and configuration.

## Features

- **Home page** — Featured anime with backdrop, search, trending/popular grids, continue watching
- **Search** — Debounced search across providers (animepahe, hianime, allanime) with loading/empty states
- **Anime details** — Backdrop, cover, synopsis, genres, score, studio, episode list from AniList metadata
- **Video player** — Immersive dark player with quality selection, subtitles, prev/next episode, progress bar, theater controls
- **Watchlist** — Client-side watchlist with add/remove
- **History** — Watch history with continue-watching, persisted server-side
- **Settings** — All baka-cli settings (provider, quality, dub, sync threshold, Discord RPC, etc.)
- **System / diagnostics** — Provider health checks (same as `baka-cli --doctor`), version, tracker status
- **Tracker sync** — AniList, MyAnimeList, Kitsu login/status/progress (credentials stay server-side)

## Design

Dark theme by default with almost-black backgrounds, subtle dark-gray surfaces, beautiful typography, generous whitespace, rounded corners, smooth transitions, and micro-animations. Original visual identity — not a dashboard clone.

## Quick start

### Prerequisites

- Python 3.8+ (with `pip`)
- Node.js 18+ and npm
- `mpv` (for CLI playback; the web player uses the browser's native video element)
- baka-cli dependencies: `requests`, `rich`, `cryptography`, `pypresence`, `curl_cffi`

### Install

```bash
# Clone baka-web
git clone https://github.com/yuuyake/baka-web.git
cd baka-web

# Start the web server
bash start.sh
```

The script will:
1. Install frontend dependencies and build the React app
2. Set up a Python venv and install backend dependencies
3. Start the uvicorn server on `http://127.0.0.1:8000`

Open your browser to `http://127.0.0.1:8000`.

### Custom host/port

```bash
BAKA_WEB_HOST=0.0.0.0 BAKA_WEB_PORT=8080 bash start.sh
```

## Architecture

```
baka-cli (existing Python modules, installed separately)
├── providers/      → anime search, episodes, stream resolution
├── meta.py         → AniList metadata
├── sync/           → AniList, MAL, Kitsu tracker sync
├── config.py       → config file (credentials stay server-side)
└── settings.py     → user settings

baka-web/           → FastAPI API (reuses baka-cli modules)
├── main.py         → FastAPI app + SPA static file serving
└── api/
    ├── anime.py    → search, details, episodes, providers
    ├── stream.py   → stream URL resolution
    ├── settings.py → read/write baka-cli settings
    ├── tracker.py  → tracker login/status/progress
    ├── system.py   → provider health / doctor
    ├── history.py  → watch history
    └── ws.py       → WebSocket for real-time updates

baka-web/frontend/  → React + TypeScript + Tailwind + Framer Motion
├── src/
│   ├── pages/      → Home, Search, AnimeDetail, Player, Watchlist, History, Settings, System
│   ├── components/ → AnimeCard, layout, UI primitives
│   ├── lib/        → API client
│   └── types/      → TypeScript types
```

## API security

- No sensitive tokens or credentials are exposed to the frontend.
- Tracker credentials stay server-side in `~/.config/baka-cli/config.json`.
- No arbitrary shell command execution or unrestricted filesystem access through the API.
- Suitable for self-hosting on a local machine.

## CLI compatibility

The original `baka-cli` CLI continues to work unchanged. The web app reuses the same Python modules and config file, so settings and tracker logins are shared between the CLI and the web interface.

## License

GPL-3.0 (same as baka-cli).
