"""Discover a checkout's capabilities without creating any session files."""

from __future__ import annotations

import json
import platform
import re
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import uuid4

if __package__:
    from .agent_bootstrap_ci import LATEST_CI_GH_FIELDS, select_completed_ci
    from .agent_tasks import AGENT_ROLE, TASKS
    from .agent_transport import (
        ACTOR, REPOSITORY, SSH, cli_environment, github_login, probe, read_connector, ssh_login, transport,
    )
else:
    from agent_bootstrap_ci import LATEST_CI_GH_FIELDS, select_completed_ci
    from agent_tasks import AGENT_ROLE, TASKS
    from agent_transport import (
        ACTOR, REPOSITORY, SSH, cli_environment, github_login, probe, read_connector, ssh_login, transport,
    )


def ci_result(root: Path, task: str, report: dict) -> dict | None:
    if task == "doc":
        return None
    if report.get("head") and report.get("runs") is not None:
        return select_completed_ci(root, report["head"], report["runs"])
    return {"checked": False, "status": "unavailable",
            "message": "Check the CI workflow for main through the host or run relevant local checks."}


POOLS = {"external-only": (8, 15), "open-pool": (10, 20), "internal-only": (3, 5)}
HOLD = {"blocked", "blocked-by-spec", "claimed", "in progress", "in-progress",
        "periodic-review", "code-quality-hotspot"}


def open_issues(root: Path, env: dict) -> dict:
    """Read every page so old reservations and claims remain visible."""
    raw = probe([
        "gh", "api", "--paginate", f"repos/{REPOSITORY}/issues?state=open&per_page=100",
        "--jq", "map(select(.pull_request == null) | {number, created_at, "
                "blocked_by: .issue_dependencies_summary.blocked_by, "
                "total_blocked_by: .issue_dependencies_summary.total_blocked_by, "
                "planned: (.title | startswith(\"[Plan] \")), "
                "labels: [.labels[].name], assignees: [.assignees[].login]}) | @json",
    ], root, env)
    if not raw:
        return {}
    rows = []
    for line in raw.splitlines():
        try:
            page = json.loads(line)
        except ValueError:
            return {}
        if not isinstance(page, list) or not all(valid_issue(row) for row in page):
            return {}
        rows.extend(page)
    return {"issues": [row["number"] for row in rows], "issue_details": rows,
            "external_only": [row["number"] for row in rows
                              if "external-only" in map(str.casefold, row["labels"])]}


def valid_issue(row: object) -> bool:
    return (isinstance(row, dict) and type(row.get("number")) is int and row["number"] > 0
            and isinstance(row.get("created_at"), str)
            and all(isinstance(row.get(key), list) and
                    all(isinstance(s, str) and s.strip() for s in row[key])
                    for key in ("labels", "assignees")))


def backlog_report(report: dict, now: datetime) -> dict | None:
    """Return a shortlist for live review only when inventory and PR coverage agree."""
    rows = report.get("issue_details")
    if (not isinstance(rows, list) or not all(valid_issue(row) for row in rows)
            or "issues" not in report or "external_only" not in report
            or pr_review(report)["status"] != "ok"):
        return None
    numbers = {row["number"] for row in rows}
    if len(numbers) != len(rows) or numbers != set(report["issues"]):
        return None
    # Older connector snapshots cannot prove that a task has no blockers.
    for row in rows:
        active = row.get("blocked_by")
        total = row.get("total_blocked_by")
        if (type(active) is not int or type(total) is not int or not 0 <= active <= total
                or type(row.get("comment_claim", False)) is not bool
                or type(row.get("planned")) is not bool):
            return None
    linked = set()
    for pr in report["pr_details"]:
        refs = pr.get("linked_issues")
        if not isinstance(refs, list) or any(type(n) is not int or n < 1 for n in refs):
            return None
        linked.update(refs)

    pools = {key: {"target": list(target), "open": 0, "available": []}
             for key, target in POOLS.items()}
    reserved, waiting, skipped, candidates = set(), [], [], []
    blocked, pending_review = [], []
    for row in rows:
        number = row["number"]
        labels = {s.casefold() for s in row["labels"]}
        if "external-only" in labels:
            reserved.add(number)
        if row["blocked_by"]:
            blocked.append(number)
        elif row["planned"]:
            pending_review.append(number)
        matches = labels.intersection(POOLS)
        if len(matches) != 1:
            skipped.append(number)
            continue
        pool = matches.pop()
        pools[pool]["open"] += 1
        if (row["blocked_by"] or row["planned"] or row["assignees"]
                or row.get("comment_claim") or labels & HOLD or number in linked):
            skipped.append(number)
            continue
        if pool == "open-pool":
            try:
                created = datetime.fromisoformat(row["created_at"].replace("Z", "+00:00"))
            except ValueError:
                return None
            if created.tzinfo is None or created > now:
                return None
            if now - created < timedelta(hours=24):
                waiting.append(number)
        pools[pool]["available"].append(number)
        if pool != "external-only" and number not in waiting:
            candidates.append(number)
    if reserved != set(report["external_only"]):
        return None
    for key, data in pools.items():
        data["shortfall"] = max(0, POOLS[key][0] - len(data["available"]))
        data["refill"] = POOLS[key][1] - len(data["available"]) if data["shortfall"] else 0
    return {"planning_needed": len(pending_review) < 5, "pools": pools, "external_priority": waiting, "skipped": skipped,
            "blocked": blocked, "pending_review": pending_review, "candidates": candidates}


