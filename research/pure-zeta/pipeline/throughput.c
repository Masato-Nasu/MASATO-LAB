#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>
#include "flow.h"
static double sec(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec/1e9;}
enum {BLOCKS=64,SIZE=65536};
static uint32_t keys[BLOCKS][4];
static uint8_t (*out)[SIZE],expected[BLOCKS][SIZE];
static int run(unsigned first,unsigned stride){
 for(unsigned i=first;i<BLOCKS;i+=stride){
  copy(key,keys[i],4);
  int rc=stride==1?pipeline(SIZE):generate(SIZE,128);
  if(rc)return 1;
  memcpy(out[i],result,SIZE);clear_private(SIZE);
 }
 return 0;
}
int main(void){
 out=mmap(NULL,sizeof expected,PROT_READ|PROT_WRITE,MAP_SHARED|MAP_ANONYMOUS,-1,0);
 if(out==MAP_FAILED)return 1;
 uint64_t seed=0xf378bbde9700acULL;
 for(unsigned i=0;i<BLOCKS;i++)for(unsigned j=0;j<4;j++){
  seed^=seed<<13;seed^=seed>>7;seed^=seed<<17;keys[i][j]=seed;
 }
 initialize();if(overflow)return 2;
 for(int r=0;r<4;r++){
  memset(out,0xa5,sizeof expected);
  double start=sec();
  if(r==0||r==3){
   if(run(0,1))return 3;
  }else{
   pid_t p[3];
   for(unsigned w=0;w<3;w++){
    p[w]=fork();if(p[w]<0)return 4;
    if(!p[w])_exit(run(w,3));
   }
   for(unsigned w=0;w<3;w++){
    int s;if(waitpid(p[w],&s,0)!=p[w]||!WIFEXITED(s)||WEXITSTATUS(s))return 5;
   }
  }
  double dt=sec()-start;
  if(!r)memcpy(expected,out,sizeof expected);
  else if(memcmp(expected,out,sizeof expected))return 6;
  printf("%s %.6f seconds %.6f MB/s\n",r==0||r==3?"pipeline":"independent",dt,sizeof expected/dt/1e6);
  fflush(stdout);
 }
 puts("PASS 64 blocks x 65536 bytes identical in all four runs");
}
