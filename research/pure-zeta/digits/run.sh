#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc $flags -UDECIMAL_LAZY_UPPER digits.c -lgmp -o "$d/digits"
python3 generate.py "$d" >hashes.txt
node verify.mjs "$d" >verify.log
python3 analysis.py "$d"
