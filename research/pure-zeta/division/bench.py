from pathlib import Path
import sys
d=Path(sys.argv[1])
s=Path('../prefix/replay.c').read_text()
s=s.replace('#include "fast.h"','#include "fast.h"\n#include "fixed.h"')
s=s.replace('uint64_t k=mode==1?early(a[i],h):0;', 'uint64_t k=0;')
s=s.replace('div5(a[i],h,q,r);','if(mode)fixed_div(a[i],h,q,r,mode==2);else div5(a[i],h,q,r);')
s=s.replace('if(!mode)mod_fixed(q,state);','if(0)mod_fixed(q,state);').replace('if(mode==2)k=estimate','k=estimate')
s=s.replace('if(mode)fixed_div(a[i],h,q,r,mode==2);else div5(a[i],h,q,r);','fixed_div(a[i],h,q,r,mode==0?0:mode+1);') if '--refine' in sys.argv else s
(d/'bench.c').write_text(s)
