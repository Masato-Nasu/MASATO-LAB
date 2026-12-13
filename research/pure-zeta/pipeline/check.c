#include <stdio.h>
#include <string.h>
#define DECIMAL_TRACE
#include "flow.h"
static uint32_t expected[MAX_STEPS][5];
static uint8_t bytes[MAX_BYTES];
static int test(unsigned size,uint32_t *k){
 copy(key,k,4);
 if(reference_generate(size,128))return 1;
 memcpy(expected,states_trace,(size*8+40)*20);
 memcpy(bytes,result,size);
 clear_private(size);
 copy(key,k,4);
 int rc=pipeline(size);
#ifdef INJECT
 if(INJECT<0)return rc==INJECT?0:1;
#endif
 if(rc||memcmp(expected,states_trace,(size*8+40)*20)||memcmp(bytes,result,size))return 2;
 clear_private(size);return 0;
}
int main(void){
 if(pipeline(0)!=-1||pipeline(MAX_BYTES+1)!=-1)return 1;
 uint32_t k[4]={1,2,3,4};
#ifdef INJECT
 if(test(65536,k)||reruns!=(INJECT>0))return 2;
 printf("PASS injected %d at step 75, reruns %u\n",INJECT,reruns);
#else
 uint64_t rng=0x123456789abcdefULL;
 for(unsigned i=0;i<10;i++){
  for(unsigned j=0;j<4;j++){rng^=rng<<13;rng^=rng>>7;rng^=rng<<17;k[j]=(uint32_t)rng;}
  if(i<2){zero(k,4);k[0]=i;}
  if(i==2){zero(k,4);k[3]=0x80000000u;}
  if(i==3)for(unsigned j=0;j<4;j++)k[j]=UINT32_MAX;
  if(test(65536,k))return 3;
 }
 printf("PASS full: 5243280 states and 655360 bytes (1 zero-key reference, 9 pipeline), reruns %u\n",reruns);
 unsigned sizes[]={1,58,59,60,122,123,124,506,507,508,65535,65537,MAX_BYTES};
 unsigned count=0;
 for(unsigned i=0;i<sizeof sizes/sizeof sizes[0];i++){
  if(test(sizes[i],k))return 4;
  count+=sizes[i]*8+40;
 }
 printf("PASS boundary: %u states, reruns %u\n",count,reruns);
 uint32_t unit[5]={1},x[5];
 for(unsigned i=0;i<10;i++){
  copy(x,thresholds[i],5);
  if(digit(x)!=i)return 5;
  add(x,unit,5);if(digit(x)!=i)return 6;
  if(i){copy(x,thresholds[i],5);sub(x,unit,5);if(digit(x)!=i-1)return 7;}
 }
 copy(x,scale,5);sub(x,unit,5);if(digit(x)!=9)return 8;
 puts("PASS 30 digit boundaries");
#endif
}
