#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>
#include <string.h>
#include "../pipeline/flow.h"
#include "fast.h"
enum {STEPS=524328};
static uint32_t gaps[524328][4];
static uint32_t a[STEPS][10],expect[STEPS][5];
static double ms(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000.+t.tv_nsec/1e6;}
static inline __attribute__((always_inline)) int run(int mode,int trace){
 state_reset();
 unsigned corrections=0;
 for(unsigned i=0;i<STEPS;i++){
  uint32_t h[5],q[10],r[5];
  copy(h,scale,5);add(h,state,5);
  uint64_t k=mode==1?early(a[i],h):0;
  div5(a[i],h,q,r);
  uint64_t dh=((uint64_t)h[4]<<12)|(h[3]>>20),rh=((uint64_t)r[4]<<12)|(r[3]>>20);
  if(dh<=rh+1){uint32_t room[5];copy(room,h,5);sub(room,r,5);if(!room[4]&&cmp(gaps[i],room,4)>=0)return -1;}
  if(!mode)mod_fixed(q,state);
  else{
   if(mode==2)k=estimate(pair64(q+4));
   int fix=reduce_prefix(q,k,state);if(fix<0)return -2;
   corrections+=fix;
  }
  if(trace&&memcmp(state,expect[i],20))return -3;
  if(i>=40){unsigned bit=i-40;if(!(bit&7))result[bit/8]=0;result[bit/8]|=(digit(state)&1)<<(7-bit%8);}
 }
 return corrections;
}
static int dispatch(int m,int tr){
 if(m==0)return run(0,tr);
 if(m==1)return run(1,tr);
 return run(2,tr);
}
int main(void){
 initialize();if(overflow)return 1;
 for(unsigned keyid=0;keyid<2;keyid++){
  if(fread(a,40,STEPS,stdin)!=STEPS||fread(expect,20,STEPS,stdin)!=STEPS||fread(gaps,16,STEPS,stdin)!=STEPS)return 2;
  uint8_t ref[65536];
  for(int m=0;m<3;m++){
   int rc=dispatch(m,1);printf("trace %u %d %d\n",keyid,m,rc);if(rc<0)return 3;
   if(!m)memcpy(ref,result,65536);
   else if(memcmp(ref,result,65536))return 4;
  }
  int order[]={0,1,2,2,1,0,1,2,0,0,2,1,2,0,1,1,0,2};
  for(int rep=0;rep<2;rep++)for(unsigned i=0;i<sizeof order/sizeof *order;i++){
   int m=order[i];double start=ms();int rc=dispatch(m,0);double dt=ms()-start;
   if(rc<0||memcmp(result,ref,65536))return 5;
   printf("ms %u %d %.6f\n",keyid,m,dt);
  }
 }
}
