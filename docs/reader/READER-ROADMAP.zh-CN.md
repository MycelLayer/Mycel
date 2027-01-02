# Mycel Reader MVP 路线图

[English](READER-ROADMAP.en.md) · [繁體中文](READER-ROADMAP.zh-TW.md) · [简体中文](READER-ROADMAP.zh-CN.md)

**草案 v0.1 · 2027-01-01 至 2027-02-28 · 目标版本 `mycel-reader v0.1.0`**

读者能否比较两段文字、说明自己读的是谁认可的版本，并离线验证引文？用《道德经》第一章和 Mycel 协议规格的修订历史来测试。公开展示应让访客免安装、免注册，也无须操作命令行。

R0–R7 独立追踪 Reader 提案。[核心路线图](../project/ROADMAP.zh-CN.md)与[实现清单](../development/IMPLEMENTATION-CHECKLIST.zh-CN.md)中的 M3、M4 照常推进。日期、资源分配及版本标记均为预估，待 R0 盘点 API 后再评估。

## 里程碑与验收

| 2027 年 | 工作与预估工时 | 验收方式 | Reader 版本 |
| --- | --- | --- | --- |
| 1/1–1/7 | **R0 · 基础建设**（12–20 小时）。记录架构与技术选型，盘点 Core API，定义 Reader API 并建立 CI。核对三个底本的来源与授权，导入规格修订记录，建立两个虚构团体，厘清认可版本的选择规则。 | 一条启动命令即可启用环境，API 能传回两组文本及来源。 | — |
| 1/8–1/14 | **R1 · 阅读**（16–24 小时）。提供文本、章节与版本导航、固定链接、响应式版面、明暗主题、繁体中文与英文界面。 | 读者能直接开启指定版本的链接阅读，无须操作命令行。 | alpha.1 |
| 1/15–1/21 | **R2 · 比较**（16–24 小时）。提供行内与并排比较，标出块和 Unicode 字符差异，可跳到下一处差异或忽略标点。 | 分享链接能重现相同的比较结果与设定。 | — |
| 1/22–1/28 | **R3 · 历史**（20–32 小时）。从时间轴与修订关系图查看父子版本、作者、编辑者及差异。 | 追溯分支与合并，区分有记录的数字修订与推测的古籍传承。 | alpha.2 |
| 1/29–2/4 | **R4 · 验证与引用**（24–40 小时）。显示完整性与签名详情，支持复制引文与导出验证数据包。 | 离线验证、辨识内容变动，区分证据不足与验证失败。签名有效本身无法证明古籍的历史真实性。 | — |
| 2/5–2/11 | **R5 · 治理视角**（20–32 小时）。确认认可规则后，显示各治理设定下的认可版本、待审提案及理由，加入回归测试。 | 比较同一份历史下的两种决定，解释分歧，明示尚无共识或没有合格候选版本的情况。 | beta.1 |
| 2/12–2/18 | **R6 · 公开展示**（12–20 小时）。加入操作导航、来源说明与 README 链接，检查浏览器相容性、无障碍与隐私。 | 新访客能从公开只读网址体验所有核心任务。 | rc.1 |
| 2/19–2/28 | **R7 · 用户验证**（16–24 小时）。观察至少五位外部读者，记录困惑、修正重大问题，完成指南、发行说明与回顾。 | 核对下列目标、记录落差，决定是否发布及 v0.2 方向。 | v0.1.0 |

## 实现清单

在此追踪进度。保留既有编号，新增任务时在该阶段末尾接续编号。勾选时在该项旁附上提交、测试结果或交付成果的链接。三语版本须同步更新编号、勾选状态及证据。各阶段另有整体验收条件。

### R0 · 基础建设

