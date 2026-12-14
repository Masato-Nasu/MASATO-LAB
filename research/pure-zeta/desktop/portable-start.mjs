// Portable research bundle entry point. Use the bundled WASM, never download code.
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import {availableParallelism} from 'node:os'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const cli=fileURLToPath(new URL('./research/pure-zeta/desktop/cli.mjs',import.meta.url))
const wasm=fileURLToPath(new URL('./full-engine.wasm',import.meta.url))
const clean=s=>s.trim().replace(/^"(.*)"$/,'$1')
const defaults=String(Math.min(2,availableParallelism()))
let args=process.argv.slice(2)
try{
  if(!args.length){
    if(!process.stdin.isTTY)throw Error('Use arguments when stdin is not a terminal.')
    const rl=createInterface({input:process.stdin,output:process.stdout})
    try{
      console.log('DECIMAL LOOP — Desktop research edition')
      console.log('Experimental cipher. Do not use confidential files. Keep original files.')
      const choice=(await rl.question('1: Encrypt / 2: Decrypt > ')).trim()
      if(!['1','2'].includes(choice))throw Error('Invalid selection')
      const mode=choice==='1'?'encrypt':'decrypt'
      const input=clean(await rl.question('Input file path > '))
      if(!input)throw Error('Input is required')
      const proposed=mode==='encrypt'?input+'.pz49':input.replace(/\.pz49$/i,'')+'.restored'
      const output=clean(await rl.question('New output file ['+proposed+'] > '))||proposed
      const lanes=(await rl.question('Workers 1-4 ['+defaults+'] > ')).trim()||defaults
      args=[mode,input,output,lanes]
    }finally{rl.close()}
  }
  const [mode,input,output,lanes=defaults,...extra]=args
  if(!['encrypt','decrypt'].includes(mode)||!input||!output||!/^[1-4]$/.test(lanes)||extra.length)throw Error('Usage: node start.mjs encrypt|decrypt INPUT OUTPUT [1-4]')
  const child=spawn(process.execPath,[cli,mode,resolve(input),resolve(output),lanes,wasm],{stdio:'inherit',shell:false})
  const forward=()=>{if(!child.killed)child.kill('SIGINT')}
  process.on('SIGINT',forward)
  try{
    process.exitCode=await new Promise((ok,fail)=>{child.once('error',fail);child.once('close',(code,signal)=>ok(code??(signal?130:1)))})
  }finally{process.off('SIGINT',forward)}
}catch(e){console.error(e.message);process.exitCode=1}
