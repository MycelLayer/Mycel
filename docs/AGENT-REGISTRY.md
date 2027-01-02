# Agent Registry Protocol

Status: active local-registry protocol for multi-agent coordination

Use this optional protocol only for authorized maintainer `--coordinated` work in a shared POSIX checkout. GitHub issues and PRs, not registry records, coordinate independent contributors and define cross-checkout ownership. [Solo startup](AGENT-ENVIRONMENT.md) reads an existing registry to detect active peers and creates no registry files. A different clone will need published GitHub context or a private handoff.

The local registry lives in `.agent-local/agents.json`.

The current protocol uses a split identity model:

- `agent_uid`: the true agent identity, never reused
- `display_id`: the human-readable short id such as `agent-1`, which may be recycled

## Command Surface

Recommended startup and lifecycle tools:

- `scripts/agent_bootstrap.py --coordinated` to claim a local UID and open batch 1
- `scripts/agent_registry.py` for agent claim, startup confirmation, lifecycle state, recovery, takeover, cleanup, and checklist management
- `scripts/agent_registry_reconcile.py` for stale-active liveness inspection and optional registry downgrade based on persisted workcycle evidence plus Codex session metadata
- `scripts/agent_work_cycle.py` for tracked per-command activity transitions via `begin` / `end`
- `scripts/agent_timestamp.py` for canonical timestamp lines when no registry transition is needed

Transition note:

- write commands are now uid-first internally
- the current CLI still accepts either `agent_uid` or the current `display_id` as `<agent-ref>` during the transition
- once a stale agent has released its `display_id`, that old chat must use `agent_uid` to `resume-check` or `recover`

## Role Model

Each tracked chat owns one `agent` identity; it is not a contributor, maintainer or reviewer permission or responsibility assignment. Multiple chats can choose the same task. Coordinate by scope, issue and file ownership. See [AGENTS.md](../AGENTS.md) for when to start tracking and the [agent checklist](ROLE-CHECKLISTS/README.md) for the checks selected by each task.

```sh
python3 scripts/agent_bootstrap.py --coordinated --model-id <model_id> --task doc --scope "planning sync"
# After completing that batch, the same chat can take a different task.
python3 scripts/agent_work_cycle.py begin <agent_uid> --task delivery --scope "CI triage"
```

New claims allocate `agent-N` and default to `coding`. At bootstrap or `claim`, the positional values `coding`, `delivery` and `doc` still select a task. `auto` no longer assigns work according to which agents are online. Conflicting task arguments fail before allocating an identity. A later `begin` keeps the current task unless `--task` is supplied.

An existing registry needs no bulk rewrite. A legacy agent can finish its current checklist. At its next `start` or `begin`, the tool derives its task from the former role and preserves its UID, display history and mailbox. Takeover allocates a fresh UID and inherits the source task.

## Registry Shape

The local registry must be valid JSON and use this top-level shape:

```json
{
  "version": 2,
  "updated_at": "2026-03-12T12:00:00+0800",
  "agent_count": 2,
  "agents": [
    {
      "agent_uid": "agt_a1b2c3d4",
      "role": "agent",
      "task": "coding",
      "current_display_id": "agent-1",
      "display_history": [
        {
          "display_id": "agent-1",
          "assigned_at": "2026-03-12T11:00:00+0800",
          "released_at": null,
          "released_reason": null
        }
      ],
      "assigned_by": "user",
      "assigned_at": "2026-03-12T11:00:00+0800",
      "confirmed_by_agent": true,
      "confirmed_at": "2026-03-12T11:01:00+0800",
      "last_touched_at": "2026-03-12T11:10:00+0800",
      "inactive_at": null,
      "paused_at": null,
      "status": "active",
      "scope": "forum inbox sync",
      "files": [],
      "mailbox": ".agent-local/mailboxes/agt_a1b2c3d4.md",
      "recovery_of": null,
      "superseded_by": null
    },
    {
      "agent_uid": "agt_e5f6g7h8",
      "role": "agent",
      "task": "doc",
      "current_display_id": "agent-2",
      "display_history": [
        {
          "display_id": "agent-2",
          "assigned_at": "2026-03-12T11:05:00+0800",
          "released_at": null,
          "released_reason": null
        }
      ],
      "assigned_by": "user",
      "assigned_at": "2026-03-12T11:05:00+0800",
      "confirmed_by_agent": true,
      "confirmed_at": "2026-03-12T11:06:00+0800",
      "last_touched_at": "2026-03-12T11:15:00+0800",
      "inactive_at": null,
      "paused_at": null,
      "status": "active",
      "scope": "registry design note",
      "files": [],
      "mailbox": ".agent-local/mailboxes/agt_e5f6g7h8.md",
      "recovery_of": null,
      "superseded_by": null
    }
  ]
}
```

