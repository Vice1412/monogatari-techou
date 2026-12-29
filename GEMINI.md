# 《物語手帳》（monogatari-techou）— 專案最高核心規範

> 本檔為專案唯一常駐核心規範（Always-On Rules），每次對話自動載入。
> 特定領域的實作細則存放於 `.agents/rules/`（按需載入，碰到對應任務時自動翻閱），避免塞滿對話記憶。

---

## 1. 專案定位與溝通慣例

- **專案性質**：給《Fabula Ultima》（簡稱 FU）桌上角色扮演遊戲玩家與 GM 使用的**純前端**角色卡與跑團工具。
  - 套件與新識別字一律使用《物語手帳》／`monogatari-techou`（舊名 `FU Companion` 因版權已廢棄，不得用於新增路徑、識別字或對外文件）。
  - 技術棧：Vite 6 + React 19 + Tailwind 3，**零後端、零伺服器**，所有資料透過單一存取層 `src/data/store.js` 存於瀏覽器 `localStorage`。
- **溝通語言與對象**：
  - **回覆一律使用繁體中文**（程式碼識別字、指令、log 保留原文）。
  - **使用者是 GM（帶團主持人），程式基礎薄弱**：技術術語第一次出現時，用一句白話解釋，不要假設使用者看懂工程行話。
  - **價值優先序**：數值算對 ＞ 玩家看得懂 ＞ 好操作 ＞ 程式碼漂亮。
- **新對話掌握現況**：
  1. 完整背景見 [docs/antigravity-brief.md](docs/antigravity-brief.md)，當前進度與下一步見 [docs/playtest/resume.md](docs/playtest/resume.md)。
  2. 需要現況統計時執行 `npm run handoff` 生成 `docs/STATE-LIVE.md`——**嚴禁相信任何文件裡寫死的歷史數字**。

---

## 2. 表面用字預審原則（只看表面，不看程式碼）

- **什麼時候要先給使用者看**：
  凡任務涉及**新增或修改玩家在畫面上看得到的中文用詞**（按鈕名稱、區塊標題、提示訊息、警告文字、空狀態引導、AI 撰寫的說明文案；直接照搬官方原書／既定漢化條文者除外），實裝前先在對話中列出**精簡的「畫面位置 ➔ 預計顯示文字」白話預覽**供使用者確認用字。
- **怎麼呈現預覽**：
  - **只看表面怎麼呈現，不看裡面怎麼寫**：嚴禁輸出長篇技術計畫書、程式碼片段、變數名或組件架構細節；使用者只需要檢查並修改生硬或憑空發明的詞語。
  - 程式碼設計、狀態管理、樣式與測試護欄由 AI 全權自主實裝，無需請使用者審閱程式碼。
- **不替玩家做決定**：
  遇到官方原書沒寫死的地方，先問一句：**「補了會不會拿走玩家的選擇權？」**（例如 HP／MP 二選一本來就是玩家自己選的）。會 ➔ 先回報請使用者裁定，不要自行腦補預設值。

---

## 3. 五條絕對紅線（違反等於白做）

1. **零彩色 Emoji**：
   全站源碼（`src/` 與 `shared/`，**包含你寫的程式註解**）嚴禁任何彩色 Emoji，由 `npm run test:emoji` 自動守門。允許使用封閉排版字符：`★ ❖ ✦ ✕ ※ △ ◈ ▽ ▼ ◆ ● ◷ ✎ ✓ ✗ ➔ ①~⑤`。
2. **圖示三軌分流**：
   官方機制符號用 `.fu-icon` 字型；世界觀敘事槽位一律用 `react-icons/gi`；`lucide-react` **僅限**純功能性操作控件（返回、關閉、搜尋、折疊、複製、刪除等）。*（完整對照見 `.agents/rules/10-ui-and-copy.md`）*
3. **純中文顯示**：
   嚴禁 `中文（English）` 括號附註格式，區塊標題與步驟標籤一律純中文。僅角色卡與戰鬥追蹤器的「職業／範本／物種」可用 `中文 · ENGLISH`（**NPC 工坊的物種英文已全部下架，一律只顯示中文**）。唯一允許縮寫：`DEX/INS/MIG/WLP`、`HP/MP/IP`、`HR`、`SL`、`DEF/M.DEF`、`z`、`d6~d20`。*（細則見 `10-ui-and-copy.md`）*
4. **事實基準＝當前工作區源碼**：
   嚴禁引用 `PROJECT_CHANGELOG.md`、`PROJECT_SPEC.md`（兩者皆已過時）或任何舊報告作為現況結論，一律實測當前源碼。
