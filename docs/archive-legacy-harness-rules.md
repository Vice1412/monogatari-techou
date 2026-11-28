# 舊版 Harness 規則與歷史考據歸檔（2026-11-28 退役）

> **本檔是歷史歸檔，不是現行規範，亦不會被 AI 自動載入。**
> 2026-11-28 經使用者裁定，本專案全面固定於 **Antigravity** 環境開發，不再使用舊工具（DeepSeek Harness / WorkBuddy），並解除「不得修改 `GEMINI.md` 原文」之限制。
> 為根治三代規則檔（`GEMINI.md` + `AGENTS.md` + `.agents/rules/`）重複載入近 58 KB 及 `AGENTS.md` 超出 Antigravity 單檔 24 KB 上限遭截斷的問題：
> - 根目錄 `AGENTS.md`（31.1 KB）與 `CODEBUDDY.md`（9.3 KB）正式退役移除；
> - 現行有效規範已合併重整為常駐核心憲法 **`GEMINI.md`** 與 `.agents/rules/` 下的三份按需載入細則（`10-ui-and-copy.md`、`20-code-and-tests.md`、`30-rulebooks.md`）；
> - 原 `AGENTS.md` 中具查考價值的**已結案戰役與歷史文件考據**完整留存於下，供日後追溯。

---

## 1. Emoji 正則檢出率實測基準（2026-10-03 歷史紀錄）

早期 `GEMINI.md` 規則五.1 原始正則為 `[\uD83C-\uDBFF\uDC00-\uDFFF]`，僅能命中代理對（U+1F000 以上），完全漏掉 BMP 平面 Emoji。
2026-10-03（哨兵遷移前）對全站源碼實測：
- 原始正則檢出：**41 行 / 98 次**
- 修正版正則檢出：**149 行 / 282 次**
- 原始檢出率僅 **27.5%（按行）／34.8%（按次數）**——此即早期多次宣稱「零 Emoji 通過」卻仍有大量殘留的根因。

> 單位備註：PowerShell `Select-String` 預設每行只回傳一筆（行數），加 `-AllMatches` 才回傳每個匹配（次數）。現已全面改由 `npm run test:emoji`（`tests/emojiScan.test.mjs`）自動掃描 `src/` 與 `shared/`。

---

## 2. `\u26A1`（閃電符號）語意哨兵結構化遷移始末（2026-10-04 已結案）

攻擊性咒語早期曾以閃電 Emoji（`U+26A1`）作為名稱後綴，供程式以 `.includes(...)` 判定攻擊性咒語。該隱式約定已於 2026-10-04 廢除：
- **資料層**：改由 `src/features/npc-workshop/data/spells.js` 的 `SPELLS_DATA[...].isOffensive === true` 結構化欄位承載；判定入口 `isOffensiveSpell(name)` 先做舊哨兵相容，再查結構化欄位。
- **舊存檔遷移**：`npcEngine.js` 的 `migrateSpellSentinel()`／`migrateNpcState()` 正規化技能名稱、咒語書選項、已選咒語與物種咒語鍵，並為舊資料補上 `spellData.isOffensive`。
- **原始碼零 Emoji 字面量**：相容判定路徑（`spells.js`、`npcEngine.js`、`skillFormulaEvaluator.jsx`）一律改用 Unicode 跳脫序列 `'\u26A1'`，由 `npm run test:sentinel` 的 H 區段守門。

---

## 3. 兩份歷史文件的判讀考據（已於 2026-10-04 加註警告）

### A. `PROJECT_SPEC.md` —— 已過時（歷史願景文件）
- §4 描述深色石板底（`bg-zinc-950` / `#0c0d0e`）——實際全站為羊皮紙暖色調（`#fbf7ee` / `#3c2415` / `#d6c7ab`）。
- §3 將 `dice-roller` 列為「模塊 4」——實際第四個章節是 `clocks`（命刻記錄）；骰子為全域浮動彈窗 `DiceRollerModal`。
- §3 所列 `src/types/`、`src/utils/storage.js`、`src/utils/exportImport.js`、`JRPGSelect.jsx` 在實際源碼中不存在。
- §2 混寫 `lucide-react` 與 Game-Icons.net——已於 2026-10-04 裁定切分：`lucide-react` 僅限純功能性控件，敘事槽位一律 `react-icons/gi`。

### B. `PROJECT_CHANGELOG.md` —— 早期合規宣稱不實
- 檔內三處（`:51`／`:88`／`:119`）宣稱「零 Emoji 合規」，實測當時仍有 98 處代理對 Emoji，真正清零時間為 2026-10-04 技術債三階段完成後。此為「嚴禁引用歷史報告作為現況結論」之實證。

---

## 4. 規則檔歷次搬遷紀錄（2026-10-04 ～ 2026-11-28）

| 時間 | 動作 | 原因 |
|---|---|---|
| 2026-10-04 | 拆出 `docs/agents-changelog.md` | `AGENTS.md` 達 68,142 bytes 超出舊 harness 65,536 bytes 上限，尾端最新紀錄遭截斷 |
| 2026-10-05 | 拆出 `docs/decisions.md`（36 KB） | 決策過程佔全檔 54%，擠壓規則本體 |
| 2026-10-20 | 將已結案索引搬入 `docs/decisions.md` 開頭 | 附錄隨決策單向膨脹 |
| 2026-10-21 | 操作手冊搬入 `docs/rulebooks.md`、狀態快照搬入 `docs/state.md` | 確立「會變的數字與特定任務手冊不進常駐規則」 |
| **2026-11-28** | **退役 `AGENTS.md` 與 `CODEBUDDY.md`，合併重組為精簡版 `GEMINI.md` ＋ `.agents/rules/` 按需載入三檔** | **專案純化為 Antigravity 環境；消除三代規則重複載入（58 KB 降至常駐 ~7 KB）與 Antigravity 24 KB 單檔截斷** |
