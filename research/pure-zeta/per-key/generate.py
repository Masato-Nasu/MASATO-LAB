from hashlib import sha256
from concurrent.futures import ThreadPoolExecutor
from subprocess import run
from pathlib import Path
import sys
d=Path(sys.argv[1])
P=[sha256(f'DL-digits-v1/{g}/{i}'.encode()).digest()[:16] for g in 'AB' for i in range(64)]
F=[sha256(f'DL-by-key-v1/{i}'.encode()).digest()[:16] for i in range(256)]
M=2**128-1
S=[k.to_bytes(16,'big') for k in [0,M]+[v for i in range(128) for v in [1<<i,M^(1<<i)]]]
assert len(set(P+F+S))==642
def job(info):
 g,j,keys=info
 f=d/(g+str(j))
 with f.open('wb') as out:
  run([d/'digits'],input=b''.join(k[::-1] for k in keys),stdout=out,check=True)
 assert f.stat().st_size==len(keys)*524288*3
 digest=sha256(f.read_bytes()).hexdigest()
 if g=='P':assert digest==Path('../digits/hashes.txt').read_text().splitlines()[j][2:]
 return f.name+' '+digest
jobs=[(g,j//16,keys[j:j+16]) for g,keys in [('P',P),('F',F),('S',S)] for j in range(0,len(keys),16)]
with ThreadPoolExecutor(4) as pool:
 for row in pool.map(job,jobs):print(row,flush=True)
