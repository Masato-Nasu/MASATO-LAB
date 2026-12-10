// Parse public or deployed JavaScript as data. Never execute the input.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const {transformSync}=createRequire(process.env.BOTTLE_ESBUILD_PACKAGE)('esbuild');
try {
 const input=readFileSync(0,'utf8');
 if(input.length>16*1024*1024)throw Error('large');
 const result=transformSync(input,{loader:'js',minifyWhitespace:true,minifySyntax:false,minifyIdentifiers:false,legalComments:'none',target:'esnext',charset:'utf8',logLevel:'silent'});
 console.log(createHash('sha256').update(result.code).digest('hex'));
}catch{process.exitCode=1;}
