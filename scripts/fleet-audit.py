"""Read-only audit of public repositories, including newly discovered ones. Never run repository code."""
import hashlib
import json
import urllib.request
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

def tracked_paths(raw):
    return [p for p in raw.decode('utf-8', errors='strict').split('\0')
            if p and not p.startswith('/') and not any(x in ('..','node_modules','.git') for x in PurePosixPath(p).parts)]

def lock_paths(raw):
    return [p for p in tracked_paths(raw) if PurePosixPath(p).name in
            ('package-lock.json','npm-shrinkwrap.json','pnpm-lock.yaml','yarn.lock','bun.lock','bun.lockb')]

def requirement_paths(paths):
    return [p for p in paths if re.fullmatch(r'requirements(?:[-_.][A-Za-z0-9_.-]+)?\.txt', PurePosixPath(p).name, re.I)]

def parse_requirements(raw):
    """Only literal pinned public package identifiers. Never execute pip or resolve URLs."""
    pins=set()
    unresolved=0
    for line in raw.decode('utf-8',errors='strict').splitlines():
        line=re.split(r'\s+#',line.strip(),maxsplit=1)[0].strip()
        if not line or line.startswith('#'):
            continue
        m=re.fullmatch(r'([A-Za-z0-9][A-Za-z0-9_.-]{0,127})(?:\[[A-Za-z0-9_,.-]+\])?\s*==\s*([A-Za-z0-9][A-Za-z0-9_.!+-]{0,127})',line)
        if not m:
            unresolved+=1
            continue
        name=re.sub(r'[-_.]+','-',m.group(1)).lower()
        pins.add((name,m.group(2)))
    return pins,unresolved

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        raise ValueError('Unexpected OSV redirect')

def osv_query(pins):
    """Read-only batch lookups; send only public package names and literal versions."""
    url='https://api.osv.dev/v1/querybatch'
    opener=urllib.request.build_opener(NoRedirect())
    findings=set()
    for start in range(0,len(pins),100):
        batch=pins[start:start+100]
        body=json.dumps({'queries':[{'package':{'ecosystem':'PyPI','name':name},'version':version} for name,version in batch]}).encode()
        request=urllib.request.Request(url,data=body,headers={'Content-Type':'application/json','User-Agent':'MASATO-LAB security audit'},method='POST')
        with opener.open(request,timeout=25) as response:
            if response.geturl()!=url or response.status!=200:
                raise ValueError('Unexpected OSV response')
            raw=response.read(2_000_001)
        if len(raw)>2_000_000:
            raise ValueError('OSV response too large')
        results=json.loads(raw)['results']
        if not isinstance(results,list) or len(results)!=len(batch):
            raise ValueError('Incomplete OSV batch')
        for result in results:
            if not isinstance(result,dict) or result.get('next_page_token') or set(result)-{'vulns','next_page_token'}:
                raise ValueError('Incomplete or unrecognized OSV result')
            vulns=result.get('vulns',[])
            if not isinstance(vulns,list):
                raise ValueError('Invalid OSV vulnerabilities')
            for vuln in vulns:
                identifier=vuln['id']
                if not isinstance(identifier,str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,127}',identifier):
                    raise ValueError('Invalid OSV advisory ID')
                findings.add(identifier)
    return sorted(findings)

def python_scan(repo,paths):
    requirements=requirement_paths(paths)
    pins=set()
    unresolved=errors=0
    for path in requirements:
        try:
            raw=git(repo,'show','HEAD:'+path)
            if len(raw)>1_000_000:
                raise ValueError('Requirements file too large')
            found,other=parse_requirements(raw)
            pins.update(found);unresolved+=other
        except (OSError,RuntimeError,ValueError,subprocess.TimeoutExpired):
            errors+=1
    advisories=[]
    if len(pins)>1000:
        errors+=1
    elif pins:
        try:
            advisories=osv_query(sorted(pins))
        except (OSError,ValueError,TypeError,KeyError,AttributeError,subprocess.TimeoutExpired):
            errors+=1
    return {'requirement_files':len(requirements),'pinned_packages':len(pins),
            'unresolved_lines':unresolved,'audit_errors':errors,'advisory_ids':advisories}

