#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
python3 model.py
glslangValidator -V feedback.comp -o baseline.spv
glslangValidator -V -DRECIPROCAL=1 feedback.comp -o reciprocal.spv
spirv-val baseline.spv
spirv-val reciprocal.spv
cc -O3 -std=c11 -Wall -Wextra bench.c -lvulkan -o bench
# Same vectors in each paired comparison. 4096 x 128 fits the GPU storage limits used previously.
for config in '1024 64 0 2' '4096 128 1 0' '4096 128 1 1' '4096 128 1 2'; do
 read -r count steps packed layout <<< "$config"
 start=$((524328-steps+1))
 python3 vectors.py "$start" "$count" "$steps" "$packed" "$layout"
 mode=$((layout!=0))
 for shader in baseline reciprocal reciprocal baseline; do
  echo "MODE $shader LAYOUT $layout"
  ./bench "$shader.spv" "$count" "$steps" "$packed" "$mode"
 done
done
