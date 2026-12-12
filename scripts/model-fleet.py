"""Read-only model retirement audit. Never execute or deploy audited repository code."""
import concurrent.futures
import datetime as dt
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OWNER = "Masato-Nasu"
DATES = {
    "gpt-5": "2026-12-11", "gpt-5-2025-08-07": "2026-12-11",
    "gpt-5-mini": "2026-12-11", "gpt-5-mini-2025-08-07": "2026-12-11",
    "gpt-5-nano": "2026-12-11", "gpt-5-nano-2025-08-07": "2026-12-11",
    "gpt-5-pro": "2026-12-11", "gpt-5-pro-2025-10-06": "2026-12-11",
    "o3": "2026-12-11", "o3-2025-04-16": "2026-12-11", "o3-pro": "2026-12-11", "o3-pro-2025-06-10": "2026-12-11",
    "tts-1": "2027-01-06", "tts-1-hd": "2027-01-06", "gpt-4o-mini-tts": "2027-01-06",
    "gpt-4o-mini-tts-2025-03-20": "2027-01-06", "gpt-4o-mini-tts-2025-12-15": "2027-01-06",
    "gpt-4o": "2027-01-14", "gpt-4o-mini": "2027-01-14", "gpt-4.1": "2027-01-14", "gpt-4.1-mini": "2027-01-14",
    "gpt-4o-2024-08-06": "2027-01-14", "gpt-4o-2024-11-20": "2027-01-14", "gpt-4o-mini-2024-07-18": "2027-01-14",
    "gpt-4.1-2025-04-14": "2027-01-14", "gpt-4.1-mini-2025-04-14": "2027-01-14",
    "gpt-realtime": "2027-01-20", "gpt-realtime-2025-08-28": "2027-01-20", "gpt-audio": "2027-01-20",
    "gpt-audio-2025-08-28": "2027-01-20", "gpt-4o-audio": "2027-01-20", "gpt-4o-realtime": "2027-01-20",
    "gpt-realtime-mini": "2027-01-20", "gpt-realtime-mini-2025-12-15": "2027-01-20", "gpt-audio-mini": "2027-01-20",
    "gpt-audio-mini-2025-12-15": "2027-01-20", "gpt-4o-mini-realtime": "2027-01-20", "gpt-4o-mini-audio": "2027-01-20",
    "gpt-4o-mini-transcribe-2025-03-20": "2027-01-20",
    "gpt-5.5-cyber-preview": "2027-02-01",
    "gpt-image-2": "2027-02-10", "gpt-image-2-2026-04-21": "2027-02-10",
    "whisper-1": "2027-02-26", "gpt-4o-transcribe": "2027-02-26", "gpt-4o-mini-transcribe": "2027-02-26",
    "gpt-4o-mini-transcribe-2025-12-15": "2027-02-26", "gpt-4o-transcribe-diarize": "2027-02-26",
    "gpt-5.4-nano": "2027-04-01", "gpt-5.4-nano-2026-03-17": "2027-04-01",
    "gpt-5.1": "2027-04-01", "gpt-5.1-2025-11-13": "2027-04-01",
    "gpt-realtime-2": "2027-06-01", "gpt-live-1": "2027-06-01",
}
# The official source is https://developers.openai.com/api/docs/deprecations.
# A lexical reference is NOT proof of a live model call. Review all candidates.
TOKEN = re.compile(r'(?<![A-Za-z0-9_.-])(?:' + '|'.join(re.escape(x) for x in sorted(DATES,key=len,reverse=True)) + r')(?![A-Za-z0-9_.-])')
EXT = {".js",".mjs",".cjs",".ts",".tsx",".jsx",".html",".py",".json",".toml",".yaml",".yml",".php",".go",".rs",".rb",".java",".swift",".kt",".sh",".vue",".svelte",".ipynb",".env",".txt"}
MAX_BYTES = 100_000_000
ENV = {**os.environ,"GIT_TERMINAL_PROMPT":"0","GIT_CONFIG_NOSYSTEM":"1","GIT_CONFIG_GLOBAL":"/dev/null"}
def git(args, timeout=120):
    return subprocess.run(["git","-c","protocol.file.allow=never",*args], stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,env=ENV,timeout=timeout,check=True).stdout
