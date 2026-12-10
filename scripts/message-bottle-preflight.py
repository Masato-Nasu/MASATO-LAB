"""Read-only rollout metadata checks. Never read letter rows or secret values."""
import json
import hashlib
from email import policy
from email.parser import BytesParser
import os
import subprocess
from pathlib import Path
import re
import urllib.request
import urllib.error

WORKER='message-bottle'
REQUIRED={'BOTTLE_RECOVERY_KEY_V2','BOTTLE_KEY_ENCRYPTION_SECRET','LINE_CHANNEL_SECRET','LINE_CHANNEL_ACCESS_TOKEN','LINE_LOGIN_CHANNEL_ID','LINE_LOGIN_CHANNEL_SECRET'}

# Public historical source reconstructed with Wrangler 4.172.1 in run 48463778389.
BASELINE_BUNDLE='a2803874dee93b79a13fab5fc82b3622e737c26769818cc15f1c7f02f48c5c67'
BASELINE_WITHOUT_MAP='3bf19b45fae639299812452993d31162315fb399eb3bdcafb5aafa6551871b10'
MAX_SCRIPT_BYTES=16*1024*1024

SCRIPT_TYPES=('application/javascript','application/javascript+module','text/javascript','text/javascript+module','application/octet-stream','text/plain')

def script_parts(content_type, body):
    if content_type.lower().startswith('multipart/form-data'):
        if '\r' in content_type or '\n' in content_type: raise ValueError('invalid content type')
        msg=BytesParser(policy=policy.default).parsebytes(b'Content-Type: '+content_type.encode('ascii')+b'\r\nMIME-Version: 1.0\r\n\r\n'+body)
        if not msg.is_multipart() or msg.defects: raise ValueError('invalid multipart')
        parts=[(p.get_content_type(),p.get_payload(decode=True)) for p in msg.iter_parts()]
    else:
        parts=[(content_type.split(';')[0].lower(),body)]
    return parts

def valid_source_map(data):
    if not isinstance(data,bytes): return False
    try:
        obj=json.loads(data)
        return isinstance(obj,dict) and obj.get('version')==3 and isinstance(obj.get('sources'),list) and isinstance(obj.get('mappings'),str) and all(isinstance(x,str) for x in obj['sources'])
    except (ValueError,TypeError): return False

def script_bytes(content_type,body):
    parts=script_parts(content_type,body)
    # Cloudflare documents application/source-map as non-executable build metadata.
    # Never ignore unknown parts or additional executable modules.
    scripts=[v for k,v in parts if k in SCRIPT_TYPES and isinstance(v,bytes)]
    maps=[v for k,v in parts if k=='application/source-map']
    return scripts[0] if len(scripts)==1 and len(parts)==1+len(maps) and all(valid_source_map(v) for v in maps) else None

def format_diagnostics(content_type,body):
    parts=script_parts(content_type,body)
    return {
        'response_is_multipart':content_type.lower().startswith('multipart/form-data'),
        'response_part_count':len(parts),
        'javascript_part_count':sum(k in SCRIPT_TYPES for k,v in parts),
        'explicit_module_part_count':sum(k in ('application/javascript+module','text/javascript+module') for k,v in parts),
        'json_part_count':sum(k=='application/json' for k,v in parts),
        'source_map_part_count':sum(k=='application/source-map' for k,v in parts),
        'valid_source_map_count':sum(k=='application/source-map' and valid_source_map(v) for k,v in parts),
        'unrecognized_part_count':sum(k not in SCRIPT_TYPES and k not in ('application/json','application/source-map') for k,v in parts),
    }

def bundle_matches(content_type, body):
    data=script_bytes(content_type,body)
    return data is not None and hashlib.sha256(data).hexdigest()==BASELINE_BUNDLE

def bundle_without_map_matches(content_type,body):
    data=script_bytes(content_type,body)
    if data is None: return False
    data=re.sub(rb'(?m)^//[#@] sourceMappingURL=[^\r\n]*(?:\r?\n)?\Z',b'',data)
    return hashlib.sha256(data).hexdigest()==BASELINE_WITHOUT_MAP

