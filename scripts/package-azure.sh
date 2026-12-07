#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -f dist/index.html || { echo 'Executar o build primeiro.' >&2; exit 1; }
mkdir -p output/deploy
bundle_dir=$(mktemp -d)
trap 'rm -rf "$bundle_dir"' EXIT
cp -R dist server "$bundle_dir/"
cp package.json package-lock.json .node-version CREDITOS.md "$bundle_dir/"
mkdir -p "$bundle_dir/src"
cp src/game-data.js "$bundle_dir/src/"
# Oryx must install runtime dependencies but must not rebuild this prebuilt bundle.
node --input-type=module - "$bundle_dir/package.json" <<'NODE'
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
const manifest = JSON.parse(readFileSync(file, 'utf8'));
manifest.scripts = { start: manifest.scripts.start };
writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
NODE
# Oryx installs dependencies on Linux. No local sessions, sources or recordings.
rm -f output/deploy/aldeia.zip
archive_path="$PWD/output/deploy/aldeia.zip"
(cd "$bundle_dir" && zip -qr "$archive_path" .)
echo "Pacote criado: $archive_path"
