from math import isqrt
import csv
old={(int(r['digits']),r['alpha']):r for r in csv.DictReader(open('../periodic/miniature.csv'))}
print('digits,alpha,first_repeat,diverge_next,match_1,match_2_to_31,match_32,zero_at_repeat,nonzero_match_32,max_nonzero_match_capped')
for m in range(1,5):
 d=10**m
 for label in ['2','17/8']:
  nums=[]
  for n in range(1,97):
   if label=='2':b=d*d*n*n
   else:
    a=10**600*n**17
    z=isqrt(isqrt(isqrt(a)))
    assert z**8<=a<(z+1)**8
    b=d*d*z//10**75
   nums.append(b)
  counts=[0]*4
  zero=other=maxlen=0
  for start in range(d):
   traj=[start]
   for b in nums:traj.append(b//(d+traj[-1])%d)
   seen={}
   for j,x in enumerate(traj[:65]):
    if x in seen:
     i=seen[x]
     length=0
     while length<32 and traj[i+1+length]==traj[j+1+length]:length+=1
     counts[0 if length==0 else 1 if length==1 else 2 if length<32 else 3]+=1
     if x==0:zero+=1
     else:
      other+=length==32
      maxlen=max(maxlen,length)
     break
    seen[x]=j
  assert sum(counts)==int(old[m,label]['first_repeat_within_64'])
  assert counts[0]==int(old[m,label]['successor_changed'])
  print(m,label,sum(counts),*counts,zero,other,maxlen,sep=',')
