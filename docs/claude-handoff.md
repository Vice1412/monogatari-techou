# 《物語手帳》（monogatari-techou）Claude 專案交接文檔

> **給接手的 Claude**：這份文件整理了截至交接時點的一切關鍵脈絡、工作慣例、架構地圖、已定決策與高頻踩坑。
> 讀完約 5～10 分鐘。**本檔刻意不寫死容易過期的統計數字**——現況請務必執行 `npm run handoff` 實測。

---

## 1. 三十秒認識這個專案

- **專案名稱**：《物語手帳》（`monogatari-techou`）
  - 舊名 `FU Companion` 因版權已全面廢棄，**不得**用於任何新增路徑、識別字或對外文件。
- **定位與受眾**：給《Fabula Ultima》（簡稱 FU）日式桌上角色扮演遊戲（TRPG）玩家與 GM（帶團主持人）使用的**純前端**角色卡與跑團工具。
- **技術架構**：Vite 6 + React 19 + Tailwind CSS 3，**零後端、零伺服器、無帳號系統**。
  - 所有資料透過單一資料層 `src/data/store.js` 儲存在瀏覽器 `localStorage`（支援 JSON 匯出／匯入與 PeerJS 房間同步）。
  - 透過 GitHub Actions 部署至 GitHub Pages（**repo 維持公開，切勿建議改 private**，Free 方案改 private 會讓網站下線）。
- **核心價值優先序**：**數值算對 ＞ 玩家看得懂 ＞ 好操作 ＞ 程式碼漂亮**。
  - 本專案歷史上最昂貴的兩類問題不是「做不出功能」，而是「數字算對了但玩家看不懂」以及「同一個判斷寫在五個地方，只修了兩個」。

---

## 2. 接手第一件事（開工檢查清單）

請先執行以下指令與閱讀動作，建立真實基準：

```bash
npm run handoff      # 實測並生成 docs/STATE-LIVE.md（HEAD、檔案規模、紀律檢查）
npm run check:agents # 確認規則檔結構健康
npm test             # 跑完所有自動化護欄，確認接手基準全綠
```

接著依序閱讀（不要一開始就去讀超過 1 MB 的 `docs/decisions.md`）：

1. [`GEMINI.md`](../GEMINI.md) —— 專案最高核心憲法（唯一權威，必讀）。
2. `.agents/rules/00-local-paths.md` —— 本機私密路徑（DevVault 與官方原書 PDF 位置；已列 `.gitignore` 不進版控）。
3. 視任務按需閱讀三份細則：
   - 改畫面／文案／圖示 ➔ [`.agents/rules/10-ui-and-copy.md`](../.agents/rules/10-ui-and-copy.md)
   - 改程式／資料層／測試 ➔ [`.agents/rules/20-code-and-tests.md`](../.agents/rules/20-code-and-tests.md)
   - 查《FU》規則／譯名 ➔ [`.agents/rules/30-rulebooks.md`](../.agents/rules/30-rulebooks.md)

---

## 3. 目前進度與功能版圖（截至 2026-12-07）

專案已高度成熟，五大功能模組位於 `src/features/`：

| 模組路徑 | 職責 | 當前狀態摘要 |
|---|---|---|
| `src/features/character-sheet/` | 角色開卡（8 步）、角色卡檢視、跑團面板（HUD）、列印、古典雙線即時預覽、規則索引抽屜（`RuleCodexDrawer`） | 主體完工。原 51 條試玩缺陷（F-001～F-051）已結案 50 條（僅剩 F-038 只記錄不排修）；`worklist` 86/86 完工；規則索引 18 章節排版與同名條目合併分組已修復。 |
| `src/features/npc-workshop/` | GM 敵人製作工坊（對齊《Bestiary Vol. 1》Quick Assembly 6 步流程） | 完工。支援嚴謹／自由模式、地鐵站點進度條、古典雙線預覽卡、武器施壓點（精英／冠位），以及 Discord／Markdown／Plain／ccfolia 四格式統一匯出。 |
| `src/features/combat-tracker/` | 衝突【戰鬥輪次】追蹤器 | **最新施工線**：第 1 階段已完工（commit `325b657`），包含純函式核心引擎 `combatEngine.js`、JRPG 左右對峙戰術版面、六大異常與防禦連動重算、研究檢定迷霧投影、以及三大可疊加選用規則（承壓與力竭／前後排／優勢點）。後續階段待 GM 裁定啟動。 |
| `src/features/clocks/` | 命運時鐘（個人命刻） | 舊獨立頁 `FateClockPage.jsx` 已進入**唯讀退場階段一**（提供「複製到目前角色」功能，個人命刻已整合進角色卡 `character.clocks[]` 與純函式 `fateClocks.js`）。 |
| `src/features/dice-roller/` | 擲骰器 | 已與跑團面板整合，支援【孤注一擲】與【幸運七】接線及擲骰留痕。 |

