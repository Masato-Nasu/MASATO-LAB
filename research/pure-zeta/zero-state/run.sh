#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc $flags -UDECIMAL_LAZY_UPPER scan.c -lgmp -o "$d/check"
python3 scan.py "$d/check" >scan.csv
