// MDL S71 research prototype. Portable unsigned integer arithmetic; no host crypto.
// Same source builds as native and freestanding wasm32. No AVX/GMP dependency.
using u8=unsigned char; using u32=unsigned int; using u64=unsigned long long;
static_assert(sizeof(u32)==4 && sizeof(u64)==8);
constexpr int L=80, F=640, MAX_STEPS=122154, MAX_OUT=2441472;
struct B{u32 a[L]{}; int n=0; B()=default; explicit B(u64 v){if(v){a[0]=u32(v);n=1;if(v>>32){a[1]=u32(v>>32);n=2;}}}};
static bool bad=false;
static void norm(B&x){while(x.n&&!x.a[x.n-1])--x.n;}
static int cmp(const B&x,const B&y){if(x.n!=y.n)return x.n<y.n?-1:1;for(int i=x.n;i--;)if(x.a[i]!=y.a[i])return x.a[i]<y.a[i]?-1:1;return 0;}
static B add(const B&x,const B&y){B z;int n=x.n>y.n?x.n:y.n;u64 c=0;for(int i=0;i<n;i++){c+=u64(i<x.n?x.a[i]:0)+(i<y.n?y.a[i]:0);z.a[i]=u32(c);c>>=32;}z.n=n;if(c){if(n==L)bad=true;else z.a[z.n++]=u32(c);}return z;}
static B sub(const B&x,const B&y){B z;u64 b=0;z.n=x.n;for(int i=0;i<x.n;i++){u64 t=u64(i<y.n?y.a[i]:0)+b;z.a[i]=u32(u64(x.a[i])-t);b=u64(x.a[i])<t;}if(b)bad=true;norm(z);return z;}
static B mul(const B&x,const B&y){B z;if(!x.n||!y.n)return z;if(x.n+y.n>L){bad=true;return z;}z.n=x.n+y.n;for(int i=0;i<x.n;i++){u64 c=0;for(int j=0;j<y.n;j++){c+=u64(x.a[i])*y.a[j]+z.a[i+j];z.a[i+j]=u32(c);c>>=32;}z.a[i+y.n]=u32(c);}norm(z);return z;}
static B shl(const B&x,int s){B z;if(!x.n)return z;int w=s/32,k=s%32;if(x.n+w+(k!=0)>L){bad=true;return z;}u32 c=0;for(int i=0;i<x.n;i++){u64 v=(u64(x.a[i])<<k)|c;z.a[i+w]=u32(v);c=u32(v>>32);}z.n=x.n+w;if(c)z.a[z.n++]=c;return z;}
static B shr(const B&x,int s){B z;int w=s/32,k=s%32;if(w>=x.n)return z;z.n=x.n-w;for(int i=0;i<z.n;i++){z.a[i]=x.a[i+w]>>k;if(k&&i+w+1<x.n)z.a[i]|=x.a[i+w+1]<<(32-k);}norm(z);return z;}
static bool lost(const B&x,int s){int w=s/32,k=s%32;for(int i=0;i<w&&i<x.n;i++)if(x.a[i])return true;return k&&w<x.n&&(x.a[w]&((u32(1)<<k)-1));}
static B upshr(const B&x,int s){B z=shr(x,s);return lost(x,s)?add(z,B(1)):z;}
static B ds(const B&x,u32 d,u32*rem=nullptr){B z;z.n=x.n;u64 r=0;for(int i=x.n;i--;){r=(r<<32)|x.a[i];z.a[i]=u32(r/d);r%=d;}if(rem)*rem=u32(r);norm(z);return z;}
static B uds(const B&x,u32 d){u32 r;B z=ds(x,d,&r);return r?add(z,B(1)):z;}
// Knuth normalized long division, radix 2^32. Returns quotient and optional remainder.
static B divmod(const B&x,const B&y,B*rem=nullptr){if(!y.n){bad=true;return B();}if(cmp(x,y)<0){if(rem)*rem=x;return B();}if(y.n==1){u32 r;B q=ds(x,y.a[0],&r);if(rem)*rem=B(r);return q;}int shift=__builtin_clz(y.a[y.n-1]),n=y.n,m=x.n-n;B v=shl(y,shift),u=shl(x,shift),q; if(x.n>=L){bad=true;return q;}u.n=x.n+1;q.n=m+1;constexpr u64 base=1ull<<32;
 for(int j=m;j>=0;j--){u64 top=(u64(u.a[j+n])<<32)|u.a[j+n-1];u64 qh=top/v.a[n-1],rh=top%v.a[n-1];if(qh>=base){qh=base-1;rh=top-qh*v.a[n-1];}while(rh<base&&qh*v.a[n-2]>(rh<<32)+u.a[j+n-2]){--qh;rh+=v.a[n-1];}
  u64 carry=0;u32 borrow=0;for(int i=0;i<n;i++){u64 p=qh*v.a[i]+carry;carry=p>>32;u64 t=u64(u32(p))+borrow;u32 a=u.a[j+i];u.a[j+i]=u32(u64(a)-t);borrow=u64(a)<t;}u64 t=carry+borrow;u32 a=u.a[j+n];u.a[j+n]=u32(u64(a)-t);if(u64(a)<t){--qh;u64 c=0;for(int i=0;i<n;i++){c+=u64(u.a[j+i])+v.a[i];u.a[j+i]=u32(c);c>>=32;}u.a[j+n]+=u32(c);}q.a[j]=u32(qh);
 }norm(q);if(rem){u.n=n;norm(u);*rem=shr(u,shift);}return q;}
