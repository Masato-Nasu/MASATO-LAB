from pathlib import Path
import sys
d=Path(sys.argv[1])
s=Path('../pipeline/flow.h').read_text()
start=s.index('static void consume(void)')
end=s.index('static void wipe_tiles')
old=s[start:end]
assert old.count('mod_fixed(q,state);')==1
new=old.replace('consume(void)','prefix_consume(void)').replace('mod_fixed(q,state);','if(reduce_prefix(q,estimate(pair64(q+4)),state)<0){fail(-2);return;}')
(d/'flow.h').write_text(s[:start]+'#include "fast.h"\nstatic int use_prefix=1;\n'+new+s[start:].replace('  consume();','  if(use_prefix)prefix_consume();else consume();'))
s=Path('../pipeline/paired.c').read_text().replace('int rc=opt?pipeline(65536):generate(65536,128);','use_prefix=opt;int rc=pipeline(65536);')
(d/'paired.c').write_text(s)