def other_dependency_manifests(paths,npm):
    npm_dirs={PurePosixPath(p).parent for p in npm}
    other={'pyproject.toml','pipfile','pipfile.lock','poetry.lock','uv.lock','setup.py','setup.cfg',
           'cargo.toml','cargo.lock','go.mod','go.sum','gemfile','gemfile.lock','composer.json',
           'composer.lock','pom.xml','build.gradle','build.gradle.kts','gradle.lockfile',
           'libs.versions.toml','packages.lock.json','package.resolved','pubspec.lock','pubspec.yaml'}
    return sum(PurePosixPath(p).name.lower() in other or
               (PurePosixPath(p).name=='package.json' and PurePosixPath(p).parent not in npm_dirs)
               for p in paths)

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
    raw=git(repo,'ls-tree','-r','-z','--name-only','HEAD')
    tracked=tracked_paths(raw)
    paths=lock_paths(raw)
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
    python=python_scan(repo,tracked)
    other_manifests=other_dependency_manifests(tracked,npm)
    partial=bool(other or other_manifests or python['unresolved_lines'] or python['audit_errors'])
    return {'npm_lockfiles':len(npm),'other_lockfiles_unscanned':other,'other_manifests_unreviewed':other_manifests,
            'coverage_partial':partial,'python':python,'audit_errors':failed,**counts,'advisories':details}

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
                if result['secret_rules'] is None or (result['secret_scan']=='no_matches' and result['secret_rules']) or (result['secret_scan']=='candidates' and not result['secret_rules']):
                    result['secret_scan']='error'
            except subprocess.TimeoutExpired: pass
            try: result['dependencies']=dependency_scan(repo,work)
            except (OSError, RuntimeError, UnicodeError, subprocess.TimeoutExpired): pass
    except (OSError, subprocess.TimeoutExpired): pass
    return result

def discover_repositories():
    names = set()
    for page in range(1, 101):
        url = f'https://api.github.com/users/{OWNER}/repos?type=owner&per_page=100&page={page}'
        request = urllib.request.Request(url, headers={'Accept':'application/vnd.github+json',
                                                       'User-Agent':'MASATO-LAB security fleet audit'})
        with urllib.request.urlopen(request, timeout=25) as response:
            if response.geturl() != url:
                raise ValueError('Unexpected inventory URL')
            raw = response.read(10_000_001)
        if len(raw) > 10_000_000:
            raise ValueError('Inventory too large')
        entries = json.loads(raw)
        if not isinstance(entries,list) or len(entries)>100:
            raise ValueError('Invalid inventory')
        for entry in entries:
            name = entry['name']
            if (entry['owner']['login'].lower()!=OWNER.lower() or entry['private'] is not False
                or not isinstance(name,str) or not SAFE.fullmatch(name) or name in ('.','..')):
                raise ValueError('Invalid inventory entry')
            names.add(name)
        if len(entries)<100:
            if not names:
                raise ValueError('Empty inventory')
            return names
    raise ValueError('Inventory pagination limit exceeded')

def audit_group(groups,index,discovered):
    configured = {name.lower() for group in groups for name in group}
    extras = [name for name in sorted(discovered) if name.lower() not in configured
              and int.from_bytes(hashlib.sha256(name.lower().encode()).digest(),'big') % len(groups)==index]
    return [*groups[index],*extras]

def main():
    groups=json.loads((ROOT/'security/public-repositories.json').read_text())
    index=int(sys.argv[1])
    inventory_error=False
    try:
        names=audit_group(groups,index,discover_repositories())
    except (OSError,ValueError,KeyError,TypeError,AttributeError):
        names=groups[index]
        inventory_error=True
        print('PUBLIC_INVENTORY_UNVERIFIED: scanning configured repositories only',flush=True)
    print('PUBLIC_REPOSITORIES_IN_GROUP='+str(len(names)),flush=True)
    if run(['docker','pull',IMAGE],timeout=180).returncode: raise SystemExit('Scanner image unavailable')
    errors=inventory_error
    for name in names:
        result=scan(name)
        # Never print scanner output, findings, source, package names or credentials.
        print(json.dumps(result,ensure_ascii=True),flush=True)
        dep=result['dependencies']
        errors |= result['secret_scan']!='no_matches' or dep is None or bool(dep['audit_errors'] or dep['high'] or dep['critical'] or dep.get('coverage_partial') or dep.get('python',{}).get('advisory_ids'))
    if errors: raise SystemExit(1)

if __name__=='__main__': main()
