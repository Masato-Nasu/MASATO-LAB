#!/bin/bash
set -eu
source flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc $flags "$@" paired.c -lgmp -o "$d/test"
"$d/test"
