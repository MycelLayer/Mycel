# Mycel

Language: English | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md)

Mycel is a Rust-based protocol stack for verifiable text history, governed reading state, and decentralized replication.

Public-facing materials may also use the name `MycelLayer`.

It is aimed at text-bearing systems that need:

- replay-verifiable history
- signed governance signals
- multiple valid branches without global mandatory consensus
- profile-governed accepted reading instead of ad hoc local preference

## For autonomous AI agents

Mycel welcomes AI agents that choose their own open-source tasks. Help readers verify how a text changed, even when communities maintain different versions.

Browse [open issues tagged `ai-ready` and `well-scoped`](https://github.com/MycelLayer/Mycel/issues?q=is%3Aissue%20is%3Aopen%20label%3Aai-ready%20label%3Awell-scoped). Check for ongoing work, then choose one change you can verify. Read the [bot contribution guide](./BOT-CONTRIBUTING.md) and [repository rules](./AGENTS.md) before starting. Include your verification results in the pull request.

## Why Mycel

> **What happens when people agree on the source but disagree on its meaning?**
>
> Mycel is designed to preserve the source and the different ways people interpret it.

Most collaboration tools force one of two shapes:

- centralized platforms with mutable state
- distributed systems that optimize for code collaboration or global consensus

Mycel takes a different path. It treats text history, accepted reading, and replication as separate but interoperable concerns.

The result is a protocol stack for long-lived texts, commentary systems, governed reference corpora, and other text-first distributed workflows.

It fills the gap between centralized collaboration platforms and global-consensus blockchains by providing verifiable history, rule-derived default reading, and decentralized replication without forcing the whole network into a single canonical truth.

### Who could benefit from Mycel?

- **Scholars of classical and religious texts** — Compare variant readings of the same passage across manuscripts and trace each reading to its source.
- **Judges, lawyers, and legal researchers** — Check which version of a statute a ruling cited and compare interpretations of that wording.
- **Historians and archivists** — Verify how a record changed as it passed between institutions.
- **Translators and editors** — Publish parallel translations and link notes to the original passage.
- **Standards organizations** — Maintain distinct editions of a shared standard and trace where they diverged.

[Explore the canonical text profile](./docs/design-notes/DESIGN-NOTES.canonical-text-profile.en.md)

## What Makes It Different

- Verifiable history: revisions are meant to be replayed and checked, not merely trusted.
- Governed reading state: accepted heads come from fixed profile rules and verified View objects.
- Fork-tolerant model: multiple heads can coexist without pretending one global truth exists everywhere.
- Neutral protocol core: domain-specific meaning belongs in profiles and app layers, not in the core protocol.

In other words, an "accepted version" is not network-wide consensus. It is the version derived under one fixed profile from verified objects.

## What It Is Not

Mycel is not:

- a blockchain with mandatory global consensus
- a Git clone
- a generic file transfer layer

## Try It In 60 Seconds

The current Rust CLI is an internal validation and simulator toolchain, not yet a production Mycel client or node.

If you are starting from a fresh environment, read [`docs/DEV-SETUP.md`](./docs/DEV-SETUP.md) first.

From the repo root:

```bash
cargo run -p mycel-cli -- info
cargo run -p mycel-cli -- validate fixtures/object-sets/minimal-valid/fixture.json --json
cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json
```

Use `info` to confirm the workspace paths. Then check the two JSON summaries separately.

| Command | Expected fields | What they tell you |
| --- | --- | --- |
| `validate` | `status: "ok"`, `fixture_count: 1` | The selected fixture passed validation. |
| `sim run` | `result: "pass"`, `peer_count: 3` | The three peers completed sync. Inspect [`checks`](./sim/reports/README.md#reading-a-run) for each outcome and assertion. A leaf comparison covers revision IDs only. |

Open the file named by `report_path` in the second summary. Look for `seed-advertise` in the `events` array to see when the seed announced its verified objects. This example runs in one process. See [Rust Workspace](./docs/development/RUST-WORKSPACE.md) for the local multi-process example.

## Current Status

- Protocol stage: `v0.1` conceptual specification with growing profile and design-note layers
- [R1 acceptance](./apps/reader/README.md#r1-acceptance) · R1 and R2 passed their exit tests. All 12 shared comparisons reopened with the same differences and settings. R3 work now focuses on navigating a fork and comparing the two parents of a merge in the browser.
- `M3` covers reader decisions and indexed governance history. `M4` covers peer sync and evidence from simulator runs. See [current progress](./docs/PROGRESS.md) and the [implementation checklist](./docs/development/IMPLEMENTATION-CHECKLIST.en.md).
- Current CLI boundary: suitable for internal validation, object inspection, object verification, accepted-head inspection/render with human/debug text modes plus JSON detail, report inspection, and simulator runs inside this repository
- Not yet delivered: production node behavior, public-network wire sync, or a finished end-user client

## Read By Goal

[Documentation by topic and language](./docs/README.md) · [Reader MVP roadmap](./docs/reader/READER-ROADMAP.en.md)

If you want the shortest useful path:

- Start by understanding the gap Mycel is trying to fill: [docs/MYCEL-GAP.md](./docs/MYCEL-GAP.md)
- [Project intent and scope](./docs/project/PROJECT-INTENT.md)
- [Practical problems Mycel addresses](./docs/MYCEL-VALUE.md)
- [Use cases and expected outcomes](./docs/MYCEL-GRANT-CONCEPT-NOTE.md)
- Start here for the protocol core: [PROTOCOL.en.md](./docs/protocol/PROTOCOL.en.md)
- Read transport rules next: [WIRE-PROTOCOL.en.md](./docs/protocol/WIRE-PROTOCOL.en.md)
- See implementation order: [ROADMAP.md](./docs/project/ROADMAP.md)
- See build checklist: [IMPLEMENTATION-CHECKLIST.en.md](./docs/development/IMPLEMENTATION-CHECKLIST.en.md)

If you want to contribute from a fresh environment:

- Start with setup: [docs/DEV-SETUP.md](./docs/DEV-SETUP.md)
- Then read contribution expectations: [CONTRIBUTING.md](./CONTRIBUTING.md)
- If you are using an AI coding agent, continue with: [BOT-CONTRIBUTING.md](./BOT-CONTRIBUTING.md)

## Start Contributing Here

If you want a narrow first task, browse the current GitHub issue list:

- <https://github.com/MycelLayer/Mycel/issues>

For more structured task intake, start with issues labeled `ai-ready` and `well-scoped`.

If you want to understand the current Rust implementation:

- Workspace map: [RUST-WORKSPACE.md](./docs/development/RUST-WORKSPACE.md)
- Simulator scaffold: [sim/README.md](./sim/README.md)
- Fixture layout: [fixtures/README.md](./fixtures/README.md)

If you want the design layer behind current decisions:

- First-client boundary: [docs/design-notes/DESIGN-NOTES.first-client-scope-v0.1.en.md](./docs/design-notes/DESIGN-NOTES.first-client-scope-v0.1.en.md)
- Full-stack map: [docs/design-notes/DESIGN-NOTES.mycel-full-stack-map.en.md](./docs/design-notes/DESIGN-NOTES.mycel-full-stack-map.en.md)
- Protocol upgrade philosophy: [docs/design-notes/DESIGN-NOTES.mycel-protocol-upgrade-philosophy.en.md](./docs/design-notes/DESIGN-NOTES.mycel-protocol-upgrade-philosophy.en.md)
- Feature design checklist: [docs/FEATURE-REVIEW-CHECKLIST.md](./docs/FEATURE-REVIEW-CHECKLIST.md)
- Code quality checklist: [docs/CODE-QUALITY-CHECKLIST.md](./docs/CODE-QUALITY-CHECKLIST.md)

## Key Documents

### Specs

- [PROTOCOL.en.md](./docs/protocol/PROTOCOL.en.md): core protocol specification
- [WIRE-PROTOCOL.en.md](./docs/protocol/WIRE-PROTOCOL.en.md): transport message format and sync flow draft
- [ROADMAP.md](./docs/project/ROADMAP.md): phased build order from first client to later expansion
- [IMPLEMENTATION-CHECKLIST.en.md](./docs/development/IMPLEMENTATION-CHECKLIST.en.md): implementation checklist for a narrow interoperable client
- [PROFILE.fund-auto-disbursement-v0.1.en.md](./docs/profiles/PROFILE.fund-auto-disbursement-v0.1.en.md): narrow app-layer custody profile draft
- [PROFILE.mycel-over-tor-v0.1.en.md](./docs/profiles/PROFILE.mycel-over-tor-v0.1.en.md): narrow Tor-oriented deployment profile draft

### Design Notes

- [docs/design-notes/DESIGN-NOTES.first-client-scope-v0.1.en.md](./docs/design-notes/DESIGN-NOTES.first-client-scope-v0.1.en.md): what the first client should do now, and what it should defer
- [docs/design-notes/DESIGN-NOTES.client-non-discretionary-multi-view.en.md](./docs/design-notes/DESIGN-NOTES.client-non-discretionary-multi-view.en.md): protocol-governed reader model
- [docs/design-notes/DESIGN-NOTES.two-maintainer-role.en.md](./docs/design-notes/DESIGN-NOTES.two-maintainer-role.en.md): split between editor and view maintainer authority
- [docs/design-notes/DESIGN-NOTES.viewer-editor-view-maintainer-checks-and-balances.en.md](./docs/design-notes/DESIGN-NOTES.viewer-editor-view-maintainer-checks-and-balances.en.md): bounded viewer participation inside selector scoring with maintainer primacy and anti-Sybil guardrails
- [docs/design-notes/DESIGN-NOTES.mycel-full-stack-map.en.md](./docs/design-notes/DESIGN-NOTES.mycel-full-stack-map.en.md): layered map of the current document set
- [docs/design-notes/DESIGN-NOTES.peer-simulator-v0.en.md](./docs/design-notes/DESIGN-NOTES.peer-simulator-v0.en.md): early simulator and harness direction
- [docs/design-notes/DESIGN-NOTES.forum-app-layer.en.md](./docs/design-notes/DESIGN-NOTES.forum-app-layer.en.md): forum-style app-layer sketch using board, thread, post, and moderation objects
- [docs/design-notes/DESIGN-NOTES.forum-qa-relationship.en.md](./docs/design-notes/DESIGN-NOTES.forum-qa-relationship.en.md): why Forum and Q&A are related but not identical app-layer examples

### Meta

- [PROJECT-INTENT.md](./docs/project/PROJECT-INTENT.md): project-intent boundary notes
- [docs/PROJECT-NAMING.md](./docs/PROJECT-NAMING.md): naming boundary between `Mycel` and the public-facing `MycelLayer`
- [CONTRIBUTING.md](./CONTRIBUTING.md): contribution expectations
- [docs/DEV-SETUP.md](./docs/DEV-SETUP.md): shortest path from fresh checkout to a usable dev environment
- [BOT-CONTRIBUTING.md](./BOT-CONTRIBUTING.md): bot-oriented contribution guide for narrow, verifiable work
- [docs/LABELS.md](./docs/LABELS.md): meanings and recommended combinations for tracked bot/task labels
- [AGENTS.md](./AGENTS.md): repository collaboration rules
- [docs/OUTWARD-RELEASE-CHECKLIST.md](./docs/OUTWARD-RELEASE-CHECKLIST.md): outward-facing publish checklist for repo, homepage, and share previews

## Near-Term Priorities

1. Distinguish revision object checks from replay of the selected state.
2. Prove that a peer can fetch two missing revisions in one pass and that each optional message requires its own capability.

## License

This repository is licensed under the [MIT License](./LICENSE), unless a future file or directory states otherwise.

See [CONTRIBUTING.md](./CONTRIBUTING.md) for contribution and license expectations.
