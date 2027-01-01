"""Classify the complete merge or push delta. Unknowns always keep full checks."""
import json
import os
from pathlib import PurePosixPath
import subprocess
import sys


def scope(name):
    path = PurePosixPath(name)
    root = path.parts[0]
    if path.suffix == ".md" and (len(path.parts) == 1 or root == "docs"):
        return "full" if path.name.startswith("CODE-QUALITY-CHECKLIST") else "docs"
    if root == "scripts" and path.suffix == ".py":
        return "python"
    if root in ("apps", "crates") and path.suffix == ".rs":
        return "rust"
    if name.startswith("apps/reader/") and path.suffix in {".js", ".mjs", ".ts", ".tsx", ".jsx"}:
        return "javascript-typescript"
    if name.startswith(".github/workflows/") and path.suffix in {".yml", ".yaml"}:
        return "actions"
    if root == "pages":
        return "pages"
    return "full"


def classify(names):
    kinds = {scope(name) for name in names}
    if kinds and kinds <= {"docs", "pages"}:
        return "docs", []  # Pages may include executable content. Keep all CodeQL checks.
    kinds.discard("docs")
    if len(kinds) != 1:
        return "full", []
    kind = kinds.pop()
    if kind in {"rust", "python"}:
        return kind, [kind]
    if kind in {"actions", "javascript-typescript"}:
        return "full", [kind]
    return "full", []


def changes(event, before):
    if event == "pull_request":
        base = "HEAD^1"
    elif event == "push" and before and before.strip("0"):
        base = before
    else:
        return []
    data = subprocess.check_output(["git", "diff", "--no-renames", "--name-only",
                                    "-z", base, "HEAD", "--"])
    return [os.fsdecode(p) for p in data.split(b"\0") if p]


if __name__ == "__main__":
    try:
        mode, languages = classify(changes(os.environ["GITHUB_EVENT_NAME"], os.getenv("BEFORE")))
    except subprocess.CalledProcessError:
        print("::warning::Cannot compare the entire change. Keeping full checks.", file=sys.stderr)
        mode, languages = "full", []
    print("scope=" + mode)
    if languages:
        print("languages=" + json.dumps(languages))
