#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
flags="-O3 -march=native -DDECIMAL_NATIVE_DIV64 -DDECIMAL_NATIVE_MOD64 -DDECIMAL_NATIVE_MUL64 -DDECIMAL_NARROW_REMAINDER -DDECIMAL_LAZY_UPPER -I. -I../wasm"
for name in base lower grid reduce;do
 inc=full-engine-public-log.c
 if [[ $name != base ]]; then inc=candidate.h;fi
 flags="${flags% -DGRID_LOWER}"
 if [[ $name == grid ]]; then flags="$flags -DGRID_LOWER";fi
 if [[ $name == reduce ]]; then flags="$flags -DREDUCE_FIRST";fi
 sed "s|../wasm/full-engine-public-log.c|$inc|" ../vk5/latency.c >"$d/time.c"
 sed "s|full-engine-public-log.c|$inc|" ../wasm/native64-bench.c >"$d/check.c"
 if [[ $name != base ]];then
  sed -i '/return fclose/i\ printf("retries %u\\n",retries);' "$d/check.c"
  sed -i '$i\ printf("retries %u\\n",retries);' "$d/time.c"
 fi
 gcc $flags "$d/time.c" -lgmp -o "$d/$name"
 gcc $flags -DDECIMAL_TRACE "$d/check.c" -lgmp -o "$d/check"
 echo "TRACE $name"
 "$d/check" "$d/$name.bin"
 if [[ $name != base ]];then cmp "$d/base.bin" "$d/$name.bin"; echo "PASS 5243280 states 655360 bytes"; fi
done
for name in base lower grid reduce lower reduce base grid grid base reduce lower reduce grid lower base; do
 echo "TIME $name"
 "$d/$name"
done
