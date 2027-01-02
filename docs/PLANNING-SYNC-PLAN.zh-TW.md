# 規劃同步計畫

狀態：目前有效的 planning surfaces 同步工作約定

這份文件定義 Mycel 如何同步以下幾類介面：

- repo 層級的 planning Markdown，特別是 `docs/project/ROADMAP.md`、`docs/project/ROADMAP.zh-TW.md` 與 `docs/development/IMPLEMENTATION-CHECKLIST.*`
- GitHub Issues
- GitHub Pages 上的 planning 摘要頁面

它的目的，是避免權威建置順序、可執行任務池、以及公開進度頁之間發生漂移。

## 0. Sync 名詞定義

請固定使用以下名詞：

- `sync doc`：只同步 Markdown。包含 `docs/project/ROADMAP.*`、`docs/development/IMPLEMENTATION-CHECKLIST.*`、`docs/PROGRESS.md`，以及相關 README 文案。
- `sync web`：只同步 GitHub Pages。包含 `pages/progress.html` 與各語系 landing pages 中不屬於 issue 入口的 HTML 摘要文案。
- `sync issue`：依 main 已落地成果與 PR 核對 GitHub Issues，並以同一份資料盤點三個任務池的可用題目、認領、相依性、檔案重疊及試行統計。
- `sync pr` — 唯讀檢查外部貢獻的 PR，包含草稿。
- 舊 `sync backlog` 不再獨立執行；直接使用舊指令時，執行完整 `sync issue`。
- `sync plan`：完整同步，也就是 `sync doc` + `sync web` + `sync issue` + `sync pr`。所有涉及的多語版本須在同一批次更新。

### Sync refill

用 `sync help` 列出指令，用 `sync help refill` 查看下表。這些是聊天指令。只有維護者直接要求發布時，Mycel-agent 才能依指令新增議題。查詢說明、`sync plan` 和 `sync issue` 都不會觸發補充。

| 指令 | 依可認領數量補充 |
| --- | --- |
| `sync refill` | 分別判斷。外部專屬少於 8 個時補至 15 個，共用少於 10 個時補至 20 個。 |
| `sync refill dry` | 預覽預設補充清單，不寫入 GitHub。 |
| `sync refill external` | 只將外部專屬池補至 15 個。 |
| `sync refill open` | 只將共用池補至 20 個。 |
| `sync refill internal` | 只將內部專屬池補至 5 個。 |
| `sync refill external 5` | 最多新增 5 個外部專屬任務，不超過目標。 |

