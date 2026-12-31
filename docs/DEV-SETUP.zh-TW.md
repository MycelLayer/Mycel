# 開發環境設置

這份文件提供從全新 checkout 到可實際開發 Mycel 的最短路徑。

建議搭配閱讀：

- [`README.zh-TW.md`](../README.zh-TW.md)
- [`CONTRIBUTING.md`](../CONTRIBUTING.md)
- [`BOT-CONTRIBUTING.md`](../BOT-CONTRIBUTING.md)
- [`RUST-WORKSPACE.md`](development/RUST-WORKSPACE.md)

## 0. 需要的工具

[單一 agent 啟動](AGENT-ENVIRONMENT.md)只需要 Git、Python 3.10 以上及一份專案副本。可以省略本機就緒紀錄，依任務安裝要用的工具。

完整開發環境檢查會用到以下工具。

- Rust toolchain manager：`rustup`
- Rust `1.94.0`
- Rust components：`rustfmt`、`clippy`
- GitHub CLI：`gh`
- ripgrep：`rg`

`Status: ready` 與 `--full` CI-parity pass 另外需要：

- `cargo-nextest`
- `ast-grep`

工作區需要 Rust `1.85` 以上。[rust-toolchain.toml](../rust-toolchain.toml) 將本機開發工具鏈固定在 `1.94.0`。

目前維護者實際使用、可正常工作的版本是：

- `cargo 1.94.0`
- `rustc 1.94.0`
- `gh 2.83.1`
- `rg 14.1.0`

## 1. 安裝或確認工具

先檢查本機環境：

```bash
cargo --version
rustup --version
rustc --version
gh --version
rg --version
```

安裝專案指定的 Rust 工具鏈與元件。

```bash
rustup toolchain install 1.94.0 --profile minimal --component rustfmt,clippy,rust-analyzer
```

安裝 CI-parity 工具：

```bash
cargo install cargo-nextest --locked
cargo install ast-grep --locked
```

`scripts/check-dev-env.py` 會快速檢查基礎工具；`scripts/check-dev-env.py --full` 會要求完整 CI 工具鏈並執行 CI-parity gates。本地 readiness 檔由 full pass 產生，因此 `Status: ready` 代表這個 workspace 可以在本機重現目前的 CI gates。

## 1.1 給新 chat 的本地 Ready 檔

請把 `.agent-local/dev-setup-status.md` 當成這個 workspace 的本地 readiness record（就緒紀錄）。

維護完整開發環境時，建議依下列步驟更新紀錄。

- 若檔案存在，先讀 `.agent-local/dev-setup-status.md`
- 若檔案寫的是 `Status: ready`，就不要在 bootstrap 期間重複做 dev setup 檢查
- 若檔案不存在，或不是 `Status: ready`，就重新執行必要檢查
- 把檔案寫得足夠詳細，讓之後的 chat 能看出工具檢查與 repo 驗證面是否都已涵蓋

格式可參考 [`.agent-local/DEV-SETUP-STATUS.example.md`](../.agent-local/DEV-SETUP-STATUS.example.md)。

本地狀態檔至少應記錄：

- 整體狀態
- 檢查時間
- 檢查者
- `cargo`、`rustup`、`rustc`、`gh`、`rg`、`cargo-nextest`、`ast-grep` 的工具檢查
- `rustfmt`、`clippy` 的 Rust component 檢查
- 是否跑過完整 repo 驗證
- 各個驗證命令與其是否成功

建議使用以下工具產生內容：

- `scripts/check-dev-env.py` 用來取得 repo-local 的環境與驗證結果
- `scripts/update-dev-setup-status.py` 用來更新本地 readiness record（就緒紀錄）
- `scripts/check-runtime-preflight.py` 用來在特定測試或驗證命令前檢查目前 shell session

只有當記錄內容已涵蓋目前 workspace 的 CI-parity 工具與驗證面時，才把它視為有效的 `Status: ready`。

`Status: ready` 不保證目前 shell session 的 `PATH` 與輔助工具已符合你接下來要跑的那條驗證命令。對於像 `cargo test ... | grep ...` 這類會依賴額外 shell 工具的命令，先做一次輕量 runtime preflight：

```bash
scripts/check-runtime-preflight.py
scripts/check-runtime-preflight.py --require grep --require tail
```

如果缺少命令，或後續命令出現 `126`、`127` 這類退出碼，應先視為環境阻塞，而不是直接判定為產品失敗。

## 2. Clone 並進入 Repo

```bash
git clone https://github.com/MycelLayer/Mycel.git
cd Mycel
```

## 2.1 設定 Pages 檢查與 Git hooks

