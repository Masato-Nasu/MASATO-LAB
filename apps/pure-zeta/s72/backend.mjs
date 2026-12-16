import {setGenerator,resetGenerator} from './core.mjs'
import {loadGenerator} from './wasm-loader.mjs'
import {gzipBase64} from './wasm-data.mjs'
export async function initGenerator(){
 try{
  const compressed=Uint8Array.from(atob(gzipBase64),c=>c.charCodeAt(0));
  const binary=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(binary.byteLength!==22972)throw Error('WASM size');
  setGenerator(await loadGenerator(binary));return 'WASM';
 }catch{resetGenerator();return 'JavaScript';}
}
