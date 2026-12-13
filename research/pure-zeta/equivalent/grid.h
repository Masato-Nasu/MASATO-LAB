// Bound relative loss for the product of <=10 positive factors >=1.
// The exact product is n^(k/2^130) < 32. Use the same directed remainder.
static uint32_t widths[9][256];
static int grid_init(void){
 for(unsigned i=0;i<=8;i++)for(unsigned j=0;j<(i?256:4);j++){
  I z=exp_table[i][j];U w=minus(z.hi,z.lo);
  if(cmp(w.w,small(1u<<22).w,8)>0)return 1;
  widths[i][j]=w.w[0];
 }
 return overflow;
}
static int grid_prime(I t,U *lo,uint32_t *width){
 unsigned integer=t.lo.w[7];
 if(integer>3)return 1;
 U p=exp_table[0][integer].lo;
 uint32_t loss=widths[0][integer];
 for(unsigned i=1;i<=8;i++){
  unsigned j=(t.lo.w[(224-8*i)/32]>>((224-8*i)%32))&255;
  if(j){
   p=mul(p,exp_table[i][j].lo,0);
   loss+=widths[i][j]+1;
  }
 }
 U g=t.lo;zero(g.w,5);
 I r=exp_remainder((I){minus(t.lo,g),minus(t.hi,g)});
 U w=minus(r.hi,r.lo);
 if(cmp(w.w,small(1u<<22).w,8)>0)return 1;
 *lo=mul(p,r.lo,0);
#ifdef RELATIVE_LOSS
 *width=loss+w.w[0]+1; // relative loss in units of 2^-224
#else
 *width=32u*(loss+w.w[0]+1);
#endif
 return *width>(1u<<22);
}
