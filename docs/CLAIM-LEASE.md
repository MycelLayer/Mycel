# External claim lease (trial)

The six-hour inactivity lease keeps outside-facing issue pools useful without treating a contributor's work as abandoned merely because CI, another maintainer, or a bot is quiet. It applies to external human and AI contributors claiming open `external-only` and `open-pool` tasks, by a clear claim comment or GitHub assignment. It does not expire pool reservations, change labels or replace the shared pool's 24-hour outside-priority rule.

## Contributor expectations

Claim only when ready to work. Keep others informed with a short progress comment or an issue-linked PR, including a draft. Six hours after the verified valid claim or the claimant's last substantive progress comment or linked PR activity, an otherwise untouched claim becomes eligible for release at the next `sync issue`. An open linked PR protects the claim regardless of its age. If the task is released, the contributor may reclaim it when it is still eligible and unclaimed. If you need additional time or encounter a blocker, leave an update; maintainers can hold the claim explicitly.

This is a trial evaluated on 2027-01-08 with existing pool/cadence measurements. Do not infer that contributors are AI or penalize a person for using a different workflow. The lease is measured in elapsed UTC hours and checked only during actual issue sync, not by a six-hour scheduler. A direct read-only scan never writes.

## Maintainer procedure

1. During the combined [issue sync](PLANNING-SYNC-PLAN.md#combined-issue-sync), reconstruct the **current** valid claim and owner from the complete issue comments, assignment/unassignment events, release records, native development links and open PRs (including drafts). Do not substitute issue creation or `updated_at` for a claim time. Verify that the claimant is external and eligible; an assignment confirming the same existing comment claim does not restart its lease. A new valid claim after a completed release starts a new epoch. Preserve first-claim history for trial statistics.
2. Compute inactivity from the latest of the current claim and substantive progress by that claimant on the issue or linked PR since the claim. A PR that is still open is protected; recent linked PR work that was subsequently closed also counts as activity. Maintainer chatter, automatic notifications, survey answers without progress, edits by others, and unrelated PRs do not renew. Do not assume private work does not exist: if progress/links/ownership are ambiguous, current specs or dependencies block the work, an active shared file overlaps, or there is a maintainer hold or competing claim, keep the issue held/uncertain and investigate. No reset from unsupported timestamps.
3. Run the read-only checker below on verified evidence. Candidates are not free until released and rechecked. A full `sync issue` is authorized to release qualifying external claims under this policy, not publish replacement issues or edit someone else's PR. Other scans and policy implementation alone are not release authorization.
4. Before each release, refresh the issue, comments, assignments, development links and all open PRs; confirm the same claim reference, no intervening progress/ownership/hold or other relevant change and no linked open PR. On uncertainty stop. If assigned, remove **only** the expired outside claimant, never replace the entire assignee list; verify the resulting assignment. Then post one courteous maintainer comment identifying the specific expired claim. For a comment-only claim post that record without deleting or editing its original comment. Do not post duplicates: check existing release records first and read back your write. If an outcome is uncertain, re-read and leave held/uncertain until resolved. Never unassign a different/new claimant or dismiss an open PR.
5. Use the first line `Mycel-Claim-Release-v1 <claimant-login> <claim-ref>` (example: `Mycel-Claim-Release-v1 example issuecomment-123`), followed by last verified activity time, elapsed inactivity, and polite explanation: "Your claim has been released under our six-hour inactivity lease. Thanks for your interest; you're welcome to reclaim it if still available." Use the actual claimant and reference, not the example. Only an unedited record by the verified maintainer for the exact claim epoch resolves a comment claim. A later valid claim, even from the same account, has its own reference and is not released by the old record.
6. Recheck current issue state, pool label, assignees, valid claims, blockers, file overlap and open PRs. Count it free only if all eligibility conditions now hold; keep `external-only` indefinitely reserved and preserve the original `open-pool` creation time. Record releases, protected/unknown cases and the latest pool inventory, then apply the existing trial measurements and combined audit handoff. No implicit refill. Record lease releases and subsequent reclaim/completion separately from ordinary claim time and include them in the Jan 8 review.

## Read-only candidate checker

Run `python3 scripts/claim_lease.py < snapshot.json` using a reviewed snapshot. This script never queries or writes GitHub, removes assignments or changes availability. A candidate must still pass the live recheck above. Its example input (fictional data):

```json
{
  "as_of": "2027-01-02T06:00:00Z",
  "claims": [{
    "number": 1, "state": "open", "pool": "external-only", "external": true,
    "claimant": "example", "claim_kind": "comment", "claim_ref": "issuecomment-123",
    "claimed_at": "2027-01-02T00:00:00Z", "assignees": [],
    "history_checked": true, "pr_links_checked": true, "scope_checked": true,
    "blocked": false, "hold": false, "conflict": false, "overlap": false,
    "linked_open_prs": [], "comments": [], "pr_progress": []
  }]
}
```

For an assignment-only claim use `claim_kind: "assignment"`, `claim_ref: "assigned-event-<id>"` and the current actual assignee. For a valid comment claim followed by assignment to the same person, use its original comment ref plus actual current assignees. Include all reviewed comments in `comments` and relevant closed or open PR activity in `pr_progress`, each as `{ "author": "example", "at": "2027-01-02T04:00:00Z", "substantive": true }`. `linked_open_prs` contains all matching open PR numbers including drafts. A false/unknown completeness flag, absent timestamp or competing assignee never produces a candidate. Never report an unreviewed field as complete simply because a REST response is empty.
