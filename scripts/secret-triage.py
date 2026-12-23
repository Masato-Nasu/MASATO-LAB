"""Classify public-history candidates locally; never emit a value, fingerprint, path or commit."""
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import sys

spec=importlib.util.spec_from_file_location('fleet',Path(__file__).with_name('fleet-audit.py'))
fleet=importlib.util.module_from_spec(spec)
spec.loader.exec_module(fleet)
NAMES=('MASATO-LAB',)

def category(secret):
    if not isinstance(secret,str) or not secret or len(secret)>4096:
        return 'unclassified'
    if re.fullmatch(r'(?:sk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{35}|gh[pousr]_[A-Za-z0-9_]{30,}|github_pat_[A-Za-z0-9_]{35,}|(?:AKIA|ASIA)[A-Z0-9]{16}|xox[baprs]-[A-Za-z0-9-]{10,})',secret):
        return 'provider_format'
    if re.fullmatch(r'(?:your|replace|insert|example|dummy|sample|test|fake|placeholder)[_-]?(?:openai[_-]?)?(?:api[_-]?)?(?:key|token|secret)(?:[_-]?(?:here|value|123|1234|123456))?',secret,re.I):
        return 'placeholder_like'
    if re.fullmatch(r'[0-9a-fA-F]{32,128}',secret):
        return 'hex_like_unverified'
    if re.fullmatch(r'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+',secret):
        return 'jwt_like_unverified'
    return 'generic_unverified'

def location(path):
    if not isinstance(path,str): return 'other'
    p=path.lower()
    if re.search(r'(^|/)(tests?|fixtures?|examples?|samples?)(/|$)',p) or re.search(r'\.(test|spec)\.',p): return 'test_or_example'
    if p.endswith(('.md','.rst','.txt')): return 'documentation'
    if p.endswith(('.json','.toml','.yaml','.yml','.env','.ini')) or '/.env' in p: return 'configuration'
    if p.endswith(('.js','.mjs','.cjs','.ts','.tsx','.html','.py','.css')): return 'source'
    return 'other'

def in_default_head(repo,secret):
    if not isinstance(secret,str) or not secret or len(secret)>4096 or '\n' in secret or '\r' in secret or '\0' in secret:
        return 'unknown'
    try:
        p=subprocess.run(['git','--git-dir',str(repo),'grep','-F','-q','-f','-','HEAD','--'],
            input=(secret+'\n').encode(),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=45,
            env={**os.environ,'GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':'/dev/null','GIT_TERMINAL_PROMPT':'0'})
        return {0:'present',1:'not_found'}.get(p.returncode,'unknown')
    except (OSError,UnicodeError,subprocess.TimeoutExpired): return 'unknown'

def semantic_context(source, value):
    if not isinstance(value,str) or not value or len(value)>4096 or not isinstance(source,str) or value not in source:
        return 'unavailable'
    quoted=r'["\x27\x60]'+re.escape(value)+r'["\x27\x60]'
    names=re.findall(r'\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*'+quoted,source)
    storage=r'\b(?:localStorage|sessionStorage)\s*\.\s*(?:getItem|setItem|removeItem)\s*\(\s*'
    if re.search(storage+quoted,source):
        return 'browser_storage_identifier'
    for name in names:
        escaped=re.escape(name)
        # Storage identifiers are not the stored credential. Flag ambiguous usage instead.
        if re.search(storage+escaped+r'\b',source):
            if re.search(r'(?:Bearer|Authorization|apiKey\s*:|token\s*:)[^\r\n]{0,150}\b'+escaped+r'\b',source,re.I):
                return 'ambiguous_credential_usage'
            return 'browser_storage_identifier'
    if any(re.search(r'(?:api.?key|secret|token|password|credential)',n,re.I) for n in names):
        return 'credential_named_literal'
    if any(re.search(r'(?:hash|checksum|digest|seed|fingerprint)',n,re.I) for n in names):
        return 'hash_or_seed_named_literal'
    return 'unresolved_literal'