指定任務池時，即使已達最低門檻也能補充。池名後可加正整數限制新增數量。外部專屬池剩 3 個可認領任務時，`sync refill external` 最多新增 12 個。若已有 13 個，`sync refill external 5` 最多新增 2 個。參數有誤時不寫入。依[手動補充規則](../AGENTS.md#manual-refill)檢查任務獨立性，合適任務不足時回報缺口。

## 1. 適用範圍

這份計畫適用於：

- [`ROADMAP.md`](project/ROADMAP.md)
- [`ROADMAP.zh-TW.md`](project/ROADMAP.zh-TW.md)
- [`ROADMAP.zh-CN.md`](project/ROADMAP.zh-CN.md)
- [`IMPLEMENTATION-CHECKLIST.en.md`](development/IMPLEMENTATION-CHECKLIST.en.md)
- [`IMPLEMENTATION-CHECKLIST.zh-TW.md`](development/IMPLEMENTATION-CHECKLIST.zh-TW.md)
- [`IMPLEMENTATION-CHECKLIST.zh-CN.md`](development/IMPLEMENTATION-CHECKLIST.zh-CN.md)
- [`docs/PROGRESS.md`](./PROGRESS.md)
- [`pages/progress.html`](../pages/progress.html)
- [`pages/zh-TW/progress.html`](../pages/zh-TW/progress.html)
- [`pages/zh-CN/progress.html`](../pages/zh-CN/progress.html)
- GitHub Issues，尤其是 `ai-ready` 類任務

這份計畫不適用於：

- 不會改變實作順序或 closure 狀態的 protocol wording 微調
- 純視覺性的首頁或 support page 調整
- 不影響專案 planning 狀態的 issue triage

## 2. Source of Truth 順序

當不同介面彼此不一致時，採用以下權威順序：

1. `docs/project/ROADMAP.md` 與 `docs/project/ROADMAP.zh-TW.md`
2. `docs/development/IMPLEMENTATION-CHECKLIST.*`
3. GitHub Issues
4. `docs/PROGRESS.md`
5. `pages/progress.html`
6. landing page 或 support page 上的摘要說法
解讀方式：

- `docs/project/ROADMAP.md` 與 `docs/project/ROADMAP.zh-TW.md` 共同決定里程碑的順序、階段範圍與建置順序。簡中版應同步反映兩者的內容。
- `docs/development/IMPLEMENTATION-CHECKLIST.*` 擁有 section-level closure 狀態與 readiness gate 的權威性。
- GitHub Issues 代表剩餘缺口的可執行切片。
- `docs/PROGRESS.md` 與 `pages/progress.html` 是衍生摘要，不得自行發明專案狀態。

## 3. 各表面的角色

### 3.1 `ROADMAP.*`

用 `docs/project/ROADMAP.md` 與 `docs/project/ROADMAP.zh-TW.md` 回答：

- 我們現在在哪個 phase
- 下一個 lane 是什麼
- milestone 順序是什麼
- 目前 lane 刻意排除哪些東西

以下情況應更新 `docs/project/ROADMAP.*`：

- milestone 重心改變
- repo 從一個 phase 邊界移動到另一個
- 目前 lane 的主要缺口已實質改變

### 3.2 `IMPLEMENTATION-CHECKLIST.*`

用 checklist 回答：

- 什麼已經實作
- 什麼仍未完成
- 哪些是 partial、哪些可以 close
- 哪些 readiness gate 仍被卡住

以下情況應更新 checklist：

- 某個具體實作項目完成
- 原本 open 的項目變成 partial 或可 close
- 某個 readiness gate 的狀態改變

### 3.3 GitHub Issues

用 GitHub Issues 回答：

- 接下來有哪些窄而可執行的工作
- 哪些 checklist gaps 已被切成任務
- 哪些工作可以委派給 bot 或平行 contributor

Issues 不應取代 roadmap 或 checklist 的專案狀態，只應反映它們。

### 3.4 Pages 進度表面

用 `docs/PROGRESS.md` 與 `pages/progress.html` 回答：

- 讀者應該快速理解什麼
- 現在活躍的是哪個 milestone lane
- 哪些 checklist sections 是 mostly done、partial、或 not started

Pages 必須維持 summary-first。它們應該壓縮 planning 狀態，而不是定義 planning 狀態。

## 4. 同步規則

### 4.1 若 milestone 狀態改變

依這個順序更新：

1. 三個語言版本的 `docs/project/ROADMAP.*`
2. 三個語言版本的 `docs/development/IMPLEMENTATION-CHECKLIST.*`
3. `docs/PROGRESS.md`
4. `pages/progress.html` 及其繁、簡中文版本
5. 關閉或新增相關 GitHub Issues

例子：

- `M1` 從「late partial」進到「足以開始收尾」
- `M2` 成為更明確的 active lane

### 4.2 若某個 checklist 項目完成，但 phase 沒變

依這個順序更新：

1. `docs/development/IMPLEMENTATION-CHECKLIST.*`
2. 相關 GitHub Issue 狀態
3. 若 section-level 狀態改變，再更新 `docs/PROGRESS.md`
4. 若公開摘要用語改變，再更新 `pages/progress.html`

例子：

- `Implement snapshot parsing` 完成
- 但 roadmap 的 active lane 沒變

### 4.3 若發現新的可執行缺口

依這個順序更新：

1. 若這個缺口是真實且持久的，先更新 `docs/development/IMPLEMENTATION-CHECKLIST.*`
2. 若它夠窄、可執行，再開 GitHub Issue
3. 除非 milestone 重心改變，否則不要更新 `docs/project/ROADMAP.md`
4. 只有在 section 狀態實質改變時才更新 progress 摘要

### 4.4 若 issue triage 只改變執行形狀

只更新：

1. GitHub Issues

下列情況不應更新 roadmap、checklist、或 pages：

- 專案底層狀態沒變
- 只是把工作拆得更細
- 只是改 labels 或 ownership，沒有影響 closure 狀態

### 4.5 若 Pages 只是為了可讀性調整

更新：

1. `docs/PROGRESS.md`
2. `pages/progress.html`

除非底層狀態真的改變，否則不要去動 roadmap 或 checklist。

## 5. GitHub Issue 對應規則

### 5.1 Issue 來源

每一張 planning-oriented 實作 issue 都應對應到下列其中之一：

- 一個 checklist item
- 一個 checklist 子缺口
- 一個 milestone-close proof point

避免一張 issue 跨越多個無關的 checklist sections。

### 5.2 建議 issue metadata

每張 issue 應該包含：

- 它支援哪個 checklist section 或 roadmap milestone
- start files
- acceptance criteria
- verification commands
- non-goals

對 bot-friendly 任務，建議使用：

- `ai-ready`
- `well-scoped`
- `tests-needed`
- `fixture-backed`
- 適用時加 `spec-follow-up`

### 5.3 Issue lifecycle

完整 `sync issue` 依[六小時認領期限](CLAIM-LEASE.md)核對外部註解認領與指派：若無 assignee 且第一個有效留言認領仍在期限內（或有本人關聯的開放 PR），即時重查後以新增方式設定該認領者並讀回確認；不重算期限。無法指派時，仍保留有效留言認領為已占用，絕不指派給他人或當成空閒。自有效認領或最近實質進度／相關 PR 活動起滿六小時，且沒有開放中（含草稿）相連 PR，才列為候選；經即時重查後解除原認領、保留池標籤及完整歷史，重新確認可認領數。有阻礙、保留或不確定時不解除；唯讀盤點不寫入 GitHub。

同一批次先以主線已落地成果及 PR 核對議題狀態，再盤點三個池的可認領、已認領、受阻、不確定及重疊範圍，並記錄試行統計。同步不自動發新題；若依另外授權進行補充或修正，須重新核對異動後的清單。只有兩部分皆完整時，才依[交接流程](AGENT-ENVIRONMENT.md#sync-tracker-handoff)以 `Mycel-Sync-v1 Issue` 記錄 #314，附 `Issue-Reconciliation: complete`、`Backlog-Audit: complete` 與實際證據，並於下一筆正常非空提交記錄標記。舊 backlog 收據保留為歷史；不完整或過期的盤點不得清除提醒。

執行 `sync issue` 時，依[選題報告](AGENT-ENVIRONMENT.md#issue-selection)分別列出開放及可認領數量。試行目標為外部專屬 8–15、共用 10–20、內部專屬 3–5。新增 3 個不同議題的認領、合併外部 PR 或關閉前置議題時，提前盤點並檢查受影響的計畫。未受阻計畫少於 5 個時提醒維護者。依[補充規則](../AGENTS.md#external-issue-replenishment)處理缺口，唯讀檢查不發布議題。2027-01-08 檢討試行結果。

採用以下生命周期：

1. 缺口真實且可執行時開 issue
2. 只要 checklist 對應缺口仍未實質關閉，就保持 open
3. 當該 issue 的窄 acceptance criteria 已完成時關閉
4. 若更大的 checklist closure 仍未完成，就開 follow-up issues，而不是讓原 issue 保持模糊

## 6. Pages 衍生規則

### 6.1 `docs/PROGRESS.md`

這是公開 progress view 的 Markdown 摘要來源。

它應該：

- 重述 active lane
- 壓縮 milestone 狀態
- 壓縮 checklist section 狀態
- 連回 roadmap 與 checklist 權威來源

它不應該：

- 引入 `docs/project/ROADMAP.md` 沒有的 milestone 名稱
- 在 checklist 沒有對應依據時把某個區塊標成完成
- 推測 roadmap 尚未定義的未來 phase

### 6.2 `pages/progress.html` 與各語言版本

這個檔案應被視為 `docs/PROGRESS.md` 的展示層。

當 planning 狀態改變時：

- 先更新 `docs/PROGRESS.md`
- 在同一批次更新英文、繁中、簡中的進度頁，檢查標題、階段名稱與狀態標籤是否已翻譯。

若兩者不一致，應該把 HTML 修回和 Markdown 摘要一致，而不是反過來。

## 7. 更新節奏

### 7.1 事件驅動更新

在下列情況下，立即更新 planning surfaces：

- milestone 有實質前進
- checklist section 狀態改變
- active implementation lane 改變

### 7.2 Commit-count refresh

使用：

```bash
python3 scripts/check-plan-refresh.py
```

doc 與 web 依三種語言的六份路線圖與實作清單自上次更新以來的最大提交數判斷到期；issue 使用獨立的聯合盤點標記。

補充規則：

- `sync doc` 在 30 commits 時到門檻
- 僅在未審查且可審查的外部 PR 達 10 筆，或其中等待最久的一筆超過 12 小時時，自動執行 `sync pr`。草稿列入盤點但不計入門檻。詳見[計算方式](AGENT-ENVIRONMENT.md#pull-request-review)。
- `sync issue` 每 10 次主線第一父提交到期，從最後一筆含 `Sync-Issue: checked` 與 `Sync-Audit: #314 comment ID` 的提交起算；三個不同新認領、外部合併或前置議題關閉時提前執行。第一個完整聯合盤點尚未記錄前保持到期；舊 backlog 標記與規劃文件更新不能重設。
- PR 盤點完成後直接記入 [#314](https://github.com/MycelLayer/Mycel/issues/314)。只有完整的 issue 與 backlog 聯合盤點使用[提交交接](AGENT-ENVIRONMENT.md#sync-tracker-handoff)。
- `sync web` 在 50 commits 時到門檻

每次聯合盤點都要核對 GitHub 原生的 **Blocked by** 關係。分開列出仍有前置工作的任務，以及前置工作已關閉或沒有相依項目、待審查的 `[Plan]`。兩者都不計入可認領數。前置任務關閉或重開後，須核對 main 上的實際成果，再依[開放認領流程](../AGENTS.md#planned-work-and-dependencies)處理。相依資料不全時保留到期提醒。

若它回報 `due`，則在下一個 planning-sync batch 更新被點名的表面：

- `docs/project/ROADMAP.md`
- `docs/project/ROADMAP.zh-TW.md`
- `docs/project/ROADMAP.zh-CN.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.en.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.zh-TW.md`
- `docs/development/IMPLEMENTATION-CHECKLIST.zh-CN.md`
- 屬於 Markdown 的 planning 摘要層，例如 `docs/PROGRESS.md`，在 `sync doc` 到門檻時更新
- 對齊的 GitHub Issues，在 `sync issue` 到門檻時更新
- GitHub Pages 上的 HTML 摘要層，例如 `pages/progress.html` 與各語系 landing pages 的非 issue 文案，在 `sync web` 到門檻時更新

即使沒有任何單一 commit 強迫你更新，也要做這次 refresh。

## 8. 建議同步流程

對一個有實質意義的 implementation batch：

1. 先落 code 與 tests
2. 判斷 checklist 狀態是否改變
3. 判斷 roadmap 重心是否改變
4. 更新 GitHub Issues
5. 更新 `docs/PROGRESS.md`
6. 同步更新三種語言的進度頁
7. 跑相關驗證與 plan-refresh 檢查

對一個 `sync plan` 批次：

1. 依這個順序掃 handoff mailboxes：
   先掃 registry 中 `active` agents 宣告的 mailbox paths
   再掃 registry 中 `paused` agents 宣告的 mailbox paths
   接著掃 registry 中最近 `inactive`、但可能仍有 unresolved planning notes 的 mailbox paths
   最後才掃 `.agent-local/coding-to-doc.md`、`.agent-local/doc-to-coding.md` 這類 fallback shared mailboxes（若存在）
2. 除非目前 mailbox 明確指向 archive 裡仍未解決的條目，否則不要回頭掃 archived mailboxes
3. 執行 `python3 scripts/check-plan-refresh.py` 檢查是否到達更新門檻
4. 依需要同步 `docs/project/ROADMAP.*`、`docs/development/IMPLEMENTATION-CHECKLIST.*`、`docs/PROGRESS.md` 與相關 README 文案
5. 執行一次完整 `sync issue`（見 Issue lifecycle），不得隱含補充任務
6. 依需要更新 `pages/progress.html` 與各語系 landing pages 的非 issue HTML 摘要
7. 獨立執行 `sync pr`，適當共用已取得的資料
8. 確認 GitHub Pages 上的 planning 摘要與刷新後的 roadmap/checklist/issues 狀態一致

對一個 `sync doc` 批次：

1. 依這個順序掃 handoff mailboxes：
   先掃 registry 中 `active` agents 宣告的 mailbox paths
   再掃 registry 中 `paused` agents 宣告的 mailbox paths
   接著掃 registry 中最近 `inactive`、但可能仍有 unresolved planning notes 的 mailbox paths
   最後才掃 `.agent-local/coding-to-doc.md`、`.agent-local/doc-to-coding.md` 這類 fallback shared mailboxes（若存在）
2. 除非目前 mailbox 明確指向 archive 裡仍未解決的條目，否則不要回頭掃 archived mailboxes
3. 執行 `python3 scripts/check-plan-refresh.py` 檢查是否到達更新門檻
4. refresh `docs/project/ROADMAP.*`、`docs/development/IMPLEMENTATION-CHECKLIST.*`、`docs/PROGRESS.md` 與相關 README 文案

對一個 `sync web` 批次：

1. 依這個順序掃 handoff mailboxes：
   先掃 registry 中 `active` agents 宣告的 mailbox paths
   再掃 registry 中 `paused` agents 宣告的 mailbox paths
   接著掃 registry 中最近 `inactive`、但可能仍有 unresolved planning notes 的 mailbox paths
   最後才掃 `.agent-local/coding-to-doc.md`、`.agent-local/doc-to-coding.md` 這類 fallback shared mailboxes（若存在）
2. 除非目前 mailbox 明確指向 archive 裡仍未解決的條目，否則不要回頭掃 archived mailboxes
3. 執行 `python3 scripts/check-plan-refresh.py` 檢查是否到達更新門檻
4. 更新 `pages/progress.html` 與各語系 landing pages 的非 issue HTML 摘要

## 9. Anti-Drift 規則

不要讓以下狀況長期存在：

1. roadmap 說 lane 已經改變，但 progress page 還顯示舊 lane
2. checklist 把某項標成完成，但相關 issue 沒關，也沒有 follow-up split
3. progress page 說某區塊 mostly done，但 checklist 仍大多未勾
4. issue 標題漂移成 roadmap 尚未支持的推測性工作
5. Pages 自行發明 roadmap 或 checklist 沒有的專案狀態說法
6. landing page 的 contributor-entry 連結指向過期、已關閉、或已不具代表性的 issue

## 10. 最低完成條件

當以下條件都成立時，可視為 planning surfaces 已同步：

- roadmap 的 milestone wording 符合目前 active lane
- checklist boxes 反映目前實作 closure
- open issues 對應到真實剩餘缺口
- `docs/PROGRESS.md` 的摘要與 roadmap/checklist 一致
- `pages/progress.html` 與 `docs/PROGRESS.md` 一致
- `pages/index.html` 與各語系 landing pages 中的 contributor-entry 連結仍指向具代表性的 open starter issues

## 11. 對 Mycel 目前的實務指引

目前請採用以下具體規則：

1. 依據 `docs/project/ROADMAP.md` 和 `docs/project/ROADMAP.zh-TW.md` 確認里程碑和目前的工作重點
2. 把 `docs/development/IMPLEMENTATION-CHECKLIST.*` 當成 closure 狀態的權威來源
3. 把 open 的 `ai-ready` issues 視為 checklist gaps 的窄執行切片
4. 把 `docs/PROGRESS.md` 與 `pages/progress.html` 視為公開摘要層
5. 把 README 的 contributor 指引視為 Markdown 文案；README 只需要指向 GitHub issue 清單，不在那裡精選 starter issues
6. 把 `pages/index.html` 與各語系 landing pages 中的 contributor issue 連結視為公開的 curated issue 入口，並在 planning sync 時一起刷新

這樣可以讓 roadmap、implementation closure、task queue、以及公開進度頁保持一致，而不會讓任何一個表面被迫承擔過多角色。
