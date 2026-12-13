#include "state-kernel.c"
#include "mod-fixed.h"
static uint32_t values[1024*10],results[1024*5];
uint32_t *values_ptr(void){return values;}
uint32_t *results_ptr(void){return results;}
int mod_batch(unsigned n,unsigned mode){if(n>1024)return -1;for(unsigned i=0;i<n;i++){uint32_t q[10];if(mode)mod_fixed(values+10*i,results+5*i);else div5(values+10*i,scale,q,results+5*i);}return 0;}
