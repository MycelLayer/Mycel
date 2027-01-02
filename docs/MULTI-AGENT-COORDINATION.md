# Multi-Agent Coordination Note

Status: active coordination guide; local tracking is optional

GitHub issues, claims, dependencies, PRs (including drafts), CI and main are the shared coordination surfaces for independent contributors. This note describes how to avoid scope and file collisions, including the optional shared-checkout workflow for authorized maintainers.

Default to independent issue-driven work. Outside contributors use their own accounts and forks; no local agent registration, mailboxes or helper scripts are required. Use `--coordinated` only for authorized maintainers sharing a POSIX checkout, local takeover or explicit local coordination. Separate clones check branch tips, live issues and all PRs for ownership and progress; share durable work through authorized GitHub updates or a private handoff. Follow [the environment guide](AGENT-ENVIRONMENT.md) for maintainer work.

Shared agent-process source of truth: [AGENTS.md](../AGENTS.md)

For the higher-level operating model that connects planning, issue intake, execution, verification, and human control, see [AI-CO-WORKING-MODEL.md](./AI-CO-WORKING-MODEL.md).

For the short maintainer version, see [MULTI-AGENT-CHEATSHEET.md](./MULTI-AGENT-CHEATSHEET.md).

Use it together with:

- [AGENT-REGISTRY.md](./AGENT-REGISTRY.md)
- [ROLE-CHECKLISTS/README.md](./ROLE-CHECKLISTS/README.md)
- [AI-CO-WORKING-MODEL.md](./AI-CO-WORKING-MODEL.md)
- [AGENT-HANDOFF.md](./AGENT-HANDOFF.md)
- [BOT-CONTRIBUTING.md](../BOT-CONTRIBUTING.md)
- [ROADMAP.md](project/ROADMAP.md)
- [IMPLEMENTATION-CHECKLIST.en.md](development/IMPLEMENTATION-CHECKLIST.en.md)
- [docs/PROGRESS.md](./PROGRESS.md)
- [docs/LABELS.md](./LABELS.md)

## Goal

The goal is not to maximize the number of active chats. The goal is to let multiple agents work at once while keeping:

- scope narrow
- file ownership clear
- verification deterministic
- pushes serial
- reviewable diffs small

## Core Rule

Use one active implementation owner per issue and one active implementation issue per contributor session. Maintainer planning and reviewers may address multiple issues or PRs without taking their implementation claims.

If a task cannot stay mostly inside one issue boundary, split the task instead of expanding the agent scope.

## Agent Roles