def detailed_usage(source,value):
    if not isinstance(value,str) or not value or value not in source: return 'unavailable'
    quoted=r'["\x27\x60]'+re.escape(value)+r'["\x27\x60]'
    names=re.findall(r'\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*'+quoted,source)
    # Only fixed, broad labels are output. No variable names, provider URLs,
    # source fragments, or credentials are emitted.
    for name in names:
        n=re.escape(name)
        uses=[x for x in source.splitlines() if re.search(r'\b'+n+r'\b',x) and value not in x]
        use='\n'.join(uses)
        if re.search(r'(?:Authorization|Bearer|api[_-]?key|x-api-key|access[_-]?token|appid|app[_-]?id|token)[^\r\n]{0,120}\b'+n+r'\b',use,re.I) or re.search(r'\b'+n+r'\b[^\r\n]{0,80}(?:Authorization|Bearer|api[_-]?key|x-api-key)',use,re.I):
            if re.search(r'https?://[^"\x27\s]*(?:openai\.com|googleapis\.com)',source,re.I): return 'known_provider_auth_pattern'
            return 'possible_network_auth'
        if re.search(r'(?:crypto|subtle|HMAC|encrypt|decrypt|sha256|checksum|digest|hash|seed|random)',use,re.I): return 'possible_hash_seed_or_crypto'
        if re.search(r'(?:localStorage|sessionStorage)\s*\.\s*(?:getItem|setItem|removeItem)\s*\(\s*'+n+r'\b',use): return 'storage_identifier'
        if re.search(r'(?:fetch\s*\(|XMLHttpRequest|ajax|axios|https?://|URLSearchParams|\.searchParams|headers|\.src\s*=)',use,re.I): return 'possible_network_usage'
        if not uses: return 'unused_named_literal'
    return 'unresolved_named_literal'

def service_hint(source,value):
    # Fixed allowlisted names only, not arbitrary domains or paths.
    services={
        'OpenAI':r'api\.openai\.com',
        'Hugging Face Spaces':r'(?:hf\.space|huggingface\.co|hf\.co)',
        'DeepL':r'(?:api(?:-free)?\.deepl\.com|deepl\.com)',
        'LibreTranslate':r'(?:libretranslate\.com|libretranslate\.de|libretranslate\.org)',
        'MyMemory':r'(?:mymemory\.translated\.net|api\.mymemory\.translated\.net)',
        'Microsoft Translator':r'(?:api\.cognitive\.microsofttranslator\.com|api\.microsofttranslator\.com)',
        'Yandex':r'(?:translate\.yandex\.net|api\.cloud\.yandex\.net)',
        'Open-Meteo':r'open-meteo\.com',
        'IPinfo':r'ipinfo\.io',
        'Abstract API':r'abstractapi\.com',
        'Nominatim':r'nominatim\.openstreetmap\.org',
        'Positionstack':r'positionstack\.com',
        'LocationIQ':r'locationiq\.com',
        'Apilayer':r'apilayer\.com',
        'Aztro':r'aztro\.sameerkumar\.website',
        'AstroAPI':r'astroapi\.com',
        'Google':r'(?:googleapis\.com|maps\.google\.com)',
        'OpenWeather':r'openweathermap\.org',
        'AstrologyAPI':r'astrologyapi\.com',
        'Prokerala':r'api\.prokerala\.com',
        'FreeAstrologyAPI':r'freeastrologyapi\.com',
        'GeoNames':r'geonames\.org',
        'OpenCage':r'opencagedata\.com',
        'Geoapify':r'geoapify\.com',
        'IPGeolocation':r'ipgeolocation\.io',
        'TimeZoneDB':r'timezonedb\.com',
        'WeatherAPI':r'weatherapi\.com',
        'Mapbox':r'mapbox\.com',
        'Astro-Seek':r'astro-seek\.com',
        'Azure':r'(?:azure\.com|cognitiveservices\.azure\.com)',
        'RapidAPI':r'rapidapi\.com',
        'NASA':r'api\.nasa\.gov',
        'Supabase':r'supabase\.co',
        'Firebase':r'(?:firebaseio\.com|firebaseapp\.com)',
        'Unsplash':r'api\.unsplash\.com',
    }
    found=sorted(k for k,p in services.items() if re.search(r'https?://[^\s"\x27<>]{0,150}'+p+r'(?=[:/\s"\x27<>?]|$)',source,re.I))
    return '+'.join(found) if found else 'unknown_service'


