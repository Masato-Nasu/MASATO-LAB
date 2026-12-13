from itertools import combinations
from collections import Counter
import csv
groups=[{0,*s} for s in combinations(range(1,10),4)]
changes=Counter(sum((i in g)!=((i+1)%10 in g) for i in range(10)) for g in groups)
assert len(groups)==126 and changes[10]==1
print('cyclic changes, number of partitions',sorted(changes.items()))
for C in (1,10,100):
 D=10*C
 for h in range(D):
  diff=sum((x//C)%2!=(((x+h)%D)//C)%2 for x in range(D))
  r=h%(2*C)
  assert diff==10*min(r,2*C-r)
 print('PASS all shifts D=',D)
rows=[r for r in csv.DictReader(open('counts.csv')) if r['source']=='loop']
n=sum(int(r['n']) for r in rows)
odd=sum(int(r['odd']) for r in rows)
print('N',n,'odd',odd,'even',n-odd,'odd%',100*odd/n)
for i in range(10):
 k=sum(int(r['d'+str(i)]) for r in rows)
 print(i,k,100*k/n)
