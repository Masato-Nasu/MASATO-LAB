"""Read-only Worker source comparison; never log remote code or binding values."""
import base64
import hashlib
import json
import os
import re
import urllib.request
from email import policy
from email.parser import BytesParser

MAX=16*1024*1024
BASELINE='234e7eebc1fb5b7e359c77a515b3475592a1dc78'
BLOB='5409e09a8921839c5368e29e217d43d45f251267'
# Public baseline dry-run, Wrangler 4.172.1, run 48459696979.
BUNDLE='b889e9e82609e3c6510ff3177648466c67b308604e62cf1c80d660a3f44fa537'
BUNDLE_NO_MAP='da20d67e2050e541118d6567da61d1d5914a4f723ec1ce20bfa28ad50bb22129'

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def get(url,token=None):
    headers={'Accept-Encoding':'identity'}
    if token: headers['Authorization']='Bearer '+token
    req=urllib.request.Request(url,headers=headers,method='GET')
    with urllib.request.build_opener(NoRedirect()).open(req,timeout=30) as response:
        data=response.read(MAX+1)
        if len(data)>MAX: raise ValueError('response too large')
        return response.headers.get('Content-Type',''),data

def git_blob(data):
    return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()

def modules(content_type,body):
    if content_type.lower().startswith('multipart/form-data'):
        if '\r' in content_type or '\n' in content_type: raise ValueError('invalid type')
        msg=BytesParser(policy=policy.default).parsebytes(b'Content-Type: '+content_type.encode('ascii')+b'\r\nMIME-Version: 1.0\r\n\r\n'+body)
        if not msg.is_multipart() or msg.defects: raise ValueError('invalid multipart')
        return [(part.get_content_type(),part.get_payload(decode=True)) for part in msg.iter_parts()]
    if content_type.split(';')[0].lower() in ('application/javascript','text/javascript','application/octet-stream','text/plain'):
        return [(content_type.split(';')[0].lower(),body)]
    raise ValueError('unexpected content type')

def bundle_matches(data, expected_hash=BUNDLE, stripped_hash=BUNDLE_NO_MAP):
    exact=hashlib.sha256(data).hexdigest()==expected_hash
    stripped=re.sub(rb'(?m)^//[#@] sourceMappingURL=[^\r\n]*(?:\r?\n)?\Z',b'',data)
    return exact,hashlib.sha256(stripped).hexdigest()==stripped_hash

def compare(content_type,body,expected):
    parts=modules(content_type,body)
    scripts=[data for kind,data in parts if kind in ('application/javascript','text/javascript','application/octet-stream','text/plain') and isinstance(data,bytes)]
    # Exact single-module equality only; extra modules prevent a claim of full equality.
    exact=len(parts)==1 and len(scripts)==1 and scripts[0]==expected
    source_map_match=False
    for data in scripts:
        for m in re.finditer(rb'(?m)^\s*//[#@]\s*sourceMappingURL=data:application/json(?:;charset=[A-Za-z0-9_-]+)?;base64,([A-Za-z0-9+/=]+)\s*$',data):
            try:
                obj=json.loads(base64.b64decode(m.group(1),validate=True))
                source_map_match |= any(isinstance(s,str) and s.encode()==expected for s in obj.get('sourcesContent',[]))
            except (ValueError,TypeError,AttributeError): pass
    bundle_exact,bundle_no_map=bundle_matches(scripts[0]) if len(parts)==1 and len(scripts)==1 else (False,False)
    return {'exact_single_module_match':exact,'embedded_source_map_match':source_map_match,'script_module_count':len(scripts),'wrangler_bundle_exact_match':bundle_exact,'wrangler_bundle_without_terminal_map_match':bundle_no_map}

def main():
    account=os.environ.get('CLOUDFLARE_ACCOUNT_ID','')
    token=os.environ.get('CLOUDFLARE_API_TOKEN','')
    if not re.fullmatch(r'[0-9a-fA-F]{32}',account) or not token: raise ValueError('credentials unavailable')
    _,expected=get('https://raw.githubusercontent.com/Masato-Nasu/REALTIME-TRANSLATOR/'+BASELINE+'/worker/index.js')
    if git_blob(expected)!=BLOB: raise ValueError('baseline mismatch')
    base='https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/scripts/realtime-translator'
    content_type,body=get(base,token)
    result=compare(content_type,body,expected)
    _,settings_raw=get(base+'/settings',token)
    settings=json.loads(settings_raw)
    if settings.get('success') is not True: raise ValueError('settings unavailable')
    config=settings['result']
    bindings=config.get('bindings',[])
    result['compatibility_date_matches']=config.get('compatibility_date')=='2026-08-15'
    result['assets_binding_present']=any(b.get('name')=='ASSETS' and b.get('type')=='assets' for b in bindings)
    result['other_binding_count']=sum(b.get('name')!='ASSETS' for b in bindings)
    result['production_change_performed']=False
    print(json.dumps(result,sort_keys=True))
    if not (result['exact_single_module_match'] or result['wrangler_bundle_exact_match']): print('Executable equality remains unverified; no deployment authorized.')

if __name__=='__main__':
    try: main()
    except Exception as e:
        # Class and HTTP status only: no URL, source, settings, or response body.
        status=getattr(e,'code',None)
        print('Read-only verification unavailable: '+type(e).__name__+(' HTTP '+str(status) if isinstance(status,int) else ''))
        raise SystemExit(1)
