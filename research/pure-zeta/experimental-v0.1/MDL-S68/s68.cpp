static thread_local int stage=0;
struct Stage {int old; Stage(int n):old(stage){stage=n;} ~Stage(){stage=old;}};
#ifndef P120
#define P120 512
#endif
#ifndef P160
#define P160 640
#endif
// Adaptation of Masato-Nasu/MASATO-LAB research/pure-zeta/native-gmp.cpp
// Research-only, fixed state and coefficient precision, original interval arithmetic.
#include <gmpxx.h>
#include <array>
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
#include <cstring>
#include <mutex>
using Z=mpz_class;
static_assert(sizeof(unsigned long)==8, "64-bit unsigned long required");
constexpr unsigned PARENT_CAP=2441472;
constexpr unsigned PARENT_STEPS=122154;
constexpr unsigned OLD_CAP=262144;
struct I { Z lo,hi; };
// Linux/glibc + GMP ABI specific. Wipe owned allocations before destruction.
// No process-global GMP allocator changes; transient GMP scratch is not covered.
#ifdef DL_WIPE_TEST
static thread_local size_t wipe_calls=0,wipe_bytes=0,wipe_bad=0;
extern "C" void dl_wipe_stats(size_t* out) {out[0]=wipe_calls;out[1]=wipe_bytes;out[2]=wipe_bad;}
#endif
static void wipe_z(Z& z) noexcept {
 auto* p=z.get_mpz_t();
 if(p->_mp_alloc>0) {
  const size_t n=size_t(p->_mp_alloc)*sizeof(mp_limb_t);
  explicit_bzero(p->_mp_d,n);
#ifdef DL_WIPE_TEST
  ++wipe_calls;wipe_bytes+=n;
  const volatile unsigned char* q=reinterpret_cast<const volatile unsigned char*>(p->_mp_d);
  for(size_t i=0;i<n;i++)if(q[i])++wipe_bad;
#endif
 }

}
static void wipe_i(I& i) noexcept {wipe_z(i.lo);wipe_z(i.hi);}
template<class F> struct ScopeWipe { F f; ~ScopeWipe() noexcept { f(); } };
template<class F> ScopeWipe(F)->ScopeWipe<F>;

