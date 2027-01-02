# Reader API v1 · Static resources and passage links

**R0.4 contract** · [Reader roadmap](READER-ROADMAP.en.md) · [Architecture](READER-ARCHITECTURE.en.md) · [Core API audit](READER-CORE-API-AUDIT.en.md) · [Portable SDK boundary](READER-SDK.en.md)

A reader saves a link to **𠮷野**. A fictional group later selects **吉野**. Reopening the first link must still show the original two characters. This example follows both requests through one published dataset.

The examples use a synthetic document, abbreviated object IDs and invented source notes. They illustrate the wire format. They cannot serve as signed test vectors. The [local preview](../../apps/reader/README.md#r0-collection-checks) includes both collections and a fictional profile fixture.

## Transport and versions

- Resolve every GET below relative to the Reader directory (for example `/Mycel/reader/`), including references inside JSON. Keep the deployment prefix. No login, request body, cookies or server-side query handling is required.
- Start with `v1/manifest.json`. Revalidate it on a new visit and pin one manifest per reading session. The exporter assigns a reproducible dataset ID to each distinct export and publishes its files before switching the manifest. Never reuse a dataset ID for changed bytes.
- Accept only same-origin resource paths under `v1/<dataset>/` from the manifest or its referenced indexes. Use plain ASCII path segments containing letters, digits, underscores, hyphens and dots. Reject empty segments, dot segments, escapes, absolute URLs, queries and fragments. Never interpolate a user-supplied ID into a resource path.
- Each Reader JSON response is a UTF-8 JSON object. Require the fields and types shown, reject duplicate keys and conflicting IDs, and check the requested identity against the response. Arrays preserve order. Ignore extra optional fields within v1. Unknown schema versions require a compatible client. Breaking changes use a new directory and schema number.
- Dataset, collection, source and profile IDs are opaque, case-sensitive strings. Use exact [protocol IDs](../protocol/PROTOCOL.en.md#31-logical-ids-vs-canonical-object-ids) for documents, blocks, revisions and patches. Use full canonical IDs in real exports. Scope a block lookup to one document revision. Timestamps are decimal strings in Unix seconds.

## 1. Discover collections

`GET v1/manifest.json`

```json
{
  "schema": 1,
  "dataset": "sample-01",
  "collections": [{
    "id": "demo",
    "title": "Fictional place names",
    "sources": [{
      "id": "s1",
      "label": "Example transcription",
      "origin": "Invented for the API example",
      "rights": "Example only",
      "transcription": "Original code points retained"
    }],
    "documents": [{
      "doc_id": "doc:places",
      "title": "Place names",
      "revisions": [
        {"id": "rev:aa", "source_id": "s1", "git_commit": null, "view": "v1/sample-01/a.json"},
        {"id": "rev:bb", "source_id": "s1", "git_commit": null, "view": "v1/sample-01/b.json"}
      ],
      "history": "v1/sample-01/history.json",
      "profiles": [
        {"id": "north", "label": "North (fictional)", "result": "v1/sample-01/north.json"}
      ]
    }]
  }]
}
```

Resolve collection, document and revision by exact membership in that order. Source IDs are local to a collection. Profile IDs are unique within a document. Carry the original full Git commit ID on specification revisions and use null where inapplicable. The revision list is a lookup table. Its order conveys no preference. The R0 manifest lists `protocol` and `daodejing` with source notes alongside `demo`. The three chapter 1 readings share `doc:daodejing-01` and `blk:source` with separate parentless revisions. Each signed patch carries the [source record](daodejing-01.sources.json) in `metadata.source`. Keep the credit, links, reuse terms and transcription notes with the text.

The [R0.8 protocol import](../../apps/reader/README.md#protocol-import) adds `git_path` and `git_subject` to each specification revision entry. The client compares these fields and `git_commit` with replayed metadata. History nodes also carry `git_commit`. The exporter lists snapshots oldest first for navigation. No group selection follows from this order.

## 2. Read a fixed passage

Open `/Mycel/reader/#/read/demo/doc%3Aplaces/rev%3Aaa/blk%3Aline`. The four segments after `read` are collection, document, revision and block. Encode each independently as a UTF-8 URI component. Split before decoding once. Reject invalid escapes and empty IDs. The fragment stays in the browser.

A fixed `#/read/` link may append `?line=758` after its block segment, inside the fragment. This example selects section 10.1.2 in the latest R0 specification snapshot. Count source lines from 1, splitting the pinned block on LF. Use positive ASCII decimal digits without leading zeros. Omit the suffix to open the block at the start.

Accept only a line listed in the [chapter or section menu](../../apps/reader/README.md#chapter-and-section-navigation) for that revision and block. Reject unknown positions, malformed suffixes and locators on other routes. The position changes only the display. It leaves all four IDs and the signed text intact and requires no server query.

The [Reader link field](../../apps/reader/README.md#share-a-fixed-passage) accepts a fixed fragment alone or inside an HTTP, HTTPS or local file URL. Extract only the fragment and resolve the IDs against the receiving Reader's manifest. Never use the input address as a resource base. Reject collection aliases and group routes in this field because their choices can change. A standalone file shares only the fixed fragment.

`GET v1/sample-01/a.json`

```json
{
  "schema": 1, "dataset": "sample-01", "doc_id": "doc:places", "revision_id": "rev:aa",
  "blocks": [{
    "block_id": "blk:ch", "block_type": "heading", "content": "地名",
    "children": [
      {"block_id": "blk:line", "block_type": "paragraph", "content": "古𠮷野。", "children": []}
    ]
  }],
  "evidence": "v1/sample-01/a-evidence.json"
}
```

Traverse ordered blocks and their children. Block IDs must be unique within a view. Render content as text. Keep the original strings intact, including punctuation and paragraph boundaries. The manifest and this view suffice for reading. Defer history, profiles and evidence until requested.

`GET v1/sample-01/b.json`

```json
{
  "schema": 1, "dataset": "sample-01", "doc_id": "doc:places", "revision_id": "rev:bb",
  "blocks": [{
    "block_id": "blk:ch", "block_type": "heading", "content": "地名",
    "children": [
      {"block_id": "blk:line", "block_type": "paragraph", "content": "古吉野。", "children": []}
    ]
  }],
  "evidence": "v1/sample-01/b-evidence.json"
}
```

For comparison, resolve two independent fixed passages. A shareable example is `#/compare/demo/doc%3Aplaces/rev%3Aaa/blk%3Aline/demo/doc%3Aplaces/rev%3Abb/blk%3Aline?mode=split&punct=keep`. Read two groups of four segments. Use `mode=split` or `mode=inline`, and `punct=keep` or `punct=ignore`. Defaults are split and keep. Settings affect display only. Keep unmatched passages visible.

## 3. Trace history

`GET v1/sample-01/history.json`

```json
{
  "schema": 1, "dataset": "sample-01", "doc_id": "doc:places",
  "nodes": [
    {"revision_id": "rev:aa", "parents": [], "author": null, "editor": null, "claimed_at": "1700000000", "observed_at": null},
    {"revision_id": "rev:bb", "parents": ["rev:aa"], "author": null, "editor": null, "claimed_at": "1700000100", "observed_at": null}
  ]
}
```

Include one node per listed revision. Preserve parent order at merges and derive child links from every edge. An unlisted parent remains an unresolved edge. A null role or timestamp means unknown. Keep recorded edits distinct from claims about historical sources.

## 4. Look up a profile

Open `/Mycel/reader/#/profile/demo/doc%3Aplaces/north`. Resolve collection, document and profile in the manifest. Fetch its result, then resolve any selected ID in the same document's revision list.

`GET v1/sample-01/north.json`

```json
{
  "schema": 1, "dataset": "sample-01", "doc_id": "doc:places", "profile_id": "north",
  "effective_selection_time": "1700000200",
  "rules": "Only admitted candidates enter selection.",
  "outcome": "selected", "selected_revision_id": "rev:bb",
  "reason": "One eligible candidate remained.",
  "excluded": [], "pending": null
}
```

This lookup loads `b.json`. A pinned tab remains on `a.json`. Copy the resolved fixed link when citing the profile's text. The profile route may change on the next publication.

| Outcome | Selected ID | Display |
| --- | --- | --- |
| `selected` | Listed revision | Show the selection, effective time and supported reason. |
| `no_consensus` | null | Show disagreement only when an explicit rule establishes it. |
| `no_eligible_head` | null | Explain the exclusions. |
| `blocked` | null | Explain review delay or freeze. |

Each exclusion contains `revision_id` and a text `reason`. Pending proposals use an array of revision IDs, with null for unassessed and an empty array for assessed with none pending.

[R0.10](ACCEPTANCE.en.md#r010-reading-the-labels) defines the evidence for accepted heads, structural tips and pending proposals. Reader profile IDs are document-local lookup names. A v0.1 acceptance claim requires an unambiguous mapping to the governing protocol `policy_hash` and a reproducible decision. See the [R0.11 timeline](ACCEPTANCE.en.md#r011-support-and-pending-edits) for an example where a selected revision is also under review. Never infer consensus from a winning score, call every unselected edit pending or claim a tie-break reason unsupported by Core.

In the [R0.9 preview](../../apps/reader/README.md#fictional-groups), `north` and `south` share one document history. Each resolves to a different child of the same original. Only the `selected` outcome is implemented for this fixture. The address bar keeps the profile route while citation links pin the resolved revision and `blk:line`. A fixed passage does not fetch profile results. The browser checks the dataset, document and profile IDs before resolving the selected revision.

## 5. Locate evidence and select a quotation

`GET v1/sample-01/a-evidence.json`

```json
{
  "schema": 1, "dataset": "sample-01", "doc_id": "doc:places", "revision_id": "rev:aa",
  "objects": [
    {"id": "rev:aa", "path": "v1/sample-01/objects/a.bin"},
    {"id": "patch:p1", "path": "v1/sample-01/objects/p1.bin"}
  ]
}
```

`GET v1/sample-01/b-evidence.json`

```json
{
  "schema": 1, "dataset": "sample-01", "doc_id": "doc:places", "revision_id": "rev:bb",
  "objects": [
    {"id": "rev:bb", "path": "v1/sample-01/objects/b.bin"},
    {"id": "patch:p2", "path": "v1/sample-01/objects/p2.bin"},
    {"id": "rev:aa", "path": "v1/sample-01/objects/a.bin"},
    {"id": "patch:p1", "path": "v1/sample-01/objects/p1.bin"}
  ]
}
```

Fetch each object path as raw bytes of the original JSON object. These files have no Reader envelope. Include the target, all reachable parents and their patches, once per ID. Derive required dependencies from those objects in Rust. The index alone cannot prove completeness or integrity. The R0.8 preview supports linear histories and lists the target revision and its one patch first, then each ancestor and its patch from newest to oldest.

The client constructs this selection locally for R4. It sends no POST.

```json
{
  "schema": 1, "dataset": "sample-01", "collection_id": "demo", "doc_id": "doc:places",
  "revision_id": "rev:aa", "source_id": "s1",
  "ranges": [{"block_id": "blk:line", "start": 1, "end": 3}],
  "quote": "𠮷野"
}
```

Use zero-based Unicode scalar offsets into each block's original content, start inclusive and end exclusive. The example selects two scalars even though 𠮷 occupies two UTF-16 code units. Require nonempty ranges in document preorder, one per selected block, with integer bounds satisfying `0 <= start < end <= scalar_count`. Join slices with a single LF and compare exactly with the quote. Do not normalize or strip punctuation. Bind the same selection to replayed blocks during verification. R4 defines the portable bundle and verifier.

## 6. Error contract

The static host may return HTML or an empty body on failure. Check transport status before decoding JSON. The client produces the following local error shape, preserves the requested route and offers recovery without substituting a different passage.

```json
[
  {"code": "RESOURCE_MISSING", "request": "v1/sample-01/a.json", "message": "The published file is missing.", "action": "reload_catalog"},
  {"code": "UNSUPPORTED_SCHEMA", "request": "v1/manifest.json", "message": "This dataset requires a different Reader version.", "action": "update_reader"},
  {"code": "PROFILE_UNAVAILABLE", "request": "#/profile/demo/doc%3Aplaces/west", "message": "This profile is unavailable for this document.", "action": "show_profiles"}
]
```

| Condition | Client code | Recovery |
| --- | --- | --- |
| Network failure or other non-success status except 404 and 410 | `FETCH_FAILED` | Retry the same resource. |
| Manifest or listed file returns 404 or 410 | `RESOURCE_MISSING` | Offer a fresh manifest and retry the exact IDs. |
| Unknown schema number | `UNSUPPORTED_SCHEMA` | Show the required version and stop decoding. |
| Invalid JSON, wrong fields, unsafe path or conflicting identity | `INVALID_RESOURCE` | Discard the response. Reload the catalog for a dataset mismatch. |
| Bad fragment, settings or range | `INVALID_SELECTION` | Explain which input needs correction. |
| Unknown collection, document, revision or block | `PASSAGE_UNAVAILABLE` | Identify the missing ID and offer catalog navigation. |
| Unlisted profile | `PROFILE_UNAVAILABLE` | Offer the available profiles for this document. |

A missing evidence file leaves the passage readable and the affected verification incomplete. A failed signature or text mismatch is a failed check. Report independent results separately. A valid profile outcome with no selection is a successful lookup.
