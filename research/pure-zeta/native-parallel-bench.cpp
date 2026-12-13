// Public test vectors only. Fixed workload, ordered byte comparison, thread-local caches.
#define DECIMAL_LOOP_NO_BENCH_MAIN
#include "native-fixed-exp.cpp"
#include <thread>
#include <atomic>
#include <mutex>
#include <exception>
#include <sys/resource.h>
int main(){
 try{
  const unsigned bytes=65536,blocks=16,steps=8*bytes+40;
  const auto f=factors(steps);
  std::vector<Z> keys;
  Z mask=(Z(1)<<128)-1;
  for(unsigned i=0;i<blocks;i++){
   // Distinct public keys, not a key generator for cryptographic use.
   Z x=Z("8abcde0123456789abcdef0123456789",16)+Z(i)*Z("9e3779b97f4a7c15f39cc0605cedc835",16);
   keys.push_back(x&mask);
  }
  std::vector<std::vector<uint8_t>> reference;
  std::cout<<"hardware_concurrency "<<std::thread::hardware_concurrency()<<" blocks "<<blocks<<" bytes_per_block "<<bytes<<"\n";
  for(unsigned threads:{1,2,4,8}){
   std::vector<std::vector<uint8_t>> out(blocks);
   std::atomic<unsigned> next{0};
   std::atomic<bool> stop{false};
   std::exception_ptr failure;std::mutex lock;
   const auto start=std::chrono::steady_clock::now();
   std::vector<std::thread> pool;
   for(unsigned lane=0;lane<threads;lane++)pool.emplace_back([&]{
    try{
     while(!stop.load()){
      unsigned i=next.fetch_add(1);
      if(i>=blocks)break;
      out[i]=fixed_generate(keys[i],128,bytes,f);
     }
    }catch(...){std::lock_guard<std::mutex> g(lock);if(!failure)failure=std::current_exception();stop=true;}
   });
   for(auto& t:pool)t.join();
   if(failure)std::rethrow_exception(failure);
   const double sec=std::chrono::duration<double>(std::chrono::steady_clock::now()-start).count();
   if(threads==1)reference=out;
   else if(out!=reference)throw std::runtime_error("parallel output mismatch");
   struct rusage ru{};getrusage(RUSAGE_SELF,&ru);
   std::cout<<"PARALLEL BENCH threads "<<threads<<" seconds "<<sec<<" bytes_per_sec "<<blocks*bytes/sec<<" process_peak_rss_kib "<<ru.ru_maxrss<<"\n";
  }
  // Check one block against the GMP reference too.
  std::vector<uint8_t> expected(bytes);
  unsigned fail=0;
  for(unsigned p:{224,256,320,384,448,512}){
   std::fill(expected.begin(),expected.end(),0);fail=run(keys[0],128,steps,40,p,f,expected);if(!fail)break;
  }
  if(fail||reference[0]!=expected)throw std::runtime_error("GMP comparison failed");
  std::cout<<"PASS: parallel ordered byte comparison and GMP reference\n";
  return 0;
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}
}
