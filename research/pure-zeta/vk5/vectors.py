#!/usr/bin/env python3
import random,struct,sys
from pathlib import Path
D=10**40; COUNT=1024; STEPS=64

def root8(x):
    lo,hi=0,1<<((x.bit_length()+7)//8)
    while hi-lo>1:
        m=(lo+hi)//2
        if m**8<=x:lo=m
        else:hi=m
    return lo

def words(x,n):
    assert 0<=x<1<<(32*n)
    return struct.pack('<'+'I'*n,*(x>>(32*i)&0xffffffff for i in range(n)))

start,COUNT,STEPS,packed,layout=map(int,sys.argv[1:])
assert 1<=start<=524328-STEPS+1 and COUNT>=4 and STEPS%32==0 and packed in (0,1) and layout in (0,1,2)
coeff=[[10**80*n*n for n in range(start,start+STEPS)], [100000*root8(10**600*n**17) for n in range(start,start+STEPS)]]
rng=random.Random(20261213)
initial=[D//2,D//2,0,D-1]+[rng.randrange(D) for _ in range(COUNT-4)]
# layout 1 duplicates shared values, isolating input layout cost.
# layout 2 uses lane-distinct synthetic coefficients (not a genuine n^alpha series).
def coefficient(lane,j):
    b=coeff[lane%2][j]
    return b if layout!=2 else b+100000*((lane+1)*1000003+(j+1)*65537)**3
with open('input.bin','wb') as f:
    for x in initial:f.write(words(x,5))
    if layout==0:
        for row in coeff:
            for b in row:f.write(words(b,10))
    else:
        for j in range(STEPS):
            values=[coefficient(i,j) for i in range(COUNT)]
            for w in range(10):f.write(struct.pack('<'+'I'*COUNT,*(b>>(32*w)&0xffffffff for b in values)))
with open('expected.bin','wb') as f:
    for i,x in enumerate(initial):
        bits=0
        for j in range(STEPS):
            b=coefficient(i,j)
            x=(b//(D+x))%D
            if not packed:f.write(words(x,5))
            else:
                bits=(bits<<1)|((x//(D//10))&1)
                if j%32==31:f.write(words(bits,1));bits=0
        if packed:f.write(words(x,5))
print(f'REFERENCE {COUNT*STEPS} transitions; start={start}, packed={packed}; layout={layout}')
