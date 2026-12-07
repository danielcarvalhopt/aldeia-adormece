#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -f dist/index.html || { echo 'Executar o build primeiro.' >&2; exit 1; }
mkdir -p output/deploy
bundle_dir=$(mktemp -d)
trap 'rm -rf "$bundle_dir"' EXIT
cp -R dist server "$bundle_dir/"
cp package.json .node-version CREDITOS.md "$bundle_dir/"
mkdir -p "$bundle_dir/src"
cp src/game-data.js "$bundle_dir/src/"
# Production imports only ws. Bundle its portable JavaScript runtime from npm ci.
mkdir -p "$bundle_dir/node_modules"
cp -R node_modules/ws "$bundle_dir/node_modules/ws"
node --input-type=module - "$bundle_dir/package.json" <<'NODE'
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
const manifest = JSON.parse(readFileSync(file, 'utf8'));
manifest.scripts = { start: manifest.scripts.start };
manifest.dependencies = { ws: JSON.parse(readFileSync("node_modules/ws/package.json", "utf8")).version };
delete manifest.devDependencies;
writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
NODE
# No server-side build or dependency download is required.
rm -f output/deploy/aldeia.zip
archive_path="$PWD/output/deploy/aldeia.zip"
(cd "$bundle_dir" && zip -qr "$archive_path" .)
echo "Pacote criado: $archive_path"
