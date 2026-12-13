#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>
#include "../wasm/full-engine-public-log.c"
static double ms(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000.+t.tv_nsec/1e6;}
int main(void){
 uint64_t rng=0x123456789abcdefULL;
 for(int i=0;i<=8;i++){
  for(int j=0;j<4;j++){rng^=rng<<13;rng^=rng>>7;rng^=rng<<17;key[j]=rng;}
  double start=ms();if(generate(65536,128))return 1;
  printf("%d %.6f\n",i,ms()-start);clear_private(65536);
 }
}
