#!/usr/bin/env bash
# macOS and Linux: ./start.sh
set -euo pipefail
cd "$(dirname "$0")"

NEED_MAJOR=24
NEED_MINOR=15

node_ok() {
  command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1 || return 1
  local version major minor
  version="$(node -p 'process.versions.node')"
  major="${version%%.*}"
  minor="${version#*.}"
  minor="${minor%%.*}"
  [ "$major" -gt "$NEED_MAJOR" ] || { [ "$major" -eq "$NEED_MAJOR" ] && [ "$minor" -ge "$NEED_MINOR" ]; }
}

manual_steps() {
  echo "Install Node.js $NEED_MAJOR.$NEED_MINOR or newer in one of these ways, then run ./start.sh again:"
  echo "  - The installer from https://nodejs.org"
  echo "  - Homebrew (https://brew.sh), then: brew install node"
}

if ! node_ok; then
  if command -v node >/dev/null 2>&1; then
    echo "Stuck Candidates needs Node.js $NEED_MAJOR.$NEED_MINOR or newer. You have $(node -p 'process.versions.node')."
    brew_action="upgrade"
  else
    echo "Stuck Candidates needs Node.js $NEED_MAJOR.$NEED_MINOR or newer, and it isn't installed."
    brew_action="install"
  fi

  # Only offer to install when someone can answer; scripts and CI get the manual steps.
  if command -v brew >/dev/null 2>&1 && [ -t 0 ]; then
    # Node installed some other way (nodejs.org, nvm) is upgraded there, not by Homebrew.
    if [ "$brew_action" = "upgrade" ] && ! brew list --formula node >/dev/null 2>&1; then
      brew_action="install"
    fi
    echo
    echo "Homebrew is installed on this computer, so it can $brew_action Node.js for you."
    echo "Why Homebrew: it installs the same official Node.js release as nodejs.org,"
    echo "and later you can keep it current with: brew upgrade node"
    echo
    read -r -p "Use Homebrew to $brew_action Node.js now? [y/N] " answer || answer=""
    case "$answer" in
      [yY] | [yY][eE][sS])
        brew "$brew_action" node
        hash -r
        if ! node_ok; then
          echo
          echo "Homebrew finished, but this terminal still finds an older or missing Node.js."
          echo "Open a new terminal and run ./start.sh again."
          exit 1
        fi
        ;;
      *)
        echo
        manual_steps
        exit 1
        ;;
    esac
  else
    echo
    manual_steps
    exit 1
  fi
fi

# npm start checks the Node version again, installs on first run, builds and serves the app.
exec npm start
