import subprocess
import unittest
from argparse import Namespace
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from unittest import mock
import os

import scripts.gh_issue_comment as gh_issue_comment


class GhIssueCommentTest(unittest.TestCase):
    @mock.patch.dict(os.environ, {}, clear=True)
    def test_run_gh_chooses_the_first_nonblank_failure_detail(self) -> None:
        args = ["gh", "issue", "view", "12"]
        for stderr, stdout, expected in (
            ("  access denied\n", "other text\n", "access denied"),
            (" \t\n", "  unavailable\n", "unavailable"),
            ("", "", "gh command failed"),
            ("\n", " \t", "gh command failed"),
        ):
            with self.subTest(stderr=stderr, stdout=stdout):
                result = subprocess.CompletedProcess(args, 1, stdout, stderr)
                with mock.patch.object(gh_issue_comment.subprocess, "run", return_value=result):
                    with redirect_stdout(StringIO()) as output, self.assertRaises(SystemExit) as error:
                        gh_issue_comment.run_gh(args)
                self.assertEqual(error.exception.code, expected)
                self.assertEqual(output.getvalue(), "")

    @mock.patch.dict(os.environ, {}, clear=True)
    def test_run_gh_forwards_success_output_once_without_changing_newlines(self) -> None:
        args = ["gh", "issue", "view", "12"]
        for stdout in ("first\nsecond\n", "no final newline"):
            with self.subTest(stdout=stdout):
                result = subprocess.CompletedProcess(args, 0, stdout, "warning\n")
                with mock.patch.object(gh_issue_comment.subprocess, "run", return_value=result):
                    with redirect_stdout(StringIO()) as output:
                        gh_issue_comment.run_gh(args)
                self.assertEqual(output.getvalue(), stdout)

    def test_comment_uses_stdin_body_file_path(self) -> None:
        with mock.patch.object(subprocess, "run") as run_mock:
            run_mock.return_value = subprocess.CompletedProcess(
                args=[],
                returncode=0,
                stdout="ok\n",
                stderr="",
            )

            gh_issue_comment.run_gh(
                ["gh", "issue", "comment", "12", "--body-file", "-"],
                body="hello\n`markdown`\n",
            )

        run_mock.assert_called_once_with(
            ["gh", "issue", "comment", "12", "--body-file", "-"],
            cwd=gh_issue_comment.ROOT_DIR,
            env=mock.ANY,
            text=True,
            input="hello\n`markdown`\n",
            capture_output=True,
            check=False,
        )

    def test_comment_keeps_gh_token_when_it_is_already_the_agent_identity(self) -> None:
        with mock.patch.dict(os.environ, {"GH_TOKEN": "agent-token", "GH_TOKEN_USER": "user-token"}, clear=False):
            with mock.patch.object(subprocess, "run") as run_mock:
                run_mock.return_value = subprocess.CompletedProcess(args=[], returncode=0, stdout="", stderr="")
                gh_issue_comment.run_gh(["gh", "issue", "comment", "12", "--body-file", "-"], body="hello")

        used_env = run_mock.call_args.kwargs["env"]
        self.assertEqual("agent-token", used_env["GH_TOKEN"])

    def test_comment_falls_back_to_legacy_gh_token_agent_when_present(self) -> None:
        with mock.patch.dict(os.environ, {"GH_TOKEN": "", "GH_TOKEN_AGENT": "agent-token"}, clear=False):
            with mock.patch.object(subprocess, "run") as run_mock:
                run_mock.return_value = subprocess.CompletedProcess(args=[], returncode=0, stdout="", stderr="")
                gh_issue_comment.run_gh(["gh", "issue", "comment", "12", "--body-file", "-"], body="hello")

        used_env = run_mock.call_args.kwargs["env"]
        self.assertEqual("agent-token", used_env["GH_TOKEN"])

    def test_read_body_prefers_explicit_body(self) -> None:
        args = Namespace(body="inline", body_file="-", no_comment=False, require_body=True)
        self.assertEqual(gh_issue_comment.read_body(args), "inline")

    def test_read_body_loads_file_content(self) -> None:
        temp = Path(self.id().replace(".", "_") + ".md")
        self.addCleanup(lambda: temp.unlink(missing_ok=True))
        temp.write_text("from file\n", encoding="utf-8")

        args = Namespace(body=None, body_file=str(temp), no_comment=False, require_body=True)
        self.assertEqual(gh_issue_comment.read_body(args), "from file\n")

    def test_close_comments_first_then_closes_without_inline_comment(self) -> None:
        calls: list[list[str]] = []

        def fake_run(args, **kwargs):
            calls.append(args)
            return subprocess.CompletedProcess(args=args, returncode=0, stdout="", stderr="")

        with mock.patch.object(subprocess, "run", side_effect=fake_run):
            with mock.patch.object(gh_issue_comment, "resolve_repo_slug", return_value="example-org/example-repo"):
                with mock.patch.object(
                    gh_issue_comment,
                    "parse_args",
                    return_value=Namespace(
                        command="close",
                        issue="12",
                        repo=None,
                        body="safe markdown",
                        body_file="-",
                        no_comment=False,
                        require_body=False,
                        reason="completed",
                    ),
                ):
                    self.assertEqual(gh_issue_comment.main(), 0)

        self.assertEqual(
            calls,
            [
                ["gh", "issue", "comment", "12", "--repo", "example-org/example-repo", "--body-file", "-"],
                ["gh", "issue", "close", "12", "--repo", "example-org/example-repo", "--reason", "completed"],
            ],
        )

    def test_close_stops_when_evidence_comment_fails(self) -> None:
        repo = "example-org/example-repo"
        body = "Verified the fix."
        argv = ["gh_issue_comment.py", "close", "12", "--repo", repo, "--body", body]
        comment = ["gh", "issue", "comment", "12", "--repo", repo, "--body-file", "-"]
        with mock.patch("sys.argv", argv), mock.patch.object(subprocess, "run") as run_mock:
            run_mock.return_value = subprocess.CompletedProcess(
                args=comment, returncode=1, stdout="", stderr="comment rejected\n"
            )
            with self.assertRaises(SystemExit) as error:
                gh_issue_comment.main()

        self.assertEqual("comment rejected", error.exception.code)
        run_mock.assert_called_once()
        self.assertEqual(comment, run_mock.call_args.args[0])
        self.assertEqual(body, run_mock.call_args.kwargs["input"])

    def test_main_auto_detects_repo_slug_when_repo_is_not_provided(self) -> None:
        calls: list[list[str]] = []

        def fake_run(args, **kwargs):
            calls.append(args)
            return subprocess.CompletedProcess(args=args, returncode=0, stdout="", stderr="")

        with mock.patch.object(subprocess, "run", side_effect=fake_run):
            with mock.patch.object(gh_issue_comment, "resolve_repo_slug", return_value="example-org/example-repo"):
                with mock.patch.object(
                    gh_issue_comment,
                    "parse_args",
                    return_value=Namespace(
                        command="close",
                        issue="12",
                        repo=None,
                        body="safe markdown",
                        body_file="-",
                        no_comment=False,
                        require_body=False,
                        reason="completed",
                    ),
                ):
                    self.assertEqual(gh_issue_comment.main(), 0)

        self.assertEqual(
            calls,
            [
                ["gh", "issue", "comment", "12", "--repo", "example-org/example-repo", "--body-file", "-"],
                ["gh", "issue", "close", "12", "--repo", "example-org/example-repo", "--reason", "completed"],
            ],
        )


if __name__ == "__main__":
    unittest.main()
