#include <stdio.h>
#include <gmp.h>
#include "full-engine-public-log.c"
int main(void){
 state_reset();
 mpz_t x,d,z,r;mpz_inits(x,d,z,r,NULL);mpz_ui_pow_ui(d,10,40);
 gmp_randstate_t rng;gmp_randinit_mt(rng);gmp_randseed_ui(rng,456);
 for(unsigned i=0;i<60000;i++){
  uint32_t a[10]={0},v[5];size_t n;
  if(i%4==0)mpz_urandomb(x,rng,192);
  else if(i%4==1){mpz_urandomb(x,rng,58);mpz_mul(x,x,d);mpz_sub_ui(x,x,mpz_sgn(x)>0);}
  else if(i%4==2){mpz_urandomb(x,rng,58);mpz_mul(x,x,d);mpz_add_ui(x,x,1);}
  else mpz_urandomb(x,rng,320);
  mpz_export(a,&n,-1,4,0,0,x);mod_fixed(a,v);
  mpz_import(z,5,-1,4,0,0,v);mpz_mod(r,x,d);if(mpz_cmp(z,r))return 1;
 }
 puts("PASS: 60000 exact modulo vectors including fallback");
 for(unsigned i=0;i<20000;i++){
  I a={small(0),small(0)},b=a;uint32_t words[8];
  mpz_urandomb(x,rng,226);zero(words,8);mpz_export(words,&(size_t){0},-1,4,0,0,x);copy(a.lo.w,words,8);
  mpz_urandomb(x,rng,226);zero(words,8);mpz_export(words,&(size_t){0},-1,4,0,0,x);copy(b.lo.w,words,8);
  a.hi=plus(a.lo,small(i*1009u));b.hi=plus(b.lo,small(i*7919u));
  if(i%3==0){a.hi.w[2]++;b.hi.w[3]++;}
  I expected={mul(a.lo,b.lo,0),mul(a.hi,b.hi,1)},actual=imul(a,b);
  if(!same_interval(expected,actual)||overflow)return 2;
 }
 puts("PASS: 20000 exact interval endpoint comparisons");
 gmp_randclear(rng);mpz_clears(x,d,z,r,NULL);return 0;
}