- [x] R0.1 — 列出各项阅读任务可用的 mycel-core API。 [API 对照（英文）](READER-CORE-API-AUDIT.en.md#r01-core-api-map)
- [x] R0.2 — 列出缺少的功能及对读者的影响。 [功能缺口（英文）](READER-CORE-API-AUDIT.en.md#r02-gaps-and-reader-impact)
- [x] R0.3 — 以架构决策记录说明架构、技术选型与取舍。 [ADR 001（英文）](READER-ARCHITECTURE.en.md)
- [x] R0.4 — 定义 Reader API 的请求、响应与错误示例。 [Reader API v1（英文）](READER-API.en.md)
- [x] R0.5 — 建立项目目录、单一启动命令及 CI 基本测试。 [启动与测试（英文）](../../apps/reader/README.md)
- [x] R0.6 — 选定《道德经》第一章的三个底本。 [底本选择（英文）](DAODEJING-01.en.md#r06-edition-selection)
- [x] R0.7 — 记录每份底本的来源、转录方式与再分发授权。 [转录与授权（英文）](DAODEJING-01.en.md#r07-transcription-and-redistribution)
- [x] R0.8 — 导入协议规格历史版本，保留原始提交标识符。 [导入说明（英文）](../../apps/reader/README.md#protocol-import)
- [x] R0.9 — 建立两个明确标为虚构、共用同一修订历史的团体。 [虚构团体（英文）](../../apps/reader/README.md#fictional-groups)
- [x] R0.10 — 说明认可版本、修订图末端与待审提案的区别。 [认可、末端与待审提案实例（英文）](ACCEPTANCE.en.md#r010-reading-the-labels)
- [x] R0.11 — 定义支持、撤回支持与修订待审时的预期结果。 [支持与待审修订（英文）](ACCEPTANCE.en.md#r011-support-and-pending-edits)

**验收条件** · 从干净的工作目录启动，取得两组文本及其来源。 [文集验收（英文）](../../apps/reader/README.md#r0-collection-checks)

### R1 · 阅读

[alpha.1 · 通过验收 · 2027-01-01](../../apps/reader/README.md#r1-acceptance)

- [x] R1.1 — 列出两组文本及来源说明。 [文集目录（英文）](../../apps/reader/README.md#collection-index)
- [x] R1.2 — 提供章节与规格小节导航。 [章节导航（英文）](../../apps/reader/README.md#chapter-and-section-navigation)
- [x] R1.3 — 切换版本并显示修订标识符。 [版本选择（英文）](../../apps/reader/README.md#select-a-revision)
- [x] R1.4 — 依序显示块，保留标点与分段。 [区块阅读（英文）](../../apps/reader/README.md#read-blocks-in-order)
- [x] R1.5 — 提供指定修订与段落的固定链接。 [段落固定链接（英文）](../../apps/reader/README.md#share-a-fixed-passage)
- [x] R1.6 — 检查窄屏幕与宽屏幕是否截断文字。 [屏幕宽度测试（英文）](../../apps/reader/README.md#narrow-and-wide-screens)
- [x] R1.7 — 提供对比清晰的明暗主题。 [明暗主题（英文）](../../apps/reader/README.md#reading-themes)
- [x] R1.8 — 切换英文与繁体中文界面时保留阅读位置。 [语言切换测试](../../apps/reader/smoke-language.mjs)
- [x] R1.9 — 版本无法取得时说明原因并提供返回文本清单的方式。 [返回目录测试](../../apps/reader/smoke-recovery.mjs)

**验收条件** · 在新的浏览器会话直接开启分享段落，无须命令行。

### R2 · 比较

[2027-01-02 · #260](R2-ACCEPTANCE.en.md) · 12 组比较链接在全新浏览器会话中都能重现差异和设置。R2 已验收，屏幕阅读器的实际朗读留待 R6.5 验证。 行内导航首尾循环，替换算两站。并排视图不提供跳转。

- [x] R2.1 — 选取两个版本并标明双方来源。 [smoke-compare-picker.mjs](../../apps/reader/smoke-compare-picker.mjs) · [#180](https://github.com/MycelLayer/Mycel/pull/180)
- [x] R2.2 — 对齐块并标示无法配对的段落。 [compare-blocks.test.mjs](../../apps/reader/compare-blocks.test.mjs)
- [x] R2.3 — 用组合符号与罕见字测试 Unicode 差异比较。 [compare-text.test.mjs](../../apps/reader/compare-text.test.mjs)
- [x] R2.4 — 在行内标出增删，让读者能靠颜色以外的提示辨识。 [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)
- [x] R2.5 — 并排显示对齐的段落。 [#143](https://github.com/MycelLayer/Mycel/issues/143)
- [x] R2.6 — 可切换是否忽略标点，保留原文。 [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)
- [x] R2.7 — 可跳至上一处或下一处差异。 [#144](https://github.com/MycelLayer/Mycel/issues/144)
- [x] R2.8 — 将两个版本及比较设置写入分享链接。 [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)

**验收条件** · 重新开启链接，确认显示相同差异。

### R3 · 历史

可扩展的 [Reader 语言注册表](READER-I18N.en.md) 及可移植的切换标签已合并，支持英语和台湾繁体中文。其余界面消息资源迁移及新增语言测试由 [#300](https://github.com/MycelLayer/Mycel/issues/300)–[#306](https://github.com/MycelLayer/Mycel/issues/306) 跟踪。 [#297](https://github.com/MycelLayer/Mycel/issues/297) · [#298](https://github.com/MycelLayer/Mycel/issues/298) · [#308](https://github.com/MycelLayer/Mycel/issues/308)

[Reader SDK](READER-SDK.en.md) · 网页与原生客户端共用阅读规则。R3–R4 分离逻辑，R4–R5 比对结果，R6–R7 验证网页集成。MVP 后再评估原生接口。

历史数据处理函数已能排列有记录的版本关系、标出缺失的父版本、区分声明与观测时间，并生成固定版本的比较链接。接下来要接入浏览器界面，让读者追溯分支并比较合并前的两个父版本。 [#261](https://github.com/MycelLayer/Mycel/pull/261) · [#264](https://github.com/MycelLayer/Mycel/pull/264) · [#265](https://github.com/MycelLayer/Mycel/pull/265) · [#266](https://github.com/MycelLayer/Mycel/pull/266) · [#223](https://github.com/MycelLayer/Mycel/issues/223) · [#312](https://github.com/MycelLayer/Mycel/pull/312) · [#325](https://github.com/MycelLayer/Mycel/pull/325). 目前已能依数据集、文档及修订版本成员验证固定历史资源的数据封装；Rust 可解析有顺序的已记录及未解析的父版本关系。两者均不代表历史真实性或浏览器已通过验收。

- [ ] R3.1 — 依数字修订记录建立时间轴。
- [ ] R3.2 — 绘制修订关系图，标明父版本链接。
- [ ] R3.3 — 从任一修订前往各个可用的父子版本。
- [ ] R3.4 — 显示作者与编辑者，明示未知字段。
- [ ] R3.5 — 标示时间来源，区分声明日期与观测日期。
- [ ] R3.6 — 分开呈现推测的古籍传承与有记录的修订。
- [ ] R3.7 — 从两个历史节点开启比较。
- [ ] R3.8 — 测试含分支、合并及缺失父版本的历史。

**验收条件** · 追溯合并的两个父版本并比较段落。

### R4 · 验证与引用

引文处理函数可将选文绑定固定版本、生成引用并建立证据索引；浏览器 UTF-16 偏移量可转为精确的 Unicode 标量范围。Rust 与网页共用 12 组合成引文及验证状态案例。界面接入、复制引用、实际重播到引文的证据及离线数据包验证仍待完成。 [#319](https://github.com/MycelLayer/Mycel/pull/319) · [#320](https://github.com/MycelLayer/Mycel/issues/320) · [#324](https://github.com/MycelLayer/Mycel/issues/324) · [#103](https://github.com/MycelLayer/Mycel/issues/103)

- [ ] R4.1 — 将选取的引文与修订及块标识符链接。
- [ ] R4.2 — 复制含来源、段落及固定链接的引用。
- [ ] R4.3 — 通过 Core 检查内容完整性。
- [ ] R4.4 — 验证签名并列出签署密钥。
- [ ] R4.5 — 区分验证通过、失败与证据不足。
- [ ] R4.6 — 显示证据并说明能据此推论的历史范围。
- [ ] R4.7 — 定义验证数据包清单，列出引文与必要证据。
- [ ] R4.8 — 导出所选段落的验证数据包。
- [ ] R4.9 — 停用网络后重新验证导出的数据包。
- [ ] R4.10 — 分别测试文字变动、签名无效及证据缺失。

**验收条件** · 离线验证原始数据包，分辨内容遭改动与数据缺失。

### R5 · 治理视角

目前已有仅针对测试数据的验证，检查两个虚构治理设置仅在 View 接纳规则上有差异（[#318](https://github.com/MycelLayer/Mycel/pull/318)）。选版矩阵（[#101](https://github.com/MycelLayer/Mycel/issues/101)）及实际切换治理设置验收仍待完成。

- [ ] R5.1 — 启用选择功能前，将 R0 认可规则对应至回归测试。
- [ ] R5.2 — 列出两个虚构团体的治理设置与规则。
- [ ] R5.3 — 切换治理设置时维持相同的修订历史。
- [ ] R5.4 — 显示各治理设置认可的版本。
- [ ] R5.5 — 将待审提案与认可版本分开列出。
- [ ] R5.6 — 列出相关证据与规则，解释选择理由。
- [ ] R5.7 — 直接比较双方认可的版本。
- [ ] R5.8 — 说明尚无共识时的情况与现有证据。
- [ ] R5.9 — 没有合格候选版本时显示排除理由。

**验收条件** · 解释相同历史下的两个不同决定，并测试两种无结果情况。

### R6 · 公开展示

- [ ] R6.1 — 打包两组文本及来源与授权声明。
- [ ] R6.2 — 部署免登录、免安装的只读展示。
- [ ] R6.3 — 引导初次造访者阅读一段示例。
- [ ] R6.4 — 在支持的浏览器检查指定段落链接与比较功能。
- [ ] R6.5 — 测试键盘导航、焦点顺序及标签可读性。 实测[案例 04、07](R2-ACCEPTANCE.en.md#cases) 的增删、位置与总数朗读。
- [ ] R6.6 — 检查数据收集、本地存储与导出内容的隐私风险。
- [ ] R6.7 — 从 README 连到可运行的展示页。
- [ ] R6.8 — 以全新的浏览器设置完成所有阅读任务。

**验收条件** · 确认访客可从公开网址完成所有核心任务。

### R7 · 用户验证与发布

- [ ] R7.1 — 依下方验证目标准备计时任务。
- [ ] R7.2 — 招募至少五名外部读者。
- [ ] R7.3 — 逐人记录耗时、困惑与独立完成情况。
- [ ] R7.4 — 询问结尾问题并匿名整理具体需求。
- [ ] R7.5 — 修正重大正确性问题并重测相关任务。
- [ ] R7.6 — 完成使用指南与发行说明，列明已知限制。
- [ ] R7.7 — 记录回顾、发布决定及 v0.2 优先事项。

**验收条件** · 对照目标记录落差，再决定是否发布。

## 范围与资源

Reader 约需八周，共 136–216 工程小时（每周约 17–27 小时），另计 Core 维护及等待测试者的时间。评估离线验证、治理与整合风险后，再查看乐观的 2 月 14 日、目标的 2 月 28 日及保守的 3 月 31 日三种时间表。

建议分配 60% 给 Reader、25% 给 Core 正确性与维护、10% 给文件、5% 给探索。优先处理认可规则、验证、Reader API、CI、依赖项与回归问题。暂缓无关的协议扩充，详见[功能提案原则](../../AGENTS.md#feature-policy)。

MVP 维持只读。线上编辑、个人治理设定、任意文件导入与全文搜寻最早于 v0.2 评估，P2P 操作与协作编辑最早于 v0.3 评估。AI 解读、原生应用与账号系统未定。2027 年第一季聚焦阅读与验证，后续可探索第二季导入与发布、第三季协作与治理、第四季同步与散布。

## 用户验证

每项任务从提出要求时开始计时。目标为至少 80% 的受测者能独立完成所有核心任务，发行时没有已知的重大正确性问题。

- 30 秒内说明 Mycel 的用途，30 秒内找出一处异文。
- 60 秒内追溯指定修订，60 秒内产生可验证的引用。
- 10 秒内切换治理视角。

逐一询问读者「如果 Mycel 明天消失了，你会失去什么？」除了完成时间，也记录具体用途与未满足的需求。若所有人都说不出会失去什么，应重新查看产品假设。
