# GitHub Label Guide

Status: draft

This page explains the tracked bot/task labels defined in [`.github/labels.yml`](../.github/labels.yml).

Use these labels together with:

- [BOT-CONTRIBUTING.md](../BOT-CONTRIBUTING.md)
- [`.github/ISSUE_TEMPLATE/ai_ready_task.yml`](../.github/ISSUE_TEMPLATE/ai_ready_task.yml)
- [`scripts/sync-labels.py`](../scripts/sync-labels.py)
- [`scripts/check-labels.py`](../scripts/check-labels.py)

## Source of Truth

The repo-tracked source for custom bot/task labels is:

- [`.github/labels.yml`](../.github/labels.yml)

Sync and verify with:

- `scripts/sync-labels.py` for syncing tracked labels
- `scripts/check-labels.py` for verifying tracked labels against GitHub

## Label Meanings

### `planned`

Add this label when creating a `[Plan]` issue. It covers both blocked work and plans awaiting maintainer review. Keep the issue unassigned and outside the task pools. Topic labels such as `tests-needed` can coexist with `planned`. Leave off `ai-ready`.

Use GitHub Relationships for prerequisites. Closing the last prerequisite leaves the plan pending review. At [promotion](../AGENTS.md#planned-work-and-dependencies), replace `planned` with one pool label and change the title prefix last. The `[Plan]` prefix remains the signal used by the backlog tooling.

### `ai-ready`

Use when an issue is ready for direct bot execution.

Expected shape:

- clear problem statement
- explicit scope
- verification commands
- concrete acceptance criteria

### `well-scoped`

Use when the task is tightly bounded.

Typical signs:

- one subsystem
- a small set of files
- limited side effects
- low ambiguity about what “done” means

### `external-only`

Reserve the issue for outside contributors. This takes precedence over `ai-ready` for internal task selection. The reservation stays active until an external contribution resolves it or a maintainer explicitly releases it. See the [reservation rules](../AGENTS.md#external-contributions).

### `zero-setup`

Use for tasks that can be completed and verified entirely in GitHub. Specify the files, reference material and preview checks in the issue. This describes the setup required and can be combined with `external-only`.

### `heavy-lift`

Use when the task is substantial even if it is still well-scoped.

Typical signs:

- multiple related steps
- non-trivial refactor or closure work
- likely more than a quick patch

Do not use this for tiny cleanup or simple docs edits.

### `spec-follow-up`

Use when the task directly closes a gap from:

- `PROTOCOL`
- `WIRE-PROTOCOL`
- `ROADMAP`
- `IMPLEMENTATION-CHECKLIST`
- relevant design notes

This label is especially useful for protocol-to-code closure tasks.

### `tests-needed`

Use when the task should not be considered complete without new or updated:

- unit tests
- smoke tests
- negative tests
- fixture-backed regression coverage

This should often accompany code-path changes.

### `fixture-backed`

Use when checked-in fixtures should drive, reproduce, or verify the task.

This is especially useful for:

- validation rules
- parser strictness
- replay behavior
- negative cases

### `blocked-by-spec`

Use when implementation should pause until a clearer spec or design decision exists.

Typical signs:

- conflicting interpretations
- missing normative rule
- unclear profile or governance semantics

Prefer this over pushing speculative implementation into code.

### `periodic-review`

Use for the recurring [mature tool review](MATURE-TOOL-REVIEW-FLOW.md).
The issue template and the scheduled workflow both request this label.

### `code-quality-hotspot`

Use for the [hotspot report](../.github/workflows/hotspot-report.yml) that
tracks large files, long functions and repeated literals.

## Recommended Combinations

Common issue label combinations:

- `ai-ready` + `well-scoped`
  For narrow tasks with a clear entry point.
- `ai-ready` + `well-scoped` + `tests-needed`
  For small implementation tasks that must land with coverage.
- `ai-ready` + `heavy-lift` + `spec-follow-up`
  For larger protocol-to-code closure work.
- `ai-ready` + `fixture-backed` + `tests-needed`
  For validation and regression tasks driven by checked-in examples.
- `blocked-by-spec`
  Use alone or with minimal context labels when code work should wait.

## Quick Issue Searches

Open-issue searches for common label combinations (pull requests excluded):

- [Open plans awaiting prerequisites or review](https://github.com/MycelLayer/Mycel/issues?q=is%3Aissue+is%3Aopen+label%3Aplanned)
- [Narrow AI-ready tasks (`ai-ready` + `well-scoped`)](https://github.com/MycelLayer/Mycel/issues?q=is%3Aissue+is%3Aopen+label%3Aai-ready+label%3Awell-scoped) — bounded tasks with a clear entry point.
- [Fixture-backed test tasks (`tests-needed` + `fixture-backed`)](https://github.com/MycelLayer/Mycel/issues?q=is%3Aissue+is%3Aopen+label%3Atests-needed+label%3Afixture-backed) — validation and regression work backed by checked-in fixtures.
- [Tasks waiting on a spec decision (`blocked-by-spec`)](https://github.com/MycelLayer/Mycel/issues?q=is%3Aissue+is%3Aopen+label%3Ablocked-by-spec) — implementation paused until a normative rule or design decision is settled.

## Practical Rule

If you are unsure:

1. always keep `ai-ready` on the AI-ready task template
2. add `well-scoped` when boundaries are tight
3. add `tests-needed` when verification must expand
4. add `fixture-backed` when fixtures should carry the proof
5. add `spec-follow-up` when the issue exists to close documented planning or spec debt
6. switch to `blocked-by-spec` when implementation would otherwise guess
