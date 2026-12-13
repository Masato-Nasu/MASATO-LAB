#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
flags="-O3 -march=native -DDECIMAL_TRACE -DDECIMAL_NATIVE_DIV64 -DDECIMAL_NATIVE_MOD64 -DDECIMAL_NATIVE_MUL64 -DDECIMAL_NARROW_REMAINDER -DDECIMAL_LAZY_UPPER -I. -I../wasm"
sed 's|../wasm/full-engine-public-log.c|candidate.h|; /return fflush/i\ fprintf(stderr,"retries %u\\n",retries);' ../vk5/oracle.c >"$d/test.c"
for mode in lower grid reduce forced; do
 opt=
 if [[ $mode == grid ]]; then opt="-DGRID_LOWER -DRELATIVE_LOSS";fi
 if [[ $mode == reduce ]]; then opt=-DREDUCE_FIRST;fi
 if [[ $mode == forced ]];then
  sed '/^  U l;/a\  if(n==75)return n;' candidate.h >"$d/candidate.h"
 fi
 gcc $flags $opt "$d/test.c" -lgmp -o "$d/verify"
 echo "$mode"
 "$d/verify" >"$d/$mode.bin" 2>"$d/status"
 cat "$d/status"
 if [[ $mode == forced ]];then grep -qx 'retries 2' "$d/status";else grep -qx 'retries 0' "$d/status";fi
 cmp "$d/lower.bin" "$d/$mode.bin"
done
node oracle.mjs "$d/lower.bin"
