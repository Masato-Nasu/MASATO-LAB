import sys
D=10**40
C=D//10
N=524328
with open(sys.argv[1],'rb') as f:
 for key in range(2):
  def read(w):
   data=f.read(w*N)
   return [int.from_bytes(data[i:i+w],'little') for i in range(0,len(data),w)]
  b,x,g=read(40),read(20),read(16)
  for k in (1,32,64):
   hits=[0]*5
   for j in range(40,N-4):
    l=x[j-1]>>k<<k
    h=min(l+(1<<k)-1,D-1)
    for offset in range(5):
     i=j+offset
     lo=b[i]//(D+h)
     hi=(b[i]+g[i])//(D+l)
     if lo//C!=hi//C:break
     l,h=lo%D,hi%D
     assert l<=x[i]<=h
     hits[offset]+=1
   print('key',key,'hidden',k,'windows',N-44,'certified prefixes lengths 1 to 5',*hits,flush=True)
