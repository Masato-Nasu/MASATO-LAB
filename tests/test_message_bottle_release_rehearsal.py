import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location('rehearsal',Path(__file__).resolve().parents[1]/'scripts/message-bottle-release-rehearsal.py')
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
class TestRehearsal(unittest.TestCase):
 def fixture(self):
  return {'compatibility_date':'2026-11-06','compatibility_flags':['nodejs_compat'],'bindings':[{'name':'DB','type':'d1','id':'12345678-1234-1234-1234-123456789abc'},{'name':'ASSETS','type':'assets'},{'name':'LINE_OFFICIAL_ID','type':'plain_text','text':'@fixture'},{'name':'OPENAI_MODEL','type':'plain_text','text':'gpt-5-mini'}]+[{'name':k,'type':'secret_text','text':'must-not-copy'} for k in m.p.REQUIRED]}
 def test_config_preserves_ids_flags_and_does_not_copy_secrets(self):
  c=m.release_config(self.fixture(),'a'*32)
  self.assertEqual(c['d1_databases'][0]['database_id'],'12345678-1234-1234-1234-123456789abc')
  self.assertEqual(c['compatibility_flags'],['nodejs_compat'])
  self.assertTrue(c['keep_vars'])
  self.assertNotIn('must-not-copy',str(c))
  self.assertNotIn('triggers',c)
 def test_refuse_unknown_binding(self):
  s=self.fixture();s['bindings'].append({'name':'OTHER','type':'kv_namespace'})
  with self.assertRaises(ValueError):m.release_config(s,'a'*32)
 def test_refuse_placeholder_and_missing_key(self):
  s=self.fixture();s['bindings'][0]['id']='00000000-0000-0000-0000-000000000000'
  with self.assertRaises(ValueError):m.release_config(s,'a'*32)
  s=self.fixture();s['bindings']=[b for b in s['bindings'] if b['name']!='BOTTLE_RECOVERY_KEY_V2']
  with self.assertRaises(ValueError):m.release_config(s,'a'*32)
 def test_only_exact_manual_redirect_patch_allowed(self):
  old="async function deliver(bottle, env) {\n    method: 'POST',\n}\nasync function processDue("
  new=old.replace("    method: 'POST',\n","    method: 'POST',\n    // Manual mode protects credentials and works on the existing compatibility date.\n    redirect: 'manual',\n")
  self.assertTrue(m.same_delivery(old,new))
  self.assertFalse(m.same_delivery(old,new.replace('POST','GET')))
  self.assertFalse(m.same_delivery(old,old))
