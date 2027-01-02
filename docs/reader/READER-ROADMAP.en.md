# Mycel Reader MVP roadmap

[English](READER-ROADMAP.en.md) · [繁體中文](READER-ROADMAP.zh-TW.md) · [简体中文](READER-ROADMAP.zh-CN.md)

**Draft v0.1 · 2027-01-01 to 2027-02-28 · Target release `mycel-reader v0.1.0`**

Can a reader compare two passages, explain whose version they are reading and verify a quotation offline? Test this with chapter 1 of the *Daodejing* and the history of Mycel’s own protocol specification. The public demo should require no installation, account or command line.

R0–R7 track the proposed Reader work separately from the [core roadmap](../project/ROADMAP.md) and [implementation checklist](../development/IMPLEMENTATION-CHECKLIST.en.md). Existing M3 and M4 work stays active. All dates, allocations and release labels are estimates pending the R0 API review.

## Milestones and exit tests

| 2027 | Work and estimated hours | Exit test | Reader release |
| --- | --- | --- | --- |
| Jan 1–7 | **R0 · Foundation** (12–20). Record architecture and stack choices, inventory Core APIs, define the Reader API and set up CI. Check sources and rights for three editions, import specification revisions, model two fictional groups and clarify accepted-head semantics. | One command starts the environment. The API returns both collections with source information. | — |
| Jan 8–14 | **R1 · Read** (16–24). Add collection, chapter and revision navigation, stable links, responsive layout, light and dark themes, English and Traditional Chinese. | A reader opens a link to a specific revision and reads it without a CLI. | alpha.1 |
| Jan 15–21 | **R2 · Compare** (16–24). Show inline and side-by-side block and Unicode character differences. Allow jumping between changes and optionally ignoring punctuation. | A shared link reproduces the same comparison and settings. | — |
| Jan 22–28 | **R3 · History** (20–32). Connect the timeline and revision graph to parent, child, author, editor and comparison views. | Trace a branch and merge. Distinguish recorded digital edits from hypotheses about ancient sources. | alpha.2 |
| Jan 29–Feb 4 | **R4 · Verify and cite** (24–40). Show integrity and signature details, copy a citation and export a verification bundle. | Verify offline, detect changed content and distinguish missing evidence from failed checks. A valid signature alone cannot establish historical authenticity. | — |
| Feb 5–11 | **R5 · Perspectives** (20–32). After settling acceptance rules, show each profile’s accepted revision, pending proposals and reasons. Add regression tests. | Compare two decisions over the same history. Explain disagreement and handle no consensus or no eligible head explicitly. | beta.1 |
| Feb 12–18 | **R6 · Public demo** (12–20). Add a guided introduction, source notes and a README link. Review browser support, accessibility and privacy. | A new visitor can try all core tasks from a public read-only URL. | rc.1 |
| Feb 19–28 | **R7 · Validation** (16–24). Observe at least five external readers, record confusion, fix critical issues and finish the guide, release notes and retrospective. | Review the targets below, document gaps and decide whether to release and what to pursue in v0.2. | v0.1.0 |

## Implementation checklist

Track progress here. Keep IDs stable and append new numbers within each milestone. When checking an item, link the commit, test result or deliverable beside it. Update IDs, checkboxes and evidence in all three languages together. Each exit test applies to the whole milestone.

### R0 · Foundation

