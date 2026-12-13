#!/bin/bash
set -euo pipefail
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 vk.py "$d"
opts=()
if [[ ${1:-} == software ]]; then opts+=(-DSOFTWARE_CHECK);fi
glslangValidator -V -DRECIPROCAL=1 "$d/hybrid.comp" -o "$d/code.spv"
spirv-val "$d/code.spv"
for flag in "" "-DBAD_GAP";do
 gcc -O2 -std=c11 -I. -DCONTINUOUS "${opts[@]}" $flag "$d/bench.c" -l:libvulkan.so.1 -o "$d/test"
 "$d/test" "$d/code.spv" 2 256 0 1
done
