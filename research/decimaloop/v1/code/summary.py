import csv,statistics as st,math
from collections import defaultdict
g=defaultdict(list)
with open('toy.csv') as f:
 for row in csv.DictReader(f):
  b,d,i,n,k,u,p=map(int,row.values())
  g[b,d,n-66].append((i,k,u,p,math.log2(u*u/(u+2*p))))
with open('summary.csv','w') as f:
 w=csv.writer(f);w.writerow('b d rounds outputs surviving pairs H2 median_outputs median_H2'.split())
 for (b,d,n),a in sorted(g.items()):
  a.sort()
  assert [x[0] for x in a]==list(range(101))
  w.writerow([b,d,n,*a[0][1:],st.median(x[1] for x in a[1:]),st.median(x[4] for x in a[1:])])
