"""Read-only model retirement audit. Never execute or deploy audited repository code."""
import argparse
import concurrent.futures
import datetime as dt
import json
import os
from pathlib import Path
import re
import subprocess
import hashlib
import sys
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OWNER = "Masato-Nasu"
DATES = {
    "gpt-5": "2026-12-11", "gpt-5-2025-08-07": "2026-12-11",
    "gpt-5-mini": "2026-12-11", "gpt-5-mini-2025-08-07": "2026-12-11",
    "gpt-5-nano": "2026-12-11", "gpt-5-nano-2025-08-07": "2026-12-11",
    "gpt-5-pro": "2026-12-11", "gpt-5-pro-2025-10-06": "2026-12-11",
    "o3": "2026-12-11", "o3-2025-04-16": "2026-12-11", "o3-pro": "2026-12-11", "o3-pro-2025-06-10": "2026-12-11",
    "tts-1": "2027-01-06", "tts-1-hd": "2027-01-06", "gpt-4o-mini-tts": "2027-01-06",
    "gpt-4o-mini-tts-2025-03-20": "2027-01-06", "gpt-4o-mini-tts-2025-12-15": "2027-01-06",
    "gpt-4o": "2027-01-14", "gpt-4o-mini": "2027-01-14", "gpt-4.1": "2027-01-14", "gpt-4.1-mini": "2027-01-14",
    "gpt-4o-2024-08-06": "2027-01-14", "gpt-4o-2024-11-20": "2027-01-14", "gpt-4o-mini-2024-07-18": "2027-01-14",
    "gpt-4.1-2025-04-14": "2027-01-14", "gpt-4.1-mini-2025-04-14": "2027-01-14",
    "gpt-realtime": "2027-01-20", "gpt-realtime-2025-08-28": "2027-01-20", "gpt-audio": "2027-01-20",
    "gpt-audio-2025-08-28": "2027-01-20", "gpt-4o-audio": "2027-01-20", "gpt-4o-realtime": "2027-01-20",
    "gpt-realtime-mini": "2027-01-20", "gpt-realtime-mini-2025-12-15": "2027-01-20", "gpt-audio-mini": "2027-01-20",
    "gpt-audio-mini-2025-12-15": "2027-01-20", "gpt-4o-mini-realtime": "2027-01-20", "gpt-4o-mini-audio": "2027-01-20",
    "gpt-4o-mini-transcribe-2025-03-20": "2027-01-20",
    "gpt-5.5-cyber-preview": "2027-02-01",
    "gpt-image-2": "2027-02-10", "gpt-image-2-2026-04-21": "2027-02-10",
    "whisper-1": "2027-02-26", "gpt-4o-transcribe": "2027-02-26", "gpt-4o-mini-transcribe": "2027-02-26",
    "gpt-4o-mini-transcribe-2025-12-15": "2027-02-26", "gpt-4o-transcribe-diarize": "2027-02-26",
    "gpt-5.4-nano": "2027-04-01", "gpt-5.4-nano-2026-03-17": "2027-04-01",
    "gpt-5.1": "2027-04-01", "gpt-5.1-2025-11-13": "2027-04-01",
    "gpt-realtime-2": "2027-06-01", "gpt-live-1": "2027-06-01",
}
# The official source is https://developers.openai.com/api/docs/deprecations.
# A lexical reference is NOT proof of a live model call. Review all candidates.
TOKEN = re.compile(r'(?<![A-Za-z0-9_.-])(?:' + '|'.join(re.escape(x) for x in sorted(DATES,key=len,reverse=True)) + r')(?![A-Za-z0-9_.-])')
EXT = {".js",".mjs",".cjs",".ts",".tsx",".jsx",".html",".py",".json",".toml",".yaml",".yml",".php",".go",".rs",".rb",".java",".swift",".kt",".sh",".vue",".svelte",".ipynb",".env",".txt",".md",".rst",".adoc",".xml",".gradle",".properties",".webmanifest"}
MAX_BYTES = 100_000_000
ENV = {**os.environ,"GIT_TERMINAL_PROMPT":"0","GIT_CONFIG_NOSYSTEM":"1","GIT_CONFIG_GLOBAL":"/dev/null"}
def git(args, timeout=120):
    return subprocess.run(["git","-c","protocol.file.allow=never",*args], stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,env=ENV,timeout=timeout,check=True).stdout
