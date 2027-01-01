import unittest

if __package__:
    from .issue_mix import report
else:
    from issue_mix import report


class IssueMixTest(unittest.TestCase):
    def setUp(self):
        self.row = dict(number=1, pool="open-pool", kind="docs", cohort=True,
                        ready="2027-01-01T08:00:00+08:00", state="free")
        self.data = dict(as_of="2027-01-02T00:00:00Z", issues=[self.row],
                         external_merges=[])

    def group(self):
        return report(self.data)["by_pool_and_kind"]["open-pool/docs"]

    def test_boundary_and_unknown_history(self):
        self.assertEqual(self.group()["free_age_bands"], {"24-48h": 1})
        self.assertEqual(self.group()["free_at_least_24h"], [1])
        self.assertIsNone(self.group()["claim_rate"])
        self.assertIsNone(report(self.data)["top_share"])

    def test_claim_and_concentration(self):
        self.row.update(claim="2027-01-01T00:30:00Z", author="A", state="held",
                        history_checked=True, completed=False)
        self.data["external_merges"] = [dict(number=i, author=a)
                                        for i, a in enumerate(["a", "A", "B"])]
        self.assertEqual(report(self.data)["top_share"], 2 / 3)
        self.assertEqual(self.group()["claims_by_other_authors"], 0)
        self.assertEqual(self.group()["median_observed_minutes"], 30)
        self.assertEqual(self.group()["free_age_bands"], {})

    def test_unknown_inventory_and_tie(self):
        self.row.update(state="unknown", history_checked=True)
        self.data["external_merges"] = [dict(number=2, author="a"), dict(number=3, author="b")]
        self.assertIsNone(self.group()["claims_by_other_authors"])
        self.assertEqual(self.group()["free_age_bands"], {})

    def test_duplicates_and_future(self):
        self.data["issues"].append(self.row)
        with self.assertRaises(ValueError):
            report(self.data)
        self.data["issues"].pop()
        self.row.update(claim="2027-01-03T00:00:00Z")
        with self.assertRaises(ValueError):
            report(self.data)
