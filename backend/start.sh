#!/usr/bin/env bash
# Start the baka-web backend server.
set -e
cd "$(dirname "$0")/backend"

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

echo "Starting baka-web backend on http://$BAKA_WEB_HOST:$BAKA_WEB_PORT"
exec uvicorn main:app --host "$BAKA_WEB_HOST" --port "$BAKA_WEB_PORT" --reload
