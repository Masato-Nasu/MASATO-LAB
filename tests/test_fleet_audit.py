import importlib.util
from pathlib import Path
import unittest
import json
spec=importlib.util.spec_from_file_location('fleet',Path(__file__).resolve().parents[1]/'scripts/fleet-audit.py')
fleet=importlib.util.module_from_spec(spec)
spec.loader.exec_module(fleet)
class AuditTests(unittest.TestCase):
 def test_lock_paths(self):
  self.assertEqual(fleet.lock_paths(b'package-lock.json\x00sub/pnpm-lock.yaml\x00node_modules/a/package-lock.json\x00../package-lock.json\x00'),['package-lock.json','sub/pnpm-lock.yaml'])
 def test_audit_result(self):
  counts=dict(info=0,low=1,moderate=2,high=0,critical=0)
  self.assertEqual(fleet.classify_audit(json.dumps({'metadata':{'vulnerabilities':counts}}),1),counts)
  self.assertIsNone(fleet.classify_audit('{"error":"failed"}',1))
  self.assertIsNone(fleet.classify_audit('{}',0))
 def test_inventory(self):
  groups=json.loads((fleet.ROOT/'security/public-repositories.json').read_text())
  names=[n for g in groups for n in g]
  self.assertEqual(len(names),len(set(names)))
  self.assertTrue(all(fleet.SAFE.fullmatch(n) and n not in ('.','..') for n in names))

 def test_npm_config_can_load(self):
  import shutil
  if not shutil.which('npm'): self.skipTest('npm unavailable')
  self.assertEqual(fleet.run(['npm','--version']).returncode,0)

 def test_advisories_only_public_structured_fields(self):
  raw={'vulnerabilities':{'next':{'severity':'critical','isDirect':True,'via':[{'source':123,'title':'do not print'}],'fixAvailable':{'name':'next','version':'16.3.5','isSemVerMajor':False}}}}
  result=fleet.advisory_details(json.dumps(raw))
  self.assertEqual(result[0]['fix_version'],'16.3.5')
  self.assertEqual(result[0]['advisory_ids'],[123])
  self.assertNotIn('do not print',str(result))
 def test_secret_rule_summary_excludes_raw_findings(self):
  import tempfile
  with tempfile.TemporaryDirectory() as d:
   report=Path(d)/'report.json'
   report.write_text(json.dumps([{'RuleID':'generic-api-key','Secret':'never print','File':'private.txt'},{'RuleID':'generic-api-key'}]))
   self.assertEqual(fleet.secret_rule_counts(report),{'generic-api-key':2})

 def test_discovery_adds_new_repositories_once(self):
  groups=[['One'],['Two'],['Three']]
  discovered={'one','Two','Three','New-App','Another'}
  all_names=[n for i in range(len(groups)) for n in fleet.audit_group(groups,i,discovered)]
  self.assertCountEqual(all_names,['One','Two','Three','New-App','Another'])
  self.assertEqual(fleet.audit_group(groups,0,discovered),fleet.audit_group(groups,0,discovered))

 def test_discovery_validates_owner_public_status_and_pagination(self):
  from unittest.mock import patch,MagicMock
  def entry(name,owner='Masato-Nasu',private=False):
   return {'name':name,'owner':{'login':owner},'private':private}
  def respond(request,timeout):
   response=MagicMock()
   response.__enter__.return_value=response
   response.geturl.return_value=request.full_url
   rows=[entry('app-'+str(i)) for i in range(100)] if request.full_url.endswith('page=1') else [entry('new-app')]
   response.read.return_value=json.dumps(rows).encode()
   return response
  with patch.object(fleet.urllib.request,'urlopen',side_effect=respond) as call:
   result=fleet.discover_repositories()
   self.assertEqual(len(result),101)
   self.assertIn('new-app',result)
   self.assertEqual(call.call_count,2)
  for invalid in [entry('x',owner='other'),entry('x',private=True),entry('../x')]:
   def bad_response(request,timeout):
    response=respond(request,timeout)
    response.read.return_value=json.dumps([invalid]).encode()
    return response
   with patch.object(fleet.urllib.request,'urlopen',side_effect=bad_response):
    with self.assertRaises(ValueError): fleet.discover_repositories()

 def test_inventory_failure_is_not_clean(self):
  from unittest.mock import patch,MagicMock
  result={'repository':'One','secret_scan':'no_matches','dependencies':{'audit_errors':0,'high':0,'critical':0}}
  with patch.object(fleet,'discover_repositories',side_effect=OSError), patch.object(fleet,'run',return_value=MagicMock(returncode=0)), patch.object(fleet,'scan',return_value=result), patch.object(fleet.sys,'argv',['fleet','0']), patch('builtins.print'):
   with self.assertRaises(SystemExit) as err: fleet.main()
   self.assertEqual(err.exception.code,1)

 def test_requirements_only_literal_pins(self):
  data=b'# comment\nRequests==2.31.0\nrequests==2.31.0 # duplicate\nmy_pkg[extra]==1.2.3\nflask>=2\n-r nested.txt\npkg @ https://example.invalid/file\nfoo==1.*\n'
  pins,unresolved=fleet.parse_requirements(data)
  self.assertEqual(pins,{('requests','2.31.0'),('my-pkg','1.2.3')})
  self.assertEqual(unresolved,4)

 def test_osv_batch_only_package_versions_and_reject_partial(self):
  from unittest.mock import patch,MagicMock
  response=MagicMock(status=200)
  response.__enter__.return_value=response
  response.geturl.return_value='https://api.osv.dev/v1/querybatch'
  response.read.return_value=b'{"results":[{"vulns":[{"id":"PYSEC-2024-1"}]},{}]}'
  opener=MagicMock()
  opener.open.return_value=response
  with patch.object(fleet.urllib.request,'build_opener',return_value=opener):
   self.assertEqual(fleet.osv_query([('a','1.0'),('b','2.0')]),['PYSEC-2024-1'])
   request=opener.open.call_args.args[0]
   self.assertEqual(json.loads(request.data),{'queries':[{'package':{'ecosystem':'PyPI','name':'a'},'version':'1.0'},{'package':{'ecosystem':'PyPI','name':'b'},'version':'2.0'}]})
   for invalid in [b'{"results":[]}',b'{"results":[{"next_page_token":"more"},{}]}',b'{"results":[null,{}]}']:
    response.read.return_value=invalid
    with self.assertRaises(ValueError): fleet.osv_query([('a','1.0'),('b','2.0')])

 def test_python_scan_and_other_manifest_coverage(self):
  from unittest.mock import patch
  paths=['requirements.txt','dev/requirements-test.txt','Cargo.lock','app/package.json','locked/package.json','locked/package-lock.json']
  with patch.object(fleet,'git',side_effect=[b'flask==2.0.0\n',b'pytest>=7\n']), patch.object(fleet,'osv_query',return_value=['PYSEC-2024-1']) as query:
   result=fleet.python_scan(None,paths)
   self.assertEqual(result,{'requirement_files':2,'pinned_packages':1,'unresolved_lines':1,'audit_errors':0,'advisory_ids':['PYSEC-2024-1']})
   query.assert_called_once_with([('flask','2.0.0')])
  self.assertEqual(fleet.other_dependency_manifests(paths,['locked/package-lock.json']),2)

 def test_osv_failure_does_not_count_as_clean(self):
  from unittest.mock import patch
  with patch.object(fleet,'git',return_value=b'flask==2.0.0\n'), patch.object(fleet,'osv_query',side_effect=ValueError):
   result=fleet.python_scan(None,['requirements.txt'])
   self.assertEqual(result['audit_errors'],1)
   self.assertEqual(result['advisory_ids'],[])
