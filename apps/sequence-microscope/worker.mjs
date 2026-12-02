import {run} from './engine.mjs';onmessage=({data})=>{try{postMessage({result:run(data)})}catch(e){postMessage({error:e.message})}}
