@group(0) @binding(0) var<storage,read> src: array<u32>;
@group(0) @binding(1) var<storage,read_write> dst: array<u32>;
fn wide(a:u32,b:u32)->vec2<u32>{
 let a0=a&65535u; let a1=a>>16u; let b0=b&65535u; let b1=b>>16u;
 let p=a0*b0; let x=a0*b1; let y=a1*b0; let z=a1*b1;
 let t=(p>>16u)+(x&65535u)+(y&65535u);
 return vec2<u32>((p&65535u)|(t<<16u),z+(x>>16u)+(y>>16u)+(t>>16u));
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id:vec3<u32>){
 let base=id.x*16u; if(base+15u>=arrayLength(&src)){return;}
 var acc:array<u32,16>;
 for(var i=0u;i<8u;i++){
  var carry=0u;
  for(var j=0u;j<8u;j++){
   let p=wide(src[base+i],src[base+8u+j]);
   let k=i+j; let s=p.x+acc[k]; let z=s+carry;
   let c1=select(0u,1u,s<p.x); let c2=select(0u,1u,z<s);
   acc[k]=z; carry=p.y+c1+c2;
  }
  acc[i+8u]=carry;
 }
 for(var i=0u;i<16u;i++){dst[base+i]=acc[i];}
}
