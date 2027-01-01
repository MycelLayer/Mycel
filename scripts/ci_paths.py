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
        if path.suffix in {".html", ".css", ".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"}:
            return "pages"
        return "pages-other"
    return "full"


def classify(names):
    kinds = {scope(name) for name in names}
    # Preserve CI job selection independently of the CodeQL language matrix.
    kinds.discard("docs")
    mode = "full"
    if names and kinds <= {"pages", "pages-other"}:
        mode = "docs"
    elif kinds == {"python"} or kinds == {"rust"}:
        mode = next(iter(kinds))

    # An omitted language output selects all languages in codeql.yml.
    if not kinds <= {"actions", "javascript-typescript", "pages", "python", "rust"}:
        return mode, []
    if "pages" in kinds:
        kinds.remove("pages")
        kinds.add("javascript-typescript")
    return mode, sorted(kinds)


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
