# Reader MVP · Core API audit

[Reader roadmap](READER-ROADMAP.en.md) · R0.1 and R0.2 · [Reviewed revision 88bf770](https://github.com/MycelLayer/Mycel/tree/88bf770e375fb98ec1016ed91605c9464e550497)

Start with a link to a **fixed revision and block**. A reader who saves a quotation must be able to reopen the same text after a group changes its preferred revision. Core already supports replay by ID and selection by profile through separate paths. Keep those paths separate in the Reader API.

This is a source review of the [public Rust modules](../../crates/mycel-core/src/lib.rs), CLI consumers and existing tests. It covers the read-only MVP. The tests below are evidence of intended behavior and were not run for this audit. R0.3 and R0.4 still own the architecture and API contract.

## R0.1 Core API map

All names below are relative to `mycel_core`. The store root and profile input path belong to the application. Resolve public IDs against the published collection before loading objects.

| Reader task | Existing entry points | What Reader can use |
| --- | --- | --- |
| R0, R1 · Browse collections | [store](../../crates/mycel-core/src/store.rs) `load_store_index_manifest`, `load_stored_object_value` and [protocol](../../crates/mycel-core/src/protocol.rs) `parse_document_object` | `StoreIndexManifest.doc_revisions` lists revisions per document. A document object, when available, supplies title, language and genesis revision. |
| R1 · Open a specific passage | [store](../../crates/mycel-core/src/store.rs) `load_doc_replay_objects_from_store` and [replay](../../crates/mycel-core/src/replay.rs) `replay_revision_from_index` | The loader gathers the document's revisions and available referenced patches. Replay returns ordered `DocumentState.blocks` and a recomputed hash. Each `BlockObject` carries an ID, type, content, attributes and children. |
| R2 · Compare passages | Replay each revision independently. [store::diff_governance_views](../../crates/mycel-core/src/store/governance_diff.rs) compares governance records. | Reuse the two block trees as inputs for a text comparison. The [view diff tests](../../apps/mycel-cli/tests/view_diff_smoke.rs) illustrate the separate policy and document-selection comparison. |
| R3 · Trace edits | [store](../../crates/mycel-core/src/store.rs) `revision_parents` on the manifest and [protocol](../../crates/mycel-core/src/protocol.rs) `parse_revision_object`, `parse_patch_object` | Keep parent order, invert edges for children and read author and timestamp from each object. A merge replays from the first parent's state plus its patches. Show **all** parents in history. |
| R4 · Check a revision | [verify](../../crates/mycel-core/src/verify.rs) `verify_object_value_with_object_index` with `Some(&objects)` | `ObjectVerificationSummary` reports declared and recomputed IDs, signer, signature result, state hashes, replay result and errors. Verification checks dependencies through every parent and compares the target's replayed hash with its declared hash. |
| R5 · Explain a group's selection | [head](../../crates/mycel-core/src/head.rs) `list_head_profiles_from_path`, `inspect_head_profile_from_path`, `inspect_heads_from_store_path`, `render_head_from_store_path` | Supply a profile input file, store root, document ID and explicit profile ID for store selection and rendering. Inspection exposes candidates, weights, exclusions, trace and selected ID. Rendering verifies and replays the selection and returns blocks with depth. |
| R5 · Inspect recorded views | [store](../../crates/mycel-core/src/store.rs) `inspect_document_governance` and [store::governance_view_history](../../crates/mycel-core/src/store/governance_history.rs) | Show what maintainers recorded over time. Keep this evidence separate from the selector's result for a given profile and time. |

### First integration check

1. Pick a document and an older revision from the catalog. Confirm membership in `doc_revisions`, load its object map and look up that exact revision. An unknown ID must never redirect silently to today's selection.
2. Check the revision with the indexed verifier before replay. Require a successful result and `state_hash_verification.as_deref() == Some("verified")` for a verified state. Plain inline `verify_object_value` skips revision replay. Replay on its own computes a hash without checking the declared value.
3. Replay with the same objects. Traverse nested blocks in order, locate the requested block and preserve its original content. Report an unavailable passage if the block is absent.
4. Change the selected profile and reopen the link. The pinned text must remain identical even if the selected head changes. Separately remove a required patch and confirm the reader can distinguish missing evidence from altered text.

This path loads a document's history and may replay twice. Measure it on the specification history before introducing caching or a combined Core helper.

## R0.2 Gaps and reader impact

| When | What is missing and why it matters | Work to schedule |
| --- | --- | --- |
| R0.4–R0.8, R1 | An object index cannot tell a reader which transcription they can cite or which Git commit introduced a passage. | Build a curated catalog covering three editions and the specification. Map sources, rights, transcription notes, original commit IDs and section anchors to document, revision and block IDs. Define unavailable-revision and missing-block responses. |
| R0.9–R0.11, R5 | A structural tip can be an unendorsed edit. A deterministic winner can exist even without agreement. Calling it accepted could misattribute a proposal to a group. | Use two fictional profiles over one history. Specify outcomes for endorsement, withdrawal and pending edits. Test no consensus separately from `NO_ELIGIBLE_HEAD` and from all candidates being delayed or frozen. |
| R1, R4 · [#78](https://github.com/MycelLayer/Mycel/issues/78) | Inspection's `verified_revision_count` cannot support a verified-text badge. A signed object can still fail replay. | Display object, signature and replay results separately. Require the indexed check above. Test a valid object with an incorrect declared state hash. |
| R2 | Independent editions may use unrelated block IDs. Comparing by position alone can make a missing line look like many edits. | Record passage correspondences, flag unmatched blocks and compare Unicode grapheme clusters. Keep punctuation filtering in the display layer. Reopen a comparison with both fixed IDs and settings. |
| R3 | An author key and claimed timestamp cannot establish a historical editor or manuscript lineage. An absent parent could look like the start of history. | Label unknown roles and date sources, show unresolved edges and keep manuscript hypotheses separate from recorded forks and merges. |
| R4 | Core verifies objects. A reader still needs to prove that a particular quote occurs in the verified text while offline. | Bind the exact quote and range to ordered block IDs and a revision. Include source metadata, the revision, all reachable parents and their required patches in a manifest. Recheck dependencies, replay and compare the quote offline. The [citation design draft](../design-notes/DESIGN-NOTES.commentary-citation-schema.en.md) provides related conventions. |
| R5 · [#77](https://github.com/MycelLayer/Mycel/issues/77) | A positive tied score can produce `higher_selector_score` even when the timestamp or ID decided the result. | Withhold that explanation for ties until Core reports the deciding comparison. Test equal scores with different timestamps, then equal timestamps with different IDs. |
| R6–R7 | Core has no browser journey or evidence that visitors can complete it unaided. | Package a read-only demo, exercise shared links in a clean browser and time the roadmap tasks with external readers. |

### Evidence to preserve in R0.4

For a missing required object, report **incomplete** and identify what is unavailable. For a demonstrated mismatch or invalid signature, report **failed** for that check. Preserve independent results if both occur. Only report **passed** for checks that ran successfully. The verifier can report missing dependencies and hash mismatches through the same failed replay status. Inventory required IDs separately so the UI can explain the difference without parsing error messages. A valid signature identifies a signing key and cannot establish the historical authenticity of a transcription.

Regression references include [merge replay](../../crates/mycel-core/src/replay.rs) (`replay_merge_revision_uses_only_primary_parent_state`), [hash and dependency checks](../../crates/mycel-core/src/verify/tests/replay.rs) (`revision_replay_rejects_state_hash_mismatch`) and [CLI rendering](../../apps/mycel-cli/tests/head_inspect_smoke/render.rs) (`head_render_json_replays_selected_head_from_store` and `head_render_bundle_reports_missing_replay_objects`).