檢查 HTML 和 CSS 時，建議使用 Node.js 24 與 npm。若使用 nvm，在專案根目錄執行 `nvm install` 即可選用[專案指定版本](../.nvmrc)。支援範圍為 `^22.22.0 || >=24.8.0`。只開發 Rust 時可略過此步驟。

```bash
npm ci --engine-strict --ignore-scripts
npm run lint:docs
```

先為這個 clone 啟用 repo 內建的 git hooks：

```bash
git config core.hooksPath .githooks
```

提交 Pages、索引產生器、根目錄 npm 檔案、Node 版本或 lint 設定的變更時，pre-commit hook 會執行 `npm run lint:pages`。要重現部署檢查，請先執行 `python3 scripts/generate_docs_index.py` 更新受追蹤的 `pages/docs.html`，再執行 lint。

## 2.2 本機設定與 Python 測試

VS Code 會自動擷取遠端更新。若要在提交後同步，請在個人設定啟用。Claude 沿用 shell 的 PATH，個人設定請放在 `.claude/settings.local.json`。

在專案根目錄執行與 CI 相同的 Python 測試。

```bash
python3 -m unittest discover -s scripts/tests
```

## 3. 第一次閱讀順序

開始改任何東西前，建議依這個順序先讀：

1. [`README.zh-TW.md`](../README.zh-TW.md)
2. [`ROADMAP.zh-TW.md`](project/ROADMAP.zh-TW.md)
3. [`IMPLEMENTATION-CHECKLIST.zh-TW.md`](development/IMPLEMENTATION-CHECKLIST.zh-TW.md)
4. [`PROTOCOL.zh-TW.md`](protocol/PROTOCOL.zh-TW.md)
5. [`WIRE-PROTOCOL.zh-TW.md`](protocol/WIRE-PROTOCOL.zh-TW.md)
6. 如果你是 AI coding agent，再讀 [`BOT-CONTRIBUTING.md`](../BOT-CONTRIBUTING.md)

## 4. 第一次應該跑的命令

在 repository root 執行：

```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo check
cargo nextest run --workspace
cargo test --workspace --doc
./sim/negative-validation/smoke.sh --summary-only
ast-grep scan --config sgconfig.yml --report-style short --format github
```

這些命令分別確認：

- formatting 可用
- 所有 workspace targets 都通過 Clippy，且 warning 視為 error
- workspace 可成功編譯
- 所有 workspace tests 都透過與 CI 相同的 `cargo-nextest` runner
- doctests 成功
- simulator negative-validation smoke coverage 正常
- CI-backed ast-grep 結構品質規則成功

## 5. 何時算 Setup 完成

若以下條件都成立，就可視為 setup 完成：

- `cargo fmt --all --check` 成功
- `cargo clippy --workspace --all-targets -- -D warnings` 成功
- `cargo check` 成功
- `cargo nextest run --workspace` 成功
- `cargo test --workspace --doc` 成功
- `./sim/negative-validation/smoke.sh --summary-only` 成功
- `ast-grep scan --config sgconfig.yml --report-style short --format github` 成功

完整 setup 驗證可直接用 `scripts/check-dev-env.py --full`。

## 6. 常見工作規則

- 優先做範圍窄、容易 review 的修改。
- protocol-core 變更要保守。
- 若你改到 protocol 或 design 概念，當中英兩版都存在時要同步更新。
- 優先做 deterministic verification 與 fixture-backed 變更。
- repo 特定協作規則請讀 [`AGENTS.md`](../AGENTS.md)。

## 7. 常用後續命令

```bash
cargo run -p mycel-cli -- object inspect <path> --json
cargo run -p mycel-cli -- object verify <path> --json
cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json
```

實用的 repo-local 工具：

- `scripts/check-dev-env.py` 用來做環境驗證
- `scripts/check-labels.py` 用來核對 tracked labels
- `scripts/check-plan-refresh.py` 用來檢查 planning refresh cadence（規劃同步節奏）
- `scripts/codespaces_storage_gc.py` 用來安全地做 Codespaces 儲存空間清理，支援 dry-run 與 `--apply`；詳見 [`CODESPACES-STORAGE-GC.zh-TW.md`](./CODESPACES-STORAGE-GC.zh-TW.md)

## 8. 如果你是新的 AI Agent

setup 完成後，建議下一步：

1. 讀 [`docs/PROGRESS.md`](./PROGRESS.md)
2. 讀 [`docs/MULTI-AGENT-COORDINATION.md`](./MULTI-AGENT-COORDINATION.md)
3. 找一張 `ai-ready` issue 或一個很窄的 checklist gap
4. 開始改之前先確認精確的 file boundary

這個 repo 最適合的貢獻類型是：範圍窄、可決定、並且直接對應到某個 spec 或 checklist closure item。
