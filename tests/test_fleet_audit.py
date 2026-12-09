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
