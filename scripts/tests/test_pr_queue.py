from datetime import datetime, timedelta, timezone
import unittest

from scripts.agent_environment import queue_status


class QueueTest(unittest.TestCase):
    now = datetime(2027, 1, 2, 12, tzinfo=timezone.utc)

    def queue(self, count, age=0):
        return {"pull_requests": list(range(1, count + 1)), "pr_details": [
            dict(number=i + 1, draft=False, title="feature", author="contributor", reviewed=False,
                 ready_since=(self.now - timedelta(seconds=age if i == 0 else 0)).isoformat())
            for i in range(count)]}

    def test_only_count_or_strict_age(self):
        for count, age, reasons in [(0, 0, []), (9, 43200, []), (10, 0, ["count"]),
                                    (1, 43201, ["age"]), (11, 43201, ["count", "age"])]:
            with self.subTest(count=count, age=age):
                state = queue_status(self.queue(count, age), self.now)
                self.assertEqual(state["reasons"], reasons)
                self.assertEqual(state["status"], "due" if reasons else "ok")

    def test_exclusions_preserve_independent_agents(self):
        report = self.queue(13, 50000)
        rows = report["pr_details"]
        rows[0]["draft"] = True
        rows[1]["reviewed"] = True
        rows[2]["author"] = "Mycel-agent"
        rows[3]["author"] = "dependabot[bot]"
        rows[4]["author"] = "outside-agent[bot]"
        state = queue_status(report, self.now)
        self.assertEqual(state["count"], 9)
        self.assertIn(5, state["waiting"])
        self.assertEqual(state["status"], "ok")

    def test_partial_invalid_or_duplicate_data_is_unknown(self):
        for field, value in [("ready_since", None), ("ready_since", "2028-01-01T00:00:00Z"),
                             ("reviewed", "false"), ("number", 2)]:
            report = self.queue(10)
            report["pr_details"][0][field] = value
            self.assertEqual(queue_status(report, self.now)["status"], "unknown")

    def test_cli_timeline_on_current_head(self):
        import json
        from unittest.mock import patch
        from scripts import agent_environment as env
        row = dict(number=4, author="independent", draft=False, title="feature",
                   created_at="2026-01-01T00:00:00Z", head_sha="current")
        review = dict(event="reviewed", state="approved", user={"login": "ctf2090"}, commit_id="current")
        ready = dict(event="ready_for_review", created_at=datetime.now(timezone.utc).isoformat())
        for change, count in [({}, 0), ({"state": "dismissed"}, 1), ({"state": "commented"}, 1),
                              ({"commit_id": "old"}, 1), ({"user": {"login": "bot"}}, 1)]:
            report = {"pull_requests": [4], "pr_details": [dict(row)]}
            with patch.object(env.shutil, "which", return_value="gh"), \
                    patch.object(env, "github_login", return_value=env.ACTOR), \
                    patch.object(env, "open_prs", return_value=report), \
                    patch.object(env, "probe", return_value=json.dumps([[ready], [dict(review, **change)]])):
                _, queue = env.read_review_queue(None, None)
                self.assertEqual(queue["count"], count)
                self.assertEqual(queue["status"], "ok")
