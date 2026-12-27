"""Build the original GRAMMAR-STUDIO worker for the /apps/grammar-studio/ Pages route."""
import argparse
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

revision = "e617b4f1fdd0ada4c758e12d1c1ac2e6ad290c49"
base = "/apps/grammar-studio"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("staging_directory", type=Path)
args = parser.parse_args()
with tempfile.TemporaryDirectory() as temp:
    src = Path(temp)
    subprocess.run(["git", "init", "-q", temp], check=True)
    subprocess.run(["git", "-C", temp, "fetch", "--quiet", "--depth=1",
                    "https://github.com/Masato-Nasu/GRAMMAR-STUDIO.git", revision], check=True)
    subprocess.run(["git", "-C", temp, "checkout", "--quiet", "--detach", revision], check=True)
    for name in ["app.js", "pwa.js", "sw.js", "manifest.webmanifest", "index.html"]:
        p = src / "public" / name
        # Only same-origin path literals change. Lesson text and prompts are untouched.
        p.write_text(re.sub(r"""(?<=["'])/(?=[\w"'])""", base + "/", p.read_text()))
    worker = src / "public/sw.js"
    guard = Path(__file__).with_name("legacy-app-navigation.js").read_text()
    worker.write_text(guard + "\n" + worker.read_text())
    app = src / "public/app.js"
    helper = (Path(__file__).resolve().parents[1] / "shared/ai/confirm.mjs").read_text()
    app.write_text(helper.replace("export ", "") + "\n" +
                   app.read_text().replace("await fetch('/apps/grammar-studio/api/tutor'", "await fetchWithModelConsent('/apps/grammar-studio/api/tutor'"))
    p = src / "worker.js"
    code = p.read_text().replace("async function tutor(request,url)", "async function tutor(request,url,env)")
    code = re.sub(r"model:'[^']+',reasoning:", "reasoning:", code, count=1)
    code = code.replace("fetch('https://api.openai.com/v1/responses',", "requestAI('grammar-tutor',")
    code = code.replace("signal:AbortSignal.timeout(35000)\n    });",
                        "signal:AbortSignal.timeout(35000)\n    }, {preferred:env.GRAMMAR_MODEL, consent:readConsent(request), loadPolicy: signal => env.ASSETS.fetch(new Request(new URL('/shared/ai/policy.json',url),{signal}))});")
    code = code.replace("async fetch(request)", "async fetch(request,env)")
    code = code.replace("const url = new URL(request.url);",
                        "const url = new URL(request.url);\n    url.pathname = url.pathname.slice(" + str(len(base)) + ") || '/';")
    code = code.replace("return tutor(request,url);", "return tutor(request,url,env);")
    code = code.replace("} catch (e) {", "} catch (e) {\n    if(e.name==='ModelConsent')return json({error:e.message,modelConsent:[e.token]},409);")
    # Keep request bounds in the generated production worker as well as the checked-in fixture.
    for before, after in [
        ("  if(request.headers.get('Origin') && request.headers.get('Origin')!==url.origin)return error('このサイトの画面から送信してください。',403);", "  if((request.headers.get('Origin') && request.headers.get('Origin')!==url.origin)||request.headers.get('Sec-Fetch-Site')==='cross-site')return error('このサイトの画面から送信してください。',403);"),
        ("  if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return error('JSON形式で送信してください。',415);\n  if(Number(request.headers.get('Content-Length'))>20000)return error('送信内容が長すぎます。',413);\n  let body;\n  try {\n    const raw = await request.text();\n    if(raw.length>12000)return error('送信内容が長すぎます。',413);\n    body = JSON.parse(raw);\n  } catch {return error('送信内容を読み取れませんでした。',400);}\n  if(!body||typeof body!=='object')return error('送信内容を読み取れませんでした。',400);", "  if((request.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase()!=='application/json')return error('JSON形式で送信してください。',415);\n  const maxBytes=20000;\n  if(Number(request.headers.get('Content-Length'))>maxBytes)return error('送信内容が長すぎます。',413);\n  const reader=request.body?.getReader();\n  if(!reader)return error('送信内容を読み取れませんでした。',400);\n  const bytes=new Uint8Array(maxBytes);\n  let size=0,body;\n  try {\n    while(true){\n      const {done,value}=await reader.read();\n      if(done)break;\n      if(size+value.byteLength>maxBytes){\n        await reader.cancel().catch(()=>{});\n        return error('送信内容が長すぎます。',413);\n      }\n      bytes.set(value,size);size+=value.byteLength;\n    }\n    const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size));\n    if(raw.length>12000)return error('送信内容が長すぎます。',413);\n    body=JSON.parse(raw);\n  } catch {return error('送信内容を読み取れませんでした。',400);}\n  finally{reader.releaseLock();}\n  if(!body||typeof body!=='object'||Array.isArray(body))return error('送信内容を読み取れませんでした。',400);"),
    ]:
        if code.count(before) != 1:
            raise ValueError("GRAMMAR STUDIO upstream security patch no longer matches")
        code = code.replace(before, after)
    code = "import {requestAI, readConsent} from '../shared/ai/client.mjs';\n" + code
    p.write_text(code)
    subprocess.run(["node", "scripts/build.mjs"], cwd=src, check=True)
    output = args.staging_directory / "lib/grammar-worker.mjs"
    output.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src / "dist/server/index.js", output)