### Required Fields

Top level:

- `version`
- `updated_at`
- `agent_count`
- `agents`

Per agent:

- `agent_uid`
- `role` (new entries use `agent`)
- `task` (optional on legacy entries)
- `current_display_id`
- `display_history`
- `assigned_by`
- `assigned_at`
- `confirmed_by_agent`
- `confirmed_at`
- `last_touched_at`
- `inactive_at`
- `paused_at`
- `status`
- `scope`
- `files`
- `mailbox`
- `recovery_of`
- `superseded_by`

Allowed `status` values:

- `active`
- `inactive`
- `paused`
- `blocked`
- `done`

Field rules:

- `agent_uid` is the registry primary key
- `current_display_id` may be `null`
- if `current_display_id != null`, it must be unique across all agents
- `display_history` must be ordered by time, and its latest record represents the most recent slot assignment
- mailbox paths should be uid-based, not display-id-based
- `agent_count` must match the number of entries in `agents`
- `confirmed_by_agent` must be `true` before tracked work starts
- `inactive_at` should be non-null only when `status == "inactive"`
- `paused_at` should be non-null only when `status == "paused"`

Status interpretation:

- `active` means the registry currently believes the chat is in an open command cycle
- `inactive` means the registry believes the last command cycle ended cleanly
- `paused` means the work is intentionally parked and should not be resumed implicitly
- handoff content is never the canonical source for `active` / `inactive`; it is only coordination detail
- Codex sqlite or rollout data is not the canonical state by itself; it is liveness evidence that may justify reconciling a stale registry entry

`scripts/agent_registry.py` writes timestamps in `Asia/Taipei (UTC+8)` using the `+0800` offset form.

## Identity Model

`agent_uid` and `display_id` do different jobs:

- `agent_uid` is the stable identity for the chat
- `display_id` is the current short slot shown to humans

Practical implications:

- `display_id` may be recycled after stale slot release
- `agent_uid` must not be recycled
- a reopened old chat is the same agent only if it still has the same `agent_uid`
- a different chat taking over the work must get a fresh `agent_uid`

## Mailbox Rule

The registry tells agents who exists. Mailboxes carry the actual messages.

Recommended mailbox pattern:

- `.agent-local/mailboxes/<agent_uid>.md`
- copyable planning-sync example: `.agent-local/mailboxes/EXAMPLE-planning-sync-handoff.md`
- copyable planning-sync resolution example: `.agent-local/mailboxes/EXAMPLE-planning-sync-resolution.md`
- copyable work-continuation example: `.agent-local/mailboxes/EXAMPLE-work-continuation-handoff.md`

Fallback shared mailboxes such as `.agent-local/coding-to-doc.md` and `.agent-local/doc-to-coding.md` may still be used if the team explicitly wants them, but the registry remains the source of truth for task ownership.

Use a continuation when another session must resume unfinished work, including a blocked closeout. Leave a planning note when another agent needs to act on landed changes. A completed solo task can close without either. See [AGENT-HANDOFF.md](AGENT-HANDOFF.md) for the two independent slots.

Before a planning sync, check relevant notes against the Git history. Before a takeover, read the source mailbox and confirm the scope is available.

## Planning Sync Handoff

Use the [planning request](../.agent-local/mailboxes/EXAMPLE-planning-sync-handoff.md) and [resolution](../.agent-local/mailboxes/EXAMPLE-planning-sync-resolution.md) examples for separate planning follow-up.

Include changed files, verification and remaining work. A continuation also needs the current state and a concrete next step. Use `scripts/mailbox_handoff.py create` to supersede a previous note of the same kind. Use `close` with the exact source UID, template and scope once the work has been absorbed.

Mailbox retention and cleanup policy:

- active working-set mailboxes stay in `.agent-local/mailboxes/`
- the three tracked mailbox examples are exempt from cleanup
- once an agent entry has been removed from `.agent-local/agents.json`, its uid-based mailbox becomes an orphaned mailbox candidate
- orphaned uid-based mailboxes older than 3 days should be deleted; there is no archive step
- `scripts/agent_work_cycle.py end` auto-runs mailbox orphan cleanup for stale uid-based mailboxes older than the retention window
- `scripts/agent_work_cycle.py end` auto-runs checklist cleanup for retained agents and keeps only the most recent workcycle checklist batches per agent
- use `scripts/mailbox_gc.py` when you need to inspect mailbox references directly or run mailbox cleanup outside the normal work-cycle closeout path
- use `scripts/agent_checklist_gc.py` when you need to inspect checklist retention directly or run checklist cleanup outside the normal work-cycle closeout path
- shared fallback mailbox files should stay small; each shared fallback file is limited to `1024` bytes
- shared fallback mailbox files outside `.agent-local/mailboxes/` are not touched by `scripts/mailbox_gc.py`; remove those only with an explicit team decision

