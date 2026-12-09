import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('triage',Path(__file__).resolve().parents[1]/'scripts/secret-triage.py')
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
class TestTriage(unittest.TestCase):
 def test_categories(self):
  self.assertEqual(m.category('your_api_key_here'),'placeholder_like')
  self.assertEqual(m.category('a'*64),'hex_like_unverified')
  self.assertEqual(m.category('sk-'+'a'*25),'provider_format')
  self.assertEqual(m.category('unrecognized string'),'generic_unverified')
  self.assertEqual(m.category(None),'unclassified')
 def test_locations(self):
  self.assertEqual(m.location('tests/example.js'),'test_or_example')
  self.assertEqual(m.location('README.md'),'documentation')
  self.assertEqual(m.location('src/app.js'),'source')
