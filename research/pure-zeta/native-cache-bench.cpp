// Public test vectors only. Same-process benchmark of the persistent native cache.
#define main native_single_vector_main
#include "native-gmp.cpp"
#undef main
int main(){
 try{
  const unsigned bytes=65536,warmup=40,steps=8*bytes+warmup;
  const auto f=factors(steps);
  for(const char* key:{"8abcde0123456789abcdef0123456789","deadbeefdeadbeef0123456789abcdef","80000000000000000000000000000000","8abcde0123456789abcdef0123456789"}){
   auto start=std::chrono::steady_clock::now();
   std::vector<uint8_t> out(bytes);
   unsigned fail=0;
   for(unsigned p:{224,256,320,384,448,512}){
    std::fill(out.begin(),out.end(),0);
    fail=run(Z(key,16),128,steps,warmup,p,f,out);
    if(!fail)break;
   }
   if(fail)throw std::runtime_error("rounding unresolved");
   double ms=std::chrono::duration<double,std::milli>(std::chrono::steady_clock::now()-start).count();
   uint64_t h=14695981039346656037ull;
   for(uint8_t x:out)h=(h^x)*1099511628211ull;
   std::cerr<<"CACHE BENCH "<<key<<" "<<ms<<" ms "<<std::hex<<h<<std::dec<<"\n";
   std::cout.write(reinterpret_cast<const char*>(out.data()),out.size());
  }
  return std::cout?0:1;
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}
}
