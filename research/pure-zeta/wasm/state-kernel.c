/* Research: exact DECIMAL LOOP state update from precomputed coefficients A.
 * A=floor(10^75*n^alpha), state=floor(10^40*x). No floating point.
 * Full power generation is not implemented. Public test vectors only. */
#include <stdint.h>
#define CAP 1024
#define N 10
static uint32_t input[CAP*N],output[CAP*5],bits[CAP],state[5],scale[5],band[5];
uint32_t *input_ptr(void){return input;}
uint32_t *output_ptr(void){return output;}
uint32_t *bits_ptr(void){return bits;}
uint32_t capacity(void){return CAP;}
static void zero(uint32_t*a,unsigned n){for(unsigned i=0;i<n;i++)a[i]=0;}
static void copy(uint32_t*a,const uint32_t*b,unsigned n){for(unsigned i=0;i<n;i++)a[i]=b[i];}
static uint32_t mul_small(uint32_t*a,unsigned n,uint32_t k){uint64_t c=0;for(unsigned i=0;i<n;i++){uint64_t z=(uint64_t)a[i]*k+c;a[i]=(uint32_t)z;c=z>>32;}return (uint32_t)c;}
static int cmp(const uint32_t*a,const uint32_t*b,unsigned n){while(n--){if(a[n]!=b[n])return a[n]>b[n]?1:-1;}return 0;}
static void sub(uint32_t*a,const uint32_t*b,unsigned n){uint64_t c=0;for(unsigned i=0;i<n;i++){uint64_t t=(uint64_t)b[i]+c;uint32_t old=a[i];a[i]=old-(uint32_t)t;c=(uint64_t)old<t;}}
static void add(uint32_t*a,const uint32_t*b,unsigned n){uint64_t c=0;for(unsigned i=0;i<n;i++){uint64_t z=(uint64_t)a[i]+b[i]+c;a[i]=(uint32_t)z;c=z>>32;}}
#ifdef DECIMAL_RECIPROCAL_DIV
/* m=floor((2^64-1)/d). High half of t*m underestimates
 * floor(t/d) by at most one; exact residual corrects it. */
static uint64_t reciprocal_estimate(uint64_t t,uint64_t m){
 uint64_t a=(uint32_t)t,b=t>>32,c=(uint32_t)m,d=m>>32;
 uint64_t p=a*c,x=a*d,y=b*c;
 return b*d+(x>>32)+(y>>32)+(((p>>32)+(uint32_t)x+(uint32_t)y)>>32);
}
#endif
#ifdef DECIMAL_NATIVE_DIV64
#include <gmp.h>
_Static_assert(GMP_NUMB_BITS==64 && GMP_NAIL_BITS==0,"64-bit GMP limbs required");
static void div5_native(const uint32_t*a,const uint32_t*v,uint32_t*q,uint32_t*r){
 mp_limb_t u[5],d[3],z[5]={0},rem[3]={0};
 for(unsigned i=0;i<5;i++)u[i]=(uint64_t)a[2*i]|((uint64_t)a[2*i+1]<<32);
 d[0]=(uint64_t)v[0]|((uint64_t)v[1]<<32);
 d[1]=(uint64_t)v[2]|((uint64_t)v[3]<<32);
 d[2]=v[4];
 unsigned n=5;while(n&&!u[n-1])n--;
 if(n<3){for(unsigned i=0;i<n;i++)rem[i]=u[i];}
 else mpn_tdiv_qr(z,rem,0,u,n,d,3);
 for(unsigned i=0;i<5;i++){q[2*i]=(uint32_t)z[i];q[2*i+1]=(uint32_t)(z[i]>>32);}
 for(unsigned i=0;i<5;i++)r[i]=(uint32_t)(rem[i/2]>>(32*(i%2)));
}
#endif
/* Normalized base-2^32 division with five-limb divisor. */
static void div5(const uint32_t*a,const uint32_t*v,uint32_t*q,uint32_t*r){
#ifdef DECIMAL_NATIVE_DIV64
 if(v[4]){div5_native(a,v,q,r);return;}
#endif
 uint32_t u[N+1],w[5];zero(q,N);unsigned n=N;while(n&&a[n-1]==0)n--;
 if(n<5){zero(r,5);copy(r,a,n);return;}
 unsigned s=__builtin_clz(v[4]);uint32_t c=0;
 for(unsigned i=0;i<5;i++){uint64_t z=((uint64_t)v[i]<<s)|c;w[i]=(uint32_t)z;c=z>>32;}
#ifdef DECIMAL_RECIPROCAL_DIV
 uint64_t reciprocal=UINT64_MAX/w[4];
#endif
 c=0;for(unsigned i=0;i<n;i++){uint64_t z=((uint64_t)a[i]<<s)|c;u[i]=(uint32_t)z;c=z>>32;}u[n]=c;
 for(int j=(int)n-5;j>=0;j--){
  uint64_t top=((uint64_t)u[j+5]<<32)|u[j+4];
#ifdef DECIMAL_RECIPROCAL_DIV
  uint64_t qh=reciprocal_estimate(top,reciprocal),rh=top-qh*w[4];
  if(rh>=w[4]){qh++;rh-=w[4];}
#else
  uint64_t qh=top/w[4],rh=top%w[4];
#endif
  if(qh>=0x100000000ull){qh=0xffffffffull;rh=top-qh*w[4];}
  while(rh<0x100000000ull&&qh*w[3]>(rh<<32)+u[j+3]){--qh;rh+=w[4];}
  uint64_t carry=0,borrow=0;
  for(unsigned i=0;i<5;i++){uint64_t p=qh*w[i]+carry;carry=p>>32;uint64_t t=(uint32_t)p+borrow;uint32_t old=u[j+i];u[j+i]=old-(uint32_t)t;borrow=(uint64_t)old<t;}
  uint64_t t=carry+borrow;uint32_t old=u[j+5];u[j+5]=old-(uint32_t)t;
  if((uint64_t)old<t){--qh;carry=0;for(unsigned i=0;i<5;i++){uint64_t z=(uint64_t)u[j+i]+w[i]+carry;u[j+i]=(uint32_t)z;carry=z>>32;}u[j+5]+=(uint32_t)carry;}
  q[j]=(uint32_t)qh;
 }
 for(unsigned i=0;i<5;i++)r[i]=s?(u[i]>>s)|(i<4?u[i+1]<<(32-s):0):u[i];
}
void reset(void){zero(scale,5);scale[0]=1;for(unsigned i=0;i<40;i++)mul_small(scale,5,10);zero(band,5);band[0]=1;for(unsigned i=0;i<39;i++)mul_small(band,5,10);copy(state,band,5);mul_small(state,5,5);}
int run_batch(uint32_t count){if(count>CAP||!scale[4])return -1;for(unsigned i=0;i<count;i++){
 uint32_t a[N],den[5],q[N],tmp[N],rem[5],digit[5];copy(a,input+i*N,N);if(mul_small(a,N,100000))return -2;
 copy(den,scale,5);add(den,state,5);div5(a,den,q,rem);div5(q,scale,tmp,state);
 copy(output+i*5,state,5);copy(digit,state,5);unsigned d=0;while(cmp(digit,band,5)>=0){sub(digit,band,5);d++;}bits[i]=d&1;
 }return 0;}
