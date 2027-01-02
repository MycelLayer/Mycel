# ADR 002 · Share reading behavior across clients

**R3 direction** · [Static delivery](READER-ARCHITECTURE.en.md) · [Reader API v1](READER-API.en.md) · [Roadmap](READER-ROADMAP.en.md)

A reader copies a passage on the Web, opens it on a phone and checks it offline on a desktop. All three clients must identify the same source, revision and exact text. A device missing that revision must preserve the request and report it unavailable.

## What can be reused today?

Reader API v1 specifies static resources and links. An independent client can implement it without React or a Mycel server. The proposed SDK is an optional implementation of these rules. Its in-process API and native ABI are not yet stable.

| Responsibility | Current code | Target owner |
| --- | --- | --- |
| Object checks and replay | [Rust verifier](../../apps/reader-export/src/lib.rs) calls Core and exposes a WASM entry point | Keep protocol decisions in mycel-core, pass original evidence bytes through thin bindings |
| Pin lookup, identity checks and recovery | [Web loader](../../apps/reader/src/data.ts) combines fetch, WASM loading and result checks | Reader domain validates decoded identities and replay results. Host supplies bytes |
| Selections, history and comparisons | [Quotation](../../apps/reader/src/quote-ranges.ts), [history](../../apps/reader/src/history-graph.ts) and [comparison](../../apps/reader/src/compare-text.ts) helpers | Move portable rules behind a Rust library boundary as each behavior gains shared tests |
| Language and presentation | [Resource contract](READER-I18N.en.md) and React components | Clients share JSON messages and codes. Each owns text layout, native controls and accessibility |

The [Rust Reader module](../../apps/reader-export/src/reader.rs) reconstructs quotations and interprets reported check outcomes from decoded JSON. Rust and Web run the same [portable cases](../../fixtures/reader-conformance/README.md). The Web client still uses TypeScript. Call the verifier separately to check original evidence bytes. The [Rust history module](../../apps/reader-export/src/history.rs) now resolves recorded parent edges in input order, preserves unavailable parents and rejects duplicate revision IDs or cycles (#325). The Web [history resource decoder](../../apps/reader/src/history-resource.ts) checks pinned dataset/document identity and revision membership (#312); neither replaces evidence verification. Cross-client history parity and Web integration remain pending.

## Boundary for new work

1. A platform adapter resolves a Web fragment or native deep link into explicit IDs and options. Keep profile lookup separate from a pinned request. Pin one dataset per reading session.
2. Domain code validates relative paths against the manifest and requests the required resource by logical name. The host maps that request to same-origin HTTP, a local bundle or a cache scoped by dataset. Reject traversal and unlisted resources at the boundary. Never derive a filesystem path from a user ID.
3. Feed immutable bytes and explicit inputs to the shared logic. Return ordered blocks, parent IDs, selected ranges, source identity, evidence outcomes and stable [error codes](READER-API.en.md#6-error-contract). Separate missing evidence from failed verification. Hosts choose recovery controls and localized wording.
4. Convert native selection units to Unicode scalar offsets before making a quotation. Preserve original content, including punctuation and line endings. Layout, navigation gestures, clipboard access, persistence and network policy belong to clients.

## Delivery and checks

- **R3–R4.** Keep new rules callable without a browser. Capture examples before moving code. Prioritize pin identity, ordered history, quotation boundaries and matching replayed state to displayed content. Keep the current Web entry points working.
- **R4–R5.** Extend the portable cases in [#309](https://github.com/MycelLayer/Mycel/issues/309) with real signed inputs, changed text, missing evidence and multi-parent history. Run identical inputs through native Rust and WASM. Compare exact IDs, text, ordering and independent check outcomes. Status fixtures alone do not verify signatures.
- **R6–R7.** Demonstrate a Web flow through a shared implementation. Keep browser tests for deep links, selection, accessibility and offline behavior. Require parity before removing a working implementation. This is a migration target and leaves the existing MVP exit criteria intact.
- **After MVP.** Prototype one non-Web client against the same cases before committing to a binding generator, application framework or stable ABI. Evaluate iOS, Android, macOS and Windows packaging separately. Publish compatibility expectations by API version and fixture version.

A Rust library can reduce divergence but adds build and binding costs. Start with the existing in-memory verifier. Extract a dedicated reader crate when a second consumer needs that implementation. Keep the exporter responsible for publication, and avoid coupling third-party clients to the repository layout.
