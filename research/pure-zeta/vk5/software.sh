#!/bin/bash
set -eu
python3 model.py
glslangValidator -V feedback.comp -o baseline.spv
glslangValidator -V -DRECIPROCAL=1 feedback.comp -o reciprocal.spv
spirv-val baseline.spv
spirv-val reciprocal.spv
cc -O3 -std=c11 -DSOFTWARE_CHECK bench.c -l:libvulkan.so.1 -o sw
for config in '1024 64 0 2' '4096 128 1 0' '4096 128 1 1' '4096 128 1 2'; do
 read -r count steps packed layout <<< "$config"
 python3 vectors.py "$((524329-steps))" "$count" "$steps" "$packed" "$layout"
 for shader in baseline reciprocal reciprocal baseline; do
  echo "MODE $shader LAYOUT $layout"
  ./sw "$shader.spv" "$count" "$steps" "$packed" "$((layout!=0))"
 done
done
