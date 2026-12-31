# Object Sets

This directory contains named fixture sets for simulator and verification tests.

Each subdirectory should represent one scenario.

Recommended contents for each scenario:

- `README.md`: scenario purpose and expected outcomes
- `fixture.json`: language-neutral metadata about peers, documents, and expected results
- `../fixture.schema.json`: JSON Schema for validating `fixture.json`
- optional object files if we later decide to store canonical examples separately

## Schema

- `fixture.schema.json` is the formal contract for `fixture.json`.
- New fixture sets should validate against this schema.
- The schema keeps the contract narrow but leaves room for optional `metadata` and document-level extension fields.

## Starter scenarios

These four examples are a selection from the [full set of scenarios](./).

| Fixture | What to expect |
| --- | --- |
| [minimal-valid](./minimal-valid/fixture.json) | A first sync succeeds, verifies every object and produces a deterministic replay. |
| [hash-mismatch](./hash-mismatch/fixture.json) | The verifier rejects an object whose body hash differs from the advertised hash and keeps it out of the index. |
| [signature-mismatch](./signature-mismatch/fixture.json) | An invalid object or message signature fails verification. No invalid entry reaches the index. |
| [partial-want-recovery](./partial-want-recovery/fixture.json) | A peer requests missing objects with `WANT`, recovers them and successfully replays the result. |