static B from(const u8*p,int n){B x;for(int i=0;i<n;i++){int j=n-1-i;x.a[i/4]|=u32(p[j])<<(8*(i%4));}x.n=(n+3)/4;norm(x);return x;}
struct I{B lo,hi;};static B Q,D,SCALE;static I one,lg2,gridlog[256],eg[9][256];static bool initialized=false;
static I imul(const I&a,const I&b){return {shr(mul(a.lo,b.lo),F),upshr(mul(a.hi,b.hi),F)};}
static I iadd(const I&a,const I&b){return {add(a.lo,b.lo),add(a.hi,b.hi)};}
static I logratio(u32 a,u32 b){if(a==b)return {};B z=mul(Q,B(a-b));I t{ds(z,a+b),uds(z,a+b)},sq=imul(t,t);B l,h;for(u32 j=1;j<4000;j+=2){l=add(l,ds(t.lo,j));h=add(h,uds(t.hi,j));t=imul(t,sq);if(cmp(t.hi,B(2))<=0)return {shl(l,1),shl(add(h,uds(mul(t.hi,B(9)),8)),1)};}bad=true;return {};}
static I exp_series(const I&t){I term=one,s=one;for(u32 j=1;j<1000;j++){I q=imul(term,t);term={ds(q.lo,j),uds(q.hi,j)};if(j>=8&&cmp(term.hi,B(2))<=0){s.hi=add(s.hi,shl(term.hi,1));return s;}s=iadd(s,term);}bad=true;return {};}
static I expslow(I t){int s=0;while(cmp(t.hi,shr(Q,11))>0){t={shr(t.lo,1),upshr(t.hi,1)};s++;}I v=exp_series(t);while(s--)v=imul(v,v);return v;}
static void init(){if(initialized)return;Q=shl(B(1),F);D=B(1);SCALE=B(1);for(int j=0;j<315;j++){SCALE=mul(SCALE,B(10));if(j<160)D=mul(D,B(10));}one={Q,Q};lg2=logratio(2,1);for(int i=0;i<256;i++)gridlog[i]=logratio(256+i,256);for(int row=0;row<9;row++){I f=expslow({shr(Q,row*8),shr(Q,row*8)});eg[row][0]=one;int count=row?256:5;for(int i=1;i<count;i++)eg[row][i]=imul(eg[row][i-1],f);}initialized=!bad;}
// A compact public log cache. Each endpoint fits within F+4 bits for n<=122154.
struct C{u32 l[21],h[21];};static C logs[MAX_STEPS+1];static u8 have[MAX_STEPS+1];
static I logn(u32 n){if(have[n]){I v;v.lo.n=v.hi.n=21;for(int j=0;j<21;j++){v.lo.a[j]=logs[n].l[j];v.hi.a[j]=logs[n].h[j];}norm(v.lo);norm(v.hi);return v;}u32 sh=31-__builtin_clz(n),factor=1u<<sh,j=(n*256)/factor-256;I t=logratio(n*256,factor*(256+j));I v=iadd(gridlog[j],t);v.lo=add(v.lo,mul(lg2.lo,B(sh)));v.hi=add(v.hi,mul(lg2.hi,B(sh)));for(int i=0;i<21;i++){logs[n].l[i]=v.lo.a[i];logs[n].h[i]=v.hi.a[i];}have[n]=1;return v;}
static I expgrid(const I&t){B grid=shl(shr(t.lo,F-64),F-64);I v=eg[0][shr(t.lo,F).a[0]];for(int j=1;j<=8;j++){B d=shr(t.lo,F-8*j);int ix=d.a[0]&255;if(ix)v=imul(v,eg[j][ix]);}I residual{sub(t.lo,grid),sub(t.hi,grid)};return imul(v,exp_series(residual));}
static u8 inkey[64],instate[66],out[MAX_OUT];
extern "C" u8* key_ptr(){return inkey;}extern "C" u8* state_ptr(){return instate;}extern "C" u8* out_ptr(){return out;}
extern "C" int mdl_generate(int len){bad=false;init();if(bad||len<0||len>MAX_OUT||instate[0]>1)return -1;B k=from(inkey,64);if(!k.n)return -1;B H=from(instate,66),state=add(shr(D,1),shr(mul(D,H),522));int pos=0;for(u32 n=1;n<=80u+(len+19)/20u;n++){B a,b;if(n==1)a=b=SCALE;else{I l=logn(n);I t{shr(mul(k,l.lo),514),upshr(mul(k,l.hi),514)};I e=expgrid(t);B z=mul(SCALE,B(u64(n)*n));a=shr(mul(e.lo,z),F);b=shr(mul(e.hi,z),F);}B div=add(D,state);B q=divmod(mul(a,B(100000)),div);B qh=divmod(mul(b,B(100000)),div);if(bad||cmp(q,qh)!=0)return -2;divmod(q,D,&state);if(n>80){B v=state;u8 digits[160];for(int i=159;i>=0;i--){u32 rem;v=ds(v,10,&rem);digits[i]=rem&1;}for(int i=0;i<160&&pos<len;i+=8){u8 x=0;for(int j=0;j<8;j++)x=u8(x*2+digits[i+j]);out[pos++]=x;}}}return bad?-2:0;}
#ifdef __wasm__
extern "C" void* memset(void*p,int v,unsigned long n){auto*q=(u8*)p;for(unsigned long i=0;i<n;i++)q[i]=u8(v);return p;}
extern "C" void* memcpy(void*p,const void*s,unsigned long n){auto*q=(u8*)p;auto*r=(const u8*)s;for(unsigned long i=0;i<n;i++)q[i]=r[i];return p;}
#endif
