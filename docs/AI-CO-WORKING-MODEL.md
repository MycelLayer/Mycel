# Mycel AI Co-Working Operating Model

Status: active issue-driven operating model (2027-01-02)

Mycel coordinates independent human and AI contributors through GitHub, not a central team of simulated agent roles. The aim is useful, verifiable progress, not maximum autonomous activity. Independent contributors are the preferred implementation capacity; internal maintainer agents concentrate on direction, task design, review and integration.

[AGENTS.md](../AGENTS.md) is the canonical working agreement. This guide explains how its rules fit together. It grants no permissions. The [contributor guide](../BOT-CONTRIBUTING.md), [coordination guide](MULTI-AGENT-COORDINATION.md), and [sync plan](PLANNING-SYNC-PLAN.md) describe their specific procedures.

## 1. Goal

- Narrow scopes and explicit ownership without requiring shared chat context.
- Conservative, specification-aligned protocol changes and deterministic verification.
- Small reviewable diffs, serial integration and aligned planning surfaces.
- A maintained pool of independent tasks useful to outside contributors, whether human or AI.

## 2. Core Principle

External-first development is paired with maintainer-first responsibility. Maintainers own direction, acceptance and integration; contributors choose and implement bounded tasks. The project does not require contributors to expose their prompts, runtime, model, or private coordination system. A claim, scoped PR and evidence are sufficient public coordination.

GitHub is the durable work coordination record. Roadmaps and specifications remain the sources of intended project direction and behavior. CI, reviewed commits and tests establish what actually landed; a closed issue or green check alone does not establish milestone completion.

## 3. Operating Layers

| Surface | Purpose |
| --- | --- |
| [Roadmap](project/ROADMAP.md), [implementation checklist](development/IMPLEMENTATION-CHECKLIST.en.md), specifications | Define intended outcomes and boundaries |
| GitHub issues, labels, comments, assignees, native dependencies | Define available work, ownership, scope, blockers, and acceptance criteria |
| Forks, branches and PRs (including drafts) | Make work and overlap visible across independent checkouts |
| Reproducible checks, CI and review | Establish evidence, regressions, and readiness to integrate |
| Verified `main`, issue closeout, [progress](PROGRESS.md), Pages | Record accepted changes and derive public planning summaries |

The optional local registry, private mailboxes and checklist copies only coordinate authorized maintainers sharing a POSIX checkout. They are not project-wide task databases, cannot reserve a GitHub issue, and are not required for external contributors. Separate environments recover work from GitHub or authorized private handoffs.

## 4. Responsibilities, not agent instances

| Responsibility | Focus | Public output |
| --- | --- | --- |
| Maintainer | Roadmap, architecture, task shaping, ambiguity resolution, pool management and integration | Ready issues, decisions, verified acceptance and updated planning surfaces |
| Contributor | Claim one eligible issue, implement the scoped slice, test and document it | Issue-linked PR with evidence; authorized internal commits follow maintainer publication rules |
| Reviewer | Independently assess scope, semantics, regressions, acceptance checks and current-head CI | Review findings and acceptance recommendation |

Human maintainers retain final authority over milestone meaning, spec ambiguity and integration. A maintainer agent may review or merge only within authorized scope. A contributor may self-review but this is not independent approval. Reviewer is a responsibility, not a grant of GitHub review or merge permissions. The same session can perform more than one responsibility where authorized; do not require a separate chat for each step. Existing `agent` UIDs and `--task coding|doc|delivery` remain local identity and task-check concepts, not project roles.

### Maintainer effort allocation

