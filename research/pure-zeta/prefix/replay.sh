#!/bin/bash
set -euo pipefail
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
source build.sh
gcc $flags replay.c -lgmp -o "$d/replay"
"$d/sample" | "$d/replay"
