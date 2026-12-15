import ctypes as C, csv, random
from pathlib import Path
A=[]
for s in ['s44','s46']:
 l=C.CDLL(str(Path(s+'.so').resolve()))
 l.dl_generate.argtypes=[C.c_void_p,*[C.c_uint]*4,C.c_void_p]
 l.dl_batch.argtypes=[C.c_void_p,*[C.c_uint]*5,C.c_void_p,C.c_int]
 l.mdl_parent_expand.argtypes=[C.c_void_p,C.c_uint,C.c_void_p]
 A.append(l)
r=random.Random(46); rows=[]; z=bytes(64); k=(1).to_bytes(64,'big'); full=bytes([255])*64

def call(l,api,keys,n,bytes_,digits=160,mode=1):
 size=(bytes_*n if api=='batch' else bytes_*64 if api=='parent' else bytes_)
 buf=C.create_string_buffer(b'\xa5'*size,size)
 if api=='batch': rc=l.dl_batch(keys,n,bytes_,digits,digits,80,buf,mode)
 elif api=='parent':rc=l.mdl_parent_expand(keys,bytes_,buf)
 else:rc=l.dl_generate(keys,bytes_,digits,digits,80,buf)
 return rc,buf.raw

def reject(api,keys,n,b,d=160,m=1,desc='zero'):
 rc,out=call(A[1],api,keys,n,b,d,m)
 ok=rc==-1 and out==b'\xa5'*len(out)
 rows.append(['reject',api,n,b,d,m,desc,rc,ok]);assert ok

def compare(api,keys,n,b,d=160,m=1,desc='nonzero'):
 old=call(A[0],api,keys,n,b,d,m); new=call(A[1],api,keys,n,b,d,m)
 ok=old==new and new[0]==0
 rows.append(['compat',api,n,b,d,m,desc,new[0],ok]);assert ok
for d in [120,160]:
 for b in [1,1024]:reject('scalar',z,1,b,d)
 for m in [1,2]:
  for n in range(1,9):
   for j in range(n):reject('batch',b''.join(z if i==j else k for i in range(n)),n,64,d,m,f'zero_lane_{j}')
   reject('batch',z*n,n,64,d,m,'all_zero')
for slots in [1,4096,38147]:reject('parent',z,1,slots)
for api in ['scalar','batch','parent']: reject(api,None,1,1,desc='null_key')
for key in [k,full]+[r.getrandbits(512).to_bytes(64,'big') for i in range(6)]:
 for d in [120,160]:
  for b in [1,1024]:compare('scalar',key,1,b,d)
  for m in [1,2]:compare('batch',key,1,1024,d,m)
 compare('parent',key,1,64)
for d in [120,160]:
 for m in [1,2]:
  for n in [2,4,8]:compare('batch',b''.join(r.getrandbits(512).to_bytes(64,'big') for i in range(n)),n,16384,d,m)
compare('parent',full,1,38147,desc='10GB_key_material')
with open('results.csv','w',newline='') as f:
 w=csv.writer(f);w.writerow(['test','api','count','bytes_or_slots','digits','mode','detail','rc','pass']);w.writerows(rows)
from collections import Counter
print(Counter(x[0] for x in rows), 'all passed',len(rows))
