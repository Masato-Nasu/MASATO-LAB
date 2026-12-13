#!/bin/bash
set -euo pipefail
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc $flags test.c -lgmp -o "$d/test"
"$d/test" >test.log
python3 bench.py "$d" "$@"
gcc $flags -I. -I../prefix "$d/bench.c" -lgmp -o "$d/replay"
(cd ../prefix;source build.sh)
"$d/sample" | "$d/replay" >replay.log
python3 ../prefix/summary.py
