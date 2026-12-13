#include <stdio.h>
#define DECIMAL_CAPTURE
#define DECIMAL_TRACE
static unsigned int gaps[524328][4];
#include "capture.h"
int main(void){
 uint32_t keys[2][4]={{0xd213fec1,0x237614af,0x31257acd,0xf12a53ae},{0x8123651a,0x8933ce21,0x671542ab,0x54762134}};
 for(unsigned i=0;i<2;i++){
  copy(key,keys[i],4);
  if(generate(65536,128))return 1;
  if(fwrite(numerators,40,524328,stdout)!=524328||fwrite(states_trace,20,524328,stdout)!=524328||fwrite(gaps,16,524328,stdout)!=524328)return 2;
  clear_private(65536);
 }
 return fflush(stdout)!=0;
}
