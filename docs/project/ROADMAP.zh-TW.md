# Mycel Roadmap

2027-01-02 更新。`M1` 已通過，`M2` 的重播、儲存與重建已完成既定範圍。目前推進 `M3` 和 `M4`，`M5` 留待後續。

[Reader 路線圖](../reader/READER-ROADMAP.zh-TW.md) · [R1 驗收](../../apps/reader/README.md#r1-acceptance)

Reader R1（alpha.1）已通過驗收。 [R2](../reader/R2-ACCEPTANCE.en.md) · 12 組比較連結在全新瀏覽器工作階段都能重現差異與設定。R2 已驗收，螢幕閱讀器的實際朗讀留待 R6.5 驗證。

R3 · 歷史資料處理函式及固定版本的歷史資源解碼器已合併；Rust 可解析有紀錄及不可用的父版本關係，不推測傳承。時間軸、關係圖、父子版本控制項及瀏覽器比較驗收仍待完成。 [#312](https://github.com/MycelLayer/Mycel/pull/312) · [#325](https://github.com/MycelLayer/Mycel/pull/325) · [#223](https://github.com/MycelLayer/Mycel/issues/223) · [#283](https://github.com/MycelLayer/Mycel/issues/283) · [#284](https://github.com/MycelLayer/Mycel/issues/284) · [#287](https://github.com/MycelLayer/Mycel/issues/287)

R4 · 引文處理函式可將選文綁定固定版本、產生引用並建立證據索引；瀏覽器 UTF-16 偏移量可轉為精確的 Unicode 純量範圍。Rust 與網頁共用 12 組合成引文及驗證狀態案例。介面串接、複製引用、實際重播到引文的證據及離線資料包驗證仍待完成。 [#319](https://github.com/MycelLayer/Mycel/pull/319) · [#320](https://github.com/MycelLayer/Mycel/issues/320) · [#324](https://github.com/MycelLayer/Mycel/issues/324) · [#103](https://github.com/MycelLayer/Mycel/issues/103)

並行 Reader 工作 · 可擴充的英文／台灣繁體中文語言登錄及可移植的語言切換標籤已合併；其餘訊息資源遷移及其他語言測試仍待完成。 [#298](https://github.com/MycelLayer/Mycel/issues/298) · [#308](https://github.com/MycelLayer/Mycel/issues/308) · [#300](https://github.com/MycelLayer/Mycel/issues/300)–[#306](https://github.com/MycelLayer/Mycel/issues/306)。[Reader SDK](../reader/READER-SDK.en.md) 仍是逐步分離邏輯，並非原生版本發布。

這份 roadmap 將目前 README 的優先順序、implementation checklist，以及 design-note 的 planning 指引，整理成 repo 層級的實作推進順序。

這份規劃刻意維持在窄版範圍：

- 先做第一個可互通客戶端
- 對協定核心變更保持保守
- 在擴大範圍前，先把成熟想法落成 profiles、schemas 與測試

## 目前位置

目前 repo 已具備：

- 持續成長中的 v0.1 protocol 與 wire-spec 文件集
- 適合做內部驗證與決定性模擬器工作流程的 Rust CLI
- `mycel-core` 對 object schema metadata、object-envelope parsing、replay-based revision verification、local object-store ingest/rebuild、persisted store indexes，以及 accepted-head inspection 的支援
- `mycel-core` 對早期 wire-envelope parsing、payload validation、通用 wire signature verification、sender mapping、minimal message set 的 inbound session sequencing/head-tracking、reachability gating，以及 store-backed session bootstrap 的支援
- transcript-backed sync-pull core、peer-store sync driver 與 CLI entry points，已具備 first-time 與 incremental verify/store coverage，並包含 capability-gated `SNAPSHOT_OFFER` 與 `VIEW_ANNOUNCE` flows
- 更集中化的 canonical hash 與 signed-payload helpers，已在 verification、replay `state_hash`、head/render 預先驗證、authoring，以及 wire-object identity checks 之間重用
- 具名閱讀設定、版本選取與文字呈現，以及可依治理政策比對的歷史索引
- `document`、`block`、`patch`、`revision`、`view`、`snapshot` 在 parser / verify / CLI 路徑更廣的 strictness-surface coverage、更完整的 `object inspect` warning surface、對 merge 與 cross-document revision edge 更強的 signature-edge 與 replay/verification smoke coverage、更清楚的 multi-hop ancestry replay failure context，以及 isolate 過的 validate-peer fixtures
- 以 `assert_cmd`、`predicates`、`tempfile` 與小範圍 `rstest` 建立的較可維護 CLI test base
- simulator fixtures、topologies、tests 與 reports，作為 regression coverage

目前 repo 尚未具備：

- 完整可互通的節點實作
- 完成的 object-authoring 與 storage-write path
- 在公開網路上獨立運作的正式節點間同步
- 正式可上線的公開 CLI 或 app

## Roadmap 摘要

### 現在

1. 保留 `M1` 與 `M2` 的回歸測試。
2. `M3` 已可精簡列出閱讀設定，並依索引查詢治理歷史。接下來要讓讀者看懂選取原因與驗證範圍。
3. `M4` 已能保留其他文件傳輸中的相依物件。模擬器逐項記錄檢查結果。下一步要補齊能力宣告與增量同步測試。

### 下一步

1. `M3` 要區分物件驗證與重播驗證。
2. `M4` 要確認兩種選用能力各自獨立，並證明單次同步可從深度 1 追到 3。
3. 在 R3 時間軸串接有紀錄的父子版本，並支援選取兩個節點進行比較。

### 之後

更後面的階段則會是：

1. 超出目前 peer-store-driven proof surface 的 canonical wire sync
2. 建立在已穩定 interop core 之上的端到端 peer replication
3. 建立在穩定 protocol core 與 sync baseline 之上的選擇性 app-layer expansion

## Planning Levels

這份 roadmap 採用 design notes 已經暗示的 planning 分層：

1. `minimal`
2. `reader-plus-governance`
3. `full-stack`

後一層都假設前一層已經穩定。

## Milestones

這份 roadmap 以以下 milestones 追蹤：

1. `M1` Core Object and Validation Base
2. `M2` Replay, Storage, and Rebuild
3. `M3` Reader and Governance Surface
4. `M4` Wire Sync and Peer Interop
5. `M5` Selective App-Layer Expansion

## Phase 1: Minimal

目標：做出一個窄版的第一個客戶端，能夠以可重現的方式 parse、verify、store、replay，並 inspect Mycel objects。

### Deliverables

1. 所有 v0.1 object families 的 shared protocol object model
2. canonical serialization、derived ID recomputation 與 signature verification
3. replay-based revision verification 與 `state_hash` 檢查
4. 本地物件儲存與可重建的索引
5. 穩定的內部 CLI/API，可做 validation、object verification、object inspection 與 accepted-head inspection
6. object 與 simulator validation 的 interop fixtures 與 negative tests

### Exit Criteria

1. 必要 object types 可以穩定地 parse 與 validate
2. canonical IDs 與 signatures 是決定性的
3. revision replay 可只靠 stored objects 通過
4. fixed profile 下的 accepted-head selection 是決定性的
5. 本地儲存可以只靠 canonical objects 重建

### Current Status

Phase 1 exit criteria 現在已完全滿足。`docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md` 中的 Ready-to-Build Gate 仍維持全綠（7/7），而 checklist 現在把這個 gate 保留為已關閉的歷史區塊，並另外追蹤仍在進行中的 post-`M1` 後續工作。

已完成：

1. Shared object schema metadata
2. Shared object-envelope parsing
3. Object inspection 與 verification
4. Replay-based revision verification 與 `state_hash` 檢查
5. Local object-store ingest、rebuild、persisted manifest indexing 與 query surfaces
6. Accepted-head inspection，包括 store-backed selector object loading
7. Internal validation 與 simulator harness CLI

8. malformed field-shape depth 與 semantic-edge strictness closure
9. Canonical JSON reuse 已在所有 wire-validation 路徑確認完成

### 本 phase 的 milestones

#### M1: Core Object and Validation Base

重點：

1. shared object schema 與 parsing
2. canonical object validation rules
3. object inspection 與 verification tooling
4. interop fixtures 與 negative validation coverage

完成門檻：

1. 所有必要的 v0.1 object families 都能 parse 進 shared protocol layer
2. derived IDs 可以 deterministic 地重新計算
3. 必要 signature rules 可以被一致執行
4. CLI 與 tests 能穩定暴露 validation 與 verification surfaces，供內部 workflows 使用

目前判讀：

Complete。shared parsing、更收斂的 canonical helper module、top-level core-version equality checks、保留路徑資訊的 nested parser field errors、更廣的 parser / verify / CLI strictness-surface coverage、更完整的 inspect-surface parity、更強的 replay dependency verification 與 sibling declared-ID determinism、直接涵蓋無效 sibling/parent dependency ID 與 signature 的 CLI smoke coverage、更清楚的 multi-hop ancestry failure context、isolate 過的 validate-peer fixtures、canonical reproducibility coverage、field-shape depth 與 semantic-edge closure、dual-role key closure，以及 canonical JSON reuse across wire-validation paths 現在都已存在。

目前 repo 已可見：

1. shared schema metadata
2. shared object-envelope parsing
3. shared canonical JSON、derived-ID recomputation 與 signed-payload helpers
4. object inspection 與 verification
5. protocol-level typed parsing for supported object families，包括 `document`、`block`、`patch`、`revision`、`view`、`snapshot`
6. shared JSON loading 中的 duplicate-key rejection 與 unsupported-value rejection
7. IDs、signed payloads 與 signatures 的 canonical round-trip 與 reproducibility coverage
8. internal validation 與 simulator harness coverage

主要剩餘缺口：

`M1` 已通過，`M2` 也已完成既定範圍。目前的工作見 `M3` 與 `M4`。

Implementation anchors：

1. Crates:
   `crates/mycel-core`
   `crates/mycel-sim`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/protocol.rs`
   `crates/mycel-core/src/verify.rs`
   `crates/mycel-core/src/lib.rs`
   `crates/mycel-sim/src/validate.rs`
   `apps/mycel-cli/src/object.rs`
   `apps/mycel-cli/tests/object_verify_smoke.rs`
   `apps/mycel-cli/tests/object_inspect_smoke.rs`
   `apps/mycel-cli/tests/validate_smoke.rs`
3. Useful commands:
   `cargo test -p mycel-core`
   `cargo test -p mycel-cli`
   `cargo run -p mycel-cli -- object inspect <path> --json`
   `cargo run -p mycel-cli -- object verify <path> --json`
   `cargo run -p mycel-cli -- validate <path> --json`

建議 build order：

1. 先在 `crates/mycel-core/src/protocol.rs` 完成所有必要 object families 的 shared protocol parsing coverage
2. 把 canonical object mechanics 移到 shared protocol-level helpers，而不是只留在 `crates/mycel-core/src/verify.rs`
3. 擴充 `crates/mycel-core/src/verify.rs`，讓它對每個支援 object family 都消費這些 shared helpers
4. 在擴張 CLI surface 前，先加深 `mycel-core` tests，讓 object-rule regressions 在 CLI 層以下就被抓到
5. 只有在 shared core 穩定後，才擴大 CLI 與 simulator-facing validation coverage

第一批 implementation batch：

在目前 repo 狀態中已完成：

1. `document` 與 `block` logical-ID handling 的 typed parsing coverage，位於 `crates/mycel-core/src/protocol.rs`
2. `patch`、`revision`、`view`、`snapshot` derived-ID fields 的 typed parsing coverage，位於 `crates/mycel-core/src/protocol.rs`
3. 從 verification-only ownership 中抽出 shared protocol-level canonical JSON、derived-ID recomputation 與 signed-payload helpers
4. `crates/mycel-core/src/verify.rs` 已對所有支援 object families 消費 shared typed parsing 與 canonical helpers
5. `mycel-core` tests 已覆蓋 malformed object type、missing signer fields、wrong derived-ID fields、duplicate keys、unsupported values，以及 malformed field-shape cases，然後才繼續擴張 CLI behavior

這批的具體 completion check：

已完成：

1. `protocol.rs` 透過單一 shared parsing layer 理解所有目前支援的 object families。
2. `verify.rs` 不再持有 canonical object mechanics 的唯一實作。
3. `cargo test -p mycel-core` 直接覆蓋 shared protocol helpers 與 object-family edge cases。
4. 現有的 `object inspect` 與 `object verify` CLI contract 仍可通過，不需要 CLI-only fallback logic。

#### M2: Replay, Storage, and Rebuild

重點：

1. replay-based revision verification
2. `state_hash` recomputation
3. local object-store indexing
4. store rebuild 與 recovery workflows
5. 初始的 object-authoring 與 storage-write path

完成門檻：

1. revisions 可從 stored objects deterministic 地 replay
2. replay 過程中會重新計算並驗證 `state_hash`
3. indexes 可只靠 canonical objects 重建
4. 第一個 client 至少具備窄版 object creation 與 write path

目前判讀：

在目前窄版範圍內已關閉。replay-based verification、store rebuild、persisted indexes、可直接證明多文件 indexes 能在 index loss 後只靠 stored canonical objects 重建的 CLI smoke proof、窄版 store write path、初始的保守型 merge-authoring 工作流程、author 與 merge 工作流程中更廣的 document-level index reuse、供 sync 使用的 persisted `doc_heads` index、能保留 ancestry context 的 render/store verification，以及 richer mixed content/metadata competing-branch classification 搭配對應 CLI smoke coverage，現在都已具備；此外，較完整 metadata multi-variant merge case 的 rebuild-after-index-loss proof 也已落地。

主要剩餘缺口：

1. 目前沒有會阻擋這個窄版 `M2` milestone 的缺口。後續若要擴大 merge-authoring 能力，可作為更晚的 follow-up，而不是繼續算在 `M2` 收尾債務內。

Implementation anchors：

1. Crates:
   `crates/mycel-core`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/verify.rs`
   `crates/mycel-core/src/protocol.rs`
   `docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md`
   `fixtures/README.md`
3. Expected next code areas:
   replay 與 `state_hash` logic 很可能會先落在 `crates/mycel-core`
   storage-write 與 rebuild entry points 很可能需要新 files 或 modules，而不是更多 CLI-only glue
4. Useful commands:
   `cargo test -p mycel-core`
   `cargo run -p mycel-cli -- validate fixtures/object-sets/minimal-valid/fixture.json --json`

建議 build order：

1. 先在 `crates/mycel-core` 落 replay primitives，再建立任何新的 storage-writing CLI flow
2. 將 deterministic `state_hash` recomputation 建立在 replay 之上，而不是做成分離的孤立 utility
3. 等 replay output 穩定後，再定義 minimal local store 與 rebuild model
4. 只有在 replay 與 rebuild semantics 固定後，才加入窄版 object builder 與 storage-write path
5. 最後才暴露 CLI 或 API entry points，讓它們建立在 shared replay 與 storage logic 之上，而不是發明平行行為

## Phase 2: Reader-Plus-Governance

目標：在 deterministic accepted-head behavior 與 governance-aware reading state 基礎上，加入可用的 reader-oriented client layer。

### Deliverables

1. 作為 governance signal input 的 verified View ingestion
2. fixed reader profiles 的穩定 accepted-head selection
3. 從 replayed revision state 進行 reader-first text rendering
4. reader workflows 與 governance publication workflows 的清楚分離
5. 可 inspect accepted heads、views 與 governance decision detail 的 CLI/API 支援

### Exit Criteria

1. 固定 reader profile 在重複執行下能產生穩定 accepted heads
2. governance inputs 與 discretionary local policy 清楚分離
3. reader 可以從 stored objects reconstruct 並 inspect accepted text state
4. decision summaries 與 typed arrays 已穩定到足以供 tooling 與 tests 使用

### Current Status

部分完成。讀者可以檢視版本選擇，也可以重播並呈現文字。兩個操作的驗證範圍不同，詳見[橋名案例](../reviews/2026-12-28/code-review.md)。

### 本階段的里程碑

#### M3: Reader and Governance Surface

完成條件

1. 固定閱讀設定與輸入後，可重複選出相同的版本。
2. 治理資料與本機自行決定的政策分開保存及使用。
3. 讀者可從已儲存的物件重建及檢視接受的文字。
4. 命令列或 API 可穩定供內部重複使用。

已在進行中或部分完成：

1. Accepted-head inspection
2. 以 typed arrays 呈現的 structured decision detail
3. accepted-head inspection 的 store-backed selector object loading
4. 可從 persisted store state 或 explicit bundle objects 產生 accepted-head render output
5. 為 accepted-head inspection 與 render workflows 提供具名 fixed-profile selection，並補上更清楚的可用 profile 摘要與對稱的 profile 錯誤回饋
6. 在具名 profile 與 store-backed 路徑中，提供具備 editor-admission 感知的 accepted-head inspect/render behavior
7. 為 `head inspect` / `head render` 提供獨立的 `human` 與 `debug` 文字輸出模式，讓高階決策摘要與 debug trace 細節分層呈現
8. 提供獨立於 reader-facing `head` commands 的 `view inspect` / `view list` / `view publish` governance workflows，並具備 listing filter、sort、time window、grouped summary 與 projection modes
9. persisted governance reverse indexes，支援依 maintainer、profile 與 document 反查 view
10. 透過 `view inspect` 與 `view list` 呈現的 persisted governance relationship summaries
11. 透過 `view current` 呈現的 per-document current-governance summaries
12. 透過 `view inspect` 與 `view current` 呈現、且不需重新讀取 stored View bodies 的去重 persisted governance policy catalog
13. 具備 JSON output 與 automation-friendly fail-on-diff behavior 的 deterministic point-to-point `view diff`
14. simulator 與 validation workflows，涵蓋 peer、topology、test 與 report 範圍
15. head inspection 中的 bounded viewer score channels，包括 typed signal summaries、anti-Sybil gating、challenge review/freeze pressure，以及 fixture-backed coverage
16. `head profile list --summary-only` 會保留設定檔數量、有序 ID 與重用提示，省略逐筆細節。
17. 重建時會依設定檔、文件或兩者的組合保存歷史索引。排序先看時間戳記，再看 View ID。舊版清單可在記憶體中產生索引，並提示重建。
18. `view history` 先依範圍篩選，時間上下限均包含在內，再比對相鄰的 View。`--fail-on-change` 檢查維護者、政策或文件對應的變動，`--fail-on-policy-change` 只檢查政策識別碼。單純的時間差不會觸發任一檢查。
19. 套用讀者限制後，選版紀錄已能指出同分時由哪個欄位決勝。 [#212](https://github.com/MycelLayer/Mycel/pull/212)

主要剩餘工作

1. 區分檢視時的物件驗證與呈現時的狀態重播。
2. 以具體查詢、發布或閱讀需求決定後續工具和持久化工作。
3. 讀者、編輯維護者及 View 維護者的三方制衡仍是設計草案。計分公式、升級門檻和防女巫攻擊政策仍待確認。

Implementation anchors：

1. Crates:
   `crates/mycel-core`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/head.rs`
   `crates/mycel-core/src/store/governance_history.rs`
   `apps/mycel-cli/src/view/history.rs`
   `apps/mycel-cli/src/head.rs`
   `apps/mycel-cli/tests/head_inspect_smoke.rs`
   `fixtures/head-inspect/README.md`
3. Useful commands:
   `cargo run -p mycel-cli -- head profile list --input minimal-head-selection --summary-only --json`
   `cargo run -p mycel-cli -- view history --store-root <store> --doc-id <doc-id> --fail-on-policy-change --json`
   `cargo run -p mycel-cli -- head inspect <doc-id> --input <path-or-fixture> --json`
   `cargo run -p mycel-cli -- head render <doc-id> --input <path-or-fixture> --json`
   `cargo run -p mycel-cli -- view inspect <view-id> --store-root <store> --json`
   `cargo run -p mycel-cli -- view list --store-root <store> --latest-per-profile --limit 10 --summary-only --group-by profile-id --json`
   `cargo run -p mycel-cli -- view publish <path> --into <store> --json`
   `cargo run -p mycel-cli -- store index <store> --governance-only --maintainer <maintainer> --json`
   `cargo test -p mycel-cli head_inspect`

## Phase 3: Full-Stack

目標：從 local verification 與 governed reading，擴展到 interoperable replication、更豐富的 profiles，以及選擇性的 app-layer support。

### Deliverables

1. Canonical wire envelope implementation
2. `HELLO`、`MANIFEST`、`HEADS`、`WANT`、`OBJECT`、`BYE`、`ERROR`
3. 對支援 profiles 提供 capability-gated 的 `SNAPSHOT_OFFER` 與 `VIEW_ANNOUNCE` 支援
4. Peers 之間的 end-to-end sync workflow
5. 面向 local authoring tools 的 merge-generation profile support
6. 建立在穩定 protocol core 之上的選擇性 app-layer profiles

### Exit Criteria

1. peers 之間的 minimal sync 可端到端成功
2. 收到的 objects 會先驗證，再進行 indexing 與 exposure
3. merge generation 能產生可 replay 的 patch operations
4. 除非理由明確，profile-specific extensions 應維持在 protocol core 之外

### Current Status

部分完成。已在本機驗證儲存庫之間的同步與跨程序傳輸。公開網路部署及應用層執行環境仍待後續。

已在進行中或部分完成：

1. Simulator topology 與 report scaffolding
2. 用於 report inspection、listing、stats 與 diffing 的 CLI workflows
3. 可為窄版 resolved-state merges 產出可 replay patch operations 的保守型 local merge-authoring workflow
4. `mycel-core` 的 wire-envelope parsing、payload validation、RFC 3339 timestamp checks、signature verification、sender identity checks，以及 minimal message set 的 inbound session sequencing
5. 驗證後寫入、首次與增量同步、選用的快照與 View 訊息、本機跨程序傳輸、重複同步零新增寫入及指定文件同步
6. `HEADS replace=true` 只替換列出的文件。未列出文件的待取根物件與共用相依物件仍然有效，只屬於已撤回根物件的資料會失效。

仍缺少或未完成：

1. 驗證兩種選用訊息分別需要對應的能力，包含僅宣告另一種能力的情境。
2. 驗證一次同步可從深度 1 追到 3。
3. App-layer runtime support

### 本 phase 的 milestones

#### M4: Wire Sync and Peer Interop

重點：

1. canonical wire envelope
2. minimal message set
3. peers 間的 end-to-end sync
4. 在 indexing 前先做 verified object ingestion

完成門檻：

1. `HELLO`、`MANIFEST`、`HEADS`、`WANT`、`OBJECT`、`BYE`、`ERROR` 可端到端運作
2. peers 可以完成 minimal 的 first-time 與 incremental sync flow
3. fetched objects 在 storage 與 exposure 前先完成驗證
4. interop fixtures 與 simulator coverage 包含 sync success 與 negative sync cases

目前判讀：

部分完成。[測試矩陣](../../sim/tests/test-matrix.md) 涵蓋同步成功、拒絕錯誤訊息與警告等情境。

1. 多節點首次同步、以 `HEADS` 增量更新與 `WANT` 補取遺漏物件。
2. `SNAPSHOT_OFFER` 與 `VIEW_ANNOUNCE` 的能力檢查及公告內容與實際物件的一致性。
3. 拒絕過期、未請求或來源錯誤的物件，處理 `ERROR`、`BYE` 後的訊息與缺少 `BYE` 的警告。
4. 局部替換 `HEADS` 後，保留未列出文件的待取根物件及間接相依物件，包括仍由其他文件使用的共用相依物件。
5. 本機跨程序傳輸可用 `mycel sync stream --store <peer-store> --signing-key <file> --node-id <id> | mycel sync pull - --into <reader-store>` 驗證。

[增量測試資料](../../fixtures/object-sets/depth-3-catchup/fixture.json) 的讀者已有初始修訂與一次後續修訂，只需再取得一筆，驗證的是**深度 2 到 3**。[#23](https://github.com/MycelLayer/Mycel/issues/23) 仍需從初始修訂開始，一次取回兩筆修訂。[#24](https://github.com/MycelLayer/Mycel/issues/24) 追蹤兩種能力交叉宣告的測試。[模擬器審查](../reviews/2026-12-28/code-review.md) 也指出，葉節點集合相同並不足以證明讀者選取及呈現相同文字。

Implementation anchors：

1. Crates:
   `crates/mycel-core`
   `crates/mycel-sim`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/wire.rs`
   `crates/mycel-core/src/signature.rs`
   `crates/mycel-sim/src/run.rs`
   `crates/mycel-sim/src/model.rs`
   `crates/mycel-sim/src/manifest.rs`
   `sim/README.md`
   `docs/protocol/WIRE-PROTOCOL.en.md`
   `docs/protocol/PROTOCOL.en.md`
3. Useful commands:
   `cargo test -p mycel-core wire::`
   `cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json`
   `cargo run -p mycel-cli -- report inspect sim/reports/out/three-peer-consistency.report.json --events --json`
   `cargo run -p mycel-cli -- report diff <left> <right> --events --json`

#### M5: Selective App-Layer Expansion

重點：

1. 在 protocol core 之上的保守 profile growth
2. 只有在 first client 穩定之後才加入 selective app-layer support
3. 在 protocol 已支援的前提下，加入 authoring 與 merge-generation workflows

完成門檻：

1. app-layer additions 建立在穩定 core protocol behavior 之上
2. merge generation 能產出可 replay 的 patch operations
3. 除非理由明確，profile-specific logic 應維持在 protocol core 之外

目前判讀：

大多刻意延後。

Implementation anchors：

1. Design 與 spec files:
   `docs/design-notes/`
   `docs/profiles/PROFILE.fund-auto-disbursement-v0.1.en.md`
   `docs/profiles/PROFILE.mycel-over-tor-v0.1.en.md`
   `docs/project/PROJECT-INTENT.md`
2. 這個 milestone 的關鍵規則：
   成熟功能應先成為 profiles 或 schemas，再變成 protocol-core work

## Cross-Cutting Priorities

以下優先事項適用於所有 phases：

1. 刻意維持第一個 client 的窄版範圍
2. 優先用 profiles 與 schemas，而不是頻繁擴大 protocol-core
3. 只要 tests 依賴，就維持 machine-readable CLI output 的穩定
4. 每當引入新 protocol rule 或 CLI contract，都補上 regression coverage
5. 維持 protocol state、governance state、與 local discretionary policy 的分離

## Immediate Priorities

近期最高價值的工作是：

1. `M3` 要區分物件驗證與狀態重播。持久化、發布及閱讀工具以具體需求為準，三方治理仍屬草案。
2. `M4` 要驗證兩筆修訂的追趕同步及選用能力的獨立性。
3. 每當剩餘的規則或 follow-up slice 落地，就持續補強 interop fixtures 與 negative tests
4. 在後續工作持續落地時，維持目前已關閉的 `M2` proof surface 不被回歸破壞

## 什麼會讓一個 Milestone 前進

通常只有在以下條件都成立時，milestone 才應前進：

1. core behavior 已存在於 `mycel-core` 或其他 shared implementation layer，而不只是 CLI glue
2. CLI 或 simulator surface 已以足夠穩定的形式暴露該行為，可供內部使用
3. fixtures 或 negative tests 已覆蓋這條新 rule 或 behavior
4. 這個變更是在縮窄 first-client path，而不是過早擴大 protocol scope

## 目前還不是目標的東西

目前 roadmap 不把以下項目視為近期目標：

1. rich editor UX
2. production network deployment
3. generalized app runtime
4. broad plugin systems
5. 由推測性 design notes 驅動的快速 protocol-core 擴張
