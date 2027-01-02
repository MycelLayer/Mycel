# Bot Contributing Guide

This guide is for AI coding bots and other automation-oriented contributors working in this repository.

For the repo-wide model of how humans, issues, agents, verification, and planning sync fit together, start with [docs/AI-CO-WORKING-MODEL.md](./docs/AI-CO-WORKING-MODEL.md). This guide stays narrower and more execution-oriented.

Use it together with:

- [README.md](./README.md)
- [docs/DEV-SETUP.md](./docs/DEV-SETUP.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)
- [AGENTS.md](./AGENTS.md)
- [docs/AI-CO-WORKING-MODEL.md](./docs/AI-CO-WORKING-MODEL.md) for the higher-level human-plus-agent operating model
- [`.github/labels.yml`](./.github/labels.yml) for the repo-tracked bot/task label set
- [docs/LABELS.md](./docs/LABELS.md) for label meanings and recommended combinations
- [docs/MULTI-AGENT-COORDINATION.md](./docs/MULTI-AGENT-COORDINATION.md) for parallel issue ownership, file boundaries, and push discipline
- [docs/PLANNING-SYNC-PLAN.md](./docs/PLANNING-SYNC-PLAN.md) for keeping roadmap, checklist, issues, and Pages summaries aligned
- [`scripts/sync-labels.py`](./scripts/sync-labels.py) to apply tracked labels back to GitHub
- [`scripts/check-labels.py`](./scripts/check-labels.py) to verify GitHub labels still match the tracked set
- [`scripts/check-plan-refresh.py`](./scripts/check-plan-refresh.py) to check whether planning-surface refresh is due

## External first contributions

Independent contributors can start on `external-only` and `open-pool` issues. The first 24 hours after a shared issue opens are reserved for outside contributors. Leave `internal-only` to maintainers. Check assignees, comments and open PRs including drafts. Self-assign or leave a short claim with your scope if you cannot assign yourself. During `sync issue`, maintainers add the first verified active eligible comment claimant to the assignee list when possible. A valid comment claim already reserves the task; assignment does not restart the six-hour lease. Respect the first claim, then submit a PR from a fork. For `zero-setup` issues, use the GitHub web editor and the issue's verification steps. Include what you checked in the PR. Outside contributors do not run maintainer bootstrap, local registry/mailbox, safe-push or sync routines, including when a task needs a full toolchain. Use your own environment and the named verification steps. Maintainer agents must follow the [reservation rules](AGENTS.md#external-contributions).

**Claim lease:** an external claim can be released during `sync issue` after six hours without substantive progress or linked PR activity. An open linked PR, including a draft, protects your claim. Leave a short progress update if you need longer; you can reclaim a released task if free. See [the claim lease](docs/CLAIM-LEASE.md).

