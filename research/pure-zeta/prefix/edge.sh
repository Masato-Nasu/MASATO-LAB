#!/bin/bash
set -eu
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gcc -O3 -shared -fPIC -x c -o "$d/test.so" - <<'C'
#include <stdint.h>
#include "fast.h"
uint64_t probe(uint32_t *b,uint32_t *h){return early(b,h);}
int reduce(uint32_t *q,uint64_t k,uint32_t *r){return reduce_prefix(q,k,r);}
C
python3 edge.py "$d/test.so"
