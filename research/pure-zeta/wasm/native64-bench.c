/* Public keys only. Full state trace outside timed section. */
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include "full-engine-public-log.c"
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000.0+t.tv_nsec/1e6;}
int main(int argc,char**argv){
 if(argc!=2)return 1;
 FILE*f=fopen(argv[1],"wb");if(!f)return 2;
 if(narrow_check())return 3;
 const unsigned n=65536,steps=8*n+40;
 uint64_t rng=0x123456789abcdefULL;
 for(unsigned i=0;i<10;i++){
  for(unsigned j=0;j<4;j++){rng^=rng<<13;rng^=rng>>7;rng^=rng<<17;key[j]=(uint32_t)rng;}
  if(i==0||i==1){zero(key,4);key[0]=i;}
  if(i==2){zero(key,4);key[3]=0x80000000u;}
  if(i==3)for(unsigned j=0;j<4;j++)key[j]=UINT32_MAX;
  double t=now();int status=generate(n,128);double ms=now()-t;
  if(status){fprintf(stderr,"unresolved %u %d\n",i,status);return 4;}
  printf("NATIVE64 BENCH %u %.6f\n",i,ms);
  if(fwrite(result,1,n,f)!=n||fwrite(states_trace,sizeof(uint32_t),steps*5,f)!=steps*5)return 5;
  clear_private(n);
 }
 return fclose(f)!=0;
}
