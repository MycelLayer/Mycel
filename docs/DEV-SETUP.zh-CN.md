# 开发环境设置

这份文档提供从全新 checkout 到可以实际开发 Mycel 的最短路径。

建议配合阅读：

- [`README.zh-CN.md`](../README.zh-CN.md)
- [`CONTRIBUTING.md`](../CONTRIBUTING.md)
- [`BOT-CONTRIBUTING.md`](../BOT-CONTRIBUTING.md)
- [`RUST-WORKSPACE.md`](development/RUST-WORKSPACE.md)

## 0. 需要的工具

[单个 agent 启动](AGENT-ENVIRONMENT.md)只需要 Git、Python 3.10 以上和一份项目副本。可以省略本地就绪记录，按任务安装需要的工具。

完整开发环境检查会用到以下工具。

- Rust toolchain manager：`rustup`
- Rust `1.94.0`
- Rust components：`rustfmt`、`clippy`
- GitHub CLI：`gh`
- ripgrep：`rg`

`Status: ready` 和 `--full` CI-parity pass 还需要：

- `cargo-nextest`
- `ast-grep`

工作区需要 Rust `1.85` 或更高版本。[rust-toolchain.toml](../rust-toolchain.toml) 将本地开发工具链固定在 `1.94.0`。

当前维护者实际使用、能够正常工作的版本是：

- `cargo 1.94.0`
- `rustc 1.94.0`
- `gh 2.83.1`
- `rg 14.1.0`

## 1. 安装或检查工具

先检查本地环境：

```bash
cargo --version
rustup --version
rustc --version
gh --version
rg --version
```

安装项目指定的 Rust 工具链和组件。

```bash
rustup toolchain install 1.94.0 --profile minimal --component rustfmt,clippy,rust-analyzer
```

安装 CI-parity 工具：

```bash
cargo install cargo-nextest --locked
cargo install ast-grep --locked
```

`scripts/check-dev-env.py` 会快速检查基础工具；`scripts/check-dev-env.py --full` 会要求完整 CI 工具链并执行 CI-parity gates。本地 readiness 文件由 full pass 生成，因此 `Status: ready` 表示这个 workspace 可以在本地重现当前 CI gates。

## 1.1 给新 chat 的本地 Ready 文件

请把 `.agent-local/dev-setup-status.md` 当成这个 workspace 的本地 readiness record（就绪记录）。

维护完整开发环境时，建议按以下步骤更新记录。

- 如果文件存在，先读 `.agent-local/dev-setup-status.md`
- 如果文件写的是 `Status: ready`，就不要在 bootstrap 阶段重复做 dev setup 检查
- 如果文件不存在，或不是 `Status: ready`，就重新执行必要检查
- 把文件写得足够详细，让后续 chat 能看出工具检查与 repo 验证面是否都已覆盖

格式可参考 [`.agent-local/DEV-SETUP-STATUS.example.md`](../.agent-local/DEV-SETUP-STATUS.example.md)。

本地状态文件至少应记录：

- 整体状态
- 检查时间
- 检查者
- `cargo`、`rustup`、`rustc`、`gh`、`rg`、`cargo-nextest`、`ast-grep` 的工具检查
- `rustfmt`、`clippy` 的 Rust component 检查
- 是否跑过完整 repo 验证
- 各个验证命令与其是否成功

建议使用以下工具生成内容：

- `scripts/check-dev-env.py` 用来获取 repo-local 的环境与验证结果
- `scripts/update-dev-setup-status.py` 用来更新本地 readiness record（就绪记录）
- `scripts/check-runtime-preflight.py` 用来在特定测试或验证命令前检查当前 shell session

只有当记录内容已覆盖当前 workspace 的 CI-parity 工具与验证面时，才把它视为有效的 `Status: ready`。

`Status: ready` 不保证当前 shell session 的 `PATH` 与辅助工具已经满足你接下来要执行的那条验证命令。对于像 `cargo test ... | grep ...` 这类依赖额外 shell 工具的命令，先做一次轻量 runtime preflight：

```bash
scripts/check-runtime-preflight.py
scripts/check-runtime-preflight.py --require grep --require tail
```

如果缺少命令，或后续命令出现 `126`、`127` 这类退出码，应先视为环境阻塞，而不是直接判定为产品失败。

## 2. Clone 并进入仓库

```bash
git clone https://github.com/MycelLayer/Mycel.git
cd Mycel
```

## 2.1 设置 Pages 检查与 Git hooks

