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

def advisory_details(raw):
    """Only structured public npm metadata. Never print advisory text or raw reports."""
    try:
        data=json.loads(raw)['vulnerabilities']
        results=[]
        for name,v in data.items():
            if not re.fullmatch(r'(?:@[a-z0-9_.-]+/)?[a-z0-9_.-]{1,100}',name) or v.get('severity') not in ('moderate','high','critical'):
                continue
            fixes=v.get('fixAvailable')
            version=fixes.get('version') if isinstance(fixes,dict) else None
            target=fixes.get('name') if isinstance(fixes,dict) else None
            if not isinstance(version,str) or not re.fullmatch(r'\d+\.\d+\.\d+(?:[-.][a-zA-Z0-9.]+)?',version): version=None
            if not isinstance(target,str) or not re.fullmatch(r'(?:@[a-z0-9_.-]+/)?[a-z0-9_.-]{1,100}',target): target=None
            advisory_ids=[x['source'] for x in v.get('via',[]) if isinstance(x,dict) and type(x.get('source')) is int]
            results.append({'package':name,'severity':v['severity'],'direct':v.get('isDirect') is True,'advisory_ids':advisory_ids,'fix_available':bool(fixes),'fix_target':target,'fix_version':version,'major_change':bool(isinstance(fixes,dict) and fixes.get('isSemVerMajor'))})
        return results
    except (TypeError,ValueError,KeyError,AttributeError):
        return []

def secret_rule_counts(report):
    """No filenames, commit hashes, match text or secret values leave the runner."""
    try:
        data=json.loads(report.read_text())
        counts={}
        for finding in data:
            rule=finding.get('RuleID')
            if not isinstance(rule,str) or not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}',rule):
                rule='other'
            counts[rule]=counts.get(rule,0)+1
        return counts
    except (OSError,ValueError,TypeError,AttributeError):
        return None

def dependency_scan(repo, work):
    paths = lock_paths(git(repo,'ls-tree','-r','-z','--name-only','HEAD'))
    npm = [p for p in paths if PurePosixPath(p).name in ('package-lock.json','npm-shrinkwrap.json')]
    other = len(paths)-len(npm)
    counts = dict(info=0,low=0,moderate=0,high=0,critical=0)
    failed = 0
    details=[]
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
                details.extend(advisory_details(p.stdout))
        except (OSError, RuntimeError, subprocess.TimeoutExpired): failed+=1
    return {'npm_lockfiles':len(npm),'other_lockfiles_unscanned':other,'audit_errors':failed,**counts,'advisories':details}

def scan(name):
    if not SAFE.fullmatch(name) or name in ('.','..'): raise ValueError('invalid inventory')
    result={'repository':name,'secret_scan':'error','secret_rules':None,'dependencies':None}
    try:
        with tempfile.TemporaryDirectory() as d:
            work=Path(d);repo=work/'mirror.git'
            p=run(['git','-c','protocol.file.allow=never','clone','--mirror','--','https://github.com/'+OWNER+'/'+name+'.git',str(repo)],timeout=300)
            if p.returncode: return result
            # Bare mirror: no checkout, no submodules, no repository hooks or scripts.
            try:
                report=work/'report';report.mkdir();report.chmod(0o777)
                p=run(['docker','run','--rm','--network','none','--cap-drop','ALL','--security-opt','no-new-privileges',
                       '-e','GIT_CONFIG_COUNT=1','-e','GIT_CONFIG_KEY_0=safe.directory','-e','GIT_CONFIG_VALUE_0=/repo',
                       '-v',str(repo)+':/repo:ro','-v',str(report)+':/report',IMAGE,'git','--log-opts=--all --full-history','--redact=100',
                       '--exit-code=42','--ignore-gitleaks-allow','--report-format=json','--report-path=/report/findings.json','--no-banner','/repo'],timeout=240)
                result['secret_scan']={0:'no_matches',42:'candidates'}.get(p.returncode,'error')
                result['secret_rules']=secret_rule_counts(report/'findings.json')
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