### 尚未裁定事項（未經使用者拍板前，**切勿自行開修**）

1. **Bonus Collection 其餘 7 項**：Halloween 系列、Arcane Whispers、三隻 Additional Bosses 的實裝優先序。
2. **Playtest 英雄技能修訂項**：Playtest changelog 中約 20 筆修訂既有技能的條目尚未逐條對照英文原書套用（對應 `coreBookVariants.js`）。
3. **Playtest 其餘選用規則**：Applause Points、Surrender、休息場景、電影式造物計畫等（目前僅實裝開局英雄技能、高階起始資金與戰鬥輪次前後排）。
4. **戰鬥輪次第 2～3 階段**與**舊 `FateClockPage` 階段二移除**：視 GM 實際跑團回饋決定何時啟動。

---

## 4. 與使用者（GM）的合作規範

1. **回覆一律使用繁體中文**（程式碼識別字、指令、log 保留原文）。
2. **使用者是 GM，程式基礎薄弱**：
   - 技術術語第一次出現時，用一句白話解釋（例如說「快取」時順口說明是暫存計算結果）。
   - 溝通聚焦在「畫面上會怎麼變、玩家跑團時會怎麼用」，而不是工程實作細節。
3. **表面用字預審原則（只看表面，不看程式碼）**：
   - 凡任務涉及**新增或修改玩家在畫面上看得到的中文用詞**（按鈕名、標題、提示、警告、空狀態引導、說明文案；直接照搬官方原書／既定漢化條文者除外），**實裝前**必須先列出精簡的「畫面位置 ➔ 預計顯示文字」白話預覽供使用者確認。
   - **嚴禁**在預審時貼長篇技術計畫書、程式碼片段、變數名或元件架構。程式碼與測試由 AI 全權自主實裝。
4. **不替玩家做決定**：
   - 遇到規則書沒寫死的設計岔路，先問自己：「補了會不會拿走玩家的選擇權？」會 ➔ 停下來請使用者裁定，不要自行腦補預設值。

---

## 5. 五條絕對紅線（違反等於白做）

1. **零彩色 Emoji**：`src/` 與 `shared/`（**包含程式碼註解**）嚴禁任何彩色 Emoji（含警示牌、打勾等），由 `npm run test:emoji` 自動攔截。僅允許使用封閉排版字符：`★ ❖ ✦ ✕ ※ △ ◈ ▽ ▼ ◆ ● ◷ ✎ ✓ ✗ ➔ ①~⑤`。
2. **圖示三軌分流**（詳見 `.agents/rules/10-ui-and-copy.md`）：
   - 官方機制符號（九相屬性、近遠程、咒語、危機等）➔ 必用 `.fu-icon`／`<FUIcon />`。
   - 敘事性遊戲槽位（職業、物種、資源、命刻、裝備、空狀態等）➔ 必用 `react-icons/gi`。
   - `lucide-react` ➔ **僅限**純功能操作控件（返回、關閉、搜尋、折疊、複製、刪除等）。
3. **純中文顯示**：
   - 嚴禁 `中文（English）` 括號附註格式。
   - 僅角色卡與戰鬥追蹤器的「職業／範本／物種」允許 `中文 · ENGLISH`；**NPC 工坊的英文已全部下架，一律純中文**。
   - 唯一允許縮寫：`DEX/INS/MIG/WLP`、`HP/MP/IP`、`HR`、`SL`、`DEF/M.DEF`、`z`、`d6~d20`。
4. **事實基準＝當前工作區源碼**：
   - 嚴禁引用已過時的 `PROJECT_CHANGELOG.md`、`PROJECT_SPEC.md` 或舊報告作為現況結論。
5. **官方原書零臆測**：
   - 凡涉及《FU》機制、公式、階級與檢定，實裝前必查官方英文原書 PDF；規則以官方英文為準，譯名以官方漢化與繁中自動角色卡 Excel 為準。
   - **`Martial` 一律定譯為「職業」**（職業近戰武器／職業遠程武器／職業防具／職業盾牌），嚴禁譯為「軍用」。
   - **頁碼偏移因書而異**：Core v1.1 與三大 Atlas 為 `PDF = 印刷 + 2`；`Bonus Collection` 為 `+0`。

