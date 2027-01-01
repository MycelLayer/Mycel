# Negative Validation

This directory collects intentionally invalid simulator artifacts and the commands we use to prove that validation fails for the right reason.

It exists to keep negative validator examples organized without polluting normal repo-wide validation.

The actual invalid artifacts may still live elsewhere when that keeps validator behavior simpler.
This directory is the index and matrix for those cases.

## Current Scope

- report metadata self-contradiction
- seed-source and deterministic-seed mismatch

## Current Examples

See [test-matrix.md](test-matrix.md) for the full negative-validation matrix.

- `random-seed-prefix-mismatch`
  Artifact: [`sim/reports/invalid/random-seed-prefix-mismatch.example.json`](../reports/invalid/random-seed-prefix-mismatch.example.json)
  Expected result: `mycel validate` fails with a `seed_source` / `deterministic_seed` prefix error
- `auto-seed-prefix-mismatch`
  Artifact: [`sim/reports/invalid/auto-seed-prefix-mismatch.example.json`](../reports/invalid/auto-seed-prefix-mismatch.example.json)
  Expected result: `mycel validate` fails with a `seed_source` / `deterministic_seed` prefix error
- `missing-seed-source`
  Artifact: [`sim/reports/invalid/missing-seed-source.example.json`](../reports/invalid/missing-seed-source.example.json)
  Expected result: `mycel validate` returns `status: "warning"` because metadata omits `seed_source`
  Strict mode: `mycel validate --strict` returns a non-zero exit code for the same file
- `unknown-topology-reference`
  Artifact: [`sim/reports/invalid/unknown-topology-reference.example.json`](../reports/invalid/unknown-topology-reference.example.json)
  Expected result: `mycel validate` fails because `topology_id` does not match any loaded topology
- `unknown-fixture-reference`
  Artifact: [`sim/reports/invalid/unknown-fixture-reference.example.json`](../reports/invalid/unknown-fixture-reference.example.json)
  Expected result: `mycel validate` fails because `fixture_id` does not match any loaded fixture

## Command

```bash
cargo run -p mycel-cli -- validate sim/reports/invalid/random-seed-prefix-mismatch.example.json --json
cargo run -p mycel-cli -- validate sim/reports/invalid/auto-seed-prefix-mismatch.example.json --json
cargo run -p mycel-cli -- validate sim/reports/invalid/missing-seed-source.example.json --json
cargo run -p mycel-cli -- validate sim/reports/invalid/missing-seed-source.example.json --json --strict
cargo run -p mycel-cli -- validate sim/reports/invalid/unknown-topology-reference.example.json --json
cargo run -p mycel-cli -- validate sim/reports/invalid/unknown-fixture-reference.example.json --json
```

## Smoke Script

Run both the positive and negative validation path in one command:

```bash
./sim/negative-validation/smoke.py
./sim/negative-validation/smoke.py --summary-only
./sim/negative-validation/smoke.py --case unknown-topology-reference
./sim/negative-validation/smoke.py --case missing-seed-source-strict --summary-only
```

The script now ends with a short per-case summary so we can confirm the outcome without re-reading every JSON block.

Use `--summary-only` when we want compact CI-oriented output.
Use `--case <name>` when we want to run one case in isolation.

## CI-Oriented Summary

`--summary-only` is meant for CI logs and local smoke checks where the full validator JSON would be too noisy.

Each summary line should tell us:

- which case ran
- whether the actual outcome matched the expected outcome
- the concrete outcome class such as `ok`, `validation_failed`, `warning`, or `strict_warning_failed`

The summary is intentionally shorter than the validator JSON.
Use the full command when we need the exact diagnostic payload.
Use `--summary-only` when we only need the pass/fail shape of the negative-validation matrix.

## CI Failure Shape

When a negative-validation case breaks, the summary should make the mismatch obvious without requiring the full validator JSON.

A failing case should surface:

- the case name
- the expected outcome
- the actual outcome
- whether the case still matched the matrix expectation

That keeps CI logs short while still making it clear whether the validator behavior changed or the matrix expectation drifted.

## Reading A Mismatch

When a summary line reports a mismatch, treat it as a signal to compare the expected matrix entry against the current validator behavior before changing either one.

Start by checking:

- whether the fixture still represents the intended invalid condition
- whether the validator diagnostic changed in a way that should update the matrix
- whether the case belongs in strict mode instead of the default path

That keeps negative-validation updates intentional instead of turning every mismatch into a blind expectation rewrite.

## Matrix Maintenance

When a new invalid artifact is added, update the matrix and this guide together so the expected outcome stays discoverable from one place.

Each new case should name:

- the artifact path
- the command that exercises it
- the expected validator outcome
- whether strict mode changes the result

That keeps the negative-validation surface reviewable as it grows.

## Reviewing Matrix Changes

When a matrix entry changes, review the artifact, command, and expected outcome together instead of treating the table row as a standalone edit.

A good review should confirm:

- the artifact still demonstrates the intended invalid condition
- the command still exercises that condition directly
- the expected outcome still matches the validator behavior we want to preserve

That makes it easier to spot accidental expectation drift during review.
