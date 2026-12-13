print('digits,first_zero_or_none_0')
for m in range(1,41):
 d=10**m
 x=d//2
 for n in range(1,524329):
  x=(d*d*n*n//(d+x))%d
  if not x:break
 print(m,n if not x else 0,sep=',')
