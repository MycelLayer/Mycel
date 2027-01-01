import unittest
from contextlib import redirect_stdout
from datetime import date
from io import StringIO
from urllib.parse import parse_qs, urlsplit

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

    def test_overlapping_days_count_each_run_once_across_refs(self):
        workflow = ".github/workflows/checks.yml"
        shared = {
            "id": 7, "path": workflow + "@refs/heads/main", "run_attempt": 2,
            "status": "completed", "conclusion": "success",
        }
        other = {
            "id": 9, "path": workflow + "@refs/heads/topic", "run_attempt": 1,
            "status": "completed", "conclusion": "failure",
        }
        days = {"2027-01-01": [shared], "2027-01-02": [shared, other]}
        jobs = {
            7: [
                {"id": 11, "conclusion": "failure", "started_at": "2027-01-01T23:59:40Z",
                 "completed_at": "2027-01-01T23:59:47Z"},
                {"id": 12, "conclusion": "success", "started_at": "2027-01-01T23:59:50Z",
                 "completed_at": "2027-01-02T00:00:03Z"},
            ],
            9: [
                {"id": 21, "conclusion": "failure", "started_at": "2027-01-02T00:01:00Z",
                 "completed_at": "2027-01-02T00:01:19Z"},
                {"id": 22, "conclusion": "skipped"},
            ],
        }
        fetched_days, fetched_jobs = [], []

        def fetch(path):
            request = urlsplit(path)
            query = parse_qs(request.query)
            if request.path == "runs":
                day = query["created"][0]
                fetched_days.append(day)
                return {"workflow_runs": days[day], "total_count": len(days[day])}
            self.assertEqual(query["filter"], ["all"])
            run_id = int(request.path.split("/")[1])
            self.assertEqual(request.path, f"runs/{run_id}/jobs")
            fetched_jobs.append(run_id)
            return {"jobs": jobs[run_id], "total_count": len(jobs[run_id])}

        rows, partial = summarize(date(2027, 1, 1), date(2027, 1, 3), fetch)
        self.assertCountEqual(fetched_days, days.keys())
        self.assertCountEqual(fetched_jobs, jobs.keys())
        self.assertFalse(partial)
        self.assertEqual(list(rows), [workflow])
        row = rows[workflow]
        self.assertEqual((row["runs"], row["decided"], row["failed"], row["retries"]), (2, 2, 1, 1))
        self.assertEqual((row["seconds"], row["missing"]), (7 + 13 + 19, 0))

    def test_missing_data(self):
        def fetch(path):
            if "jobs" in path:
                raise OSError()
            run = dict(id=1, path="CI", conclusion="success", run_attempt=1, status="completed")
            return {"workflow_runs": [run], "total_count": 1}
        rows, partial = summarize(*week(date(2027, 1, 4)), fetch)
        self.assertTrue(partial)
        self.assertEqual(rows["CI"]["missing"], 1)
