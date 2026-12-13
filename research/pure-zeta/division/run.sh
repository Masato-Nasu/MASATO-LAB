#!/bin/bash
set -euo pipefail
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 integrate.py "$d"
flags="$flags -I. -I../prefix -I../pipeline"
cp ../pipeline/check.c "$d/"
gcc $flags "$d/check.c" -lgmp -o "$d/check"
"$d/check" >check.log
sed 's|../wasm/full-engine-public-log.c|flow.h|;s/generate(65536,128)/pipeline(65536)/; /return fflush/i\ if(reruns)return 3;' ../vk5/oracle.c >"$d/test.c"
gcc $flags -DDECIMAL_TRACE "$d/test.c" -lgmp -o "$d/trace"
"$d/trace" >"$d/trace.bin"
node ../equivalent/oracle.mjs "$d/trace.bin" >>check.log
gcc $flags -DSERVER -D_DEFAULT_SOURCE "$d/server.c" -lgmp -o "$d/bench"
for seed in 0xa0321cd623 0xa1545de463; do
 gcc $flags -DSEED=$seed "$d/paired.c" -lgmp -o "$d/time"
 "$d/time" >"$seed.log"
done
sed 's/serial\/pipeline/GMP\/fixed/;s/pipeline <=100/fixed <=100/' ../pipeline/summary.py >"$d/stats.py"
python3 "$d/stats.py" 0x*.log >times.txt
node "$d/disk.mjs" "$d" 16 >disk.log