def issue_selection(report: dict) -> dict:
    """Keep incomplete observations distinct from a confirmed empty queue."""
    reserved = report.get("external_only")
    count = None
    notice = None
    if reserved is not None:
        reserved = sorted(set(reserved))
        count = len(reserved)
    backlog = backlog_report(report, datetime.now(timezone.utc))
    if backlog is None:
        notice = "sync issue: inventory unknown. Check live issues and PRs before claiming or replenishing."
    else:
        alerts = []
        for key, pool in backlog["pools"].items():
            if pool["shortfall"]:
                minimum, target = pool["target"]
                alerts.append(f"{len(pool['available'])} available {key} tasks (below {minimum}). "
                              f"Verify live scope before proposing to replenish to {target}.")
        if backlog["planning_needed"]:
            alerts.append("Fewer than five unblocked plans. Review upcoming roadmap work.")
        if alerts:
            notice = "sync issue: " + " ".join(alerts)
    return {"external_only": reserved, "external_only_count": count,
            "internal_issues": backlog["candidates"] if backlog else None,
            "backlog": backlog, "issue_notice": notice}


def referenced_issues(title: str, body: str) -> list[int]:
    """Ignore incidental mentions, such as a list of search results in PR checks."""
    ref = r"(?:#|(?:https?://github\.com/)?MycelLayer/Mycel(?:/issues/|#))([1-9][0-9]{0,15})\b"
    intent = r"\b(?:clos(?:e[sd]?|ing)|fix(?:e[sd]|ing)?|resolv(?:e[sd]?|ing)|implements?|addresses|refs?|issue)\b"
    refs = re.findall(r"(?<![\w/])" + ref, title, re.I)
    group = ref + r"(?:(?:,\s*(?:and\s+)?|\s+and\s+)" + ref + r")*"
    for match in re.finditer(intent + r"\s*:?\s*" + group, body, re.I):
        refs.extend(re.findall(ref, match[0], re.I))
    return sorted({int(n) for n in refs})


def open_prs(root: Path, env: dict) -> dict:
    """Read every page, including drafts. Only pass typed metadata to the classifier."""
    raw = probe([
        "gh", "api", "--paginate", f"repos/{REPOSITORY}/pulls?state=open&per_page=100",
        "--jq", "map({number, author: .user.login, title, draft, body, created_at, head_sha: .head.sha}) | @json",
    ], root, env)
    if not raw:
        return {}
    rows = []
    for line in raw.splitlines():
        try:
            page = json.loads(line)
        except ValueError:
            return {}
        if not isinstance(page, list) or not all(valid_pr(row) for row in page):
            return {}
        for row in page:
            body = row.pop("body", None)
            if body is None or isinstance(body, str):
                row["linked_issues"] = referenced_issues(row["title"], body or "")
        rows.extend(page)
    return {"pull_requests": [row["number"] for row in rows], "pr_details": rows}


def valid_pr(row: object) -> bool:
    return (isinstance(row, dict) and type(row.get("number")) is int and row["number"] > 0
            and isinstance(row.get("author"), str) and bool(row["author"].strip())
            and isinstance(row.get("title"), str) and isinstance(row.get("draft"), bool))


