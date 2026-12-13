#include <stdio.h>
#include "../wasm/full-engine-public-log.c"
int main(void){
 uint32_t keys[2][4]={{0xd213fec1,0x237614af,0x31257acd,0xf12a53ae},
                      {0x8123651a,0x8933ce21,0x671542ab,0x54762134}};
 for(int i=0;i<2;i++){
  copy(key,keys[i],4);
  int rc=generate(65536,128);
  if(rc){fprintf(stderr,"status=%d\n",rc);return 4;}
  if(fwrite(states_trace,20,524328,stdout)!=524328||fwrite(result,1,65536,stdout)!=65536)return 2;
  clear_private(65536);
 }
 return fflush(stdout)!=0;
}
