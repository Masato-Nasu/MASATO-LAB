#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define DECIMAL_TRACE
#include "../wasm/full-engine-public-log.c"
enum {STEPS=524328};
typedef struct {uint32_t x[5];unsigned n;} Entry;
static Entry entries[STEPS+1];
static int order(const void *va,const void *vb){
 const Entry *a=va,*b=vb;
 int c=memcmp(a->x,b->x,sizeof a->x);
 return c?c:(a->n>b->n)-(a->n<b->n);
}
int main(void){
 while(fread(key,4,4,stdin)==4){
  if(generate(65536,128))return 1;
  state_reset();copy(entries[0].x,state,5);entries[0].n=0;
  for(unsigned i=1;i<=STEPS;i++){
   copy(entries[i].x,states_trace[i-1],5);
   entries[i].n=i;
  }
  qsort(entries,STEPS+1,sizeof(Entry),order);
  unsigned repeats=0,first=0,distance=0;
  for(unsigned i=1;i<=STEPS;i++)
   if(!memcmp(entries[i-1].x,entries[i].x,20)){
    repeats++;
    if(!first||entries[i].n<first){first=entries[i].n;distance=first-entries[i-1].n;}
   }
  uint32_t meta[3]={repeats,first,distance};
  if(fwrite(meta,4,3,stdout)!=3||fwrite(result,1,65536,stdout)!=65536)return 2;
  clear_private(65536);
 }
 return ferror(stdin)||fflush(stdout);
}