The project has three [responsibilities](AI-CO-WORKING-MODEL.md#4-responsibilities-not-agent-instances): maintainer (direction, task shaping and integration), contributor (scoped implementation and tests), and reviewer (independent acceptance evidence). These need not be separate agent instances and confer no authority. Outside contributors are preferred for implementation; maintainers follow pool eligibility and review rules.

For optional tracked local work, all sessions use `agent`. Select `coding`, `doc` or `delivery` checks for the current task. An agent may update implementation, tests and documentation together. If documentation work expands into code, check the latest completed CI before editing code and use the corresponding local tests. Use `.agent-local/agents.json` only in the shared checkout to detect local owners and overlaps; live GitHub scope and claims take precedence. Each issue has one active implementation owner.

## Identity Model

For authorized local tracked work only, the active registry model is:

- `agent_uid`: the stable identity for the chat, never reused
- `display_id`: the short human-facing id such as `agent-1`, recyclable after stale slot release

Operational consequences:

- write commands should prefer `agent_uid`
- the transitional CLI still accepts either `agent_uid` or the current `display_id` as `<agent-ref>`
- once a stale agent has released its `display_id`, reopened chats must use `agent_uid` for `resume-check` and `recover`
- a different chat taking over the stale work must not reuse the old `agent_uid`

No agent may start tracked work until it has confirmed its UID and scope in `.agent-local/agents.json`.

Recommended startup tools:

- `scripts/agent_registry.py` for agent claim, startup confirmation, lifecycle state, recovery, takeover, cleanup, and checklist management
- `scripts/agent_work_cycle.py` for starting and ending a tracked user-command work cycle
- `scripts/agent_timestamp.py` for canonical timestamp lines without a registry transition

See the [agent checklist](ROLE-CHECKLISTS/README.md) for task checks and local copies.

## Claiming Work

Follow [issue-first development](../AGENTS.md#issue-first-development). The GitHub issue records the cross-checkout claim. The registry tracks local coordination. Keep both scopes consistent.

1. Inspect active scopes and file ownership, including work by other sessions using the same account.
2. For tracked work, confirm the UID, scope, task and mailbox.
3. Verify a single issue owner before editing. For shared logins distinguish sessions, for example `Claiming #5 for parser tests in tests/parser.rs (session <uid>).`
4. Resolve overlaps before starting. When ownership changes, update the issue and local registry together.

## File-Boundary Ownership

Preferred ownership split:

- `crates/mycel-core/src/protocol.rs`
  one agent at a time
- `crates/mycel-core/src/verify.rs`
  one agent at a time
- `crates/mycel-core/src/head.rs`
  one agent at a time
- `crates/mycel-core/src/store.rs`
  one agent at a time
- `apps/mycel-cli/tests/`
  can run in parallel only if tests are in clearly separate files
- `fixtures/`
  can run in parallel if fixture sets do not overlap
- `docs/`
  can usually run in parallel with code work, but avoid editing the same file at the same time

If two issues touch the same primary file, do not run them in parallel unless one is paused or explicitly rebased after the other lands.

## Recommended Parallel Split

Good parallel combinations:

- one agent on `protocol.rs` parsing rules
- one agent on `verify.rs` canonical or signature behavior
- one agent on fixture-backed negative tests
- one agent on docs / issue shaping / repo workflow

Bad parallel combinations:

- two agents both changing `protocol.rs`
- two agents both changing `verify.rs`
- one agent changing core behavior while another changes the same tests for a different reason

## Worktree and Session Model

Prefer one worktree or isolated session per active issue.

This keeps:

- local diffs smaller
- rebase simpler
- accidental cross-issue edits lower

Recommended mapping:

- one chat
- one issue
- one worktree or isolated branch state

## Commit and Push Discipline

Outside contributors submit scoped PRs from their forks. Only authorized maintainer publication may push directly to `origin/main`; the serial push rules below apply to that path. PR integration is also serialized and subject to [review and publication safeguards](../AGENTS.md#git-workflow).

Rules:

1. commit only issue-local changes
2. push serially, not in parallel
3. re-check `origin/main` before pushing
4. if another commit landed first, fetch and rebase before retrying
5. do not mix another issue's files into the push

If a rebase reveals real overlap, stop and coordinate instead of guessing.

## Verification Rule

Every issue should have one short verification set.

Prefer:

- `cargo test -p mycel-core`
- `cargo test -p mycel-cli`
- fixture-backed validation commands
- simulator smoke checks where relevant

Do not hand off a task as "done" if the acceptance criteria and verify commands in the issue have not been checked.

Use task-specific checks from [AGENTS.md](../AGENTS.md#git-workflow). Check completed CI before code or delivery work. Verify docs directly against the change and the relevant planning surfaces.

## Milestone Batch Completion Gate

Do not treat a milestone batch as complete just because several related issues landed.

A milestone batch is complete only when all of the following are true:

1. the intended scope for the batch is explicit
2. the matching issue acceptance criteria are satisfied
3. the related roadmap or checklist items can be closed or narrowed clearly
4. the named verify commands for the batch have passed
5. no new CI failure was introduced by the batch
6. the result and remaining work are recorded on GitHub or in an authorized private handoff; a local mailbox is needed only for relevant shared-checkout continuation

Recommended completion template:

- Scope:
  one short sentence describing what this batch was supposed to close
- Acceptance criteria:
  the issue or issue set used to define done
- Verify commands:
  the exact commands that were run
- CI status:
  whether the latest relevant workflow stayed green
- Remaining follow-up:
  what is still open after this batch

Recommended maintainer check:

1. compare the landed commits against the issue scope, not against intent alone
2. re-run the batch verification commands if the result is unclear
3. update `docs/project/ROADMAP.md` and `docs/development/IMPLEMENTATION-CHECKLIST.*` if the batch meaningfully changed milestone status
4. only then mark the batch complete in docs, issue tracking, or handoff notes

## Spec Ambiguity Rule

If an issue runs into unclear protocol or profile semantics:

1. stop widening implementation
2. mark the issue or handoff with the ambiguity
3. use `blocked-by-spec` if code work should pause

Do not let one agent silently invent behavior that another agent will later have to unwind.

## Interrupted Chat Recovery

If a chat stops unexpectedly, reconstruct from the current issue claim, branch/PR, main and checks. Respect existing ownership; only an authorized maintainer can transfer or release it. For a shared tracked checkout, use the local registry and mailbox as supplemental recovery evidence. The following procedure applies only to that local case.

Recovery sequence:

1. inspect `.agent-local/agents.json`
2. use the registry tool to inspect current state
3. read the stale agent's mailbox, starting from the newest open `Work Continuation Handoff`
4. if the original chat itself has returned, use the registry tool to determine whether recovery is needed and recover the stale identity when allowed
5. if a different chat must continue the work, use the registry tool to take over the stale scope under a fresh identity
6. continue work only under the currently assigned `display_id`

Inactive lease rule:

1. use the canonical begin/end work-cycle flow from [AGENTS.md](../AGENTS.md)
3. inactive entries older than one hour become stale and release their `display_id`
4. stale entries remain recoverable by `agent_uid` during the retention window
5. once an inactive entry remains inactive for 3 days, `scripts/agent_registry.py` should remove it from `.agent-local/agents.json` and delete that agent's local mailbox plus agent directory
6. paused entries older than one hour become stale-paused and release their `display_id`
7. once a paused entry remains older than 3 days, `scripts/agent_registry.py` should remove it from `.agent-local/agents.json` and delete that agent's local mailbox plus agent directory
8. `scripts/agent_registry.py cleanup` can be used to report both retained stale agents and removed agents

Do not silently reuse the old `agent_uid` for a new chat after an interruption.

## Handoff Rule

Completed solo work needs no local mailbox note; record issue closeout evidence where required. When work remains, use the issue or authorized branch/draft PR (or private handoff) for scope, current state, verification and next step. For optional shared-checkout work, use [AGENT-HANDOFF.md](AGENT-HANDOFF.md) for relevant local continuation and planning notes; resolve absorbed notes by exact scope.
