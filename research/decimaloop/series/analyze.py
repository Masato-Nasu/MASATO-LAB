import csv,statistics as st,sys
from pathlib import Path
p=Path(__file__).parent/'data'
def read(name):
 with open(p/name) as f:return list(csv.DictReader(f))
rows=read(sys.argv[1] if len(sys.argv)>1 else 'run.csv')
for n in ['64','1024','4096']:
 a=[r for r in rows if r['bytes']==n]
 assert len(a)==5
 j,w=[st.median(float(r[k]) for r in a) for k in ['js_ms','wasm_ms']]
 print(n,round(j,2),round(w,2),round(j/w,2))
x=[r.split() for r in (p/'conditional.log').read_text().splitlines()[1:]]
print('S88',len(x),sum(int(r[3]) for r in x),sum(int(r[4]) for r in x))
r=read('repeat.csv')
print('S93',len(r),sum(x['repeat']=='True' for x in r),sum(x['sameS']=='True' for x in r))
a=read('precision.csv')
print('S94',84*len(a),sum(int(r['different_coeff']) for r in a),sum(int(r['different_q']) for r in a))
