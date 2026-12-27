"""Materialize the pinned public app sources into a MASATO LAB Pages staging directory."""
import argparse
from pathlib import Path
import shutil
import re
import subprocess
import tempfile

SOURCES = (
    ("fighter-jet", "PERSONAL-JET", "e1cdc86455ea39c104fb5b828a3420972c0b5c72", "dist"),
    ("dub-riddim", "DUB-RIDDIM", "ee4088c08173fa2b80c9fcc1e1fda03180d8a522", "."),
    ("double-qr", "DOUBLE-QR", "51b92e8b890f9bd99bf2c6b411098cc54ba63ba9", "dist"),
)

def correct_letterform(root):
    """百科事典の新しいページが旧字形で届いても、公開時には正しい6SEGの字形にする。直し済みのページは変わらない。"""
    subprocess.run(["node", str(Path(__file__).with_name("six-segment-letterform.mjs")),
                    str(root / "apps/sana-encyclopaedia")], check=True)

def prepare(root):
    for slug, repo, revision, directory in SOURCES:
        dest = root / "apps" / slug
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp)
            subprocess.run(["git", "init", "-q", temp], check=True)
            subprocess.run(["git", "-C", temp, "fetch", "--quiet", "--depth=1",
                            f"https://github.com/Masato-Nasu/{repo}.git", revision], check=True)
            subprocess.run(["git", "-C", temp, "checkout", "--quiet", "--detach", revision], check=True)
            shutil.copytree(source / directory, dest, dirs_exist_ok=True,
                            ignore=shutil.ignore_patterns(".git", "README.md") if directory == "." else None)
    flight_worker = root / "apps/fighter-jet/sw.js"
    flight_worker.write_text(flight_worker.read_text()
                             .replace("prefix+'14'", "prefix+'14-pages1'")
                             .replace("'./index.html','./style.css", "'./','./style.css")
                             .replace("cache.match(inScope('./index.html'))", "cache.match(inScope('./'))"))
    index = root / "apps/dub-riddim/index.html"
    index.write_text(index.read_text().replace("intent://dub-siren.sunny-seed-0354.chatgpt.site/",
                     "intent://masato-lab.pages.dev/apps/dub-riddim/"))
    worker = root / "apps/double-qr/sw.js"
    # The pinned upstream worker changes its cache hash on each build.
    # Keep the directory navigation compatible with Pages clean URLs.
    body = worker.read_text().replace("./index.html", "./")
    body, count = re.subn(r"const CACHE='(double-qr-pwa-[0-9a-f]+)'", r"const CACHE='\1-pages1'", body)
    if count != 1:
        raise ValueError("Unexpected DOUBLE QR service worker cache declaration")
    worker.write_text(body)
    (root / "apps/double-qr/_headers").unlink()

def protect_legacy_navigation(root):
    """Keep old PWA caches from swallowing public canonical redirects."""
    guard = Path(__file__).with_name("legacy-app-navigation.js").read_text()
    for worker in sorted((root / "apps").rglob("sw.js")):
        body = worker.read_text()
        if "Shared legacy-domain navigation guard" not in body:
            worker.write_text(guard + "\n" + body)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("staging_directory", type=Path)
    staging = parser.parse_args().staging_directory
    prepare(staging)
    correct_letterform(staging)
    protect_legacy_navigation(staging)
