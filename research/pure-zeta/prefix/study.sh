#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
source build.sh
"$d/sample" >"$d/data"
python3 study.py "$d/data"
python3 horizon.py "$d/data"