def pr_review(report: dict) -> dict:
    """Triage by provenance. Unknown bots and ambiguous CI contributions stay visible."""
    rows = report.get("pr_details")
    unknown = {"status": "unknown", "external": None, "drafts": None, "excluded": None}
    if "pull_requests" not in report or not isinstance(rows, list) or not all(valid_pr(row) for row in rows):
        return unknown
    numbers = {row["number"] for row in rows}
    if len(numbers) != len(rows) or numbers != set(report["pull_requests"]):
        return unknown
    external, drafts, excluded = [], [], []
    for row in rows:
        author = row["author"].strip().casefold()
        number = row["number"]
        routine_ci = author == "github-actions[bot]" and re.match(
            r"^(?:(?:ci|chore|build)(?:\([^)]*\))?:\s*)?"
            r"(?:bump |(?:update|refresh|sync|regenerate) (?:dependencies|lockfiles?|generated |artifacts?|snapshots?))",
            row["title"].strip(), re.I,
        )
        if author in {"ctf2090", ACTOR.casefold(), "dependabot[bot]", "renovate[bot]"} or routine_ci:
            excluded.append(number)
        else:
            external.append(number)
            if row["draft"]:
                drafts.append(number)
    return {"status": "ok", "external": external, "drafts": drafts, "excluded": excluded}


def queue_status(report: dict, now: datetime) -> dict:
    """A ready queue is independent of Git history. Never count missing observations."""
    review = pr_review(report)
    unknown = {"status": "unknown", "reasons": []}
    if review["status"] != "ok":
        return unknown
    eligible = set(review["external"]) - set(review["drafts"])
    waits = {}
    for row in report["pr_details"]:
        if row["number"] not in eligible:
            continue
        if type(row.get("reviewed")) is not bool:
            return unknown
        if row["reviewed"]:
            continue
        try:
            ready = datetime.fromisoformat(row["ready_since"].replace("Z", "+00:00"))
            age = (now - ready).total_seconds()
        except (KeyError, ValueError, AttributeError, TypeError):
            return unknown
        if age < 0:
            return unknown
        waits[row["number"]] = age
    reasons = []
    if len(waits) >= 10:
        reasons.append("count")
    if max(waits.values(), default=0) > 43200:
        reasons.append("age")
    return {"status": "due" if reasons else "ok", "reasons": reasons,
            "count": len(waits), "oldest_seconds": max(waits.values(), default=None),
            "waiting": sorted(waits, key=waits.get, reverse=True)}


def read_review_queue(root: Path, report: dict | None) -> tuple[dict, dict]:
    if report is None:
        env = cli_environment()
        report = {}
        if shutil.which("gh") and github_login(root, env) == ACTOR:
            report = open_prs(root, env)
            review = pr_review(report)
            for row in report.get("pr_details", []):
                if row["draft"] or row["number"] not in (review["external"] or []):
                    continue
                number = row["number"]
                raw = probe(["gh", "api", "--paginate", "--slurp",
                             f"repos/{REPOSITORY}/issues/{number}/timeline?per_page=100"], root, env)
                try:
                    pages = json.loads(raw or "null")
                    if not isinstance(pages, list) or not pages or not all(isinstance(p, list) for p in pages):
                        continue
                    events = [event for page in pages for event in page]
                    times = [row["created_at"]] + [e["created_at"] for e in events
                                                   if e["event"] in ("ready_for_review", "reopened")]
                    row["ready_since"] = max(times)
                    row["reviewed"] = any(
                        e["event"] == "reviewed" and e["state"].upper() in ("APPROVED", "CHANGES_REQUESTED")
                        and e["commit_id"] == row["head_sha"]
                        and e["user"]["login"].casefold() in {"ctf2090", ACTOR.casefold()}
                        for e in events)
                except (ValueError, TypeError, KeyError, AttributeError):
                    continue
    return pr_review(report), queue_status(report, datetime.now(timezone.utc))


def review_open_prs(root: Path, connector: dict | None) -> dict:
    if connector is not None:
        return pr_review(connector)
    env = cli_environment()
    if shutil.which("gh") and github_login(root, env) == ACTOR:
        return pr_review(open_prs(root, env))
    return pr_review({})


def coordinated_selection(root: Path, connector: dict | None) -> dict:
    if connector is not None:
        report = connector
    else:
        env = cli_environment()
        report = {}
        if shutil.which("gh") and github_login(root, env) == ACTOR:
            report = {**open_issues(root, env), **open_prs(root, env)}
    return {**issue_selection(report), "pr_review": pr_review(report)}


def print_selection(result: dict) -> None:
    for key in ("external_only", "external_only_count", "internal_issues", "issue_notice", "pr_review", "backlog"):
        if result[key] is not None:
            print(f"{key}: {result[key]}")


def cli_report(root: Path, env: dict, task: str) -> dict:
    def query(*args: str) -> list | None:
        raw = probe(["gh", *args, "--repo", REPOSITORY, "--limit", "20"], root, env)
        try:
            rows = json.loads(raw or "null")
        except ValueError:
            return None
        if isinstance(rows, list) and all(isinstance(r, dict) for r in rows):
            return rows
        return None

    data = {**open_issues(root, env), **open_prs(root, env)}
    if task != "doc":
        data["runs"] = query("run", "list", "--branch", "main", "--workflow", "CI",
                             "--status", "completed", "--json", ",".join(LATEST_CI_GH_FIELDS))
    return data