Z pow10(unsigned n){Z x;mpz_ui_pow_ui(x.get_mpz_t(),10,n);return x;}
Z ceildiv(const Z&a,const Z&b){ Z r; mpz_cdiv_q(r.get_mpz_t(),a.get_mpz_t(),b.get_mpz_t());return r; }
struct Intervals {
 unsigned p; Z unit,mask; I one,log2; std::vector<I> logs; std::vector<std::vector<I>> extra; std::unordered_map<unsigned,I> log_cache;
 explicit Intervals(unsigned p_):p(p_),unit(Z(1)<<p),mask(unit-1),one{unit,unit}{
  log2=logratio(2,1); for(unsigned j=0;j<256;j++)logs.push_back(logratio(256+j,256));
  for(unsigned i=0;i<3;i++){Z d=Z(1)<<(16+8*i);extra.emplace_back();for(unsigned j=0;j<256;j++)extra.back().push_back(logratio(d+j,d));}
 }
 I mul(const I&a,const I&b){return {Z((a.lo*b.lo)>>p),Z((a.hi*b.hi+mask)>>p)};}
 I logratio(const Z&n,const Z&d){if(n==d)return {0,0};Z scaled=(n-d)*unit,den=n+d;I z{scaled/den,ceildiv(scaled,den)},z2=mul(z,z),term=z;Z lo=0,hi=0;for(unsigned long odd=1;;odd+=2){lo+=term.lo/odd;hi+=ceildiv(term.hi,Z(odd));term=mul(term,z2);if(term.hi<=2)return {2*lo,2*(hi+ceildiv(9*term.hi,8))};}}
 I logarithm(unsigned n){auto it=log_cache.find(n);if(it!=log_cache.end())return it->second;I value=compute_logarithm(n);/* immutable after publication; misses computed locally */return value;}
 I compute_logarithm(unsigned n){unsigned sh=31-__builtin_clz(n),factor=1u<<sh,j=unsigned((uint64_t(n)*256)/factor)-256;Z a=Z(n)*256,b=Z(factor)*(256+j),lo=logs[j].lo,hi=logs[j].hi;for(unsigned i=0;i<extra.size();i++){Z d=Z(1)<<(16+8*i),digit=(a-b)*d/b;unsigned ix=digit.get_ui();if(ix>=256)throw std::runtime_error("log grid");lo+=extra[i][ix].lo;hi+=extra[i][ix].hi;a*=d;b*=d+digit;}I tail=logratio(a,b);return {lo+tail.lo+log2.lo*sh,hi+tail.hi+log2.hi*sh};}
 I exp_slow(I t){if(t.hi==0)return one;unsigned squares=0;Z limit=unit>>11;while(t.hi>limit){t.lo>>=1;t.hi=(t.hi+1)>>1;squares++;}I term=one,r=one;for(unsigned long i=1;;i++){I q=mul(term,t);term={q.lo/i,ceildiv(q.hi,Z(i))};if(term.hi<=1){r.hi+=2*term.hi;break;}r.lo+=term.lo;r.hi+=term.hi;}for(unsigned i=0;i<squares;i++)r=mul(r,r);return r;}
 I residual(const I&t){ Stage trace(4);
  // Fixed public loop for the 64-bit-grid residual, including zero.
  // Outside the intended grid, use the existing certified scalar path.
  if(t.lo<0 || t.hi>(unit>>1) || t.lo>=(unit>>64))return exp_slow(t);
  // Fixed public limb widths; terms shrink by >=64 bits per iteration.
  // Only the tested public precisions use this path.
  if(p!=512 && p!=608)return exp_slow(t);
  static_assert(GMP_NUMB_BITS==64 && GMP_NAIL_BITS==0);
  using Limb=mp_limb_t;
  const unsigned L=(p+1+63)/64, W=(p-64+63)/64;
  std::array<Limb,10> input{},term{},sum{},next{};
  std::array<Limb,20> product{};
  std::vector<Limb> scratch(mpn_sec_mul_itch(W,W));
  ScopeWipe clear{[&]{for(auto* a:{&input,&term,&sum,&next})explicit_bzero(a->data(),sizeof(*a));explicit_bzero(product.data(),sizeof(product));if(!scratch.empty())explicit_bzero(scratch.data(),scratch.size()*sizeof(Limb));}};
  for(unsigned i=0;i<W;i++)input[i]=mpz_getlimbn(t.lo.get_mpz_t(),i);
  term=input;sum=input;sum[p/64]|=Limb(1)<<(p%64);
  const unsigned long rounds=(p+63)/64+1;
  for(unsigned j=2;64*j<p;j++){
   const unsigned A=(p-64*(j-1)+63)/64,B=(p-64*j+63)/64;
   mpn_sec_mul(product.data(),input.data(),W,term.data(),A,scratch.data());
   next.fill(0);
   for(unsigned i=0;i<B;i++){
    unsigned q=p/64+i,sh=p%64;
    Limb v=q<W+A?product[q]:0;
    if(sh){v>>=sh;if(q+1<W+A)v|=product[q+1]<<(64-sh);}
    next[i]=v;
   }
   // Divide by public small j with exact reciprocal and one correction,
   // processing 32-bit digits so x fits in 64 bits.
   const uint64_t recip=uint64_t((static_cast<unsigned __int128>(1)<<64)/j);
   uint64_t rem=0;
   for(unsigned i=B;i-->0;){
    uint64_t word=next[i],quot=0;
    for(int shift=32;shift>=0;shift-=32){
     uint64_t x=(rem<<32)|((word>>shift)&0xffffffffULL);
     uint64_t q=uint64_t((static_cast<unsigned __int128>(x)*recip)>>64);
     uint64_t r=x-q*j,correction=uint64_t(r>=j);
     q+=correction;rem=r-correction*j;quot|=q<<shift;
    }
    next[i]=quot;
   }
   term=next;mpn_add_n(sum.data(),sum.data(),term.data(),L);
  }
  I result;mpz_realloc2(result.lo.get_mpz_t(),p+128);mpz_realloc2(result.hi.get_mpz_t(),p+128);
  mpz_import(result.lo.get_mpz_t(),L,-1,sizeof(Limb),0,0,sum.data());
  mpz_sub(result.hi.get_mpz_t(),t.hi.get_mpz_t(),t.lo.get_mpz_t());
  mpz_mul_2exp(result.hi.get_mpz_t(),result.hi.get_mpz_t(),1);
  mpz_add_ui(result.hi.get_mpz_t(),result.hi.get_mpz_t(),2*rounds+4);
  result.hi+=result.lo;
  return result;
 }
 // Table-free scalar fallback. Still variable-time GMP/series arithmetic.
 I exponential(const I&t){return exp_slow(t);}

};
std::vector<unsigned> factors(unsigned steps){std::vector<unsigned> t(steps+1);for(unsigned p=2;p*p<=steps;p++)if(!t[p])for(unsigned n=p*p;n<=steps;n+=p)if(!t[n])t[n]=p;return t;}
bool exact_power(unsigned n,const std::vector<unsigned>&f,const Z&num,const Z&den,Z&out){out=1;while(n>1){unsigned p=f[n]?f[n]:n,c=0;do{n/=p;c++;}while(n%p==0);Z e=num*c;if(e%den!=0)return false;Z q=e/den,r;mpz_ui_pow_ui(r.get_mpz_t(),p,q.get_ui());out*=r;}return true;}
Intervals& get_intervals(unsigned precision){
 static std::mutex mu;static std::unordered_map<unsigned,std::unique_ptr<Intervals>> cache;
 Intervals* ptr;
 {std::lock_guard<std::mutex> lock(mu);auto it=cache.find(precision);if(it==cache.end()){
  auto v=std::make_unique<Intervals>(precision);v->exponential({1,1});auto fs=factors(18000);
  for(unsigned n=2;n<=18000;n++)if(!fs[n])v->log_cache.emplace(n,v->compute_logarithm(n));
  it=cache.emplace(precision,std::move(v)).first;}ptr=it->second.get();}
 return *ptr;
}
#include <immintrin.h>
#include <random>
#include <array>
#include <cstdio>
using U=uint64_t; using V=__m512i; constexpr U MASK=(1ULL<<52)-1;
template<int P> struct alignas(64) R {static constexpr int L=(P+4+51)/52; U d[L][8]{};};
template<int P> void pack(const std::array<Z,8>& x,R<P>& r){for(int i=0;i<8;i++){auto n=mpz_size(x[i].get_mpz_t());const auto* a=mpz_limbs_read(x[i].get_mpz_t());if(mpz_sizeinbase(x[i].get_mpz_t(),2)>52*R<P>::L)throw std::runtime_error("pack overflow");for(int j=0;j<R<P>::L;j++){int bit=j*52,q=bit/64,k=bit%64;U v=q<n?a[q]>>k:0;if(k&&q+1<n)v|=a[q+1]<<(64-k);r.d[j][i]=v&MASK;}}}
template<int P> void unpack(const R<P>&r,std::array<Z,8>& x){constexpr int W=(52*R<P>::L+63)/64;for(int i=0;i<8;i++){auto* a=mpz_limbs_write(x[i].get_mpz_t(),W);for(int j=0;j<W;j++)a[j]=0;for(int j=0;j<R<P>::L;j++){int bit=j*52,q=bit/64,k=bit%64;U v=r.d[j][i];a[q]|=v<<k;if(k&&q+1<W)a[q+1]|=v>>(64-k);}mpz_limbs_finish(x[i].get_mpz_t(),W);}}
// Accumulate all 52-bit partial products before propagating carries. At most 2L contributions per limb.
template<int P,bool UP> __attribute__((noinline)) void mulshift(R<P>&a,const R<P>&b){constexpr int L=R<P>::L,K=P/52,S=P%52;const V zero=_mm512_setzero_si512(),mask=_mm512_set1_epi64(MASK);V c[2*L];for(auto &v:c)v=zero;for(int i=0;i<L;i++){V x=_mm512_load_si512(a.d[i]);for(int j=0;j<L;j++){V y=_mm512_load_si512(b.d[j]);c[i+j]=_mm512_madd52lo_epu64(c[i+j],x,y);c[i+j+1]=_mm512_madd52hi_epu64(c[i+j+1],x,y);}}
 if constexpr(UP){for(int j=0;j<K;j++)c[j]=_mm512_add_epi64(c[j],mask);if constexpr(S)c[K]=_mm512_add_epi64(c[K],_mm512_set1_epi64((1ULL<<S)-1));}
 for(int j=0;j<2*L-1;j++){c[j+1]=_mm512_add_epi64(c[j+1],_mm512_srli_epi64(c[j],52));c[j]=_mm512_and_si512(c[j],mask);}
 for(int j=0;j<L;j++){V v=_mm512_srli_epi64(c[j+K],S);if constexpr(S){v=_mm512_or_si512(v,_mm512_slli_epi64(c[j+K+1],52-S));} _mm512_store_si512(a.d[j],_mm512_and_si512(v,mask));}
}


