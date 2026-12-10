#!/usr/bin/env bash
set -euo pipefail
: "${RUNNER_TEMP:?}"
export WRANGLER_SEND_METRICS=false
export NPM_CONFIG_IGNORE_SCRIPTS=true
runtime="$RUNNER_TEMP/bottle-compare-runtime"
mkdir -p "$runtime"
npm install --prefix "$runtime" --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org wrangler@4.172.1 esbuild@0.25.12
export BOTTLE_ESBUILD_PACKAGE="$runtime/node_modules/esbuild/package.json"
root="$PWD"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/repo"
git -C "$work/repo" init -q
for ref in da47d40996b5c44751bcf47c39f1d2387042cead 1605cfb6c7d0d16c634a94da112decbf62a82bd4; do
  git -C "$work/repo" fetch --quiet --depth=1 https://github.com/Masato-Nasu/MESSAGE-BOTTLE.git "$ref"
  git -C "$work/repo" checkout --quiet --detach FETCH_HEAD
  for mode in default minified; do
    dir="$work/$ref-$mode"
    flags=()
    if [[ "$mode" == minified ]]; then flags+=(--minify); fi
    (cd "$work/repo"; "$runtime/node_modules/.bin/wrangler" deploy --dry-run --outdir "$dir" "${flags[@]}")
    python3 - "$dir" "$ref-$mode" "$root/scripts/message-bottle-normalize.mjs" <<'PY'
import hashlib,json,pathlib,subprocess,sys,os
folder=pathlib.Path(sys.argv[1])
files=list(folder.rglob('*.js'))+list(folder.rglob('*.mjs'))
if len(files)!=1: raise SystemExit('Unexpected public bundle module count')
data=files[0].read_bytes()
p=subprocess.run(['node',sys.argv[3]],input=data,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,check=True)
with open(os.environ['RUNNER_TEMP']+'/bottle-public-candidates.jsonl','a') as f:
    f.write(json.dumps({'candidate':sys.argv[2],'exact':hashlib.sha256(data).hexdigest(),'normalized':p.stdout.decode().strip()})+'\n')
PY
  done
done
printf 'BOTTLE_ESBUILD_PACKAGE=%s\n' "$BOTTLE_ESBUILD_PACKAGE" >> "$GITHUB_ENV"
printf 'BOTTLE_PUBLIC_CANDIDATES=%s\n' "$RUNNER_TEMP/bottle-public-candidates.jsonl" >> "$GITHUB_ENV"

# Prepare the exact public release checkout before the credential-bearing step.
release="$RUNNER_TEMP/bottle-release-source"
mkdir -p "$release"
git -C "$release" init -q
git -C "$release" fetch --quiet --depth=1 https://github.com/Masato-Nasu/MESSAGE-BOTTLE.git da47d40996b5c44751bcf47c39f1d2387042cead
git -C "$release" fetch --quiet --depth=1 https://github.com/Masato-Nasu/MESSAGE-BOTTLE.git 3975dc9a8eb5d76c417d295bd9b23dc6d4822947
git -C "$release" checkout --quiet --detach FETCH_HEAD
