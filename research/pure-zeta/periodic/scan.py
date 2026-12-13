from hashlib import sha256
from subprocess import run
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import csv,sys
M=2**128-1
cases={'zero':0,'ones':M}
for i in range(128):
 cases[f'one-{i}']=1<<i
 cases[f'complement-{i}']=M^(1<<i)
for i in range(128):cases[f'control-{i}']=int.from_bytes(sha256(f'DL-0-v1/{i}'.encode()).digest()[:16],'big')
expected={r['case']:r['sha256'] for r in csv.DictReader(open('../zero-state/scan.csv'))}
assert len(set(cases.values()))==len(expected)==386
def work(i):
 rows=list(cases.items())[i::4]
 data=b''.join(k.to_bytes(16,'little') for name,k in rows)
 out=run([sys.argv[1]],input=data,stdout=-1,check=True).stdout
 assert len(out)==len(rows)*65548
 ans=[]
 for j,(name,k) in enumerate(rows):
  row=out[j*65548:(j+1)*65548]
  assert sha256(row[12:]).hexdigest()==expected[name]
  ans.append([name]+[int.from_bytes(row[t:t+4],'little') for t in [0,4,8]])
 return ans
with ThreadPoolExecutor(4) as pool:
 results={row[0]:row[1:] for block in pool.map(work,range(4)) for row in block}
print('case,repeats,first,lag')
for name in cases:print(name,*results[name],sep=',')
