# Mycel 路线图

2027-01-02 更新。`M1` 已通过，`M2` 的重播、存储与重建已完成既定范围。当前推进 `M3` 和 `M4`，`M5` 留待后续。

[Reader 路线图](../reader/READER-ROADMAP.zh-CN.md) · [R1 验收](../../apps/reader/README.md#r1-acceptance)

Reader R1（alpha.1）已通过验收。 [R2](../reader/R2-ACCEPTANCE.en.md) · 12 组比较链接在全新浏览器会话中都能重现差异和设置。R2 已验收，屏幕阅读器的实际朗读留待 R6.5 验证。

R3 · 历史数据处理函数及固定版本的历史资源解码器已合并；Rust 可解析有记录及不可用的父版本关系，不推测传承。时间轴、关系图、父子版本控件及浏览器比较验收仍待完成。 [#312](https://github.com/MycelLayer/Mycel/pull/312) · [#325](https://github.com/MycelLayer/Mycel/pull/325) · [#223](https://github.com/MycelLayer/Mycel/issues/223) · [#283](https://github.com/MycelLayer/Mycel/issues/283) · [#284](https://github.com/MycelLayer/Mycel/issues/284) · [#287](https://github.com/MycelLayer/Mycel/issues/287)

R4 · 引文处理函数可将选文绑定固定版本、生成引用并建立证据索引；浏览器 UTF-16 偏移量可转为精确的 Unicode 标量范围。Rust 与网页共用 12 组合成引文及验证状态案例。界面接入、复制引用、实际重播到引文的证据及离线数据包验证仍待完成。 [#319](https://github.com/MycelLayer/Mycel/pull/319) · [#320](https://github.com/MycelLayer/Mycel/issues/320) · [#324](https://github.com/MycelLayer/Mycel/issues/324) · [#103](https://github.com/MycelLayer/Mycel/issues/103)

并行 Reader 工作 · 可扩展的英语／台湾繁体中文语言注册表及可移植的语言切换标签已合并；其余消息资源迁移及其他语言测试仍待完成。 [#298](https://github.com/MycelLayer/Mycel/issues/298) · [#308](https://github.com/MycelLayer/Mycel/issues/308) · [#300](https://github.com/MycelLayer/Mycel/issues/300)–[#306](https://github.com/MycelLayer/Mycel/issues/306)。[Reader SDK](../reader/READER-SDK.en.md) 仍是逐步分离逻辑，并非原生版本发布。

这份 roadmap 将当前 README 的优先顺序、implementation checklist，以及 design-note 的 planning 指引，整理成 repo 层级的实现推进顺序。

这份规划刻意维持在窄版范围：

- 先做第一个可互通客户端
- 对协定核心变更保持保守
- 在扩大范围前，先把成熟想法落成 profiles、schemas 与测试

## 当前位置

当前 repo 已具备：

- 持续成长中的 v0.1 protocol 与 wire-spec 文件集
- 适合做内部验证与决定性模拟器工作流程的 Rust CLI
- `mycel-core` 对 object schema metadata、object-envelope parsing、replay-based revision verification、local object-store ingest/rebuild、persisted store indexes，以及 accepted-head inspection 的支持
- `mycel-core` 对早期 wire-envelope parsing、payload validation、通用 wire signature verification、sender mapping、minimal message set 的 inbound session sequencing/head-tracking、reachability gating，以及 store-backed session bootstrap 的支持
- transcript-backed sync-pull core、peer-store sync driver 与 CLI entry points，已具备 first-time 与 incremental verify/store coverage，并包含 capability-gated `SNAPSHOT_OFFER` 与 `VIEW_ANNOUNCE` flows
- 更集中化的 canonical hash 与 signed-payload helpers，已在 verification、replay `state_hash`、head/render 预先验证、authoring，以及 wire-object identity checks 之间重用
- 具名阅读设置、版本选取与文字呈现，以及可依治理政策比对的历史索引
- `document`、`block`、`patch`、`revision`、`view`、`snapshot` 在 parser / verify / CLI 路径更广的 strictness-surface coverage、更完整的 `object inspect` warning surface、对 merge 与 cross-document revision edge 更强的 signature-edge 与 replay/verification smoke coverage、更清楚的 multi-hop ancestry replay failure context，以及 isolate 过的 validate-peer fixtures
- 以 `assert_cmd`、`predicates`、`tempfile` 与小范围 `rstest` 创建的较可维护 CLI test base
- simulator fixtures、topologies、tests 与 reports，作为 regression coverage

当前 repo 尚未具备：

- 完整可互通的节点实现
- 完成的 object-authoring 与 storage-write path
- 在公开网络上独立运作的正式节点间同步
- 正式可上线的公开 CLI 或 app

## Roadmap 摘要

### 现在

1. 保留 `M1` 与 `M2` 的回归测试。
2. `M3` 已可精简列出阅读设置，并依索引查询治理历史。接下来要让读者看懂选取原因与验证范围。
3. `M4` 已能保留其他文件传输中的相依对象。模拟器逐项记录检查结果。下一步要补齐能力宣告与增量同步测试。

### 下一步

1. `M3` 要区分对象验证与重播验证。
2. `M4` 要确认两种选用能力各自独立，并证明单次同步可从深度 1 追到 3。
3. 在 R3 时间轴串接有记录的父子版本，并支持选择两个节点进行比较。

### 之后

更后面的阶段则会是：

1. 超出当前 peer-store-driven proof surface 的 canonical wire sync
2. 创建在已稳定 interop core 之上的端到端 peer replication
3. 创建在稳定 protocol core 与 sync baseline 之上的选择性 app-layer expansion

## Planning Levels

这份 roadmap 采用 design notes 已经暗示的 planning 分层：

1. `minimal`
2. `reader-plus-governance`
3. `full-stack`

后一层都假设前一层已经稳定。

## Milestones

这份 roadmap 以以下 milestones 跟踪：

1. `M1` Core Object and Validation Base
2. `M2` Replay, Storage, and Rebuild
3. `M3` Reader and Governance Surface
4. `M4` Wire Sync and Peer Interop
5. `M5` Selective App-Layer Expansion

## Phase 1: Minimal

目标：做出一个窄版的第一个客户端，能够以可重现的方式 parse、verify、store、replay，并 inspect Mycel objects。

### Deliverables

1. 所有 v0.1 object families 的 shared protocol object model
2. canonical serialization、derived ID recomputation 与 signature verification
3. replay-based revision verification 与 `state_hash` 检查
4. 本地对象存储与可重建的索引
5. 稳定的内部 CLI/API，可做 validation、object verification、object inspection 与 accepted-head inspection
6. object 与 simulator validation 的 interop fixtures 与 negative tests

### Exit Criteria

1. 必要 object types 可以稳定地 parse 与 validate
2. canonical IDs 与 signatures 是决定性的
3. revision replay 可只靠 stored objects 通过
4. fixed profile 下的 accepted-head selection 是决定性的
5. 本地存储可以只靠 canonical objects 重建

### Current Status

Phase 1 exit criteria 现在已完全满足。`docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md` 中的 Ready-to-Build Gate 仍维持全绿（7/7），而 checklist 现在把这个 gate 保留为已关闭的历史块，并另外跟踪仍在进行中的 post-`M1` 后续工作。

已完成：

1. Shared object schema metadata
2. Shared object-envelope parsing
3. Object inspection 与 verification
4. Replay-based revision verification 与 `state_hash` 检查
5. Local object-store ingest、rebuild、persisted manifest indexing 与 query surfaces
6. Accepted-head inspection，包括 store-backed selector object loading
7. Internal validation 与 simulator harness CLI

8. malformed field-shape depth 与 semantic-edge strictness closure
9. Canonical JSON reuse 已在所有 wire-validation 路径确认完成

### 本 phase 的 milestones

#### M1: Core Object and Validation Base

重点：

1. shared object schema 与 parsing
2. canonical object validation rules
3. object inspection 与 verification tooling
4. interop fixtures 与 negative validation coverage

完成门槛：

1. 所有必要的 v0.1 object families 都能 parse 进 shared protocol layer
2. derived IDs 可以 deterministic 地重新计算
3. 必要 signature rules 可以被一致执行
4. CLI 与 tests 能稳定暴露 validation 与 verification surfaces，供内部 workflows 使用

当前判读：

Complete。shared parsing、更收敛的 canonical helper module、top-level core-version equality checks、保留路径信息的 nested parser field errors、更广的 parser / verify / CLI strictness-surface coverage、更完整的 inspect-surface parity、更强的 replay dependency verification 与 sibling declared-ID determinism、直接涵盖无效 sibling/parent dependency ID 与 signature 的 CLI smoke coverage、更清楚的 multi-hop ancestry failure context、isolate 过的 validate-peer fixtures、canonical reproducibility coverage、field-shape depth 与 semantic-edge closure、dual-role key closure，以及 canonical JSON reuse across wire-validation paths 现在都已存在。

当前 repo 已可见：

1. shared schema metadata
2. shared object-envelope parsing
3. shared canonical JSON、derived-ID recomputation 与 signed-payload helpers
4. object inspection 与 verification
5. protocol-level typed parsing for supported object families，包括 `document`、`block`、`patch`、`revision`、`view`、`snapshot`
6. shared JSON loading 中的 duplicate-key rejection 与 unsupported-value rejection
7. IDs、signed payloads 与 signatures 的 canonical round-trip 与 reproducibility coverage
8. internal validation 与 simulator harness coverage

主要剩余缺口：

`M1` 已通过，`M2` 也已完成既定范围。当前的工作见 `M3` 与 `M4`。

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

建议 build order：

1. 先在 `crates/mycel-core/src/protocol.rs` 完成所有必要 object families 的 shared protocol parsing coverage
2. 把 canonical object mechanics 移到 shared protocol-level helpers，而不是只留在 `crates/mycel-core/src/verify.rs`
3. 扩充 `crates/mycel-core/src/verify.rs`，让它对每个支持 object family 都消费这些 shared helpers
4. 在扩张 CLI surface 前，先加深 `mycel-core` tests，让 object-rule regressions 在 CLI 层以下就被抓到
5. 只有在 shared core 稳定后，才扩大 CLI 与 simulator-facing validation coverage

第一批 implementation batch：

在当前 repo 状态中已完成：

1. `document` 与 `block` logical-ID handling 的 typed parsing coverage，位于 `crates/mycel-core/src/protocol.rs`
2. `patch`、`revision`、`view`、`snapshot` derived-ID fields 的 typed parsing coverage，位于 `crates/mycel-core/src/protocol.rs`
3. 从 verification-only ownership 中抽出 shared protocol-level canonical JSON、derived-ID recomputation 与 signed-payload helpers
4. `crates/mycel-core/src/verify.rs` 已对所有支持 object families 消费 shared typed parsing 与 canonical helpers
5. `mycel-core` tests 已覆盖 malformed object type、missing signer fields、wrong derived-ID fields、duplicate keys、unsupported values，以及 malformed field-shape cases，然后才继续扩张 CLI behavior

这批的具体 completion check：

已完成：

1. `protocol.rs` 通过单一 shared parsing layer 理解所有当前支持的 object families。
2. `verify.rs` 不再持有 canonical object mechanics 的唯一实现。
3. `cargo test -p mycel-core` 直接覆盖 shared protocol helpers 与 object-family edge cases。
4. 现有的 `object inspect` 与 `object verify` CLI contract 仍可通过，不需要 CLI-only fallback logic。

#### M2: Replay, Storage, and Rebuild

重点：

1. replay-based revision verification
2. `state_hash` recomputation
3. local object-store indexing
4. store rebuild 与 recovery workflows
5. 初始的 object-authoring 与 storage-write path

完成门槛：

1. revisions 可从 stored objects deterministic 地 replay
2. replay 过程中会重新计算并验证 `state_hash`
3. indexes 可只靠 canonical objects 重建
4. 第一个 client 至少具备窄版 object creation 与 write path

当前判读：

在当前窄版范围内已关闭。replay-based verification、store rebuild、persisted indexes、可直接证明多文件 indexes 能在 index loss 后只靠 stored canonical objects 重建的 CLI smoke proof、窄版 store write path、初始的保守型 merge-authoring 工作流程、author 与 merge 工作流程中更广的 document-level index reuse、供 sync 使用的 persisted `doc_heads` index、能保留 ancestry context 的 render/store verification，以及 richer mixed content/metadata competing-branch classification 搭配对应 CLI smoke coverage，现在都已具备；此外，较完整 metadata multi-variant merge case 的 rebuild-after-index-loss proof 也已落地。

主要剩余缺口：

1. 当前没有会阻挡这个窄版 `M2` milestone 的缺口。后续若要扩大 merge-authoring 能力，可作为更晚的 follow-up，而不是继续算在 `M2` 收尾债务内。

Implementation anchors：

1. Crates:
   `crates/mycel-core`
   `apps/mycel-cli`
2. Key files:
   `crates/mycel-core/src/verify.rs`
   `crates/mycel-core/src/protocol.rs`
   `docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md`
   `fixtures/README.md`
3. Expected next code areas:
   replay 与 `state_hash` logic 很可能会先落在 `crates/mycel-core`
   storage-write 与 rebuild entry points 很可能需要新 files 或 modules，而不是更多 CLI-only glue
4. Useful commands:
   `cargo test -p mycel-core`
   `cargo run -p mycel-cli -- validate fixtures/object-sets/minimal-valid/fixture.json --json`

建议 build order：

1. 先在 `crates/mycel-core` 落 replay primitives，再创建任何新的 storage-writing CLI flow
2. 将 deterministic `state_hash` recomputation 创建在 replay 之上，而不是做成分离的孤立 utility
3. 等 replay output 稳定后，再定义 minimal local store 与 rebuild model
4. 只有在 replay 与 rebuild semantics 固定后，才加入窄版 object builder 与 storage-write path
5. 最后才暴露 CLI 或 API entry points，让它们创建在 shared replay 与 storage logic 之上，而不是发明平行行为

## Phase 2: Reader-Plus-Governance

目标：在 deterministic accepted-head behavior 与 governance-aware reading state 基础上，加入可用的 reader-oriented client layer。

### Deliverables

1. 作为 governance signal input 的 verified View ingestion
2. fixed reader profiles 的稳定 accepted-head selection
3. 从 replayed revision state 进行 reader-first text rendering
4. reader workflows 与 governance publication workflows 的清楚分离
5. 可 inspect accepted heads、views 与 governance decision detail 的 CLI/API 支持

### Exit Criteria

1. 固定 reader profile 在重复执行下能产生稳定 accepted heads
2. governance inputs 与 discretionary local policy 清楚分离
3. reader 可以从 stored objects reconstruct 并 inspect accepted text state
4. decision summaries 与 typed arrays 已稳定到足以供 tooling 与 tests 使用

### Current Status

部分完成。读者可以查看版本选择，也可以重播并呈现文字。两个操作的验证范围不同，详见[桥名案例](../reviews/2026-12-28/code-review.md)。

### 本阶段的里程碑

#### M3: Reader and Governance Surface

完成条件

1. 固定阅读设置与输入后，可重复选出相同的版本。
2. 治理数据与本机自行决定的政策分开保存及使用。
3. 读者可从已存储的对象重建及查看接受的文字。
4. 命令列或 API 可稳定供内部重复使用。

已在进行中或部分完成：

1. Accepted-head inspection
2. 以 typed arrays 呈现的 structured decision detail
3. accepted-head inspection 的 store-backed selector object loading
4. 可从 persisted store state 或 explicit bundle objects 产生 accepted-head render output
5. 为 accepted-head inspection 与 render workflows 提供具名 fixed-profile selection，并补上更清楚的可用 profile 摘要与对称的 profile 错误回馈
6. 在具名 profile 与 store-backed 路径中，提供具备 editor-admission 感知的 accepted-head inspect/render behavior
7. 为 `head inspect` / `head render` 提供独立的 `human` 与 `debug` 文字输出模式，让高阶决策摘要与 debug trace 细节分层呈现
8. 提供独立于 reader-facing `head` commands 的 `view inspect` / `view list` / `view publish` governance workflows，并具备 listing filter、sort、time window、grouped summary 与 projection modes
9. persisted governance reverse indexes，支持依 maintainer、profile 与 document 反查 view
10. 通过 `view inspect` 与 `view list` 呈现的 persisted governance relationship summaries
11. 通过 `view current` 呈现的 per-document current-governance summaries
12. 通过 `view inspect` 与 `view current` 呈现、且不需重新读取 stored View bodies 的去重 persisted governance policy catalog
13. 具备 JSON output 与 automation-friendly fail-on-diff behavior 的 deterministic point-to-point `view diff`
14. simulator 与 validation workflows，涵盖 peer、topology、test 与 report 范围
15. head inspection 中的 bounded viewer score channels，包括 typed signal summaries、anti-Sybil gating、challenge review/freeze pressure，以及 fixture-backed coverage
16. `head profile list --summary-only` 会保留设置档数量、有序 ID 与重用提示，省略逐笔细节。
17. 重建时会依设置档、文件或两者的组合保存历史索引。排序先看时间戳，再看 View ID。旧版清单可在内存中产生索引，并提示重建。
18. `view history` 先依范围筛选，时间上下限均包含在内，再比对相邻的 View。`--fail-on-change` 检查维护者、政策或文件对应的变动，`--fail-on-policy-change` 只检查政策识别码。单纯的时间差不会触发任一检查。
19. 应用读者限制后，选版记录已能指出同分时由哪个字段决胜。 [#212](https://github.com/MycelLayer/Mycel/pull/212)

主要剩余工作

1. 区分查看时的对象验证与呈现时的状态重播。
2. 以具体查询、发布或阅读需求决定后续工具和持久化工作。
3. 读者、编辑维护者及 View 维护者的三方制衡仍是设计草案。计分公式、升级门槛和防女巫攻击政策仍待确认。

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

目标：从 local verification 与 governed reading，扩展到 interoperable replication、更丰富的 profiles，以及选择性的 app-layer support。

### Deliverables

1. Canonical wire envelope implementation
2. `HELLO`、`MANIFEST`、`HEADS`、`WANT`、`OBJECT`、`BYE`、`ERROR`
3. 对支持 profiles 提供 capability-gated 的 `SNAPSHOT_OFFER` 与 `VIEW_ANNOUNCE` 支持
4. Peers 之间的 end-to-end sync workflow
5. 面向 local authoring tools 的 merge-generation profile support
6. 创建在稳定 protocol core 之上的选择性 app-layer profiles

### Exit Criteria

1. peers 之间的 minimal sync 可端到端成功
2. 收到的 objects 会先验证，再进行 indexing 与 exposure
3. merge generation 能产生可 replay 的 patch operations
4. 除非理由明确，profile-specific extensions 应维持在 protocol core 之外

### Current Status

部分完成。已在本机验证仓库之间的同步与跨程序传输。公开网络部署及应用层执行环境仍待后续。

已在进行中或部分完成：

1. Simulator topology 与 report scaffolding
2. 用于 report inspection、listing、stats 与 diffing 的 CLI workflows
3. 可为窄版 resolved-state merges 产出可 replay patch operations 的保守型 local merge-authoring workflow
4. `mycel-core` 的 wire-envelope parsing、payload validation、RFC 3339 timestamp checks、signature verification、sender identity checks，以及 minimal message set 的 inbound session sequencing
5. 验证后写入、首次与增量同步、选用的快照与 View 消息、本机跨程序传输、重复同步零新增写入及指定文件同步
6. `HEADS replace=true` 只替换列出的文件。未列出文件的待取根对象与共用相依对象仍然有效，只属于已撤回根对象的数据会失效。

仍缺少或未完成：

1. 验证两种选用消息分别需要对应的能力，包含仅宣告另一种能力的情境。
2. 验证一次同步可从深度 1 追到 3。
3. App-layer runtime support

### 本 phase 的 milestones

#### M4: Wire Sync and Peer Interop

重点：

1. canonical wire envelope
2. minimal message set
3. peers 间的 end-to-end sync
4. 在 indexing 前先做 verified object ingestion

完成门槛：

1. `HELLO`、`MANIFEST`、`HEADS`、`WANT`、`OBJECT`、`BYE`、`ERROR` 可端到端运作
2. peers 可以完成 minimal 的 first-time 与 incremental sync flow
3. fetched objects 在 storage 与 exposure 前先完成验证
4. interop fixtures 与 simulator coverage 包含 sync success 与 negative sync cases

当前判读：

部分完成。[测试矩阵](../../sim/tests/test-matrix.md) 涵盖同步成功、拒绝错误消息与警告等情境。

1. 多节点首次同步、以 `HEADS` 增量更新与 `WANT` 补取遗漏对象。
2. `SNAPSHOT_OFFER` 与 `VIEW_ANNOUNCE` 的能力检查及公告内容与实际对象的一致性。
3. 拒绝过期、未请求或来源错误的对象，处理 `ERROR`、`BYE` 后的消息与缺少 `BYE` 的警告。
4. 局部替换 `HEADS` 后，保留未列出文件的待取根对象及间接相依对象，包括仍由其他文件使用的共用相依对象。
5. 本机跨程序传输可用 `mycel sync stream --store <peer-store> --signing-key <file> --node-id <id> | mycel sync pull - --into <reader-store>` 验证。

[增量测试数据](../../fixtures/object-sets/depth-3-catchup/fixture.json) 的读者已有初始修订与一次后续修订，只需再取得一笔，验证的是**深度 2 到 3**。[#23](https://github.com/MycelLayer/Mycel/issues/23) 仍需从初始修订开始，一次取回两笔修订。[#24](https://github.com/MycelLayer/Mycel/issues/24) 跟踪两种能力交叉宣告的测试。[模拟器审查](../reviews/2026-12-28/code-review.md) 也指出，叶节点集合相同并不足以证明读者选取及呈现相同文字。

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

重点：

1. 在 protocol core 之上的保守 profile growth
2. 只有在 first client 稳定之后才加入 selective app-layer support
3. 在 protocol 已支持的前提下，加入 authoring 与 merge-generation workflows

完成门槛：

1. app-layer additions 创建在稳定 core protocol behavior 之上
2. merge generation 能产出可 replay 的 patch operations
3. 除非理由明确，profile-specific logic 应维持在 protocol core 之外

当前判读：

大多刻意延后。

Implementation anchors：

1. Design 与 spec files:
   `docs/design-notes/`
   `docs/profiles/PROFILE.fund-auto-disbursement-v0.1.en.md`
   `docs/profiles/PROFILE.mycel-over-tor-v0.1.en.md`
   `docs/project/PROJECT-INTENT.md`
2. 这个 milestone 的关键规则：
   成熟功能应先成为 profiles 或 schemas，再变成 protocol-core work

## Cross-Cutting Priorities

以下优先事项适用于所有 phases：

1. 刻意维持第一个 client 的窄版范围
2. 优先用 profiles 与 schemas，而不是频繁扩大 protocol-core
3. 只要 tests 依赖，就维持 machine-readable CLI output 的稳定
4. 每当引入新 protocol rule 或 CLI contract，都补上 regression coverage
5. 维持 protocol state、governance state、与 local discretionary policy 的分离

## Immediate Priorities

近期最高价值的工作是：

1. `M3` 要区分对象验证与状态重播。持久化、发布及阅读工具以具体需求为准，三方治理仍属草案。
2. `M4` 要验证两笔修订的追赶同步及选用能力的独立性。
3. 每当剩余的规则或 follow-up slice 落地，就持续补强 interop fixtures 与 negative tests
4. 在后续工作持续落地时，维持当前已关闭的 `M2` proof surface 不被回归破坏

## 什么会让一个 Milestone 前进

通常只有在以下条件都成立时，milestone 才应前进：

1. core behavior 已存在于 `mycel-core` 或其他 shared implementation layer，而不只是 CLI glue
2. CLI 或 simulator surface 已以足够稳定的形式暴露该行为，可供内部使用
3. fixtures 或 negative tests 已覆盖这条新 rule 或 behavior
4. 这个变更是在缩窄 first-client path，而不是过早扩大 protocol scope

## 当前还不是目标的东西

当前 roadmap 不把以下项目视为近期目标：

1. rich editor UX
2. production network deployment
3. generalized app runtime
4. broad plugin systems
5. 由推测性 design notes 驱动的快速 protocol-core 扩张
