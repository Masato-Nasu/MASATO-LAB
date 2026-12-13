/* DECIMAL LOOP research: full key-dependent 224-bit interval engine.
 * Any uncertified step fails closed; caller must use higher-precision reference.
 * Only public logarithms and exponential tables persist as reusable state. */
#define input_ptr state_input_ptr
#define output_ptr state_output_ptr
#define bits_ptr state_bits_ptr
#define capacity state_capacity
#define reset state_reset
#define run_batch state_run_batch
#include "state-kernel.c"
#include "mod-fixed.h"
#undef input_ptr
#undef output_ptr
#undef bits_ptr
#undef capacity
#undef reset
#undef run_batch
#define MAX_BYTES 69634u
#define MAX_STEPS (8u*MAX_BYTES+40u)
#define PRIME_CAP 50000u
typedef struct {uint32_t w[8];} U;
typedef struct {U lo,hi;} I;
#include "public-log-table.h"
#ifdef DECIMAL_CAPTURE
static uint32_t numerators[MAX_STEPS][10];
#endif
static U one;
// Every proper factor of n is <= n/2. Values above half the block
// are never read by another step, so retain only the reusable prefix.
#define POWER_CAP (MAX_STEPS/2+1)
static I powers[POWER_CAP],exp_table[9][256];
static uint32_t factors[MAX_STEPS+1],prime_index[MAX_STEPS+1];
static uint8_t result[MAX_BYTES];
static uint32_t key[4],s75[10],five75[6],thresholds[10][5];
static int ready;
#ifdef DECIMAL_PIPELINE
static _Thread_local int overflow;
#else
static int overflow;
#endif
#ifdef DECIMAL_TRACE
// Test-only trace, deliberately omitted from the ordinary WASM module.
static uint32_t states_trace[MAX_STEPS][5];
uint32_t* trace_ptr(void){return &states_trace[0][0];}
#endif
uint32_t* key_ptr(void){return key;}
uint8_t* result_ptr(void){return result;}
uint32_t max_bytes(void){return MAX_BYTES;}
static U small(unsigned x){U r={{0}};r.w[0]=x;return r;}
static int iszero(U a){return cmp(a.w,small(0).w,8)==0;}
static U plus(U a,U b){U old=a;add(a.w,b.w,8);if(cmp(a.w,old.w,8)<0)overflow=1;return a;}
static U minus(U a,U b){if(cmp(a.w,b.w,8)<0){overflow=1;return small(0);}sub(a.w,b.w,8);return a;}
static U times(U a,unsigned k){if(mul_small(a.w,8,k))overflow=1;return a;}
static U divsmall(U a,unsigned k,int up){uint64_t r=0;for(int i=7;i>=0;i--){uint64_t v=(r<<32)|a.w[i];a.w[i]=(uint32_t)(v/k);r=v%k;}if(up&&r)a=plus(a,small(1));return a;}
#ifdef DECIMAL_NATIVE_MUL64
/* Exact same integer product, regrouped into 64-bit limbs. */
static void product64(const uint32_t*a,unsigned an,const uint32_t*b,unsigned bn,uint32_t*t){
 uint64_t x[4]={0},y[4]={0},z[8]={0};
 for(unsigned i=0;i<an;i++)x[i/2]|=(uint64_t)a[i]<<(32*(i%2));
 for(unsigned i=0;i<bn;i++)y[i/2]|=(uint64_t)b[i]<<(32*(i%2));
 unsigned na=(an+1)/2,nb=(bn+1)/2;
 for(unsigned i=0;i<na;i++){
  __uint128_t carry=0;
  for(unsigned j=0;j<nb;j++){
   __uint128_t p=(__uint128_t)x[i]*y[j]+z[i+j]+carry;
   z[i+j]=(uint64_t)p;carry=p>>64;
  }
  z[i+nb]=(uint64_t)carry;
 }
 for(unsigned i=0;i<an+bn;i++)t[i]=(uint32_t)(z[i/2]>>(32*(i%2)));
}
#endif
static void product(const uint32_t*a,unsigned an,const uint32_t*b,unsigned bn,uint32_t*t){
#ifdef DECIMAL_NATIVE_MUL64
 if(an<=8&&bn<=8){product64(a,an,b,bn,t);return;}
#endif
zero(t,an+bn);for(unsigned i=0;i<an;i++){uint64_t c=0;for(unsigned j=0;j<bn;j++){uint64_t v=(uint64_t)a[i]*b[j]+t[i+j]+c;t[i+j]=(uint32_t)v;c=v>>32;}t[i+bn]=(uint32_t)c;}}
static U shift(const uint32_t*t,unsigned n,unsigned b,int up){U out={{0}};unsigned word=b/32,bits=b%32;for(unsigned i=0;i<8;i++){unsigned j=word+i;if(j<n){out.w[i]=t[j]>>bits;if(bits&&j+1<n)out.w[i]|=t[j+1]<<(32-bits);}}unsigned high=word+8;if(bits&&high<n){if(t[high]>>bits)overflow=1;high++;}for(unsigned i=high;i<n;i++)if(t[i])overflow=1;if(up){uint32_t discarded=0;for(unsigned i=0;i<word&&i<n;i++)discarded|=t[i];if(bits&&word<n)discarded|=t[word]&((1u<<bits)-1);if(discarded)out=plus(out,small(1));}return out;}
static U mul(U a,U b,int up){uint32_t t[16];product(a.w,8,b.w,8,t);return shift(t,16,224,up);}
#ifdef DECIMAL_SIMD
#include <wasm_simd128.h>
// Pair the two independent outward-rounded endpoints in i64x2 lanes.
// Each 32x32 product plus a limb and carry fits in an unsigned 64-bit lane.
static I imul(I a,I b){
 v128_t x[8],y[8],t[16];
 const v128_t mask=wasm_i64x2_splat(0xffffffffull);
 for(unsigned i=0;i<8;i++){
  x[i]=wasm_i64x2_make(a.lo.w[i],a.hi.w[i]);
  y[i]=wasm_i64x2_make(b.lo.w[i],b.hi.w[i]);
 }
 for(unsigned i=0;i<16;i++)t[i]=wasm_i64x2_splat(0);
 for(unsigned i=0;i<8;i++){
  v128_t carry=wasm_i64x2_splat(0);
  for(unsigned j=0;j<8;j++){
   v128_t z=wasm_i64x2_add(wasm_i64x2_add(wasm_i64x2_mul(x[i],y[j]),t[i+j]),carry);
   t[i+j]=wasm_v128_and(z,mask);
   carry=wasm_u64x2_shr(z,32);
  }
  t[i+8]=carry;
 }
 uint32_t lo[16],hi[16];
 for(unsigned i=0;i<16;i++){
  lo[i]=(uint32_t)wasm_i64x2_extract_lane(t[i],0);
  hi[i]=(uint32_t)wasm_i64x2_extract_lane(t[i],1);
 }
 return (I){shift(lo,16,224,0),shift(hi,16,224,1)};
}
#else
#ifdef DECIMAL_NATIVE_CROSS64
/* Exact upper product from lower plus a.lo*(b.hi-b.lo)
 * and b.hi*(a.hi-a.lo). Widths beyond one word use baseline. */
