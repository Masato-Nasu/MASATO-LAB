#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 integrate.py "$d"
sed -e 's/if(r==0||r==3){/use_prefix=(r==0||r==3);if(1){/' -e 's/?"pipeline":"independent"/?"prefix":"previous"/' ../pipeline/throughput.c >"$d/combined.c"
gcc $flags -D_DEFAULT_SOURCE -I. -I../pipeline "$d/combined.c" -lgmp -o "$d/test"
"$d/test"