## Startup Gate

No agent may start tracked work until all of the following are true:

1. the entry exists
2. the entry has a valid `agent_uid`
3. the entry has a valid `role`
4. the entry has `assigned_by`, `assigned_at`, `scope`, and `mailbox`
5. the agent has set `confirmed_by_agent = true`
6. the entry has a non-null `confirmed_at`
7. the entry still has a `current_display_id`

Follow the [shared startup sequence](../AGENTS.md#new-chat-bootstrap). Run claim, start and begin in order through the bootstrap wrapper. Reconcile potentially stale active entries before considering a takeover. Review relevant inactive notes and leave any active owner in control.

## Workflow

For shared per-cycle workflow rules, treat [`AGENTS.md`](../AGENTS.md) as the
canonical source.

Registry-specific workflow additions:

1. before starting tracked work, read `.agent-local/agents.json`
2. confirm the current scopes and active peers
3. use the mailbox declared in the registry for coordination
4. if you need only the timestamp line without the registry change, use `scripts/agent_timestamp.py` and paste the emitted line directly; do not hand-write, reformat, or replace it with dual-timezone text
5. when longer-lived coordination changes are needed, use the registry tool to pause or stop the tracked agent state
6. when an agent wants a refreshable task list, use the registry tool to materialize one; by default it writes `.agent-local/agents/<agent_uid>/work-checklist.md` with Markdown `[X]` / `[ ]` items plus stable hidden `item-id` markers
7. to update one checklist line quickly from automation or a terminal command, use the registry tool's checklist-marking support
8. treat `paused` as a medium-term parking state, not an indefinite one; if the work should live longer than the paused lease, plan for a later `takeover` or close it as `done`

If two agents would touch the same primary file or issue, one must narrow scope or pause before proceeding.

## Activity Lease

The registry tracks implementation and coordination work. For discussion and
standalone read-only review, follow [Choose the workflow](../AGENTS.md#choose-the-workflow).
A pending `end` leaves the batch active. Fix the failed check and retry the
same command. Only successful validation triggers `finish` and the closing
timestamp. Keep routine timestamps in the work log.

Rules:

1. `touch` marks the current command cycle as active
2. `finish` marks the agent inactive for that command cycle
3. once an entry stays `inactive` for at least one hour, it becomes stale
4. when an entry becomes stale, its `display_id` is released and `current_display_id` becomes `null`
5. while the stale entry is still retained, the old chat must use `resume-check` and then `recover` by `agent_uid`
6. once an entry has remained `inactive` for 3 days, `scripts/agent_registry.py` removes it from `.agent-local/agents.json` and deletes that agent's local mailbox and agent directory
7. once an entry stays `paused` for at least 1 hour, it becomes stale-paused and releases its `display_id`
8. once an entry has remained `paused` for 3 days, `scripts/agent_registry.py` removes it from `.agent-local/agents.json` and deletes that agent's local mailbox and agent directory
9. `cleanup` reports both retained stale agents and removed agents

## Liveness Reconciliation

Registry status remains the canonical lifecycle state, but long-running chats may disappear without a clean `finish` when a host drops the session. In that case, a registry entry may remain `active` even though the chat is effectively gone.

Use `scripts/agent_registry_reconcile.py` to compare registry `active` entries against persisted liveness evidence and optionally downgrade stale-active entries to `inactive` or `paused`.

Evidence priority:

1. the latest persisted workcycle token snapshot under `.agent-local/agents/<agent_uid>/workcycles/token-usage*.json`
2. the rollout file referenced by that snapshot, including its last modified time
3. the Codex `threads.updated_at` value from `state_*.sqlite` for the snapshot's `thread_id`
4. the registry's own `last_touched_at` as a fallback only

Interpretation rules:

- if the newest available evidence is within the configured freshness window, the `active` entry stays `active`
- if the newest available evidence is older than the configured freshness window, the entry is `stale-active`
- `stale-active` is a diagnosis, not a permanent status value; reconciliation should downgrade it to `inactive` or `paused`
- auto-reconciliation must never mark an entry `done`
- a skipped active handoff should be reported to the user as an old handoff still owned by a live registry entry, not silently treated as continuation context

Recommended command pattern:

- inspect only: `python3 scripts/agent_registry_reconcile.py scan --stale-after-minutes 15`
- apply downgrade: `python3 scripts/agent_registry_reconcile.py reconcile --stale-after-minutes 15 --downgrade-to inactive`

Recommended usage:

- before bootstrap or takeover when the team suspects abrupt disconnects left stale `active` entries behind
- before treating an `active` handoff as blocking evidence that another agent is still alive
- during recovery triage when registry `active` and observed host reality disagree

## Recovery Model

There are now two distinct flows:

### Self-Recovery

Use `recover` when the original chat returns and needs a new short slot.

Example:

- old chat A is still the same `agent_uid`
- A's `display_id` was already released after staleness
- A uses the registry tool to recover the stale identity
- A keeps the same `agent_uid` but receives a new `display_id`

### Takeover

Use `takeover` when a different chat needs to continue a stale agent's work.

Example:

- old chat A is gone or should not resume directly
- a new chat B uses the registry tool to take over the stale scope
- B gets a fresh `agent_uid`
- B gets a fresh `display_id`
- old A records `superseded_by = <new-agent-uid>`
- new B records `recovery_of = <old-agent-uid>`

Use `python3 scripts/agent_registry.py takeover <source_uid>` to claim the stale scope. Inspect the source mailbox before resuming. The new agent inherits its task and has a separate mailbox.

## Resume Rules

`resume-check <agent-ref>` should be interpreted like this:

1. if the agent is `active` or `inactive`, still confirmed, and still has `current_display_id`, it may directly resume
2. if the agent is confirmed but `current_display_id == null`, it must recover before doing tracked work
3. if the agent is `paused`, `blocked`, or `done`, it must stop instead of resuming
4. a stale-paused entry should normally be continued through `takeover`, not direct resume
5. if the stale entry has already been removed after the retention window, the old chat must not continue under that old identity

## Transitional CLI Policy

The repo is in the transition from display-id-first commands to uid-first commands.

Current CLI policy:

- write commands should prefer `agent_uid`
- read commands may use either `agent_uid` or the current `display_id`
- display-id references only work while that slot is still current
- once a slot has been released, only `agent_uid` can address that stale agent

## Minimal Example

```json
{
  "version": 2,
  "updated_at": "2026-03-12T12:00:00+0800",
  "agent_count": 2,
  "agents": [
    {
      "agent_uid": "agt_a1b2c3d4",
      "role": "agent",
      "task": "coding",
      "current_display_id": "agent-1",
      "display_history": [
        {
          "display_id": "agent-1",
          "assigned_at": "2026-03-12T11:00:00+0800",
          "released_at": null,
          "released_reason": null
        }
      ],
      "assigned_by": "maintainer",
      "assigned_at": "2026-03-12T11:00:00+0800",
      "confirmed_by_agent": true,
      "confirmed_at": "2026-03-12T11:02:00+0800",
      "last_touched_at": "2026-03-12T11:10:00+0800",
      "inactive_at": null,
      "paused_at": null,
      "status": "active",
      "scope": "#17 store refactor",
      "files": [
        "apps/mycel-cli/src/store.rs",
        "apps/mycel-cli/src/store/index.rs"
      ],
      "mailbox": ".agent-local/mailboxes/agt_a1b2c3d4.md",
      "recovery_of": null,
      "superseded_by": null
    },
    {
      "agent_uid": "agt_e5f6g7h8",
      "role": "agent",
      "task": "doc",
      "current_display_id": "agent-2",
      "display_history": [
        {
          "display_id": "agent-2",
          "assigned_at": "2026-03-12T11:05:00+0800",
          "released_at": null,
          "released_reason": null
        }
      ],
      "assigned_by": "maintainer",
      "assigned_at": "2026-03-12T11:05:00+0800",
      "confirmed_by_agent": true,
      "confirmed_at": "2026-03-12T11:06:00+0800",
      "last_touched_at": "2026-03-12T11:15:00+0800",
      "inactive_at": null,
      "paused_at": null,
      "status": "active",
      "scope": "planning sync for #17",
      "files": [
        "docs/project/ROADMAP.md",
        "docs/development/IMPLEMENTATION-CHECKLIST.en.md"
      ],
      "mailbox": ".agent-local/mailboxes/agt_e5f6g7h8.md",
      "recovery_of": null,
      "superseded_by": null
    }
  ]
}
```
