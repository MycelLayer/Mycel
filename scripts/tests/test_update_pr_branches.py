from contextlib import redirect_stdout
from io import StringIO
import os
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError

from scripts import update_pr_branches as sync

BASE, OLD, NEW = "a" * 40, "b" * 40, "c" * 40


def pull(sha=OLD, repo=sync.REPO, **extra):
    pr = dict(state="open", draft=False, mergeable=True, maintainer_can_modify=True,
              base=dict(ref="main", sha=BASE, repo=dict(full_name=sync.REPO)),
              head=dict(ref="feature", sha=sha, repo=dict(full_name=repo)))
    pr.update(extra)
    return pr


class BranchUpdateTests(unittest.TestCase):
    def setUp(self):
        self.before = pull()
        self.live = pull()
        self.tip = BASE
        self.diff = dict(behind_by=2, ahead_by=1)
        self.writes = []
        self.reads = 0

    def api(self, path, data=None):
        if data is not None:
            self.writes.append((path, data))
            return {}
        if path.endswith("/pulls/7"):
            self.reads += 1
            if self.writes:
                return pull(NEW)
            return self.before if self.reads == 1 else self.live
        if "/compare/" in path:
            return self.diff if OLD in path else dict(behind_by=0)
        if path.endswith("/git/ref/heads/main"):
            return dict(object=dict(sha=self.tip))
        if "/actions/runs?" in path:
            self.assertIn(NEW, path)
            return dict(workflow_runs=[dict(name="CI", conclusion=None, status="queued")])
        raise AssertionError(f"Unexpected API request: {path}")

    def refresh(self, apply=True, maintainer=False):
        return sync.refresh(self.api, 7, BASE, apply, maintainer, pause=lambda _: None)

    def test_update_only_expected_head_and_check_ci(self):
        self.assertIn("CI: queued", self.refresh())
        self.assertEqual(self.writes, [
            (sync.ROOT + "/pulls/7/update-branch", {"expected_head_sha": OLD})])

    def test_preview_and_current_branches_never_write(self):
        self.assertEqual(self.refresh(apply=False), "would update")
        self.diff["behind_by"] = 0
        self.assertEqual(self.refresh(), "current")
        self.diff.update(ahead_by=0, behind_by=1)
        self.assertEqual(self.refresh(), "no unique commits")
        self.assertFalse(self.writes)

    def confirm_update(self, heads, *, behind=0):
        events = []
        pending = iter(heads)

        def api(path, data=None):
            if self.writes and path == sync.ROOT + "/pulls/7":
                sha = next(pending)
                events.append(("head", sha))
                return pull(sha)
            if path == f"{sync.ROOT}/compare/{BASE}...{NEW}?per_page=1":
                events.append(("behind", behind))
                return dict(behind_by=behind)
            if "/actions/runs?" in path:
                self.assertIn(f"head_sha={NEW}", path)
                events.append("CI")
            return self.api(path, data)

        result = sync.refresh(api, 7, BASE, True, False, pause=events.append)
        self.assertEqual(self.writes, [
            (sync.ROOT + "/pulls/7/update-branch", {"expected_head_sha": OLD})])
        return result, events

    def test_unchanged_head_exhausts_polls_without_repeating_update(self):
        result, events = self.confirm_update([OLD, OLD, OLD])
        self.assertEqual(result, "update accepted, new head not observed yet")
        self.assertEqual(events, [2, ("head", OLD), 4, ("head", OLD), 8, ("head", OLD)])

    def test_delayed_head_is_compared_before_requesting_ci(self):
        result, events = self.confirm_update([OLD, NEW])
        self.assertEqual(result, f"updated to {NEW[:10]}, CI: queued")
        self.assertEqual(events, [2, ("head", OLD), 4, ("head", NEW), ("behind", 0), "CI"])

    def test_changed_head_still_behind_does_not_request_ci(self):
        result, events = self.confirm_update([NEW], behind=1)
        self.assertEqual(result, "head changed, sync unconfirmed")
        self.assertEqual(events, [2, ("head", NEW), ("behind", 1)])

    def test_ineligible(self):
        for item in [pull(draft=True), pull(state="closed"), pull(mergeable=False),
                     pull(mergeable=None), pull(repo="external/fork", maintainer_can_modify=False),
                     pull(head={"repo": None}), pull(base={"ref": "other"})]:
            with self.subTest(pr=item):
                self.before = self.live = item
                self.refresh(maintainer=True)
                self.assertFalse(self.writes)

    def test_fork_needs_both_grants(self):
        self.before = self.live = pull(repo="external/fork")
        self.assertIn("fork needs", self.refresh())
        self.assertFalse(self.writes)
        self.assertIn("updated", self.refresh(maintainer=True))

    def test_recheck_head_draft_and_base(self):
        for self.live in [pull(NEW), pull(draft=True), pull(mergeable=False)]:
            self.reads = 0
            self.assertIn("changed", self.refresh())
        self.live, self.tip = pull(), NEW
        self.assertEqual(self.refresh(), "main advanced")
        self.assertFalse(self.writes)

    def test_lagging_base_metadata_uses_live_comparison(self):
        self.before["base"]["sha"] = OLD
        self.assertIn("updated", self.refresh())

    def test_contributor_revokes_edits(self):
        self.before = pull(repo="external/fork")
        self.live = pull(repo="external/fork", maintainer_can_modify=False)
        self.assertIn("changed", self.refresh(maintainer=True))
        self.assertFalse(self.writes)

    def test_pagination(self):
        api = Mock(side_effect=[[{"number": n} for n in range(1, 101)], [{"number": 101}]])
        self.assertEqual(sync.open_numbers(api), list(range(1, 102)))
        self.assertIn("&page=2", api.call_args.args[0])

    def test_denied_update_does_not_prevent_remaining_checks(self):
        api = Mock(return_value=dict(object=dict(sha=BASE)))
        denied = HTTPError("url", 403, "denied", {}, None)
        with patch.dict(os.environ, {}, clear=True), patch.object(sync, "client", return_value=api), \
                patch.object(sync, "open_numbers", return_value=[7, 8]), \
                patch.object(sync, "refresh", side_effect=[denied, "current"]) as refresh, \
                redirect_stdout(StringIO()) as log, self.assertRaises(SystemExit):
            sync.main()
        self.assertEqual(refresh.call_count, 2)
        self.assertIn("#8", log.getvalue())
        self.assertIn("403", log.getvalue())

    def test_untrusted_context_never_applies(self):
        env = dict(GITHUB_REPOSITORY=sync.REPO, GITHUB_REF="refs/heads/main",
                   GITHUB_EVENT_NAME="pull_request_target", APPLY="true",
                   MAINTAINER_TOKEN="placeholder", GH_TOKEN="read")
        api = Mock(return_value=dict(object=dict(sha=BASE)))
        with patch.dict(os.environ, env, clear=True), patch.object(sync, "client", return_value=api) as client, \
                patch.object(sync, "open_numbers", return_value=[7]), \
                patch.object(sync, "refresh") as refresh, redirect_stdout(StringIO()):
            sync.main()
        client.assert_called_once_with("read")
        refresh.assert_called_once_with(api, 7, BASE, False, False)

    def test_superseded_run_stops(self):
        env = dict(GITHUB_REPOSITORY=sync.REPO, GITHUB_REF="refs/heads/main",
                   GITHUB_EVENT_NAME="push", APPLY="true", GITHUB_SHA=OLD)
        api = Mock(return_value=dict(object=dict(sha=BASE)))
        with patch.dict(os.environ, env, clear=True), patch.object(sync, "client", return_value=api), \
                patch.object(sync, "open_numbers") as listing, redirect_stdout(StringIO()):
            sync.main()
        listing.assert_not_called()

    def test_wrong_maintainer_stops_before_listing(self):
        env = dict(GITHUB_REPOSITORY=sync.REPO, GITHUB_REF="refs/heads/main",
                   GITHUB_EVENT_NAME="push", MAINTAINER_TOKEN="placeholder")
        api = Mock(return_value={"login": "someone-else"})
        with patch.dict(os.environ, env, clear=True), patch.object(sync, "client", return_value=api), \
                self.assertRaises(SystemExit):
            sync.main()
        api.assert_called_once_with("/user")
