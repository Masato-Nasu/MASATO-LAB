"""Read-only audit of the explicit public repository inventory. Never run repository code."""
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
IMAGE = 'ghcr.io/gitleaks/gitleaks@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f'
OWNER = 'Masato-Nasu'
SAFE = re.compile(r'^[A-Za-z0-9_.-]+$')

def run(args, cwd=None, timeout=180):
    return subprocess.run(args, cwd=cwd, stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL, timeout=timeout,
                          env={**os.environ, 'GIT_TERMINAL_PROMPT':'0',
                               'GIT_CONFIG_NOSYSTEM':'1', 'GIT_CONFIG_GLOBAL':'/dev/null',
                               'NPM_CONFIG_USERCONFIG':'/dev/null', 'NPM_CONFIG_GLOBALCONFIG':'/tmp/masato-fleet-empty-global-npmrc',
                               'NPM_CONFIG_IGNORE_SCRIPTS':'true'})

def git(repo, *args):
    p = run(['git', '--git-dir', str(repo), *args])
    if p.returncode: raise RuntimeError('git_failed')
    return p.stdout

def lock_paths(raw):
    paths = raw.decode('utf-8', errors='strict').split('\0')
    return [p for p in paths if PurePosixPath(p).name in ('package-lock.json','npm-shrinkwrap.json','pnpm-lock.yaml','yarn.lock','bun.lock','bun.lockb') and not any(x in ('..','node_modules','.git') for x in PurePosixPath(p).parts) and not p.startswith('/')]

def classify_audit(raw, status):
    try:
        d = json.loads(raw)
        v = d['metadata']['vulnerabilities']
        counts = {k:v[k] for k in ('info','low','moderate','high','critical')}
        if any(type(x) is not int or x < 0 for x in counts.values()): raise ValueError()
        if status not in (0,1) or d.get('error'): raise ValueError()
        if status != 0 and not any(counts.values()): raise ValueError()
        return counts
    except (ValueError, TypeError, KeyError, UnicodeError):
        return None

def dependency_scan(repo, work):
    paths = lock_paths(git(repo,'ls-tree','-r','-z','--name-only','HEAD'))
    npm = [p for p in paths if PurePosixPath(p).name in ('package-lock.json','npm-shrinkwrap.json')]
    other = len(paths)-len(npm)
    counts = dict(info=0,low=0,moderate=0,high=0,critical=0)
    failed = 0
    for index,path in enumerate(npm):
        try:
            folder = work / ('npm-'+str(index));folder.mkdir()
            parent = str(PurePosixPath(path).parent)
            manifest = 'package.json' if parent=='.' else parent+'/package.json'
            (folder/'package.json').write_bytes(git(repo,'show','HEAD:'+manifest))
            (folder/PurePosixPath(path).name).write_bytes(git(repo,'show','HEAD:'+path))
            p = run(['npm','audit','--json','--package-lock-only','--ignore-scripts','--registry=https://registry.npmjs.org','--no-fund'],cwd=folder,timeout=90)
            result=classify_audit(p.stdout,p.returncode)
            if result is None: failed+=1
            else:
                for k in counts: counts[k]+=result[k]
        except (OSError, RuntimeError, subprocess.TimeoutExpired): failed+=1
    return {'npm_lockfiles':len(npm),'other_lockfiles_unscanned':other,'audit_errors':failed,**counts}

def scan(name):
    if not SAFE.fullmatch(name) or name in ('.','..'): raise ValueError('invalid inventory')
    result={'repository':name,'secret_scan':'error','dependencies':None}
    try:
        with tempfile.TemporaryDirectory() as d:
            work=Path(d);repo=work/'mirror.git'
            p=run(['git','-c','protocol.file.allow=never','clone','--mirror','--','https://github.com/'+OWNER+'/'+name+'.git',str(repo)],timeout=300)
            if p.returncode: return result
            # Bare mirror: no checkout, no submodules, no repository hooks or scripts.
            try:
                p=run(['docker','run','--rm','--network','none','--cap-drop','ALL','--security-opt','no-new-privileges',
                       '-e','GIT_CONFIG_COUNT=1','-e','GIT_CONFIG_KEY_0=safe.directory','-e','GIT_CONFIG_VALUE_0=/repo',
                       '-v',str(repo)+':/repo:ro',IMAGE,'git','--log-opts=--all --full-history','--redact=100',
                       '--exit-code=42','--ignore-gitleaks-allow','--no-banner','/repo'],timeout=240)
                result['secret_scan']={0:'no_matches',42:'candidates'}.get(p.returncode,'error')
            except subprocess.TimeoutExpired: pass
            try: result['dependencies']=dependency_scan(repo,work)
            except (OSError, RuntimeError, UnicodeError, subprocess.TimeoutExpired): pass
    except (OSError, subprocess.TimeoutExpired): pass
    return result

def main():
    groups=json.loads((ROOT/'security/public-repositories.json').read_text())
    names=groups[int(sys.argv[1])]
    if run(['docker','pull',IMAGE],timeout=180).returncode: raise SystemExit('Scanner image unavailable')
    errors=False
    for name in names:
        result=scan(name)
        # Never print scanner output, findings, source, package names or credentials.
        print(json.dumps(result,ensure_ascii=True),flush=True)
        dep=result['dependencies']
        errors |= result['secret_scan']!='no_matches' or dep is None or bool(dep['audit_errors'] or dep['high'] or dep['critical'])
    if errors: raise SystemExit(1)

if __name__=='__main__': main()