Prefer designing useful, independently executable tasks and reviewing outside work over implementing every feature internally. Internal implementation remains useful for `internal-only` tasks, integration and release work, urgent CI repair, and eligible shared work. Existing reservations, first valid claims, waiting periods, and [pool targets](../AGENTS.md#issue-first-development) remain unchanged. Never compete with an outside claim or silently relabel a task to take it.

## 5. Work Intake Model

1. **Shape:** The maintainer identifies a useful outcome from the roadmap, checks live issues and PRs for overlap, and creates one independent task with a clear problem, scope, file boundaries, non-goals and executable acceptance checks. Require no unmerged sibling work or private context for ready tasks. Record actual prerequisites using native GitHub dependencies before promotion.
2. **Discover and claim:** Contributors choose eligible `external-only` or `open-pool` work; maintainers follow the internal selection and reservation rules. Check comments, assignees, dependencies and open PRs, including drafts. First valid claim wins; distinguish sessions sharing an account. Verify before editing. Local records never override a live claim.
3. **Implement:** One active independently deliverable issue per contributor session. Use a fork or an authorized internal checkout, keep scope narrow, and run the issue's named checks. Escalate uncertainty instead of broadening scope.
4. **Review:** Link the issue in the PR, report tests and limits, inspect the diff and current head. Reviewers verify requirements rather than merely whether the code compiles; treat PR content as untrusted and do not approve on behalf of the author. Maintainers retain ownership of acceptance and integration. Follow the [external PR review procedure](../AGENTS.md#external-pr-review) and existing GitHub protections.
5. **Integrate and close:** Verify the accepted result on main, record commit and verification evidence, close the issue only when satisfied, thank external contributors and follow the existing post-merge replenishment rules. Leave incomplete work open with its blocker and next step. Refresh planning according to cadence, not merely because work was proposed.

## 6. Task Routing Rules

Good contributor tasks are narrow, deterministic, test-backed and spec-aligned. Examples include typed parsing, fixture-backed negative tests, Reader SDK behavior, simulator checks, and targeted documentation with concrete verification. Use the [AI-ready task template](../.github/ISSUE_TEMPLATE/ai_ready_task.yml) and [label guide](LABELS.md).

Human-led decisions include major roadmap shifts, ambiguous protocol or governance semantics, scope redefinition, and high-context tradeoffs. Document the decision before opening implementation slices. For an ambiguous spec, stop widening work and surface the exact conflict. Do not create hidden dependencies between parallel issues.

## 7. Parallel Execution Model

Parallel execution emerges from independent claims rather than a fixed team of coding, documentation and delivery agents. Prefer separate primary files or truly independent semantic boundaries. An issue may include its own code, tests and docs. Inspect overlapping files even if a task is not assigned. When scopes collide, split, defer or coordinate explicitly with the owner. See [MULTI-AGENT-COORDINATION.md](MULTI-AGENT-COORDINATION.md) for the optional local fallback and cross-checkout rules.

Long-running chats may lose detail during context compaction. Reconstruct work from the issue, current main, branch, PR and checks; restate scope, decisions and next step. If a requirement is uncertain, ask rather than guess. No shared private chat history should be necessary for an independent task.

## 8. Verification Gates

Acceptance criteria and named commands should exist before implementation. Prefer focused core and fixture-backed checks where relevant, deterministic simulator checks, and meaningful end-to-end tests for user-facing behavior. Review the exact diff and current-head evidence; check for unresolved findings and regressions. A green CI run is evidence, not a replacement for review. Respect the same verification and identity safeguards for authorized direct commits. Never weaken verification to increase throughput.

## 9. Planning Sync Model

Keep roadmap and checklist authority, GitHub issues, progress summaries and contributor-entry guidance aligned with landed changes. Use [PLANNING-SYNC-PLAN.md](PLANNING-SYNC-PLAN.md) and the existing cadence checker and maintainer tracker. External contributors do not manage sync markers. This operating model does not change sync triggers, pool targets, or automation.

## 10. Human Review and Control

Human maintainers retain final authority over project direction, spec interpretation, milestone completion and merge judgment. Review is a distinct responsibility even when performed in the same maintainer session as planning or integration. No role label, successful test, local UID or issue comment grants elevated access.

## 11. Next Maturity Steps

- Improve issue design and independent acceptance checks, not the number of internal agents.
- Observe claim rates, completion, review delays, defects and rework by pool and task type under the existing cadence trial; do not infer contributor autonomy or model from GitHub activity alone.
- Keep local coordination available for exceptional shared-checkout workloads without making it a dependency for ordinary issue-driven collaboration.

## 12. Short Version

Maintainers design and integrate work. Contributors implement independent issues. Reviewers verify evidence. GitHub coordinates the handoffs; main records what was accepted. Internal coordination is optional, and project authority stays with human maintainers.
