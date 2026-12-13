from fractions import Fraction as F
from math import isqrt
import csv
D=10**40
N=524328
eps=F(1,D)+F(1,10**75)
assert N<2**20 and 20*F(1,2**90)<1
assert 30*F(1,2**90)+2*eps < F(1,N**4)
assert 5*F(1,24*2**130)>eps
assert F(1,2**90*N)>4*eps
assert F(45,48)+4*eps<1
assert 1+(N*N+1)**2 < D//2 and 3+2*(N*N+1)<D
print('PASS rational bounds')
# 3*(2n+p)*(2n+3p) >= 5*(n+2p)^2 at p=1,n>=1;
# p>=2: p^2 times the two ratios exceeds 4*(1/2)*(3/2).
assert 3*3*5==5*3**2 and 4*F(1,2)*F(3,2)>F(5,3)
with open('limits.csv','w') as f:
 print('lag,first_update,old_length,new_length',file=f)
 for r in csv.DictReader(open('../periodic/bounds.csv')):
  p,n=int(r['p']),int(r['earliest_n'])
  assert (3*p**3)**4<=4**4*n**3
  assert n==1 or (3*p**3)**4>4**4*(n-1)**3
  if n+3*p<=N:print(p,n,r['impossible_state_count'],3*p+2,sep=',',file=f)
# Exercise the same transition criterion for k=0 in reduced systems.
for d in [10,100,1000]:
 for n in range(1,33):
  for p in range(1,17):
   delta=(n+p)**2-n**2
   for x in range(d):
    h=d+x
    q,r=divmod(d*d*n*n,h)
    t0=d*delta//h
    via_test=any(0<=r+d*(d*delta-h*t)<h for t in [t0,t0+1])
    actual=(q%d)==(d*d*(n+p)**2//h%d)
    assert via_test==actual
print('PASS 568320 k=0 paired-transition cases')