def parse_official_dates(body):
    tables = (
        ("Upcoming deprecations", 20),
        ("Past deprecations", 25),
    )
    dates = {}
    for title, minimum in tables:
        section = re.search(r"^## " + title + r"\s*$([\s\S]*?)(?=^## |\Z)", body, re.M)
        if not section:
            raise ValueError(f"Missing official section: {title}")
        known = set()
        for line in section[1].splitlines():
            fields = line.split("|")
            if not line.startswith("|") or len(fields) < 6:
                continue
            try:
                date = dt.datetime.strptime(fields[1].strip().strip("*"), "%b %d, %Y").date().isoformat()
            except ValueError:
                continue
            for model in re.findall(r"`([A-Za-z0-9][A-Za-z0-9_.-]*)`", fields[2]):
                if not re.search(r"\d", model):
                    continue
                dates[model] = min(date, dates.get(model, date))
                known.add(model)
        if len(known) < minimum:
            raise ValueError(f"Official model table not recognized: {title}")
    return dates

def update_official_dates():
    """Verify both official model tables before replacing the active dates."""
    global TOKEN
    url = "https://developers.openai.com/api/docs/deprecations.md"
    request = urllib.request.Request(url, headers={"User-Agent": "MASATO-LAB model retirement audit", "Accept": "text/markdown"})
    with urllib.request.urlopen(request, timeout=25) as response:
        if response.geturl() != url:
            raise ValueError("Unexpected official URL")
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("Official table too large")
    official = parse_official_dates(raw.decode("utf-8"))
    DATES.update(official)
    TOKEN = re.compile(r'(?<![A-Za-z0-9_.-])(?:' + '|'.join(re.escape(x) for x in sorted(DATES,key=len,reverse=True)) + r')(?![A-Za-z0-9_.-])')
    return len(official)

def findings(path, data, today, repository=None):
    rows=[]
    kind="reference" if re.search(r'(^|/)(tests?|docs?|examples?|\.github|scripts)/',path,re.I) or Path(path).suffix.lower() in {".md", ".rst", ".adoc"} or re.search(r"\.(test|spec)\.[cm]?[jt]sx?$", path) else "runtime_candidate"
    for number,line in enumerate(data.splitlines(),1):
        normalized = line.replace(r'\.', '.')
        migration = r'/\^\(\?:gpt-4\.1-mini\(\?:-2025-04-14\)\?(?:\|gpt-6-luna)?\)\?\$/i\.test\('
        references = set()
        if 'gpt-6-luna' in normalized:
            normalized, count = re.subn(migration, '', normalized)
            if count:
                references.update(('gpt-4.1-mini', 'gpt-4.1-mini-2025-04-14'))
        if repository in {'TANGO-CHO', 'TANGO-CHO2'} and path == 'api-response-fix.js':
            if normalized.strip().startswith(r'return /^gpt-5(?:[.\-]|$)/i.test(String(model'):
                references.add('gpt-5')
                normalized = ''
        matches = set(TOKEN.findall(normalized))
        for model in sorted(matches | references):
            # Short identifiers also occur in variable names and embedded media.
            if model in {"o1", "o3"} and not re.search(r'["\x27\x60]' + model + r'["\x27\x60]', line):
                continue
            label = "migration_reference" if model in references and model not in matches else kind
            if path=="shared/ai/policy.json" and re.search(r'"\s*:\s*"\d{4}-\d{2}-\d{2}"',line): label="reference"
            if (repository in {"TANGO-CHO", "TANGO-CHO2"} and path == "script.js"
                and re.fullmatch(r"\s*return !model \|\| /\^\(\?:gpt-5-mini\|gpt-5-mini-2025-08-07\)\$/i\.test\(model\) \? DEFAULT_OPENAI_MODEL : model;", line)):
                label = "migration_reference"
            if repository in {"TANGO-CHO", "TANGO-CHO2"} and path == "api-response-fix.js":
                if re.fullmatch(r'\s*const model = /\^\(\?:gpt-5-mini\|gpt-5-mini-2025-08-07\)\$/i\.test\(selected\) \? "gpt-6-luna" : selected;', line):
                    label = "migration_reference"
            if repository == "MESSAGE-BOTTLE" and path == "worker.mjs":
                if re.fullmatch(r"\s*model: /\^\(\?:gpt-5-mini\|gpt-5-mini-2025-08-07\)\?\$/\.test\(String\(env\.OPENAI_MODEL \|\| ''\)\.trim\(\)\) \? 'gpt-6-luna' : String\(env\.OPENAI_MODEL\)\.trim\(\),", line):
                    label = "migration_reference"
            days = (dt.date.fromisoformat(DATES[model]) - dt.date.fromisoformat(today)).days
            rows.append({"path": path, "line": number, "model": model, "date": DATES[model],
                         "status": "retired" if days <= 0 else "scheduled",
                         "days_until_shutdown": days, "kind": label})
    return rows
