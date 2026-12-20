"""Apply reviewed OpenAI model replacements to known Cloudflare production apps."""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
API = "https://api.cloudflare.com/client/v4"


class SyncError(Exception):
    pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Cloudflare:
    def __init__(self):
        account = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "")
        token = os.environ.get("CLOUDFLARE_API_TOKEN", "")
        if not re.fullmatch(r"[a-fA-F0-9]{32}", account) or not token:
            raise SyncError("Cloudflare credentials are unavailable.")
        self.base = f"{API}/accounts/{account}"
        self.token = token
        self.opener = urllib.request.build_opener(NoRedirect)

    def __call__(self, path, method="GET", body=None):
        request = urllib.request.Request(
            self.base + path, method=method,
            data=json.dumps(body).encode() if body is not None else None,
            headers={"Authorization": "Bearer " + self.token, "Content-Type": "application/json"},
        )
        try:
            with self.opener.open(request, timeout=30) as response:
                payload = json.load(response)
        except urllib.error.HTTPError as error:
            raise SyncError(f"Cloudflare rejected {method} with HTTP {error.code}.") from None
        except (OSError, ValueError):
            raise SyncError(f"Cloudflare {method} could not be verified.") from None
        if not payload.get("success") or "result" not in payload:
            raise SyncError(f"Cloudflare {method} returned an unsuccessful response.")
        return payload["result"]


def schedules(previous, replacement, dates, today):
    deadline = today + dt.timedelta(days=35)
    if not previous or any(model not in dates for model in previous):
        raise SyncError("An approved retiring model is missing from the official table.")
    if replacement in dates and dt.date.fromisoformat(dates[replacement]) <= deadline:
        raise SyncError("The approved replacement is itself retiring. A compatible replacement needs review.")
    return any(dt.date.fromisoformat(dates[model]) <= deadline for model in previous)


def active_version(cf, name):
    history = cf(f"/workers/scripts/{name}/deployments")
    if isinstance(history, dict):
        history = history.get("deployments")
    if not history:
        raise SyncError("Worker deployment history is unavailable.")
    deployment = max(history, key=lambda row: row["created_on"])
    versions = deployment["versions"]
    if len(versions) != 1 or versions[0]["percentage"] != 100:
        raise SyncError("Worker is using a split deployment.")
    version_id = versions[0]["version_id"]
    if not re.fullmatch(r"[a-fA-F0-9-]{36}", version_id):
        raise SyncError("Worker version identifier is invalid.")
    return version_id


def worker_settings(cf, name, version):
    return cf(f"/workers/scripts/{name}/versions/{version}")["resources"]


def bindings(resources):
    values = resources["bindings"]
    by_name = {item["name"]: item for item in values}
    if len(by_name) != len(values):
        raise SyncError("Duplicate Worker bindings found.")
    return by_name


def validate_worker_change(before, after, variable, replacement):
    old_bindings, new_bindings = bindings(before), bindings(after)
    changed = {**old_bindings, variable: {**old_bindings[variable], "text": replacement}}
    if new_bindings != changed:
        raise SyncError("The staged Worker changed other bindings or the model could not be confirmed.")
    if before.get("script_runtime") != after.get("script_runtime"):
        raise SyncError("The staged Worker changed runtime settings.")
    old_etag = before.get("script", {}).get("etag")
    if old_etag and old_etag != after.get("script", {}).get("etag"):
        raise SyncError("The staged Worker script fingerprint changed.")


def sync_worker(cf, name, policy, apply):
    variable, replacement = policy["variable"], policy["replacement"]
    original = active_version(cf, name)
    before = worker_settings(cf, name, original)
    cfg = bindings(before)
    current = cfg.get(variable, {})
    if current.get("type") != "plain_text":
        raise SyncError("The expected Worker model variable is missing or is not plain text.")
    if current.get("text") == replacement:
        return "already current"
    if current.get("text") not in policy["previous"]:
        raise SyncError("The Worker has an unreviewed model setting.")
    if not apply:
        return "approved update available"
    if cfg.get("DB", {}).get("type") != "d1" or cfg.get("ASSETS", {}).get("type") != "assets":
        raise SyncError("The expected Worker data bindings are missing.")

    # The documented modern API merges a single env entry and stages a new version.
    workers = cf("/workers/workers?per_page=100")
    matched = [worker["id"] for worker in workers if worker.get("name") == name]
    if len(matched) != 1 or not re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", matched[0]):
        raise SyncError("Could not identify the Worker for version staging.")
    latest_path = f"/workers/workers/{matched[0]}/versions/latest"
    latest = cf(latest_path)
    marker = f"model-sync:{original}:{replacement}"
    if latest["id"] == original:
        if active_version(cf, name) != original:
            raise SyncError("Worker deployment moved before staging.")
        latest = cf(latest_path, "PATCH", {
            "env": {variable: {"type": "plain_text", "text": replacement}},
            "annotations": {"workers/message": marker},
        })
    elif latest.get("annotations", {}).get("workers/message") != marker:
        raise SyncError("An unrelated Worker version is staged. Production was left untouched.")

    candidate = latest["id"]
    if candidate == original or not re.fullmatch(r"[a-fA-F0-9-]{36}", candidate):
        raise SyncError("Cloudflare did not return a new Worker version.")
    validate_worker_change(before, worker_settings(cf, name, candidate), variable, replacement)
    if cf(latest_path)["id"] != candidate or active_version(cf, name) != original:
        raise SyncError("Worker deployment state changed before promotion.")
    cf(f"/workers/scripts/{name}/deployments", "POST", {
        "strategy": "percentage", "versions": [{"version_id": candidate, "percentage": 100}],
        "annotations": {"workers/message": f"Automatic reviewed model migration to {replacement}"},
    })
    if active_version(cf, name) != candidate:
        raise SyncError("Promotion did not return the expected active Worker version.")
    validate_worker_change(before, worker_settings(cf, name, candidate), variable, replacement)
    return "updated and verified"


