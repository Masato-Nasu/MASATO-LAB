from statistics import median
from pathlib import Path
for filename in ['profile.log','sweep.log']:
 if not Path(filename).exists():continue
 print(filename)
 for depth in [2,4,8,16,32]:
  data=[list(map(float,s.split())) for s in open(filename) if int(s.split()[1])==depth and int(s.split()[0])]
  if not data:continue
  print(depth,len(data),'ms',*[round(median(v),3) for v in list(zip(*data))[2:]],'max',round(max(x[2] for x in data),3))
