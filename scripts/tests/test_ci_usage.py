from contextlib import redirect_stdout
from datetime import date
from io import StringIO
import unittest

from scripts.ci_usage import pages, render, summarize, week


class UsageTests(unittest.TestCase):
    def test_week(self):
        self.assertEqual(week(date(2027, 1, 4)), (date(2026, 12, 28), date(2027, 1, 4)))

    def test_pagination(self):
        def fetch(path):
            return {"jobs": [{"id": int(path[-1])}], "total_count": 2}
        self.assertEqual(len(list(pages("jobs?filter=all", "jobs", fetch))), 2)
        with self.assertRaises(ValueError):
            list(pages("jobs?", "jobs", lambda _: {"jobs": [], "total_count": 1}))

    def test_overlapping_pages_keep_first_seen_order(self):
        def fetch(path):
            ids = {1: [7, 2], 2: [2, 5], 3: [5, 1]}[int(path.rsplit("=", 1)[1])]
            return {"jobs": [{"id": i} for i in ids], "total_count": 4}

        jobs = pages("jobs?filter=all", "jobs", fetch)
        self.assertEqual([job["id"] for job in jobs], [7, 2, 5, 1])

    def test_repeated_page_below_total_raises(self):
        expected_pages = iter((1, 2))

        def fetch(path):
            self.assertTrue(path.endswith(f"&page={next(expected_pages)}"), path)
            return {"jobs": [{"id": 7}, {"id": 2}], "total_count": 3}

        with self.assertRaises(ValueError):
            list(pages("jobs?filter=all", "jobs", fetch))

    def test_negative_duration_keeps_valid_seconds_and_marks_report_partial(self):
        def fetch(path):
            if path.startswith("runs?"):
                run = dict(id=1, path="CI", conclusion="success", run_attempt=1, status="completed")
                return {"workflow_runs": [run], "total_count": 1}
            jobs = [
                dict(id=1, conclusion="success", started_at="2027-01-01T00:00:10Z",
                     completed_at="2027-01-01T00:00:05Z"),
                dict(id=2, conclusion="success", started_at="2027-01-01T00:00:15Z",
                     completed_at="2027-01-01T00:00:28Z"),
            ]
            return {"jobs": jobs, "total_count": len(jobs)}

        rows, partial = summarize(date(2027, 1, 1), date(2027, 1, 2), fetch)
        self.assertTrue(partial)
        self.assertEqual(rows["CI"]["missing"], 1)
        self.assertEqual(rows["CI"]["seconds"], 13)

    def test_retries_and_failures(self):
        def fetch(path):
            if path.startswith("runs?"):
                items = [dict(id=i, path="dynamic/github-code-quality/codeql",
                              run_attempt=2 if i == 0 else 1, status="completed", conclusion=result)
                         for i, result in enumerate(["success", "failure", "cancelled"])]
                return {"workflow_runs": items, "total_count": 3}
            self.assertIn("filter=all", path)
            items = [dict(id=1, conclusion="skipped")]
            for i in range(2 if path.startswith("runs/0/") else 1):
                items.append(dict(id=i+2, conclusion="success", started_at="2027-01-01T00:00:00Z",
                                  completed_at="2027-01-01T00:00:10Z"))
            return {"jobs": items, "total_count": len(items)}
        start, end = week(date(2027, 1, 4))
        rows, partial = summarize(start, end, fetch)
        self.assertFalse(partial)
        row = rows["Managed Code Quality"]
        self.assertEqual((row["seconds"], row["runs"], row["other"], row["retries"]), (40, 3, 1, 1))
        with redirect_stdout(StringIO()) as output:
            render(start, end, rows, partial)
        self.assertIn("1/2 (50.0%)", output.getvalue())

    def test_missing_data(self):
        def fetch(path):
            if "jobs" in path:
                raise OSError()
            run = dict(id=1, path="CI", conclusion="success", run_attempt=1, status="completed")
            return {"workflow_runs": [run], "total_count": 1}
        rows, partial = summarize(*week(date(2027, 1, 4)), fetch)
        self.assertTrue(partial)
        self.assertEqual(rows["CI"]["missing"], 1)
