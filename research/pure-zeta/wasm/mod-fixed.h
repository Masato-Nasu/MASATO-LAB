/* Exact remainder modulo D=10^40 for x<2^192. Barrett reciprocal
 * m=floor(2^192/D), so floor(x*m/2^192) is at most one below floor(x/D).
 * Generic division remains available for larger input or invariant failure. */
static void mod_fixed(const uint32_t*x,uint32_t*r){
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
