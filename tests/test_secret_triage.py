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

 def test_semantic_context(self):
  self.assertEqual(m.semantic_context('const KEY="fixture"; localStorage.getItem(KEY);','fixture'),'browser_storage_identifier')
  self.assertEqual(m.semantic_context('localStorage.getItem("fixture")','fixture'),'browser_storage_identifier')
  self.assertEqual(m.semantic_context('const apiKey="fixture";','fixture'),'credential_named_literal')
  self.assertEqual(m.semantic_context('const digest="fixture";','fixture'),'hash_or_seed_named_literal')
  self.assertEqual(m.semantic_context('const KEY="fixture"; localStorage.getItem(KEY); Authorization: KEY','fixture'),'ambiguous_credential_usage')

 def test_detailed_usage(self):
  self.assertEqual(m.detailed_usage('const API_KEY="fixture";\nfetch(url,{headers:{"x-api-key":API_KEY}})','fixture'),'possible_network_auth')
  self.assertEqual(m.detailed_usage('const KEY="fixture";\nlocalStorage.getItem(KEY);','fixture'),'storage_identifier')
  self.assertEqual(m.detailed_usage('const KEY="fixture";\ncrypto.subtle.importKey("raw",KEY);','fixture'),'possible_hash_seed_or_crypto')
  self.assertEqual(m.detailed_usage('const KEY="fixture";','fixture'),'unused_named_literal')

 def test_translation_service_hints(self):
  self.assertEqual(m.service_hint('https://example.hf.space/translate','fixture'),'Hugging Face Spaces')
  self.assertEqual(m.service_hint('https://api-free.deepl.com/v2/translate','fixture'),'DeepL')
  self.assertEqual(m.service_hint('https://example.invalid/','fixture'),'unknown_service')
