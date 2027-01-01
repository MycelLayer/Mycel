# Reports

## Reading a run

Read `result` for the observed run and `summary.checks` for the evidence behind individual expectations. The CLI exposes the same array as `checks` in `sim run --json`. Older reports can lack this array. Rerun those cases to obtain per-check evidence.

Each entry identifies an `outcome` or `assertion` by `id` and records its `severity` and `status`.

| Status | What happened |
| --- | --- |
| `matched` | The simulator performed the check and the observations satisfied it. |
| `failed` | The simulator performed the check and the observations contradicted it. |
| `skipped` | The run lacked the step or inputs needed for the comparison. |
| `unsupported` | The simulator has no evaluator for this ID or explicit value constraint. |

Only matched outcomes enter `summary.matched_expected_outcomes`. A required check with any other status adds an error to `failures` and prevents a pass. An unmet warning adds a warning and yields `partial` when there are no errors. Informational checks only appear in `checks`.

For example, `session-duplicate-hello` records `duplicate-hello-rejected` as matched when the verifier rejects the second HELLO for that reason. The sync failed, so the run still reports `fail`. Compare that result with the case's `expected_result` and inspect the checks to distinguish an expected rejection from another failure.

## What the simulator compares

- Full-store readers compare their sorted non-document object IDs against the seed. Each reader must complete sync. A run with no successful reader cannot establish agreement.
- `matching-replay-results` compares sorted replayed state hashes for each document's leaf revisions against the seed. A leaf is a revision that no stored revision names as a parent.
- The legacy names `matching-accepted-heads` and `compare-accepted-heads` refer to **sorted leaf revision IDs per document**. Selective sync checks only the requested documents with `partial-accepted-heads-correct`. Equal leaves do not establish that readers selected the same revision, rendered the same text or followed the same governance decision.
- View and snapshot receipt require the seed object to be transferred, verified and present in the reader index. A second sync must complete with zero new writes for `resync-idempotent`.
- For rejected wire transcripts, `no-invalid-index-write` compares the final index with the initial IDs and writes from the verified prefix. The hash, object-ID and signature fault cases model injection and rejection without opening a reader store. They skip index and replay checks.

## Report files

Generated report files should go under `sim/reports/out/`, which is ignored by git.
Each run writes a complete report to a temporary file in that directory and atomically replaces `<test_id>.report.json`. A reader sees one complete version. For concurrent runs with the same test ID, the last successful replacement wins. Use separate workspaces to retain both results. CLI tests generate reports in private temporary workspaces.

Generated reports under `sim/reports/out/` can also be validated with `mycel validate`.
Intentional negative validation examples live under `sim/reports/invalid/` and are indexed by `sim/negative-validation/`; they are excluded from repo-wide validation scans.

## Schema

- `report.schema.json` is the formal contract for machine-readable simulator run reports.
- `report.example.json` is the first example bound to that schema.
- The schema now includes an `events` trace so early runs can expose step-by-step behavior without requiring a full wire implementation.
- Reports now also carry `started_at`, `finished_at`, and deterministic run metadata using `Asia/Taipei (UTC+8)` timestamps by default.
- Deterministic run metadata now includes `run_duration_ms` and `deterministic_seed`.
- Deterministic run metadata now also records `seed_source` so derived, fixed override, `random`, and `auto` runs stay explicit.
- Validation now rejects report metadata where `seed_source = random` or `auto` does not match the generated `deterministic_seed` prefix.
- Runtime observation metadata now also includes `events_per_second` and `ms_per_event`.
- Seeded scheduling metadata now also includes `scheduled_peer_order`.
- Negative runs now also expose a deterministic `fault_plan` derived from the seed.

### Tracing the example inputs

The [checked-in report example](./report.example.json) uses the [report schema](./report.schema.json). Its metadata identifies three source inputs by repository-relative path:

- `metadata.source_test_case`: [`sim/tests/three-peer-consistency.example.json`](../tests/three-peer-consistency.example.json)
- `metadata.source_topology`: [`sim/topologies/three-peer-consistency.example.json`](../topologies/three-peer-consistency.example.json)
- `metadata.source_fixture`: [`fixtures/object-sets/minimal-valid/fixture.json`](../../fixtures/object-sets/minimal-valid/fixture.json)

These fields identify the inputs, not independent proof that a run occurred. The example contains `summary.matched_expected_outcomes` but no `summary.checks` array; it does not provide individual check records.

## Negative Example

- `sim/reports/invalid/random-seed-prefix-mismatch.example.json` intentionally uses `seed_source = "random"` with a non-`random:` seed so `mycel validate` should fail for that file.
- Example command:
  `cargo run -p mycel-cli -- validate sim/reports/invalid/random-seed-prefix-mismatch.example.json --json`
- Matrix index:
  `sim/negative-validation/test-matrix.md`