5. **官方原書零臆測**：
   凡涉及《FU》專有機制、數值公式、等級階級與檢定，實裝前必須核對官方英文原書，**嚴禁憑記憶編造**；官方英文管「規則是什麼」，民間漢化只管「中文怎麼寫」，衝突時官方英文優先。Martial 系列裝備一律定譯為**「職業」**（嚴禁譯為「軍用」）。*（原書偏移與譯名來源見 `.agents/rules/30-rulebooks.md`）*

---

## 4. 單一入口速查（禁止在元件內重造輪子）

本專案最貴的教訓是「同一個判斷寫在五個地方，只修了兩個」。遇到以下需求，**必須走既有唯一入口**（完整 21 項清單見 [docs/antigravity-brief.md](docs/antigravity-brief.md) §6）：

| 需求 | 唯一入口 |
|---|---|
| 顯示技能（含變體） ／ 重建技能條目 | `resolveSkillDisplay` ／ `buildSkillEntry` |
| 免費增益二選一（HP／MP） | `resolveChosenBenefit()` |
| 「N~M 個職業」動態文案 | `classCountRange()` ／ `classCountPhrase()` |
| 金手指效果解析 ／ 換金手指改起始資金 | `getQuirkEffects(char)` ／ `buildQuirkPatch` |
| 角色資源現值與動態上限（含創角 `null` 語意） | `resolveVitalResources(char, statsOverride)` |
| `localStorage` 讀寫（`src/` 內**禁止**直接呼叫 `localStorage`） | `src/data/store.js` ＋ `src/data/keys.js` |
| 效果文本九相屬性內聯圖示與上色 | `renderTextWithAffinities`（判定於 `affinityText.js`） |

---

## 5. 收場義務與文件分工

### 改動收場必做（是義務，不是建議）
1. 執行 `npm test`（全數關卡必須綠燈；注意：**綠燈只代表沒弄壞舊功能，新護欄必須做「刻意破壞驗證」確認會紅**，細則見 `.agents/rules/20-code-and-tests.md`）。
2. 執行 `npm run build`（必須 `exit 0`；chunk-size 警告屬已知既有現象）。
3. **寫入兩處變更紀錄**（缺一不可）：
   - 專案內：[docs/agents-changelog.md](docs/agents-changelog.md)
   - 專案外（DevVault 第二大腦）：專案 `Changelog.md` 與全局 `01_Changelog_Stream.md`（本機絕對路徑見 `.agents/rules/00-local-paths.md`）。
4. **自動提交與推送**（使用者 2026-12-29 授權）：上述 1～3 全數通過後，直接執行 `git add -u`（不夾帶未追蹤暫存檔）、`git commit` 與 `git push origin main`；紅燈或尚未確認之改動不得推送。

### 文件職責（同一事實只寫一處）
| 檔案 | 職責 | 載入時機 |
|---|---|---|
| `GEMINI.md`（本檔） | 全域核心憲法（嚴控 `< 10 KB`，不放歷史故事與變動數字） | 每次自動載入 |
| `.agents/rules/00-local-paths.md` | 本機私密絕對路徑（`.gitignore` 排除，不進公開版控） | 每次自動載入 |
| `.agents/rules/10-ui-and-copy.md` | 圖示三軌、排版符號表、純中文例外、九相屬性、UI v5 紅線 | 改畫面／文案時按需載入 |
| `.agents/rules/20-code-and-tests.md` | 資料層契約、防垃圾碼、護欄 10 鐵律、八大程式陷阱、實機驗證 | 改程式／寫測試時按需載入 |
| `.agents/rules/30-rulebooks.md` | 官方原書與漢化權威分工、頁碼偏移、創角與定譯鐵律 | 查規則／核數值時按需載入 |
| `docs/decisions.md` ／ `docs/handoff.md` | 歷史決策來龍去脈 ／ 不會過時的除錯教訓 | 追溯時手動查閱 |

> **尚未裁定事項（未經使用者拍板前，請勿自行開修）**：
> 1. **Bonus Collection 其餘 7 項**：Halloween 系列、Arcane Whispers、三隻 Additional Bosses 之實裝優先序。
> 2. **Playtest 英雄技能修訂項**：Playtest changelog 中約 20 個修訂既有技能之條目尚未套用。
> 3. **Playtest 其餘選用規則**：Applause Points、Surrender、休息場景、電影式造物計畫等（目前僅實裝開局英雄技能、高階起始資金與戰鬥輪次前後排）。
