from statistics import median
rows=[s.split() for s in open('replay.log') if s.startswith('ms')]
for m in range(3):
 v=[float(s[3]) for s in rows if int(s[2])==m]
 assert len(v)==24
 print(m,len(v),min(v),median(v),max(v))
