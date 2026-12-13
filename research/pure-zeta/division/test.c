#include <stdio.h>
#include <string.h>
#include "../wasm/state-kernel.c"
#include "fixed.h"
int main(void){
 gmp_randstate_t rng;gmp_randinit_mt(rng);gmp_randseed_ui(rng,101547);
 mpz_t x,d,D,q,r,z;mpz_inits(x,d,D,q,r,z,NULL);mpz_ui_pow_ui(D,10,40);
 for(unsigned i=0;i<1000000;i++){
  uint32_t a[10]={0},v[5]={0},qq[10],rr[5];size_t count;
  mpz_urandomm(d,rng,D);mpz_add(d,d,D);
  if(i%7==0)mpz_set(d,D);
  if(i%7==1){mpz_mul_ui(d,D,2);mpz_sub_ui(d,d,1);}
  if(i%7==2||i%7==3){mpz_set_ui(d,1);mpz_mul_2exp(d,d,133);mpz_sub_ui(d,d,i%7-2);}
  mpz_urandomb(x,rng,176);
  if(i%13==0||i%13==1){mpz_set_ui(x,1);mpz_mul_2exp(x,x,i%13?64:128);mpz_sub_ui(x,x,1);}
  mpz_mul(x,x,d);
  switch(i%5){
   case 0:mpz_urandomb(x,rng,320);break;
   case 1:mpz_add(x,x,d);mpz_sub_ui(x,x,1);break;
   case 2:mpz_add_ui(x,x,1);break;
   case 3:mpz_urandomm(z,rng,d);mpz_add(x,x,z);break;
  }
  mpz_export(a,&count,-1,4,0,0,x);mpz_export(v,&count,-1,4,0,0,d);mpz_tdiv_qr(q,r,x,d);
  for(int j=0;j<=3;j++){
   fixed_div(a,v,qq,rr,j);
   mpz_import(z,10,-1,4,0,0,qq);if(mpz_cmp(z,q))return 1;
   mpz_import(z,5,-1,4,0,0,rr);if(mpz_cmp(z,r))return 2;
  }
 }
 puts("PASS 1000000 quotient/remainder cases x 4 vs mpz_tdiv_qr");
}
