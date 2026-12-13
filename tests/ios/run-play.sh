#!/usr/bin/env bash
# Requires the app to be running and a booted iOS simulator in English.
# Creates two fresh eight-player rooms. Use only a disposable Safari session.
set -euo pipefail
SIMULATOR_ID="${1:?Indica o UUID do simulador iniciado}"
BASE_URL="${2:-http://127.0.0.1:3191}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
mkdir -p tmp
WORK="$(mktemp -d "$ROOT/tmp/safari-play-XXXXXX")"
echo "Safari QA — $WORK"
cp tests/ios/{setup.rb,GameplayTests.swift,relay.mjs} "$WORK/"
cd "$WORK"
mv GameplayTests.swift SafariTests.swift
ruby setup.rb
node relay.mjs "$BASE_URL" > relay.log 2>&1 &
relay_pid=$!
trap 'kill "$relay_pid" 2>/dev/null || true' EXIT
for i in {1..100}; do
  grep -q '^Ready$' relay.log && break
  kill -0 "$relay_pid" 2>/dev/null || break
  sleep .1
done
grep -q '^Ready$' relay.log || { cat relay.log; exit 1; }
xcrun simctl openurl "$SIMULATOR_ID" "$BASE_URL"
result=0
xcodebuild test -project SafariQA.xcodeproj -scheme SafariQA \
  -destination "platform=iOS Simulator,id=$SIMULATOR_ID" \
  -derivedDataPath "$WORK/build" -resultBundlePath "$WORK/results.xcresult" \
  -parallel-testing-enabled NO || result=$?
xcrun xcresulttool export attachments --path "$WORK/results.xcresult" \
  --output-path "$WORK/screenshots"
exit "$result"
