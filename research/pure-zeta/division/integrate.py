from pathlib import Path
import sys,subprocess
d=Path(sys.argv[1]).resolve()
subprocess.run([sys.executable,'integrate.py',str(d)],cwd='../prefix',check=True)
f=d/'flow.h'
s=f.read_text()
a=s.index('static void prefix_consume')
b=s.index('static void consume(')
c=s.index('static void wipe_tiles')
old=s[a:b]
assert old.count('div5(b->num[j],den,q,rem);')==1
new=old.replace('div5(b->num[j],den,q,rem);','fixed_div(b->num[j],den,q,rem,2);')
f.write_text(s[:a]+'#include "fixed.h"\n'+new+old.replace('prefix_consume','consume')+s[c:])
server=Path('../stages/stage.c').read_text()
server=server.replace('depth=atoi(argv[1]);int pipes=atoi(argv[2]);','unsigned depth=atoi(argv[1]);int pipes=atoi(argv[2]);use_prefix=pipes==2;')
server=server[:server.index('static void setkey')]+server[server.index('#ifndef SERVER'):]
(d/'server.c').write_text(server)
s=Path('../stages/disk.mjs').read_text()
s=s.replace("from '../stream-container.mjs'",'from '+repr(Path('../stream-container.mjs').resolve().as_uri()))
s=s[:s.index("await transfer(encryptStream")]+"""
await transfer(encryptStream,'plain','encrypted',3,2)
assert.equal((await stat(file('encrypted'))).size,streamPlan(size).packetBytes)
const h=await hash(file('plain'))
for(const [i,v] of [1,2,2,1].entries()){
 const dst='out'+i
 await transfer(decryptStream,'encrypted',dst,3,v)
 assert.equal(await hash(file(dst)),h)
 console.log('PASS SHA256',dst)
 await unlink(file(dst))
}
"""+s[s.index('const bad='):]
(d/'disk.mjs').write_text(s.replace("'bad',1,1","'bad',1,2"))