static void add_word_product(uint32_t*t,const uint32_t*a,uint32_t b){
 uint64_t carry=0;
 for(unsigned i=0;i<8;i++){uint64_t v=(uint64_t)a[i]*b+t[i]+carry;t[i]=(uint32_t)v;carry=v>>32;}
 for(unsigned i=8;i<16&&carry;i++){uint64_t v=(uint64_t)t[i]+carry;t[i]=(uint32_t)v;carry=v>>32;}
 if(carry)overflow=1;
}
static I imul(I a,I b){
 U da=minus(a.hi,a.lo),db=minus(b.hi,b.lo);
 uint32_t wide=0;for(unsigned i=1;i<8;i++)wide|=da.w[i]|db.w[i];
 if(wide)return (I){mul(a.lo,b.lo,0),mul(a.hi,b.hi,1)};
 uint32_t t[16];product(a.lo.w,8,b.lo.w,8,t);
 U lo=shift(t,16,224,0);
 add_word_product(t,a.lo.w,db.w[0]);add_word_product(t,b.hi.w,da.w[0]);
 return (I){lo,shift(t,16,224,1)};
}
#else
static I imul(I a,I b){return (I){mul(a.lo,b.lo,0),mul(a.hi,b.hi,1)};}
#endif
#endif
static I logratio(unsigned n,unsigned d){if(n==d)return (I){small(0),small(0)};U a=times(one,n-d);I z={divsmall(a,n+d,0),divsmall(a,n+d,1)},z2=imul(z,z),term=z;U lo=small(0),hi=small(0);for(unsigned odd=1;;odd+=2){lo=plus(lo,divsmall(term.lo,odd,0));hi=plus(hi,divsmall(term.hi,odd,1));term=imul(term,z2);if(cmp(term.hi.w,small(2).w,8)<=0)return (I){times(lo,2),times(plus(hi,divsmall(times(term.hi,9),8,1)),2)};}}

