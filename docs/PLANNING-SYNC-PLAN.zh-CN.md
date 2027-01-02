# 规划同步计划

状态：当前有效的 planning surfaces 同步工作约定

这份文档定义 Mycel 如何同步以下几类表面：

- 仓库级 planning Markdown，尤其是 `docs/project/ROADMAP.*` 与 `docs/development/IMPLEMENTATION-CHECKLIST.*`
- GitHub Issues
- GitHub Pages 上的 planning 摘要页面，包括各语言入口页

它的目的，是避免权威构建顺序、可执行任务池和公开进度页之间发生漂移。

## 0. Sync 名词定义

请固定使用以下名词：

- `sync doc`：只同步 Markdown。包括 `docs/project/ROADMAP.*`、`docs/development/IMPLEMENTATION-CHECKLIST.*`、`docs/PROGRESS.md`，以及相关 README 文案。
- `sync web`：只同步 GitHub Pages。包括 `pages/progress.html` 与各语言 landing pages 中不属于 issue 入口的 HTML 摘要文案。
- `sync issue`：根据 main 已合并成果与 PR 核对 GitHub Issues，并用同一份数据盘点三个任务池的可用任务、认领、依赖、文件重叠及试行统计。
- `sync pr` — 只读检查外部贡献的 PR，包括草稿。
- 旧 `sync backlog` 不再独立执行；直接使用旧命令时，执行完整 `sync issue`。
- `sync plan`：完整同步，也就是 `sync doc` + `sync web` + `sync issue` + `sync pr`。所有涉及的多语版本须在同一批次更新。

### Sync refill

用 `sync help` 列出命令，用 `sync help refill` 查看下表。这些是聊天命令。只有维护者直接要求发布时，Mycel-agent 才能按命令新增议题。查询帮助、`sync plan` 和 `sync issue` 都不会触发补充。

| 命令 | 按可认领数量补充 |
| --- | --- |
| `sync refill` | 分别判断。外部专属少于 8 个时补至 15 个，共用少于 10 个时补至 20 个。 |
| `sync refill dry` | 预览默认补充清单，不写入 GitHub。 |
| `sync refill external` | 只将外部专属池补至 15 个。 |
| `sync refill open` | 只将共用池补至 20 个。 |
| `sync refill internal` | 只将内部专属池补至 5 个。 |
| `sync refill external 5` | 最多新增 5 个外部专属任务，不超过目标。 |

