#!/bin/bash
set -eu
flags="-O3 -march=native -DDECIMAL_TRACE -DDECIMAL_LAZY_UPPER -DDECIMAL_NATIVE_MUL64 -DDECIMAL_NATIVE_DIV64 -DDECIMAL_NATIVE_MOD64 -DDECIMAL_NARROW_REMAINDER"
gcc $flags oracle.c -lgmp -o oracle
# Inject a much wider interval in a temporary test copy only.
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
cp ../wasm/full-engine-public-log.c "$d/test.c"
sed -i '/^   product(five75,6,sq,2,sc);/a\   if(n==75)current.hi.w[7]++;' "$d/test.c"
sed 's|../wasm/full-engine-public-log.c|test.c|' oracle.c > "$d/main.c"
gcc $flags -I../wasm "$d/main.c" -lgmp -o ambiguous
node oracle.mjs
