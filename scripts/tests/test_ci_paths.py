import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

from scripts.ci_paths import changes, classify


class RoutingTests(unittest.TestCase):
    def test_scopes(self):
        cases = [
            (["README.md", "docs/a/b.md", "pages/a.html"], ("docs", [])),
            (["scripts/a.py", "docs/a.md"], ("python", ["python"])),
            (["apps/mycel-cli/main.rs"], ("rust", ["rust"])),
            (["apps/reader/test.mjs"], ("full", ["javascript-typescript"])),
            ([".github/workflows/ci.yml"], ("full", ["actions"])),
        ]
        for paths, result in cases:
            self.assertEqual(classify(paths), result, paths)

    def test_full_fallback(self):
        for paths in ([], ["docs/CODE-QUALITY-CHECKLIST.zh-TW.md"], ["Cargo.lock"],
                      ["scripts/a.py", "crates/a.rs"], ["sim/negative-validation/smoke.py"],
                      ["apps/reader/file.html"], ["fixtures/a.json"], ["scripts/a.py", "unknown"]):
            self.assertEqual(classify(paths), ("full", []), paths)

    def test_missing_push_base_keeps_job_outputs_valid(self):
        script = Path(__file__).resolve().parents[1] / "ci_paths.py"
        with tempfile.TemporaryDirectory() as checkout:
            subprocess.run(["git", "init", "-q"], cwd=checkout, check=True)
            subprocess.run(
                ["git", "-c", "user.name=Test", "-c", "user.email=test@example.invalid",
                 "commit", "-q", "--allow-empty", "-m", "checkout tip"],
                cwd=checkout,
                check=True,
            )
            result = subprocess.run(
                [sys.executable, "-I", str(script)],
                cwd=checkout,
                env={**os.environ, "GITHUB_EVENT_NAME": "push", "BEFORE": "a" * 40},
                capture_output=True,
                text=True,
                check=True,
            )
        # Both workflows append stdout directly to GITHUB_OUTPUT.
        self.assertEqual(result.stdout, "scope=full\n")
        self.assertIn("::warning::", result.stderr)

    @patch("scripts.ci_paths.subprocess.check_output")
    def test_diff_boundaries(self, diff):
        for event in ("workflow_dispatch", "schedule", "push"):
            self.assertEqual(changes(event, "0" * 40), [])
        diff.assert_not_called()
        diff.return_value = b"scripts/old\nname.py\0crates/new.rs\0"
        self.assertEqual(classify(changes("pull_request", None)), ("full", []))
        self.assertIn("HEAD^1", diff.call_args.args[0])
        self.assertIn("--no-renames", diff.call_args.args[0])
        changes("push", "a" * 40)
        self.assertIn("a" * 40, diff.call_args.args[0])
        diff.side_effect = subprocess.CalledProcessError(1, "git")
        with self.assertRaises(subprocess.CalledProcessError):
            changes("push", "b" * 40)