def scan_tree(name, today, git_directory):
    result = {"repository": name, "status": "error", "matches": [], "skipped": [],
              "excluded": {"outside_source_formats": 0, "dependency_files": 0}}
    try:
        result["commit"] = git([*git_directory, "rev-parse", "HEAD"]).decode().strip()
        for entry in git([*git_directory, "ls-tree", "-r", "-l", "-z", "HEAD"]).split(b"\0"):
            if not entry:
                continue
            meta, rawpath = entry.split(b"\t", 1)
            mode, kind, sha, size = meta.split()
            path = rawpath.decode("utf-8", "replace")
            p = Path(path)
            if kind != b"blob" or mode == b"120000":
                result["skipped"].append({"path": path, "reason": "non-regular Git entry"})
                continue
            if p.suffix.lower() not in EXT and not p.name.startswith(".env"):
                result["excluded"]["outside_source_formats"] += 1
                continue
            if "node_modules" in p.parts or p.name in {"package-lock.json", "npm-shrinkwrap.json"}:
                result["excluded"]["dependency_files"] += 1
                continue
            if int(size) > MAX_BYTES:
                result["skipped"].append({"path": path, "reason": "file size exceeds scan limit"})
                continue
            data = git([*git_directory, "cat-file", "blob", sha.decode()]).decode("utf-8", "replace")
            if data.startswith("version https://git-lfs.github.com/spec/v1\n"):
                result["skipped"].append({"path": path, "reason": "LFS object unavailable"})
                continue
            result["matches"].extend(findings(path, data, today, name))
        result["status"] = "partial" if result["skipped"] else "ok"
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        result["error"] = type(error).__name__
    return result

def scan(name, today):
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", name) or name in {".", ".."}:
        return {"repository": name, "status": "error", "error": "invalid repository name", "matches": []}
    try:
        with tempfile.TemporaryDirectory() as d:
            dest = str(Path(d) / "repo.git")
            git(["clone", "--quiet", "--bare", "--depth=1", "--single-branch", "--",
                 f"https://github.com/{OWNER}/{name}.git", dest], 300)
            return scan_tree(name, today, ["--git-dir", dest])
    except (OSError, subprocess.SubprocessError) as error:
        return {"repository": name, "status": "error", "error": type(error).__name__, "matches": []}

def discover_repositories():
    names = set()
    for page in range(1, 101):
        url = f"https://api.github.com/users/{OWNER}/repos?type=owner&per_page=100&page={page}"
        request = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json",
                                                       "User-Agent": "MASATO-LAB model retirement audit"})
        with urllib.request.urlopen(request, timeout=25) as response:
            if response.geturl() != url:
                raise ValueError("Unexpected repository inventory URL")
            repositories = json.loads(response.read(10_000_001))
        if not isinstance(repositories, list):
            raise ValueError("Invalid repository inventory")
        for entry in repositories:
            if entry["owner"]["login"].lower() != OWNER.lower() or entry["private"] is not False:
                raise ValueError("Unexpected repository inventory entry")
            names.add(entry["name"])
        if len(repositories) < 100:
            if not names:
                raise ValueError("Empty repository inventory")
            return names
    raise ValueError("Repository inventory exceeds pagination limit")