def fixture_evidence(source, value):
    if not isinstance(value,str) or not value or value not in source: return 'unavailable'
    lines=source.splitlines()
    hits=[i for i,line in enumerate(lines) if value in line]
    nearby='\n'.join('\n'.join(lines[max(0,i-3):i+4]) for i in hits)
    flags=[]
    if re.search(r'(?:test|fake|dummy|mock|sample|example|placeholder|fixture|invalid|not[-_ ]?real|wrong)',value,re.I): flags.append('literal_fixture_marker')
    if re.search(r'\b(?:assert(?:Equal|NotEqual|True|False)?|expect|assertEquals|assert_eq|assertThat)\b',nearby,re.I): flags.append('near_assertion')
    if re.search(r'\b(?:mock|stub|fixture|fake|dummy|monkeypatch|mockImplementation|mockResolvedValue|intercept|vi\.mock|jest\.mock)\b',nearby,re.I): flags.append('near_mock')
    if re.search(r'\b(?:mock|stub|fixture|fake|dummy|monkeypatch|mockImplementation|mockResolvedValue|intercept|vi\.mock|jest\.mock)\b',source,re.I): flags.append('file_mock_context')
    if re.search(r'\b(?:Authorization|Bearer|api[_-]?key|token|secret|password)\b',nearby,re.I): flags.append('near_auth_term')
    if service_hint(nearby,value)!='unknown_service': flags.append('near_known_service')
    if re.search(r'(?:http://localhost|https?://127\.0\.0\.1|https?://(?:example\.(?:com|org|net)|[^/\s"\x27]*\.invalid))',nearby,re.I): flags.append('near_local_or_example_url')
    return '+'.join(flags) if flags else 'no_fixture_evidence'

def source_context(repo, finding, value, head_state):
    path=finding.get('File')
    sha=finding.get('Commit')
    if not isinstance(path,str) or not path or len(path)>1024 or '\0' in path or path.startswith('/') or '..' in Path(path).parts:
        return 'unavailable'
    refs=[]
    if head_state=='present': refs.append('HEAD')
    if isinstance(sha,str) and re.fullmatch(r'[a-fA-F0-9]{40,64}',sha): refs.extend([sha,sha+'^'])
    for ref in refs:
        try:
            raw=fleet.git(repo,'show',ref+':'+path)
            if len(raw)>2000000: continue
            source=raw.decode('utf-8','strict')
            context=semantic_context(source,value)
            if location(path)=='test_or_example' and value in source:
                return context+':'+fixture_evidence(source,value)
            if context=='credential_named_literal': return context+':'+detailed_usage(source,value)+':'+service_hint(source,value)
            if context!='unavailable': return context
        except (RuntimeError,UnicodeError,OSError,subprocess.TimeoutExpired): pass
    return 'unavailable'

def scan(name):
    result={'repository':name,'status':'error','total':0,'groups':[]}
    with tempfile.TemporaryDirectory() as d:
        work=Path(d); repo=work/'mirror.git'
        if fleet.run(['git','-c','protocol.file.allow=never','clone','--mirror','--','https://github.com/'+fleet.OWNER+'/'+name+'.git',str(repo)],timeout=300).returncode:
            return result
        report=work/'report'; report.mkdir(); report.chmod(0o777)
        p=fleet.run(['docker','run','--rm','--network','none','--cap-drop','ALL','--security-opt','no-new-privileges',
            '-e','GIT_CONFIG_COUNT=1','-e','GIT_CONFIG_KEY_0=safe.directory','-e','GIT_CONFIG_VALUE_0=/repo',
            '-v',str(repo)+':/repo:ro','-v',str(report)+':/report',fleet.IMAGE,'git','--log-opts=--all --full-history',
            '--redact=0','--exit-code=42','--ignore-gitleaks-allow','--report-format=json','--report-path=/report/findings.json','--no-banner','/repo'],timeout=300)
        if p.returncode not in (0,42): return result
        # Unredacted report is confined to the disposable runner directory; no artifacts/logs.
        findings=json.loads((report/'findings.json').read_text())
        groups={}
        for item in findings:
            value=item.get('Secret')
            head=in_default_head(repo,value)
            k=(category(value),location(item.get('File')),head,source_context(repo,item,value,head))
            groups[k]=groups.get(k,0)+1
        result.update(status='classified',total=len(findings),groups=[dict(category=k[0],context=k[1],default_head=k[2],usage=k[3],count=v) for k,v in sorted(groups.items())])
        if (p.returncode==42)!=bool(findings): result['status']='error'
    return result

def main():
    if fleet.run(['docker','pull',fleet.IMAGE],timeout=180).returncode: raise SystemExit('Scanner unavailable')
    errors=False
    for name in NAMES:
        try: r=scan(name)
        except Exception: r={'repository':name,'status':'error','total':0,'groups':[]}
        print(json.dumps(r,ensure_ascii=True),flush=True)
        errors |= r['status']!='classified'
    if errors: raise SystemExit(1)

if __name__=='__main__':main()
