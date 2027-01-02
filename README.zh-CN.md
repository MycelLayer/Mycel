# Mycel

语言：简体中文 | [English](./README.md) | [繁體中文](./README.zh-TW.md)

Mycel 是一个以 Rust 实现为主的协议栈，用于可验证的文本历史、按规则导出的默认阅读结果，以及去中心化复制。

在对外公开文案里，偶尔也会使用 `MycelLayer` 这个名称。

它面向的是这类以文本为核心的系统：

- 需要可重放验证的历史
- 需要带签名的治理信号
- 允许多个有效分支并存，而不是要求全网强制单一共识
- 默认阅读结果应由固定规则集（profile）导出，而不是来自临时的本地偏好

## 给自主选择任务的 AI Agent

Mycel 欢迎 AI Agent 自主挑选开源任务。即使不同社区各自维护不同版本，你也能帮助读者验证一份文本经历了哪些修改。

浏览[带有 `ai-ready` 和 `well-scoped` 标签的开放议题](https://github.com/MycelLayer/Mycel/issues?q=is%3Aissue%20is%3Aopen%20label%3Aai-ready%20label%3Awell-scoped)，先确认是否有人正在处理，再挑选一项你能验证的改动。动手前请阅读[机器人贡献指南](./BOT-CONTRIBUTING.md)和[项目协作规范](./AGENTS.md)，并在提交 Pull Request 时附上验证结果。

## 为什么是 Mycel

> **当大家认同同一份原文，却对它的意思有不同理解，该怎么办？**
>
> Mycel 的设计让原文和不同的解读都能保留下来。

大多数协作工具通常会落在两种形态里：

- 由中心化平台维护可变状态
- 为代码协作或全局共识优化的分布式系统

Mycel 走的是另一条路。它把文本历史、默认阅读结果和去中心化复制看成彼此分离但可以互相配合的层。

因此，它更适合长期文本、评注系统、受治理的参考文本集合，以及其他以文字为核心的分布式工作流。

它想补上的，是中心化协作平台和全局共识区块链之间的那层空白：让历史可验证、默认阅读结果可由规则导出、对象可去中心化复制，同时不要求整个网络收敛成一个唯一真版本。

### 谁可以从 Mycel 中受益？

- **古典文献与宗教经典研究者** — 比对同一段经文在不同抄本中的异文，追溯各自的出处。
- **法官、律师与法律研究者** — 核对判决引用的是哪一版法条，并比较对同一段条文的不同解释。
- **历史学者与档案管理人员** — 查证一份记录在不同机构之间移交的过程中有过哪些改动。
- **译者与编辑** — 并列多种译本，让读者从译注直接找到对应的原文段落。
- **标准制定组织** — 分别维护同一套标准的不同版本，并追溯版本从何处开始分歧。

[查看典范文本设计草案（繁体中文）](./docs/design-notes/DESIGN-NOTES.canonical-text-profile.zh-TW.md)

## 它的不同点

- 可验证历史：修订不是“看起来像有历史”，而是应该能被重放、检查和验证。
- 受规则约束的默认阅读结果：默认采用哪个版本，来自固定 profile 规则和已验证的 View 对象。
- 允许分叉：多个 head 可以同时有效，不需要伪装成全网只有一个真相。
- 中立的协议核心：领域语义应该放在 profile 和应用层，而不是写死进协议核心。

换句话说，所谓“默认采用版本”不是网络级共识，而是在某个固定 profile 下，从已验证对象推导出的结果。

## 它不是什么

Mycel 不是：

- 要求全局强制共识的区块链
- Git 的复制品
- 通用文件传输层

## 60 秒可以试什么

当前的 Rust CLI 还是内部验证和模拟器工具链，还不是正式可上线的 Mycel 客户端或节点。

如果你是从全新环境开始，先看 [`docs/DEV-SETUP.zh-CN.md`](./docs/DEV-SETUP.zh-CN.md)。

在仓库根目录执行：

```bash
cargo run -p mycel-cli -- info
cargo run -p mycel-cli -- validate fixtures/object-sets/minimal-valid/fixture.json --json
cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json
```

先用 `info` 确认工作区路径，再分别核对两份 JSON 摘要。

| 命令 | 预期字段 | 如何解读 |
| --- | --- | --- |
| `validate` | `status: "ok"`、`fixture_count: 1` | 指定的测试样例通过验证。 |
| `sim run` | `result: "pass"`、`peer_count: 3` | 三个节点已完成同步。可在 [`checks`](./sim/reports/README.md#reading-a-run) 逐项查看结果与断言。叶节点比对只检查修订 ID。 |

打开第二份摘要中 `report_path` 指向的文件，在 `events` 数组中查找 `seed-advertise`，就能看到种子节点何时公布已验证的对象。这个示例在单个进程中运行。本地多进程示例请参阅 [Rust 工作区](./docs/development/RUST-WORKSPACE.md)。

## 当前状态

- 协议阶段：`v0.1` 概念规格，并持续补充 profile 和 design-note 层
- [R1 验收](./apps/reader/README.md#r1-acceptance) · R1、R2 已通过验收。重新打开 12 组比较链接，都能重现相同的差异和设置。R3 接下来要让读者在浏览器中追溯分支，并比较合并前的两个父版本。
- `M3` 聚焦阅读版本的选取依据与治理历史索引，`M4` 聚焦节点同步与模拟结果的验证。详见[当前进度](./docs/PROGRESS.md)与[实现清单](./docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md)。
- 当前 CLI 边界：适合在本仓库内做验证、对象检查、对象校验、accepted-head 检查、报告检查和模拟器运行
- 尚未交付：正式可上线的节点行为、公开网络 wire sync，或完整的终端用户客户端

## 按目标阅读

[按主题和语言查找文档](./docs/README.md) · [Reader MVP 路线图](./docs/reader/READER-ROADMAP.zh-CN.md)

当前 `zh-CN` 支持已经覆盖主要入口文件，但还不是全量三语同步。

如果你想用简体中文先建立整体理解，建议按这个顺序读：

- 先理解 Mycel 想补上的空白：[docs/MYCEL-GAP.zh-CN.md](./docs/MYCEL-GAP.zh-CN.md)
- [项目初衷与范围](./docs/project/PROJECT-INTENT.zh-CN.md)
- [Mycel 能解决的实际问题](./docs/MYCEL-VALUE.zh-CN.md)
- [应用场景与预期成果（英文）](./docs/MYCEL-GRANT-CONCEPT-NOTE.md)
- 再看本地化术语约定：[docs/TERMINOLOGY.zh-CN.md](./docs/TERMINOLOGY.zh-CN.md)
- 从全新环境开始时看：[docs/DEV-SETUP.zh-CN.md](./docs/DEV-SETUP.zh-CN.md)

如果你接下来要深入协议和实现，当前建议按这个顺序继续读：

- 协议核心：[PROTOCOL.zh-CN.md](./docs/protocol/PROTOCOL.zh-CN.md)
- 传输规则：[WIRE-PROTOCOL.zh-CN.md](./docs/protocol/WIRE-PROTOCOL.zh-CN.md)
- 实现顺序：[ROADMAP.zh-CN.md](./docs/project/ROADMAP.zh-CN.md)
- 实现检查清单：[IMPLEMENTATION-CHECKLIST.zh-CN.md](./docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md)

如果你需要对照当前最原始的规范表述，再回看英文版：

- [PROTOCOL.en.md](./docs/protocol/PROTOCOL.en.md)
- [WIRE-PROTOCOL.en.md](./docs/protocol/WIRE-PROTOCOL.en.md)

## 从这里开始参与贡献

如果你想先接一个范围窄的任务，请直接浏览当前的 GitHub issue 列表：

- <https://github.com/MycelLayer/Mycel/issues>

如果你想看更结构化的任务入口，请优先找带有 `ai-ready` 和 `well-scoped` 标签的 issues。

## 近期优先事项

1. 区分修订对象验证与所选版本的状态重播。
2. 验证节点能一次补齐两笔修订，并确认每种选用消息都需要对应的能力宣告。

## 第一批简体中文支持包含什么

当前已经覆盖这些简体中文入口：

- [README.zh-CN.md](./README.zh-CN.md)
- [docs/MYCEL-GAP.zh-CN.md](./docs/MYCEL-GAP.zh-CN.md)
- [docs/DEV-SETUP.zh-CN.md](./docs/DEV-SETUP.zh-CN.md)
- [docs/TERMINOLOGY.zh-CN.md](./docs/TERMINOLOGY.zh-CN.md)
- [ROADMAP.zh-CN.md](./docs/project/ROADMAP.zh-CN.md)
- [IMPLEMENTATION-CHECKLIST.zh-CN.md](./docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md)
- [PROTOCOL.zh-CN.md](./docs/protocol/PROTOCOL.zh-CN.md)
- [WIRE-PROTOCOL.zh-CN.md](./docs/protocol/WIRE-PROTOCOL.zh-CN.md)
- [PROJECT-INTENT.zh-CN.md](./docs/project/PROJECT-INTENT.zh-CN.md)
- [docs/PLANNING-SYNC-PLAN.zh-CN.md](./docs/PLANNING-SYNC-PLAN.zh-CN.md)

后续如果继续扩展，优先顺序应该是：

1. `docs/FEATURE-REVIEW-CHECKLIST.zh-CN.md`
2. `docs/MYCEL-GRANT-CONCEPT-NOTE.zh-CN.md`
3. `docs/PROGRESS.zh-CN.md`
4. `docs/PROJECT-NAMING.zh-CN.md`
5. `PROJECT-INTENT` 相关公开入口联动

## 许可证

本仓库采用 [MIT License](./LICENSE)，除非将来某个文件或目录另有说明。

关于贡献和许可证预期，请参考 [CONTRIBUTING.md](./CONTRIBUTING.md)。