def update_official_dates():
    """Read only the public official model table; never use it to deploy code."""
    global TOKEN
    url="https://developers.openai.com/api/docs/deprecations.md"
    request=urllib.request.Request(url,headers={"User-Agent":"MASATO-LAB model retirement audit","Accept":"text/markdown"})
    with urllib.request.urlopen(request,timeout=25) as response:
        if response.geturl()!=url: raise ValueError("Unexpected official URL")
        raw=response.read(2_000_001)
    if len(raw)>2_000_000: raise ValueError("Official table too large")
    body=raw.decode("utf-8").split("## Upcoming deprecations",1)[1].split("## Feature and endpoint deprecations",1)[0]
    count=0
    for line in body.splitlines():
        fields=line.split("|")
        if len(fields)<6: continue
        date=fields[1].strip().strip("*")
        try: date=dt.datetime.strptime(date,"%b %d, %Y").date().isoformat()
        except ValueError: continue
        for model in re.findall(r"\x60([A-Za-z0-9_.-]+)\x60",fields[2]):
            DATES[model]=date
            count+=1
    if count<10: raise ValueError("Official model table not recognized")
    TOKEN=re.compile(r'(?<![A-Za-z0-9_.-])(?:'+'|'.join(re.escape(x) for x in sorted(DATES,key=len,reverse=True))+r')(?![A-Za-z0-9_.-])')
    return count

def findings(path, data, today):
    rows=[]
    kind="reference" if re.search(r'(^|/)(tests?|docs?|examples?|\.github|scripts)/',path,re.I) or path.endswith(".test.js") or path.endswith(".test.mjs") else "runtime_candidate"
    for number,line in enumerate(data.splitlines(),1):
        for model in sorted(set(TOKEN.findall(line))):
            # Short identifiers also occur in variable names and embedded media.
            if model=="o3" and not re.search(r'["\x27\x60]o3["\x27\x60]',line): continue
            label=kind
            if path=="shared/ai/policy.json" and re.search(r'"\s*:\s*"\d{4}-\d{2}-\d{2}"',line): label="reference"
            if path in {"script.js","api-response-fix.js","worker.mjs"} and ("gpt-6-luna" in line or "isGpt5Family" in line or "return /^gpt-5" in line) and "gpt-5-mini" in line: label="migration_reference"
            if path=="api-response-fix.js" and "return /^gpt-5" in line: label="migration_reference"
            rows.append({"path":path,"line":number,"model":model,"date":DATES[model],"status":"retired" if DATES[model]<=today else "scheduled","kind":label})
    return rows
def scan(name,today):
    result={"repository":name,"status":"error","matches":[],"skipped":[]}
    if not re.fullmatch(r"[A-Za-z0-9_.-]+",name) or name in (".",".."):
        return result
    try:
        with tempfile.TemporaryDirectory() as d:
            dest=str(Path(d)/"repo.git")
            git(["clone","--quiet","--bare","--depth=1","--single-branch","--",f"https://github.com/{OWNER}/{name}.git",dest],300)
            result["commit"]=git(["--git-dir",dest,"rev-parse","HEAD"]).decode().strip()
            for entry in git(["--git-dir",dest,"ls-tree","-r","-l","-z","HEAD"]).split(b"\0"):
                if not entry: continue
                meta,rawpath=entry.split(b"\t",1)
                mode,kind,sha,size=meta.split()
                path=rawpath.decode("utf-8","replace")
                if kind!=b"blob" or mode==b"120000": continue
                p=Path(path)
                if p.suffix.lower() not in EXT and not p.name.startswith(".env"): continue
                if any(x in {"node_modules",".git"} for x in p.parts) or p.name in {"package-lock.json","npm-shrinkwrap.json"}: continue
                if int(size)>MAX_BYTES:
                    result["skipped"].append(path)
                    continue
                # Object id is Git-generated, and the subprocess returns data only.
                data=git(["--git-dir",dest,"cat-file","blob",sha.decode()]).decode("utf-8","replace")
                result["matches"].extend(findings(path,data,today))
            result["status"]="partial" if result["skipped"] else "ok"
    except (OSError,ValueError,subprocess.SubprocessError):
        pass
    return result
def main():
    groups=json.loads((ROOT/"security/public-repositories.json").read_text())
    names=groups[int(sys.argv[1])]
    today=dt.datetime.now(dt.timezone.utc).date().isoformat()
    bad=False
    try:
        print("OFFICIAL_MODEL_TABLE_ENTRIES="+str(update_official_dates()),flush=True)
    except (OSError,ValueError,IndexError,UnicodeError):
        print("OFFICIAL_MODEL_TABLE_UNVERIFIED; using known dates",flush=True)
        bad=True
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for result in pool.map(lambda name:scan(name,today),names):
            print(json.dumps(result,ensure_ascii=True),flush=True)
            bad |= result["status"]!="ok" or any(r["status"]=="retired" and r["kind"]=="runtime_candidate" for r in result["matches"])
    if bad: raise SystemExit(1)
if __name__=="__main__":main()
