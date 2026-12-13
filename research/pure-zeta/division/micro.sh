#!/bin/bash
set -eu
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc $flags micro.c -lgmp -o "$d/micro"
"$d/micro" >micro.log
gcc $flags -fsanitize=undefined -fno-sanitize-recover=all test.c -lgmp -o "$d/test"
"$d/test" >ubsan.log
