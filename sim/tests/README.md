# Simulator Tests

This directory describes test categories for the simulator harness.

Recommended first categories:

- positive sync
- negative validation
- recovery
- deterministic comparison

Each test case should define:

- topology
- fixture set
- execution mode
- the expected run result (`pass`, `partial` or `fail`)

The runner takes the first nonempty `expected_outcomes` list from the case, topology or fixture, in that order. Each outcome is required. It evaluates each entry in `assertions` separately by `assertion_id`, including assertions whose IDs also appear in the outcome list. Severity defaults to `error`. Use `warning` or `info` for nonblocking diagnostics. Explicit `expected` strings currently have no evaluator.

To add a new check, implement its evidence collection and evaluation in [the simulator](../../crates/mycel-sim/src/run/checks.rs). Test both a matching run and a copy without the necessary evidence. Declaring the ID alone will produce an unsupported check. See [report semantics](../reports/README.md#reading-a-run).

## Follow the three-peer consistency test

Open the [three-peer test case](./three-peer-consistency.example.json) and follow its two input paths from the repository root.

1. `topology` points to [one seed and two readers](../topologies/three-peer-consistency.example.json). Both readers bootstrap from the seed.
2. `fixture_set` selects [the minimal-valid fixture](../../fixtures/object-sets/minimal-valid/fixture.json), which supplies the seed document `doc:sample-minimal`.
3. `execution_mode` is `single-process`, so all three peers run in one process. The case sets `expected_result` to `pass`. Read the report's `result` to see what actually happened.

Look for `matching-object-sets` twice in the case. It is a required outcome in `expected_outcomes` and a separate entry in `assertions` with severity `error`. In the [report](../reports/README.md#reading-a-run), find both entries in `summary.checks` by ID and kind (`outcome` or `assertion`). Both must match for a pass. Only the outcome can appear in `summary.matched_expected_outcomes`.

## Schema

- `test-case.schema.json` is the formal contract for JSON test definitions in this directory.
- `three-peer-consistency.example.json` is the first example bound to that schema.
- The schema keeps test intent explicit without forcing a specific test runner.
