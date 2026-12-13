/* Exact remainder modulo D=10^40 for x<2^192. Barrett reciprocal
 * m=floor(2^192/D), so floor(x*m/2^192) is at most one below floor(x/D).
 * Generic division remains available for larger input or invariant failure. */
#ifdef DECIMAL_NATIVE_MOD64
/* Same reciprocal and correction, with 64-bit limbs and exact 128-bit products.
 * For x<2^192 the reciprocal estimate is no more than one too small. */
static int mod64_try(const uint32_t*x,uint32_t*r){
 if(x[6]|x[7]|x[8]|x[9])return 0;
 uint64_t a[3],d[3],v[3],p[3];
 for(unsigned i=0;i<3;i++)a[i]=(uint64_t)x[2*i]|((uint64_t)x[2*i+1]<<32);
 d[0]=(uint64_t)scale[0]|((uint64_t)scale[1]<<32);
 d[1]=(uint64_t)scale[2]|((uint64_t)scale[3]<<32);d[2]=scale[4];
 const uint64_t m=0x08b61313bbabce2cull;
 __uint128_t carry=0;
 for(unsigned i=0;i<3;i++){__uint128_t z=(__uint128_t)a[i]*m+carry;carry=z>>64;}
 uint64_t q=(uint64_t)carry;carry=0;
 for(unsigned i=0;i<3;i++){__uint128_t z=(__uint128_t)d[i]*q+carry;p[i]=(uint64_t)z;carry=z>>64;}
 if(carry)return 0;
 unsigned borrow=0;
 for(unsigned i=0;i<3;i++){__uint128_t z=(__uint128_t)p[i]+borrow;v[i]=a[i]-(uint64_t)z;borrow=(__uint128_t)a[i]<z;}
 if(borrow||v[2]>>32)return 0;
 for(unsigned i=0;i<5;i++)r[i]=(uint32_t)(v[i/2]>>(32*(i%2)));
 if(cmp(r,scale,5)>=0)sub(r,scale,5);
 return cmp(r,scale,5)<0;
}
#endif
static void mod_fixed(const uint32_t*x,uint32_t*r){
#ifdef DECIMAL_NATIVE_MOD64
 if(mod64_try(x,r))return;
#endif
 uint32_t q[10],p[8]={0},t[7]={0},v[7]={0};
 if(x[6]|x[7]|x[8]|x[9]){div5(x,scale,q,r);return;}
 const uint32_t m[2]={0xbbabce2cu,0x08b61313u};
 for(unsigned j=0;j<2;j++){
  uint64_t c=0;
  for(unsigned i=0;i<6;i++){uint64_t z=(uint64_t)x[i]*m[j]+p[i+j]+c;p[i+j]=(uint32_t)z;c=z>>32;}
  p[6+j]=(uint32_t)c;
 }
 for(unsigned j=0;j<2;j++){
  uint64_t c=0;
  for(unsigned i=0;i<5;i++){uint64_t z=(uint64_t)scale[i]*p[6+j]+t[i+j]+c;t[i+j]=(uint32_t)z;c=z>>32;}
  t[5+j]=(uint32_t)c;
 }
 copy(v,x,6);
 if(cmp(v,t,7)<0){div5(x,scale,q,r);return;}
 sub(v,t,7);
 if(v[5]|v[6]){div5(x,scale,q,r);return;}
 if(cmp(v,scale,5)>=0)sub(v,scale,5);
 if(cmp(v,scale,5)>=0){div5(x,scale,q,r);return;}
 copy(r,v,5);
}
