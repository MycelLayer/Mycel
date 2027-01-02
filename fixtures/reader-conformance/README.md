# Portable Reader cases v1

Use [v1.json](v1.json) as UTF-8 input to any client. The suite version describes this fixture format. The abbreviated IDs and sample reports are synthetic. No network, account, browser, clock or translated labels are required.

For each case call the named operation with its input and compare the full result with `expected`. Object member order is irrelevant. Array order, scalar values and whitespace are exact. Report the case ID when a comparison fails.

- `reconstructQuote` takes a pinned view and ranges. Use zero-based, half-open Unicode scalar offsets, one range per selected block in document preorder. Join slices with LF. Return the view's document and revision IDs, the requested ranges and quote. Map an invalid selection to `{"error":"INVALID_SELECTION"}` for this adapter. Do not normalize combining characters, substitute newer revisions or count UTF-16 code units.
- `verificationStatus` takes a selected identity and a report. Ignore a report for a different document or revision, including its keys. Compare integrity and signature independently. A missing result is incomplete. Valid signatures can coexist with mismatched content. These examples test the interpretation of reported outcomes only. Use real signed evidence for replay and signature checks.

Run both adapters from the repository root with Node 24 and the pinned Rust toolchain:

```sh
node --test apps/reader/reader-conformance.test.mjs
cargo test -p reader-export --test conformance
```

See [Reader API §§5–6](../../docs/reader/READER-API.en.md) and [the SDK migration plan](../../docs/reader/READER-SDK.en.md). Passing these examples alone does not establish full API support.
