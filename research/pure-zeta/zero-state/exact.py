from hashlib import sha256
D=10**40
def step(d,n,x):return (d*d*n*n//(d+x))%d
def preimages(d,n):
 j=d*n*n
 # h=D+x must divide j or j-1; q=(j or j-1)/h.
 for a in (j,j-1):
  for q in range((a+2*d-2)//(2*d-1),a//d+1):
   h,r=divmod(a,q)
   if not r and (a==j or h>d):yield h-d
def independent():
 x=D//2
 data=bytearray(65536)
 first=count=0
 for n in range(1,524329):
  x=step(D,n,x)
  if x==0:
   if not first:first=n
   count+=1
  if n>40:
   i=n-41
   data[i//8]|=((x//(D//10))%2)<<(7-i%8)
 return first,count,sha256(data).hexdigest()
for d in [10,100,1000,10000]:
 for n in range(1,65):
  predicted=sorted(preimages(d,n))
  assert predicted==[x for x in range(d) if step(d,n,x)==0]
print('PASS zero-preimage criterion: 4 precisions x 64 steps')
for n in (1,2,3,4,5,10,41,100,256,512,1024):
 z=list(preimages(D,n))
 assert len(z)==len(set(z)) and all(step(D,n,x)==0 for x in z)
 print('n',n,'all zero preimages',len(z),'nonzero',len(z)-1)
print('40-digit direct k=0',*independent())
with open('small.csv','w') as out:
 print('digits,n,distinct,absorbed,normal_state',file=out)
 for digits in range(1,7):
  d=10**digits
  # Track multiplicities; n changes at each step.
  states={x:1 for x in range(d)}
  normal=d//2
  for n in range(1,525):
   nxt={}
   for x,m in states.items():
    y=step(d,n,x)
    nxt[y]=nxt.get(y,0)+m
   states=nxt
   normal=step(d,n,normal)
   assert sum(states.values())==d
   print(digits,n,len(states),states.get(0,0),normal,sep=',',file=out)
  print('digits',digits,'remaining',len(states),'absorbed',states.get(0,0),'normal',normal)
