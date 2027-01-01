# AI_CONTEXT.md：全人關懷失智據點雲端系統 多 AI 協作速查卡

全人關懷失智社區服務據點的雲端系統：一頁一個 `.html`，資料存在 Supabase（需帳號密碼登入），部署在 GitHub Pages，也可裝成手機 App（PWA）。導覽列架構與老庄據點系統（`laozhuang-care` 儲存庫）同一套，但兩邊是**不同的 Supabase 專案**，檔案不可互相直接覆蓋。

## 1. 不可違反的鐵則

1. **舊資料完全相容**：不可改名或刪除既有的 Supabase 資料表與欄位、`daily_work_checklists` 的 `scope_type`／`scope_key` 值、瀏覽器 localStorage 的儲存名稱（本站前綴 `hd`）。要加欄位只能「新增」，並讓程式在欄位不存在時也不會壞。
2. **純前端、零編譯、同層部署**：所有 `.html`、`.js` 放在根目錄同一層，不引入需要 npm／打包工具的套件；外部程式庫只用 CDN。
3. **頁面清單只改 `pages.js`**：首頁卡片、導覽列下拉選單、快速切換列都從 `pages.js`（`window.LZ_REGISTRY`）產生。新增、刪除或改名頁面時改 `pages.js`，不必改 `nav.js`。
4. **金鑰只放 `config.js`**：Supabase 網址、publishable key、Dropbox App key 只在 `config.js`。絕對不可把 service_role key 或任何私密金鑰寫進任何檔案（這是公開儲存庫）。
4-1. **每張資料表都要開保護**：頁面附的建表 SQL 一律 `enable row level security`，規則只給登入者（`to authenticated`），**絕對不可寫 `to anon` 或關閉保護**。分享連結要讓沒登入的人看資料時，一律透過 `share_` 開頭、`security definer` 的資料庫函式（見 `share.js`），不可直接開放資料表給 anon。
5. **個資不進儲存庫**：這是公開儲存庫，不可 commit 真實的個案、照顧者、講師資料，或匯出的 Excel、備份檔、活動照片。範例資料一律用假名。也不可寫成程式裡的內建名單、預設值或備用資料；完整規則見 `AGENTS.md` 最上方。
6. **教案匯入格式不可亂改**：《教案集匯入網頁》的 14 個標準欄位與匯入方式以 `教案集匯入網頁規格說明.md` 為準，改 `教案資料庫.html` 的欄位前先對照它。
7. **語法防呆**：JS 字串內換行一律用 `\n`。改完做 JS 語法檢查（見第 6 節）。
7-1. **改 `reminders.js` 要更新版本號**：`nav.js` 的 `REMIND_SRC = 'reminders.js?v=…'` 與 `備忘錄.html` 載入 reminders.js 的 `?v=` 一起改新（目前 `20261220a`），否則手機與瀏覽器會沿用舊版。
8. **不編造資料**：核銷規定、經費金額、計畫條文、政府表單格式、據點目標內容不可憑空捏造；不確定就問使用者。
9. **多 AI 輪流協作（Claude／Antigravity 等）**：同一時間只讓一個 AI 改。開工前先 `git pull`；改動放在新分支，完成後開 Pull Request 由使用者合併。**禁止 force push**，禁止用舊版整份覆蓋檔案。收工前一定要 commit＋push，並在 `全人關懷據點系統_共用改版指南.md` 補一列紀錄。

## 2. 共用檔案（改功能前先看這裡找對檔）

