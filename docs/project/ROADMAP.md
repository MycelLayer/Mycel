# Mycel Roadmap

Updated 2027-01-02. The `M1` gate and narrow `M2` replay, storage and rebuild scope are closed. `M3` and `M4` remain active. `M5` is deferred.

[Reader roadmap](../reader/READER-ROADMAP.en.md) · [R1 acceptance](../../apps/reader/README.md#r1-acceptance)

Reader R1 (alpha.1) passed its exit test. [R2](../reader/R2-ACCEPTANCE.en.md) · All 12 shared comparisons reproduced the visible differences and settings in fresh browser sessions. R2 accepted. Screen-reader speech remains unverified and is tracked under R6.5.

R3 · History helpers and the pinned history resource decoder are landed; Rust can resolve recorded and unavailable parent edges without inferring ancestry. Timeline, diagram, parent/child controls and the browser comparison exit test remain open. [#312](https://github.com/MycelLayer/Mycel/pull/312) · [#325](https://github.com/MycelLayer/Mycel/pull/325) · [#223](https://github.com/MycelLayer/Mycel/issues/223) · [#283](https://github.com/MycelLayer/Mycel/issues/283) · [#284](https://github.com/MycelLayer/Mycel/issues/284) · [#287](https://github.com/MycelLayer/Mycel/issues/287)

R4 · Quotation helpers bind selections to pinned revisions, format citations and index evidence; browser UTF-16 offsets can be converted to exact Unicode scalar ranges. Rust and Web share 12 synthetic quotation and verification-status cases. UI wiring, copying citations, real replay-to-quote evidence and offline bundle verification remain open. [#319](https://github.com/MycelLayer/Mycel/pull/319) · [#320](https://github.com/MycelLayer/Mycel/issues/320) · [#324](https://github.com/MycelLayer/Mycel/issues/324) · [#103](https://github.com/MycelLayer/Mycel/issues/103)

Parallel Reader work · The extensible EN/zh-TW locale registry and portable switch-label catalog are landed; migrating the remaining message catalogs and testing further locales are still open. [#298](https://github.com/MycelLayer/Mycel/issues/298) · [#308](https://github.com/MycelLayer/Mycel/issues/308) · [#300](https://github.com/MycelLayer/Mycel/issues/300)–[#306](https://github.com/MycelLayer/Mycel/issues/306). [Reader SDK](../reader/READER-SDK.en.md) remains an incremental extraction, not a native release.

This roadmap turns the current README priorities, implementation checklist, and design-note planning guidance into one repo-level build sequence.

It is intentionally narrow:

- build the first interoperable client first
- keep protocol-core changes conservative
- move mature ideas into profiles, schemas, and tests before expanding scope

## Current Position

The repository already has:

- a growing v0.1 protocol and wire-spec document set
- a Rust CLI suitable for internal validation and deterministic simulator workflows
- `mycel-core` support for object schema metadata, object-envelope parsing, replay-based revision verification, local object-store ingest/rebuild, persisted store indexes, and accepted-head inspection
- `mycel-core` support for early wire-envelope parsing, payload validation, generic wire-signature verification, sender mapping, inbound session sequencing/head-tracking, reachability gating, and store-backed session bootstrap for the minimal message set
- a transcript-backed sync-pull core, peer-store sync driver, and CLI entry points with first-time and incremental verify/store coverage, including capability-gated `SNAPSHOT_OFFER` and `VIEW_ANNOUNCE` flows
- more centralized canonical hash and signed-payload helpers reused across verification, replay `state_hash`, head/render pre-verification, authoring, and wire-object identity checks
- reader profiles, accepted-head inspection and rendering, and persisted governance history with policy-aware comparisons
- broader parser / verify / CLI strictness-surface coverage for `document`, `block`, `patch`, `revision`, `view`, and `snapshot`, a materially wider `object inspect` warning surface, stronger signature-edge and replay/verification smoke coverage for merge and cross-document revision edges, clearer multi-hop ancestry context in replay-derived failures, and isolated validate-peer fixtures
- a more maintainable CLI test base with `assert_cmd`, `predicates`, `tempfile`, and small `rstest` use on high-duplication strictness matrices
- simulator fixtures, topologies, tests, and reports for regression coverage

The repository does not yet have:

- a complete interoperable node implementation
- a finished object-authoring and storage-write path
- production sync between independent nodes on a public network
- a production-ready public CLI or app

## Roadmap Summary

### Now

1. Preserve the existing `M1` and `M2` regression coverage.
2. `M3` readers can list profiles compactly and query indexed View history. The next question is whether a reader can tell why a revision won and what has been verified.
3. `M4` sync preserves pending work for unaffected documents. The simulator now checks each required outcome and assertion. Session and incremental sync tests remain open.

### Next

1. In `M3`, distinguish object checks from replay of the selected state.
2. In `M4`, separate the optional capabilities and prove a two-revision catch-up from depth 1 to 3.
3. Connect the R3 timeline to recorded parent and child links and compare two history nodes.

### Later

The later lane is:

1. canonical wire sync beyond the current peer-store-driven proof surface
2. end-to-end peer replication on top of a stabilized interop core
3. selective app-layer expansion on top of a stable protocol core and sync baseline

## Planning Levels

The roadmap follows the planning split already suggested in the design notes:

1. `minimal`
2. `reader-plus-governance`
3. `full-stack`

Each later phase assumes the earlier one is already stable.

## Milestones

The roadmap is tracked through these milestones:

1. `M1` Core Object and Validation Base
2. `M2` Replay, Storage, and Rebuild
3. `M3` Reader and Governance Surface
4. `M4` Wire Sync and Peer Interop
5. `M5` Selective App-Layer Expansion

## Phase 1: Minimal

Goal: reach a narrow first client that can parse, verify, store, replay, and inspect Mycel objects deterministically.

### Deliverables

1. Shared protocol object model for all v0.1 object families
2. Canonical serialization, derived ID recomputation, and signature verification
3. Replay-based revision verification and `state_hash` checking
4. Local object store and rebuildable indexes
5. Stable internal CLI/API for validation, object verification, object inspection, and accepted-head inspection
6. Interop fixtures and negative tests for object and simulator validation

### Exit Criteria

1. Required object types parse and validate reproducibly
2. Canonical IDs and signatures are deterministic
3. Revision replay passes on stored objects alone
4. Accepted-head selection is deterministic for fixed profiles
5. The local store can be rebuilt from canonical objects alone

### Current Status

Phase 1 exit criteria are now fully satisfied. The Ready-to-Build Gate in `docs/development/IMPLEMENTATION-CHECKLIST.en.md` remains all green (7/7 items), and the checklist now retains that gate as a closed historical section while tracking active post-`M1` follow-up work separately.

Already complete:

1. Shared object schema metadata
2. Shared object-envelope parsing
3. Object inspection and verification
4. Replay-based revision verification and `state_hash` checking
5. Local object-store ingest, rebuild, persisted manifest indexing, and query surfaces
6. Accepted-head inspection, including store-backed selector object loading
7. Internal validation and simulator harness CLI
8. Malformed field-shape depth and semantic-edge strictness closure (dual-role key, depth validation)
9. Canonical JSON reuse confirmed across all wire-validation paths

### Milestones in This Phase

#### M1: Core Object and Validation Base

Focus:

1. shared object schema and parsing
2. canonical object validation rules
3. object inspection and verification tooling
4. interop fixtures and negative validation coverage

Completion gate:

1. all required v0.1 object families can be parsed into a shared protocol layer
2. derived IDs can be recomputed reproducibly
3. required signature rules are enforced consistently
4. CLI and tests expose stable validation and verification surfaces for internal workflows

Current read:

Complete. All items in Part A of the implementation checklist are marked `[x]`. The shared parsing, converged canonical helper module, top-level core-version equality checks, path-preserving nested parser field errors, broad parser / verify / CLI strictness-surface coverage, broader inspect-surface parity, stronger replay dependency verification and sibling declared-ID determinism, direct CLI smoke coverage for invalid sibling/parent dependency IDs and signatures, clearer multi-hop ancestry failure context, isolated validate-peer fixtures, canonical reproducibility coverage, field-shape depth and semantic-edge closure for all object families, dual-role key closure with independent role-assignment validation, and canonical JSON reuse confirmed across all wire-validation paths now all exist.

Already complete in the repo:

1. shared schema metadata
2. shared object-envelope parsing
3. shared canonical JSON, derived-ID recomputation, and signed-payload helpers — reused by all wire-validation paths
4. object inspection and verification
5. protocol-level typed parsing for the supported object families, including `document`, `block`, `patch`, `revision`, `view`, and `snapshot`
6. duplicate-key rejection and unsupported-value rejection in shared JSON loading
7. canonical round-trip and reproducibility coverage for IDs, signed payloads, and signatures
8. internal validation and simulator harness coverage
9. field-shape depth validation, semantic-edge strictness, and dual-role key closure

Main remaining gaps:

No open item blocks the `M1` gate. The narrow `M2` work is also complete. See `M3` and `M4` for current work.

Implementation anchors:

1. Crates:
   `crates/mycel-core`
   `crates/mycel-sim`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/protocol.rs`
   `crates/mycel-core/src/verify.rs`
   `crates/mycel-core/src/lib.rs`
   `crates/mycel-sim/src/validate.rs`
   `apps/mycel-cli/src/object.rs`
   `apps/mycel-cli/tests/object_verify_smoke.rs`
   `apps/mycel-cli/tests/object_inspect_smoke.rs`
   `apps/mycel-cli/tests/validate_smoke.rs`
3. Useful commands:
   `cargo test -p mycel-core`
   `cargo test -p mycel-cli`
   `cargo run -p mycel-cli -- object inspect <path> --json`
   `cargo run -p mycel-cli -- object verify <path> --json`
   `cargo run -p mycel-cli -- validate <path> --json`

Recommended build order:

1. finish shared protocol parsing coverage for all required object families in `crates/mycel-core/src/protocol.rs`
2. move canonical object mechanics into shared protocol-level helpers instead of leaving them only inside `crates/mycel-core/src/verify.rs`
3. extend `crates/mycel-core/src/verify.rs` to consume those shared helpers for every supported object family
4. deepen `mycel-core` tests before expanding CLI surface, so object-rule regressions are caught below the CLI layer
5. only after the shared core is stable, widen CLI and simulator-facing validation coverage where needed

First implementation batch:

Completed in the current repo state:

1. typed parsing coverage for `document` and `block` logical-ID handling in `crates/mycel-core/src/protocol.rs`
2. typed parsing coverage for `patch`, `revision`, `view`, and `snapshot` derived-ID fields in `crates/mycel-core/src/protocol.rs`
3. shared protocol-level canonical JSON, derived-ID recomputation, and signed-payload helpers extracted from verification-only ownership
4. `crates/mycel-core/src/verify.rs` consuming the shared typed parsing and canonical helpers for every supported object family
5. `mycel-core` tests for malformed object type, missing signer fields, wrong derived-ID fields, duplicate keys, unsupported values, and malformed field-shape cases before widening more CLI behavior

Concrete completion check for this batch:

Completed:

1. `protocol.rs` understands every currently supported object family through one shared parsing layer.
2. `verify.rs` no longer owns the only copy of canonical object mechanics.
3. `cargo test -p mycel-core` provides direct coverage for shared protocol helpers and object-family edge cases.
4. Existing `object inspect` and `object verify` CLI contracts still pass without needing CLI-only fallback logic.

#### M2: Replay, Storage, and Rebuild

Focus:

1. replay-based revision verification
2. `state_hash` recomputation
3. local object-store indexing
4. store rebuild and recovery workflows
5. initial object-authoring and storage-write path

Completion gate:

1. revisions can be replayed deterministically from stored objects
2. `state_hash` is recomputed and verified during replay
3. indexes can be rebuilt from canonical objects alone
4. at least a narrow object creation and write path exists for the first client

Current read:

Closed for the current narrow scope. Replay-based verification, store rebuild, persisted indexes, explicit CLI smoke proof that multi-document indexes can be rebuilt after index loss from stored canonical objects, a narrow store write path, an initial conservative merge-authoring workflow, ancestry-context-preserving render/store verification, scoped document-level index reuse in author and merge workflows, a persisted `doc_heads` index for sync, richer mixed content/metadata competing-branch classification with matching CLI smoke coverage, and rebuild-after-index-loss proof for the richer metadata multi-variant merge case now all exist.

Main remaining gaps:

1. None that block the current narrow `M2` milestone. Future merge-authoring expansion can stay scoped as later follow-up instead of active `M2` closure debt.

Implementation anchors:

1. Crates:
   `crates/mycel-core`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/verify.rs`
   `crates/mycel-core/src/protocol.rs`
   `docs/development/IMPLEMENTATION-CHECKLIST.en.md`
   `fixtures/README.md`
3. Expected next code areas:
   replay and `state_hash` logic will likely land first in `crates/mycel-core`
   storage-write and rebuild entry points will likely need new files or modules, not more CLI-only glue
4. Useful commands:
   `cargo test -p mycel-core`
   `cargo run -p mycel-cli -- validate fixtures/object-sets/minimal-valid/fixture.json --json`

Recommended build order:

1. land replay primitives in `crates/mycel-core` before building any new storage-writing CLI flow
2. implement deterministic `state_hash` recomputation on top of replay, not as a separate isolated utility
3. define the minimal local store and rebuild model once replay output is stable
4. add a narrow object builder and storage-write path only after replay and rebuild semantics are fixed
5. expose CLI or API entry points last, so they sit on top of shared replay and storage logic instead of inventing parallel behavior

## Phase 2: Reader-Plus-Governance

Goal: add a usable reader-oriented client layer with deterministic accepted-head behavior and governance-aware reading state.

### Deliverables

1. Verified View ingestion as governance signal input
2. Stable accepted-head selection for fixed reader profiles
3. Reader-first text rendering from replayed revision state
4. Clear separation between reader workflows and governance publication workflows
5. CLI/API support for inspecting accepted heads, views, and governance decision detail

### Exit Criteria

1. A fixed reader profile produces stable accepted heads across repeated runs
2. Governance inputs are separated from discretionary local policy
3. A reader can reconstruct and inspect accepted text state from stored objects
4. Decision summaries and typed arrays are stable enough for tooling and tests

### Current Status

Early partial. Readers can inspect a selection and render its text. The two commands perform different checks. See [the bridge cases](../reviews/2026-12-28/code-review.md) for examples where a reader needs a more precise explanation.

Already in progress or partially implemented:

1. Accepted-head inspection
2. Structured decision output with typed machine-readable arrays
3. Store-backed accepted-head inspection using persisted store indexes
4. Accepted-head render output from persisted store state or explicit bundle objects
5. Named fixed-profile selection for accepted-head inspection and render workflows, including clearer available-profile summaries and symmetric profile-error feedback
6. Editor-admission-aware accepted-head inspect/render behavior for named-profile and store-backed paths
7. Dedicated `view inspect` / `view list` / `view publish` governance workflows alongside reader-facing `head` commands
8. Persisted governance reverse indexes for maintainer, profile, and document view lookups
9. Persisted governance relationship summaries surfaced through both `view inspect` and `view list`
10. Per-document current-governance summaries surfaced through `view current`
11. A deduplicated persisted governance policy catalog exposed through `view inspect` and `view current` without re-reading stored View bodies
12. Deterministic point-to-point governance comparison through `view diff`, including JSON output and automation-friendly fail-on-diff behavior
13. Early simulator workflows around peer and topology validation
14. Bounded viewer score channels in head inspection, including typed signal summaries, anti-Sybil gating, challenge review/freeze pressure, and fixture-backed coverage
15. Compact profile discovery through `head profile list --summary-only`
16. A persisted history index for profile, document and combined queries, with a fallback for older stores
17. Inclusive time ranges and policy-aware comparisons in `view history`
18. The selection trace reports which field broke a score tie after viewer filtering. [#212](https://github.com/MycelLayer/Mycel/pull/212)

Remaining work

1. Show which revision objects were checked and whether state replay succeeded.
2. Evaluate further governance storage, publication and reader improvements against concrete use cases.
3. Clearer roadmap-level framing for the still-draft three-role viewer / editor-maintainer / view-maintainer checks-and-balances direction, including bounded viewer participation and explicit separation between proposal, ratification, and public objection without yet committing to every draft escalation or anti-Sybil mechanic

### Milestones in This Phase

#### M3: Reader and Governance Surface

Focus:

1. verified View ingestion
2. fixed-profile accepted-head selection
3. reader-first text reconstruction
4. clear separation between reader inspection and governance publication workflows

Completion gate:

1. a fixed reader profile yields deterministic accepted heads across repeated runs
2. governance data is stored and consumed separately from local discretionary policy
3. reconstructed accepted text can be rendered or inspected from stored objects
4. reader-facing CLI or API surfaces are stable enough for repeated internal use

Current read:

Early partial. Profile selection and governance history have direct CLI coverage. Completion still requires trustworthy explanations of the selected text and its verification.

Already visible in the repo:

1. accepted-head inspection
2. structured decision detail in typed arrays
3. store-backed selector object loading for accepted-head inspection
4. accepted-head rendering from persisted store state or explicit bundle objects
5. named fixed-profile selection for accepted-head inspection and render workflows, including clearer available-profile summaries and symmetric profile-error feedback
6. editor-admission-aware inspect/render behavior for named-profile and store-backed reader flows
7. distinct `human` and `debug` text output modes for `head inspect` / `head render`, keeping high-level decision summaries separate from debug trace detail
8. dedicated `view inspect` / `view list` / `view publish` governance workflows alongside reader-facing `head` commands, with filtered listing, sorting, time windows, grouped summaries, and projection modes
9. persisted governance reverse indexes for maintainer, profile, and document-oriented view lookups
10. persisted governance relationship summaries surfaced through `view inspect` and `view list`
11. per-document current-governance summaries surfaced through `view current`
12. a deduplicated persisted governance policy catalog surfaced through `view inspect` and `view current`
13. deterministic point-to-point governance comparison through `view diff`, including JSON output and fail-on-diff behavior
14. simulator and validation workflows around peer, topology, test, and report scopes
15. bounded viewer score channels in head inspection, including typed signal summaries, anti-Sybil gating, challenge review/freeze pressure, and fixture-backed coverage
16. `head profile list --summary-only` keeps profile IDs, counts and reuse guidance while omitting verbose entries.
17. Rebuilds persist history by profile, document or both, ordered by timestamp then View ID. Older manifests synthesize the index and report a rebuild hint.
18. `view history` filters before comparing adjacent Views. `--fail-on-change` detects semantic changes, and `--fail-on-policy-change` detects only a change in canonical governance profile. A timestamp change alone triggers neither.

Main remaining gaps

1. Report the decisive comparison after viewer filtering. Equal positive scores can currently be attributed to a score advantage.
2. Distinguish object verification during inspection from successful state replay during rendering.
3. Define a concrete query or publication need before expanding the governance schema or reader tooling.
4. clearer roadmap-level framing for the still-draft three-role viewer / editor-maintainer / view-maintainer checks-and-balances direction, including bounded viewer participation under profile rules, while keeping exact selector formulas, escalation thresholds, and anti-Sybil policy details in design-note status until they harden

Implementation anchors:

1. Crates:
   `crates/mycel-core`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/head.rs`
   `crates/mycel-core/src/store/governance_history.rs`
   `apps/mycel-cli/src/view/history.rs`
   `apps/mycel-cli/src/head.rs`
   `apps/mycel-cli/tests/head_inspect_smoke.rs`
   `fixtures/head-inspect/README.md`
3. Useful commands:
   `cargo run -p mycel-cli -- head profile list --input minimal-head-selection --summary-only --json`
   `cargo run -p mycel-cli -- view history --store-root <store> --doc-id <doc-id> --fail-on-policy-change --json`
   `cargo run -p mycel-cli -- head inspect <doc-id> --input <path-or-fixture> --json`
   `cargo run -p mycel-cli -- head render <doc-id> --input <path-or-fixture> --json`
   `cargo run -p mycel-cli -- view inspect <view-id> --store-root <store> --json`
   `cargo run -p mycel-cli -- view list --store-root <store> --latest-per-profile --limit 10 --summary-only --group-by profile-id --json`
   `cargo run -p mycel-cli -- view publish <path> --into <store> --json`
   `cargo run -p mycel-cli -- store index <store> --governance-only --maintainer <maintainer> --json`
   `cargo test -p mycel-cli head_inspect`

## Phase 3: Full-Stack

Goal: extend from local verification and governed reading into interoperable replication, richer profiles, and selective app-layer support.

### Deliverables

1. Canonical wire envelope implementation
2. `HELLO`, `MANIFEST`, `HEADS`, `WANT`, `OBJECT`, `BYE`, and `ERROR`
3. Capability-gated optional `SNAPSHOT_OFFER` and `VIEW_ANNOUNCE` support for supported profiles
4. End-to-end sync workflow between peers
5. Merge-generation profile support for local authoring tools
6. Selective app-layer profiles on top of a stable protocol core

### Exit Criteria

1. Minimal sync succeeds end-to-end between peers
2. Received objects are verified before indexing and exposure
3. Merge generation can emit replayable patch operations
4. Profile-specific extensions remain outside the protocol core unless clearly justified

### Current Status

Partial. Local tests cover sync between stores and processes. Public deployments and app runtimes remain outside the current proof.

Already in progress or partially implemented:

1. Simulator topology and report scaffolding
2. CLI workflows for report inspection, listing, stats, and diffing
3. A conservative local merge-authoring workflow that emits replayable patch operations for narrow resolved-state merges
4. `mycel-core` wire-envelope parsing, payload validation, RFC 3339 timestamp checks, signature verification, sender identity checks, and inbound session sequencing for the minimal message set
5. Verified ingestion, first and incremental sync, optional snapshot and View messages, local processes, repeated sync without new writes and selective document sync
6. Document-scoped `HEADS replace=true` preserves pending roots and shared dependencies reachable from retained advertisements. Objects owned only by withdrawn roots become stale.

Still missing or incomplete:

1. Prove that optional messages require their own capability, including when only the other capability was advertised.
2. Demonstrate depth 1 to 3 in a single sync pass.
3. App-layer runtime support

### Milestones in This Phase

#### M4: Wire Sync and Peer Interop

Focus:

1. canonical wire envelope
2. minimal message set
3. end-to-end sync between peers
4. verified object ingestion before indexing

Completion gate:

1. `HELLO`, `MANIFEST`, `HEADS`, `WANT`, `OBJECT`, `BYE`, and `ERROR` work end-to-end
2. peers can complete a minimal first-time and incremental sync flow
3. fetched objects are verified before storage and exposure
4. interop fixtures and simulator coverage include sync success and negative sync cases

Current read:

Early partial. Local tests cover the following cases. The [test matrix](../../sim/tests/test-matrix.md) separates successful syncs, rejected messages and warning outcomes.

1. First-time sync with multi-peer convergence (`three-peer-consistency`)
2. Incremental HEADS-based sync for follow-up revisions (`incremental-sync`)
3. WANT-based recovery from partial store (`partial-want-recovery`, `mixed-reader-recovery`)
4. Negative: hash-mismatch rejection, signature-mismatch rejection
5. Capability-gated `SNAPSHOT_OFFER` delivery (`snapshot-catchup`)
6. Capability-gated `VIEW_ANNOUNCE` delivery for governance views (`view-sync`)
7. Peer leaf-set comparison. Equal leaves alone do not establish that readers selected and rendered the same text.
8. Local multi-process transport using `mycel sync stream --store <peer-store> --signing-key <file> --node-id <id> | mycel sync pull - --into <reader-store>`
9. Advertised Snapshot and View metadata binding, rejected stale or unrequested deliveries, sender checks, `ERROR` handling, rejection after `BYE` and a warning for missing `BYE`
10. Partial `HEADS` replacement preserves pending roots and transitive dependencies of unlisted documents, including dependencies shared with a replaced document.

The [catch-up fixture](../../fixtures/object-sets/depth-3-catchup/fixture.json) starts the reader with genesis and one follow-up. It proves **depth 2 to 3**, one missing revision. [#23](https://github.com/MycelLayer/Mycel/issues/23) requires a genesis-only reader to fetch both missing revisions in one pass. [#24](https://github.com/MycelLayer/Mycel/issues/24) covers the two crossed optional-capability cases. The [simulator report](../../sim/reports/README.md#what-the-simulator-compares) distinguishes leaf comparisons from reader selection.

Implementation anchors:

1. Crates:
   `crates/mycel-core`
   `crates/mycel-sim`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/wire.rs`
   `crates/mycel-core/src/signature.rs`
   `crates/mycel-sim/src/run.rs`
   `crates/mycel-sim/src/model.rs`
   `crates/mycel-sim/src/manifest.rs`
   `sim/README.md`
   `docs/protocol/WIRE-PROTOCOL.en.md`
   `docs/protocol/PROTOCOL.en.md`
3. Useful commands:
   `cargo test -p mycel-core wire::`
   `cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json`
   `cargo run -p mycel-cli -- report inspect sim/reports/out/three-peer-consistency.report.json --events --json`
   `cargo run -p mycel-cli -- report diff <left> <right> --events --json`

#### M5: Selective App-Layer Expansion

Focus:

1. conservative profile growth above the protocol core
2. selective app-layer support only after the first client is stable
3. authoring and merge-generation workflows where the protocol already supports them

Completion gate:

1. app-layer additions depend on stable core protocol behavior
2. merge generation emits replayable patch operations
3. profile-specific logic stays outside the protocol core unless clearly justified

Current read:

Mostly deferred by design.

Implementation anchors:

1. Design and spec files:
   `docs/design-notes/`
   `docs/profiles/PROFILE.fund-auto-disbursement-v0.1.en.md`
   `docs/profiles/PROFILE.mycel-over-tor-v0.1.en.md`
   `docs/project/PROJECT-INTENT.md`
2. Key rule for this milestone:
   mature features should become profiles or schemas before they become protocol-core work

## Cross-Cutting Priorities

These priorities apply across all phases:

1. Keep the first client deliberately narrow
2. Prefer profiles and schemas over frequent protocol-core expansion
3. Keep machine-readable CLI output stable where tests rely on it
4. Add regression coverage whenever a new protocol rule or CLI contract is introduced
5. Preserve the separation between protocol state, governance state, and local discretionary policy

## Immediate Priorities

The highest-value near-term work is:

1. `M3` should separate object checks from replay. Further persistence, publication and profile work needs a specific use case. Three-role governance proposals remain drafts.
2. `M4` should verify the two-revision catch-up and capability isolation.
3. continue strengthening interop fixtures and negative tests as each remaining rule or follow-up slice lands
4. preserve the now-closed `M2` proof surface while future follow-up work lands around it

## What Moves a Milestone Forward

A milestone should normally move only when all of these are true:

1. the core behavior exists in `mycel-core` or another shared implementation layer, not only in CLI glue
2. CLI or simulator surfaces expose the behavior in a stable enough form for internal use
3. fixtures or negative tests cover the new rule or behavior
4. the change narrows the first-client path instead of widening the protocol scope prematurely

## Not Yet the Target

The roadmap does not currently treat these as near-term targets:

1. rich editor UX
2. production network deployment
3. generalized app runtime
4. broad plugin systems
5. rapid protocol-core expansion driven by speculative design notes
