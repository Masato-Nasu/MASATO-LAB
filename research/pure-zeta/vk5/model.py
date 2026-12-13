import random
M=(1<<64)-1; W=(1<<32)-1
r=random.Random(20261213)
def high(t,m):
 a,b,c,d=t&W,t>>32,m&W,m>>32
 p,x,y=a*c,a*d,b*c
 return b*d+(x>>32)+(y>>32)+(((p>>32)+(x&W)+(y&W))>>32)
for i in range(100000):
 d=[1<<31,W,r.randrange(1<<31,1<<32)][i%3]
 t=[0,M,r.getrandbits(64),d*r.randrange(1<<32)-1][i%4]&M
 m=M//d
 q=high(t,m); assert q==t*m>>64
 rem=t-q*d
 if rem>=d:q+=1;rem-=d
 assert (q,rem)==divmod(t,d)
print('PASS: 100000 exact reciprocal quotient-digit estimates (CPU model)')
