#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc $flags -UDECIMAL_LAZY_UPPER repeat.c -lgmp -o "$d/test"
python3 scan.py "$d/test" >repeats.csv
