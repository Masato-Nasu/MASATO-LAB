// コンピュータの手。端末の中だけで計算する（モンテカルロ木探索）。
// 直線は9マスの輪が36本。輪ごとに9ビットの並びを持ち、五つ以上の列があるかは表で引く（1本の輪に列は最大1本）。
const GomokuAI=(()=>{
const N=9,A=81,md=x=>(x%9+9)%9,D=[[0,1],[1,0],[1,1],[1,8]];
const RAY=new Uint8Array(A*8*8),RING=new Uint8Array(A*4),BIT=new Uint16Array(A*4),NEAR=[],NEXT=[];
for(let i=0;i<A;i++){const r=i/9|0,c=i%9,a=new Set,b=new Set;
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){if(!y&&!x)continue;const j=md(r+y)*9+md(c+x);a.add(j);if(Math.abs(y)<2&&Math.abs(x)<2)b.add(j)}
  NEAR.push([...a]);NEXT.push([...b]);
  D.forEach(([y,x],d)=>{for(let k=1;k<9;k++){RAY[(i*8+d*2)*8+k-1]=md(r+y*k)*9+md(c+x*k);RAY[(i*8+d*2+1)*8+k-1]=md(r-y*k)*9+md(c-x*k)}
    const off=d===0?r:d===1?c:d===2?md(c-r):md(c+r),at=d===0?c:r;RING[i*4+d]=d*9+off;BIT[i*4+d]=1<<at})}
const FIVE=new Uint8Array(512);for(let m=0;m<512;m++)for(let s=0;s<9;s++){let k=0;while(k<5&&m>>((s+k)%9)&1)k++;if(k===5)FIVE[m]=1}
const mk=()=>({c:new Uint8Array(A),m:new Uint16Array(108),l:[0,0,0],n:0});
const cp=(d,s)=>{d.c.set(s.c);d.m.set(s.m);d.l[1]=s.l[1];d.l[2]=s.l[2];d.n=s.n;return d};
function tog(b,i,p,on){for(let d=0;d<4;d++){const q=p*36+RING[i*4+d]-0,o=FIVE[b.m[q]];b.m[q]^=BIT[i*4+d];b.l[p]+=FIVE[b.m[q]]-o}}
const F=new Uint8Array(80);let fn=0;
function play(b,i,p){const e=3-p,c=b.c;fn=0;
  for(let d=0;d<8;d++){const o=(i*8+d)*8;let k=0;while(k<8&&c[RAY[o+k]]===e)k++;if(k&&k<8&&c[RAY[o+k]]===p)for(let j=0;j<k;j++)F[fn++]=RAY[o+j]}
  c[i]=p;b.n++;tog(b,i,p);for(let j=0;j<fn;j++){const x=F[j];c[x]=p;tog(b,x,e);tog(b,x,p)}
  return b.l[p]>=3}
function undo(b,i,p){const e=3-p;for(let j=0;j<fn;j++){const x=F[j];b.c[x]=e;tog(b,x,p);tog(b,x,e)}tog(b,i,p);b.c[i]=0;b.n--}
function winAt(b,p,deep){if(!deep&&!b.l[p])return -1;for(let i=0;i<A;i++)if(!b.c[i]){const w=play(b,i,p);undo(b,i,p);if(w)return i}return -1}
const end=b=>b.l[1]>b.l[2]?1:b.l[1]<b.l[2]?2:0,rnd=n=>Math.random()*n|0;
const T=mk();
function roll(s,p){const b=cp(T,s);while(b.n<A){if(winAt(b,p)>=0)return p;let i,t=0;do{i=rnd(A);if(b.c[i])continue;if(++t>12||NEXT[i].some(j=>b.c[j]))break}while(1);if(play(b,i,p))return p;p=3-p}return end(b)}
function cand(b){const v=[];for(let i=0;i<A;i++)if(!b.c[i]&&NEAR[i].some(j=>b.c[j]))v.push(i);if(!v.length)for(let i=0;i<A;i++)if(!b.c[i])v.push(i);for(let i=v.length-1;i>0;i--){const j=rnd(i+1),t=v[i];v[i]=v[j];v[j]=t}return v}
// 節: i=手, w=勝ち, n=回数, k=子, s=確定した勝者(0:引き分け, -1:未定)
const node=i=>({i,w:0,n:0,k:null,s:-1});
function search(b0,me){const root=node(-1),b=mk();
  const step=()=>{cp(b,b0);let u=root,p=me,res=-2;const path=[root],who=[0];
    while(res===-2){
      if(u.s>=0){res=u.s;break}
      if(!u.k){if(!u.n&&u!==root){res=roll(b,p);break}
        if(b.n===A){res=u.s=end(b);break}
        if(winAt(b,p,u===root)>=0){res=u.s=p;if(u!==root)break}
        u.k=cand(b).map(node);if(res!==-2)break}
      let best=null,bs=-1,all=true;const lg=Math.log(u.n+1);
      for(const c of u.k){if(c.s===3-p)continue;all=false;if(c.s===p){best=c;bs=1e9;break}
        const s=c.n?c.w/c.n+.7*Math.sqrt(lg/c.n):1e6;if(s>bs){bs=s;best=c}}
      if(all){res=u.s=3-p;break}
      if(bs===1e9){res=u.s=p;break}
      play(b,best.i,p);path.push(best);who.push(p);u=best;p=3-p}
    for(let j=0;j<path.length;j++){path[j].n++;if(j)path[j].w+=res===who[j]?1:res===0?.5:0}};
  const pick=()=>{const w=winAt(b0,me,true);if(w>=0)return w;let m=-1,bs=-1;for(const c of root.k||[]){const s=c.s===me?1e9:c.s===3-me?c.n*1e-9:c.n;if(s>bs){bs=s;m=c.i}}return m>=0?m:cand(b0)[0]};
  return{step,pick,root}}
function board(mv){const b=mk();mv.forEach((i,k)=>play(b,i,k%2+1));return b}
// 画面を止めないよう、少しずつ計算する。返り値を呼ぶと中止。
function think(mv,tries,ms,done){let stop=false;const b=board(mv),me=mv.length%2+1;
  if(!mv.length){const t=setTimeout(()=>stop||done(rnd(A)),300);return()=>{stop=true;clearTimeout(t)}}
  const S=search(b,me),t0=performance.now();let k=0;
  const run=()=>{if(stop)return;const t=performance.now();while(k<tries&&S.root.s<0&&performance.now()-t<14){S.step();k++}
    const el=performance.now()-t0;if(k>=tries||S.root.s>=0||el>ms)setTimeout(()=>stop||done(S.pick()),Math.max(0,450-el));else setTimeout(run,0)};
  setTimeout(run,0);return()=>{stop=true}}
return{think,board,search,play};
})();
