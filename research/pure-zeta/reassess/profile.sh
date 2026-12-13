#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
(cd ../stages; python3 prepare.py "$d")
sed -i '/#include "fast.h"/a #include "fixed.h"' "$d/flow.h"
sed -i 's/div5(b->num\[j\],den,q,rem);/fixed_div(b->num[j],den,q,rem,2);/' "$d/flow.h"
grep -q fixed_div "$d/flow.h"
gcc $flags -D_DEFAULT_SOURCE -DPROFILE -I"$d" -I../pipeline -I../prefix -I../division ../stages/stage.c -lgmp -o "$d/test"
"$d/test" >profile.log
python3 ../stages/report.py >profile.txt
