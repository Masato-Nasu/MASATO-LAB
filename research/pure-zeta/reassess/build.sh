#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
(cd ../division; python3 integrate.py "$d")
gcc $flags -I../division -I../prefix -I../pipeline -DSERVER -D_DEFAULT_SOURCE "$d/server.c" -lgmp -o "$d/engine"
python3 generate.py "$d/engine" "$d"
python3 score.py "$d" >results.csv
