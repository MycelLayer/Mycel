# Runtime

This directory is reserved for local manual simulator runs.

The root [`.gitignore`](../../.gitignore) ignores local files and directories
under `sim/runtime/` through the `sim/runtime/*` rule. The
`!sim/runtime/README.md` exception keeps this README tracked. For example, a
fictional local state file at `sim/runtime/demo-peer/state.json` is ignored.

Generated reports belong under `sim/reports/out/`, which is ignored by a
separate rule. For example, `sim/reports/out/demo-run.json` is ignored.

Suggested contents during development:

- per-peer stores
- temporary keys
- session logs
- generated traces
