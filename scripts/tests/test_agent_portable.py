"""Exercise a fresh checkout without a registry, login, session database or full toolchain."""

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

from scripts import agent_environment as environment
from scripts import agent_transport as transport
from scripts.agent_tasks import internal_handoff


ROOT = Path(__file__).resolve().parents[2]


class ColdStartTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.tmp = Path(tmp.name)
        self.root = self.tmp / "fresh"
        seed = self.tmp / "seed"
        seed.mkdir()
        self.env = {**os.environ, "HOME": str(self.tmp), "GIT_CONFIG_NOSYSTEM": "1",
                    "GIT_CONFIG_GLOBAL": os.devnull, "PYTHONDONTWRITEBYTECODE": "1"}
        for var in ("GH_TOKEN", "GH_TOKEN_AGENT", "GITHUB_TOKEN", "CODEX_THREAD_ID", "CODEX_HOME"):
            self.env.pop(var, None)
        shutil.copytree(ROOT / "scripts", seed / "scripts", ignore=shutil.ignore_patterns("__pycache__", "tests"))
        (seed / "note.md").write_text("first\n")
        (seed / "old.txt").write_text("remove\n")
        for args in (["init", "-b", "main"], ["add", "."],
                     ["-c", "user.name=test", "-c", "user.email=t@example.org", "commit", "-m", "base"],
                     ["clone", "--quiet", str(seed), str(self.root)]):
            subprocess.run(["git", *args], cwd=seed, env=self.env, check=True, capture_output=True)
        self.git("config", "user.name", "test")
        self.git("config", "user.email", "test@example.org")
        self.base = self.git("rev-parse", "HEAD")
        self.report = {"repository": "MycelLayer/Mycel", "login": "Mycel-agent", "head": self.base,
                       "issues": [12], "pull_requests": [99]}

    def git(self, *args):
        return subprocess.run(["git", *args], cwd=self.root, env=self.env, capture_output=True,
                              text=True, check=True).stdout.strip()

    def script(self, name, *args, report=None, error=False):
        proc = subprocess.run([sys.executable, f"scripts/{name}.py", *args], cwd=self.root,
                              env=self.env, input=json.dumps(report) if report else None,
                              text=True, capture_output=True)
        if error:
            self.assertNotEqual(0, proc.returncode, proc.stdout)
            return proc.stderr
        self.assertEqual(0, proc.returncode, proc.stderr)
        return proc.stdout

    def start(self, *args, **kwargs):
        return json.loads(self.script("agent_bootstrap", "--model-id", "test", "--json", *args, **kwargs))

    def commit(self):
        uid = self.start("--offline")["agent_uid"]
        (self.root / "note.md").write_text("second\n")
        (self.root / "new file.bin").write_bytes(b"\0\xff")
        (self.root / "old.txt").unlink()
        self.script("agent_safe_commit", "--name", "test", "--email", "test@example.org", "--agent-id", uid,
                    "--model-id", "test", "-m", "portable change", "--", "note.md", "new file.bin", "old.txt")
        return uid

    def test_no_local_state_or_host_toolchain_needed(self):
        only_git = self.tmp / "bin"
        only_git.mkdir()
        (only_git / "git").symlink_to(shutil.which("git"))
        self.env["PATH"] = str(only_git)
        result = self.start("--offline", "--task", "doc")
        self.assertFalse(result["tools"]["gh"])
        self.assertFalse(result["tools"]["cargo"])
        self.assertEqual(result["head"], self.base)
        self.assertEqual(result["publication"], "patch")
        self.assertIsNone(result["latest_completed_ci"])
        self.assertNotEqual(result["agent_uid"], self.start("--offline")["agent_uid"])
        self.assertFalse((self.root / ".agent-local").exists())
        self.assertEqual("", self.git("status", "--porcelain"))

    def test_connector_reports_work_and_does_not_reuse_a_green_run_for_another_commit(self):
        run = {"status": "completed", "workflowName": "CI", "headSha": "f" * 40, "conclusion": "success"}
        data = self.start("--github-context", "-", report={**self.report, "runs": [run]})
        self.assertEqual("connector", data["publication"])
        self.assertEqual([12], data["issues"])
        self.assertEqual([99], data["pull_requests"])
        self.assertEqual("missing", data["latest_completed_ci"]["status"])
        run.update(headSha=self.base, conclusion="failure")
        data = self.start("--github-context", "-", report={**self.report, "runs": [run]})
        self.assertEqual("failure", data["latest_completed_ci"]["conclusion"])
        unavailable = self.start("--github-context", "-", report=self.report)
        self.assertEqual("unavailable", unavailable["latest_completed_ci"]["status"])
        self.assertIsNone(self.start("--github-context", "-", "--task", "doc",
                                     report=self.report)["latest_completed_ci"])
        self.assertFalse((self.root / ".agent-local").exists())

    def test_pr_review_keeps_independent_agents_and_drafts(self):
        examples = [
            ("ctf2090", "work"), ("mycel-Agent", "docs"), ("dependabot[bot]", "ci: bump npm"),
            ("renovate[bot]", "update lockfile"), ("github-actions[bot]", "chore: update dependencies"),
            ("outside[bot]", "Fix #83"), ("reader", "Improve CI"), ("github-actions[bot]", "Fix replay"),
        ]
        rows = [{"number": n, "author": author, "title": title, "draft": n == 6}
                for n, (author, title) in enumerate(examples, 1)]
        report = {**self.report, "pull_requests": list(range(1, 9)), "pr_details": rows}
        result = self.start("--github-context", "-", report=report)
        self.assertEqual({"status": "ok", "external": [6, 7, 8], "drafts": [6],
                          "excluded": [1, 2, 3, 4, 5]}, result["pr_review"])
        for details in ([], rows[:-1], rows + [rows[0]], [{**rows[0], "author": None}] + rows[1:]):
            self.assertEqual("unknown", environment.pr_review({**report, "pr_details": details})["status"])
        self.assertIsNone(environment.pr_review(self.report)["external"])
        self.assertEqual([], environment.pr_review({"pull_requests": [], "pr_details": []})["external"])

    def test_pr_linkage_ignores_search_results_and_foreign_references(self):
        body = ("Closes #89\nValidation: matched #90, #87, #77.\n"
                "Fixes MycelLayer/Mycel#18, #19 and #20. Refs: https://github.com/MycelLayer/Mycel/issues/21\n"
                "Resolves other/repo#23")
        self.assertEqual([18, 19, 20, 21, 42, 89], environment.referenced_issues("Draft #42", body))

    def test_pr_pages_are_complete_or_unknown(self):
        rows = [{"number": n, "author": "dependabot[bot]", "title": "bump", "draft": False}
                for n in range(1, 22)]
        pages = json.dumps(rows) + "\n" + json.dumps([{**rows[0], "number": 22, "author": "dev[bot]"}])
        with patch.object(environment, "probe", return_value=pages) as probe:
            result = environment.pr_review(environment.open_prs(self.root, {}))
        self.assertIn("--paginate", probe.call_args.args[0])
        self.assertEqual([22], result["external"])
        for raw in (None, "", pages + "\ninvalid", "[{}]"):
            with patch.object(environment, "probe", return_value=raw):
                self.assertEqual({}, environment.open_prs(self.root, {}))

    def test_external_only_is_not_an_internal_candidate(self):
        report = {**self.report, "issues": [83, 77, 84], "external_only": [83, 84, 3]}
        result = self.start("--github-context", "-", report=report)
        self.assertIsNone(result["internal_issues"])
        self.assertEqual([3, 83, 84], result["external_only"])
        self.assertEqual(3, result["external_only_count"])
        self.assertIn("unknown", result["issue_notice"])
        report["external_only"] = [83, 84, 83]
        text = self.script("agent_bootstrap", "--model-id", "test", "--concise",
                           "--github-context", "-", report=report)
        self.assertIn("external_only_count: 2", text)
        self.assertNotIn("internal_issues:", text)
        self.assertIn("sync issue", text)

    def test_unknown_inventory_is_not_empty(self):
        for result in (self.start("--offline"), self.start("--github-context", "-", report=self.report)):
            self.assertIsNone(result["external_only_count"])
            self.assertIsNone(result["internal_issues"])
            self.assertIn("unknown", result["issue_notice"])
        result = self.start("--github-context", "-", report={**self.report, "external_only": []})
        self.assertEqual(0, result["external_only_count"])
        self.assertIsNone(result["internal_issues"])
        self.assertIn("sync issue", result["issue_notice"])

    def test_cli_inventory_includes_older_pages_and_rejects_partial_results(self):
        recent = [self.issue(n, "internal-only") for n in range(30, 10, -1)]
        recent[0]["labels"] = ["external-only"]
        pages = json.dumps(recent) + "\n" + json.dumps([self.issue(4, "External-Only"), self.issue(3, "open-pool")])
        with patch.object(environment, "probe", return_value=pages) as probe:
            report = environment.open_issues(self.root, {})
        self.assertIn("--paginate", probe.call_args.args[0])
        pr = {"number": 31, "author": "dev", "title": "fix", "draft": True, "body": "Closes #29"}
        with patch.object(environment, "probe", return_value=json.dumps([pr])):
            report.update(environment.open_prs(self.root, {}))
        result = environment.issue_selection(report)
        self.assertEqual([4, 30], result["external_only"])
        self.assertEqual([*range(28, 10, -1), 3], result["internal_issues"])
        for raw in (None, "", pages + "\ninvalid", "[[12,null]]", "[[false,[]]]"):
            with patch.object(environment, "probe", return_value=raw):
                self.assertEqual({}, environment.open_issues(self.root, {}))

    @staticmethod
    def issue(number, *labels):
        return {"number": number, "created_at": "2020-01-01T00:00:00Z",
                "labels": list(labels), "assignees": [], "blocked_by": 0,
                "total_blocked_by": 0, "planned": False}

    def test_external_notice_counts_available_tasks_and_requires_complete_data(self):
        ids = list(range(1, 11))
        rows = [self.issue(n, "external-only") for n in ids]
        rows[0]["assignees"] = ["contributor"]
        draft = {"number": 18, "author": "dev", "title": "docs", "draft": True, "linked_issues": [2]}
        report = {"issues": ids, "issue_details": rows, "external_only": ids,
                  "pull_requests": [18], "pr_details": [draft]}
        initial = environment.issue_selection(report)
        self.assertNotIn("available external-only", initial["issue_notice"])
        self.assertEqual(0, initial["backlog"]["pools"]["external-only"]["refill"])
        self.assertTrue(initial["backlog"]["planning_needed"])
        rows[2]["labels"].append("blocked")
        result = environment.issue_selection(report)
        self.assertEqual(10, result["external_only_count"])
        self.assertIn("7 available", result["issue_notice"])
        self.assertIn("replenish to 15", result["issue_notice"])
        for partial in ({"pr_details": []}, {"issue_details": rows[:-1]}, {"issue_details": rows + rows}):
            notice = environment.issue_selection({**report, **partial})["issue_notice"]
            self.assertIn("unknown", notice)
            self.assertNotIn("replenish to", notice)

    def test_dependencies_require_clearance_and_explicit_promotion(self):
        rows = [self.issue(1, "internal-only"), self.issue(2, "external-only"),
                self.issue(3, "open-pool"), self.issue(4), self.issue(5)]
        for row in rows:
            row.update(blocked_by=1, total_blocked_by=2)
        rows[3]["planned"] = True
        rows[4].update(planned=True, blocked_by=0, total_blocked_by=0)
        report = {"issues": [1, 2, 3, 4, 5], "issue_details": rows, "external_only": [2],
                  "pull_requests": [], "pr_details": []}
        result = environment.issue_selection(report)
        self.assertEqual([2], result["external_only"])
        self.assertEqual([], result["internal_issues"])
        self.assertEqual([1, 2, 3, 4], result["backlog"]["blocked"])
        self.assertEqual([5], result["backlog"]["pending_review"])
        for pool in result["backlog"]["pools"].values():
            self.assertEqual(1, pool["open"])
            self.assertEqual([], pool["available"])
        rows[0].update(blocked_by=0, planned=True)
        self.assertEqual([], environment.issue_selection(report)["internal_issues"])
        rows[0]["planned"] = False
        self.assertEqual([1], environment.issue_selection(report)["internal_issues"])
        for invalid in ({"blocked_by": False}, {"blocked_by": -1}, {"blocked_by": 3},
                        {"total_blocked_by": None}, {"planned": "false"}):
            bad = [{**rows[0], **invalid}, *rows[1:]]
            self.assertIsNone(environment.issue_selection({**report, "issue_details": bad})["backlog"])
        del rows[0]["blocked_by"]
        self.assertIsNone(environment.issue_selection(report)["internal_issues"])

    def test_pool_ownership_claims_and_priority_window(self):
        rows = [self.issue(1, "internal-only"), self.issue(2, "open-pool"),
                self.issue(3, "external-only"), self.issue(4, "open-pool", "blocked-by-spec"),
                self.issue(5, "open-pool", "internal-only"), self.issue(6, "periodic-review"),
                self.issue(7, "internal-only"), self.issue(8, "open-pool")]
        rows[6]["assignees"] = ["Mycel-agent"]
        rows[7]["created_at"] = "2020-01-01T08:00:01+08:00"
        now = datetime(2020, 1, 2, tzinfo=timezone.utc)
        report = {"issues": list(range(1, 9)), "issue_details": rows, "external_only": [3],
                  "pull_requests": [], "pr_details": []}
        result = environment.backlog_report(report, now)
        self.assertEqual([1, 2], result["candidates"])
        self.assertEqual([8], result["external_priority"])
        self.assertEqual([4, 5, 6, 7], result["skipped"])
        self.assertEqual(8, result["pools"]["open-pool"]["shortfall"])
        self.assertEqual(18, result["pools"]["open-pool"]["refill"])
        self.assertEqual(4, result["pools"]["internal-only"]["refill"])
        rows[1]["comment_claim"] = True
        self.assertNotIn(2, environment.backlog_report(report, now)["candidates"])
        rows[1]["comment_claim"] = "unknown"
        self.assertIsNone(environment.backlog_report(report, now))
        del rows[1]["comment_claim"]
        for bad in ({"external_only": []}, {"issues": [1]}, {"pr_details": None},
                    {"issue_details": rows + rows}, {"pull_requests": [20]}):
            self.assertIsNone(environment.backlog_report({**report, **bad}, now))
        rows[7]["created_at"] = "invalid"
        self.assertIsNone(environment.backlog_report(report, now))

    def test_filter_handoff_without_changing_the_mailbox(self):
        steps = ["take #83", "take #830", "review the roadmap"]
        source = {"next_steps": steps, "next_steps_localized": {"zh-TW": ["接手 #83", "檢查規劃"]}}
        result = internal_handoff(source, [830])
        self.assertEqual(steps[1:], result["next_steps"])
        self.assertEqual(["檢查規劃"], result["next_steps_localized"]["zh-TW"])
        self.assertEqual(steps[2:], internal_handoff(source, None)["next_steps"])
        self.assertIsNone(internal_handoff({"scope": "https://github.com/MycelLayer/Mycel/issues/83"}, [830]))
        self.assertIsNone(internal_handoff({"next_suggested_step": ["處理 #83的問題"]}, [830]))
        self.assertEqual(3, len(source["next_steps"]))

    def test_verified_login_cannot_establish_remote_state(self):
        self.git("remote", "set-url", "origin", "https://github.com/MycelLayer/Mycel.git")
        real_probe = transport.probe

        def local_probe(command, root, env):
            if "ls-remote" in command:
                return None
            return real_probe(command, root, env)

        with patch.object(environment, "probe", side_effect=local_probe), \
                patch.object(environment, "github_login", return_value="Mycel-agent"), \
                patch.object(environment, "cli_report", return_value={"runs": []}):
            result = environment.discover(self.root, "delivery", offline=False, connector=None)
        self.assertEqual("main-unavailable", result["network"])
        self.assertIsNone(result["matches_main"])
        self.assertEqual("patch", result["publication"])
        self.assertEqual("unavailable", result["latest_completed_ci"]["status"])

    def test_invalid_host_observations_cannot_imply_empty_or_passing_results(self):
        for bad in ({"issues": [True]}, {"pull_requests": "none"}, {"external_only": [0]},
                    {"runs": [{"status": "completed", "workflowName": "CI", "headSha": self.base}]}):
            self.script("agent_bootstrap", "--model-id", "test", "--github-context", "-",
                        report={**self.report, **bad}, error=True)
        self.assertFalse((self.root / ".agent-local").exists())

    def test_solo_start_detects_shared_workspace(self):
        registry = self.root / ".agent-local/agents.json"
        registry.parent.mkdir()
        data = '{"agents":[{"status":"active"}]}'
        registry.write_text(data)
        error = self.script("agent_bootstrap", "--offline", "--model-id", "test", error=True)
        self.assertIn("--coordinated", error)
        self.assertEqual(data, registry.read_text())

    def test_offline_patch_round_trips_without_any_old_session_files(self):
        uid = self.commit()
        tip = self.git("rev-parse", "HEAD")
        path = self.tmp / "portable.patch"
        args = ("agent_push", tip, "--agent-id", uid, "--patch", str(path))
        receipt = json.loads(self.script(*args))
        self.assertFalse(receipt["published"])
        self.assertEqual(self.base, receipt["base"])
        self.assertIn("cannot save patch", self.script(*args, error=True))
        self.assertFalse((self.root / ".agent-local").exists())
        self.git("checkout", "--detach", self.base)
        self.git("am", str(path))
        self.assertEqual(self.git("rev-parse", "HEAD^{tree}"), receipt["tree"])
        self.assertEqual(self.base, self.git("rev-parse", "origin/main"))

    def test_connector_candidate_must_have_same_parent_tree_message_and_owner(self):
        uid = self.commit()
        args = ("agent_push", "HEAD", "--agent-id", uid, "--connector", "-")
        plan = json.loads(self.script(*args, report=self.report))
        entries = {e["path"]: e for e in plan["entries"]}
        self.assertIsNone(entries["old.txt"]["sha"])
        self.assertEqual(self.git("rev-parse", "HEAD:new file.bin"), entries["new file.bin"]["sha"])
        self.assertEqual(self.base, plan["expected_sha"])
        for field, bad in (("login", "personal"), ("repository", "other/project"), ("head", "bad")):
            self.script(*args, report={**self.report, field: bad}, error=True)
        # A connector may re-author the exact change at a different time.
        self.env["GIT_AUTHOR_NAME"] = "Mycel-agent"
        candidate = self.git("commit-tree", plan["tree"], "-p", self.base, "-m", plan["message"])
        self.assertNotEqual(candidate, plan["tip"])
        check = json.loads(self.script(*args, "--verify-commit", candidate, report=self.report))
        self.assertEqual("verified", check["status"])
        self.assertFalse(check["published"])
        for tree, parent, message in (
            (plan["base_tree"], self.base, plan["message"]),
            (plan["tree"], plan["tip"], plan["message"]),
            (plan["tree"], self.base, plan["message"].replace(uid, "other")),
            (plan["tree"], self.base, "different " + plan["message"]),
        ):
            bad = self.git("commit-tree", tree, "-p", parent, "-m", message)
            self.script(*args, "--verify-commit", bad, report=self.report, error=True)
        self.assertEqual(self.base, self.git("rev-parse", "origin/main"))

    def test_unrelated_commits_and_guard_blocks_apply_to_both_transports(self):
        uid = self.commit()
        self.git("commit", "--allow-empty", "-m", "stranger\n\nAgent-Id: foreign")
        self.git("commit", "--allow-empty", "-m", f"another\n\nAgent-Id: {uid}")
        modes = (("--connector", "-"), ("--patch", str(self.tmp / "never.patch")))
        for mode in modes:
            msg = self.script("agent_push", "HEAD", *mode, report=self.report, error=True)
            self.assertIn("allowlist", msg)
        state = self.root / ".agent-local/runtime/agent-blocks.json"
        state.parent.mkdir(parents=True)
        state.write_text(json.dumps({"version": 1, "blocks": {uid: {"blocked": True, "reason": "manual"}}}))
        for mode in modes:
            msg = self.script("agent_push", "HEAD~2", *mode, report=self.report, error=True)
            self.assertIn("blocked", msg)
        self.assertFalse((self.tmp / "never.patch").exists())


