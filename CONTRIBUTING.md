# Contributing to Mycel

Thanks for contributing to Mycel.

This repository is still in an early spec-first stage. Most changes are expected to help with one of these areas:

- protocol/spec clarification
- design-note refinement
- fixture and simulator validation coverage
- Rust workspace implementation toward the first client

## Before You Contribute

- Read [README.md](./README.md) for the current project scope.
- Read [docs/DEV-SETUP.md](./docs/DEV-SETUP.md) if you are starting from a fresh environment.
- If you work with AI coding agents, you can feed them [AGENTS.md](./AGENTS.md) for the active repository working rules.
- If you are contributing through an AI coding bot or automation workflow, read [BOT-CONTRIBUTING.md](./BOT-CONTRIBUTING.md) too.
- If you need a machine-readable dev-environment gate for automation, use [`scripts/check-dev-env.py --json`](./scripts/check-dev-env.py).
- Read [docs/LABELS.md](./docs/LABELS.md) if you need the tracked label meanings and recommended combinations.
- If you are setting up bot-facing GitHub workflow, sync the tracked labels first with [`scripts/sync-labels.py`](./scripts/sync-labels.py).
- Use [`scripts/check-labels.py`](./scripts/check-labels.py) to verify the tracked labels still match GitHub after host-side changes.
- Prefer narrow, explicit changes over broad cleanup.
- Keep protocol-core changes conservative unless the change is clearly justified.

## Claiming a task

Check eligibility, existing claims and PRs (including drafts) before you start. If you cannot self-assign, leave a clear claim comment. Maintainers add the first verified active eligible commenter to the issue assignees during `sync issue` when possible, preserving the original claim time. An unassigned valid claim is still held. Outside claims on shared or external-only tasks use a [six-hour inactivity lease](docs/CLAIM-LEASE.md): a substantive progress comment renews the lease and a linked open PR protects it. If a claim is released, you may reclaim the issue while it is still free. If you need more time, leave a short update.

## Change Expectations

- If you change behavior, update the relevant tests or validation coverage.
- If you change a protocol, profile, or design-note concept, update the relevant Markdown docs in both English and Traditional Chinese when both versions exist.
- Keep implementation aligned with current documented scope; do not assume backward compatibility unless it is explicitly required.
- Prefer small, reviewable commits over large mixed changes.

## Check a CLI quickstart change

For changes to the README examples, run the commands from the repository root and compare their output with the focused CLI tests:

```bash
cargo test -p mycel-cli --test validate_smoke fixture_file_validate_json_scopes_related_artifacts
cargo test -p mycel-cli --test sim_run_smoke three_peer_consistency_run_produces_pass_report
```

Check that each command runs one test. A stale filter can select zero tests and still exit successfully. The first test checks fixture scope. The second checks the run summary, reads the generated report, and validates it.

Keep commands and expected fields aligned across the [English](./README.md), [Traditional Chinese](./README.zh-TW.md), and [Simplified Chinese](./README.zh-CN.md) quickstarts. If a check could not run, say which one and why in your change summary.

## Pull Request Guidance

- Explain what changed.
- Explain why the change is needed now.
- Call out any protocol, schema, fixture, or CLI contract impact.
- Note any follow-up work that should happen next.

## License Expectations

Unless explicitly stated otherwise in a future policy, contributions submitted to this repository are expected to be provided under the same [MIT License](./LICENSE) terms as the rest of the repository.

## Questions and Ambiguity

If a change touches protocol boundaries, governance rules, custody logic, or signer/security assumptions, prefer opening the design question explicitly instead of silently choosing one interpretation in code.
