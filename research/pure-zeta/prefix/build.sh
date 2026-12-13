# Non-lazy reference: record the exact outward interval width in addition to B_low.
sed '/sub(upper,a,10);uint32_t room/a\   if(n>524328||upper[4]||(upper[3]>>19))return -2;copy(gaps[n-1],upper,4);' ../wasm/full-engine-public-log.c >"$d/capture.h"
gcc $flags -UDECIMAL_LAZY_UPPER -I"$d" -I../wasm sample.c -lgmp -o "$d/sample"
