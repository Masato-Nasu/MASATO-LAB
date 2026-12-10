import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('m',Path(__file__).resolve().parents[1]/'scripts/message-bottle-preflight.py')
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
class Preflight(unittest.TestCase):
 def test_only_schema_metadata(self):
  db='12345678-1234-1234-1234-123456789abc'
  def call(path,body=None,raw=False):
   if raw:
    self.assertEqual(path,'/workers/scripts/message-bottle')
    self.assertIsNone(body)
    return 'application/javascript',b'fixture'
   if path.endswith('/deployments'):return {'deployments':[{'created_on':'2026-12-10T00:00:00Z','versions':[{'version_id':db,'percentage':100}]}]}
   if '/versions/' in path:return {'id':db,'resources':{'script_runtime':{'compatibility_date':'2026-11-06'},'bindings':[{'name':'DB','type':'d1','database_id':db}]}}
   if path.endswith('/settings'):return {'compatibility_date':'2026-11-06','bindings':[{'name':'DB','type':'d1','id':db},{'name':'ASSETS','type':'assets'},{'name':'LINE_OFFICIAL_ID','type':'plain_text','text':'@fixture'},{'name':'OPENAI_MODEL','type':'plain_text','text':'gpt-5-mini'}]+[{'name':x,'type':'secret_text'} for x in m.REQUIRED]}
   if path.endswith('/schedules'):return {'schedules':[{'cron':'* * * * *'}]}
   if path.endswith('/secrets'):return [{'name':x} for x in m.REQUIRED]
   if path.endswith('/query'):
    self.assertEqual(body,{'sql':'PRAGMA table_info(bottles)'})
    return [{'success':True,'results':[{'name':x} for x in ('id','message','reply','state','encrypted_api_key')]}]
   if path.endswith('/bookmark'):return {'bookmark':'synthetic-bookmark'}
   if path.endswith(db):return {'uuid':db,'name':'message-bottle'}
   self.fail('Unexpected request')
  r=m.run(call)
  self.assertTrue(r['base_schema_present'])
  self.assertFalse(r['historical_worker_bundle_exact_match'])
  for k in ('compatibility_date_matches','assets_binding_present','legacy_key_binding_present','v2_key_binding_present','line_id_configured','expected_model_configured','expected_cron_configured'): self.assertTrue(r[k])
  self.assertTrue(r['required_secret_bindings_present'])
  self.assertFalse(r['content_ciphertext_columns_present'])
  self.assertFalse(r['key_value_verified'])
  self.assertFalse(r['private_backup_verified'])
 def test_wrong_binding_fails(self):
  with self.assertRaises(ValueError):m.run(lambda path:{'bindings':[]})

 def test_bundle_comparison(self):
  import hashlib
  from unittest.mock import patch
  code=b'export default {}'
  with patch.object(m,'BASELINE_BUNDLE',hashlib.sha256(code).hexdigest()):
   self.assertTrue(m.bundle_matches('application/javascript',code))
   self.assertFalse(m.bundle_matches('application/javascript',b'changed'))
   self.assertFalse(m.bundle_matches('application/json',code))
   part=b'--x\r\nContent-Type: application/javascript\r\n\r\n'+code+b'\r\n--x--\r\n'
   self.assertTrue(m.bundle_matches('multipart/form-data; boundary=x',part))
   extra=b'--x\r\nContent-Type: application/javascript\r\n\r\n'+code+b'\r\n--x\r\nContent-Type: text/plain\r\n\r\nextra\r\n--x--\r\n'
   self.assertFalse(m.bundle_matches('multipart/form-data; boundary=x',extra))

 def test_only_terminal_source_map_ignored(self):
  import hashlib
  from unittest.mock import patch
  code=b'export default {}\n'
  with patch.object(m,'BASELINE_WITHOUT_MAP',hashlib.sha256(code).hexdigest()):
   self.assertTrue(m.bundle_without_map_matches('application/javascript',code+b'//# sourceMappingURL=example.map\n'))
   self.assertFalse(m.bundle_without_map_matches('application/javascript',code+b'//# sourceMappingURL=example.map\nconsole.log(1)'))
   self.assertFalse(m.bundle_without_map_matches('application/json',code))

 def test_candidate_no_secret_env_or_source_output(self):
  from unittest.mock import patch
  import hashlib,json,tempfile,os
  code=b'export default {}'
  digest=hashlib.sha256(code).hexdigest()
  candidate='da47d40996b5c44751bcf47c39f1d2387042cead-default'
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'candidates'
   p.write_text(json.dumps({'candidate':candidate,'exact':digest,'normalized':digest}))
   with patch.dict(os.environ,{'BOTTLE_PUBLIC_CANDIDATES':str(p),'CLOUDFLARE_API_TOKEN':'fixture-never-pass'}):
    with patch.object(m.subprocess,'run') as call:
     call.return_value.stdout=digest.encode()
     result=m.compare_public_candidates('application/javascript',code)
     self.assertEqual(result['candidate_exact_matches'],[candidate])
     self.assertEqual(result['candidate_normalized_matches'],[candidate])
     self.assertTrue(result['candidate_comparison_available'])
     self.assertNotIn('CLOUDFLARE_API_TOKEN',call.call_args.kwargs['env'])
     self.assertNotIn(digest,str(result))

 def test_module_mime_and_multipart_counts(self):
  import hashlib
  from unittest.mock import patch
  code=b'export default {}'
  with patch.object(m,'BASELINE_BUNDLE',hashlib.sha256(code).hexdigest()):
   self.assertTrue(m.bundle_matches('application/javascript+module',code))
   part=b'--x\r\nContent-Type: application/javascript+module\r\n\r\n'+code+b'\r\n--x--\r\n'
   self.assertTrue(m.bundle_matches('multipart/form-data; boundary=x',part))
   extra=b'--x\r\nContent-Type: application/javascript+module\r\n\r\n'+code+b'\r\n--x\r\nContent-Type: application/json\r\n\r\n{}\r\n--x--\r\n'
   self.assertFalse(m.bundle_matches('multipart/form-data; boundary=x',extra))
   d=m.format_diagnostics('multipart/form-data; boundary=x',extra)
   self.assertEqual(d['response_part_count'],2)
   self.assertEqual(d['explicit_module_part_count'],1)
   self.assertEqual(d['json_part_count'],1)
   self.assertEqual(d['unrecognized_part_count'],0)

 def test_only_documented_valid_source_map_may_be_excluded(self):
  import hashlib
  from unittest.mock import patch
  code=b'export default {}'
  def multi(kind,payload):
   return b'--x\r\nContent-Type: application/javascript\r\n\r\n'+code+b'\r\n--x\r\nContent-Type: '+kind+b'\r\n\r\n'+payload+b'\r\n--x--\r\n'
  source_map=b'{"version":3,"sources":["worker.mjs"],"mappings":""}'
  with patch.object(m,'BASELINE_BUNDLE',hashlib.sha256(code).hexdigest()):
   self.assertTrue(m.bundle_matches('multipart/form-data; boundary=x',multi(b'application/source-map',source_map)))
   self.assertFalse(m.bundle_matches('multipart/form-data; boundary=x',multi(b'application/source-map',b'not a map')))
   self.assertFalse(m.bundle_matches('multipart/form-data; boundary=x',multi(b'application/wasm',source_map)))
   self.assertFalse(m.bundle_matches('multipart/form-data; boundary=x',multi(b'application/javascript',code)))

 def test_version_shape_reports_alias_without_identifiers(self):
  db='12345678-1234-1234-1234-123456789abc'
  settings={'bindings':[{'name':'DB','type':'d1','id':db},{'name':'LINE_OFFICIAL_ID','type':'plain_text','text':'@private-fixture'}],'compatibility_date':'2026-11-06'}
  def call(path):
   if path.endswith('/deployments'):return {'deployments':[{'created_on':'2026-12-10T00:00:00Z','versions':[{'version_id':db,'percentage':100}]}]}
   return {'id':db,'resources':{'script_runtime':{'compatibility_date':'2026-11-06'},'bindings':[{'name':'DB','type':'d1','database_id':db},{'name':'LINE_OFFICIAL_ID','type':'plain_text','text':'@private-fixture'}]}}
  d=m.version_shape(call,settings)
  self.assertTrue(d['database_id_matches_settings'])
  self.assertFalse(d['db_id_string'])
  self.assertTrue(d['line_text_matches_settings'])
  self.assertNotIn(db,str(d))
  self.assertNotIn('@private-fixture',str(d))
