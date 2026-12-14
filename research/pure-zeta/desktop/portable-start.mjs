// Portable research bundle entry point. Use the bundled WASM, never download code.
import {main} from './research/pure-zeta/desktop/cli.mjs'
import {createInterface} from 'node:readline/promises'
import {availableParallelism} from 'node:os'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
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
  // Run in the same process so Ctrl+C cannot forcibly kill a child on Windows.
  process.exitCode=await main([mode,resolve(input),resolve(output),lanes,wasm])
}catch(e){console.error(e.message);process.exitCode=1}
