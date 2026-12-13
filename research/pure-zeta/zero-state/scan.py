from hashlib import sha256
from subprocess import run
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np,sys
M=2**128-1
cases={'zero':0,'ones':M}
for i in range(128):
 cases[f'one-{i}']=1<<i
 cases[f'complement-{i}']=M^(1<<i)
for i in range(128):cases[f'control-{i}']=int.from_bytes(sha256(f'DL-0-v1/{i}'.encode()).digest()[:16],'big')
assert len(set(cases.values()))==386
def batch(rows):
 data=b''.join(k.to_bytes(16,'little') for name,k in rows)
 out=run([sys.argv[1]],input=data,stdout=-1,check=True).stdout
 assert len(out)==len(rows)*65544
 for j,(name,k) in enumerate(rows):
  row=out[j*65544:(j+1)*65544]
  first=int.from_bytes(row[:4],'little')
  zeros=int.from_bytes(row[4:8],'little')
  raw=row[8:]
  bits=np.unpackbits(np.frombuffer(raw,dtype=np.uint8))
  edges=np.flatnonzero(bits[1:]!=bits[:-1])+1
  longest=max(np.diff(np.r_[0,edges,len(bits)]))
  yield name,first,zeros,bits.sum(),longest,sha256(raw).hexdigest()
def work(i):return list(batch(list(cases.items())[i::4]))
with ThreadPoolExecutor(4) as pool:
 result={row[0]:row[1:] for block in pool.map(work,range(4)) for row in block}
print('case,first_zero,zero_count,ones,longest_run,sha256')
for name in cases:print(name,*result[name],sep=',')
