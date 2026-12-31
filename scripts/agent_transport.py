"""Identity and transport checks shared by portable startup and publication."""

from __future__ import annotations

import base64
import http.client
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

if __package__:
    from .gh_cli_env import preferred_gh_env
else:
    from gh_cli_env import preferred_gh_env

ACTOR = "Mycel-agent"
REPOSITORY = "MycelLayer/Mycel"
SSH = ["ssh", "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes"]


def read_connector(path: str) -> dict:
    """Read a host's *observations*. No local credential or write permission is created."""
    raw = sys.stdin.read() if path == "-" else Path(path).read_text(encoding="utf-8")
    data = json.loads(raw)
    if not isinstance(data, dict) or data.get("repository") != REPOSITORY or data.get("login") != ACTOR:
        raise ValueError(f"expected a connector report for {ACTOR} on {REPOSITORY}")
    if not isinstance(data.get("head"), str) or not re.fullmatch("[0-9a-f]{40}", data["head"]):
        raise ValueError("connector report needs the full main commit SHA")
    for key in ("issues", "pull_requests", "external_only"):
        if key in data and (not isinstance(data[key], list)
                            or any(type(n) is not int or n < 1 for n in data[key])):
            raise ValueError(f"{key} must contain positive GitHub numbers")
    runs = data.get("runs")
    if runs is not None:
        if not isinstance(runs, list) or any(not isinstance(r, dict) for r in runs):
            raise ValueError("runs must be a list of GitHub CI results")
        for run in runs:
            if run.get("status") == "completed" and (
                not isinstance(run.get("headSha"), str) or not re.fullmatch("[0-9a-f]{40}", run["headSha"])
                or not isinstance(run.get("conclusion"), str) or not run["conclusion"]
            ):
                raise ValueError("a completed CI run requires headSha and conclusion")
    return data


def transport(url: str) -> str:
    target = url.removesuffix(".git").casefold()
    repo = REPOSITORY.casefold()
    if target == f"https://github.com/{repo}":
        return "https"
    if target in {f"git@github.com:{repo}", f"ssh://git@github.com/{repo}"}:
        return "ssh"
    # Permit a local bare repository for offline Git tests, never as a GitHub identity.
    path = Path(url)
    if path.is_absolute() and (path / "HEAD").is_file() and (path / "objects").is_dir():
        return "local"
    return "unsupported" if url else "none"


def cli_environment() -> dict[str, str]:
    env = preferred_gh_env()
    # A Codespaces/user token is never promoted to the agent identity.
    env.pop("GITHUB_TOKEN", None)
    env.update(GH_HOST="github.com", GH_PROMPT_DISABLED="1", GIT_TERMINAL_PROMPT="0")
    return env


def probe(command: list[str], root: Path, env: dict[str, str]) -> str | None:
    """Use bounded, noninteractive diagnostics. Do not relay raw tool errors."""
    try:
        proc = subprocess.run(command, cwd=root, env=env, capture_output=True,
                              stdin=subprocess.DEVNULL, text=True, timeout=12)
    except (OSError, subprocess.TimeoutExpired, UnicodeError):
        return None
    return proc.stdout.strip() if proc.returncode == 0 else None


def github_login(root: Path, env: dict[str, str]) -> str | None:
    if shutil.which("gh", path=env.get("PATH")):
        return probe(["gh", "api", "--hostname", "github.com", "user", "--jq", ".login"], root, env)
    # Native Git HTTPS also works in a shell without the GitHub CLI.
    token = env.get("GH_TOKEN")
    if not token:
        return None
    conn = http.client.HTTPSConnection("api.github.com", timeout=12)
    try:
        conn.request("GET", "/user", headers={
            "Authorization": f"Bearer {token}", "User-Agent": "Mycel-agent-workflow",
        })
        response = conn.getresponse()
        payload = json.loads(response.read()) if response.status == 200 else {}
        return payload.get("login") if isinstance(payload, dict) else None
    except (OSError, http.client.HTTPException, ValueError):
        return None
    finally:
        conn.close()


def ssh_login(root: Path, env: dict[str, str]) -> str | None:
    # GitHub returns exit 1 after successful authentication without an interactive shell.
    try:
        proc = subprocess.run([*SSH, "-T", "git@github.com"], cwd=root, env=env,
                              stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=12)
    except (OSError, subprocess.TimeoutExpired, UnicodeError):
        return None
    match = re.search(r"^Hi ([\w-]+)! You've successfully authenticated,", proc.stderr + proc.stdout, re.M)
    return match[1] if proc.returncode == 1 and match else None


def publish_environment(root: Path, method: str) -> dict[str, str]:
    env = cli_environment()
    env.pop("GIT_CONFIG_PARAMETERS", None)
    if method == "local":
        return env
    if method not in {"https", "ssh"}:
        raise SystemExit(f"Expected a single GitHub remote for {REPOSITORY}")
    login = ssh_login(root, env) if method == "ssh" else github_login(root, env)
    if login != ACTOR:
        raise SystemExit(f"Cannot verify {ACTOR} for {method}. Use a verified connector or export a patch.")
    if method == "ssh":
        env["GIT_SSH_COMMAND"] = " ".join(SSH)
        return env

    # Bind Git to the verified credential, ignoring ambient helpers and HTTP headers.
    # Keep credentials out of command arguments, .git/config and output.
    config = [("credential.helper", ""), ("http.extraHeader", ""),
              ("http.https://github.com/.extraHeader", ""), ("http.followRedirects", "false")]
    if env.get("GH_TOKEN"):
        raw = ("x-access-token:" + env["GH_TOKEN"]).encode()
        header = "Authorization: Basic " + base64.b64encode(raw).decode("ascii")
        config.append(("http.https://github.com/.extraHeader", header))
    else:
        config.append(("credential.https://github.com.helper", "!gh auth git-credential"))
    env["GIT_CONFIG_COUNT"] = str(len(config))
    for i, (key, value) in enumerate(config):
        env[f"GIT_CONFIG_KEY_{i}"] = key
        env[f"GIT_CONFIG_VALUE_{i}"] = value
    return env
