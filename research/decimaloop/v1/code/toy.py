from decimal import Decimal as Q,localcontext
from collections import Counter
import random,csv,statistics
def coeff(b,p):
 with localcontext() as c:
  c.prec=p
  return {k:[int(Q(n)**(2+Q(k)/(1<<(b+2)))*10**20) for n in range(1,83)] for k in range(1,1<<b)}
def step(k,i):
 x=D//2+D*(2*i+1)//(1<<(b+10))
 z=''
 for n,a in enumerate(A[k]):
  x=a//(D+x)%D
  if n>=80:z+=''.join(str(int(c)%2) for c in str(x).zfill(d))
 return int(z[:b],2)
def simulate(fn):
 s=Counter(range(1,1<<b));out=[]
 for i in range(66,132):
  t=Counter()
  for k,w in s.items():
   y=fn(k,i)
   if y:t[y]+=w
  s=t
  out.append((i+1,len(s),sum(s.values()),sum(w*(w-1)//2 for w in s.values())))
 return out
with open('toy.csv','w') as f:
 w=csv.writer(f);w.writerow('bits digits run stage distinct surviving pairs'.split())
 for b in (8,10):
  T=coeff(b,48);assert T==coeff(b,72)
  for d in (8,10):
   D=10**d;A={k:[v//10**(20-2*d) for v in a] for k,a in T.items()}
   results=[]
   for r in range(101):
    rng=random.Random(400000*b+r)
    a=simulate(step if not r else lambda k,i:rng.randrange(1<<b))
    for row in a:w.writerow([b,d,r,*row])
    results.append(a[-1][1])
    if not r:print(b,d,a[0],a[-1])
   print('control median',statistics.median(results[1:]))
