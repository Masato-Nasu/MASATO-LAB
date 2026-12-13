from hashlib import shake_256
from pathlib import Path
from collections import Counter
from math import exp
import sys
import numpy as np
M=262144
N=64*M
def score(bits):
 counts=Counter()
 position=bits[:32,M:].sum(axis=0)>16
 for x in bits[32:]:
  y=x[M:]
  counts['position']+=np.count_nonzero(position==y)
  for lag in (1,2,8,32,128,1024):
   counts[f'lag{lag}']+=np.count_nonzero(x[M-lag:-lag]==y)
  ctx=np.zeros(2*M,dtype=np.uint16)
  weights=2.0*x[:M]-1.0
  for k in range(1,17):
   ctx[k:] |= x[:-k].astype(np.uint16)<<(k-1)
   if k in (4,8,12,16):
    table=np.bincount(ctx[k:M],weights=weights[k:],minlength=1<<k)>0
    counts[f'ctx{k}']+=np.count_nonzero(table[ctx[M:]]==y)
 return counts
print('group,source,rule,correct,n,percent,adjusted_bound')
for group in 'AB':
 ctrl=b''.join(shake_256(f'DL-control-v1/{group}/{i}'.encode()).digest(65536) for i in range(96))
 for label in ('loop','shake','positive'):
  data=(Path(sys.argv[1])/group).read_bytes() if label=='loop' else ctrl
  bits=np.unpackbits(np.frombuffer(data,dtype=np.uint8)).reshape(96,2*M)
  if label=='positive':bits[:,32::32]=bits[:,31:-1:32]
  counts=score(bits)
  assert len(counts)==11
  for name,c in counts.items():
   bound=min(1.,44*exp(-2*N*(c/N-.5)**2))
   if label=='positive' and name=='lag1':assert bound<.05 and c/N>.51
   print(f'{group},{label},{name},{c},{N},{100*c/N:.8f},{bound:.9g}')
