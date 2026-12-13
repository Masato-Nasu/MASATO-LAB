#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 integrate.py "$d"
gcc $flags -I. -I../prefix -I../pipeline -DSERVER -D_DEFAULT_SOURCE "$d/server.c" -lgmp -o "$d/bench"
sed -i 's/\[1,2,2,1\]/[2,1,1,2]/;s/\x27encrypted\x27,3,2)/\x27encrypted\x27,3,1)/' "$d/disk.mjs"
node "$d/disk.mjs" "$d" 16 >reverse.log
