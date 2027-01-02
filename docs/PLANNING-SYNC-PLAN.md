# Planning Sync Plan

Status: active working agreement for keeping planning surfaces aligned

This document defines how Mycel keeps these surfaces in sync:

- repo-level planning Markdown, especially `docs/project/ROADMAP.*` and `docs/development/IMPLEMENTATION-CHECKLIST.*`
- GitHub Issues
- GitHub Pages planning summaries

It exists to prevent drift between the authoritative build plan, the open task queue, and the public-facing progress view.

## 0. Sync Terms

Use these terms consistently:

- `sync doc`: Markdown-only sync. This covers planning/public-summary `.md` files such as `docs/project/ROADMAP.*`, `docs/development/IMPLEMENTATION-CHECKLIST.*`, `docs/PROGRESS.md`, and any related README wording.
- `sync web`: GitHub Pages-only sync. This covers Pages HTML summary surfaces such as `pages/progress.html`, localized progress pages, and non-issue landing-page wording. A `sync web` batch is only complete when every maintained language variant of the touched Pages surface is updated together.
- `sync issue`: reconcile GitHub Issues against landed work and PRs, then audit claims, dependencies, overlapping files and available work in all three pools, including trial measurements.
- `sync pr` — Read-only review of external pull requests, including drafts.
- The former `sync backlog` is retired as a separate command. A direct legacy request means the complete `sync issue` audit.
- `sync plan`: the full sync. This means `sync doc` + `sync web` + `sync issue` + `sync pr`. Any multilingual completeness rule that applies to a component sync target also applies to `sync plan`.

### Sync refill

Use `sync help` to list commands and `sync help refill` for this table. These are chat instructions. Only a direct publishing request authorizes Mycel-agent to create new issues. Help, `sync plan` and `sync issue` never trigger a refill.

| Command | Effect on available tasks |
| --- | --- |
| `sync refill` | Fill external-only from below 8 to 15 and open-pool from below 10 to 20. Evaluate each separately. |
| `sync refill dry` | Preview the default refill with no writes. |
| `sync refill external` | Fill only external-only to 15. |
| `sync refill open` | Fill only open-pool to 20. |
| `sync refill internal` | Fill only internal-only to 5. |
| `sync refill external 5` | Add up to 5 external-only tasks within the target. |

