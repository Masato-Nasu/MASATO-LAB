// CPU emulation of the shader's unsigned 32-bit operations, not GPU execution.
import assert from 'node:assert/strict'
function input(n){const a=new Uint32Array(n*16);let x=0x12345678;for(let i=0;i<a.length;i++){x^=x<<13;x^=x>>>17;x^=x<<5;a[i]=x>>>0;}
 for(let i=0;i<16;i++){a[i]=0;a[16+i]=0xffffffff;a[32+i]=i%2?0:0xffffffff;a[48+i]=i<8?0xffffffff:0;a[64+i]=i===7||i===15?0x80000000:0;}
 return a;}
function integer(a,p,n){let x=0n;for(let i=n-1;i>=0;i--)x=(x<<32n)|BigInt(a[p+i]);return x;}
function wide(a,b){const a0=a&65535,a1=a>>>16,b0=b&65535,b1=b>>>16,p=a0*b0,x=a0*b1,y=a1*b0,z=a1*b1,t=(p>>>16)+(x&65535)+(y&65535);return [((p&65535)|(t<<16))>>>0,(z+(x>>>16)+(y>>>16)+(t>>>16))>>>0];}
const a=input(65536);for(let base=0;base<a.length;base+=16){const acc=new Uint32Array(16);for(let i=0;i<8;i++){let carry=0;for(let j=0;j<8;j++){let [lo,hi]=wide(a[base+i],a[base+8+j]),k=i+j,s=(lo+acc[k])>>>0,z=(s+carry)>>>0;carry=(hi+(s<lo?1:0)+(z<s?1:0))>>>0;acc[k]=z;}acc[i+8]=carry;}assert.equal(integer(acc,0,16),integer(a,base,8)*integer(a,base+8,8));}
console.log('PASS: 65536 exact products, JavaScript emulation of WGSL integer arithmetic; not GPU execution');
