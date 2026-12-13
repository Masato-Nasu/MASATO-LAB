/* DECIMAL LOOP research: exact unsigned 256-bit products, shifted by 224 bits.
 * No libc, no external imports. Public test vectors only. */
#include <stdint.h>
#define CAP 1024
static uint32_t inputs[CAP*16];
static uint32_t outputs[CAP*8];
static uint32_t status[CAP];
uint32_t *input_ptr(void){return inputs;}
uint32_t *output_ptr(void){return outputs;}
uint32_t *status_ptr(void){return status;}
uint32_t capacity(void){return CAP;}
/* 0 success, 1 overflow. All limbs are little-endian. */
static uint32_t mul_shift(const uint32_t *a,const uint32_t *b,uint32_t *out,uint32_t up){
 uint32_t t[16]={0};
 for(unsigned i=0;i<8;i++){
  uint64_t carry=0;
  for(unsigned j=0;j<8;j++){
   uint64_t sum=(uint64_t)a[i]*b[j]+t[i+j]+carry;
   t[i+j]=(uint32_t)sum;carry=sum>>32;
  }
  t[i+8]=(uint32_t)carry;
 }
 if(t[15])return 1;
 for(unsigned i=0;i<8;i++)out[i]=t[i+7];
 if(up){
  uint32_t discarded=0;for(unsigned i=0;i<7;i++)discarded|=t[i];
  if(discarded){unsigned i=0;while(i<8&&++out[i]==0)i++;if(i==8)return 1;}
 }
 return 0;
}
int run_batch(uint32_t n,uint32_t up){
 if(n>CAP||up>1)return -1;
 for(unsigned i=0;i<n;i++)status[i]=mul_shift(inputs+16*i,inputs+16*i+8,outputs+8*i,up);
 return 0;
}
