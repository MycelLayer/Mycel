# Reader decisions and revision history

[R0.10 roadmap](READER-ROADMAP.en.md#r0--foundation) · [Reader API](READER-API.en.md#4-look-up-a-profile) · [Protocol §10](../protocol/PROTOCOL.en.md#10-view-and-acceptance)

A reader opens **𠮷野。** under North Bank and **吉野。** under South Bank. Both revisions still exist in the same history. Which one can the reader cite? Either one, by its fixed revision and block. To describe a group's position, the reader also needs the governing profile, the time and the evidence for that decision.

## R0.10 Reading the labels

| Question | Label | Evidence needed |
| --- | --- | --- |
| Where does this branch end? | Structural tip | Within the stated document history and time boundary, the revision has no included descendant. Follow every parent edge, including merge parents. Qualify the claim as local to the available graph when edges are unresolved. |
| Which tips can enter selection? | Eligible head | Apply [§10.1.2](../protocol/PROTOCOL.en.md#1012-eligible-heads) to the fully verified revisions for this document at or before the effective time. Check signatures, dependencies and replayed state. A later invalid edit cannot displace a verified tip. |
| What did this run return? | Selected revision | The selector returned this revision ID for the stated input set, profile settings and time. The result may follow from a tie-break with zero support. |
| Which version governs this reading? | Accepted head under a fixed profile | The active fixed profile for this document family reproducibly selects that eligible revision from verified objects. Identify the protocol profile, publish its parameters and retain the decision trace. Scope the claim to that profile, dataset and time. |
| What is awaiting a decision? | Pending proposal | An explicit review record or a published review rule identifies this revision as still awaiting a decision for the group at that time. A branch, missing support or loss in selection alone proves no review status. |

These labels answer independent questions. A proposed edit can be a structural tip. An older version can remain a valid citation after gaining a descendant. A maintainer's signed View supplies evidence for selection. Authorship, a valid signature or one View alone cannot establish group approval.

### Acceptance and support

[Protocol §3.4](../protocol/PROTOCOL.en.md#34-accepted-head-is-profile-governed-not-global-truth) defines acceptance relative to the governing profile. Under v0.1, the selector ranks eligible heads by weighted support, then newer revision timestamp, then lexicographically smaller revision ID. A conforming result can therefore be the profile's accepted head with zero support. Show the support separately. Never describe a tie-break as a vote, infer consensus from the winner or invent a minimum vote count.

For an active acceptance claim, bind the document to the fixed v0.1 `policy_hash` and use the same verified objects, published parameters and effective time as the recorded decision. Keep the candidate scores, selected ID and underlying evidence available for audit. A static export describes that snapshot. A browser replay of one selected revision checks its text and ancestry only. If the profile binding or decision evidence is missing, label the result **selected** and limit the explanation to what the export establishes.

### A fork at four times

The [fictional groups](../../apps/reader/README.md#fictional-groups) share `doc:places`. In the [signed sample](../../apps/reader-export/fixture/groups.json), A is 𠮷野。 (`rev:046a3a5…`) and B is 吉野。 (`rev:a9cac13…`). Both descend directly from 古𠮷野。 (`rev:4150638…`). These are abbreviated IDs for display.

| Effective time (Unix seconds) | Structural tips | North Bank selection | South Bank selection | What changed |
| --- | --- | --- | --- | --- |
| 1700000010 | Original | Original | Original | Only the original exists within the boundary. |
| 1700000030 | A, B | A | A | Both tips score zero. Their timestamps match, so A's smaller ID decides. |
| 1700000040 | A, B | A | B | Two signed Views enter the time window. Each group counts a different maintainer and gives its chosen tip weight one. |
| 1700000050 | A, B | A | B | The published preview uses this boundary. Both tips remain visible in history. |

To reproduce the table, run the [Reader export](../../apps/reader/README.md#run-from-the-repository-root). In a temporary copy of `v1/<dataset>/groups.json`, set both profiles' `effective_selection_time` to each row in turn. Call [Core's `inspect_heads_from_path`](../../crates/mycel-core/src/head.rs) on the same copy for `doc:places` with `Some("north")` and `Some("south")`. Compare the eligible IDs, scores and selected IDs. The [exporter](../../apps/reader-export/src/groups.rs) separately replays each revision and requires one supported winner per group for the published preview.

**Preview boundary.** The two Reader aliases `north` and `south` share a single `policy_hash` and differ in their admitted maintainer keys. They illustrate alternative selector configurations. They cannot identify two independent v0.1 protocol profiles. Keep both results labeled as fictional selections. Before presenting two distinct accepted heads, supply distinct fixed protocol profile identities, matching signed Views and reproducible decisions for the same history.

### Display rules

- A fixed link resolves its exact revision and block even when a profile changes. Never redirect a citation to a selected tip.
- Report a pending list only for the assessed group and time. In [Reader API v1](READER-API.en.md#4-look-up-a-profile), `pending: null` means unassessed, `[]` means assessed with none pending, and listed IDs identify documented pending revisions. The fictional preview exports `null` for both groups.
- Reserve `no_consensus` for an explicit agreement rule. Use `no_eligible_head` when no candidate qualifies and `blocked` when activation is delayed or frozen for all remaining candidates. A missing dependency or failed verification is a separate evidence problem. Never substitute the newest revision for an absent selection.
- Keep object checks separate from state verification and avoid unsupported tie-break explanations. The [Core audit](READER-CORE-API-AUDIT.en.md#r02-gaps-and-reader-impact) records both limits. R0.11 covers the expected outcomes when support or review status changes.

## R0.11 Support and pending edits

**A reader can see an edit selected while its review is still open.** Preserve both facts. Keep a link to the earlier text available and explain the change in the eligible tips. Do not present the earlier text as today's winner or call an open review an approval.

### What counts as a change

- **Endorsement.** For each admitted maintainer, take the latest verified View for the matching policy in the current epoch at or before the effective time. Resolve equal timestamps by the smaller View ID. A reference to an eligible tip contributes the maintainer's effective weight once. A new reference replaces the earlier one.
- **Withdrawal.** A newer qualifying View from the same key can omit this document while retaining another document. The omitted document receives no support from this key. An empty `documents` map is [invalid](../../crates/mycel-core/src/protocol.rs). A View naming an ineligible revision also gives no support. Never fall back to an older View. A future View or one for another policy cannot withdraw this signal. Recompute every score, even if the selected ID stays the same.
- **Pending edit.** Only an explicit assessment can put a revision in `pending`. Review status alone changes no protocol score. An unpublished draft outside the verified set leaves the prior graph intact. A verified child inside the time boundary displaces its parent as a tip. Support for the parent does not transfer to the child. A separate sibling leaves the supported tip eligible.

These rules follow [maintainer signals in §10.1.3](../protocol/PROTOCOL.en.md#1013-maintainer-signals). At the next epoch, recompute support from that epoch's qualifying Views. Preserve old records for audit. A disappearance of support alone establishes neither an explicit rejection nor a lack of consensus.

### One signed timeline

The [regression test](../../apps/reader-export/tests/decisions.rs) reuses the original, A and B from the fictional fork. It substitutes [one test maintainer and four signed Views](../../apps/reader-export/fixture/decisions.json) for the two groups' Views. C is a child of A with the reading 新𠮷野。 and ID `rev:d52ecd6…`. All times below are seconds after 1700000000, within one epoch. The review example assumes a separate record opens review of C at +70 and remains open. Only the last column depends on this assumption.

| Time | Event | Eligible tips and support | Selected revision and reason | Reader pending list |
| --- | --- | --- | --- | --- |
| +30 | Both children exist | A 0, B 0 | A by smaller ID | `null` |
| +40 | Endorse B | A 0, B 1 | B by support | `null` |
| +50 | A new View lists only the protocol document | A 0, B 0 | A by smaller ID after withdrawal | `null` |
| +60 | Endorse A | A 1, B 0 | A stays selected, now with support | `null` |
| +70 | C enters history and review opens | B 0, C 0 | C by newer timestamp, still pending | `[C]` |
| +80 | Endorse B | B 1, C 0 | B by support, C remains available | `[C]` |

Run `cargo test --locked -p reader-export --test decisions` from the repository root. The test replays all four revisions and checks the complete eligible set, support and winner at each boundary. The pending column specifies expected Reader behavior for R5. Core does not supply review records. Without the assumed record, leave `pending` unassessed throughout. With an explicit assessment finding no open proposal, return `[]`. Use full revision IDs in API responses.

In every row, a saved link to A still resolves to 𠮷野。 Switching profiles or withdrawing support never rewrites this quotation. A missing dependency must surface as incomplete evidence, with no silent substitution.
