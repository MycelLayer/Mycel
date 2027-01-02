# Mycel Progress View

Updated 2027-01-02. The [roadmap](project/ROADMAP.md) sets the build order. The [checklist](development/IMPLEMENTATION-CHECKLIST.en.md) records the acceptance criteria.

## Current Work

Mycel can reconstruct stored text and select a reading. Work on `M3` and `M4` now focuses on explaining that choice and checking what actually happened during sync.

1. Keep the `M1` checks and the agreed `M2` replay, storage and rebuild tests passing.
2. `M3` · Distinguish revision object checks from replay of the selected state. [#78](https://github.com/MycelLayer/Mycel/issues/78)
3. `M4` needs a one-pass sync from depth 1 to 3 ([#23](https://github.com/MycelLayer/Mycel/issues/23)) and separate checks for View and Snapshot capabilities ([#24](https://github.com/MycelLayer/Mycel/issues/24)).

### [Reader milestones](reader/READER-ROADMAP.en.md) · [MVP tracker](https://github.com/MycelLayer/Mycel/issues/259)

Reader R1 (alpha.1) passed its exit test. [R2](reader/R2-ACCEPTANCE.en.md) · All 12 shared comparisons reproduced the visible differences and settings in fresh browser sessions. R2 accepted. Screen-reader speech remains unverified and is tracked under R6.5.

R3 · History helpers and the pinned history resource decoder are landed; Rust can resolve recorded and unavailable parent edges without inferring ancestry. Timeline, diagram, parent/child controls and the browser comparison exit test remain open. [#312](https://github.com/MycelLayer/Mycel/pull/312) · [#325](https://github.com/MycelLayer/Mycel/pull/325) · [#223](https://github.com/MycelLayer/Mycel/issues/223) · [#283](https://github.com/MycelLayer/Mycel/issues/283) · [#284](https://github.com/MycelLayer/Mycel/issues/284) · [#287](https://github.com/MycelLayer/Mycel/issues/287)

R4 · Quotation helpers bind selections to pinned revisions, format citations and index evidence; browser UTF-16 offsets can be converted to exact Unicode scalar ranges. Rust and Web share 12 synthetic quotation and verification-status cases. UI wiring, copying citations, real replay-to-quote evidence and offline bundle verification remain open. [#319](https://github.com/MycelLayer/Mycel/pull/319) · [#320](https://github.com/MycelLayer/Mycel/issues/320) · [#324](https://github.com/MycelLayer/Mycel/issues/324) · [#103](https://github.com/MycelLayer/Mycel/issues/103)

Parallel Reader work · The extensible EN/zh-TW locale registry and portable switch-label catalog are landed; migrating the remaining message catalogs and testing further locales are still open. [#298](https://github.com/MycelLayer/Mycel/issues/298) · [#308](https://github.com/MycelLayer/Mycel/issues/308) · [#300](https://github.com/MycelLayer/Mycel/issues/300)–[#306](https://github.com/MycelLayer/Mycel/issues/306). [Reader SDK](reader/READER-SDK.en.md) remains an incremental extraction, not a native release.

## Milestone Timeline

```mermaid
flowchart LR
  subgraph Minimal
    M1["M1<br/>Core Object and Validation Base<br/>Gate passed"]
    M2["M2<br/>Replay, Storage, and Rebuild<br/>Agreed scope complete"]
  end

  subgraph ReaderPlusGovernance["Reader-plus-governance"]
    M3["M3<br/>Reader and Governance Surface<br/>Early partial"]
  end

  subgraph FullStack["Full-stack"]
    M4["M4<br/>Wire Sync and Peer Interop<br/>Early partial"]
    M5["M5<br/>Selective App-Layer Expansion<br/>Later"]
  end

  M1 --> M2 --> M3 --> M4 --> M5
```

## Milestone Snapshot

| Milestone | Status | Evidence and scope | Next step |
| --- | --- | --- | --- |
| `M1` | Gate passed | Object types, canonical encoding, IDs and signatures are covered. | Keep the minimal-client tests passing. |
| `M2` | Agreed scope complete | Replay checks `state_hash`. Local stores and indexes can be rebuilt. | Broader merge authoring remains outside this milestone. |
| `M3` | Early partial | Readers can list profiles compactly and compare filtered View history using persisted indexes. | Distinguish revision object checks from replay of the selected state. |
| `M4` | Early partial | Local peers can resync and fetch selected documents. The depth-3 fixture starts at depth 2. | Test a two-revision delta and each optional capability independently. |
| `M5` | Later | Expand application support selectively. | Wait for stable core and sync behavior. |

## Recent Evidence

- `M3` now persists indexes for profile, document and combined history queries ([#27](https://github.com/MycelLayer/Mycel/issues/27)). `view history` compares adjacent records after filtering and supports `--fail-on-change` and `--fail-on-policy-change` ([#43](https://github.com/MycelLayer/Mycel/issues/43)). `head profile list --summary-only` keeps ordered IDs, counts and reuse hints ([#44](https://github.com/MycelLayer/Mycel/issues/44)).
- `M4` preserves pending roots and their dependencies for unaffected documents during `HEADS replace=true`. The [depth-3 fixture](../fixtures/object-sets/depth-3-catchup/fixture.json) starts with genesis and one more revision. Only one revision and its patch are missing.
- The [simulator report](../sim/reports/README.md#reading-a-run) now distinguishes observed matches, failures, skipped checks and unsupported checks ([#76](https://github.com/MycelLayer/Mycel/issues/76)). The replay finding from the [code review](./reviews/2026-12-28/code-review.md) remains open.

## Implementation Matrix

The matrix describes each area across milestones. The minimal-client gate is complete. Later work can still be open in the same area.

| Area | Status | Milestone | Current evidence |
| --- | --- | --- | --- |
| 1. Repo and build setup | Done | `M1` | The Rust workspace builds and runs the CLI and simulator tests. |
| 2. Object types and IDs | Done | `M1` | The minimal client checks the required v0.1 object families and IDs. |
| 3. Canonical serialization and hashing | Done | `M1` | Shared encoding and hashing helpers cover the minimal client. |
| 4. Signature verification | Done | `M1` / `M4` | Object and wire signatures are checked. Session rules are tracked separately. |
| 5. Patches and revisions | Mostly done | `M2` | Replay checks dependencies, ancestry and resulting state hashes within the agreed scope. |
| 6. Local state and storage | Mostly done | `M2` | Ingest, rebuild and recovery tests include multiple documents and competing branches. |
| 7. Wire protocol | Partial | `M4` | Session order, sender, reachability and termination checks are covered. Test each optional message when only the other capability is present. |
| 8. Sync workflow | Partial | `M4` | Scoped `HEADS` replacement retains pending dependencies for unaffected documents. Current tests cover depth 2 to 3. Depth 1 to 3 is open. |
| 9. Views and head selection | Mostly done | `M3` | The selection trace reports which field broke a score tie after viewer filtering. [#212](https://github.com/MycelLayer/Mycel/pull/212) |
| 10. Merge generation | Partial | `M2` | Local authoring uses a conservative merge profile. Broader generation is deferred. |
| 11. CLI and API | Partial | `M2` / `M3` / `M4` | History filters, policy comparisons and compact profile lists are available. Inspection should distinguish object checks from state replay. |
| 12. Interoperability tests | Partial | `M1` / `M2` / `M4` | Multi-process tests run locally. The simulator records each check. An unchecked or failed required assertion prevents a pass. |
| 13. Ready-to-build gate | Done | `M1` | All minimal-client criteria are checked. Public-network readiness is outside this gate. |

## Suggested Reading Path

1. Read [`ROADMAP.md`](project/ROADMAP.md) for build order and milestone intent.
2. Read [`IMPLEMENTATION-CHECKLIST.en.md`](development/IMPLEMENTATION-CHECKLIST.en.md) for section-by-section closure items.
3. Read [`DEV-SETUP.md`](./DEV-SETUP.md) if you are starting from a fresh environment or onboarding a new agent.
4. Read [`GITHUB-ADOPTION-PLAN.md`](./GITHUB-ADOPTION-PLAN.md) for repo workflow and security-adoption status, including the enabled GitHub CodeQL default setup and the already-fixed first workflow-permissions findings.
5. Use [`progress.html`](../pages/progress.html) for the public visual summary.
