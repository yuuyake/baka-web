#!/usr/bin/env bash
# baka-web - Start the baka-cli web interface.
#
# Usage:
#   ./start.sh              # start backend + serve frontend (run from repo root)
#   BAKA_WEB_PORT=8080 ./start.sh  # custom port
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Build the frontend if not already built.
if [ ! -d "backend/frontend/dist" ]; then
  echo "Frontend not built. Building now..."
  cd frontend
  if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
  fi
  npm run build
  cd "$SCRIPT_DIR"
fi

# Start the backend.
cd backend
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi

source .venv/bin/activate

if ! python3 -c "import fastapi" 2>/dev/null; then
  pip install -r requirements.txt
fi

# Ensure baka-cli runtime deps are available in this venv.
pip install -q requests cryptography pypresence curl_cffi rich 2>/dev/null || true

export BAKA_WEB_HOST="${BAKA_WEB_HOST:-127.0.0.1}"
export BAKA_WEB_PORT="${BAKA_WEB_PORT:-8000}"

echo "================================================="
echo "  baka-web is starting"
echo "  Open: http://$BAKA_WEB_HOST:$BAKA_WEB_PORT"
echo "================================================="

exec uvicorn main:app --host "$BAKA_WEB_HOST" --port "$BAKA_WEB_PORT"
