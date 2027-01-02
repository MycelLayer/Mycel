#!/usr/bin/env python3
"""Classify reviewed external issue claims. Read JSON on stdin; no GitHub writes."""
from __future__ import annotations

import json
import sys
from datetime import datetime

LEASE_SECONDS = 6 * 60 * 60
POOLS = {"external-only", "open-pool"}
PROJECT_ACCOUNTS = {"mycel-agent", "ctf2090"}


def instant(value):
    if not isinstance(value, str):
        raise ValueError("timestamp required")
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if stamp.tzinfo is None or stamp.utcoffset() is None:
        raise ValueError("timestamp must include a UTC offset")
    return stamp


def classify(row, now):
    result = {"number": row["number"], "status": "unknown", "assignment_candidate": False}

    def finish(status, reason):
        return {**result, "status": status, "reason": reason}

    if row.get("state") == "closed" or row.get("pool") == "internal-only":
        return finish("ineligible", "not an open outside-facing task")
    if row.get("state") != "open" or row.get("pool") not in POOLS:
        return finish("unknown", "unknown task eligibility")
    if row.get("external") is False or (isinstance(row.get("claimant"), str) and row["claimant"].lower() in PROJECT_ACCOUNTS):
        return finish("ineligible", "internal claim")
    if row.get("history_checked") is not True or row.get("pr_links_checked") is not True or row.get("scope_checked") is not True:
        return finish("unknown", "incomplete claim, PR or scope evidence")
    if row.get("released") is True:
        return finish("ineligible", "claim epoch was released")
    if row.get("released") is not False:
        return finish("unknown", "current claim release status is not verified")
    if row.get("external") is not True:
        return finish("unknown", "claimant not verified as outside contributor")
    if any(type(row.get(k)) is not bool for k in ("blocked", "hold", "conflict", "overlap")):
        return finish("unknown", "missing blockers or ownership observations")
    if any(row[k] for k in ("blocked", "hold", "conflict", "overlap")):
        return finish("protected", "blocker, hold, conflict or overlapping active work")
    prs = row.get("linked_open_prs")
    if not isinstance(prs, list) or any(type(n) is not int or n < 1 for n in prs):
        return finish("unknown", "missing or invalid linked PR observations")
    claimant = row.get("claimant")
    ref = row.get("claim_ref")
    assignees = row.get("assignees")
    if not isinstance(claimant, str) or not claimant.strip() or not isinstance(ref, str) or not ref.strip():
        return finish("unknown", "missing current claim identity or timeline reference")
    if not isinstance(assignees, list) or any(not isinstance(a, str) or not a.strip() for a in assignees):
        return finish("unknown", "missing or invalid assignee observations")
    if any(a.lower() != claimant.lower() for a in assignees) or len(assignees) > 1:
        return finish("protected", "conflicting assignment")
    if row.get("claim_kind") not in ("comment", "assignment") or (row["claim_kind"] == "assignment" and not assignees):
        return finish("unknown", "current claim kind and assignment do not match")
    try:
        start = instant(row.get("claimed_at"))
        if start > now:
            raise ValueError("future claim")
        comments, pr_progress = row.get("comments"), row.get("pr_progress")
        if not isinstance(comments, list) or not isinstance(pr_progress, list):
            raise ValueError("missing comment or PR activity history")
        progress = comments + pr_progress
        latest = start
        for comment in progress:
            if not isinstance(comment, dict) or not isinstance(comment.get("author"), str) or type(comment.get("substantive")) is not bool:
                raise ValueError("invalid reviewed comment")
            at = instant(comment.get("at"))
            if at > now:
                raise ValueError("future comment")
            if comment["author"].lower() == claimant.lower() and comment["substantive"] and at >= start:
                latest = max(latest, at)
    except (TypeError, ValueError, OverflowError):
        return finish("unknown", "incomplete or invalid claim/activity timestamps")
    seconds = (now - latest).total_seconds()
    result.update(claimant=claimant, claim_ref=ref, claimed_at=row["claimed_at"],
                  last_activity=latest.isoformat(), inactive_seconds=seconds,
                  assigned=bool(assignees))
    comment_only = row["claim_kind"] == "comment" and not assignees
    if prs:
        # A linked open PR always protects the claim from the expiry path.
        # Assignment needs stronger positive evidence of the claimant's PR ownership.
        owned = row.get("claimant_owned_open_prs")
        if (comment_only and isinstance(owned, list)
                and all(type(n) is int and n > 0 for n in owned)
                and set(owned) == set(prs)):
            result["assignment_candidate"] = True
        return finish("protected", "linked open PR (including draft)")
    if seconds >= LEASE_SECONDS:
        return finish("candidate", "six-hour claim lease expired; recheck before release")
    result["assignment_candidate"] = comment_only
    return finish("active", "within six-hour claim lease")


def report(data):
    now = instant(data["as_of"])
    rows = data["claims"]
    if not isinstance(rows, list):
        raise ValueError("claims must be an array")
    numbers = [row["number"] for row in rows]
    if any(type(n) is not int or n < 1 for n in numbers) or len(numbers) != len(set(numbers)):
        raise ValueError("invalid or duplicate issue number")
    outcomes = [classify(row, now) for row in rows]
    return {"as_of": data["as_of"], "lease_seconds": LEASE_SECONDS,
            "candidate_ids": [r["number"] for r in outcomes if r["status"] == "candidate"],
            "assignment_candidate_ids": [r["number"] for r in outcomes if r["assignment_candidate"]],
            "claims": outcomes}


if __name__ == "__main__":
    try:
        print(json.dumps(report(json.load(sys.stdin)), indent=2))
    except (KeyError, TypeError, ValueError, OverflowError) as exc:
        print(f"invalid claim lease snapshot: {exc}", file=sys.stderr)
        raise SystemExit(1)
