// Use upper 64-ish bits of h and top 122 bits of b. Exact downward estimate.
// Valid for h in [10^40,2*10^40), q<2^176. Guard every reduction.
typedef __uint128_t Wide;
static inline uint64_t pair64(const uint32_t *a){
 return (uint64_t)a[0]|((uint64_t)a[1]<<32);
}
static inline uint64_t estimate(uint64_t top){
 return ((Wide)top*0x08b61313bbabce2cULL)>>64;
}
static inline uint64_t early(const uint32_t *a,const uint32_t *h){
 uint64_t d=((uint64_t)h[4]<<58)+(pair64(h+2)>>6)+1;
 Wide b=(((Wide)pair64(a+8)<<64)|pair64(a+6))>>6;
 return estimate(b/d);
}
static inline int reduce_prefix(const uint32_t *q,uint64_t k,uint32_t *out){
 const uint64_t d0=0xb9f5610000000000ULL,d1=0x6329f1c35ca4bfabULL,d2=29;
 if(q[6]|q[7]|q[8]|q[9]|(q[5]>>16))return -1;
 Wide p=(Wide)d0*k;
 uint64_t v0=pair64(q),v1=pair64(q+2),v2=pair64(q+4);
 uint64_t x=v0-(uint64_t)p;
 p=(Wide)d1*k+(p>>64)+(v0<x);
 uint64_t y=v1-(uint64_t)p;
 uint64_t z=v2-(d2*k+(p>>64)+(v1<y));
 if(z>=2*d2+1)return -1;
 unsigned correct=z>d2||(z==d2&&(y>d1||(y==d1&&x>=d0)));
 if(correct){
  uint64_t b=x<d0;x-=d0;
  z-=d2+(y<d1+b);y-=d1+b;
  if(z>d2||(z==d2&&(y>d1||(y==d1&&x>=d0))))return -1;
 }
 out[0]=x;out[1]=x>>32;out[2]=y;out[3]=y>>32;out[4]=z;
 return correct;
}
