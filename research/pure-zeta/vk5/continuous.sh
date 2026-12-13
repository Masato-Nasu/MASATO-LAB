#!/bin/bash
set -eu
opts=()
if [[ ${1:-} == software ]]; then opts+=(-DSOFTWARE_CHECK); fi
cc -O2 -std=c11 -DCONTINUOUS "${opts[@]}" bench.c -l:libvulkan.so.1 -o continuous
for shader in baseline reciprocal; do
 echo "$shader"
 ./continuous "$shader.spv" 2 256 0 1
done
