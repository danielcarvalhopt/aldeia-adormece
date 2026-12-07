#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
project_dir="$PWD"
bundle_dir=$(mktemp -d)
trap 'rm -rf "$bundle_dir"' EXIT
unzip -q output/deploy/aldeia.zip -d "$bundle_dir"
# Exercise the packaged runtime and bundled dependencies without repository symlinks.
cd "$bundle_dir"
node --test "$project_dir/tests/integration.test.js" "$project_dir/tests/badge-flow.integration.test.js"
