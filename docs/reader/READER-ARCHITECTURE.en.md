# ADR 001 · Deliver the Reader as a static site with offline verification

**Accepted for the Reader MVP · R0.3** · [Roadmap](READER-ROADMAP.en.md) · [Core API audit](READER-CORE-API-AUDIT.en.md) · [Portable SDK boundary](READER-SDK.en.md)

A reader should be able to open a passage, compare two editions and take a quotation away to verify without a connection. The two demo collections and two fictional profiles are known at publication time. We can compute the reading views once per release and let the reader independently check the evidence for a quotation.

## Decision

Use a native Rust exporter, a React and TypeScript site built with Vite, and a small Rust WebAssembly verifier exposed through wasm-bindgen. Publish static assets under the existing [Pages deployment](../../.github/workflows/pages.yml). The Reader API consists of versioned, read-only JSON resources. A production application server and database are unnecessary for these collections.

The [R0.5 smoke test](../../apps/reader/README.md) exercises the browser build and signed replay for one nested passage. The standalone offline verifier and full collections remain planned.

| Component | Responsibilities | Boundary |
| --- | --- | --- |
| Native Rust exporter in `apps/reader-export` | Read the curated store, source catalog and profile inputs. Use Core to verify, replay and evaluate selections. Emit a manifest, revision views, history, profile results and original evidence objects. | Publish only cataloged data. Exclude local paths, secrets and raw diagnostics. Reject unresolved required inputs for a release. |
| React, TypeScript and Vite in `apps/reader` | Fetch static resources, render ordered blocks, align passages, manage comparison settings, navigate history and export the selected evidence. | Keep shared view state in the URL. Display filters must preserve the original quotation. Keep protocol decisions in Rust. |
| Shared Rust verification code with a thin WASM adapter | Parse original object bytes, check dependencies, call the indexed Core verifier, replay and compare the exact quoted range. Use the same checks in native tests and in the browser. | Accept in-memory inputs only. No store paths, uploads or network lookups. Keep browser bindings out of Core. |

React provides shared state for two reading panes and history navigation at the cost of a client runtime. TypeScript describes the resource contract, with runtime checks for downloaded data. Vite builds static assets and serves them locally. Keep the app's dependencies separate from the [documentation lint package](../../package.json) and reuse the repository's [Node version](../../.nvmrc).

## Why this split

| Option | Reading and profiles | Offline quotation check | Cost for this MVP |
| --- | --- | --- | --- |
| Rust + Axum at request time | Can query the native store directly and serve changing data. | Still needs an independent offline verifier. | Adds a running service, hosting and a second deployment path for fixed inputs. Revisit for live collections. |
| All Core operations in browser WASM | Would require adapting store and profile loading and shipping their inputs to each browser. | Can reuse the same browser runtime. | Pushes file access refactoring and large history loads into the first reading milestone. |
| **Native export + targeted WASM** | Static views cover both collections and precomputed profile decisions. | A separate verifier can recheck original evidence on the reader's device. | Requires a rebuild for new data, a second Rust target and tests for agreement between targets. |

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) hosts static output. Core's [store](../../crates/mycel-core/src/store.rs) and [profile selection](../../crates/mycel-core/src/head.rs) read files. The [Rust browser target](https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html) cannot use those filesystem operations. By contrast, [verify_object_value_with_object_index](../../crates/mycel-core/src/verify.rs) accepts an explicit object map and [replay_revision_from_index](../../crates/mycel-core/src/replay.rs) reconstructs state from memory. That makes them candidates for a narrow WASM adapter. R0.5 exercises both calls on the browser target. Multi-parent histories still need coverage.

## Reading and sharing

1. Resolve paths relative to the deployed Reader directory, including the project prefix. Use a fragment route for a fixed collection, document, revision and block. A direct visit should load the same HTML entry point on a static host.
2. Fetch the catalog and the requested revision view first. Defer history, comparison data, evidence and WASM until needed. Reference immutable resources from one versioned manifest. If a resource disappears, offer a return to the collection and preserve the requested ID.
3. Keep a profile selection separate from a pinned revision. Record the profile ID, rules, effective selection time and outcome for the published dataset. Switching profiles must leave a pinned quotation intact. Until R0.10–R0.11 settle acceptance rules, label a result as selected and avoid claims of consensus.
4. Retain ordered parent links and source references across releases. Test a saved link against a newer export. Never substitute the latest revision when the cited one is missing.

## Verifying a quotation offline

Distribute a standalone verifier HTML file with embedded JavaScript and WASM bytes alongside a separate, data-only quotation bundle. A reader saves the verifier from a trusted release before disconnecting and can reuse it for other bundles. Open it locally, choose the bundle and run checks without a warm cache, local server or installation. Never execute code supplied by the bundle.

The bundle carries the pinned revision, ordered block IDs, exact range and text, source references and the original objects for all reachable parents and patches. Store shared objects once per ID. Pass original bytes to Rust without round-tripping protocol numbers through JavaScript. Bound input size, object count and ancestry depth before recursive replay.

Report signature, object integrity, replay and quote agreement separately. Missing required evidence makes the affected check incomplete. An invalid signature, mismatched state hash or changed quote fails the corresponding check. Display an unavailable verifier explicitly if WASM cannot start. A precomputed result cannot certify a local check. Successful replay establishes text at a revision. Historical attribution and a group's endorsement require separate evidence.

## Implementation checks

| Milestone | Evidence required |
| --- | --- |
| R0.4 | Specify static resource names, schema versions, IDs, range units and error examples. Map missing files, unsupported schemas and unavailable profiles to distinct reader messages. Include one fixed link and one profile lookup. |
| R0.5 | Start export and local serving with one command. Smoke-test a fixed nested block under the Pages project prefix. Build the WASM adapter early and run one signed revision with a real patch in native Rust and a browser. Compare IDs, replayed hash and text. Adapt the [render test fixture](../../apps/mycel-cli/tests/head_inspect_smoke/render.rs). |
| R0 exit | From a clean checkout, serve both collections with source notes. Regenerate from identical pinned inputs and compare manifests. Record output size and the bytes fetched for a first passage before adding caches. |
| R4 | In a fresh browser profile with networking disabled, open the saved verifier and test a genuine bundle, changed quotation, invalid signature and missing parent or patch. Confirm no network requests and compare outcomes with native checks. |
| R5–R6 | Exercise both fictional profiles on one history, including no consensus and no eligible head. Test old deep links after redeployment. Extend the Pages build and change triggers to cover Reader code, inputs and dependencies before publishing. |

If the WASM check fails, isolate the smallest portable Rust dependency set and repeat the same fixture. Reading work can proceed from static resources. Keep offline verification open until the disconnected test passes. Revisit this decision if the two collections cannot be published within measured hosting limits, profile decisions must update between releases, or the verifier cannot run on supported browsers.