def compare_public_candidates(content_type,body):
    data=script_bytes(content_type,body)
    result={'production_single_script':data is not None,'candidate_exact_matches':[],'candidate_normalized_matches':[],'candidate_comparison_available':False}
    path=os.environ.get('BOTTLE_PUBLIC_CANDIDATES')
    if data is None or not path: return result
    try:
        candidates=[json.loads(line) for line in Path(path).read_text().splitlines()]
        allowed={'da47d40996b5c44751bcf47c39f1d2387042cead','1605cfb6c7d0d16c634a94da112decbf62a82bd4'}
        for c in candidates:
            if c['candidate'].rsplit('-',1)[0] not in allowed or c['candidate'].rsplit('-',1)[1] not in ('default','minified') or not all(re.fullmatch('[0-9a-f]{64}',c[k]) for k in ('exact','normalized')):
                raise ValueError('invalid public candidate')
        result['candidate_exact_matches']=[c['candidate'] for c in candidates if c['exact']==hashlib.sha256(data).hexdigest()]
        # Do not pass Cloudflare credentials to the parser subprocess.
        env={k:os.environ[k] for k in ('PATH','BOTTLE_ESBUILD_PACKAGE') if k in os.environ}
        script=Path(__file__).with_name('message-bottle-normalize.mjs')
        p=subprocess.run(['node',str(script)],input=data,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,env=env,timeout=30,check=True)
        normalized=p.stdout.decode().strip()
        if not re.fullmatch('[0-9a-f]{64}',normalized): raise ValueError('invalid parser output')
        result['candidate_normalized_matches']=[c['candidate'] for c in candidates if c['normalized']==normalized]
        result['candidate_comparison_available']=True
    except (OSError,ValueError,TypeError,KeyError,subprocess.SubprocessError): pass
    return result


def version_shape(call,settings):
    """Report only fixed structural booleans/counts; never emit identifiers or binding values."""
    prefix='/workers/scripts/'+WORKER
    deployments=call(prefix+'/deployments')
    if isinstance(deployments,dict): deployments=deployments.get('deployments')
    if not isinstance(deployments,list) or not deployments: raise ValueError('deployment list unavailable')
    latest=max(deployments,key=lambda x:x['created_on'])
    active=latest.get('versions',[])
    if len(active)!=1 or active[0].get('percentage')!=100: raise ValueError('split deployment')
    vid=active[0].get('version_id','')
    if not isinstance(vid,str) or not re.fullmatch(r'[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}',vid): raise ValueError('invalid version id')
    v=call(prefix+'/versions/'+vid)
    if not isinstance(v,dict): raise ValueError('invalid version')
    resources=v.get('resources')
    if not isinstance(resources,dict): return {'resources_object':False}
    runtime=resources.get('script_runtime')
    bindings=resources.get('bindings')
    out={'resources_object':True,'runtime_object':isinstance(runtime,dict),'bindings_array':isinstance(bindings,list),'version_id_matches':v.get('id')==vid}
    if isinstance(runtime,dict):
        out['compatibility_date_matches']=runtime.get('compatibility_date')==settings.get('compatibility_date')
        out['compatibility_flags_match']=sorted(runtime.get('compatibility_flags') or [])==sorted(settings.get('compatibility_flags') or [])
    if isinstance(bindings,list):
        out['all_bindings_objects']=all(isinstance(b,dict) for b in bindings)
        if not out['all_bindings_objects']: return out
        out['binding_count']=len(bindings)
        out['named_binding_count']=sum(isinstance(b.get('name'),str) for b in bindings)
        byname={b.get('name'):b for b in bindings}
        current={b.get('name'):b for b in settings.get('bindings',[])}
        out['names_match']=set(byname)==set(current)
        out['types_match']=all(byname.get(k,{}).get('type')==b.get('type') for k,b in current.items())
        db=byname.get('DB',{})
        ref=current.get('DB',{}).get('id')
        out['db_id_string']=isinstance(db.get('id'),str)
        out['database_id_string']=isinstance(db.get('database_id'),str)
        out['db_id_matches_settings']=bool(ref and db.get('id')==ref)
        out['database_id_matches_settings']=bool(ref and db.get('database_id')==ref)
        out['line_text_present']=isinstance(byname.get('LINE_OFFICIAL_ID',{}).get('text'),str)
        out['line_text_matches_settings']=bool(current.get('LINE_OFFICIAL_ID',{}).get('text') and byname.get('LINE_OFFICIAL_ID',{}).get('text')==current['LINE_OFFICIAL_ID']['text'])
        out['model_text_matches']=byname.get('OPENAI_MODEL',{}).get('text')=='gpt-5-mini'
        out['assets_present']=byname.get('ASSETS',{}).get('type')=='assets'
        out['required_secrets_present']=REQUIRED <= {k for k,b in byname.items() if b.get('type')=='secret_text'}
    return out

