#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>
#include <string.h>
#include "../wasm/state-kernel.c"
#include "fixed.h"
enum {COUNT=524328};
static uint32_t inputs[COUNT][10],ds[COUNT][5],out[COUNT][15],expected[COUNT][15];
static double ms(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000.+t.tv_nsec/1e6;}
static inline __attribute__((always_inline)) void batch(int mode){
 for(unsigned i=0;i<COUNT;i++){
  if(mode<0)div5(inputs[i],ds[i],out[i],out[i]+10);
  else fixed_div(inputs[i],ds[i],out[i],out[i]+10,mode);
 }
}
int main(void){
 uint64_t seed=0x873a51ULL;
 for(int i=0;i<COUNT;i++){
  for(int j=0;j<15;j++){
   seed^=seed<<13;seed^=seed>>7;seed^=seed<<17;
   if(j<10)inputs[i][j]=seed;else ds[i][j-10]=seed;
  }
  inputs[i][9]&=0xfffff;
  ds[i][4]=30+ds[i][4]%28;
 }
 batch(-1);memcpy(expected,out,sizeof out);
 for(int pass=0;pass<12;pass++)for(int t=0;t<5;t++){
  int mode=(pass+(pass%2?4-t:t))%5-1;
  double start=ms();
  switch(mode){
   case -1:batch(-1);break;
   case 0:batch(0);break;
   case 1:batch(1);break;
   case 2:batch(2);break;
   case 3:batch(3);break;
  }
  double dt=ms()-start;
  if(memcmp(expected,out,sizeof out))return 1;
  printf("%d %d %.6f\n",pass,mode,dt);
 }
}
