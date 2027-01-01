"""Read a reviewed backlog snapshot from JSON on stdin. No network or writes."""
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime
from statistics import median


def instant(value):
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if stamp.tzinfo is None:
        raise ValueError("include a UTC offset")
    return stamp


def summarize(data):
    cutoff = instant(data["as_of"])
    counts = Counter()
    for pr in data["external_merges"]:
        if pr["author"]:
            counts[pr["author"].lower()] += 1
        else:
            raise ValueError("missing PR author")
    total = sum(counts.values())
    leaders = sorted(k for k in counts if counts[k] == max(counts.values()))
    leader = leaders[0] if len(leaders) == 1 else None
    groups = defaultdict(list)
    for row in data["issues"]:
        groups[row["pool"] + "/" + row["kind"]].append(row)
    return {
        "as_of": data["as_of"], "external_merges": total,
        "authors": len(counts), "leaders": leaders,
        "top_share": max(counts.values()) / total if total else None,
        "merges_without_leader": total - counts[leader] if leader else None,
        "by_pool_and_kind": {key: metrics(rows, cutoff, leader)
                             for key, rows in sorted(groups.items())},
    }


def metrics(rows, cutoff, leader):
    inventory = Counter()
    aging = Counter()
    older = []
    waits = []
    cohort = []
    for row in rows:
        start = instant(row["ready"])
        end = instant(row["claim"]) if row.get("claim") else None
        if start > cutoff or (end and not start <= end <= cutoff):
            raise ValueError("invalid observation interval")
        state = row["state"]
        if state not in ("free", "held", "blocked", "unknown", "closed"):
            raise ValueError("invalid inventory state")
        if state != "closed":
            inventory[state] += 1
        if state == "free":
            hours = (cutoff - start).total_seconds() / 3600
            age = next((b for b in (12, 24, 48, 72) if hours < b), None)
            aging[{12: "0-12h", 24: "12-24h", 48: "24-48h", 72: "48-72h", None: "72h+"}[age]] += 1
            if hours >= 24:
                older.append(row["number"])
        if row.get("cohort"):
            cohort.append(row)
            if end:
                waits.append((end - start).total_seconds() / 60)
    claimed = [r for r in cohort if r.get("claim")]
    complete = all(r.get("history_checked") for r in cohort)
    known = complete and all(r.get("author") for r in claimed)
    return {
        "open": dict(inventory), "free_age_bands": dict(aging),
        "free_at_least_24h": sorted(older), "cohort": len(cohort),
        "observed_claims": len(claimed),
        "claim_rate": len(claimed) / len(cohort) if cohort and complete else None,
        "median_observed_minutes": round(median(waits), 1) if waits else None,
        "completed": sum(r["completed"] for r in cohort)
        if all(isinstance(r.get("completed"), bool) for r in cohort) else None,
        "claims_by_other_authors": sum(r["author"].lower() != leader for r in claimed)
        if leader and known else None,
    }


def report(data):
    for key in ("issues", "external_merges"):
        ids = [row["number"] for row in data[key]]
        if len(ids) != len(set(ids)):
            raise ValueError("duplicate " + key)
    return summarize(data)


if __name__ == "__main__":
    print(json.dumps(report(json.load(sys.stdin)), indent=2))
