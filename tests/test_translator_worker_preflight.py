import base64, importlib.util, json, unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('m',Path(__file__).resolve().parents[1]/'scripts/translator-worker-preflight.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Compare(unittest.TestCase):
 def test_exact(self):
  self.assertTrue(m.compare('application/javascript',b'export default {}',b'export default {}')['exact_single_module_match'])
 def test_mismatch(self):
  self.assertFalse(m.compare('application/javascript',b'other',b'expected')['exact_single_module_match'])
 def test_source_map_not_executable_equality(self):
  source=b'export default {}'
  data=b'other\n//# sourceMappingURL=data:application/json;base64,'+base64.b64encode(json.dumps({'sourcesContent':[source.decode()]}).encode())
  r=m.compare('application/javascript',data,source)
  self.assertTrue(r['embedded_source_map_match']);self.assertFalse(r['exact_single_module_match'])
 def test_extra_module_refuses_equality(self):
  data=b'--x\r\nContent-Type: application/javascript\r\n\r\ncode\r\n--x\r\nContent-Type: text/plain\r\n\r\nextra\r\n--x--\r\n'
  r=m.compare('multipart/form-data; boundary=x',data,b'code')
  self.assertFalse(r['exact_single_module_match'])
 def test_json_error_refused(self):
  with self.assertRaises(ValueError): m.compare('application/json',b'{}',b'{}')
 def test_bundle_hash(self):
  import hashlib
  code=b'export default {}\n'
  with_map=code+b'//# sourceMappingURL=fixture.map\n'
  h=lambda x:hashlib.sha256(x).hexdigest()
  self.assertEqual(m.bundle_matches(with_map,h(with_map),h(code)),(True,True))
  self.assertEqual(m.bundle_matches(code,h(with_map),h(code)),(False,True))
  self.assertEqual(m.bundle_matches(b'other\n',h(with_map),h(code)),(False,False))
 def test_bundle_extra_module_does_not_pass(self):
  data=b'--x\r\nContent-Type: application/javascript\r\n\r\ncode\r\n--x\r\nContent-Type: text/plain\r\n\r\nextra\r\n--x--\r\n'
  r=m.compare('multipart/form-data; boundary=x',data,b'code')
  self.assertFalse(r['wrangler_bundle_exact_match'])
  self.assertFalse(r['wrangler_bundle_without_terminal_map_match'])