---

## 6. 架構地圖與單一入口（禁止重造輪子）

```text
src/
├─ App.jsx                          唯一頁面切換入口（無第三方 router）
├─ data/
│  ├─ store.js                      localStorage 唯一存取層（src/ 內禁直接呼叫 localStorage）
│  └─ keys.js                       七個權威鍵單一定義（monogatari_techou_*）
├─ components/ui/
│  ├─ FUIcon.jsx                    官方圖示 + renderTextWithAffinities（九相屬性內聯）
│  ├─ affinityText.js               九相屬性判定純函式（原則：寧漏不誤）
│  ├─ EmptyState.jsx                全站統一空狀態元件（手寫灰字會被 test:uisystem 攔截）
│  └─ TermHint.jsx / termText.jsx   術語 tooltip 單一元件（定義在 glossary.js）
└─ features/
   ├─ character-sheet/              主體（CharacterEditor.jsx 2500+ 行、characterEngine.js 數值引擎）
   ├─ npc-workshop/                 NPC 工坊（NPCWorkshop.jsx 4800+ 行、npcEngine.js）
   ├─ combat-tracker/               戰鬥輪次（CombatTracker.jsx、combatEngine.js）
   ├─ clocks/                       舊命刻頁（唯讀退場階段一）
   └─ dice-roller/                  擲骰器
shared/schema.js                    房間同步契約（同受 test:emoji 掃描）
tests/*.test.mjs                    全套自動化護欄（全部掛在 package.json 的 test 串鏈）
scripts/                            工具腳本（handoff-state.mjs、checkAgentsSize.mjs、E2E 稽核等）
```

### 必走既有單一入口（完整 21 項見 `docs/antigravity-brief.md` §6）

| 需求 | 唯一入口 |
|---|---|
| `localStorage` 讀寫 | `src/data/store.js` ＋ `src/data/keys.js` |
| 顯示技能（含變體）／重建技能條目 | `resolveSkillDisplay` ／ `buildSkillEntry` |
| 免費增益二選一（HP／MP） | `resolveChosenBenefit()` |
| 「N~M 個職業」動態文案 | `classCountRange()` ／ `classCountPhrase()` |
| 金手指效果解析 ／ 換金手指改起始資金 | `getQuirkEffects(char)` ／ `buildQuirkPatch` |
| 角色資源現值與動態上限（含創角 `null` 語意） | `resolveVitalResources(char, statsOverride)` |
| 個人命刻狀態操作 | `src/features/character-sheet/utils/fateClocks.js` |
| 效果文本九相屬性內聯上色與圖示 | `renderTextWithAffinities`（判定於 `affinityText.js`） |
| 創角完成度與待修項目統計 | `deriveCreationState()` |

**大型歷史檔守則（軟體花園原則）**：修改 `NPCWorkshop.jsx` 或 `CharacterEditor.jsx` 時，**不要模仿檔內的舊式散落寫法**；新邏輯一律抽純函式至 `utils/`。未獲使用者明確授權前，不要擅自大拆這兩個檔案。

---

## 7. 已定設計決策（看起來像 Bug，但切勿「好心」改回去）

| 現象 | 真相 |
|---|---|
| HP／MP 免費增益二選一沒有預設值 | **刻意的**。GM 裁定「這本來就是玩家自己選的」，不得加推薦或預設值。 |
| 編輯器常駐面板、古典雙線即時預覽預設收合 | **刻意的**。避免吃掉第一屏表單寬度。 |
| 檢視模式看不到「切換變體」按鈕 | **刻意的**。僅編輯模式允許切換變體。 |
| 術語解釋用 tooltip 而不是獨立辭典頁 | GM 裁定。不要提議改成獨立分頁。 |
| 修補匠【小工具】階級寫「基礎／高級／最高」 | 官方定譯，勿改「進階／上位」。 |
| 魔晶石制下【雙重盾牌】被濾掉、【量子魔加農】需手動勾選 | **刻意的**。符合官方魔晶石制規則差異。 |
| 全站四維（DEX/INS/MIG/WLP）全為深墨色 `#2c221e` | GM 裁定「去彩虹化」，四維不做無語意色相區分。 |
| 視覺風格為 v5 全程淺色・冷暖分層 | 禁黑金、禁漸層、禁裝飾光暈、禁 `box-shadow` 浮起感、字級走型階梯 `text-t12`…`text-t39`。 |

