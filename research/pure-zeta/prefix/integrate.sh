#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 integrate.py "$d"
cp ../pipeline/check.c "$d/"
flags="$flags -I. -I../pipeline"
gcc $flags "$d/check.c" -lgmp -o "$d/check"
"$d/check" >check.log
sed 's|../wasm/full-engine-public-log.c|flow.h|;s/generate(65536,128)/pipeline(65536)/; /return fflush/i\ if(reruns)return 3;' ../vk5/oracle.c >"$d/test.c"
gcc $flags -DDECIMAL_TRACE "$d/test.c" -lgmp -o "$d/trace"
"$d/trace" >"$d/trace.bin"
node ../equivalent/oracle.mjs "$d/trace.bin" >>check.log
for seed in 0xf91426bbce3 0x791c5b822ab; do
 gcc $flags -DSEED=$seed "$d/paired.c" -lgmp -o "$d/time"
 "$d/time" >"$seed.log"
done
sed 's/serial\/pipeline/previous\/prefix/;s/pipeline <=100/prefix <=100/' ../pipeline/summary.py >"$d/stats.py"
python3 "$d/stats.py" 0x*.log >times.txt
