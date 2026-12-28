#!/bin/bash
# Double-click to run the website and admin panel on this computer. No internet needed.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null; then
  echo "Node.js is not installed on this computer."
  echo "The website and admin panel need it (version 20 or newer, free, from nodejs.org). It is a one-time install."
  echo "To only look at the website, open index.html in the ibill-offline folder instead."
  read -r -p "Press Enter to close."; exit 1
fi
export PORT="${PORT:-3000}"
echo "Website: http://localhost:$PORT"
echo "Admin:   http://localhost:$PORT/admin"
echo "Keep this window open while you use the site. Close it to stop."
(sleep 1; command -v open >/dev/null && open "http://localhost:$PORT") &
node server.js
