import sys
D=10**40
C=D//10
N=524328
bits=(32,48,64,80,96,112,128)
m=2**192//D
with open(sys.argv[1],'rb') as f:
 for key in range(2):
  B=f.read(N*40)
  X=f.read(N*20)
  assert len(f.read(N*16))==N*16
  counts={k:[0]*5 for k in bits}
  prev=D//2
  for j in range(N):
   b=int.from_bytes(B[40*j:40*j+40],'little')
   x=int.from_bytes(X[20*j:20*j+20],'little')
   q=b//(D+prev)
   assert q%D==x and q<2**176
   if j>=40:
    for k in bits:
     l=prev>>k<<k
     h=min(D-1,l+(1<<k)-1)
     lo=b//(D+h)
     hi=(b+(1<<115))//(D+l)
     assert lo<=q<=hi
     row=counts[k]
     row[0]+=lo>>128==hi>>128
     row[1]+=lo//D==hi//D
     if lo//C==hi//C:
      assert (x//C)&1==(lo//C)&1
      row[2]+=1
     row[3]+=lo==hi
     row[4]+=((lo>>128)*m>>64)==q//D
   prev=x
  print('key',key,'samples',N-40,'hidden_bits q_high wraps digit whole_q estimate_hit')
  for k,v in counts.items():print(k,*v)
 assert not f.read()
