import shutil
import subprocess
import tempfile
import textwrap
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[2]
CHECK_SCRIPT = REPO_ROOT / "scripts" / "check-labels.py"
SYNC_SCRIPT = REPO_ROOT / "scripts" / "sync-labels.py"
LIB_SCRIPT = REPO_ROOT / "scripts" / "github_labels_lib.py"
CONTEXT_SCRIPT = REPO_ROOT / "scripts" / "github_repo_context.py"


class LabelsCliTest(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.root = Path(self.temp_dir.name)
        (self.root / "scripts").mkdir(parents=True, exist_ok=True)
        (self.root / ".github").mkdir(parents=True, exist_ok=True)
        shutil.copy2(CHECK_SCRIPT, self.root / "scripts" / "check-labels.py")
        shutil.copy2(SYNC_SCRIPT, self.root / "scripts" / "sync-labels.py")
        shutil.copy2(LIB_SCRIPT, self.root / "scripts" / "github_labels_lib.py")
        shutil.copy2(CONTEXT_SCRIPT, self.root / "scripts" / "github_repo_context.py")
        (self.root / "scripts" / "check-labels.py").chmod(0o755)
        (self.root / "scripts" / "sync-labels.py").chmod(0o755)
        self.write_labels_file()
        self.bin_dir = self.root / "bin"
        self.bin_dir.mkdir()
        subprocess.run(["git", "init"], cwd=self.root, check=True, capture_output=True, text=True)
        subprocess.run(
            ["git", "remote", "add", "origin", "https://github.com/example-org/example-repo.git"],
            cwd=self.root,
            check=True,
            capture_output=True,
            text=True,
        )

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def env(self) -> dict[str, str]:
        return {"PATH": f"{self.bin_dir}:/usr/bin:/bin"}

    def write_labels_file(self) -> None:
        (self.root / ".github" / "labels.yml").write_text(
            textwrap.dedent(
                """\
                labels:
                  - name: ai-ready
                    color: "0e8a16"
                    description: Well-scoped task with clear acceptance criteria and verification commands.
                  - name: tests-needed
                    color: "5319e7"
                    description: Needs direct test, fixture, or regression coverage as part of completion.
                """
            ),
            encoding="utf-8",
        )

    def write_gh(self, body: str) -> None:
        path = self.bin_dir / "gh"
        path.write_text(body, encoding="utf-8")
        path.chmod(0o755)

    def run_check(self, *args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
        proc = subprocess.run(
            [str(self.root / "scripts" / "check-labels.py"), *args],
            cwd=self.root,
            env=self.env(),
            text=True,
            capture_output=True,
        )
        if check and proc.returncode != 0:
            self.fail(f"check-labels failed {args}: {proc.stderr or proc.stdout}")
        return proc

    def run_sync(self, *args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
        proc = subprocess.run(
            [str(self.root / "scripts" / "sync-labels.py"), *args],
            cwd=self.root,
            env=self.env(),
            text=True,
            capture_output=True,
        )
        if check and proc.returncode != 0:
            self.fail(f"sync-labels failed {args}: {proc.stderr or proc.stdout}")
        return proc

    def test_check_labels_reports_success_when_labels_match(self) -> None:
        self.write_gh(
            textwrap.dedent(
                """\
                #!/usr/bin/env python3
                import json
                import sys
                if sys.argv[1:5] == ["label", "list", "--limit", "200"]:
                    print(json.dumps([
                        {"name": "ai-ready", "color": "0E8A16", "description": "Well-scoped task with clear acceptance criteria and verification commands."},
                        {"name": "tests-needed", "color": "5319E7", "description": "Needs direct test, fixture, or regression coverage as part of completion."}
                    ]))
                    raise SystemExit(0)
                raise SystemExit(1)
                """
            ),
        )

        proc = self.run_check()
        self.assertEqual("tracked labels are in sync for 2 labels", proc.stdout.strip())

    def test_check_labels_passes_explicit_repo_when_requested(self) -> None:
        calls_path = self.root / "gh_calls.txt"
        self.write_gh(
            textwrap.dedent(
                f"""\
                #!/usr/bin/env python3
                import json
                import pathlib
                import sys
                path = pathlib.Path({str(calls_path)!r})
                existing = path.read_text(encoding="utf-8") if path.exists() else ""
                path.write_text(existing + " ".join(sys.argv[1:]) + "\\n", encoding="utf-8")
                print(json.dumps([]))
                raise SystemExit(0)
                """
            ),
        )

        proc = self.run_check("--repo", "example-org/example-repo", check=False)

        self.assertEqual(1, proc.returncode)
        self.assertIn("--repo example-org/example-repo", calls_path.read_text(encoding="utf-8"))

    def test_sync_labels_creates_each_tracked_label(self) -> None:
        calls_path = self.root / "gh_calls.txt"
        self.write_gh(
            textwrap.dedent(
                f"""\
                #!/usr/bin/env python3
                import pathlib
                import sys
                path = pathlib.Path({str(calls_path)!r})
                existing = path.read_text(encoding="utf-8") if path.exists() else ""
                path.write_text(existing + " ".join(sys.argv[1:]) + "\\n", encoding="utf-8")
                raise SystemExit(0)
                """
            ),
        )

        proc = self.run_sync()
        calls = calls_path.read_text(encoding="utf-8").splitlines()

        self.assertIn("synced label: ai-ready", proc.stdout)
        self.assertIn("synced label: tests-needed", proc.stdout)
        self.assertEqual(2, len(calls))
        self.assertIn("--repo example-org/example-repo", calls[0])
        self.assertIn("label create ai-ready --color 0e8a16", calls[0])

    def test_sync_labels_normalizes_ascii_hex_and_preserves_leading_zeros(self) -> None:
        labels_path = self.root / ".github" / "labels.yml"
        labels_path.write_text(
            'labels:\n  - name: ai-ready\n    color: "00AbCD"\n'
            '  - name: tests-needed\n    color: "ABCDEF"\n',
            encoding="utf-8",
        )
        calls_path = self.root / "gh_calls.txt"
        self.write_recording_gh(calls_path)

        self.run_sync()

        calls = calls_path.read_text(encoding="utf-8").splitlines()
        self.assertEqual(2, len(calls))
        self.assertIn("label create ai-ready --color 00abcd", calls[0])
        self.assertIn("label create tests-needed --color abcdef", calls[1])

    def write_recording_gh(self, calls_path: Path) -> None:
        self.write_gh(
            textwrap.dedent(
                f"""\
                #!/usr/bin/env python3
                import pathlib
                import sys
                with pathlib.Path({str(calls_path)!r}).open("a", encoding="utf-8") as output:
                    output.write(" ".join(sys.argv[1:]) + "\\n")
                raise SystemExit(0)
                """
            ),
        )

    def test_invalid_second_color_prevents_all_label_writes(self) -> None:
        labels_path = self.root / ".github" / "labels.yml"
        calls_path = self.root / "gh_calls.txt"
        self.write_recording_gh(calls_path)
        # Include wrong lengths, a leading hash, non-hex and non-ASCII digits.
        for color in ("123", "1234567", "zzzzzz", "#123abc", "１２３４５６", ""):
            with self.subTest(color=color):
                calls_path.unlink(missing_ok=True)
                labels_path.write_text(
                    'labels:\n  - name: ai-ready\n    color: "00AbCD"\n'
                    f'  - name: tests-needed\n    color: "{color}"\n',
                    encoding="utf-8",
                )

                proc = self.run_sync(check=False)

                self.assertEqual(1, proc.returncode)
                self.assertIn("tests-needed", proc.stderr)
                self.assertIn("color", proc.stderr)
                self.assertIn("hexadecimal", proc.stderr)
                self.assertFalse(calls_path.exists(), "gh must not be called")
                self.assertEqual("", proc.stdout)

    def test_sync_labels_rejects_blank_second_name_before_writes(self) -> None:
        labels_path = self.root / ".github" / "labels.yml"
        calls_path = self.root / "gh_calls.txt"
        self.write_recording_gh(calls_path)
        for name in ("", "   "):
            with self.subTest(name=name):
                calls_path.unlink(missing_ok=True)
                labels_path.write_text(
                    'labels:\n  - name: ai-ready\n    color: "00AbCD"\n'
                    f'  - name: "{name}"\n    color: "ABCDEF"\n',
                    encoding="utf-8",
                )

                proc = self.run_sync(check=False)

                self.assertEqual(1, proc.returncode)
                self.assertIn("label name must not be blank", proc.stderr)
                self.assertFalse(calls_path.exists(), "gh must not be called")
                self.assertEqual("", proc.stdout)

    def test_sync_labels_keeps_names_with_interior_spaces(self) -> None:
        labels_path = self.root / ".github" / "labels.yml"
        calls_path = self.root / "gh_calls.txt"
        self.write_recording_gh(calls_path)
        labels_path.write_text(
            'labels:\n  - name: good first issue\n    color: "00AbCD"\n',
            encoding="utf-8",
        )

        self.run_sync()

        calls = calls_path.read_text(encoding="utf-8").splitlines()
        self.assertEqual(1, len(calls))
        self.assertIn("label create good first issue --color 00abcd", calls[0])

    def test_check_labels_rejects_invalid_color_before_gh_call(self) -> None:
        labels_path = self.root / ".github" / "labels.yml"
        labels_path.write_text(
            'labels:\n  - name: ai-ready\n    color: "zzzzzz"\n',
            encoding="utf-8",
        )
        calls_path = self.root / "gh_calls.txt"
        self.write_recording_gh(calls_path)

        proc = self.run_check(check=False)

        self.assertEqual(1, proc.returncode)
        self.assertIn("ai-ready", proc.stderr)
        self.assertIn("color", proc.stderr)
        self.assertFalse(calls_path.exists())

    def test_sync_labels_passes_explicit_repo_when_requested(self) -> None:
        calls_path = self.root / "gh_calls.txt"
        self.write_gh(
            textwrap.dedent(
                f"""\
                #!/usr/bin/env python3
                import pathlib
                import sys
                path = pathlib.Path({str(calls_path)!r})
                existing = path.read_text(encoding="utf-8") if path.exists() else ""
                path.write_text(existing + " ".join(sys.argv[1:]) + "\\n", encoding="utf-8")
                raise SystemExit(0)
                """
            ),
        )

        self.run_sync("--repo", "example-org/example-repo")

        calls = calls_path.read_text(encoding="utf-8").splitlines()
        self.assertEqual(2, len(calls))
        self.assertIn("--repo example-org/example-repo", calls[0])


if __name__ == "__main__":
    unittest.main()