static I exp_slow(I t){I unity={one,one};if(iszero(t.hi))return unity;unsigned squares=0;U limit=divsmall(one,2048,0);while(cmp(t.hi.w,limit.w,8)>0){t.lo=divsmall(t.lo,2,0);t.hi=divsmall(t.hi,2,1);squares++;}I term=unity,r=unity;for(unsigned i=1;;i++){term=imul(term,t);term.lo=divsmall(term.lo,i,0);term.hi=divsmall(term.hi,i,1);if(cmp(term.hi.w,small(1).w,8)<=0){r.hi=plus(r.hi,times(term.hi,2));break;}r.lo=plus(r.lo,term.lo);r.hi=plus(r.hi,term.hi);}while(squares--)r=imul(r,r);return r;}
// The table covers 64 fractional bits. For 0<=r<=2^-63,
// exp(r)=1+r+r^2/2+r^3/6+R with 0<=R<=r^4/12.
// In the 224-bit scale, R < 1 unit. Use directed rounding.
#ifdef DECIMAL_NARROW_REMAINDER
/* After the residual guard: r <= 2^-63, so its scaled integer
 * uses <=6 limbs (161st bit); r^2 <= 2^-126 uses <=4 limbs.
 * Compute the identical full integer products with leading zero
 * limbs omitted, then apply the original directed shift. */
