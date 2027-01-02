import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from scripts import sync_tracker as tracker


class TrackerTest(unittest.TestCase):
    def setUp(self):
        self.now = datetime.now(timezone.utc)
        self.head = "a" * 40
        self.data = dict(number=314, complete=True, observed_at=self.now.isoformat(),
                         updates={"314": "tracker", "10": "issue", "11": "pr"}, comments=[])
        self.report = dict(login="Mycel-agent", repository="MycelLayer/Mycel", head=self.head,
                           issues=[314, 10], pull_requests=[11], sync_tracker=self.data)
        self.add(12, f"Mycel-Sync-v1 PR {self.head} {'a' * 64} complete\n\nLegacy")
        self.add_pending("Issue", 13)

    def state(self):
        return tracker.inspect(self.report, self.head, self.now)

    def add_pending(self, kind, number):
        digest = self.state()["fingerprints"][kind]
        self.add(number, f"Mycel-Sync-v1 {kind} {self.head} {digest} complete\n\nIssue-Reconciliation: complete\nBacklog-Audit: complete\n\nReviewed")

    def add(self, number, body):
        self.data["comments"].append(dict(id=number, user={"login": "Mycel-agent"},
                                          created_at="t", updated_at="t", body=body))

    def test_legacy_and_partial_records_cannot_reset_combined_clock(self):
        self.data["comments"].clear()
        digest = self.state()["fingerprints"]["Issue"]
        self.add(13, f"Mycel-Sync-v1 Backlog {self.head} {digest} complete\n\nOld audit")
        for index, body in enumerate(("Issue-Reconciliation: complete\nReviewed", "Backlog-Audit: complete\nReviewed", "Issue-Reconciliation: complete\nBacklog-Audit: complete"), 14):
            self.add(index, f"Mycel-Sync-v1 Issue {self.head} {digest} complete\n\n{body}")
            state = self.state()
            self.assertEqual(state["pending"], {})
            self.assertEqual(state["legacy_unrecorded"], {"Backlog": 13})
        self.add_pending("Issue", 17)
        self.assertEqual(self.state()["pending"], {"Issue": 17})

    def test_legacy_landed_receipt_still_recognized(self):
        self.data["comments"].clear()
        old_head = self.head
        digest = self.state()["fingerprints"]["Issue"]
        self.add(13, f"Mycel-Sync-v1 Backlog {old_head} {digest} complete\n\nOld audit")
        self.head = self.report["head"] = "b" * 40
        self.add(14, "Mycel-Recorded-v1 13 " + self.head)
        data = tracker.inspect(self.report, self.head, self.now,
                               lambda kind, event, base: self.head if (kind, event, base) == ("Backlog", 13, old_head) else None)
        self.assertTrue(data["recorded"]["Backlog"]["receipt"])
        self.assertEqual(data["pending"], {})
        self.assertEqual(data["legacy_unrecorded"], {})

    def test_inventory_changes_only_invalidate_relevant_audits(self):
        self.data["updates"]["314"] = "new comment"
        self.assertEqual(self.state()["pending"], {"Issue": 13})
        self.data["updates"]["10"] = "changed claim"
        self.assertEqual(self.state()["pending"], {})
        self.data["updates"]["10"] = "issue"
        self.data["updates"]["11"] = "new draft"
        self.assertEqual(self.state()["pending"], {})

    def test_edited_and_external_comments_cannot_set_markers(self):
        self.add_pending("Issue", 16)
        self.data["comments"][-1]["user"]["login"] = "outsider"
        self.data["comments"][1]["updated_at"] = "edited"
        self.add(14, "Mycel-Sync-v1 PR " + self.head + " " + "b" * 64 + " partial")
        self.assertEqual(self.state()["pending"], {})

    def test_incomplete_or_old_context_is_rejected(self):
        for field, value in [("complete", False), ("number", 315), ("updates", {}),
                             ("observed_at", (self.now - timedelta(minutes=6)).isoformat())]:
            with self.subTest(field=field), patch.dict(self.data, {field: value}):
                with self.assertRaises(ValueError):
                    self.state()
        with self.assertRaises(ValueError):
            tracker.inspect(self.report, "b" * 40, self.now)

    def test_changed_main_and_late_receipt(self):
        self.add_pending("Issue", 15)
        self.add(16, "Mycel-Recorded-v1 13 " + "c" * 40)
        self.assertEqual(self.state()["pending"]["Issue"], 15)
        self.head = self.report["head"] = "c" * 40
        self.assertEqual(self.state()["recheck"], {"Issue": 15})
        self.assertEqual(self.state()["recorded"], {})

    def test_real_commit_and_receipt_reconciliation(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(tracker, "ROOT", Path(folder)):
            root = Path(folder)

            def git(*args):
                return subprocess.check_output(["git", "-c", "user.name=Test", "-c",
                    "user.email=test@example.invalid", *args], cwd=root, text=True).strip()

            git("init", "-q", "-b", "main")
            (root / "f").write_text("base")
            git("add", "f")
            git("commit", "-qm", "base")
            self.head = self.report["head"] = git("rev-parse", "HEAD")
            self.data["comments"].clear()
            self.add_pending("Issue", 18)
            context = root / "context.json"
            context.write_text(json.dumps(self.report))
            message = tracker.commit_message("ordinary change", str(context))
            self.assertEqual(message.count("Sync-Issue: checked"), 1)
            with self.assertRaises(ValueError):
                tracker.commit_message(message, str(context))
            (root / "f").write_text("updated")
            git("commit", "-qam", message)
            self.assertEqual(tracker.status(root, self.report)["status"], "unknown")
            sha = self.report["head"] = git("rev-parse", "HEAD")
            self.assertFalse(tracker.status(root, self.report)["recorded"]["Issue"]["receipt"])
            self.add(19, "Mycel-Recorded-v1 18 " + sha)
            self.assertTrue(tracker.status(root, self.report)["recorded"]["Issue"]["receipt"])
            self.assertEqual(tracker.status(root, self.report)["pending"], {})
