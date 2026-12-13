/* Linux research harness: public synthetic independent block keys only.
 * Pre-fork public table initialization, private recurrence state per process.
 * Shared mapping contains ordered public output, never actual file data. */
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <sys/resource.h>
#include <string.h>
#include "full-engine-public-log.c"
#define BLOCKS 32
#define BYTES 65536
static uint32_t testkeys[BLOCKS][4];
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec/1e9;}
static int bench(unsigned lanes,uint8_t* out){
 pid_t children[8];unsigned started=0;int fail=0;
 for(unsigned lane=0;lane<lanes;lane++){
  pid_t p=fork();
  if(p<0){fail=1;break;}
  if(p==0){
   for(unsigned b=lane;b<BLOCKS;b+=lanes){
    copy(key,testkeys[b],4);
    int status=generate(BYTES,128);
    if(status){fprintf(stderr,"block %u unresolved: %d\n",b,status);_exit(2);}
    memcpy(out+b*BYTES,result,BYTES);
    clear_private(BYTES);
   }
   _exit(0);
  }
  children[started++]=p;
 }
 for(unsigned i=0;i<started;i++){
  int status=0;if(waitpid(children[i],&status,0)<0||!WIFEXITED(status)||WEXITSTATUS(status))fail=1;
 }
 return fail;
}
int main(void){
 uint64_t rng=0x123456789abcdefULL;
 for(unsigned b=0;b<BLOCKS;b++)for(unsigned j=0;j<4;j++){
  rng^=rng<<13;rng^=rng>>7;rng^=rng<<17;testkeys[b][j]=(uint32_t)rng;
 }
 const size_t total=(size_t)BLOCKS*BYTES;
 uint8_t *out=mmap(NULL,total,PROT_READ|PROT_WRITE,MAP_SHARED|MAP_ANONYMOUS,-1,0),*ref=malloc(total);
 if(out==MAP_FAILED||!ref)return 1;
 double t=now();initialize();if(overflow||!ready)return 2;
 printf("PUBLIC INIT %.6f CPU_ONLINE %ld\n",now()-t,sysconf(_SC_NPROCESSORS_ONLN));fflush(stdout);
 for(unsigned round=0;round<2;round++){
  const unsigned order[2][4]={{1,2,4,8},{8,4,2,1}};
  for(unsigned i=0;i<4;i++){
   unsigned lanes=order[round][i];
   memset(out,0,total);t=now();
   if(bench(lanes,out))return 3;
   double sec=now()-t;
   if(round==0&&i==0)memcpy(ref,out,total);
   else if(memcmp(ref,out,total))return 4;
   struct rusage ru;getrusage(RUSAGE_CHILDREN,&ru);
   printf("PARALLEL64 round=%u workers=%u seconds=%.6f MBps=%.6f child_peak_KiB=%ld\n",round+1,lanes,sec,total/sec/1e6,ru.ru_maxrss);fflush(stdout);
  }
 }
 puts("PASS: all eight ordered 2 MiB workloads byte-identical");
 free(ref);munmap(out,total);return 0;
}
