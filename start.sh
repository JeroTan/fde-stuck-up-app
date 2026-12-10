#!/usr/bin/env bash
# macOS and Linux: ./start.sh
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Stuck Candidates needs Node.js 24.15 or newer."
  echo "Install it from https://nodejs.org, then run ./start.sh again."
  exit 1
fi

# npm start checks the Node version, installs on first run, builds and serves the app.
exec npm start
