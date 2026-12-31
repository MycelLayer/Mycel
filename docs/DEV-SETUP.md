# Dev Setup

This guide is the shortest path from a fresh checkout to a usable Mycel development environment.

Use it together with:

- [`README.md`](../README.md)
- [`CONTRIBUTING.md`](../CONTRIBUTING.md)
- [`BOT-CONTRIBUTING.md`](../BOT-CONTRIBUTING.md)
- [`RUST-WORKSPACE.md`](development/RUST-WORKSPACE.md)

## 0. What You Need

For [solo agent startup](AGENT-ENVIRONMENT.md) use Git and Python 3.10+ in a fresh checkout. The local readiness file is optional. Install tools according to the work you plan to verify.

Full development checks require the following tools.

- Rust toolchain manager: `rustup`
- Rust `1.94.0`
- Rust components: `rustfmt`, `clippy`
- GitHub CLI: `gh`
- ripgrep: `rg`

Additional tools required for `Status: ready` and the `--full` CI-parity pass:

- `cargo-nextest`
- `ast-grep`

The workspace requires Rust `1.85` or later. [rust-toolchain.toml](../rust-toolchain.toml) selects `1.94.0` for local development.

The current repository environment used by maintainers is compatible with:

- `cargo 1.94.0`
- `rustc 1.94.0`
- `gh 2.83.1`
- `rg 14.1.0`

## 1. Install or Verify Tools

Check the local environment:

```bash
cargo --version
rustup --version
rustc --version
gh --version
rg --version
```

Install the Rust toolchain and components for this checkout.

```bash
rustup toolchain install 1.94.0 --profile minimal --component rustfmt,clippy,rust-analyzer
```

Install the CI-parity tools:

```bash
cargo install cargo-nextest --locked
cargo install ast-grep --locked
```

Use `scripts/check-dev-env.py` for a quick base-tool check. Use `scripts/check-dev-env.py --full` to require the CI toolchain and run the CI-parity validation gates. The optional local readiness file reports `Status: ready` when both checks pass. Its scope is limited to the commands listed in that file. Check Python, Pages and Reader workflows separately when relevant.

## 1.1 Local Ready File For New Chats

Use `.agent-local/dev-setup-status.md` as the local readiness record for this workspace.

Follow these steps to maintain a full development environment.

- read `.agent-local/dev-setup-status.md` first if it exists
- reuse the recorded checks when the file says `Status: ready` and the workspace and toolchain are unchanged
- re-run the necessary checks when the file is missing or does not say `Status: ready`
- keep the file detailed enough to show both tool presence and repo validation coverage

Use [`.agent-local/DEV-SETUP-STATUS.example.md`](../.agent-local/DEV-SETUP-STATUS.example.md) as a format reference only. Generate the local record with `python3 scripts/update-dev-setup-status.py --actor agent-1`, substituting your own actor label.

The local status file should at minimum record:

- overall status
- checked-at timestamp
- checked-by actor
- tool checks for `cargo`, `rustup`, `rustc`, `gh`, `rg`, `cargo-nextest`, and `ast-grep`
- Rust component checks for `rustfmt` and `clippy`
- whether the full repo validation pass was run
- the exact validation commands and whether they passed

Recommended tools for populating the file:

- `scripts/check-dev-env.py` to gather the repo-local environment and validation result
- `scripts/update-dev-setup-status.py` to refresh the local readiness record
- `scripts/check-runtime-preflight.py` to verify the current shell session before a specific test or validation command

Treat `Status: ready` as valid only when the recorded checks cover the CI-parity tools and validation surface for the current workspace.

`Status: ready` does not guarantee that the current shell session has the right `PATH` or helper utilities for the exact verification command you are about to run. Before commands such as `cargo test ... | grep ...` or repo scripts that rely on extra shell tools, run a lightweight runtime preflight:

```bash
scripts/check-runtime-preflight.py
scripts/check-runtime-preflight.py --require grep --require tail
```

Treat missing commands, or follow-on command exits such as `126` and `127`, as environment blockers first rather than product failures.

## 2. Clone and Enter the Repo

```bash
git clone https://github.com/MycelLayer/Mycel.git
cd Mycel
```

## 2.1 Set up Pages checks and Git hooks

