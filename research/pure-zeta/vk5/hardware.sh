#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
mkdir -p "$temp"/{wasm,vk5}
cp ../wasm/{state-kernel.c,full-engine-public-log.c,mod-fixed.h,generate-public-logs.mjs} "$temp/wasm/"
cp run.sh model.py vectors.py feedback.comp bench.c continuous.{h,sh} "$temp/vk5/"
cd "$temp/vk5"
bash run.sh
node ../wasm/generate-public-logs.mjs
bash continuous.sh