| 檔案 | 用途 |
|---|---|
| `config.js` | Supabase 連線、Dropbox App key、登入閘門 `requireLogin()`、目前登入者 `currentUserName()` |
| `local-config.js` | 本機版 config：「交接打包」時自動放進 zip 取代雲端版 `config.js`，雲端版不會載入它 |
| `cloud-store.js` | 把原本只存在瀏覽器的設定同步到雲端（`daily_work_checklists`，`scope_type = 'local_sync'`）；要加同步項目改它的 `SYNC_EXACT`／`SYNC_PREFIX` |
| `materials-pick.js`、`cloud-login.js` | 教案資料庫上方的「待用素材」：讀素材收藏（design-db 的 Supabase，另外登入一次）裡用途含「全人」的素材，加入後新增一筆「靈感」或附加到正在看的教案，並在素材的 `used` 記錄用在哪份教案。素材格式看 design-db 的 `materials.js` `clean()`。做法和 `triz-idea-lab` 相同，改 `cloud-login.js` 要同步另一邊。手機和本機版不顯示 |
| `phone-view.js`、`手機顯示設定.html` | 手機精簡檢視：`config.js` 在每頁最前面載入，只在手機作用。只列出勾選的頁面、擋下對雲端的寫入、收起新增與刪除按鈕。設定存 `daily_work_checklists`（`scope_type = 'phone_view'`）。老庄、全人共用同一份，改一邊要同步另一邊。新增「按完成」類的提醒時，要把 scope_type 補進檔內的 `DONE`，否則手機按不了 |
| `pages.js` | 全站設定（`site`）、九大區塊顏色、每頁名稱說明、首頁區塊（`sections`） |
| `nav.js` | 共用置頂導覽列與快速切換列；自動載入 reminders、word-table、goal-tips，並註冊 PWA；頁面在 `注意事項.html` 分頁（iframe）裡時不顯示導覽列 |
| `reminders.js` | 導覽列「提醒」按鈕與選單、提醒中心、必辦閃爍按鈕、「＋ 記一筆」、手機通知（仿老庄版）；備忘錄資料存 `memos`，定期提醒與工作事項存 `daily_work_checklists`（`recurring_tasks`、`recurring_done`、`work_items`、`monthly`…）；另提供 `window.LZ_MEMO` 給行事曆用 |
| `memo.js` | 舊版備忘錄按鈕（2026-12-16 起不再載入，由 `reminders.js` 取代；`pages.js` 的 `site.memo: false`） |
| `goal-tips.js` | 課程與活動區頁面顯示「據點目標提醒」 |
| `case-fields.js`、`options.js` | 個案欄位定義、下拉選項 |
| `share.js` | 分享連結 |
| `office-calendar.js` | 政府辦公日曆、國定假日判斷 |
| `word-table.js`、`readable.css` | Word 式表格（格子直接打字、自動換行、拖曳選取多格、複製乾淨表格到 Word；2027-01-01 起取代 `text-mode.js` 的「文字模式」按鈕）、易讀樣式。表格裡可能打很多字的欄位請用 `<textarea rows="1">`，不要用單行 input |
| `sw.js`、`manifest.json` | 手機 App；`sw.js` **不快取**任何網頁，所以改檔後不用改版本號 |
| `GEMINI.md` | 給 Gemini／Antigravity 的溝通規則（已併入 `AGENTS.md`） |

## 3. 首頁區塊（來自 `pages.js` 的 `sections`）

一、個案與照顧者　二、服務與評估記錄　三、行政與記錄　四、課程與活動　五、人員與志工　六、經費與核銷　七、分享連結　八、報表套印　九、報表與系統

`注意事項.html` 是分頁集合頁（`pages.js` 的 `hub`）：工作檢核、備忘錄、工作注意事項、核銷注意事項，這四頁在 `pages` 標 `inHub: true`，不放首頁。

## 4. 主要 Supabase 資料表（依使用次數）

`course_schedules`、`lesson_plans`、`lesson_categories`、`app_settings`、`system_options`、`schedule_versions`、`expense_ledger_entries`、`lesson_courses`、`cases`、`case_fields`、`lesson_plan_records`、`daily_work_checklists`、`budget_plans`、`memos`、`work_notes`（工作注意事項）等。核銷注意事項存在 `daily_work_checklists`（`scope_type = 'reimburse_notes'`）。歌詞套印也存在這張表（`scope_type = 'lyrics_sheet'`），歌詞不可寫進檔案。健康促進教案資料庫用 `health_routines`（動作分解存在 `steps` jsonb，每個動作的火柴人動作圖存在 `p1`／`p2`）。找某頁用哪張表：在該頁搜尋 `from('` 或 `TABLE =`。

## 5. 容易搞混的頁面

- `年度排課行事曆.html` 與 `年度課程安排行事曆.html` 是兩個不同頁面，改之前確認使用者指的是哪一個。
- `團體活動設計.html`（正式資料）與 `團體活動設計範本.html`（範本）。
- `工作檢核.html`、`工作注意事項.html`、`核銷注意事項.html`、`備忘錄.html` 是從老庄版移植的，改之前可對照 `laozhuang-care` 同名檔；但兩邊資料表不同（全人備忘錄用 `memos`，老庄用 `daily_work_checklists` 的 `quick_todo`），不可直接整份覆蓋。

## 6. 收工前檢查

1. JS 語法檢查：`.js` 檔用 `node --check 檔名.js`；`.html` 把 `<script>` 區塊抽出來檢查（不含 `src=` 的那些）。
2. 改過的 `.html` 確認 UTF-8、CRLF 換行、檔名沒變。
3. 有新增／改名頁面 → `pages.js` 已更新。有改 `reminders.js` → `nav.js` 的 `REMIND_SRC` 與 `備忘錄.html` 的版本號已更新。
4. commit、push 到新分支、開 Pull Request，並在 `全人關懷據點系統_共用改版指南.md` 補一列。

> 網頁上的「AI交接紀錄.html」會直接讀取 GitHub 上的 `AGENTS.md`、`AI_CONTEXT.md` 與共用改版指南來顯示；改版紀錄表的欄位名稱請維持不變，新紀錄一律加在表格最後一列。
