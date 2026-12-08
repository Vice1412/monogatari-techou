# CLAUDE.md — 《物語手帳》（monogatari-techou）Claude 接手入口

> 本檔為 Claude Code 啟動時的自動載入薄入口。
> **同一事實只寫一處**：完整規範以 `GEMINI.md` 為唯一權威，切勿在此複製會過時的數字或長篇細則。

## 接手必讀順序

1. **最高核心憲法**：先讀 [`GEMINI.md`](GEMINI.md)（與使用者溝通方式、表面用字預審、五條絕對紅線、單一入口速查、收場義務、尚未裁定事項）。
2. **本機私密路徑**：讀 `.agents/rules/00-local-paths.md`（不進版控，記載 DevVault 與官方原書 PDF 的本機位置）。
3. **完整交接簡報**：首次接手請讀 [`docs/claude-handoff.md`](docs/claude-handoff.md)。
4. **取得即時現況**：執行 `npm run handoff` 生成 `docs/STATE-LIVE.md`（**嚴禁相信任何文件裡寫死的歷史數字**）。

## 按需載入細則（碰到對應任務時務必先讀）

- 改介面、版面、圖示、中文文案、屬性渲染、空狀態 ➔ 讀 [`.agents/rules/10-ui-and-copy.md`](.agents/rules/10-ui-and-copy.md)
- 改 `src/` 程式、資料層 `store/keys`、寫 `tests/` 護欄、瀏覽器實機驗證 ➔ 讀 [`.agents/rules/20-code-and-tests.md`](.agents/rules/20-code-and-tests.md)
- 核對《Fabula Ultima》官方規則、公式、創角合規、譯名 ➔ 讀 [`.agents/rules/30-rulebooks.md`](.agents/rules/30-rulebooks.md)

## 開工前五秒保命紅線

1. **繁體中文回覆，面對 GM 而非工程師**：技術術語初次出現給一句白話解釋；價值優先序為「數值算對 ＞ 玩家看得懂 ＞ 好操作 ＞ 程式碼漂亮」。
2. **表面用字預審**：凡新增或修改畫面上玩家看得到的中文用詞，實裝前只列「畫面位置 ➔ 預計顯示文字」白話預覽供使用者確認，**不要**貼程式碼、變數名或長篇技術計畫。
3. **零彩色 Emoji**：`src/` 與 `shared/`（**含程式註解**）嚴禁任何彩色 Emoji（由 `npm run test:emoji` 守門）；僅可用封閉排版字符（`★ ❖ ✦ ✕ ※ △ ◈ ▽ ▼ ◆ ● ◷ ✎ ✓ ✗ ➔ ①~⑤`）。
4. **資料層與單一入口**：`src/` 內禁止直接呼叫 `localStorage`，一律走 `src/data/store.js`；新 `.jsx` 元件一律顯式 `import React from 'react'`（`npm test` 的 esbuild 用 classic JSX runtime）。
5. **官方原書零臆測**：凡《FU》專有機制、公式、階級必核對官方英文原書 PDF；`Martial` 一律譯為「職業」（嚴禁「軍用」）。
6. **公開 Repo 保密**：嚴禁將本機絕對路徑、個人資料夾名、`.agents/rules/00-local-paths.md`、`resources/`、`scratch/` 寫入公開文件或加入版控。

## 改動收場義務（缺一不可）

1. 執行 `npm test` 全綠（新增護欄必須做「刻意破壞驗證」確認會紅，並掛進 `package.json` 的 `test` 串鏈）。
2. 執行 `npm run build` 通過（`exit 0`）。
3. 寫入兩處變更紀錄：專案內 `docs/agents-changelog.md` ＋ 專案外 DevVault（路徑見 `.agents/rules/00-local-paths.md`）。
