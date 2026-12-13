#!/bin/bash
set -eu
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc -O3 -march=native -DDECIMAL_NATIVE_DIV64 -DDECIMAL_NATIVE_MOD64 -DDECIMAL_NATIVE_MUL64 -DDECIMAL_NARROW_REMAINDER -DDECIMAL_LAZY_UPPER paired.c -lgmp -o "$d/test"
"$d/test"
