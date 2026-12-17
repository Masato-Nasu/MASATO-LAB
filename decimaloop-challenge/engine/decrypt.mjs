// Node.js 22+; enter the 128-digit raw hexadecimal key on standard input.
import {readFile,writeFile} from 'node:fs/promises';
import {initGenerator} from './backend.mjs';
import {transformFile} from './stream.mjs';
if(process.argv.length!==4)throw Error('Usage: node decrypt.mjs input.dcml output.zip (key on stdin)');
let key='';for await(const b of process.stdin){key+=b.toString();if(key.length>1024)throw Error('Key too long');}
key=key.trim();
if(!/^[a-f0-9]{128}$/i.test(key))throw Error('Need 128 hexadecimal digits');
if(await initGenerator()!=='WASM')throw Error('WASM unavailable');
const parts=[];
await transformFile(new Blob([await readFile(process.argv[2])]),BigInt('0x'+key),'decrypt',{write:async b=>parts.push(Buffer.from(b))});
await writeFile(process.argv[3],Buffer.concat(parts),{flag:'wx'});
console.log('Authenticated output written.');
