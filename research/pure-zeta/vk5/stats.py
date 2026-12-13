from statistics import median
from collections import defaultdict
def show(rows):
 for k,v in rows.items(): print(k,len(v),*[round(f(v),4) for f in [min,median,max]])
a=defaultdict(list)
for line in open('cpu.log'):
 if line.strip() in ('base','lazy'): k=line.strip()
 elif line[0].isdigit():
  i,t=line.split()
  a[k+(' cold' if i=='0' else ' warm')].append(float(t))
show(a)
print('warm ratio',median(a['base warm'])/median(a['lazy warm']))
b=defaultdict(list)
for line in open('software.log'):
 if line.startswith('REFERENCE'): group=line.strip()
 if line.startswith('MODE'): k=group+' '+line.split()[1]
 if line.startswith('ROUND'): b[k].append(float(line.split()[2]))
show(b)
