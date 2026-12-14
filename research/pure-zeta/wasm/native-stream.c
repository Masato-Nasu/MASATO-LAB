/* Research-only persistent numeric engine. Public synthetic tests only.
 * Request: little-endian uint32 byte count + four little-endian key limbs.
 * Reply: little-endian int32 status, then exactly byte count bytes if status 0.
 * Any nonzero status carries no usable output. No file format change. */
#include <stdio.h>
#include <stdlib.h>
#if defined(DECIMAL_STREAM_PIPELINE)
#include "../pipeline/flow.h"
#elif defined(DECIMAL_STREAM_LOWER)
#define GRID_LOWER
#define RELATIVE_LOSS
#include "../equivalent/candidate.h"
#else
#include "full-engine-public-log.c"
#endif

static uint32_t decode32(const uint8_t *p){
 return (uint32_t)p[0]|((uint32_t)p[1]<<8)|((uint32_t)p[2]<<16)|((uint32_t)p[3]<<24);
}
static void wipe(void *ptr,size_t n){
 volatile uint8_t *p=ptr;while(n--)*p++=0;
}
int main(void){
 uint8_t request[20],reply[4];
 /* Avoid retaining request/reply bytes in C stdio buffers. */
 if(setvbuf(stdin,NULL,_IONBF,0)||setvbuf(stdout,NULL,_IONBF,0))return 2;
 for(;;){
  size_t n=fread(request,1,sizeof request,stdin);
  if(n==0&&feof(stdin))return 0;
  if(n!=sizeof request){wipe(request,sizeof request);return 3;}
  uint32_t bytes=decode32(request);
  if(!bytes||bytes>MAX_BYTES){wipe(request,sizeof request);return 4;}
  for(unsigned i=0;i<4;i++)key[i]=decode32(request+4+i*4);
  wipe(request,sizeof request);
#ifdef DECIMAL_STREAM_PIPELINE
  int status=pipeline(bytes);
#else
  int status=generate(bytes,128);
#endif
  uint32_t u=(uint32_t)status;
  for(unsigned i=0;i<4;i++)reply[i]=(uint8_t)(u>>(8*i));
  int ok=fwrite(reply,1,sizeof reply,stdout)==sizeof reply;
  if(ok&&status==0)ok=fwrite(result,1,bytes,stdout)==bytes;
  clear_private(bytes);
  if(!ok||fflush(stdout))return 5;
 }
}
