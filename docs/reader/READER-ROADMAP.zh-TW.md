# Mycel Reader MVP 路線圖

[English](READER-ROADMAP.en.md) · [繁體中文](READER-ROADMAP.zh-TW.md) · [简体中文](READER-ROADMAP.zh-CN.md)

**草案 v0.1 · 2027-01-01 至 2027-02-28 · 目標版本 `mycel-reader v0.1.0`**

讀者能否比較兩段文字、說明自己讀的是誰認可的版本，並離線驗證引文？用《道德經》第一章和 Mycel 協定規格的修訂歷史來測試。公開展示應讓訪客免安裝、免註冊，也無須操作命令列。

R0–R7 獨立追蹤 Reader 提案。[核心路線圖](../project/ROADMAP.zh-TW.md)與[實作清單](../development/IMPLEMENTATION-CHECKLIST.zh-TW.md)中的 M3、M4 照常推進。日期、資源分配及版本標記均為預估，待 R0 盤點 API 後再評估。

## 里程碑與驗收

| 2027 年 | 工作與預估工時 | 驗收方式 | Reader 版本 |
| --- | --- | --- | --- |
| 1/1–1/7 | **R0 · 基礎建設**（12–20 小時）。記錄架構與技術選型，盤點 Core API，定義 Reader API 並建立 CI。核對三個底本的來源與授權，匯入規格修訂紀錄，建立兩個虛構團體，釐清認可版本的選擇規則。 | 一條啟動指令即可啟用環境，API 能傳回兩組文本及來源。 | — |
| 1/8–1/14 | **R1 · 閱讀**（16–24 小時）。提供文本、章節與版本導覽、固定連結、響應式版面、明暗主題、繁中與英文介面。 | 讀者能直接開啟指定版本的連結閱讀，無須操作命令列。 | alpha.1 |
| 1/15–1/21 | **R2 · 比較**（16–24 小時）。提供行內與並排比較，標出區塊和 Unicode 字元差異，可跳到下一處差異或忽略標點。 | 分享連結能重現相同的比較結果與設定。 | — |
| 1/22–1/28 | **R3 · 歷史**（20–32 小時）。從時間軸與修訂關係圖查看父子版本、作者、編輯者及差異。 | 追溯分支與合併，區分有紀錄的數位修訂與推測的古籍傳承。 | alpha.2 |
| 1/29–2/4 | **R4 · 驗證與引用**（24–40 小時）。顯示完整性與簽章詳情，支援複製引文與匯出驗證資料包。 | 離線驗證、辨識內容變動，區分證據不足與驗證失敗。簽章有效本身無法證明古籍的歷史真實性。 | — |
| 2/5–2/11 | **R5 · 治理視角**（20–32 小時）。確認認可規則後，顯示各治理設定下的認可版本、待審提案及理由，加入回歸測試。 | 比較同一份歷史下的兩種決定，解釋分歧，明示尚無共識或沒有合格候選版本的情況。 | beta.1 |
| 2/12–2/18 | **R6 · 公開展示**（12–20 小時）。加入操作導覽、來源說明與 README 連結，檢查瀏覽器相容性、無障礙與隱私。 | 新訪客能從公開唯讀網址體驗所有核心任務。 | rc.1 |
| 2/19–2/28 | **R7 · 使用者驗證**（16–24 小時）。觀察至少五位外部讀者，記錄困惑、修正重大問題，完成指南、發行說明與回顧。 | 核對下列目標、記錄落差，決定是否發布及 v0.2 方向。 | v0.1.0 |

## 實作清單

在此追蹤進度。保留既有編號，新增任務時在該階段末尾接續編號。勾選時在該項旁附上提交、測試結果或交付成果的連結。三語版本須同步更新編號、勾選狀態及證據。各階段另有整體驗收條件。

### R0 · 基礎建設

