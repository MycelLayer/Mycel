"""Read-only handoff between maintainer sessions. Git remains authoritative."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import subprocess

if __package__:
    from .agent_transport import ACTOR, REPOSITORY, cli_environment, github_login, read_connector
else:
    from agent_transport import ACTOR, REPOSITORY, cli_environment, github_login, read_connector

ROOT = Path(__file__).resolve().parents[1]
TRACKER = 314
PENDING = re.compile(r"Mycel-Sync-v1 (Issue|Backlog) ([0-9a-f]{40}) ([0-9a-f]{64}) complete")
RECEIPT = re.compile(r"Mycel-Recorded-v1 ([1-9][0-9]*) ([0-9a-f]{40})")


def cli_snapshot():
    env = cli_environment()
    if github_login(ROOT, env) != ACTOR:
        raise ValueError("verified maintainer connection required")

    def query(path, pages=False):
        args = ["gh", "api", f"repos/{REPOSITORY}/{path}"]
        if pages:
            args += ["--paginate", "--slurp"]
        value = json.loads(subprocess.check_output(args, cwd=ROOT, env=env, timeout=30))
        return [row for page in value for row in page] if pages else value

    rows = query("issues?state=open&per_page=100", True)
    comments = query(f"issues/{TRACKER}/comments?per_page=100", True)
    return {
        "head": query("commits/main")["sha"],
        "issues": [i["number"] for i in rows if "pull_request" not in i],
        "pull_requests": [i["number"] for i in rows if "pull_request" in i],
        "sync_tracker": {
            "number": TRACKER, "complete": True, "comments": comments,
            "observed_at": datetime.now(timezone.utc).isoformat(),
            "updates": {str(i["number"]): i["updated_at"] for i in rows},
        },
    }


def inspect(report, head, now, landed=None):
    data = report["sync_tracker"]
    if data["number"] != TRACKER or data["complete"] is not True or report["head"] != head:
        raise ValueError("incomplete tracker or different main")
    age = (now - datetime.fromisoformat(data["observed_at"].replace("Z", "+00:00"))).total_seconds()
    if not 0 <= age <= 300:
        raise ValueError("refresh tracker observations")
    issues, prs = set(report["issues"]), set(report["pull_requests"])
    updates = data["updates"]
    if TRACKER not in issues or issues & prs or set(updates) != {str(n) for n in issues | prs}:
        raise ValueError("incomplete inventory")
    if not all(isinstance(stamp, str) and stamp for stamp in updates.values()):
        raise ValueError("missing update times")
    # The tracker changes when the audit itself is posted.
    def fingerprint(numbers):
        pairs = [(n, updates[str(n)]) for n in sorted(numbers)]
        return hashlib.sha256(json.dumps(pairs).encode()).hexdigest()

    digests = {"Issue": fingerprint((issues | prs) - {TRACKER})}
    latest, receipts = {}, {}
    if not isinstance(data["comments"], list):
        raise ValueError("missing tracker comments")
    for row in sorted(data["comments"], key=lambda c: int(c["id"])):
        if (row.get("user") or {}).get("login") != ACTOR or row["created_at"] != row["updated_at"]:
            continue
        first = row["body"].partition("\n")[0].strip()
        match = PENDING.fullmatch(first)
        if match and row["body"].partition("\n")[2].strip():
            kind, base, digest = match.groups()
            if kind == "Issue":
                # Explicit attestations distinguish a full combined sync from
                # a pool-only report. The maintainer still verifies evidence.
                lines = row["body"].splitlines()[1:]
                if not {"Issue-Reconciliation: complete", "Backlog-Audit: complete"}.issubset(lines):
                    continue
                if not any(line.strip() and line not in {"Issue-Reconciliation: complete", "Backlog-Audit: complete"}
                           for line in lines):
                    continue
            latest[kind] = (int(row["id"]), base, digest)
        receipt = RECEIPT.fullmatch(first)
        if receipt and int(receipt[1]) < int(row["id"]):
            receipts[int(receipt[1])] = receipt[2]
    pending, stale, recorded, legacy = {}, {}, {}, {}
    for kind, (event, base, digest) in latest.items():
        commit = landed(kind, event, base) if base != head and landed else None
        if commit:
            recorded[kind] = {"comment": event, "commit": commit, "receipt": receipts.get(event) == commit}
        elif kind == "Backlog":
            # Legacy backlog-only audits can reconcile old landed receipts,
            # but cannot establish completeness of the combined Issue audit.
            legacy[kind] = event
        elif event not in receipts and base == head and digests[kind] == digest:
            pending[kind] = event
        else:
            stale[kind] = event
    return {"issue": TRACKER, "pending": pending, "recheck": stale, "recorded": recorded, "legacy_unrecorded": legacy, "fingerprints": digests}


def status(root, report=None):
    try:
        head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip()

        def landed(kind, event, base):
            # A receipt never substitutes for the real first-parent commit.
            audit = f"Sync-Audit: #{TRACKER} comment {event}"
            row = subprocess.check_output(
                ["git", "log", "--first-parent", "-1", "--format=%H%n%P%n%B",
                 f"--grep=^{audit}$", head], cwd=root, text=True,
            ).splitlines()
            if len(row) >= 3 and row[1].split(" ")[0] == base and f"Sync-{kind}: checked" in row[2:]:
                return row[0]
            return None

        return inspect(report if report is not None else cli_snapshot(), head, datetime.now(timezone.utc), landed)
    except (OSError, KeyError, TypeError, ValueError, AttributeError, subprocess.SubprocessError):
        return {"issue": TRACKER, "status": "unknown"}


def commit_message(message, source):
    state = status(ROOT, None if source == "gh" else read_connector(source))
    if not state.get("pending"):
        raise ValueError("no verified pending checkpoint on current main")
    if re.search(r"^Sync-(PR|Backlog|Issue|Audit):", message, re.M):
        raise ValueError("do not mix handoff and manual markers")
    lines = [message.rstrip(), ""]
    for kind, event in state["pending"].items():
        lines.extend([f"Sync-{kind}: checked", f"Sync-Audit: #{TRACKER} comment {event}"])
    return "\n".join(lines)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--github-context")
    args = parser.parse_args()
    result = status(ROOT, read_connector(args.github_context) if args.github_context else None)
    print(json.dumps(result, indent=2))
    raise SystemExit(int("status" in result))
