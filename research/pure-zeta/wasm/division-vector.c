#include "state-kernel.c"
static uint32_t vector[30];
uint32_t* vector_ptr(void){return vector;}
void vector_div(void){div5(vector,vector+10,vector+15,vector+25);}
