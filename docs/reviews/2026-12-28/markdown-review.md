# Mycel Markdown review · 28 December 2026

Reviewed [`762d8c5`](https://github.com/MycelLayer/Mycel/tree/762d8c5ce7be9c3ca35b6d3a658f81fd2eebcc4f). This is a dated review. The [roadmap](../../project/ROADMAP.md) tracks current work.

[Full report and searchable file index in Traditional Chinese](./Mycel-Markdown-Review.html) · [Open governance question](../../design-notes/DESIGN-NOTES.client-non-discretionary-multi-view.en.md#111-governance-continuity-after-maintainer-inactivity)

Download the HTML file and open it locally to search all 184 paths, inspect the captured CLI results or save the two example bundles. The report works offline. Its source links point to the reviewed commit.

## What happens when no one publishes another View?

A fictional local history records two names for one bridge. Both revisions and all three signed Views stay fixed. Only the effective selection time changes. The example uses 3,600-second epochs starting at zero.

| Time in seconds | Epoch | 月橋 score | 月牙橋 score | Default reading | Deciding factor |
| --- | --- | --- | --- | --- | --- |
| 3,599 | 0 | 2 | 1 | 月橋 | Weighted support |
| 3,600 | 1 | 0 | 0 | 月牙橋 | Later revision timestamp |

This follows [v0.1 §10.1.3](../../protocol/PROTOCOL.en.md#1013-maintainer-signals) and [§10.1.4](../../protocol/PROTOCOL.en.md#1014-selector-score). The previous Views remain available for audit. They stop contributing direct support when the epoch changes. A reader should be able to tell when a tie-break determines the reading in the absence of current support.

## What the designs already cover

The [first-client scope](../../design-notes/DESIGN-NOTES.first-client-scope-v0.1.en.md) already proposes a "Why this text" panel and six success criteria. The [canonical text profile](../../design-notes/DESIGN-NOTES.canonical-text-profile.en.md) preserves parallel witnesses. The [citation schema](../../design-notes/DESIGN-NOTES.commentary-citation-schema.en.md) describes four ways to bind a citation. The [governance history design](../../design-notes/DESIGN-NOTES.governance-history-security.en.md) calls for retaining decision traces and rebuilding accepted state.

One acceptance example could connect these designs. Cite 月橋 at 3,599, open the same citation after the epoch boundary, and show the current reading separately. A second reader should be able to reproduce the old decision using the original verified object set, full fixed profile parameters, selection time and trace. If evidence is missing, identify the gap. A revision ID can recover the cited wording without explaining why it was selected.

## Findings to resolve

| Area | Evidence at the reviewed commit | Suggested follow-up |
| --- | --- | --- |
| Wire compatibility | [Simplified Chinese §§9–10](../../protocol/WIRE-PROTOCOL.zh-CN.md#9-snapshot_offer) omit the earlier capability advertisement checks for `SNAPSHOT_OFFER` and `VIEW_ANNOUNCE` and the resulting `WANT` eligibility rules in [English](../../protocol/WIRE-PROTOCOL.en.md#9-snapshot_offer) and [Traditional Chinese](../../protocol/WIRE-PROTOCOL.zh-TW.md#9-snapshot_offer). | Align §§9, 10 and 13 with the same positive and negative cases. |
| M4 catch-up | The [checklist](../../development/IMPLEMENTATION-CHECKLIST.en.md) marks depth 1 to at least 3 complete. The [matrix](../../../sim/tests/test-matrix.md#production-replication) and [fixture metadata](../../../fixtures/object-sets/depth-3-catchup/fixture.json) start at depth 2. | Keep the one-step case. Provide separate evidence for fetching both missing revisions from depth 1, or narrow the claim. |
| Simulator results | The [workspace guide](../../development/RUST-WORKSPACE.md) describes accepted-head agreement. The [comparison](../../../crates/mycel-sim/src/run.rs) uses leaf sets. | Report leaf, selected-head and rendered-state comparisons separately. |
| M3 scoring | [§10.1.4](../../protocol/PROTOCOL.en.md#1014-selector-score) defines weighted maintainer support. The [three-role draft](../../design-notes/DESIGN-NOTES.viewer-editor-view-maintainer-checks-and-balances.en.md) adds bounded viewer adjustments. | Label the rule and input set in each example so implementers can distinguish baseline and experimental scoring. |
| Planning | English and Traditional Chinese checklists each have 137 checked and 5 open items. [Simplified Chinese](../../development/IMPLEMENTATION-CHECKLIST.zh-CN.md) has 72 checked and 46 open and omits the post-M1 sections. | Label translation freshness and include each maintained checklist in the [sync plan](../../PLANNING-SYNC-PLAN.md). The counts use different scopes. |
| Translation coverage | The Traditional Chinese app-signing, auto-signer consent and forum drafts omit the separate envelope layer, in-flight and concurrent requests, and discussion anchors respectively. | Identify the missing sections at the top of the affected translations until they are synchronized. |
| Domain-neutral examples | The sensor-triggered donation design names a specific practice in both languages. [Project intent](../../project/PROJECT-INTENT.md) assigns generic technical examples to L1. | Keep the motivating scenario in project intent and use a qualifying sensor session in the technical note. |
| Developer guidance | The [simulator guide](../../../sim/README.md) still says single-process only. The roadmap shows `--transcript` where `sync pull` takes a positional input. Setup guides say `stable` while the [toolchain file](../../../rust-toolchain.toml) pins 1.94.0. | Point to the current pipe example and distinguish the pinned toolchain from the declared minimum version. |
| Navigation | Two paths start at a local checkout in the [tool review flow](../../MATURE-TOOL-REVIEW-FLOW.md) and [Traditional Chinese glossary](../../TERMINOLOGY.zh-TW.md). Four Traditional Chinese runtime design notes repeat section numbers. | Use relative links and repair numbering. The full report identifies each section. |

## Scope and limits

The review parsed 46,464 lines in 184 tracked Markdown files, grouped into 117 topics by language suffix. It compared headings, terms, examples, requirements and checklists, then revisited relevant passages and discrepancies. It checked 417 local Markdown links out of 441 links, parsed 116 JSON or JSONC examples and matched 44 simulator case paths to the matrix. It did not validate every external URL or proofread every translated sentence. The report and these review files were created after the snapshot.
