static double now(void);
// Two synthetic keys. Generate intervals on the host independently of device feedback.
#define DECIMAL_TRACE
#include "../wasm/full-engine-public-log.c"
enum { LANES=2, BLOCK=65536, TOTAL=8*BLOCK+40, TILE=256, WORDS=LANES*TILE*15 };
static const uint32_t keys[LANES][4]={{0xd213fec1,0x237614af,0x31257acd,0xf12a53ae},
                                     {0x8123651a,0x8933ce21,0x671542ab,0x54762134}};
static I cache[LANES][TOTAL/2+1];
static uint32_t refs[LANES][TOTAL][5],staging[WORDS];
static unsigned char outputs[LANES][BLOCK],captured[LANES][BLOCK];
static int fill(unsigned base){
 memset(staging,0,sizeof staging);
 for(unsigned l=0;l<LANES;l++){
  copy(key,keys[l],4);
  for(unsigned j=0;j<TILE&&base+j<TOTAL;j++){
   unsigned n=base+j+1,p=factors[n];
   I v=n==1?(I){one,one}:p?imul(cache[l][p],cache[l][n/p]):exponential(keylog_public(n,130));
   if(n<=TOTAL/2)cache[l][n]=v;
   uint64_t square=(uint64_t)n*n;
   uint32_t sq[2]={(uint32_t)square,(uint32_t)(square>>32)},sc[8],a[10],u[10];
   product(five75,6,sq,2,sc);coefficients(v,sc,a,u);
   if(overflow||mul_small(a,10,100000)||mul_small(u,10,100000)||cmp(u,a,10)<0)return 1;
   sub(u,a,10);
   for(unsigned i=5;i<10;i++)if(u[i])return 1;
#ifdef BAD_GAP
   if(l==0&&n==75){copy(u,scale,5);mul_small(u,5,2);}
#endif
   for(unsigned w=0;w<15;w++)staging[(j*15+w)*LANES+l]=w<10?a[w]:u[w-10];
  }
 }
 return 0;
}
static int continuous(VkQueue queue,VkSubmitInfo *submit,uint32_t *data,size_t offset){
 // Reference used only for comparison, not for driving dispatches.
 for(unsigned l=0;l<LANES;l++){
  copy(key,keys[l],4);if(generate(BLOCK,128))return 2;
  memcpy(refs[l],states_trace,sizeof refs[l]);memcpy(outputs[l],result,BLOCK);
  clear_private(BLOCK);state_reset();copy(data+5*l,state,5);
 }
 uint32_t *out=data+offset;
 double begin=now(),host=0,wait=0;
 if(fill(0))return 3;
 for(unsigned base=0;base<TOTAL;base+=TILE){
  unsigned valid=TOTAL-base<TILE?TOTAL-base:TILE;
  memcpy(data+5*LANES,staging,sizeof staging);
  memset(out,0xa5,LANES*TILE*20);
  CHECK(vkQueueSubmit(queue,1,submit,VK_NULL_HANDLE));
  double t=now();
  int err=base+TILE<TOTAL?fill(base+TILE):0;
  host+=now()-t;t=now();
  CHECK(vkQueueWaitIdle(queue));wait+=now()-t;
  if(err)return 4;
  for(unsigned l=0;l<LANES;l++){
   for(unsigned j=0;j<valid;j++){
    unsigned pos=base+j;
    uint32_t *x=out+5*(l*TILE+j);
    if(x[4]==UINT32_MAX){
#ifdef BAD_GAP
     if(l==0&&pos==74){puts("PASS ambiguity rejected at step 75; no output released");return 0;}
#endif
     return 5;
    }
    if(cmp(x,refs[l][pos],5))return 6;
    if(pos>=40){
     unsigned b=pos-40,d=0;
     while(d<9&&cmp(x,thresholds[d+1],5)>=0)d++;
     captured[l][b/8]|=(d&1)<<(7-b%8);
    }
   }
   copy(data+5*l,out+5*(l*TILE+valid-1),5);
  }
 }
#ifdef BAD_GAP
 return 7;
#endif
 if(memcmp(outputs,captured,sizeof outputs))return 8;
 printf("PASS 1048656 states, 131072 bytes, 2049 dispatches. Validation wall %.4fs, next tile CPU %.4fs, remaining queue wait %.4fs\n",now()-begin,host,wait);
 return 0;
}
