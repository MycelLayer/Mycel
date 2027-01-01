import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[2]
SOURCE_SCRIPT = REPO_ROOT / "scripts" / "item_id_checklist_mark.py"


class ItemIdChecklistMarkCliTest(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.root = Path(self.temp_dir.name)
        (self.root / "scripts").mkdir(parents=True, exist_ok=True)
        shutil.copy2(SOURCE_SCRIPT, self.root / "scripts" / "item_id_checklist_mark.py")
        (self.root / "scripts" / "item_id_checklist_mark.py").chmod(0o755)

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def run_cli(self, *args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
        proc = subprocess.run(
            [str(self.root / "scripts" / "item_id_checklist_mark.py"), *args],
            cwd=self.root,
            text=True,
            capture_output=True,
        )
        if check and proc.returncode != 0:
            self.fail(f"command failed {args}: {proc.stderr or proc.stdout}")
        return proc

    def write_checklist(self, relative_path: str, content: str) -> Path:
        path = self.root / relative_path
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        return path

    def test_marks_checked(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "- [ ] Do the thing <!-- item-id: workflow.do-thing -->\n",
        )

        payload = json.loads(
            self.run_cli(str(checklist.relative_to(self.root)), "workflow.do-thing", "--json").stdout
        )
        content = checklist.read_text(encoding="utf-8")

        self.assertEqual("checked", payload["state"])
        self.assertIn("- [X] Do the thing <!-- item-id: workflow.do-thing -->", content)

    def test_marks_problem_and_adds_subitem(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "- [ ] Do the thing <!-- item-id: workflow.do-thing -->\n",
        )

        proc = self.run_cli(
            str(checklist.relative_to(self.root)),
            "workflow.do-thing",
            "--state",
            "problem",
            "--problem",
            "Latest verification failed",
        )
        content = checklist.read_text(encoding="utf-8")

        self.assertIn("state: problem", proc.stdout)
        self.assertIn("- [!] Do the thing <!-- item-id: workflow.do-thing -->", content)
        self.assertIn("  - Problem: Latest verification failed", content)

    def test_marks_not_needed(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "- [ ] Do the thing <!-- item-id: workflow.do-thing -->\n",
        )

        payload = json.loads(
            self.run_cli(
                str(checklist.relative_to(self.root)),
                "workflow.do-thing",
                "--state",
                "not-needed",
                "--json",
            ).stdout
        )
        content = checklist.read_text(encoding="utf-8")

        self.assertEqual("not-needed", payload["state"])
        self.assertIn("- [-] Do the thing <!-- item-id: workflow.do-thing -->", content)

    def test_marks_indented_subitem_problem_with_matching_indent(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "  - [ ] Do the thing <!-- item-id: workflow.do-thing -->\n",
        )

        proc = self.run_cli(
            str(checklist.relative_to(self.root)),
            "workflow.do-thing",
            "--state",
            "problem",
            "--problem",
            "Latest verification failed",
        )
        content = checklist.read_text(encoding="utf-8")

        self.assertIn("state: problem", proc.stdout)
        self.assertIn("  - [!] Do the thing <!-- item-id: workflow.do-thing -->", content)
        self.assertIn("    - Problem: Latest verification failed", content)

    def test_problem_state_requires_problem_text(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "- [ ] Do the thing <!-- item-id: workflow.do-thing -->\n",
        )

        proc = self.run_cli(
            str(checklist.relative_to(self.root)),
            "workflow.do-thing",
            "--state",
            "problem",
            check=False,
        )

        self.assertNotEqual(0, proc.returncode)
        self.assertIn("problem state requires --problem", proc.stderr)

    def test_clears_problem_subitem_when_marked_checked(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "- [!] Do the thing <!-- item-id: workflow.do-thing -->\n  - Problem: Old problem\n",
        )

        self.run_cli(str(checklist.relative_to(self.root)), "workflow.do-thing", "--state", "checked")
        content = checklist.read_text(encoding="utf-8")

        self.assertIn("- [X] Do the thing <!-- item-id: workflow.do-thing -->", content)
        self.assertNotIn("Problem: Old problem", content)

    def test_toggle_from_not_needed_returns_unchecked(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "- [-] Do the thing <!-- item-id: workflow.do-thing -->\n",
        )

        payload = json.loads(
            self.run_cli(
                str(checklist.relative_to(self.root)),
                "workflow.do-thing",
                "--state",
                "toggle",
                "--json",
            ).stdout
        )
        content = checklist.read_text(encoding="utf-8")

        self.assertEqual("unchecked", payload["state"])
        self.assertIn("- [ ] Do the thing <!-- item-id: workflow.do-thing -->", content)

    def test_rejects_checklist_outside_agent_local(self) -> None:
        checklist = self.write_checklist(
            "docs/test.md",
            "- [ ] Do the thing <!-- item-id: workflow.do-thing -->\n",
        )

        proc = self.run_cli(str(checklist.relative_to(self.root)), "workflow.do-thing", check=False)

        self.assertNotEqual(0, proc.returncode)
        self.assertIn(
            "checklist path must live under .agent-local/agents/ or legacy .agent-local/checklists/",
            proc.stderr,
        )

    def test_single_item_rejects_problem_update_without_writing(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "- [ ] First <!-- item-id: workflow.first -->\n",
        )
        before = checklist.read_bytes()

        proc = self.run_cli(
            str(checklist.relative_to(self.root)),
            "workflow.first",
            "--state",
            "checked",
            "--problem-update",
            "workflow.first=note",
            "--json",
            check=False,
        )

        self.assertEqual(1, proc.returncode)
        self.assertIn("--problem-update requires --update", proc.stderr)
        self.assertEqual("", proc.stdout)
        self.assertNotIn("Traceback", proc.stderr)
        self.assertEqual(before, checklist.read_bytes())

    def test_batch_updates_multiple_items_in_one_write(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            (
                "- [ ] First <!-- item-id: workflow.first -->\n"
                "- [ ] Second <!-- item-id: workflow.second -->\n"
                "- [ ] Third <!-- item-id: workflow.third -->\n"
            ),
        )

        payload = json.loads(
            self.run_cli(
                str(checklist.relative_to(self.root)),
                "--update",
                "workflow.first=checked",
                "--update",
                "workflow.second=not-needed",
                "--update",
                "workflow.third=problem",
                "--problem-update",
                "workflow.third=Latest verification failed",
                "--json",
            ).stdout
        )
        content = checklist.read_text(encoding="utf-8")

        self.assertEqual(
            [
                {"item_id": "workflow.first", "state": "checked"},
                {"item_id": "workflow.second", "state": "not-needed"},
                {"item_id": "workflow.third", "state": "problem"},
            ],
            payload["updates"],
        )
        self.assertIn("- [X] First <!-- item-id: workflow.first -->", content)
        self.assertIn("- [-] Second <!-- item-id: workflow.second -->", content)
        self.assertIn("- [!] Third <!-- item-id: workflow.third -->", content)
        self.assertIn("  - Problem: Latest verification failed", content)

    def test_batch_rejects_problem_override_without_update(self) -> None:
        checklist = self.write_checklist(
            ".agent-local/agents/agt_doc/checklists/test.md",
            "- [ ] First <!-- item-id: workflow.first -->\n",
        )

        proc = self.run_cli(
            str(checklist.relative_to(self.root)),
            "--update",
            "workflow.first=checked",
            "--problem-update",
            "workflow.second=Latest verification failed",
            check=False,
        )

        self.assertNotEqual(0, proc.returncode)
        self.assertIn("problem override without matching batch update", proc.stderr)


if __name__ == "__main__":
    unittest.main()