def configure_pages(cf, path, original, variable, replacement):
    desired = {"type": "plain_text", "value": replacement}
    cf(path, "PATCH", {"deployment_configs": {"production": {"env_vars": {variable: desired}}}})
    project = cf(path)
    expected = {**original, "env_vars": {**original.get("env_vars", {}), variable: desired}}
    if project["deployment_configs"]["production"] != expected:
        raise SyncError("Pages setting could not be verified. No deployment was started.")
    return project


def sync_pages(cf, name, policy, apply, stage=None, wrangler=None):
    path = f"/pages/projects/{name}"
    project = cf(path)
    original = project["deployment_configs"]["production"]
    variable, replacement = policy["variable"], policy["replacement"]
    current = original.get("env_vars", {}).get(variable, {})
    if current.get("type") != "plain_text" or current.get("value") not in (*policy["previous"], replacement):
        raise SyncError("Pages has a missing or unreviewed model setting.")
    marker = f"Automatic reviewed {variable}={replacement}"
    canonical = project.get("canonical_deployment") or {}
    metadata = canonical.get("deployment_trigger", {}).get("metadata", {})
    if current["value"] == replacement and metadata.get("commit_hash") == policy["commit"] and metadata.get("commit_message") == marker:
        return "already current"
    if not apply:
        return "approved update available"
    branch = project.get("production_branch", "")
    if not re.fullmatch(r"[A-Za-z0-9_./-]{1,80}", branch):
        raise SyncError("The Pages production branch could not be determined.")
    stage, wrangler = Path(stage), Path(wrangler)
    if not (stage / "functions/api/analyze.js").is_file() or not wrangler.is_file():
        raise SyncError("The reviewed Pages source was not prepared.")
    active = canonical.get("id")
    if not active or project.get("name") != name:
        raise SyncError("The existing Pages production deployment could not be verified.")
    if current["value"] != replacement:
        if (cf(path).get("canonical_deployment") or {}).get("id") != active:
            raise SyncError("Pages production changed before the update.")
        project = configure_pages(cf, path, original, variable, replacement)
    if (cf(path).get("canonical_deployment") or {}).get("id") != active:
        raise SyncError("Pages production moved before release.")
    command = [str(wrangler), "pages", "deploy", str(stage), "--project-name", name,
               "--branch", branch, "--commit-hash", policy["commit"], "--commit-message", marker,
               "--commit-dirty=false"]
    with subprocess.Popen(command, cwd=stage, stdin=subprocess.DEVNULL,
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as process:
        try:
            if process.wait(timeout=180) != 0:
                raise SyncError("Pages deployment failed; the known model setting can be retried automatically.")
        except subprocess.TimeoutExpired:
            process.kill()
            raise SyncError("Pages deployment timed out.") from None
    for _ in range(10):
        verified = cf(path)
        selected = verified["deployment_configs"]["production"].get("env_vars", {}).get(variable, {})
        canonical = verified.get("canonical_deployment") or {}
        metadata = canonical.get("deployment_trigger", {}).get("metadata", {})
        stage_status = canonical.get("latest_stage", {}).get("status")
        if (canonical.get("id") != active and canonical.get("environment") == "production" and
            stage_status == "success" and metadata.get("commit_hash") == policy["commit"] and
            metadata.get("commit_message") == marker and selected.get("value") == replacement):
            return "updated and verified"
        time.sleep(6)
    raise SyncError("The published Pages deployment could not be verified.")


def official_dates():
    # Reuse the weekly fleet audit's validation for the official deprecation table.
    import importlib.util
    spec = importlib.util.spec_from_file_location("model_fleet", ROOT / "scripts/model-fleet.py")
    fleet = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(fleet)
    fleet.update_official_dates()
    return fleet.DATES


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("target")
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--stage")
    parser.add_argument("--wrangler")
    args = parser.parse_args()
    config = json.loads((ROOT / "security/production-model-replacements.json").read_text())
    if args.target not in config:
        parser.error("target has no reviewed replacement")
    plan = config[args.target]
    if args.apply and plan["type"] == "pages" and not (args.stage and args.wrangler):
        parser.error("Pages apply requires prepared source and Wrangler")
    try:
        if not schedules(plan["previous"], plan["replacement"], official_dates(), dt.date.today()):
            print(f"{args.target}: outside the update window")
            return
        cf = Cloudflare()
        if plan["type"] == "worker":
            status = sync_worker(cf, args.target, plan, args.apply)
        else:
            status = sync_pages(cf, args.target, plan, args.apply, args.stage, args.wrangler)
        print(f"{args.target}: {status}")
    except SyncError as error:
        print(f"{args.target}: {error}", file=sys.stderr)
        raise SystemExit(1) from None
    except (OSError, ValueError, KeyError, TypeError):
        print(f"{args.target}: an expected API or release format could not be verified.", file=sys.stderr)
        raise SystemExit(1) from None


if __name__ == "__main__":
    main()
