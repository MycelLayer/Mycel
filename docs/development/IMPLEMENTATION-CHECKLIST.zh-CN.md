# Mycel v0.1 实现检查清单

2027-01-02 更新。`M1` 已通过，`M2` 已完成既定范围。第 15、16 节跟踪 `M3` 和 `M4` 的待办工作。

[Reader 路线图](../reader/READER-ROADMAP.zh-CN.md) · [R1 验收](../../apps/reader/README.md#r1-acceptance)

Reader R1（alpha.1）已通过验收。 [R2](../reader/R2-ACCEPTANCE.en.md) · 12 组比较链接在全新浏览器会话中都能重现差异和设置。R2 已验收，屏幕阅读器的实际朗读留待 R6.5 验证。

R3 · 历史数据处理函数及固定版本的历史资源解码器已合并；Rust 可解析有记录及不可用的父版本关系，不推测传承。时间轴、关系图、父子版本控件及浏览器比较验收仍待完成。 [#312](https://github.com/MycelLayer/Mycel/pull/312) · [#325](https://github.com/MycelLayer/Mycel/pull/325) · [#223](https://github.com/MycelLayer/Mycel/issues/223) · [#283](https://github.com/MycelLayer/Mycel/issues/283) · [#284](https://github.com/MycelLayer/Mycel/issues/284) · [#287](https://github.com/MycelLayer/Mycel/issues/287)

R4 · 引文处理函数可将选文绑定固定版本、生成引用并建立证据索引；浏览器 UTF-16 偏移量可转为精确的 Unicode 标量范围。Rust 与网页共用 12 组合成引文及验证状态案例。界面接入、复制引用、实际重播到引文的证据及离线数据包验证仍待完成。 [#319](https://github.com/MycelLayer/Mycel/pull/319) · [#320](https://github.com/MycelLayer/Mycel/issues/320) · [#324](https://github.com/MycelLayer/Mycel/issues/324) · [#103](https://github.com/MycelLayer/Mycel/issues/103)

并行 Reader 工作 · 可扩展的英语／台湾繁体中文语言注册表及可移植的语言切换标签已合并；其余消息资源迁移及其他语言测试仍待完成。 [#298](https://github.com/MycelLayer/Mycel/issues/298) · [#308](https://github.com/MycelLayer/Mycel/issues/308) · [#300](https://github.com/MycelLayer/Mycel/issues/300)–[#306](https://github.com/MycelLayer/Mycel/issues/306)。[Reader SDK](../reader/READER-SDK.en.md) 仍是逐步分离逻辑，并非原生版本发布。

这份清单把 v0.1 规格转成偏实现导向的建置计划，目标是一个最小但可互通的客户端。

它现在分成两个角色：

- Part A 保留已关闭的 `M1` minimal-client gate 与其完成 proof points
- Part B 记录 `M2` 已完成的范围，并跟踪 `M3` 和 `M4`。

## 0. 建置目标

先锁定受限版 v0.1 客户端：

- 一个本地对象存储
- 一个固定的 network hash algorithm
- 只支持 canonical JSON
- 支持 `patch` / `revision` / `view` / `snapshot`
- 实现 `HELLO`、`MANIFEST`、`HEADS`、`WANT`、`OBJECT`、`BYE`、`ERROR`
- 若宣告对应 capability，才实现 `SNAPSHOT_OFFER` 与 `VIEW_ANNOUNCE`
- 以 replay 为基础的 revision 验证
- 决定性且 profile-locked 的 head selection
- 保守版 merge generation profile

可延后：

- 丰富的 editor UX
- 高级 policy UI
- 自动 key discovery
- 非 JSON 编码
- 自订 merge plugin

## Part A. 已关闭的 `M1` Minimal-Client Gate

以下章节保留为已关闭 minimal-client gate 的历史记录。

## 1. Repo 与建置设置

- [x] 选定一个实现语言与 package layout。
- [x] 为 network profile 固定一个 canonical hash algorithm。
- [x] 为 client profile 固定一组 signature algorithms。
- [x] 完成 shared canonical JSON 工具，让它可被 hash、signature、剩余 wire-validation 路径，以及未来 wire code 共用。
- [x] 加入 protocol examples 与 regression tests 的 fixture 加载机制。

## 2. 对象型别与 ID

- [x] 实现 `document` 解析，并把 `doc_id` 视为 logical ID。
- [x] 实现 `block` 解析，并把 `block_id` 视为 logical ID。
- [x] 实现带导出 `patch_id` 的 `patch` 解析。
- [x] 实现带导出 `revision_id` 的 `revision` 解析。
- [x] 实现带导出 `view_id` 的 `view` 解析。
- [x] 实现带导出 `snapshot_id` 的 `snapshot` 解析。
- [x] 拒绝任何内嵌导出 ID 与重算 canonical ID 不一致的内容定址对象。
- [x] 在 shared parsing 与 verification 中，拒绝 typed object 的未知顶层字段与非法必要字段型别。
- [x] 在最近 strictness-surface 扩张、replay-dependency CLI smoke 扩张，以及 ancestry-context proof 扩张后，完成剩余 malformed field-shape depth、semantic edge case 与角色建模的收尾。
- [x] 将 editor-maintainer 与 view-maintainer 的角色指派分开建模，并涵盖 mixed-role 与 shared-key case。

## 3. Canonical Serialization 与 Hashing

- [x] 把所有协议对象 canonicalize 成 UTF-8 JSON，且不含多余空白。
- [x] 强制 object key 以字典序排序。
- [x] 完整保留 array 顺序。
- [x] 拒绝 duplicate keys。
- [x] 拒绝 `null`、浮点数等不支持的值型别。
- [x] 重算 object ID 时省略导出 ID 字段与 `signature`。
- [x] 完成让剩余 wire-validation 路径与未来 wire envelope signature 重用同一套 canonicalization 规则。

## 4. Signature 验证

- [x] 实现 object signature matrix。
- [x] 禁止 `document` 与 `block` 带 signature。
- [x] 要求 `patch`、`revision`、`view`、`snapshot` 必须带 signature。
- [x] 只有在 canonical ID 检查通过后才验签。
- [x] 对所有 v0.1 wire message type 实现 envelope signature 验证。
- [x] 拒绝任何未通过 profile 必要签名检查的对象或消息。

## 5. Patch 与 Revision Engine

- [x] 实现 v0.1 patch operations：
- [x] `insert_block`
- [x] `insert_block_after`
- [x] `delete_block`
- [x] `replace_block`
- [x] `move_block`
- [x] `annotate_block`
- [x] `set_metadata`
- [x] 强制非 genesis patch 的 `base_revision` 等于 execution-base revision。
- [x] 支持 genesis sentinel `rev:genesis-null`。
- [x] 依阵列顺序应用 revision 的 `patches`。
- [x] 把 `parents[0]` 视为唯一 execution base state。
- [x] 把 `parents[1..]` 视为 ancestry-only，除非内容被显式 patch operation 物化。
- [x] 对每个接收的 revision 重算并验证 `state_hash`。
- [x] 让 revision 发布权与 accepted-head governance weight 维持分离。

## 6. 本地状态与存储

- [x] 以 canonical `object_id` 存储所有接收的对象。
- [x] 维护 `doc_id -> revisions` 索引。
- [x] 维护 `revision_id -> parents` 索引。
- [x] 维护 `author -> patches` 索引。
- [x] 维护 `view_id -> governance signal contents` 索引。
- [x] 维护 `profile_id -> selected document heads` 索引。
- [x] 把本地 transport 与 safety policy 与可复制的协定对象分开保存。
- [x] 不让自由裁量的本地 policy 进入 active accepted-head 路径。
- [x] 支持只靠 object store 就能重建 indexes。

## 7. Wire Protocol

- [x] 实现 canonical wire envelope。
- [x] 验证 `type`、`version`、`msg_id`、`timestamp`、`from`、`payload`、`sig`。
- [x] 对 wire messages 强制 RFC 3339 时间格式。
- [x] 实现 `HELLO`。
- [x] 实现 `MANIFEST`。
- [x] 实现 `HEADS`。
- [x] 实现 `WANT`。
- [x] 实现 `OBJECT`。
- [x] 实现 `BYE`。
- [x] 实现 `ERROR`。
- [x] 只有在宣告 `snapshot-sync` 时才实现 `SNAPSHOT_OFFER`。
- [x] 只有在宣告 `view-sync` 时才实现 `VIEW_ANNOUNCE`。
- [x] 对每个 `OBJECT` 重算 `hash(body)`。
- [x] 依 `object_type` 与 `hash` 重建预期的 `object_id`。
- [x] 拒绝任何内嵌导出 ID 与 envelope `object_id` 不一致的 `OBJECT`。

## 8. 同步流程

- [x] 支持 peers 之间的首次同步：`HELLO` -> `MANIFEST` / `HEADS` -> `WANT` -> `OBJECT`。
- [x] 支持 peers 之间从更新后 `HEADS` 进行增量同步。
- [x] 只以 canonical object ID 抓取缺失对象。
- [x] 先验证对象，再创建索引或提供给 reader。
- [x] 若对方宣告 snapshot，可支持 snapshot-assisted catch-up。
- [x] 若启用 `view-sync`，可支持抓取已公告的 views。
- [x] 将抓回的 View objects 视为 governance signals，而不是使用者偏好状态。

## 9. Views 与 Head Selection

- [x] 把已验证的 `view` 对象当成 governance signals 保存，并与本地 transport/safety policy state 分开。
- [x] 依 `profile_id`、`doc_id`、`effective_selection_time` 分组 selector inputs。
- [x] 将 `profile_id` 解析为 active reader profile 的固定 `policy_hash`。
- [x] 精准实现 eligible heads 判定。
- [x] 只使用 `policy_hash` 相同且已验证的 View 对象作为 view-maintainer signals。
- [x] 精准实现 selector epoch 计算。
- [x] 实现规范中的 `selector_score`。
- [x] 实现规范中的 tie-break 顺序。
- [x] 输出或保存最小 decision trace schema。
- [x] 不提供会改变 active accepted head 的自由裁量本地 policy controls。
- [x] 若支持多个固定 profiles，必须明确列举并在接口上清楚呈现，而不是允许 ad hoc local profiles。
- [x] 确保仅有 editor-maintainer 身份不会自动取得 selector weight。
- [x] 若 viewer signals 可影响 `selector_score`，必须把它们建模为 bounded、typed 的 score channels，并采用受 cap 限制的 viewer bonus / penalty paths，而不是 raw popularity counts。
- [x] 若 viewer signals 可影响 `selector_score`，必须定义具 evidence 与 expiry semantics 的 `approval`、`objection`、`challenge` typed signals。
- [x] 若 viewer signals 可影响 `selector_score`，必须以明确的 anti-Sybil、admission 或 reputation 规则来限制 eligibility 与 effective signal weight。
- [x] 若 viewer signals 可影响 `selector_score`，必须以稳定 typed arrays 与 traces 呈现 viewer contribution，避免把 maintainer governance 压扁成 raw public preference。
- [x] 若支持 dual-role keys，必须分别验证 editor-maintainer 与 view-maintainer 准入。

## 10. Merge Generation

- [x] 保持 revision 验证为 replay-based；不要要求接收端重跑 merge generation。
- [x] 为本地作者工具实现保守版 merge generation profile。
- [x] 区分 `Auto-merged`、`Multi-variant`、`Manual-curation-required`。
- [x] 把 merge 结果物化成一般 patch operations。
- [x] 拒绝用隐藏 merge metadata 取代显式状态变更。

## 11. CLI 或 API 接口

- [x] 提供本地 init command 或 API。
- [x] 提供 object verification 工具。
- [x] 提供 document creation 与 patch authoring 入口。
- [x] 提供 revision commit 入口。
- [x] 提供 sync pull 入口。
- [x] 提供 view inspection 或 head inspection 入口。
- [x] 提供可从 stored objects 或明确 object bundles 进行 accepted-head render 的入口。
- [x] 把 reader-facing accepted-head inspection 与 curator-facing View publication workflow 分开。
- [x] 为 accepted-head inspection/render 提供独立的 `human` 与 `debug` 文字输出模式，同时把 JSON 与 typed arrays 保持为机器可依赖的稳定细节接口。
- [x] 让 head inspection 的 `decision_trace` 只保留高阶摘要层。
- [x] 把 maintainer、weight、violation 的机器可消费细节放在 `effective_weights[]`、`maintainer_support[]`、`critical_violations[]` 这类 typed arrays，而不是塞进 `decision_trace`。
- [x] 把 `decision_trace` 视为给人读的解释输出；把 typed arrays 视为给工具与测试依赖的稳定细节接口。
- [x] 把 editor-maintainer revision publication 与 view-maintainer governance publication workflow 分开。
- [x] 提供 store-rebuild 或 reindex 入口，以利复原。

## 12. Interop Test 最低门槛

- [x] 加载所有规范性 example objects，并确认可解析。
- [x] 对 example `patch`、`revision`、`view`、`snapshot` 重算 derived IDs。
- [x] 至少对一个 single-parent revision 与一个 merge revision 重算 `state_hash`。
- [x] 验证 example wire envelopes 与 `OBJECT` 验证行为。
- [x] 加入 hash mismatch、signature mismatch、invalid parent ordering 的 negative tests。
- [x] 加入 canonical serialization 的 round-trip test。
- [x] 加入只靠存储对象重建 document state 的 replay test。

## 13. 可开始建 client 的门槛

当以下条件都成立时，可把客户端视为 ready for first interoperable build：

- [x] 所有必要 object types 都能解析并验证
- [x] canonical IDs 与 signatures 可重现
- [x] revision replay 与 `state_hash` 验证通过
- [x] 最小 wire sync 可端到端跑通
- [x] 决定性 head selection 产出稳定结果
- [x] merge generation 能产生有效且可 replay 的 patch operations
- [x] 本地 store 可只靠 canonical objects 完整重建

## Part B. Post-`M1` Follow-Up Checklist

这一节是当前仍在进行中的实现检查清单，用来跟踪 post-`M1` lane 的未完成事项。

## 14. `M2` Replay、Storage 与 Rebuild Follow-Up

- [x] 扩大 persisted store indexes 在 reader 与 recovery workflows 中的重用，避免 accepted-head 与 render paths 过度依赖临时 CLI glue。
- [x] 补上比当前直接 proof points 更强的 replay 与 store-rebuild fixtures，涵盖更真实的 multi-document 与 recovery-oriented 情境。
- [x] 把更多 authoring 与 replay helper ownership 收敛到 `mycel-core`，避免 storage-write 与 replay 行为过度偏 CLI 驱动。
- [x] 在 richer mixed content/metadata competing-branch classification 已落地后，收掉剩余的 replay/store fixture 与 reporting/doc alignment follow-up。
- [x] 明确定义并验证在 minimal-client gate 之后仍未完成的 narrow object-authoring 与 storage-write path。

## 15. `M3` Reader 与 Governance Follow-Up

- [x] 分别验证编辑维护者与 View 维护者的角色指派及准入规则。
- [x] 按时间戳及 View ID 排序，存储依设置档、文件或两者组合查询的历史索引。支持旧版清单并拒绝无效参照。[#27](https://github.com/MycelLayer/Mycel/issues/27)
- [x] 用 `view history` 查询含首尾的时间区间，筛选后用 `--fail-on-change` 和 `--fail-on-policy-change` 比对相邻记录。[#43](https://github.com/MycelLayer/Mycel/issues/43)
- [x] `head profile list --summary-only` 保留有序 ID、数量及重用提示，覆盖文字、JSON 与说明输出。[#44](https://github.com/MycelLayer/Mycel/issues/44)
- [x] 应用读者限制后，说明决定入选版本的比较条件，涵盖正分同分的情况。[#77](https://github.com/MycelLayer/Mycel/issues/77) · [#212](https://github.com/MycelLayer/Mycel/pull/212)
- [ ] 在阅读器输出中区分修订对象检查与成功的状态重播。[#78](https://github.com/MycelLayer/Mycel/issues/78)

## 16. `M4` Wire Sync 与 Peer Interop Follow-Up

- [x] 验证节点仓库之间与本机跨程序的首次及增量同步。
- [x] 验证重复同步时不会新增写入，选择性同步只保留指定的文件。
- [x] 从深度 2 追到 3，仅补取一笔修订及对应补丁。[测试数据](../../fixtures/object-sets/depth-3-catchup/fixture.json) 已包含初始修订与一次后续修订。
- [x] 验证传送者、消息顺序、快照与 View 公告内容、可达性、过期及未请求对象、`ERROR` 处理，以及缺少 `BYE` 或结束后又收到消息的情况。
- [x] 局部替换 `HEADS replace=true` 时，保留未受影响文件仍可到达的待取根对象及相依对象，拒绝只属于已撤回根对象的数据。
- [ ] 从初始修订开始，单次同步取回深度 3 节点上的两笔后续修订及对应补丁，并核对实际传输的对象。[#23](https://github.com/MycelLayer/Mycel/issues/23)
- [ ] 交叉测试两种选用能力。只宣告 `snapshot-sync` 时须拒绝 `VIEW_ANNOUNCE`，只宣告 `view-sync` 时须拒绝 `SNAPSHOT_OFFER`。[#24](https://github.com/MycelLayer/Mycel/issues/24)
- [x] 模拟器只把实际观察到的结果列为符合预期。必要断言若未执行，测试就不可通过。[#76](https://github.com/MycelLayer/Mycel/issues/76)

## 17. Cross-Surface Closure Rules

- [x] 本次已同步三种语言路线图、实现清单、[进度摘要](../PROGRESS.md)及三种语言公开进度页。
- [x] 已结束完成的任务，并为每个可执行的后续议题列出验收条件。状态改变时再次进行[规划同步](../PLANNING-SYNC-PLAN.md)。