static I narrow_mul(I a,unsigned an,I b,unsigned bn){
 uint32_t lo[16],hi[16];
 product(a.lo.w,an,b.lo.w,bn,lo);
 product(a.hi.w,an,b.hi.w,bn,hi);
 return (I){shift(lo,an+bn,224,0),shift(hi,an+bn,224,1)};
}
#if defined(DECIMAL_TRACE)
static uint32_t narrow_rng=0x654321abu;
static uint32_t narrow_random(void){
 narrow_rng^=narrow_rng<<13;narrow_rng^=narrow_rng>>17;narrow_rng^=narrow_rng<<5;return narrow_rng;
}
static int same_interval(I a,I b){return cmp(a.lo.w,b.lo.w,8)==0&&cmp(a.hi.w,b.hi.w,8)==0;}
uint32_t narrow_check(void){
 overflow=0;U limit=small(0);limit.w[5]=2;
 for(unsigned i=0;i<10004;i++){
  I r={small(0),small(0)};
  if(i==1)r.hi=limit;
  else if(i==2){r.lo=minus(limit,small(1));r.hi=limit;}
  else if(i==3)r.lo=r.hi=limit;
  else if(i>=4){
   for(unsigned j=0;j<5;j++)r.lo.w[j]=narrow_random();
   r.lo.w[5]=narrow_random()&1;
   r.hi=plus(r.lo,small(narrow_random()));
   if(cmp(r.hi.w,limit.w,8)>0)r.hi=limit;
  }
  I x=imul(r,r),u=narrow_mul(r,6,r,6);
  I z=imul(x,r),v=narrow_mul(u,4,r,6);
  if(overflow||!same_interval(x,u)||!same_interval(z,v))return i+1;
 }
 return 0;
}
#endif
#endif
static I exp_remainder(I r){
 U limit=small(0);limit.w[5]=2;
 if(cmp(r.hi.w,limit.w,8)>0)return exp_slow(r);
#ifdef DECIMAL_NARROW_REMAINDER
 I r2=narrow_mul(r,6,r,6),r3=narrow_mul(r2,4,r,6);
#else
 I r2=imul(r,r),r3=imul(r2,r);
#endif
 U lo=plus(plus(plus(one,r.lo),divsmall(r2.lo,2,0)),divsmall(r3.lo,6,0));
 U hi=plus(plus(plus(one,r.hi),divsmall(r2.hi,2,1)),divsmall(r3.hi,6,1));
 return (I){lo,plus(hi,small(1))};
}
static I exponential(I t){if(iszero(t.hi))return (I){one,one};unsigned integer=t.lo.w[7];if(integer>4){overflow=1;return (I){one,one};}I p=exp_table[0][integer];for(unsigned i=1;i<=8;i++){unsigned b=224-8*i,j=(t.lo.w[b/32]>>(b%32))&255;if(j)p=imul(p,exp_table[i][j]);}U grid=t.lo;zero(grid.w,5);return imul(p,exp_remainder((I){minus(t.lo,grid),minus(t.hi,grid)}));}
static void initialize(void){if(ready)return;one=small(0);one.w[7]=1;for(unsigned i=2;i*i<=MAX_STEPS;i++)if(!factors[i])for(unsigned j=i*i;j<=MAX_STEPS;j+=i)if(!factors[j])factors[j]=i;unsigned idx=0;for(unsigned i=2;i<=MAX_STEPS;i++)if(!factors[i])prime_index[i]=idx++;if(idx!=sizeof(public_logs)/sizeof(public_logs[0])){overflow=1;return;}for(unsigned i=0;i<=8;i++){U step=small(0);unsigned b=224-8*i;step.w[b/32]=1u<<(b%32);I f=exp_slow((I){step,step});exp_table[i][0]=(I){one,one};for(unsigned j=1;j<=(i?255:4);j++)exp_table[i][j]=imul(exp_table[i][j-1],f);}zero(s75,10);s75[0]=1;for(unsigned i=0;i<75;i++)if(mul_small(s75,10,10))overflow=1;zero(five75,6);five75[0]=1;for(unsigned i=0;i<75;i++)if(mul_small(five75,6,5))overflow=1;if(!overflow)ready=1;}
// Each table entry L certifies L <= 2^224*ln(p) < L+1.
// Reuse key*L for the upper endpoint: key*(L+1)=key*L+key.
static I keylog_public(unsigned n,unsigned shiftbits){
 unsigned idx=prime_index[n];
 if(idx>=sizeof(public_logs)/sizeof(public_logs[0])){overflow=1;return (I){small(0),small(0)};}
 uint32_t t[12];product(key,4,public_logs[idx].w,8,t);
 U lo=shift(t,12,shiftbits,0);
 uint32_t k[12]={0};copy(k,key,4);add(t,k,12);
 return (I){lo,shift(t,12,shiftbits,1)};
}
// 10^75 = 2^75 * 5^75. Cancel 75 of the 224 binary scale bits
// before multiplying; the remaining shift is 149 = 4*32 + 21.
static void coefficient_extract(const uint32_t*t,uint32_t*a){
 for(unsigned i=0;i<10;i++)a[i]=(t[i+4]>>21)|(t[i+5]<<11);
 if((t[14]>>21)||t[15])overflow=1;
}
// Both endpoints have the same scale. Compute the full lower product once,
// then add the exact product of the interval width. A single-word width
// needs only eight limb multiplications; wider intervals use the reference.
static void coefficients(I v,const uint32_t*sc,uint32_t*a,uint32_t*upper){
 uint32_t t[16];product(v.lo.w,8,sc,8,t);coefficient_extract(t,a);
 U width=minus(v.hi,v.lo);
 uint32_t wide=0;for(unsigned i=1;i<8;i++)wide|=width.w[i];
 if(wide){product(v.hi.w,8,sc,8,t);}
 else{
  uint64_t carry=0;
  for(unsigned i=0;i<8;i++){
   uint64_t p=(uint64_t)sc[i]*width.w[0]+t[i]+carry;
   t[i]=(uint32_t)p;carry=p>>32;
  }
  for(unsigned i=8;i<16&&carry;i++){
   uint64_t p=(uint64_t)t[i]+carry;t[i]=(uint32_t)p;carry=p>>32;
  }
  if(carry)overflow=1;
 }
 coefficient_extract(t,upper);
}
/* Return 0 only for fully certified output. Positive index = unresolved step;
 * negative = invalid parameters or overflow. Do not use partial output. */