#ifndef GRID_BITS
#define GRID_BITS 4
#endif
template<int P> struct BatchExp {
 static_assert(GRID_BITS>=1 && GRID_BITS<=8);
 static constexpr int G=(64+GRID_BITS-1)/GRID_BITS, N=G+1;
 Intervals &m; std::array<unsigned,N> shifts{}, sizes{};
 std::array<std::vector<U>,N> table; std::array<std::vector<unsigned long>,N> losses;
 BatchExp():m(get_intervals(P)){
  unsigned offset=0;
  for(int j=0;j<N;j++){
   unsigned w=j==0?0:std::min<unsigned>(GRID_BITS,64-offset);offset+=w;
   shifts[j]=offset;sizes[j]=j==0?5:1u<<w;
   auto &tab=table[j];tab.resize(size_t(R<P>::L)*sizes[j]);losses[j].resize(sizes[j]);
   Z step=m.unit>>offset;I factor=m.exp_slow({step,step}), v=m.one;
   for(unsigned i=0;i<sizes[j];i++){
    Z z=v.lo,err=v.hi-v.lo;if(!err.fits_ulong_p()||err.get_ui()>1000000000UL)throw std::runtime_error("grid width");losses[j][i]=err.get_ui();
    for(int l=0;l<R<P>::L;l++){tab[size_t(l)*sizes[j]+i]=z.get_ui()&MASK;z>>=52;}
    if(i+1<sizes[j])v=m.mul(v,factor);
   }
  }
 }
 void exp(const std::array<I,8>&t,std::array<I,8>&o) const{
  alignas(64) U ix[N][8]{};std::array<Z,8> residuals,lower,width;std::array<unsigned long,8> loss{};
  ScopeWipe wipe_exp{[&]{explicit_bzero(ix,sizeof(ix));explicit_bzero(loss.data(),sizeof(loss));for(auto* arr:{&residuals,&lower,&width})for(auto& v:*arr)wipe_z(v);}};
  for(int i=0;i<8;i++){
   if(t[i].lo<0||t[i].hi>4*m.unit)throw std::runtime_error("exp bound");
   
#if IDX
   constexpr unsigned q=(P-64)/64, sh=(P-64)%64;
   auto limb=[&](unsigned j){return mpz_getlimbn(t[i].lo.get_mpz_t(),j);};
   U word=limb(q)>>sh;
   if constexpr(sh)word|=limb(q+1)<<(64-sh);
   U integer=limb(q+1)>>sh;
   if constexpr(sh)integer|=limb(q+2)<<(64-sh);
   ix[0][i]=integer;
   for(int j=1;j<N;j++){unsigned digit=(word>>(64-shifts[j]))&(sizes[j]-1);ix[j][i]=digit;}
   I input_res;
   mpz_realloc2(input_res.lo.get_mpz_t(),P+128);
   mpz_realloc2(input_res.hi.get_mpz_t(),P+128);
   ScopeWipe clear_input{[&]{wipe_i(input_res);}};
   mpz_fdiv_r_2exp(input_res.lo.get_mpz_t(),t[i].lo.get_mpz_t(),P-64);
   mpz_sub(input_res.hi.get_mpz_t(),t[i].hi.get_mpz_t(),t[i].lo.get_mpz_t());
   input_res.hi+=input_res.lo;
   I r=m.residual(input_res);
#else
Z grid=(t[i].lo>>(P-64))<<(P-64),z=t[i].lo>>P;ix[0][i]=z.get_ui();
   for(int j=1;j<N;j++){Z q=(t[i].lo>>(P-shifts[j]))&(sizes[j]-1);unsigned digit=q.get_ui();ix[j][i]=digit;}
   I r=m.residual({t[i].lo-grid,t[i].hi-grid});
#endif
residuals[i]=r.lo;width[i]=r.hi-r.lo;wipe_i(r);
  }
  // Read every table entry in public order. Volatile reads preserve the scan.
  // All eight lanes select with register masks; no secret-dependent address.
  V accumulated_loss=_mm512_setzero_si512();
  auto select=[&](int j,R<P>&r){
   const V idx=_mm512_load_si512(ix[j]);
   const volatile unsigned long* lp=losses[j].data();
   const volatile U* tp=table[j].data();
   for(int l=0;l<R<P>::L;l++){
    V selected=_mm512_setzero_si512();
    for(unsigned v=0;v<sizes[j];v++){
     const U value=tp[size_t(l)*sizes[j]+v];
     const __mmask8 eq=_mm512_cmpeq_epi64_mask(idx,_mm512_set1_epi64(v));
     selected=_mm512_mask_mov_epi64(selected,eq,_mm512_set1_epi64(value));
    }
    _mm512_store_si512(r.d[l],selected);
   }
   for(unsigned v=0;v<sizes[j];v++){
    const unsigned long value=lp[v]+(j!=0 && v!=0 ? 1UL : 0UL);
    const __mmask8 eq=_mm512_cmpeq_epi64_mask(idx,_mm512_set1_epi64(v));
    accumulated_loss=_mm512_mask_add_epi64(accumulated_loss,eq,accumulated_loss,_mm512_set1_epi64(value));
   }
  };
  R<P>a,b;ScopeWipe wipe_simd{[&]{explicit_bzero(&a,sizeof(a));explicit_bzero(&b,sizeof(b));}};select(0,a);for(int j=1;j<N;j++){select(j,b);mulshift<P,false>(a,b);}
  _mm512_storeu_si512(loss.data(),accumulated_loss);
  pack(residuals,b);mulshift<P,false>(a,b);unpack(a,lower);
  for(int i=0;i<8;i++){if(t[i].hi==0){o[i]=m.one;continue;}o[i].lo=lower[i];o[i].hi=lower[i]+64*(width[i]+loss[i]+1);}
 }
};

