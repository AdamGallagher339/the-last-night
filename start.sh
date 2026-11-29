#!/usr/bin/env bash
# The Last Night: one-step start for macOS and Linux.
cd "$(dirname "$0")" || exit 1

fail() {
  echo
  echo "Something went wrong. Read the message above, or see Troubleshooting in README.md."
  exit 1
}

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed yet."
  echo "Download the LTS version from https://nodejs.org/en/download, install it, then run this again."
  fail
fi
major="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$major" -lt 20 ]; then
  echo "Your Node.js is too old (version $major). Version 20 or newer is needed."
  echo "Download the LTS version from https://nodejs.org/en/download"
  fail
fi

if [ ! -d node_modules ]; then
  echo "First start: installing the game (a minute or two, internet needed)..."
  npm ci || fail
fi
echo "Building the game screens..."
npm run build || fail

PORT="${PORT:-3000}"
export PORT
echo
echo "Opening the host screen. Keep this window open while you play."
echo "The address for the players' phones is printed below."
echo "First start only: the narrator voice (about 330 MB) downloads in the background."
echo "You can play right away; the browser voice reads until the new one is ready."
(sleep 4; (open "http://localhost:$PORT/host" || xdg-open "http://localhost:$PORT/host") >/dev/null 2>&1 || true) &
npm run start -w server
fail
