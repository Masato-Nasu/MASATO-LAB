from collections import defaultdict
from statistics import median
import sys
for filename in sys.argv[1:]:
 print(filename)
 times=defaultdict(list)
 retries=defaultdict(int)
 mode=None
 for line in open(filename):
  if line.startswith('TIME '):mode=line.split()[1]
  elif mode and line.startswith('retries'):retries[mode]+=int(line.split()[1])
  elif mode and line[0].isdigit():
   i,t=line.split()
   times[mode,'cold' if i=='0' else 'warm'].append(float(t))
 for (mode,phase),v in times.items():
  b=times['base',phase]
  print(mode,phase,len(v),'min/median/max ms',*[round(f(v),3) for f in (min,median,max)],'median speedup',round(median(b)/median(v),4),'faster pairs',sum(x<y for x,y in zip(v,b)))
 print('timed retries incl. cold',dict(retries))