unsigned run(const Z&k,unsigned bits,unsigned steps,unsigned warmup,unsigned precision,const std::vector<unsigned>&f,std::vector<uint8_t>&out,unsigned width,unsigned digits,unsigned warm_dummy,const std::vector<I>*pre=nullptr,const unsigned char* state_input=nullptr){
 (void)warm_dummy;
 Stage trace(6); const Z D=pow10(digits), BAND=D/10,SCALE=pow10(2*digits-5);
 Intervals& m=get_intervals(precision);unsigned es=bits+2;Z den=Z(1)<<es,num=2*den+k,state=D/2; if(state_input){if(digits!=160)throw std::runtime_error("state_input precision");Z N;mpz_import(N.get_mpz_t(),66,1,1,1,0,state_input);state+=(D*N)>>522;}struct Power { Z lo; unsigned long loss=0; }; std::vector<Power> powers; ScopeWipe wipe_powers{[&]{for(auto& v:powers){wipe_z(v.lo);explicit_bzero(&v.loss,sizeof(v.loss));}}}; unsigned cut=steps/2+1;if(powers.size()<cut+1)powers.resize(cut+1);powers[1].lo=m.unit;powers[1].loss=0;
 unsigned primeidx=0; unsigned pos=0; Z square,a,q,scale,divisor,lowNum,rem,room,span,upper,highQ,integer,tmp;
 ScopeWipe wipe_run{[&]{for(Z* v:{&num,&state,&a,&q,&divisor,&lowNum,&rem,&room,&span,&upper,&highQ,&integer,&tmp})wipe_z(*v);}};
 for(unsigned n=1;n<=steps;n++){square=static_cast<unsigned long>(n)*n;bool certified=false;if(n==1)a=SCALE*square;else{unsigned p=f[n];if(p){auto& dst=powers[std::min(n,cut)]; const auto& l=powers[p]; const auto& r=powers[n/p];
 mpz_mul(dst.lo.get_mpz_t(),l.lo.get_mpz_t(),r.lo.get_mpz_t());mpz_fdiv_q_2exp(dst.lo.get_mpz_t(),dst.lo.get_mpz_t(),precision);
 if(l.loss>~0UL-r.loss-1)return n;dst.loss=l.loss+r.loss+1;
 }else if(pre){const I& e=(*pre)[primeidx++];auto& dst=powers[std::min(n,cut)];span=e.hi-e.lo;if(!span.fits_ulong_p())return n;dst.loss=span.get_ui();dst.lo=e.lo;}else{auto it=m.log_cache.find(n);I fallback;const I* l;if(it==m.log_cache.end()){fallback=m.compute_logarithm(n);l=&fallback;}else l=&it->second;I e=m.exponential({Z((k*l->lo)>>es),Z((k*l->hi+den-1)>>es)});auto& dst=powers[std::min(n,cut)];span=e.hi-e.lo;if(!span.fits_ulong_p())return n;dst.loss=span.get_ui();mpz_swap(dst.lo.get_mpz_t(),e.lo.get_mpz_t());}const auto&v=powers[std::min(n,cut)];scale=SCALE*square;mpz_mul(a.get_mpz_t(),v.lo.get_mpz_t(),scale.get_mpz_t());mpz_fdiv_q_2exp(a.get_mpz_t(),a.get_mpz_t(),precision);divisor=D+state;lowNum=100000*a;
 mpz_tdiv_qr(q.get_mpz_t(),rem.get_mpz_t(),lowNum.get_mpz_t(),divisor.get_mpz_t());
 room=divisor-rem;
 // Relative loss bound converts to absolute error using n^(k/2^514).
 // n<=2^16 implies n^(1/4)<=16; n<=2^20 implies <=32.
 const unsigned long multiplier=n<=65536?16UL:32UL;
 if(n>PARENT_STEPS || v.loss>~0UL/multiplier)return n;
 unsigned long err=multiplier*v.loss;
 // span*scale < 2^(bitlen(span)+bitlen(scale)), unless span is zero.
 // floor(upper)-floor(lower) <= ceil(span*scale/2^precision).
 long e=(long)(err?64-__builtin_clzl(err):0)+(long)mpz_sizeinbase(scale.get_mpz_t(),2)-precision;
 // 100000 < 2^17. bitlen(room)>max(0,e)+17 proves error < room.
 if(err==0 || (long)mpz_sizeinbase(room.get_mpz_t(),2)>std::max(0L,e)+17){certified=true;}
 else{upper=((v.lo+err)*scale)>>precision;highQ=100000*upper/divisor;
 if(q==highQ){certified=true;}else{if(!exact_power(n,f,num,den,integer))return n;a=integer*SCALE;}}}
 if(!certified){divisor=D+state;lowNum=100000*a;mpz_tdiv_q(q.get_mpz_t(),lowNum.get_mpz_t(),divisor.get_mpz_t());}mpz_tdiv_r(state.get_mpz_t(),q.get_mpz_t(),D.get_mpz_t());if(n>warmup){if(width==1){Z digit=state/BAND;out[pos>>3]|=(digit.get_ui()&1)<<(7-(pos&7));++pos;}else{
 char raw[322];char buf[320];ScopeWipe wipe_digits{[&]{explicit_bzero(raw,sizeof(raw));explicit_bzero(buf,sizeof(buf));}};mpz_get_str(raw,10,state.get_mpz_t()); unsigned len=std::strlen(raw); std::memset(buf,'0',digits-len);std::memcpy(buf+digits-len,raw,len);
 if(width%8==0){for(unsigned j=0;j<width && pos<out.size()*8;j+=8,pos+=8){unsigned v=0;for(unsigned i=0;i<8;i++)v=(v<<1)|(buf[j+i]&1);out[pos>>3]=v;}}
 else{for(unsigned j=0;j<width && pos<out.size()*8;j++,pos++)out[pos>>3]|=(buf[j]&1)<<(7-(pos&7));}
 }}}

 return 0;}

