from pathlib import Path
from itertools import combinations
import numpy as np,sys,csv
from scipy.stats import chisquare,binomtest,chi2_contingency
d=Path(sys.argv[1])
records=[];parts=[];summary=[]
def count(x,n):return np.bincount(x.ravel(),minlength=n)
def test(g,src,x,y,z):
 b=x&1
 f=count(x,10)
 total=x.size
 odd=int(b.sum())
 summary.append([g,src,total,odd,100*odd/total,*f])
 def add(label,n,stat,p):
  records.append([g,src,label,n,float(stat),float(p),None])
 def uniform(label,c):
  res=chisquare(c)
  add(label,int(c.sum()),res.statistic,res.pvalue)
 uniform('digit',f)
 uniform('first64',count(x[:,:64],10))
 add('bit',total,odd/total,binomtest(odd,total,.5).pvalue)
 uniform('digit_pair',count(10*x[:,::2]+x[:,1::2],100))
 t=x[:,::4].astype(np.uint16)
 for j in range(1,4):t=t*10+x[:,j::4]
 uniform('digit_four',count(t,10000))
 uniform('bit_pair',count(2*b[:,::2]+b[:,1::2],4))
 packed=np.packbits(b,axis=1)
 uniform('bit_eight',count(packed,256))
 uniform('bit_sixteen',count(packed.view('>u2'),65536))
 for name,other in [('second',y),('last',z)]:
  c=count(10*b+other,20).reshape(2,10)
  st,p,_,_=chi2_contingency(c,correction=False)
  add(name,total,st,p)
  if src=='loop':np.savetxt(g+'-'+name+'.csv',c,fmt='%d',delimiter=',')
 if src=='loop':
  delta=abs(odd-total//2)
  values=[]
  for subset in combinations(range(1,10),4):
   group=(0,)+subset
   diff=abs(int(sum(f[i] for i in group))-total//2)
   values.append(diff)
   parts.append([g,'d'+''.join(map(str,group)),diff,100*diff/total])
  print(g,'lower deviations',sum(v<delta for v in values),'ties',values.count(delta),'parity delta',delta)
for j,g in enumerate('AB'):
 a=np.concatenate([np.fromfile(d/str(i),dtype='u1') for i in range(4*j,4*j+4)]).reshape(64,524288,3)
 test(g,'loop',*(a[:,:,i].copy() for i in range(3)))
 del a
 rng=np.random.Generator(np.random.PCG64(90510+j))
 x,y,z=[rng.integers(0,10,size=(64,524288),dtype=np.uint8) for _ in range(3)]
 test(g,'control',x,y,z)
 mapped=np.array([0,1,0,1,4,5,6,7,8,9],dtype='u1')[x]
 assert np.array_equal(x&1,mapped&1)
 test(g,'positive',mapped,y,z)
 assert records[-10][5]<1e-10
main=sorted([r for r in records if r[1]=='loop'],key=lambda r:r[5])
assert len(main)==20
adj=0
for i,r in enumerate(main):
 adj=max(adj,min(1.,r[5]*(20-i)));r[6]=adj
print('minimum',main[0])
for filename,head,rows in [('results','group,source,test,n,statistic_or_ones_fraction,p,holm',records),('counts','group,source,n,odd,odd_percent,d0,d1,d2,d3,d4,d5,d6,d7,d8,d9',summary),('partitions','group,subset,abs_difference,percentage_points',parts)]:
 with open(filename+'.csv','w') as f:
  w=csv.writer(f,lineterminator='\n');w.writerow(head.split(','));w.writerows(rows)
