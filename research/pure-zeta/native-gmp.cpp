// DECIMAL LOOP research prototype; native GMP/GMPXX dependencies.
// Exact outward-rounded fixed-point intervals; no floating-point approximations.
#include <gmpxx.h>
#include <algorithm>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <string>
#include <fstream>
#include <unordered_map>
#include <memory>
using Z=mpz_class;
struct I { Z lo,hi; };
const Z D("10000000000000000000000000000000000000000"), G("100000000000000000000000000000000000"), BAND=D/10,SCALE=D*G;
Z ceildiv(const Z&a,const Z&b){ Z r; mpz_cdiv_q(r.get_mpz_t(),a.get_mpz_t(),b.get_mpz_t());return r; }
struct Intervals {
 unsigned p; Z unit,mask; I one,log2; std::vector<I> logs; std::vector<std::vector<I>> extra,exps; std::unordered_map<unsigned,I> log_cache;
 explicit Intervals(unsigned p_):p(p_),unit(Z(1)<<p),mask(unit-1),one{unit,unit}{
  log2=logratio(2,1); for(unsigned j=0;j<256;j++)logs.push_back(logratio(256+j,256));
  for(unsigned i=0;i<3;i++){Z d=Z(1)<<(16+8*i);extra.emplace_back();for(unsigned j=0;j<256;j++)extra.back().push_back(logratio(d+j,d));}
 }
 I mul(const I&a,const I&b){return {Z((a.lo*b.lo)>>p),Z((a.hi*b.hi+mask)>>p)};}
 I logratio(const Z&n,const Z&d){if(n==d)return {0,0};Z scaled=(n-d)*unit,den=n+d;I z{scaled/den,ceildiv(scaled,den)},z2=mul(z,z),term=z;Z lo=0,hi=0;for(unsigned long odd=1;;odd+=2){lo+=term.lo/odd;hi+=ceildiv(term.hi,Z(odd));term=mul(term,z2);if(term.hi<=2)return {2*lo,2*(hi+ceildiv(9*term.hi,8))};}}
 I logarithm(unsigned n){auto it=log_cache.find(n);if(it!=log_cache.end())return it->second;I value=compute_logarithm(n);if(log_cache.size()<50000)log_cache.emplace(n,value);return value;}
 I compute_logarithm(unsigned n){unsigned sh=31-__builtin_clz(n),factor=1u<<sh,j=unsigned((uint64_t(n)*256)/factor)-256;Z a=Z(n)*256,b=Z(factor)*(256+j),lo=logs[j].lo,hi=logs[j].hi;for(unsigned i=0;i<extra.size();i++){Z d=Z(1)<<(16+8*i),digit=(a-b)*d/b;unsigned ix=digit.get_ui();if(ix>=256)throw std::runtime_error("log grid");lo+=extra[i][ix].lo;hi+=extra[i][ix].hi;a*=d;b*=d+digit;}I tail=logratio(a,b);return {lo+tail.lo+log2.lo*sh,hi+tail.hi+log2.hi*sh};}
 I exp_slow(I t){if(t.hi==0)return one;unsigned squares=0;Z limit=unit>>11;while(t.hi>limit){t.lo>>=1;t.hi=(t.hi+1)>>1;squares++;}I term=one,r=one;for(unsigned long i=1;;i++){I q=mul(term,t);term={q.lo/i,ceildiv(q.hi,Z(i))};if(term.hi<=1){r.hi+=2*term.hi;break;}r.lo+=term.lo;r.hi+=term.hi;}for(unsigned i=0;i<squares;i++)r=mul(r,r);return r;}
 I exponential(const I&t){if(t.hi==0)return one;if(exps.empty()){for(unsigned i=0;i<=8;i++){Z step=unit>>(8*i);I factor=exp_slow({step,step});exps.push_back({one});for(unsigned j=1;j<=(i==0?4:255);j++)exps.back().push_back(mul(exps.back().back(),factor));}}unsigned sh=p-64;Z grid=(t.lo>>sh)<<sh,z=t.lo>>p;I product=exps[0].at(z.get_ui());for(unsigned i=1;i<=8;i++){Z q=(t.lo>>(p-8*i))&255;unsigned digit=q.get_ui();if(digit)product=mul(product,exps[i][digit]);}return mul(product,exp_slow({t.lo-grid,t.hi-grid}));}
};
std::vector<unsigned> factors(unsigned steps){std::vector<unsigned> t(steps+1);for(unsigned p=2;p*p<=steps;p++)if(!t[p])for(unsigned n=p*p;n<=steps;n+=p)if(!t[n])t[n]=p;return t;}
bool exact_power(unsigned n,const std::vector<unsigned>&f,const Z&num,const Z&den,Z&out){out=1;while(n>1){unsigned p=f[n]?f[n]:n,c=0;do{n/=p;c++;}while(n%p==0);Z e=num*c;if(e%den!=0)return false;Z q=e/den,r;mpz_ui_pow_ui(r.get_mpz_t(),p,q.get_ui());out*=r;}return true;}
unsigned run(const Z&k,unsigned bits,unsigned steps,unsigned warmup,unsigned precision,const std::vector<unsigned>&f,std::vector<uint8_t>&out){// Only key-independent interval tables persist; each call has a fresh state.
 static thread_local std::unique_ptr<Intervals> common;
 std::unique_ptr<Intervals> fallback;
 if(precision==224){if(!common)common=std::make_unique<Intervals>(precision);}else fallback=std::make_unique<Intervals>(precision);
 Intervals& m=precision==224?*common:*fallback;unsigned es=bits+2;Z den=Z(1)<<es,num=2*den+k,state=D/2;std::vector<I> powers(steps+1);powers[1]=m.one;for(unsigned n=1;n<=steps;n++){Z square=Z(n)*n,a,q;bool certified=false;if(n==1||k==0)a=SCALE*square;else{unsigned p=f[n];if(p)powers[n]=m.mul(powers[p],powers[n/p]);else{I l=m.logarithm(n);powers[n]=m.exponential({Z((k*l.lo)>>es),Z((k*l.hi+den-1)>>es)});}const I&v=powers[n];Z scale=SCALE*square;a=(v.lo*scale)>>precision;Z upper=(v.hi*scale)>>precision;if(a!=upper){Z divisor=D+state;Z lowQ=(D/G)*a/divisor,highQ=(D/G)*upper/divisor;if(lowQ==highQ){q=lowQ;certified=true;}else{Z integer;if(!exact_power(n,f,num,den,integer))return n;a=integer*SCALE;}}}
 if(!certified)q=(D/G)*a/(D+state);state=q%D;if(n>warmup){Z digit=state/BAND;unsigned b=n-warmup-1;out[b>>3]|=(digit.get_ui()&1)<<(7-(b&7));}}
 return 0;}
