import copy
import json
from pathlib import Path
import subprocess
import sys
import unittest

from scripts.claim_lease import report


class ClaimLeaseTest(unittest.TestCase):
    def setUp(self):
        self.row = dict(number=23, state="open", pool="external-only", external=True,
                        claimant="outside", claim_kind="comment", claim_ref="issuecomment-123",
                        claimed_at="2027-01-02T00:00:00Z", assignees=[], comments=[], pr_progress=[],
                        history_checked=True, pr_links_checked=True, scope_checked=True,
                        blocked=False, hold=False, conflict=False, overlap=False, linked_open_prs=[])

    def outcome(self, at="2027-01-02T06:00:00Z", **changes):
        row = {**self.row, **changes}
        return report({"as_of": at, "claims": [row]})["claims"][0]

    def test_exact_boundary_and_assignment_claim(self):
        self.assertEqual(self.outcome(at="2027-01-02T05:59:59Z")["status"], "active")
        self.assertEqual(self.outcome()["status"], "candidate")
        result = self.outcome(pool="open-pool", claim_kind="assignment", claim_ref="assigned-event-124", assignees=["Outside"])
        self.assertEqual(result["status"], "candidate")
        self.assertTrue(result["assigned"])

    def test_progress_renewal_only_by_claimant(self):
        comments = [{"author": "maintainer", "at": "2027-01-02T05:50:00Z", "substantive": True},
                    {"author": "outside", "at": "2027-01-02T05:55:00Z", "substantive": False}]
        self.assertEqual(self.outcome(comments=comments)["status"], "candidate")
        comments.append({"author": "OUTSIDE", "at": "2027-01-02T04:00:00Z", "substantive": True})
        self.assertEqual(self.outcome(comments=comments)["status"], "active")
        self.assertEqual(self.outcome(at="2027-01-02T10:00:00Z", comments=comments)["status"], "candidate")

    def test_recent_closed_pr_activity_renews(self):
        activity = [{"author": "outside", "at": "2027-01-02T05:00:00Z", "substantive": True}]
        self.assertEqual(self.outcome(pr_progress=activity)["status"], "active")

    def test_open_pr_even_draft_and_holds_protect(self):
        for changes in ({"linked_open_prs": [44]}, {"blocked": True}, {"hold": True}, {"overlap": True}, {"conflict": True}, {"assignees": ["other"]}):
            with self.subTest(changes=changes):
                self.assertEqual(self.outcome(**changes)["status"], "protected")

    def test_incomplete_evidence_is_never_candidate(self):
        for changes in ({"history_checked": False}, {"pr_links_checked": False}, {"scope_checked": False}, {"linked_open_prs": None}, {"hold": None}, {"external": None}, {"claimed_at": None}, {"claim_ref": None}, {"claimed_at": "2027-01-02T07:00:00Z"}, {"claimed_at": "2027-01-02T00:00:00"}, {"comments": [{"author": "outside", "at": "bad", "substantive": True}]}, {"claim_kind": "assignment", "assignees": []}):
            with self.subTest(changes=changes):
                self.assertEqual(self.outcome(**changes)["status"], "unknown")

    def test_internal_or_closed_is_ineligible(self):
        for changes in ({"pool": "internal-only"}, {"external": False}, {"state": "closed"}, {"claimant": "Mycel-agent"}):
            with self.subTest(changes=changes):
                self.assertEqual(self.outcome(**changes)["status"], "ineligible")

    def test_reclaim_uses_current_epoch_not_old_claim_or_comments(self):
        result = self.outcome(claim_ref="issuecomment-456", claimed_at="2027-01-02T05:00:00Z",
                              comments=[{"author": "outside", "at": "2027-01-02T02:00:00Z", "substantive": True}])
        self.assertEqual(result["status"], "active")
        self.assertEqual(result["claim_ref"], "issuecomment-456")
        self.assertEqual(result["inactive_seconds"], 3600)

    def test_cli_read_only_and_duplicate_rejection(self):
        script = Path(__file__).resolve().parents[1] / "claim_lease.py"
        data = {"as_of": "2027-01-02T06:00:00Z", "claims": [self.row]}
        proc = subprocess.run([sys.executable, str(script)], input=json.dumps(data), text=True, capture_output=True, check=True)
        self.assertEqual(json.loads(proc.stdout)["candidate_ids"], [23])
        data["claims"].append(copy.deepcopy(self.row))
        proc = subprocess.run([sys.executable, str(script)], input=json.dumps(data), text=True, capture_output=True)
        self.assertNotEqual(proc.returncode, 0)


if __name__ == "__main__":
    unittest.main()
