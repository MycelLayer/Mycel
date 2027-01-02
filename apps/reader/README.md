# Mycel Reader · R1 (alpha.1)

Read three transcriptions of chapter 1 of the *Daodejing* or explore 23 revisions of the Mycel specification. Open a fixed passage and verify its imported text and source record in your browser.

## Build a downloadable offline MVP

The cross-platform release command creates an HTML file, ZIP, manifest and
checksums from the current clean checkout and validates the actual offline
HTML in Chromium before writing the artifacts.

```sh
npm --prefix apps/reader run release
```

Install the locked dependencies, Rust/WASM toolchain and a Playwright browser
(or use `CHROMIUM_PATH`) first. See the [Reader release guide](../../docs/reader/READER-RELEASE.en.md)
for Windows and agent setup, output locations and verification details. This
does not deploy Pages or publish a GitHub Release.

## Run from the repository root

Use a full Git clone, [Node 24](../../.nvmrc), npm and [Rust via rustup](../../rust-toolchain.toml). For a shallow clone, run `git fetch --unshallow` first. The build reads historical blobs from the local repository. The static client needs no Git installation.

Install the browser target and the CLI version pinned in [reader-export](../reader-export/Cargo.toml). Reinstall the CLI whenever the `wasm-bindgen` version changes.

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.131 --locked
```

Start with one command.

```sh
npm --prefix apps/reader start
```

Open the printed URL, usually <http://127.0.0.1:5173/Mycel/reader/>. The first build needs access to package registries. Startup installs the locked npm dependencies, runs the Rust exporter, builds the WASM adapter and starts Vite. Use `npm --prefix apps/reader run dev` to repeat the build without reinstalling npm dependencies.

## Collection index

The Reader opens **文集目錄** at the project root. Expand **來源說明** on either collection before opening a text. The index reads only the manifest for its data and keeps the same dataset across fragment changes. Reload to check for a newer publication.

- **道德經** lists the three chapter 1 transcriptions. Open an edition by its title in the source notes to read that exact revision. Each entry links to the source, editorial notes and license. **閱讀第一章** opens the first listed reading.
- **Mycel Protocol** lists the revision count, Git origin and reuse terms. Open the initial draft or the latest imported revision, or inspect the pinned file on GitHub.

The [browser test](smoke.mjs) checks both entries, source details, direct links, back navigation and ambiguous source records. Existing passage and group URLs bypass the index. Use **文集目錄** or the Mycel Reader logo to return.

### Read and verify

1. **協定歷史** (`#/protocol`) opens the latest imported revision. Use **選擇修訂版本** to switch snapshots. The full SHA under **Git 提交** links to the original file.
2. Choose **複製段落連結** to [share the selected revision and block](#share-a-fixed-passage).
3. Choose **驗證此版本** to fetch the evidence and WASM module. Rust verifies and replays the history. The client compares the result with the displayed text, IDs, state hash and source metadata.

The **測試文集** tab (`#/demo`) keeps the [synthetic example](../reader-export/fixture) from R0.5. Its nested paragraph 古𠮷野。 exercises a character outside the Basic Multilingual Plane. Change the final block segment of its copied link to `blk%3Amissing` to test recovery.

## Chapter and section navigation

- In **協定歷史**, open the latest revision. Under **規格目錄**, select **10. View and Acceptance**, then **10.1.2 Eligible Heads**. The Reader highlights the heading. Use **上一節** and **下一節** to move through headings in source order, including the appendix. **回到開頭** restores the start of the file.
- In **道德經**, use **第一章段落** to jump to a passage. The collection currently contains only chapter 1. 王弼本 has five paragraphs, 傅奕校定本 has one, and 馬王堆帛書甲本 shows manuscript lines 93 and 94. These correspond to lines 1 and 2 in the imported excerpt.
- Choose **複製段落連結** to save the highlighted location. Reopening the [fixed link](../../docs/reader/READER-API.en.md#2-read-a-fixed-passage) restores the revision and location. Choosing another revision starts at the top of its own text.

The Reader builds the menu from each revision's text. It uses Markdown headings at levels 2–6 outside fenced code for the specification and nonblank lines for chapter 1. Moving within a block preserves the verification result. Verification covers the entire signed block, including the text outside the highlight. The [navigation checks](smoke-navigation.mjs) exercise the clipboard, browser history, reloads and the original text.

## Select a revision

1. In **協定歷史**, use **複製識別碼** to copy the full Mycel revision ID (`rev:` followed by 64 hexadecimal digits). **上一版** opens the previous import and **下一版** opens the next one. The menu lists newer imports first and shows a short ID beside each commit subject. **Git 提交** in the sidebar links to the original Git snapshot.
2. Choose **查找版本**, paste the full ID and press Enter to reopen that revision at the start of the block. Lookup matches one exact ID within the current document. A partial ID, Git SHA or ID from another document leaves the current reading in place. For a specific heading or line, use **複製段落連結** instead.
3. After changing revisions, check the ID beside the picker and run **驗證此版本** again. Each verification result belongs to the revision you checked.

For **道德經**, select a transcription by name or look up its ID. Each transcription has its own independent root. In **測試文集**, looking up a group's current revision by ID opens a fixed reading, independent of future group choices.

The [revision checks](smoke-revision.mjs) compare all 23 protocol selections with their exported text, check full IDs and fixed links for both collections and the demo, and exercise clipboard lookup and browser history.

## Read blocks in order

Open **測試文集**. The heading 地名 (`blk:ch`) appears above the indented paragraph 古𠮷野。 (`blk:line`). Select **01 · 標題** or **02 · 段落** to change the fixed link. **已選取** marks the target. Copy the link and reopen it to see that block in context. Selecting a block from a group reading pins the underlying revision.

The Reader displays each parent before its children and keeps siblings in their recorded order. It preserves each block's original text, including punctuation, blank lines and empty paragraphs. Block labels and indentation belong to the interface. The single-block specification and chapter 1 transcriptions keep their existing section and paragraph menus.

Moving between blocks in the same loaded revision preserves the verification result. Replay compares the complete block tree, including the surrounding text. A duplicate block ID anywhere in the view prevents display. The [browser checks](smoke-blocks.mjs) cover these cases and use a synthetic view for additional nesting, whitespace and markup rendered as plain text.

## Share a fixed passage

Select a block, chapter paragraph or specification heading and choose **複製段落連結**. The link pins the collection, document, revision, block and any selected line. A reading group link is resolved to its displayed revision before copying. If clipboard access fails, copy the selected text from the field that appears.

- On the web, open the copied URL in a fresh browser session. It preserves the Reader path and omits page query parameters. The recipient needs access to that site.
- In a standalone HTML copy, the button copies only the `#/read/` fragment so the sender's local path stays private. Open another Reader copy containing the revision, choose **文集目錄 → 開啟段落連結**, paste the fragment and press Enter. A browser's own address bar or context menu may still copy a local path.
- The same field accepts a complete Reader URL. The Reader uses its fragment with the current dataset. It never visits the pasted host. A missing revision or location produces an error. Run **驗證此版本** to check the signed data independently.

Paste this example to open **10.1.2 Eligible Heads** in the last of the 23 imported protocol revisions.

```text
#/read/protocol/doc%3Amycel-protocol/rev%3A6ed31642913153921b83f2fb2a869d2a02687b3d25c8270400b5ef8ccd8a36b0/blk%3Asource?line=758
```

The [link checks](smoke-links.mjs) open a copied URL in a fresh browser context and test local lookup, malformed input, manual copying and a fixed group reading.

## Narrow and wide screens

In **協定歷史**, choose revision 10 of 23 and section **15. Minimal Implementation Architecture**. Narrow the window until the selected revision and section labels wrap. The Reader keeps the highlighted heading in its text pane as the width changes. Scroll away from the heading, then resize again to check that the Reader leaves you in control. The version information moves below the text at 820 CSS pixels and narrower.

The [layout checks](smoke-layout.mjs) run with the Chromium smoke suite at 13 widths from 320 to 1440 CSS pixels. They cover the expanded collection notes, pasted links, ID lookup, manual copy, pinned headings, the silk transcription and a group reading. They check for horizontal overflow, overlapping actions, clipped text and changes in heading visibility. The 820 × 360 case exercises a short landscape viewport.

The browser still supplies the native menu when a picker opens. The selected label wraps on the page. Chapter paragraph labels remain short previews of the full text. Link and ID fields grow with their contents up to 45% of the viewport height, then scroll vertically.

## Reading themes

The header starts in **跟隨系統** (monitor) and responds to changes in your system appearance. Choose **淺色** (sun) or **深色** (moon) to override it. On smaller screens the buttons show just the icons. Use Tab and Space to choose a theme with the keyboard.

The Reader saves a manual choice in local storage under `mycel.reader.theme`. Choosing **跟隨系統** clears it. If the browser blocks storage, the choice lasts until reload. Passage links contain no theme preference.

To try it, open a protocol section, verify the revision and change themes. The section highlight, reading pane position and verification result should stay in place. The [Chromium checks](smoke-theme.mjs) also test live system changes, reloads and blocked storage. They require at least 4.5 to 1 contrast for sampled text against solid backgrounds across the catalog, protocol, chapter and demo, including error and success messages. Native dropdown menus are outside this check.

## R1 acceptance

On 2027-01-01 the Reader passed the R1 exit test. Open a fixed link in a fresh browser tab. The requested revision and passage should be readable without a command line. Compare the displayed revision ID with the link, then verify the passage.

### Reading language

Use **English** or **繁中** to change the interface. The [keyboard test](smoke-language.mjs) checks the pinned URL, selection, scroll position, source, text and verification status on a protocol section and a chapter passage. The transcription stays in its original language.

### Unavailable revisions

Change one hex digit in the revision ID of a copied chapter link to an ID absent from that collection. The Reader keeps the requested URL, explains that the revision is unavailable and clears the previous text and verification result. Press Enter on **返回文集目錄** or **Back to collections**, then open chapter 1. The [recovery test](smoke-recovery.mjs) checks both languages without a page reload and distinguishes a missing block from a missing revision.

## R0 collection checks

Start from a clean full clone using the command above. Open `v1/manifest.json` relative to the printed URL. Follow the paths from that manifest under the same Reader prefix. The two collections below ship alongside the fictional `demo` fixture.

| Collection | What to open | Check |
| --- | --- | --- |
| `protocol` | **協定歷史** | 23 revisions with Git commits and paths. The first entry opens the initial Traditional Chinese draft. |
| `daodejing` | **道德經** (`#/daodejing`) | Switch **選擇底本** between 王弼本, 傅奕校定本 and 馬王堆帛書甲本. Each has an independent genesis revision, a fixed link, credit, transcription notes and reuse terms. |

The chapter uses one block per reading and preserves the source line breaks. Compare the comma in 故常無欲，以觀其妙 and 故常無，欲以觀其妙. The silk text keeps both □ marks and both ∠ signs. Each imported patch signs the text and the corresponding [source record](../../docs/reader/daodejing-01.sources.json). The import timestamp records the digital import. It cannot date the historical source.

The [transcriptions](../reader-export/fixture/daodejing.json) include material credited to Chinese Wikisource contributors. Protectable text contributions and adaptations are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Keep each source notice with its excerpt. See [extraction details and reuse](../../docs/reader/DAODEJING-01.en.md#reuse-notice).

## Fictional groups

Open **測試文集** and switch between the two fictional reading groups. Both see the same document (`doc:places`), the same two signed views and the same three revisions. The two children of 古𠮷野。 have the same timestamp. Compare the lengths of the two horizontal strokes in the first character of each child.

| Choice | Text in `blk:line` | Link fragment |
| --- | --- | --- |
| 共同原稿 · shared original | 古𠮷野。 | `#/demo` |
| 北岸校讀社（虛構） · North Bank | 𠮷野。 (U+20BB7) | `#/profile/demo/doc%3Aplaces/north` |
| 南岸校讀社（虛構） · South Bank | 吉野。 (U+5409) | `#/profile/demo/doc%3Aplaces/south` |

The [exporter](../reader-export/src/groups.rs) combines the original signed sample and the [signed fork and profiles](../reader-export/fixture/groups.json) in one `v1/<dataset>/groups.json` input. It replays every revision and calls Core's `inspect_heads_from_path` twice. Only the admitted view maintainer differs. Each profile counts one maintainer at weight one. Swapping their admitted keys swaps the results without changing any revisions or views. Both groups, keys and decisions are synthetic.

A profile link follows the exported selection. **固定連結** and **複製段落連結** point directly to the displayed revision. Try copying the North Bank passage, switching to South Bank and reopening the copied URL. It still shows 𠮷野。 even if the profile resource is unavailable.

The browser verifies the selected text and its ancestry. The selector runs at build time. Both aliases share one `policy_hash`. The preview shows two fictional selections. [R0.10](../../docs/reader/ACCEPTANCE.en.md#r010-reading-the-labels) explains the distinction between a selection and a profile's accepted head, including a case where both groups select the same revision with zero support.

## Protocol import

The [current English specification](../../docs/protocol/PROTOCOL.en.md) lives under `docs/protocol/`. Historical links use the path recorded at each commit. The directory move adds no signed revision. To trace the current file across renames, run `git log --follow -- docs/protocol/PROTOCOL.en.md` from the repository root.

The [signed records](../reader-export/fixture/protocol.json) pin the [initial Traditional Chinese draft](https://github.com/MycelLayer/Mycel/blob/54568a253bc4916ff1d4f0c636637de37f7f74d1/PROTOCOL.md) and 22 subsequent English snapshots. To inspect the English lineage, run the following and read from the oldest commit up.

```sh
git log --follow --format='%H' --name-status 51b1a26ec6613c1b6a66beee07be35287bb5a921 -- PROTOCOL.en.md
```

The English path began as `protocol.md`, became `PROTOCOL.en.md`, moved temporarily to `README.md` and returned to `PROTOCOL.en.md`. Moves with identical file contents remain distinct. Each Mycel parent points to the previous imported snapshot. Intervening Git commits and parallel translations are outside this chain. New commits do not enter it automatically.

The [importer](../reader-export/src/specification.rs) reads each UTF-8 blob with `git cat-file blob` and preserves the entire Markdown file in one block, `blk:source`. The signed patch records the full Git SHA, path and subject via `set_metadata`. The timestamp copies the Git author time in Unix seconds. The exporter reconstructs each patch and revision and checks the replay against the original text and metadata.

A single-use import key signed these Mycel objects. The records contain its public key, revision IDs and signatures. The private key was discarded. Builds require no signing key. Future imports need separately signed records. Verification establishes consistency with the signed import. It makes no claim about the original Git author's identity, Git signatures or group acceptance. History leaves author and editor unset.

## Reproduce the checks

From the repository root, run the Reader test suite with [Node 24](../../.nvmrc).

```sh
cd apps/reader
npm ci --ignore-scripts
npx playwright install --with-deps chromium --only-shell
npm test
```

If Chromium is already installed, skip the Playwright download and set `CHROMIUM_PATH` to the browser executable for either `npm test` or `npm run smoke`.

`npm test` runs the top-level `*.test.mjs` files in `apps/reader` without exporting data or building the app. `npm run smoke` checks the production build, including the exported snapshots and the generated WebAssembly adapter.

To run the Rust exporter tests and browser smoke test, start again at the repository root.

```sh
cargo test --locked -p reader-export
cd apps/reader
npm ci --ignore-scripts
npm run build
npx playwright install --with-deps chromium --only-shell
npm run smoke
```

The [CI workflow](../../.github/workflows/reader.yml) runs the [browser check](smoke.mjs) against the production build under the Pages project prefix. It compares all exported snapshots with Git and tests pinned links, delayed evidence loading, browser replay, the nested sample, profile switching, clipboard links and narrow screens. The test also checks all three chapter fingerprints and credits. Negative cases include an altered credit, a mismatched profile, a missing block, modified patch, conflicting ID, changed Git SHA and incomplete ancestry.

## Scope

The [exporter](../reader-export/src/main.rs) writes [v1 resources](../../docs/reader/READER-API.en.md) to `public/v1/`. The browser passes the original object text to the [Rust verifier](../reader-export/src/lib.rs). This preview verifies each selected branch as a linear chain of up to 64 revision and patch pairs, one patch per revision, at most 64 KiB per object and 4 MiB for the serialized verification input.

The generated directory, `src/wasm/` and `dist/` are ignored. This local preview does not deploy to Pages. The [support and withdrawal timeline](../../docs/reader/ACCEPTANCE.en.md#r011-support-and-pending-edits) runs as a Rust test. The preview has no review records. Full acceptance reporting and portable offline quotation checks remain future work.
