# Starting Mycel in a fresh environment

Start from the [role selection in AGENTS.md](../AGENTS.md#choose-your-role-first). This guide is for authorized maintainer work. Outside contributors use their own accounts and forks, and follow the issue-specific checks without internal bootstrap or publishing helpers. A solo maintainer task needs Git, Python 3.10+ and a checkout. The commands below use `python3`. On Windows, `py -3` also works when it selects a compatible interpreter. Keep your Git author, the verified GitHub account and the session UID separate.

## Maintainer GitHub identity

For authorized writes to MycelLayer/Mycel, use `Mycel-agent` and verify the authenticated account for the selected connection before writing. Git author, session UID and local configuration cannot establish the publisher's identity. Use any verified route below for that same account; no shell profile, token variable or particular host is required across all routes.

Never fall back to a personal account, ambient workspace token or another connector login. An exception requires explicit user direction for that work. Keep credentials out of chat, logs, reports and commits. Reuse existing authorization only when account and scope match. If no safe route is available, return a private patch with base, verification and pending status. This policy grants no additional permission to post comments or change other GitHub resources.

Private chat language follows the user's own preferences; GitHub reviews and project communication remain English. For localized helper output, a user may optionally create an ignored `.agent-local/preferences.md` containing a response-language line with a backtick-delimited locale, for example:

```markdown
- Respond to the user in Traditional Chinese (`zh-TW`).
```

With no local preference, helpers use their normal default. Never commit or include this file in workflow exports. The setting does not change the GitHub identity policy.

## Reconstruct the work

1. Open the requested repository and compare its current `main` with your checkout. Preserve unrelated edits. Run `python3 scripts/agent_bootstrap.py --model-id MODEL --task coding --scope "work item" --json`. Use `doc` for documentation alone or `delivery` for CI and workflow changes. Keep the returned `solo_...` UID for this work item.
2. Review `repo_status`, `head`, `main`, recent commits and branches. A missing remote observation or a stale checkout needs investigation before publication. The task can inspect local files and run tests offline.
3. For an unassigned “continue development” request, look at open issues, PRs including drafts, and the most recent landed changes. Check [progress](PROGRESS.md), the [roadmap](project/ROADMAP.md) and [implementation checklist](development/IMPLEMENTATION-CHECKLIST.en.md) to identify a narrow next step. Check current ownership. Prefer the user's explicit scope when given. Never assume that an empty local mailbox means a task is available.
4. Run checks for the files you will change. A tool listed under `tools` is on PATH. Verify it actually runs before relying on it. See [dev setup](DEV-SETUP.md) for Rust and CI parity. For code or delivery, examine the last completed CI for the relevant SHA. Record failures and unavailable results separately.
5. Stage only the intended paths using the [safe commit command](../AGENTS.md#git-identity-user-vs-agent) with `--agent-id UID --model-id MODEL`. Keep the printed UID even when there is no session database. Record what you verified and use the publication path below. For solo work with changes, check `python3 scripts/check-plan-refresh.py` at closeout.

Solo startup reads the checkout without creating a registry, heartbeat, mailbox or checklist. It makes no assumption about future storage. Use `--offline` to skip network probes. Use `--coordinated` and the [registry workflow](AGENT-REGISTRY.md) only for authorized maintainers coordinating an actual shared POSIX checkout or local takeover. Resolve active peers before writing. Separate workspaces coordinate through GitHub issues, claims, dependencies, PRs and published Git refs; local tracking is not required. Recovery of the same local UID is only for the original session.

## Choose a publication path

The startup suggestion is advisory. Verify identity and the current remote head again at publication. Permission to inspect a repo does not grant permission to write. Keep the same actor on every path. Never silently select a personal account.

| Available capability | Action |
| --- | --- |
| Git HTTPS and verified GitHub CLI | Use `python3 scripts/agent_push.py TIP --agent-id UID`. The helper pins Git to the verified credential and ignores ambient GitHub user tokens. |
| Git HTTPS with an explicit agent token and no CLI | The helper checks the token against the GitHub user endpoint. Supply secrets only through the environment's secret manager. |
| SSH to GitHub | The helper checks the account greeting using noninteractive SSH and strict host key checking. A successful account check alone cannot prove write access. |
| Host GitHub connector | Use the two read-only checks below. The host performs authenticated operations. |
| No usable publishing route | Export a portable patch, preserve it outside the workspace, and report publication as pending. |

For Git, review `git log --oneline origin/main..TIP` and run the helper with `--dry-run` first. Each extra intended commit requires an explicit `--include SHA` and the same single `Agent-Id` trailer. After publishing, verify the remote head. Do not force a branch update. If main advances, fetch and rebase your own commits, repeat verification and regenerate any plan.

## Connector workflow

A shell cannot discover the host's connected accounts. The host must call its authenticated user lookup for the selected connection and fetch `MycelLayer/Mycel`'s current `main`. Pass the observations via stdin using `--github-context -` at startup or coordinated `begin`. A private JSON path is also accepted. Use the same schema for `--connector`. This example is illustrative. Replace all observations with fresh values.

```json
{
  "repository": "MycelLayer/Mycel",
  "login": "Mycel-agent",
  "head": "0123456789abcdef0123456789abcdef01234567",
  "issues": [12, 13, 7],
  "issue_details": [
    {"number": 12, "labels": ["internal-only"], "created_at": "2026-01-01T00:00:00Z", "assignees": [], "blocked_by": 0, "total_blocked_by": 0, "planned": false},
    {"number": 13, "labels": ["external-only"], "created_at": "2026-01-02T00:00:00Z", "assignees": [], "blocked_by": 0, "total_blocked_by": 0, "planned": false},
    {"number": 7, "labels": ["external-only"], "created_at": "2026-01-01T00:00:00Z", "assignees": [], "blocked_by": 0, "total_blocked_by": 0, "planned": false}
  ],
  "external_only": [13, 7],
  "pull_requests": [15],
  "pr_details": [
    {"number": 15, "author": "example-contributor", "title": "Clarify fixture names", "draft": false, "linked_issues": [13]}
  ],
  "runs": [
    {
      "workflowName": "CI",
      "status": "completed",
      "headSha": "0123456789abcdef0123456789abcdef01234567",
      "conclusion": "success"
    }
  ]
}
```

When fetching runs for a commit on `main`, explicitly set `event=push`. A connector may default to `pull_request` and return an empty list even for a failed push. Match the `CI` workflow to the queried SHA and inspect failed jobs before reporting the result.

Supply all open issue numbers, all open PRs and completed CI runs newest first. Omit optional fields when a lookup is unavailable. Use `[]` for a successful lookup that found nothing. A missing CI result is never a passing check. Never include credentials or session data. The report conveys observations only. Neither local connector command writes a GitHub ref.

### Issue selection

Fetch **all pages** of open issues and PRs, including drafts. Exclude pull requests from `issues`. Supply the matching `issue_details` rows with label names, GitHub creation timestamps and assignee logins. Include all reservations in `external_only` and all local issue numbers being addressed by each PR in `linked_issues`. Use an empty list only after a successful check. Omit incomplete observations. The CLI checks PR titles and explicit references such as `Closes #13` or `Refs #13` in descriptions. Ignore incidental numbers in examples or search results. Check development links and comments on GitHub before claiming.

For each issue copy the nonnegative integer counts `blocked_by` (open prerequisites) and `total_blocked_by` (all prerequisites) from the GitHub REST issue field `issue_dependencies_summary`. Set `planned` to the boolean result of checking for the literal title prefix `[Plan] `. Check every page, including issues outside pools. When the connector omits the summary, use the REST Issues list and match by issue number. Never substitute zero when a count is unknown. Missing or inconsistent dependency data makes the shortlist unknown.

Review `backlog.blocked` and `backlog.pending_review` independently. The latter includes plans with no prerequisites or with all prerequisites closed. Neither list contributes available tasks. For each plan verify actual prerequisite IDs via Relationships or the paginated `GET /repos/{owner}/{repo}/issues/{issue_number}/dependencies/blocked_by` endpoint. Check landed work before following the [promotion procedure](../AGENTS.md#planned-work-and-dependencies).

The example yields `internal_issues: [12]`. Two issues are reserved and only #7 is still available to outsiders. `backlog.pools` lists open counts, available IDs, targets and shortfalls. `external_priority` lists shared tasks younger than 24 hours. `skipped` includes assigned, PR-linked, blocked and unclassified work. Missing or inconsistent data yields a null backlog and shortlist. Recheck on GitHub before proceeding. Old numeric-only reports still show reservations.

For the seven-day trial, include `comment_claim: true` on issue rows with an active claim in comments. The CLI cannot infer intent from comments. Verify them before using the shortlist. Each pool reports `shortfall` to its minimum and `refill` to its upper target only below minimum. These are proposals. Check `planning_needed` when fewer than five unblocked plans remain.

On review, collect confirmed first claims since the last complete combined Issue checkpoint (use the last verified earlier audit as an observation baseline during migration, not a new checkpoint), including recently closed issues. Check comments, assignments and linked PRs. Pass the full set each time with repeated `--claimed-issue NUMBER` flags to `scripts/check-plan-refresh.py`. Three distinct numbers trigger an early check. Pass `--external-merge` for an outside merge or `--closed-prerequisite` for a prerequisite closure. Each triggers review independently. The checker reports `issue_events` and does not poll, retain events or write issues. If the baseline or event history is incomplete, perform a full combined audit before recording a checkpoint. See [publication limits](../AGENTS.md#external-issue-replenishment).

Follow [issue-first development](../AGENTS.md#issue-first-development) for the live ownership and independence checks. Run `python3 scripts/check-plan-refresh.py --github-context REPORT --json` to inspect the pools and the independent 10-first-parent-commit Issue clock. A due reminder alone never records a completed audit.

### Pull request review

Read every page of open PRs, including drafts. Provide all numbers in `pull_requests` and one `pr_details` row per number. Use the GitHub login as `author`. For a confirmed empty result send both arrays empty. Omit incomplete data. Both solo and coordinated startup report `pr_review`. Use `external` as the review queue, with `drafts` as a subset. Missing or mismatched metadata produces `unknown`. Recheck on GitHub before concluding that the queue is empty.

The initial filter excludes `ctf2090`, `Mycel-agent`, Dependabot, Renovate and routine GitHub Actions maintenance. Check source, diff and linked issues for ambiguous candidates. An unfamiliar bot or a dependency label alone does not disqualify a contribution. Review new external work first, including submissions against `external-only`. Keep drafts visible without treating them as ready to merge. Avoid repeat notices for the same PR number.

Trigger automatic `sync pr` only at 10 or more distinct unreviewed external ready PRs or when the oldest has waited **over** 43,200 seconds. Exactly 12 hours does not suffice. A ready PR has no draft flag. Use the latest ready-for-review or reopen event, falling back to creation for a PR opened ready. Pushes, comments and CI updates do not restart that clock. A non-dismissed approval or change request by a verified maintainer on the current head counts as review. Check every review page. A comment or an automated finding alone does not count.

Run `python3 scripts/check-plan-refresh.py --github-context REPORT --json` with a fresh snapshot matching HEAD. Include a boolean `reviewed` for each eligible external PR and a UTC `ready_since` timestamp for every waiting one in `pr_details`. Without a report the CLI reads timelines for known maintainers ctf2090 and Mycel-agent. Use a connector report for additional verified maintainers. The separate `pr_queue` result includes reasons, waiting numbers and oldest age. Missing observations give unknown. Do not infer an empty queue from offline Git history.

The private automation samples both conditions hourly, including quiet periods. Suppress repeat notices for unchanged batches and reasons. A newly overdue PR can trigger a new report. On complete triage record the UTC time, main SHA, reasons, PR numbers, heads and ready times directly on #314. No PR commit marker or receipt is needed. The local checker is read-only. Explicit audits and routine startup visibility remain available.

### Publish through the connector

1. Run `python3 scripts/agent_push.py TIP --agent-id UID --connector REPORT`. Check that `expected_sha` is still the live base. The plan accepts one direct child of that base. Inspect the message and the complete list of changed entries.
2. For each entry with a blob SHA, read its exact bytes with `git cat-file blob SHA` and upload via the verified connector. Compare the returned SHA. Preserve path and mode. Pass deletions as null SHA entries. Build on `base_tree` and require the resulting tree SHA to equal `tree`.
3. Create one commit with the exact planned message, tree and parent. Check the actual GitHub author and committer are `Mycel-agent`. Fetch the unreferenced candidate by SHA. Run the same plan command with `--verify-commit CANDIDATE_SHA`. This checks parent, tree, message, ownership, block state and outgoing range. A new commit SHA is expected when GitHub supplies new author or timestamp metadata.
4. Only after verification, update `main` through that same connection with `expected_sha` and `force=false`. Stop and recheck if the head changed. Read back the published SHA and compare the trees. When the local and published commits differ only in metadata, align the clean local branch with a compare-and-swap against its old tip. Keep unrelated changes intact.
5. Report the actual GitHub commit link. A prepared plan, a candidate commit and a verified patch all remain unpublished until the branch update succeeds.

## Sync tracker handoff

[Tracker #314](https://github.com/MycelLayer/Mycel/issues/314) is the shared maintainer log. Bootstrap is read-only. It reports `sync_tracker` in solo and coordinated modes. Use `python3 scripts/check-plan-refresh.py --json` for the review queue and three commit clocks. Doc and web follow planning-file history. Issue combines reconciliation and backlog, using the first-parent `Sync-Issue: checked` marker with its audit reference. No legacy backlog marker or planning-file edit resets it. Until the first combined checkpoint is recorded, Issue is due.

### Observe

With a verified Mycel-agent CLI, run `python3 scripts/sync_tracker.py`. With a connector, pass `--github-context REPORT` to that command or bootstrap. Use the existing report format with full current main SHA, all open issue numbers and all open PR numbers including drafts. Include this additional object in the report:

```json
{
  "sync_tracker": {
    "number": 314,
    "observed_at": "2027-01-02T06:20:00Z",
    "complete": true,
    "updates": {"314": "2027-01-02T06:19:37Z"},
    "comments": []
  }
}
```

The fragment illustrates a repository with only the tracker open. Collect every page from the verified connection at the time of use. Map each open issue and PR number to its GitHub UTC `updated_at`. Include all #314 comments with numeric `id`, `user.login`, `created_at`, `updated_at` and `body`. Only mark complete after checking coverage. Never take a report from a contributor or refresh its timestamp without fetching the data. A report is a trusted host observation, not proof of identity. The helper rejects observations older than five minutes. Offline or unavailable results are unknown. Never infer a completed audit from an overdue clock.

### Record and consume

1. Complete both parts of `sync issue` under AGENTS.md and the [sync workflow](PLANNING-SYNC-PLAN.md#combined-issue-sync). Reconcile existing issues against landed work and PRs, then verify assignments, claims, native blockers, PR heads, drafts, scope, pool availability and trial measurements. Re-observe after authorized writes. The update-time fingerprint detects inventory changes but cannot attest to the quality of a review or replace those checks. Confirm main and inventory have stayed current.
2. With existing publication authority, post one comment as Mycel-agent on #314 per completed audit. Use the first line below, replacing all placeholders. Include both exact attestation lines below, followed by actual UTC observation time, reconciliation results, pool/claim/dependency and trial evidence, results and limitations. Use the helper's fingerprint for that kind. Never publish partial results as complete. If no authority to post, report the pending audit privately.
   ```text
   Mycel-Sync-v1 Issue <full-main-sha> <fingerprint> complete
   Issue-Reconciliation: complete
   Backlog-Audit: complete
   ```
3. Read back the comment. The newest complete unedited Mycel-agent Issue record wins. Its fingerprint covers all open issues and PR update times, excluding tracker activity. Legacy Backlog comments and receipts remain historical; recorded older commits can reconcile their receipts, but unrecorded Backlog-only audits are never pending combined checkpoints. If the base or inventory changed, recheck the affected audit and append a replacement. Do not edit prior comments.
4. Before the next ordinary maintainer commit fetch fresh observations. For verified `pending` entries add `--sync-context REPORT` (or `--sync-context gh`) before the path separator in agent_safe_commit.py. It appends only `Sync-Issue: checked` and its matching audit ID for an eligible Issue record. Do not supply markers manually. It refuses an empty change, stale-only report or duplicate manual marker. With no pending record omit the option. For a maintainer-authored merge use the verified lines in the main first-parent merge message only if the same reviewed base and inventory still apply. Otherwise leave the audit for recheck. Never ask a fork author to carry a marker.
5. Recheck immediately before publication. If main or the relevant inventory changed, stop and refresh the audit before recreating the commit. Never carry markers through an unchecked rebase. After push fetch main and rerun the helper there. It recognizes the audited parent, exact marker and matching audit ID in first-parent history and stops offering the consumed entry. A local commit, branch, failed push or receipt alone cannot clear it.
6. For each `recorded` result with `receipt: false`, verify the landed SHA and append a receipt on #314 with the following first line. Re-read the tracker to confirm. A newer pending record always survives an older receipt. A shallow checkout missing the matching commit requires fetching history before reconciliation. The helper never posts to GitHub.
   ```text
   Mycel-Recorded-v1 <audit-comment-id> <full-landed-sha>
   ```

Do not make empty commits to clear a clock. If a new commit lands between sessions and the audit has gone stale, review it again. Outside contributors have no tracker duties.

## Offline handoff and return

```sh
python3 scripts/agent_push.py TIP --agent-id UID --patch ../mycel-work.patch --base BASE_SHA
```

Use a known base from the reviewed checkout. Omitting `--base` uses the local remote-tracking ref. The helper writes a new file only, enforces the same range and block checks and returns `published: false` with base and tree IDs. Attach the patch to the user's private handoff and keep the receipt. A file left solely in scratch can disappear.

In a clean clone at the recorded base, run `git apply --check PATCH` and `git apply --index PATCH` for a single change, then compare `git write-tree` with the receipt. For a series, use `git am` on an isolated branch and compare its final tree. Review and retest before publishing. A replacement session uses its own UID and fresh commits. Never borrow an old session's identity to satisfy an ownership check.

For unfinished work, use an authorized branch or draft PR and record the issue, base and tip, files, checks, blocker and next step. When external posting is outside the task, include this information in the private handoff. Keep credentials and local state out of commits. A local mailbox is only a convenience for peers sharing that checkout.

## Cold-start test

Run `python3 -m unittest scripts.tests.test_agent_portable`. The suite starts from fresh clones, tests missing tools and identity mismatches, reconstructs a binary patch, checks connector candidates, and rejects unrelated commits and blocked sessions. All fixtures are local.
