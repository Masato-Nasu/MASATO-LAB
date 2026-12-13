from pathlib import Path
import sys
d=Path(sys.argv[1])
s=Path('../vk5/bench.c').read_text()
assert s.count('STEPS*10,OUTPUT_WORDS')==1
(d/'bench.c').write_text(s.replace('STEPS*10,OUTPUT_WORDS','STEPS*15,OUTPUT_WORDS').replace('"continuous.h"','"hybrid.h"'))
s=Path('../vk5/feedback.comp').read_text()
s=s.replace('out uint q[10]){','out uint q[10],out uint rem[5]){')
s=s.replace('if(n<5)return;', 'if(n<5){for(int i=0;i<5;i++)rem[i]=a[i];return;}')
s=s.replace('void main(){','void main(){')
assert s.count('q[j]=uint(qh);')==1
s=s.replace('q[j]=uint(qh);\n }','''q[j]=uint(qh);
 }
 // D <= den < 2D so the normalization shift is always 26 or 27.
 for(int i=0;i<5;i++)rem[i]=(u[i]>>s)|(u[i+1]<<(32u-s));''')
s=s.replace('pc.steps*10u;', 'pc.steps*15u;').replace('(n*10u+i)*pc.count','(n*15u+i)*pc.count')
s=s.replace('divide(num,den,q);modFixed(q,x);','''uint rem[5],gap[5];
  divide(num,den,q,rem);
  for(uint i=0u;i<5u;i++)gap[i]=buf.words[pc.count*5u+(n*15u+10u+i)*pc.count+lane];
  subtract(den,rem);
  if(ge(gap,den)){
   buf.words[inputs+(lane*pc.steps+n)*5u+4u]=0xffffffffu;
   return;
  }
  modFixed(q,x);''')
(d/'hybrid.comp').write_text(s)
