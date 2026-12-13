#include <stdio.h>
#define DECIMAL_TRACE
#include "../wasm/full-engine-public-log.c"
static uint8_t digits[524288][3];
int main(void){
 while(fread(key,4,4,stdin)==4){
  if(generate(65536,128))return 1;
  uint32_t unit[5]={1},table[100][5];
  for(int i=0;i<38;i++)if(mul_small(unit,5,10))return 2;
  for(int i=0;i<100;i++){copy(table[i],unit,5);if(mul_small(table[i],5,i))return 3;}
  for(unsigned b=0;b<524288;b++){
   uint32_t *x=states_trace[b+40];
   unsigned l=0,h=100;
   while(l+1<h){unsigned m=(h+l)/2;if(cmp(x,table[m],5)>=0)l=m;else h=m;}
   digits[b][0]=l/10;digits[b][1]=l%10;
   uint64_t last=x[0];for(int j=1;j<5;j++)last+=6ull*x[j];
   digits[b][2]=last%10;
   if((l/10%2)!=((result[b/8]>>(7-b%8))&1))return 4;
  }
  if(fwrite(digits,1,sizeof digits,stdout)!=sizeof digits)return 5;
  clear_private(65536);
 }
 return ferror(stdin)||fflush(stdout);
}
