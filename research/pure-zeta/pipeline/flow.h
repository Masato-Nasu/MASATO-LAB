#include <pthread.h>
#include <stdatomic.h>
#include <sched.h>
#include <stdlib.h>
#define DECIMAL_PIPELINE
#define GRID_LOWER
#define RELATIVE_LOSS
#include "../equivalent/candidate.h"
#ifndef TILE
#define TILE 512
#endif
#define SLOTS 8
typedef struct { U prime[TILE]; uint32_t peak; } PrimeTile;
typedef struct { uint32_t num[TILE][10]; uint32_t peak; } NumTile;
static PrimeTile primes[SLOTS];
static NumTile nums[SLOTS];
static _Alignas(64) atomic_uint done[3][16];
static _Alignas(64) atomic_int stop;
static unsigned total,tiles,reruns;
#ifdef PARK
#include <semaphore.h>
#include <errno.h>
enum {P_FREE,P_READY,N_FREE,N_READY};
static sem_t gate[4];
static void signal_gate(int g){if(sem_post(&gate[g]))abort();}
static int take(int g){
 while(sem_wait(&gate[g]))if(errno!=EINTR)abort();
 return !atomic_load(&stop);
}
#endif
static void fail(int code){
 int old=0;
 if(code<0)atomic_store(&stop,code);
 else atomic_compare_exchange_strong(&stop,&old,code);
#ifdef PARK
 for(int i=0;i<4;i++)signal_gate(i);
#endif
}
#ifndef PARK
static int wait_for(unsigned stage,unsigned target){
 unsigned spins=0;
 while(atomic_load_explicit(&done[stage][0],memory_order_acquire)<target){
  if(atomic_load(&stop))return 0;
  if(++spins==512){sched_yield();spins=0;}
  else __builtin_ia32_pause();
 }
 return !atomic_load(&stop);
}
static void publish(unsigned stage,unsigned t){
 atomic_store_explicit(&done[stage][0],t+1,memory_order_release);
}
#else
static void publish(unsigned stage,unsigned t){
 (void)t;
 if(stage==0)signal_gate(P_READY);
 if(stage==1){signal_gate(P_FREE);signal_gate(N_READY);}
 if(stage==2)signal_gate(N_FREE);
}
#endif
static unsigned count_at(unsigned t){return total-t*TILE<TILE?total-t*TILE:TILE;}
static void *prime_job(void *unused){
 (void)unused;overflow=0;
 uint32_t peak=0;
 for(unsigned t=0;t<tiles;t++){
#ifdef PARK
  if(!take(P_FREE))break;
#else
  if(!wait_for(1,t<SLOTS?0:t-SLOTS+1))break;
#endif
  PrimeTile *a=&primes[t%SLOTS];
  for(unsigned j=0;j<count_at(t);j++){
   unsigned n=t*TILE+j+1;
   if(n==1||factors[n])continue;
   uint32_t w;
   int rc=grid_prime(keylog_public(n,130),&a->prime[j],&w);
   if(overflow||rc){fail(overflow?-2:1);return NULL;}
   if(w>peak)peak=w;
  }
  a->peak=peak;publish(0,t);
 }
 return NULL;
}
static inline void make_scale(unsigned n,uint32_t *sc){
 uint64_t square=(uint64_t)n*n;
 uint32_t sq[2]={(uint32_t)square,(uint32_t)(square>>32)};
 product(five75,6,sq,2,sc);
}
static void *num_job(void *unused){
 (void)unused;overflow=0;
 for(unsigned t=0;t<tiles;t++){
#ifdef PARK
  if(!take(P_READY)||!take(N_FREE))break;
#else
  if(!wait_for(0,t+1)||!wait_for(2,t<SLOTS?0:t-SLOTS+1))break;
#endif
  PrimeTile *a=&primes[t%SLOTS];NumTile *b=&nums[t%SLOTS];
  b->peak=a->peak;
  for(unsigned j=0;j<count_at(t);j++){
   unsigned n=t*TILE+j+1,p=factors[n];
   U l=n==1?one:p?mul(lower[p],lower[n/p],0):a->prime[j];
   if(n<=total/2)lower[n]=l;
   uint32_t sc[8],v[16];make_scale(n,sc);
   product(l.w,8,sc,8,v);coefficient_extract(v,b->num[j]);
   if(overflow||mul_small(b->num[j],10,100000)){fail(-2);return NULL;}
  }
  publish(1,t);
 }
 return NULL;
}
static int tight(unsigned n,uint32_t peak,uint32_t *den,uint32_t *rem){
 uint32_t sc[8],err=32u*(19u*peak+18u),prod[16]={0},spread[10],room[5];
 make_scale(n,sc);
 product(sc,8,&err,1,prod);coefficient_extract(prod,spread);
 uint32_t unit[10]={1};add(spread,unit,10);
 if(overflow||mul_small(spread,10,100000))return -2;
 copy(room,den,5);sub(room,rem,5);
 return cmp(spread,room,5)>=0;
}
// ceil(10^39 / 2^96) gives a lower estimate, at most one digit low.
static unsigned digit(const uint32_t *x){
 uint64_t h=((uint64_t)x[4]<<32)|x[3];
 unsigned d=h/12621774484ULL;
 return d+(d<9&&cmp(x,thresholds[d+1],5)>=0);
}
static void consume(void){
 for(unsigned t=0;t<tiles;t++){
#ifdef PARK
  if(!take(N_READY))break;
#else
  if(!wait_for(1,t+1))break;
#endif
  NumTile *b=&nums[t%SLOTS];
  for(unsigned j=0;j<count_at(t);j++){
   unsigned n=t*TILE+j+1;
   uint32_t den[5],q[10],rem[5];
   copy(den,scale,5);add(den,state,5);div5(b->num[j],den,q,rem);
   uint64_t dh=((uint64_t)den[4]<<12)|(den[3]>>20);
   uint64_t rh=((uint64_t)rem[4]<<12)|(rem[3]>>20);
   if(dh<=rh+1){
    int rc=tight(n,b->peak,den,rem);
    if(rc){fail(rc);return;}
   }
   mod_fixed(q,state);
#ifdef DECIMAL_TRACE
   copy(states_trace[n-1],state,5);
#endif
   if(n>40){unsigned bit=n-41;result[bit/8]|=(digit(state)&1)<<(7-bit%8);}
#ifdef INJECT
   if(n==75){fail(INJECT);return;}
#endif
  }
  publish(2,t);
 }
}
static void wipe_tiles(void){
 volatile unsigned char *p=(volatile unsigned char*)primes;
 for(size_t i=0;i<sizeof primes;i++)p[i]=0;
 p=(volatile unsigned char*)nums;
 for(size_t i=0;i<sizeof nums;i++)p[i]=0;
}
// Single caller, 128-bit numerical keys. Discard all output on nonzero return.
static int pipeline(unsigned bytes){
 if(!bytes||bytes>MAX_BYTES)return -1;
 if(!(key[0]|key[1]|key[2]|key[3]))return reference_generate(bytes,128);
 overflow=0;initialize();if(overflow)return -2;
 if(grid_init())return overflow?-2:reference_generate(bytes,128);
 state_reset();
 for(unsigned i=0;i<10;i++){copy(thresholds[i],band,5);mul_small(thresholds[i],5,i);}
 for(unsigned i=0;i<bytes;i++)result[i]=0;
 total=8*bytes+40;tiles=(total+TILE-1)/TILE;
 for(unsigned i=0;i<3;i++)atomic_store(&done[i][0],0);
 atomic_store(&stop,0);
#ifdef PARK
 for(int i=0;i<4;i++)if(sem_init(&gate[i],0,i%2?0:SLOTS)){
  while(i)sem_destroy(&gate[--i]);
  return -3;
 }
#endif
 pthread_t a,b;
 if(pthread_create(&a,NULL,prime_job,NULL)){
#ifdef PARK
  for(int i=0;i<4;i++)sem_destroy(&gate[i]);
#endif
  return -3;
 }
 if(pthread_create(&b,NULL,num_job,NULL))fail(-3);
 else{
  consume();
  if(pthread_join(b,NULL))abort();
 }
 if(pthread_join(a,NULL))abort();
#ifdef PARK
 for(int i=0;i<4;i++)if(sem_destroy(&gate[i]))abort();
#endif
 wipe_tiles();
 int rc=atomic_load(&stop);
 if(rc>0){reruns++;return reference_generate(bytes,128);}
 return rc;
}
