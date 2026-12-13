from fractions import Fraction as F
from math import ceil
N=524328
D=10**40
eps=F(1,D)+F(1,10**75)
assert F(66**3,2**130*N)>4*eps
assert F(45,48)+4*eps<1
assert F(3*N*N,2*D)<F(1,10)
print('p,earliest_n,step_L,impossible_state_count')
for p in range(1,31):
 # (45/64)*p^3*n^(-3/4) <= 45/48 follows from 3p^3 <= 4 n^(3/4).
 n=1
 while 4**4*n**3 < (3*p**3)**4:n+=1
 L=p*ceil(66/p)
 assert L>=66 and L%p==0
 print(p,n,L,3*L+2,sep=',')
x=1
for n,want in enumerate([D-1,1,D-9],1):
 x=D*D*n*n//(D+x)%D
 assert x==want
