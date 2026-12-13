#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>
#include <string.h>
#include <stdint.h>
#include <unistd.h>
#include <sys/wait.h>
#include <sys/mman.h>
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000.+t.tv_nsec/1e6;}
static _Alignas(64) double timers[3][8];
#ifdef PROFILE
#define MEASURE(x) double x=now()
#define RECORD(i) do{double t2=now();timers[i][0]+=t1-t0;timers[i][1]+=t2-t1;}while(0)
#else
#define MEASURE(x)
#define RECORD(i)
#endif
#include "flow.h"
static void setkey(unsigned i){
 uint64_t x=0x123564acfed9963ULL*(i+1);
 for(unsigned j=0;j<4;j++){x^=x<<13;x^=x>>7;x^=x<<17;key[j]=x;}
}
static int sweep(void){
 uint8_t out[65536];
 const unsigned ds[]={2,4,8,16,32};
 for(unsigned i=0;i<16;i++){
  setkey(i);if(generate(65536,128))return 1;
  memcpy(out,result,sizeof out);clear_private(65536);
  for(unsigned j=0;j<5;j++){
   depth=ds[(i+(i%2?4-j:j))%5];setkey(i);
   memset(timers,0,sizeof timers);double t=now();
   if(pipeline(65536)||reruns)return 2;
   double dt=now()-t;
   if(memcmp(out,result,sizeof out))return 3;
   clear_private(65536);
   printf("%u %u %.5f",i,depth,dt);
   for(unsigned k=0;k<3;k++)printf(" %.5f %.5f",timers[k][0],timers[k][1]);
   puts("");fflush(stdout);
  }
 }
 return 0;
}
#ifndef SERVER
int main(int argc,char **argv){
 initialize();if(overflow)return 1;
 if(argc==1)return sweep();
 if(argc!=5)return 1;
 depth=atoi(argv[1]);int pipes=atoi(argv[2]),workers=atoi(argv[3]);unsigned blocks=atoi(argv[4]);
 if(!depth||depth>32||workers<1||workers>9||!blocks||blocks>1024)return 2;
 size_t len=(size_t)blocks*65536;
 unsigned char *out=mmap(NULL,len,PROT_READ|PROT_WRITE,MAP_SHARED|MAP_ANONYMOUS,-1,0);
 if(out==MAP_FAILED)return 3;
 pid_t ids[9];double t=now();
 for(int i=0;i<workers;i++){
  ids[i]=fork();if(ids[i]<0)return 4;
  if(!ids[i]){
   for(unsigned j=i;j<blocks;j+=workers){
    setkey(j);if((pipes?pipeline(65536):generate(65536,128))||reruns||retries)_exit(5);
    memcpy(out+(size_t)j*65536,result,65536);clear_private(65536);
   }
   _exit(0);
  }
 }
 for(int i=0;i<workers;i++){int s;if(waitpid(ids[i],&s,0)!=ids[i]||!WIFEXITED(s)||WEXITSTATUS(s))return 6;}
 double dt=now()-t;
 fprintf(stderr,"%u %d %d %u %.4f %.6f\n",depth,pipes,workers,blocks,dt,len/dt/1000.);
 return fwrite(out,1,len,stdout)!=len;
}
#else
int main(int argc,char **argv){
 if(argc!=3)return 1;
 depth=atoi(argv[1]);int pipes=atoi(argv[2]);
 if(!depth||depth>32)return 1;
 uint32_t req[5];
 while(fread(req,4,5,stdin)==5){
  unsigned size=req[0];copy(key,req+1,4);
  if(!size||size>65536||(pipes?pipeline(size):generate(size,128)))return 2;
  if(fwrite(result,1,size,stdout)!=size||fflush(stdout))return 3;
  clear_private(size);
 }
 return ferror(stdin)!=0;
}
#endif
