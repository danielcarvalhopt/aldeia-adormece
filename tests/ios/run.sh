#!/usr/bin/env bash
set -euo pipefail
# Usage: bash tests/ios/run.sh <booted simulator UUID> [URL]
SIMULATOR_ID="${1:?Pass a booted iOS simulator UUID from xcrun simctl list devices}"
TEST_URL="${2:-http://127.0.0.1:3017}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
QA_DIR="$ROOT/tmp/safari-xctest-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$QA_DIR"
cp "$ROOT/tests/ios/setup.rb" "$ROOT/tests/ios/SafariTests.swift" "$QA_DIR/"
ruby "$QA_DIR/setup.rb"
xcrun simctl openurl "$SIMULATOR_ID" "$TEST_URL"
xcodebuild test -project "$QA_DIR/SafariQA.xcodeproj" -scheme SafariQA \
  -destination "platform=iOS Simulator,id=$SIMULATOR_ID" \
  -derivedDataPath "$QA_DIR/build" -resultBundlePath "$QA_DIR/results.xcresult" \
  -parallel-testing-enabled NO
xcrun xcresulttool export attachments --path "$QA_DIR/results.xcresult" \
  --output-path "$QA_DIR/screenshots"
printf 'Safari QA results: %s\n' "$QA_DIR"
