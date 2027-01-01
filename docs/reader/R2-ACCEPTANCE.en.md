# Reader R2 comparison acceptance matrix

**Browser exit passed. Screen-reader checks remain open.** · [MVP tracker #259](https://github.com/MycelLayer/Mycel/issues/259) · [Exit review #260](https://github.com/MycelLayer/Mycel/issues/260) · [R2 checklist](READER-ROADMAP.en.md#r2--compare)

## January 2, 2027 review

Tested [a7b92e0](https://github.com/MycelLayer/Mycel/commit/a7b92e0caf50ccb15a3fc4fc1ebaa6742f880314) with Node 24.24.0, Rust 1.94.0, wasm-bindgen 0.2.131 and headless Chromium 158.0.8127.0. The base was `http://127.0.0.1:4317/Mycel/reader/` and the dataset was `ccdf43d9d1cceaa1f957f23f12517e55783dbea5e188ddaded3605d782e008d7`. Build and smoke checks passed. All 33 comparison and inline tests passed.

**Navigation decision.** A replacement has two stops, deletion then insertion. Previous and next wrap. Only inline mode provides jump controls. The initial counter is zero until a reader visits an edit.

| Case | Result | Evidence |
| --- | --- | --- |
| 01 | Pass | Changed one side at a time through A/B → B/B → B/A on D and P. Both pins, credits or Git subjects and original texts followed the selected side. |
| 02 | Pass | Helper and browser harness produced (a,a), (removed,∅), (b,b), (∅,inserted), (c,c). |
| 03 | Pass | Equal 𠮷 ends at scalar 1. The decomposed pair is deleted and the precomposed character inserted. Both originals reconstruct exactly. |
| 04 | Visual pass, speech pending | Grayscale showed minus and strike-through versus plus and underline in both directions. The accessibility tree exposed 刪除 乙 then 新增 丁, reversed to 刪除 丁 then 新增 乙. |
| 05 | Pass | Reviewed 320 and 1280 px captures. The synthetic rows retained both named figures and two explicit 無對應段落 gaps. The real split readings kept their labels and source text at both widths. |
| 06 | Pass | Keep → ignore → keep yielded 5 → 0 → 5 changed spans in the synthetic case and 18 → 4 → 18 on D in both views. Only line breaks remained on D with punctuation ignored. |
| 07 | Keyboard pass, speech pending | Tab, Shift+Tab, Enter and Space reached positions 1, 2, 3, 4, 1, 4 of 4. Focus was outlined and described by the status. Tab exited. Identical and punctuation-only ignored inputs had no stops. |
| 08 | Pass | All 12 links restored the full comparison. Omitting the query selected split/keep. See the counts below. |
| 09 | Pass | Invalid escape and mode produced 段落連結無效. An absent revision produced 這個文集沒有你指定的版本. No stale originals or edits remained. Each valid retry restored D. |

**Remaining manual checks.** Open the [standalone test page](https://mycellayer.github.io/Mycel/R2-accessibility.html) or save [the HTML file](../../pages/R2-accessibility.html) and open it locally. It embeds the Reader components from this build with synthetic inputs. For cases 04 and 07, record the browser, screen reader, versions, actual spoken order and counter announcements in [#260](https://github.com/MycelLayer/Mycel/issues/260). Accessibility tree output alone does not establish speech. Keep the milestone open until both results are recorded and pass.

## Evidence and setup

From a full checkout, install the [Reader prerequisites](../../apps/reader/README.md#run-from-the-repository-root). Set `CHROMIUM_PATH` when using a local Chromium executable. Run the following from the repository root.

```sh
cd apps/reader
npm ci --ignore-scripts
npm run build
node --test --test-concurrency=1 compare-*.test.mjs inline-diff.test.mjs
npm run smoke
```

The [comparison smoke test](../../apps/reader/smoke-compare-view.mjs) checks both languages and copies links from the UI. For this review, an additional capture recorded the URL, ordered pins, source labels, originals and edit spans at 1280×800 and in a fresh 320×760 context. All twelve before/after records matched byte for byte. Changed-span counts are specific to this export.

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
| inline | keep | Same ordered edits including punctuation and non-color cues | Pass · P 687 · D 18, reverse D 18 |
| inline | ignore | Same substantive edits, no punctuation-only stops | Pass · P 748 · D 4, reverse D 4 |
| split | keep | Same side assignments, aligned rows and punctuation edits | Pass · P 687 · D 18, reverse D 18 |
| split | ignore | Same pairs and substantive edits, original punctuation preserved | Pass · P 748 · D 4, reverse D 4 |

**Trace for D, split/keep.** Resolve the Wang Bi and Fu Yi records above. Their revision IDs start with `rev:e6701866` and `rev:fb54ee7b`. Use the full IDs in the [route formatter](../../apps/reader/src/compare-links.ts) with `mode=split&punct=keep`. The resulting fragment begins with `#/compare/daodejing/doc%3Adaodejing-01/`. After reopening, check the left comma after 欲 and the right comma after 無 against the signed patch texts. Retain source notices with any excerpts as described in the [reuse guidance](DAODEJING-01.en.md#reuse-notice).
