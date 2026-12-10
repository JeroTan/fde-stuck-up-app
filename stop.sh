#!/usr/bin/env bash
# macOS and Linux: ./stop.sh  (add --force if the app stopped responding)
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js isn't on this terminal's PATH, so the stop command can't run."
  echo "Close the terminal window where Stuck Candidates is running to stop it."
  exit 1
fi

exec node scripts/stop.mjs "$@"