def check_peers(root: Path) -> None:
    registry = root / ".agent-local/agents.json"
    if not registry.exists():
        return
    data = json.loads(registry.read_text(encoding="utf-8"))
    entries = data.get("agents") if isinstance(data, dict) else None
    if not isinstance(entries, list) or any(not isinstance(e, dict) for e in entries):
        raise ValueError("invalid local registry, inspect it before sharing this checkout")
    if any(e.get("status") == "active" for e in entries):
        raise ValueError("an active agent owns work here, inspect scopes and use --coordinated")


def discover(root: Path, task: str, *, offline: bool, connector: dict | None) -> dict:
    env = cli_environment()

    def git(*args: str) -> str | None:
        return probe(["git", "--no-optional-locks", *args], root, env)

    if git("rev-parse", "--is-inside-work-tree") != "true":
        raise ValueError("Git and a working checkout are required")
    status = git("status", "--short", "--branch")
    if status is None:
        raise ValueError("cannot inspect the working tree")
    head = git("rev-parse", "--verify", "HEAD")
    url = git("remote", "get-url", "--push", "--all", "origin") or ""
    method = transport(url) if len(url.splitlines()) <= 1 else "unsupported"
    tools = {t: bool(shutil.which(t)) for t in ("git", "cargo", "rustc", "rustup", "gh", "ssh",
                                                "rg", "cargo-nextest", "ast-grep")}
    report = {}
    network = "offline" if offline else "unknown"
    route = "patch"
    if connector is not None:
        report, network, route = connector, "host-reported", "connector"
    elif not offline and method in {"https", "ssh"}:
        login = github_login(root, env)
        if method == "ssh" and ssh_login(root, env) == ACTOR:
            route = "ssh"
        if login == ACTOR:
            if method == "https":
                route = "https"
            if tools["gh"]:
                report = cli_report(root, env, task)
        # Probe the actual SSH route when verified, otherwise read public main.
        target = f"https://github.com/{REPOSITORY}.git"
        if route == "ssh":
            env["GIT_SSH_COMMAND"] = " ".join(SSH)
            target = url
        result = git("ls-remote", "--exit-code", "--refs", target, "refs/heads/main")
        match = re.fullmatch(r"([0-9a-f]{40})\s+refs/heads/main", result or "")
        if match:
            report["head"] = match[1]
            network = "main-readable"
        else:
            network, route = "main-unavailable", "patch"
    main = report.get("head")
    return {
        "system": platform.system(), "python": platform.python_version(), "tools": tools,
        "storage": "persistence-not-assumed", "network": network, "remote_transport": method,
        "head": head, "main": main, "matches_main": head == main if main else None,
        "repo_status": status.splitlines(),
        "recent_commits": (git("log", "-3", "--oneline") or "").splitlines(),
        "branches": (git("branch", "--all", "--format=%(refname:short)") or "").splitlines(),
        **issue_selection(report),
        "pr_review": pr_review(report),
        "issues": report.get("issues"), "pull_requests": report.get("pull_requests"),
        "latest_completed_ci": ci_result(root, task, report),
        "publication": route, "required_actor": ACTOR,
    }


def portable_start(root: Path, args, report: dict | None = None) -> dict:
    if args.role in TASKS and args.task and args.role != args.task:
        raise ValueError("conflicting tasks")
    task = args.task or (args.role if args.role in TASKS else "coding")
    check_peers(root)
    if report is None and args.github_context:
        report = read_connector(args.github_context)
    result = discover(root, task, offline=args.offline, connector=report)
    return {
        "startup_mode": "solo", "agent_uid": "solo_" + uuid4().hex, "role": AGENT_ROLE,
        "model_id": args.model_id, "task": task, "scope": args.scope, **result,
    }


def print_portable(result: dict, concise: bool) -> None:
    for key in ("startup_mode", "agent_uid", "task", "scope", "head", "main",
                "publication", "network", "latest_completed_ci"):
        print(f"{key}: {result[key]}")
    print("\n".join(result["repo_status"]))
    print_selection(result)
    if result["matches_main"] is False:
        print("Review the divergence from main before editing.")
    if not concise:
        for key in ("system", "python", "tools", "storage", "remote_transport",
                    "recent_commits", "branches", "issues", "pull_requests"):
            print(f"{key}: {result[key]}")
    if result["issues"] is None or result["pull_requests"] is None:
        print("Open work is unknown. Check GitHub issues and draft PRs before choosing unassigned work.")