// S46: reject zero user keys before any output is written.
// Scan all 64 bytes of every lane; do not short circuit on key content.
static bool valid_nonzero_keys(const unsigned char* keys,unsigned count){
 unsigned invalid=0;
 for(unsigned j=0;j<count;j++){
  unsigned any=0;
  for(unsigned i=0;i<64;i++)any|=keys[64*j+i];
  invalid|=(any==0);
 }
 return invalid==0;
}
// In-process API: buffers caller-owned, no file/argv exposure. No guaranteed erasure of GMP memory.
static int generate_impl(const unsigned char *keybytes, unsigned bytes,unsigned width,unsigned digits,unsigned warmup,unsigned char *output,const unsigned char* state_input=nullptr){
 if(!keybytes||!output||bytes<1||bytes>PARENT_CAP||(bytes>OLD_CAP&&(width!=160||digits!=160||warmup!=80))||(bytes>69634&&width!=digits)||width<1||width>digits||digits<40||digits>320||warmup>256)return -1;
 try{ Z key;ScopeWipe wipe_key{[&]{wipe_z(key);}};mpz_import(key.get_mpz_t(),64,1,1,1,0,keybytes);unsigned steps=(8*bytes+width-1)/width+warmup;
 static thread_local unsigned cached_steps=0;static thread_local std::vector<unsigned> f;
 if(cached_steps!=steps){f=factors(steps);cached_steps=steps;}
 std::vector<uint8_t> out(bytes);ScopeWipe wipe_out{[&]{explicit_bzero(out.data(),out.size());}};unsigned fail=0;
 unsigned base=((digits*3322/1000+90+31)/32)*32;
 for(unsigned p:{base,base+32,base+96,base+160,base+288}){std::fill(out.begin(),out.end(),0);fail=run(key,512,steps,warmup,p,f,out,width,digits,0,nullptr,state_input);if(!fail){std::memcpy(output,out.data(),bytes);return 0;}}
 return -2;}catch(...){return -3;}
}

