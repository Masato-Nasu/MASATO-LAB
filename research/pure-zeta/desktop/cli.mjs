// Research CLI. Password is read from stdin, not command line or environment.
import {createInterface} from 'node:readline'
import {Writable} from 'node:stream'
import {readFile} from 'node:fs/promises'
import {availableParallelism} from 'node:os'
import {performance} from 'node:perf_hooks'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {processFile} from './core.mjs'

async function password(signal,cancel){
  signal.throwIfAborted()
  const tty=Boolean(process.stdin.isTTY)
  if(tty)process.stderr.write('Passphrase (hidden): ')
  const mute=new Writable({write(chunk,encoding,callback){callback()}})
  const rl=createInterface({input:process.stdin,output:mute,terminal:tty})
  const abort=()=>rl.close()
  signal.addEventListener('abort',abort,{once:true})
  rl.on('SIGINT',cancel)
  try{
    for await(const line of rl){signal.throwIfAborted();return line}
    signal.throwIfAborted()
    throw Error('missing-passphrase')
  }finally{
    signal.removeEventListener('abort',abort);rl.close()
    if(tty)process.stderr.write('\n')
  }
}
function duration(seconds){
  const n=Math.ceil(seconds)
  return Math.floor(n/3600)+'h '+String(Math.floor(n/60)%60).padStart(2,'0')+'m '+String(n%60).padStart(2,'0')+'s'
}
export async function main(args=process.argv.slice(2)){
  const controller=new AbortController()
  const cancel=()=>controller.abort(Error('cancelled'))
  process.on('SIGINT',cancel);process.on('SIGTERM',cancel)
  try{
    const [mode,inputPath,outputPath,workerCount,wasmPath,...rest]=args
    if(!['encrypt','decrypt'].includes(mode)||!inputPath||!outputPath||rest.length)throw Error('Usage: node cli.mjs encrypt|decrypt INPUT OUTPUT [workers 1-4] [local.wasm]')
    const lanes=workerCount===undefined?Math.min(2,availableParallelism()):Number(workerCount)
    if(!Number.isInteger(lanes)||lanes<1||lanes>4)throw Error('Invalid worker count')
    const wasm=wasmPath?await readFile(wasmPath):undefined
    process.stderr.write('Experimental cipher. Do not use confidential data. Output must not exist.\n')
    const secret=await password(controller.signal,cancel)
    const started=performance.now()
    let last=-Infinity
    const r=await processFile({mode,inputPath,outputPath,password:secret,lanes,wasm,signal:controller.signal,progress(done,total){
      const now=performance.now()
      if(now-last<1000&&done!==total)return
      last=now
      const seconds=(now-started)/1000
      const percentage=total?100*done/total:100
      const rate=seconds>0?done/seconds:0
      const estimate=done<total&&rate>0&&seconds>=2&&done>=65536?' | estimated remaining '+duration((total-done)/rate):''
      process.stderr.write('Progress '+percentage.toFixed(2)+'% ('+done+'/'+total+' bytes) | '+(rate/1e6).toFixed(3)+' MB/s'+estimate+(done===total?' | finalizing':'')+'\n')
    }})
    console.log(JSON.stringify(r))
    return 0
  }catch(e){
    console.error('Failed: '+(e?.code??e?.message??'unknown'))
    return controller.signal.aborted?130:1
  }finally{process.off('SIGINT',cancel);process.off('SIGTERM',cancel)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)process.exitCode=await main()
