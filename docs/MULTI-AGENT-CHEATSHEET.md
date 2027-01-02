# Multi-Agent Cheat Sheet

Status: active maintainer quick reference

Use this as the short maintainer view of [MULTI-AGENT-COORDINATION.md](./MULTI-AGENT-COORDINATION.md).

## Default: GitHub-first

- Maintainer: define independent ready issues, resolve ambiguity, review and integrate. Prefer outside implementation and respect pool reservations.
- Contributor: verify an eligible claim, implement the narrow slice, run the named checks and submit a linked PR from your fork (or an authorized internal commit).
- Reviewer: independently check scope, correctness, current-head evidence and regressions. Only authorized maintainers accept and merge; self-check is not independent approval.

Issues, PRs (including drafts), CI and verified main coordinate work across clones; local tracking does not replace those records. Outside contributors follow [BOT-CONTRIBUTING.md](../BOT-CONTRIBUTING.md), without local maintainer tooling.

## Optional shared-checkout coordination

Start with [Choose the workflow](../AGENTS.md#choose-the-workflow). Discussion and standalone read-only reviews skip the tracked cycle. An authorized solo maintainer uses [solo startup](AGENT-ENVIRONMENT.md). The registry, commands and mailbox steps below apply only to actual shared POSIX coordination or local takeover.

Tracked registry spec: [AGENT-REGISTRY.md](./AGENT-REGISTRY.md)

Tracked mailbox spec: [AGENT-HANDOFF.md](./AGENT-HANDOFF.md)

Tracked delivery runbook: [DELIVERY-WORKFLOW.md](./DELIVERY-WORKFLOW.md)

Local registry file:

- `.agent-local/agents.json`

Local mailbox files:

- `.agent-local/mailboxes/<agent_uid>.md`
- example template: `.agent-local/mailboxes/EXAMPLE-planning-sync-handoff.md`
- resolution template: `.agent-local/mailboxes/EXAMPLE-planning-sync-resolution.md`
- continuation template: `.agent-local/mailboxes/EXAMPLE-work-continuation-handoff.md`
- fallback: `.agent-local/coding-to-doc.md`
- fallback: `.agent-local/doc-to-coding.md`

## Agent Roles

The local registry uses one `agent` identity independently of project responsibilities. Each chat has a stable UID, a reusable display label such as `agent-2`, a private mailbox and a specific scope. The [shared task checklist](ROLE-CHECKLISTS/README.md) follows the selected task.

| Work | Task | Before editing |
| --- | --- | --- |
| Product code, tests or mixed changes | `coding` | Check completed CI and choose focused tests. |
| CI, process or release work | `delivery` | Check completed CI and identify the failing step. |
| Documentation only | `doc` | Check the sources and relevant planning notes. |

## Identity Model

Use the UID in scripts and commit trailers. A display label can be reused after its lease expires. Check active peers before selecting files. Independent work may run concurrently. Serialize commits and pushes.

## Tracked work

```sh
# A new tracked chat opens batch 1.
python3 scripts/agent_bootstrap.py --coordinated --model-id <model_id> --task coding --scope "fix parser"
# Record the paths you changed. Verify and publish your own commit as authorized.
python3 scripts/agent_work_cycle.py record-paths <agent_uid> <path>...
python3 scripts/agent_work_cycle.py end <agent_uid>
# The same chat starts another batch with its original identity.
python3 scripts/agent_work_cycle.py begin <agent_uid> --task doc --scope "update guide"
```

Keep local progress under `.agent-local/agents/<agent_uid>/checklists/`. If `end` reports a pending check, fix it and retry the same batch. Review planning cadence after documentation or recorded changes. See [AGENTS.md](../AGENTS.md) for the full Git and verification rules.

## Takeover

- A returning chat uses `resume-check` and, if necessary, `recover` with its own UID.
- A different chat uses `takeover` on a stale scope and receives a new UID. Read the source mailbox before acting.
- Resolve any scope overlap with a live owner first. If `origin/main` moves, fetch and rebase only your own commits.

## Issue first

Review PRs, find or open an independent issue, verify the claim, then edit. Check [pool rules and exceptions](../AGENTS.md#issue-first-development). A local registry claim alone cannot reserve a GitHub issue.

## Milestone Batch Done

A milestone batch is done only when:

1. batch scope is explicit
2. acceptance criteria are satisfied
3. named verify commands passed
4. latest relevant CI stayed green
5. issue/PR closeout records the evidence and follow-up; local handoff only if needed for shared-checkout work

Use this mini-template:

- Scope:
- Acceptance criteria:
- Verify commands:
- CI status:
- Remaining follow-up:

## Fast Triage

Good parallel split:

- one agent on `protocol.rs`
- one agent on `verify.rs`
- one agent on fixture-backed or simulator-backed tests
- one agent on docs / issue shaping / workflow maintenance

Bad parallel split:

- two agents both changing `protocol.rs`
- two agents both changing `verify.rs`
- one agent changing core behavior while another edits the same tests for a different reason

## Required Handoff

Use one continuation for a blocked or unfinished scope. Add a separate planning note when someone else needs to follow up. Completed solo work needs no note. [AGENT-HANDOFF.md](AGENT-HANDOFF.md) covers slot replacement, scope matching and cleanup.