extern "C" int dl_generate(const unsigned char* keybytes,unsigned bytes,unsigned width,unsigned digits,unsigned warmup,unsigned char* output){
 if(!keybytes||bytes>OLD_CAP||!valid_nonzero_keys(keybytes,1))return -1;
 return generate_impl(keybytes,bytes,width,digits,warmup,output);
}

// Fixed-size product for public logarithm bounds; does not harden later mpz operations.
// Exact same floors as the original; no change to the mathematical recurrence.
template<int P> I fixed_input(const unsigned char* key,const I& l){
 static_assert(GMP_NUMB_BITS==64 && GMP_NAIL_BITS==0);
 constexpr size_t L=(P+4+63)/64,N=L+8;
 std::array<mp_limb_t,8> k{}; std::array<mp_limb_t,L> a{},q{}; std::array<mp_limb_t,N> prod{};
 std::vector<mp_limb_t> scratch(mpn_sec_mul_itch(L,8));
 ScopeWipe clear{[&]{explicit_bzero(k.data(),sizeof(k));explicit_bzero(a.data(),sizeof(a));explicit_bzero(q.data(),sizeof(q));explicit_bzero(prod.data(),sizeof(prod));if(!scratch.empty())explicit_bzero(scratch.data(),scratch.size()*sizeof(mp_limb_t));}};
 for(unsigned i=0;i<64;i++)k[i/8]|=mp_limb_t(key[63-i])<<((i%8)*8);
 I result;
 for(int upper=0;upper<2;upper++){
  const Z& bound=upper?l.hi:l.lo;
  if(mpz_sgn(bound.get_mpz_t())<0 || mpz_size(bound.get_mpz_t())>L)throw std::runtime_error("fixed log bound");
  a.fill(0);mpz_export(a.data(),nullptr,-1,sizeof(mp_limb_t),0,0,bound.get_mpz_t());
  mpn_sec_mul(prod.data(),a.data(),L,k.data(),8,scratch.data());
  if(upper){unsigned __int128 carry=0;for(size_t j=0;j<N;j++){
   mp_limb_t add=j<8?~mp_limb_t(0):j==8?3:0;
   unsigned __int128 sum=(unsigned __int128)prod[j]+add+carry;prod[j]=(mp_limb_t)sum;carry=sum>>64;
  }}
  for(size_t j=0;j<L;j++)q[j]=(prod[j+8]>>2)|(j+9<N?prod[j+9]<<62:0);
  Z& dest=upper?result.hi:result.lo;mpz_import(dest.get_mpz_t(),L,-1,sizeof(mp_limb_t),0,0,q.data());
 }
 return result;
}
// mode 1: one key, eight distinct primes per vector; mode 2: eight independent keys per vector.
template<int P> int batched(const unsigned char* keys,unsigned count,unsigned bytes,unsigned width,unsigned digits,unsigned warm,unsigned char*out,int mode,const unsigned char* state_input=nullptr){
 if(count<1||count>8)return -1;
 static const BatchExp<P> batch;
 unsigned steps=(8*bytes+width-1)/width+warm;
 static thread_local unsigned last=0;static thread_local std::vector<unsigned> fs,primes;
 if(last!=steps){fs=factors(steps);primes.clear();for(unsigned n=2;n<=steps;n++)if(!fs[n])primes.push_back(n);last=steps;}
 std::array<std::vector<I>,8> pre; ScopeWipe wipe_pre{[&]{for(auto& lane:pre)for(auto& v:lane)wipe_i(v);}};
 std::array<Z,8> k;ScopeWipe wipe_keys{[&]{for(auto& v:k)wipe_z(v);}};Z den=Z(1)<<514;
 for(unsigned i=0;i<count;i++){Stage trace(1);mpz_import(k[i].get_mpz_t(),64,1,1,1,0,keys+64*i);pre[i].resize(primes.size());}
 std::array<I,8> t,e;ScopeWipe wipe_te{[&]{for(auto& v:t)wipe_i(v);for(auto& v:e)wipe_i(v);}};
 auto input=[&](const Z& key,unsigned n)->I{Stage trace(2);I l=batch.m.logarithm(n);return fixed_input<P>(keys+64*(&key-k.data()),l);};
 auto finish=[&](unsigned i){std::vector<uint8_t> buf(bytes);ScopeWipe wipe_buf{[&]{explicit_bzero(buf.data(),buf.size());}};unsigned fail=run(k[i],512,steps,warm,P,fs,buf,width,digits,0,&pre[i],state_input);if(fail)return generate_impl(keys+64*i,bytes,width,digits,warm,out+size_t(i)*bytes,state_input);memcpy(out+size_t(i)*bytes,buf.data(),bytes);return 0;};
 if(mode==1){for(unsigned i=0;i<count;i++){{for(size_t j=0;j<primes.size();j+=8){unsigned lanes=std::min<size_t>(8,primes.size()-j);for(unsigned l=0;l<8;l++)t[l]=l<lanes?input(k[i],primes[j+l]):I{0,0};{Stage trace(3);batch.exp(t,e);}for(unsigned l=0;l<lanes;l++)std::swap(pre[i][j+l],e[l]);}}int rc=finish(i);if(rc)return rc;}}
 else {unsigned ix=0;for(unsigned n:primes){
#if SHARED
 Stage trace(5); I l=batch.m.logarithm(n);Z span=l.hi-l.lo;
 for(unsigned i=0;i<8;i++){if(i>=count){t[i]={0,0};continue;} t[i]=fixed_input<P>(keys+64*i,l);}
#else
 for(unsigned i=0;i<8;i++)t[i]=i<count?input(k[i],n):I{0,0};
#endif
 {Stage trace(3);batch.exp(t,e);}for(unsigned i=0;i<count;i++)std::swap(pre[i][ix],e[i]);++ix;}for(unsigned i=0;i<count;i++){int rc=finish(i);if(rc)return rc;}}
 return 0;
}
extern "C" int dl_batch(const unsigned char* keys,unsigned count,unsigned bytes,unsigned width,unsigned digits,unsigned warm,unsigned char*out,int mode){
 if(!keys||!out||count<1||count>8||bytes<1||bytes>262144||width!=digits||warm>256||(digits!=120&&digits!=160)||(mode!=1&&mode!=2))return -1;
 if(!valid_nonzero_keys(keys,count))return -1;
 try{if(digits==120)return batched<P120>(keys,count,bytes,width,digits,warm,out,mode);return batched<P160>(keys,count,bytes,width,digits,warm,out,mode);}catch(...){return -3;}
}