For HTML and CSS checks, use Node.js 24 with npm. With nvm, run `nvm install` in the repository root to select [the project version](../.nvmrc). The supported range is `^22.22.0 || >=24.8.0`. You can skip this step for Rust-only work.

```bash
npm ci --engine-strict --ignore-scripts
npm run lint:docs
```

Enable the checked-in git hooks for this clone:

```bash
git config core.hooksPath .githooks
```

The pre-commit hook runs `npm run lint:pages` for changes to Pages, its index generator, root npm files, Node version or lint settings. To reproduce the deployment checks, run `python3 scripts/generate_docs_index.py` before linting. This refreshes the tracked `pages/docs.html`.

## 2.2 Local settings and Python tests

VS Code fetches updates automatically. Set any post-commit sync preference in your user settings. Claude inherits the shell PATH. Keep personal overrides in `.claude/settings.local.json`.

Run the same Python suite as CI from the repository root.

```bash
python3 -m unittest discover -s scripts/tests
```

## 3. First Read Order

Before changing anything, read in this order:

1. [`README.md`](../README.md)
2. [`ROADMAP.md`](project/ROADMAP.md)
3. [`IMPLEMENTATION-CHECKLIST.en.md`](development/IMPLEMENTATION-CHECKLIST.en.md)
4. [`PROTOCOL.en.md`](protocol/PROTOCOL.en.md)
5. [`WIRE-PROTOCOL.en.md`](protocol/WIRE-PROTOCOL.en.md)
6. [`BOT-CONTRIBUTING.md`](../BOT-CONTRIBUTING.md) if you are using an AI coding agent

## 4. First Commands To Run

From the repository root:

```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo check
cargo nextest run --workspace
cargo test --workspace --doc
./sim/negative-validation/smoke.sh --summary-only
ast-grep scan --config sgconfig.yml --report-style short --format github
```

These commands confirm:

- formatting is available
- Clippy passes across all workspace targets with warnings denied
- the workspace compiles
- all workspace tests pass through the same `cargo-nextest` runner used by CI
- doctests pass
- simulator negative-validation smoke coverage works
- the CI-backed ast-grep structural quality rules pass

## 5. What “Setup Complete” Looks Like

Treat setup as complete if all of the following are true:

- `cargo fmt --all --check` succeeds
- `cargo clippy --workspace --all-targets -- -D warnings` succeeds
- `cargo check` succeeds
- `cargo nextest run --workspace` succeeds
- `cargo test --workspace --doc` succeeds
- `./sim/negative-validation/smoke.sh --summary-only` succeeds
- `ast-grep scan --config sgconfig.yml --report-style short --format github` succeeds

The repo-local shortcut for the full pass is `scripts/check-dev-env.py --full`.

## 6. Common Working Rules

- Make narrow, reviewable changes.
- Keep protocol-core changes conservative.
- If you touch protocol or design concepts, update both English and Traditional Chinese docs when both exist.
- Prefer deterministic verification and fixture-backed changes.
- Read [`AGENTS.md`](../AGENTS.md) for repo-specific collaboration rules.

## 7. Useful Follow-up Commands

```bash
cargo run -p mycel-cli -- object inspect <path> --json
cargo run -p mycel-cli -- object verify <path> --json
cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json
```

Useful repo-local tools:

- `scripts/check-dev-env.py` for environment validation
- `scripts/agent_workflow_bundle.py` for exporting or importing the repo's agent workflow docs, templates, and scripts as a portable bundle
- `scripts/check-labels.py` for tracked-label verification
- `scripts/check-plan-refresh.py` for planning-refresh cadence checks
- `scripts/codespaces_storage_gc.py` for safe dry-run or apply-based Codespaces storage cleanup; see [`CODESPACES-STORAGE-GC.md`](./CODESPACES-STORAGE-GC.md)

## 8. If You Are a New AI Agent

Recommended next step after setup:

1. read [`docs/PROGRESS.md`](./PROGRESS.md)
2. read [`docs/MULTI-AGENT-COORDINATION.md`](./MULTI-AGENT-COORDINATION.md)
3. look for an `ai-ready` issue or a narrow checklist gap
4. verify the exact file boundary before editing

The repository is easiest to contribute to when work is narrow, deterministic, and directly tied to one spec or checklist closure item.
