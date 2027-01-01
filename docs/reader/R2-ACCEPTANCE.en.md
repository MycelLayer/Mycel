# Reader R2 comparison acceptance matrix

**Exit pending.** Use this matrix to review a single Reader build against the [R2 checklist](READER-ROADMAP.en.md#r2--compare). Record the final results in [#146](https://github.com/MycelLayer/Mycel/issues/146) after [integration](https://github.com/MycelLayer/Mycel/issues/145). Timing and participant scoring belong to the separate R7 study.

## Evidence and setup

At `5de547b`, the three Node 24 helper suites passed 26 tests. Run from the repository root and retain the test output.

```sh
node --test apps/reader/compare-blocks.test.mjs apps/reader/compare-text.test.mjs apps/reader/compare-links.test.mjs
```

The [picker smoke test](../../apps/reader/smoke-compare-picker.mjs) covers individual selections, source details and reopening a link. It shipped in [#180](https://github.com/MycelLayer/Mycel/pull/180). The [inline component tests](../../apps/reader/inline-diff.test.mjs) exercise isolated markup from [#192](https://github.com/MycelLayer/Mycel/pull/192). The [current picker](../../apps/reader/src/compare-picker.tsx) displays originals and stores settings. Integrated differences and the exit runs below remain pending.

For browser checks, use a full clone and the [Reader setup](../../apps/reader/README.md#run-from-the-repository-root). Save the full commit, browser version, viewport, base URL and dataset from `v1/manifest.json`. Keep both sessions on the same export. Follow each manifest revision's `view` path under the Reader base and retain the original block content, including whitespace. For isolated synthetic cases use a test harness with the specified inputs. Record a blocker if the build cannot display them.

## Pinned inputs

Use [Reader API §§1–2](READER-API.en.md#2-read-a-fixed-passage). Each side is an ordered tuple of collection, document, revision and block. Copy the complete revision ID from the manifest and cross-check it against the fixture. Encode each of the eight segments separately.

| Pair | Left then right | How to identify the inputs |
| --- | --- | --- |
| D | 道德經（王弼本） → 道德經古本篇（傅奕校定） | In `daodejing` / `doc:daodejing-01`, match `source_id` to `ddj-wang-bi` and `ddj-fu-yi` in the [source register](daodejing-01.sources.json). Use `blk:source`. Check each [chapter record](../../apps/reader-export/fixture/daodejing.json) at `revision.revision_id` and `patch.ops[0].new_block.content`. These are independent parentless transcriptions. Left and right indicate reading order only. |
| P | Initial Traditional Chinese draft → first English snapshot | In `protocol` / `doc:mycel-protocol`, select `blk:source` for [protocol records](../../apps/reader-export/fixture/protocol.json) `revisions[0]` and `revisions[1]`. Match their `source.git_commit` values beginning `54568a2` and `e20a983` to the full manifest Git SHAs. Use the corresponding `revision_id` values in the URL. |

## Cases

H denotes a helper test, B a browser check and M a manual accessibility check. Save a result and evidence for each layer separately. A passing helper leaves the corresponding browser row open until exercised.

| Case | Layer and starting point | Action and expected result | Evidence to retain |
| --- | --- | --- | --- |
| 01 · R2.1 | B · D and P | Select each pair. Change one side at a time, then reverse the pair. Only the chosen side changes. Each source, revision ID and original follows its side. Check chapter credit and protocol Git subject against the manifest. | Ordered tuples and labelled screenshots before and after reversal. |
| 02 · R2.2 | H + B · synthetic [alignment case](../../apps/reader/compare-blocks.test.mjs) | Align IDs `a,removed,b,c` against `a,b,inserted,c`. Expect five rows in order, paired a, left-only removed, paired b, right-only inserted, paired c. No later pair shifts. | Test log and ordered row IDs with explicit empty sides. |
| 03 · R2.3 | H · synthetic [scalar case](../../apps/reader/compare-text.test.mjs) | Compare `𠮷a\u0301終` with `𠮷á終` in keep mode. Interpret the escape as U+0301. The rare character ends at scalar offset 1. The decomposed sequence differs from the precomposed letter. Rejoin each side's run slices exactly. | Run kinds, scalar ranges and both reconstructed strings. |
| 04 · R2.4 | B + M · inline, synthetic `甲乙丙` → `甲丁丙` | Inspect the changed text with color removed and with a screen reader. Deletion of 乙 and insertion of 丁 each have a distinct visible cue and spoken change label. Reverse the inputs and confirm the roles swap. | Grayscale capture and spoken labels in reading order. |
| 05 · R2.5 | B + M · split, case 02 plus D | Inspect at 320 and 1280 CSS px. Match the five rows, retain all text, and identify the absent side accessibly. Both source labels stay associated with their text when stacked. No clipping or page overflow. | Screenshots at both widths, row order and accessible names. |
| 06 · R2.6 | H + B · both modes, synthetic `，甲!𠮷。` → `甲,𠮷?` | Toggle keep → ignore → keep. Punctuation changes disappear then return. Both originals remain exact. Repeat with D. The comma moves between 故常無欲 and 故常無. Ignore suppresses punctuation edits while line breaks still count. | Ordered changes for each setting and both original strings before and after. |
| 07 · R2.7 | B + M · inline, synthetic `甲乙丙丁戊` → `甲丙新丁己` | With Tab and Enter or Space, move forward and backward through edits. Check visible focus, announced position, first/last boundaries and no focus trap. Repeat with identical inputs and case 06 in ignore mode. Neither offers a change target. | Keystrokes, focused targets, counter and boundary behavior. Record outstanding decisions below. |
| 08 · R2.8 | H + B · D and P | Run the [codec tests](../../apps/reader/compare-links.test.mjs), then execute all four exit rows below. Reverse D and rerun. Default settings without a query are split and keep. | Copied URLs, decoded tuples, settings and before/after evidence. |
| 09 · R2.8 | B · valid D link | Separately corrupt a segment with `%ZZ`, set `mode=unknown`, then change one revision digit to an ID absent from the manifest. Reject malformed routes and report unavailable data. Never substitute another revision or retain stale differences. Recover by opening the original link. | Each failing URL, message and recovered tuple pair. |

## Exit test in a fresh browser

For every row, run D, reversed D and P. Capture the ordered block pairs and changed spans on each side, including insertions, deletions and unmatched blocks. Copy the link from the UI. Close the context and paste into a new browser context with no saved settings or storage. Compare both full tuples, their order, the labels, original text, selected controls and visible changes with the first capture. Save both captures and the URL per run. A URL round trip alone cannot pass this test.

| Mode | Punctuation | Required observation after reopening | Result |
| --- | --- | --- | --- |
| inline | keep | Same ordered edits including punctuation and non-color cues | Pending |
| inline | ignore | Same substantive edits, no punctuation-only stops | Pending |
| split | keep | Same side assignments, aligned rows and punctuation edits | Pending |
| split | ignore | Same pairs and substantive edits, original punctuation preserved | Pending |

**Trace for D, split/keep.** Resolve the Wang Bi and Fu Yi records above. Their revision IDs start with `rev:e6701866` and `rev:fb54ee7b`. Use the full IDs in the [route formatter](../../apps/reader/src/compare-links.ts) with `mode=split&punct=keep`. The resulting fragment begins with `#/compare/daodejing/doc%3Adaodejing-01/`. After reopening, check the left comma after 欲 and the right comma after 無 against the signed patch texts. Retain source notices with any excerpts as described in the [reuse guidance](DAODEJING-01.en.md#reuse-notice).

**Maintainer decisions before sign-off.** Specify whether a replacement counts as one or two navigation stops, whether navigation wraps or stops at an endpoint, and whether split mode shares the inline navigation controls. Record the agreed results and rerun affected rows. Mark each case pass, fail or blocked with the observed behavior. Keep the milestone open while any required result is missing.
