from pathlib import Path
import sys,subprocess
d=Path(sys.argv[1])
subprocess.run([sys.executable,'integrate.py',str(d.resolve())],cwd='../prefix',check=True)
p=d/'flow.h'
s=p.read_text()
# Only use the atomic prefix path in this harness. Prime ring stays at 8.
s=s[:s.index('static void consume(void)')]+s[s.index('static void wipe_tiles'):]
s=s.replace('if(use_prefix)prefix_consume();else consume();','prefix_consume();')
s=s.replace('static NumTile nums[SLOTS];','static unsigned depth=8;\nstatic NumTile nums[32];')
s=s.replace('nums[t%SLOTS]','nums[t%depth]').replace('wait_for(2,t<SLOTS?0:t-SLOTS+1)','wait_for(2,t<depth?0:t-depth+1)').replace('i<sizeof nums;i++','i<depth*sizeof(NumTile);i++')
s=s.replace('#define SLOTS 8','#define SLOTS 8\n#ifdef PARK\n#error dynamic depth requires atomic path\n#endif')
for i,name in enumerate(('prime_job','num_job','prefix_consume')):
 start=s.index(name+'(')
 a=s.index('for(unsigned t=0;t<tiles;t++){',start)+len('for(unsigned t=0;t<tiles;t++){')
 b=s.index('#endif',a)+6
 c=s.index('publish('+str(i)+',t);',b)
 s=s[:a]+f'\n  MEASURE(t0);'+s[a:b]+f'\n  MEASURE(t1);'+s[b:c]+f'RECORD({i});'+s[c:]
p.write_text(s)