An explicit pool bypasses the minimum trigger. Any named pool accepts a positive integer limit. With 3 external tasks available, `sync refill external` can add 12. With 13 available, `sync refill external 5` can add only 2. Reject invalid arguments without writing. Follow the [manual refill rules](../AGENTS.md#manual-refill). Report any gap if fewer independent tasks qualify.

## 1. Scope

This plan applies to:

- [`ROADMAP.md`](project/ROADMAP.md)
- [`ROADMAP.zh-TW.md`](project/ROADMAP.zh-TW.md)
- [`ROADMAP.zh-CN.md`](project/ROADMAP.zh-CN.md)
- [`IMPLEMENTATION-CHECKLIST.en.md`](development/IMPLEMENTATION-CHECKLIST.en.md)
- [`IMPLEMENTATION-CHECKLIST.zh-TW.md`](development/IMPLEMENTATION-CHECKLIST.zh-TW.md)
- [`IMPLEMENTATION-CHECKLIST.zh-CN.md`](development/IMPLEMENTATION-CHECKLIST.zh-CN.md)
- [`docs/PROGRESS.md`](./PROGRESS.md)
- [`pages/progress.html`](../pages/progress.html)
- [`pages/zh-TW/progress.html`](../pages/zh-TW/progress.html)
- [`pages/zh-CN/progress.html`](../pages/zh-CN/progress.html)
- GitHub Issues, especially `ai-ready` task issues

It does not apply to:

- protocol wording that does not change implementation order or closure status
- purely visual homepage or support-page changes
- issue triage that does not change project planning state

## 2. Source-of-Truth Order

Use this source-of-truth order whenever surfaces disagree:

1. `docs/project/ROADMAP.md` and `docs/project/ROADMAP.zh-TW.md`
2. `docs/development/IMPLEMENTATION-CHECKLIST.*`
3. GitHub Issues
4. `docs/PROGRESS.md`
5. `pages/progress.html`
6. landing-page summaries or support-page references

Interpretation:

- `docs/project/ROADMAP.md` and `docs/project/ROADMAP.zh-TW.md` jointly own milestone order, phase boundaries, and build sequence. Keep the Simplified Chinese translation in sync with both.
- `docs/development/IMPLEMENTATION-CHECKLIST.*` owns section-level closure state and concrete implementation gates.
- GitHub Issues represent executable slices of the remaining gaps.
- `docs/PROGRESS.md`, `pages/progress.html`, and localized `pages/*/progress.html` summaries are derived surfaces and must not invent project state.

## 3. Surface Roles

### 3.1 `ROADMAP.*`

Use `docs/project/ROADMAP.md` and `docs/project/ROADMAP.zh-TW.md` to answer:

- what phase we are in now
- what comes next
- what the milestone sequence is
- what the current lane excludes on purpose

`docs/project/ROADMAP.*` should change when:

- milestone emphasis changes
- the repo moves from one phase boundary to another
- the main missing items in the current lane have materially changed

### 3.2 `IMPLEMENTATION-CHECKLIST.*`

Use the checklist files to answer:

- what is implemented
- what is still open
- what is partial versus closeable
- which readiness gates are blocked

The checklist should change when:

- a concrete implementation item is completed
- a previously open item becomes partial or closeable
- a readiness gate changes status

### 3.3 GitHub Issues

Use GitHub Issues to answer:

- what narrow work can be executed next
- which checklist gaps have actionable slices
- what can be delegated to bots or parallel contributors

Issues should not replace roadmap or checklist state. They should reflect it.

### 3.4 Pages Progress Surfaces

Use `docs/PROGRESS.md`, `pages/progress.html`, and localized `pages/*/progress.html` surfaces to answer:

- what a reader should understand quickly
- which milestone lane is active
- which checklist sections are mostly done, partial, or not started

Pages must stay summary-first. They should compress planning state, not define it.
When a Pages summary exists in multiple maintained languages, those localized variants should stay semantically aligned even if the phrasing is not word-for-word identical.
For localized Pages, a `sync web` review should also check visible UI labels such as section headings, stage labels, and status pills for stray source-language text.

## 4. Sync Rules

### 4.1 If milestone status changes

Update in this order:

1. all three editions of `docs/project/ROADMAP.*`
2. all three editions of `docs/development/IMPLEMENTATION-CHECKLIST.*`
3. `docs/PROGRESS.md`
4. `pages/progress.html` and localized `pages/*/progress.html`
5. open or close related GitHub Issues

Example:

- `M1` moves from “late partial” to “complete enough to start closing”
- `M2` becomes the clear active lane

### 4.2 If a checklist item closes without changing the phase

Update in this order:

1. `docs/development/IMPLEMENTATION-CHECKLIST.*`
2. related GitHub Issue status
3. `docs/PROGRESS.md` if section-level status changed
4. `pages/progress.html` and localized `pages/*/progress.html` if public summary wording changed

Example:

- `Implement snapshot parsing` becomes complete
- but the active roadmap lane remains the same

### 4.3 If a new actionable gap is discovered

Update in this order:

1. `docs/development/IMPLEMENTATION-CHECKLIST.*` if the gap is real and durable
2. open a GitHub Issue if the gap is narrow enough to execute
3. do not update `docs/project/ROADMAP.md` unless the milestone emphasis changed
4. update progress summaries only if section status materially changed, and keep all maintained Pages language variants aligned when those summaries change

### 4.4 If issue triage changes only execution shape

Update:

1. GitHub Issues only

Do not update roadmap, checklist, or pages if:

- the underlying project status did not change
- the work was only split into smaller issues
- labels or ownership changed without affecting closure state

### 4.5 If Pages wording changes only for readability

Update:

1. `docs/PROGRESS.md`
2. `pages/progress.html` and any maintained localized `pages/*/progress.html` counterparts

Do not change roadmap or checklist unless the underlying status changed.

## 5. GitHub Issue Mapping Rules

### 5.1 Issue source

Every planning-oriented implementation issue should map to one of:

- one checklist item
- one checklist sub-gap
- one milestone-close proof point

Avoid issues that span multiple unrelated checklist sections.

### 5.2 Recommended issue metadata

Each issue should include:

- the exact checklist section or roadmap milestone it supports
- the start files
- acceptance criteria
- verification commands
- non-goals

For bot-friendly issues, use:

- `ai-ready`
- `well-scoped`
- `tests-needed`
- `fixture-backed`
- `spec-follow-up` when applicable

### 5.3 Issue lifecycle

During `sync issue`, report open and available counts from the [issue selection report](AGENT-ENVIRONMENT.md#issue-selection). Trial targets are 8–15 external, 10–20 shared and 3–5 internal. Review early after three distinct new claims, an external merge or a prerequisite closure. Recheck affected plans and flag fewer than five unblocked plans. Follow [replenishment limits](../AGENTS.md#external-issue-replenishment). Read-only checks never publish issues. Review the trial on 2027-01-08.

Use this lifecycle:

1. open when the gap is real and actionable
2. keep open while the checklist item is still materially unclosed
3. close when the narrow acceptance criteria are satisfied
4. if broader checklist closure still remains, open follow-up issues instead of leaving the original issue vague

## 6. Pages Derivation Rules

### 6.1 `docs/PROGRESS.md`

This file is the Markdown summary source for the public progress view.

It should:

- restate the active lane
- compress milestone status
- compress checklist section status
- link back to roadmap and checklist authority

It should not:

- introduce milestone names that do not exist in `docs/project/ROADMAP.md`
- mark a checklist area complete if the checklist does not
- speculate about future phases beyond what roadmap already says

### 6.2 `pages/progress.html` and localized progress pages

These files should be treated as presentation layers over `docs/PROGRESS.md`.

When the planning state changes:

- update `docs/PROGRESS.md` first
- update `pages/progress.html` second
- update maintained localized `pages/*/progress.html` variants in the same batch

If there is disagreement, fix the HTML to match the Markdown summary, not the other way around. A `sync web` or `sync plan` pass that touches one maintained progress page should leave the sibling language variants semantically aligned before the batch is considered complete.
That review should include obvious localized-UI checks, especially headings, milestone card stage labels, and status-chip text, so content sync does not leave behind visible untranslated fragments.

## 7. Cadence

### 7.1 Event-driven updates

Update planning surfaces immediately when:

- a milestone meaningfully advances
- a checklist section changes state
- the active implementation lane changes

### 7.2 Commit-count refresh

Run `scripts/check-plan-refresh.py` to check the refresh schedule. For doc and web, the checker counts commits since the last change to each of the six roadmap and checklist files; the oldest update determines when a review is due. Issue uses its own audited first-parent clock.

Ownership:

- `agent_work_cycle.py end` checks cadence after a documentation task or a batch with recorded paths
- any agent can run `python3 scripts/check-plan-refresh.py` when planning a sync
- review affected docs in the same change and leave a planning note if another agent must follow up
- `sync doc` is due at 30 commits
- Run `sync issue` every 10 first-parent commits since the last `Sync-Issue: checked` line with its `Sync-Audit: #314 comment ID` reference. Run early on three distinct new claims, an external merge, or a prerequisite closure. Until a first combined audit is recorded, Issue is due. Old backlog-only markers and planning-file edits cannot reset this clock.
- [Tracker #314](https://github.com/MycelLayer/Mycel/issues/314) records completed PR audits directly. Only the combined Issue audit uses the [commit handoff](AGENT-ENVIRONMENT.md#sync-tracker-handoff). Both reconciliation and backlog coverage must be complete; incomplete or stale results do not earn a checkpoint.
- Run `sync pr` automatically only when at least 10 unreviewed external PRs are ready or the oldest of them has waited more than 12 hours. Include drafts in the audit but exclude them from both triggers. See [review queue rules](AGENT-ENVIRONMENT.md#pull-request-review).
- `sync web` is due at 50 commits

At each combined issue sync, check GitHub's native **Blocked by** relationships. Report blocked work and unblocked `[Plan]` issues awaiting review separately. Neither counts as available. Confirm prerequisite results on main, including after closures or reopenings, before [opening a task for claims](../AGENTS.md#planned-work-and-dependencies). Unknown dependency data keeps the audit incomplete.

If it reports `due`, refresh the reported surfaces:

- `docs/project/ROADMAP.md`
- `docs/project/ROADMAP.zh-TW.md`
- `docs/project/ROADMAP.zh-CN.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.en.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md`
- Markdown planning surfaces such as `docs/PROGRESS.md` when `sync doc` is due
- GitHub Issues reconciliation and the pool/dependency audit when `sync issue` is due
- GitHub Pages HTML summary surfaces such as `pages/progress.html` and non-issue landing-page wording when `sync web` is due
- maintained localized Pages variants should be checked for both semantic alignment and obvious untranslated UI text when `sync web` is due

in the next planning-sync batch, even if no single change forced an update.

## 8. Recommended Sync Workflow

For a meaningful implementation batch:

1. land the code and tests
2. update affected docs and leave a note for any remaining planning work that someone else must pick up
3. decide whether checklist status changed
4. decide whether roadmap emphasis changed
5. update GitHub Issues
6. update `docs/PROGRESS.md`
7. update `pages/progress.html`
8. run the relevant verification checks and review the cadence result at closeout

For a `sync plan` batch:

1. scan handoff mailboxes in this order:
   first, mailbox paths declared in the registry for active agents
   second, mailbox paths declared in the registry for paused agents
   third, mailbox paths declared in the registry for recently inactive agents that may still have unresolved planning notes
   fourth, fallback shared mailboxes such as `.agent-local/coding-to-doc.md` and `.agent-local/doc-to-coding.md` when they exist
2. ignore archived mailboxes unless a current mailbox explicitly points to an unresolved entry there
3. run the planning-refresh cadence checker
4. refresh Markdown planning surfaces such as `docs/project/ROADMAP.md`, `docs/development/IMPLEMENTATION-CHECKLIST.*`, `docs/PROGRESS.md`, and related README wording as needed
5. run the complete combined issue sync once (see below); never refill implicitly
6. update GitHub Pages HTML summary surfaces such as `pages/progress.html` and non-issue landing-page wording as needed
7. run `sync pr` as the separate PR audit using the shared observations as appropriate
8. ensure the GitHub Pages planning summary matches the refreshed roadmap/checklist/issues state

For a `sync doc` batch:

1. scan handoff mailboxes in this order:
   first, mailbox paths declared in the registry for active agents
   second, mailbox paths declared in the registry for paused agents
   third, mailbox paths declared in the registry for recently inactive agents that may still have unresolved planning notes
   fourth, fallback shared mailboxes such as `.agent-local/coding-to-doc.md` and `.agent-local/doc-to-coding.md` when they exist
2. ignore archived mailboxes unless a current mailbox explicitly points to an unresolved entry there
3. run the planning-refresh cadence checker
4. refresh Markdown planning surfaces such as `docs/project/ROADMAP.md`, `docs/development/IMPLEMENTATION-CHECKLIST.*`, `docs/PROGRESS.md`, and related README wording

For a `sync web` batch:

1. scan handoff mailboxes in this order:
   first, mailbox paths declared in the registry for active agents
   second, mailbox paths declared in the registry for paused agents
   third, mailbox paths declared in the registry for recently inactive agents that may still have unresolved planning notes
   fourth, fallback shared mailboxes such as `.agent-local/coding-to-doc.md` and `.agent-local/doc-to-coding.md` when they exist
2. ignore archived mailboxes unless a current mailbox explicitly points to an unresolved entry there
3. run the planning-refresh cadence checker
4. update GitHub Pages HTML summary surfaces such as `pages/progress.html` and non-issue landing-page wording

### Combined issue sync

1. Read current main, roadmap/checklist, all open issues and PRs/drafts; inspect relevant recent landed work, issue timelines, claims and native dependencies. Reconcile stale scopes/status against actual acceptance evidence; do not independently close reserved external work or supersede active owners. Record authorized corrections, unresolved items and limitations.
2. With the same observations, evaluate external claims under the [six-hour lease](CLAIM-LEASE.md). Materialize the first verified active comment claimant into an otherwise empty assignee list when possible and release only verified expired candidates. Preserve the original claim time, hold on assignment failure, and refresh inventory after authorized writes. Then audit all three pools: total open versus genuinely available, held, blocked, uncertain, overlap, plan promotion readiness and independence. Apply existing trial measurements and report gaps; no implicit refill or issue creation. An authorized external-merge closeout may refill under its separate policy. Recheck changed inventory before finalizing.
3. Only when both reconciliation and backlog audit are complete, post one Issue record to #314 with both attestations and evidence per [the handoff procedure](AGENT-ENVIRONMENT.md#sync-tracker-handoff). Record the checkpoint on the next ordinary verified main commit; do not manufacture an empty commit or claim completion from a partial audit. Doc/web and PR remain independent.

## 9. Anti-Drift Rules

Do not let these situations persist:

1. roadmap says the lane changed, but progress page still shows the old lane
2. checklist marks an item done, but the related issue remains open without a follow-up split
3. progress page claims a section is mostly done while the checklist is still mostly unchecked
4. issue titles drift into speculative work that the roadmap does not yet support
5. Pages introduce project status language not present in roadmap or checklist
6. landing-page contributor-entry links point at stale, closed, or no-longer-representative issues

## 10. Minimal Done Condition

Planning surfaces are considered in sync when all of the following are true:

- roadmap milestone wording matches the actual active lane
- checklist boxes reflect current implementation closure
- open issues correspond to real remaining gaps
- `docs/PROGRESS.md` matches roadmap and checklist summaries
- `pages/progress.html` matches `docs/PROGRESS.md`
- landing-page contributor-entry links still point at representative open starter issues

## 11. Current Practical Guidance for Mycel

Right now, use this concrete rule:

1. use `docs/project/ROADMAP.md` and `docs/project/ROADMAP.zh-TW.md` together for milestone order and current work
2. treat `docs/development/IMPLEMENTATION-CHECKLIST.*` as the closure authority
3. treat open `ai-ready` issues as narrow execution slices of checklist gaps
4. treat `docs/PROGRESS.md` and `pages/progress.html` as derived public summaries
5. treat README contributor guidance as Markdown-only doc copy; it should point readers at the GitHub issue list rather than curate starter issues there
6. treat contributor issue links in `pages/index.html` and localized landing pages as the public curated issue-entry surface during planning sync

This keeps roadmap, implementation closure, task queue, and public progress aligned without turning any one surface into an overloaded catch-all.