- [x] R0.1 — 列出各項閱讀任務可用的 mycel-core API。 [API 對照（英文）](READER-CORE-API-AUDIT.en.md#r01-core-api-map)
- [x] R0.2 — 列出缺少的功能及對讀者的影響。 [功能缺口（英文）](READER-CORE-API-AUDIT.en.md#r02-gaps-and-reader-impact)
- [x] R0.3 — 以架構決策紀錄說明架構、技術選型與取捨。 [ADR 001（英文）](READER-ARCHITECTURE.en.md)
- [x] R0.4 — 定義 Reader API 的請求、回應與錯誤範例。 [Reader API v1（英文）](READER-API.en.md)
- [x] R0.5 — 建立專案目錄、單一啟動指令及 CI 基本測試。 [啟動與測試（英文）](../../apps/reader/README.md)
- [x] R0.6 — 選定《道德經》第一章的三個底本。 [底本選擇（英文）](DAODEJING-01.en.md#r06-edition-selection)
- [x] R0.7 — 記錄每份底本的來源、轉錄方式與再散布授權。 [轉錄與授權（英文）](DAODEJING-01.en.md#r07-transcription-and-redistribution)
- [x] R0.8 — 匯入協定規格歷史版本，保留原始提交識別碼。 [匯入說明（英文）](../../apps/reader/README.md#protocol-import)
- [x] R0.9 — 建立兩個明確標為虛構、共用同一修訂歷史的團體。 [虛構團體（英文）](../../apps/reader/README.md#fictional-groups)
- [x] R0.10 — 說明認可版本、修訂圖末端與待審提案的區別。 [認可、末端與待審提案實例（英文）](ACCEPTANCE.en.md#r010-reading-the-labels)
- [x] R0.11 — 定義支持、撤回支持與修訂待審時的預期結果。 [支持與待審修訂（英文）](ACCEPTANCE.en.md#r011-support-and-pending-edits)

**驗收條件** · 從乾淨的工作目錄啟動，取得兩組文本及其來源。 [文集驗收（英文）](../../apps/reader/README.md#r0-collection-checks)

### R1 · 閱讀

[alpha.1 · 通過驗收 · 2027-01-01](../../apps/reader/README.md#r1-acceptance)

- [x] R1.1 — 列出兩組文本及來源說明。 [文集目錄（英文）](../../apps/reader/README.md#collection-index)
- [x] R1.2 — 提供章節與規格小節導覽。 [章節導覽（英文）](../../apps/reader/README.md#chapter-and-section-navigation)
- [x] R1.3 — 切換版本並顯示修訂識別碼。 [版本選擇（英文）](../../apps/reader/README.md#select-a-revision)
- [x] R1.4 — 依序顯示區塊，保留標點與分段。 [區塊閱讀（英文）](../../apps/reader/README.md#read-blocks-in-order)
- [x] R1.5 — 提供指定修訂與段落的固定連結。 [段落固定連結（英文）](../../apps/reader/README.md#share-a-fixed-passage)
- [x] R1.6 — 檢查窄螢幕與寬螢幕是否截斷文字。 [螢幕寬度測試（英文）](../../apps/reader/README.md#narrow-and-wide-screens)
- [x] R1.7 — 提供對比清晰的明暗主題。 [明暗主題（英文）](../../apps/reader/README.md#reading-themes)
- [x] R1.8 — 切換英文與繁中介面時保留閱讀位置。 [語言切換測試](../../apps/reader/smoke-language.mjs)
- [x] R1.9 — 版本無法取得時說明原因並提供返回文本清單的方式。 [返回目錄測試](../../apps/reader/smoke-recovery.mjs)

**驗收條件** · 在新的瀏覽器工作階段直接開啟分享段落，無須命令列。

### R2 · 比較

[2027-01-02 · #260](R2-ACCEPTANCE.en.md) · 12 組比較連結在全新瀏覽器工作階段都能重現差異與設定。R2 已驗收，螢幕閱讀器的實際朗讀留待 R6.5 驗證。 行內導覽首尾循環，替換算兩站。並排檢視不提供跳轉。

- [x] R2.1 — 選取兩個版本並標明雙方來源。 [smoke-compare-picker.mjs](../../apps/reader/smoke-compare-picker.mjs) · [#180](https://github.com/MycelLayer/Mycel/pull/180)
- [x] R2.2 — 對齊區塊並標示無法配對的段落。 [compare-blocks.test.mjs](../../apps/reader/compare-blocks.test.mjs)
- [x] R2.3 — 用組合符號與罕見字測試 Unicode 差異比對。 [compare-text.test.mjs](../../apps/reader/compare-text.test.mjs)
- [x] R2.4 — 在行內標出增刪，讓讀者能靠顏色以外的提示辨識。 [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)
- [x] R2.5 — 並排顯示對齊的段落。 [#143](https://github.com/MycelLayer/Mycel/issues/143)
- [x] R2.6 — 可切換是否忽略標點，保留原文。 [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)
- [x] R2.7 — 可跳至上一處或下一處差異。 [#144](https://github.com/MycelLayer/Mycel/issues/144)
- [x] R2.8 — 將兩個版本及比較設定寫入分享連結。 [#224](https://github.com/MycelLayer/Mycel/pull/224) · [#260](R2-ACCEPTANCE.en.md)

**驗收條件** · 重新開啟連結，確認顯示相同差異。

### R3 · 歷史

可擴充的 [Reader 語言登錄](READER-I18N.en.md) 及可移植的切換標籤已合併，支援英文與台灣繁體中文。其餘介面訊息資源遷移及新增語言測試由 [#300](https://github.com/MycelLayer/Mycel/issues/300)–[#306](https://github.com/MycelLayer/Mycel/issues/306) 追蹤。 [#297](https://github.com/MycelLayer/Mycel/issues/297) · [#298](https://github.com/MycelLayer/Mycel/issues/298) · [#308](https://github.com/MycelLayer/Mycel/issues/308)

[Reader SDK](READER-SDK.en.md) · 網頁與原生客戶端共用閱讀規則。R3–R4 分離邏輯，R4–R5 比對結果，R6–R7 驗證網頁整合。MVP 後再評估原生介面。

歷史資料處理函式已能排列有紀錄的版本關係、標出缺少的父版本、區分聲稱與觀測時間，並產生固定版本的比較連結。接下來要串接瀏覽器介面，讓讀者追溯分支並比較合併前的兩個父版本。 [#261](https://github.com/MycelLayer/Mycel/pull/261) · [#264](https://github.com/MycelLayer/Mycel/pull/264) · [#265](https://github.com/MycelLayer/Mycel/pull/265) · [#266](https://github.com/MycelLayer/Mycel/pull/266) · [#223](https://github.com/MycelLayer/Mycel/issues/223) · [#312](https://github.com/MycelLayer/Mycel/pull/312) · [#325](https://github.com/MycelLayer/Mycel/pull/325). 目前已能依資料集、文件及修訂版本成員驗證固定歷史資源的資料封裝；Rust 可解析有順序的已紀錄及未解析的父版本關係。兩者皆不代表歷史真實性或瀏覽器已通過驗收。

- [ ] R3.1 — 依數位修訂紀錄建立時間軸。
- [ ] R3.2 — 繪製修訂關係圖，標明父版本連結。
- [ ] R3.3 — 從任一修訂前往各個可用的父子版本。
- [ ] R3.4 — 顯示作者與編輯者，明示未知欄位。
- [ ] R3.5 — 標示時間來源，區分宣告日期與觀測日期。
- [ ] R3.6 — 分開呈現推測的古籍傳承與有紀錄的修訂。
- [ ] R3.7 — 從兩個歷史節點開啟比較。
- [ ] R3.8 — 測試含分支、合併及缺失父版本的歷史。

**驗收條件** · 追溯合併的兩個父版本並比較段落。

### R4 · 驗證與引用

引文處理函式可將選文綁定固定版本、產生引用並建立證據索引；瀏覽器 UTF-16 偏移量可轉為精確的 Unicode 純量範圍。Rust 與網頁共用 12 組合成引文及驗證狀態案例。介面串接、複製引用、實際重播到引文的證據及離線資料包驗證仍待完成。 [#319](https://github.com/MycelLayer/Mycel/pull/319) · [#320](https://github.com/MycelLayer/Mycel/issues/320) · [#324](https://github.com/MycelLayer/Mycel/issues/324) · [#103](https://github.com/MycelLayer/Mycel/issues/103)

- [ ] R4.1 — 將選取的引文與修訂及區塊識別碼連結。
- [ ] R4.2 — 複製含來源、段落及固定連結的引用。
- [ ] R4.3 — 透過 Core 檢查內容完整性。
- [ ] R4.4 — 驗證簽章並列出簽署金鑰。
- [ ] R4.5 — 區分驗證通過、失敗與證據不足。
- [ ] R4.6 — 顯示證據並說明能據此推論的歷史範圍。
- [ ] R4.7 — 定義驗證資料包清單，列出引文與必要證據。
- [ ] R4.8 — 匯出所選段落的驗證資料包。
- [ ] R4.9 — 停用網路後重新驗證匯出的資料包。
- [ ] R4.10 — 分別測試文字變動、簽章無效及證據缺失。

**驗收條件** · 離線驗證原始資料包，分辨內容遭改動與資料缺失。

### R5 · 治理視角

目前已有僅針對測試資料的驗證，檢查兩個虛構治理設定僅在 View 接納規則上有差異（[#318](https://github.com/MycelLayer/Mycel/pull/318)）。選版矩陣（[#101](https://github.com/MycelLayer/Mycel/issues/101)）及實際切換治理設定驗收仍待完成。

- [ ] R5.1 — 啟用選擇功能前，將 R0 認可規則對應至回歸測試。
- [ ] R5.2 — 列出兩個虛構團體的治理設定與規則。
- [ ] R5.3 — 切換治理設定時維持相同的修訂歷史。
- [ ] R5.4 — 顯示各治理設定認可的版本。
- [ ] R5.5 — 將待審提案與認可版本分開列出。
- [ ] R5.6 — 列出相關證據與規則，解釋選擇理由。
- [ ] R5.7 — 直接比較雙方認可的版本。
- [ ] R5.8 — 說明尚無共識時的情況與現有證據。
- [ ] R5.9 — 沒有合格候選版本時顯示排除理由。

**驗收條件** · 解釋相同歷史下的兩個不同決定，並測試兩種無結果情況。

### R6 · 公開展示

- [ ] R6.1 — 打包兩組文本及來源與授權聲明。
- [ ] R6.2 — 部署免登入、免安裝的唯讀展示。
- [ ] R6.3 — 引導初次造訪者閱讀一段範例。
- [ ] R6.4 — 在支援的瀏覽器檢查指定段落連結與比較功能。
- [ ] R6.5 — 測試鍵盤導覽、焦點順序及標籤可讀性。 實測[案例 04、07](R2-ACCEPTANCE.en.md#cases) 的增刪、位置與總數朗讀。
- [ ] R6.6 — 檢查資料收集、本機儲存與匯出內容的隱私風險。
- [ ] R6.7 — 從 README 連到可運作的展示頁。
- [ ] R6.8 — 以全新的瀏覽器設定完成所有閱讀任務。

**驗收條件** · 確認訪客可從公開網址完成所有核心任務。

### R7 · 使用者驗證與發布

- [ ] R7.1 — 依下方驗證目標準備計時任務。
- [ ] R7.2 — 招募至少五名外部讀者。
- [ ] R7.3 — 逐人記錄耗時、困惑與獨立完成情況。
- [ ] R7.4 — 詢問結尾問題並匿名整理具體需求。
- [ ] R7.5 — 修正重大正確性問題並重測相關任務。
- [ ] R7.6 — 完成使用指南與發行說明，列明已知限制。
- [ ] R7.7 — 記錄回顧、發布決定及 v0.2 優先事項。

**驗收條件** · 對照目標記錄落差，再決定是否發布。

## 範圍與資源

Reader 約需八週，共 136–216 工程小時（每週約 17–27 小時），另計 Core 維護及等待測試者的時間。評估離線驗證、治理與整合風險後，再檢視樂觀的 2 月 14 日、目標的 2 月 28 日及保守的 3 月 31 日三種時程。

建議分配 60% 給 Reader、25% 給 Core 正確性與維護、10% 給文件、5% 給探索。優先處理認可規則、驗證、Reader API、CI、相依套件與回歸問題。暫緩無關的協定擴充，詳見[功能提案原則](../../AGENTS.md#feature-policy)。

MVP 維持唯讀。線上編輯、個人治理設定、任意文件匯入與全文搜尋最早於 v0.2 評估，P2P 操作與協作編輯最早於 v0.3 評估。AI 解讀、原生應用與帳號系統未定。2027 年第一季聚焦閱讀與驗證，後續可探索第二季匯入與發布、第三季協作與治理、第四季同步與散布。

## 使用者驗證

每項任務從提出要求時開始計時。目標為至少 80% 的受測者能獨立完成所有核心任務，發行時沒有已知的重大正確性問題。

- 30 秒內說明 Mycel 的用途，30 秒內找出一處異文。
- 60 秒內追溯指定修訂，60 秒內產生可驗證的引用。
- 10 秒內切換治理視角。

逐一詢問讀者「如果 Mycel 明天消失了，你會失去什麼？」除了完成時間，也記錄具體用途與未滿足的需求。若所有人都說不出會失去什麼，應重新檢視產品假設。
