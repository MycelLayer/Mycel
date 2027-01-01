"""Read-only GitHub Actions usage summary for the previous complete UTC week."""
from collections import defaultdict
from datetime import datetime, timedelta, timezone
import json
import os
import re
import subprocess


def week(today):
    end = today - timedelta(days=today.weekday())
    return end - timedelta(days=7), end


def request(path):
    repo = os.environ["GITHUB_REPOSITORY"]
    return json.loads(subprocess.check_output(
        ["gh", "api", f"repos/{repo}/actions/{path}"], timeout=45))


def pages(path, key, fetch):
    seen = set()
    page = 1
    while True:
        data = fetch(f"{path}&per_page=100&page={page}")
        items = data[key]
        count = len(seen)
        for item in items:
            if item["id"] not in seen:
                seen.add(item["id"])
                yield item
        if len(seen) >= data["total_count"]:
            return
        if len(seen) == count:
            raise ValueError("Incomplete pagination")
        page += 1


def runs(start, end, fetch):
    # The filtered workflow runs endpoint returns at most 1,000 results per query.
    while start < end:
        yield from pages(f"runs?created={start}", "workflow_runs", fetch)
        start += timedelta(days=1)


def seconds(job):
    if job["conclusion"] == "skipped":
        return 0
    if not job.get("started_at") or not job.get("completed_at"):
        return None
    elapsed = datetime.fromisoformat(job["completed_at"]) - datetime.fromisoformat(job["started_at"])
    return int(elapsed.total_seconds()) if elapsed.total_seconds() >= 0 else None


def summarize(start, end, fetch=request):
    rows = defaultdict(lambda: defaultdict(int))
    seen = set()
    errors = (subprocess.SubprocessError, ValueError, KeyError, OSError, TypeError)
    incomplete = False
    try:
        for run in runs(start, end, fetch):
            if run["id"] in seen:
                continue
            seen.add(run["id"])
            path = run["path"].split("@")[0]
            key = "Managed Code Quality" if path == "dynamic/github-code-quality/codeql" else path
            row = rows[key]
            row["runs"] += 1
            result = run["conclusion"]
            if result in {"failure", "timed_out", "startup_failure", "success"}:
                row["decided"] += 1
                row["failed"] += int(result != "success")
            else:
                row["other"] += 1
            row["retries"] += run["run_attempt"] - 1
            if run["status"] != "completed":
                incomplete = True
            try:
                for job in pages(f"runs/{run['id']}/jobs?filter=all", "jobs", fetch):
                    duration = seconds(job)
                    if duration is None:
                        row["missing"] += 1
                        incomplete = True
                    else:
                        row["seconds"] += duration
            except errors:
                row["missing"] += 1
                incomplete = True
                # Stop on inaccessible job data instead of exhausting the API budget.
                break
    except errors:
        incomplete = True
    return rows, incomplete


def render(start, end, rows, incomplete):
    print(f"## CI usage · {start} through {end - timedelta(days=1)} UTC\n")
    if incomplete:
        print("**Partial results.** Some runs or job durations are unavailable. Totals may be low.\n")
    print("Includes retries in job time. Failure rates use the latest decisive outcome per run.\n")
    print("| Workflow | Runs | Retries | Failed / decided | Other | Job seconds | Missing records |")
    print("| --- | ---: | ---: | ---: | ---: | ---: | ---: |")
    for key, row in sorted(rows.items(), key=lambda item: -item[1]["seconds"]):
        name = re.sub(r"[^A-Za-z0-9 ./_-]", "_", key)
        total, failures = row["decided"], row["failed"]
        rate = f"{failures}/{total} ({failures/total:.1%})" if total else "—"
        print(f"| {name} | {row['runs']} | {row['retries']} | {rate} | {row['other']} "
              f"| {row['seconds']} | {row['missing']} |")
    print(f"\nTotal observed job seconds: {sum(row['seconds'] for row in rows.values())}.")


if __name__ == "__main__":
    first, limit = week(datetime.now(timezone.utc).date())
    summary, partial = summarize(first, limit)
    render(first, limit, summary, partial)
    if partial:
        raise SystemExit("Incomplete usage report. Check API availability and rerun.")
