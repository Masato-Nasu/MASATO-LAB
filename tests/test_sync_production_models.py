import copy
import datetime as dt
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("sync", Path(__file__).parents[1] / "scripts/sync-production-models.py")
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)
OLD = "11111111-1111-4111-8111-111111111111"
NEW = "22222222-2222-4222-8222-222222222222"
POLICY = {"variable": "OPENAI_MODEL", "previous": ["gpt-5-mini"], "replacement": "gpt-6-luna"}


class WorkerApi:
    def __init__(self):
        self.active = OLD
        self.latest = OLD
        self.message = ""
        self.versions = {OLD: {"bindings": [
            {"name": "OPENAI_MODEL", "type": "plain_text", "text": "gpt-5-mini"},
            {"name": "ASSETS", "type": "assets"},
            {"name": "DB", "type": "d1", "id": "fixture-db"},
            {"name": "KEY", "type": "secret_text"},
        ], "script": {"etag": "fixture"}, "script_runtime": {"compatibility_date": "2026-11-06"}}}
        self.bad_binding = False
        self.writes = []

    def __call__(self, path, method="GET", body=None):
        if method != "GET":
            self.writes.append((method, body))
        if path.endswith("/deployments"):
            if method == "POST":
                self.active = body["versions"][0]["version_id"]
                return {"id": "deployment"}
            return {"deployments": [{"created_on": "2026-12-12", "versions": [
                {"version_id": self.active, "percentage": 100}
            ]}]}
        if path.startswith("/workers/scripts/message-bottle/versions/"):
            return {"resources": copy.deepcopy(self.versions[path.rsplit("/", 1)[-1]])}
        if path == "/workers/workers?per_page=100":
            return [{"id": "fixture-worker", "name": "message-bottle"}]
        if path.endswith("/versions/latest"):
            if method == "PATCH":
                self.latest = NEW
                self.message = body["annotations"]["workers/message"]
                self.versions[NEW] = copy.deepcopy(self.versions[OLD])
                self.versions[NEW]["bindings"][0]["text"] = body["env"]["OPENAI_MODEL"]["text"]
                if self.bad_binding:
                    self.versions[NEW]["bindings"][2]["id"] = "other-db"
            return {"id": self.latest, "annotations": {"workers/message": self.message}}
        raise AssertionError(path)


class Tests(unittest.TestCase):
    def test_worker_changes_only_the_model_and_is_idempotent(self):
        api = WorkerApi()
        self.assertEqual(sync.sync_worker(api, "message-bottle", POLICY, False), "approved update available")
        self.assertEqual(api.writes, [])
        self.assertEqual(sync.sync_worker(api, "message-bottle", POLICY, True), "updated and verified")
        self.assertEqual(api.writes[0][1]["env"], {"OPENAI_MODEL": {"type": "plain_text", "text": "gpt-6-luna"}})
        self.assertEqual(sync.sync_worker(api, "message-bottle", POLICY, True), "already current")
        self.assertEqual(api.active, NEW)
        self.assertEqual(len(api.writes), 2)

    def test_staged_db_change_blocks_promotion(self):
        api = WorkerApi()
        api.bad_binding = True
        with self.assertRaisesRegex(sync.SyncError, "other bindings"):
            sync.sync_worker(api, "message-bottle", POLICY, True)
        self.assertEqual(api.active, OLD)
        self.assertEqual([method for method, _ in api.writes], ["PATCH"])

    def test_unrelated_staged_worker_blocks_writes(self):
        api = WorkerApi()
        api.latest = NEW
        with self.assertRaisesRegex(sync.SyncError, "unrelated"):
            sync.sync_worker(api, "message-bottle", POLICY, True)
        self.assertEqual(api.writes, [])

    def test_pages_patch_is_scoped_to_one_production_variable(self):
        previous = {"env_vars": {"OPENAI_MODEL": {"type": "plain_text", "value": "gpt-4.1-mini"},
                                  "KEY": {"type": "secret_text", "value": ""}}}
        writes = []

        def api(path, method="GET", body=None):
            if method == "PATCH":
                writes.append(body)
            else:
                return {"deployment_configs": {"production": {
                    "env_vars": {**previous["env_vars"], "OPENAI_MODEL": {"type": "plain_text", "value": "gpt-6-luna"}}
                }}}

        sync.configure_pages(api, "/pages/projects/fixture", previous, "OPENAI_MODEL", "gpt-6-luna")
        self.assertEqual(writes, [{"deployment_configs": {"production": {"env_vars": {
            "OPENAI_MODEL": {"type": "plain_text", "value": "gpt-6-luna"}
        }}}}])

    def test_only_approved_due_models_are_eligible(self):
        now = dt.date(2026, 12, 12)
        self.assertTrue(sync.schedules(["gpt-4.1-mini"], "gpt-6-luna", {"gpt-4.1-mini": "2027-01-14"}, now))
        self.assertFalse(sync.schedules(["gpt-4.1-mini"], "gpt-6-luna", {"gpt-4.1-mini": "2027-02-14"}, now))
        with self.assertRaises(sync.SyncError):
            sync.schedules(["gpt-4.1-mini"], "gpt-6-luna",
                           {"gpt-4.1-mini": "2027-01-14", "gpt-6-luna": "2027-01-15"}, now)
