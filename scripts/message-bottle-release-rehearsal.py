"""Prepare and compile the exact reviewed release. No deployment or D1 writes."""
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

spec=importlib.util.spec_from_file_location('preflight',Path(__file__).with_name('message-bottle-preflight.py'))
p=importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)
RELEASE='3975dc9a8eb5d76c417d295bd9b23dc6d4822947'
BASELINE='da47d40996b5c44751bcf47c39f1d2387042cead'

def delivery_function(source):
    start=source.index('async function deliver(bottle, env) {')
    end=source.index('\nasync function processDue(',start)
    return source[start:end]

def same_delivery(old,new):
    added="    // Manual mode protects credentials and works on the existing compatibility date.\n    redirect: 'manual',\n"
    a,b=delivery_function(old),delivery_function(new)
    return b.count(added)==1 and b.replace(added,'',1)==a

def release_config(settings,account):
    bindings=settings.get('bindings',[])
    names={b['name']:b for b in bindings}
    if len(names)!=len(bindings): raise ValueError('duplicate bindings')
    expected={'ASSETS':'assets','DB':'d1','LINE_OFFICIAL_ID':'plain_text','OPENAI_MODEL':'plain_text'}
    if any(names.get(k,{}).get('type')!=v for k,v in expected.items()): raise ValueError('unexpected binding')
    if any(b['name'] not in expected and b['type']!='secret_text' for b in bindings): raise ValueError('unexpected additional binding')
    if not p.REQUIRED <= {k for k,v in names.items() if v['type']=='secret_text'}: raise ValueError('missing secret binding')
    db=names['DB'].get('id','')
    line=names['LINE_OFFICIAL_ID'].get('text','')
    if not re.fullmatch(r'[0-9a-fA-F]{32}',account) or not re.fullmatch(r'[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}',db) or db=='00000000-0000-0000-0000-000000000000': raise ValueError('invalid resource')
    if not re.fullmatch(r'@[A-Za-z0-9_.-]+',line) or line=='@REPLACE_ME' or names['OPENAI_MODEL'].get('text')!='gpt-5-mini': raise ValueError('unexpected variables')
    if settings.get('compatibility_date')!='2026-11-06': raise ValueError('date mismatch')
    flags=settings.get('compatibility_flags') or []
    if not isinstance(flags,list) or not all(isinstance(v,str) and re.fullmatch(r'[a-z0-9_]+',v) for v in flags): raise ValueError('unknown flags')
    # Do not invent any production defaults. This is a build rehearsal only;
    # worker-wide settings and version deployment still require review.
    return {'name':'message-bottle','account_id':account,'main':'worker.mjs','compatibility_date':'2026-11-06','compatibility_flags':flags,'keep_vars':True,'assets':{'directory':'./dist','binding':'ASSETS','run_worker_first':['/api/*']},'vars':{'LINE_OFFICIAL_ID':line,'OPENAI_MODEL':'gpt-5-mini'},'d1_databases':[{'binding':'DB','database_name':'message-bottle','database_id':db,'migrations_dir':'migrations'}]}

def main():
    os.umask(0o077)
    root=Path(os.environ['RUNNER_TEMP'])
    repo=root/'bottle-release-source'
    runtime=root/'bottle-compare-runtime'/'node_modules'/'.bin'/'wrangler'
    # No Cloudflare credentials reach Git or Wrangler.
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        env={'PATH':os.environ['PATH'],'HOME':tmp,'TMPDIR':tmp,'CI':'true','WRANGLER_SEND_METRICS':'false','NPM_CONFIG_IGNORE_SCRIPTS':'true','GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':'/dev/null'}
        def git(*args):
            return subprocess.check_output(['git','-C',str(repo),*args],env=env,stderr=subprocess.DEVNULL,timeout=20).decode()
        if git('rev-parse','HEAD').strip()!=RELEASE or git('status','--porcelain'): raise ValueError('source changed')
        old=git('show',BASELINE+':worker.mjs')
        new=(repo/'worker.mjs').read_text()
        if not same_delivery(old,new): raise ValueError('delivery function differs')
        meta=p.run(p.call)
        required=('historical_worker_bundle_exact_match','db_binding_verified','database_identity_verified','base_schema_present','required_secret_bindings_present','recovery_bookmark_available','compatibility_date_matches','expected_cron_configured','assets_binding_present','legacy_key_binding_present','v2_key_binding_present','line_id_configured','expected_model_configured')
        if not all(meta[k] for k in required) or meta['content_ciphertext_columns_present'] or meta['partial_content_schema']: raise ValueError('preflight gate')
        settings=p.call('/workers/scripts/message-bottle/settings')
        config=release_config(settings,os.environ['CLOUDFLARE_ACCOUNT_ID'])
        local=repo/'release-rehearsal.json'
        try:
            with local.open('x') as out: json.dump(config,out)
            result=subprocess.run([str(runtime),'versions','upload','--dry-run','--keep-vars','--config',str(local),'--outdir',str(Path(tmp)/'bundle')],cwd=repo,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=90)
            if result.returncode: raise ValueError('dry run failed')
            bundle=list((Path(tmp)/'bundle').rglob('*.js'))+list((Path(tmp)/'bundle').rglob('*.mjs'))
            if len(bundle)!=1 or not bundle[0].stat().st_size: raise ValueError('unexpected bundle')
        finally:
            local.unlink(missing_ok=True)
    print('RELEASE_BUILD_DRY_RUN_PASSED')
    print('LINE_DELIVERY_FUNCTION_MATCH_EXCEPT_MANUAL_REDIRECT')
    print('NO_PRODUCTION_CHANGES_MADE')

if __name__=='__main__':
    try: main()
    except Exception:
        print('RELEASE_REHEARSAL_UNVERIFIED; NO_PRODUCTION_CHANGES_MADE')
        raise SystemExit(1) from None
