#!/usr/bin/env python3
"""Small guard against common syntax unsupported by early Samsung WebKit."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1] / "app" / "js"
patterns = {
    "let/const": re.compile(r"(^|[;{}]\s*)\b(let|const)\s+", re.M),
    "arrow function": re.compile(r"=>"),
    "template literal": re.compile(r"`"),
    "class syntax": re.compile(r"(^|[;{}]\s*)class\s+\w", re.M),
    "optional chaining": re.compile(r"\?\."),
}
failed = False
for path in ROOT.glob("*.js"):
    text = path.read_text(encoding="utf-8")
    for label, pattern in patterns.items():
        match = pattern.search(text)
        if match:
            failed = True
            line = text.count("\n", 0, match.start()) + 1
            print(f"{path.name}:{line}: unsupported {label}")
if failed:
    sys.exit(1)
print("ES5 syntax check passed")