int main(int argc,char**argv){try{if(argc<4||argc>5)throw std::runtime_error("usage: native HEX_KEY KEY_BITS BYTE_COUNT [OUTPUT]");Z key(argv[1],16);unsigned bits=std::stoul(argv[2]),bytes=std::stoul(argv[3]),warmup=40;if(bits<1||bits>128||key<0||key>=(Z(1)<<bits)||bytes<1||bytes>69634)throw std::runtime_error("invalid input");unsigned steps=8*bytes+warmup;auto start=std::chrono::steady_clock::now();auto f=factors(steps);std::vector<uint8_t> out(bytes);unsigned fail=0;for(unsigned p:{224,256,320,384,448,512}){std::fill(out.begin(),out.end(),0);fail=run(key,bits,steps,warmup,p,f,out);if(!fail)break;}if(fail)throw std::runtime_error("rounding unresolved");auto ms=std::chrono::duration<double,std::milli>(std::chrono::steady_clock::now()-start).count();uint64_t fnv=14695981039346656037ull,poly=0;for(uint8_t x:out){fnv=(fnv^x)*1099511628211ull;poly=poly*0x9e3779b185ebca87ull+(x+1);}if(argc==5){std::ofstream dest(argv[4],std::ios::binary);dest.write(reinterpret_cast<const char*>(out.data()),out.size());if(!dest)throw std::runtime_error("write failed");}std::cout<<bytes<<" bytes "<<ms<<" ms "<<std::hex<<fnv<<" "<<poly<<"\n";return 0;}catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}}