Outside contributors do not manage sync markers. Maintainers check [#314](https://github.com/MycelLayer/Mycel/issues/314) using the [handoff procedure](docs/AGENT-ENVIRONMENT.md#sync-tracker-handoff).

Maintainer agents follow [issue-first development](AGENTS.md#issue-first-development) before editing.

## Agent Onboarding

The default path is issue-driven: choose an eligible issue, verify ownership and scope, implement in your own fork, run its acceptance checks, and submit a linked PR. Read only the sources needed for the task. Maintainer and reviewer responsibilities are described in the [operating model](docs/AI-CO-WORKING-MODEL.md); they do not grant contributors access or approval authority.

For authorized maintainer sessions, start with [the workflow selector](AGENTS.md#choose-the-workflow) and [fresh solo checkout](docs/AGENT-ENVIRONMENT.md) (Git and Python 3.10+). The maintainer-only label, sync and issue-shaping commands below are not part of outside onboarding.

1. Read [README.md](./README.md) for scope and current positioning.
2. Read [ROADMAP.md](./docs/project/ROADMAP.md) and [IMPLEMENTATION-CHECKLIST.en.md](./docs/development/IMPLEMENTATION-CHECKLIST.en.md) for build order and closure targets.
3. Read [PROTOCOL.en.md](./docs/protocol/PROTOCOL.en.md) and [WIRE-PROTOCOL.en.md](./docs/protocol/WIRE-PROTOCOL.en.md) before changing protocol-facing behavior.
4. Read [`.github/labels.yml`](./.github/labels.yml) and [docs/LABELS.md](./docs/LABELS.md) before creating or triaging bot-ready issues.
5. Maintainers only: run [`scripts/sync-labels.py`](./scripts/sync-labels.py) only if GitHub labels need to be applied or refreshed.
6. Maintainers only: run [`scripts/check-labels.py`](./scripts/check-labels.py) if you need to verify that the tracked labels still match GitHub.
7. Maintainers only: run [`scripts/check-plan-refresh.py`](./scripts/check-plan-refresh.py) before or after a work batch if planning-surface cadence may be due.
8. Maintainers only: use [`.github/ISSUE_TEMPLATE/ai_ready_task.yml`](./.github/ISSUE_TEMPLATE/ai_ready_task.yml) and [docs/PROGRESS.md](./docs/PROGRESS.md) when shaping or selecting work.

This keeps scope, labels, and task shape aligned before implementation work starts.

Run this command for a machine-readable check of the full development environment.

```bash
scripts/check-dev-env.py --json
```

An optional `.agent-local/dev-setup-status.md` with `Status: ready` can save repeated checks within the same environment. Use [`.agent-local/DEV-SETUP-STATUS.example.md`](./.agent-local/DEV-SETUP-STATUS.example.md) as the format reference when the local file needs to be created or refreshed.

Recommended refresh command:

```bash
scripts/update-dev-setup-status.py --actor <role-id>
```

The JSON output includes:

- `status`
- `mode`
- `repo_root`
- `required_toolchain_channel`
- `minimum_rust`
- `checks[]`
- `error` when the check fails

Authorized maintainers needing a machine-readable planning-sync gate use:

```bash
scripts/check-plan-refresh.py --json
```

The JSON output includes:

- `status` (`ok`, `due`, or `failed`)
- `repo_root`
- `highest_commit_distance`
- `remaining_commits`
- `checks[]`
- `surfaces[]` with `doc`, `issue` and `web` commit clocks (Issue includes backlog and uses a 10-commit checkpoint)
- `pr_queue` for [external review triggers](docs/AGENT-ENVIRONMENT.md#pull-request-review) of at least 10 unreviewed ready PRs or a wait over 12 hours
- `pr_review` with [external PR candidates](docs/AGENT-ENVIRONMENT.md#pull-request-review) when checked
- `issue_events`, `issue_checkpoint` and `issue_history_incomplete` for combined issue cadence
- `backlog` with pool inventory, shortfalls and candidates when checked
- `due_surfaces[]`
- `error` when the script itself cannot complete

## What Kind of Work Fits This Repo Best

Mycel is easiest to contribute to when the work is:

- narrow in scope
- spec-aligned
- deterministic to verify
- tied to fixtures, tests, or explicit acceptance criteria

The best contribution shapes are usually:

1. close one protocol-to-code gap
2. add one verification rule with tests
3. extend one typed parsing surface
4. add one fixture-backed negative case
5. strengthen one replay, store, or selector invariant

Avoid broad cleanup or style-only churn unless it directly supports active implementation work.

## Read Order

Before changing code, read in this order:

1. [README.md](./README.md) for project scope
2. [ROADMAP.md](./docs/project/ROADMAP.md) for milestone order
3. [IMPLEMENTATION-CHECKLIST.en.md](./docs/development/IMPLEMENTATION-CHECKLIST.en.md) for closure targets
4. [PROTOCOL.en.md](./docs/protocol/PROTOCOL.en.md) and [WIRE-PROTOCOL.en.md](./docs/protocol/WIRE-PROTOCOL.en.md) for normative behavior
5. [RUST-WORKSPACE.md](./docs/development/RUST-WORKSPACE.md) for crate layout
6. [fixtures/README.md](./fixtures/README.md) and [sim/README.md](./sim/README.md) for verification surfaces

If a change touches accepted-head behavior or governance semantics, also read:

- [docs/design-notes/DESIGN-NOTES.client-non-discretionary-multi-view.en.md](./docs/design-notes/DESIGN-NOTES.client-non-discretionary-multi-view.en.md)
- [docs/design-notes/DESIGN-NOTES.two-maintainer-role.en.md](./docs/design-notes/DESIGN-NOTES.two-maintainer-role.en.md)

## Where To Start

If you need a starting point, prefer tasks in these areas:

1. `crates/mycel-core/src/protocol.rs`
   Typed parsing, field-shape checks, logical-ID and derived-ID handling.
2. `crates/mycel-core/src/verify.rs`
   Canonicalization, derived-ID recomputation, signature checks, replay validation.
3. `apps/mycel-cli/tests/`
   Narrow smoke coverage that proves current CLI behavior stays aligned with shared core behavior.
4. `fixtures/`
   Deterministic regression inputs and negative validation cases.
5. `sim/`
   Validation and reporting coverage around deterministic simulator workflows.

## What To Avoid

Do not assume these are welcome unless the task explicitly requires them:

- broad architectural rewrites
- speculative protocol expansion
- backward-compatibility shims
- large CLI UX redesigns
- mixing unrelated refactors with behavior changes
- introducing discretionary local policy into accepted-head behavior

## Preferred Task Format

This repo works best when work is framed with:

1. one problem statement
2. one narrow scope boundary
3. one or two primary files
4. one verification command set
5. explicit non-goals

Example:

- Problem: `snapshot` objects are not yet handled through the shared typed parser.
- Scope: update shared parsing and the direct tests around it only.
- Files: `crates/mycel-core/src/protocol.rs`, `crates/mycel-core/tests/...`
- Verify: `cargo test -p mycel-core`
- Non-goals: CLI UX changes, wire protocol work, store schema changes

## Verification Expectations

Contributions are much more likely to be useful if they end with deterministic verification.

Common commands:

```bash
cargo test -p mycel-core
cargo test -p mycel-cli
cargo run -p mycel-cli -- validate fixtures/object-sets/minimal-valid/fixture.json --json
cargo run -p mycel-cli -- object inspect <path> --json
cargo run -p mycel-cli -- object verify <path> --json
./sim/negative-validation/smoke.py --summary-only
```

Prefer adding or updating tests close to the shared core instead of relying only on CLI-level coverage.

## Acceptance Style

Good contributions in this repo usually satisfy most of the following:

- one spec or checklist item is more clearly closed than before
- behavior is deterministic
- fixtures or tests prove the change
- unrelated files are left alone
- follow-up work is explicit instead of hidden

## If the Spec Is Ambiguous

Do not silently invent protocol behavior.

If a task depends on an ambiguous rule:

1. point to the exact spec or design-note section
2. describe the conflicting interpretations
3. choose the most conservative implementation only if the task explicitly requires progress now
4. otherwise leave the ambiguity visible for maintainers to resolve

## Best Next Tasks for Bots

The most bot-friendly heavy tasks in this repo are usually:

1. closing typed object-family coverage
2. extracting shared canonical helpers from verification code
3. tightening object-field strictness and negative tests
4. strengthening replay and store rebuild coverage
5. preparing narrow wire-validation primitives without widening full sync scope
