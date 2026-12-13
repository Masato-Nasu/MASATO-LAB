from hashlib import sha256
from concurrent.futures import ThreadPoolExecutor
from subprocess import run
from pathlib import Path
import sys
d=Path(sys.argv[1])
keys=[sha256(f'DL-digits-v1/{group}/{i}'.encode()).digest()[:16][::-1] for group in 'AB' for i in range(64)]
assert len(set(keys))==128
def job(j):
 with (d/str(j)).open('wb') as out:
  run([d/'digits'],input=b''.join(keys[16*j:16*j+16]),stdout=out,check=True)
 assert (d/str(j)).stat().st_size==16*524288*3
with ThreadPoolExecutor(4) as pool:list(pool.map(job,range(8)))
for i in range(8):print(i,sha256((d/str(i)).read_bytes()).hexdigest())
