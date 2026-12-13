#include <stdio.h>
#include <gmp.h>
#include "state-kernel.c"
int main(void){
 gmp_randstate_t rng;gmp_randinit_mt(rng);gmp_randseed_ui(rng,123);
 mpz_t x,d,D,q,r,z;mpz_inits(x,d,D,q,r,z,NULL);mpz_ui_pow_ui(D,10,40);
 for(unsigned i=0;i<50000;i++){
  uint32_t a[10]={0},v[5]={0},qq[10],rr[5];size_t count;
  mpz_urandomm(d,rng,D);mpz_add(d,d,D);
  if(i%5==0)mpz_set(d,D);
  if(i%5==1){mpz_mul_ui(d,D,2);mpz_sub_ui(d,d,1);}
  if(i%3==0)mpz_urandomb(x,rng,320);
  else{mpz_urandomb(x,rng,175);mpz_mul(x,x,d);if(i%3==1){mpz_add(x,x,d);mpz_sub_ui(x,x,1);}}
  mpz_export(a,&count,-1,4,0,0,x);mpz_export(v,&count,-1,4,0,0,d);
  div5(a,v,qq,rr);mpz_tdiv_qr(q,r,x,d);
  mpz_import(z,10,-1,4,0,0,qq);if(mpz_cmp(z,q))return 1;
  mpz_import(z,5,-1,4,0,0,rr);if(mpz_cmp(z,r))return 2;
 }
 mpz_clears(x,d,D,q,r,z,NULL);gmp_randclear(rng);puts("PASS: 50000 exact native division cases");return 0;
}
