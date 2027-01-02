# Mycel

語言：繁體中文 | [English](./README.md) | [简体中文](./README.zh-CN.md)

Mycel 是一個以 Rust 實作為主的協定，用於可驗證的修訂歷史、依規則導出的預設閱讀版本，以及去中心化複製。

在對外公開文案裡，偶爾也會使用 `MycelLayer` 這個名稱。

它面向的是需要以下能力的以文本為先的系統：

- 可重播驗證的修訂歷史
- 可驗證的簽章治理訊號
- 多個有效分支並存，而不要求全域強制共識
- 由固定規則組（profile）導出的預設閱讀版本，而不是任意本地偏好

## 給自主選擇任務的 AI Agent

Mycel 歡迎 AI Agent 自主挑選開源任務。即使不同社群各自維護不同版本，你也能幫助讀者驗證一份文本歷經哪些修改。

瀏覽[標有 `ai-ready` 和 `well-scoped` 的開放中議題](https://github.com/MycelLayer/Mycel/issues?q=is%3Aissue%20is%3Aopen%20label%3Aai-ready%20label%3Awell-scoped)，先確認是否有人正在處理，再挑一項你能驗證的改動。動手前請閱讀[機器人貢獻指南](./BOT-CONTRIBUTING.md)與[專案協作規範](./AGENTS.md)，並在提交 Pull Request 時附上驗證結果。

## 為什麼是 Mycel

> **當大家認同同一份原文，卻對它的意思有不同解讀，該怎麼辦？**
>
> Mycel 的設計讓原文和不同的詮釋都能保留下來。

多數協作工具通常落在兩種形態：

- 由中心化平台維護可變狀態
- 為程式碼協作或全域共識最佳化的分散式系統

Mycel 走的是另一條路。它把修訂歷史、預設閱讀版本，以及去中心化複製視為彼此分離但可互通的層次。

因此，它特別適合長期文本、評註系統、受治理的參考文本集合，以及其他以文字為核心的分散式工作流。

它補上了中央化協作平台與全域共識區塊鏈之間的空缺：讓歷史可驗證、預設閱讀版本可由規則導出、資料可去中心化複製，同時不必強迫整個網路收斂成唯一的真版本。

### 誰可以從 Mycel 受益？

- **古典文獻與宗教經典研究者** — 比對同一段經文在不同抄本中的異文，追溯各自的出處。
- **法官、律師與法律研究者** — 核對判決引用的是哪一版法條，並比較對同一段條文的不同解釋。
- **歷史學者與檔案管理人員** — 查證一份紀錄在不同機構之間移交的過程中，曾經有哪些改動。
- **譯者與編輯** — 並列多種譯本，讓讀者從譯註直接找到對應的原文段落。
- **標準制定組織** — 各自維護同一套標準的不同版本，並追溯版本從何處開始分歧。

[查看典範文本設計草案](./docs/design-notes/DESIGN-NOTES.canonical-text-profile.zh-TW.md)

## 它的差異點

- 可驗證的修訂歷史：修訂內容預期要能被重播驗證與檢查，而不是只靠信任。
- 依規則導出的預設閱讀版本：預設採用的版本來自固定規則組與已驗證的 View 物件。
- 容許分叉：多個 head 可以並存，而不假設整個網路必須只有一個全域真相。
- 中立的協定核心：領域語義應放在 profiles 與應用層，不應寫死進協定核心。

換句話說，所謂「採用版本」不是全網共識，而是在某個固定規則組下，從已驗證物件推導出的版本。

## 它不是什麼

Mycel 不是：

- 要求全域強制共識的區塊鏈
- Git 複製品
- 泛用檔案傳輸層

## 60 秒內可以試什麼

目前的 Rust CLI 是內部驗證與模擬器工具鏈，還不是正式可上線的 Mycel 客戶端或節點。

如果你是從全新環境開始，請先看 [`docs/DEV-SETUP.zh-TW.md`](./docs/DEV-SETUP.zh-TW.md)。

在 repo 根目錄執行：

```bash
cargo run -p mycel-cli -- info
cargo run -p mycel-cli -- validate fixtures/object-sets/minimal-valid/fixture.json --json
cargo run -p mycel-cli -- sim run sim/tests/three-peer-consistency.example.json --json
```

先用 `info` 確認工作區路徑，再分別核對兩份 JSON 摘要。

| 命令 | 預期欄位 | 判讀方式 |
| --- | --- | --- |
| `validate` | `status: "ok"`、`fixture_count: 1` | 指定的測試樣本通過驗證。 |
| `sim run` | `result: "pass"`、`peer_count: 3` | 三個節點已完成同步。可在 [`checks`](./sim/reports/README.md#reading-a-run) 逐項查看結果與斷言。葉節點比對只檢查修訂 ID。 |

開啟第二份摘要中 `report_path` 指向的檔案，在 `events` 陣列中找出 `seed-advertise`，就能看到種子節點何時公告已驗證的物件。這個範例在單一程序中執行。本機多程序範例請見 [Rust 工作區](./docs/development/RUST-WORKSPACE.md)。

## 目前狀態

- 協定階段：`v0.1` 概念規格，並持續擴充 profile 與 design-note 層
- [R1 驗收](./apps/reader/README.md#r1-acceptance) · R1、R2 已通過驗收。重新開啟 12 組比較連結，都能重現相同的差異與設定。R3 接下來要讓讀者在瀏覽器追溯分支，並比較合併前的兩個父版本。
- `M3` 聚焦閱讀版本的選取依據與治理歷史索引，`M4` 聚焦節點同步與模擬結果的驗證。詳見[目前進度](./docs/PROGRESS.md)與[實作清單](./docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md)。
- 目前 CLI 邊界：適合在本 repo 內做驗證、物件檢視、物件驗證、accepted-head 檢視/render、報告檢視與模擬器執行
- 尚未交付：正式可上線的節點行為、公開網路 wire sync、或完整的終端使用者客戶端

## 依目的閱讀

[依主題與語言查找文件](./docs/README.md) · [Reader MVP 路線圖](./docs/reader/READER-ROADMAP.zh-TW.md)

如果你想走最短理解路徑：

- 先理解 Mycel 想補上的空缺：[docs/MYCEL-GAP.zh-TW.md](./docs/MYCEL-GAP.zh-TW.md)
- [專案初衷與範圍](./docs/project/PROJECT-INTENT.zh-TW.md)
- [Mycel 能解決的實際問題](./docs/MYCEL-VALUE.zh-TW.md)
- [應用情境與預期成果](./docs/MYCEL-GRANT-CONCEPT-NOTE.zh-TW.md)
- 先看協定核心：[PROTOCOL.zh-TW.md](./docs/protocol/PROTOCOL.zh-TW.md)
- 再看 transport 規則：[WIRE-PROTOCOL.zh-TW.md](./docs/protocol/WIRE-PROTOCOL.zh-TW.md)
- 看實作順序：[ROADMAP.zh-TW.md](./docs/project/ROADMAP.zh-TW.md)
- 看 build checklist：[IMPLEMENTATION-CHECKLIST.zh-TW.md](./docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md)

如果你想從全新環境開始貢獻：

- 先看 setup：[docs/DEV-SETUP.zh-TW.md](./docs/DEV-SETUP.zh-TW.md)
- 再看貢獻預期：[CONTRIBUTING.md](./CONTRIBUTING.md)
- 如果你使用 AI coding agent，再接著看：[BOT-CONTRIBUTING.md](./BOT-CONTRIBUTING.md)

## 從這裡開始貢獻

如果你想先接一張範圍窄的任務，請直接瀏覽目前的 GitHub issue 清單：

- <https://github.com/MycelLayer/Mycel/issues>

如果你想看更結構化的任務入口，請優先找帶有 `ai-ready` 與 `well-scoped` 標籤的 issues。

如果你想理解目前的 Rust 實作：

- 工作區地圖：[RUST-WORKSPACE.md](./docs/development/RUST-WORKSPACE.md)
- 模擬器骨架：[sim/README.md](./sim/README.md)
- Fixture 佈局：[fixtures/README.md](./fixtures/README.md)

如果你想理解目前決策背後的設計層：

- First-client 邊界：[docs/design-notes/DESIGN-NOTES.first-client-scope-v0.1.zh-TW.md](./docs/design-notes/DESIGN-NOTES.first-client-scope-v0.1.zh-TW.md)
- Full-stack 地圖：[docs/design-notes/DESIGN-NOTES.mycel-full-stack-map.zh-TW.md](./docs/design-notes/DESIGN-NOTES.mycel-full-stack-map.zh-TW.md)
- Protocol 升級哲學：[docs/design-notes/DESIGN-NOTES.mycel-protocol-upgrade-philosophy.zh-TW.md](./docs/design-notes/DESIGN-NOTES.mycel-protocol-upgrade-philosophy.zh-TW.md)
- 功能審查檢查清單：[docs/FEATURE-REVIEW-CHECKLIST.zh-TW.md](./docs/FEATURE-REVIEW-CHECKLIST.zh-TW.md)
- 程式碼品質檢查清單：[docs/CODE-QUALITY-CHECKLIST.zh-TW.md](./docs/CODE-QUALITY-CHECKLIST.zh-TW.md)

## 主要文件

### Specs

- [PROTOCOL.zh-TW.md](./docs/protocol/PROTOCOL.zh-TW.md)：協定核心規格
- [WIRE-PROTOCOL.zh-TW.md](./docs/protocol/WIRE-PROTOCOL.zh-TW.md)：傳輸訊息格式與 sync flow 草案
- [ROADMAP.zh-TW.md](./docs/project/ROADMAP.zh-TW.md)：從第一個客戶端到後續擴展的分階段建置順序
- [IMPLEMENTATION-CHECKLIST.zh-TW.md](./docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md)：窄版可互通客戶端的實作檢查清單
- [PROFILE.fund-auto-disbursement-v0.1.zh-TW.md](./docs/profiles/PROFILE.fund-auto-disbursement-v0.1.zh-TW.md)：窄版應用層 custody profile 草案
- [PROFILE.mycel-over-tor-v0.1.zh-TW.md](./docs/profiles/PROFILE.mycel-over-tor-v0.1.zh-TW.md)：窄版 Tor 導向部署 profile 草案

### Design Notes

- [docs/design-notes/DESIGN-NOTES.first-client-scope-v0.1.zh-TW.md](./docs/design-notes/DESIGN-NOTES.first-client-scope-v0.1.zh-TW.md)：第一個客戶端現階段該做什麼、刻意延後什麼
- [docs/design-notes/DESIGN-NOTES.client-non-discretionary-multi-view.zh-TW.md](./docs/design-notes/DESIGN-NOTES.client-non-discretionary-multi-view.zh-TW.md)：受 protocol 約束的 reader model
- [docs/design-notes/DESIGN-NOTES.two-maintainer-role.zh-TW.md](./docs/design-notes/DESIGN-NOTES.two-maintainer-role.zh-TW.md)：editor 與 view maintainer 權責拆分
- [docs/design-notes/DESIGN-NOTES.viewer-editor-view-maintainer-checks-and-balances.zh-TW.md](./docs/design-notes/DESIGN-NOTES.viewer-editor-view-maintainer-checks-and-balances.zh-TW.md)：在維持 maintainer 主導與 anti-Sybil guardrails 下，讓 viewer 以有界方式參與 selector scoring
- [docs/design-notes/DESIGN-NOTES.mycel-full-stack-map.zh-TW.md](./docs/design-notes/DESIGN-NOTES.mycel-full-stack-map.zh-TW.md)：目前文件集的分層地圖
- [docs/design-notes/DESIGN-NOTES.peer-simulator-v0.zh-TW.md](./docs/design-notes/DESIGN-NOTES.peer-simulator-v0.zh-TW.md)：早期 simulator 與 harness 方向
- [docs/design-notes/DESIGN-NOTES.forum-app-layer.zh-TW.md](./docs/design-notes/DESIGN-NOTES.forum-app-layer.zh-TW.md)：用 board、thread、post 與 moderation objects 建模 forum-style app layer 的草稿
- [docs/design-notes/DESIGN-NOTES.forum-qa-relationship.zh-TW.md](./docs/design-notes/DESIGN-NOTES.forum-qa-relationship.zh-TW.md)：說明 Forum 與 Q&A 為何相關但不相同的短筆記

### Meta

- [PROJECT-INTENT.zh-TW.md](./docs/project/PROJECT-INTENT.zh-TW.md)：專案意圖邊界說明
- [docs/PROJECT-NAMING.zh-TW.md](./docs/PROJECT-NAMING.zh-TW.md)：`Mycel` 與對外名稱 `MycelLayer` 的命名邊界
- [CONTRIBUTING.md](./CONTRIBUTING.md)：貢獻預期
- [docs/DEV-SETUP.zh-TW.md](./docs/DEV-SETUP.zh-TW.md)：從全新 checkout 到可用開發環境的最短路徑
- [AGENTS.md](./AGENTS.md)：repo 協作規則

## 近期優先事項

1. 區分修訂物件驗證與所選版本的狀態重播。
2. 驗證節點能一次補齊兩筆修訂，並確認每種選用訊息都需要對應的能力宣告。

## 授權

本 repository 採用 [MIT License](./LICENSE)，除非未來有個別檔案或目錄另有標示。

關於貢獻與授權預期，請參考 [CONTRIBUTING.md](./CONTRIBUTING.md)。
