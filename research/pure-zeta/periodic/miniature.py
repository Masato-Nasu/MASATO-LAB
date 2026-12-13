from math import isqrt
print('digits,alpha,initial_states,first_repeat_within_64,successor_changed,first_example')
for m in range(1,5):
 d=10**m
 for label in ['2','17/8']:
  nums=[]
  for n in range(1,66):
   if label=='2':b=d*d*n*n
   else:
    a=10**600*n**17
    z=isqrt(isqrt(isqrt(a)))
    assert z**8<=a<(z+1)**8
    b=d*d*z//10**75
   nums.append(b)
  repeats=changed=0
  example=''
  for start in range(d):
   states=[start]
   seen={start:0}
   for j in range(1,65):
    x=nums[j-1]//(d+states[-1])%d
    states.append(x)
    if x in seen:
     repeats+=1
     i=seen[x]
     nxt=nums[j]//(d+x)%d
     if nxt!=states[i+1]:
      changed+=1
      if not example and start:example=f'X0={start} X{i}=X{j}={x} next={states[i+1]}/{nxt}'
     break
    seen[x]=j
  print(m,label,d,repeats,changed,example,sep=',')
