#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
FLAGS=(-O2 -std=c++20 -mavx512f -mavx512ifma -DIDX=1 -DSHARED=1 -DP160=608 -DP120=512 -DGRID_BITS=4)
for s in s44 s46; do g++ "${FLAGS[@]}" -shared -fPIC -Wl,-Bsymbolic "$s.cpp" -lgmpxx -lgmp -o "$s.so"; done
python3 test.py