def audit_group(groups, index, discovered):
    configured = {name.lower() for group in groups for name in group}
    new = [name for name in discovered if name.lower() not in configured]
    extras = [name for name in sorted(new) if int.from_bytes(hashlib.sha256(name.lower().encode()).digest()) % len(groups) == index]
    return [*groups[index], *extras]

def report(result, early_warning=False):
    print(json.dumps(result, ensure_ascii=True), flush=True)
    runtime = [r for r in result["matches"] if r["kind"] == "runtime_candidate"]
    for row in runtime:
        if 0 < row["days_until_shutdown"] <= 30:
            print(f'Upcoming retirement: {result["repository"]} {row["path"]}:{row["line"]} '
                  f'{row["model"]} ({row["date"]})', file=sys.stderr, flush=True)
    return (result["status"] != "ok" or any(r["status"] == "retired" for r in runtime)
            or (early_warning and any(0 < r["days_until_shutdown"] <= 30 for r in runtime)))

def write_job_summary(results, bad):
    """Show audit coverage and urgent candidates without exposing source text."""
    destination = os.environ.get("GITHUB_STEP_SUMMARY")
    if not destination:
        return
    lines = [
        "## Model retirement audit",
        "",
        "Result: **" + ("Review required" if bad else "No blocking runtime candidates detected") + "**",
        "",
        "Counts are lexical candidates, not confirmed live API calls. "
        "A partial/error scan or an unverified official table is not a clean result. Scheduled and manual fleet audits also require review for runtime candidates due within 30 days.",
        "",
        "| Repository | Scan | Retired candidates | Due in 1–30 days |",
        "| --- | --- | ---: | ---: |",
    ]
    for result in results:
        name = result["repository"]
        if not re.fullmatch(r"[A-Za-z0-9_.-]+", name):
            name = "(invalid repository name)"
        status = result["status"]
        if status not in {"ok", "partial", "error"}:
            status = "unknown"
        runtime = [row for row in result["matches"] if row["kind"] == "runtime_candidate"]
        retired = sum(row["status"] == "retired" for row in runtime)
        upcoming = sum(0 < row["days_until_shutdown"] <= 30 for row in runtime)
        lines.append(f"| {name} | {status} | {retired} | {upcoming} |")
    with open(destination, "a", encoding="utf-8") as handle:
        handle.write("\n".join(lines) + "\n")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("group", type=int, nargs="?")
    parser.add_argument("--local", action="store_true", help="scan the committed MASATO-LAB CI checkout")
    args = parser.parse_args()
    if args.local == (args.group is not None):
        parser.error("specify one group or --local")
    today = dt.datetime.now(dt.timezone.utc).date().isoformat()
    bad = False
    results = []
    try:
        print("OFFICIAL_MODEL_TABLE_ENTRIES=" + str(update_official_dates()), flush=True)
    except (OSError, ValueError):
        print("OFFICIAL_MODEL_TABLE_UNVERIFIED; using known dates", flush=True)
        bad = True
    if args.local:
        result = scan_tree("MASATO-LAB", today, ["-C", str(ROOT)])
        results.append(result)
        bad = report(result) or bad
    else:
        groups = json.loads((ROOT / "security/public-repositories.json").read_text())
        if not 0 <= args.group < len(groups):
            parser.error("unknown group")
        try:
            discovered = discover_repositories()
            print("GITHUB_PUBLIC_REPOSITORIES=" + str(len(discovered)), flush=True)
        except (OSError, ValueError, TypeError, KeyError):
            print("GITHUB_INVENTORY_UNVERIFIED; scanning configured repositories", flush=True)
            discovered = set()
            bad = True
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            for result in pool.map(lambda name: scan(name, today), audit_group(groups, args.group, discovered)):
                results.append(result)
                bad = report(result, early_warning=True) or bad
    write_job_summary(results, bad)
    if bad:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
