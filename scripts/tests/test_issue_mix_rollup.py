import unittest

from scripts.issue_mix import report


class IssueMixRollupTest(unittest.TestCase):
    def test_inventory_and_claims_use_different_populations(self) -> None:
        snapshot = {
            "as_of": "2027-01-02T00:00:00Z",
            "external_merges": [
                {"number": 10, "author": "River"},
                {"number": 11, "author": "Stone"},
                {"number": 12, "author": "river"},
                {"number": 13, "author": "Stone"},
                {"number": 14, "author": "River"},
            ],
            "issues": [
                {
                    "number": 1, "pool": "open-pool", "kind": "docs",
                    "state": "closed", "cohort": True, "history_checked": True,
                    "ready": "2027-01-01T00:00:00Z", "claim": "2027-01-01T00:10:00Z",
                    "author": "River", "completed": True,
                },
                {
                    "number": 2, "pool": "open-pool", "kind": "docs",
                    "state": "held", "cohort": True, "history_checked": True,
                    "ready": "2027-01-01T00:00:00Z", "claim": "2027-01-01T00:50:00Z",
                    "author": "Stone", "completed": False,
                },
                {
                    "number": 3, "pool": "open-pool", "kind": "docs",
                    "state": "blocked", "cohort": False,
                    "ready": "2026-12-31T00:00:00Z", "claim": "2026-12-31T03:00:00Z",
                    "author": "Stone",
                },
                {
                    "number": 4, "pool": "external-only", "kind": "docs",
                    "state": "held", "cohort": True, "history_checked": True,
                    "ready": "2027-01-01T00:00:00Z", "claim": "2027-01-01T01:30:00Z",
                    "author": "river", "completed": False,
                },
            ],
        }

        result = report(snapshot)
        self.assertEqual(result["authors"], 2)
        self.assertEqual(result["leaders"], ["river"])
        self.assertEqual(result["merges_without_leader"], 2)
        groups = result["by_pool_and_kind"]
        self.assertEqual(set(groups), {"open-pool/docs", "external-only/docs"})

        shared = groups["open-pool/docs"]
        self.assertEqual(shared["open"], {"held": 1, "blocked": 1})
        self.assertEqual(shared["cohort"], 2)
        self.assertEqual(shared["completed"], 1)
        self.assertEqual(shared["observed_claims"], 2)
        self.assertEqual(shared["claim_rate"], 1.0)
        self.assertEqual(shared["median_observed_minutes"], 30)
        self.assertEqual(shared["claims_by_other_authors"], 1)

        external = groups["external-only/docs"]
        self.assertEqual(external["open"], {"held": 1})
        self.assertEqual(external["cohort"], 1)
        self.assertEqual(external["median_observed_minutes"], 90)
        self.assertEqual(external["claims_by_other_authors"], 0)

    def test_incomplete_history_keeps_observed_claims_without_a_rate(self) -> None:
        result = report({
            "as_of": "2027-01-02T00:00:00Z",
            "external_merges": [],
            "issues": [
                {
                    "number": 1, "pool": "open-pool", "kind": "docs",
                    "ready": "2027-01-01T10:00:00Z", "claim": "2027-01-01T10:15:00Z",
                    "author": "River", "state": "held", "cohort": True, "history_checked": True,
                },
                {
                    "number": 2, "pool": "open-pool", "kind": "docs",
                    "ready": "2027-01-01T10:00:00Z",
                    "state": "unknown", "cohort": True, "history_checked": False,
                },
            ],
        })

        group = result["by_pool_and_kind"]["open-pool/docs"]
        self.assertEqual(group["cohort"], 2)
        self.assertEqual(group["observed_claims"], 1)
        self.assertEqual(group["median_observed_minutes"], 15)
        self.assertIsNone(group["claim_rate"])


if __name__ == "__main__":
    unittest.main()