def run(call):
    result={}
    settings=call('/workers/scripts/'+WORKER+'/settings')
    bindings=settings.get('bindings',[])
    dbs=[b for b in bindings if b.get('type')=='d1' and b.get('name')=='DB']
    if len(dbs)!=1: raise ValueError('DB binding unavailable or ambiguous')
    db=dbs[0].get('id','')
    if not re.fullmatch(r'[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}',db,re.I):
        raise ValueError('Invalid DB binding')
    result['db_binding_verified']=True
    try: result['version_shape']=version_shape(call,settings)
    except (RuntimeError,ValueError,KeyError,TypeError,AttributeError): result['version_shape']={'unavailable':True}
    content_type,body=call('/workers/scripts/'+WORKER,raw=True)
    result.update(format_diagnostics(content_type,body))
    result.update(compare_public_candidates(content_type,body))
    result['historical_worker_bundle_exact_match']=bundle_matches(content_type,body)
    result['historical_worker_without_terminal_map_match']=bundle_without_map_matches(content_type,body)
    result['compatibility_date_matches']=settings.get('compatibility_date')=='2026-11-06'
    result['assets_binding_present']=any(b.get('name')=='ASSETS' and b.get('type')=='assets' for b in bindings)
    result['legacy_key_binding_present']=any(b.get('name')=='BOTTLE_KEY_ENCRYPTION_SECRET' and b.get('type')=='secret_text' for b in bindings)
    result['v2_key_binding_present']=any(b.get('name')=='BOTTLE_RECOVERY_KEY_V2' and b.get('type')=='secret_text' for b in bindings)
    result['line_id_configured']=any(b.get('name')=='LINE_OFFICIAL_ID' and b.get('type')=='plain_text' and re.fullmatch(r'@[a-zA-Z0-9_.-]+',b.get('text','')) and b.get('text')!='@REPLACE_ME' for b in bindings)
    result['expected_model_configured']=any(b.get('name')=='OPENAI_MODEL' and b.get('type')=='plain_text' and b.get('text')=='gpt-5-mini' for b in bindings)
    schedules=call('/workers/scripts/'+WORKER+'/schedules')
    result['expected_cron_configured']=[x.get('cron') for x in schedules.get('schedules',[])]==['* * * * *']
    secrets=call('/workers/scripts/'+WORKER+'/secrets')
    names={s.get('name') for s in secrets}
    result['required_secret_bindings_present']=REQUIRED <= names
    # A listed binding does not establish the correctness or recoverability of its value.
    result['key_value_verified']=False
    path='/d1/database/'+db
    info=call(path)
    result['database_identity_verified']=(info.get('uuid') or info.get('id'))==db and info.get('name')==WORKER
    if not result['database_identity_verified']:
        raise ValueError('Unexpected database identity')
    rows=call(path+'/query',{'sql':'PRAGMA table_info(bottles)'})
    if len(rows)!=1 or not rows[0].get('success'): raise ValueError('Schema query not confirmed')
    columns={r.get('name') for r in rows[0].get('results',[])}
    result['base_schema_present']={'id','message','reply','state','encrypted_api_key'} <= columns
    result['content_ciphertext_columns_present']={'message_ciphertext','reply_ciphertext'} <= columns
    result['partial_content_schema']=len(columns & {'message_ciphertext','reply_ciphertext'})==1
    recovery=call(path+'/time_travel/bookmark')
    result['recovery_bookmark_available']=bool(recovery.get('bookmark'))
    result['private_backup_verified']=False
    result['real_line_delivery_verified']=False
    return result

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

def call(path,body=None,raw=False):
    account=os.environ.get('CLOUDFLARE_ACCOUNT_ID','')
    token=os.environ.get('CLOUDFLARE_API_TOKEN','')
    if not re.fullmatch(r'[0-9a-fA-F]{32}',account) or not token: raise RuntimeError('Cloudflare credentials unavailable')
    # No arbitrary query can be sent by this preflight.
    if body is not None and body!={'sql':'PRAGMA table_info(bottles)'}: raise ValueError('Non-schema query refused')
    data=json.dumps(body).encode() if body is not None else None
    req=urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/'+account+path,data=data,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json','Accept-Encoding':'identity'})
    try:
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=40) as r:
            if raw:
                if path!='/workers/scripts/'+WORKER or body is not None: raise ValueError('Unexpected raw request')
                payload=r.read(MAX_SCRIPT_BYTES+1)
                if len(payload)>MAX_SCRIPT_BYTES: raise ValueError('Response too large')
                return r.headers.get('Content-Type',''),payload
            response=json.load(r)
    except urllib.error.HTTPError as error:
        # Only numeric status and a fixed stage label, never a URL or response body.
        stage = 'worker metadata' if path.endswith('/settings') else 'secret names' if path.endswith('/secrets') else 'D1 schema' if path.endswith('/query') else 'D1 recovery' if path.endswith('/bookmark') else 'D1 identity'
        print('Read-only preflight HTTP '+str(error.code)+' at '+stage)
        raise RuntimeError('Cloudflare read-only API request unavailable') from None
    except (OSError,ValueError,urllib.error.URLError):
        raise RuntimeError('Cloudflare read-only API request unavailable') from None
    if not response.get('success'): raise RuntimeError('Cloudflare read-only request refused')
    return response['result']

if __name__=='__main__':
    try:
        result=run(call)
        print(json.dumps(result,sort_keys=True))
        if not all(result[k] for k in ('db_binding_verified','required_secret_bindings_present','database_identity_verified','base_schema_present','recovery_bookmark_available','compatibility_date_matches','assets_binding_present','legacy_key_binding_present','v2_key_binding_present','line_id_configured','expected_model_configured','expected_cron_configured')) or result['partial_content_schema']:
            raise SystemExit(1)
    except (RuntimeError,ValueError,TypeError,KeyError,AttributeError):
        print('Preflight could not verify required production metadata; no changes made')
        raise SystemExit(1)
