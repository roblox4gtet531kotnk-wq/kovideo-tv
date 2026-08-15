#!/usr/bin/env python3
"""Set KoVideo version in config.js and version.json before a GitHub release."""
from datetime import datetime, timezone
from pathlib import Path
import json
import re
import sys

if len(sys.argv) != 2 or not re.fullmatch(r"\d+\.\d+\.\d+", sys.argv[1]):
    raise SystemExit("Usage: python3 scripts/set_version.py 1.2.0")

root = Path(__file__).resolve().parents[1]
version = sys.argv[1]
for name in ["app/js/config.js", "app/js/config.example.js"]:
    path = root / name
    text = path.read_text(encoding="utf-8")
    text = re.sub(r'version: "[^"]+"', f'version: "{version}"', text, count=1)
    path.write_text(text, encoding="utf-8")

tizen_path = root / "platforms/tizen/config.xml"
tizen = tizen_path.read_text(encoding="utf-8")
tizen = re.sub(r'version="[0-9]+\.[0-9]+\.[0-9]+"', f'version="{version}"', tizen, count=1)
tizen_path.write_text(tizen, encoding="utf-8")

orsay_path = root / "platforms/orsay/config.xml"
orsay = orsay_path.read_text(encoding="utf-8")
orsay = re.sub(r'<ver>[^<]+</ver>', f'<ver>{version}</ver>', orsay, count=1)
orsay_path.write_text(orsay, encoding="utf-8")

manifest_path = root / "version.json"
manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
manifest["version"] = version
manifest["publishedAt"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("KoVideo version set to", version)
print("Next: build, commit, push, then git tag v" + version + " && git push origin v" + version)
