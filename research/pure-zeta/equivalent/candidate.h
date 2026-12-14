// Standalone research harness. The reference remains available for retries.
#define generate reference_generate
#define clear_private reference_clear
#include "../wasm/full-engine-public-log.c"
#undef generate
#undef clear_private
#ifdef GRID_LOWER
#include "grid.h"
#endif
static U lower[POWER_CAP];
static unsigned retries;
#ifdef REDUCE_FIRST
// floor(B/h) mod D = floor((B mod (h D))/h). Remainder mod h unchanged.
static void reduce_first(uint32_t *a,const uint32_t *h){
 mp_limb_t b[5],d[3],v[3],m[6],r[5],q[1];
 for(unsigned i=0;i<5;i++)b[i]=a[2*i]|((uint64_t)a[2*i+1]<<32);
 for(unsigned i=0;i<3;i++){
  d[i]=scale[2*i];v[i]=h[2*i];
  if(i<2){d[i]|=(uint64_t)scale[2*i+1]<<32;v[i]|=(uint64_t)h[2*i+1]<<32;}
 }
 mpn_mul_n(m,d,v,3); // 10^80 <= m < 2*10^80: exactly five limbs
 mpn_tdiv_qr(q,r,0,b,5,m,5);
 for(unsigned i=0;i<5;i++){a[2*i]=r[i];a[2*i+1]=r[i]>>32;}
}
#endif
static int attempt(unsigned bytes,unsigned kb){
 overflow=0;initialize();if(overflow)return -2;
 state_reset();
 for(unsigned i=0;i<10;i++){copy(thresholds[i],band,5);mul_small(thresholds[i],5,i);}
 for(unsigned i=0;i<bytes;i++)result[i]=0;
#ifdef GRID_LOWER
 if(grid_init())return 1;
#endif
 uint32_t peak=0;
 const unsigned steps=8*bytes+40;
 for(unsigned n=1;n<=steps;n++){
  U l;
  unsigned p=factors[n];
  if(n==1)l=one;
  else if(p)l=mul(lower[p],lower[n/p],0);
  else{
#ifdef GRID_LOWER
   uint32_t w;
   if(grid_prime(keylog_public(n,kb+2),&l,&w))return n;
   if(w>peak)peak=w;
#else
   I z=exponential(keylog_public(n,kb+2));
   U width=minus(z.hi,z.lo);
   if(cmp(width.w,small(1u<<22).w,8)>0)return n;
   if(width.w[0]>peak)peak=width.w[0];
   l=z.lo;
#endif
  }
  if(n<=steps/2)lower[n]=l;
  uint64_t square=(uint64_t)n*n;
  uint32_t sq[2]={(uint32_t)square,(uint32_t)(square>>32)},sc[8],t[16],a[10],den[5],q[10],rem[5];
  product(five75,6,sq,2,sc);product(l.w,8,sc,8,t);coefficient_extract(t,a);
  if(overflow||mul_small(a,10,100000))return -2;
  copy(den,scale,5);add(den,state,5);
#ifdef REDUCE_FIRST
  reduce_first(a,den);
#endif
  div5(a,den,q,rem);
  // The possible numerator increment is <2^115; require room >=2^116.
  uint64_t dh=((uint64_t)den[4]<<12)|(den[3]>>20);
  uint64_t rh=((uint64_t)rem[4]<<12)|(rem[3]>>20);
  if(dh<=rh+1){
   // Rare close call: re-evaluate the bound using actual prime widths and n.
   uint32_t err=32u*(19u*peak+18u),prod[16]={0},spread[10],room[5];
   product(sc,8,&err,1,prod);coefficient_extract(prod,spread);
   uint32_t unit[10]={1};add(spread,unit,10);
   if(overflow||mul_small(spread,10,100000))return -2;
   copy(room,den,5);sub(room,rem,5);
   if(cmp(spread,room,5)>=0)return n;
  }
#ifdef REDUCE_FIRST
  if(q[5]|q[6]|q[7]|q[8]|q[9]||cmp(q,scale,5)>=0)return -2;
  copy(state,q,5);
#else
  mod_fixed(q,state);
#endif
#ifdef DECIMAL_TRACE
  copy(states_trace[n-1],state,5);
#endif
  if(n>40){
   unsigned lo=0,hi=10;
   while(hi-lo>1){unsigned mid=(lo+hi)/2;if(cmp(state,thresholds[mid],5)>=0)lo=mid;else hi=mid;}
   unsigned b=n-41;result[b/8]|=(lo&1)<<(7-b%8);
  }
 }
 return 0;
}
int generate(uint32_t bytes,uint32_t kb){
 if(!bytes||bytes>MAX_BYTES||kb!=128||!(key[0]|key[1]|key[2]|key[3]))return reference_generate(bytes,kb);
 int rc=attempt(bytes,kb);
 if(rc<=0)return rc;
 retries++;
 return reference_generate(bytes,kb);
}
void clear_private(uint32_t bytes){
 if(bytes<=MAX_BYTES){
  volatile unsigned char *p=(volatile unsigned char*)lower;
  for(unsigned i=0;i<((8*bytes+40)/2+1)*sizeof(U);i++)p[i]=0;
 }
 reference_clear(bytes);
}
