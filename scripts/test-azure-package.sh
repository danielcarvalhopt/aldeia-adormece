#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
project_dir="$PWD"
bundle_dir=$(mktemp -d)
trap 'rm -rf "$bundle_dir"' EXIT
unzip -q output/deploy/aldeia.zip -d "$bundle_dir"
# Reuse dependencies validated by npm ci; exercise only packaged application files.
ln -s "$project_dir/node_modules" "$bundle_dir/node_modules"
cd "$bundle_dir"
node --test "$project_dir/tests/integration.test.js"
