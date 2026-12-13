// Only public synthetic keys. CPU certifies each lower numerator before use.
// A failed interval aborts the whole test; never release a partial block.
#define DECIMAL_CAPTURE
#define DECIMAL_TRACE
#include "../wasm/full-engine-public-log.c"
enum { LANES=2, BLOCK=65536, TOTAL=8*BLOCK+40, TILE=256 };
static uint32_t nums[LANES][TOTAL][10],refs[LANES][TOTAL][5];
static uint8_t outputs[LANES][BLOCK];
static int continuous(VkQueue queue,VkSubmitInfo *submit,uint32_t *data,size_t offset){
 uint32_t keys[LANES][4]={{0xd213fec1,0x237614af,0x31257acd,0xf12a53ae},
                         {0x8123651a,0x8933ce21,0x671542ab,0x54762134}};
 uint8_t packed_bytes[LANES][BLOCK]={{0}};
 for(unsigned l=0;l<LANES;l++){
  copy(key,keys[l],4);
  int rc=generate(BLOCK,128);
  if(rc){fprintf(stderr,"CPU certificate failed: %d\n",rc);return 1;}
  memcpy(nums[l],numerators,sizeof nums[l]);
  memcpy(refs[l],states_trace,sizeof refs[l]);
  memcpy(outputs[l],result,BLOCK);
  clear_private(BLOCK);
  state_reset();copy(data+5*l,state,5);
 }
 uint32_t *out=data+offset;
 for(unsigned base=0;base<TOTAL;base+=TILE){
  unsigned valid=TOTAL-base<TILE?TOTAL-base:TILE;
  // The unused tail receives zero numerators. Its outputs are discarded.
  for(unsigned j=0;j<TILE;j++)for(unsigned w=0;w<10;w++)for(unsigned l=0;l<LANES;l++)
   data[5*LANES+(j*10+w)*LANES+l]=j<valid?nums[l][base+j][w]:0;
  memset(out,0xa5,LANES*TILE*5*4);
  CHECK(vkQueueSubmit(queue,1,submit,VK_NULL_HANDLE));CHECK(vkQueueWaitIdle(queue));
  for(unsigned l=0;l<LANES;l++){
   for(unsigned j=0;j<valid;j++){
    unsigned pos=base+j;
    uint32_t *x=out+5*(l*TILE+j);
    if(cmp(x,refs[l][pos],5)){fprintf(stderr,"Mismatch lane=%u n=%u\n",l,pos+1);return 2;}
    if(pos>=40){
     uint32_t tmp[5];copy(tmp,x,5);unsigned d=0;
     while(cmp(tmp,band,5)>=0){sub(tmp,band,5);d++;}
     unsigned b=pos-40;packed_bytes[l][b/8]|=(d&1)<<(7-b%8);
    }
   }
   copy(data+5*l,out+5*(l*TILE+valid-1),5);
  }
 }
 if(memcmp(outputs,packed_bytes,sizeof outputs))return 3;
 puts("PASS: 2 public keys, 2049 dispatches, 1048656 verified states, 131072 bytes host-packed from trace");
 return 0;
}
