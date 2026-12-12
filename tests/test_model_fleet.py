import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location("fleet",Path(__file__).resolve().parents[1]/"scripts/model-fleet.py")
fleet=importlib.util.module_from_spec(spec);spec.loader.exec_module(fleet)
class Tests(unittest.TestCase):
    def test_exact_ids(self):
        rows=fleet.findings("src/app.js",'model="gpt-5-mini"; other="gpt-5.4-mini"; next="gpt-4o-mini-tts"',"2026-12-12")
        self.assertEqual({x["model"] for x in rows},{"gpt-5-mini","gpt-4o-mini-tts"})
        self.assertEqual({x["model"]:x["status"] for x in rows},{"gpt-5-mini":"retired","gpt-4o-mini-tts":"scheduled"})
        self.assertTrue(all(x["kind"]=="runtime_candidate" for x in rows))
    def test_no_source_content_or_prefix_matches(self):
        self.assertEqual(fleet.findings("app.js","gpt-image-2.6-flare gpt-realtime-translate gpt-4o-mini-tts-future","2026-12-12"),[])
        rows=fleet.findings("tests/test.js","SECRET_FIXTURE gpt-5","2026-12-12")
        self.assertEqual(rows[0]["kind"],"reference")
        self.assertNotIn("SECRET_FIXTURE",str(rows))
