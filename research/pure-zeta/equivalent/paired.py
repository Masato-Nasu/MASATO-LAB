from statistics import median
rows=[x.split() for x in open("paired.log") if x[0].isdigit() and not x.startswith("0 ")]
assert len(rows)==64
for j in (2,3):
 a,b=([float(r[j]) for r in rows if r[1]==m] for m in ('0','1'))
 print(['wall','cpu'][j-2], 'base/relative min median max ms',[(min(v),median(v),max(v)) for v in (a,b)])
 print('speedup',median(a)/median(b),'time saved %',100*(1-median(b)/median(a)),'wins',sum(x>y for x,y in zip(a,b)))