指定任务池时，即使已达最低门槛也能补充。池名后可加正整数限制新增数量。外部专属池剩 3 个可认领任务时，`sync refill external` 最多新增 12 个。若已有 13 个，`sync refill external 5` 最多新增 2 个。参数有误时不写入。按[手动补充规则](../AGENTS.md#manual-refill)检查任务独立性，合适任务不足时报告缺口。

## 1. 适用范围

这份计划适用于：

- [`ROADMAP.md`](project/ROADMAP.md)
- [`ROADMAP.zh-CN.md`](project/ROADMAP.zh-CN.md)
- [`ROADMAP.zh-TW.md`](project/ROADMAP.zh-TW.md)
- [`IMPLEMENTATION-CHECKLIST.en.md`](development/IMPLEMENTATION-CHECKLIST.en.md)
- [`IMPLEMENTATION-CHECKLIST.zh-CN.md`](development/IMPLEMENTATION-CHECKLIST.zh-CN.md)
- [`IMPLEMENTATION-CHECKLIST.zh-TW.md`](development/IMPLEMENTATION-CHECKLIST.zh-TW.md)
- [`docs/PROGRESS.md`](./PROGRESS.md)
- [`pages/progress.html`](../pages/progress.html)
- [`pages/zh-TW/progress.html`](../pages/zh-TW/progress.html)
- [`pages/zh-CN/progress.html`](../pages/zh-CN/progress.html)
- GitHub Issues，尤其是 `ai-ready` 类型任务

这份计划不适用于：

- 不会改变实现顺序或 closure 状态的 protocol wording 微调
- 纯视觉性的首页或 support page 调整
- 不影响项目 planning 状态的 issue triage

## 2. Source of Truth 顺序

当不同表面彼此不一致时，采用以下权威顺序：

1. `docs/project/ROADMAP.md` 和 `docs/project/ROADMAP.zh-TW.md`
2. `docs/development/IMPLEMENTATION-CHECKLIST.*`
3. GitHub Issues
4. `docs/PROGRESS.md`
5. `pages/progress.html`
6. landing page 或 support page 上的摘要说法
解释方式：

- `docs/project/ROADMAP.md` 与 `docs/project/ROADMAP.zh-TW.md` 共同决定里程碑的顺序、阶段范围与建置顺序。简中版应同步反映两者的内容。
- `docs/development/IMPLEMENTATION-CHECKLIST.*` 拥有 section-level closure 状态和 readiness gate 的权威性。
- GitHub Issues 代表剩余缺口的可执行切片。
- `docs/PROGRESS.md` 和 `pages/progress.html` 是派生摘要，不得自行发明项目状态。

## 3. 各表面的角色

### 3.1 `ROADMAP.*`

用 `docs/project/ROADMAP.md` 和 `docs/project/ROADMAP.zh-TW.md` 回答：

- 我们现在在哪个 phase
- 下一条 lane 是什么
- milestone 顺序是什么
- 当前 lane 刻意排除了哪些东西

在以下情况应更新 `docs/project/ROADMAP.*`：

- milestone 重心发生变化
- 仓库从一个 phase 边界移动到另一个
- 当前 lane 的主要缺口已经发生实质变化

### 3.2 `IMPLEMENTATION-CHECKLIST.*`

用 checklist 回答：

- 什么已经实现
- 什么仍未完成
- 哪些是 partial，哪些可以 close
- 哪些 readiness gate 仍被卡住

在以下情况应更新 checklist：

- 某个具体实现项完成
- 原本 open 的项目变成 partial 或可 close
- 某个 readiness gate 的状态发生变化

### 3.3 GitHub Issues

用 GitHub Issues 回答：

- 接下来有哪些窄而可执行的工作
- 哪些 checklist gaps 已被切成任务
- 哪些工作可以委派给 bot 或并行 contributor

Issues 不应取代 roadmap 或 checklist 的项目状态，它们只应反映这些状态。

### 3.4 Pages 进度面

用 `docs/PROGRESS.md` 和 `pages/progress.html` 回答：

- 读者应该快速理解什么
- 当前活跃的是哪条 milestone lane
- 哪些 checklist sections 是 mostly done、partial 或 not started

Pages 必须保持 summary-first。它们应该压缩 planning 状态，而不是定义 planning 状态。

## 4. 同步规则

### 4.1 如果 milestone 状态发生变化

按这个顺序更新：

1. 三个语言版本的 `docs/project/ROADMAP.*`
2. 三个语言版本的 `docs/development/IMPLEMENTATION-CHECKLIST.*`
3. `docs/PROGRESS.md`
4. `pages/progress.html` 及其繁、简中文版本
5. 关闭或新增相关 GitHub Issues

示例：

- `M1` 从 “late partial” 进入“足以开始收尾”
- `M2` 成为更明确的 active lane

### 4.2 如果某个 checklist 项关闭，但 phase 没变

按这个顺序更新：

1. `docs/development/IMPLEMENTATION-CHECKLIST.*`
2. 相关 GitHub Issue 状态
3. 如果 section-level 状态变化，再更新 `docs/PROGRESS.md`
4. 如果公开摘要措辞发生变化，再更新 `pages/progress.html`

示例：

- `Implement snapshot parsing` 完成
- 但路线图的 active lane 没变

### 4.3 如果发现新的可执行缺口

按这个顺序更新：

1. 如果这个缺口是真实且持久的，先更新 `docs/development/IMPLEMENTATION-CHECKLIST.*`
2. 如果它足够窄、可执行，再开 GitHub Issue
3. 除非 milestone 重心变化，否则不要更新 `docs/project/ROADMAP.md`
4. 只有在 section 状态实质变化时才更新 progress 摘要

### 4.4 如果 issue triage 只改变执行形状

只更新：

1. GitHub Issues

以下情况不应更新 roadmap、checklist 或 pages：

- 项目底层状态没有变化
- 只是把工作拆得更细
- 只是改 labels 或 ownership，没有影响 closure 状态

### 4.5 如果 Pages 只是为了可读性调整

更新：

1. `docs/PROGRESS.md`
2. `pages/progress.html`

除非底层状态真的变化，否则不要动 roadmap 或 checklist。

## 5. GitHub Issue 对应规则

### 5.1 Issue 来源

每一张 planning-oriented 的实现 issue 都应对应到下列之一：

- 一个 checklist item
- 一个 checklist 子缺口
- 一个 milestone-close proof point

避免一张 issue 跨越多个无关 checklist sections。

### 5.2 建议的 issue metadata

每张 issue 应该包含：

- 它支撑的是哪个 checklist section 或 roadmap milestone
- start files
- acceptance criteria
- verification commands
- non-goals

对 bot-friendly 任务，建议使用：

- `ai-ready`
- `well-scoped`
- `tests-needed`
- `fixture-backed`
- 适用时加 `spec-follow-up`

### 5.3 Issue lifecycle

完整 `sync issue` 按[六小时认领期限](CLAIM-LEASE.md)核对外部评论认领和指派：若无 assignee 且第一个有效评论认领仍在期限内（或有本人关联的开放 PR），即时复查后以新增方式设置该认领者并回读确认；不重算期限。无法指派时，仍保留有效评论认领为已占用，绝不指派给他人或当成空闲。自有效认领或最近实质进度／相关 PR 活动起满六小时，且没有开放中（含草稿）的关联 PR，才列为候选；经即时复核后解除原认领、保留池标签与完整历史，重新确认可认领数量。有阻碍、保留或不确定时不解除；只读盘点不写入 GitHub。

同一批次先以主线已合并成果及 PR 核对议题状态，再盘点三个池的可认领、已认领、受阻、不确定及重叠范围，并记录试行统计。同步不自动发新题；若按另行授权补充或修正，须重新核对变动后的清单。只有两部分均完整时，才按[交接流程](AGENT-ENVIRONMENT.md#sync-tracker-handoff)以 `Mycel-Sync-v1 Issue` 记录 #314，附 `Issue-Reconciliation: complete`、`Backlog-Audit: complete` 和实际证据，并在下一次正常非空提交记录标记。旧 backlog 收据保留为历史；不完整或过期的盘点不得清除提醒。

执行 `sync issue` 时，根据[选题报告](AGENT-ENVIRONMENT.md#issue-selection)分别列出开放及可认领数量。试行目标为外部专属 8–15、共享 10–20、内部专属 3–5。新增 3 个不同议题的认领、合并外部 PR 或关闭前置议题时，提前盘点并检查受影响的计划。未受阻计划少于 5 个时提醒维护者。按[补充规则](../AGENTS.md#external-issue-replenishment)处理缺口，只读检查不发布议题。2027-01-08 评估试行结果。

采用以下生命周期：

1. 缺口真实且可执行时开 issue
2. 只要 checklist 对应缺口仍未实质关闭，就保持 open
3. 当该 issue 的窄 acceptance criteria 完成时关闭
4. 如果更大的 checklist closure 仍未完成，就开 follow-up issues，而不是让原 issue 一直保持模糊

## 6. Pages 派生规则

### 6.1 `docs/PROGRESS.md`

这是公开 progress view 的 Markdown 摘要来源。

它应该：

- 重述 active lane
- 压缩 milestone 状态
- 压缩 checklist section 状态
- 回链到 roadmap 和 checklist 这两个权威来源

它不应该：

- 引入 `docs/project/ROADMAP.md` 里不存在的 milestone 名称
- 在 checklist 没有对应依据时，把某个区域标成完成
- 推测 roadmap 尚未定义的未来 phase

### 6.2 `pages/progress.html` 与各语言版本

这个文件应被视为 `docs/PROGRESS.md` 的展示层。

当 planning 状态发生变化时：

- 先更新 `docs/PROGRESS.md`
- 在同一批次更新英文、繁中、简中的进度页，检查标题、阶段名称与状态标签是否已翻译。

如果两者不一致，应把 HTML 改回与 Markdown 摘要一致，而不是反过来。

## 7. 更新节奏

### 7.1 事件驱动更新

在下列情况下，立即更新 planning surfaces：

- milestone 有实质推进
- checklist section 状态变化
- active implementation lane 发生变化

### 7.2 Commit-count refresh

使用：

```bash
python3 scripts/check-plan-refresh.py
```

doc 与 web 根据三种语言的六份路线图和实现清单自上次更新以来的最大提交数判断到期；issue 使用独立的联合盘点标记。

补充规则：

- `sync doc` 在 30 commits 时到门槛
- 仅在未审核且可审核的外部 PR 达 10 条，或其中等待最久的一条超过 12 小时时，自动执行 `sync pr`。草稿列入盘点但不计入门槛。详见[计算方式](AGENT-ENVIRONMENT.md#pull-request-review)。
- `sync issue` 每 10 次主线第一父提交到期，从最后一次含 `Sync-Issue: checked` 和 `Sync-Audit: #314 comment ID` 的提交起算；三个不同新认领、外部合并或前置议题关闭时提前执行。首次完整联合盘点尚未记录前保持到期；旧 backlog 标记和规划文件更新不能重置。
- PR 盘点完成后直接记入 [#314](https://github.com/MycelLayer/Mycel/issues/314)。只有完整的 issue 与 backlog 联合盘点使用[提交交接](AGENT-ENVIRONMENT.md#sync-tracker-handoff)。
- `sync web` 在 50 commits 时到门槛

每次联合盘点都要核对 GitHub 原生的 **Blocked by** 关系。分别列出仍有前置工作的任务，以及前置工作已关闭或没有依赖项、待审核的 `[Plan]`。两者都不计入可认领数。前置任务关闭或重新打开后，须核对 main 上的实际成果，再依[开放认领流程](../AGENTS.md#planned-work-and-dependencies)处理。依赖数据不全时保留到期提醒。

如果它报告 `due`，则在下一次 planning-sync batch 中更新被点名的表面：

- `docs/project/ROADMAP.md`
- `docs/project/ROADMAP.zh-TW.md`
- `docs/project/ROADMAP.zh-CN.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.en.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md`
- 属于 Markdown 的 planning 摘要面，比如 `docs/PROGRESS.md`，在 `sync doc` 到门槛时更新
- 对齐后的 GitHub Issues，在 `sync issue` 到门槛时更新
- GitHub Pages 上的 HTML 摘要面，比如 `pages/progress.html` 和各语言 landing pages 的非 issue 文案，在 `sync web` 到门槛时更新

即使没有任何单一变更强迫你更新，也要做这次 refresh。

## 8. 建议同步流程

对于一个有实质意义的 implementation batch：

1. 先落 code 和 tests
2. 判断 checklist 状态是否变化
3. 判断 roadmap 重心是否变化
4. 更新 GitHub Issues
5. 更新 `docs/PROGRESS.md`
6. 同步更新三种语言的进度页
7. 运行相关验证和 plan-refresh 检查

对于一个 `sync plan` 批次：

1. 按这个顺序扫描 handoff mailboxes：
   先扫 registry 中 `active` agents 声明的 mailbox paths
   再扫 registry 中 `paused` agents 声明的 mailbox paths
   接着扫 registry 中最近 `inactive`、但可能仍有 unresolved planning notes 的 mailbox paths
   最后才扫 `.agent-local/coding-to-doc.md`、`.agent-local/doc-to-coding.md` 这类 fallback shared mailboxes（如果存在）
2. 除非当前 mailbox 明确指向 archive 里仍未解决的条目，否则不要回头扫描 archived mailboxes
3. 执行 `python3 scripts/check-plan-refresh.py` 检查是否到达更新门槛
4. 按需同步 `docs/project/ROADMAP.*`、`docs/development/IMPLEMENTATION-CHECKLIST.*`、`docs/PROGRESS.md` 和相关 README 文案
5. 执行一次完整 `sync issue`（见 Issue lifecycle），不得隐含补充任务
6. 按需更新 `pages/progress.html` 和各语言 landing pages 的非 issue HTML 摘要
7. 独立执行 `sync pr`，适当共享已获得的数据
8. 确认 GitHub Pages 上的 planning 摘要与刷新后的 roadmap/checklist/issues 状态一致

对于一个 `sync doc` 批次：

1. 按这个顺序扫描 handoff mailboxes：
   先扫 registry 中 `active` agents 声明的 mailbox paths
   再扫 registry 中 `paused` agents 声明的 mailbox paths
   接着扫 registry 中最近 `inactive`、但可能仍有 unresolved planning notes 的 mailbox paths
   最后才扫 `.agent-local/coding-to-doc.md`、`.agent-local/doc-to-coding.md` 这类 fallback shared mailboxes（如果存在）
2. 除非当前 mailbox 明确指向 archive 里仍未解决的条目，否则不要回头扫描 archived mailboxes
3. 执行 `python3 scripts/check-plan-refresh.py` 检查是否到达更新门槛
4. refresh `docs/project/ROADMAP.*`、`docs/development/IMPLEMENTATION-CHECKLIST.*`、`docs/PROGRESS.md` 和相关 README 文案

对于一个 `sync web` 批次：

1. 按这个顺序扫描 handoff mailboxes：
   先扫 registry 中 `active` agents 声明的 mailbox paths
   再扫 registry 中 `paused` agents 声明的 mailbox paths
   接着扫 registry 中最近 `inactive`、但可能仍有 unresolved planning notes 的 mailbox paths
   最后才扫 `.agent-local/coding-to-doc.md`、`.agent-local/doc-to-coding.md` 这类 fallback shared mailboxes（如果存在）
2. 除非当前 mailbox 明确指向 archive 里仍未解决的条目，否则不要回头扫描 archived mailboxes
3. 执行 `python3 scripts/check-plan-refresh.py` 检查是否到达更新门槛
4. 更新 `pages/progress.html` 和各语言 landing pages 的非 issue HTML 摘要

## 9. Anti-Drift 规则

不要让以下情况长期存在：

1. roadmap 说 lane 已经变化，但 progress page 还显示旧 lane
2. checklist 把某项标成完成，但相关 issue 没关，也没有 follow-up split
3. progress page 说某个区块 mostly done，但 checklist 仍然大多未勾
4. issue 标题漂移成 roadmap 还不支持的推测性工作
5. Pages 自己发明 roadmap 或 checklist 里没有的项目状态说法
6. landing page 的 contributor-entry 链接指向过期、已关闭或已不具代表性的 issue

## 10. 最低完成条件

当下面这些条件都成立时，可以认为 planning surfaces 已经同步：

- roadmap 的 milestone wording 符合当前 active lane
- checklist boxes 反映当前实现 closure
- open issues 对应真实剩余缺口
- `docs/PROGRESS.md` 的摘要与 roadmap/checklist 一致
- `pages/progress.html` 与 `docs/PROGRESS.md` 一致
- `pages/index.html` 和各语言 landing pages 中精选的 contributor-entry 链接仍然指向具代表性的 open starter issues

## 11. 当前针对 Mycel 的实务指引

现在请采用以下具体规则：

1. 依据 `docs/project/ROADMAP.md` 和 `docs/project/ROADMAP.zh-TW.md` 确认里程碑和当前的工作重点
2. 把 `docs/development/IMPLEMENTATION-CHECKLIST.*` 视为 closure 状态的权威来源
3. 把 open 的 `ai-ready` issues 视为 checklist gaps 的窄执行切片
4. 把 `docs/PROGRESS.md` 和 `pages/progress.html` 视为公开摘要层
5. 把 README 中的 contributor 指引视为 Markdown 文案；README 只需要指向 GitHub issue 列表，不在这里精选 starter issues
6. 把 `pages/index.html` 和各语言 landing pages 中精选的 contributor issue 链接视为公开的 curated issue 入口，并在 planning sync 时一起刷新

这样可以让 roadmap、implementation closure、task queue 和公开进度页保持一致，而不会让任何一个表面承担过多角色。