class TransportTest(unittest.TestCase):
    def test_exact_repo_only(self):
        for url, method in (("https://github.com/MycelLayer/Mycel.git", "https"),
                            ("git@github.com:MycelLayer/Mycel.git", "ssh"),
                            ("ssh://git@github.com/MycelLayer/Mycel", "ssh"),
                            ("https://github.com/other/Mycel", "unsupported"),
                            ("https://example.org/MycelLayer/Mycel", "unsupported"),
                            ("https://personal@github.com/MycelLayer/Mycel.git", "unsupported")):
            self.assertEqual(method, transport.transport(url))

    def test_ssh_requires_the_expected_login(self):
        for login in ("personal", "Mycel-agent"):
            answer = subprocess.CompletedProcess([], 1, "", f"Hi {login}! You've successfully authenticated, but ...")
            with patch.object(transport.subprocess, "run", return_value=answer):
                if login == "personal":
                    with self.assertRaises(SystemExit):
                        transport.publish_environment(ROOT, "ssh")
                else:
                    self.assertIn("BatchMode=yes", transport.publish_environment(ROOT, "ssh")["GIT_SSH_COMMAND"])

    def test_native_https_uses_the_same_verified_agent_token_without_gh(self):
        with patch.dict(os.environ, {"GH_TOKEN": "agent", "GITHUB_TOKEN": "personal"}, clear=True), \
                patch.object(transport.shutil, "which", return_value=None), \
                patch.object(transport.http.client, "HTTPSConnection") as https:
            response = https.return_value.getresponse.return_value
            response.status = 200
            response.read.return_value = b'{"login":"Mycel-agent"}'
            env = transport.publish_environment(ROOT, "https")
            headers = https.return_value.request.call_args.kwargs["headers"]
            self.assertEqual("Bearer agent", headers["Authorization"])
            self.assertIn("Authorization: Basic eC1hY2Nlc3MtdG9rZW46YWdlbnQ=", env.values())
            self.assertNotIn("personal", env.values())
            response.read.return_value = b'{"login":"personal"}'
            with self.assertRaises(SystemExit):
                transport.publish_environment(ROOT, "https")

    def test_https_verification_and_git_share_one_account(self):
        with patch.dict(os.environ, {"GITHUB_TOKEN": "user-token"}, clear=True):
            with patch.object(transport, "github_login", return_value="Mycel-agent"):
                env = transport.publish_environment(ROOT, "https")
            self.assertNotIn("GITHUB_TOKEN", env)
            self.assertIn("!gh auth git-credential", env.values())
            self.assertIn("credential.helper", env.values())
            with patch.object(transport, "github_login", return_value=None):
                with self.assertRaises(SystemExit):
                    transport.publish_environment(ROOT, "https")


if __name__ == "__main__":
    unittest.main()
