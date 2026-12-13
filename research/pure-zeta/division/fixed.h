// Research only, x86-64. Requires the original div5 and a nonzero high divisor limb.
#include <stdint.h>
typedef __uint128_t u128;
typedef uint64_t u64;
static inline u64 load2(const uint32_t *p){return p[0]|((u64)p[1]<<32);}
static inline void store2(uint32_t *p,u64 x){p[0]=x;p[1]=x>>32;}
static inline u64 div128(u64 h,u64 l,u64 d,u64 *r){
 u64 q;
 __asm__("divq %4":"=a"(q),"=d"(*r):"a"(l),"d"(h),"r"(d):"cc");
 return q;
}
static inline u128 join64(u64 h,u64 l){return ((u128)h<<64)|l;}
// Subtract the estimated multiple of the normalized 3-word divisor.
// On entry: (high:middle:low) < divisor. Append the next word.
static inline __attribute__((always_inline)) u64 step(u64 *high,u64 *middle,u64 *low,u64 next,
 u64 d2,u64 d1,u64 d0,u64 inv,int rec){
 u64 h=*high,m=*middle,l=*low;
 u64 qhat,r=0;
 if(h>=d2){
  qhat=UINT64_MAX;
 }else if(rec==1){
  // Estimate floor((h*B+m)/d2) to within two from below.
  qhat=h+(u64)(((u128)h*inv+m)>>64);
  u128 residual=join64(h,m)-(u128)qhat*d2;
  if(residual>=d2){qhat++;residual-=d2;}
  if(residual>=d2)qhat++;
 }else qhat=div128(h,m,d2,&r);
 u128 prod0=(u128)qhat*d0;
 u128 prod1=(u128)qhat*d1+(prod0>>64);
 u128 prod2=(u128)qhat*d2+(prod1>>64);
 u128 bottom=join64(l,next), subtr=join64((u64)prod1,(u64)prod0);
 u128 top;
 if(rec>=2&&h<d2)top=(u128)r-(prod1>>64)-(bottom<subtr);
 else top=join64(h,m)-prod2-(bottom<subtr);
 bottom-=subtr;
 // Normalization guarantees at most two add-backs.
 if(rec==3){
  u64 mask=0-(u64)(top>>127);
  u128 old=bottom;bottom+=join64(d1&mask,d0&mask);
  top+=(u128)(d2&mask)+(bottom<old);qhat+=mask;
 }
 for(unsigned i=(rec==3);i<2&&(top>>127);i++){
  qhat--;
  u128 old=bottom;bottom+=join64(d1,d0);top+=(u128)d2+(bottom<old);
 }
 *high=(u64)top;*middle=bottom>>64;*low=(u64)bottom;
 return qhat;
}
static inline __attribute__((always_inline)) void fixed_div(const uint32_t *a,const uint32_t *v,uint32_t *q,uint32_t *r,int rec){
 u64 d0=load2(v),d1=load2(v+2),d2=v[4];
 if(d2<29||d2>58){div5(a,v,q,r);return;}
 unsigned s=__builtin_clzll(d2),t=64-s;
 d2=(d2<<s)|(d1>>t);d1=(d1<<s)|(d0>>t);d0<<=s;
 u64 a0=load2(a),a1=load2(a+2),a2=load2(a+4),a3=load2(a+6),a4=load2(a+8);
 u64 h=a4>>t,m=(a4<<s)|(a3>>t),l=(a3<<s)|(a2>>t);
 u64 ignore,inv=rec==1?div128(~d2,UINT64_MAX,d2,&ignore):0;
 u64 q2=step(&h,&m,&l,(a2<<s)|(a1>>t),d2,d1,d0,inv,rec);
 u64 q1=step(&h,&m,&l,(a1<<s)|(a0>>t),d2,d1,d0,inv,rec);
 u64 q0=step(&h,&m,&l,a0<<s,d2,d1,d0,inv,rec);
 store2(q,q0);store2(q+2,q1);store2(q+4,q2);store2(q+6,0);store2(q+8,0);
 store2(r,(l>>s)|(m<<t));store2(r+2,(m>>s)|(h<<t));r[4]=h>>s;
}
