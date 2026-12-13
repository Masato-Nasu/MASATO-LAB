from ctypes import CDLL,c_uint32,c_uint64
from random import Random
import sys
f=CDLL(sys.argv[1])
f.probe.restype=c_uint64
f.reduce.argtypes=[c_uint32*10,c_uint64,c_uint32*5]
def words(x,n):return (c_uint32*n).from_buffer_copy(x.to_bytes(n*4,'little'))
D=10**40
rng=Random(257229)
for i in range(100000):
 h=(D,2*D-1,D+rng.randrange(D))[i%3]
 k=rng.randrange((1<<176)//D)
 q=(0,1,2**176-1,k*D,k*D+1,max(0,k*D-1),rng.getrandbits(176))[i%7]
 b=h*q+(0,h-1,rng.randrange(h))[i//3%3]
 for m in [f.probe(words(b,10),words(h,5)),((q>>128)*(2**192//D))>>64]:
  r=words(0,5)
  assert f.reduce(words(q,10),m,r)==q//D-m in (0,1)
  assert int.from_bytes(bytes(r),'little')==q%D
print('PASS 100000 exact integer cases, two estimators each')
