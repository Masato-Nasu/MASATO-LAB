import csv,sys
from pathlib import Path
from hashlib import sha256
from scipy.stats import binomtest,chisquare,chi2_contingency
import numpy as np
N=524288
root=Path(sys.argv[1])
old=list(csv.DictReader(open('../zero-state/scan.csv')))
keys=[];tests=[];groups=[];controls=[]
def metrics(x,b):
 c=np.bincount(x,minlength=10)
 ones=int(b.sum())
 edges=np.flatnonzero(b[1:]!=b[:-1])+1
 r=int(np.diff(np.r_[0,edges,N]).max())
 chi=chisquare(c)
 return [ones,len(edges),r,float(chi.statistic)], [binomtest(ones,N).pvalue,binomtest(len(edges),N-1).pvalue,min(1.,(N-r+2)*2.**(-r)),float(chi.pvalue)],c
def holm(rows):
 top=0.
 for i,row in enumerate(sorted(rows,key=lambda r:r[-2])):
  top=max(top,min(1.,(len(rows)-i)*row[-2]))
  row[-1]=top
def save(name,header,rows):
 with open(name+'.csv','w') as f:
  w=csv.writer(f,lineterminator='\n')
  w.writerow(header.split(','));w.writerows(rows)
names=['ones','changes','longest','digit_chi']
for g,n in [('P',128),('F',256),('S',258)]:
 total=0;table=[]
 for i in range(n):
  if not i%16:
   raw=np.fromfile(root/(g+str(i//16)),dtype='u1').reshape(-1,N,3)
  x=raw[i%16,:,0].copy()
  b=x&1
  v,p,c=metrics(x,b)
  if g=='S':
   assert v[0]==int(old[i]['ones']) and v[2]==int(old[i]['longest_run'])
   assert sha256(np.packbits(b).tobytes()).hexdigest()==old[i]['sha256']
  if not i:
   for k in range(4):
    a=x.copy();t=b.copy()
    if k==0:t[::2]=0
    elif k==1:t[::2]=0;t[1::2]=1
    elif k==2:t[:64]=1
    else:a[a==2]=0
    vs,ps,_=metrics(a,t)
    assert ps[k]<.05/2568
    controls.append([g,names[k],vs[k],ps[k]])
  a1=int(b[:N//2].sum());a2=v[0]-a1
  total+=a2 if a1>N//4 else N//2-a2
  table.append([v[0],N-v[0]])
  keys.append([g,i,100*v[0]/N,*v,a1,a2,*c])
  tests.extend([[g,i,name,stat,pval,None] for name,stat,pval in zip(names,v,p)])
 groups.append([g,'half_match',total/(n*N//2),binomtest(total,n*N//2).pvalue,None])
 ch,pval,_,_=chi2_contingency(table,correction=False)
 groups.append([g,'heterogeneity',float(ch),float(pval),None])
 sub=keys[-n:]
 print(g,'count',n,'range',min(r[2] for r in sub),max(r[2] for r in sub),'longest',max(r[5] for r in sub))
 for k in names:
  print('minimum raw',min((r for r in tests if r[0]==g and r[2]==k),key=lambda r:r[-2])[:-1])
assert len(tests)==2568 and len(groups)==6
holm(tests);holm(groups)
for g in 'PFS':
 print(g,'smallest adjusted',min((r for r in tests if r[0]==g),key=lambda r:r[-1]))
print('raw <.05',sum(r[-2]<.05 for r in tests),'adjusted <.05',sum(r[-1]<.05 for r in tests))
for r in groups:print(*r)
save('keys','group,index,ones_percent,ones,changes,longest,digit_chi,ones_first,ones_last,'+','.join(f'd{i}' for i in range(10)),keys)
save('tests','group,index,metric,value,raw_p_or_bound,holm',tests)
save('groups','group,metric,value,p,holm',groups)
save('controls','group,metric,value,p_or_bound',controls)
