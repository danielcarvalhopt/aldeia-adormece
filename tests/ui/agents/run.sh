#!/usr/bin/env bash
# Run from the repository root with Node 24, a production build and Chromium.
set -eu
case "${QA_MEMORY:-revised}" in
  initial) series=fifthControl; offset=3280 ;;
  revised) series=fifth; offset=3270 ;;
  *) echo "Use initial or revised" >&2; exit 1 ;;
esac
mkdir -p "tmp/$series" "output/$series"
if [ "$#" -eq 0 ]; then set -- 1 2 3 4 5; fi
for trial in "$@"; do
  case "$trial" in 1|2|3|4|5) ;; *) echo "Use a table from 1 to 5" >&2; exit 1 ;; esac
  if [ -e "output/$series/25-$trial" ]; then
    echo "Archive the previous output/$series/25-$trial before repeating." >&2
    exit 1
  fi
  port=$((offset + trial))
  dir=$(mktemp -d "tmp/$series/table-$trial.XXXXXXXX")
  QA_DEAL="$trial" PORT="$port" DATA_DIR="$dir" NODE_ENV=production \
    node --import ./tests/ui/agents/deal.mjs server/index.js >"$dir/server.log" 2>&1 &
  pid=$!
  trap 'kill "$pid" 2>/dev/null || true' EXIT
  for _ in {1..50}; do
    kill -0 "$pid"
    if curl -fsS "http://127.0.0.1:$port/health" >/dev/null 2>&1; then break; fi
    sleep 0.2
  done
  kill -0 "$pid"
  curl -fsS "http://127.0.0.1:$port/health" >/dev/null
  node tests/ui/agents/play.mjs "$trial"
  kill "$pid"
  wait "$pid"
  trap - EXIT
done
