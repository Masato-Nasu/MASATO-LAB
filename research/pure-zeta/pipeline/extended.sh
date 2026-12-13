#!/bin/bash
set -eu
source flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc $flags sustained.c -lgmp -o "$d/sustained"
"$d/sustained"
sed 's|../wasm/full-engine-public-log.c|flow.h|;s/generate(65536,128)/pipeline(65536)/; /return fflush/i\ if(reruns)return 3;' ../vk5/oracle.c >"$d/test.c"
gcc $flags -I. -DDECIMAL_TRACE "$d/test.c" -lgmp -o "$d/trace"
"$d/trace" >"$d/trace.bin"
node ../equivalent/oracle.mjs "$d/trace.bin"
