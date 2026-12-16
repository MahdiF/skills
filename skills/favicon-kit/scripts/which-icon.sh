#!/usr/bin/env bash
# which-icon.sh: which icon did the browser actually pick?
#
# DevTools and agent browser tools do not reliably list favicon fetches, so the only honest
# instrument is a server log. This serves a directory with Python's http.server and follows the
# access log. Write a test page with each candidate <link rel="icon"> carrying a DISTINCT query
# string (e.g. /a.png?svg-first, /b.svg?svg-first), open it in the browser, and the log names
# the winner. Emulate the OS theme with your browser tooling's color-scheme emulation.
#
#   which-icon.sh <dir> [port]      # serves <dir>, prints the log path, tails it (Ctrl-C to stop)
#
# This is how "Chromium takes the PNG over the SVG, in either order" was established (2026-09-15).
set -euo pipefail
DIR="$(cd "${1:?usage: which-icon.sh <dir> [port]}" && pwd)"
PORT="${2:-8765}"
LOG="$(mktemp "${TMPDIR:-/tmp}/which-icon.XXXXXX")" # outside the served folder
cd "$DIR"
python3 -u -m http.server "$PORT" --bind 127.0.0.1 > "$LOG" 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT
sleep 0.5
kill -0 $PID 2>/dev/null || { echo "could not serve on port $PORT (already in use?); pass another port" >&2; exit 1; }
echo "serving $DIR at http://127.0.0.1:$PORT  (log: $LOG)"
echo "open a test page, then read the GET lines below; icon fetches show their query strings"
tail -f "$LOG" | grep --line-buffered -v "\.html"
