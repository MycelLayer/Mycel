"""Refresh open PR branches from trusted main. A local invocation previews only."""
import json
import os
import re
import time
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener

REPO = "MycelLayer/Mycel"
ROOT = f"/repos/{REPO}"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def client(token):
    opener = build_opener(NoRedirect())

    def call(path, payload=None):
        headers = {"Accept": "application/vnd.github+json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        data = None
        if payload is not None:
            data = json.dumps(payload).encode()
            headers["Content-Type"] = "application/json"
        req = Request("https://api.github.com" + path, data=data, headers=headers,
                      method="GET" if data is None else "PUT")
        with opener.open(req, timeout=20) as response:
            if data is not None and response.status != 202:
                raise RuntimeError("Unexpected update response")
            return json.load(response)

    return call


def open_numbers(api):
    numbers = set()
    page = 1
    while True:
        batch = api(f"{ROOT}/pulls?state=open&base=main&sort=created&direction=asc&per_page=100&page={page}")
        numbers.update(int(pr["number"]) for pr in batch)
        if len(batch) < 100:
            return sorted(numbers)
        page += 1


def eligible(pr):
    if pr["state"] != "open" or pr.get("draft") is not False:
        return "closed or draft"
    if pr["base"]["ref"] != "main" or pr["base"]["repo"]["full_name"] != REPO:
        return "different target"
    head = pr["head"]
    if not head["repo"] or not re.fullmatch("[0-9a-f]{40}", head["sha"]):
        return "missing source"
    if head["repo"]["full_name"] != REPO:
        if not pr.get("maintainer_can_modify"):
            return "fork edits disabled"
    elif head["ref"] == "main":
        return "protected target"
    if pr.get("mergeable") is not True:
        return "conflict or unknown mergeability"
    return None


def refresh(api, number, base, apply, maintainer, pause=time.sleep):
    path = f"{ROOT}/pulls/{number}"
    pr = api(path)
    for delay in (2, 4):
        if pr.get("mergeable") is not None:
            break
        pause(delay)
        pr = api(path)
    reason = eligible(pr)
    if reason:
        return reason
    old = pr["head"]["sha"]
    diff = api(f"{ROOT}/compare/{base}...{old}?per_page=1")
    if not diff["ahead_by"]:
        return "no unique commits"
    if not diff["behind_by"]:
        return "current"
    if pr["head"]["repo"]["full_name"] != REPO and not maintainer:
        return "fork needs maintainer token"
    if not apply:
        return "would update"
    live = api(path)
    if (eligible(live) or live["head"]["sha"] != old or
            live["head"]["ref"] != pr["head"]["ref"] or
            live["head"]["repo"]["full_name"] != pr["head"]["repo"]["full_name"]):
        return "PR changed before update"
    if api(f"{ROOT}/git/ref/heads/main")["object"]["sha"] != base:
        return "main advanced"
    api(path + "/update-branch", {"expected_head_sha": old})
    for delay in (2, 4, 8):
        pause(delay)
        new = api(path)["head"]["sha"]
        if new == old or not re.fullmatch("[0-9a-f]{40}", new):
            continue
        if api(f"{ROOT}/compare/{base}...{new}?per_page=1")["behind_by"]:
            return "head changed, sync unconfirmed"
        runs = api(f"{ROOT}/actions/runs?event=pull_request&head_sha={new}&per_page=100")
        ci = next((run for run in runs["workflow_runs"] if run["name"] == "CI"), None)
        state = (ci["conclusion"] or ci["status"]) if ci else "not observed yet"
        return f"updated to {new[:10]}, CI: {state}"
    return "update accepted, new head not observed yet"


def main():
    trusted = (os.getenv("GITHUB_REPOSITORY") == REPO and
               os.getenv("GITHUB_REF") == "refs/heads/main" and
               os.getenv("GITHUB_EVENT_NAME") in {"push", "workflow_dispatch"})
    apply = trusted and os.getenv("APPLY") == "true"
    token = os.getenv("MAINTAINER_TOKEN") if trusted else None
    api = client(token or os.getenv("GH_TOKEN"))
    if token and api("/user")["login"] != "Mycel-agent":
        raise SystemExit("Unexpected maintainer account")
    base = api(f"{ROOT}/git/ref/heads/main")["object"]["sha"]
    if trusted and base != os.environ["GITHUB_SHA"]:
        print("Superseded by a newer main commit")
        return
    lines = [f"## Branch sync · {base[:10]} · {'apply' if apply else 'preview'}", ""]
    failed = False
    for number in open_numbers(api):
        try:
            result = refresh(api, number, base, apply, bool(token))
        except HTTPError as exc:
            if exc.code not in (403, 404, 409, 422) or exc.headers.get("X-RateLimit-Remaining") == "0":
                raise
            result = f"HTTP {exc.code}, check access or changed PR state"
            failed = True
        lines.append(f"- #{number} — {result}")
        print(lines[-1])
    if trusted:
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print("\n".join(lines), file=summary)
    if failed:
        raise SystemExit("One or more branches need attention")


if __name__ == "__main__":
    main()
