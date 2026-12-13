// Fixed 256-bit storage and exact 512-bit products for the 224-bit fast path.
// Research only. GMP fallback for unresolved intervals; public benchmark keys.
#define main native_single_vector_main
#include "native-gmp.cpp"
#undef main
#include <array>
#include <limits>
static_assert(GMP_NUMB_BITS==64 && GMP_NAIL_BITS==0,"64-bit GMP limbs required");
using U=std::array<mp_limb_t,4>;
struct FI { U lo{},hi{}; };
U to_fixed(const Z&x){
 if(x<0||mpz_size(x.get_mpz_t())>4)throw std::overflow_error("fixed range");
 U out{};
 for(unsigned i=0;i<mpz_size(x.get_mpz_t());i++)out[i]=mpz_getlimbn(x.get_mpz_t(),i);
 return out;
}
Z to_big(const U&x){Z out;mpz_import(out.get_mpz_t(),4,-1,sizeof(mp_limb_t),0,0,x.data());return out;}
FI to_fixed(const I&x){return {to_fixed(x.lo),to_fixed(x.hi)};}
U mul_shift(const U&a,const U&b,bool up){
 mp_limb_t t[8];mpn_mul_n(t,a.data(),b.data(),4);
 if(t[7]>>32)throw std::overflow_error("fixed multiplication");
 U out{};
 for(unsigned i=0;i<4;i++)out[i]=(t[i+3]>>32)|(t[i+4]<<32);
 if(up&&(t[0]||t[1]||t[2]||(t[3]&0xffffffffull))){
  if(mpn_add_1(out.data(),out.data(),4,1))throw std::overflow_error("fixed rounding");
 }
 return out;
}
FI mul_fixed(const FI&a,const FI&b){return {mul_shift(a.lo,b.lo,false),mul_shift(a.hi,b.hi,true)};}
// Reuse the same certified public exponential grid, with fixed-limb products.
// Only the short Taylor remainder and key*log multiplication use mpz.
struct FixedExp {
 std::vector<std::vector<FI>> tables;
 FI exp(Intervals&m,const I&t){
  if(t.hi==0)return to_fixed(m.one);
  if(tables.empty()){
   // Populate the reference grid using its outward-rounded construction.
   (void)m.exponential(m.one);
   for(const auto& row:m.exps){
    tables.emplace_back();
    for(const auto& v:row)tables.back().push_back(to_fixed(v));
   }
  }
  const U x=to_fixed(t.lo);
  const unsigned integer=unsigned(x[3]>>32);
  FI product=tables[0].at(integer);
  for(unsigned i=1;i<=8;i++){
   const unsigned shift=224-8*i;
   const unsigned digit=unsigned((x[shift/64]>>(shift%64))&255);
   if(digit)product=mul_fixed(product,tables[i][digit]);
  }
  const Z grid=(t.lo>>160)<<160;
  return mul_fixed(product,to_fixed(m.exp_slow({t.lo-grid,t.hi-grid})));
 }
};
unsigned run_fixed_exp(const Z&k,unsigned bits,unsigned steps,unsigned warmup,const std::vector<unsigned>&f,std::vector<uint8_t>&out){
 constexpr unsigned precision=224;
 static thread_local Intervals m(precision);
 static thread_local FixedExp fast_exp;
 const unsigned es=bits+2;
 const Z den=Z(1)<<es,num=2*den+k;
 Z state=D/2;
 std::vector<FI> powers(steps+1);
 powers[1]=to_fixed(m.one);
 const Z ratio=D/G;
 for(unsigned n=1;n<=steps;n++){
  Z square=Z(n)*n,a,q;
  bool certified=false;
  if(n==1||k==0)a=SCALE*square;
  else{
   unsigned p=f[n];
   if(p)powers[n]=mul_fixed(powers[p],powers[n/p]);
   else{I l=m.logarithm(n);powers[n]=fast_exp.exp(m,{Z((k*l.lo)>>es),Z((k*l.hi+den-1)>>es)});}
   const FI&v=powers[n];
   const Z scale=SCALE*square;
   a=(to_big(v.lo)*scale)>>precision;
   const Z upper=(to_big(v.hi)*scale)>>precision;
   if(a!=upper){
    const Z divisor=D+state;
    const Z lowQ=ratio*a/divisor;
    // The upper endpoint has the same floor iff its numerator is strictly below the next boundary.
    if(ratio*upper<(lowQ+1)*divisor){q=lowQ;certified=true;}
    else{Z integer;if(!exact_power(n,f,num,den,integer))return n;a=integer*SCALE;}
   }
  }
  if(!certified)q=ratio*a/(D+state);
  state=q%D;
  if(n>warmup){Z digit=state/BAND;unsigned b=n-warmup-1;out[b>>3]|=(digit.get_ui()&1)<<(7-(b&7));}
 }
 return 0;
}
std::vector<uint8_t> fixed_generate(const Z&k,unsigned bits,unsigned bytes,const std::vector<unsigned>&f){
 const unsigned steps=8*bytes+40;
 std::vector<uint8_t> out(bytes);
 unsigned fail=0;
 try{fail=run_fixed_exp(k,bits,steps,40,f,out);}catch(const std::overflow_error&){fail=1;}
 if(fail)for(unsigned p:{256,320,384,448,512}){
  std::fill(out.begin(),out.end(),0);
  fail=run(k,bits,steps,40,p,f,out);
  if(!fail)break;
 }
 if(fail)throw std::runtime_error("rounding unresolved");
 return out;
}
#ifndef DECIMAL_LOOP_NO_BENCH_MAIN
int main(){
 try{
  // Independent exact check of limb multiplication and upward rounding.
  uint64_t rng=0x9e3779b97f4a7c15ull;
  auto next=[&](){rng^=rng<<13;rng^=rng>>7;rng^=rng<<17;return rng;};
  for(unsigned i=0;i<10000;i++){
   U a{next(),next(),next(),next()&0x3fffffffffull},b{next(),next(),next(),next()&0x3fffffffffull};
   const Z prod=to_big(a)*to_big(b),unit=Z(1)<<224;
   if(to_big(mul_shift(a,b,false))!=prod/unit||to_big(mul_shift(a,b,true))!=ceildiv(prod,unit))throw std::runtime_error("limb product mismatch");
  }
  std::cerr<<"PASS: 10000 exact fixed-limb products\n";
  for(const char* key:{"8abcde0123456789abcdef0123456789","deadbeefdeadbeef0123456789abcdef","80000000000000000000000000000000","ffffffffffffffffffffffffffffffff","1","0","8abcde0123456789abcdef0123456789"}){
   const unsigned bytes=65536,steps=8*bytes+40;
   const auto f=factors(steps);
   auto start=std::chrono::steady_clock::now();
   std::vector<uint8_t> reference(bytes);
   unsigned fail=0;
   for(unsigned p:{224,256,320,384,448,512}){std::fill(reference.begin(),reference.end(),0);fail=run(Z(key,16),128,steps,40,p,f,reference);if(!fail)break;}
   if(fail)throw std::runtime_error("reference unresolved");
   auto mid=std::chrono::steady_clock::now();
   auto actual=fixed_generate(Z(key,16),128,bytes,f);
   auto end=std::chrono::steady_clock::now();
   if(actual!=reference)throw std::runtime_error("fixed engine mismatch");
   std::cerr<<"FIXED EXP BENCH "<<key<<" GMP "<<std::chrono::duration<double,std::milli>(mid-start).count()<<" ms fixed "<<std::chrono::duration<double,std::milli>(end-mid).count()<<" ms\n";
   std::cout.write(reinterpret_cast<const char*>(actual.data()),actual.size());
  }
  std::cerr<<"PASS: fixed-limb exponential engine seven complete blocks\n";
  return std::cout?0:1;
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}
}

#endif
