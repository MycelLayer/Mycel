#!/usr/bin/env python3
"""Check whether planning-surface refresh is due."""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path


TRACKED_FILES = (
    "docs/project/ROADMAP.md",
    "docs/project/ROADMAP.zh-TW.md",
    "docs/project/ROADMAP.zh-CN.md",
    "docs/development/IMPLEMENTATION-CHECKLIST.en.md",
    "docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md",
    "docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md",
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Check whether planning-surface refresh is due."
    )
    parser.add_argument("--doc-threshold", type=int, default=30)
    parser.add_argument("--issue-threshold", type=int, default=10)
    parser.add_argument("--web-threshold", type=int, default=50)
    parser.add_argument("--claimed-issue", type=int, action="append", default=[],
                        help="repeat for all newly claimed issue numbers since the last combined issue audit")
    parser.add_argument("--external-merge", action="store_true", help="review pools after an external merge")
    parser.add_argument("--closed-prerequisite", action="store_true", help="review dependent plans now")
    parser.add_argument("--github-context", help="read complete issue and PR observations from a connector JSON path or -")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    if any(number < 1 for number in args.claimed_issue):
        parser.error("claimed issue numbers must be positive")
    for field_name in ("doc_threshold", "issue_threshold", "web_threshold"):
        value = getattr(args, field_name)
        if value < 0:
            parser.error(f"{field_name.upper()} must be a non-negative integer")

    return args


def git_output(repo_root: Path, *args: str) -> str:
    try:
        return subprocess.check_output(
            ["git", "-C", str(repo_root), *args],
            text=True,
        ).strip()
    except FileNotFoundError as exc:
        raise SystemExit("git is required") from exc
    except subprocess.CalledProcessError as exc:
        stderr = (exc.stderr or "").strip()
        stdout = (exc.stdout or "").strip()
        detail = stderr or stdout or "git command failed"
        raise SystemExit(detail) from exc


def fail(message: str, *, json_mode: bool, repo_root: Path) -> None:
    if json_mode:
        payload = {
            "status": "failed",
            "repo_root": str(repo_root),
            "checks": [],
            "surfaces": [],
            "error": message,
        }
        print(json.dumps(payload, separators=(",", ":")))
    else:
        print(message, file=sys.stderr)
    raise SystemExit(1)


def checkpoint_distance(root: Path, label: str) -> tuple[str, int, bool]:
    """Count first-parent transitions independently of planning edits."""
    candidates = git_output(root, "log", "--first-parent", "--format=%H",
                            f"--grep=^Sync-{label}: checked$").splitlines()
    checkpoint = ""
    for candidate in candidates:
        body = git_output(root, "show", "-s", "--format=%B", candidate)
        if not re.search(r"^Sync-Audit: #314 comment [1-9][0-9]*$", body, re.M):
            continue
        parent = git_output(root, "show", "-s", "--format=%P", candidate).split()
        if not parent:
            # A valid parent may be missing at a shallow boundary. Remain due.
            continue
        if git_output(root, "show", "-s", "--format=%T", candidate) == git_output(root, "show", "-s", "--format=%T", parent[0]):
            continue
        checkpoint = candidate
        break
    revision = f"{checkpoint}..HEAD" if checkpoint else "HEAD"
    count = int(git_output(root, "rev-list", "--first-parent", "--count", revision))
    partial = not checkpoint and git_output(root, "rev-parse", "--is-shallow-repository") == "true"
    return checkpoint, count if checkpoint else count - 1, partial


