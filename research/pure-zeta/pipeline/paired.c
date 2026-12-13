#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>
#include "flow.h"
static double ms(clockid_t id){struct timespec t;if(clock_gettime(id,&t))__builtin_trap();return t.tv_sec*1000.+t.tv_nsec/1e6;}
int main(void){
 #ifndef SEED
#define SEED 0x17425acf2103ULL
#endif
 uint64_t rng=SEED;
 uint8_t out[65536];
 for(int i=0;i<=32;i++){
  uint32_t k[4];
  for(int j=0;j<4;j++){rng^=rng<<13;rng^=rng>>7;rng^=rng<<17;k[j]=rng;}
  for(int j=0;j<2;j++){
   int opt=j^(i&1);
   copy(key,k,4);
   double start=ms(CLOCK_MONOTONIC),cpu=ms(CLOCK_PROCESS_CPUTIME_ID);
   int rc=opt?pipeline(65536):generate(65536,128);
   cpu=ms(CLOCK_PROCESS_CPUTIME_ID)-cpu;
   double wall=ms(CLOCK_MONOTONIC)-start;
   if(rc)return 1;
   for(unsigned b=0;b<65536;b++){
    if(j&&out[b]!=result[b])return 2;
    out[b]=result[b];
   }
   printf("%d %d %.6f %.6f\n",i,opt,wall,cpu);
   clear_private(65536);
  }
 }
 printf("PASS 33 paired blocks, retries %u\n",reruns);
}
