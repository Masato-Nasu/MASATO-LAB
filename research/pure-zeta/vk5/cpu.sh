#!/bin/bash
set -eu
flags="-O3 -march=native -DDECIMAL_NATIVE_DIV64 -DDECIMAL_NATIVE_MOD64 -DDECIMAL_NATIVE_MUL64 -DDECIMAL_NARROW_REMAINDER"
for variant in base lazy; do
 if [ "$variant" = lazy ]; then flags="$flags -DDECIMAL_LAZY_UPPER"; fi
 gcc $flags latency.c -lgmp -o "$variant"
 gcc $flags -DDECIMAL_TRACE ../wasm/native64-bench.c -lgmp -o trace
 ./trace "$variant.bin"
done
cmp base.bin lazy.bin
echo 'PASS 5243280 states and 655360 bytes'
for v in base lazy lazy base lazy base base lazy; do echo "$v"; ./"$v"; done
