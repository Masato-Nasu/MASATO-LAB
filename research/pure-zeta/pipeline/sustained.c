#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>
#include <string.h>
#include "flow.h"
static double sec(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec/1e9;}
static uint8_t out[64][65536];
int main(void){
 uint64_t seed=0xf378bbde9700acULL;
 uint32_t keys[64][4];
 for(unsigned i=0;i<64;i++)for(unsigned j=0;j<4;j++){
  seed^=seed<<13;seed^=seed>>7;seed^=seed<<17;keys[i][j]=seed;
 }
 double start=sec();
 for(unsigned i=0;i<64;i++){
  copy(key,keys[i],4);
  if(pipeline(65536))return 1;
  memcpy(out[i],result,65536);
  clear_private(65536);
  if(i==31||i==63){
   double dt=sec()-start;
   printf("cumulative %u blocks %.6f s %.6f MB/s\n",i+1,dt,(i+1)*65536./dt/1e6);
  }
 }
 for(unsigned i=0;i<64;i++){
  copy(key,keys[i],4);
  if(reference_generate(65536,128)||memcmp(result,out[i],65536))return 2;
  clear_private(65536);
 }
 printf("PASS 4194304 bytes vs reference, pipeline reruns %u\n",reruns);
}