def main() -> int:
    args = parse_args()
    repo_root = Path(__file__).resolve().parents[1]

    try:
        inside_worktree = git_output(repo_root, "rev-parse", "--is-inside-work-tree")
    except SystemExit as exc:
        fail(str(exc), json_mode=args.json, repo_root=repo_root)
    if inside_worktree != "true":
        fail(f"not inside a git worktree: {repo_root}", json_mode=args.json, repo_root=repo_root)

    results: list[dict[str, object]] = []
    max_count = 0

    for file in TRACKED_FILES:
        path = repo_root / file
        if not path.is_file():
            fail(f"tracked file not found: {file}", json_mode=args.json, repo_root=repo_root)

        try:
            last_commit = git_output(repo_root, "log", "-n", "1", "--format=%H", "--", file)
            if not last_commit:
                fail(
                    f"no git history found for tracked file: {file}",
                    json_mode=args.json,
                    repo_root=repo_root,
                )
            commit_count = int(git_output(repo_root, "rev-list", "--count", f"{last_commit}..HEAD"))
            short_commit = git_output(repo_root, "rev-parse", "--short", last_commit)
        except SystemExit as exc:
            fail(str(exc), json_mode=args.json, repo_root=repo_root)

        max_count = max(max_count, commit_count)
        results.append(
            {
                "file": file,
                "status": "ok",
                "commit_count": commit_count,
                "last_commit": short_commit,
            }
        )
        if not args.json:
            print(f"ok\t{commit_count} commits since {short_commit}\t{file}")

    try:
        issue_marker, issue_count, incomplete = checkpoint_distance(repo_root, "Issue")
    except SystemExit as exc:
        fail(str(exc), json_mode=args.json, repo_root=repo_root)

    events = []
    if len(set(args.claimed_issue)) >= 3:
        events.append("three-claims")
    if args.external_merge:
        events.append("external-merge")
    if args.closed_prerequisite:
        events.append("closed-prerequisite")
    if events and not args.json:
        print("Early issue sync: " + ", ".join(events))

    surfaces = [
        ("doc", args.doc_threshold, max_count),
        ("issue", args.issue_threshold, issue_count),
        ("web", args.web_threshold, max_count),
    ]
    surface_results: list[dict[str, object]] = []
    overall_due = False
    smallest_remaining: int | None = None

    for name, threshold, distance in surfaces:
        if (distance >= threshold
                or (name == "issue" and (not issue_marker or events))):
            status = "due"
            remaining = 0
            overall_due = True
        else:
            status = "ok"
            remaining = threshold - distance
            if smallest_remaining is None or remaining < smallest_remaining:
                smallest_remaining = remaining

        surface_results.append(
            {
                "name": name,
                "commit_count": distance,
                "threshold": threshold,
                "status": status,
                "remaining_commits": remaining,
            }
        )
        if not args.json:
            if status == "due":
                print(f"due\t{name} refresh\tthreshold {threshold}\t0 commits remain")
            else:
                print(
                    f"ok\t{name} refresh\tthreshold {threshold}\t{remaining} commits remain"
                )

    remaining = 0 if overall_due else (smallest_remaining or 0)
    due_surfaces = [
        surface["name"] for surface in surface_results if surface["status"] == "due"
    ]

    if not issue_marker and not args.json:
        print("No combined issue checkpoint in available history. Complete sync issue now.")
    from agent_environment import coordinated_selection, read_review_queue
    from agent_transport import read_connector
    backlog = None
    try:
        report = read_connector(args.github_context) if args.github_context else None
        if report and report["head"] != git_output(repo_root, "rev-parse", "HEAD"):
            raise ValueError("PR observations do not match HEAD")
        review, queue = read_review_queue(repo_root, report)
        if "issue" in due_surfaces or args.github_context:
            backlog = coordinated_selection(repo_root, report)["backlog"]
    except (ValueError, OSError, SystemExit) as exc:
        fail(str(exc), json_mode=args.json, repo_root=repo_root)
    if queue["status"] == "due":
        due_surfaces.append("pr")
        overall_due = True
    if not args.json:
        print("pr_queue: " + json.dumps(queue))
        if queue["status"] == "due" or args.github_context:
            print("pr_review: " + json.dumps(review))
        if "issue" in due_surfaces or args.github_context:
            print("backlog: " + json.dumps(backlog))

    if args.json:
        payload = {
            "issue_events": events,
            "backlog": backlog,
            "issue_checkpoint": issue_marker or None,
            "issue_history_incomplete": incomplete,
            "pr_review": review,
            "pr_queue": queue,
            "status": "due" if overall_due else "ok",
            "repo_root": str(repo_root),
            "highest_commit_distance": max_count,
            "remaining_commits": remaining,
            "checks": results,
            "surfaces": surface_results,
            "due_surfaces": due_surfaces,
        }
        print(json.dumps(payload, separators=(",", ":")))
    elif overall_due:
        print(f"plan refresh due: {','.join(due_surfaces)}")
        print(f"highest commit distance across tracked files: {max_count}")
    else:
        print(
            f"commit clocks: {remaining} commits remain before the next threshold"
        )

    return 1 if overall_due else 0


if __name__ == "__main__":
    raise SystemExit(main())
