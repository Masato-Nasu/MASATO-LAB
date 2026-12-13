from statistics import median
for file in ['micro.log','first.log','replay.log']:
 rows=[x.split() for x in open(file)]
 print(file,'mode count min median max (ms)')
 if file=='micro.log':modes=range(-1,4)
 else:
  modes=range(3)
  rows=[r[1:] for r in rows if r[0]=='ms']
 for m in modes:
  a=[float(r[2]) for r in rows if int(r[1])==m]
  assert len(a)==(12 if file=='micro.log' else 24)
  print(m,len(a),min(a),median(a),max(a))
for m in [1,2]:
 a=[float(x.split()[6]) for x in open('disk.log') if x.startswith('TOTAL out') and int(x.split()[5])==m]
 assert len(a)==2
 print('disk',m,'seconds',a,'median',median(a),'MB/s',16*1048576/median(a)/1e6)
for m in [1,2]:
 a=[float(x.split()[6]) for file in ('disk.log','reverse.log') for x in open(file) if x.startswith('TOTAL out') and int(x.split()[5])==m]
 assert len(a)==4
 print('combined',m,'seconds',a,'median',median(a),'MB/s',16*1048576/median(a)/1e6)
