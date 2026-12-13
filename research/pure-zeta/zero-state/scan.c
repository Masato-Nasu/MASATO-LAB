#include <stdio.h>
#define DECIMAL_TRACE
#include "../wasm/full-engine-public-log.c"
int main(void){
 while(fread(key,4,4,stdin)==4){
  int rc=generate(65536,128);
  if(rc){fprintf(stderr,"status=%d\n",rc);return 1;}
  uint32_t count=0,first=0;
  for(unsigned i=0;i<524328;i++){
   uint32_t *s=states_trace[i];
   if(!(s[0]|s[1]|s[2]|s[3]|s[4])){
    if(!count)first=i+1;
    count++;
   }
  }
  if(fwrite(&first,4,1,stdout)!=1||fwrite(&count,4,1,stdout)!=1||fwrite(result,1,65536,stdout)!=65536)return 2;
  clear_private(65536);
 }
 return ferror(stdin)||fflush(stdout);
}