- [x] R0.1 — Map existing mycel-core APIs to Reader tasks. [API map](READER-CORE-API-AUDIT.en.md#r01-core-api-map)
- [x] R0.2 — List missing capabilities and their impact on readers. [Reader gaps](READER-CORE-API-AUDIT.en.md#r02-gaps-and-reader-impact)
- [x] R0.3 — Record the architecture, stack and tradeoffs in a decision record. [ADR 001](READER-ARCHITECTURE.en.md)
- [x] R0.4 — Define Reader API requests, responses and error examples. [Reader API v1](READER-API.en.md)
- [x] R0.5 — Set up the project layout, one-command startup and CI smoke test. [Startup and smoke test](../../apps/reader/README.md)
- [x] R0.6 — Select three editions of chapter 1 of the Daodejing. [Edition selection](DAODEJING-01.en.md#r06-edition-selection)
- [x] R0.7 — Document each source, transcription and redistribution permission. [Transcription and reuse](DAODEJING-01.en.md#r07-transcription-and-redistribution)
- [x] R0.8 — Import specification revisions with their original commit IDs. [Protocol import](../../apps/reader/README.md#protocol-import)
- [x] R0.9 — Create two clearly fictional groups sharing one revision history. [Fictional groups](../../apps/reader/README.md#fictional-groups)
- [x] R0.10 — Document how accepted heads differ from structural tips and proposals. [Decision labels and worked example](ACCEPTANCE.en.md#r010-reading-the-labels)
- [x] R0.11 — Specify expected outcomes for endorsement, withdrawal and pending edits. [Support and pending edits](ACCEPTANCE.en.md#r011-support-and-pending-edits)

**Exit test** · Start from a clean checkout and retrieve both collections with sources. [Collection checks](../../apps/reader/README.md#r0-collection-checks)

### R1 · Read

[alpha.1 · Exit test passed · 2027-01-01](../../apps/reader/README.md#r1-acceptance)

- [x] R1.1 — List both collections with their source notes. [Collection index](../../apps/reader/README.md#collection-index)
- [x] R1.2 — Navigate chapters and specification sections. [Navigation](../../apps/reader/README.md#chapter-and-section-navigation)
- [x] R1.3 — Select a revision and display its identifier. [Revision picker](../../apps/reader/README.md#select-a-revision)
- [x] R1.4 — Render ordered blocks while preserving punctuation and paragraph breaks. [Ordered blocks](../../apps/reader/README.md#read-blocks-in-order)
- [x] R1.5 — Link directly to a fixed revision and passage. [Fixed passage links](../../apps/reader/README.md#share-a-fixed-passage)
- [x] R1.6 — Test narrow and wide screens for clipped text. [Layout checks](../../apps/reader/README.md#narrow-and-wide-screens)
- [x] R1.7 — Support light and dark themes with readable contrast. [Reading themes](../../apps/reader/README.md#reading-themes)
- [x] R1.8 — Switch between English and Traditional Chinese without losing position. [Language test](../../apps/reader/smoke-language.mjs)
- [x] R1.9 — Explain unavailable revisions and offer a route back to the collection. [Recovery test](../../apps/reader/smoke-recovery.mjs)

**Exit test** · Open a shared passage in a fresh browser session without a CLI.

### R2 · Compare

[2027-01-02 · #260](R2-ACCEPTANCE.en.md) · All 12 shared comparisons reproduced the visible differences and settings in fresh browser sessions. R2 accepted. Screen-reader speech remains unverified and is tracked under R6.5. Inline navigation wraps and counts a replacement as two stops. Split view has no jump controls.

- [x] R2.1 — Choose two revisions and label each side with its source. [smoke-compare-picker.mjs](../../apps/reader/smoke-compare-picker.mjs) · [#180](https://github.com/MycelLayer/Mycel/pull/180)
- [x] R2.2 — Align blocks and flag unmatched passages. [compare-blocks.test.mjs](../../apps/reader/compare-blocks.test.mjs)
- [x] R2.3 — Test Unicode differences with combining marks and rare characters. [compare-text.test.mjs](../../apps/reader/compare-text.test.mjs)
- [x] R2.4 — Show insertions and deletions inline without relying on color alone. [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)
- [x] R2.5 — Display aligned passages side by side. [#143](https://github.com/MycelLayer/Mycel/issues/143)
- [x] R2.6 — Toggle punctuation filtering without changing the source text. [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)
- [x] R2.7 — Jump to the previous or next difference. [#144](https://github.com/MycelLayer/Mycel/issues/144)
- [x] R2.8 — Encode both revisions and comparison settings in a shareable link. [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)

**Exit test** · Reopen a link and reproduce the same visible differences.

### R3 · History

The extensible [Reader locale registry](READER-I18N.en.md) and portable switch-label catalog are landed for English and Taiwan Traditional Chinese. Remaining UI catalog migration and additional-locale tests are tracked by [#300](https://github.com/MycelLayer/Mycel/issues/300)–[#306](https://github.com/MycelLayer/Mycel/issues/306). [#297](https://github.com/MycelLayer/Mycel/issues/297) · [#298](https://github.com/MycelLayer/Mycel/issues/298) · [#308](https://github.com/MycelLayer/Mycel/issues/308)

[Reader SDK](READER-SDK.en.md) · Share reading rules across Web and native clients. R3–R4 isolate logic, R4–R5 compare results, R6–R7 exercise the Web integration. Evaluate native bindings after MVP.

The history helpers lay out recorded links, flag missing parents, separate claimed and observed dates, and build pinned comparisons. The browser still needs to connect these steps so readers can trace a fork and compare both parents of a merge. [#261](https://github.com/MycelLayer/Mycel/pull/261) · [#264](https://github.com/MycelLayer/Mycel/pull/264) · [#265](https://github.com/MycelLayer/Mycel/pull/265) · [#266](https://github.com/MycelLayer/Mycel/pull/266) · [#223](https://github.com/MycelLayer/Mycel/issues/223) · [#312](https://github.com/MycelLayer/Mycel/pull/312) · [#325](https://github.com/MycelLayer/Mycel/pull/325). The pinned history envelope is now validated against its dataset/document and revision membership; Rust resolves ordered recorded and unresolved parent edges. Neither establishes history authenticity or a browser exit.

- [ ] R3.1 — Build a timeline from recorded digital revisions.
- [ ] R3.2 — Draw the revision graph with labeled parent links.
- [ ] R3.3 — Navigate from a revision to every available parent and child.
- [ ] R3.4 — Show author and editor information with unknown values marked.
- [ ] R3.5 — Label timestamp sources and distinguish claimed dates from observed dates.
- [ ] R3.6 — Keep inferred manuscript relationships separate from recorded edits.
- [ ] R3.7 — Launch a comparison from two history nodes.
- [ ] R3.8 — Test a history with a fork, a merge and an unavailable parent.

**Exit test** · Trace both parents of a merge and compare their passages.

### R4 · Verify and cite

Quotation helpers bind selections to pinned revisions, format citations and index evidence; browser UTF-16 offsets can be converted to exact Unicode scalar ranges. Rust and Web share 12 synthetic quotation and verification-status cases. UI wiring, copying citations, real replay-to-quote evidence and offline bundle verification remain open. [#319](https://github.com/MycelLayer/Mycel/pull/319) · [#320](https://github.com/MycelLayer/Mycel/issues/320) · [#324](https://github.com/MycelLayer/Mycel/issues/324) · [#103](https://github.com/MycelLayer/Mycel/issues/103)

- [ ] R4.1 — Bind a selected quotation to its revision and block IDs.
- [ ] R4.2 — Copy a citation with source, passage and stable link.
- [ ] R4.3 — Check content integrity through Core.
- [ ] R4.4 — Verify signatures and identify the signing keys.
- [ ] R4.5 — Distinguish passed, failed and incomplete checks.
- [ ] R4.6 — Show evidence and explain the limits of historical claims.
- [ ] R4.7 — Define a bundle manifest covering the quote and required evidence.
- [ ] R4.8 — Export the bundle for the selected passage.
- [ ] R4.9 — Recheck the exported bundle with networking disabled.
- [ ] R4.10 — Test changed text, invalid signatures and missing evidence separately.

**Exit test** · Verify a genuine bundle offline and distinguish alteration from missing data.

### R5 · Perspectives

Fixture-only verification now checks the two fictional profiles differ only in View admission ([#318](https://github.com/MycelLayer/Mycel/pull/318)). The selection matrix ([#101](https://github.com/MycelLayer/Mycel/issues/101)) and actual profile-switching exit remain open.

- [ ] R5.1 — Map the R0 acceptance rules to regression tests before enabling selection.
- [ ] R5.2 — List the two fictional profiles with their governing rules.
- [ ] R5.3 — Switch profiles while keeping the underlying history fixed.
- [ ] R5.4 — Display the revision each profile accepts.
- [ ] R5.5 — List pending proposals separately from the accepted revision.
- [ ] R5.6 — Explain the decision using the relevant evidence and rule.
- [ ] R5.7 — Compare the two accepted versions directly.
- [ ] R5.8 — Explain a lack of consensus and the evidence available.
- [ ] R5.9 — Report when no head qualifies and show the relevant exclusions.

**Exit test** · Explain two different decisions over identical history and exercise both empty states.

### R6 · Public demo

- [ ] R6.1 — Package both collections with source and license notices.
- [ ] R6.2 — Deploy a read-only demo without sign-in or installation.
- [ ] R6.3 — Guide a first-time visitor through one example passage.
- [ ] R6.4 — Check deep links and comparisons across supported browsers.
- [ ] R6.5 — Test keyboard navigation, focus order and readable labels. Verify spoken insertions, deletions, position and total in [cases 04 and 07](R2-ACCEPTANCE.en.md#cases).
- [ ] R6.6 — Review data collection, local storage and exported data for privacy.
- [ ] R6.7 — Link to the working demo from the README.
- [ ] R6.8 — Run the complete reader journey in a clean browser profile.

**Exit test** · Confirm a visitor can complete all core tasks from the public URL.

### R7 · Validation and release

- [ ] R7.1 — Prepare timed prompts using the validation targets below.
- [ ] R7.2 — Recruit at least five external readers.
- [ ] R7.3 — Record task times, confusion and unaided completion per participant.
- [ ] R7.4 — Ask the closing question and summarize concrete needs anonymously.
- [ ] R7.5 — Fix critical correctness issues and rerun affected tasks.
- [ ] R7.6 — Finish the user guide and release notes with known limitations.
- [ ] R7.7 — Record the retrospective, release decision and v0.2 priorities.

**Exit test** · Compare results with targets and document any gaps before deciding on release.

## Scope and capacity

Budget 136–216 Reader engineering hours over roughly eight weeks (17–27 per week), excluding Core maintenance and time waiting for testers. Reassess the optimistic Feb 14, target Feb 28 and conservative Mar 31 scenarios after reviewing offline verification, governance and integration risks.

Proposed allocation: 60% Reader, 25% Core correctness and maintenance, 10% documentation, 5% exploration. Prioritize acceptance rules, verification, Reader APIs, CI, dependencies and regressions. Defer unrelated protocol expansion. See the [feature policy](../../AGENTS.md#feature-policy).

Keep the MVP read-only. Revisit editing, personal profiles, arbitrary imports and full-text search in v0.2 at the earliest, then P2P controls and collaboration in v0.3. Leave AI interpretation, native apps and accounts open. Possible 2027 themes after Q1 reading and verification are Q2 import and publishing, Q3 collaboration and governance, and Q4 synchronization and distribution.

## User validation

Time each task from the prompt. Aim for at least 80% of participants to finish all core tasks unaided and zero known critical correctness issues at release.

- Explain Mycel’s purpose within 30 seconds and find a textual difference within 30 seconds.
- Trace a revision within 60 seconds and produce a verifiable citation within 60 seconds.
- Switch perspectives within 10 seconds.

Ask each reader, “What would you lose if Mycel disappeared tomorrow?” Record concrete uses and unmet needs alongside completion times. Revisit the product premise if nobody identifies a loss.