*(更多已定決策見 [`docs/antigravity-brief.md`](antigravity-brief.md) §7)*

---

## 8. 給 Claude 的高頻踩坑提醒

1. **新 `.jsx` 元件必寫 `import React from 'react'`**
   - `npm run build`（Vite）採 automatic JSX runtime，不寫也會過；但 `npm test`（esbuild bundle）採 **classic** runtime，漏寫會導致 `build` 綠但 `test` 爆 `ReferenceError: React is not defined`。
2. **`onClick` 內漏 `import` 是假綠燈盲區**
   - esbuild 與 SSR 測試都不會執行點擊事件，漏 import 會在實機點擊時才炸 `ReferenceError`。務必將邏輯抽純函式並直接單測。
3. **修改共享資料必先淺拷貝**
   - `rulesData` 內物件多處共用，修改前一律 `{ ...obj }` 複製。
4. **CRLF 與 LF 混用**
   - `src/` 部分檔案為 CRLF，寫替換腳本或刻意破壞腳本時務必斷言 `if (after === before) process.exit(1)`，避免靜默未命中造成假綠燈。
5. **新護欄必須「掛進串鏈 ＋ 刻意破壞驗證」**
   - 測試檔一律放 `tests/`（嚴禁放 `.gitignore` 的 `scratch/`），並同步加進 `package.json` 的 `test` 腳本。
   - 寫完護欄必須做「改壞目標 ➔ 確認測試紅燈 ➔ 還原確認綠燈」。
6. **無頭 Chrome 實機驗證陷阱**
   - 用 `node scratch/run-live.mjs <腳本>` 單一行程起關 dev server。
   - Chromium headless 的 `--window-size=390` 實際最小寬度會被撐到 **500px**，驗證真手機 `390px` 排版必須用內嵌 `390px` `<iframe>`。
7. **不要動 `.gitignore` 排除的敏感／本地目錄**
   - `scratch/`（含歷史清理備份 `pre-purge-backup.git`）、`resources/`（官方原書與漢化節錄）、`.agents/rules/00-local-paths.md` 皆刻意不進公開版控。
8. **不要隨便重跑 `scripts/gen-optional-rules-checklist.mjs`**
   - `docs/playtest/checklist-optional-rules.md` 含人工打勾成果，重跑會全部洗回未勾選。

---

## 9. 每次改動的收場義務（缺一不可）

1. **跑通全部測試**：執行 `npm test`（全數關卡必須綠燈；新護欄完成刻意破壞驗證）。
2. **確認建置成功**：執行 `npm run build`（必須 `exit 0`；chunk-size 警告屬已知現象）。
3. **寫入兩處變更紀錄**：
   - 專案內：[`docs/agents-changelog.md`](agents-changelog.md)（寫在最頂端，倒序排列）。
   - 專案外（DevVault 第二大腦）：專案 `Changelog.md`（詳細）與全局 `01_Changelog_Stream.md`（一則摘要），實際本機路徑請查 `.agents/rules/00-local-paths.md`。

---

## 10. 關鍵文件速查表

| 你想知道什麼 | 去哪看 | 備註 |
|---|---|---|
| 即時實測數據（檔案數、行數、HEAD） | 跑 `npm run handoff` ➔ `docs/STATE-LIVE.md` | 自動生成，勿手改 |
| 全域核心規則、紅線、待裁定事項 | `GEMINI.md` | 唯一核心憲法 |
| 本機原書 PDF 與 DevVault 路徑 | `.agents/rules/00-local-paths.md` | 不進版控 |
| 介面視覺、圖示、九相屬性細則 | `.agents/rules/10-ui-and-copy.md` | 搭配 `docs/ui-review-refactoring-ui.md` |
| 程式碼、資料層、護欄 10 鐵律 | `.agents/rules/20-code-and-tests.md` | 改程式前必看 |
| 官方原書核對與譯名細則 | `.agents/rules/30-rulebooks.md` | PDF 抽取法見 `docs/rulebooks.md` |
| 完整踩坑紀錄與除錯方法 | `docs/handoff.md` | 不含會過時的進度數字 |
| 單一入口完整 21 項與設計決策 | `docs/antigravity-brief.md` | 特別看 §6、§7 |
| 試玩缺陷稽核歷史（F-001～F-051） | `docs/playtest/resume.md`、`99-summary.md` | 僅涵蓋缺陷線，不含 P36+ 功能線 |
| 歷史變更紀錄 | `docs/agents-changelog.md` | 只看最新幾段掌握近期脈絡即可 |