// New bounded parent-only API; legacy payload API remains unchanged.
extern "C" int mdl_parent_expand(const unsigned char* key,unsigned slots,unsigned char* output){
 if(!key||!output||slots<1||slots>PARENT_CAP/64)return -1;
 if(!valid_nonzero_keys(key,1))return -1;
 try{return batched<P160>(key,1,slots*64,160,160,80,output,1);}catch(...){return -3;}
}

// S59: 521-bit state numerator, encoded as 66 big-endian bytes.
extern "C" int mdl_parent_expand_state_input(const unsigned char* key,const unsigned char* state_input,unsigned slots,unsigned char* output){
 if(!key||!state_input||state_input[0]>1||!output||slots<1||slots>PARENT_CAP/64)return -1;
 if(!valid_nonzero_keys(key,1))return -1;
 try{return batched<P160>(key,1,slots*64,160,160,80,output,1,state_input);}catch(...){return -3;}
}
// Public research cross-check of scalar parent route, including fallback math.
extern "C" int mdl_parent_expand_state_input_scalar(const unsigned char* key,const unsigned char* state_input,unsigned slots,unsigned char* output){
 if(!key||!state_input||state_input[0]>1||!output||slots<1||slots>PARENT_CAP/64)return -1;
 if(!valid_nonzero_keys(key,1))return -1;
 return generate_impl(key,slots*64,160,160,80,output,state_input);
}