int generate(uint32_t bytes,uint32_t keybits){
 if(bytes<1||bytes>MAX_BYTES||keybits<1||keybits>128)return -1;
 for(unsigned i=keybits;i<128;i++)if(key[i/32]&(1u<<(i%32)))return -1;
 overflow=0;initialize();if(overflow)return -2;
 state_reset();for(unsigned i=0;i<10;i++){copy(thresholds[i],band,5);mul_small(thresholds[i],5,i);}for(unsigned i=0;i<bytes;i++)result[i]=0;
 unsigned steps=8*bytes+40;int zero_key=!(key[0]|key[1]|key[2]|key[3]);powers[1]=(I){one,one};
 for(unsigned n=1;n<=steps;n++){
  uint64_t square=(uint64_t)n*n;uint32_t sq[2]={(uint32_t)square,(uint32_t)(square>>32)},sc[12],a[10],upper[10];
  if(n==1||zero_key){product(s75,10,sq,2,sc);if(sc[10]||sc[11])return -2;copy(a,sc,10);copy(upper,sc,10);}else{
   unsigned p=factors[n];I current;if(p)current=imul(powers[p],powers[n/p]);else{current=exponential(keylog_public(n,keybits+2));}
   if(n<=steps/2)powers[n]=current;
   product(five75,6,sq,2,sc);
#ifdef DECIMAL_LAZY_UPPER
   // If the high 224 bits agree, width < 2^32. sc=5^75*n^2 < 2^215.
   // After >>149 and *100000 the numerator spread is < 2^115.
   // Compare the top 36 bits of den and rem, allowing one borrow.
   if(cmp(current.lo.w+1,current.hi.w+1,7)==0 && current.lo.w[0]<=current.hi.w[0]){
    uint32_t t[16],den0[5],q0[10],rem0[5];
    product(current.lo.w,8,sc,8,t);coefficient_extract(t,a);
    if(overflow||mul_small(a,10,100000))return -2;
    copy(den0,scale,5);add(den0,state,5);div5(a,den0,q0,rem0);
    if(den0[4]>rem0[4]+1 ||
       (den0[4]==rem0[4] && (den0[3]>>20)>(rem0[3]>>20)+1)){
     mod_fixed(q0,state);
     goto certified;
    }
   }
#endif
   coefficients(current,sc,a,upper);
  }
  if(overflow)return -2;
  uint32_t den[5],q[10],rem[5];copy(den,scale,5);add(den,state,5);
  if(mul_small(a,10,100000)||mul_small(upper,10,100000))return -2;
  div5(a,den,q,rem);
  if(cmp(a,upper,10)!=0){
   sub(upper,a,10);uint32_t room[5];copy(room,den,5);sub(room,rem,5);
   for(unsigned j=5;j<10;j++)if(upper[j])return (int)n;
   if(cmp(upper,room,5)>=0)return (int)n;
  }
  mod_fixed(q,state);
#ifdef DECIMAL_LAZY_UPPER
 certified: ;
#endif
#ifdef DECIMAL_CAPTURE
  copy(numerators[n-1],a,10);
#endif
#ifdef DECIMAL_TRACE
  copy(states_trace[n-1],state,5);
#endif
  if(n>40){unsigned lo=0,hi=10;while(hi-lo>1){unsigned mid=(lo+hi)/2;if(cmp(state,thresholds[mid],5)>=0)lo=mid;else hi=mid;}unsigned d=lo;unsigned b=n-41;result[b>>3]|=(d&1)<<(7-(b&7));}
 }
 return 0;
}

// Clear persistent key-dependent arrays after copying a completed block.
// Volatile byte stores prevent dead-store elimination; this is not a
// guarantee of erasure of stack/register copies or browser engine memory.
void clear_private(uint32_t bytes){
 if(bytes>MAX_BYTES)bytes=MAX_BYTES;
 volatile unsigned char *p=(volatile unsigned char*)powers;
 unsigned n=((8*bytes+40)/2+1)*sizeof(I);
 for(unsigned i=0;i<n;i++)p[i]=0;
 p=(volatile unsigned char*)key;for(unsigned i=0;i<sizeof(key);i++)p[i]=0;
 p=(volatile unsigned char*)result;for(unsigned i=0;i<sizeof(result);i++)p[i]=0;
 p=(volatile unsigned char*)state;for(unsigned i=0;i<sizeof(state);i++)p[i]=0;
#ifdef DECIMAL_TRACE
 p=(volatile unsigned char*)states_trace;for(unsigned i=0;i<(8*bytes+40)*5*sizeof(uint32_t);i++)p[i]=0;
#endif
}
