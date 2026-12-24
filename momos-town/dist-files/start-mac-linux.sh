#!/bin/sh
# Serves this folder to this computer only, and opens the game.
cd "$(dirname "$0")" || exit 1
command -v python3 >/dev/null || { echo "Python 3 is not installed. Double-click index.html to play instead."; exit 1; }
URL=http://localhost:8123
(sleep 1; open "$URL" 2>/dev/null || xdg-open "$URL" 2>/dev/null) &
echo "Momo's Town is at $URL  (Ctrl+C stops the server)"
exec python3 -m http.server 8123 --bind 127.0.0.1
