#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
npm run build
PORT="${PORT:-3000}"
(sleep 4; (xdg-open "http://localhost:$PORT/host" || open "http://localhost:$PORT/host") >/dev/null 2>&1 || true) &
exec npm run start -w server