检查 HTML 和 CSS 时，建议使用 Node.js 24 和 npm。如果使用 nvm，在项目根目录运行 `nvm install` 即可选用[项目指定版本](../.nvmrc)。支持范围为 `^22.22.0 || >=24.8.0`。只开发 Rust 时可以跳过这一步。

```bash
npm ci --engine-strict --ignore-scripts
npm run lint:docs
```

先为这个 clone 启用 repo 内建的 git hooks：

```bash
git config core.hooksPath .githooks
```

提交 Pages、索引生成器、根目录 npm 文件、Node 版本或 lint 设置的变更时，pre-commit hook 会运行 `npm run lint:pages`。要复现部署检查，请先运行 `python3 scripts/generate_docs_index.py` 更新已跟踪的 `pages/docs.html`，再运行 lint。

## 2.2 本地设置与 Python 测试

VS Code 会自动获取远程更新。如需在提交后同步，请在个人设置中启用。Claude 沿用 shell 的 PATH，个人设置请放在 `.claude/settings.local.json`。

在项目根目录运行与 CI 相同的 Python 测试。

```bash
python3 -m unittest discover -s scripts/tests
```

## 3. 第一次阅读顺序

开始改任何东西之前，建议按这个顺序先读：

1. [`README.zh-CN.md`](../README.zh-CN.md)
2. [`ROADMAP.zh-CN.md`](project/ROADMAP.zh-CN.md)
3. [`IMPLEMENTATION-CHECKLIST.zh-CN.md`](development/IMPLEMENTATION-CHECKLIST.zh-CN.md)
4. [`PROTOCOL.zh-CN.md`](protocol/PROTOCOL.zh-CN.md)
5. [`WIRE-PROTOCOL.zh-CN.md`](protocol/WIRE-PROTOCOL.zh-CN.md)
6. [`README.md`](../README.md)
7. 如果你是 AI coding agent，再读 [`BOT-CONTRIBUTING.md`](../BOT-CONTRIBUTING.md)

当前 `zh-CN` 文档已经覆盖 README、roadmap、implementation checklist、protocol 和 wire-spec 这几类主要入口；如果你需要对照最原始的规范措辞或补看尚未本地化的设计说明，再回看英文版。

## 4. 第一次应该运行的命令

在仓库根目录执行：

```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo check
cargo nextest run --workspace
cargo test --workspace --doc
./sim/negative-validation/smoke.sh --summary-only
ast-grep scan --config sgconfig.yml --report-style short --format github
```

这些命令分别确认：

- formatting 可用
- 所有 workspace targets 都通过 Clippy，并将 warning 视为 error
- workspace 可以成功编译
- 所有 workspace tests 都通过与 CI 相同的 `cargo-nextest` runner
- doctests 成功
- simulator negative-validation smoke coverage 正常
- CI-backed ast-grep 结构质量规则成功

## 5. 什么时候算 Setup 完成

如果下面这些条件都成立，就可以认为 setup 完成：

- `cargo fmt --all --check` 成功
- `cargo clippy --workspace --all-targets -- -D warnings` 成功
- `cargo check` 成功
- `cargo nextest run --workspace` 成功
- `cargo test --workspace --doc` 成功
- `./sim/negative-validation/smoke.sh --summary-only` 成功
- `ast-grep scan --config sgconfig.yml --report-style short --format github` 成功

完整 setup 验证可以直接用 `scripts/check-dev-env.py --full`。

## 6. 常见工作规则

- 优先做范围小、容易 review 的修改。
- protocol-core 变更要保守。
- 如果你改到 protocol 或 design 概念，在中英文双语都存在时应同步更新。
- 优先做 deterministic verification 和 fixture-backed 变更。
- 仓库特定协作规则请读 [`AGENTS.md`](../AGENTS.md)。

## 7. 常用后续命令

```bash
cargo run -p mycel-cli -- object inspect <path> --json
cargo run -p mycel-cli -- object verify <path> --json
cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json
```

实用的 repo-local 工具：

- `scripts/check-dev-env.py` 用来做环境验证
- `scripts/check-labels.py` 用来核对 tracked labels
- `scripts/check-plan-refresh.py` 用来检查 planning refresh cadence（规划同步节奏）

## 8. 如果你是新的 AI Agent

setup 完成后，建议下一步：

1. 读 [`docs/PROGRESS.md`](./PROGRESS.md)
2. 读 [`docs/MULTI-AGENT-COORDINATION.md`](./MULTI-AGENT-COORDINATION.md)
3. 找一个 `ai-ready` issue，或者一个很窄的 checklist gap
4. 开始修改前，先确认精确的 file boundary

这个仓库最适合的贡献类型是：范围窄、结果确定、并且能直接对应到某个 spec 或 checklist closure item。
