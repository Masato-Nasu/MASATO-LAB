import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
from tempfile import TemporaryDirectory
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

    def test_both_official_tables_and_earliest_date(self):
        upcoming = '| **Dec 11, 2026** | `gpt-5` | Deprecated | replacement | June |'
        upcoming += '\n' + '\n'.join(f'| Jan 14, 2027 | `gpt-new-{i}` | Deprecated | replacement | June |' for i in range(20))
        past = '| Oct 23, 2026 | `gpt-5`, `gpt-4.1-nano` | replacement | April |'
        past += '\n' + '\n'.join(f'| Oct 23, 2026 | `gpt-old-{i}` | replacement | April |' for i in range(25))
        dates = fleet.parse_official_dates('## Upcoming deprecations\n' + upcoming + '\n## Past deprecations\n' + past)
        self.assertEqual(dates['gpt-5'], '2026-10-23')
        self.assertEqual(dates['gpt-4.1-nano'], '2026-10-23')
        with self.assertRaises(ValueError):
            fleet.parse_official_dates('## Upcoming deprecations\n' + upcoming)

    def test_normalizer_cannot_hide_a_runtime_literal_on_the_same_line(self):
        line = r"""model: /^(?:gpt-4\.1-mini(?:-2025-04-14)?)?$/i.test(config) ? 'gpt-6-luna' : config; other = 'gpt-4.1-mini';"""
        rows = fleet.findings("src/api.js", line, "2026-12-12")
        self.assertEqual({r['model']: r['kind'] for r in rows},
                         {'gpt-4.1-mini': 'runtime_candidate', 'gpt-4.1-mini-2025-04-14': 'migration_reference'})

    def test_discovered_repository_scanned_once(self):
        groups = [['Existing'], ['Other']]
        discovered = {'existing', 'Other', 'New'}
        batches = [fleet.audit_group(groups, i, discovered) for i in range(len(groups))]
        self.assertCountEqual([n for batch in batches for n in batch], ['Existing', 'Other', 'New'])

    def test_job_summary_distinguishes_runtime_and_reference(self):
        results = [
            {"repository": "Example", "status": "ok",
             "matches": fleet.findings("app.js", 'gpt-5-mini gpt-4o-mini-tts', "2026-12-12")
                        + fleet.findings("README.md", 'gpt-5-mini', "2026-12-12")},
            {"repository": "Partial", "status": "partial", "matches": []},
        ]
        with TemporaryDirectory() as directory:
            destination = Path(directory) / "summary.md"
            with patch.dict(fleet.os.environ, {"GITHUB_STEP_SUMMARY": str(destination)}):
                fleet.write_job_summary(results, True)
            summary = destination.read_text(encoding="utf-8")
        self.assertIn("Review required", summary)
        self.assertIn("| Example | ok | 1 | 1 |", summary)
        self.assertIn("| Partial | partial | 0 | 0 |", summary)
        self.assertNotIn("gpt-5-mini", summary)

    def test_early_warning_is_blocking_only_for_fleet_review(self):
        runtime = fleet.findings("app.js", "gpt-4o-mini-tts", "2026-12-12")
        result = {"repository": "Example", "status": "ok", "matches": runtime}
        with patch("builtins.print"):
            self.assertFalse(fleet.report(result))
            self.assertTrue(fleet.report(result, early_warning=True))
            result["matches"] = fleet.findings("README.md", "gpt-4o-mini-tts", "2026-12-12")
            self.assertFalse(fleet.report(result, early_warning=True))
            result["matches"] = fleet.findings("app.js", "gpt-4o-mini-tts", "2026-12-06")
            self.assertFalse(fleet.report(result, early_warning=True))
            result["matches"] = fleet.findings("app.js", "gpt-4o-mini-tts", "2026-12-07")
            self.assertTrue(fleet.report(result, early_warning=True))
            result["matches"] = fleet.findings("app.js", "gpt-5-mini", "2026-12-12")
            self.assertTrue(fleet.report(result))
            self.assertTrue(fleet.report(result, early_warning=True))
