from hashlib import sha256
from pathlib import Path
from subprocess import run
import sys
seen=set()
for group in 'AB':
 requests=bytearray()
 for i in range(96):
  k=sha256(f'DL-stat-v1/{group}/{i}'.encode()).digest()[:16]
  assert k not in seen
  seen.add(k)
  requests.extend((65536).to_bytes(4,'little')+k[::-1])
 out=run([sys.argv[1],'8','2'],input=requests,capture_output=True,check=True).stdout
 assert len(out)==96*65536
 print(group,sha256(out).hexdigest(),flush=True)
 (Path(sys.argv[2])/group).write_bytes(out)
