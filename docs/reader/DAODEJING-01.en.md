# Which chapter 1 is the reader quoting?

[Reader roadmap](READER-ROADMAP.en.md) · [Source records and fingerprints](daodejing-01.sources.json) · [Reader API](READER-API.en.md)

## R0.6 Edition selection

Use three **digital transcriptions** of the passage conventionally numbered chapter 1. Each source ID identifies a separate reading. No chronological order, parent edge or group endorsement follows from this selection.

| Source ID and pinned text | Passage | What readers can test |
| --- | --- | --- |
| [ddj-wang-bi](https://zh.wikisource.org/w/index.php?oldid=14096719) · 王弼本 | 上篇 → 一章, five paragraphs of base text | The punctuation groups 無欲 together in 故常無欲，以觀其妙. Keep the commentary separate. |
| [ddj-fu-yi](https://zh.wikisource.org/w/index.php?oldid=11135762) · 傅奕校定本 | 道經古本篇上 → 第一章五十九言, one paragraph | The comma moves in 故常無，欲以觀其妙. A comparison that hides punctuation can conceal a real reading choice. |
| [ddj-mawangdui-a](https://zh.wikisource.org/w/index.php?oldid=11135289) · 馬王堆帛書甲本 | 道經 → 1 - 章一, lines 93–94 | Compare 天地之始 with 萬物之始. The final □ remains unresolved. This is the opening of the Dao section of a [De-first text](https://zh.wikisource.org/w/index.php?oldid=12759501). |

**Comparison check.** Concatenate each of the first two readings and remove only LF, ，, 。 and ； from a temporary copy. Both yield the same 59 characters in order. Their stored text, line breaks and fingerprints differ. Attribute the commas to these online editions. The [Fu Yi page](https://zh.wikisource.org/w/index.php?oldid=11135762) specifically describes added punctuation. Do not infer an ancient editor's intentions from it.

## R0.7 Transcription and redistribution

The [JSON register](daodejing-01.sources.json) supplies the five Reader source fields plus credit, links and checks. It contains metadata only. The [signed readings](../../apps/reader-export/fixture/daodejing.json) bind each transcription to its complete record. The [Reader](../../apps/reader/README.md#r0-collection-checks) exports three independent roots under one document. Preserve earlier snapshots if an edition changes.

### Reconstruct the checked text

Use the original-script HTML at the specified revision without script conversion. Extract the visible text segments below, decoding HTML entities. Remove markup, page numbers and surrounding layout whitespace (space, tab, CR, LF, U+3000 and U+200B). Keep internal code points unchanged. Join segments with one LF, with no leading or trailing LF, UTF-8 without a BOM and no Unicode normalization. Keep the original segment boundaries even when aligning different editions.

| Source | Extraction and provenance |
| --- | --- |
| Wang Bi | Between headings 一章 and 二章, take the five paragraph elements. Omit the interleaved definition lists containing commentary. The [edition notes](https://zh.wikisource.org/w/index.php?oldid=364149) identify 四部備要 and credit the Chinese Text Project. The web heading also mentions 華亭張氏原本. Cite this Wikisource revision without claiming independent collation against either print edition. |
| Fu Yi | Take the paragraph immediately following 第一章五十九言。 and stop before the second chapter heading. The [source notes](https://zh.wikisource.org/w/index.php?oldid=11135348) point to 正統道藏 scans. Preserve the online punctuation exactly. |
| Mawangdui A | Use the two text lines from [page 5, revision 11135179](https://zh.wikisource.org/w/index.php?oldid=11135179), displayed as 93 and 94. Pin the page separately because the chapter includes content from another page. Removing the intervening LF reproduces the first paragraph of 章一 in [the earlier combined edition](https://zh.wikisource.org/w/index.php?oldid=11135068). Its [editorial notes](https://zh.wikisource.org/w/index.php?oldid=11135318) describe the line numbering, prior contributors and lack of plate proofreading. Preserve □ (U+25A1) and ∠ (U+2220) as source symbols. Never fill gaps silently. |

For each record, check the Unicode scalar count of each segment, then the joined UTF-8 byte count and SHA-256 against the register. This digest checks the extraction only. Mycel revision IDs and state hashes are computed separately by Core. A mismatch requires checking the pinned source and extraction again before import.

### Reuse notice

Credit Chinese Wikisource contributors using the title, revision link and credit in each record. The linked page histories identify contributors. For Mawangdui A, retain the earlier combined edition and the transcluded page links as well. The excerpts here omit surrounding material and illustrate editorial and textual differences.

The Wang Bi and Fu Yi pages mark the underlying old works as public domain. For all three, use the [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) terms offered by Wikisource for protectable contributions to its text. These excerpts and adaptations of that material are offered under the same terms. Keep this material distinct from the [MIT software license](../../LICENSE).

- Preserve credit, provenance, change descriptions and the license URL in the Reader, downloadable text and offline bundles. Indicate later changes, license adaptations under CC BY-SA 4.0 and impose no additional restrictions.
- This scope covers the selected Wikisource text only. No scans, third-party databases, modern commentary or separate critical editions are included. Review any additional rights notices before expanding the selection.
- See [Wikimedia reuse and modification terms](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use#7._Licensing_of_Content) and the [license text](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en). Public-domain elements remain free of license restrictions.
