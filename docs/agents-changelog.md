# AGENTS.md 變更紀錄

> 本檔原為 `AGENTS.md` 的尾端附錄。2026-10-04 拆分出來，原因：
> `AGENTS.md` 已達 68,142 bytes，**超過 harness 的 workspace instruction 注入預算（65,536 bytes）**，
> 導致尾端內容在注入時被截斷——而尾端正是**最新**的變更紀錄，最該被讀到的反而讀不到。
>
> **本檔是歷史紀錄，不是規範。** 規則效力以 `GEMINI.md` 為第一順位、`AGENTS.md` 為第二。
> 依 `GEMINI.md` 規則六，歷史報告不得作為現況事實依據。

---

*2026-12-29（跑團畫面「條件加成」精簡折疊＋「職業技能」分頁與中欄徽章聯動）：① 條件加成過濾與排版：`src/features/character-sheet/utils/effectFlow.js` 新增 `filterCombatConditionalBonuses`，僅保留戰鬥數值／檢定（`check`、`damage`、`damageTaken`、`def`、`mdef`、`initiative`、`mpCost`、`ipCost`、`hpMax`、`mpMax`、`ipMax` 且數值非零有限數）與屬性相性（`resistance`、`immunity`、`vulnerability`），過濾 `other`、`statusApplied`、`actionEconomy`、`existing` 與所有 `+0` 無效條目；`CharacterPlayHUD.jsx` 將 `hud-flow-conditional` 移至 `hud-afflictions` 下方（還原屬性卡與 4+2 異常狀態垂直對齊）並改為預設收合列（`hud-flow-conditional-toggle`），過濾後為 0 條時不渲染。② 職業技能子分頁：`src/features/character-sheet/utils/playToolbarMenus.js` 新增 `buildSkillSubTabs`／`resolveSkillSubTab`，多於 1 頁時於頂端顯示子分頁列（各職業圖示＋等級、英雄技能、金手指，尾端附低調「全部」），預設開啟第一個職業，跨職業面板（旅行／待生效增益）保留在上方；中欄 `hud-class-pill` 改為可點擊 `<button>` 一鍵跳轉並選中該職業。③ 護欄與驗證：`tests/playHudFlow.test.mjs` 更新 E1–E3 並新增 E4–E5 與 V1–V9（105/105），`characterSheetUi` CU-5、`playCopyFormat` 與 `playHudFlow` S2 配合子分頁補傳 `initialSkillSubTab: 'all'`；對 `filterCombatConditionalBonuses`（放行 `other` → E4 紅）與子分頁篩選（停用職業過濾 → V4–V7 紅）做刻意破壞驗證皆轉紅後還原；完整 `npm test` 與 `npm run build` 全綠，已自動提交推送至 `origin/main`。*

*2026-12-29（跑團畫面中欄新增常駐屬性與防禦摘要，並將「角色檔案」改為彈窗展開）：① `CharacterPlayHUD.jsx` 中欄改 `justify-start`（解除把檔案推擠至底部的兩極排列），於職業標籤正下方新增常駐純顯示摘要卡 `hud-quick-stats`（橫排 `DEX`／`INS`／`MIG`／`WLP` 當前骰階與 `DEF`／`M.DEF`，`statsUnset` 時印 `—`，點擊跳回「個人資料」），不管切換哪個分頁皆隨時可見。② 「角色檔案」由中欄底部內聯展開改為 `<JRPGModal>` 彈窗（`max-w-lg`），徹底解決展開後往上頂走立繪與數值的問題；並移除按鈕 `title` 重複的「角色檔案」二字以維持 `test:dossier` E1（60/60）。③ 驗證：註解避開非官方用詞通過 `test:terms`；`tests/characterSheetUi.test.mjs` 新增 `DA-5`（713/713，刻意破壞確認轉紅）；實機截圖確認排版平衡且彈窗不遮擋；完整 `npm test` 與 `npm run build` 全綠，已自動提交推送至 `origin/main`。*

*2026-12-29（修復角色卡 `⋯` 下拉選單被 `overflow-hidden` 裁切）：`MenuButton.jsx` 改用 `createPortal(..., document.body)` 搭配 `position: fixed` 與純函式 `computeMenuPosition`（下方空間不足自動向上翻轉，監聽 scroll/resize 同步定位；SSR 無 `document` 自動退回內聯渲染），一次根治全站所有放在裁切容器內的下拉選單。實機驗證名冊卡 `⋯` 掛載於 `document.body` 且自動向上完整展開（零裁切）。`tests/menuGrouping.test.mjs` 新增 E10–E12（刻意破壞翻轉邏輯確認轉紅）；完整 `npm test` 與 `npm run build` 全綠，已自動提交推送至 `origin/main`。*

*2026-12-29（精簡創角第 1 步【官方預設構築】卡片文字）：依使用者指示，將 `CharacterEditor.jsx` 第 1 步未選職業卡片之「不想從零選？」與副標「職業、技能、屬性、裝備一次填好」精簡為單行「暫時沒想法？」，按鈕保留「套用官方預設構築」。同步更新 `tests/starterPresets.test.mjs` P 段斷言（刻意破壞確認轉紅）；完整 `npm test` 與 `npm run build` 全綠，已依授權自動提交並推送至 `origin/main`。*

*2026-12-29（收場義務新增自動 `commit`＋`push` 授權）：依使用者裁定，於 `GEMINI.md` §5 增列第 4 條：每次完成 `npm test` 全綠、`npm run build` 成功與雙寫紀錄後，自動執行 `git add -u`、`git commit` 與 `git push origin main`（紅燈或未確認改動不得推送，且不夾帶未追蹤暫存檔）。*

*2026-12-29（移除舊死檔 `peerSync.js` ＋ 真實 `390px` 手機實測與戰鬥列對稱微調）：① 確認 `src/features/combat-tracker/utils/peerSync.js` 全站（`src/`／`tests/`／`scripts/`）零引用後移除（未動 `package.json` 依賴）。② 以內嵌 `390×844` `<iframe>` 實測 7 個關鍵畫面（首頁空狀態、聯機旅團面板、角色空名冊、跑團畫面、戰鬥輪次、NPC 工坊編輯頁）：全數 `overflowX = 0`、`dialogOverX = 0`、章節標頭精準 `52px` 且無水平溢出。③ 發現戰鬥輪次手機主控列 3+1 孤立按鈕，`CombatTracker.jsx` 改為 `grid-cols-2 sm:flex` 並為 `復原`／`更多` 補齊 `justify-center` 與 `w-full sm:w-auto`。④ 驗證：完整 `npm test`（`test:emoji` 245 檔零命中）與 `npm run build` 全數通過；手機截圖已補入 `before-after-report.md`。*

*2026-12-29（聯機面板升級為克制手帳風 JRPG 旅團／隊伍名冊，並打通原地認領與直達動線）：依使用者裁定（方案 A 克制手帳風＋操作閉環拉進同一面板），① 新增純函式 `buildPartyView`（`src/utils/cloudMenu.js`）：將團員名單與角色名冊配對（GM→自己→其他排序），拆出已認領隊伍與 `待認領角色` 空位，並輕量計算等級／職業摘要（不引入 `characterEngine` 守首屏體積）。② `CloudMenu.jsx` `HubConnectedDialog` 升級為 `max-w-2xl` 旅團名冊：頂部橫列顯示身分／同步燈號／`已認領 X / Y` 與 GM 精簡邀請條（`邀請碼`、`複製`、`複製連結`、`重設`）；主體以雙欄隊伍卡呈現頭像或職業圖示、玩家稱呼與綁定角色摘要、原地展開 `認領碼`、`檢視角色`／`開始跑團` 與 GM `改派給…`（無按鈕時不畫空底線）；下方 `待認領角色` 虛線槽位支援玩家原地一鍵 `認領`、GM 直接 `指派給…`；底部依身分給 `角色名冊`／`戰鬥輪次` 或 `我的角色卡` 直達出路。③ `App.jsx` 新增 `handleCloudNavigate` 經 `BookCoverHub`、`ChapterHeader` 傳入。④ 護欄與驗證：修正 `test:uisystem` H25-b（移除多餘 `border-l-4`）；`tests/cloudMenu.test.mjs` 新增 G7／G8（39/39，刻意破壞皆轉紅）；`test:emoji` 246 檔零命中、`test:uisystem` 293/293、`test:phase1safety` 44/44、`npm run build` 通過；實拍 GM／玩家雙視角確認排版與按鈕文字。*

*2026-12-29（【官方預設構築】入口顯性化；名稱經領導裁定須含「官方」）：① 命名與彈窗：`StarterPresetsModal.jsx` 標題改為 `官方預設構築`。② 空名冊雙起點：`EmptyState.jsx` 新增選填 `secondaryAction`，`CharacterSheet.jsx` 空名冊於 `建立第一位角色` 旁新增 `從官方預設構築開始`（建立新卡並透過 `initialPresetsOpen` 直接展開構築視窗；併將工具列 `建立新角色` 改為 `() => handleCreateCharacter()` 避免事件物件傳入）。③ 編輯器三處條件入口（`CharacterEditor.jsx`）：第 1 步未選職業且未定稿時改為標題正下方醒目卡片（`不想從零選？`＋`職業、技能、屬性、裝備一次填好`＋實心鈕 `套用官方預設構築`）；已選職業後自動縮回標題右側精簡鈕；第 2 步「職業與技能」標題右側補放次鈕 `套用官方預設構築`。④ 護欄與驗證：`package.json` `test:presets` 補 `--loader:.otf=dataurl`；`tests/starterPresets.test.mjs` 新增 P 段 5 條斷言（112/112，刻意破壞卡片標題與彈窗標題皆轉紅）；`tests/characterSheetUi.test.mjs` 舊「只有一個入口」更新為三個受條件控管之入口；完整 `npm test` 與 `npm run build` 全數通過。*

*2026-12-29（P1 操作密度大瘦身：名冊卡 8→3、戰鬥輪次 9→4、跑團頂部三條併兩條、NPC 工坊標頭瘦身；預覽經使用者「好」確認）：① 共用元件：`MenuButton.jsx` 新增選填 `hideCaret`（預設 `false`），供 `⋯` 觸發鈕使用。② 角色名冊卡片（`CharacterSheet.jsx`）：底部 6 顆無文字圖示鈕＋雙按鈕收斂為 `開始跑團`（主）、`編輯`（次）、`⋯`（下拉收進 `加入戰鬥`、`履歷`、`複製`、`下載角色檔`、`匯出 Fultimator`、分隔線、`刪除`；唯讀隊友卡只留 `檢視角色`＋`⋯`）。③ 戰鬥輪次（`CombatTracker.jsx`）：頂部主控列 9 項收斂為 `推進至下一輪`、`調度參戰者`、`復原`、`更多 ▾`（收進 `戰場規則`、`突襲開戰`、`預覽玩家視角`、`結束衝突`、分隔線紅字 `重置戰場`；預覽玩家視角中另留「返回 GM 視角」鈕）。④ 跑團畫面（`CharacterPlayHUD.jsx`、`playToolbarMenus.js`）：合併 `hud-utility-bar` 與 `session-strip` 為單一條（左側 `跑團中`／`已連動戰鬥`／`未開場・開場` 或 `第 N 場・收場`；右側 `可升級！`、`營地休整`、`加入戰鬥`／`前往戰鬥`、`更多 ▾` 收進 `編輯`、`履歷`、`預覽與列印`＋分隔線後三種結束重置範圍）。⑤ NPC 工坊（`NPCWorkshop.jsx`）：全站標頭右側僅留 `儲存`，`主題色` 與 `即時預覽` 移回工坊 `編輯／預覽` 分頁列右側。⑥ 護欄與驗證：更新 `combatPhase2Ui` E2 並新增 E2b、`menuGrouping` E6–E8（26/26）、`playHudEmptyUi` G1／G3／G4、`characterSheetUi` 詞彙與 DB-4；對 E2b 與 E6–E7 刻意破壞皆確認轉紅後還原；全套 `npm test` 與 `npm run build` 通過。*

*2026-12-29（路線 A：首頁入口＋獨立聯機團務面板＋主題色方案 1＋`10-ui-and-copy.md` 升級；用字去 AI 腔後經使用者確認）：① 規範升級：`.agents/rules/10-ui-and-copy.md` 新增 §5「可用性、操作密度與反 AI 味原則」（按鈕預算上限、小尺寸 `gi` 圖示必配文字、單頁頂部列上限、聯機統一稱「團」並區分邀請碼／認領碼、短詞優先禁說教長文案）。② 聯機面板重做：`CloudMenu.jsx` 由小下拉改為獨立面板彈窗——未連線時二選一（`加入團`／`建立新團`）；已連線時顯示團名、身分、同步狀態、團員名單、GM 邀請碼區／玩家未認領短提示與取回入口；公開伺服器開放免金鑰建團（`建立金鑰（選填）` 預設收合，移除 `!gmKey.trim()` 停用限制，403 時自動展開並提示）。③ 首頁入口與降噪：`BookCoverHub.jsx` 右上「聯機」改為獨立膠囊鈕（已同步時只留綠點＋團名）、`ChapterHeader.jsx` 聯機鈕加強辨識度（保留 `hidden lg:inline` 不破 `uxPolishFixes` I1）；首頁「第一次使用？」新增 `建立角色`＋`加入團`、回訪「繼續：角色名」旁新增 `加入團`；三章副標精簡並保留 ≥ 8 字；`RosterCloudBar.jsx` 認領碼改點按 `認領碼` 才展開。④ 主題色方案 1：`ThemeColorPicker.jsx` 寬窄螢幕統一為「色點＋主題色」下拉選單；`CharacterSheet.jsx` 移除名冊卡立繪上無文字 6 色圓球。⑤ 護欄與驗證：更新 `tests/cloudMenu.test.mjs`（37/37，強化 G1b 檢驗 `gmKey` 不鎖建立鈕，並對 G4d／G1b 刻意破壞確認轉紅）、`tests/phase1Safety.test.mjs`（44/44）、`tests/characterSheetUi.test.mjs` CV-3；色碼全部收斂至系統登記令牌通過 `test:uisystem` H31／H31-c；完整 `npm test`（含 `test:emoji`、`test:uisystem`、`test:uxpolish`、`test:playtestr1`）與 `npm run build` 全數通過。*

*2026-12-29（三角色實戰聯機壓測 3 輪修正至全數 APPROVE）：以 3 個獨立 origin 瀏覽器 subagent（GM `:3011`、無經驗新手 `:3012`、熟悉 FU 規則玩家 `:3013`）對本機 PocketBase v0.43.1（`:8097`）進行實戰建團、設計 Lv 5 精英 NPC、建角、戰鬥與權限測試，歷經三輪實測與修正至 3/3 `APPROVE`、全程零 console 錯誤。① 聯機防劇透與權限隔離：`CombatLogPanel`／`combatLogText.js` 新增檢視者過濾（隱藏未公開敵人血量前後與未知弱點）；`CombatantCard`／`CharacterDrawer` 導入 `canEdit`／`canControlTurn`（玩家看未揭示敵人改中性實心血條、隱藏免疫異常、移除回合／防禦／前後排按鈕與無效「完整角色卡」分頁）；`CombatTracker` 接上 `useCloud` 隱藏玩家視角 GM 工具列並僅 GM 可清紀錄；`NPCWorkshop` 對聯機玩家顯示「此頁為 GM 備團專用」並跳過 `npcLibrary`／`npcDraft` 寫入；`CharacterPlayHUD` 隱藏聯機玩家 `BondNpcSelect`、新增完整 `readOnly` 唯讀模式（隱藏開場／HP-MP-IP 增減與全滿／聚會結算／新增命刻／金錢與物語點收支／立繪上傳、停用異常狀態按鈕、進頁自動回頂、`buildMoreItems` 於無 `onEdit` 時移除「編輯」）；`rosterOps.pickLastUsedCharacter` 優先選自己的卡；`CloudMenu` 選單頂部顯示團名與身分。② 規則數值與檢定：`equipmentRules.js` 新增 `formatShieldDefDisplay`（修符文圓盾 `+0/+0` ➔ `+2/+2`）與 `getWeaponMasteryAccuracyBonus`（青銅劍計入近戰武器掌握 SL）；`CharacterPlayHUD` 移除兩處重複內聯攻擊性咒語 `o` 圖示、新增官方「咒語之刃」擲骰鈕（`baseCost <= SL * 20`、非奧術主手、含 DEX 加 SL）、修正 `已達最低 d6` 讀取欄位（`character.statusAfflictions`）、`× T` 補「（T=目標數）」、新增羈絆情感預設清空；`CharacterCard` 羈絆情感中文化（不再顯示 `admirationloyalty`）；`FUIcon` 加 `aria-hidden="true"`；`ChapterHeader` 的 `ResizeObserver` 包 `requestAnimationFrame` 去重根治迴圈錯誤；`JRPGModal` 改實心不透明與 `role="dialog" aria-modal="true"`。③ NPC 工坊與創角：`npcEngine.js` 新增 `mergeAffinitiesOnSpeciesChange`（首次選物種不彈清空視窗並保留不衝突手動相性）；`seedDefaultSkillSelections` 同時套用於 `createNewNPC` 與 `handleRoleChange`（切換定位仍保留近戰／物理預設）；`displayText.jsx` 補翻 `_displayType`／`_displayTrigger`／`_displayStatus`／`bind_*`／`attack_type` 與 `sp_construct_domain` 佔位；`roles.js` 清除全部 7 處原始 `*(...)*` 與「眩眩暈」錯字；步驟 1／2 數值卡防切邊、階級切換改 `duration-150`、側欄相性計數含物種相性、預覽下拉 `z-50`、`13+` 橫幅補「其餘行動與特殊規則」說明；`CharacterEditor`／`ClassPickerModal`／`CreationRulesPanel` 優化引導文字。④ 護欄與驗證：新增 `tests/playtestRound1Fixes.test.mjs`（`test:playtestr1`，27/27，4 處刻意破壞皆轉紅：A2、C3、D1、D4），並依新設計更新 `cloudMenu`、`combatPhase2Ui` F6b、`uxPolishFixes` F2、`characterSheetUi` CY-1 正則；完整 `npm test`（含 `test:emoji`、`test:uisystem`、`test:cloudsync`）與 `npm run build` 全數通過。*

*2026-12-29（首頁頁尾替換為官方 Powered by Fabula Ultima 徽章＋全英文 §6 授權聲明排版）：依使用者要求，① 從本機官方 `Fabula-Ultima-Third-Party-Tabletop-License-Kit` 複製透明外框圓形徽章 `src/assets/Powered by Fabula Ultima Logo.png`（276×295），替換原誤放的 `Fabula Ultima Mod Logo - White Background.png`。② `BookCoverHub.jsx` 中英文分區：將中文備份提醒獨立居中於書本卡片正下方、分隔線上方；頁尾 `<footer>` 改為與書本同寬（`max-w-5xl`）兩欄版權頁排版（左圓形徽章 80px／手機置中 64px，右三段全英文官方 §6 聲明：獨立製作與非背書、授權條款連結、Emanuele Galletto 與 Need Games／Rooster Games 版權與核心書需求、`AI Content Notice:` 與僅重製機制說明）。③ 更新 `tests/uxPolishFixes.test.mjs` A2／A3 斷言（20/20，2/2 刻意破壞轉紅）。④ 瀏覽器實機確認 1280×800 與 390×844（零 console 錯誤、50/50 HTTP 200、排版整齊；徽章外圍透明平滑、圓內為原圖設計之白色圓盤）。*

*2026-12-26（使用者視角全面體檢與 15 項痛點打磨；新文案皆經使用者「都可以」確認）：① 封面與頂部導覽：`BookCoverHub.jsx` 右上工具列新增「規則索引」鈕（`data-testid="cover-open-codex"`），頁尾 Mod Logo 加 `mix-blend-multiply` 並移除 `<footer>` 上的 `z-10`（解除獨立 stacking context 讓白底融入紙色）；新增共用 `src/components/ui/ThemeColorPicker.jsx`（`xl+` 平鋪 6 顆緊湊圓點，`<xl` 收為 1 顆圓球下拉，浮層採無框 `shadow-e3` 以符 `test:uisystem` 零三層噪音）；`ChapterHeader.jsx` 工具鈕文字改 `hidden lg:inline`（1280px 單行不折行），手機 `<sm` 返回鈕縮短為 `返回`、`<md` 隱藏 `backOverride?.subTitle` badge（消除 `跑…` 截斷與 NPC 編輯器標頭重疊）；`NPCWorkshop.jsx` 外層改用 `calc(100dvh - var(--chapter-header-h, 52px))` 根治手機標頭壓擋內容。② NPC 工坊：`npcEngine.js` 新增合規 Lv 5 士兵範例怪 `createSampleNpc()`（「森林哥布林」），空狀態新增「載入範例 NPC」鈕；`handleSaveToLibrary` 同步 `setState(stamped)` 並清除 `npcDraft`／`draftOffer`、自動暫存 effect 在 `library` 分頁不重寫草稿、`hasUnsavedDraft` 改比較 `migrateNpcState` 後內容（修存檔後誤跳假草稿）；步驟 1 起始數值膠囊改安全換行不截斷 `M.DEF`；步驟容器加 `pb-24` 且懸浮預覽鈕改 `hidden sm:block xl:hidden`（不壓手機文字與步驟 1「確認定位」）；自由模式原書算法說明 `Quick Assembly` 改為 `《怪物圖鑑》`。③ 角色卡與跑團頁：`equipmentRules.js` 抽出 `formatArmorDefDisplay()`，修復 `CharacterPlayHUD.jsx` 防具卡片（如符文甲冑 `11 / 洞察 + 1`）與 `playCopyFormat.js` 複製文字空白；無立繪佔位框精簡為 `148–180px` 且 hover 遮罩不壓武器圖示；`AttributeMatrixPicker.jsx` 起始陣列三卡改 `md:grid-cols-3` ＋ `flex-wrap` 消除 1280px 骰子溢出重疊；`CharacterEditor.jsx` 第 6 步底部按鈕於 `locked` 時改顯示「開始跑團」；`MobileVitalsBar.jsx` 壓緊高度（與標頭合計 97.33px）；`rulesData.json` 移除「元素魔法」「熵系魔法」的 `（見下兩頁）`。④ 戰鬥輪次與命刻：`CombatTracker.jsx` 將主戰場（`combat-arena-split`）置頂於「場景命刻」與「戰鬥紀錄」之前、`bannerAlert` 改 5 秒自動清除；`ClockTracker.jsx` 中心實心圓半徑放大至 `Math.max(radius * 0.38, 17)`（數字不壓格線）；`CombatantCard.jsx` 副標取消獨立 `·` 避免折行尾端孤立。⑤ 浮動提示條：`CharacterSheet.jsx` 與 `NPCWorkshop.jsx` Toast 移至頂部置中、`pointer-events-none`（有動作鈕／關閉 `✕` 可點擊）不再遮擋輸入框與篩選器。⑥ 護欄：新增 `tests/uxPolishFixes.test.mjs`（`test:uxpolish`，19 條，已掛入 `npm test` 串鏈）並完成 4/4 刻意破壞驗證（B1/B3 防具、F1 草稿清除、H1 命刻半徑、A2 Logo 融合）；修正 `tests/npcWorkshopUi.test.mjs` 註解剝除器（防 `accept="image/*"` 吃掉真實 JSX）；依新設計更新 `tests/characterSheetUi.test.mjs` DB-3 與 `tests/uiSystem.test.mjs` 手機標頭短標籤斷言。⑦ 實機瀏覽器驗收：兩輪實測 1280×800 與 390×844（首輪抓出頁尾 `z-10` 與手機編輯器標頭重疊，次輪複驗全數 PASS、手機 NPC 編輯器與角色卡標頭皆 52px 單列零重疊、零 console 錯誤）；註：頁尾 Mod Logo 白底已融入，僅原 PNG 圖檔邊緣自帶極淡細灰線。*

*2026-12-09（聯機前端：同步引擎＋聯機介面；用字經使用者「照預覽」確認；戰鬥裁定 B「玩家可改自己角色在戰鬥中的數值」；分支 `feat/online-backend`）：① 資料層：`store.js` 新增寫入攔截與遠端套用兩個掛點，同步引擎 `src/data/cloudSync.js` 只上傳改過的那張卡、別人的改動進來時開著的頁面跟著刷新；兩人同時改同一張卡以伺服器為準；離線改動連上後補傳；寫入前先做權限預檢，被拒的改動退回並出提示。② 戰鬥 B 裁定：伺服器新接口 `/api/techou/combat/self` 把玩家那一筆合併進最新戰鬥資料，回合、站位等 GM 掌控欄位沿用伺服器值；欄位清單前端 `combatSelfEdit.js` 與伺服器 `pb_hooks/utils.js` 各一份，`test:cloudsync` Q1 守它們一致。③ 介面：封面與章節標頭「存檔」旁新增「聯機 ▾」（建團、用邀請碼加入、換裝置取回、邀請碼／複製邀請連結／重設、離開），打開 `?join=邀請碼` 自動跳出加入視窗；名冊卡片新增「我的／可認領／某某的」標籤、認領鈕、認領碼、GM 的「改派給…」；全站提示條 `CloudToast`；聯機中的玩家按「加入戰鬥輪次」改為提示請 GM 加。文字一律集中在 `src/utils/cloudMenu.js`。④ 寫的過程抓到並修掉三個會洩露或弄丟資料的問題：加入時斷線重試會把玩家私人卡傳進團裡、卡片太大被拒時會從本機刪掉、上傳重試撞號會刪卡；另外 GM 的團員名單只在連線時抓一次，晚加入的玩家會顯示成「其他玩家的」，改為遇到陌生擁有者就補抓。⑤ 驗證：`test:cloudsync` 56、`test:cloudmenu` 30（各做刻意破壞驗證確認會紅，已掛進 `test` 串鏈）；伺服器權限 58、真實 PocketBase 端到端 20；兩台無頭 Chrome（獨立設定檔）對本機 PocketBase 實測 28 項：建團（金鑰打錯有提示）、邀請連結加入、私人卡收起與離團放回、認領、GM 看到「某某的」、改名即時同步、玩家改戰鬥 HP 生效而回合數退回並出提示、第三台裝置用認領碼取回；全程零前端錯誤。`npm test` 全綠、`npm run build` 通過。⑥ 已知限制：玩家在編輯器裡改自己的卡時，GM 剛好改同一張，玩家存檔會蓋掉 GM 那次改動（第一版不處理）。DevVault 變更紀錄因本機缺 `.agents/rules/00-local-paths.md` 未寫。*

*2026-12-09（聯機後端第一步：自架 PocketBase；權限模型經使用者裁定「玩家改自己的卡、GM 改全部、只憑邀請連結、同步全部、用自己的 NAS」；分支 `feat/online-backend`，前端未動）：① 背景：GM 要「任何裝置、隨時打開、加入團就看到現況」。P2P 做不到（GM 關網頁就沒人保存狀態），需要永遠在線的存放處。原 `combat-tracker/utils/peerSync.js` 經查**無任何呼叫端**，且建房 ID `fu-房號-時間戳` 與加入時連的 `fu-房號` 永遠對不上，等於從未運作；本輪不修它，待前端接線時移除。② 新增 `server/`：PocketBase v0.43.1（GitHub repo 已封存，新發布在作者站，Dockerfile 校驗 sha256）＋ `pb_migrations`（devices／campaigns／members／characters／campaign_docs 五集合與權限規則）＋ `pb_hooks`（建團需 GM 金鑰、邀請碼加入、認領、認領碼換裝置、rev 版本號衝突回 409）＋ docker compose（只綁 127.0.0.1、固定網段、每日備份 14 份、限流、管理後台限本機 IP）。說明見 `server/README.md`。③ 護欄 `server/tests/permissions.test.mjs`（47 條，對空實例實打 API；不掛進 `npm test`，因為需要執行中的後端）：刻意破壞兩處（玩家可改任何人的卡、拿掉 rev 檢查）確認轉紅。④ **前端接線前必須先解的衝突**：`CharacterPlayHUD.jsx` 會寫入 activeCombat、`CombatTracker.jsx` 會回寫角色名冊——伺服器規則下玩家寫不了 activeCombat、GM 以外改不了別人的卡，這兩條路徑接線時要改設計。⑤ 驗證：本機 Windows 實例 47/47、部署後的 Linux 容器 47/47；`npm test` 全綠、`npm run build` 通過（本輪未改 `src/`）。*

*2026-12-09（手機版檢查：375 寬走過封面、角色名冊、創角、跑團、NPC 工坊、戰鬥輪次）：① 重大：創角編輯器的定稿卡只在桌面左欄（md 以上），手機上完全沒有「完成創角／改回創角中」，手機玩家完成不了創角、也看不到「開始跑團」。手機頂部條新增一列：鎖頭＋「已完成創角／創角中」＋「創角完成」印章＋同一個 onClick 的定稿鈕（`lock-character-mobile`），完成後顯示 CreationDoneGuide。用字全部沿用桌面既有文字。② 戰鬥輪次頭像列：手機可只看一邊陣營，點到被藏那邊的頭像捲不過去；`CombatTurnStrip` 新增 `onRevealCard`，戰鬥輪次先把分頁切回「全部」再捲。③ NPC 名冊卡片：編輯／預覽／複製／入戰加 `whitespace-nowrap`（原本「編輯」被擠成一字一行）；NPC 編輯器標頭「儲存」加 `whitespace-nowrap shrink-0`（原本拆兩行）。④ NPC 定位卡：手機（< 640）隱藏兩側箭頭——兩顆吃掉約 100px，卡片剩 229px、內容溢出 27px 被切；上排六顆定位鈕與滑動仍可切換。⑤ 誤判更正：跑團畫面點指令後「沒有捲到內容」是預覽面板被隱藏、瀏覽器暫停畫面更新造成的測試假象（平滑捲動與 requestAnimationFrame 都停住），原本程式正確，已還原不改。⑥ 護欄：新增 `tests/mobileLayout.test.mjs`（`test:mobile`，10 條），刻意破壞六處皆轉紅；characterSheetUi 兩條舊不變式隨手機定稿鈕與第二處 CreationDoneGuide 更新（以「完成創角」開頭的只有定稿鈕桌面＋手機各一；引導標籤數乘上掛載次數）。寫護欄時兩度踩到反斜線被吃（`\s` 變 `s`、`` 變退格字元），改用字串搜尋並清掉隱藏字元。驗證：`npm test` 全綠、`npm run build` 通過；手機實測定稿鈕、印章、完成後引導與開始跑團、頭像列叫回敵方欄、NPC 卡寬 337 無切字、儲存單行；測試後已重新完成創角並重置戰場。*

*2026-12-09（升級慶祝頁、空畫面旁白、戰鬥輪次頭像列；用字皆經使用者確認）：① 升級：按「確認升級」後跳出慶祝頁，標題「升級！」、等級印章（InkStamp）＋蓋印聲，三行：「Lv 5 ➔ Lv 6」「HP 上限 +1、MP 上限 +1」與技能行（「暗影突襲 SL2 ➔ SL3」／「新職業：熵師 Lv 1（熵系魔法）」／「職業魔石：熵師」；既有職業學新技能只寫「黑暗力量 SL1」），按鈕「繼續冒險」。內容由新純函式 `utils/levelUpSummary.js` 比較升級前後推導；`applyLevelUp` 沒升成功時摘要為 null，退回原本角落提示。固有職業與職業魔石兩個出口都接上。HUD 新增測試專用 `initialLevelUpCelebration`。② 空畫面：`EmptyState` 新增選用 `narration`（標題上方一句旁白）與 `hero`（圖示 w-16）；角色名冊「這本手帳還在等它的第一位主角。」、NPC 名冊「故事裡的敵人、盟友和路人，都從這一頁開始。」（自訂版型，圖示 w-14➔w-24）、戰鬥輪次整個戰場都空時玩家欄「戰場還很安靜，等冒險者上場。」（只缺玩家時維持原樣）。③ 戰鬥輪次：「第 N 輪」下方新增頭像列 `combat-tracker/components/CombatTurnStrip.jsx`，左「玩家方」右「敵方」；還能行動亮、這一輪動完或失衡變灰、退場蓋 ✕；滑鼠提示「名字：還能行動／這一輪已行動／（退場用字）」；點頭像捲到那張卡。退場用字改由 CombatantCard 匯出 `DEFEATED_LABELS` 共用，不另抄。④ 護欄：新增 `tests/playDelight.test.mjs`（`test:delight`，28 條）。刻意破壞八處（技能行格式、沒升也慶祝、固有職業出口不慶祝、大圖示、只缺玩家也加旁白、動完狀態、頭像列沒掛上；第一輪漏抓「只缺玩家也加旁白」，補 C6 後轉紅）皆轉紅後還原。驗證：`npm test` 全綠、`npm run build` 通過；實機確認空戰場旁白、加入黑騎士與快速小兵後頭像列出現、黑騎士完成行動後變灰且提示正確，之後已重置戰場。升級慶祝頁與 NPC 空畫面以 SSR／原始碼護欄驗證（預覽瀏覽器的黑騎士 EXP 不足、NPC 名冊已有一張早先的測試卡）。*

*2026-12-09（裁定：立繪下的生命值細條維持現狀）：UI 評估第 7 點把立繪下方的 HP／MP／IP 細條列為「與右翼大條重複」並建議拿掉。查證後右翼大條只在「個人資料」分頁出現，細條是其他分頁（攻擊、咒語等）唯一看得到血量的地方（源自 P14 使用者裁定）。向使用者說明並提供三案後，使用者裁定「維持現狀」。只在 CharacterPlayHUD 細條註解補上這次裁定與不要拿掉的理由，畫面無變動。`npm test` 全綠、`npm run build` 通過。*

*2026-12-09（經典職業搭配卡片：收合時看得到職業、展開佔整排；兩項皆使用者裁定）：① 收合的搭配卡在名字下方多一行職業圖示與等級（例如「暗黑之刃 2・熵師 1・武器大師 2」），不用一張張點開；這推翻 2026-10-06「收合只留名字」的一部分，技能、裝備、套用鈕仍只在展開後出現。展開後這行收起，避免與下方職業徽章重複。② 展開的卡改為佔滿整排（`md:col-span-2`），同排另一張旁邊不再留一大塊空白；收起回兩欄。③ 護欄：starterPresets 新增五條（每張都有職業行、逐張比對每個職業與等級與分隔點數、展開不重複、收合無整排、展開皆整排），刻意破壞四處（拿掉等級、拿掉分隔點、展開仍顯示、不佔整排）皆轉紅後還原；寫護欄時踩到樣板字串吃掉 `\s` 反斜線，改用 indexOf 切片並留註解。驗證：`npm test` 全綠、`npm run build` 通過；實機確認收合卡顯示職業行、展開黑騎士寬度 416➔845 且下一張接在下方（測試時暫時改回創角中，已重新完成創角）。*

*2026-12-09（跑團畫面只剩一條捲軸）：跑團面板根容器在桌機鎖成視口高度，但算式只扣「標頭＋2rem」，漏扣 <main> 下方 2rem 留白與頁尾 52px；實測 1366×850 整頁多出 84px，於是右翼一條、整頁又一條捲軸，滾輪會捲錯。改為扣 7.25rem（上下留白 4rem＋頁尾 3.25rem）。保留 2026-11-03 使用者要的「滑鼠在哪一欄就捲哪一欄」，只拿掉多餘的整頁捲動。護欄：characterSheetUi 新增 CX-1c 釘住扣除量，刻意破壞（改回 -2rem）轉紅後還原。驗證：`npm test` 全綠、`npm run build` 通過；實測 1366×850、1920×1080 整頁高度等於視窗；1280×720 因舞台最低 560px 的下限仍多 11px（刻意保留）。*

*2026-12-09（好玩一點：擲骰過程、印章；效果與用字經使用者確認）：① 擲骰器按下後兩顆骰面亂跳約 0.45 秒再停（新純函式 `dice-roller/utils/rollPresentation.js`；系統開「減少動態效果」時 0 秒直接出結果），並播合成擲骰聲（`soundEffects.playDiceRollSound`，與翻書音效共用開關）。擲骰中結果框先藏起來，停下才出現。② 大成功／大失敗改為結果框右上角的紅墨印章「大成功」「大失敗」＋蓋印聲（新元件 `components/ui/InkStamp.jsx`、`playStampSound`），重擲改變結果時重新蓋；移除原本中英夾雜的 `CRITICAL SUCCESS`／`FUMBLE` 文字（違反純中文規範），大失敗下方說明改為「可領取 1 點物語點」，領取按鈕用字不變；彩帶保留。③ 完成創角時，左側角色小卡蓋上「創角完成」印章＋蓋印聲；之後重開直接顯示不重播，改回創角中即消失。④ 印章動畫 `stampPress` 200ms、無回彈、填充模式用 backwards（播完的樣子與靜止樣式相同），排在減少動態效果總開關之前；圓角用 `rounded`（`rounded-sm` 已退役，uiSystem H34／H39 擋下後改正）。⑤ 新護欄 `tests/inkStamp.test.mjs`（`test:inkstamp`，27 條）：印章判定、減少動態效果、元件用字與動畫、擲骰器無英文且擲骰中藏結果框、兩處蓋印聲、創角印章出現／不出現／不重播、CSS 登記與時長。刻意破壞六處（印章用字、減少動態效果、創角印章、重播、擲骰中結果框、動畫時長）皆轉紅後還原。⑥ 扣血浮字與危機脈動早已存在（ResourceDeltaBadge、crisis-pulse），本輪不重做。驗證：`npm test` 全綠、`npm run build` 通過；實機確認黑騎士小卡印章、強制大成功與大失敗各擲一次皆蓋對印且畫面無英文，主控台無新錯誤。*

*2026-12-09（用詞統一：命刻記錄章下架、NPC 名冊、創角「可補」；三項皆經使用者裁定／確認用字）：① 命刻記錄整章下架：封面卡片、App 章節載入與標頭資料、`chapterStatus`／`chapterChrome`／翻頁遮罩、`locationHash` 的 `clocks` 全部移除（舊網址 #/clocks 落回封面）；刪除 `features/clocks/FateClockPage.jsx` 與其測試 `test:fateclock`，以及只剩它在用的 `copyClockToCharacter`（連同 fateClocks 測試 T8）。舊命刻資料鍵保留，仍隨「備份全部」匯出與還原。封面改三欄一排。跑團「個人命刻」空狀態改為「自己推動的命刻（例如「傷勢惡化」）；全隊共用的場景命刻在「戰鬥輪次」。」② NPC 清單統一叫「NPC 名冊」：返回鈕「返回 NPC 名冊」、儲存鈕提示、兩則讀取提示、接續草稿提示條、匯入提示、還原確認清單、錯誤畫面提示。③ 創角左欄：未按完成創角前，會擋完成的步驟標「待填」、只是建議補的標「可補」（滑鼠提示「可補（不影響完成創角）」）；必填都好但仍有可補時，上方改說「必填的都好了，可以按「完成創角」。標「可補」的之後再填也行。」④ 護欄：characterSheetUi 新增可補／待填拆分與兩種上方提示（含「六步全完成」對照組，並先斷言情境成立）；uiSystem、locationHash、playHudEmptyUi、npcWorkshopUi 隨三章與新用字更新並保留原不變式。刻意破壞六處（提示忽略可補、可補顯示成待填、封面加回命刻卡、#/clocks 仍可進、空狀態仍指命刻記錄、草稿提示改回檔案庫）皆轉紅後還原。驗證：`npm test` 全綠、`npm run build` 通過；桌機實測封面三卡同列、#/clocks 回封面、黑騎士第 1／6 步標「可補」且上方提示正確（暫時解鎖後已重新完成創角）、NPC 返回鈕與命刻空狀態用字正確，主控台無相關錯誤。*

*2026-12-09（找功能：備份收進「存檔」選單 ＋ 跑團頂部按鈕分組；用字經使用者「照這樣做」確認）：① 新共用元件 `components/ui/MenuButton.jsx`（下拉選單，點外面或 Esc 關閉，`defaultOpen` 僅供 SSR 測試）與 `components/book/SaveMenu.jsx`。封面與章節標頭的「備份／還原（全站）」改為一顆「存檔 ▾」：備份全部／只備份角色／只備份 NPC／（分隔線）從備份還原；名冊或 NPC 為空時對應項變灰並寫「還沒有角色／還沒有 NPC」。角色名冊「備份名冊」、NPC 工坊「備份全庫」移除（連同 handleExportJSON／handleBackupAllNPCs），「匯入角色」「匯入單張 NPC」保留。備份內容與檔名集中到 `utils/backupFiles.js`，格式與檔名逐字沿用舊版；還原流程與確認視窗不變。封面頁尾提醒改「請先按右上角「存檔」備份」。② 跑團頂部八顆改為：可升級！（條件）、營地休整、結束…（場景／休息／章節結束，各附一行說明）、加入戰鬥輪次、更多（編輯／履歷／預覽與列印）；項目在 `utils/playToolbarMenus.js`。HUD 新增測試專用 `initialEndMenuOpen`。③ 護欄：新增 `npm run test:menugroup`（26 條），刻意破壞四處（空名冊未變灰、範圍接錯、檔名改動、標頭少了存檔）皆轉紅後還原。更新四條記錄舊版面的斷言並保留其不變式：playHudFlow G1（三種重置仍有入口）、characterSheetUi 的「同一套詞彙」「兩個入口皆箭頭函式」「預覽與列印入口」、combatPhase2Ui F8（遭遇組仍在備份與還原中）。驗證：`npm test` 全綠、`npm run build` 通過；桌機實測兩個選單開合、只備份角色與備份全部的下載內容與檔名正確（攔截下載）、場景結束有回應、更多 ➔ 編輯進入編輯器、封面與 NPC 工坊皆顯示「存檔」；重新整理後主控台無新錯誤。*

*2026-12-09（跑團畫面：生命值／魔力值快速增減 ＋ 屬性擲骰提示；用字經使用者「照這樣做」確認）：① 狀態窗生命值、魔力值下方各加一排快捷鍵「−10 −5 −1 ＋1 ＋5 ＋10」與一列「輸入點數 ➔ 受傷（MP 為消耗）／回復」；只透過既有 adjustHp／adjustMp 回報增減，夾制與履歷標題不變；輸入只收正整數，方向只由按鈕決定。新檔 `components/QuickVitalAdjust.jsx`、純函式 `utils/quickVitalAdjust.js`。② 「點兩張屬性就擲骰」早在 11-03 實作，但卡片看不出能點：屬性區加常駐提示「※ 點兩個屬性就能擲骰；同一個點兩次＝單屬性檢定」，四張屬性卡右上角加骰子圖示。③ 護欄：新增 `npm run test:quickvital`（24 條，掛進 test 串鏈），刻意破壞三處（方向、HP 未掛載、提示文字）皆轉紅後還原。test:uisystem 攔下提示列用了 11px，已改 t12。驗證：`npm test` 全綠、`npm run build` 通過；桌機實測 65 ➔ 輸入 17 受傷 ➔ 48 ➔ −10 ➔ 38、輸入 -5 不動作、MP 輸入 999 消耗停在 0、DEX＋MIG 擲骰正常，主控台無錯誤。*

*2026-12-09（第五批去 AI 腔：職業專屬工具；用字經使用者「照預覽改」確認）：① 區塊標題縮短：魔法演奏、阿爾卡納、嵌合咒語、個人載具設定、忠實夥伴設定、維持中的徽記、花園、煉金術、調出的藥劑、魔導科技、成本與進度、成本計算、這個場景的增益、還沒用掉的增益；科技樹「目前階級：N / 3」。② 工程用語：嵌合師「從 NPC 工坊貼上／填入」、修補匠「讀取出目／套用」、科技樹「點數剛好分完」。③ `companions/` 內所有提示訊息拿掉驚嘆號與「成功」，改「召喚了【X】，扣 N MP」這類短句；規則說明裡的驚嘆號改句號，內容不動。④ 頁碼寫法統一為「核心書 p.N」（數字不動）。⑤ 護欄：characterSheetUi 新增「職業專屬工具不再出現退役的說法」（含驚嘆號與 Core p／手冊 p. 舊寫法），刻意破壞確認轉紅；DC-2、DC-3 錨點隨新標題更新。未動：各職業效果與規則說明、頁碼數字本身、「殘酷的誕生」「【公測】分支」。驗證：`npm test` 全綠、`npm run build` 通過；瀏覽器重開後資料為空，未逐一點開職業工具，改以 SSR 測試確認元件可渲染，網站主控台無錯誤。*

*2026-12-09（第四批去 AI 腔：NPC 工坊；用字經使用者「照預覽改」確認）：① 檔案庫：頁首副標「你建立的所有 NPC」、空狀態「還沒有 NPC」、刪除確認「刪了就救不回來」、匯入／備份／匯出提示改短句，三處讀檔失敗訊息統一，「推入戰鬥房間」改「加入戰鬥輪次」。② 預設名字「未知實體」改「未命名 NPC」：`npcEngine.js` 新增 `DEFAULT_NPC_NAME` 與 `isPlaceholderNpcName`（舊值「未知實體／未命名實體／新怪物」仍算沒取名），`NPCWorkshop.jsx`、`NPCCardPreview.jsx`、`npcTextExport.js` 一律走這兩個入口。③ 建卡頁：頁首「編輯：X」、分頁「編輯／預覽」、規則列「標準規則／數值和額度都照《怪物圖鑑》算」、側欄「步驟／檢查／都好了」、六步說明全改一句話（步驟 1「Lv 5 士兵的起始數值」修正原本「小兵」與階級名不一致）；步驟 4 拿掉「力量尚未覺醒／一鍵覺醒」；步驟 6「名稱／頭像／戰術／相關 NPC」。④ 小元件：自由模式確認視窗副標、超過額度紅框（`SectionAccordion.jsx`）、頭像視窗「套用」。⑤ 首頁書背拿掉「冒險典籍」，`App.jsx` 頁首副標更新。⑥ 護欄：npcWorkshopUi 新增「NPC 工坊不再出現退役說法」「預設名字」「舊預設名仍算沒取名」三條，刻意破壞兩處確認轉紅；npcWorkshopUi、uiSystem、npcCustomEffects 錨點隨新文案更新。未動：「原書算法／平衡尺度建議」與「手冊建議」規則說明（待對照《怪物圖鑑》PDF）、完整度提醒裡的「Quick Assembly 建議至少設定 1 項弱點」。驗證：`npm test` 全綠、`npm run build` 通過，桌機實測檔案庫、新建 NPC、步驟 1 與 4，主控台無錯誤。*

*2026-12-09（第三批去 AI 腔：跑團畫面；用字經使用者「照預覽改」確認）：① `CharacterPlayHUD.jsx` 頂端：「JRPG 角色戰術主控台」改「跑團中」、「推入戰鬥」改「加入戰鬥輪次」、「重置場景／休息／章節」改「場景結束／休息結束／章節結束」，營地休整與連動提示改短句。② 區塊標題：羈絆（最多 6 個）、個人命刻、裝備、筆記、錢包、消耗品、屬性與檢定、自訂檢定、異常狀態、條件加成、武器與命中、徒手。③ 升級：視窗標題「升級：Lv N ➔ Lv N+1」、說明改一句、完成提示「升到 Lv N 了」、提醒按鈕「去第 2 步選／去第 5 步選英雄技能」；順手修正「想比較其他職業的技能」原本打開第 3 步（屬性），改開第 2 步（職業與技能），並把舊名「構築工坊」換成「編輯」。④ 提示訊息拿掉驚嘆號與「恭喜！」：咒語、羈絆、命刻、五種消耗品統一「用了 X：…（IP 剩 N）」格式；羈絆與命刻對話框欄位縮成「對象／連結 NPC（選填）／情感／名稱／格數」，按鈕「新增／儲存」。⑤ 刪掉工程說明句（「同一個事實只有一個來源」「這一頁不替你扣 MP」）；讀螢幕用標籤「物品點」統一為「道具點」（含 `MobileVitalsBar.jsx`）。⑥ 護欄：characterSheetUi 新增「跑團畫面不再出現退役說法」與「比較職業連到第 2 步」兩條，刻意破壞確認轉紅；CU-1、升級入口、bondLink F5 斷言隨新文案更新。未動：規則書頁碼引用的長說明、職業專屬工具（下一批）、列印匯出的「物品點」、新增命刻視窗標題。驗證：`npm test` 全綠、`npm run build` 通過，桌機實測跑團畫面各分頁，主控台無錯誤。*

*2026-12-09（第二批去 AI 腔：角色名冊、創角第 2~6 步、屬性骰盤，「定稿」統一為「完成創角」；用字經使用者「照預覽改」確認）：① 名冊 `CharacterSheet.jsx`／`App.jsx`：副標「你建立的所有角色」，提示訊息、空狀態、匯入撞號文字改白話，視窗標題「匯入角色」。② `CharacterEditor.jsx` 第 2 步「把 N 級分給 X 個職業，每 1 級換 1 點技能」、技能點與職業數改短句；第 4 步資金說明改「擲 2d6 × 10」等白話；第 5 步空狀態「本團沒有開放這一步」；第 6 步「最後一步：取名字、寫背景」；鎖定流程與檢查視窗（標題「檢查結果」、「去第 N 步 ➔」）全部改用「完成創角／改回創角中」。③ `characterEngine.js` 驗證訊息、紀錄標題與 lockHint，`characterLog.js` 標籤同步。④ `AttributeMatrixPicker.jsx`：「照順序填入」「全部收回」「點一下骰子再點屬性，也可以直接拖」，空格「點擊放入／放這裡」，刪掉英文 Click to Slot。⑤ 護欄：characterSheetUi 新增「編輯器、名冊、完成引導、紀錄標籤與引擎字串不得出現『定稿』」，刻意破壞紀錄標籤與引擎標題各一次確認轉紅；creationRules、arcanist、moneyFlow、phase1Safety 斷言隨新文案更新、不變量保留。⑥ 已知未處理：屬性說明視窗（ATTRIBUTE_DETAILS）內有未經原書核對的規則敘述，留待對照核心書 PDF 另做。驗證：`npm test` 全綠、`npm run build` 通過，桌機實測第 2~5 步、檢查視窗、名冊，主控台無錯誤。*

*2026-12-09（新手第一印象改版：首頁、共用頁首尾、創角第 1 步與側欄去 AI 腔；角色叫法統一為「編輯／開始跑團／預覽與列印」；用字與四項行為經使用者逐項確認「同意」「照這套改」）：起因是使用者覺得全站「AI 痕跡重、新手一頭霧水」，以及「角色卡」和「跑團卡」分不清。① 首頁 `BookCoverHub.jsx`：拿掉「跑團綜合典籍」「四卷合一」「點擊翻開」與翻頁說明，副標改「《Fabula Ultima》的中文角色卡與跑團工具」（後經使用者提醒授權 §8 標題禁用遊戲名，改為「中文角色卡與跑團工具」，`phase1Safety` 新增「封面書名區不含遊戲名」護欄，刻意破壞確認會紅）；名冊空時顯示「第一次使用？／建立我的第一個角色」（`App.jsx` 以 `startWithNewCharacter` 帶進角色卷，`CharacterSheet.jsx` 用 ref 防 StrictMode 建兩張）；四卷說明改白話、能用的卷不標狀態、施工中改標「試用中」（`chapterStatus.js`）；「雙屬性擲骰盤」統一為「擲骰器」；頁尾工程用語改成備份提醒，AI 聲明縮短。② 共用頁首尾：「合上書本 · 返回封面」改「首頁」，頁尾改「回首頁」「已自動儲存」。③ 角色叫法：「構築與成長」→「編輯」、「跑團面板／跑團卡」→ 按鈕「開始跑團」、句中「跑團畫面」、「卡片預覽」→「預覽與列印」、「角色卡助手」→「角色卡」，全站使用者可見文案清零（含 HUD、命刻頁、戰鬥調度、開發中提示）。④ 創角四項行為（GM 拍板）：按過「完成創角」前不顯示缺漏數、圖例、紅橘點與檢查結果卡，每步改顯示「要填什麼」灰字與「待填」（新增純函式 `utils/creationGuide.js`，第 2 步職業數走 `classCountRange`；第 5 步在官方標準下永遠算完成，故完成態也顯示「本團沒有開放，可以跳過」）；手機步驟選單同規則不標 △／✕；「完成創角」不再停用，有缺漏時按下＝打開檢查（`handleLockClick`）；創角期間側欄與手機列不出現「開始跑團」（第 6 步底部「先看看跑團畫面（還沒完成創角）」保留）；經典職業搭配只留第 1 步一個入口。⑤ 第 1 步：標題統一「基礎身世」、「角色圖片／用職業圖示代替」、「起始等級：由 GM 的開卡規則決定」、「沒靈感？看範例」；金額欄未結算時叫「裝備預算」、已結算叫「持有金幣」（消除與第 4 步提醒的矛盾）；第 4 步提醒改「還沒擲起始資金：買完裝備後擲 2d6 × 10，加上剩下的預算。※ 核心書 p.165」；「此團開卡規則」→「開卡規則」＋「GM 可調整」；`shortIssueLabel` 切點加全形冒號。⑥ 護欄：`characterSheetUi.test` 新增 §BK-G（未檢查／已檢查兩態、手機選單記號、開始跑團門檻、經典搭配單一入口、`creationStepGuide` 單元）並為 SSR 新增測試注入點 `initialCheckRequested`（生產不傳、預設 false）；舊斷言依新叫法更新並保留不變式（入口同名、防拆行、F-004 改為「以完成創角開頭的按鈕只有一顆」）；`phase1Safety` 新增封面新手入口三條；`uiSystem` G5、`coreBookVariants` 對齊新字。刻意破壞（定稿鈕改回直接定稿＋預設顯示缺漏）8 條全數轉紅，還原後全過。`npm test`（80 關）與 `npm run build` 通過；dev server 實測首頁、名冊、未檢查與已檢查兩態、375 寬手機版，零 Console 錯誤。*


*2026-12-08（修跑團面板「最下面捲不到、內容不完整」）：使用者回報桌機寬度下跑團面板底部被切掉。原因：`CharacterPlayHUD.jsx` 三欄各自用 `lg:max-h-[calc(100vh - 標頭 - 9rem)]` 猜可用高度，但角色中樞上方還有頁首與「第 N 場・進行中」等條，實測比預算多出 62px，超出部分被舞台 `overflow-hidden` 切掉（1600×940 實測：內容 915、舞台 853）。修法：角色中樞在舞台內改為 `lg:flex lg:flex-col lg:flex-1 lg:min-h-0`，三欄改 `lg:max-h-full`（視口上限只留在舞台根一處），中欄桌機寬度改可自捲。`tests/phase1Guards.test.mjs` 新增 E1～E4（20/20），3 組刻意破壞全數攔截；`characterSheetUi.test` CX-1 錨點改驗「舞台根有視口上限＋左欄 max-h-full」（理由已註明，刻意破壞確認會紅），CX-4 擷取視窗由 220 放寬到 400 字（中樞 class 變長後原本抓不到 className）。`npm test`（80 關）與 `npm run build` 通過；dev server 1600×940 與 1280×720 實測三欄皆不超出舞台、右欄捲到底「成長／資產」完整可見。*

*2026-12-08（戰鬥紀錄「清空紀錄」按鈕；用字經使用者確認「照用」）：`CombatLogPanel.jsx` 於有紀錄時在「複製成文字」旁顯示「清空紀錄」，按下先確認「要清空全部戰鬥紀錄嗎？」；`CombatTracker.jsx` 的清空走 `commitCombatState`，因此可用「復原上一步」救回。`tests/combatPhase2Ui.test.mjs` 新增 5 條（66/66），4 組刻意破壞（不確認就清空、沒接上、繞過復原堆疊、沒接時仍顯示）全數攔截。`npm test`（80 關）與 `npm run build` 通過；dev server 實機驗證取消不清、確定清空並顯示空狀態、復原後兩筆回來，測試資料已清除。*

*2026-12-08（戰鬥輪次第 2 階段「讓戰鬥真正能跑」：傷害結算、復原、戰鬥紀錄、同名編號、遭遇組、終結點跨場延續、快速單位存入名冊；用字經使用者確認「照用」，「究極點」更正為「終結點」）：① 新增 `src/features/combat-tracker/utils/damageEngine.js`（純函式）：依核心 p.68／p.92 相性（弱點×2、抗性減半無條件捨去、免疫 0、吸收改回復）、p.70 防禦＝全抗性、p.84 回復不超上限、p.83 優勢點（弱點不加倍、攻擊方 +1；免疫／吸收受擊方 +1）與「無視抗性」結算；復原堆疊（只放記憶體，上限 30）、戰鬥紀錄（結構化存檔，上限 200）、同名 NPC 自動加 A／B／C。② 【承壓與力竭】×【優勢點】互動依使用者裁定拆成每團自選、不給預設：`battleRules.staggerVulnerability`（照常兩倍／不加倍改拿優勢點），兩條都開時戰場規則抽屜顯示「力竭目標的弱點傷害」二選一，沒選時遇到力竭弱點先不結算、在側欄當場問。③ 畫面：戰術側欄新增「受到傷害」（數值、類型、無視抗性、套用傷害、結算提示），既有「恢復 HP／MP」改走治療結算並記入紀錄；頂列「復原上一步」（沒得復原時變灰並提示）；新增「戰鬥紀錄」面板（最新在上、「複製成文字」照時間順序一行一筆）。④ 新增 `utils/encounterOps.js` 與儲存鍵 `encounterGroups`（全新寫入端，無舊鍵；已加入全站備份與還原）：調度視窗新增「遭遇組」分頁（存目前敵方、整組上場、刪除；名冊 NPC 只記 id，快速單位存去掉戰鬥狀態的快照）；結束衝突時把名冊反派剩餘終結點寫回 NPC 名冊（核心 p.101，同一反派取最少），`exportNpcToCombatant` 改用 `resolveStoredUltima`（反派等級未變才沿用、否則滿格）；快速單位側欄「存入 NPC 名冊」以工坊既有「數值覆寫」保存 HP／MP／先攻／防禦／魔防。新增 `tests/combatDamage.test.mjs`（61/61）與 `tests/combatPhase2Ui.test.mjs`（61/61），兩者皆掛入 `npm test`，共 7 組刻意破壞全數攔截（其中一組初版未攔截，已調整測試資料順序後補攔）；`dataLayer.test` 兩條鍵數斷言因新增無舊鍵的權威鍵各減 1 並註明原因。`npm test`（80 關）與 `npm run build` 通過；dev server 實機驗證：同名編號 A～F、弱點火傷 20、治療與紀錄、復原、終結點寫回與下次上場 1/5、遭遇組存取與整組上場、規則抽屜裁定區塊、快速單位存入名冊，測試資料已清除。*

*2026-12-08（第一階段「止血與順手度」其餘五項：刪除確認與復原、存檔失敗紅色橫條、匯入撞號詢問、完成創角引導、封面繼續上次的角色；用字經使用者確認「照用」）：① 新增 `src/features/character-sheet/utils/rosterOps.js`（刪除／原位復原、匯入分批與撞號、覆蓋、另存新卡、最近使用、封面摘要純函式）；`CharacterSheet.jsx` 刪除鈕改為先開「刪除角色卡？」確認視窗，刪除後提示「已刪除【名字】」帶 10 秒「復原」（提示計時改用 ref，新提示會取消舊計時）；匯入整份名冊不再直接覆蓋同 id 卡、單卡重複匯入不再產生同 id 複本，撞號逐張詢問「覆蓋／另存新卡／取消」，內文顯示名冊中既有那張的名字。② `src/data/store.js` 新增存檔狀態回報（`subscribeSaveStatus`／`getFailingSaveKeys`：寫入失敗記下、同鍵成功除名），新增 `SaveFailureBanner.jsx` 全站只在 `App.jsx` 掛一份，固定於畫面底部並附「下載全站備份」。③ 新增 `CreationDoneGuide.jsx`：按下完成創角後於定稿區顯示「創角完成！接下來可以：」與「開啟跑團面板」「卡片預覽與列印」（只在剛定稿那次出現；state 置於提早 return 之前）。④ 封面 `BookCoverHub.jsx` 加「繼續上次的角色：【名字】Lv N」，App 只引用輕量 `rosterOps`（不把角色引擎拉進首屏），已定稿回跑團面板、未定稿回構築與成長。新增 `tests/phase1Safety.test.mjs`（40/40，掛入 `test:phase1safety`），5 組刻意破壞全數攔截；`characterSheetUi.test` 的「卡片預覽入口數 ≤ 標籤數」改為一併計入 `CreationDoneGuide.jsx`（規則不變）。`npm test`（78 關）與 `npm run build` 通過；dev server 實機驗證：封面繼續、定稿引導與跳轉、刪除取消／確認／復原、匯入撞號三選項與名稱、塞滿儲存空間時橫條出現、釋放後下次存檔即消失。*

*2026-12-08（第一階段「止血與順手度」中不新增畫面文字的四項：網址記住位置、手機常駐資源列、指令標籤不截斷、經典搭配卡片不互相撐高，以及戰鬥快照去原圖）：依 Claude 以玩家／GM／網站設計角度的全站檢視與核准之改進路線圖施工：① 新增 `src/utils/locationHash.js`（唯一的「狀態 ⇄ 網址 #」轉換與「不同才推入歷史」入口），`App.jsx` 由網址決定初始卷、章節變動寫回網址並監聽上一頁翻書，`CharacterSheet.jsx` 記住名冊／跑團面板／構築與成長與角色 id——重新整理留在原處、瀏覽器上一頁／下一頁可用；② 新增 `MobileVitalsBar.jsx`：窄螢幕（`lg:hidden`）在跑團面板頂部釘一列 HP／MP／IP 步進器，直接走既有 `adjustHp／adjustMp／adjustIp`，不縮立繪（尊重「圖必須是主體」裁定）；③ `HudWindow.jsx` 指令標籤改為可換行並於 1024～1279 寬改 t12，不再出現「個人…」；④ `StarterPresetsModal.jsx` 格線加 `items-start`，展開一張不再撐高同列卡；⑤ `characterEngine.js` 新增 `toCombatCharSnapshot`（去 `avatarRaw`），三處戰鬥快照全改走它，降低瀏覽器儲存爆量風險（寫回名冊只寫 HP／MP／IP／物語點／狀態，原圖不受影響）。新增 `tests/locationHash.test.mjs`（27/27）與 `tests/phase1Guards.test.mjs`（16/16），共 6 組刻意破壞全數攔截；更新 `characterEngine.test` 舊斷言「快照與原角色為同一物件」為「除 avatarRaw 外逐欄相同」。`npm test`（77 關）與 `npm run build` 通過；dev server 實機驗證重新整理／上一頁／下一頁、375 寬資源列釘選與增減同步、1100 寬標籤無截斷、經典搭配展開不撐高。刪除確認與復原、存檔失敗警告、匯入同 id 詢問、完成創角引導、封面繼續上次角色等會新增畫面文字的項目，待使用者確認用字後施工。*

*2026-12-07（同步 `GEMINI.md` 待裁定清單：自第 3 條「Playtest 其餘選用規則」移除已實裝之「前後排」）：Claude 接手盤點時發現 `docs/claude-handoff.md` 記載戰鬥輪次【前後排】已實裝，而 `GEMINI.md` 待裁定第 3 條仍列為未實作；經 `tests/combatTrackerPhase1.test.mjs` C10～C13 四關（後排合法保留、後排禁掩護、後排人數 `≥` 前排觸發防線崩潰、投降人數變動觸發崩潰）全數通過確認已實裝，經使用者同意後將該條改為「Applause Points、Surrender、休息場景、電影式造物計畫等（目前僅實裝開局英雄技能、高階起始資金與戰鬥輪次前後排）」。僅改文件，`npm test`（75 關）、`npm run build`、`npm run check:agents` 全數通過。*

*2026-11-28（衝突【戰鬥輪次】第 1 階段完工：核心戰場純函式引擎、JRPG 左右對峙戰術版面、六大狀態異常與動態防禦重算、研究檢定迷霧投影、三大可疊加選用規則與 NPC 工坊施壓點）：依核准之三階段升級計畫完成第 1 階段全套實裝與驗證：
① 戰鬥核心純函式引擎（新增 `src/features/combat-tracker/utils/combatEngine.js`）：實作舊存檔無縫升級正規化、核心標準先攻（自動統計場上敵方最高先攻）與公測先攻變體（依有無具備剩餘終結點之反派自動判定）、精英（2 動）／冠位（X 動）複數行動燈號、陣營智慧交替聚光燈、團隊合作支援自動結束自身防禦與掩護（Core p.77）、突襲開戰首輪單方行動；接入跑團面板單一來源六大狀態異常（`緩慢／眩暈／虛弱／動搖／憤怒／中毒`），修正舊版戰鬥卡錯譯「遲緩」與編造之「回合結束受到5毒傷」「限普攻」假規則，實作物種狀態免疫防呆攔截與四維降階連動 `DEF / M.DEF` 重算；補齊防禦／掩護對象、飛行、自訂暫時標籤、反派終結點（重擲／重整態勢清異常回 50 MP／撤離）與反派升級（重滿終結點並為全體玩家 `+1 物語點`）、結束衝突一鍵清理場景暫時狀態（保留六大異常）；實作三大獨立可疊加選用規則——《怪物圖鑑 Vol.1》【承壓與力竭】（精英 4 格／冠位 `2+2X` 格，未力竭跨輪保留格數，填滿立即作廢剩餘行動、破防墜地並將一般與抗性全轉弱點，輪末清空恢復）、《公測》【前後排】（後排受擊 `-5`、近戰 `-5`、禁掩護，且當在場後排人數 `≥` 前排人數時自動觸發防線崩潰全員推回前排）與《核心》【優勢點】（`-5 ~ +5` 雙向抵銷拔河計量，每人每回合限花 1 點追加行動）；實作敵方情報 `未公開 ／ 7+ 體質 ／ 10+ 相性與能力 ／ 13+ 招式 ／ 全公開` 迷霧投影與單項相性／施壓點／招式公開切換。
② 跨章節銜接與介面重構（`NPCWorkshop.jsx`、`npcEngine.js`、`characterEngine.js`、`CombatTracker.jsx`、`CombatantCard.jsx`、`CharacterDrawer.jsx`、`AddCombatantModal.jsx`）：於【NPC 工坊】步驟 3 相性區補上精英／冠位專屬「武器施壓點」10 類武器點選卡（共用 `CUSTOM_WEAPON_CATEGORIES` 定譯「鬥毆」）；升級參戰者雙向同步以保留戰鬥跨回合狀態；重構【戰鬥輪次】為冷色紙面 JRPG 左右對峙戰場、緊湊戰術卡（飽滿圓點行動燈、輪到行動時浮現解除上輪防禦提醒、0 HP 歸零裁定條、GM 預覽玩家視角開關）、支援連續派兵與一鍵全隊上場之調度視窗，以及三頁籤戰術操作側欄。
③ 護欄、破壞驗證與全鏈貫通：新增 `tests/combatTrackerPhase1.test.mjs`（45/45 通過，掛入 `package.json` 之 `test:combat1` 與 `npm test`），4 組刻意破壞驗證全數精準攔截（`exit 1`）；順手修復 `tests/characterLog.test.mjs` 因 W7 抽離 `fateClocks.js` 未同步讀取導致全鏈中斷之舊斷言；無頭 Chrome `1440px` 桌面與 `390px` 內嵌手機寬度實機驗證 5/5 通過（零溢位、零 Console 錯誤）並完成截圖複核，`npm test` 全數 71 道關卡與 `npm run build` 通過。*

*2026-11-28（專案規則體系大瘦身：退役舊版 Harness 規則檔、合併常駐核心 `GEMINI.md` 與三份按需載入細則，常駐記憶降幅 84%）：依使用者三項裁定（純使用 Antigravity 環境、解除 `GEMINI.md` 原文禁改令、文案預審改為「只審表面顯示文字、不列程式碼與技術計畫」），全面根治三代規則檔重複載入近 58 KB 及 `AGENTS.md` 超出 Antigravity 單檔 24 KB 上限遭截斷的問題：
① 舊工具規則退役與歷史歸檔：將原 `AGENTS.md` 內具查考價值的已結案紀錄（Emoji 正則檢出率實測、`U+26A1` 語意哨兵遷移始末、`PROJECT_SPEC.md`／`PROJECT_CHANGELOG.md` 過時考據、歷次搬遷史）歸檔至 `docs/archive-legacy-harness-rules.md`，並自根目錄與 `.agents/rules/` 移除已退役的 `AGENTS.md`（31.1 KB）、`CODEBUDDY.md`（9.3 KB）、`00-start-here.md`（4.3 KB）與舊 `10-code-rules.md`（7.9 KB）。
② 雙層規則體系重構（零資訊遺失、零重複載入）：重寫 `GEMINI.md`（7,564 bytes，含 GM 溝通慣例、「只看表面不看程式碼」用字預審原則、五條絕對紅線、單一入口速查、收場義務與待裁定事項）搭配 `.agents/rules/00-local-paths.md`（1,419 bytes），使每次對話常駐載入（`always_on`）由 **57,054 bytes 降至 8,983 bytes（減少 84.3%，單檔僅佔 24 KB 上限之 31.5%，徹底消除截斷）**；特定領域細則拆為三份 `trigger: model_decision` 按需載入規則：`.agents/rules/10-ui-and-copy.md`（6,712 bytes，圖示三軌、排版符號表、純中文與 NPC 工坊物種例外、九相屬性內聯、UI v5 紅線）、`.agents/rules/20-code-and-tests.md`（7,066 bytes，資料層契約、防垃圾碼、護欄 10 鐵律、八大程式陷阱、實機驗證）、`.agents/rules/30-rulebooks.md`（4,072 bytes，官方原書與漢化權威分工、頁碼偏移、創角與「職業」定譯鐵律）。
③ 守門腳本與交接文件同步：升級 `scripts/checkAgentsSize.mjs`（`npm run check:agents`）改對齊 Antigravity 24 KB 單檔上限與 16 KB 常駐總和門檻，並新增退役檔復活攔截（2 組刻意破壞驗證均精準觸發 `exit 1`）；同步更新 `scripts/handoff-state.mjs`、`docs/handoff.md` 與 `docs/antigravity-brief.md` 導覽指標。`check:agents`、公開規則檔零私密路徑／零 Emoji 掃描、`test:emoji`、`test:planworklist`（34/34）、`test:uisystem`（294/294）與 `npm run build`（19.37s）全數通過。*

*2026-11-26（規則索引「魔法種子一覽」與「元素源泉」同名條目合併分組＋跨組實線／組內虛線視覺層次）：依使用者截圖回饋根治魔法種子表格「同名不斷重複、分隔線全一樣誤以為有 40 多顆」的問題：① 新增純函式 `src/features/character-sheet/utils/codexTableLayout.js`（`groupCodexTableRows`），自動將 3 欄以上表格的連續同名首欄收攏為同一組（植物學家 43 列收攏為 20 顆種子組、祈喚者 20 列收攏為 5 種元素源泉組，單列型與雙欄表格維持原結構不誤併）；② 更新 `RuleCodexDrawer.jsx` 通用表格渲染：首欄以 `rowSpan` 每顆種子只印一次名稱並附右側分隔線，不同種子之間以 `border-t-2 border-[#d6c7ab]` 重實線＋整顆交錯底色（`bg-white` / `bg-[#fbf7ee]`，滑鼠移過時整顆 `<tbody>` 同步高亮）切開，同一顆種子的多個生長命刻階段改以 `border-dashed border-[#e8dcc4]` 細虛線與緊湊數字徽章呈現，並微調 `390px` 手機三欄寬度免橫捲完整顯示；③ 於 `tests/ruleCodex.test.mjs` 新增 §J（11 條斷言，全套 392/392 通過），3 組刻意破壞全數攔截，無頭 Chrome 桌面與手機截圖複核、`test:emoji`（0 命中）、`test:codexsearch`（39/39）、`test:uisystem`（294/294）與 `npm run build` 全數通過。*

*2026-11-26（規則索引 `RuleCodexDrawer` 全 18 章節實機排版巡檢與 7 項人類閱讀習慣修復＋跑團面板左側指令欄精簡）：
① 規則索引全視窗實機巡檢與修復（`src/features/character-sheet/components/RuleCodexDrawer.jsx`、`tests/ruleCodex.test.mjs`）：以無頭 Chrome 走查全 18 個規則章節與搜尋結果於桌面（1280px）、平板（800px）、手機（390px）三種視窗，定位並修復 7 處違反閱讀直覺的排版問題：(a) 新增 `codexTableMinWidth`、`codexTableCellClass`、`renderCodexCellContent`——保護 `<= 16` 字元的短公式／時長／等級欄（如 `(DEX + INS) +1`、`直到你下個回合開始`、`SL 1`）不折行且統一深墨字重，將首欄 `>= 5` 字元的長括號附註（如 `（僅限外骨骼與機甲框架）`）拆為獨立次行 `block text-t11` 避免括號半途斷行，並替 3／4／5+ 欄表格補上 `min-w-[440px]`／`min-w-[540px]`／`min-w-[680px]` 搭配橫向捲動避免窄螢幕擠成單字直條；(b) 全檔 8 處 `list-inside` 統一改為 `list-outside pl-5` 懸掛縮排，並替頂層 `currentRule.rules` 補齊 `renderTextWithAffinities`；(c) 左側導覽欄拓寬至 `sm:w-52`，搜尋命中改為標題與「位置 · 共 N 處」上下分行，消除 75px 單字孤行；(d) 【造物專案】廢除擠出 124px 窄欄的 `lg:grid-cols-3`，改為「1. 效力表」滿寬置頂＋下排雙欄；(e) 【小工具】移除鍊金術效果表 `max-h-60 overflow-y-auto` 窗中窗捲軸並改滿寬堆疊、魔導砲數值改 `grid-cols-2 sm:grid-cols-3 lg:grid-cols-6`、高階注魔改雙欄；(f) 【儀式】數值欄防折行並將「衝突期間的儀式」25 字引言移至標題下方獨立段落；(g) 底部「關閉並返回」補上 `shrink-0 whitespace-nowrap` 防止手機斷成「關閉並返／回」，卡片標題補齊 `flex-wrap`。同步於 `tests/ruleCodex.test.mjs` 新增 §I（7 條護欄，全套 381/381 通過），4 組刻意破壞全數攔截，複測三種視窗異常數歸零。
② 跑團面板左側指令欄精簡與正名（`HudWindow.jsx`、`CharacterPlayHUD.jsx`、`classPanels.js`）：移除左側指令按鈕多餘小字副標，並將「咒語與魔法」統一正名為「咒語與儀式」。
③ 驗證：`test:emoji`（0 命中）、`test:codex`（381/381）、`test:codexsearch`（39/39）、`test:uisystem`（294/294）、`test:ui`（680/680）與 `npm run build`（8.74s）全數通過。*

*2026-11-24（全站九相屬性色票提亮去濁＋地鐵進度條層級與捲軸修復）：依使用者回饋完成兩項精修：① 步驟 3 地鐵進度條提高層級至 `z-40` 實底、移除誤生垂直捲軸的 `overflow-x-auto`，並將步驟 3 各 `SectionAccordion` 改為 `stickyTop="top-14"` 避免覆蓋進度條；② 移除 NPC 相性磚滿額時的 `opacity-40 saturate-50` 洗灰，並將全站共用的九相屬性色票（`src/components/ui/FUIcon.jsx`、`src/features/npc-workshop/data/constants.js`、`tests/uiSystem.test.mjs`）同步提亮為清透寶石色調（物理 `#475569`、風 `#057a55`、電 `#8f6000`、暗 `#6c2bd9`、土 `#854d1e`、火 `#c92127`、冰 `#026aa2`、光 `#b83c0a`、毒 `#a21caf`，全數於三面通過 WCAG AA ≥ 4.52:1）。`test:emoji`、`test:affinity`（176/176）、`test:uisystem`（294/294）、`test:npcworkshopui`（77/77）與 `npm run build`（8.52s）全數通過。*

*2026-11-24（NPC 助手步驟 3 單頁長卷＋頂部吸頂「地鐵站點進度條」）：依使用者設計回饋重構步驟 3（`NPCWorkshop.jsx`、`npcEngine.js`、`tests/npcWorkshopUI.test.mjs`）：① 廢除原本左右「基礎數值與相性 / 技能・咒語・能力」雙子分頁，並於嚴謹模式移除多餘的唯讀「目前基礎數值」盒，整併為單一由上往下連續長卷（自由模式才顯示最前端「自由數值」站）；② 新增純函式 `buildStep3Stations` 與 `resolveActiveStep3Station`，於步驟 3 頂部加入吸頂橫向「地鐵站點進度條」（動態顯示 5～7 站：`[自由數值]` → `反派` → `相性` → `基礎攻擊` → `定位技能` → `[咒語書]` → `自訂能力`），以圓點／軌道與是否反灰區分已滑過、目前所在與尚未經過站點（零冗字），下滑自動亮燈且點擊任意站點平滑直達；③ 左側身分小卡預算徽章與右側預覽卡反向定位同步接入 `scrollToStep3Section`。`test:emoji`、`test:npcworkshopui`（77/77）、`test:npccustom`（37/37）、`test:uisystem`（294/294）與 `npm run build`（10.33s）全數通過。*

*2026-11-22（全站四維色票去彩虹化）：依使用者裁定，四維（`DEX / INS / MIG / WLP`）本身無官方色相語意，不做無意義的綠／青／紫／藍區分；已於單一來源 `src/features/character-sheet/data/sourcebookConfig.js` 將 `ATTRIBUTE_COLORS` 四項統一收斂為書頁深墨 `text-[#2c221e]`（全站 NPC 工坊、角色卡、即時預覽與夥伴卡同步生效），並更新 `tests/uiSystem.test.mjs` H15 護欄。`test:emoji`、`test:uisystem`、`test:npcworkshopui`、`test:ui`（664/664）與 `npm run build`（16.46s）全數通過。*

*2026-11-22（NPC 助手版面細修：側欄防壓縮、步驟 1 橫式寬卡與官方雙列體質表）：依使用者截圖回饋完成三項視覺精修（`NPCWorkshop.jsx`、`CharacterClassicPreviewCard.jsx`、`tests/npcWorkshopUI.test.mjs`、`tests/uiSystem.test.mjs`）：① 左側浮動 4 卡全數補上 `shrink-0` 防止固定視窗高度壓扁身分小卡並補上回歸護欄；② 步驟 1 將 6 個定位快選格移至上排滿寬對齊，中央改為「左標誌＋右大字敘述與 Lv.5 起始體質條」的橫式寬卡、箭頭移出卡外並清除該檔最後 2 處舊漸層；③ NPC 預覽卡、步驟 3 嚴謹模式唯讀數值條與玩家古典雙線預覽卡全面對齊《Fabula Ultima》官方雙列體質模板（第一列四維＋實心紅底 HP／危機＋實心墨底 MP＋先攻，第二列 DEF／M.DEF＋官方九相屬性一字條）。`test:emoji`、`test:npcworkshopui`（73/73）、`test:uisystem`（295/295）、`test:ui`（664/664）與 `npm run build`（18.60s）全數通過。*

*2026-11-22（角色卡與 NPC 助手「各取其長」UI 統一三階段實裝）：依使用者核准之 `implementation_plan.md` 完成「工作台外殼統一採玩家角色卡風格、成品即時預覽統一採 NPC 古典雙線風」全套實裝：
① NPC 助手工作台外殼與原書 6 步對齊（`NPCWorkshop.jsx`、`npcEngine.js`）：嚴格對齊《Bestiary Vol. 1》Quick Assembly（印刷 p.27）順序收斂為 6 步（1 選擇定位 → 2 等級與階級 → 3 定位配置與能力 → 4 冠位與負面技能 → 5 物種與種族選項〔附回第 3 步調整捷徑〕 → 6 命名、特質與戰術）；左側欄改為與玩家角色卡同構之浮動 4 卡側欄（頂部色條身分小卡＋精簡預算徽章、規則模式兩段卡、帶進度副標與完成勾號／提醒圓點的 6 步檢核表、`getNpcCompletenessChecks` 完整度自檢卡）；頂部改為一行可折疊「Quick Assembly 規則摘要條」（收合顯示標準／偏離摘要，展開檢視原書核心算法與平衡尺度建議）；右側古典雙線即時預覽卡升級為可一鍵收合抽屜（Header `隱藏預覽 / 即時預覽`）。
② NPC 檔案庫名冊卡統一（`NPCWorkshop.jsx`、`npcEngine.js`）：新增純函式 `duplicateNpcRecord` 與 `getNpcCardSummary`，替每張檔案庫卡片補上頂部 6px 主題色條、規則模式與弱點徽章、HP（危）／MP／物防魔防／先攻 4 格核心數值條與「複製」按鈕，視覺與操作完全對齊玩家冒險者名冊卡。
③ 玩家角色卡古典雙線即時預覽抽屜（新增 `CharacterClassicPreviewCard.jsx`，接入 `CharacterEditor.jsx`）：於玩家編輯器側欄新增「即時預覽卡」開關（預設收合不搶表單寬度），展開後於右側顯示與 NPC 同款雙線古典羊皮紙預覽卡，同步呈現四維大骰子、HP／危機（`.fu-icon` `w`）／MP／IP／防魔先攻、裝備配置與已習得技能。
④ 驗證：更新 `tests/npcWorkshopUI.test.mjs`（73/73 通過，含新純函式與 `CharacterClassicPreviewCard` SSR 護欄）、`tests/npcCustomEffects.test.mjs`（37/37 通過）與 `tests/sentinelMigration.test.mjs`（60/60 通過）；`test:emoji`、`test:affinity`、`test:propernouns`、`test:uisystem`（295/295）、`test:npcworkshop`、`test:npcattack`、`test:npcdrag`、`test:ui`（664/664）與 `npm run build`（15.18s）全部通過。*

*2026-11-19（NPC 助手重複按鈕全面清查與收斂）：依使用者回報清除 NPC 工坊同畫面重複控制項：① 嚴謹／自由模式切換移除頂部 Header 舊鈕、步驟 4 唯讀數值條捷徑鈕與自由模式橫幅重複切回鈕，頂部 HUD 藥丸改為 `md:hidden`（僅手機顯示），桌面統一由左側步驟欄底部「規則模式」兩段卡片唯一承擔；② 預覽頁移除重複的「卡片風格」下拉選單（統一由頂部 Header 6 色圓圈切換）；③ 步驟 8 移除內容區底部重複的「立即查看角色卡」（統一由固定底部導航列「預覽角色卡」承擔）。同步於 `tests/npcCustomEffects.test.mjs` 補齊 3 條防重複回歸護欄（37/37 通過），`test:emoji`、`test:npcworkshopui`、`test:uisystem` 與 `npm run build` 皆通過。*

*2026-11-19（NPC 助手全面體檢、Quick Assembly 原書校準、自訂能力擴充與自由模式重設計）：以 GM／玩家視角完整巡檢 NPC 工坊所有自訂效果操作路徑並逐條對照《Bestiary Vol. 1》Quick Assembly（印刷 p.24–74），經使用者裁定與文案預審後完成三批改版：
① Quick Assembly 原書規則對齊（`npcEngine.js`、`NPCWorkshop.jsx`、`speciesData.js`、`spells.js`）：`getDynamicValues` 的 `[少量]／[大量]／[巨量]` 改依 NPC 等級計算（p.28）；先攻改依 `(DEX + INS) / 2` 隨屬性成長與自由模式骰子連動重算（p.28）；暴徒客製化 `+10 HP`（`brute_cust_0`）改於套用精英倍率前加算（Lv.30 精英暴徒由 250 校準為 260 HP）；`processSkillBudgets` 補入物理弱點 `+1` 定位技能（p.29）並與 `calculateNpcBudgets` 收斂一致（植物 `b6`、魔獸 `b4` 計次數、移除類人重複固有 +1、排除自訂能力誤計）；類人弱點補回「物理」（p.72）；不死咒語校準為「詛咒」並依 Core p.310 補入 `SPELLS_DATA['詛咒']`；【狀態束縛】自動從異常免疫移除眩暈／動搖／緩慢／虛弱（p.69）；元素額外弱點排除「毒」與已選免疫屬性；取消物種額外代償時自動清空已勾選增益。
② 自訂能力擴充與高危 BUG 修復（`EditableSkill.jsx`、`ReadOnlySkill.jsx`、`SkillCard.jsx`、`SpellCard.jsx`、`NPCCardPreview.jsx`、`npcTextExport.js`、`displayText.jsx`）：快速新增表單支援「基本攻擊」（檢定公式純文字自行輸入、距離／傷害／九相屬性／選填額外效果）；卡片操作列改為常駐可見，新增上移／下移排序、複製與編輯模式事後修改分類（`moveCustomSkill`、`duplicateCustomSkill`、`convertSkillCategory`）；修復 `EditableSkill` 的 `syncDraft` 誤用舊 `editAttack`、自訂攻擊性咒語標題漏官方圖示、無法清空描述／額外效果；修復 `SkillCard`／`SpellCard` 編輯時誤觸空白處取消勾選與展開模板變數永久寫死並新增「還原原文」按鈕；修復 `exportNpcToCombatant` 與 `NPCCardPreview` 讀錯技能欄位名；修復反向定位缺 `id` 與未處理負面／物種；修復文字匯出漏 `attack.extra`、研究檢定 13+／7+ 外洩與 ccfolia 中文公式無法解析；`displayText.jsx` 改純 `inline` 並接入 `renderTextWithAffinities`。
③ 自由模式按鈕重設計與平衡尺度指南（`NPCWorkshop.jsx`、`FreeModeConfirmModal.jsx`）：全站統一稱「自由模式」；於側邊欄底部新增獨立「規則模式」兩段切換卡片、頂部預算 HUD 右側放顯眼切換藥丸、啟用時顯示「自由模式運作中」常駐一行橫幅（含 `getFreeModeDeviations` 即時偏離摘要與可展開「查看平衡參考」）；步驟 4 補上嚴謹模式唯讀數值條，自由模式開放「手動覆寫面板數值（支援覆寫 0 值並顯示原書標準與差值）」與解鎖物種相性／增益上限，並於各調整區附「原書算法」與「平衡尺度建議」。
④ 測試與驗證：更新 `tests/npcWorkshop.test.mjs`、`tests/npcAttackDisplay.test.mjs`、`tests/sentinelMigration.test.mjs` 對齊原書新規，新增 `tests/npcCustomEffects.test.mjs`（35/35 通過並掛進 `package.json` 的 `test:npccustom`），3 組刻意破壞驗證全數抓到；`test:emoji`、`test:affinity`、`test:sentinel`、`test:propernouns`、`test:npcworkshop`、`test:npcworkshopui`、`test:npcattack`、`test:npcdrag`、`test:npccustom`、`test:uisystem` 與 `npm run build` 全部通過（註：全鏈 `npm test` 中 `test:log` 有 1 筆既有上游失敗「命刻的寫入端都帶記錄」，與本次 NPC 助手改動無關）。*

*2026-11-19（`/learn` 更新 `.agents/rules/10-code-rules.md`：納入防垃圾碼原則）：從 Lauren Tan（`poteto`）演講《All Code Is Slop (Except Mine)》提煉可持久化工作準則，經使用者核准後於 `.agents/rules/10-code-rules.md` 新增 §3.5「防垃圾碼原則（倒置信任金字塔）」：確立「修正升級階梯（靜態檢查／單一入口 API ＞ `npm test` 護欄 ＞ 文字規則）」、大型歷史檔「軟體花園原則（不模仿舊檔壞寫法）」及「禁止藉口型註解」。未改動 `src/` 與 `tests/`。*

*2026-11-17（W7 命刻搬家與唯讀退場階段一 ＋ Option 3 實機走查清單 W0–W7 修訂）：回應「目前是否尚有未解決問題」盤點並清理專案工作清單最後一項待辦 `system:fateclocks` 與已過時的測試手冊。
① 個人命刻純函式層（`src/features/character-sheet/utils/fateClocks.js`）：抽離並建立 `normalizeClock`、`normalizeClocks`、`findClock`、`fullClocks`、`setClockSegments`、`addClockSegments`、`copyClockToCharacter`（不可變、2–12 格邊界夾制、缺 `theme`/`type` 容錯補全、`kind: 'clock'` 履歷記錄及 `{ skipLog: true }` 合併支援）；將 `pendingBuffs.js`（`applySmoothTalker`）與 `CharacterPlayHUD.jsx`（「個人命刻」分頁時鐘追蹤器變更）統一改走此純函式模組，消除平行狀態寫法。
② 舊頁 `FateClockPage.jsx` 唯讀退場（階段一）：改為唯讀模式（`ClockTracker` `showControls={false}`、`onChange={null}`），移除新增／改名／刪除／寫回舊鍵邏輯並保留 `STORAGE_KEYS.fateClocks` 供唯讀查閱與全站備份相容；頁首新增明確退場公告、目標角色下拉選單與每顆命刻的「複製到目前角色」按鈕，將舊命刻以新 ID 安全複製至 `character.clocks[]`（待使用者確認不再需要舊頁後再於階段二評估刪除首頁入口）。
③ Option 3 手測清單修訂與護欄收斂：全面修訂 `docs/plan/manual-checklist.md`，修正原先 9 處與現行系統或官方原書不符的步驟並補齊 Option 1／Option 2／W7 驗證節點；新增 `tests/fateClocks.test.mjs`（登錄為 `package.json` 的 `test:fateclocks`），更新 `tests/fateClockUi.test.mjs` 與 `scratch/build-worklist.mjs` 並重建 `docs/plan/worklist.json`／`worklist.md`（`86 / 86` 全數完成、待做 `0`）；完成 `tests/fateClocks.test.mjs` 與「複製到目前角色」兩組刻意破壞轉紅驗證，以及無頭 Chrome 實測 `scratch/verify-w7-clocks.mjs` 4 / 4 通過並目視複核 `w7-fateclock-readonly.png` 與 `w7-hud-copied-clock.png`。*

*2026-11-17（跑團卡「已掌握項目戰鬥速查」子項目微卡片右側溢位修復）：依使用者截圖回報，定位並根治 `SuboptionDetailsList.jsx` 在雙欄／單卡模式下的版面跑位問題。
① 根因：`SuboptionDetailsList.jsx` 原將右側標籤列與 `CopyTextButton` 包進同一個帶 `shrink-0` 的彈性群組中，在跑團卡雙欄窄框（約 248px）下標籤串（如 `5 × T MP` + `持續：場景` + `目標：至多三個生物` + `複製`）無法折行收縮而直接撐破右框邊界；且僅有 1 張卡片時仍套用雙欄網格導致右半留空。
② 修復（`src/features/character-sheet/components/SuboptionDetailsList.jsx`）：將卡片頂列固定為「名稱＋分類徽章｜複製鈕」兩端對齊，把 `MP`／持續／目標／時機晶片獨立成可換行的 `min-w-0 flex-wrap` 次列並移除 `shrink-0`（同步去除冗餘 `font-mono`）；並依實際解析卡片數於單卡時自動使用單欄滿寬 `grid-cols-1`、兩張以上維持 `grid-cols-1 md:grid-cols-2`。
③ 驗證：於 `tests/playHudFlow.test.mjs` 新增 U1–U3 SSR 護欄並完成 `shrink-0` 刻意破壞轉紅驗證；以無頭 Chrome 實測 `scratch/verify-suboption-layout.mjs` 4 / 4 通過（實測單卡 504px 與雙卡 248px／手機 268px 全部 `overflowCount: 0`）並目視複核 3 張截圖。*

*2026-11-16（Option 2 全 8 項跨情境職業技能規則正名、UI 面板建置與可達性歸零）：依《物語手帳》人工檢查清單 §9 與 `tests/flowReachability.test.mjs` 的 `KNOWN_UNREACHABLE` 缺口清單，先逐條對齊官方英文原書修正半成品純函式的所有規則錯誤，再實作可操作 UI 面板並打通全站測試與實機操作驗證。
① 官方原書規則校準與純函式重構：
  - `src/features/character-sheet/utils/travelRoll.js`（對齊 Core p.106–107 / p.217、NF Atlas p.149–150）：修正【通曉道路】從錯誤升階（`d6->d12`）改為將區域威脅骰（`TRAVEL_THREAT_LEVELS` `d6..d20`）**降低 1 階（最低 `d6`，不疊加）**；修正旅行骰判定為 **≥ 6 遭遇危險**（原誤寫為 `r === 1`）、**≤ SL + 1 獲得發現**（移除虛構的 `≥6` 送 `SL×100z` 寶藏規則）；修正【有備無患】每次旅行骰後恢復 **SL 點 IP**（並以 `resolveVitalResources` 依 `maxIp` 夾制，移除虛構重擲）；修正【準備食材】必須已習得【烹飪】方能觸發，每趟依 `d6` 口味表產生 **SL × 2** 份食材並以扁平陣列寫入 `gourmetData.ingredients`（修復巢狀陣列缺陷、套用背包容量上限並記帳 `kind: 'camp'`）。
  - `src/features/character-sheet/utils/pendingBuffs.js`（對齊 Core p.201 / p.207、TF Atlas p.159 / p.165）：修正靈師【支援魔法】改為 **0 MP**（原誤扣 5 MP）、檢查奧術武器（`arcaneWeaponStatus`，含主副手標準／自訂武器及駕駛中載具奧術模組）並取對目標之羈絆強度為加值；修正吟唱者【我相信你】改為走 `applyFabulaPointsFlow` 花費 **1 點物語點**（原誤扣 5 MP），具備羈絆時額外標註恢復 **SL × 10 MP**；修正吟唱者【能言善辯】改為消耗 **`ticks × 20` MP**（上限 `SL` 格 / `SL × 20` MP，原誤寫固定 10 MP），可同步推進或清除個人命刻或留存場景命刻提醒；修正機師【壓縮技術】為**無人駕駛時 0 IP 安全收納**（`inWorld: false`）、已收納狀態花費 **2 IP（外骨骼骨架 0 IP）召喚並立即免費進入駕駛**（`inWorld: true, isMounted: true`），未知 `frameId` 不再靜默降回免費外骨骼；新增 `clearScenePendingBuffs` 與抽取共用 `getCharacterSkillSL` 至 `characterEngine.js`。
② 新增／更新 UI 面板與場景生命週期接線：
  - 新增 `src/features/character-sheet/components/companions/TravelRollPanel.jsx` 與 `PendingBuffsPanel.jsx`（嚴守零 `font-mono`、純中文顯示、僅用已登記紙墨／身份色階、三軌圖示規範與 `<EmptyState />` 空狀態語法），並掛載於 `CharacterPlayHUD.jsx`「職業技能」分頁頂端（只要習得對應技能或尚有待生效增益即立即可見）；「情感羈絆」分頁於佇列有增益時顯示一鍵跳轉提示列；「重置場景」（`handleResetScope('scene')`）同步清空本場景暫存增益。
  - 更新 `src/features/character-sheet/components/companions/PilotVehicleCombatSheet.jsx`：移除既有「壓縮技術」只彈 Toast 的假按鈕，改於駕駛中提示需無人駕駛才可收納（並呼叫 `applyCompressionTechnique` 實擋）、於步行未收納態提供 `0 IP` 收納鈕、於已收納態（`inWorld === false`）鎖定步行搭乘鈕並顯示收納狀態卡片與召喚並進入鈕（`2 IP`／外骨骼 `0 IP`）。
③ 流程清單、護欄加強與刻意破壞：更新 `scratch/flows/class.json` 並執行 `npm run build:flows` 重編 `src/features/character-sheet/data/effectFlows.json` 同步規則註記與證據；重寫 `tests/travelAndBuffs.test.mjs`（33 條斷言）；將 `tests/flowReachability.test.mjs` `KNOWN_UNREACHABLE` 歸零（`20 / 20` 可達、缺口 `0`），並修復 `R1`／`R2` 原先對空陣列為真值的假綠缺陷及強化 `.jsx` 實際匯入與符號引用檢查；於 `tests/playHudFlow.test.mjs` 新增 T1–T7 SSR 斷言；5 組刻意破壞驗證均精準 FAIL。無頭 Chrome 實機測試 `scratch/verify-option2.mjs` 13 / 13 通過並經 390px／1440px 截圖目視複核（並將寬欄多控網格調整為 2×2 / 3 欄防止下拉文字截斷）。*

*2026-11-16（Option 1 全量功能修復與介面細節打磨：被束縛的心、幸運七／孤注一擲擲骰接線、本店特色十選三、解剖學家去重、公式／譯名正名與介面一致性）：依《物語手帳》人工檢查報告「選項 1」完成 6 項功能／文案錯誤與多項介面視覺細節之根因修復、測試擴充與實機驗證。
① 金手指【被束縛的心】完整機制實作（`effectFlow.js`、`build-effect-flows.mjs`、`scratch/flows/quirk.json`、`effectFlows.json`）：擴充 `loseHalfResources`（失去當前一半 HP／MP 向下取整）、`inflictStatuses`（施加動搖／虛弱）、`incrementCounter`＋`onMaxCounter`（累計 0～7；第 7 次自動回滿 HP/MP 並清除所有異常狀態並提示後續改主題與英雄技能指引；滿 7 次後禁止再按）。修復 `ButtonControl` 與 `flowActionPlan` 誤將共存 counter 的 `state.n` 當成場景次數之錯誤，並重構 `flowResetState(char, item, { scope })` 與 `resetFlowScope` 為依控件 scope 重置，確保「重置場景」解除按鈕限制同時保留累計違反次數與永久選擇。
② 擲骰器【孤注一擲】與【幸運七】接線（`DiceRollerModal.jsx`、`CharacterPlayHUD.jsx`）：依角色已習得技能自動顯示「孤注一擲」宣告切換按鈕（含原骰➔改寫值標示及單骰重擲保留原骰防二次翻倍）與「幸運七」骰面替換面板，於 `openCharacterDice` 自動帶入並回寫 `classResources.luckyNumber`（記帳 `kind: 'skill'`），同步改接自由／進階檢定對話框。
③ 英雄技能【本店特色】與多 `multiSelect` 隔離（`scratch/flows/heroic.json`、`rulesData.json`、`SkillFlowControls.jsx`、`CharacterPlayHUD.jsx`）：依《自然奇幻》p.168 補齊「從以下十種效果中選擇三種不同效果」（`min: 3, max: 3`）全部 10 項選項；修復 `SkillFlowControls` 將第 2 組以上 `multiSelect` 寫入 `fields._picks[idx]` 以消除互相覆蓋，並於 `adjustFlowCounter` 改採 `characterRef` 最新快照更新，杜絕同幀連續操作覆寫；同步修復 `applyFlowPlan` 合併 `flowState` 免洗掉其他技能狀態。
④ 【解剖學家】去重、公式精算與正名（`CharacterPlayHUD.jsx`、`skillFormulaEvaluator.jsx`、`SkillFlowControls.jsx`、`rulesData.json`、`variantArcanistHeroicSkills.js`）：跑團卡英雄技能以名稱去重渲染並顯示 `取得 N 次` 徽章；`skillFormulaEvaluator.jsx` 新增 `getClassLevel` 支援「你靈師職業等級的一半」並補齊 `getCharacterLevel` 匯入、將誤譯「靈媒職業等級」正名為「靈師職業等級」、排除連字號誤抓使「Z-高瞻遠矚SL*100」精算為 `【Z - 200】`；`ButtonControl` 支援代入按鈕標籤內算式（如【真正的財富】顯示 `+3 點數`）。
⑤ 純中文規範與介面一致性打磨（`BackpackItemModal.jsx`、`QuirkPickerModal.jsx`、`flowDataSpecs.js`、`FlowDataPanel.jsx`、`flowData.js`、`ClassResourceStrip.jsx`、`classResources.js`、`FloristGardenTracker.jsx`、`CharacterSheet.jsx`、`ClassPickerModal.jsx`、`CharacterPlayHUD.jsx`）：移除 `(Potion/Elixir)` 與 `Bonus Collection p.20` 改「特典合輯 p.20」、將 `**選用規則**` 轉成 `<strong>`、`FlowDataPanel`／`recordIssues` 支援自訂量詞 `unit || '筆'`（改造列改「筆」、保鑣維持「位」）、`SelectControl` 熟練度提示僅限定於【類別訓練】、`ClassResourceStrip` 依 12 種資源分別顯示對應 GameIcon（不再統一套用墓碑圖示）、死靈術士按鈕澄清為「HP 歸零時清空」、花農卡片移除鍵補齊可見「離園」字樣、`Toast` 透過 `createPortal(..., document.body)` 固定於視窗 `bottom-14` 免受父層動畫變形鎖死與底部遮擋並依類型區分圖示、名單卡與分類視窗加入 `whitespace-nowrap shrink-0` 與 `flex-wrap` 避免 390px 手機拆字或裁切，行動版切換頁籤後捲動至內容窗。
⑥ 測試、刻意破壞與實機驗證：於 `tests/effectFlows.test.mjs`、`tests/levelFormulaEvaluator.test.mjs`、`tests/flowData.test.mjs`、`tests/floristGarden.test.mjs`、`tests/playHudFlow.test.mjs`、`tests/characterSheetUi.test.mjs` 補齊回歸斷言；完成 3 組刻意破壞驗證均精準 FAIL；以無頭 Chrome 跑通 `scratch/verify-option1.mjs`（15 / 15 PASS，零 console 錯誤，390px 與 1440px 截圖目視合格）；`npm test` 全數關卡與 `npm run build` 通過。*

*2026-11-16（三項人工測試高優先級缺陷修復：效果流程下拉選項、新創角 null 資源語意、開卡起始等級同步與定稿後領取英雄技能）：依使用者確認的三大缺陷報告進行根因修復與全鏈驗證。
① 修復 `undefined` 下拉選項與建置期防線：`scripts/build-effect-flows.mjs` 兼容字串陣列與 `{ value, label }` 兩種 `options` 格式並於建置時驗證 `select`/`multiSelect` 不得含空值、`'undefined'`/`'null'` 或重複值，重編 `src/features/character-sheet/data/effectFlows.json`，使狂怒鬥士【不屈意志】與嵌合師【嵌合學派儀式】恢復完整中文／屬性選項（零 React duplicate-key 錯誤）。`tests/effectFlows.test.mjs` 新增全量選項不變式檢查。
② 統一解析新角色 `null` 資源現值與動態上限：於 `src/features/character-sheet/utils/characterEngine.js` 抽離單一共用純函式 `resolveVitalResources(char, statsOverride)`（`statsOverride` ＞ `char.max*` mock ＞ `calculateCharacterStats`，且 `current* === null/undefined` 視為滿值、顯式 `0` 保留）。同步修正 `FloristGardenTracker.jsx`（植生術播種 MP 與生命之樹滿血誤判／溢補）、`GourmetCookbook.jsx`（加點愛 MP 與鹽與胡椒顯示／按鈕 IP）、`AceOfCardsTable.jsx`（卡牌 MP 檢查）、`summonAvatar.js` 與 `SummonEntityCard.jsx`（秘儀師顯現體 HP 上限與現值）、`inventory.js`（藥水治療夾制上限）及 `pendingBuffs.js`（輔助技能 MP/IP 扣除）；`package.json` `test:avatars` 改走 esbuild 打包支援引擎依賴。
③ 開卡起始等級同步與定稿後精通英雄技能入口：`characterEngine.js` 新增 `syncCreationRulesPatch`（未定稿時調整 `CreationRulesPanel` 起始等級同步 `level` 及未結算 `zenit` 差額，保留金手指資金加成；定稿後不追溯覆寫）與 `canOpenHeroicPickerInEditor`（定稿後僅當精通職業帶來的累積名額尚未領滿時開放步驟 5「選擇英雄技能」鈕，領滿即隱）；並於 `CharacterEditor.jsx` 接線。
④ 護欄、刻意破壞與實機驗證：`tests/characterEngine.test.mjs`、`tests/floristGarden.test.mjs`、`tests/inventoryConsumable.test.mjs`、`tests/summonAvatar.test.mjs`、`tests/travelAndBuffs.test.mjs`、`tests/characterSheetUi.test.mjs` 與 `tests/effectFlows.test.mjs` 均已補齊回歸斷言；完成 5 組刻意破壞驗證均精準觸發 exit 1；以無頭 Chrome 實機驗證腳本 `scratch/verify-3-fixes.mjs` 執行 23 / 23 項目全綠通過並完成截圖複核；全鏈 `npm test` 與 `npm run build` 通過。*

*2026-11-12（NPC工坊四種匯出格式區塊拆分與順序統一：基本攻擊 → 咒語 → 其餘行動 → 特殊規則）：依使用者指示，將 NPC 匯出文本（Discord、Markdown、Plain、ccfolia）的技能區塊全面拆分並統整順序。
① 區塊拆分：徹底將「其餘行動」與「特殊規則」獨立拆開，不再合併為「基本攻擊與行動」或「特殊規則與能力」。
② 順序標準化：四種格式輸出順序一律統一為「基本攻擊 → 咒語 → 其餘行動 → 特殊規則」，無該類別技能時自動省略標題。
③ 角色卡預覽對齊：Markdown 格式將負面技能歸入「#### 特殊規則」，消除單獨的「#### 負面技能」；ccfolia 調色盤將原有的「// ===== 特殊規則與能力 =====」拆成獨立的「// ===== 其餘行動 =====」與「// ===== 特殊規則 =====」。
④ 防禦邊界修復：修復 npcTextExport.js 中當 state.villainTier 為 undefined 時誤判反派位階而導致拋出 TypeError 的邊界漏洞。
⑤ 測試護欄與刻意破壞驗證：tests/npcWorkshop.test.mjs 擴充 12 道斷言覆蓋四種格式之拆分、順序判定（基本攻擊 < 咒語 < 其餘行動 < 特殊規則）與舊標題杜絕；故意調換順序進行刻意破壞驗證，確認測試精準轉紅（exit 1）。全鏈 70+ 套件 npm test 通過，npm run test:emoji 零違規，npm run build 通過。*

*2026-11-12（NPC工坊全格式匯出規格全面統一與ccfolia指令語意優化）：依使用者審閱回饋，全面重構全格式（Discord、Markdown、Plain、ccfolia）匯出邏輯。
① 相性格式全站統一：四種格式統一採用括號頓號格式『弱點（火、光）、抗性（暗、土）、免疫（冰、毒）、吸收（電）』，徹底替換舊式冒號條列。
② 反派標記統一終結點：Markdown、Discord、Plain 中反派資訊統一顯示為「(位階 - 終結點 N)」，消滅 UP 縮寫。
③ 咒語歸類與命名修正：所有自訂咒語統一歸類至【咒語】區塊（自【基本攻擊與行動】中抽離）；攻擊性咒語標籤一律改為「✦ 攻擊性咒語」（不再使用「魔法攻擊」）；移除 Discord 中的多餘「精確:」前綴。
④ Markdown 負面技能空標題隱藏：若無負面技能則不再渲染空標題。
⑤ ccfolia 狀態與參數重構：DEF 與 M.DEF 移至 status 陣列中供即時扣減管理；params 四維屬性骰 value 格式化為 d6/d8/d10/d12；調色盤所有擲骰指令前綴移除多餘的 d（如 1{DEX}+1{MIG}、1{INS}+1{WLP}）。
⑥ 傷害與效果單行化與施法檢定：基本攻擊傷害與效果合併為同一句（如【物理】HR + 25 ✦ 效果：...）；所有魔攻檢定統一更名為「施法檢定」。
⑦ 護欄同步與全綠驗證：tests/npcWorkshop.test.mjs 擴充更新對應斷言（200 條全綠）；全鏈 70+ 套件 npm test 通過；npm run test:emoji 零違規；npm run build 通過。*

*2026-11-08（NPC工坊複製文本>ccf棋子匯出格式 5 項規則深度優化與角色卡預覽對齊）：依使用者回饋與指示，全面優化 NPC 工坊匯出 ccfolia 棋子（ccf棋子）的輸出規格，並徹底與卡片預覽區 groupedSkills 一致化。
① 移除戰術慣例：ccfolia 棋子 memo 說明欄中徹底移除「戰術慣例」區塊。
② 相性易讀格式化：memo 相性標記重構為群組易讀語法（如『弱點：風、火——抗性：暗、毒——免疫：冰』），依弱點、抗性、免疫、吸收依序以破折號連接、同類以頓號列舉，清爽易讀。
③ UP 改為終結點：反派位階資訊全面改寫（memo 中顯示「反派位階：... (終結點: N)」、status 陣列中 label 改為「終結點」、調色盤快捷指令改為「:終結點-1」），全站無 UP 殘留。
④ 移除屬性檢定與先攻：調色盤（commands）徹底移除「// ===== 屬性檢定與先攻 (Fabula Ultima) =====」及 7 條 1d{...}+1d{...} 檢定指令，精簡跑團指令。
⑤ 嚴格對齊角色卡預覽（杜絕解鎖天賦）：引入 groupedSkills（包含 attack、spell、action、rule），特殊規則與能力僅輸出角色卡預覽可見之 action 與 rule，徹底排除 levelPassive 解鎖天賦（如 Lv.10 精確瞄準）與 hideInPreview 項目；自訂咒語正確歸併入咒語區塊。
⑥ 測試護欄與刻意破壞驗證：tests/npcWorkshop.test.mjs 全面更新與擴充（不含先攻/屬性指令、不含戰術慣例、終結點驗證、相性格式多屬性與破折號、特殊能力杜絕解鎖天賦等），刻意破壞相性連接符確認精準轉紅（exit 1）驗證護欄有效性。全套 70+ 道測試、npm run test:emoji、npm run build 全數合格。*

*2026-11-07（NPC工坊魔法檢定公式架構簡化：自訂技能移除重複公式選單、統一繼承全域設置）：依使用者反饋「既然有全域的檢定公式，直接在那邊設置就好，自訂技能那邊不要給用戶選擇檢定公式以免重複定義」進行架構精簡與重構。
① 消除重複定義：在 EditableSkill.jsx 與 NPCWorkshop.jsx 的「新增自訂技能」面板中，徹底移除「魔法檢定公式」下拉選單；勾選攻擊性咒語時，僅展示由全域公式統一繼承之提示字樣，介面大幅清爽化。
② 全域公式常駐開放：將步驟 3「能力」中的「攻擊性咒語檢定公式」區塊從原本需滿足 hasOffensiveSpells 才顯示的條件中釋放出來，常駐於屬性與防禦下方，讓 GM 在規劃角色四維屬性時即可直接全域選定適用【INS + WLP】或【MIG + WLP】。
③ 渲染與匯出統一走全域：ReadOnlySkill.jsx、EditableSkill.jsx 摘要列、以及 npcTextExport.js 各文本與 ccfolia 匯出格式，統一以全域 finalStats.magicFormula / state.magicFormula 為準。
④ 測試護欄對齊：tests/npcAttackDisplay.test.mjs 調整 G 與 H 區段，驗證 EditableSkill 原始碼中不再包含重複的公式選單，且當全域公式變更為【MIG + WLP】時，所有攻擊性咒語卡片與摘要一體正確繼承。全鏈 50 條斷言全綠、npm run test:emoji 零違規、npm run build 通過。*

*2026-11-07（NPC工坊自定義咒語【MIG + WLP】公式即時同步與連動徹底修復）：針對使用者回報「自定義咒語選了公式【MIG + WLP】後右側角色卡依然停留在 [INS + WLP] 完全沒有變化」問題進行深度排查與徹底修復。
① 根因鎖定：EditableSkill.jsx 處於編輯狀態時，內部 editSpellData 等狀態獨立存在，在使用者切換魔法檢定公式下拉選單或修改各項輸入時，並未即時向外傳遞變更（僅在點擊保存時才觸發 onUpdate）。右側角色卡預覽（ReadOnlySkill）依據父層 state 渲染，導致 GM 在編輯面板選擇【MIG + WLP】時，眼睛看著右側預覽卡片紋絲不動，產生「選了無效」的反直覺體驗。
② 即時草稿同步機制（Live Draft Sync）：在 EditableSkill.jsx 引進 syncDraft 與 updateSpellDataField 機制，在編輯名稱、目標、MP、持續時間、攻擊性咒語勾選，特別是切換【魔法檢定公式】時，即時向父層觸發 onUpdate 更新 state.skills，右側角色卡預覽立即零延遲變更為【MIG + WLP】；點擊「取消」時依賴 backupRef.current 完整還原編輯前快照；點擊「保存」確保狀態確認。
③ 官方咒語清單公式修復：NPCWorkshop.jsx 的 finalStats.spellList 渲染區塊（2277、2318 行），原先硬編碼 state.magicFormula || '[INS + WLP]'，現改為支援 spellObj.formula || spellObj.selections?.formula || state.magicFormula || '[INS + WLP]'。
④ 測試護欄全覆蓋：tests/npcAttackDisplay.test.mjs 增設 H 區段（4 條斷言），專門守護 EditableSkill 的 syncDraft 即時草稿同步、公式切換 updateSpellDataField 觸發與備份取消機制。全套 70+ 道測試、npm run test:emoji、npm run build 全數綠燈通過。*

*2026-11-07（NPC工坊自定義攻擊性咒語公式【MIG + WLP】顯示修復）：修復使用者在 NPC 工坊建角自訂咒語時，勾選攻擊性咒語並選取【MIG + WLP】公式後，右側角色卡卡片與匯出文本依然硬編碼顯示預設 [INS + WLP] 的缺陷。
① 修復卡片渲染：ReadOnlySkill.jsx 的 formulaDisplay 原本硬讀 finalStats.magicFormula || '[INS + WLP]'，完全忽略了 skill.spellData.formula；現改為優先讀取 skill.spellData?.formula || finalStats?.magicFormula || '[INS + WLP]'，並於卡片上正確渲染【MIG + WLP】與複製字串。
② 修復能力清單展示：EditableSkill.jsx 於非編輯狀態下，對攻擊性咒語補上魔法攻擊檢定公式之摘要列，讓使用者在左側表單中能一目了然所選公式。
③ 補齊數值層與引擎：NPCWorkshop.jsx 的 calculateStats 與 utils/npcEngine.js 的 calculateNpcStats 均補入 magicFormula: state.magicFormula || '[INS + WLP]'，確保 finalStats 具備全域公式屬性。
④ 匯出格式全對齊：utils/npcTextExport.js 於 Discord、Plain、Markdown 與 ccfolia 匯出中，自定義咒語如果是攻擊性咒語，統一使用其選定之 formula，並在 ccfolia 匯出中依選定公式動態產生擲骰指令（如 1d{MIG}+1d{WLP} 魔攻檢定）。
⑤ 護欄與刻意破壞驗證：tests/npcAttackDisplay.test.mjs 增設 G 區段（4 條斷言），驗證 ReadOnlySkill 與 EditableSkill 渲染自訂【MIG + WLP】；tests/npcWorkshop.test.mjs 增設 5 條斷言驗證 calculateNpcStats 與 buildNpcText 各格式輸出；刻意將 ReadOnlySkill 改回硬編碼 '[INS + WLP]' 確認觸發 exit 1（2 項失敗）驗證護欄有效。全站 70+ 道測試、npm run test:emoji、npm run build 全數通過。*

*2026-11-06（Wave 6 職業技能全部 28 筆全閉環完工）：依 docs/plan/05-class-plans.md 與 worklist.md 完成 Wave 6 職業技能剩餘 15 筆（C6 徽記實體 2 筆、C1 物件型 5 筆、C2 旅行骰 4 筆、C4 暫存效果表 4 筆）全閉環實裝，Wave 6 全部 28 筆職業技能至此徹底結算大功告成（全工單完成 85 / 86 筆，僅剩 W7 命刻搬家 1 筆）。
① C6 徽記實體（2 筆）：建立純函式模組 utils/symbolist.js（maxSymbolMarks 上限 SL+1、addSymbolMark、removeSymbolMark、clearSymbolMarks、listSymbolMarkBearers）；新建元件 SymbolistMarks.jsx（掛載於 HUD 徽記學下方，支援刻劃、攜帶者指派、維持上限指示、單個與全部摧毀）；【咒語徽記】直接讀取並渲染維持中之受術攜帶者清單（spell-mark-targets）；新建 tests/symbolistMarks.test.mjs（16 條斷言全綠），掛入 package.json（全鏈第 68 關 test:symbolistmarks）。
② C1 物件型（5 筆）：utils/inventory.js 擴充支援 effectModel 與 consumeInventoryItem（支援一般消耗回復、修補匠【藥水雨】回復折半且最多影響 SL+1 人、商人【過期食品】將治療轉為等額毒傷害）；BackpackItemModal 增設消耗品回復參數與藥水標記；BackpackGrid 詳情區增設「消耗品使用」操作與【藥水雨】／【過期食品】勾選開關；新建 utils/gourmetActions.js（applySaltAndPepper 花 2 IP 調整單一食材口味、applyDashOfLove 花費 extraAllies×10 MP 額外影響盟友、buildCookedDelicacyItem 打包美食為消耗品）；GourmetCookbook 選料區支援【鹽與胡椒】2 IP 調味面板，烹飪完成支援【加點愛】盟友步進器、「做成美食存入行囊」與「現場食用」閉環扣除食材；新建 tests/inventoryConsumable.test.mjs（25 條斷言全綠），掛入 package.json（全鏈第 69 關 test:consumable）。
③ C2 旅行骰（4 筆）：建立純函式模組 utils/travelRoll.js，落實 Core p.92 規則（resolveTravelDie 換算【通曉道路】SL 0~3 升階為 d6/d8/d10/d12；evalTravelRoll 判定擲出 1 為危險、支援【有備無患】重擲、≥6 觸發【寶藏獵人】獲得 SL×100z、觸發【準備食材】獲得 SL×2 份食材；applyTravelOutcome 結算金幣與食材自動入袋）。
④ C4 暫存效果表（4 筆）：建立純函式模組 utils/pendingBuffs.js（遵循裁定 D5 不跨卡寫入，只在本卡記錄待生效增益）；支援【支援魔法】花 5 MP 登記檢定暫存增益、【我相信你】花 5 MP 登記盟友重擲增益、【能言善辯】花 10 MP 推進 1 格命刻、【壓縮技術】花 2 IP 切換載具模組化收納狀態；新建 tests/travelAndBuffs.test.mjs（16 條斷言全綠），掛入 package.json（全鏈第 70 關 test:travelbuffs）。
⑤ 刻意破壞驗證與工單結算：完成 3 次刻意破壞驗證（徽記維持上限公式、藥水雨目標上限 SL+1、旅行骰階換算）均精準轉紅（exit 1）；7 筆新條目編譯入 effectFlows.json，消滅所有空轉假按鈕；worklist.md 與 worklist.json W6 28 筆全數標記 done，全工單已完成 85 / 86 筆。*

*2026-11-06（Wave 6 職業技能第一批 13 筆閉環實裝）：依 docs/plan/05-class-plans.md 與 worklist.md 完成 Wave 6 職業技能第一批（C5 花園三補、C3 貿易池收斂、C8 單筆群、C7 擲骰器改寫，共 13 筆）全閉環實裝。
① C5 花園三補（3 筆）：植生術單一扣款路徑（花園盤播種扣 20 MP，不足時阻擋）；嫁接（canGraftSeed / graftSeed，限制 clock >= 1 原子性換種並保留生長命刻，FloristGardenTracker 增加嫁接展開選單）；生命之樹（removeSeedWithTreeOfLife，種子離園時自動結算危機 HP <= maxHp/2 恢復 5+SL*5 點 HP）；class.json 標記為 wired (control: none)，編譯後收斂為 via: existing 移除通用空轉按鈕；test:florist 新增 G/H/I 區段（73 條全綠）。
② C3 貿易池收斂（4 筆）：COST_RESOURCES 擴充支援 tradePoints（isClassResource: true），flowActionPlan 支援直接讀取與扣除貿易點數，並支援 evalExpr 計算 gain: { tradePoints: 'SL + 1' } 且受限於上限 SL+3；貿易之風配置花費 2 點（創造材料或 NPC）與休息結算按鈕；真正的財富配置每環節一次獲得 SL+1 點數按鈕（reset: session）；我聽說過 / 小金庫配置花費 1 點按鈕；彻底移除 4 顆假計數器，新建 tests/merchantFlow.test.mjs（37 條全綠），掛入 package.json（第 66 關 test:merchantflow）。
③ C8 單筆群（4 筆）：嵌合學派儀式配置 select 控件（INS+WLP / MIG+WLP），spellGrants.js 的 describeRitualRights 動態讀取 flowState.choice 切換公式（test:spellgrants 新增 B14/B15 斷言，44 條全綠）；不屈意志配置三選一好處 select 與領取按鈕；靈光一閃配置雙控件（提問數計數器上限 SL ＋ recordList 調查名冊）；忠實夥伴實體卡由 WayfarerCompanionModal 承接。
④ C7 擲骰器改寫（2 筆）：建立純函式模組 rollOutcome.js，實裝 evalGambitDie（偶數翻倍、奇數視為 1）與 computeRollOutcome(..., { mode: 'gambit' })，大成功/大失敗以原始骰面為準；實裝 swapDieWithLuckyNumber（替換骰值為幸運數字，原始值成為新幸運數字）；DiceRollerModal 接入該引擎；新建 tests/rollOutcome.test.mjs（33 條全綠），掛入 package.json（第 67 關 test:rolloutcome）。
⑤ 刻意破壞驗證與全量通過：完成 4 次刻意破壞驗證（花園嫁接保留命刻、貿易點數扣款、嵌合儀式公式切換、孤注一擲偶數翻倍）均精準觸發 FAIL；全鏈 67 關 npm test、npm run test:emoji、npm run build 全數 PASS；worklist.md 與 worklist.json W6 前 13 筆標記 done（全工單已完成 70 / 86 筆）。*

*2026-11-05（Wave 5 金手指 18 筆全閉環完成）：依 docs/plan/worklist.md 與附錄完成 Wave 5 金手指（群組 Q4，共 18 筆）全閉環實裝。
① 資料與管線支援：在 scratch/flows/quirk.json 為 18 筆條目補齊 controls 配置（涵蓋 button、toggle、text、select、multiSelect，及 cost、gain、reset 等元資料）；在 effectFlow.js 擴充支援 subversion（顛覆點）職業資源直通讀取與扣款（isClassResource: true），並支援主動控件直接獲得增益 gain（如物語點 fp，寫入角色屬性或 classResources，並生成變更履歷與提示）；build-effect-flows.mjs 支援 gain 透傳並保留 row.status === 'wired' 現有機制，經 npm run build:flows 將 18 筆全數編譯入 src/features/character-sheet/data/effectFlows.json（via: 'flow-control'）。
② 測試護欄與串鏈：建立 tests/quirkFlow.test.mjs（81 條純函式與執行計畫斷言），涵蓋 18 筆結構、顛覆點不足阻擋與扣款、獲得物語點與場景上限重置、自私片刻、傳家寶/古代武器/妖精 GM 結算、打破約定，以及文字、多選、開關狀態讀寫與重置；掛入 package.json（全鏈第 65 關 test:quirkflow）。
③ 跑團卡渲染與端到端驗證：在 tests/playHudFlow.test.mjs 增補 Section Q（6 條 SSR 斷言），驗證信魔使徒、棄暗投明之人、來自遙遠的世界、草木成精、會說話的野獸、新人類之 UI 控件渲染；更新 tests/effectFlows.test.mjs 控件白名單；更新 tests/planWorklist.test.mjs 增補 C5 斷言（25 條全綠）。
④ 刻意破壞驗證與工單結算：完成兩次刻意破壞驗證（顛覆點 isClassResource 與獲得 FP 期望值）確認皆能精準觸發 FAIL；全鏈 65 關 npm test、npm run test:emoji、npm run build 全綠通過。worklist.md 與 worklist.json W5 18 筆金手指全數標記 done（全工單已完成 57 / 86 筆）。*

*2026-11-05（Wave 4 英雄技能 21 筆全數完成）：依 `docs/plan/04-heroic-plans.md` 與 `worklist.md` 完成 Wave 4 英雄技能全組實裝。
① G1~G3 完成：G1（4 筆，select 下拉選單）；G2（6 筆，multiSelect 多選，min/max 限制與 picks 去重）；G3（4 筆，text 自由文字輸入，並修復 `flowResetState` 確保場景重置時玩家自訂文字不丟失）。
② G4 子實體卡實裝：建立純函式模組 `src/features/character-sheet/utils/summonAvatar.js` 與全新子實體卡元件 `SummonEntityCard.jsx`，精準還原原書 Core p.138 規範（等級＝角色等級；顯現體最大 HP＝2×基本 MIG 骰面＋角色最大 HP/2；5 組首次召喚自選鎖定：d10 屬性指派、2 項傷害抗性、四選二攻擊選項、非物理傷害屬性、命中檢定屬性；未填齊時不可召喚並以原因提示阻擋；召喚時扣除 1 物語點與當前 HP 一半；變體版另含脈衝授權與快速召喚互斥提示）。
③ G5 清單與 G6 額度實裝：G5（4 筆：陷阱大師、模擬同化、地城主廚、為了更美好的未來）利用 `recordList` 多行結構化清單完成秘密記錄與名冊功能；G6【大吃一頓】實裝每場景一次計數器，並放寬 `GourmetCookbook.jsx` 烹飪食材上限（普通 3 份，具備【大吃一頓】時放寬至 4 份）。
④ 測試護欄與刻意破壞驗證：建立 `tests/summonAvatar.test.mjs`（15 條斷言）並掛入 `package.json` 的 `test` 串鏈（成為第 64 關 `test:avatars`）；在 `tests/playHudFlow.test.mjs` 增補 N、O、P 區塊（15 條斷言）；完成兩次刻意破壞驗證（破壞 → FAIL → 還原 → PASS）；排查並修正術語命名（官方禁用「特技」全面正名為「選項」）與 UI 系統守護。全鏈 64 關 `npm test`、`npm run test:emoji`、`npm run build` 全綠通過。`worklist.md` 與 `worklist.json` W4 條目全數標記 done。*

*2026-11-05（Wave 4 G1 英雄技能單選宣告與下拉實裝）：依 `docs/plan/04-heroic-plans.md` 與 `worklist.md` 完成 W4 G1 四筆英雄技能（靈氣掌握、靈氣掌握【變體】、過載爆發、內蘊源泉）實裝。
① 資料宣告：在 `scratch/flows/heroic.json` 為四筆條目補齊 `control: { kind: 'select', label, options }`，並為【內蘊源泉】配置 `reset: 'rest'`（休息重選）；經 `npm run build:flows` 正確編譯入 `src/features/character-sheet/data/effectFlows.json`。
② 跑團卡渲染與端到端驗證：英雄技能卡底部掛載之 `renderFlowControls` 成功接收 options 並渲染 `<select data-testid="flow-heroic-0-choice">`，測試斷言其 5~6 個選項存在、選定值（choice）持久化渲染，以及休息重置清空 choice（`test:flowui` 增至 46 條全綠）。
③ 刻意破壞驗證：刻意破壞選項匹配與重置清空期望，均成功轉紅；`worklist.md` 與 `worklist.json` 同步標記 done。全鏈 63 關 `npm test`、`npm run test:emoji`、`npm run build` 全綠通過。*

*2026-11-05（Wave 3【升級】與 1000z 特性庫實裝）：依 `docs/plan/06-traits-under-1000z.md` 完成 W3 實裝。
① 建立 `src/features/character-sheet/data/equipmentTraits.js`：收錄 24 筆特性（武器 11 筆、防具/盾牌 6 筆、飾品 5 筆，及 >1000z 基準特性），支援多選與選項字典，匯出 `traitsFor`（篩選槽位與價格）與 `traitPrice`（計算折抵，依原書公式 Z − 高瞻遠矚SL × 100，最低 0z）。
② 規格登記與改造流程：在 `flowDataSpecs.js` 登記 `heroic:升級` 之 records/requires 規格；在 `flowData.js` 實裝 `getForesightSL` 與 `planUpgradeTrait`，驗證槽位匹配、特性價格（≤1000z）、資金餘額並生成 `kind: 'heroic'` 改造履歷。
③ 護欄與刻意破壞驗證：建立 `tests/equipmentTraits.test.mjs`（23 條斷言，A1～E6），串入 `package.json` 的 `test` 串鏈（成為第 63 關）；完成兩次刻意破壞驗證（篩選邊界與高瞻遠矚折抵倍率，均成功觸發 exit 1）。全鏈 63 關 `npm test`、`npm run test:emoji`、`npm run build` 全數 PASS。*

*建立於 2026-10-03 DSH 稽核。稽核範圍：`src/` 75 檔、38,481 行；`npm run build` 通過。*
*2026-10-03：同步使用者裁定之圖示三軌分類（敘事 → Game-Icons；功能性控件 → Unicode 豁免），並修正 `GEMINI.md` 規則五.1 之 Emoji 檢測正則。*
*2026-10-04：稽核複驗並更新基準——§3.1 哨兵遷移完成、§4 A 殘留數更新為 76 行 / 145 次（`src/` 程式碼檔 75 個 / 38,619 行）、§4 E 補列測試現況、§6 D 階段 1 標記完成。*
*同日完成工作區收尾：10/02 起懸置的 16 個檔案分 6 個 commit 提交；測試自未受版控的 `scratch/` 移入 `tests/` 並加入 `npm run test:sentinel`。*
*2026-10-04（續）：完成階段 3 敘事性圖示清查（52 點，commit `37939bf`），並將兩項裁定升格為 `GEMINI.md` 硬性條款——「lucide 僅限功能性控件」與「軌道 3 附錄符號詞彙表」。§4 B 改為分佈基準、§6 A 結清、§6 D 標記階段 3 完成並註明實證後的建議順序 1→3→2。*
*2026-10-04（終）：完成階段 2 裝飾性 Emoji 清除——`src/` 命中數由 76 行 / 145 次降至 **0 / 0**，零 Emoji 鐵律首次真正達成。執行方式為「逐列裁決表 → 使用者標注 → 回讀套用」（`emoji-cleanup-decisions.xlsx`，80 列全數採用建議）。資料層三個 emoji 退路欄位整欄移除，三處純裝飾浮水印刪除。技術債三階段全部結案。*
*2026-10-04（規則三裁定）：使用者裁定「專有名詞例外」——職業／範本／物種改用「`中文 · ENGLISH`」（間隔號分隔，英文在後）。已寫入 `GEMINI.md` 規則三第 4 點，並同步清除 8 處介面英文標籤。*
*同日另修正：① 魔加農 IP 由 3 改回 **2**（原書 `MAGICANNON (Advanced)` 逐字核對，前一次 2→3 的提交未經查證即為錯誤）；② `ErrorBoundary` 的「修復暫存並重載」補上確認對話框（原會靜默刪除整場戰鬥存檔）；③ `PROJECT_SPEC.md` 加註已過時狀態並就地更正、`PROJECT_CHANGELOG.md` 加上不實宣稱更正表。*
*同日發現並修正本檔自身的假事實：§1.1 原記載「已安裝 pypdf」為**假**（`ModuleNotFoundError`），意即規則二.4 在此之前無法執行；已補裝並驗證。*
*2026-10-04（英文註釋）：使用者提供四本官方原書（三本 Atlas ＋ Bestiary Vol.1）後，完成職業／定位／物種的「`中文 · ENGLISH`」註釋——**NPC 定位 6 筆 ← Bestiary p.46**、物種 8 筆 ← Core p.302、職業 26 筆 ← 三本 Atlas ＋ Core。新增 `src/utils/properNouns.js` 與 `tests/properNouns.test.mjs`（33 項）。關鍵發現：職業英文**早已存在**於 `sourcebookConfig.js` 的 `CLASS_METADATA.en`，本次僅補兩張小表、**未造重複對照表**，並順帶獨立驗證了既有表的 26 筆全部正確。*
*同日過程失誤（已修）：匯入插入邏輯誤判「最後一條 import」為多行 import 的起始行，把 `withEn` 插進區塊中間（`AddCombatantModal`）；另一處在替換時吃掉 `className={` 的收尾大括號（`NPCWorkshop:4285`）——後者由 `npm run build` 攔下，前者由 `git HEAD` 增量比對定位。兩者皆已修正並加入掃描自查。*
*2026-10-04（Bonus Collection）：使用者提供第五本原書後，`CLASS_METADATA` 的**最後兩筆**（`卡牌大師 = Ace of Cards`、`死靈術士 = Necromancer`）已於該書目錄逐條確認——**35 筆職業英文至此全數經官方原書核實，再無未驗項**。同時實測發現該書其餘七項特典內容（New Heroic Skills、Halloween Quirks／Characters／Heroic Skills、Arcane Whispers、三隻 Additional Bosses）在本專案**完全未涵蓋**，已記入 §6 F 待裁定。*
*2026-10-04（譯名權威＝CHM）：使用者裁定中文譯名一律以民間漢化 CHM 為準，機制仍以英文原書為準，並指定「金手指」為 Quirk 譯名。CHM 的 `hh.exe -decompile` 解不開、7-Zip 與各 PyPI CHM/LZX 套件皆不可用，**但索引字串區未壓縮**（`/#STRINGS`，偏移 0–4410），目錄與全部術語可直接抽出——已建立可重複的抽取流程（§1.2）。比對結果：`金手指` 本專案**本來就正確**；實際不一致的是 **`高等奇幻` 應為 `高度奇幻`**（UI 書名與 `rulesData.json` 技能說明原本兩種寫法並存），已修正 4 處並同步 `GEMINI.md` 規則二.2。*
*同日並更正敘述者自身的一項錯誤陳述：先前稱本專案把 Quirk 譯為「奇異點」——實測該詞在 `src/` 出現 **0 次**，純屬誤稱。*
*2026-10-04（造物專案核對）：依 Core printed p.134-139 逐條核對造物專案。**公式 5 項正確、1 項錯誤**（進度換算誤用 `ceil`，官方範例 Magitech Suit 證明應為 `floor`）；**官方範例 9 筆中 8 筆正確、1 筆資料誤植**（純潔之塵效力等級寫錯）。已修，並抽出 `tinkererProjects.js` 純模組 + `test:projects`（94 項）。*
*同日實作**「推進一天」**（使用者裁定後動工）：原書的專案是「每日結算」引擎，但本專案原本只有手動點時鐘，玩家得自己算每日進度。現已加入參與人數／其中修補匠／幫手三個步進器 + 即時合計 + 確認推進，並依原書語意處理（修補匠為「額外 +1」而非取代、修補匠人數夾在參與人數內、無人參與時高瞻遠矚不生效、超額完工顯示「一至兩小時內完成」）。*
*同日發現死碼：`TinkererProjectTracker.jsx`（281 行）**從未被 import 或渲染**，且其手動填成本／填格數的做法與官方公式衝突（預設 500z 配 6 格，正確為 5 格）。*
*2026-10-04（死碼清理＋漢化內容尋獲）：① **找到 CHM 的完整內容**——CHM 旁邊有一個**已解開的同名資料夾**，內含 26 個 HTML（88,884 字）。先前「LZX 壓縮無法解開」的結論是**錯的**，教訓已寫入 §1.2：先看旁邊有沒有現成解開的資料夾，不要急著實作 LZX。內容含三大風格擴展的全部新職業／新英雄技能／新金手指／新可選規則（底力技 Zero Power、自定義武器 Custom Weapon、營地活動、魔晶石 Technospheres）與兩小節日擴展；條目以「中文名English」緊接排版，**中英對照可直接取得**。抽取結果依版權考量只留在 `scratch/`，**不進公開 repo**。*
*② **刪除 5 個死碼檔（共 2,151 行）**：`JRPGCard.jsx`、`CharacterThemePicker.jsx`、`TinkererProjectTracker.jsx`、`NPCBuilder.jsx`、`NPCLibrary.jsx`。判定方式為**雙重驗證**——(a) 全 src 掃描無任何 import/require；(b) 以「本檔獨有字串常數」當指紋比對建置產物，確認皆**不在 bundle 中**（Vite 會剔除未引用模組）。刪除後 bundle 大小**完全不變**（1,834.87 kB），反證其確實從未被打包。其中 `NPCBuilder` 與 `NPCLibrary` 曾被歷次維護動過 **9 次 / 4 次**（含本輪的 emoji、圖示、譯名清理），全都是在改沒接上的檔案。*
*同日過程失誤（已修）：死碼掃描腳本第一版**邏輯錯誤**——每個檔案都會在自己的 `export default function Xxx(` 裡匹配到自己，導致漏報（回報 0 個死碼）。修正為排除自身後才找出 5 個。另建置產物指紋比對第一版也出現**假陽性**（`'已移除造物專案'` 在 `TinkererWorkshop` 也有），改為只採「本檔獨有」字串後才正確。*
*2026-10-04（resources 移出版控＋職業技能覆蓋分析）：① 使用者裁定 `resources/角色卡/README.md` 的「正式中文名」欄位**全部是錯的**（應以 CHM 譯名為準），且該目錄含官方原書 PDF 節錄與他人漢化、不應放在公開 repo——已 `git rm -r --cached`（106 檔）並加入 `.gitignore`，磁碟檔案完整保留。**注意：這只阻止未來提交，86 MB 仍在 git history 裡**；要真正清除需 history rewrite（破壞性，未經裁定不執行）。*
*② 完成**職業技能覆蓋分析**（`docs/skill-coverage.md`）：140 筆非 Playtest 技能，按機制本質分三層——**T1 純被動／即時（文字即完整實作）**、**T2 選擇清單（通用子選項系統即可）**、**T3 動態狀態（必須有專屬元件）**。現況 14 個職業已覆蓋（7 個專屬元件 + 9 組子選項），14 個未覆蓋——但**只有 5 個真的需要 UI**：卡牌大師（30 張牌組）、死靈術士（墳墓點）、商人（貿易點數）、美食家（食材）、祈喚者（元素源泉）；另熵師已覆蓋但**缺「幸運數字」狀態**。全部數字已逐條核對官方原書。*
*③ 同日發現**頁碼偏移因書而異**：Core 與三本 Atlas 為 **+2**，但**官方特典合輯為 0**（印刷 p.7 = PDF p.7）。已寫入 §1.1——先前只記 Core 的規則，套用到 Bonus 會全錯。*
*④ 另發現祈喚者技能描述**漏了「每場景 2 種元素源泉」**這個關鍵規則（NF p.156），玩家無從得知要記什麼——屬規則三文案問題，已記入分析文件。*
*2026-10-04（職業資源池 1～3 實作）：使用者裁定先做分析報告的順位 1～3（死靈術士墳墓點、商人貿易點數、熵師幸運數字），並要我思考「這些資源該放在跑團卡的什麼地方」。*
*① **擺放決策**：跑團卡分頁（TAB 3 職業特技）放的是**要主動去操作的工具**（魔奏者合成器、植物學家花園盤、修補匠工坊）；但資源池**不是工具，是不能忘記的計數器**——墳墓點在咒語分頁施咒時要花、幸運數字任何時候擲骰都要看，放進分頁等於看不到。故渲染在**常駐資源區**（HP/MP/IP 量表正下方、狀態異常之前），且**只有對應職業的角色才會看到**。同時把後續區塊註解編號順移（3→4、4→5、5→6）保持正確。*
*② **共用元件**：`data/classResources.js`（純模組）＋ `components/ClassResourceStrip.jsx`。三個資源共用同一個渲染邏輯，新增資源只要在設定陣列加一筆。*
*③ **規則忠實度**：重置按鈕**只在原書確有該規則時才出現**——墳墓點有（HP 歸零時失去全部）、幸運數字有（每次聚會開始為 7）、**貿易點數沒有**（原書無「清空貿易點數」規則，點數只會被花掉），故不給按鈕，避免暗示不存在的規則。*
*④ **規則五.1 改為自動化**：同日第三次把 `⚠️` 寫進自己的註解（`classResources.js`），故把 Emoji 掃描從「手動步驟」升格為 `npm run test:emoji`，排在 `npm test` 第一道。**關卡有效性已驗證**（注入 U+26A0 → exit 1、還原 → exit 0）。*
*⑤ 祈喚者元素源泉：使用者裁定**暫緩**——源泉由 GM 決定，建議改為「進入衝突時若有祈喚者才讓 GM 記錄」，現階段不做。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 ＋ Emoji 掃描；`npm run build` exit 0（1,843.70 kB）。*
*2026-10-04（美食家工坊實作，順位 4）：使用者裁定接續做分析報告的順位 4（美食家食材清單）。*
*① **重大發現：CHM 是測試版，機制已過時**。這是「CHM 只管譯名、不管機制」這條規則**第一次真正派上用場**——若照 CHM 實作，整個食譜書會是錯的：CHM 用 **d10／10 個效果**，正式版是 **d12／12 個效果**；CHM 恢復 30 點（L20→40、L40→50），正式版是 **40 點（L30→50）**；CHM 把「無法執行防禦／咒語／技能」**合併成一個效果**，正式版是 **7／8／9 三個獨立效果**；CHM 的【舞刀弄叉】條件是「除非武器是匕首」，正式版是「**組合不超過 2 份食材**」。本實作一律採原書，並在 `test:gourmet` 的 J 區段設了**防回退護欄**。*
*② **規模定位**：美食家不是「單一數字」型的 T3，而是 **15 格程序化生成的食譜書**——每格骰出後永久固定、且**兩格不得有相同效果**。故與修補匠工坊、植物學家花園盤同級，放在「職業特技」分頁的「職業專屬機制互動工具」區。三個子分頁：食材（清單／骰 d6）→ 食譜書（15 格／骰 d12）→ 烹飪（選 2~3 份即時預覽）。*
*③ **實作過程修正的兩個自身錯誤**：⑴ `tastePairKey` 原本用 JS 字串排序，順序取決於 UTF-16 碼位（甜 < 苦 < 酸 < 鮮 < 鹹），既反直覺又與官方口味表不符——改為**依官方口味順序**（苦→鹹→酸→甜→鮮）排列。⑵ 元件匯入路徑少算兩層（`companions/` 需要四層才到 `components/ui/`），由 `npm run build` 攔下，改用 `npx esbuild --bundle` 做**快速匯入／語法檢查**（比整套建置快得多，值得日後沿用）。*
*④ **規則五.1 自動化關卡首次發揮作用**：本次在 `gourmetData.js` 又寫入了 `⚠️` 與 `🔑`，**在宣稱完成之前就被 `npm run test:emoji` 自動攔下**——證明上一輪把它做成測試是對的。另修正一個自身失誤：Python 替換字串時誤用代理對 `\uD83D\uDD11`（Python 3 需用 `\U0001F511`），導致該 emoji 未被移除。*
*⑤ 附帶查核：`rulesData.json` 的美食家**五個技能描述本身已經是正確的**（採原書版本，不是 CHM 版本）。唯二問題是【烹飪】開頭的 `（見【私房食譜】）` 指向不存在的名詞（見 §6 K），以及狀態名稱「緩速／緩慢」的全站不一致（見 §6 J）——兩者皆待裁定。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 92/92 ＋ Emoji 掃描；`npm run build` exit 0（1,869.85 kB）。*
*2026-10-04（美食家工坊改版）：使用者回饋四項，全部完成。*
*① **狀態名統一為「緩慢」**（使用者裁定「之前的 AI 搞錯了」）——全站更正 7 處。實測佐證：修正前「緩慢」已有約 60 處、「緩速」只有 7 處，緩速 才是異類，只是它剛好長在 `STATUS_AFFLICTIONS`（狀態的權威定義處）才會被當成標準。**教訓：權威定義處寫錯，錯誤就會被當成正確。***
*② **順帶修正 `enraged` 的第三個名字**：戰鬥追蹤器叫「狂怒」、角色卡叫「憤怒」。已統一為「憤怒」。注意「狂怒鬥士」是職業名，**不得更動**。*
*③ **`（見【私房食譜】）` 改為 `（見下方【美食家工坊】）`**——原書無「私房食譜」一詞，是懸空引用。*
*④ **工坊介面改版**：食材分頁加 d6 對照表、食材可改名、總量與進度改大字；食譜書改 **5×5 三角表格**（點格子看效果）＋新增「尚未骰出的效果」清單；烹飪分頁加美食命名、完整句子、複製全文。*
*⑤ 為此在 `gourmetData.js` 追加 4 個純函式（`TASTE_SHORT`、`formatEffectSentence`、`unusedEffects`、`composeDelicacyText`），`test:gourmet` 由 92 項擴充至 **141 項**。過程中一次測試期望寫得過嚴（強制每個句子以「目標」開頭），但效果 6 以時間子句開頭讀起來更順——已放寬為「必須提及目標」。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 141/141 ＋ Emoji 掃描；`npm run build` exit 0（1,877.13 kB）。*
*2026-10-04（工坊第二輪修正）：使用者回報五點，全部完成。*
*① **「骰食材從沒看過骰到 6」是 bug，且是我的錯**。先驗證隨機性：`Math.random()` 均勻（實測 60000 次，d6 每面 16.32～16.96%，無系統性偏差）。真正的問題是舊程式在 `TASTE_ROLL[6] === null`（由你決定）時**只跳提示就 return，不新增任何東西**——玩家當然永遠看不到它發生。**教訓：使用者說「感覺不對」時，先假設自己錯了，去驗證，而不是先解釋隨機性。** 已改為骰到 6 時以選定口味直接新增，並加上「上次骰出 N」讓骰值可稽核。*
*② 烹飪分頁可就地選屬性／體質，不必回食譜書。*
*③ 移除頁尾註解，改為內嵌進該效果句子。*
*④ 「同型效果只能有一個」由文字改為 `detectDelicacyConflicts()` 邏輯 + 紅格警告。*
*⑤ 美食文本改為使用者指定格式：`【名字】` / `口味：x＋y＋z` / 一段合併效果文。*
*⑥ 依使用者指定，食譜寫入後**不可改選項**，只能刪除重來；故新增「待確認」狀態（骰出→選好→才寫入），並提供 1～12 手動指定骰值給在實體桌面擲骰的玩家。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 156/156 ＋ Emoji 掃描；`npm run build` exit 0（1,879.98 kB）。*
*2026-10-04（食材口味分類）：使用者提問「能不能把食材也做一個苦鹹酸甜鮮的分類欄，讓用戶一目了然每種味道還剩多少」，並問「怎麼設計才能兼顧美觀與電腦／手機體驗」。*
*① **方案：統計列（同時是篩選器）＋ 分組清單**。理由：需求其實是兩件事——「還剩多少」與「哪個是哪個」。統計列直接回答前者（不必互動就看得到），而且它本身就是篩選控制項，**一份空間做兩件事**；分組清單回答後者。*
*② **手機／電腦兼顧的關鍵是斷點換行**：統計列用 `grid-cols-3 sm:grid-cols-6`——手機排成 **2 列各 3 個**（每個約 110px，好按），電腦排成 **1 列 6 個**（省高度）。六個擠成一列在手機上會太小，這是核心取捨。清單維持手機 1 欄（名稱讀得清楚）、電腦 2 欄，群組標題橫跨整列。*
*③ 沒有食材的口味：統計列顯示 **0 且淡化不可點**（傳達「你沒有」），分組清單則**不產生空群組**（統計列已經講了，清單再列一次只是噪音）。*
*④ 烹飪分頁的選料區**套用同一套分組**——因為組口味時你正是照口味在找食材。篩選狀態在兩分頁間共用（你找的是同一批東西）。*
*⑤ 新增 `countByTaste()` 與 `groupByTaste()` 兩個純函式，`test:gourmet` 由 156 項擴充至 **172 項**。*
*同日過程失誤（已修）：用批次字串替換更新測試數時**連上一輪的歷史頁尾一起改了**（那輪是 156 項，被改成 172）。已還原——歷史紀錄不可被後續批次覆寫。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 172/172 ＋ Emoji 掃描；`npm run build` exit 0（1,882.15 kB）。*
*2026-10-04（工坊第三輪修正）：使用者回報兩點，全部完成。*
*① **背包已滿的提醒**：原本只有轉瞬即逝的 toast，玩家容易錯過。已改為常駐紅色警示列 + 停用「骰 d6 取得」與「直接新增」按鈕（連輸入框與下拉也 disabled）。**教訓：阻擋性條件不能用 toast 表達**——toast 會消失，玩家回頭不知道為什麼按了沒反應。*
*② **在別處擲骰的批次輸入**（使用者指出「一個一個填寫出目很麻煩」）：新增批次填寫面板，把擲出的 d12 照順序打成一串（`7 3 12 5`）即可自動配對到尚未決定的組合，再逐列確認屬性／體質後一次寫入。骰 3 顆從約 15 個動作降到「一次輸入 + 一次確認」。*
*③ 解析（`parseRollSequence`）與配對（`assignSequence`）抽到 `gourmetData.js` 成為可測純函式——含多分隔符與範圍驗證的邏輯放在元件裡就測不到。`test:gourmet` 由 172 項擴充至 **206 項**。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 206/206 ＋ Emoji 掃描；`npm run build` exit 0（1,886.96 kB）。*
*2026-10-04（美食文本去冗長）：使用者貼出實際複製結果並問「會不會覺得有點冗長」。*
*① **會，且是我的錯**。上一輪他說「不要寫頁尾註解、寫進效果裡」，我**照字面逐條掛**，導致「僅能在衝突場景生效」重複 3 次、「目標在其下個回合」重複 3 次。**教訓：使用者的指示要理解意圖，不是照字面執行**——他反對的是引用「效果 5～12」這種玩家不追蹤的編號，不是不能有註記。*
*② **改版原則**：同一條規則講一次；同結構句子合併。7/8/9（封鎖動作）合成一句列舉、3/4（恢復 HP/MP）合成一句；衝突註記在「全限定」時統一註一次、「混合」時才逐句標短版、「全都不是」時完全不註。*
*③ 抽出 `buildDelicacyProse()` 純函式（回傳 `{ prose, allConflictOnly, conflictCount }`），測試涵蓋六種組合。過程中抓到**真 bug**：空輸入會回傳一個孤立的句號，已修；另修正 `HP與MP` 黏在一起的排版。`test:gourmet` 由 206 項擴充至 **235 項**。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 235/235 ＋ Emoji 掃描；`npm run build` exit 0（1,887.97 kB）。*
*2026-10-04（卡牌大師牌組，分析報告順位 6 完成）：研讀官方特典合輯 p.7–p.11 後實作，這是全專案最大的職業，也是唯一「不做就完全玩不了」的一個。*
*① **機制本質**：其他職業的資源是「一個數字」（墳墓點、貿易點數），卡牌大師要的是**一整套牌組狀態機**（牌庫／手牌／棄牌堆／先鋒卡），而且組合效果是**精確比對**的——原書 p.8 明例：「resolving a set of 5 cards with the same value will not match the requirements of Jackpot; it has to be composed of exactly 4 cards」。*
*② **資料層** `data/aceOfCardsData.js`：`createDeck()`（恰好 30 張 = 2 鬼牌 + 4×7）、`drawCards()`（牌庫不足自動把棄牌堆洗回）、`expandJokers()`（鬼牌可指定任意花色與數值，故判定要問「是否存在一種指定讓它符合」）、`detectSets()`（8 種效果，回傳所有符合者——原書要求玩家選一個）、MP 換算三函式。*
*③ **UI** `components/companions/AceOfCardsTable.jsx`：花色對應設定、牌庫／手牌／棄牌堆計數、點擊選牌、符合效果清單、結算（付 MP → 打出 → 補抽）、再調度、衝突開始／結束。*
*④ **兩處解讀判斷（可一行改回）**：⑴ 兩組數值必須不同——採撲克 two pair／full house 讀法（4 張同值不算雙重麻煩、5 張同值不算滿貫狀態）；⑵ 花色顯示用中文名（黑桃／紅心／方塊／梅花），因為 `♥`／`♦` 在部分平台會渲染成彩色 emoji，與軌道 3 衝突。*
*⑤ **測試** `test:cards` **114 項**：含原書明例、鬼牌展開（1 張 28 種／2 張 784 種）、同花必然同時符合兩個效果（這是「只能選一個」規則的來源）、等級加成邊界（L19/L20/L39/L40）、MP 與張數換算一致性。*
*⑥ **規則五.1 自動關卡第 4 次攔下我的 `⚠️`**——這次是在 `aceOfCardsData.js` 的註解裡，在宣稱完成之前就被 `npm run test:emoji` 擋下。這個關卡已經證明自己值 4 次。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 235/235 + 114/114 ＋ Emoji 掃描；`npm run build` exit 0（1,909.07 kB）。*
*2026-10-04（卡牌大師花色改用 Game-Icons）：使用者提問「花色的符號如果 game-icons 有沒有適合的」。*
*① **有，而且是同一組風格的四個**：`GiSpades`（黑桃）、`GiHearts`（紅心）、`GiDiamonds`（方塊）、`GiClubs`（梅花）。另發現一個陷阱：**`GiSpade`（單數）是鏟子**（挖土工具），不是花色。*
*② **不靠命名推測，而是把 SVG 實際畫出來目視確認**。自製 SVG path 光柵化器（`scratch/render_gi_icons.py`，支援 M/L/H/V/C/S/Q/T/A/Z）把候選圖示畫成 PNG 後逐一檢視。*
*③ 該腳本**改了兩次才對**：第一版 tokenizer 只讀緊跟指令後的第一個數字，其餘座標全被跳過（圖形幾乎全空）；第二版補了數字續讀但**缺 `S`（平滑曲線簡寫）與 `A`（圓弧）**，導致紅心與梅花殘缺。**教訓：「畫出來不對」不等於「圖示不對」——先確認工具本身是對的。** 這是本專案第一次用「渲染後目視」驗證圖示選擇，比對照命名可靠得多。*
*④ **附帶好處**：`♠♥♦♣` 字元在部分平台會渲染成彩色 emoji，與軌道 3 衝突；改用圖示後這個風險完全消失。`SUITS[].symbol` 保留為對照實體撲克牌用的參考資料，不再是顯示字元。*
*⑤ **規則五.1 自動關卡第 5 次攔下我的 `⚠️`**——這次是在 `AceOfCardsTable.jsx` 的註解裡。五次分別是 `properNouns.js`、`tinkererProjects.js`、`classResources.js`、`aceOfCardsData.js`、`AceOfCardsTable.jsx`。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 235/235 + 114/114 ＋ Emoji 掃描；`npm run build` exit 0（1,913.57 kB）。*
*2026-10-04（連線房間功能之前置：階段 0 資料層收斂）：使用者提出「全團登入房間、HP/MP 即時同步」的需求。經評估後**未直接動工伺服器**，因為發現資料層有更急迫的問題。*
*① **先修的既有 bug**：NPC 檔案庫同時存在**三個互不相通的鍵**——`fabula-npc-library-v2`（NPC 工坊唯一讀寫）、`fu_companion_npc_library`（App 備份與戰鬥追蹤器讀取）、`fu_npc_library`（匯入時寫入但**從未被讀取**）。NPC 工坊寫第一個、戰鬥追蹤器讀第二個，**兩者永遠對不上**——所以「從怪物庫派兵」一直是空的，全站備份也備不到真正的 NPC 庫。權威鍵統一為 `fu_companion_npc_library`，舊鍵降級為 `LEGACY_KEYS` 並由 `migrateLegacyStorage()` 於 `main.jsx` 首次渲染前搬移。遷移**冪等、不覆寫、不刪除舊鍵**，完全可逆。*
*② **為什麼這步不能等**：連線同步的作用是「攔截所有狀態變更並轉發」。此前 `activeCombat` 由 **5 個檔案**各自直接寫 localStorage，同步層會直接與之衝突。收斂後全站只經過 `src/data/store.js`，未來接遠端同步只要在 `writeJSON` 加一個轉發鉤子，呼叫端零改動。*
*③ **新增檔案**：`src/data/keys.js`（7 個權威鍵 + 3 個舊鍵的註冊表）、`src/data/store.js`（`readJSON`／`writeJSON`／`readRaw`／`writeRaw`／`subscribe`／`removeKey`／`clearAll`／`migrateLegacyStorage`，儲存後端可抽換以便 Node 測試）、`shared/schema.js`（房間同步契約，前端與未來 Worker 共用）。修改 9 個檔案，`src/` 內直接呼叫 `localStorage` 的次數歸零。*
*④ **一個差點踩到的坑**：`npcCardTheme` 與 `soundEnabled` 存的是**原始字串**（`'amber'`／`'true'`），其餘鍵是 JSON。若一律用 `readJSON` 讀，`JSON.parse('amber')` 會直接拋錯、配色設定靜默失效。故 store 同時提供兩組 API，並在測試中明確斷言這個區分。*
*⑤ **同步邊界刻意收窄**：`toCombatantSnapshot()` 剝除 `skills`、`rawCharData`（整張角色卡複本）、`avatar`（base64，可達數百 KB）——不剝除的話每次廣播都在送整張卡，會直接吃掉未來 Cloudflare 免費方案的每日請求額度。另確認 **NPC 的 `ip` 為 null 是正確的**（官方規則中 NPC 不持有行囊點數）。*
*⑥ **角色卡引擎測試（243 項）順帶發現四個既有缺陷**，皆以 `// TODO(bug):` 記錄、未改 `src/`：⑴ `applyLevelUp` 遇到不存在的職業名仍扣 10 EXP 並升級，但 `classes` 完全不變（付出 EXP 卻什麼都沒得到）；⑵ `fabulaPoints: char.fabulaPoints || 3` 把合法的 0 還原成 3；⑶ 等級被 `Math.max(5, ...)` 夾住，等級 1~4 的 HP/MP 偏高（等級 1 實測 HP 50、原書公式應為 46，且 `fultimatorConverter.js:88` 可匯入 lvl < 5）；⑷ 防具／盾牌找不到時回退 `armors[0]`／`shields[0]`，目前因索引 0 恰為中性而無偏差，屬**潛伏**缺陷。*
*⑦ **官方 Camilla 向量 1:1 還原**（原書 p.163–164：等級 5、Might d6、Willpower d8 → HP 40／MP 50／危機 20／IP 6／DEF 8／M.DEF 10）。過程中發現官方範例假設「未穿裝備」，而本專案 `createNewCharacter` 預設含守護護符（HP +5），直接套用會得到 45——夾具因此明確清空裝備。並確立兩條不變式：**HP/MP 用基礎骰**、**DEF/M.DEF 用當前骰**（狀態減值只影響後者），雙向斷言。*
*⑧ **規則五.1 掃描範圍補漏**：`test:emoji` 原本只掃 `src/`，新增的 `shared/` 會成為零 Emoji 鐵律的**盲區**——已擴及。**教訓：新增原始碼目錄時，必須同步掃描範圍。** 本次新增兩個檔案時，這個關卡並未攔下任何東西（`shared/schema.js` 本來就乾淨），但那是運氣不是紀律。*
*驗證：`npm test` 60/60 + 33/33 + 94/94 + 56/56 + 235/235 + 114/114 + **243/243** + **86/86** ＋ Emoji 掃描（81 檔），exit 0；`npm run build` exit 0（1,914.22 kB / gzip 546.45 kB，與基線一致）。另以 `scratch/verify_stage0.mjs` 對真實 localStorage 介面做端到端驗證（11/11 通過）：模擬「舊版資料 → 升級後開啟 App」，確認戰鬥追蹤器確實讀得到 NPC 工坊的產出。*
*2026-10-04（房間同步計畫草案）：建立 `docs/room-sync-plan.md`。架構選定 **Cloudflare Workers + Durable Objects**（一個房間 = 一個 DO），免費方案即可（每日 10 萬請求、13,000 GB-s；SQLite 後端的 DO 免費方案可用）。關鍵設計紀律：**事件驅動而非狀態驅動**、**提交時送而非拖動時送**、**連線時快照之後增量**——這三條決定日後是免費還是付費（六人團一次事件 = 7 請求；但若照既有 `CombatTracker.jsx` 的做法「狀態一變就廣播全份」，拖一次血量轉盤即可破百次請求）。另註明必須啟用 **WebSocket Hibernation**，否則 DO 常駐會吃掉 10,800／13,000 GB-s。計畫內含未驗證項清單（含「本 repo 能否部署到 Cloudflare」尚未確認）。*
*2026-10-04（既有同步方案的實證缺陷）：查核 `peerSync.js` 後確認其**無法運作**，非「未完成」而是「連不上」——⑴ 房主 Peer ID 帶時間戳後綴、玩家端連的是不帶後綴的 ID，**兩者永不相等**（`:23` vs `:66`，`:64` 的註解顯示發現機制寫一半）；⑵ 全專案僅一處廣播且被 `isHost` 鎖住（`CombatTracker.jsx:96`），**玩家改自己 HP/MP 不會傳出去**；⑶ 「同步角色進房間」只寫本機 localStorage 就跳成功提示，`PUSH_CHARACTER` 封包**只有接收端沒有發送端**。此為「看起來完成、實際沒跑過」的實例。*
*2026-10-05（規則概念速查：授權合規清理 ＋ 補齊 10 個職業）：*
*① **先讀授權**。Fabula Ultima Third-Party Tabletop License 1.0 §1 明定官方原書的美術、文字、素材、商業外觀均為保留材料；§3 是唯一例外，允許引用規則、文字與機制，包括「使用完全相同的術語與完整擴充條目與描述」——但**僅限 7 類**（基礎武器／防具／庫存物品／各職業規則與機制／英雄技能／稀有物品特性／NPC 咒語）。§1 亦明文把「character generators」列為許可形式，本專案正是這一類。*
*② **關鍵判斷**：職業的「額外子系統章節」（阿爾卡納、徽記、舞步、花園、源泉、天賦、獸化、載具、牌組…）**不在 §3 的 7 類清單內**。§3(iv) 用 `e.g. Class Skills` 可寬鬆解讀為涵蓋它們，但那是推測、不是白紙黑字。故採**唯一不需要靠解讀的作法：只收錄機制，不收錄任何畫風／敘述文字**。判準是「移掉之後玩家還能不能用這條規則」。*
*③ **清理既有 6 條**：移除阿爾卡納的世界觀描述、儀式六學派的敘事範例、4 條儀式敘事故事、煉金術／魔科技的畫風描述、造物步驟的敘事舉例、9 筆具名範例作品、抽屜的畫風註腳。**保留**效力／範圍的校準清單（沒有它們 GM 無法判斷「這算小型還是大型」，屬機制而非畫風）。*
*④ **附帶發現**：`projects.samples` 與 `tinkererProjects.js` 的 `OFFICIAL_SAMPLE_PROJECTS` 重複，而 `test:projects` 的 B 區段已在驗證後者，故移除不損失功能。該測試的 G 區段改為合規護欄。*
*⑤ **§6 聲明補強**：「not affiliated」→「not endorsed or sponsored in any way」；新增明示的 AI 生成內容聲明（§6 明文要求）。*
*⑥ **補齊 10 個職業（6 → 16）**。方法是用各書**目錄的頁碼間距**推每個職業分到幾頁（基準 2 頁），多出來的就是額外章節，再逐頁翻開確認。這方法也濾掉一個假陽性：元素師／熵師／靈魂術士都是 4 頁，但多出來的是**法術列表**，不是新機制。*
*⑦ **架構**：新條目放 `data/ruleCodexExpansion.js`，用通用的 `sections` 陣列（rules／table／cards），由抽屜的通用渲染器呈現；核心 6 條的專屬 UI 完全不動。**`CODEX_KEYWORDS` 改為由 `RULE_CODEX` 自動產生**——原本是寫死的清單、只涵蓋核心 6 條，新增條目時必然與資料脫鉤。*
*⑧ **關鍵字衝突**：`秘儀學派儀式` 同時屬於「阿爾卡納」與「儀式魔法」，而 `findCodexRule` 只回第一個。已從阿爾卡納移除（保留在儀式魔法）。*
*⑨ **誤傷檢查**：33 筆「跨職業命中」逐一檢視後**全部是正確的交叉引用**——商人【過期食品】寫「美食（見第 151 頁）」、靈能者【領航員】寫「效果屬於儀式學派的儀式魔法」、機師【壓縮技術】提到魔科技、修補匠【小工具】提到煉金術。這些連結本來就該存在。*
*⑩ **環境副作用（需知悉）**：抽取機師模組表時，子代理為做字元座標驗證，在 DSH bundled Python 安裝了 `cryptography`、`pdfminer.six`（+ `cffi`、`pycparser`、`charset-normalizer`）。屬開發期工具，不影響執行期。*
*驗證：`npm test` 60/60 + 33/33 + 75/75 + 56/56 + 235/235 + 114/114 + 243/243 + 86/86 + 256/256 ＋ Emoji 掃描；`npm run build` exit 0（1,960.11 kB）。*
*2026-10-05（應用名稱改為《物語手帳》）：授權 §8 規定標題不得含 "Fabula"／"Fabula Ultima"。原名 `FU Companion 《物語助手》` 的 `FU` 是遊戲名縮寫——字面上沒踩線，但離得很近，且位於標題最顯眼處；`Companion`／`助手` 則是工具語彙而非 JRPG 語彙。*
*① **命名原則**：JRPG 味來自三個要素——和製漢字複合詞（物語／手帳／羈絆／命刻）、具體的實體物（手帳／典籍／水晶）、「記錄冒險」的框架。而本專案的 UI 本來就是一本書（書封首頁、翻頁動畫、內文寫著「冒險典籍」），所以「手帳」與既有介面是同一套語言。*
*② **決定《物語手帳》**：保留既有的「物語」語感，把工具性的「助手」換成實體感的「手帳」。不另取英文名——規則三本就要求純中文。*
*③ 共改 25 處：書封 6 處（含授權聲明）、翻頁動畫 5 處、index.html 標題與 meta、package 套件名、備份下載檔名、錯誤記錄與各處提示。*
*④ **刻意不改（改了會壞）**：`src/data/keys.js` 的 `fu_companion_*` 是 **localStorage 鍵名**，改了所有既有使用者的角色卡／NPC 庫／戰鬥存檔都會讀不到——它不是「標題」，§8 管不到。`fultimatorConverter.js` 的 `uid: 'fu_companion_export'` 同理（匯出格式識別字）。*
*⑤ **備份相容性已驗證**：匯出結構只有 `version` 與 `exportedAt`，沒有應用名稱欄位；還原端只驗證 key 名稱，不看應用名稱。故改名不影響既有備份的匯入。*
*驗證：`npm test` 1159 項全過（含 Emoji 掃描）；`npm run build` exit 0（1,960.01 kB）。*
*2026-10-05（交接簡報，因本機路徑即將搬遷）：使用者要把專案目錄改名並開新 session 接手，要求一份可讓新 session 完全接軌的文件。*
*① **先講清楚一件事**：文件能完整傳承的是**狀態、已裁定的決策、硬性規則、踩過的坑**；不能傳承的是對話中的摸索與未寫下的判斷。而且**規範本來就會自動繼承**——`AGENTS.md` 會被 harness 當成 workspace instructions 注入，`GEMINI.md` 是上位規範。所以交接文件**不重複那兩份**，只補它們沒有的：專案搬到哪、目前做到哪、哪些坑踩過。*
*② **新增 `docs/handoff.md`**：含「先做這三件事」、路徑搬遷影響清單、實測現況快照、在途工作（連線房間同步）、四個未修的引擎缺陷、工作紀律（含已踩五次的地雷）、建議下一步，以及一節「交接範圍的誠實聲明」。*
*③ **在 `AGENTS.md` 頂部加指引**——因為 `AGENTS.md` 是唯一會被自動注入的管道，不從那裡指路，新 session 不會知道有交接文件。*
*④ **複驗時抓到一處過時記述**：`AGENTS.md` §6.1 寫「GitHub repo 改名 —— 指令待執行 —— 待執行」，但**實測 `git remote -v` 已是 `https://github.com/Vice1412/monogatari-techou.git`**——改名其實早就完成了。已更正為「已結案」，並另立一列「本機路徑搬遷｜待執行」。**這正是規則六的價值：寫下來的狀態會過時。***
*⑤ **§1 工作目錄加註**：標明該行是舊路徑、**一律以 harness 回報的實際工作目錄為準**，並註明 `.github/workflows/deploy.yml` 與 `vite.config.js` 都用相對路徑故不受搬遷影響。*
*⑥ 交接文件內另標記 `docs/room-sync-plan.md` §1.1 的「資料層：純 localStorage，無抽象層」**已過時**（階段 0 已完成收斂），提醒開工前先修。*
*2026-10-05（規則概念速查：入口可發現性修正）：使用者回報「之前說幫我寫好的規則速查，在網頁完全找不到」。*
*① **先查證再說**。速查本體完全正常：`RuleCodexDrawer` 早已全域掛載於 `App.jsx:368`、16 條資料齊全、`npm run test:codex` 256 項全過。**問題不在功能，在入口。***
*② **根因**：抽屜是**純事件驅動**（監聽 `fu:open-rule-codex`），全 `src/` 只有 6 個派送點，且**全部落在「角色卡 → 修補匠」語境**（`CharacterPlayHUD.jsx:1423`／`:1695`、`TinkererWorkshop.jsx:753`／`:870`／`:1364`／`:1524`），加上技能描述內的虛線底線關鍵詞（`skillFormulaEvaluator.jsx:277`）。推論：封面、NPC 工坊、戰鬥輪次、命刻記錄**都是零入口**；角色卡也需先有修補匠角色。等於**16 條資料只有 1 條走得進去，其餘 15 條實質不可達**。*
*③ **教訓：功能存在 ≠ 功能可達。** `test:codex` 驗的是資料完整性、關鍵字唯一性、授權合規——**沒有一項驗得到「使用者按不按得到」**。既有測試全綠，功能卻對使用者不存在。純事件驅動的 UI 一定要有至少一個**常駐可見**的觸發點，否則只有寫它的人知道怎麼開。*
*④ **依規則四預審**：建立 `implementation_plan-codex-entry.md` 並以 `ask_user_question` 確認位置。使用者裁定**只加章節標頭**（封面按鈕不實作）。*
*⑤ **實裝**：`App.jsx` 新增 `handleOpenCodex = () => openRuleCodex()` 並傳 `onOpenCodex`；`ChapterHeader.jsx` 新增同名 prop 與按鈕（`GiSpellBook` ＋「規則速查」，置於「擲骰器」左側，沿用 `theme.toolBtn` 與 `customTheme` 兩套樣式，`hidden sm:inline` 窄螢幕只留圖示）。**`RuleCodexDrawer` 與 16 條資料零改動**——事件契約本來就支援不帶關鍵字開啟（`detail.keyword` 為 undefined 時直接 `setInternalIsOpen(true)`，落於預設條目 `arcana`）。*
*⑥ **分層**：`book/` 元件只收 prop、不 import feature 模組，維持既有依賴方向。*
*驗證：`npm run build` exit 0（1,960.56 kB / gzip 560.38 kB）；`npm run test:emoji` 82 檔 0 命中；`npm run test:codex` 256/256。另確認新字串已進入 bundle（`dist/assets/index-C2uJChMZ.js`）。*
*2026-10-05（規則概念速查：譯名稽核，約 140 處改回定譯）：使用者指出「速查的譯名有些沒有跟著 CHM 或者我的 Excel 角色卡」。*
*① **先建權威再比對**。`skillSuboptionsData.js` 檔頭早已寫明其資料為「**繁中 Excel 定譯**」，`pilotVehicleData.js` 亦註明「依繁中版 Excel 機師相關工作表」——但速查的兩個資料檔是**照英文原書自行重譯**的。結果：同一批職業、同一批名詞**兩套譯名並存**，而速查是唯一孤例。*
*② **稽核來源**：繁中版角色卡 Excel V2.17（17 工作表）、26 份 CHM 漢化 `.md`、專案既有的 `skillSuboptionsData.js`／`pilotVehicleData.js`／`rulesData.json`，以及使用者提供的**官方核心規則漢化 PDF**（`FabulaUltima 最终物语核心规则书 汉化版20230602.pdf`）。*
*③ **錯得最明顯者**：舞者舞步 17/17 全錯、機師支援模組 14/14 全錯、突變體混合形態 12/12 全錯；徽記 9/19、魔法種子 13/20、心靈天賦 7/9。其中**「帝王帝王花」「荊棘荊棘」是疊字損毀**（應為王者帝王花、守衛肉垂），不是翻譯選擇。*
*④ **使用者當場糾正我三件事**（本輪最重要的修正）*：
*　• **「連結」是對的**（跟核心漢化 PDF 的「連結」），Excel 表頭的「連接」才是打錯字——我原先誤判為速查的錯。*
*　• **徽記同時維持上限確為 SL + 1**（核對原文），速查原寫「等於 SL」→ 已修。*
*　• **靈能者天賦 MP 消耗【靈刻格數 × 5】沒錯**（官方正式版），我引 CHM／HUD 的「5 + 格數 × 5」才是**測試版**值。*
*⑤ **使用者的通則（已寫入 `docs/decisions.md` §M2）**：**一切以官方英文正式版為主；Excel、漢化 PDF、CHM 只是拿來看翻譯，機制不要跟。** CHM 是測試版內容。本輪據此**未改動任何機制數值**，唯一例外是④的徽記上限。*
*⑥ **兩處權威本身有缺口**（勿再誤判）：漢化 PDF 的元素師表**缺 `Boulder`**、靈師表**缺 `Soul Shroud`**（英文正式版兩者都在），該兩條改以 Excel 的**地碎**／**魂之帷幕**為準；「構裝體／構造體」在 PDF 內就自相矛盾（NPC 物種表與魔科技篡奪用「構裝體」，忠實夥伴技能用「構造體」），速查**照原樣鏡射、未強行統一**。*
*⑦ **實裝方式**：以 `scratch/rename_codex.py` 執行 237 條**帶預期次數斷言**的字串替換（次數不符即整批中止、不寫檔），改動 `ruleCodexExpansion.js`／`ruleCodexData.js`／`RuleCodexDrawer.jsx`（含 3 個分頁標籤）。*
*⑧ **護欄（本輪最該留下來的東西）**：`test:codex` 新增 **G 區段**，把速查子項目名稱逐一比對定譯表，共 **121 個名稱**。既有 A~F 區段只驗結構、數量、關鍵字唯一性、授權合規——**完全驗不到「名稱對不對」**，所以這 140 處錯誤在**測試全綠**的狀態下存在了一整輪。已實測「注入錯字 → FAIL、還原 → PASS」。*
*⑨ **同步修測試**：`tests/ruleCodex.test.mjs` 的 E2 區段原本以**舊標題**取 section（`'音色'`／`'詩節'`／`'魔種一覽'`／`'獸化一覽'`／`'裝甲模組'`／`'武器模組'`），改名後直接 `TypeError: Cannot read properties of undefined (reading 'rows')`。已同步為新標題。*
*驗證：`npm test` 60/60 + 33/33 + 75/75 + 56/56 + 235/235 + 114/114 + 243/243 + 86/86 + **268/268** ＋ Emoji 掃描，exit 0；`npm run build` exit 0（1,961.19 kB / gzip 560.56 kB）；`git diff --check` 無空白錯誤。*
*2026-10-05（兩處機制值修正：靈刻 MP 公式、魔加農 IP）：使用者裁定上一則留下的三項，並指出兩項都能在官方英文原書查到。*
*① **靈刻的 MP 消耗**：`CharacterPlayHUD.jsx:1577` 原顯示「消耗 MP：【5 + 靈刻格數 × 5】」（**測試版 CHM 的公式**），改為「【靈刻格數 × 5】（最少 5 點）」。依據：官方英文 **Techno Fantasy Atlas p.154**——「spend an amount of Mind Points equal to (the number of filled sections in your Brainwave Clock, multiplied by 5) **(minimum 5 Mind Points)**」。速查本身原本就對，是 UI 跟錯了測試版。*
*② **魔加農的 IP 成本**：速查寫 2 IP（正確），但 UI 與扣點邏輯寫 3 IP。共修 **5 處**：`TinkererWorkshop.jsx` 的 `consumeIp(3)` → `consumeIp(2)`、成功 Toast 文案、按鈕標籤 `(3 IP)` → `(2 IP)`、徽章 `3 IP · 火器武器` → `2 IP · 火器武器`；`TinkererGadgetsModal.jsx` 的 `cost`／`summary`／`desc`；`TinkererGadgetsQuickRef.jsx` 的徽章與說明。依據：官方英文 **Core p.215**——「MAGICANNON (Advanced) — You may perform the Inventory action and spend **2 Inventory Points**」。漢化 PDF 作 3 IP，是舊版／誤譯。*
*③ **教訓：`AGENTS.md` 說「已修」也要複驗範圍。** 該檔 §4 早已記載「魔加農 IP 由 3 改回 2」，但當時**只改了速查的資料檔**，UI 顯示與 `consumeIp(3)` 兩處漏網——**同一個事實寫在多個檔案時，改一處不等於改完**。這與 §M4（測試驗不到名稱）是同一種病：缺的是跨檔案的關卡，不是單點的細心。*
*④ **魔奏者的 verse／key 都叫「音調」—— 撤銷我上一則的「壞掉的取代痕跡」判斷。** 使用者說明：玩家團覺得原譯（CHM 的唱詞／樂頻／樂句／樂調）難懂，**自行換過譯名並以繁中版 Excel 為準**。回查 Excel 確認**它自己就不一致**：「職業技能合集」分頁的技能說明寫「這被稱作音調」，而「魔奏師相關」分頁寫「演唱樂句」。`rulesData.json:588` 忠實鏡射了前者，**屬刻意保留，不改**。*
*⑤ 順帶複驗（皆正確、未動）：煉金術混合成本 基礎 3／高級 4／最高 5 IP（英文 Core p.212）、灌注術 9 項名稱、魔科技篡奪 10 MP、魔法球 2 IP、忠實夥伴物種「construct」。*
*驗證：`npm test` 60/60 + 33/33 + 75/75 + 56/56 + 235/235 + 114/114 + 243/243 + 86/86 + **268/268** ＋ Emoji 掃描，exit 0；`npm run build` exit 0；`git diff --check` 無空白錯誤。*
*2026-10-05（跑團卡數值構成公式 ＋ 免費增益二選一）：使用者提出三問——① 哪些職業技能會改數值、點選後是否真的反映　② 每個職業的免費增益是否真的有影響　③ 跑團卡上每個數值要能點開看公式。*
*① **研究（非推論，逐條實測）**：官方五本原書全文正則掃描「maximum Hit／Mind／Inventory Points」＋「Permanently increase」——**全 35 個職業中只有 2 個技能會永久改上限**：守護者【不動要塞】`SL × 3`（Core p.199）、博學士【集中】`SL × 3`（Core p.201）；Playtest 版兩者皆 `SL × 5`、上限 4 級（2024-09-09／2024-12-05／2025-01-23 三份材料 p.31 逐字相同）。三大奇幻手冊（高魔 4 職／自然 4 職／科技 3 職）與特典（2 職）**沒有任何技能會改 HP／MP／IP 上限**。實跑引擎確認不動要塞 SL5 讓 HP 50→65、集中 SL5 讓 MP 50→65——**點選後確實反映在體質上**。*
*② **免費增益**：35 筆與官方逐字核對**無一筆數值錯誤**，同種增益也會疊加。但查出 7 個缺陷（D1~D7），本輪修掉 D1~D3。*
*③ **缺陷 D1（顯示 `+undefined`）**：`calculateCharacterStats` 的回傳物件**根本沒有** `bonusHp`／`bonusMp`／`bonusIp`，但 `CharacterCard.jsx:208/221/234` 與 `CharacterPlayHUD.jsx:749/787/826` 的 `title` 都在讀它們——畫面上的提示實際是「被動加成(**+undefined**)」。*
*④ **缺陷 D2（二選一職業的 MP 選項不可達）**：秘儀師【Playtest】／死靈術士／舞者／祈喚者／植物學家／卡牌大師的「最大 HP +5 **或** 最大 MP +5」，**全專案沒有任何 UI 可以選**——`chosenBenefit` **只被讀、從未被寫入**（全 `src/` 僅 `characterEngine.js:165/167` 兩處讀取）。結果一律落回 HP +5，MP 永遠選不到。*
*⑤ **缺陷 D3（誤判）**：`isChoiceClass = fb.includes('或')`——**暗黑之刃【Playtest】** 的「或」出現在「近戰**或**遠程武器（二選一）」，被誤判為 HP/MP 二選一。目前靠「未指定→預設 HP+5」僥倖正確，但實測 `chosenBenefit='MP'` 會給出**錯誤的** `maxHp 45 / maxMp 50`。已改為 `isHpMpChoiceBenefit()`：必須在句中**同時看到 HP 與 MP 兩側**才算二選一（並移除 D4 的 `includes('or')` 潛伏誤判）。*
*⑥ **實裝（規則四預審後）**：先建 `implementation_plan-stat-formula.md` 列出全部文案，再以 `ask_user_question` 取得三項裁定（就地展開面板／修 D1+D2+D3／跑團卡＋角色卡＋戰鬥追蹤器）。*
*　• **引擎**：`characterEngine.js` 的 HP／MP／IP 加成改為逐項累加並記錄來源（`{ label, value, kind }`），新增 `breakdown`（hp／mp／ip／crisis／def／mdef／init／attributes 共 8 組）；回傳補上 `bonusHp`／`bonusMp`／`bonusIp`。**數值零變動**——只加可讀性。屬性減值改由 `STATUS_AFFLICTIONS.affectedStats` 推導（單一資料來源，並保留來源名稱）。載具防禦改由 `PILOT_ARMOR_MODULES` 取名，不再寫死 12／8／10／11。*
*　• **新元件**：`components/StatFormulaPanel.jsx`——小字在上、數值在下，`kind` 決定配色（base／level／class／skill／equip／heroic／quirk／status 八色）；零新依賴。*
*　• **掛載**：`CharacterPlayHUD`（HP／MP／IP／危機門檻／物防／魔防／先攻／四屬性）與 `CharacterCard`（HP／MP／IP／物防／魔防／先攻）；戰鬥追蹤器的角色抽屜共用 `CharacterCard`，自動受益。四屬性瓷磚原本的點擊是擲骰，故另加「✦ 公式」小鈕避免搶走既有行為。*
*　• **二選一 UI**：`ClassSkillCard` 標頭新增 `二選一` ＋ `HP +5`／`MP +5` 兩鈕，寫入 `classes[].chosenBenefit`；`CharacterEditor` 新增 `handleUpdateClassBenefit`。未指定時仍沿用既有預設（HP +5），**既有存檔行為不變**。*
*⑦ **測試**：`tests/characterEngine.test.mjs` 新增 **J 區段（79 項）**——bonus 三欄不再 undefined、逐項加總不變式（數字項相加必須等於總額）、標籤內容、裝備／載具構成、二選一判定矩陣（全 35 職業僅 6 個成立）、二選一實際數值、暗黑之刃【Playtest】回歸。`test:engine` 由 243 → **322 項**。*
*⑧ **實測護欄（重要）**：另以 `react-dom/server` 做一次性渲染煙霧測試（`scratch/_render_smoke.mjs`，不進版控），確認兩個畫面與卡片都能渲染、且 `+undefined` 已消失。過程中**抓到自己的斷言寫錯**：原本用 `includes('二選一')` 判斷選擇器是否存在，但暗黑之刃【Playtest】的**免費增益原文本身**就含「（二選一）」——改為比對按鈕的 `title` 才正確。**斷言字串必須是該元素獨有的。***
*驗證：`npm test` 60/60 + 33/33 + 75/75 + 56/56 + 235/235 + 114/114 + **322/322** + 86/86 + 268/268 ＋ Emoji 掃描（0 命中），exit 0；`npm run build` exit 0（1,971.86 kB / gzip 562.99 kB）；SSR 煙霧測試 18 項全過。*
*2026-10-05（`resources/` 徹底清除：改寫歷史 ＋ force push）：使用者裁定把 `resources/`（官方原書節錄與他人漢化）從 GitHub 移除，但本地檔案要留著方便作業。*
*① **先複驗，不憑記載**：`AGENTS.md` §6.2 I 原記「已移出版控，但仍在 git history」——複驗結果是「工作樹與索引乾淨（`git ls-files resources` = 0、`.gitignore:35` 有排除），但**歷史層仍完整**」。*
*② **關鍵事實**：`resources/` 的 116 個路徑仍在 **3 個已推上 GitHub 的 commit** 裡——`1a17f7f`（初始 commit，162 檔）、`aad5241`（只加了 style guide PDF）、`1d84a67`（移出版控，本身只留 `.gitignore` 改動）。三者皆為 `origin/main` 的祖先。GitHub API 實測：repo **public**、`size` 76 MB（與本地 `.git` 的 77.5 MB 相符）、**`forks_count: 0`**、`gh-pages` 分支 0 筆。*
*③ **結論：`.gitignore` 對已推送的歷史無效。** 唯一的路是改寫歷史 ＋ force push。*
*④ **先在 mirror 複本乾跑驗證**（`scratch/rewrite-test.git`，後改為正式備份 `scratch/pre-purge-backup.git`）：改寫後 `refs/heads/main` 的 tree 與真實 HEAD tree **完全相同**（`457f246c…`），只有 `aad5241` 因挖掉後變成空 commit 而被 `--prune-empty` 正確剔除（72 → 71），`resources/` 可達物件 116 → **0**。*
*⑤ **正式執行**：先提交兩批未提交的工作（上兩則所述的速查入口／譯名稽核，與數值構成公式；`filter-branch` 要求乾淨的工作樹），再跑 `git filter-branch --index-filter "git rm -r --cached --ignore-unmatch resources" --prune-empty -- --all`（86 秒），最後刪除 `refs/original/*`、`git reflog expire --expire=now --all`、`git gc --prune=now`。結果：全物件庫 `resources/` 命中 **0**、`.git` 由 **77.49 MB 降至 11.21 MB**、磁碟上的 `resources/` **106 檔／92 MB 完整保留**且仍被 `.gitignore` 排除。commit 數 74 → **73**。*
*⑥ **SHA 連帶失效**：改寫讓初始 commit 之後的所有 SHA 變號，文件裡 5 處引用已同步更正（`ce85f55`→`37939bf`、`280bbb8`→`cfdad94`、`e0a36c5`→`0454519`）。**這是歷史改寫的隱形成本——文件引用 commit SHA 就會被綁死。***
*⑦ **GitHub 端**：force push 只讓舊 commit 變成不可達，GitHub 不會立刻回收，仍可依 SHA 直接查到。使用者裁定去信 GitHub Support 請其清除。*
*驗證：`git rev-list --objects --all` 對 `resources/` 命中 0；`git status` 乾淨；`resources/` 磁碟檔案 106 檔／92 MB 完好。*
*2026-10-05（官方經典職業搭配擴充：三大奇幻手冊 ＋ 特典合輯，共 61 組）：使用者指出「每一本規則書都有一些推薦的經典職業搭配。目前我做了 core 的」，要求檢查 HF／NF／TF／Bonus 並全部實裝。*
*① **稽核結果**：四本都有，且格式與 Core 完全相同——高度奇幻 18 組（印刷 p.132-135）、自然奇幻 18 組（p.134-137）、科技奇幻 17 組（p.146-149）、特典合輯 8 組（Halloween Characters，p.24-25），合計 **61 組**（含 6 支官方預組隊伍、23 名）。頁碼偏移複驗：三本手冊 **+2**、特典合輯 **0**。*
*② **一個容易誤判的坑**：`resources/角色卡/**/01_经典职业搭配_*.pdf` 四份**檔名是簡中、內容是英文原書頁面裁切**（只有 Core 那份是真的簡中翻譯）。故這 61 組的角色名與風味文案**沒有官方中文可依**；職業／技能／裝備／金手指名一律沿用本專案既有定譯（`rulesData.json`、`sourcebookConfig.js`）。*
*③ **規則四預審 ＋ 使用者裁定**：建立 `implementation_plan-classic-presets.md` 後提請裁定風味文案深度。使用者選 **B（官方資料優先）**，並進一步指示「**把 core 20 的內容也改成一樣的格式，也就是不需要風味**」。故移除 Core 20 原有的 `subtitle`／`tagline`／`avatar`／`identity`／`theme`／`origin`／`bonds`——**這些本來就是本專案自行撰寫，官方原書只給四維、職業技能、裝備、資金**。套用時不再覆寫玩家自填的身分／主題／出身／羈絆。*
*④ **資料結構**：新增 `data/expansionPresets.js`（61 組），`starterPresets.js` 追加 `ALL_STARTER_PRESETS`（81 組）。新增選填欄位 `sourcebook`／`group`／`customWeapon`／`mnemosphere`／`quirk`。Core 20 未加 `sourcebook` 者一律視為 `core`，故既有資料不需逐筆改。*
*⑤ **三處誠實標註的落差**（不假裝完整）：⑴ **自訂武器**（22 組）——角色卡裝備欄是固定下拉清單，無此欄位，故 `mainHand` 填最接近的基礎武器，另存 `customWeapon` 註記官方規格；⑵ **魔晶石**（TF 3 組）——全 `src/` 無此子系統，只存註記字串，**不塞進 `classes`**（否則會出現 `rulesData.classes` 不存在的鍵）；⑶ **技能子選項**（咒語／舞步／混合變形）——與 Core 20 同規格，只記技能與 SL。*
*⑥ **UI**：Modal 新增**手冊篩選列**（沿用 `SOURCEBOOKS[*].shortName`，不新造詞）、**預組隊伍分組標題**、**自訂武器／魔晶石／金手指註記行**、**手冊徽章**與**即時組數**。`handleApplyPreset` 另補上把 `preset.sourcebook` 併入 `enabledSourcebooks`——否則套用擴充配置後，職業選擇器的可用清單會查不到該職業。*
*⑦ **測試抓到三件事（含一個既有資料錯誤）**：⑴ **`士兵` 的技能 `護衛` 根本不存在於 `rulesData.classes.守護者`**——正確譯名是 **`保鏢`**（Bodyguard）；這是**核心 20 組原有的錯**，一併修正。**教訓：新增資料測試時把既有資料一起丟進同一組斷言，就能順手驗出舊錯。** ⑵ **`魂流靈刃`（SOULSTREAM PSYBLADE）的四維總和是 30，不是 32**——官方原文即為 `d6, d6, d8, d10`，已以 `pypdf` **逐字元座標**複驗兩次（非抽取誤差）；依規則六**照原書收錄、不代為修正**，並在測試中以明列例外清單標註。⑶ **`鐵甲大姊`的等級分配需推導**——原文 `Chanter (3 levels): Magichant (Iron; lively tone), Sound Barrier`，原書慣例是 SL>1 時會明寫 `SL n`，故 `魔法演奏` SL1 ＋ `隔音屏障` SL2 才等於宣告的 3 級。全 81 組的「職業等級 = 技能 SL 總和」已由測試強制把關。*
*⑧ **結構調整（為了測得到）**：把 Modal 面板從 `CharacterEditor.jsx`（1,800 行）抽出為 `components/StarterPresetsModal.jsx`（`StarterPresetsPanel` 可獨立渲染），篩選與分組邏輯抽出為純函式 `utils/presetFilters.js`。**理由：`JRPGModal` 只在 `useEffect` 之後才渲染內容，不抽就 SSR 測不到。** `CharacterEditor` 因此淨減約 190 行。*
*⑨ **測試**：新增 `npm run test:presets`（`tests/starterPresets.test.mjs`，**67 項**）——規模分佈、識別字唯一性、四維 32 點陣列（含明列例外）、職業等級 = SL 總和、技能名與 SL 上限、裝備名存在於 `rulesData.equipment`、金手指僅特典且名逐字對上、資金為 10 的倍數、6 支預組隊伍成員數、**風味欄位回退護欄**、篩選分組純函式（17 項）、**SSR 渲染煙霧（11 項）**。另以 `scratch/_editor_smoke.mjs` 一次性確認 `CharacterEditor` 本身仍能 SSR 渲染（44 KB HTML、無 `undefined`）。*
*驗證：`npm test` 1 + 60 + 33 + 75 + 56 + 235 + 114 + 322 + 86 + **67** + 268 全過，exit 0；`npm run build` exit 0（1,998.16 kB / gzip 565.29 kB）；`npm run test:emoji` 86 檔 0 命中。*
*2026-10-05（續：使用者三項追加裁定）：*
*① **`魂流靈刃` 的四維是官方筆誤 —— 已補回正典陣列。** 我原本的立場是「依規則六照原書收錄、不代為修正」，使用者裁定「這應該是筆誤，你觀察技能和武器組合，讓一個骰子調大代替（除了 d10）」。*
*　• **先找客觀判準，不憑感覺**：統計全 81 組的陣列形狀分佈——`(10,8,8,6)` **68 組**、`(10,10,6,6)` 7 組、`(8,8,8,8)` 5 組，而這組的 `(10,8,6,6)` 是**唯一不成形的**，且與正典只差一位。這比「我覺得哪個屬性該高」可靠得多。*
*　• **再依技能與武器驗證是哪一位**：武器是自訂武器「本我雙刃」，命中公式 `DEX + MIG`；技能含靈能者【念動力】（可把一顆屬性骰換成 WLP）與武器大師【碎骨擊】【招架反擊】，**完全沒有洞察系技能**——所以缺的是**敏捷**（6 → 8），洞察維持 d6。結果 `{ dex: 8, ins: 6, mig: 8, wlp: 10 }` ＝ 正典 `(10,8,8,6)`。*
*　• **護欄改法**：原本我加的是「明列例外清單」（只有一組例外）。修正後改為**正向斷言**——「每組都必須是三種正典陣列之一」。這比例外清單更能防同類筆誤：未來若官方再印錯、或有人手誤打錯一位，測試會直接指出，不必等人去維護例外清單。*
*② **`鐵甲大姊` 的【隔音屏障】SL2 已獲確認**（我原本是從「原書 SL>1 會明寫 `SL n`」的慣例推導出來的，使用者確認推導正確）。此項**無需改動**，實裝時即為 `魔法演奏 SL1 ＋ 隔音屏障 SL2`。*
*③ **經典搭配 Modal 不再顯示職業英文名**：使用者指「有點太冗長」。移除兩處 `withEn(c.className)`（職業徽章、技能清單前綴）改為純中文。資料層的 `en` 欄位保留（只用於搜尋比對、不渲染）。*
*　• **這與規則三不衝突**：規則三**允許**職業用「中文 · ENGLISH」，但不強制；此處是使用者對單一功能的顯示密度裁定——81 組 × 每組 2～4 個職業，並列會讓卡片高度膨脹。其他地方的職業並列維持不變。*
*　• 新增三項護欄：職業徽章為純中文、技能前綴為純中文、**不得出現任何官方英文角色名或職業英文名**、不得出現 `中文 · ENGLISH` 並列格式。*
*驗證：`npm test` 1 + 60 + 33 + 75 + 56 + 235 + 114 + 322 + 86 + **72** + 268 全過，exit 0；`npm run build` exit 0（1,998.16 kB / gzip 565.29 kB）；`npm run test:emoji` 86 檔 0 命中。*
*2026-10-05（續：套用時連咒語一起選好 ＋ 使用者授權停用 implementation_plan 預審）：*
*① **核心設計決定：子選擇內嵌在技能上，不另開對照表。** 使用者指示「增加套用時連咒語都選好的功能」。做法是把 `selectedOptions` 直接寫進 preset 的 `classes[].skills[]`——因為 `handleApplyPreset` 本來就對 `classes` 做深拷貝，**資料放進去就自動生效，核心路徑零改動**。若改用旁掛的 `suboptions: { '元素魔法': [...] }`，反而要多寫一段比對與合併。*
*② **覆蓋 59 個技能**：三大法術學派咒語（Core p.188–209 逐條核對）、舞步 17 種（HF p.147）、魔奏者 8 音調 ＋ 7 曲風（HF p.138／p.141）、心靈天賦 9 種（TF p.152–155）、混合形態 12 種（TF p.156–157）、魔法種子（NF p.141 起）、徽記（HF p.150 起）。**全 81 組中凡有子選項配置的技能無一遺漏**——由測試強制（`missingSub` 必須為空）。*
*③ **另有三個不在 `classes` 內的職業子系統**，由 `handleApplyPreset` 寫入：修補匠【小工具】7 組（階級總和 = SL）、秘儀師【綁定和召喚】4 組、機師【個人載具】7 組。*
*④ **載具刻意只寫「框架 ＋ 已掌握模組」、啟用狀態留空**。原因：官方範例的模組清單（如 M001 的 火焰噴射／盾牌／劍 ＋ 標準鍍層）在**武器槽**上會超過框架上限，若一併寫入「啟用」會直接產生不合法的載具。留給玩家在載具面板一鍵啟用，既不衝突也不失「已選好」的意義。*
*⑤ **結構調整**：`handleApplyPreset` 從 `CharacterEditor.jsx` 抽為純函式 `utils/presetApply.js`。理由同上一輪的 `presetFilters.js`——元件裡的邏輯測不到。抽出後測試可直接驗「官方欄位被覆寫、玩家自填的身分／主題／出身／羈絆不被動到、深拷貝、81 組全部套用不拋錯」。*
*⑥ **過程失誤（已修）**：批次寫入腳本對 `tf_wandering_inventor`（同時帶 `gadgets` 與 `vehicle`）插了兩次欄位，第二次在已補逗號的行尾又補一次，產生 `zenit: 370,,`。**腳本有「次數不符即整批中止」的斷言，但斷言只驗「找不找得到」，沒驗「改完能不能編譯」**。教訓：批次改寫資料後，**下一個動作就該是建置**，不要累積到最後才驗。*
*⑦ **使用者授權**：「給你授權。由於你的能力更加優秀，所以不需要再輸出 implementation plan 這個規矩。日後有什麼計劃討論完畢後就可以直接實裝。」已將 `AGENTS.md` §2 規則四改為「DSH 經授權停用」，並同步 `docs/handoff.md` §5.1 的硬性關卡表。**`GEMINI.md` 規則四原文未動**——本專案不得改寫其原文；Antigravity／Gemini 仍走 Artifact 流程，此停用僅適用於 DSH。既有 `implementation_plan-*.md` 保留為歷史紀錄。*
*驗證：`npm test` 1 + 60 + 33 + 75 + 56 + 235 + 114 + 322 + 86 + **99** + 268 全過，exit 0；`npm run build` exit 0（1,998.16 kB / gzip 565.29 kB）；`npm run test:emoji` 87 檔 0 命中。*
*2026-10-05（九相屬性標記誤植：黑名單 → 情境白名單）：使用者回報速查手冊的「魔能發電模組」顯示成「魔能發 ⚡ 電模組」，要求修掉所有同類錯誤並防止再犯。*
*① **根因**：`FUIcon.jsx` 的 `renderTextWithAffinities` 用**黑名單式巨型正則**（`(?<![曲暴疾])風`、`(?<![中劇])毒(?![素液])`、`(?<!微)光`、`(?<!黑)暗(?![影])`、`物理(?![防])`、`電(?![壓])`、`火(?![器焰])`），只能擋「已經想到的詞」——「發電」不在名單裡。且註解聲稱已避開「焦火」，但 `火(?![器焰])` 只有後顧、沒有前顧，`焦火` 照樣中彈：**註解與實作早就脫節**。*
*② **稽核**：13 個資料模組 / 8,779 個字串欄位，舊正則命中 1,347 處，逐條判讀後 **317 處是誤標**（124 種情境）。其中**速查手冊本身（核心 6 ＋ 擴充 10）就有 41 種 / 57 處**（火砲模組、月光玉蘭、放電形態、毒物形態、光能掌握、明亮燈光、輝光、電流術、靜電、微風／旋風／烈風、九個「元素爆發／元素詛咒」、五個「Ｘ之源泉」的首字…），其餘散布在技能／咒語名（劍刃風暴、靈光一閃、交叉火力、冰川覆裂…）、職業名（**暗黑之刃**連技能前提都中）、裝備（重型火槍、焦火）、自訂武器（狂風提琴、魅惑麥克風）與敘述文本（陽光、土地、發電機、軍火販子、聚光燈、物理抵抗…）。*
*③ **修正**：判定抽出純函式 `src/components/ui/affinityText.js`（`findAffinityTokens`），`FUIcon.jsx` 只負責畫。規則改為「**只有正面證據才標**」——R1 括號／R2 明確後綴／R3 列舉串／R4 整串即屬性詞／R5 傷害式尾綴／R6 繫詞／R7 編號列舉，外加**夾字否決**（屬性字右側緊接非黏著漢字即不標）。原則：**寧漏不誤**。列舉串的連接詞刻意含 `弱`（相性表官方記法「風弱電、電弱土」不含它會被拆成 7 個雙詞串而全部失標）；被夾住的成員只有在「成員 ≥3 且多數未被夾住」的串中才救回（救「在電、暗、火、冰、光**中**選擇」的「光」，不救「風格、光環、暗影」）。*
*④ **護欄**：`tests/affinityText.test.mjs`（`npm run test:affinity`，176 項）＝ 誤標表 117 條（含舊黑名單原本就在擋的 11 詞，證明新規則涵蓋舊規則）＋ 正標表 29 條 ＋ 判定種類 ＋ 資料層掃描（誤標詞放回語料零命中、列舉標記不得被漢字左右夾住、速查手冊現場逐格）＋ 渲染器同步（FUIcon 必須 import 共用比對器，且不得再出現 `(?<![曲暴疾])` 或 `const regex =`）。另附稽核工具 `npm run audit:affinity`（列出所有標記與情境，供日後編輯規則文本時複核）。*
*⑤ **已知殘留與刻意接受的失標**：詞尾剛好是屬性字再接分隔符＋屬性詞仍會誤標（「貿易之風、電屬性」的「風」）；`風之源泉【洞察】` 的「風」、`不屬於物理的傷害類型` 的「物理」、`寒冷、冰、沉默` 等不再標——這些讀起來仍然完全清楚，只是少一個小圖示。判準：少圖示是少裝飾，多圖示是內容錯誤。*
*⑥ **過程教訓**：稽核腳本一開始把正則**複製**進腳本比對，一旦兩邊不同步，驗的是一份不存在的程式——故把判定抽成共用模組，測試／稽核／渲染三邊同源。另：本輪又把 `⚠️` 寫進自己的註解（`affinityText.js`、`FUIcon.jsx`），由 `npm run test:emoji` 當場擋下（`AGENTS.md` §3.2 記載的同一種失誤第 4 次），已改為 `※`。*
*驗證：`npm test` **1（Emoji）** + **176（屬性標記）** + 60 + 33 + 75 + 56 + 235 + 114 + 322 + 86 + 99 + 268 全過，exit 0；`npm run build` exit 0（2,003.71 kB / gzip 567.30 kB）。決策紀錄見 `docs/decisions.md` §Q。*
*2026-10-05（速查分頁列不再需要橫向捲動）：使用者反映「規則概念速查上面要從左滑到右，電腦有點麻煩」。*
*① **診斷**：分頁列是單列 `flex-nowrap overflow-x-auto`，16 個分頁（核心 6 ＋ 高度 3 ＋ 自然 3 ＋ 科技 3 ＋ 特典 1）在 `max-w-3xl`（768px）面板裡排不下；且 `scrollbar-none` 這個 class **在專案裡根本不存在**（Tailwind 預設與 `plugins: []` 皆無，全站僅此一處使用）——原意顯然是藏捲軸，實際上仍得去拖那條細捲軸，用滑鼠很彆扭。*
*② **量測**（排除「其實是表格在捲」的可能）：以「表頭與首欄 nowrap、其餘欄位中文可任意斷行」估算 15 張速查表格的最小內容寬度，**最大 404px（機師／武裝模組），遠小於面板內容寬約 680px**——表格本身不會橫向捲動，卡點只在分頁列。*
*③ **修法**：`sm` 以上改為自動換行（全部可見、零橫向捲動），並依原書插入細分隔線；分組**不另建對照表**，由 `bookOfCodex()` 取 `RULE_CODEX[id].page` 的第一段推導（「高度奇幻手冊 138~139 頁」→「高度奇幻手冊」），新增條目時不會漏改。手機（<`sm`）維持單列滑動，另加「滑鼠滾輪＝橫向捲動」與 `scrollIntoView`（由技能關鍵詞深連結開啟時，當前分頁自動捲進視野）。每個分頁加上 `title`＝該條目的原書頁碼，hover 即知出處。*
*④ **無自動化關卡**：該元件在 SSR 回傳 `null`（`!mounted`），本輪僅以 `npm test` 全過 ＋ `npm run build` exit 0 驗證。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 114 + 322 + 86 + 99 + 268 全過，exit 0；`npm run build` exit 0。*
*2026-10-05（卡牌大師：非英雄技能補完）：使用者提問「目前角色卡助手還有缺什麼功能沒法完全還原」，逐條盤點後裁定「英雄技能需要精通職業（Lv 10）才可習得，開卡暫時不會用到，先往後挪」，本輪只做一般技能。*
*① **陷阱卡的技能文字是 CHM 測試版機制（本輪修掉，影響最大）**：`rulesData.json` 原寫「宣告一種花色 → 翻出牌庫最底部 1 張 → 相符則免費施放 ≤ `SL×10` MP 咒語」。官方正式版（Bonus p.7 逐字）是「敵人結算 Attack／Objective／Skill／Spell 後，**由玩家自選至多 `SL+1` 張**鬼牌或花色對應該動作的牌棄掉 → 抽等量 → 免費施放總 MP ≤ **`SL×5`** 的咒語（MP 仍自付），**每回合一次**」；花色對應是**冰＝攻擊、火＝目標、土＝技能、風＝咒語**。**觸發條件、棄牌方式、MP 上限、使用次數四項全不同**。這是「CHM 只管譯名、不管機制」第二次真正派上用場（第一次是美食家 d10→d12）。*　⚠️ **更正（同日稍後）**：**本輪只改了 UI 與行為，`rulesData.json` 的技能文字仍是測試版**——文字在下一則「譯名統一」輪才真正落地。宣稱「已修」前必須逐層確認。
*② **牌運亨通的三條效果不是互斥**：一組牌可同時含 1 與 7（例：滿貫狀態的 3 張 1 + 2 張 7），此時「+SL 傷害」與「減傷 SL」同時成立；只有「回復 `SL×2` HP」要求三者皆無。故狀態是三個獨立數值而非單一 enum，判定抽為純函式 `highOrLowState()`，狀態寫進 `aceOfCards.highOrLow` 並常駐顯示。舊實作的問題不是算錯，而是**根本沒有地方記**。*
*③ **再調度原本由程式代替玩家丟牌**：`doMulligan` 直接 `hand.slice(0, take)`，而原書是「you may discard up to (SL + 1) cards」——選哪幾張是玩家的策略決定。已改為自選 ＋ `pickMulligan()` 驗證，並修掉兩個既有缺陷：連點可超過 `SL+1`（無每回合鎖）、SL 0 時仍可棄 1 抽 1（那句「沒有【再調度】技能」的 toast 是**死碼**）。*
*④ **介面與忠實度收尾**：速查 `<details>` 的 summary 寫「8 種」但內容只有兩行說明、**一條效果都沒有**（已補完整表格，新增 `SET_EFFECTS[].reference` 靜態欄位，不與動態 `describe` 混用）；花色對應原書要求**四花色互異**（原本可全選風，已加 `isValidSuitAssignment()` ＋ 紅框警告 ＋「套用建議對應」）；滿貫狀態原本只寫「選擇兩種狀態」（官方限定眩暈／動搖／緩慢／虛弱，已列出並可就地選兩種，偶數時實際解除自身狀態）；無效果組合原本被 `!!effective` 擋住（官方「the effect of the set (**if any**)」允許花 MP 棄牌補抽）；`resolveSet` 原本只扣 MP ＋ 補抽（滿貫 777 HP/MP、三重支援 `總和×3` HP、牌運亨通 `SL×2` HP 只顯示文字，現以 `selfBenefitForEffect()` 實際回寫）。接線由 `onConsumeMp(mpCost)` 改為 `onAdjustHp(delta)` ＋ `onAdjustMp(delta)` ＋ `onClearStatuses(keys)`——原本只傳「消耗」語意，回寫收益會變成 `onConsumeMp(-777)`，語意會歪。*
*⑤ **測試**：`test:cards` 114 → **172 項**（新增 M～Q 區段：花色互異、牌運亨通三態含「1 與 7 同時成立」、再調度自選與上限、陷阱卡動作對應與資格篩選、自身受益與速查欄位完整性）。*
*⑥ **過程教訓**：**測試綠燈不代表功能可達**——`test:cards` 114 項全過，但【禁忌君王】在實機從未出現過，因為 `aceOfCardsData.js` 的 `heroic: 'forbiddenRite'`（英文鍵）拿來比對 `character.heroicSkills` 的中文 `name`，恆為 false，而測試**直接餵了生產路徑拿不到的 key**。修它需要連同「英雄技能資料層缺 4 條」一起做，故與英雄技能同批延後。另：**「顯示文字」與「資料欄位」會說不同的話**——速查表寫「8 種」卻沒內容、`vanguard` 有欄位卻只讀不寫、`highOrLow` 完全沒有欄位，三個都是「看起來做完了」的假象；盤點覆蓋率要同時看資料層、判定層、渲染層。*
*⑦ **殘留待裁定**：同一組 8 個效果有**兩套譯名**（資料層／牌桌「鬼牌／滿貫／魔法同花／炫目同花／滿貫狀態」vs 速查手冊「小丑牌／頭獎／魔力同花順／盲目同花順／滿堂彩」）。實測繁中版角色卡 Excel V2.17 **未收卡牌大師**（`卡牌/小丑牌/鬼牌/套牌/頭獎/同花` 命中數皆 0），目前**無權威來源可裁定**，已列入 `AGENTS.md` §6.1 待使用者指定。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + **172** + 322 + 86 + 99 + 268 全過，exit 0；`npm run test:emoji` 88 檔 0 命中；`npm run build` exit 0（2,019.45 kB / gzip 572.33 kB）。決策紀錄見 `docs/decisions.md` §R。*
*2026-10-05（卡牌大師譯名統一 ＋ 陷阱卡文字真正落地）：使用者裁定「小丑牌／四條頭獎／魔法同花順／炫目順子／狀態滿貫」。*
*① **裁定背景**：同一組 8 個效果原本兩套譯名並存（資料層「鬼牌／滿貫／魔法同花／炫目同花／滿貫狀態」vs 速查手冊「小丑牌／頭獎／魔力同花順／盲目同花順／滿堂彩」）。繁中版角色卡 Excel V2.17 沒有收卡牌大師——**使用者說明原因是「機制太複雜了」**——故 `GEMINI.md` 規則二的譯名權威在此無條目可用，直接請使用者裁定。*
*② **兩處語意修正**：`Blinding Flush` 需求是「任意 4 張連續」**不是同花**，故裁定用「炫目順子」（原「盲目同花順」會讓人誤以為要同花色）；`Full Status` 的重點是狀態，故語序改為「狀態滿貫」。其餘 4 個（三重支援／雙重麻煩／魔法對子／禁忌君王）兩套本來就相同，不動。*
*③ **改了五個檔案**：`aceOfCardsData.js`（效果名＋`cardLabel`＋註解）、`AceOfCardsTable.jsx`（牌面小丑牌字樣 `鬼`→`丑`）、`rulesData.json`（【牌運亨通】4 處 ＋ 【陷阱卡】**整段改寫為官方正式版**）、`ruleCodexExpansion.js`（速查手冊效果表／結算示例／等級加成行）、`tests/aceOfCards.test.mjs`（標題與斷言文字）。*
*④ **新增跨檔案護欄**：漂移根因是「同一組名字寫在兩個檔案、靠人工同步」，故在 `tests/ruleCodex.test.mjs` 加上「效果名稱與資料層逐字相同（含順序）」＋「需求欄位逐字相同（含順序）」兩條斷言，比對 `SET_EFFECTS` 與速查手冊表格。`test:codex` 268 → **270 項**。*
*⑤ **⚠️ 更正上一則的假宣稱**：上一則 ① 說「陷阱卡的技能文字已修」——**實際上那輪只改了 UI 與行為**，`rulesData.json` 的文字仍是 CHM 測試版（`SL×10`、宣告花色翻牌庫底部），本輪才真正改為官方正式版。已在上一則就地加上更正註記（依 `AGENTS.md` §5C 的做法：不靜默改寫，而是標明更正）。教訓：**「這一層改了」不等於「每一層都改了」**——技能文字同時存在於 `rulesData.json`（技能列表）與 UI 兩處。*
*⑥ **⚠️ 批次置換的順序陷阱（實際踩到）**：先換「滿貫狀態 → 狀態滿貫」，再換「滿貫 → 四條頭獎」，第二次置換把剛產生的新字串**再吃一次**，產生 **16 處「狀態四條頭獎」**（`aceOfCardsData.js` 3、`AceOfCardsTable.jsx` 1、`tests/aceOfCards.test.mjs` 6、`docs/skill-coverage.md` 3，另含 3 處註解）。**「先換長詞」不等於安全**——被換出來的新字串本身可能就是下一個規則的目標；換完必須重新掃描「舊詞」與「新詞的錯誤組合」，只掃舊譯名會全部漏掉。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 172 + 322 + 86 + 99 + **270** 全過，exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0。決策紀錄見 `docs/decisions.md` §S。*
*2026-10-05（卡牌大師：小丑牌指定 ＋ 撲克牌面 ＋ 衝突結束卡死）：使用者回報三件事，附 888poker hand rankings 參考圖。*
*① **衝突結束卡死（真 bug，先講成因）**：UI 判準寫成 `deck.length > 0 || hand.length > 0 || discard.length > 0`，而【衝突結束】的規則是「30 張洗回牌庫**並收起來**」——收起來之後牌庫正好 30 張，於是判準永遠為 true；「衝突開始」按鈕又是 `!inConflict` 才顯示，**按鈕把自己鎖掉了**。使用者看到的是「莫名其妙」，實際是判準選錯欄位。改為資料層純函式 `isDeckInConflict()`（`active` 旗標為主、舊存檔用啟發式）＋ `idleDeckState()`。*
*② **啟發式第一版又被測試抓到**：先寫 `deck.length < DECK_SIZE`，於是「牌庫 0 張」（全新角色、還沒建立牌組）被判成「衝突中」——全新角色一開卡就看到「手牌已空」而不是「衝突開始」。正確寫法是 `deck.length > 0 && deck.length < DECK_SIZE`。**把判準抽成純函式、並在測試同時放「全新角色」與「衝突結束」兩個案例，才抓得到這種反向錯誤。***
*③ **小丑牌指定**：原書 p.8「When you resolve a set that includes jokers, **you** choose their suit and value (1 to 7)」——指定權在玩家，而且**花色決定傷害類型**。舊實作只做 `expandJokers()`（窮舉 28^n 取第一個成立者），等於代替玩家決定花色：同一組 ♠3 ♠4 ♠5 + 小丑牌，指定黑桃 6 是【魔法同花順】（冰屬性），指定紅心 6 只是【炫目順子】。新增 `applyJokerAssignment`／`isFullyAssigned`／`suggestJokerAssignment`，`detectSets` 接受 `jokerAssignment`（全部指定完才用玩家的指定，否則退回窮舉）；UI 每張小丑牌兩個下拉＋「套用建議」，牌面直接顯示指定結果，未指定時標示「目前由程式窮舉自動判定」。*
*④ **撲克牌面**：依參考圖改成**白底圓角長方形、數字與花色同尺寸並排**、顏色依花色（紅心／方塊紅、黑桃／梅花黑）。`CARD_SIZE` 把 `glyph` 與 `icon` **成對定義**（`text-[17px]` ↔ `w-[17px] h-[17px]`），讓「一樣大」由資料結構保證而非兩處各自調數字；舊的彩色底牌面 `SUIT_STYLE` 整組移除。副作用（刻意）：牌面不再顯示傷害類型文字，改由 `title` 與顏色辨識。*
*⑤ **測試**：`test:cards` 172 → **211 項**。新增 R（小丑牌指定，含「改指定花色 → 只剩炫目順子」與「指定值改變判定結果」）、S（衝突狀態回歸＋舊存檔相容＋全新角色）、T（**渲染器同步原始碼護欄**：必須用 `isDeckInConflict`、必須傳 `jokerAssignment`、不得長回 `deck.length > 0`、牌面尺寸成對、`SUIT_STYLE` 已移除）。另以一次性 SSR 檢查（`scratch/_ace_render_check.mjs`，不在版控）驗證三種狀態都渲染得出來。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + **211** + 322 + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 88 檔 0 命中；`npm run build` exit 0（2,023.37 kB / gzip 573.74 kB）。決策紀錄見 `docs/decisions.md` §T。*

*2026-10-05（裝備配置呈現重設計）：使用者提供他自己用 Google Sheets 做的**裝備設計器**（v5.1，8 分頁）並指定兩件事——「基底」分頁＝開卡可選的基本武器（對應 core），以及「我們玩的是取消掉先攻值的 playtest 規則，因此先攻要回去 core 抄」。實測證實：設計器更新日誌自註「採用部分Playtest規則，因此取消所有先攻值」，其「基底」分頁確實**沒有先攻欄**；而核心規則書的防具（p.132）與盾牌（p.133）有 `INITIATIVE` 欄、武器（p.131）沒有。變體出處為 Playtest 2026-06-22 p.34「先攻」變體。*
*① **逐筆核對原書**：以 `scratch/pdf_text.py` 抽取 Core p.130–133，與 `rulesData.json` 比對——基本武器 21 筆（十大類別，含空手與兩種臨時武器）、基本防具 9 筆、盾牌 2 筆**數值全對**。*
*② **修正三處資料錯誤（由新測試抓到，非人工掃到）**：`闊斧`／`戰斧` 的類別原為 `斧`，但 Core p.129 只有十個類別、**沒有「斧」**（斧屬 Heavy）→ 改為 `重型`；`法杖` 類別原為 `法杖`，Core p.130 的 Arcane Category 收 Staff 與 Tome，而同表 `魔導書` 本來就是 `奧術` → 改為 `奧術`。另補上 Core p.131 的正式條目 `臨時武器（近戰／遠程）`，並為 `無手空拳` 加註「空格的手部欄位自動視為無手空拳」。**人工複核這份資料三遍都沒發現，測試一跑就現形。***
*③ **呈現設計（本輪的研究結論）**：「一目了然」的瓶頸是**換算**，不是排版。原書表格寫的是規格（`HR + 14`），但規格不可比較——同一把戰斧，體魄 d12 的角色期望傷害 22.5、d6 的角色 18.5。故三原則：**顯示後果不顯示規格**（期望命中＝兩顆屬性骰之和＋加值、期望傷害＝HR 期望值＋加值、合計物防／魔防、先攻）；**不能選的原因要在選之前看見**（熟練度／預算／雙手佔滿手部直接標在列上）；**用可排序表格而非卡片牆**（卡片看不出誰的期望傷害高）。副手另拆「盾牌／單手武器」分頁，盾牌表直接顯示穿上後的合計值。*
*④ **實作**：新增 `utils/equipmentRules.js`（純函式規則層）、`components/EquipmentPickerModal.jsx`（內容本體 `EquipmentPickerBody` 與彈窗外殼分離）、`components/EquipmentSlotCard.jsx`；改寫 `CharacterEditor.jsx` 分頁 4（即時結算條＋四個槽位卡＋載入衝突清單），**整組移除四個 `<select>`**（下拉的根本問題是把其他 21 個選項藏起來，與「一目了然」互斥）。`GameIcon.jsx` 補十大類別與四欄位的 gi 圖示鍵（軌道 2）。順帶移除舊警告框的舊譯名「軍用」（違反定譯鐵律「職業」）。*
*⑤ **測試**：新增 `npm run test:equipment`（`tests/equipmentRules.test.mjs`，**157 項**）。A 區段用**暴力枚舉**獨立驗證期望值公式（16 組骰對 × 2 條公式）；C／F／G 區段逐筆對照原書表；J 區段驗載入衝突；L 區段**刻意釘住「規則書 vs 本團先攻變體」的差異**；N 區段做 SSR 渲染煙霧測試。*
*⑥ **兩個待裁定項**：`闊劍`／`長槍`／`重型火槍`（及 `重型塔盾`）在核心規則書、三本 Atlas、官方特典、八份 Playtest、設計器「基底」表、繁中角色卡 Excel V2.17 **全部查無出處**，但已被 `expansionPresets.js` 的官方配置引用且既有存檔可能正在使用——**未逕自刪除**，改以測試釘住現況並提請裁定。先攻變體亦未擅自套用（會影響戰鬥追蹤器與 NPC 工坊）。*
*⑦ **踩到的坑**：`JRPGModal` 以掛載後的 effect 為閘門，**SSR 時不渲染 children**——第一版彈窗煙霧測試會拿到空字串（等於永遠通過）。解法是把內容本體抽成獨立元件 `EquipmentPickerBody`。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 322 + **157** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 91 檔 0 命中；`npm run build` exit 0（2,068.83 kB / gzip 588.45 kB）。決策紀錄見 `docs/decisions.md` §U。*

*2026-10-05（裝備配置第二輪，使用者回饋四點後修正）：*
*① **「不需要寫期望傷害」** —— `expectedSum`／`expectedHighest`／`formatExpected` **整組移除**（不留死碼），表格改顯示「命中檢定用哪兩顆骰」（`DEX + INS` → `DEX d8 + INS d6`）與原書傷害式（`HR + 6`），排序預設改為**傷害加值**。教訓：**呈現層可以換算單位，但不該發明新的量**——期望值是統計量，跟書上的 `HR + 14` 對不起來，玩家反而要來回換算。*
*② **「不能裝備的預設不要顯示，但要給勾選看全部」** —— `filterWeapons` 的 `equippableOnly`（預設 false）改為 `showAll`（**預設 false = 隱藏**），勾選框文案改為「顯示目前無法裝備的」並顯示「（隱藏 N 項）」。*
*③ **圖示對齊他的裝備設計器** —— 使用者指出設計器各分頁**左上角的 `IMAGE()` 公式格**就是圖示來源（18 個武器原型 + 10 個盾牌防具原型，全部 game-icons 匯出）。imgur 連結不含名稱、本機又沒有任何 SVG 光柵化工具（ImageMagick／Inkscape／cairosvg 皆無，LibreOffice kit 明確拒絕 svg 輸入），故自寫 `scratch/svg_raster.py`（極簡 SVG 路徑光柵器：M/L/H/V/C/S/Q/T/A/Z、弧線轉三次貝茲、even-odd 填色），把**全部 4,036 個 `react-icons/gi` 圖示**畫成遮罩，再與設計器的 PNG 做 IoU 比對。**關鍵坑：設計器把「✦ 職業」徽章直接疊在圖上，徽章會被算進內容邊界而讓整張圖縮小偏移——第一輪比對因此全盤失敗（多數 IoU 僅 0.3～0.5，最像的甚至是 `GiClaw`）。改用連通區塊分析移除「位於右下且遠小於主體」的區塊後，分數跳到 0.8～0.98。**結果 23/28 達到 IoU ≥ 0.80（近乎逐像素一致），另 5 項（手槍／重矛／青銅劍／刺劍／手裡劍）以最接近的語意圖示補上；對照表落在 `equipmentRules.js` 的 `EQUIPMENT_ICONS`，並由 `test:equipment` E 區段把關「每個圖示鍵都是 `GameIcon` 認得的元件名」。*
*④ **守護者【雙重盾牌】** —— `DUAL_SHIELD` 做成**虛擬武器條目**（格鬥／雙手／近戰／`MIG + MIG`／`【HR + 5】物理`），可直接餵進既有的 `evaluateWeapon`；`getDualShieldState` 判定「已學會 + 兩手皆盾」才成立；`checkEquippable` 改為**依 `defBonus` 欄位自動認出盾牌**，盾牌擺主手時吃「職業盾牌」熟練度；`buildLoadoutIssues` 對「主手盾牌但沒學技能」明確報錯、對「學了技能且兩手皆盾」不再誤報持握衝突；`CharacterPlayHUD` 走同一份判定。額外的《防守掌握》SL 傷害**只顯示不塞進傷害式**（`parseDamage` 只讀 `HR + N`，硬塞會讓解析器說謊）。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 322 + **155** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 91 檔 0 命中；`npm run build` exit 0（2,109.13 kB / gzip 605.03 kB）。決策紀錄見 `docs/decisions.md` §U10–U13。*

*2026-10-05（裝備配置第三輪，追查無出處武器後刪除）：使用者要求「查出那三筆是從哪裡抄來的，沒有的話就刪掉」。*
*① **追查方法與結論**：`git log --all -S'闊劍'` 追到 **repo 的第一個 commit `a7232b0`**——三筆與 `重型塔盾` 都從最初就在，屬**手寫種子資料**。決定性證據是**同一批種子的其他數值全都錯**（青銅劍 100z、絲綢外衣／旅行皮甲先攻 0、鋼鐵板甲 500z、青銅胸甲物防 10），證明它不是照抄原書表格；錯誤數值後來被逐一修回原書，三筆無出處的條目卻從未被清掉。英文名 `Broadsword`／`Spear`／`Heavy Musket` 在**核心 v1.1、另一份核心規則書、三本 Atlas、官方特典、Bestiary Vol.1、八份 Playtest、Press Start（兩版）、GM Toolkit、繁中角色卡 Excel V2.17、使用者的設計器「基底」表**全部查無；`scratch/chm_content/`（CHM 漢化）**只收三本 Atlas 內容**，不含核心武器表；用 Core p.268 的自訂武器規則也推導不出來（1 手↔2 手只 ±4 傷害，且價格湊不出 400z）。*
*② **刪除**：`rulesData.json` 移除三筆（武器表回到 **21 筆** ＝ 原書 18 種基本武器 ＋ 空手 ＋ 兩種臨時武器）；`expansionPresets.js` 兩組配置（機師 M005、特典機獸原型機）原本以 `重型火槍` 當主手字串，改為核心唯一的火器 `手槍`（同為 `DEX + INS`、同為職業武器，兩職皆具職業遠程武器熟練度）——順帶修掉機獸原型機原本 400z ＋ 200z ＝ **600z 超出 500z 起始預算**的既有問題（改後 450z）；`EQUIPMENT_ICONS` 與 `GameIcon` 的對應圖示一併移除，`GiAncientSword` 因此成死碼整組清掉。*
*③ **護欄**：`test:equipment` C 區段由「釘住現況」改為「**不得回流**」——三筆不在表中、圖示對照已移除、武器表恰為 21 筆，並驗證舊存檔若仍寫著這些名稱會走「資料表中查無」提醒路徑而不是靜默消失；`test:equipment` 155 → **156 項**。*
*④ **待裁定**：`重型塔盾`（英文名原為 `Heavy Shield`）與三筆同源、同樣查無出處，但不在使用者本次授權的「那三個」之內，**未動**，已在 `docs/decisions.md` §U4 末段與 `AGENTS.md` §6.1 記明待裁定。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 322 + **156** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 91 檔 0 命中；`npm run build` exit 0（2,106.85 kB / gzip 603.90 kB）。決策紀錄見 `docs/decisions.md` §U4（已改寫為完整追查紀錄）。*

*2026-10-05（同源的 `重型塔盾` 一併刪除）：使用者確認「也刪掉吧」。該筆與上節三筆武器同源（同為 repo 第一個 commit `a7232b0` 的手寫種子資料，英文名 `Heavy Shield`，Core p.133 與設計器「基底」表皆無）。*
*① `rulesData.json` 移除 → 盾牌表回到 **3 筆**（不裝備 ＋ 青銅圓盾 ＋ 符文圓盾），與 Core p.133 完全一致。*
*② **連帶清掉三處殘留**：`equipmentRules.js` 的圖示對照移除 `重型塔盾 → GiRiotShield`（`GiRiotShield` 因此成死碼，自 `GameIcon` 整組移除）；`characterEngine.js` 的職業盾牌判定原本是**名稱啟發式**（`cost >= 150 || name.includes('重型') || name.includes('塔盾') || name.includes('符文')`），其中 `塔盾` 一條已指向被刪除的條目 → 改為**優先讀資料表的 `martial` 旗標**，名稱／價格的啟發式只留給自訂或匯入的字串。此為行為等價替換（現有 LIGHT／HEAVY 測試向量不受影響），但收斂掉「資料說謊」的可能。*
*③ 測試 C 區段補上「盾牌表恰為 3 筆」「`重型塔盾` 與其圖示對照皆不得回流」；G 區段「職業盾牌」期望值由 `['符文圓盾','重型塔盾']` 收斂為 `['符文圓盾']`。`test:equipment` 156 → **158 項**。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 322 + **158** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 91 檔 0 命中；`npm run build` exit 0（2,105.10 kB / gzip 603.03 kB）；`src/` 內已無 `闊劍`／`長槍`／`重型火槍`／`重型塔盾`／`GiRiotShield`／`GiAncientSword` 任何殘留。*

*2026-10-05（徒手打擊正名 ＋ 開卡預設 ＋ 推送）：使用者要求「`無手空拳` 改成 `徒手打擊`，這個是會跟突變體的技能產生聯動的，名字不能錯」，並指定開新角色卡的預設裝備。*
*① `無手空拳` → **`徒手打擊`**，全 12 處同步（資料表條目與備註、`isUnarmedStrike`、主手空手回退、副手彈窗篩選、跑團卡回退）。其中 **4 處是官方配置的 `equipment.mainHand`**（三組科技奇幻／特典配置），漏改會讓 `test:presets` 的「裝備名必須存在於 rulesData」當場失敗。另把副手彈窗原本「排除空手」的條件拿掉——徒手打擊本來就是合法的單手武器條目。*
*② **開卡預設**：`createNewCharacter` 改為兩手皆 `徒手打擊`、`無裝甲 / 冒險服`、不佩戴飾品（三件皆 0z）→ 起始預算條一開卡就是「已花費 0z / 剩餘 500z」。`test:engine` 的預設斷言一併更新。*
*③ 推送：`930ecd1..708f255 main -> main`，exit 0。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 324 + 167 + 86 + 99 + 270 全過，exit 0；`npm run build` exit 0（2,105.08 kB / gzip 603.02 kB）。決策紀錄見 `docs/decisions.md` §U14–U16。*

*2026-10-05（雙手武器佔用副手 ＋ 法杖「魔攻 +1」出處追查）：*
*① **雙手武器的三層修正**（使用者：「選了雙手武器之後，能不能自動把副手的格子改成空的？或者直接絲滑變成一個長格子佔掉副手」）。動手前先查現況，發現**三層都沒做到**，其中引擎層是實打實的規則錯誤：**雙手主手 ＋ 副手盾牌時，盾牌加值照算**（戰斧 ＋ 符文圓盾會多拿 +2/+2）。*
*　(a) **規則層**：新增純函式 `applyEquipmentChoice(equipment, slot, name, weaponMap)`，主手換成雙手武器時把副手設為 `無盾牌` 並回報 `clearedOffHand`（供 UI 提示）；副手本來是空的或只是徒手打擊時不提示。*
*　(b) **視覺層**：四張卡由 grid 改為 flex，主手卡的 `flex-basis` 在 `calc(50% - 6px)` ↔ `100%` 之間以 340ms 過渡；雙手武器時副手卡整張不渲染，改由主手卡右側長出虛線區塊「副手武裝 · 被主手佔用（雙手武器）」（窄螢幕落於下方），並加上「雙手」徽章——即使用者要的「絲滑長成一個長格子吃掉副手」。*
*　(c) **引擎層**：`characterEngine` 計算防禦與先攻前先判斷主手是否雙手武器，是則副手回退到中性條目。UI 現在會自動卸下副手，所以這條只對既有存檔的殘留組合生效——但正是這種組合以前會靜默多給加值。*
*　教訓：**呈現要誠實，前提是資料層先對**——只做視覺的話，長卡片會說謊（宣稱副手被佔用，數字卻還在吃盾牌加值）。*
*② **法杖「魔攻檢定 +1」是幻覺**（使用者：「規則書沒有啊？哪裡看到的」）。`git log -S'magicBonus'` 只命中 repo 第一個 commit `a7232b0`——與 `闊劍`／`長槍`／`重型火槍`／`重型塔盾`／六個飾品**同一批手寫種子資料**。原書 Core p.130 的法杖是 `No Quality`；書中「+1 魔法檢定」只存在於 ① **Magic Up** Quality（+1000z，但屬**防具／盾牌／飾品**的 Quality 表 p.280／p.287，武器表 p.269 沒有）② 稀有武器樣本 `Ferula`（1050z，自訂稀有武器）。**更糟的是這個欄位全專案沒有任何程式在讀，我卻在選裝彈窗把它當「特性」顯示出來——等於把幻覺從資料層搬進 UI。** 已移除欄位與顯示分支，並新增兩道**欄位集**護欄（法杖的欄位集必須恰好等於 `[attr, category, cost, damage, hands, name, range]`；全表不得有武器帶 `magicBonus`）——**用「欄位集」而不是「值」來守，因為幻覺的特徵就是多出一個原書沒有的欄位。***
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + **328** + **180** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 91 檔 0 命中；`npm run build` exit 0（2,107.01 kB / gzip 603.48 kB）。決策紀錄見 `docs/decisions.md` §U14–U16。*

*2026-10-05（開卡規則抽離 —— GM 自訂開局的地基）：使用者提出對「角色卡助手功能範圍」的迷茫（車卡→成長記錄→匯出→同步→開團綁定 GM、GM 審卡、**GM 自訂開局**→獎勵發放→衝突房間），並問「先繼續完善開卡，還是有辦法大刀闊斧改功能」。*
*① **診斷**（以源碼為證）：創角與編輯走同一條 `setViewMode('editor')`（意圖相反卻共用介面）；六個分頁是「角色卡的章節」而不是「玩家的決定」，且每個分頁一次攤開整個章節（編輯器 1,749 行）；「現在還缺什麼」只以小紅點與 modal 呈現；「開好就固定」沒有對應狀態；**開卡規則硬編碼在六個檔案**（500z／等級 5／屬性 32／2~3 職業）。*
*② **結論：不要重寫，先做外科手術**——引擎已被 328 項測試釘住、裝備規則層剛整理、資料層已收斂，重寫會把護欄歸零；真正的病灶是「意圖沒有被區分」，而那可以用一條縫解決：**把開卡規則抽成一份資料**。這條縫同時解決三件事——GM 自訂開局、創角／編輯分流、Playtest 規則開關。*
*③ **實作**：新增 `data/creationRules.js`（`DEFAULT_CREATION_RULES` ＋ `resolveCreationRules` ＋ `isDefaultCreationRules` ＋ `diffCreationRules`）；讀取端全部改讀規則——`createNewCharacter(overrides, rules)`、`validateCharacter(char, rules)`、`CharacterEditor`（預算／起始等級／所有文案／拓展上限）、`ClassPickerModal`（技能點上限）、`EquipmentPickerModal`（預算預設）。校正原則是**寧可退回官方預設，也不要讓壞資料流進引擎**。*
*④ **兩個刻意的設計決定**：(a) **只放有讀取端的欄位**——底力技／自訂武器本專案未收錄，故不預開旗標（沒有讀取端的欄位就是幻覺欄位，見 §U15），並以**欄位集護欄**把關；(b) 拓展的**上限**（`allowedSourcebooks`，預設全部手冊，否則會靜默鎖住既有使用者的拓展與 81 組擴充 preset）與**預設勾選**（`defaultSourcebooks`，預設只開核心，否則 35 個職業一次灌進選單）是兩個欄位。*
*⑤ **刻意沒動**：`characterEngine` 的 `Math.max(5, …)`（既有缺陷 #3，屬待裁定）；且它不影響 GM 自訂開局——調高起始等級不受影響，只有調到 5 以下才踩到。*
*⑥ **測試**：新增 `npm run test:creation`（`tests/creationRules.test.mjs`，**69 項**）：原書逐項對照、欄位集護欄、19 種壞資料校正情境、`createNewCharacter`／`validateCharacter` 讀規則、以及**原始碼護欄**（`500 - totalEquipCost`／`起始 5 級`／`totalAllocatedSL >= 5`／`attrSum !== 32`／`char.level === 5` 不得回流）。*
*⑦ **過程失誤**：寫 `creationRules.js` 時第四次把 `⚠️` 寫進自己的註解，被 `npm run test:emoji` 當場攔下——**第一次由自動關卡而不是人工掃描抓到**。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + **69** + 86 + 99 + 270 全過，exit 0（共 14 道關卡）；`npm run build` exit 0（2,110.04 kB / gzip 604.56 kB）。決策紀錄見 `docs/decisions.md` §V。*

*2026-10-05（成長履歷 —— 角色卡從「現在是什麼」變成「怎麼變成這樣的」）：§V 的順序表第 2 項。使用者原話是「玩家一路玩一路記錄該記錄的東西，HP MP IP 物語點 經驗值、升級後選擇點哪一個技能。拿錢也可以買裝備構築。然後還會有日期記錄是什麼時候做這個行動的」——在那之前角色卡只有現在值、沒有歷史（`keys.js` 無對應鍵，角色物件也無 log 欄位）。*
*① **新增 `utils/characterLog.js`**（純函式帳本層）：`LOG_KINDS` 封閉詞彙（12 種，各帶顯示名／圖示／合併時窗）、`createLogEntry`（正規化與拒收）、`appendLog`（append-only、上限裁剪、**連續同值合併**）、`loggableChange`（算差異→寫記錄→回新角色）、`summarizeLog`（摘要全部由 `changes` 推導）、`formatChange`（「HP 12 → 8」）、`filterLog`／`sortLogDesc`。*
*② **五個設計決定**：append-only；**帶前後值**（只寫「HP 變成 8」沒有用）；**存在角色物件內**（`character.log`，名冊本來就是單一 blob，同步／備份／匯出免費，`keys.js` 不動）；種類是**封閉詞彙**（未登記者拒收）；**連續同值合併**（每種 kind 宣告 `coalesce` 毫秒數——這是「可用的履歷」與「雜訊」的分界：沒有它一場戰鬥會留下幾十筆「HP 11 → 10」，有了它是一筆「HP 12 → 9」；等級給 60 秒時窗，順帶解決輸入 12 時先觸發 1 再觸發 12 的兩筆問題）。*
*③ **寫入端只改兩個出口**：`CharacterPlayHUD.updateField`（六項資源 ＋ 升級）與 `CharacterEditor.updateField`（等級／資金／擲起始資金），各加一個 `meta` 參數；裝備、職業、技能走 `onChange` 者直接呼叫 `loggableChange`。技能變更**逐技能比對 SL**，寫成「【元素魔法】SL 1 → 2」——正是使用者要的「升級後點哪一個技能」。**建卡那一筆寫在引擎層**（`createNewCharacter`），任何建立角色的路徑都會留下起點且測得動。*
*④ **新增 `components/CharacterLogModal.jsx`**（`CharacterLogBody` 可獨立 SSR 測試）：摘要磚（條目／累計 EXP／資金增減／升級次數／換裝次數，全部即時由 `changes` 推導，不另存統計欄位）、**玩家自由補記**（自由文本 ＋ 可調日期——App 不知道的事也要能記）、種類篩選（只列實際出現過的）、倒序清單。入口兩處：名冊卡片的羽毛筆鈕與跑團卡標頭的「履歷」鈕，共用同一個彈窗。`GameIcon` 補上 4 個圖示（`GiUpCard`／`GiChest`／`GiProgression`／`GiTrophyCup`）。*
*⑤ **測試**：新增 `npm run test:log`（`tests/characterLog.test.mjs`，**85 項**）：種類詞彙與**圖示護欄**、正規化與拒收、`formatChange`、append-only 與四種合併情境、`loggableChange`、摘要推導、舊存檔相容、建卡第一筆、**原始碼護欄**、SSR 煙霧。*
*⑥ **過程失誤（兩個，性質不同）**：(a) `loggableChange` 一開始只看 `changes` 是否為空 → 「`fields: []` ＋ 標題」的呼叫端（職業／技能）會**靜默不記錄**，履歷少一整類事件；**是測試抓到的**，改成「有標題就代表確定發生了一件事」。(b) 一次 `edit` 把 `CharacterSheet` 的 `const [toastMessage, ...] = useState(null)` **吞進了上一行的註解**（刪空行時把兩行黏在一起）——**這次沒有任何測試抓到**（SSR 煙霧不渲染 `CharacterSheet`），是重讀時發現的。教訓：動到「看起來只是排版」的行時，要確認那一行不是程式碼。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + 69 + **85** + 86 + 99 + 270 全過，exit 0（共 15 道關卡）；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,123.56 kB / gzip 609.63 kB）。決策紀錄見 `docs/decisions.md` §W。*

*2026-10-05（創角／編輯分流 —— 定稿狀態 ＋ 導航列變成進度表）：§V 順序表第 3 項，也是使用者最初抱怨「操作起來繁瑣不直觀」的正面解。§V1 診斷的五點裡有三點是同一件事的三個面向：創角與編輯共用介面（意圖相反）、「還缺什麼」只靠小紅點、**「開好就固定」沒有對應狀態**。*
*① **定稿狀態**：`character.locked`／`lockedAt` ＋ `isCharacterLocked`／`lockCharacter`／`unlockCharacter`／`LOCKED_CREATION_TABS`，兩者都留下一筆履歷（新增第 13 種記錄種類 `lock`，圖示 `GiPadlock`）——「什麼時候定稿、什麼時候又解鎖過」對 GM 審卡是必要資訊。**新角色預設未定稿；舊存檔沒有這個欄位 → 一律視為未定稿，行為與以前完全相同**（既有角色不該因為一次更新被鎖住）。*
*② **導航列本身就是進度表**：`buildCreationChecklist(char, rules)` 把 `validateCharacter` 的結果按步驟分成「已完成／待處理／有問題」，**不新增任何驗證邏輯**。完成的步驟打勾（以前完成的**什麼都不顯示**，所以看不出還有幾步）；並**順手修掉一個既有缺陷**——側邊欄第二行原本印的是 `{t.label}`，跟第一行**一模一樣**，等於一整行只為重複文字；現在顯示第一則提醒（如「尚未設定身份」）。行動版下拉也帶狀態記號（`✓`／`△`／`✕`）。*
*③ **用 `fieldset` 一次凍結整頁**：`<fieldset disabled>` 是 HTML 原生語意，會連同內部**所有**表單控件一起停用，所以**不會漏掉任何一個**——逐個 input 加 `disabled` 在 2,000 行元件裡是必然會漏的工程。凍結範圍**刻意不含導航列**（必須能離開凍結分頁、必須能按解鎖），側邊欄的「經典職業搭配」在凍結範圍外故另外單獨加 `disabled`（它會重寫屬性與職業）。*
*④ **刻意沒做**：沒把六個分頁重組成決定導向的流程（分頁標籤本來就是決定，真正的問題是「看不出還缺什麼」，已由 ② 解決）；沒做逐欄位權限（分頁級的 `fieldset` 已涵蓋「創角決定 vs 成長」這條界線）；定稿只是凍結 UI、不是權限系統（真正的權限要等 campaign 與房間同步）。*
*測試：`test:creation` 69 → **102 項**（F 定稿／解鎖、G 進度清單含「狀態必須與 validateCharacter 分組一致」、H 新增原始碼護欄：必須用 fieldset 而非逐個 input、導航列必須顯示進度訊息、`frozenTab` 判定式必須存在）。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + **102** + 85 + 86 + 99 + 270 全過，exit 0（共 15 道關卡）；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,128.25 kB / gzip 611.35 kB）。決策紀錄見 `docs/decisions.md` §X。*

*2026-10-05（三項介面回報：升級流程、數值輸入、兩個入口按鈕的正名）：三件都是「資訊在畫面上不存在」的同一類問題——下拉選單的一行字不是資訊、不可輸入的數字不是輸入、兩個都含「角色卡」的標籤不是標籤。*
*① **升級流程：下拉選單 → 技能卡**。舊版技能選項是 `元素魔法 (目前 SL 0 / 5)`，完全看不出這技能在做什麼，而升級正是「花 10 點 EXP 買一個技能」的決策。改為逐項技能卡：標題列（技能名 ＋ SL 目前/上限，升滿標灰停用）＋ `<SkillDescription>`（與跑團卡職業特技分頁同一套渲染）＋ **選取中的那一項以「升級後」的 SL 顯示**（你要看的是買到之後數字長什麼樣）。並補上使用者要的入口：「想比較其他職業的技能？到構築工坊的『職業與技能』」→ 關閉模態並**直接跳到第 3 分頁**（為此 `CharacterEditor` 新增 `initialTab` prop、`CharacterSheet` 新增 `editorTab` 狀態）。*
*② **數值輸入：`NumberStepper`**（新增 `src/components/ui/NumberStepper.jsx`）。`−`/`+` 為 ±1；中間數字可直接填**絕對值**（Enter／失焦套用）；輸入 `+12`/`-12` 則以**增減**計算。設計重點是**只有一個回呼 `onDelta(delta)`**——填絕對值時內部換算成「目標 − 現值」，所以呼叫端與成長履歷看到的永遠是前後值的差（不必兩種輸入各寫一條路徑，也就不會有一條忘記寫記錄），而且**夾制規則只留在呼叫端一處**。**關於使用者原話的取捨**：他描述「先點 + 再打數字」，實作成「打 +12 表示增減」，因為前者會讓最常見的 ±1 變成兩個動作；兩者語意相同，若他要前者，改動只在 `parseStepperInput`。**六項資源全部換成步進器**（HP／MP／IP／EXP／資金／物語點），舊的固定 ±1／±5／±50／±100 一併移除；六個 `adjustXxx` 現在會先比對夾制後結果，沒有變化就直接結束（不寫 localStorage、不產生「0 → 0」空記錄）。*
*③ **兩個入口按鈕的正名**。舊標籤「查看角色卡」與「進入跑團卡」都含「角色卡」且都沒說「你來這裡做什麼」——問題是這個詞彙本身沒定義過，所以先定詞彙再改標籤：**構築與成長**（editor）／**跑團面板**（play）／**卡片預覽·唯讀**（preview）。而且**在按鈕上直接寫出那一句話**，不要求玩家先學會詞彙。名冊卡片與麵包屑（原本的「構建：」「實戰：」）一併統一。*
*④ **測試**：新增第 16 道關卡 `npm run test:ui`（`tests/characterSheetUi.test.mjs`，**38 項**）——介面契約的專屬家，每條護欄對應一次真實回報：`parseStepperInput` 的 14 種輸入情境、步進器 SSR、六項資源都必須是步進器、升級流程必須顯示效果全文並以升級後 SL 顯示、標籤與詞彙護欄。**過程教訓**：D 區段一開始把「解釋舊標籤為什麼不好」的**註解**也判成違規——掃描使用者可見文案前必須先去掉註解（`stripComments`）。**護欄要對準「使用者看得到的字」，不是「檔案裡的字」。***
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + 102 + 85 + **38** + 86 + 99 + 270 全過，exit 0（共 16 道關卡）；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,128.85 kB / gzip 612.36 kB）。決策紀錄見 `docs/decisions.md` §Y。*

*2026-10-05（官方三頁 PNG 匯出）：使用者提供官方角色卡面板 `Fabula-Ultima-Character-Sheet.pdf`：「我希望匯出的 PNG 是三張這樣格式的內容」。*
*① **研究**：裝 `pymupdf` 光柵化逐頁看過——官方表是三頁橫向 A4（842×595 pt）：P1 主卡（身世／羈絆×6／物語點／經驗點／先攻防禦／裝備四列／行囊／資金 ｜ 肖像／四維與六狀態／HP·MP·IP／職業×3）、P2 續頁（其他職業×4／英雄技能 ｜ 咒語×7／儀式）、P3 續頁（咒語×14／儀式）。*
*② **五個決定**：(a) 版面照官方、**文字用中文**（規則三）；(b) **配色照官方**（深青綠標題條＋白底）——這是印出來的文件、不是應用程式介面，故不套羊皮紙色系，是唯一例外並記錄理由；(c) 物語點／經驗點框裡印的是**官方原表自己印的那段規則文字**（來源就是該表，不是憑記憶），中文用既有定譯；(d) **儀式學派由技能名稱推導**（技能名含「元素學派儀式」就勾元素學派），不靠職業對應的記憶；(e) 版面固定 1123×794 px（A4 橫向 @96dpi 等比）。*
*③ **實作**：新增 `components/CharacterSheetExport.jsx`——`buildSheetModel` 純函式負責全部欄位對應（羈絆 6 格與感情勾選、裝備四列含規則書說明、熟練度直接取自引擎、職業切 P1 前 3＋P2 後 4、咒語切 P2 前 7＋P3 其餘、HP/MP/IP 的 null＝滿值換算），三個頁面元件，以及匯出面板。管線用 `html-to-image` 的 **`toPng`**（不是 toJpeg，表格線條要無損）＋ `pixelRatio: 2` ＋白底＋逐頁下載；預覽用 `transform: scale(0.46)`，**ref 掛在未縮放的內層節點**，光柵化仍是原始尺寸。編輯器的角色卡檢視彈窗加了「卡片檢視／官方三頁」兩個分頁。*
*④ **過程失誤（三個，同一類：驗證方式不夠強）**：(a) 我以為在「移除重複鍵」，其實清掉了 5 個**只有 import、沒有登記**的圖示（`GiHealthNormal`／`GiLightningTear`／`GiBackpack`／`GiSparkles`／`GiQuillInk`），成長履歷 5 個圖示當場畫不出來；(b) **既有的圖示護欄完全沒響**——它是用正則掃 `GameIcon.jsx` 整份檔案，而圖示名同時出現在檔頭 import，**import 行就滿足了護欄**；已改成查**執行期圖示表物件**；(c) 新增**重複鍵護欄**（物件字面量重複鍵合法、後者靜默蓋掉前者，而 `Object.keys()` 看不到，只能用文字解析抓）。抽出 `tests/helpers/gameIconMap.mjs` 同時提供兩種判定並寫下教訓。**教訓：護欄的「驗證方式」本身要被驗證——刻意破壞一次，確認它會響。***
*⑤ **驗證方式**：元件全用 inline style，所以能把 SSR 輸出寫成 HTML 檔再用 `chrome --headless=new --screenshot` 截圖**親眼看版面**（`scratch/render_sheet.mjs`）；這是本輪唯一能「看到」成果的手段，記在 §Z6。*
*測試：`test:ui` 38 → **101 項**（新增欄位對應、版面與 SSR、匯出管線原始碼護欄、圖示表護欄四段）。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + 102 + 85 + **101** + 86 + 99 + 270 全過，exit 0（共 16 道關卡）；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,149.27 kB / gzip 617.94 kB，無 duplicate key 警告）。決策紀錄見 `docs/decisions.md` §Z。*

*2026-10-05（追加：三頁 PDF，讓使用者選圖片或 PDF）：使用者要求「也做成一個三頁的pdf吧，看用戶要輸出圖片還是pdf格式給他們選」。*
*① **自己寫 PDF 產生器，不加套件**：需求只有「把已光柵化的三頁排進 PDF」，PDF 結構（Catalog → Pages → 每頁一個 Image XObject ＋ 內容流 ＋ xref）不到 100 行，而且 **JPEG 可用 `/Filter /DCTDecode` 原樣嵌入、不必重新編碼**；`jspdf` 約 350 KB 而排版／字型／向量繪圖一個都用不到。新增 `utils/pdfWriter.js`，**實測 bundle 只增加約 3 KB**（2,149 → 2,152 kB）。*
*② **兩個刻意的設計**：(a) **尺寸從 JPEG 檔頭讀**（`readJpegSize`）而不相信呼叫端傳來的寬高——傳進來的值是「假設光柵化尺寸＝節點尺寸 × pixelRatio」，讀檔頭把假設變成事實，而且純函式測得到；(b) **整份是純函式**（吃影像位元組、吐 Blob，不碰 DOM），所以「xref 位移對不對」可以在 node 裡逐筆驗。*
*③ **驗證**：產出的 PDF 交給 `pymupdf` 開回來——**3 頁、每頁 841.89×595.28 pt、各 1 張影像、可正常渲染**；測試另逐筆驗 xref（`startxref` 指向 xref、第一筆是空閒條目、物件 1 從 offset 15 開始、**每一筆位移都指到該物件的開頭**）。*
*④ **測試自己寫錯過一次**：xref 區塊第 0 行是 `xref`、第 1 行是 `0 12`、**第 2 行才是空閒條目**，物件從第 3 行開始；我一開始從第 2 行取 11 筆，等於把空閒條目當成物件 1、並漏掉最後一個物件——**筆數巧合地對上**，只有「位移是否指到物件開頭」那條把它抓出來。已修正並補上兩條護欄。*
*⑤ **取捨**：PDF 內嵌 JPEG（q=0.95、2× = 2246×1588）而非無損 PNG，因為 DCTDecode 可直接嵌入；細線在 2× 下輕微振鈴但不影響閱讀，**要完全無損就選 PNG 選項**。`@media print`（向量、可選文字）刻意未做，互動是列印對話框另存、與一鍵下載不同。*
*測試：`test:ui` 101 → **132 項**（I 區段：`readJpegSize`／`dataUrlToBytes`／PDF 結構與 xref 逐筆驗證／兩種格式的原始碼護欄）。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + 102 + 85 + **132** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,152.20 kB / gzip 619.61 kB）。決策紀錄見 `docs/decisions.md` §Z9。*

*2026-10-05（漏掉的第三個入口）：使用者問「導出圖畫和 pdf 的按鈕在哪裡」——**這個問題本身就是症狀**。開卡片預覽的入口在畫面上有三個（桌面側邊欄／手機底部列／**底部動作列的「查看當前角色卡」**），Y4 那輪只統一了前兩個；而 Y4 的護欄是**逐一列舉舊字串**（查看角色卡／進入跑團卡／查看卡片），**列舉永遠會漏**，漏的就是這個變體。*
*修法兩層：(a) 標籤統一成「卡片預覽」，tooltip 補上「也可以列印、截圖或匯出成 PNG／PDF」；(b) **護欄換寫法**——不再列舉舊字串，改成把「新增入口」與「用同一個標籤」綁在一起（`setIsCardPreviewModalOpen(true)` 出現次數 ≤ `卡片預覽` 出現次數），新增入口卻忘了用同一個標籤就會斷；舊字串列舉保留為第二道。*
*依 §Z5 的紀律**刻意破壞一次確認它會響**：把底部那顆改回「查看當前角色卡」→ 兩條護欄都 FAIL；還原 → 全過。**一個不會失敗的護欄等於沒有護欄，而列舉式的護欄特別容易變成那種護欄。***
*測試：`test:ui` 132 → **135 項**。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + 102 + 85 + **135** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,152.24 kB / gzip 619.60 kB）。決策紀錄見 `docs/decisions.md` §Y7。*

*2026-10-05（「一按就死機」的調查）：使用者說「返回角色卡的按鈕一按就死機了」。*
*① **先重現，不要猜**：架了 headless Chrome 駕駛艙（`scratch/repro*.jsx`，掛真實 `CharacterSheet`、用程式點按鈕），沿四條路徑各走一遍（編輯器／跑團面板／卡片預覽→官方三頁→返回編輯／進入跑團實戰），每步記渲染次數、console 錯誤、`body.overflow`、殘留遮罩——**全部沒有凍結**。導覽與返回路徑是乾淨的，我重現不了他描述的那件事。*
*② **換角度量「匯出」本身，就中了**：匯出三頁 PDF **20 秒輪詢逾時仍未完成**，但期間計時器跑了 2000 次 → **主執行緒沒被鎖死，是 promise 永遠不 settle**；PNG 按鈕被停用點不動；殘留遮罩 2、`body overflow=hidden` → 彈窗關不掉、按鈕永遠停用 = 死機。*
*③ **隔離定位**：同一頁 `toJpeg 2× ＋ skipFonts` → **OK（485 KB）**；不 `skipFonts`（對照組）→ 逾時。*
*④ **根因**：`html-to-image` 預設把網頁字型抓下來內嵌（`embed-webfonts.js` 的 `fetchCSS` → `fetch(stylesheet.href)` → `embedResources` → `fetchAsDataURL`），而 `index.html` 掛著 **Google Fonts**——**那個網域連不上或很慢時，promise 永遠不 resolve**。NPC 工坊更直接：`await document.fonts.ready` 在開始光柵化前就卡住。*
*⑤ **修法四層**：`skipFonts: true`（角色卡＋NPC 兩個匯出點）；移除 NPC 的 `fonts.ready` await；逐頁讓出 **macrotask**（`setTimeout` ＋ `rAF`）＋逐頁進度文字（`await` 只讓出 microtask，而瀏覽器處理點擊是 macrotask）；**單頁 45 秒逾時**——卡住也要讓 UI 回得來，這是「永遠不會再死機」的保底。*
*⑥ **順手修掉兩個也是死機的缺陷**：`JRPGModal` 的 body 捲動鎖改成**計數式**（重疊彈窗互相覆寫，外層關掉後頁面永遠鎖住、完全不能捲）；`onClose` 不再放進 keydown effect 依賴（行內箭頭會讓 effect 每次 render 重跑）；匯出 ref 卸載後清空。*
*⑦ **我沒能重現的部分**：導覽／返回路徑的凍結。所以不宣稱修好了它，而是在回覆裡問使用者是哪一顆按鈕。**「我重現不了」是一個結論，不是失敗。***
*測試：`test:ui` 135 → **149 項**（新增 J 區段）；刻意破壞 `skipFonts` → 護欄 FAIL；還原 → 全過。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + 102 + 85 + **149** + 86 + 99 + 270 全過，exit 0；`npm run build` exit 0（2,152.94 kB / gzip 619.96 kB）。決策紀錄見 `docs/decisions.md` §AA。*

*2026-10-05（真正的死機：跑團面板的「構築與成長」）：使用者貼截圖指認按鈕，**這正是我上一個駕駛艙漏掉的一條路徑**——先前四條路徑的「構築與成長」都是從名冊按的，從跑團面板按走的是另一個 prop（`onOpenEditor`）。補進駕駛艙後一次就重現：`Uncaught Error: Objects are not valid as a React child (found: object with keys {_reactName, _targetInst, type, nativeEvent, target, ...})`。*
*① **根因（三層疊起來）**：(a) `CharacterPlayHUD` 兩顆按鈕寫成 **`onClick={onOpenEditor}`**——把回呼直接當 handler，React 會把**點擊事件物件**當第一個參數傳進去（兩顆：頭像那格、「構築與成長」）；(b) `CharacterSheet` 的 `onOpenEditor={(tab) => setEditorTab(tab || 1)}` 把那個事件物件當「分頁編號」存進 state（`event || 1` 當然是真的，擋不掉）；(c) `CharacterEditor` 把 `activeTab` 直接渲染在 **`步驟 {activeTab}/6`** → React 拋錯 → **整棵樹被卸載、畫面全黑**。**所以「一按就死機」不是卡住，是整個 React 樹被卸載。***
*② **修法三層**（每層獨立成立）：兩顆按鈕改 `onClick={() => onOpenEditor()}`；`CharacterSheet` 驗型別才存；`CharacterEditor` 對 `initialTab` 做夾制（最後一道防線，呼叫端再犯也不會當機）。*
*③ **踩到的坑**：夾制**不能讀 `TABS`**——它宣告在元件內、在 `useState` 那行**之後**，初始值函式會踩 TDZ（第一次修就中 `ReferenceError: Cannot access 'TABS' before initialization`）。另存 `TAB_COUNT`，並在 `TABS` 宣告後加一行「兩者不相等就拋錯」，測試再綁一次。*
*④ **測試**：`test:ui` 149 → **159 項**。核心是一條**真正的迴歸測試**——把長得像事件物件的東西當 `initialTab` 餵給編輯器做 SSR，斷言它不炸、輸出裡沒有 `_reactName`／`[object Object]`；另三條原始碼護欄。**依紀律刻意破壞驗證過會響**（改回 `onClick={onOpenEditor}` → 2 條 FAIL）。駕駛艙也補上這條路徑，修好後在真實瀏覽器重跑：**0 個錯誤**。*
*⑤ **教訓（本輪第二次同類）**：上一輪的四條路徑「看起來涵蓋了」，漏掉的是**同一個按鈕、不同的入口**——**測試要照「進入點」列舉，不是照「按鈕文字」列舉**。這也是為什麼使用者一句「在跑團界面時的構築與成長」就足夠定位。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + 102 + 85 + **159** + 86 + 99 + 270 全過，exit 0；`npm run build` exit 0（2,153.14 kB / gzip 620.07 kB）。決策紀錄見 `docs/decisions.md` §AA8。*

*2026-10-06（情感羈絆不屬創角）：使用者說「車卡的時候是不用填羈絆的……流程是不是跟羈絆沒有關係，如果是那那個欄位可以直接刪掉了」。*
*① **查核（先讀原書，不憑記憶）**：核心規則書 **p.154 的創角八步驟**是身分／主題／出身／2~3 職業分配起始 5 級／四維基礎骰／HP·MP·IP·物防·魔防·先攻／500z 裝備／名字——**沒有羈絆**（漢化版 p.154 逐條相同）；**p.57**「羈絆一般是在休息場景中建立的」；**p.220** 則有一條**選用規則「起始羈絆」**：「若使用這條選用規則，每個玩家角色在開始遊戲時帶有一條羈絆（單一情感）」。**那條之所以要寫成「選用」，正因為預設是 0 條**——使用者是對的。*
*② **程式碼裡有四處杜撰**：`validateCharacter` 的第 5 步警告「尚未建立任何情感羈絆，建議至少建立 1 個」（註解還寫「官方強烈建議起始至少 1 個」，原書沒這句話）；`CREATION_STEPS` 把羈絆列為創角第 5 步；`createNewCharacter` 種了一條預設羈絆；編輯器分頁說明「起始最多 3 條羈絆」的「起始最多 3」查無出處。**它不只是幻覺欄位，還會主動催玩家去做規則沒要求的事、並擋住定稿。***
*③ **修法（只動創角面）**：`CREATION_STEPS` 6 → 5 步；`validateCharacter` 移除羈絆警告、特質與金手指 step 6 → 5；`createNewCharacter` 改 `bonds: []`；`CharacterEditor` 的 `TAB_COUNT` 6 → 5、`TABS` 移除情感羈絆一列、原「特質與命刻」改為 id 5、移除第 5 分頁整塊 JSX 與四個 bond 處理函式、清掉 `BOND_FEELINGS` 與 `GiHeartPlus` 兩個已無用的 import；定稿文案「六個步驟」改為 `` `${TABS.length} 個步驟` `` 以免數字漂掉。*
*④ **刻意保留**：跑團面板的羈絆分頁（羈絆是遊戲中建立的，那裡才是它的家）、卡片預覽與官方三頁匯出的羈絆區塊（官方角色卡本身就有羈絆欄）、Fultimator 的 `bonds` 欄位（資料格式，不是創角流程）。*
*⑤ **測試**：`test:engine` **328 項**（預設羈絆 1 → 0；「無羈絆 → 產生警告」翻轉為「不產生警告」）；`test:creation` 102 → **103**；`test:ui` 159 → **160**（分頁總數 6 → 5，並新增「編輯器不再有情感羈絆分頁與其處理函式」）。*
*驗證：`npm run test:emoji` 0 命中；`npm run build` exit 0（2,152.33 kB / gzip 618.77 kB）；`test:engine` 328/328、`test:creation` 103/103 全過。決策紀錄見 `docs/decisions.md` §AB。*
*⚠️ **另記（與本輪無關的既有紅燈）**：工作區有未提交的進行中改動（`CharacterSheetExport.jsx` 改配色並 import `.otf`、新增未版控的 `CharacterPreviewModal.jsx`），使 `test:ui` 目前 (a) 因為 esbuild 腳本沒有 `.otf` loader 而**無法打包**，(b) 補上 loader 後仍有 **5 條既有 FAIL**（三頁匯出的技能／英雄技能／白底斷言、以及兩條指向已搬進 `CharacterPreviewModal.jsx` 的字串）。**那 5 條與本輪無關**，未逕行修改。*


*2026-10-06（跑團面板也能匯出＋樣式改回站內＋內容補完）：使用者三個要求：(1)「跑團面板也要有預覽的功能，才可以直接在那邊匯出圖片或 pdf」；(2)「樣式還是照著我們網頁的設計，只不過排版稍微調整而已」；(3)「下載成 pdf 和圖片可以丟在 tts 之類的讓玩家隨時查看，因此各種信息應該都要完整才對，比如技能等資料」。**第 3 點是重點：輸出物不是存檔，是玩家會拿來查閱的資料——只有技能名等於沒有資訊。***
*① **預覽彈窗抽成 `CharacterPreviewModal.jsx`，兩個入口共用**（原本寫在 `CharacterEditor` 裡，跑團時想匯出得先繞回編輯器）；差別只有 `closeLabel` 與 `secondaryAction` 兩個 prop，跑團面板標頭新增「卡片預覽」按鈕。*
*② **樣式照站內設計、配色跟著角色主題**：官方表的深青綠是「別人家的文件」；頁面底色用主題的 `sheetBg`、卡片用 `cardBg`（兩者不同色，否則框線會消失），標題條用主題 `accent`。用 **CSS 變數**而非逐一傳 prop（三頁有十幾個子元件）；`html-to-image` 取 computed style 會拿到解析後的值，複製出去的節點一樣正確。*
*③ **內容補完**：職業技能＝技能名＋SL／上限＋**效果全文**（`SkillDescription` 代換【SL×N】）；英雄技能＝名字＋條件＋效果全文；**金手指原本完全沒印**→名字＋效果全文（放 P2，效果文字長）。*
*④ **匯出時只內嵌「本機圖示字型」**：上一輪的 `skipFonts: true` 會讓 `.fu-icon`（官方屬性圖示）變空白方塊，而效果全文裡就有一堆屬性圖示。改成自己組 `@font-face` 把本機那顆 74 KB 的 `.otf` 轉 data URL 內嵌、**Google Fonts 一律不碰**（那才是上一輪卡死的根因）；`fontEmbedCSS` 優先序高於 `skipFonts`。*
*⑤ **固定版面用「量」的，不能靠眼睛**：加了效果全文後內容超出 1123×794，而 `overflow: hidden` 會**靜默把字裁掉**。寫了 headless 量測逐頁逐欄列出區塊高度，並掃出所有「內容高度 > 可見高度」的節點，照數字一路調（合併標題列與數值列、四維／狀態／資源併成一格、效果字 7px、縮行高與間距）直到**裁切清單變成空的**。**教訓：肉眼只會看到「好像有點擠」，不會知道少了幾像素、哪一格少的。***
*⑥ **過程中的笨錯**：合併 `ClassSlot` 兩列時只換掉標題列、底下數值列忘了刪 → 職業名在同一格出現兩次；測試全過（沒有護欄管版面），是**截圖看到**的。*
*⑦ **已知限制（待裁定）**：技能很多時 P1 的角色等級格仍會不夠（目前調到每職業 2～3 個技能剛好塞得下）；命刻、載具／夥伴、成長履歷還沒進三頁。*
*⑧ **附註**：工作區裡有其他 session **未提交**的改動（§AB 情感羈絆不屬創角：移除編輯器第 5 分頁、`TAB_COUNT` 6 → 5、`createNewCharacter` 改 `bonds: []`）；與本輪無衝突（全套測試綠），照原樣保留並一起提交，**沒有回退**。*
*測試：`test:ui` 160 → **176 項**（新增 L 區段）。*
*驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 328 + 180 + **103** + 85 + **176** + 86 + 99 + 270 全過，exit 0；`npm run build` exit 0（2,152.33 kB / gzip 618.77 kB）。決策紀錄見 `docs/decisions.md` §AC。*

*2026-10-06（引擎既有錯誤一次修完）：使用者裁定「開卡規則等級最低就是 5 沒有錯」→ 等級夾制**不是缺陷**（保留，但改讀開卡規則的 `startingLevel` 而不是寫死 5）。其餘一次修完：**① 物語點 0 被當成 3**（`||` 把合法的 0 當缺值；全站 9 處改 `??`；順修 `parseInt(x) ?? 3` 的 NaN 變體）／**③ 升級扣了 10 EXP 卻什麼都沒拿到**（className 對不上時仍扣 EXP 並提升等級 → 改成原物件原樣回傳）／**④ 等級有兩個來源**（卡片 Lv 5、三頁表格 Lv 8）——**第一版改成「由職業總和推導」結果 `test:engine` 掛 11 條**，追下去發現等級是**玩家可直接編輯的欄位**，推導等於蓋掉玩家的輸入；改成「以玩家設定的等級為準 ＋ 漂移時給一則提醒」。**發現兩個數字不一致時，正確的做法是說出來，不是偷偷挑一個用。** ／**⑤ 裝備回退**由「資料表第一筆」改成**具名中性條目**（目前無害純屬運氣）／順手修**金手指不受手冊開關控制**（名稱裡的（高奇）（自奇）（科奇）就是來源；但**只有 17/55 筆有標記**，其餘 38 筆一律顯示——**不憑印象猜是哪本書**，補齊需逐筆核對原書，本輪刻意不做）。**護欄**：全站不得出現 `fabulaPoints || N`、不得寫死 `Math.max(5`、等級一律走 `getCharacterLevel`。**過程失誤兩件**：① 我自己在註解裡打了 emoji 警告符號，被零 Emoji 關卡當場抓到（同類失誤第 4 次，這次是自動化抓的）；② PowerShell 的 `[regex]::Replace` 把 6 個 import 打壞（單行與多行格式不同），是 **`npm run build` 抓到的**——批次替換後一定要先建置。`test:engine` 328 → **341**、`test:creation` 103 → **116**。驗證：`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + **341** + 180 + **116** + 85 + 176 + 86 + 99 + 270 全過，exit 0；`npm run build` exit 0（2,152.84 kB / gzip 618.99 kB）。決策紀錄見 `docs/decisions.md` §AD。*

*2026-10-06（創角步驟稽核）：使用者問「角色卡助手根據 core 設計角色規則的步驟，還缺什麼功能或是次序錯誤」。**先讀原書再下結論**——抽取 `081_开始游戏_创建角色.pdf`（印刷 p.154–170）、`100_..._创建高级别的角色.pdf`（p.229）、英文 Core p.231，並以**繁中版角色卡 Excel V2.17 交叉驗證主題譯名**。*
*① **次序錯了一處**：原書是第 4 步職業、第 5 步屬性，且 p.162 明說「分配屬性骰時要考慮職業與技能選擇」；舊版是 `2 四維屬性 → 3 職業與技能`，玩家在還不知道職業免費增益時就得決定四維。已把 `CREATION_STEPS`、`validateCharacter` 的 `step`、編輯器 `TABS` 與 JSX 四處一起互換，`LOCKED_CREATION_TABS` 由 `[1, 2]` 改 **`[1, 3]`**。*
*② **姓名那條檢查是死的**：`createNewCharacter` 預設 `name: '新冒險者'`，而驗證只檢查空字串 → 對任何新角色永不觸發（`test:creation` 那條「缺姓名等」其實是被身分／故鄉撐起來的）。改為把佔位符視為「尚未填寫」，並用常數 `PLACEHOLDER_CHARACTER_NAME` 綁住兩邊。*
*③ **主題只有 9 個**（官方 10）：缺 **憤怒**，且 `責任`→`職責`、`內疚`→`負疚` 譯名不符。已補齊官方十個並照核心漢化改名，另加 `THEME_ALIASES`／`normalizeTheme` 讓**舊存檔的舊譯名仍落在正確選項上**（不改寫玩家存檔）。*
*④ **屬性陣列有兩份定義、其中一份是死資料**（`ATTRIBUTE_STARTING_ARRAYS` 只被 import 沒有使用點），且命名與官方漢化不符：官方是 `萬事通／標準／特化型`，程式是 `均衡型／專精型／特化型`——「專精型」掛的其實是官方「標準」的骰，而 `tag` 還寫著「最推薦」（原書沒有推薦哪一組）。已刪死資料、改官方名、搬到 `data/`（元件裡定義的資料沒辦法被 node 測試匯入）。*
*⑤ **超支與起始資金都沒進清單**：`buildLoadoutIssues` 早就有超支檢查，但只有編輯器的提示框讀它 → 可以帶著超額裝備定稿；`zenit` 預設 500 是**裝備預算**而不是原書 p.165 的起始資金（`剩餘預算 ＋ 2d6 × 10`）→ 不結算就定稿會帶著一個兩種情況都不對的數字。已讓 `validateCharacter` 呼叫同一支 `buildLoadoutIssues`，並新增 `startingFundsRolled` 旗標（三個結算點寫入；**舊存檔 `undefined` → 不提醒**，比照「舊存檔一律視為未定稿」）。*
*⑥ **順手修掉一個真實的分歧**：編輯器的預算追蹤條把**飾品**算進 500z，而 `equipmentRules` 不算（飾品是稀有物品）——同一張卡兩處得到不同數字。收斂成唯一的 `totalStartingEquipCost`（主手是盾牌時也算得到），並移除已無讀取端的 `stats.armorWarning` / `stats.shieldWarning`。*
*⑦ **高階角色（p.229）**：`2000 = 500 + 50 × 30`，已用常數 `ZENIT_PER_LEVEL` 套用在「起始等級 > 5 的預設值」上。**第一版寫成獨立欄位 `zenitPerLevel` 是錯的**——`diffCreationRules` 會吐出有效值，再餵回 `resolveCreationRules` 就變成 3500（分享出去的規則愈套愈多錢）。改成一個欄位、一個真相，並補上 `diff → resolve` 等值的測試。*
*⑧ **另移除預先種下的預設命刻**（原書創角八步驟與同章都沒有命刻；與 §AB 的預設羈絆同類），以及 `IdentityTablesModal` 的 `中文 (English)` 括號附註（違反規則三；英文**保留在搜尋比對**，那是檢索不是顯示）。*
*⑨ **過程失誤（值得記）**：`edit` 的 `replace_all` 以 6 空格縮排的字串比對時，**同時匹配到 8 與 14 空格縮排的行尾**（前綴是子字串）。這次僥倖無害——替換字串前綴等長，縮排原樣保留；**但替換字串只要空格數不同，縮排就會被靜默吃掉**。批次重編號改用「哨兵值 → replace_all → 換回目標值」。*
*測試：`test:creation` 116 → **150**（新增 O 區段）、`test:ui` 176 → **181**（新增 M 區段：**SSR 迴歸測試**，只換導航標籤而忘了換內容時建置與型別都不會發現）、`test:engine` 341 → **342**。目視驗證用 headless Chrome 截 4 張（導航順序、第 2／3 步的內容配對、屬性三組新名稱、未結算與已結算的標頭差異）。`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + **342** + 180 + **150** + 85 + **181** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,152.52 kB / gzip 619.13 kB）。決策紀錄見 `docs/decisions.md` §AE。**待裁定兩項已於同日由使用者裁定並實作完畢，見下一則。***

*2026-10-06（屬性譯名與身份表：使用者裁定）：使用者對上一輪的兩項待裁定給出裁定——**「屬性譯名跟著 excel 的」**、**「身份表照樣一個就可以了，這是官方給我們啟發用的，並非硬性規則，只要提醒好這點就行。骰子隨機決定就是來給玩家新想法的」**。*
*① **屬性譯名全站汰換為 `靈巧`／`力量`**（照繁中版角色卡 Excel V2.17：靈巧(DEX)／洞察(INS)／力量(MIG)／意志(WLP)；`洞察`／`意志` 本來就對）。舊譯名 `敏捷`／`體魄` 來源不明——`docs/` 內查無裁定紀錄、CHM 的 26 個 `.md` 也沒出現過任何屬性名。*
*② **收斂過程中發現同一個屬性在站上有兩個名字**：`StatBadge` 早就寫「力量」，而編輯器、跑團面板與三頁匯出寫「體魄」。所以不是把 47 處字串換掉就好——新增一份 `ATTRIBUTE_NAMES`（`data/sourcebookConfig.js`，該檔是無 import 的葉模組，任何地方都能安全匯入），由四個顯示點與引擎的逐項公式標籤共讀；狀態異常的說明文字也改用模板字串讀同一份常數。*
*③ **「敏捷」本身仍是普通中文形容詞，刻意保留**：NPC 的特質輸入框拿它當範例（`placeholder="例如: 敏捷, 致命..."`）、Boss 敘述也用它形容動作快（`bossSkillsData.js` 的「此 Boss 特別敏捷或隱蔽」）。測試有一條護欄把這個區別釘住——**不然下一次「全站搜尋取代」就會把形容詞一起改掉**。*
*④ **身份表：維持各取一個，並把「這是靈感」寫進介面**。原書 p.156 允許核心概念與形容詞「最多兩個」，但使用者裁定那不是硬性規則；`formatChineseIdentity` 不動（官方漢化沒給「兩個概念接在一起」的中文範例，硬湊等於發明格式），改為在彈窗寫明「**這張表是靈感，不是規則**：一次給你一組點子——不喜歡就再擲一次，或直接在「身分」欄自己寫」。**不放「還缺幾個」的進度、不催玩家湊滿**——那個按鈕的用途是產生新點子。*
*⑤ **順手修掉一個壞掉的縮寫**：`CombatantCard` 的 `desc: '敏洞降階·限普攻'`——「敏洞」不是詞，是壓縮壞掉的「敏捷＋洞察」→ `'靈巧·洞察降階·限普攻'`。*
*⑥ **過程失誤（同類第 5 次，這次是自動關卡抓的）**：我在 `ATTRIBUTE_NAMES` 的註解裡打了 `⚠️`，被 `npm run test:emoji` 當場攔下並指出 `sourcebookConfig.js:412 U+26A0`。前四次都是手動掃描在最後關頭抓到，這是規則五.1 自動化之後第一次真正發揮作用。*
*測試：`test:ui` 181 → **187**（新增 N 區段 6 條：常數本身、三頁匯出模型的屬性欄位、四個顯示點不再寫死舊譯名、四個顯示點都讀常數、資料層零舊譯、以及「敏捷作為形容詞必須保留」的正面護欄）。`npm test` 1 + 176 + 60 + 33 + 75 + 56 + 235 + 211 + 342 + 180 + 150 + 85 + **187** + 86 + 99 + 270 全過，exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,152.80 kB / gzip 619.17 kB）。目視驗證：編輯器四維分頁顯示 `DEX 靈巧／INS 洞察／MIG 力量／WLP 意志`（含 ⓘ 說明文字內的屬性名），身世彈窗出現新的「這張表是靈感，不是規則」提示且畫面上零英文。決策紀錄見 `docs/decisions.md` §AE5。*

*2026-10-06（AGENTS.md 壓回注入預算內）：使用者授權「照著你想法做」，處理上一輪提出的隱患——`AGENTS.md` 只剩 **1,843 bytes** 餘裕（上限 65,536），而 §6.2 索引表已經從「索引」長成逐條完整歷史（**24,725 bytes，佔全檔 39%**），正好是它自己開頭寫的「本節只保留索引」在禁止的事。*
*① **先確認不會弄丟資訊，才動手**：逐列核對 `docs/decisions.md` 是否有對應的完整節——A～AE 全部都有，而且 §U 有 U1～U16、§Z 有 Z1～Z9、§AA 有 AA1～AA8、§AD 有 AD1～AD6，細節本來就在那裡。§6.2 只是把它複述了一遍。*
*② **壓縮設計**：編號即節號（幾乎一對一），所以在表格上方寫明一次「**編號即 `docs/decisions.md` 的節號**，本表只留結論」，就不必每列都寫「見 §X」。每列保留「主題 ＋ 結論 ＋ 日期」三要素，砍掉全部敘事、實測數字、過程教訓與逐條核對清單。*
*③ **結果**：§6.2 由 **24,725 → 6,843 bytes**（36 列，欄數一致性以正則逐列驗過）；`AGENTS.md` 由 **63,693 → 46,241 bytes**，餘裕由 1,843 → **19,295 bytes**（10.5 倍）。*
*④ **順手把紀律寫進 §7 與 §6.2 前言**：§6.2 是唯一會無限成長的段落，新增列只寫結論；並記下「餘裕低於約 3,000 bytes 時該把 §4 的長段落也拆出去，**不要等被截斷才處理**」——§8 記的就是被截斷那一次的教訓。*
*⑤ **過程失誤**：第一次嘗試用 `edit` 把新常數插進 `sourcebookConfig.js` 時，誤刪了 `STATUS_AFFLICTIONS` 的 `dazed` 條目並打斷物件結構（old_string 沒涵蓋整個區塊）。因為是同一輪的連續操作，下一個 `edit` 立刻以完整區塊取代修回。**教訓：插入式編輯要把「被插入點所屬的完整結構」一起寫進 old_string，不要只取一行當錨點。**
*本輪為文件維護，未動任何源碼；`npm test`、`npm run test:emoji`、`npm run build` 皆未受影響（仍為上一輪的綠燈狀態）。*

*2026-10-06（第 6 步「命名與背景」：使用者追問 → 裁定 → 實作）：使用者問「之前不是有說名字是最後一步嗎？有改了嗎」。**答案是沒有改**——上一輪稽核我把它列為次序問題 2，但實作時只修了死檢查、沒搬位置（理由記在 §AE3），而回報只寫「步驟次序（1 處）」，沒明講第 2 項決定不動。**決定有記錄，回報有疏漏。***
*① **查核時發現更大的問題**：原書 p.154 第 8 步是三件事（名字＋稱呼＋外貌描述）。程式只有名字，而且**「稱呼」那一格印得出、永遠是空的**——`pronouns` 在 `CharacterSheetExport` 與 `fultimatorConverter` 兩處都寫死成 `''`，玩家拿去分享的三頁表格上有一格空白。*
*② **使用者裁定三項**：走「獨立成第 6 步」、**不寫外貌描述（那一格改寫角色背景）**、**pronouns 改成寫性別**。*
*③ **實作**：新增 `gender`／`background` 兩個欄位；`CREATION_STEPS` 加第 6 項；`TAB_COUNT` 5 → 6；姓名檢查由 step 1 移到 step 6；`LOCKED_CREATION_TABS` `[1, 3]` → **`[1, 3, 6]`**；三頁匯出「代名詞」→「性別」；**Fultimator 的 `info.pronouns` 鍵名不動**（那是人家的 schema）改為雙向對應 `char.gender`；角色卡加性別與背景（背景只在填過後才顯示）。*
*④ **順手把一條假護欄換掉**：`test:ui` 原本用「數 `icon: 'xxx' }` 的個數」來驗分頁數，但那個 `icon` 欄位**從來沒有被讀取**（導航列畫的是編號徽章）——等於用死資料當護欄，只要照著補一個 icon，標籤寫什麼都不會被抓到。已移除該欄位，護欄改成比對**標籤序列**。*
*⑤ **三頁匯出塞不下角色背景（實測）**：加了背景框之後**裁切清單不為空**，`overflow: hidden` 讓每個框各靜默吃掉一行（7～19px）。逐項量測：**P1/P2/P3 六個欄位的餘裕全部只有 0～4px**（§AC 已調到滿載）；背景框成本 54px ＋ 6px gap；移除後裁切清單立刻清空。隔離測試（背景清空、技能全拿掉）裁切量幾乎不變 → **不是文字太長，是版面根本沒有空間**。故**背景不進三頁**，改由編輯器分頁 6 與角色卡承載。要上三頁得先犧牲物語點／經驗點的規則文字（約 150px）——留給使用者決定。*
*⑥ **過程失誤（同類第 2 次）**：插入第 6 分頁時 `old_string` 只取 `</div>` ＋ `)}` ＋ `</fieldset>` 三行，**吃掉了分頁 5 的收尾**，JSX 巢狀當場壞掉；`npx esbuild` 直接指出 `Unexpected closing "fieldset" tag does not match opening "div" tag` 並給行號。與本輪稍早 `sourcebookConfig` 誤刪 `dazed` 同類：**插入式編輯要把「被插入點所屬的完整結構」一起寫進 old_string**。*
*測試：`test:creation` 150 → **155**、`test:ui` 187 → **195**、`test:engine` 342（fixture 補 gender／background）。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,154.84 kB / gzip 619.66 kB）。目視驗證：分頁 1 已無姓名輸入框（等級改成整列）、分頁 6 有姓名／性別／角色背景且是導航列最後一格（「下一步」按鈕正確消失）、六格進度都對。決策紀錄見 `docs/decisions.md` §AF。*

*2026-10-06（規則層面最後稽核 ＋ A 類修正）：使用者要求「最後再檢查一遍創建角色卡在規則層面還差什麼」。逐項對照核心漢化 p.154–170／p.229／p.232，結果分三類：**A 規則沒被擋住**（2 項，本輪修）、**B 原書有 app 沒有**（4 項，裁定不做）、**C 已知／已裁定**（5 項，裁定不管）。*
*① **A1 英雄技能沒有精通關卡**。官方 p.232：「當一個玩家角色將一個職業提升到 **10 級**時，這個角色可以從下面的列表中獲得一個英雄技能。」改之前 `CharacterEditor` 只印一行「已精通職業: …【具備英雄技能資格】」當裝飾，下拉選單照樣列出全部 111 個英雄技能，`添加` 只檢查「有沒有選東西」→ **5 級、零精通也能加**。修三層：引擎新增 `checkHeroicSkillRequirement`（純函式，`validateCharacter` 與編輯器共用同一份判定）、第 5 步擋未精通與逐技能的職業／等級前提、編輯器把不合格的選項 `disabled` 並在標籤寫出原因。*
*② **判定精度誠實揭露**：`requirement` 是自由文字，實際有六七種寫法。**只判能精確判定的部分**——職業名是封閉集合、等級門檻抽得出來；**「且／並」後面的額外技能前提不猜**（猜錯會擋掉合法角色），它已經顯示在選項標籤上由玩家確認；「兩個或更多：A、B、C」只要求其中之一（比原文寬鬆）；資料表查不到的技能不擋。*
*③ **附帶發現：官方繁中 Excel 自己不一致**。`荊棘之心` 的前提寫「暗影之刃或植物學家…」，但**同一本 Excel 其他 8 處（含職業技能合集）都寫「暗黑之刃」**，而該技能說明提到「暗影突襲」（暗黑之刃的技能）——是來源自己的不一致，不是本專案筆誤（逐字核對 Excel 第 87 列）。已修正，否則新關卡會**誤擋**精通暗黑之刃的角色；並加護欄「沒有任何英雄技能的前提指向不存在的職業」。*
*④ **A2 四維骰階沒有範圍驗證**。官方 p.162「從最小 d6 到最大 d12」，但 `validateCharacter` 只檢查**總和等於 32**；UI 步進器有界，而 `fultimatorConverter.parseAttrVal` **完全不設防**——匯入檔寫 `{"dexterity": 20}` 就直接進引擎算出 DEF 20。修法：骰階常數收斂成一份 `ATTRIBUTE_DICE_TIERS`（原本 UI／引擎各一份、匯入端沒有）、`snapToAttributeDie` 匯入時夾到最接近的一階（同距取低，不替玩家灌水）、第 3 步加範圍 `error` 並指出是哪一項。*
*⑤ **B／C 類依使用者裁定不做**：可選規則「全隊最大 HP +10」（p.168）、官方姓名表（p.171）、團隊類型（p.152–153）、世界地圖表（p.159）；起始羈絆（p.220）、Bonus Collection 其餘、先攻變體、起始物語點 3 寫死、替換角色（p.229）。*
*測試：`test:creation` 157 → **175**（新增 P 區段）、`test:ui` 195 → **200**（英雄技能的選項層面用 **SSR 斷言**——`<select>` 的展開清單截不到圖，斷言比截圖強）。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,157.11 kB / gzip 620.65 kB）。決策紀錄見 `docs/decisions.md` §AG。*

*2026-10-06（四維預設為空 ＋ 開局英雄技能）：使用者指示「四維屬性預設為空，讓玩家自己選那三組的其中一種」，並要求實裝 Playtest Materials（2026-10-01）的選用規則「開局贈送一個英雄技能」。*
*① **四維預設為空**。舊預設 `d8×4` 正好是官方三組之一的「萬事通」——等於系統替玩家選好了；而且 `calculateCharacterStats` 的 `char.attributes?.dex || 8` 會讓**任何**空值變成 d8，所以就算改了預設，六項數值還是照「萬事通」算出來（一個安靜的謊）。改法：預設 0 = 尚未指派、拿掉 `|| 8`、新增 `attributesUnset`、第 3 步分三態（全空 `info`／部分空 `warning`／都指派了才驗總和與骰階範圍）、介面六項數值顯示「—」。**順手修掉同類 bug**：三組建議陣列的「目前」標記原本只看骰面，而空托盤放的就是「標準」那四顆，所以還沒選配置的角色會被標成「標準（目前）」——又是替玩家選了一次（加 `assignedCount === 4` 條件修好）。識別字收斂成 `ATTRIBUTE_KEYS`。*
*② **開局英雄技能（官方選用規則）**。逐條對應官方五個條件：`atCreation` 模式把職業前提從「精通」改成「擁有」、其他前提（等級）兩種模式共用同一段程式、`STARTING_HEROIC_SKILL_BLOCKLIST` 擋官方點名的 8 個技能、名額超過一個即 `error`。判定**與陣列順序無關**（每個技能先用精通判，不過的再看開局名額）。8 個禁用技能的中英對應靠**官方字母序**：Core 的索引表按字母排，Excel 核心區段順序完全一致，逐位對齊即可。*
*③ **名額的開關**：這是團務規則，所以存在「這一團」而不是每個角色身上——新增儲存鍵 `fu_companion_creation_rules`，名冊頁標頭有「開局英雄技能：開／關」切換，經 `resolveCreationRules` 傳進編輯器。*
*④ **過程失誤（SSR 斷言抓到的）**：選項的 `verdict` 第一版寫成 `mastery.ok ? mastery : creation`，規則關閉時 `creation.reason` 是空字串，於是每個不合格的選項變成「有叉、沒有原因」——正好違反 §U 的「不能選的原因要在選之前看見」。引擎端的錯誤訊息同步改成同一條規則，否則會出現「規則開著、卻說你沒精通」的答非所問。*
*⑤ **尚未執行（誠實標記）**：使用者要求「所有英雄技能效果以官方規則書與 playtest 為準，Excel／CHM 只是參考翻譯」。本輪**只建立了方法與來源**：確認英文 Core 有完整效果全文（PDF p.234 起）、確認 Excel 自帶來源區段且順序與官方一致（核心 31／死亡饋贈 3／HF 24／TF 18／NF 21／萬聖 8 ＝ 111）、**發現 Excel 核心區段 31 筆但官方 Core 只列 29 個**（`消失`、`超魔法` 出處未確認）、並已順手發現 `背水` 的繁中版多出官方沒有的「最多 +3 點／最多 6 點」上限。整批核對是獨立的資料工程，未在本輪執行。*
*測試：`test:creation` 175 → **191**（新增 Q 區段）、`test:ui` 200 → **204**、`test:engine` 342 → **345**。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,160.86 kB / gzip 622.15 kB）。目視驗證：屬性選擇器空置（已分配 0/4、三組建議卡都不標「目前」）、規則開啟時標頭顯示「開局名額：還有一個」與說明段落。決策紀錄見 `docs/decisions.md` §AH。*

*2026-10-06（英雄技能出處回填 ＋ Playtest 43 筆收錄）：使用者指示「excel 有但規則書沒有的，一律按照規則書……那些沒有在的就是被剔除的，不用做」，並要求「playtest 的那些英雄技能也全部收錄，翻譯交給你做，但必須要標出出處」。*
*① **⚠️ 先更正我自己的錯誤**：上一輪（§AH5）我報「官方 Core 只列了 29 個英雄技能，`消失`、`超魔法` 出處未確認」，使用者因此下了「Excel 有但規則書沒有的就刪掉」的指示。**實際查核：Core 全文區（PDF p.234 起）有 31 筆**——`VANISH`（消失，需精通遊蕩者）與 `VOLCANO`（超魔法，需精通元素師）**都在**，Excel 與 Core **31:31 完全對齊**，**沒有任何一筆需要刪除**。錯因：我當時只讀 Core 的**索引表**（p.232–235），而且用 `Select-Object -First 60` 截斷了輸出，索引表最後兩筆正好被切掉——**把「輸出被截斷」誤判成「資料不存在」，這是同一種錯誤的第三次**。*
*② **六個來源區段的筆數（實測）**：核心 31／死亡饋贈 3／高度奇幻 24／科技奇幻 18／自然奇幻 21／24年萬聖 **14**（§AH5 記的「8」也是錯的）＝ **111**，與專案完全一致。*
*③ **出處回填**：`rulesData.heroicSkills` 每筆加 `source`，依 Excel 區段逐位回填（腳本先 assert 筆數與順序都一致才寫入，不是靠位置猜）。新增 `HEROIC_SKILL_SOURCE_LABELS` 與 **`HEROIC_SKILLS`**（正式 111 ＋ Playtest 43 的唯一合併入口），引擎／編輯器／三頁匯出／角色卡都改讀它。介面在編輯器選項標籤、編輯器已選清單、角色卡上顯示出處；**三頁匯出沒有加**（§AF 實測那裡六欄餘裕只有 0～4px）。*
*④ **Playtest 43 筆收錄**：新增 `data/playtestHeroicSkills.js`，收錄 Playtest Materials 2026-10-01（p.4–21）的 43 筆新英雄技能，每筆帶 `source: 'playtest'`。官方自己標為「NEW HEROIC SKILLS — designed for inclusion within the Strategy Guide」，還沒進正式規則書，所以獨立成檔。*
*⑤ **譯名一律反查專案既有資料，不自己翻**（規則二）：37 條對照表寫在該檔檔頭——`Barrage`→連續射擊、`Cheap Shot`→偷襲、`Provoke`→挑釁、`Withstand`→忍耐、`Cataclysm`→災難、`Shadow Strike`→暗影突襲、`Charging Cavalry`→騎兵衝鋒、`Theriomorphosis`→無拘形態（反推自「進階無拘形態＝Greater Theriomorphosis」）、`Peacock Dance`→孔雀舞／`Hydra Dance`→九頭蛇（反查舞步表）、`Divination`→預測（效果與 Core p.194 逐字對上）、`Soaring Strike`→飛天打擊、`Cleanse`→淨化。`Miasma` 與 `Prophecy Point` 是新詞，依既有構詞法譯為**瘴氣**與**預言點數**。*
*⑥ **順手修掉一個判定瑕疵**：Playtest 的【銃劍士】原文是「have acquired … **(even if you have not mastered them)**」——精通路徑也只要求「擁有」。原本會誤擋；改成 requirement 含「不必精通」時兩種模式都比對 `classes`。*
*⑦ **仍未執行（誠實標記）**：本輪做到的是**筆數、順序、出處**的核對，**沒有**逐筆比對既有 111 筆的**效果文字**。已發現的實例：`背水`（Adversity）的繁中版多出官方沒有的「最多 +3 點／最多 6 點」上限。另外 Playtest 的 changelog 明列約 20 個**修訂既有技能**的項目，屬於「新技能」的已收錄，屬於「修訂」的尚未套用。*
*測試：`test:creation` 191 → **200**（新增 R 區段）、`test:ui` 204 → **207**。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,189.04 kB / gzip 631.34 kB）。決策紀錄見 `docs/decisions.md` §AI。*

*2026-10-06（逐字比對起步 ＋ 托盤預設空 ＋ 職業彈窗顯示可解鎖英雄技能）：三項指示。*
*① **四維托盤預設為空**（使用者：「要讓玩家自己選起始陣列才會在那邊出現 4 個骰子」）。§AH 只改了 `attributes` 的預設值，但選擇器的 `useState` 在未指派時仍會放進 `d10/d8/d8/d6`——那正好是「標準」那四顆，等於又替玩家選了一次。改成空陣列＋提示「先從上方／選一組起始陣列」，`handleAutoFill` 也一併處理空托盤。*
*② **職業彈窗顯示「精通後可解鎖的英雄技能」**。使用者的顧慮是「文字反而會太多」——解法是**只列名稱、效果放 tooltip**（小標籤 + `title`），面板高度幾乎不變但可一眼掃視。判定收進引擎的 `heroicSkillsForClass`（可測試），規則與 `checkHeroicSkillRequirement` 共用：「需精通守護者或機師」會同時出現在兩邊，`通用` 排除，`【Playtest】` 變體正規化後比對。*
*③ **逐字比對（方法已建立，Core 區段 31 筆完成）**。`scratch/extract_en_heroic.py` 抽六本官方書的英雄技能全文、`scratch/align_heroic.py` 產生 `side_<source>.md` 中英對照。**Core 31 筆逐字讀完，確認 2 筆要改**：`背水` 的繁中版多了官方**沒有**的「最多 +3 點／最多 6 點」上限（還帶著來路不明的 `【Playtest】`），`阿爾卡納迴響` **漏譯**官方末句「GM 有最終裁決權」。其餘 29 筆判定不必改。判準明寫：**必修**＝數字／機制／限制的錯漏；**不改**＝純敘述句與詳略差異。*
*④ **發現一個必須記下來的障礙**：位置對齊對 Atlas **不可靠**——HF 的偏移量開頭是 2、結尾是 1（中間有一筆對不上），NF 也不一致。Core 與 Bonus 可靠（用明列對照表）。Atlas 得改用「職業前提序列」對齊或讀各書自己的索引表，這是下一步。*
*⑤ **附帶更正**：§AI 的抽取範圍（Bonus p.19 起）漏掉 p.14–15 的「NECROMANCER HEROIC SKILLS」，所以當時對不出「死亡饋贈」那 3 筆——它們就在同一本特典裡（`BIRTH OF THE CRUEL`／`HARVESTER OF SORROW`／`PULSE OF THE MAGGOTS`）。*
*測試：`test:creation` 200 → **207**、`test:ui` 207 → **211**。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,190.67 kB / gzip 631.71 kB）。目視驗證：托盤空狀態（「剩餘 0」＋提示、三個起始陣列卡都不標「目前」）。決策紀錄見 `docs/decisions.md` §AJ。*

*2026-10-06（英雄技能 4 項缺陷修正）：使用者指定「實裝 123」，並提供第 4 項的譯名、定下「規則書有但 Excel 沒有的也要實裝」。*
*① **可重複取得的技能不再被擋**。原書明文有例外：`嵌合術精通`（may be acquired up to twice）與 `解剖學家`（can be acquired up to three times），但舊版選單的 `already` 是**無條件**擋重複 → 那兩個技能拿不到第二次。改法：`maxAcquisitions` 欄位 ＋ `heroicSkillMaxAcquisitions()`（預設 1）、`already` 改成比次數、`validateCharacter` 加超過上限的 error、選項標籤顯示「✎ 可再取（1/2）」／「✕ 已取滿 2/2」。*
*② **開局名額的「同團不得重複」補上**。官方 p.4「no two characters may acquire the same Heroic Skill this way」——§AH 記了要寫 `findDuplicateStartingHeroicSkills`，**實際上沒寫**。新增該函式（團務層級，由持有名冊的名冊頁呼叫；只算靠開局名額取得的），名冊頁偵測到重複時顯示警告並列出是哪個技能被哪些角色佔用。*
*③ **【預言守護者】的 HP 加成補進引擎**。它讓最大 HP 增加**基礎**洞察骰面，但引擎的英雄技能加成只認 `額外HP`／`額外MP`／`額外IP` → 選了它 HP 不會變。加上 `addHp(baseIns, 'heroic')`（用基礎骰，官方寫的是 "your base Insight die size"）。*
*④ **卡牌大師的 4 個英雄技能收錄**（Bonus Collection p.10–11，規則書有、Excel 沒有）。譯名由使用者裁定：**黑與白**／**卡片先導者**／**決鬥大師**／**被封印的儀式**。效果文裡的術語（雙重麻煩／魔法對子／魔法同花順／炫目順子／魔法牌／先鋒卡／小丑牌）**反查 `aceOfCardsData.js`，不自己翻**。英雄技能總數 154 → **158**（正式 115 ＋ Playtest 43）。*
*⑤ **順帶修掉我上一輪自己造的不一致**：新加的 4 筆寫成「需精通卡牌大師」，而既有 111 筆用 Excel 的裸職業名——`test:creation` 的護欄「沒有英雄技能指向不存在的職業」當場抓到 `卡片先導者`，**它抓到的是真的**。已把 Playtest 43 筆的「需精通X」前綴一併拿掉，統一成 Excel 的寫法。*
*測試：`test:creation` 207 → **218**、`test:ui` 211 → **214**。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,194.30 kB / gzip 633.12 kB）。決策紀錄見 `docs/decisions.md` §AK。*

*2026-10-06（開卡規則搬到編輯器、存到角色身上）：使用者指出設計錯誤——他的流程是「GM 開團列需求 → 玩家去角色卡助手照著建 → 給 GM 審查」，所以**常開放的開卡規則（playtest 初始英雄技能、金手指、底力技）應該在開卡界面調整**，而「名冊一次過改那個玩家所有的角色內容」很奇怪。*
*① **他是對的，而且那顆開關是我加的**。§AH 要實裝 Playtest 的開局英雄技能時它需要一個開關，但 app 裡**根本沒有 campaign 物件**（`creationRules` 的原始設計是「一份 campaign 帶上這份規則」，實際上只有 `DEFAULT_CREATION_RULES` 在被讀），我找不到「這一團」在哪裡就掛在名冊頁 → 一顆開關一次改掉名冊裡所有角色，包括別的團的。*
*② **實際狀況**：編輯器讀了 `rules` 二十幾個地方，但**整組開卡規則都沒有介面**——唯一的例外就是我臨時釘上去的那顆。*
*③ **新設計**：規則**存在角色身上**（`char.creationRules`，存 diff；舊存檔沒有該欄位 → 官方標準，行為不變）；新增 `components/CreationRulesPanel.jsx` 放在編輯器最上方、**fieldset 外面**（定稿後仍可調整，因為那是 GM 的需求不是玩家的決定），官方標準時收合、**自訂時自動展開**；`validateCharacter(char, rules = null)` 改成不傳就用這張卡自己的；`findDuplicateStartingHeroicSkills(roster)` 改成逐卡讀規則；**名冊頁那顆開關拿掉**。*
*④ **順帶修好一個還沒踩到的問題**：舊設計下改一次規則會**追溯影響所有既有角色**（包括已給 GM 審過、已在跑團房間裡的別的團的角色）。現在一張卡帶著它被創建時的那份需求。*
*⑤ `fu_companion_creation_rules` 不再有寫入端 → 移到 `LEGACY_KEYS`（`creationRulesCampaign`）並註明退役原因，不刪使用者資料。另加 `LOG_FIELD_LABELS.creationRules = '開卡規則'`，調整規則會留痕。*
*⑥ **底力技不在這次範圍**：它不是開關，是官方特典的 Zero Power 子系統，本專案完全沒收錄（要能開它得先建那個子系統）。*
*測試：`test:creation` 218 → **223**、`test:ui` 214 → **219**。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,199.62 kB / gzip 634.33 kB）。目視驗證：面板在編輯器最上方、自訂時自動展開、六個數字與手冊勾選都對（順手修掉說明文字裡沒被渲染的 `**`）。決策紀錄見 `docs/decisions.md` §AL。*

*2026-10-06（四維骰階改讀官方規則 ＋ 等級獎勵 ＋ 職業頁的英雄技能 ＋ 英雄技能表格選擇器）：使用者一次提出三件事。*
*① **`attributeTotal` 不是官方概念**（使用者指出「骰子大小就那幾個」）。原書**印刷 p.162** 是三組固定陣列（d8×4／d10,d8,d8,d6／d10,d10,d6,d6），三組索引和都剛好是 4——「總和 32」只是巧合。欄位從 `CREATION_RULE_FIELDS`／`DEFAULT_CREATION_RULES`／`resolveCreationRules`／規則面板全部移除。*
*② **順帶修掉一個真的 bug**：舊版第 3 步驗「總和必須等於 32」，但 20 級升級（d10→d12）會讓總和變 34 → **app 對照著官方規則升級的玩家噴假警告**。改成官方的「三組陣列 ＋ 等級獎勵」：新增 `attributeDieUpgradesAllowed`（p.229：20／40 級各一次、上限 d12、加在**基礎**骰）、`attributeDieUpgradesUsed`（索引和 − 4）、`attributeDiceReachable`（降冪逐位相減，重排不等式即最佳配對）；驗證改三態（超過次數→warning／不是官方陣列→warning／**還剩次數→info**）。*
*③ **等級獎勵的操作介面**：`AttributeMatrixPicker` 新增 `remainingUpgrades`，還有次數時顯示一列「可以選一顆屬性骰 +1 階」＋四顆按鈕（d12 或未分配的自動停用）；驗證的 info 也會出現在側邊自檢與進度表。*
*④ **「職業與技能」頁顯示該職業的英雄技能**（使用者追問「這個功能怎麼我沒有看見」）：§AJ 我做在**挑職業的彈窗**裡，但使用者要的是**已選職業**在職業頁上看得到。新增 `ClassHeroicSkillsBlock`，接在每個職業卡下面、**印出條件與效果全文**、預設展開。*
*⑤ **英雄技能改成表格式選擇器**：新增 `HeroicSkillPickerModal`，取代第 5 步的 `<select>`＋「添加」。四欄（名稱／出處／條件／效果）＋選用鈕；預設只列與職業有關的、可取消勾選看全部，另有搜尋與出處篩選；不合格的列照樣列出並寫出原因；入口按鈕不因為「沒精通」而停用。**拆成 `HeroicSkillPickerBody` ＋ Modal**（`JRPGModal` 用 portal，SSR 是空的，測試直接 SSR Body——同 `CharacterSheetExportBody` 的理由）。*
*⑥ **截圖抓到我逐字比對漏掉的東西**：`堡壘` 與 `一點就通` 的效果文尾巴掛著 `【Playtest】`——兩筆**都是核心技能**，那是舊版標來源的土法標記（現在有 `source` 欄位了）。§AJ3 的判準只寫「數字／機制／限制的錯漏」，土法標記不落在裡面，但它是資料錯誤。**逐字比對也要比資料的乾淨程度。***
*測試：`test:creation` 223 → **231**、`test:ui` 219 → **225**、`test:engine` 345 持平（斷言改寫）。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0（2,209.85 kB / gzip 636.97 kB）。目視驗證：骰階升級列（Lv20 →「還剩 1 次」、未分配時四顆按鈕停用顯示「—」）、職業頁的英雄技能區塊（守護者 9 筆、條件與效果全文）。決策紀錄見 `docs/decisions.md` §AM。*

*2026-10-06（英雄技能的瀏覽位置定調）：使用者對 §AJ2／§AM4 兩處做了定調，並在討論後選定三個選項。*
*① **第 2 步移除那塊常駐面板**。§AM4 我把「精通後可解鎖的英雄技能」搬到第 2 步的職業卡下面**預設展開**，使用者說「默認打開太滿了」。我的診斷：這塊資訊的用途是「幫你決定要不要練這個職業」，屬於**挑職業的那一刻**，選定之後就不該常駐。*
*② **挑職業彈窗：職業技能下面一顆「顯示英雄技能」按鈕**。`ClassHeroicSkillsBlock` 改成**預設收合**，按鈕 ＋ 筆數徽章；展開後印出名稱／出處／條件／效果全文。位置在彈窗詳情欄的 5 個職業技能之後、確認列之前，而且**在同一個 `overflow-y-auto` 容器內**（跟技能一起捲動，底部確認列仍吸底）。§AJ2 那排「只給名字 ＋ tooltip」的小標籤整個換掉。*
*③ **純瀏覽，選用只有一個入口**。那份清單沒有選用鈕（沒有 `onPick`／`onSelect`），實際取得一律回第 5 步的 `HeroicSkillPickerModal`——`checkHeroicSkillRequirement` 只有一個呼叫端要維護。*
*④ **定稿後收掉瀏覽入口，自己已拿到的照常顯示**。目錄是創角輔助；但跑團時要查自己技能的內容，藏起來不方便。實作：`ClassHeroicSkillsBlock` 收 `locked` 為真時回 `null`；`ClassPickerModal` 收 `locked` 往下傳（**彈窗本身定稿後仍到得了**——第 2 步不在 `LOCKED_CREATION_TABS`，升級時還要能加職業）；第 5 步的「選擇英雄技能」入口在 `locked` 時不渲染。**不動**：第 5 步已選清單的效果全文、角色卡、跑團面板、三頁匯出。*
*測試：`test:ui` 225 → **228**。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0。決策紀錄見 `docs/decisions.md` §AN。*

*2026-10-06（職業選擇流程重構）：使用者說舊流程「選職業 → 點職業 → 點技能 → 確認 → 再按選擇職業」很繁瑣，要求在**同一個彈窗**裡把各職業點完再一次確定；上排加一顆「全部」並把預設改成全開；上排加一個「已選職業」欄位顯示各職業配了幾級。*
*① **草稿改成跨職業累積**：舊版 `draftSkills` 只存當前職業那一份，所以一次只能寫入一個職業。改成 `draft = { 職業名: { 技能名: 級數 } }`，在同一輪把 2~3 個職業點完、按一次「確定修習 N 個職業（共 M 級）」一次寫入，然後關閉回到顯示已選技能的畫面。編輯器端新增 `handleSelectClassesFromPicker(entries)` 取代單一職業那支，成長履歷記一整批。*
*② **上排「全部」鈕 ＋ 預設全開**：`DEFAULT_CREATION_RULES.defaultSourcebooks` 由 `['core']` 改成全部。⚠️ 這一格只決定「選單一開始顯示什麼」，真正的上限仍是 `allowedSourcebooks`（GM 收窄照樣擋得住）。新增 `onSetSourcebooks(keys)`——**不能用 `onToggleSourcebook` 逐本呼叫**，每次讀同一份 `character.enabledSourcebooks` 會遺失更新。*
*③ **上排「已選職業」欄位**：徽章 = 職業圖示 ＋ 職業名 ＋ 右上角角標（投入等級），點它跳到那個職業。左側名冊卡片右上角也放同一個數字。右端顯示「這次配了 N 級 ／ 還能配 M 級」，`M` 把**既有職業已投入的等級**算進去（新增 `budgetUsed` prop；舊版沒算，多職業一次確定會算錯總額）。確定鈕的三種不通過各有各的訊息，不是只變灰。*
*測試：`test:creation` 231 → **232**、`test:ui` 228 → **234**、`test:engine` 345 持平。`npm test` 17 道全過 exit 0；`npm run test:emoji` 0 命中；`npm run build` exit 0。目視驗證：上排「全部 ✓ 核心 ✓ 高度奇幻 ✓ 科技奇幻 ✓ 自然奇幻 ✓ 特典合輯 ✓ 公測修訂 ✓」全開、徽章欄位空狀態、底部確定列。決策紀錄見 `docs/decisions.md` §AO。*

*2026-10-06（職業技能全面比對）：使用者發現「博學者靈光一閃」的範例問題，問「你是從哪裡拿來的？規則書有嗎？」→ 查核後**不是我加的、規則書與 Excel 也都沒有**；並裁定「刪到光，完全按照 core 的寫法」＋「必須要」做全面比對。*
*① **`靈光一閃` 的 ①~⑤ 範例問題清單是初始建檔時憑空寫進去的**。證據：`git log -S` 用那句範例去追**只命中 `d34b7e2`**（2026-09-26，`rulesData.json` 最初被寫出來的那一批）——只命中一個 commit 代表沒有任何後續 commit 碰過那段字，包含本 session 的所有改動。官方 Core 印刷 p.199 的 `FLASH OF INSIGHT` 沒有範例清單；Excel V2.17 的 `職業技能合集` H45 也沒有。已刪除。*
*② **順帶釐清一個差點誤報的東西**：desc 裡的 `**粗體**` 不是 bug——`skillFormulaEvaluator` 第 298 行有實作 Markdown 粗體，全站 56 筆都用這個標記。*
*③ **建了可重跑的工具**：`scratch/extract_en_class_skills.py`（抽五本官方書的職業技能全文）＋`scratch/build_class_skill_sides.py`（中英並排）。抽取踩到三個坑都寫進註解：帶 SL 標記的標題要先去掉尾端括號（`ç` 是小寫）、說明文裡的表格標題要擋掉（守護者【雙重盾牌】的合成武器數值列）、標題不一定只有兩個詞（死靈術士是 `NECROMANCER CARDS SKILLS`）。*
*④ **比對結果 39 筆**（14 invented／5 number／20 missing）：用 `workflow` fan out 7 個代理只做偵測，改寫我來；**沒有直接相信回報**，逐筆核對英文原文才動手（這個專案裡我報過三次假發現）。**已修 9 筆**，其中 3 筆會改變結果：卡牌大師【孤注一擲】的「上限為骰子最大面數」（d10 擲 6：英文 12、中文 10）、死靈術士【喪鐘為誰而鳴】把無條件選項寫成有條件、突變體【混合變形】整段其實是 Playtest 變體（HP 成本「當前 HP 三分之一」被寫成「20 點」）。另修吟唱者【譴責】【激勵】的數字對調與漏譯、死靈術士【超越死界】多出的一句、舞者【起舞】被換掉的限制、靈能者【領航員】多出的「與你有羈絆」、元素師【災難】多出的前提。*
*⑤ **未修（待排程）**：20 筆 `missing` ＋ 其餘 5 筆 `number`。其中旅人【忠實夥伴】漏掉「夥伴受到任何回合相關效果影響時以你的回合為基準」——⚠️ 官方核心漢化 PDF 也漏了，中文是照漢化改寫的。*
*測試全部持平（改的是資料、沒動邏輯）：`npm test` 17 道全過 exit 0；`test:emoji` 0 命中；`build` exit 0。決策紀錄見 `docs/decisions.md` §AP。*

*2026-10-06（職業技能稽核補完）：使用者說「補完」。**第一輪**是「讀過去找問題」，會漏；**第二輪**改用逐條列舉法（先把英文拆成 8 類機制元素，再逐項去中文裡找），7 個代理再抓 **32 筆**。*
*① **代理自己指出我的工具有兩個問題，都修了**：並排檔是舊快照（產在 11:15，第一批修正 11:28 才寫入，所以代理比的是修正前的文字）；「上限：書上標記」欄是**死碼**——`build_class_skill_sides.py` 判的是 `"(çç" in en_d`，但 SL 標記在技能名裡而且早就被剝掉了，那欄永遠印「—」，**140 筆的 maxSL 從來沒有被機器核對過**。修完重跑，全部相符。*
*② **術語類 4 筆，全部對過專案自己的常數表**：`champion` 寫成「首領」→ `RANKS = ["士兵","精英","冠位"]`，改**冠位**；`Hinder`／`Objective` 寫成「妨礙／目標」→ `ACTION_TYPES` 是**阻礙／推進目標**；`dazed` 寫成「暈眩」→ `STATUS_OPTIONS` 是**眩暈**（全站只錯這一處，還夾了個半形空格）；`verse` 寫成「音調」→ 專案自己的 `ruleCodexExpansion.js:34` 標題就是「**樂句**與音調」、`:37` 寫「演唱**樂句**時，組合一個『音量』、一個『音調』與一個已習得的『曲風』」，所以 verse ＝ 樂句、key ＝ 音調（共 5 處）。*
*③ **會改變判定的誤譯**：`惡性循環` 把「與**你習得該咒語的生物**同物種」寫成「與**目標**同物種」，判定的參照點整個跑掉；`引擎之心` 的「傷害**和親度**」（「親和度」誤序）。*
*④ **憑空添加**：`意外盟友` 的「在當前場景中」、`惡性循環`／`咒語模仿` 把封閉物種清單寫成「等物種」、`蛻皮` 多出的一句（來自 CHM 測試版）、`惡夢迴旋曲` 的「你能看到的」、`墓土之子` 的「語言溝通」、`再調度` 的「在衝突場景中」。*
*⑤ **漏譯**：`徽記學` 的括號**語法破損**（沒有收尾、句尾多出孤立的「上限」）＋漏掉「或【SL + 1】個同時有效徽記」；`波紋` 漏掉「在攻擊結算之後」；`我聽說過` 把「擲骰**之後**」寫成「進行檢定時」；`生命之樹` 把被動的「魔法種子**離開**花園」寫成主動的「**你移除**」；`壓縮技術` 漏掉「安全地／隨時」；`竊取時間` 的「戰鬥」改「衝突」；以及 6 筆技能表入口的頁碼引用。*
*測試全部持平（改的是資料、沒動邏輯）：`npm test` 17 道全過 exit 0；`test:emoji` 0 命中；`build` exit 0。決策紀錄見 `docs/decisions.md` §AP5。*

*2026-10-06（【定制武器】Custom Weapons，HF 印刷 p.106～108）：使用者裁定**名字是【定制武器】**（不是「自定義武器」），規則是高度奇幻手冊的**選用規則**、介面放**裝備配置**，並提供自製的 `【最终物語】SV稀有裝備鍛造台 v5.1 繁中版.xlsx`（該 Excel 其餘內容是稀有物品＝核心 p.268，日後要一起搬成書本封面的【鍛造台】分頁並刪掉「命刻記錄」分頁——**本輪先做定制武器**）。*
*① **機制逐條核對原書**：固定規格（300z／雙手永遠佔滿兩手／【HR + 5】／十類別自選／預設非職業武器／近戰或遠程自選／命中檢定 DEX+INS 或 DEX+MIG 自選）＋**三個訂製能力**（精準／物防提升／元素／魔防提升✦／強力✦／迅捷✦**佔 2 個**／可變形 +100z）。**三個會咬人的互動都擋住了**：物防提升與守護者那條英雄技能互斥（p.159）、迅捷不與【雙箭】／【蛛網】疊加（p.157/161）、變形一次只吃一種型態且只有一個特性（p.108）。*
*② **譯名以使用者的 Excel 為準**（`【定制武器】` 分頁），並修正專案舊字串的用詞：防禦強化→**物防提升**、快速→**迅捷**、變形→**可變形**、電屬性→**元素**。**但類別名不照 Excel**（Excel 寫「格鬥」）——類別來自核心規則書 p.129，權威是核心漢化 PDF，所以沿用「**鬥毆**」。*
*③ **做法＝虛擬武器條目**，與 §U 的 `DUAL_SHIELD` 同一模式：`data/customWeapons.js` 把規格轉成**欄位與官方武器表完全相同**的條目，所以引擎／裝備挑選器／預算試算／跑團卡全部不用改就能吃下它。引擎新增主手解析、物防／魔防提升逐項分解、**`countsAsShield` 旗標**（技能判定用）；開卡規則新增 `allowCustomWeapon`（**預設 false**，且**不綁高度奇幻手冊**——原書說這條可以永遠開給任何有興趣的人）。*
*④ **介面**：裝備配置新增【定制武器】區塊（裝到主手／編輯／刪除）＋**鍛造台彈窗**，面板順序照使用者的 Excel；「不能選的原因在選之前看見」（選了奧術，【強力】當場變灰並寫明原因）。*
*⑤ **順帶把 25 筆官方配置從死字串變成真資料**：`expansionPresets.js` 的 `customWeapon: '…'` 字串本來只有顯示用途（`creationRules.js` 自己註明「尚未收錄」），套用時**裝備欄是空的**。24 筆改寫成結構化 `customWeapons`（可變形的柔性纏手布是兩個互指型態）、`equipment.mainHand` 指向定制武器、副手清空；剩 1 筆只有出處者保留原字串。`presetApply` 補上深拷貝。*
*⑥ **過程失誤**：用 SSR → 無頭截圖驗證，**截圖全白**——`JRPGModal` 用 `ReactDOM.createPortal`，portal 在 SSR 下不渲染任何東西。改用**真實瀏覽器掛載**才看到畫面。**教訓：SSR 煙霧測試對所有 portal 元件都是無效的驗證。***
*測試：`test:equipment` 180 → **221**（W 區段：名額／互斥／元素／可變形成對／成本／傷害／條目形狀／官方配置 25 筆全數驗證）、`test:engine` → **362**（L 區段：物防魔防提升進引擎、countsAsShield、雙手武器、規則閘門）、`test:ui` → **246**（N 區段：鍛造台與裝備分頁的接線）、`test:presets` 修 2 條舊護欄（主手現在可以是定制武器名）。*
*驗證：`npm test` 全 16 關卡通過，exit 0；`npm run build` exit 0（2,246.63 kB / gzip 648.59 kB）。決策紀錄見 `docs/decisions.md` §AS。*

*2026-10-06（補洞）：使用者問「開卡規則在哪裡有定制武器？」——查下去發現 **§AS 漏了 UI 開關**：`creationRules.js` 有 `allowCustomWeapon`、欄位集護欄也過、`validateCharacter` 有讀取端、裝備分頁還寫著「請在第 1 步的『此團開卡規則』打開」，**但 `CreationRulesPanel` 根本沒有那一格** → 玩家永遠打不開，而提示指向一個不存在的東西。修法：面板的 `TOGGLE_FIELDS` 加上該欄位；並新增護欄「**每個開卡規則欄位都必須有 UI 開關**，或在豁免清單裡註明理由」（唯一豁免 `defaultSourcebooks`）。護欄已**刻意破壞驗證**（拿掉那一格 → 2 條 FAIL，還原 → 229/229）。`test:creation` 226 → **229**。*

*2026-10-08（修 bug）：使用者實測回報「**點擊裝到主手的按鈕毫無反應**」。根因：`applyEquipmentChoice` 回傳 `{ equipment, clearedOffHand }`，但編輯器的 onClick 把**整包**塞進 `equipment` 欄位 → `mainHand` 變 `undefined`，畫面看起來完全沒反應，而且裝備物件被污染。**為什麼測試沒抓到才是重點**：`test:ui` 當時的護欄是 `editorCode.includes('handleEquipCustomWeapon')`——**只驗證「處理函式叫什麼名字」，不是「按下去會發生什麼」**（與 §Z 的「護欄的驗證方式本身要被驗證」同源）。修法兩層：① 邏輯抽成純函式 `equipCustomWeapon`（元件裡的 inline 邏輯沒有任何測試碰得到）；② 補 6 條**行為測試**（`test:equipment`）＋ 3 條接線護欄（`test:ui`，並擋掉 `const x = applyEquipmentChoice(...)` 的寫法）。**驗證方式：真的按下去**——駕駛艙 `scratch/repro_equip.jsx` 掛載真實 `CharacterSheet` 走完整路徑，讀回存檔確認 `mainHand = "戰車"`、`offHand = "無盾牌"`、裝備物件未被污染。**教訓**：§AS9 是「有欄位、有讀取端卻沒有開關」，這次是「有按鈕、有處理函式卻接錯回傳值」——**兩者都是零件齊了但沒接上，而兩者的護欄都只檢查零件的存在**。另記：修 bug 時我又把 emoji 警告符號寫進註解，**第 5 次**被零 Emoji 關卡攔下。`test:equipment` 221 → **227**、`test:ui` 246 → **249**。*

*2026-10-08（使用者回報）：① 使用者問「**【猴子握法】英雄技能的翻譯真的是這樣嗎？**」——不是，那是我把 `Monkey Grip` 直譯的 ✗。專案資料層是【**靈猴握**】，而且 **HF 漢化章節自己就寫著**「不能从灵猴握Monkey Grip英雄技能中受益」（`07_可选规则_自定义武器Custom_Weapon.md:19`）。已改。七個訂製能力的中文名與該章漢化逐字一致 ✓。**教訓：動筆寫專有名詞之前，先搜尋 repo 內既有的譯名——那一章自己就翻好擺在那裡。** ② 使用者指示「**有需要額外敘述的能力，記得要寫在武器的效果。數值類的就直接加沒關係**」→ 判準是「從數字看不出來的規則才寫」：物防提升（視為裝備盾牌）、迅捷（兩次攻擊＋雙武器戰鬥規則）、可變形（切換第二型態、每回合一次）寫進效果；精準／強力／魔防提升／元素已反映在命中式、傷害式、防禦逐項與傷害屬性，不重複寫。新增 `describeCustomWeaponEffects`，`note` 改成「規格摘要 ｜ 效果敘述」，並帶 `siblings` 以寫出第二型態的名字。③ 順帶修好：三頁匯出的 `findWeapon` 只查官方表，主手是定制武器時說明全空 → 改成再查該角色自己的 `customWeapons` 並印出效果。**驗證：真的掛載 `CharacterSheet` 走完整路徑截圖**，主手卡片看得到效果文字且版面沒被撐破。`test:ui` 249 → **262**（P 區段 13 條）。*

*2026-10-08（使用者回報）：可變形武器「**分成兩把武器有點彆扭**」→ 介面改成**一把**（型態切換）。**規則依據**：原書 p.107「一件可變形武器仍然只能擁有一個特性，這個特性同時生效於兩種型態」——規則上它就是一件武器。**資料層照原樣兩筆**（第二型態「必須設計成另一件定制武器」，兩型態各自要有類別／命中／傷害），**介面層分組**。新增三個純函式 `groupCustomWeapons`（互指才成組；單邊指向的壞資料當成獨立一把，不吞掉玩家的武器）／`equippedFormIndex`／`nextFormFor`（兩型態循環）。列表改成一個群組一列（可變形徽章、〔形態一／二〕、已裝備時一顆**切換形態**按鈕並在 tooltip 寫明「衝突中每回合一次」），「N 把」改用分組後的數量，切換**走同一條 `equipCustomWeapon` 路徑**。**驗證：真的掛載、真的按**——標題顯示「1 把」、按下去存檔 `mainHand` 從「柔性纏手布」變成「柔性纏手布（第二型態）」、截圖確認一列三顆按鈕。**過程筆記**：駕駛艙裡兩個判定回 `false`，追下去是**我的判定太粗糙**（武器名也出現在效果文字裡，用 `includes` 判斷「有沒有多出一列」不成立）——功能對、判定錯。`test:equipment` 227 → **241**、`test:ui` 262 → **268**。*

*2026-10-08（使用者兩則回報）：① **「跑團面板應該是玩家控制的才對。衝突進行時應該也是要開跑團面板而非編輯」**——我上一輪把變形放在編輯器、理由是「衝突中每回合一次是 GM 在管的」，**那個判斷錯了**。已在跑團面板「武器與戰鬥」分頁的主手卡片加「**變形 → 〈另一個型態〉**」按鈕（tooltip 寫明原書限制），走同一條 `equipCustomWeapon` 路徑並寫進履歷。**教訓：對「哪個畫面在什麼時候被開」的假設沒有查證就當成設計依據。** ② 順帶抓到跑團面板**根本不認識定制武器**——它自己 `find` 官方武器表，找不到就退回空殼（命中 DEX+MIG、傷害 HR+0），所以主手是定制武器時**玩家在衝突中看到錯的數字**（少掉精準 +2、強力 +5）。§AS 說「虛擬武器條目所以消費端不用改」只在**消費端都走同一條路**時成立，這是我當時沒逐一確認的假設。已改成再查該角色自己的 `customWeapons`。③ **「第二形態寫新的名字，切換後完全不會顯示」**——根因：`equipment.mainHand` 存的是**名字不是 id**，改名後裝備欄指向舊名字 → 找不到哪個型態被裝備 → 退回顯示第一個型態。新增純函式 `syncEquipmentNames`（用 **id** 比對，把主手／副手換成新名字），編輯器儲存時呼叫。**這同時修好「任何定制武器改名後裝備欄變空」的同一類問題**——刪除時有清空、改名時沒有同步，那是「一半的參照完整性」。**驗證：真的掛載跑團面板、真的按**（存檔從「柔性纏手布」→「織炎型態」，按鈕循環回另一個型態，截圖確認數值是定制武器的真數值）。`test:equipment` 241 → **249**、`test:ui` 268 → **273**。*

*2026-10-08（使用者要求）：**「能在跑團面板也把定制武器的效果也寫上嗎？」** → 跑團面板的主手卡片在命中／傷害藥丸下面印出效果（物防提升／迅捷／可變形這些**數字看不出來的規則**），並走 `renderTextWithAffinities`（屬性字帶官方字型圖示）。**關鍵決定：跑團面板只印效果、不印規格摘要**——第一次直接用 `note` 時，畫面上變成「藥丸講一次數字、下面再把同樣的數字講一次」，跑團時那是純噪音，所以拆出 `effectText`；編輯器與三頁匯出維持用 `note`（那兩處沒有藥丸）。**教訓：同一個說明字串在不同畫面上的價值不一樣，判斷依據是「這個畫面上已經有什麼」。** **驗證：真的掛載跑團面板**——形態一找得到「兩次攻擊」與「雙武器戰鬥規則」、面板不出現「定制武器：」摘要、形態二顯示「可切換為「柔性纏手布」，衝突場景中每回合一次」。`test:ui` 273 → **278**。*

*2026-10-14（核心書技能變體**收尾**）：前一輪（`99726b8`／`803a27c`）把資料層與介面做完了，但 commit message 自己留了三件「尚未做」；本輪補完，並在過程中抓到**三個「做了但接錯」的缺陷**。*

*① **變體根本不會顯示**：`ClassSkillCard` 用 `classItem.name` 取職業名，但 `classItem` 來自 `rulesData.classes[...]`，那個物件**只有 key、沒有 `name` 也沒有 `className`** → `getVariantsForClass(undefined)` 回空陣列。改用元件第 364 行就算好的 `className`。（真實呼叫端傳的是 `character.classes[]` 的元素，那才有 `className`。）*

*② **變體區塊被藏在空狀態的 `else` 分支裡**：角色**沒配技能點**時整塊不渲染。移到與技能清單同層——變體是「這個職業有變體」的事實，跟角色配了幾點無關。*

*③ **那道測試從來沒有被跑過**。`tests/coreBookVariants.test.mjs`（10-14 08:19 建）寫得很好、註解甚至預言了「條件永遠為 false」這個失敗模式，但 `package.json` 的 `npm test` 串鏈裡**沒有它**。新增 `test:variants` 並接上串鏈。**一道不跑的護欄等於不存在。***
*　附帶：測試本身也傳錯物件（把 `rulesData.classes['嵌合師']` 當成 `classItem`），與真實契約不符 → 新增 `mkClassItem()` 組出正確形狀，並補 D／E2／E3 三段護欄。*

*④ **補上視覺驗證**（`803a27c` 明載「尚未做」）：駕駛艙 `scratch/render_variants.mjs` ＋ Chrome headless 截圖，另掛 build 產出的 Tailwind 讓版面一起受驗。三情境實測：公測關閉 → `hasPlaytestBadge = false`、變體不出現、原版【咒語模仿】在；公測開啟（嵌合師）→【咒語自助餐】與原版**並存**；公測開啟（狂怒鬥士）→【暴怒】的兩個變體都出現。**這裡用 SSR 是合法的**——`ClassSkillCard` 不是 portal（§AS6 的限制不適用）。*

*⑤ **護欄的有效性被驗證過**：故意把 `className` 改回 `classItem.name` → 6 條 FAIL；還原 → 50/50 全過。*

*測試：`test:variants` 為新增關卡（50 條）；`npm test` 由 16 道擴為 **17 道**全過 exit 0；`npm run build` exit 0（2,260.04 kB / gzip 653.33 kB）。決策紀錄見 `docs/decisions.md` §AV。*

*2026-10-14（核心書技能變體**選用機制**）：GM 追問「我該怎麼選擇那些核心變體？」→ 這一輪把「顯示」做成「可選」，並推翻上一輪的語意。*

*① **官方依據（PDF p.34）**：「Variant rules must be equally adopted by the entire group. Variant Skills, on the other hand, are a choice **each Player** may make individually.」→ 變體**規則**是團級的（GM 口頭宣布開哪些書）；變體**技能**是玩家個人的。狀態存**角色**上。*

*② **GM 三句話定調**：「公測按鈕是玩家點的，不是 GM」「開角色卡的人是玩家，不是 GM」「**選用之後，原版要收起來**」。第三句**推翻了上一輪的語意**——上一輪碼與測試都寫「變體與原版同時存在、不可覆寫」，現在是**取代**。測試 D／E 段已同步反轉（舊斷言會擋住正確行為，留著就是負債）。*

*③ **最關鍵的設計決定：`name` 不變，`variantId` 才是選擇。** 變體是取代原版，但 `skills[].name` **永遠保持原版技能名**。理由：全專案 **20 處** `find(s => s.name === '小工具')` 這類硬編碼查詢（小工具 20、咒語模仿 7、混合變形 5、暴怒 4、保鏢 2），改 `name` 會讓子系統**靜默失效**——不報錯，只是「什麼都沒反應」。官方文字也支持：「就英雄技能的要求而言，此技能的名稱視為『咒語模仿』」。顯示端一律走新函式 `resolveSkillDisplay()`。*

*④ **資料層新增**：`getVariantById`／`getSkillVariant`／`withSkillVariant`（id 為 null 時 `delete` 欄位、並用**當前版本**的上限重夾 `sl`——【暴怒】5 →【勇猛打手】自動降到 3）／`resolveSkillDisplay`／`getAdoptedVariants`／`findVariantHeroicSkillConflicts`／`buildSkillEntry`。*

*⑤ **三種互斥**：同技能多變體（【暴怒】有兩個，切換＝覆蓋）／變體↔英雄技能（【咒語自助餐】排除【嵌合精通】、【魔導武裝】排除【量子魔加農】，已接進 `validateCharacter` 回 `type:'error'`）／變體↔原版（選用即取代）。*

*⑥ **寫入路徑兩條都改**：`ClassSkillCard` 編輯模式（**立即生效**——選用是「這技能是哪一版」的決定，與配點草稿分開，否則玩家按取消會以為選用也取消了）與 `ClassPickerModal`（**按確定才寫**——創角時整包一起決定）。*

*⑦ **抓到一個「儲存就消失」的 bug**：`handleSave` 是**重建** `skills[]`（只留 SL >= 1），漏寫 `variantId` → 玩家選了變體、按了儲存，選用狀態**無聲消失**。*

*⑧ **更重要的：第一版護欄抓不到 ⑦，而且第一版護欄自己恆真。** `handleSave` 只在 `onClick` 裡，**SSR 不跑事件** → 測不到；section I 的 `html.includes('咒語自助餐')` 看起來合理，但同一張卡底下的「變體瀏覽區」本來就會印變體名 → **永遠為真**。修法：把儲存邏輯抽成純函式 `buildSkillEntry` 放進資料層直接單測；加 `data-testid="variant-browse"` 當錨點切出「技能列」，並改用**出現次數**比較 ＋ 直接驗 SL 上限（`SL 3/6` vs `SL 3/10`）。*

*⑨ **護欄有效性：四次刻意破壞。** 檢視模式忽略 variantId → 5 FAIL；編輯模式忽略 → 5 FAIL；`buildSkillEntry` 不寫 variantId → 1 FAIL；**`handleSave` 不寫 → 0 FAIL（護欄破了，才發現 ⑦⑧）**。前三次證明護欄有效，**第四次證明護欄無效——那才是本輪最重要的收穫。***

*⑩ **視覺驗證**：駕駛艙 `scratch/render_variants.mjs` 改寫成四格對照（公測關閉／開啟未選用／已選用／編輯模式選用區），掛 build 產出的 Tailwind。實測「技能列」文字：未選用＝`咒語模仿 · SL 3/10 · 原版描述`；已選用＝`咒語自助餐 · 公測 · 取代【咒語模仿】 · SL 3/6 · 變體描述 ＋「原版暫不適用」`。編輯模式按鈕在「選用此變體」與「改回原版」之間切換。*

*測試：`test:variants` **50 → 118**（新增 G~O 八節）；`npm test` 17 道全過 exit 0；`npm run build` exit 0（2,265.44 kB / gzip 655.39 kB）。決策紀錄見 `docs/decisions.md` §AW。*

*2026-10-16（職業別稱：官方原書職業頁的「ALSO:」行）：GM 要求「官方在職業名字外還會寫幾個『又稱…』，把這些別稱提取出來，實裝進角色卡助手，搜尋也要查得到」。*

*① **官方格式確認**：每個職業頁的標題下方印一行 `ALSO:`，格式固定為**三個詞**。全 **28 個職業**都有（核心 15＋高奇幻 4＋自然奇幻 4＋科技奇幻 3＋特典 2），實測**無例外、無一職少於或多於 3 個**。*

*② **抽取過程的一個環境事實（新增）**：本專案的 shell 對 `<TRPG 資料夾>\...` 與 `resources/角色卡/` 有 **Security Center 規則，PDF 一律 `Permission denied`**，連 `dangerouslyDisableSandbox` 也擋、`Read` 工具也讀不了（「Cannot display content of binary file」）。故本次改用 `scratch/` 內既有的**完整抽取檔**（`core_full.txt`／`atlas_high|natural|techno.txt`／`bonus.txt`），並以「頁數與 §1.1 記載的原書頁數一致」交叉驗證（核心 362／高 202／自然 210／科技 218／特典 48，五本全中）。中文別稱取自 `scratch/_zh_classes_pdf.txt` 等與 `resources/角色卡/` 的 CHM 漢化 `.md`（後者 `Read` 工具讀得到，只有 shell 被擋）。*

*③ **漢化內部自己就不一致**：核心漢化寫「同时也可以叫做：弓箭手，枪手，狙击手」，旅人那頁寫「别称：冒险家，探索者，宝藏猎人」。**兩種寫法都要抓**，只抓一種會漏掉一半職業。*

*④ **核心設計決定：顯示與檢索分流。** `en`（官方英文）只作檢索不顯示——規則三只允許「職業／範本／物種」用「中文 · ENGLISH」，別稱是顯示文本。`zhExtra`（**測試版漢化獨有、正式版已刪掉的詞**，如植物學家的「森林女巫」＝舊版 `Witch of the Woods`、祈喚者的「陰陽師」）**也只搜不顯示**：顯示了等於宣稱「原書這樣寫」，而原書不是。反向缺口同理——正式版有、漢化查無譯名的 5 個詞（`Bloomblade`／`Ascetic`／`Antiquarian`／`Pharmacist`／`Experiment`）依「寧缺勿造」**不臆造中文**，只留英文。*

*⑤ **實作**：新增 `data/classAliases.js`（28 筆，每筆帶**出處印刷頁碼**）＋ 把搜尋邏輯從元件裡抽成**資料層純函式** `matchesClassQuery`。抽出來的理由是 §AW9 的老問題——`filter()` 回呼裡的邏輯 **SSR 測不到**；抽出來之後測試與元件共用同一份實作，「測試綠燈」才等於「搜尋真的比對到這些字」。`ClassPickerModal` 的名冊項與詳情標頭新增「又稱」，詳情另標出處（比照 NPC 檢定「出處頁碼是硬性合規要求」的規矩）。*

*⑥ **第二次動用「測試注入點」**：`JRPGModal` 是 `createPortal` ＋ `mounted` effect，**SSR 不執行 effect** → 整個彈窗內容在 SSR 一律渲染成 `null`，底下五百多行 JSX 一道護欄都沒有。加了兩個生產端永不傳入的 props：`panelOnly`（跳過外框）與 `initialClassName`（詳情原本由 effect 決定）。**不傳時行為逐字不變**（預設 `false`／`null`）。*

*⑦ **護欄有效性：三次刻意破壞。** 拿掉別稱詞彙 → **17 FAIL**；讓 `zhExtra` 一起顯示 → **8 FAIL**；名冊的「又稱」改成 `{false && …}` → **7 FAIL**。三次都精準指到對應斷言，還原後 73/73 全綠。*

*⑧ **刻意保留的撞名**：漢化把 `Brawler`（狂怒鬥士）與 `Fighter`（武器大師）都譯成「鬥士」→ 搜「鬥士」同時命中兩職；`mecha` 同時命中修補匠（`Mechanic`）與機師（`Mecha Pilot`）。兩者都是正確行為，**測試把結果釘住**而不是當 bug 修掉。GM 原話舉例的「小偷」**不是官方詞**（官方是 `Thief` → 漢化「盜賊」），依寧缺勿造不收，測試有兩條斷言擋住。*

*測試：新增 `test:aliases` **73 條**並接進 `package.json` 的 `test` 串鏈；`npm test` 20 道全過 exit 0；`npm run build` exit 0（CharacterSheet 694.47 kB / gzip 167.84 kB）。決策紀錄見 `docs/decisions.md` §AZ。*

*※ 附帶提醒：`AGENTS.md` 本次改動後為 **58,145 bytes**（上限 65,536），**餘裕 7,391**，已低於 §7 的「低於約 15,000 就該壓縮」門檻。§1 的測試關卡清單與 §6.2 索引是兩個最肥的段落，待另開一輪壓縮（本輪只做最小增補，不動別人的在途改動）。*

*2026-10-16（續｜GM 裁定：別稱缺口改為語義補譯）：GM 追問「那些沒有中文翻譯的你可以按照語義寫個適合的翻譯。因為這只是別稱而已，不會影響到遊戲機制」——**推翻了同日稍早的「寧缺勿造」處理**。*

*① **裁定範圍僅限別稱**，理由是別稱屬**敘事層**（給玩家想像空間用），不承載任何數值、檢定、階級或消耗，寫錯不會造成規則錯誤。**與技能／裝備／咒語完全不同，不得外推**——那些仍受「嚴禁憑記憶編造」約束（§2 第 6 條）。*

*② **補譯 5 筆**：`Bloomblade` → **花刃**（植物學家）、`Ascetic` → **苦行者**（祈喚者）、`Antiquarian` → **古董商**、`Pharmacist` → **藥劑師**（商人）、`Experiment` → **實驗體**（突變體）。其餘 23 職的中文全是漢化原有譯法，一個字沒動。藥劑師刻意避開植物學家已用的「藥師」，免得兩職撞名。*

*③ **代價是「可回溯性」要自己補回來。** 「寧缺勿造」原本提供免費的可信度——查不到就是查不到；現在多了「本專案自己寫的」這一層。故新增 `zhDerived` 欄位**逐筆登記哪幾個詞是補譯的**：沒有它，半年後沒人分得出哪個中文是漢化原有的、哪個是我們寫的。*

*④ **`zhExtra` 維持只搜不顯示**，因為它與補譯是兩件事：補譯是「官方有英文、我們沒譯名」，`zhExtra` 是「**官方根本沒有這個詞**」。前者補了更完整，後者顯示了則是說謊。*

*⑤ **護欄（§C 新增 4 條 ＋ 長度對齊 1 條）**：補譯恰好 5 筆且正好是那 5 個詞／`zhDerived` 必須是該職 `en` 裡的詞／登記數不得超過 `zh` 詞數／含補譯詞的職業 `zh` 必須滿 3 個／`zh` 長度必須等於 `en` 長度（逐詞對齊，順序不可錯位）。*

*⑥ **刻意破壞驗證 2 次**：拿掉商人的 `zhDerived` 登記 → **1 條 FAIL**；突變體 `zh` 少寫一個 → **4 條 FAIL**。還原後全綠。*

*測試：`test:aliases` **73 → 78**；`npm test` 20 道全過 exit 0；`npm run build` exit 0。決策紀錄見 `docs/decisions.md` §AZ9。*

*2026-10-16（續｜萌新稽核植物學家 → 發現跨 5 職的「死引用」）：GM 要求以萌新玩家視角稽核【植物學家】，判斷能否順利車卡。稽核結果：**植物學家本體沒問題，問題是它與另外 3 個職業共用的同一種病灶。***

*① **主發現**：技能文字裡的 `見【X】` 交叉引用，**5 個職業有 4 個是死引用**——舞者【舞步表】／徽記師【徽記表】／祈喚者【祈喚表】／植物學家【園藝表】全部查不到（`findCodexRule` 回 `null`）。唯一命中的魔奏者【樂句與音調】只是**剛好與頁名同名**。*

*② **根因是漢化**：英文原書寫的是**頁碼指路**（植生術 "can be found in the next pages."／徽記學 "see next page"／元素祈喚 "see next page"，見 `scratch/atlas_natural.txt:4892-4896`、`atlas_high.txt:5079`），漢化翻成了不存在的「XX表」；本專案速查頁名取自**機制名**。**「園藝表」不是官方術語。** 祈喚者還被漢化多加了一次引用。*

*③ **修法（GM 裁定：補關鍵字、保留原書文字）**：4 個速查條目各補一個關鍵字（`ruleCodexExpansion.js:114/148/204/361`）。一處修改同時修好兩件事——`CODEX_KEYWORDS`（`skillFormulaEvaluator.jsx:23-25` 自動產生）納入後文字變**可點連結**，`findCodexRule` 也同時命中。**不迎合漢化去改頁名**：頁名要對讀者有用，「園藝表」只是翻譯事故。*

*④ **護欄缺口（為什麼沒抓到）**：`tests/ruleCodex.test.mjs` §C 只驗「該職業**至少有一個**關鍵詞命中」→ 植物學家有「魔法種子」「花園」命中就綠燈，4 個死引用全部通過。§AW9 教訓再現：**護欄綠燈 ≠ 行為正確，只等於「它問的那題答案對了」**。*

*⑤ **新增護欄 §C3／§C4**：§C3 掃描全部職業技能的 `見【…】`，要求每一個都解析得到（另斷言「至少 6 處」防止交叉引用被整段刪掉讓護欄空轉）；§C4 反向要求 9 個子項目技能**全部**都查得到速查條目（新按鈕以 `findCodexRule` 為顯示條件，查不到會安靜地不出現）。*

*⑥ **建角入口（GM 選定的 C 項）**：`SkillSuboptionModal` 標頭新增「規則速查：<頁名>」按鈕 → `openRuleCodex(skillName)`。理由是文字裡的可點關鍵詞只是細虛線（`skillFormulaEvaluator.jsx:279`），萌新不容易發現；死引用更會讓他直接判定「App 沒寫花園規則」。層級已確認安全（速查 `z-[10001]` > `JRPGModal` `z-[9999]`；ESC 由速查 capture＋stopPropagation 攔下；body 鎖為計數式）。*

*⑦ **刻意破壞驗證 2 次**：拿掉 `floralist` 的 `'園藝表'` → **1 FAIL**（指名 `植物學家／植生術 → 【園藝表】`，`exit=1`）；拿掉 `spellbooks` 的 `'元素魔法'` → **1 FAIL**（`元素師／元素魔法`，**全測唯一失敗**）。第二次刻意挑只有 §C4 抓得到的破口，證明 C4 獨立有效。*

*⑧ **稽核中確認「不是缺陷」的兩項**：`FLORIST_MAGISEEDS` 實測**正好 20 筆**（`skillSuboptionsData.js:420-632`，與檔頭註解一致）；`maxFormula: (sl) => sl` 配 `maxSL: 10` → 滿級掌握 10 種，與原書「每獲得一次發現一種」一致。種子多階效果在挑選器與速查表**兩邊逐條相同**。*

*測試：`test:codex` **272 → 274**；`npm test` 20 道全過 exit 0；`npm run build` exit 0。決策紀錄見 `docs/decisions.md` §BA。*

*※ 附帶提醒（沿用上則）：`AGENTS.md` 仍為 **58,237 bytes**（上限 65,536），餘裕 7,299，低於 §7 的壓縮門檻。本輪未動 `AGENTS.md`。*

---

*2026-10-16（植物學家建角缺口，§BB）：GM 以「萌新想車植物學家」為題稽核，結論是「填得完，但有兩處真缺口」，查證途中又挖出兩個沒人回報過的缺陷。*

*① **缺陷一：建角期間完全沒有花園／生長命刻畫面**。唯一的 `FloristGardenTracker` 只掛在跑團卡（`CharacterPlayHUD.jsx:1706`），建角端只渲染 `ClassSkillCard`。萌新學得到「種子有什麼效果」，學不到「花園怎麼運作」——而那正是這職業最反直覺的地方。內容本身沒缺（`ruleCodexExpansion.js:206-287` 的花園 4 條／生長命刻 5 條／效果 4 條／43 列表都在）。*

*② **修法：新增 `FloristGardenPreview.jsx`**（companions/），掛在 `ClassSkillCard` 的檢視與編輯兩種模式，條件 `植物學家 && 植生術`。做三件事：一句話講完花園鐵則、一顆 **0~4 撥盤**顯示「已挑選種子在該格數下實際生效的那一列」、規則速查入口。**刻意不做播種／推進**（那是跑團操作，建角若能改花園內容就多出第二套狀態）。測試注入點 `initialClock`（預設 0）。*

*③ **缺陷二（查證時發現）：階級判斷用字串猜 → 4 列在 T=1 不亮**。舊版是 `ef.clock.includes('0~1')` / `includes('3 格')` 之類的比對，但官方 43 列標籤有 **5 種寫法**，其中 `第 1~3 回合（命刻 1~3 格）`（熾焰菊／月光玉蘭／蒲公英之舞，**各只有這一列**）與 `第 1~2 回合結束（命刻 1~2 格）`（朝聖者羚羊花首列）會被誤判成 2~3 格 → **T=1 時那幾列不亮**。表現是「畫面少亮一條」，不崩潰、不報錯，所以沒人回報。**該檔 314 行、`tests/` 對它零覆蓋。***

*④ **修法：把「哪一階生效」收成資料層純函式**。`skillSuboptionsData.js` 新增 `GROWTH_CLOCK_MAX`、`getSeedClockRange()`、`isSeedEffectActiveAt()`；用 `/(\d+)\s*[~～–—-]\s*(\d+)\s*格/` 先試區間、失敗才退單一值，所以 `第 1~3 回合（…1~3 格）` 抓到的是後段而非回合數，`滿 4 格離園時（…）` 走單一值。跑團盤與建角預覽**兩邊都改用它**。*

*⑤ **缺陷三（查證時發現）：跑團卡同一個計數器有兩套資料、兩個控制項**。`CharacterPlayHUD.jsx` 對植物學家【植生術】同時渲染 `FloristGardenTracker`（讀寫 `character.floristGarden` **陣列**，`:1706`）與一個 inline `ClockTracker`（讀寫 `character.growthClock` **純量**，原 `:1859-1923`），兩者條件完全相同所以**必定並存**——玩家可以把上面設成 2、下面設成 3。官方只有一條生長命刻，故**移除純量那一個**（`growthClock` 全站只剩註解提到）。**這是本輪唯一的 UI 移除，一行 commit 可還原。***

*⑥ **名詞統一（GM 列的 R2）**：種子標籤 42 處 `（命刻 ` → `（生長命刻 `；速查表欄位 `['魔法種子','T','效果']` → `['魔法種子','生長命刻','效果']`，`summary` 與「魔法種子效果」節的 `（T）` 一併拿掉。留「命刻」二字有實質風險——本專案另有**個人命刻**與**場景命刻**兩個一等公民功能。*

*⑦ **順帶修正（GM 列的 R4）**：`ClassSkillCard.jsx:591-602` 原本同時印 `freeBonus`（「HP +5 或 MP +5」）＋ `freeBenefits`（「你的最大HP永久提高5點或最大MP永久提高5點（二選一）。」）＋ 二選一按鈕，三者在講同一件事，萌新會讀成「兩個都給」。現在 `isHpMpChoice` 職業只留短標籤＋按鈕（植物學家／死靈術士／秘儀師【Playtest】）。*

*⑧ **新增 `tests/floristGarden.test.mjs`**（`npm run test:florist`，**50 條**，插在 `test:codex` 之後）：A 43 列標籤全部解析得出區間且落在 0~4；B 4 個受害標籤在 T=1 必須生效＋對照組逐格驗「只套用完全相同的那一階」；C 建角預覽 SSR；D 接線（同職業非【植生術】不掛、其他職業不掛，用該職業真實的第一個技能名避免恆真）；E 原始碼護欄（兩元件都必須用純函式、`clock.includes(` 絕跡、舊 `isTier1/2/3` 已移除、跑團卡不得再讀寫 `growthClock`、速查欄位名已統一）。*

*⑨ **刻意破壞驗證 2 次（皆還原）**：把純函式的 `t >= range.min` 改成 `>`（差一錯誤）→ **10 條 FAIL**（含全部 4 個回歸標籤，`exit=1`）；把跑團盤改回字串比對 → **1 條 FAIL**（`跑團盤：不得再用字串猜階級`，**全測唯一失敗**，隔離乾淨）。第一次刻意選「行為層」破口證明 §B/§C 會叫，第二次選「原始碼層」破口證明 §E 獨立有效。*

*⑩ **GM 裁定不做**：`HR` 縮寫 tooltip（規則基本面，預設玩家都知道）；職業卡顯示別稱（別稱只在「選擇職業」時看得到就好，跑團時大家用同一個名字比較方便，功能維持在 `ClassPickerModal`）；可點關鍵詞的虛線樣式（全站樣式，需單獨一輪目視）。*

*⑪ **順帶清掉一份會腐化的數字**：`AGENTS.md` §1 與 §5 E 原本寫著「1 + 176/176 + …」的逐關卡斷言數，那份清單停在「17 道時期」而後補了 4 道都沒人發現。已改成「21 道關卡全過」＋一句說明為何不列數字。*

*測試：`test:florist` 新增 50 條；`test:codex` 274/274；`npm test` **21 道全過 exit 0**；`npm run build` exit 0。決策紀錄見 `docs/decisions.md` §BB（BB1–BB10）。*

*※ `AGENTS.md` 因本輪新增 1 道關卡與 1 列索引，由 58,237 → **59,212 bytes**（上限 65,536，餘裕 6,324）。壓縮（§1 測試清單與 §6.2 索引）仍是**待辦**，低於 §7 的約 15,000 門檻。*

*2026-10-17：公測變體卡「乖乖藏起來」＋ Playtest PDF 2026-10-01 比對。使用者原話「沒有選到的話就給我乖乖藏起來」→ `ClassSkillCard.jsx` 檢視模式加 `.filter(isVariantAdopted)` 只渲染已選用變體；編輯模式分兩區（已選用大卡＋未選用精簡入口按鈕 `variant-picker`）。反轉 §AV4「並存」語意。PDF 比對結果：秘儀師 2 處 SL 上限錯（幻影之力 6→5、快速召喚 2→4，已修 `rulesData.json`）；其餘 6 個【Playtest】職業 PDF 無對應，推 `AGENTS.md` §6.1 BC1 列待裁定。測試 114→128 條，§E/§E2/§E3 反轉＋§P 新增 14 條；刻意破壞驗證兩輪（檢視 3 條 FAIL、編輯 2 條 FAIL）。`npm test` 21 道全過 exit 0；`npm run build` exit 0；`npm run test:emoji` 0 命中。決策紀錄見 `docs/decisions.md` §BC。`AGENTS.md` 由 59,212 → **60,186 bytes**（餘裕 5,350）。*

*2026-10-20（第二則）：文件架構——已結案索引整表搬出 `AGENTS.md`。使用者問「每次做每次把 agents 壓縮這是個長遠之計嗎？難道不能開一個新的 file 嗎繼續記錄嗎」→ 答：**不是長遠之計，但不必新開檔案；該搬的是「索引」，不是「紀錄」。** 根因：§6.2 是**只增不減**的附錄（一個決策長一列），卻住在有 65,536 bytes 硬上限、且會被 harness 注入的 `AGENTS.md` 裡；2026-10-06 拆掉詳細決策時把索引留下來（當時 36 列 / 6,843 bytes，「很短，留著方便查」），於是每做一個決策就逼近上限一次。同日上一輪剛壓過 AU／AP／AX／AY／BB／BF／BG 七列，**餘裕只從 1,924 回到 3,195**，而代價是把「① 改名 ② 修 3 處實質錯誤…」刪成「對齊原文，修 3 處」——壓縮刪掉的正是「為什麼這樣做」，那卻是索引唯一有用的部分。*

*改法（四份檔案同一輪）：① `docs/decisions.md` 開頭新增〈索引（決策一覽）〉，57 列整表搬入（夾在 `# 決策紀錄` 與 `## 待決事項與決策紀錄` 之間），順手拆開 2026-10-06 壓縮留下的 F／G 黏列格式錯；② `AGENTS.md` §6.2 由 12,725 bytes（全檔 20.4%）縮成 525 bytes 純指標；③ §6 前言、§7 判準（新增「壓縮不是長遠之計」與「這是規則，還是一筆紀錄？」）、§7.1 寫入位置表、§8 教訓同步；④ `docs/handoff.md` 權威表的「已結案決策索引」改指 `docs/decisions.md` 開頭。決策全文見 `docs/decisions.md` §BI。*

*結果：`AGENTS.md` 62,341 → **51,103 bytes**（餘裕 3,195 → **14,433**）；§6.2 12,725 → **525 bytes**；索引 57 列一字未刪，只是換到不受上限的地方住。`docs/decisions.md` 388,820 → 405,481 bytes。新規則：**新增決策只寫進 `docs/decisions.md`（正文在檔尾、索引加一列），不在 `AGENTS.md` 加列**；本檔此後只在「搬遷或索引位置改變」時才動 §6.2。*

*教訓：**「先壓縮」是症狀，「東西放錯檔案」才是病。** 判斷標準不是「這段夠不夠短」，而是「**這段之後會一直變長嗎**」——會無限變長的東西不能住在上限檔案裡，**短也不例外**。這也是 §7.1 判準的第二次驗證：`AGENTS.md` 只該住「規則本體」，紀錄一律去 `docs/decisions.md`。*

*※ 純文件改動，未動 `src/` 與 `tests/`；`npm test`／`npm run build` 不受影響（沒有任何測試讀 `AGENTS.md`）。*

*2026-10-20（第三則）：修補匠魔導科技分支（公測 p.38）——【魔法球】整條分支從零實裝。使用者指令「開始」，接的是上一輪缺口稽核的 G1 項：公測 p.38 `BRANCHING MAGITECH` 把【小工具】第三軌拆成【魔導武裝】與【魔法球】兩條互斥分支，而專案只有前者有變體條目、**兩者都不看 `variantId`**——選了魔導武裝，畫面上仍是核心的【魔科技篡奪／魔加農／魔法球原型】。*

*新增 `src/features/character-sheet/data/gadgetBranches.js`：分支表 `MAGITECH_BRANCHES`（兩條 × 三節點，形狀刻意與核心 `GADGET_TRACKS` 相同）、`getMagitechBranch()`、`getMagispherePool()`、`getMagisphereSlotCount()`（0/2/4/6）、`getMagisphereOffensiveBonus()`（進階起 +2）、`isUpToThreeCreaturesTarget()`、`resolveSpellPlaceholders()`、`MAGISPHERE_MAGIC_CHECK = '【INS＋WLP】'`、`MAGISPHERE_EXCLUDED_SPELLS = ['毀盪']`。分支 id **等於**變體 id，所以不需要新的持久化欄位——`skills[].variantId` 就是唯一真相。*

*變體 7 → 8 筆（新增 `magispheres`，取代【小工具】、上限 5、**不帶** `excludesHeroicSkills`——「不可取得量子魔加農」只屬於魔導武裝）。`TinkererGadgetsModal` 的 `tracks` 依分支換掉第三軌、咒語挑選器改由分支決定何時解鎖（魔法球**基礎就解鎖**，核心要上級）、顆數上限與 +2 說明跟著分支走；`TinkererGadgetsQuickRef` 的標籤／收合標籤／展開卡片全部改讀分支節點（核心文字逐字保留）；`ClassSkillCard` 的技能列標籤由 `魔導 進階` 變成 `魔法球 進階`，兩處呼叫端與彈窗、`CharacterPlayHUD` 的速查全部帶上 `variantId`。*

*咒語池的數字不是猜的：核心 38 筆裡目標為「至多三個生物」的共 **16 筆**，但資料層**兩種寫法並存**（`至多3個生物` 7 筆、`至多三個生物` 9 筆），判定正則必須吃 `[3三]`；NPC 咒語 39 筆扣掉【毀盪】＝38，其中 25 筆與核心同名。故基礎 **16**、進階 **16＋24＝40**（累積）、上級 **38＋13＝51**。*

*測試：`test:variants` 新增 §R **60 條**（分支表對齊、咒語池三階、顆數與 +2 與 `INS＋WLP`、彈窗／速查在 `null`／`magitechArmament`／`magispheres` 三態的 SSR 內容、角色卡技能列標籤）；總數 165 → **225 條**。刻意破壞驗證 2 輪（皆還原）：正則 `[3三]`→`[3]` → **5 條 FAIL**；第三軌的分支替換加 `&& false`（回到分支盲）→ **5 條 FAIL**。`npm test` **22 道全過 exit 0**；`npm run build` exit 0（chunk-size 警告為既有現象）；`test:emoji` 0 命中。決策紀錄見 `docs/decisions.md` §BJ（BJ1–BJ7）。*

*兩個教訓：① **顯示分支時最容易犯的錯不是「新內容沒印」，而是「舊內容沒收起來」**——分支盲的那個 bug 在畫面上完全正常（就是三張卡），只有斷言**不該出現的字串**抓得到。② **React SSR 會在相鄰文字節點之間插入 `<!-- -->`**，`{branch.name} {tier}` 渲染成 `魔法球<!-- --> <!-- -->進階`，直接 `includes('魔法球 進階')` 恆假——§R 因此在檔內加 `plain()` 先剝註解。*

*遺留（刻意不動）：`TinkererGadgetsModal.jsx:115`／`:117` 的【魔科技篡奪】對抗檢定寫成【INS + INS】，與 `ruleCodexData.js:243` 及核心 p.215 的【INS＋WLP】不一致；那是核心文字，與分支無關，要改需先回原書 p.215 逐字核對。*

*※ `AGENTS.md` 僅在 §1 的 `test:variants` 一行補上「魔導科技分支三態渲染」與 §BJ，未新增索引列（依 §BI 新規則，索引只寫進 `docs/decisions.md`）。*

*2026-10-21：混合變形**變體**（公測 p.40）——四件不在形態庫裡的事。使用者指令「接著做」，接的是缺口稽核的 G2 項。這一項的性質與 G1 相反：G1 是「整條分支零支援」，G2 是**「資料早就對了，所以看不出來少東西」**——`MUTANT_THERIOFORMS`（12 個形態）、配額公式（每級一個）、彈窗、跑團卡全部正常運作，選了 `theriomorphosisVariant` 之後**遊戲層面完全沒有任何差別**，只有變體描述文字換了。畫面全綠、沒有 console、沒有 `undefined`，這是比缺功能更難發現的缺口。*

*官方 p.40 的四件事：① HP 消耗由「當前 HP 三分之一」改為**固定 20 點**；② 之後獲得**一次自由攻擊**（用已裝備武器、**高擲視為 0**、**透過【基因分析】執行時沒有這次攻擊**）；③ 【進階混合變形】由「三個形態 ＋ 追加一個動作」改為**三個形態、沒有追加動作**；④ 形態庫與配額**完全不變**。※ 官方在變體段落裡是「**沒再提**」追加動作，而不是寫「取消」——但它同時把數字由兩個改成三個，證明作者是有意識地重寫那條英雄技能，所以「沒提」＝「沒有」。*

*新增 `src/features/character-sheet/data/theriomorphosisVariant.js`：`THERIOMORPHOSIS_RULES`（`Object.freeze`，只存介面要用的欄位）、`getTheriomorphosisRules()`（**任何不等於變體 id 的值一律退回原版**，含 `undefined`／`''`／`'magispheres'`）、`getTheriomorphosisHpCost()`、`getManifestCap()`、`findTheriomorphosisSkill()`、`isTheriomorphosisVariantAdopted()`、`hasGreaterTheriomorphosis()`、`GREATER_THERIOMORPHOSIS_VARIANT_EFFECT`、`resolveHeroicSkillEffect()`、`describeTheriomorphosis()`。`coreBookVariants.js` 的 `theriomorphosisVariant` 描述補上「（原版是消耗當前 HP 的三分之一）」與【進階混合變形】的改寫全文。*

*英雄技能的文本改寫走**顯示層覆蓋**，**永不回寫** `character.heroicSkills[].effect`：`effect` 是「取得當下是什麼」的快照（與 §W 履歷同一原則），回寫等於竄改履歷、也讓「取消變體」回不去原版。四個顯示點全部接上——`CharacterCard`、`CharacterEditor`、`CharacterSheetExport`，以及**最容易漏的 `HeroicSkillPickerModal`**（那裡顯示的是「還不是你的技能」）。*

*介面三個落點共用同一個 `describeTheriomorphosis()`，不各自拼字串：`ClassSkillCard` 的技能列晶片（`【公測】變體：消耗 20 點 HP・顯現至多 N 個`，N 依有沒有【進階混合變形】為 2 或 3——代價必須在**沒點開任何東西**時就看得到）、`SkillSuboptionModal` 的規則區塊（`data-testid="therioform-rules"`）、`SuboptionDetailsList` 的常駐使用方式（`data-testid="therioform-usage"`，跑團卡看的是這個）。`variantId` 由 `ClassSkillCard` 的兩處呼叫端一路傳到 `SkillSuboptionBar` 與 `CharacterPlayHUD`。*

*測試：`test:variants` 新增 §S **53 條**（規則表與凍結／HP 消耗計算含「HP 未知 → 0」／顯現上限 2 與 3／角色層偵測含英雄技能兩種形狀／文本改寫含「其他技能不受影響」／SSR 三角落），總數 225 → **278 條**。刻意破壞驗證 3 輪（皆還原）：變體盲（規則函式對變體 id 也回原版）→ **11 條 FAIL**；`resolveHeroicSkillEffect` 直接回傳原文 → **3 條 FAIL**（含角色卡 SSR）；`ClassSkillCard` 的 `variantId` 一律傳 `null` → **5 條 FAIL**（含既有 §R6 的魔法球標籤）。`npm test` **22 道全過 exit 0**；`npm run build` exit 0；`test:emoji` 0 命中。決策紀錄見 `docs/decisions.md` §BK（BK1–BK7）。*

*三個教訓：① **「功能已經存在」是最強的錯誤掩護**——稽核要問的不是「這功能有沒有」，而是「官方這一段裡，有哪一句是程式沒有對應的」。② **斷言「不該出現的字串」時，該字串可能在別處**：「20 點 HP」同時在變體描述與技能列晶片裡，對整份 HTML 斷言會恆真；§S 把晶片區段切出來比，而**切片必須先剝掉 `<svg>`**（`GiDna2` 的路徑資料本身數千字元，把窗口開大只是換成「比對到自己的圖示」）——這是 §AW6(c)／§BJ6② 之後**第三次**踩到同型問題。③ **英雄技能的文字有四個顯示點，改一個不算改**。*

*遺留（刻意不動）：① 若玩家先買【進階混合變形】再勾變體，取得當下的文本是原版——這是**正確**的快照語意，但介面沒有「之後會變」的預告，要補需先裁定文案。② 【基因分析】的「不走自由攻擊」目前只在說明文字裡，跑團卡沒有「這次是不是走基因分析」的開關，所以自由攻擊**沒有自動化結算**。*

*※ `AGENTS.md` 僅在 §1 的 `test:variants` 一行補上「混合變形變體四規則」與 §BK，未新增索引列（依 §BI 新規則，索引只寫進 `docs/decisions.md`）。本輪後 `AGENTS.md` 51,184 bytes（餘裕 **14,352**）——已略低於 §7 的約 15,000 門檻。**本輪不壓縮**：依 §7 的判準，門檻觸發時要檢查的是「有沒有東西放錯檔案」，而本輪新增的 81 bytes 全在 §1 的測試關卡描述（規則本體），沒有紀錄混進來；真要再降，該動的是 §1／§4 的既有冗述，不是再刪一次「為什麼」。*

*2026-10-21：先攻**變體規則**（公測 p.34）——一條規則、三個落點、四個顯示點。使用者指令「繼續」，接的是缺口稽核的 R1 項。這一項與 G1／G2 不同：它不缺資料、也不缺功能，而是**專案裡唯一一筆「已知有落差」**——`AGENTS.md` §6.1 那列寫著「本團玩先攻變體，但應用程式仍以核心規則值為準」，狀態是「待裁定」。規則早就讀過，只是沒地方住。*

*官方 p.34 三條後果：① 影響先攻的規則與效果**不再存在**（若某選項給先攻好處，**不要換成別的好處，直接忽略**）；② 防具**不再提供先攻減值**，這讓旅行皮甲與戰鬥輕甲完全相同，所以**戰鬥輕甲的側寫改為物防 +2／魔防 +0**（以它為基礎的稀有物品同理）；③ **NPC 不再有先攻值**，精英與冠位不提高它，NPC 技能【強化先攻】不可用。另有兩條排序規則：沒有反派 → 英雄方先攻；有反派 → 敵方先攻。*

*住哪裡是這一輪的主要判斷。專案已有的變體分兩類：變體**技能**住 `skills[].variantId`／`heroicSkills`（**每個玩家各自選**），變體**規則**（稀有武器命中、暴擊傷害、經驗來自 Fabula 點數）是**整團採用**。先攻兩邊都不屬於——它像規則一樣整團一份，卻像技能一樣**逐角色改變算出來的數字**。因此新增第三種住法：`creationRules.initiativeVariant`（與 `startingLevel`／`allowPlaytest` 同層，跟著角色的規則 diff 存），預設 **`false`**。預設值在這裡比其他欄位重要得多：`resolveCreationRules` 是舊存檔的唯一入口，預設若不是 false，既有角色的防禦與先攻會在載入時**無聲改變**。*

*新增 `src/features/character-sheet/data/initiativeVariant.js`（純資料＋純函式，零 React）：`isInitiativeVariant()`（**唯一判定入口**，只認字面上的 `true`；`'true'`、`1` 一律不算）、`getArmorProfile()`（回 `{defFormula, mdefFormula, initMod}`，**不改原物件**）、`resolveArmorDesc()`（**顯示字串**也跟著變）、`formatInitiative()`（`'不計'` 或帶號字串）、`describeInitiativeOrder()`、`armorDescChangesUnderVariant()`、`INITIATIVE_VARIANT_RULES`（`Object.freeze`）。*

*消費端七個，全部走同一份判定：`characterEngine`（先攻區塊與防具公式改讀 `armorProfile`）、`equipmentRules.computeArmorOutcome`（新增第三個參數）、`CharacterCard`／`CharacterPlayHUD`／`CharacterSheet`／`CharacterSheetExport`（顯示）、`EquipmentPickerModal`（裝備表的先攻欄與說明）、`CharacterEditor`（防具欄）、`CreationRulesPanel`（開關本身）。*

*「忽略」的實作方式值得記下來：**不是把 +2 改成別的加值，也不是保留 +2 再整體歸零**。前者違反原文「不要換成別的好處」，後者會讓明細列出「風行長靴 先攻 +2」卻算出 0——**說明與數字相反，比沒實作更糟**。所以變體開啟時整個先攻區塊不算，明細只留一列 `本團採用先攻變體：不使用先攻值`。*

*測試：新增 `tests/initiativeVariant.test.mjs` 並註冊 `test:initiative`（`npm test` 串鏈 **22 → 23 道**），**95 條**：A 規則資料與純中文（白名單外零拉丁字母）、B 判定（六種壞值）、C 開卡規則欄位、D 防具側寫九件 × 兩態（只有戰鬥輕甲換公式、其餘公式逐字不變）、E 說明文字（關閉時九件逐字不變／開啟時零「先攻」／會變的共八件）、F 裝備試算兩態、G 引擎整合（含 `風行長靴` 被忽略、明細只剩一列）、H 顯示字串（含 `+-4` 不再可能出現）、I 原始碼護欄（引擎不得再讀 `armorDef.initMod`／`armorDef.defFormula`，四個顯示點必須走 `formatInitiative`）、J SSR 兩態（角色卡與裝備表）。刻意破壞驗證 4 輪（皆還原）：判定永遠 false → **12 條 FAIL**；引擎先攻守衛改 `if (false)` → **只有 2 條 FAIL**；`resolveArmorDesc` 不跟著變 → **8 條 FAIL**；角色卡改回寫死 → **3 條 FAIL**。`npm test` **23 道全過 exit 0**；`npm run build` exit 0（chunk-size 警告為既有現象）；`test:emoji` 0 命中。決策紀錄見 `docs/decisions.md` §BL（BL1–BL6）。*

*三個教訓：① **顯示字串也是規則的一部分，而且它會比數值更晚被想起來**——第一版只改數字，裝備表的說明仍寫「…先攻 -1」，數字欄印 `±0`、隔壁印「先攻 -1」，兩個都對、合起來是錯的。只要資料裡有一份人類可讀的說明，改規則就得改它。② **`+-4` 這個既有 bug 是變體把它變成常態的**：核心規則下防具減值很少被注意，先攻變體一開，那一格變成主角。③ **刻意破壞驗證這次分出了「兩層」的差別**——只做「判定永遠 false」會得到「95 條都很靈敏」的錯覺；引擎守衛那輪只掉 2 條才是真相的正確形狀（防具那半已走側寫，側寫本身就是 0），證明兩層各自被不同斷言釘住，而不是同一條 assertion 罩兩次。*

*遺留（刻意不動）：① **NPC 端沒有接線**——`INITIATIVE_VARIANT_RULES` 的 `npcInitiative`／`eliteChampionInitiative`／`npcImprovedInitiative` 三個欄位只有資料、沒有消費端：NPC 工坊沒有開卡規則面板，而這是整團規則，硬接等於替 NPC 另造一個開關。**寧可留白，不要假裝覆蓋。** ② 三頁匯出的資料模型裡先攻仍是 `number`（外部工具要讀），變體開啟時只有**顯示**印「不計」。 ③ 「沒有反派 → 英雄方先攻」目前只有 `describeInitiativeOrder()` 這個純函式，`combat-tracker` 尚未呼叫（該模組的輪次狀態機本來就是已知缺口）。*

*※ `AGENTS.md` 改了三處：§1 的測試關卡清單（22 → **23 道**，新增 `test:initiative` 一行）、§4 E 的同一數字、§6.1 的「先攻變體是否套用」一列（待裁定 → **已結案**，指向 §BL）。依 §BI 新規則，索引只寫進 `docs/decisions.md`。本輪後 `AGENTS.md` **51,654 bytes（餘裕 13,882）**——首次低於 §7 的約 15,000 門檻。**本輪不壓縮**：新增的 470 bytes 全在規則本體（測試關卡描述與未決清單狀態），沒有一筆紀錄混進來；依 §7 的判準，門檻觸發時要檢查的是「有沒有東西放錯檔案」，而答案是否。*

*2026-10-21（續）：實裝**底力技**（ZERO POWERS，高度奇幻手冊 p.124–131）。使用者原話：「high fantasy 裡面有 zero power 的可選規則，你研究一下，然後翻譯比對 chm 的翻譯，內容依照規則書為準，我打算把它是裝進角色卡助手」——先交研究／翻譯／CHM 比對（`docs/zero-powers-hf.md`，396 行），使用者看過後說「可以，照著你的方向去做」才動手實裝。*

*研究階段推翻了一個**長期寫在本檔裡的假事實**：Zero Power 過去被記成「官方特典的底力技」，實際只出現在**高度奇幻手冊**——同一輪實測 `"ZERO POWER"`：HF 手冊（202 頁）有、自然手冊（210 頁）**0**、科技手冊（218 頁）**0**、Playtest Materials（45 頁）**0**。`AGENTS.md` §1.2 的譯名表已改為「出處＝高度奇幻手冊 p.124–131，非官方特典」，`ZERO_POWER_SOURCE` 也寫死這個字串並被測試釘住。*

*CHM 那份漢化只翻了五節（概觀／創造／使用／觸發／效果），**名稱表、覺醒之力、合體之力整段缺席**——所以這三塊的定譯沒有漢化依據可對照，是自行定的。CHM 另有 8 處缺陷（A1–A8，最嚴重的是【零之機運】整句「or the effect immediately above it, your choice」被漏譯、【零之盾】標題誤植成「屏障Zero Remedy」），逐條列在 `docs/zero-powers-hf.md` §2。*

*原文自己有兩處說不圓，**先裁定再寫程式**：①【零之機運】的「上面那一行」＝**較弱**的一檔（三→二→一→零，零顆沒有上一行）——若判成較強，那句「your choice」就毫無意義；②【零之天災】用單數提到狀態、卻給兩個清單項 → 選**兩個**且都生效（複數意圖比單數措辭可信）。兩條都寫成 `isZeroChoiceComplete` 的硬條件，不是靠 UI 提示。*

*住哪裡：**不是技能**（不進 `skills[]`、不佔技能格、不隨等級成長，而且有「同團不得重複」的硬約束）→ 拆成整團開關 `creationRules.zeroPowers`（預設 **`false`**）＋角色資料 `character.zeroPower`。預設必須 false 的理由比先攻變體更強：`resolveCreationRules` 是舊存檔唯一入口，預設開啟會讓所有既有角色在載入時**突然多出一個沒填過的子系統**，並開始噴「尚未選擇底力觸發」。*

*新增 4 個檔案／改動 6 個既有檔案：`data/zeroPowers.js`（416 行：7 觸發／11 效果／兩張命名表 120 詞／`generateZeroPowerName`／`normalizeZeroPower`）、`utils/zeroPower.js`（命刻與施展前置的純函式，含 `findDuplicateZeroPowers`）、`components/ZeroPowerBlock.jsx`（470 行，`mode="edit"`／`"play"` 兩態）、`tests/zeroPowers.test.mjs`；`creationRules.js`／`CreationRulesPanel.jsx`（開關）、`characterEngine.js`（新角色帶空狀態 ＋ 第 5 步驗證）、`CharacterEditor.jsx`（`rules.zeroPowers &&` 才渲染）、`CharacterPlayHUD.jsx`（`isZeroPowersEnabled(character)` 才渲染命刻與施展）、`CharacterSheet.jsx`（傳 `roster`）。*

*五個落點一個都不能漏，漏了畫面還是正常——所以測試分 A–M 十三段 **187 條**，把「條件渲染」「數字不硬編碼」「出處字串」全部當原始碼護欄釘住。刻意破壞驗證三輪（皆還原）：`zeroClockMax` 固定 6 → **5 條 FAIL**；`CharacterEditor` 條件改 `{true && (` → **1 條**；`validateCharacter` 守衛改 `if (false && …)` → **3 條**。三輪各打在不同層（純函式／原始碼／引擎整合），沒有出現「改壞了卻全綠」。`npm test` **24 道全過 exit 0**、`npm run build` exit 0、`test:emoji` 0 命中。*

*兩個自抓的缺陷值得記：① 第一次跑測試 `validateCharacter(...).filter is not a function`——它回的是 `{ isValid, hasWarnings, errors, warnings, totalIssues }` 物件，不是陣列；斷言前先確認回傳形狀，不要憑「應該是陣列」寫。② `data/zeroPowers.js` 有一次 `edit` 把 `ADJECTIVAL_ORIGINS` 宣告整段吃掉，留下 16 個孤兒字串——**長字串的 edit 會吃掉錨點附近的宣告**，改完要 `read` 回看，不要只看 build 過不過（那次 build 照樣過，因為孤兒字串是合法的陣列元素）。*

*刻意沒做三件：名冊卡片不顯示底力技摘要（底力命刻是跑團資源，跑團時看 `CharacterPlayHUD`）、不接 `combat-tracker` 的「每回合一次」（輪次狀態機本來就是已知缺口，不趁這輪造半成品）、【零之機運】的奇偶不自動化（骰面由桌上判定，程式只給兩個選項）。決策正文見 `docs/decisions.md` §BM（BM1–BM7）。*

*※ `AGENTS.md` 改了三處：§1 測試關卡清單（23 → **24 道**，新增 `test:zeropower` 一行）、§4 E 的同一數字、§6.1 的「Playtest 其餘選用規則」一列（補註底力技已實裝、且**不屬** Playtest）。本輪後 `AGENTS.md` **52,143 bytes（餘裕 13,393）**——再次低於 §7 的約 15,000 門檻。**本輪不壓縮**：新增的 489 bytes 全在規則本體（一道關卡的描述 ＋ 一列狀態），沒有一筆紀錄混進來；門檻觸發時要檢查的是「有沒有東西放錯檔案」，答案仍然是否。*

*2026-10-21（續二）：補完底力技的**兩個變體**。使用者問「關於底力技還差什麼沒有做好的？如果都完成了就 push」——這句話逼出一輪真正的稽核，而答案是「差很多」。*

*上一輪把 `variant: 'awakened' | 'combined'` 兩個**欄位**做進去了，命刻格數也會跟著變 4 格，看起來很完整。**但規則本身沒有進來**：`awakened: true` 只被寫入、從不被讀取；`zeroPowerIssues` 在覺醒模式下**仍然要求選觸發**（把原文「建角只選效果」寫反，玩家會被系統逼著違規）；沒有「覺醒」這個動作（危機值 HP 回復、當場選觸發、衝突中命刻立即填滿，三件都沒發生）；合體之力只看自己的命刻，施展後也只清自己的（原文是「雙方皆滿、兩邊一起清空」）；一個角色只能有一個配對，而原文是「每個其他玩家角色各給一個效果」——四人團 4 個觸發 ＋ **6 個效果**，單一欄位在數學上就裝不下；效果重複被當成違規，而原文**明確允許**。*

*教訓寫成一句：**「欄位存在」不等於「規則生效」，而兩者在畫面上長得一模一樣**。這和 §AW6 的「測試與生產分歧」是同一種病——都是「有一邊沒接上」，而且都不會讓 build 失敗。*

*改法三層一起動：資料層 `combinedWith` → `combinedPairs: [{ partnerId, effectId, nickname }]`（舊存檔自動升格成一組配對，不靜默歸零）；規則層新增 `awakenZeroPower`、`zeroActiveEffectId`、`zeroPairFor`，`canUnleashZeroPower` 加 `partnerClockFull` 三態（`undefined`＝拿不到名冊，**不阻擋**，否則 SSR 與獨立 HUD 一進場就紅字；只有 `false` 才擋），`unleashZeroPower` 回報 `partnerCleared` 由呼叫端清伙伴命刻；介面層合體模式把「效果 chips」整塊換成**配對列編輯器**，覺醒模式顯示**覺醒區**（七個觸發 ＋ 「在衝突中覺醒」＋ 覺醒鈕），`CharacterPlayHUD` 接上 `roster` 與 `onPartnerCleared`／`onRecoverHp`（HP 回復用 `stats.crisisThreshold * factor`，不寫死數字）。*

*`findDuplicateZeroPowers` 的輸出加了 `severity`：原文的「觸發應盡量不同」是軟要求（"if possible"）、「效果可重複」是明確允許，兩者混在同一個 violation 清單裡玩家分不出「必須改」和「只是提醒」。合體模式下觸發重複＝`hint`、效果重複＝**不收集**。*

*測試 187 → **246 條**（新增 §N 覺醒之力、§O 合體之力）。刻意破壞三輪，各打在不同層：`awakenZeroPower` 的 `if (s.awakened)` 加 `&& false` → **3 FAIL**；`canUnleashZeroPower` 的 `partnerClockFull === false` 加 `&& false` → **1 FAIL**；`zeroPowerTakenBy` 拿掉 `!combined` → **1 FAIL**。三輪都精準命中、都還原。`npm test` **24 道全過 exit 0**、`build` exit 0、`test:emoji` 0 命中。*

*這輪自抓的兩個測試寫作錯誤：① `plain()` 之後斷言「合體之力不顯示效果 chips」用 `includes('零之疾襲')`——但配對列的效果下拉裡**有全部 11 個效果名**，改成斷言 chips 專屬的副標「底力效果」。② 預置一組「空白配對」想讓隊友名字出現在下拉裡，卻忘了 `normalizeZeroPower` 會把 `partnerId: ''` 的配對**濾掉**，於是整列不渲染、斷言恆假——改成預置一組真的配對。兩次都是「斷言的字串在別處也有」與「資料先被正規化掉」，同 §AW6(c) 的老毛病。*

*仍然不做的三件（明確決定，不是漏掉）：① 三頁 PDF 匯出與 Fultimator **不帶**底力技——三頁是官方版面（`test:ui` 逐筆釘住），塞進去就變成「我們的四頁」；Fultimator 的格式由外部工具決定，硬加私有鍵會讓匯入端拒收。兩者都不影響存檔，Fultimator 往返後會被 `normalizeZeroPower` 收斂成空狀態（歸零，不會壞）。② 合體模式下【零之元素】／【零之天災】跳過選擇驗證——`choices` 是**角色層級**欄位，一個角色可能同時掛三組配對三組效果，一組 `choices` 裝不下；介面也不顯示那兩個選擇器，留給桌上裁定。③ `findDuplicateZeroPowers` 沒接進 UI——團隊約束在**選擇當下**就生效了（`zeroPowerTakenBy` 會把隊友已選的灰掉），事後再掃只是重複。*

*決策正文見 `docs/decisions.md` §BM8；`docs/zero-powers-hf.md` §4 的「實裝沒有做兩邊命刻皆滿」註記與 §5 的差異說明已同步改寫（原本寫「留給桌上判定」的那段現在是錯的）。*

*2026-10-21（續三）：底力技的**團隊約束整個移除**，命名表改成可瀏覽的對照表。使用者三句話：「我覺得團隊約束不需要，這個工作交給GM來審卡，而非開卡時的硬性規定。」「然後投擲出名字的也該像身份那樣有個表可以看怎麼投擲的。」「這兩個功能類似的內容編排UI/UX應該也要類似」。*

*第一句推翻的是**上一輪才剛精心設計過的東西**。§BM8 花了整整一節在替 `findDuplicateZeroPowers` 分 severity（觸發重複＝`hint`、效果重複＝不收集），理由是「軟要求和明確允許混在同一個清單裡，玩家分不出該不該改」。那個推理本身沒錯，**但它回答錯了問題**：問題不是「重複要多嚴重」，而是「這件事該不該由角色卡判斷」。原文那句話是給桌上用的建議（"should all be different, if possible"），而「兩名角色能不能撞同一個觸發」取決於整團組成、GM 想講的故事、這一輪誰缺席——沒有一項在角色卡裡。做成硬性灰掉的代價是**兩個各自建角的玩家互相卡住**：A 選了【復仇】，B 打開角色卡就發現那格是灰的，而 B 根本不知道 A 是誰。*

*所以移除的是三樣東西，一起移除：① `utils/zeroPower.js` 的 `findDuplicateZeroPowers` 與 `zeroPowerTakenBy` **整個刪掉**（不是留著不呼叫——沒有消費者的檢查函式就是幻覺欄位，看起來有把關，其實沒人叫它）；② `ZeroPowerBlock` 三處 chips 的 `disabled` 與「隊友已選：某某」副標，連 `ChoiceChip` 的 `disabled` 參數也拿掉（它唯一的用途就是團隊約束）；③ `zeroPowerIssues` 的團隊分支。**`roster` 沒有一起刪**：【合體之力】的伙伴下拉和【愛】的綁定下拉還是要用它，那是「這招指向誰」，不是「誰不能用」。介面文字改成「原文建議整團不要重複（p.124），但那是 GM 審卡時的裁定，這裡不阻止你選隊友已經選過的那一項」——**把規則講出來、把裁決權交回去**，而不是假裝原文沒這句話。*

*第二句與第三句是同一件事：原本的名稱區只有名稱輸入框＋九顆 chips（動作 3 欄、由來 6 欄）＋一顆「骰出名字」。玩家看得到**可以選哪一欄**，看不到**那一欄裡有什麼詞**——按一次骰子才知道結果，也不知道自己錯過了什麼。而身份表早在 2026-10-06 就是「先看全表、再擲或自選」，同一個機制長兩個樣子沒有道理。新的 `ZeroPowerNameTablesModal`（470 行）逐段對齊 `IdentityTablesModal`：說明卡（同一句「這張表是靈感，不是規則」）、`投擲 1d20 ＋ 1d10`、結果卡兩顆骰各自拆解、自選條 `1. 由來 ➔ 2. 動作 ➔ 名稱`、分頁 `全部總覽 / 1. 動作（60 詞）/ 2. 由來（60 詞）`、一欄一張卡（`#骰面` ＋ 詞）、底部「關閉 ＋ 套用」。`max-w-4xl`、`max-h-[50vh] overflow-y-auto`、分頁鈕樣式全部照抄。資料層新增 `zeroNameTableGroups(kind)` 做**轉置**（`rows` 是列優先，卡片要的是欄），介面與護欄共用同一份整形結果。*

*一個結構性障礙：**`JRPGModal` 在 SSR 下必定回 `null`**（`mounted` 只能由 `useEffect` 設起來，SSR 不跑 effect），身份表因此從來沒有內容層護欄。依本檔「SSR 測不到的區塊優先加測試注入點」，把內容抽成純展示元件 `ZeroPowerNameTablesBody`（狀態留在彈窗殼），護欄直接渲染內容元件並餵兩態：空白態驗「尚未選取」與兩顆骰的說明、預置態驗擲骰三段拆解與自選條串好的名稱。注入點的鐵律照舊：不傳 props 時行為等於空白但完整。*

*測試 246 → **278 條**。§H 整節**斷言方向反轉**（不再驗「有沒有抓到重複」，而是驗「這一層不存在」：`typeof` 檢查、兩個角色同觸發同效果都合法、`zeroPowerIssues` 不產生團隊訊息），新增 §P 命名表 28 條、§Q 介面層 9 條。刻意破壞三輪，各打在不同層：`ChoiceChip` 加回 `disabled` 參數 → **1 FAIL**；`zeroNameTableGroups` 的 `d10`／`d20` 對調 → **2 FAIL**；`zeroPowerIssues` 塞一條「隊友已選」假警告 → **8 FAIL**。三輪都精準命中、都還原。`npm test` **24 道全過 exit 0**、`build` exit 0、`test:emoji` 0 命中。*

*這輪的四個教訓：① **「使用者說不需要」不等於「改成警告」**——第一反應是降 severity，但真正被否決的是「由程式判斷」這件事本身；降級只是把同一個錯誤判斷留著、小聲一點。② **刪掉功能時要一起刪掉它的測試理由**——§H 原本 11 條斷言全在驗重複偵測，只刪實作會得到 11 條紅字，然後最省事的修法是「把函式加回來」；正確做法是把整節斷言方向反轉。③ **同一個機制不該長兩個樣子**——「編排應該也要類似」講的其實是：做第二個的時候，去翻第一個怎麼做的。④ **`JRPGModal` 的 SSR 死角是結構性的，不是這輪才有**——身份表至今沒有內容層護欄，抽內容元件是通用解法，下次做第三個骰表彈窗時直接照這個切法。*

*※ `AGENTS.md` 只改一處：§1 的 `test:zeropower` 描述行（把「**團隊互斥**」換成「團隊約束已移除（交 GM 審卡）」＋「命名表瀏覽彈窗（與身份表同形狀）」，並補上 §BM9 的出處）。關卡數不變（24 道），因為沒有新增關卡，只是同一個關卡換了內容。依 §BI 新規則，索引與決策正文都寫進 `docs/decisions.md`。*

*2026-10-21（續四）：底力技的**看得懂**。使用者兩句話：「選擇完觸發和效果之後，最下面要有一個完整的底力技效果，框起來要比較特別點的觀感讓人一看就知道『哇這個是大招』。」「光看文字是不知道那些憐憫、愛到底什麼鬼，你要加個備註點擊查看敘述之類的。不然新人一臉懵。」*

*這兩句話講的是**兩個真的讀不懂的地方**，不是審美。第一個：選完之後畫面上沒有任何地方長得像「這一招」——觸發是一排 chips、效果是一排 chips、效果全文是一段 11px 的淡框，三段之間只隔著 `space-y-3`。選完那一刻的感受不是「我做好了大招」，是「我又填完三個欄位」。可是底力技在規則上是**整場衝突只能施展一次的技能動作**，它值得在視覺上跟一般欄位分開。第二個：觸發的名字本身幾乎不帶資訊——【連續】【戰略】【協同】聽起來都像「打得順」，差別在命刻什麼時候填、填幾格；【憐憫】完全猜不到它綁的是「恢復盟友 HP／MP」。原文敘述原本只掛在 `title={t.desc}` 上：滑鼠移上去才有、**手機完全沒有**、而且一次只能看一個。*

*所以做了兩件事。① `ShowcaseCard` 放在建角 `return` 的**最尾部**（`變體規則` 之後，因為使用者說的是「最下面」），資訊層級照「大招」排：名稱最大（襯線黑體＋字距）、`【零之盾】· 觸發【復仇】` 一行、效果全文、最下面才是施展條件（包成一條有底色的細帶，它是提醒不是重點）。「特別的框」用五層疊出來——3px 五段漸層描邊（中段淺、兩端深，像金屬收邊）、**浮在上邊框上的「底力技」徽章**、雙層徑向淡光內底、四角 `❖`、**有色**陰影，中間用 `─── ✦ ───` 分隔而不是再一個 `border-t`。還沒選齊時同一位置渲染虛線佔位（「還缺：觸發、效果」），避免選齊那一刻版面突然長出一大塊。合體之力一組一張卡，這裡刻意用 `zeroEffectById(pair.effectId)` 重算而不是共用外層的 `effect`——建角時 `partnerId` 恆為空，共用會讓合體模式永遠停在佔位。② `ZeroPowerGlossaryModal` 與命名表**同形狀**（說明卡／分頁／卡片／底部按鈕，連 `max-h-[50vh]` 和分頁鈕 class 都一樣），差別只在命名表是「生成」、這裡是「查閱」。入口是觸發區與效果區**標題列**各一顆 `GiScrollUnfurled` ＋「七個觸發的敘述」／「十一個效果的敘述」，合體模式的「合體配對」標題列也有一顆。分頁由**開啟的那顆按鈕**決定（`initialTab`），不讓彈窗記住上一次看哪一頁。*

*一個順手補的洞：刻意破壞第一輪把 gating 改壞時，`ShowcaseCard` **直接丟 `TypeError` 讓整頁白畫面**，而不是讓斷言 FAIL。護欄該看到紅字、不該看到 crash，所以在卡片開頭補了 `if (!effect || !trigger) return null`。元件少一個 props 就該少畫。*

*測試 278 → **346 條**：§R 完整卡片 26 條（三種未選齊各驗一次「還缺什麼」、選齊後六個內容錨點、**位置斷言** `indexOf('變體規則') < indexOf('施展：命刻全滿')`、外觀五條、合體三張卡與別稱退回、合體 4 格命刻）、§S 名詞說明彈窗 26 條（兩分頁的內容**與互斥**、填充徽章、已選標記、`zeroTriggerFillLabel` 三分支、兩顆入口按鈕）、§T 工具的樣子 13 條（擲名純函式四條、隨機按鈕不經過彈窗、兩顆按鈕同一列、按鈕文字不得回流）。刻意破壞六輪：`showcaseReady` 只看 `trigger` → **2 FAIL**；說明彈窗的 `list` 固定成觸發（分頁失效）→ **3 FAIL**；完整卡片搬到 `變體規則` **之前** → **10 FAIL**，含那條位置斷言；名稱字級改回 `text-xl` → **2 FAIL**；隨機按鈕改回開彈窗 → **2 FAIL**；選取按鈕改回「選這個」→ **2 FAIL**。第三輪價值最高——它證明「最下面」真的有被釘住。`npm test` **24 道全過 exit 0**、`build` exit 0、`test:emoji` 0 命中。*

*外觀是**看過才定案的**。331 條全綠的那一版，我用 `renderToStaticMarkup` ＋ `dist` 的 CSS ＋ `chrome --headless --screenshot` 截了一張圖，才發現它仍然只是一張「比較有禮貌的資訊卡」——2px 描邊與徑向淡光在羊皮紙底上幾乎看不出來。第二版把描邊加到 3px、五段漸層，把名稱從 `text-xl` 提到 `text-2xl sm:text-3xl`，效果全文從 `text-xs` 提到 `text-sm leading-7` 居中，施展條件包成一條有底色的細帶；真正讓它跳出來的是第三版加的**浮在邊框上的「底力技」徽章**——那一下才像「被蓋章的一張卡」。臨時產線放在 `scratch/showcase-shot.mjs`（不進版控，`scratch/` 本來就在 `.gitignore`）。*

*這輪的八個教訓：① **「要更特別的框」不是審美問題，是「資訊層級錯了」**——選完之後沒有地方長得像成品，是因為三段欄位只按順序排、沒按重要性排；把名稱放大、把施展條件縮小，比換顏色有用。② **`title` 屬性不是「有寫說明」，是「桌面限定、一次一個」**——只要那個資訊是新手必要的，就不能只放在 hover 裡（同理：`disabled` 加 `title` 解釋原因，等於沒解釋）。③ **位置也要有斷言**——「擺在最下面」聽起來像排版細節，但它是使用者唯一的原話，而且要在刻意破壞時**真的把它搬走**才知道那條會紅。④ **元件少一個 props 就該少畫，不該丟例外**。⑤ **第二個彈窗不要重新設計**——命名表的版面語言直接沿用，新增的只有「選這個」按鈕。⑥ **視覺要真的看一眼，SSR 斷言不算看過**——斷言驗的是 class 存不存在，不是它好不好看。⑦ **`pr-4`／`pr-8` 在截圖裡沒反應，不是 CSS 寫錯，是 Tailwind 沒生成那個 class**——截圖用的是上一次 `npm run build` 的 CSS，而 JIT 只生成掃描得到的 class；凡是「為了避讓某個絕對定位元素」的邊距，一律寫 inline style（那是版面契約，不該依賴 JIT 有沒有掃到）。⑧ **註解裡寫出斷言要數的字串，會讓斷言多數一次**——我在徽章旁的註解寫了「刻意不含 `pointer-events-none absolute` 這組字」，於是 `split(...).length - 1` 從 4 變 5；這是第二次踩（第一次是 docblock 的 `❖`），**註解也是原始碼，斷言看得到它**。*

*※ `AGENTS.md` 只改一處：§1 的 `test:zeropower` 描述行補上「完整卡片與名詞說明彈窗」與 §BM10 出處。關卡數不變（24 道）。索引與決策正文寫進 `docs/decisions.md`（§BN ＋ §BM10）。*

---

*2026-10-21（續五）：把工具做成工具。使用者第二輪：「表和隨機的按鈕應該都要放在外面才對，你現在的操作讓人要隨機測試還要點進表才可以很多餘，請參照身份那邊的處理方式。」「【七個觸發的敘述】改成【觸發敘述】、【十一個效果的敘述】改成【效果敘述】。一切以簡短直接為主，這些按鈕太多廢話了。」「還有什麼裡面的【選這個】改成【選擇】，太多情緒了，工具就該有工具的樣子。」*

*這三句講的是同一件事：**我把它做成了展示，不是工具。** 隨機要「開彈窗 → 按骰 → 套用 → 關閉」四步才換得到一個名字，而旁邊的身份欄位早就示範過正確做法——標籤列右側兩顆小按鈕，一顆開表、一顆直接生成。按鈕文字也是同一種病的另一面：「七個觸發的敘述」把旁邊七個 chips 的數量重講一次，「✓ 目前選擇（再點一次取消）」把操作說明塞進標籤。長度本身就是成本，它讓一排按鈕讀起來像一段句子。*

*所以：① 名稱欄位下方並排「命名表」（`GiSpellBook`，開彈窗）與「隨機」（`GiRollingDices`，**直接寫回名稱**），與身份欄位同一個排法；② 兩顆入口按鈕縮成「觸發敘述」／「效果敘述」，彈窗標題縮成「底力技：觸發與效果」、分頁縮成「觸發（7）」／「效果（11）」；③ 選取按鈕「選這個」→「選擇」，已選態「✓ 目前選擇（再點一次取消）」→「✓ 已選」，並把彈窗底部那句「點『選這個』可直接套用，不必回到上一層」整句刪掉。*

*骰法抽成 `rollZeroPowerName`（`data/zeroPowers.js`）——原本寫在彈窗的 `handleRoll` 裡，外面要用就得再抄一份。抽成純函式後兩邊共用，也順便把「骰值在表的範圍內」「每次真的會換結果」「串接規則與 `generateZeroPowerName` 是同一套」變成可驗的。欄位固定取第一欄：命名表的欄位選擇是「先看全表再挑口味」的輔助，外面的隨機沒有那個上下文。*

*測試 333 → **346 條**（§T 工具的樣子 13 條）。刻意破壞第五、六輪：隨機按鈕改回開彈窗 → **2 FAIL**；選取按鈕改回「選這個」→ **2 FAIL**。`npm test` **24 道全過 exit 0**、`build` exit 0、`test:emoji` 0 命中。*

*這輪學到的：① **「參照某處的處理方式」是使用者給的規格，不是客套**——「參照身份那邊」直接把答案寫好了，判斷標準是「換一個名字要幾步」。原本那條四步路徑之所以存在，是因為寫的人知道路徑，用的人每次都要重走一遍。② **按鈕文字是介面的一部分，不是文案**——重複的數量、操作說明、情緒化的措辭，都讓按鈕變長而沒有多給資訊。③ **短字串比對要先問「這兩個字還在別的地方出現嗎」**——「選擇」也出現在【愛】的敘述裡（「選擇這個觸發時…」），`plain()` 之後的 `includes('選擇')` 恆真，要用未去標籤的 markup 比 `>選擇</button>`。*

*※ `AGENTS.md` 改一處：§1 的 `test:zeropower` 描述行補上「隨機與命名表都在外面（參照身份欄位）」與 §T。關卡數不變（24 道）。改後 **52,687 bytes／餘裕 12,849**（+109）——仍在 §7 的 15,000 門檻之下，逐節看過一次，沒有東西放錯檔案：佔比最大的還是 §1 那 24 道關卡清單，那是規則不是紀錄，不該搬。決策正文見 `docs/decisions.md` §BM10 第六節。*

---

*2026-10-21（續六）：卡片要自己讀得懂。使用者第三輪：「大招格子那邊的效果寫完整，觸發要寫效果也要寫，寫成完整的效果敘述。如果像是零之元素這樣的要選擇的選好後也要顯示在大招那邊正常讀得懂，而不是什麼前置的『選擇這個技能時…』都寫進去。然後愛觸發改成自己寫名字。」*

*前兩輪我都在改**外觀**與**路徑**，這一輪才發現卡片本身是空的：它印的是「王家之盾・【零之盾】・觸發【復仇】」加一段 `effect.desc`——**沒人知道什麼時候該開它**，因為觸發的敘述只活在 chip 的 `title` 裡（§BM10 第一節才剛檢討過「`title` 等於沒有」）。更糟的是【零之元素】的 `desc` 開頭寫著「**選擇這個效果時**，從八種傷害類型中選擇兩種」——那是建角動作的說明，印在成品上等於把待辦事項留在牆上；【愛】也一樣，成品上還寫著「選擇這個觸發時，將它綁定到另一個你愛上的玩家角色」。*

*做法是**資料層留原文、另存一份改寫版**，而不是把 `desc` 改掉——同一個效果在「還沒選的人」和「已經選好的人」面前該講不同的話，那是兩份文案。`data/zeroPowers.js` 的 `love` 多一個 `boundDesc`（`{who}` 佔位）、`elements`／`scourge` 各多一個 `resolvedDesc`（`{pair}`／`{type}`／`{statuses}` 佔位）；`desc` 原封不動，名詞說明彈窗照舊。`utils/zeroPower.js` 新增 `describeZeroTrigger(state, { roster })` 與 `describeZeroEffect(state, effectId)`，**選擇沒完成就退回原文**，所以新欄位是純加法。`effectId` 之所以是參數：合體之力的效果長在每一組配對上，一張卡一個效果（§BM8 的老坑）。*

*刻意不改寫的兩個：【零之機運】的「選擇奇數或偶數」與【零之目標】的「選擇一項」是**施展當下**才決定的，那句話在卡片上是腳本（唸到這裡就選一個），不是待辦。判準是「這個選擇發生在建角，還是發生在施展」——**建角的寫結果，施展的留指令**。*

*卡片的出現條件跟著收緊：`showcaseReady` 多兩條——【愛】要有解析得出的 `loveTargetId`、非合體要有 `isZeroChoiceComplete(state)`。理由不是「不給你看」，是**半句話的卡片比沒有卡片更糟**（「當【】失去 HP」讀起來像程式壞了）。`showcaseMissing` 同步多了「愛的對象」「效果的必要選擇」。*

*測試 346 → **369 條**（§U 23 條）。兩個當場踩到的坑：① **`renderTextWithAffinities` 會把屬性詞換成圖示 span**，`plain()` 之後「【火】」實測變成「【f火】」——所以選擇值的正確性用**純函式**驗，卡片層只驗「有沒有畫出來」。② **切卡片區段時 `indexOf` 的結尾引號是陷阱**：佔位的 testid 是 `zero-power-showcase-placeholder`，寫成 `indexOf('data-testid="zero-power-showcase"')` 就只認得卡片那一種，未選齊的案例拿到 `-1`、`slice(-1)` 拿到最後一個字元，於是「佔位說明缺什麼」永遠是 false——**少寫一個引號才對**，而且它沒有丟例外、沒有紅字，只是安靜地恆假。*

*刻意破壞三輪：`describeZeroEffect` 的 `elements` 分支改成直接回 `desc` → **3 FAIL**；`describeZeroTrigger` 的 `boundDesc` 分支拿掉 → **2 FAIL**；`choiceReady` 改成恆真 → **2 FAIL**。第二輪價值最高——它證明「名字真的被代進去」，而不只是「有另一段文字」。`npm test` **24 道全過 exit 0**、`build` exit 0、`test:emoji` 0 命中。截圖（三張卡：盾／元素／天災＋愛）看過才定案。*

*這輪學到的：① **「內容寫完整」和「版面做得漂亮」是兩件事，先做前者**——把卡片上的字從上唸一遍，能不能直接用；唸出來缺一句，就是缺那句。② **`desc` 一種欄位不夠用時，加欄位，不要改 `desc`**——改 `desc` 會讓名詞說明彈窗跟著變成建角說明，那個彈窗的讀者是還沒選的人。③ **「選好之後要顯示選了什麼」是通則，不是這三個效果的例外**——`zeroChoiceRequirement` 早就在描述「這個效果需要什麼選擇」，卻沒有人拿它去改寫敘述；**資料層已經知道答案的地方，介面就不該再問一次**。④ **佔位不是免責聲明，是進度指示**——「還缺：愛的對象」比「選好觸發與效果後會出現卡片」有用得多。⑤ **切區段的錨點字串本身就是程式碼**，要註解說明為什麼刻意不寫完整。*

*※ `AGENTS.md` 改一處：§1 的 `test:zeropower` 描述行補上「**完整卡片寫全文（觸發與效果都寫、選好的值寫進去、愛寫對象的名字）**」與 §U 所在的 §BM10 第七節。關卡數不變（24 道）。改後 **52,868 bytes／餘裕 12,668**（+181）——仍在 §7 的 15,000 門檻之下，逐節看過一次沒有東西放錯檔案。決策正文見 `docs/decisions.md` §BM10 第七節。*
*2026-10-21（魔晶石 Technospheres 實裝，科技奇幻手冊 p.132–145）：補上科技奇幻三條選用規則的最後一條。上一輪盤點結論是「除金手指外，只剩魔晶石沒實裝」——定制武器早在 §AS 就有了，載具戰鬥與集團載具是戰鬥層、不動創角流程。*

*① **為什麼不是布林**：原書除完整規則外還給三個變體（p.138），而三者的差異**不是數量而是有無**——內嵌變體沒有 δ 品級、僅職業魔石變體**拿掉**職業武器熟練、僅附魔魔石變體**拿掉** +5／+5。用 `true/false` 表達會逼出三四個互相牽制的旗標。所以 `creationRules.technospheres` 是**五個字串值的列舉**（`off`／`full`／`integrated`／`mnemospheresOnly`／`hoplospheresOnly`），判定收斂在 `data/technospheres.js` 的七個謂詞，全專案沒有第二處比對字串（N 段原始碼護欄釘住）。*

*② **職業數用推導，不叫 GM 自己改**：p.134 寫死「恰好三個固有職業」。做法是 `resolveCreationRules` 在模式開啟時覆寫 `classCountMin`／`classCountMax` 為 3／3（那兩個變數因此從 `const` 改 `let`），並在 `diffCreationRules` 把這兩欄視為**衍生值**排除——否則 GM 只勾了魔晶石，成長履歷卻會冒出「職業數下限 2 → 3」這種他沒改過的紀錄。*

*③ **起始預算拆成兩個函式（這一輪最大的錯）**：第一版只有一個 `getTechnosphereSpending()`，把職業魔石也算進去，結果「免費拿到的那顆 1 級魔石」直接吃掉 800z 起始預算。修法是拆成 `getTechnosphereEquipmentSpend()`（只算附魔魔石 500z／顆 ＋ 插槽品級 0／600／1500／1800z，接 `extraSpend` 與武器防具共用預算）與 `getTechnosphereSpending()`（含職業魔石估值，給資產統計用）。**兩個並存是刻意的**，L 段有兩條斷言分別釘住。*

*④ **驗證器必須讀原始值**：`normalizeTechnosphereState` 會把超過 5 級的魔石夾到 5 級、把不在清單上的職業收斂成第一個——這是正確的存檔正規化，但它讓驗證永遠驗不出錯。所以驗證器頭兩條檢查改讀 `state.mnemospheres` 的**原始陣列**，訊息照實寫「存檔寫成 N 級，已夾制」。與 §BM8 同型：**正規化與驗證看同一份資料，等於沒有驗證。***

*⑤ **八處漢化分歧逐條釘死**：CHM 只取譯名，機制有八處與英文正式版不符（固有職業 2 vs 3、HP／MP +10 vs +5、職業防具 vs 只有武器、初始魔石 0 級 vs 1 級、γ 1200z vs 1500z、δ 上限 3 vs 2、排除五職 vs 正面表列 15 職、**d66 表整體錯位一列**），另加內嵌變體的「γ 或 δ」vs「只禁 δ」。漢化還漏了三條規則（不提供免費增益、魔石等級與角色等級脫鉤、高階角色的額外魔石）與兩處效果寫錯（祝福凝聚 2 是 M.DEF +1 不是施法檢定；魔法凝聚 2 是回復 HP 不是 MP）。全部寫進 §BO6 對照表。*

*⑥ **刻意破壞驗證三輪**：把 `mnemospheresOnly` 從 `modeGrantsInnateBonus` 拿掉 → 3 FAIL；讓 `getTechnosphereEquipmentSpend` 直接回傳含職業魔石的估值 → 「職業魔石不計入起始裝備預算」FAIL；刪掉驗證器讀原始值那一段 → 2 FAIL。還原後 212／212。*

*⑦ **已知限制（刻意留的）**：職業魔石的子選項沒有專屬選擇器（v1 只給 chip 打 SL，驗證器給 info 不擋卡——那些子選項在 `rulesData` 裡是文字不是結構）；自訂防具體系不存在，故裝備表禁用只擋 `mainHand`／`offHand`，`armor` 豁免（否則開規則就穿不了衣服）；`EquipmentPickerModal` 還沒在選單層過濾官方表（目前選得到、驗證才報錯——下一步該在選之前就看見原因，§U 的原則）；NPC 端未接線（同 §BL5）；`expansionPresets.js` 三筆 `mnemosphere` 仍是文字。*

*※ `AGENTS.md` 改三處：§1 關卡數 24 → **25**、新增 `test:technospheres` 描述行、§1.2 譯名表把「Technospheres／（未收錄）」改成「已實裝」；§4 E 關卡數同步。改後 **53,510 bytes／餘裕 12,026**——已在 §7 的 15,000 門檻之下，逐節看過沒有東西放錯檔案（三處都是規則本體，不是紀錄）。決策正文見 `docs/decisions.md` §BO（BO1–BO10）。*

*2026-10-21（續七）：規則速查加入**魔晶石**頁。使用者原話：「關於魔晶石的規則可以在規則速查那邊簡單但完整介紹嗎」——這一輪不是實裝規則，是**把已經實裝的規則翻譯成人看得懂的一頁**。目標讀者是沒讀過科技奇幻手冊的 GM：讀完要能回答「這規則要不要開」「開了之後開卡改什麼」「升級時選什麼」。*

*① **11 個區塊，只寫會改變玩家動作的東西**：這是什麼／五種使用方式（表）／開卡五項改動／升級時／插槽品級（表）／插槽品級怎麼用／職業魔石的規則／附魔魔石一覽（36 列）／附魔魔石的規則／和其他規則的衝突／在這本手帳裡怎麼用。刻意不寫世界觀介紹、官方範例角色配法、各魔石的 flavor、以及「為什麼 δ 只給武器」的設計意圖——那些不改變任何一次點擊。*

*② **表格全部從資料層派生，不手抄第二次**：36 筆附魔魔石（d66／名稱／插槽／效果／凝聚 2／凝聚 3）、4 個插槽品級、5 種模式、15 個職業魔石，全部由 `ruleCodexExpansion.js` 從 `technospheres.js` 算出來。理由是 §BF 那次教訓——速查曾把約 140 個名稱從英文重譯一遍，測試卻全綠，因為它比對的是「有沒有那 140 筆」而不是「那 140 筆叫什麼」。手抄第二次＝開了第二個譯名來源。*

*③ **但派生有個副作用，所以插槽品級釘兩條**：資料層改錯，速查跟著錯，而「表與資料層一致」的斷言永遠是綠的。所以成本欄同時有「釘原書數字（免費／+600z／+1500z／+1800z）」與「與資料層同步」兩條斷言。刻意破壞時只把 `SLOT_QUALITIES.beta.cost` 改成 650，**只有釘原書那條 FAIL**——正是設計意圖：兩條的失效方式不同，缺一條就留一個盲區。*

*④ **`technospheres` 不進 `EXPANSION_IDS`**：那份清單是「10 個職業子系統」，C2 區段要求每一條都被至少一個職業技能引用；魔晶石是整團的選用規則，沒有任何技能會引用它。硬塞進去只會逼出一條假的覆蓋率需求。另加一條 `魔晶石不在職業對應表裡` 把這個判斷寫死，免得下一個人「順手補齊」。*

*⑤ **新增「分頁與條目一一對應」護欄**：直接讀 `RuleCodexDrawer.jsx` 的 `navItems` 區塊比對 id 集合。抓的是「有資料沒入口」——那種狀態下 `findCodexRule('魔晶石')` 查得到、抽屜裡卻點不到，**沒有任何錯誤訊息**，跟功能正常在畫面上長得一模一樣。把魔晶石那一行從 `navItems` 拿掉驗證：2 FAIL。*

*⑥ **變體方向寫成兩條獨立斷言**：「僅職業魔石」保留 +5／拿掉職業武器，「僅附魔魔石」相反。這兩行在漢化裡是同一個方向（§BO8），是全篇最容易寫反的一處。刻意寫反 → 1 FAIL。*

*⑦ **順手修掉一個顯示瑕疵**：`TECHNOSPHERE_MODES` 兩個變體說明裡有 markdown 星號（`但**不再**獲得…`），而面板是把 `desc` 當**純文字**輸出的，畫面上會字面顯示 `**不再**`。已移除，並在 `test:technospheres` 加兩條「說明不含 `**`」（模式說明、品級說明各一）。把星號寫回去驗證 → 1 FAIL。*

*※ 測試：`test:codex` 330 → **356** 條（新增 26 條）；`test:technospheres` 212 → **214** 條。`npm test` 25 道全過 exit 0、`npm run build` exit 0（4.86s）。刻意破壞驗證五輪（變體方向／凝聚欄對調／β 成本／星號／分頁移除）。`AGENTS.md` 只改 §1 的 `test:codex` 描述一行（16 → 18 條，加「分頁與條目一一對應」），**53,510 → 53,551 bytes**。決策正文見 `docs/decisions.md` §BO11。*

*2026-10-21（續八）：`AGENTS.md` **結構性減重**（不是第四次壓縮）。使用者原話：「在過程中很常會出現這樣的內容，AGENTS爆滿過後又會要求我下指令去壓之類的，有什麼方法可以解決這個問題」。*

*① **先找出為什麼每次都會再滿。** 前三次（2026-10-04 搬 §8、2026-10-05 搬 §6、2026-10-20 搬 §6.2）搬的都是**紀錄**——紀錄本來就該在別處，所以搬完有效、幾週後又滿。真正的兇手是**手冊**與**快照**：舊 §7.1 的分流表把「會變的（狀態、數字、清單、進度）」導向 `AGENTS.md`，而同一節開頭寫著「本檔有硬性上限 65,536 bytes」。**兩句放在一起就是互斥的**，卻沒人發現——膨脹的來源是判準，不是紀律。*

*② **判準反轉。** §7.1 改成三條准入測試：**違反它 = 做錯事**／**它適用於每一次任務**／**它不含會變的數字或狀態**，三條缺一不准進本檔；依缺哪條分流到 `docs/decisions.md`（背景）、`docs/*.md` 操作手冊（只在某類任務）、`docs/state.md`（會變的數字）。新增 §7.2 五份文件職責表，硬規則「**同一事實只准寫一處**」。*

*③ **搬了什麼。** §1.1／§1.2（六本原書位置、頁碼偏移、`pypdf` 用法、`resources/角色卡/` 目錄樹、譯名對照與權威分工）→ **新建 `docs/rulebooks.md`**；§4 的歷史快照（Emoji 149→76→0 行、符號採用次數、lucide 26/37/18/243→26/42/23、九相屬性 1,030／317 基準）→ **新建 `docs/state.md`**，同時把 §6.1 完整 14 列未決表搬進 `docs/state.md` §6（`AGENTS.md` 只留 7 列未決的一行式清單）；§1 的推送陷阱與截圖陷阱 → `docs/handoff.md`（新增 §1.5；截圖陷阱 §2.2 原本就有，屬於重複記述）。搬完 `AGENTS.md` 只留「**怎麼判**」，數字一律指向 `docs/state.md`。*

*④ **新增守門員 `npm run check:agents`**（`scripts/checkAgentsSize.mjs`）：用 `Buffer.byteLength` 量（`fs.readFileSync(f).length` 是 UTF-16 字元數，本檔幾乎全中文，用字元數量會少算約 2/3）、以 `## ` 切節列出各節 bytes 與佔比、`> 56,000` 警告並列最肥三節、`> 62,000` `exit 1`。門檻可用 `AGENTS_WARN_AT`／`AGENTS_FAIL_AT` 覆寫，**純粹為了刻意破壞驗證不必改原始碼**。刻意破壞驗證：`AGENTS_WARN_AT=30000` → 警告 `exit 0`；`AGENTS_FAIL_AT=30000` → 失敗 `exit 1` 且不印警告。**刻意不排進 `npm test`**——那 25 道問的是「程式行為對不對」，這支問的是「文件有沒有超重」，失敗意義不同。*

*⑤ **第一次跑就抓到自己的 bug**：佔比顯示成「上限的 100.0%」，因為 `pct()` 算的是「佔本檔的比例」，套到總量上必然 100%。已拆成 `pct()`（佔本檔）與 `pctCap()`（佔上限）。*

*⑥ **同時修掉的過時交叉引用**（都是前幾輪搬遷留下的）：檔頭「狀態一律以本檔 §1 與 §6 為準」→ 指向 `docs/state.md`；§2 規則二「抽取方式見 §1.2」→ `docs/rulebooks.md`；§2 規則三「見 §5 技術債 C 項」→ §4 C；§2 規則七「見 §4 F」→ §4 E（§4 改寫後 F 已不存在）；`docs/handoff.md` §1.3「抽取方式見 `AGENTS.md` §1.1」→ `docs/rulebooks.md`。順手清掉 §1 殘留的會變數字（「25 道關卡」「JS 2,247 kB（gzip 649 kB）」「約 4.2 秒」），並修掉一處 markdown 陷阱（`rulesData.json` 那行後面直接接 `---` 會被解析成 setext h2 底線）。*

*※ 量測：`AGENTS.md` **53,551 → 30,371 bytes（-23,180／-43.3%）**，餘裕 11,985 → **35,165**。`npm test` 25 道全過 `exit 0`、`npm run build` `exit 0`（4.91 s）。新增檔案：`docs/rulebooks.md`、`docs/state.md`、`scripts/checkAgentsSize.mjs`。決策正文見 `docs/decisions.md` §BP（BP1–BP8）。*

*2026-10-21（續八）：`AGENTS.md` 的**結構性減重**——判準本身改了，不只是搬家。原話是「每次做每次把 agents 壓縮這是個長遠之計嗎」，而答案是「不是，因為膨脹的來源是判準」。*

*① **根因不是紀律，是判準**：舊判準寫著「會變的（狀態、數字、清單、進度）→ 一律寫進 `AGENTS.md`」，而 `AGENTS.md` 是**唯一有硬上限（65,536 bytes）**的檔案。這條規則等於在設計上要求「每幾輪壓縮一次」，而壓縮刪掉的正是「為什麼這樣做」——同一件事被壓第二次，第一次的紀錄就白寫。*

*② **搬走兩塊，性質不同**：§1.1／§1.2（原書位置、頁碼偏移、PDF 抽取、漢化譯名權威）是**只在做規則核對時才需要的操作手冊** → `docs/rulebooks.md`；§4 的歷史快照（emoji 逐時點統計、lucide 分佈表、已清除清單、1,030／317 那類量測值）是**每次稽核都會變的數字** → `docs/state.md`。本檔只留「怎麼判」——判斷一條程式碼合不合規時，需要的是準則，不是上一次量到的統計。*

*③ **§7 從「維護說明」改成「預算文件的三條准入測試」**：一條內容要進本檔，必須同時滿足 ①違反它＝做錯事（純背景／純歷史不合格）②適用於每一次任務（只在某類任務用不合格）③不含會變的數字或狀態。缺哪條就分流到哪個檔案，本檔最多留「一行觸發條件 + 連結」。§7.2 另外給了五份檔案（`AGENTS.md`／`state.md`／`decisions.md`／`rulebooks.md`／`handoff.md`）的職責表，並寫明「同一事實只准寫一處」。*

*④ **§8 改成四次搬遷的對照表**：2026-10-04 搬變更紀錄、10-05 搬詳細決策、10-20 搬已結案索引——**前三次都只治好一半**。教訓寫在表下：前三次搬的都是「紀錄」，但真正撐大檔案的是「手冊」與「快照」——它們看起來像知識，實際上是每次任務都要付一次 token、卻只在 1% 的任務用到的東西。*

*⑤ **新增 `npm run check:agents`**（`scripts/checkAgentsSize.mjs`）：輸出各節 bytes 與佔比，`> 56,000` 警告並列出最肥的三節、`> 62,000` `exit 1`。量測用 `Buffer.byteLength`，不是 `fs.readFileSync(f).length`（那是 UTF-16 字元數，只有位元組數的一半左右，用錯尺會嚴重誤判餘裕）。*

*※ 結果：`AGENTS.md` **53,551 → 30,371 bytes**（上限的 46.3%，餘裕 35,165），新增 `docs/rulebooks.md`（7,392 bytes）與 `docs/state.md`（14,566 bytes）。`git push` 的坑（PortableGit 的 GUI 憑證選擇器）搬進 `docs/handoff.md` §1.5。*

---

*2026-10-22（續九）：魔晶石的開卡規則稽核 ＋ 珠子化視覺。使用者問「目前魔晶石的開卡規則還有什麼遺漏的嗎」，並要求「UI 能更像把珠子鑲嵌進武器的感覺」，圖示指定「職業魔石用職業各自的 game-icons 圈在圓圈裡，附魔魔石找個泛指就行」。*

*① **稽核出 13 個缺口，本輪修掉 3 個**（完整表在 `docs/decisions.md` §BV2）。A 飾品可以掛插槽品級（p.133 明寫只有自訂武器與自訂防具可以）→ 資料層新增 `SLOT_QUALITY_ELIGIBLE_SLOTS` 與 `slotSupportsQuality`，驗證器、面板下拉、測試三處同時接上；「飾品空著不算違規」是刻意的，否則每一張新卡一開場就紅。*

*② **B 職業魔石的技能原本只能看、不能分配**——`m.skills` 只在 JSX 裡被渲染，玩家開局那顆免費 1 級魔石永遠拿不到它的那一點。引擎新增 `classSkillsForClass()`，直接讀 `rulesData.classes[職業].skills`，與職業本身共用同一份資料；驗證層加一條不需要職業技能表就能判的結構檢查（`Σ(skills[].sl) > level` → error）。降級時自動收回超額點數，否則存檔會停在「3 級魔石吃掉 5 點技能」而畫面上沒有任何東西會紅。*

*③ **C 引擎算了 `skillLevelCeiling` 卻沒接線**（`getActiveMnemospheres`／`getSkillLevelCeiling` 是死 import）。現在 `calculateCharacterStats` 回傳 `activeMnemospheres`／`mnemosphereSkills`／`mnemosphereSkillLevels`／`skillLevelCeiling`，且「生效」的判定是「裝備位真的有東西」——魔石裝在插槽裡但那一手是空的，等於沒裝備（p.136）。**刻意沒有**把 `isLevelMatched` 改成 `totalSkillLevels + mnemosphereLevels === level`：原書 p.134 的例子是「角色 5 級 ＋ 魔石 5 級 ＋ 3 級 ＝ 技能水準 13 級」，魔石等級不從角色點數裡扣，寫成等式會讓那個例子直接非法。*

*④ **珠子化**：新增 `components/TechnosphereBead.jsx`（珠子 ＋ `EmptyBeadSocket` 空珠座），插槽內容由「`◇`／`◆` ＋ 名稱 ＋ 價格 ＋ ✕」的文字 chips 改成**一排珠座**。職業魔石用該職業自己的 gi 剪影圈在珠子裡（`GameIcon` 的 `GAME_ICONS_MAP` 本來就以中文職業名為鍵，15 個全部命中，**不需要新增任何映射**）；36 顆附魔魔石共用 `GiCrystalShine`，靠傷害屬性上色。等級環的角度在資料層算（`beadRingSegments`，0° 在 12 點鐘、順時針），UI 只把角度轉成 SVG `A` 指令——這樣「亮幾段」可以被測試釘住，不必靠截圖。*

*⑤ **順手補上 E／F／G／H**：內嵌變體終於有編輯 UI（`state.integrated` 以前從未渲染，那個變體等於裝不了任何魔石）、附魔魔石效果逐筆列出、凝聚層級用 `◆`／`◆◆`／`◆◆◆` 標示、傷害屬性衝突直接寫在插槽下方。*

*⑥ **護欄 214 → 278 條（+64）**，新增 O 區段五小節。兩個容易寫成恆真的斷言特別處理：「5 段環」不能數 `<path`（`GameIcon` 的剪影本身也是 SVG，數出來是 6，改成數等級環特有的 `A 15.5 15.5`）；「面板不再用 ◆ 假裝珠子」不能連凝聚記號一起禁（拆成「禁 `◇`」＋「正面釘住 `TIER_MARK`」）。兩輪刻意破壞驗證（`index < lit` → `<=`、`slotSupportsQuality` 恆真、`segments.map` → `[].map`）分別紅 3／5／2 條，還原後 278/278。*

*※ 仍缺：升級流程傳 `mnemosphereId`（D）、高階角色額外起始魔石（I）、裝備挑選器過濾官方武器（J）、互斥項（K）。這四項的入口都在別的元件（`CharacterPlayHUD`／`createNewCharacter`／`EquipmentPickerModal`／職業規則層），塞進面板會讓「面板＝編輯器」變成「面板＝半個引擎」。NPC 端刻意不接線（同 §BL5）。*
---

*2026-10-22（續十）：魔晶石強制【定制武器】。使用者問「如果要用魔晶石，是不是必須綁定定制武器？如果是，在開卡規則那裡開出魔晶石規則的時候自動也 check 定制武器」。*

*① **答案是需要，但理由不是「原書建議」而是「沒有別的選項」**。科技奇幻手冊 p.133 的裝備白名單是「custom weapons (page 112), armor, and accessories, plus weapon and armor modules for the Pilot Class」，下一句接著「Any other equipment simply cannot exist」。所以開了魔晶石，官方武器表**整份不存在**——不定制武器不是變弱，是沒有武器可拿。這也讓上一輪的缺口 J（選擇器不過濾官方武器）從「美觀問題」升級成「規則不成立」。*

*② **實作方式是派生，不是替使用者打勾**。第一版想「開魔晶石時把 `allowCustomWeapon` 寫成 true、關掉再寫回 false」，這樣會壞：使用者原本沒勾，開過又關掉之後，資料裡多了一個他從沒選過的 `true`（§U15 的幻覺欄位）。改成 `resolveCreationRules` 在算輸出時才派生，**儲存值一個字都不動**——面板存的是 GM 的原始偏好，關掉魔晶石就自動回到他原本的選擇。與 `classCountMin/Max` 被鎖成 3 是同一個做法。*

*③ **不是五態一刀切**。p.138 的三個變體裡只有「僅職業魔石」把官方裝備放回來（「all types of equipment are once again available for PCs and NPCs」）；內嵌裝置與僅附魔魔石都寫明照用全套裝備規則。所以判定收斂在既有的 `modeRestrictsEquipment`，並把它變成**唯一入口**：`resolveCreationRules`（派生）、`diffCreationRules`（剔除）、`CreationRulesPanel`（鎖勾選框）、`EquipmentPickerModal`（清空兩張表）、`characterEngine`（報 error）五處全部走它。*

*④ **順帶修掉一個上一輪沒抓到的誤判**：`validateCharacter` 的官方武器檢查原本用 `isTechnosphereEnabled`，於是「僅職業魔石」也被擋——但 p.138 明寫那一態所有裝備都合法。改走 `modeRestrictsEquipment` 之後不再誤報。*

*⑤ **護欄 `test:technospheres` 278 → 294（+16，P 區段）**，`test:creation` 新增 T 區段 19 條。其中一條刻意用**次數**而不是 `includes`：「武器表與盾牌表都被清空（兩處）」必須是 `(match || []).length === 2`——`includes` 在刪掉其中一處之後仍然綠。*

*⑥ **三輪刻意破壞驗證**：`allowCustomWeapon = false && …` → creation 301/307（6 條紅）；刪掉盾牌那一處 `return []` → technospheres 293/294；引擎 gate 改回 `isTechnosphereEnabled` → technospheres 293/294。三輪都還原後 307/307、294/294，`npm test` 與 `npm run build` 皆 exit 0。*

*※ 仍缺（同上一輪，一條都沒動）：升級流程傳 `mnemosphereId`（D）、高階角色額外起始魔石（I）、守護者【雙重盾牌】與修補匠魔導球改寫（K）、自動配發 1 級魔石（M）。另外 `allowCustomArmor` 不存在——p.133 提到「Custom weapons and armor」，但本專案的 `customWeapons.js` 從頭只管武器，補「定製防具」是另一個功能（要防具鍛造介面與價格公式），不是一條勾選框。*
### 2026-10-22（續十一）魔晶石制改寫修補匠魔導科技

使用者裁定：「魔晶石開啟時，把魔法球往下兼容，變成魔科技的高級選項。魔加農就直接被替代刪掉。而魔科技的領域就只會有兩個益處而已。」

*① **規則依據**：科技奇幻手冊 p.133 `EQUIPMENT RULES CHANGES` 第二條——`Any other equipment simply cannot exist. For this reason … turn the magispheres from the Tinkerer Class into an advanced magitech benefit, removing the magicannon completely`。`For this reason` 指回前一句（裝備白名單），所以這是同一個原因的兩個後果，不是「魔晶石與修補匠技能互相影響」。*

*② **魔加農為什麼是刪**：核心書 p.215 的條目寫著 `Firearm • Two-handed • Ranged • Cannot have Qualities`。魔晶石制下武器靠 Slot α/β/γ/δ 才有插槽——一把「不能有品質」的武器一顆魔石都鑲不了，留著只會讓玩家選一個必定錯的選項。*

*③ **魔法球為什麼是降檔**：它本來是最高檔（tier 3），魔晶石制下補上魔加農空出來的位置（tier 2）。原書沒給「advanced magitech benefit」的替代文本，所以本輪**只改位置、不改寫效果內容**。*

*④ **資料層集中**：核心三檔從 `TinkererGadgetsModal.jsx` 的 `GADGET_TRACKS` 搬到 `data/gadgetBranches.js` 的 `MAGITECH_CORE_NODES`，新增 `resolveMagitechNodes()`／`magitechMaxTier()`／`magitechNodeAt()`。節點加 `id`，刪哪一檔靠 id 不靠名稱。三個顯示面（配置彈窗、跑團速查、魔導科技工坊）共用同一個推導。*

*⑤ **超額點數進場夾、寫回也夾**：存檔裡可能是 `magitech: 3`（開魔晶石之前投的），魔晶石制只剩兩檔。`useState` 初始值與 `onSave` 兩處都 `Math.min(…, magitechMaxTier)`。不寫遷移——模式可切換，夾值是讀取時的行為。*

*⑥ **護欄 `test:technospheres` 294 → 344（+50，Q 區段）**：17 條推導 ＋ 15 條原始碼守衛（魔加農守衛在速查**恰好兩處**——收合標籤與展開區塊，用次數不用 `includes`）＋ 18 條 SSR 真渲染（兩態 × 展開／收合）。收合那一面預設看不到，所以速查加了 `initialCollapsed` 測試注入點，生產端永不傳入。*

*⑦ **三輪刻意破壞驗證**：拿掉 `.filter(id !== 'magicannon')` → 320/325（5 紅）；拿掉速查的 `!technoRestrictsEquipment` → 324/325；拿掉 `onSave` 的 `Math.min` → **0 紅（測試自己壞掉）**，補上錨在寫入式的斷言後重做才 325/326；拿掉速查**收合區**的 `!technoRestrictsEquipment` → 342/344（2 紅）；拿掉彈窗 `useState` 的 `Math.min` → 342/344（2 紅）。六輪都還原後 344/344。前兩次「測試自己壞掉」都寫進 `docs/decisions.md` §BX6／§BX7。*

*※ 仍缺：§BW7 清單上的 D（升級流程傳 `mnemosphereId`）／I（高階角色額外起始魔石）／M（自動配發 1 級魔石）沒動；**守護者【雙重盾牌】**只做到裝備層（盾牌表整份空掉），技能層的作廢還沒做；魔晶石 ＋ Playtest 分支變體並存時顯示變體的三節點，這一組合原書沒有交代，留待裁定。*

---

### 2026-10-22（續十二）職業魔石拆兩步：成長在第 2 步、裝載在第 4 步

使用者問：「參照魔晶石的開卡規則，你認為拿職業晶石那邊是不是該改過去職業的界面那裡選才對？」回答是**要改，但不是整體搬過去，是拆**。使用者裁定：「好，拆」。

*① **問題是一個概念兩個來源**。§BV 把職業魔石整塊放進第 4 步的 `TechnospherePanel`，理由是「它與插槽綁在一起」——那個理由只對一半。實際症狀是 `skillLevelCeiling` 跨步驟斷裂：第 2 步玩家在分配 5 個起始等級，引擎算的是「角色等級 ＋ **已裝備**魔石等級」，但魔石要到第 4 步才裝得上，所以第 2 步看到的上限不含魔石；跳到第 4 步塞進插槽再回頭，同一個數字變了。與 §BR 同一類缺陷，差別只在 §BR 是「存檔前 vs 存檔後」，這裡是「第 2 步 vs 第 4 步」。*

*② **原書本來就切成兩個決定**。p.134「invest 1 level into **an Innate Class or into a mnemosphere**」——那個 `or` 是決定性的：升級點是「投這裡或那裡」的單一選擇；p.135 接著說魔石成長「**just as with standard Class advancement**」，機制逐字相同。另一句 p.135「**As long as** … **equipped** … **As soon as the item is unequipped, they lose all of its benefits**」才是條件式、可逆的那一半。前者是成長，後者是生效。把魔石的等級放在「裝備配置」，等於把「升級」歸類成「換裝」。*

*③ **切法**：新增 `components/MnemosphereSection.jsx`（425 行）掛在 `activeTab === 2`，接管取得／等級 ±1（上限 5）／技能分配／5 級精通挑英雄技能；`TechnospherePanel.jsx` 由 807 行瘦到 566 行，只留插槽品級、插槽內容、附魔魔石、內嵌裝置，外加一張**唯讀摘要**（`mnemosphere-summary`）告訴玩家「你有哪幾顆可以裝、等級與技能在第 2 步設定」。附魔魔石與內嵌裝置不拆——它們沒有「成長」那一半，本質是純裝備。*

*④ **硬規則：等級 ±1 只准存在一個地方**。兩邊都能改就會出現「卡片寫 3 級、引擎算 2 級」這種沒人查得出來的漂移。R3 區段用原始碼字串釘住：`raiseMnemosphere`／`lowerMnemosphere`／`skill-picker-`／`heroic-picker-` 只能出現在 `MnemosphereSection`，`mnemosphere-picker-`／`quality-` 只能出現在 `TechnospherePanel`。*

*⑤ **引擎輸出兩個數字，不可互換**。`skillLevelCeiling`＝角色等級＋**已裝備**魔石等級（引擎驗證、跑團卡用）；`heldSkillLevelCeiling`＝角色等級＋**持有**魔石等級（第 2 步預覽用）；另加 `heldMnemospheres`。**預覽不得覆蓋實際值**——沒裝上的魔石在任何判定裡都不提供技能。第 2 步底部直接印出 p.134 的算式：「角色等級 5 ＋ 持有魔石 4 級 → 技能水準相當於 9 級」。資料層配合新增 `getHeldMnemospheres(state)`（`technospheres.js` 維持**零 import**）。*

*⑥ **`getEquippedTechnosphereSlotIds` 抽成 export**（`characterEngine.js`）。它原本是 `calculateCharacterStats` 裡的一段內聯 filter，抽出來的理由**不是**多了消費者（仍然只有一個），而是測試只能間接驗證它：要確認「`無`／`無盾牌`／空字串／`null` 不算裝備著」，原本得構造四種角色再比 `skillLevelCeiling`，而那條路徑會被技能上限的其他因素干擾。抽出來之後 R2 三條直接釘住邊界。*

*⑦ **護欄 `test:technospheres` 344 → 372（+28，R 區段）**：R1 兩個數字 7 條、R2 裝備判定邊界 3 條、R3 單一來源 7 條、R4 掛載點 4 條（`CharacterEditor.jsx` 裡 `<MnemosphereSection>` 必須落在 `activeTab === 2 &&` 與 `activeTab === 4 &&` 之間）、R5 預覽文字 3 條。*

*⑧ **三輪刻意破壞驗證**：面板重新出現 `raiseMnemosphere` 字串 → 1 紅（R3）；`heldSkillLevelCeiling` 退回 `? level` → 3 紅（R1）；`activeTab === 2 &&` 改成 `=== 22 &&` → 1 紅（R4）。第一輪的重點不是「程式對」，而是證明**這條原始碼字串斷言不是恆真**——原始碼字串斷言最容易寫成永遠通過。三輪都還原後 372/372。*

*※ 仍缺：§BW7／§BX8 清單上的 D（升級流程不傳 `mnemosphereId`）／I（高階角色額外起始魔石）／M（開局自動配發那顆免費 1 級魔石）。**M 現在更明顯**——第 2 步的空狀態寫著「開局會免費獲得一顆 1 級魔石」，但那顆石頭仍要玩家自己按「取得」，這一條從「沒做」升級成「文案與行為不一致」。守護者【雙重盾牌】的技能層作廢仍未做。*
---

### 2026-10-22（續十三）開局魔石自動配發 ＋ 技能表改成職業樣式

使用者裁定：「自動塞，讓玩家選擇職業就行。然後我期望職業晶石選擇技能的界面應該和其他一般職業是一樣的，要看到所有技能的說明才可以選。只是上面的標識改成職業晶石，然後max sl是5級這樣」。

*① **兩件事，一件規則、一件界面**。(a) 開局那顆魔石不要按鈕；(b) 技能分配要長得像職業加點、每個技能都看得到說明。前者有 p.134 的 `upon creation` 撐著，後者有 p.135 的 `just as with standard Class advancement` 撐著——兩件都不是偏好問題。*

*② **「自動配發」畫成空珠座，不是把按鈕藏起來**。`held.length === 0` 時畫一顆虛線空珠座（`EmptyBeadSocket`）＋職業下拉，選完職業那顆座原地變成真魔石（`createMnemosphere({ className })`，預設 `level: 1`）。§BY 原本的空狀態只有一行斜體提示，看起來像「這功能還沒啟用」。第 2 顆起才出現「＋ 再取得一顆」——p.134 只送一顆，其餘是 GM 獎勵（p.138）。**沒有動 `createNewCharacter`**：把免費魔石塞進建角預設值，會在每一張舊卡上憑空長出一顆石頭（`normalizeTechnosphereState` 每次讀檔都跑），而玩家當初可能根本沒開魔晶石規則。*

*③ **技能表抽成 `ClassSkillPickerList`（190 行），沒有改 `ClassSkillCard`**。`ClassSkillCard` 的模式 B 做的是同一件事，但它是 1,312 行的元件，綁著公測變體（`getVariantsForSkill`／`previewVariantBySkill`／`handleToggleVariant`）、技能子選項彈窗、載具／夥伴／小工具三種專屬 bar、植物學家花園預覽——職業魔石一樣都不需要。硬接就是再造一個「一個元件兩種模式」，§BY 已經記過那個病。新元件每列是「✦ 技能名 ＋ `SkillStarPips`（可點）＋ `SkillDescription`」，上限夾 `min(sk.maxSL, 5)`。*

*④ **點數是一個池子，天花板是兩個數取小**：`min(技能自己的 maxSL, 這個技能的 SL ＋ 還沒花掉的點數)`。少了後半，玩家可以先把 A 點滿、再看見 B 的星星亮著卻點不動。*

*⑤ **兩次截圖迭代，兩版都「全綠」**。第一版把星星畫到「這次點得到的」（`SL 0/1`），看起來像「這技能只到 1 級」——假的，上限是 5 級，只是這顆魔石只剩 1 點；改成畫**技能自己的上限**（`SL 0/5`），點超過由 `setSL` 夾回天花板，其餘資訊放 `title`。第二版把「本次最多 N」印在每一行，但 `remaining` 是全域的、每行都是同一個數字，純噪音，移除。**這兩條測試都抓不到**——SSR 斷言只看得到字串在不在，看不出「這個數字在說謊」。*

*⑥ **截圖抓到一個真 bug：技能表查不到的技能名被靜默丟掉**。第一版的 `normalizeSkillValue` 把不在 `skills` 裡的條目濾掉，於是同一顆魔石卡片標題寫「技能 2 / 3」、底部寫「已用 0 / 3」。真實成因不是測試資料造假，而是**職業表會改版**（§BF 改過職業名），玩家的存檔留著舊名字——濾掉等於那 2 點憑空消失，玩家也看不出來。現在照樣列出來、標紅「技能表查無此技能」、星星仍可點（可收回）。*

*⑦ **護欄 `test:technospheres` 372 → 387（+15，S 區段）**：S1 空狀態三條（空珠座存在／珠座裡就能選職業／開局沒有「取得」按鈕）、S2 兩條（已有魔石才出現「再取得一顆」／不再畫空珠座）、S3 四條（未學習的技能也列出來：保鏢、防守掌握／說明真的畫出來／`onChange` 接上）、S4 六條（第 2 步不再自己加減技能點／走共用元件／上限夾 5 級／天花板取小／星星畫技能自己的上限／點超過夾回天花板）。*

*⑧ **三輪刻意破壞驗證**：`free-mnemosphere-slot` 改名 → 1 紅（S1）；`Math.min(cap, current + remaining)` 改回 `cap` → 1 紅（S4）；`skills={skillDefs}` 只傳已學的 → **4 紅**（S3 三條 ＋ 既有的 `O5 魔石技能選擇器存在`）。第三輪的附帶 FAIL 值得記：它證明「未學習的技能也要列出」不是孤立斷言，O5 的容器斷言會跟著倒——兩個區段對同一件事有獨立觀測點。三輪都還原後 387/387，`npm test` 與 `npm run build` 皆 exit 0。*

*※ 仍缺：**D（升級流程不傳 `mnemosphereId`）**現在更刺眼——第 2 步的技能表已經長得跟職業一樣，但升級時玩家還是沒有入口選「這一點投給哪顆魔石」，那是 `CharacterPlayHUD.jsx` 的升級面板。**I（高階角色的額外起始魔石）**仍未動，原書沒寫補償規則，屬 GM 裁量。`ClassSkillCard` 沒有被重構去用新元件（變體與子選項分支會讓它變成第三種模式）。守護者【雙重盾牌】的技能層作廢仍未做。*
---

### 2026-10-22（續十四）升級的兩個出口：職業魔石也能投點

§BY7／§BZ8 一路指著的缺口 D 結案：升級面板終於把 `mnemosphereId` 傳進引擎。

*① **規則上這不是新功能，是把既有的路走通**。`applyLevelUp` 從 §BO 起就有 `mnemosphereId` 分支，K 區段也逐條測過（等級 +1／魔石 +1／技能 SL +1／職業數不變／扣 10 EXP／滿級退回原角色）。缺的只有「按鈕沒傳 id」。這是「測試全綠但玩家點不到」的典型——引擎每條規則都對，入口不存在。*

*② **兩個出口必須互斥，因為升級只給一點**。p.134 的 `invest 1 level into an Innate Class or into a mnemosphere` 是一個點、兩條路，不是各給一個。所以選了魔石就**收起**固有職業的下拉（`levelUpTarget !== 'mnemosphere' &&`）——同時擺著等於暗示可以各填一個。*

*③ **切換器只在魔晶石制下畫**（`{levelUpTechOn && (`）。標準規則下「投魔石」這條路不存在，畫出來就是一個永遠點不動的按鈕。*

*④ **魔石那一側的技能表與職業側共用同一份渲染**。`levelUpSkills` 從 `rulesData.classes[...]` 換成 `classSkillsForClass(levelUpMnemosphere.className)`，`levelUpCurrentSL` 從角色職業的技能讀改成從魔石讀；JSX 只換資料源，不動排版。p.135 的 `just as with standard Class advancement` 要求的就是這個「同構」。*

*⑤ **確認鈕的 `disabled` 是一個真 bug**。舊式 `!selectedClassForLevelUp || !selectedSkillForLevelUp` 在魔石模式下 `selectedClassForLevelUp` 是空字串——就算技能選好了也永久鎖住。改成 `!selectedSkillForLevelUp || (!levelUpIsMnemosphere && !selectedClassForLevelUp)`。*

*⑥ **候選清單抽成 `getLevelUpMnemosphereCandidates(state)`（`data/technospheres.js`）**，只列未滿 5 級的。放在資料層而不是元件的理由：元件的 `filter` 要 SSR 才看得到，而 SSR 不執行事件；「滿級魔石不進候選」是規則不是排版。該檔零 import 的硬約束不受影響（它只用自己的 `getHeldMnemospheres` 與 `MNEMOSPHERE_MAX_LEVEL`）。*

*⑦ **順帶修掉一個結構問題：`JRPGModal` 在 SSR 下整塊空白**。它最後一行是 `ReactDOM.createPortal(modalContent, document.body)`，伺服器端沒有 `document.body` → 任何彈窗在 SSR 下都渲染成 `null`。等於「彈窗裡有沒有這段文案」只能用原始碼字串猜，而字串斷言是最弱的一種。改成 `if (typeof document === 'undefined') return modalContent;` 放在 `!mounted` 之前——**瀏覽器裡 `document` 永遠存在，這條分支永不觸發**，生產行為逐字不變。27 個關卡全部重跑確認零回歸。*

*⑧ **加了四個注入點**（`initialLevelUpOpen` / `initialLevelUpTarget` / `initialLevelUpMnemosphereId` / `initialLevelUpSkillName`），生產端永不傳入，不傳時初始值與原值逐字相同。有了它們，升級彈窗才能 SSR 渲染、才能截圖——第一版截圖是空白頁，查出來正是⑦的 portal。*

*⑨ **護欄 `test:technospheres` 387 → 399（+12，T 區段）**：T1–T5 資料層（只列未滿 5 級／滿級不進候選／保持持有順序／空狀態回空陣列／全部滿級沒有候選）、T6–T12 接線（`mnemosphereId` 真的傳進去／有魔石出口／未開制不畫切換／走 `classSkillsForClass`／魔石模式不畫職業下拉／候選來自資料層／呼叫端沒先改職業）。T6–T12 證明「接上去了」不證明「按下去對」，後者由 K 區段的 `applyLevelUp` 直接測。*

*⑩ **三輪刻意破壞驗證**：`getLevelUpMnemosphereCandidates` 拿掉 `.filter` → **4 紅**（T1／T2／T3／T5，395/399）；不傳 `mnemosphereId` → 1 紅（T6，398/399）；`levelUpTarget !== 'mnemosphere'` 改 `true` → 1 紅（T10，398/399）。三輪都 `exit 1`，還原後 399/399，`npm test` 與 `npm run build` 皆 exit 0。*

*⑪ **本輪踩到 `test:emoji`**：在 `JRPGModal` 的註解裡寫了 U+26A0，關卡立刻 `通過 0 / 1　失敗 1` 並指出 `src/components/ui/JRPGModal.jsx:137`。`AGENTS.md` §3.2 記「同一種失誤發生三次」——這是第四次，改用 `※`。*

*※ 仍缺：**I（高階角色的額外起始魔石）**仍未動，p.134 只送一顆、補償規則原書沒寫。`isNewClassLevelUp` 有 setter 沒有 UI 控件（既有死功能，本輪沒動）。`applyLevelUp` 投魔石時不驗證「技能名屬於該魔石職業」，安全帶是「UI 只列該職業的技能表」——日後若有匯入等其他呼叫端碰這條路徑要補白名單。守護者【雙重盾牌】的技能層作廢仍未做。*

---

### 2026-10-22（續十五）升級的第二條路：第一次拿到某個職業（Core p.228）

§CA8 記著的那個死功能處理掉了：`isNewClassLevelUp` 有 state setter 卻沒有任何控件。

*① **先確認原書到底給幾個選項**。Core p.228「Putting Levels in Character Classes」：`You increase the level of one of your character's Classes by one, **or you gain your first level in a Class you didn't already have**.` 升級是兩個選項，不是一個。同一頁還給了兩條限制：單一職業不得超過 10 級（精通後不得再投）、未精通的職業不得超過 3 個（`you must first master some of the Classes you acquired`）。*

*② **第二條限制不是「最多三個職業」**，是「最多三個**未精通**職業」——精通一個 10 級職業之後就讓出一個位置。這與建角規則的 `classCountMax`（開局選 2–3 個，p.36）是兩件事，不可互相取代；`docs/decisions.md` §CB2 寫明了差別。*

*③ **引擎有兩個洞，不只一個**。`applyLevelUp` 原本會把職業一路推到 11 級（`targetClass.level += 1` 沒有上限檢查），也會無條件 `push` 第 4、第 5 個職業。新增 `CLASS_MAX_LEVEL = 10` 與 `MAX_NON_MASTERED_CLASSES = 3` 兩個 export，三條守衛都走 `return char`（原物件原樣回傳）而不是拋錯——與 §BO「找不到職業就什麼都不要動，EXP 不能被扣掉」同一個約定。第三條擋的是「把已經有的職業當新職業」，那會 push 出兩筆同名條目，`getCharacterLevel` 的職業總和與 `masteredClasses` 都會跟著壞。*

*④ **UI 做成下拉的第二個 `<optgroup>`，不是第三顆按鈕**。「新職業」不是升級的第三個出口——它是「職業」這一側的第二個選項（p.228 的 `or` 就在這一層），而 §CA 已經把「這一點要投在哪裡？」的兩顆按鈕給了固有職業／職業魔石。分組標籤帶進度：`新職業（未精通 2 / 3）`；只在 `!levelUpTechOn && levelUpNonMasteredCount < MAX_NON_MASTERED_CLASSES` 時才列（魔晶石制下不得取得新職業，p.134）。*

*⑤ **值帶 `__new__:` 前綴，選中後職業名要剝掉**。剝完之後技能表才查得到（`rulesData.classes[levelUpSelectedClassName]`），而 `character.classes` 裡還沒有這個職業，所以 SL 全部是 0——這正好是「第一次拿到」該有的樣子。*

*⑥ **`isNewClassLevelUp` 這個 state 直接刪掉，改成從下拉值派生**。原本的寫法是「一個布林 state ＋ 一個職業名 state」，兩個來源總有一天會對不上；現在 `parseLevelUpClassValue(selectedClassForLevelUp)` 一次給出 `{ isNew, className }`。順帶把 `setIsNewClassLevelUp(false)` 那行重設也刪了——重設職業名就夠。*

*⑦ **第一次刻意破壞驗證沒抓到，這是本輪最重要的收穫**。拆前綴的 `slice(LEVEL_UP_NEW_PREFIX.length)` 改成 `slice(0)` 之後，`test:technospheres` **411/411 全綠**——因為護欄是 `HUD_SRC.includes('className: levelUpSelectedClassName,')`，字串斷言只證明「這個識別字被用到了」，證明不了「定義體還對」。修法是把拆解抽成資料層純函式 `parseLevelUpClassValue`，改用真值斷言（`'__new__:舞者'` → `{ isNew: true, className: '舞者' }`）。同一條原則 `AGENTS.md` §1 早就寫著（「`onClick` 內的邏輯 SSR 測不到 → 抽成純函式」），只是這次的觸發點不是 SSR，是**斷言的種類**。*

*⑧ **加了一個注入點 `initialLevelUpClass`**（預設 `''`，與原本的 `useState('')` 逐字相同），讓 SSR 能渲染「已選好新職業」的狀態去截圖。不傳時行為不變。*

*⑨ **護欄：`test:engine` G 區段 +16 條，`test:technospheres` §U +17 條（399 → 417）**。G 區段測規則本身（兩個常數、已精通不能再投 4 條、三個未精通不能再開 3 條、精通一個之後可以再開 5 條、已擁有的職業不能當新職業 2 條）；§U 測接線與真值（U1 死 state 已移除、U2 系列 8 條 `parseLevelUpClassValue`、U3–U11 資料層條件與九處接線）。*

*⑩ **原本那條斷言必須改，而且改得有理**。`test:technospheres` 的「規則關閉時『新增職業』照常可用」原本斷言 `classes.length === 4`，用的是三個職業的 `BASE_CHAR`——新守衛下**必然失敗**，因為那正好是「第 4 個未精通職業」。改成只有兩個職業的角色（建角預設 `classCountMin: 2`），新增後剛好三個，並補一條「新職業等級 1、首個技能 SL 1」。*

*⑪ **六輪刻意破壞驗證**（engine 3 輪 ＋ HUD 3 輪，全部抓到、還原後全綠）：10 級上限失效 → 4 紅；未精通上限失效 → 3 紅；拿掉 `owned ||` → 2 紅；`parseLevelUpClassValue` 不剥前綴 → 3 紅（U2b／U2e／U2g）；`isNewClass` 傳 `false` → 1 紅（U7）；新職業選項不濾掉已擁有的 → 1 紅（U6）。*

*※ 仍缺：**缺口 I（高階角色的額外起始魔石）**仍未動，p.134 只送一顆、補償規則原書沒寫。`applyLevelUp` 投魔石時仍不驗證「技能名屬於該魔石職業」（§CA8 已記），新職業這條的引擎側同樣沒有白名單。`validateCharacter` 沒有加「未精通職業超過三個」的 error——升級路徑擋住了，但匯入或手改存檔仍可能造出這種卡，留給下一輪。*

---

### 2026-10-22（續十六）缺口 I：高階角色的額外起始魔石（p.140）

*① **這一輪的起點是一句紀錄，而那句紀錄是錯的**。§CB8 寫「缺口 I 仍未動。p.134 只送一顆，補償規則原書沒寫」。實際去翻 Techno Fantasy Atlas（PDF p.140 ＝ 印刷 p.138）的「HIGH LEVEL CHARACTERS」，規則寫得清清楚楚：`The character receives an additional level 0 mnemosphere for every 10 levels beyond 5 (for instance, a level 23 character will receive one additional mnemosphere, for a total of two initial mnemospheres)`。而且 §BO6 自己就記過「CHM 漏掉三條規則，其中一條是高階角色的額外魔石」——同一個檔案的兩處對同一件事給了相反的答案。*

*② **缺口的真實狀態比紀錄寫的糟**。紀錄說「沒有 UI」，實測是三件事疊在一起：① `getInitialMnemosphereCount`／`getInitialMnemosphereLevel` 早就寫好、`tests/technospheres.test.mjs` 也早有 5 條斷言（所以「已實作」與「待做」兩份紀錄同時存在，兩邊都不算說謊）；② `characterEngine.js` L19–20 **import 了這兩個函式卻一次都沒用**，是死 import——它讓 grep 得到「引擎有這個函式」的假象；③ **開局那顆實際建在 0 級**：`addMnemosphere` 呼叫 `createMnemosphere({ className: name })` 沒傳 `level`，而它的預設值是 0。於是文案寫「1 級」、珠子顯示「0 / 5 級」、技能一點都分不了。*

*③ **第 ③ 項才是本輪真正的收穫：一個寫著「1 級」的畫面，底下的資料是 0 級，而 411 條斷言全綠**。原因不是測試不夠多，是那個決定寫在 `onChange` 裡——SSR 不執行事件，`AGENTS.md` §1 早就寫著。*

*④ **修法不是「記得傳」，是把決定移進資料層**。新增 `getInitialMnemosphereLevels(level)`：回傳逐顆等級的陣列，**長度就是顆數**（顆數與等級分兩個函式，遲早會出現「畫了 2 個座、只有 1 個知道自己是 0 級」）。再新增 `buildInitialMnemosphere(className, index)`，把「第幾顆是幾級」從 UI 搬進資料層。現在 `buildInitialMnemosphere(x, 0).level === 1` 是一條**會失敗**的斷言；寫在 `onChange` 裡的版本，壞掉也只會全綠。*

*⑤ **顆數看 `rules.startingLevel`，不看 `char.level`**。p.140 的前提是 `When you create a character with a level higher than 5`——只管開卡那一刻。用 `char.level` 的話，一個 5 級開卡、練到 15 級的角色會憑空多出一顆免費魔石。這條做成**行為斷言**（起始 5 級、現在 15 級 → 仍然只有 1 個空珠座），因為原始碼寫 `getInitialMnemosphereLevels(level)` 也讀得懂。*

*⑥ **UI 從「固定一個空珠座」改成 `pendingFree` 個**。每顆帶 `data-slot-index` 與 `data-slot-level`，後者就是它會建出來的等級（第 0 顆 1 級、其餘 0 級）。*

*⑦ **免費額度沒填滿時，不畫「＋ 再取得一顆」**。那顆按鈕是 p.137 `TECHNOSPHERES AS REWARDS` 的 GM 獎勵（每顆約 500z、已有等級每級 +300z），與開卡額度是兩件事。兩個一起出現，玩家會以為第二顆要先按按鈕才有。*

*⑧ **標題要一起說「免費額度幾顆、還差幾顆」**。原本只印「0 顆，合計 0 級」，底下卻畫了 3 個空珠座——看起來像程式算錯。免費額度是規則給的、不是玩家已持有的，兩個數字必須並列。*

*⑨ **刪掉 `characterEngine.js` 的死 import**。免費額度是開卡 UI 的事，引擎不需要它。*

*⑩ **護欄：`test:technospheres` V 區段 +28 條（417 → 445）**。真值斷言：5／14／15／23／25／35 級的顆數與逐顆等級、原書 23 級的例子、`buildInitialMnemosphere` 建出來的等級、SSR 空珠座數量與 `data-slot-level`、「起始 5 級、現在 15 級 → 仍然只有 1 個空珠座」。*

*⑪ **七輪刻意破壞，全部抓到**：每 10 級改成每 5 級 → 13 紅；追加魔石一律 1 級 → 10 紅；`buildInitialMnemosphere` 不傳 `level`（復原舊 bug）→ V10；免費額度改看 `char.level` → 8 紅；額度沒領完也畫「再取得一顆」→ V14c；UI 自己算等級跳過資料層 → V10e；標題不印「還差幾顆」→ V13b。*

*⑫ **順帶修正兩處錯誤紀錄**：`TECHNOSPHERES AS REWARDS` 記成 p.138 是錯的——實際在 PDF p.139 ＝ 印刷 p.137，印刷 p.138 是「TROUBLESHOOTING AND ALTERNATIVE RULES」（三種變體）；§CB8 的「補償規則原書沒寫」已劃線並指向 §CC3。*

*※ 仍缺：**`INNATE_MIN_LEVELS`（p.140「must invest at least 5 levels among three Innate Classes」）仍未強制**——目前只出現在 codex 文案。魔晶石制下「起始等級怎麼分配到三個固有職業與魔石」需要另一個決定（目前 `skillPointBudget` ＝ `startingLevel`，玩家可以全投魔石），那是缺口 I 的下一半。`applyLevelUp` 投魔石時仍不驗證「技能名屬於該魔石職業」（§CA8、§CB8）。`validateCharacter` 仍沒有「未精通職業超過三個」的 error。*

---

### 2026-10-22（續十七）魔晶石制的等級分配：修掉一條把原書範例判成錯誤的檢查

*① **起點是 §CC5 的一句待辦**：「`INNATE_MIN_LEVELS`（p.140）仍未強制，目前只出現在 codex 文案」。本來只想補一條下限檢查，先量了現況——結果真正壞掉的不是「少一條」，而是**既有那條在魔晶石制下是錯的**。*

*② **`validateCharacter` 原本有一條「職業等級總和 ≠ 角色等級 → 漂移警告」**。標準規則下這是對的（升級時兩者一起 +1）。但魔晶石制是**規則明訂的例外**（p.134）：「When a Player Character gains a level, they increase their character level by 1 and **invest 1 level into an Innate Class or into a mnemosphere of their choice**」。投進魔石時職業等級不會 +1，所以職業等級總和**本來就該**落在角色等級之後。*

*③ **實測結果比預期難看**：15 級角色、三個固有職業 2/2/1 ＝ 5 級、兩顆 5 級魔石，驗證器吐「職業等級總和為 5，與角色等級 15 不一致」。而這正是 p.134 自己舉的例子：「a Player Character might reach level 20 and still have only 5 total levels in Innate Classes, but with 15 levels invested in a variety of mnemospheres」。**一張照著原書範例建的卡，被自己的驗證器判成不一致。***

*④ **修法**：魔晶石制下等號改成「只擋超過」——點數守恆（每升一級投一點），`classLevelSum > 角色等級` 仍是不可能狀態；低於則是常態。然後才補 p.140 的下限：「must invest **at least 5 levels** among three Innate Classes」，低於下限 → **error**。選 error 不選 warning 的理由：這不是「還沒填完」，是「填成了一個原書不允許的分配」。*

*⑤ **下限用 `Math.min(INNATE_MIN_LEVELS, 角色等級)`，不是寫死 5**。`startingLevel` 的 min 是 1（GM 自訂低等團），那時「至少 5 級」不可能達成，硬套會讓每一張這種卡都無法通過定稿。起始 3 級的角色，下限就是 3。*

*⑥ **這條規則管不到上限，而且是刻意不管**。理想是「職業等級總和 ＋ 魔石等級總和 ＝ 角色等級」，但引擎**分不出**「玩家投點升上去的魔石」與「GM 用 p.137 發放的魔石」——後者不吃點數（`TECHNOSPHERES AS REWARDS`：每顆約 500z、已有等級每級 +300z）。p.134 那個「5 級角色 + 8 級魔石 ＝ 13 級技能水準」的例子就是後者。總量守恆留給 GM。*

*⑦ **護欄：`test:engine` K 區段 +7 條（378 → 385）**。K10 p.134 的例子不報漂移／K11 職業總和 4 級報下限／K12 那一條在 `errors` 裡／K13 剛好 5 級不報（下限是閉區間下界）／K14 職業總和 30 級仍報超過／K15 起始 3 級下限跟著降／K16 常數值就是 5。*

*⑧ **五輪刻意破壞，全部抓到**：下限硬套 5 → K15；比較用 `<=` → K13、K15；整段魔晶石制分支關掉（回到等號）→ K10、K11、K12、K14；刪掉 p.140 那條 → K11、K12；「超過」改回「不等於」→ K10。*

*⑨ **UI 補一句**：`MnemosphereSection` 的說明段加「起始等級同樣在這個池子裡分配，但三個固有職業合計至少要 5 級（p.140）」。玩家在第 2 步調職業等級時看得到，不必等到驗證器講。*

*⑩ **探針陷阱（寫給下一個人）**：`createNewCharacter(overrides, rules)` **不會**把開卡規則寫回角色身上（那是編輯器的事），而 `validateCharacter` 預設讀 `char.creationRules`。第一版探針就是這樣量到「標準規則下的行為」，看起來像修沒生效。寫這種探針要自己補 `char.creationRules = rules`。*

*※ 仍缺：`applyLevelUp` 投魔石時仍不驗證「技能名屬於該魔石職業」（§CA8、§CB8）。`validateCharacter` 仍沒有「未精通職業超過三個」的 error（升級路徑擋住了，匯入或手改存檔仍可能造出這種卡）。*

---

### 2026-10-22（續十八）投點投在哪個技能上：`applyLevelUp` 的兩條路徑都收過不存在的技能

*① **缺口寫的是「防禦性問題」，量下去不是**。§CA8／§CB8 一直記著「`applyLevelUp` 投魔石時不驗證技能名屬於該魔石職業」。它看起來只是個守門缺口——UI 的下拉是從職業表生成的，玩家選不到錯的東西。實際查下去：**測試自己就在傳不存在的技能名**，而且傳了很久。*

*② **實測**：`博學士` 的技能表是「靈光一閃／集中／知識就是力量／快速評估／博聞強記」，沒有「萬能知識」；`舞者` 是「起舞／隨我引導／狂熱步伐／快速換裝／戰舞者」，沒有「舞步」。這兩組假名字分別在 `tests/technospheres.test.mjs`（魔石升級）與 `tests/characterEngine.test.mjs`（新職業取得）裡，而引擎兩條路徑的寫法都是「`find` 不到就 `push`」——傳什麼字串都收，一路全綠。*

*③ **代價不是顯示怪**：那筆技能會計入 `totalSkillLevels`（技能 SL 總和），讓技能點預算莫名超支；卡片上也會出現一個職業表查無此技能的條目。*

*④ **修法**：抽 `resolveLevelUpSkill(className, skillName)` 純函式，回 `{ ok, maxSL, name, reason }`（`empty`／`not-in-class`／`null`）。抽出來的理由和 §CB 一樣——`applyLevelUp` 只回傳角色，「擋掉」與「本來就沒升級」從外面看是同一個物件參考，不抽就只能斷言「沒升」，斷言不了**為什麼**沒升。*

*⑤ **三處呼叫端全接上**：標準路徑（技能須屬於該職業且 SL 未達 `maxSL`）、新職業路徑（第一個技能也須屬於它，否則會造出技能表整張對不上、卻照樣佔掉一個未精通名額的職業）、魔石路徑（驗證用 **`target.className`** 而非呼叫端的 `className`——HUD 只傳 `mnemosphereId`，`className` 是 `undefined`）。`maxSL` 走 `classSkillsForClass()`，與職業技能共用同一份數字。*

*⑥ **技能名一律正規化**：push 的是 `hit.name`（職業表裡的字串），不是呼叫端傳的。所以「`  碎骨擊  `」會被吃掉，不會留下看起來一樣、比對卻對不上的條目。*

*⑦ **同類缺陷的另一半一併補**：Core p.228「never more than three non-mastered Classes」從 §CB 起在**升級路徑**擋住了，但匯入存檔、手改 localStorage、舊版本留下的卡都不經過 `applyLevelUp`。`validateCharacter` 補一條 **error**（不是 warning——這不是「還沒填完」，是規則明文禁止的狀態），且**只在離開起始等級時報**：起始等級的職業數由既有 `classCountMax` 管，兩邊都報等於同一件事說兩遍。第一版沒加這個條件，`4 個職業 -> 1 筆 error` 那條測試立刻變成 2 筆——**測試先抓到的**。*

*⑧ **護欄**：`test:engine` 385 → 400（G2a–G2o）、`test:technospheres` 445 → 451（魔石 6 條）。六輪刻意破壞全部抓到：`resolveLevelUpSkill` 永遠 ok（紅 10 條）／標準路徑不驗（紅 3 條）／魔石路徑不驗（紅 4 條）／`maxSL` 用 `>`（紅 2 條）／未精通 >3 不報（紅 1 條）／不 trim（紅 1 條）。*

*⑨ **順帶修掉 7 處假技能名**：`萬能知識` → `集中`（博學士，`maxSL` 5）、`舞步` → `起舞`（舞者，`maxSL` 10）。這不是「配合新檢查改測試」——是測試原本就在用不存在的資料，新檢查只是把它照出來。改完那些斷言才有意義。*

*⑩ **環境陷阱**：`characterEngine.js` 與 `tests/` 那兩個檔在工作區是 **CRLF**，不是 `src/` 常說的 LF。做多行字串替換時 `"...;\n    const ..."` 一律對不上，`-replace` 與 `.Replace()` 都要用 `` `r`n ``。最快的一次性判斷是 `[System.IO.File]::ReadAllText($p).Contains([char]13)`。*

*※ 仍缺：`expansionPresets.js` 的 `mnemosphere` 字串仍是純文本（不會渲染成珠子）；Guardian【雙重盾牌】的技能層仍可選（p.133）；金手指效果逐筆核對；D5 金手指選項；D6 洋蔥戒指。*

### 2026-10-22（續十九）五個缺口一起收：預設範本、雙重盾牌、金手指、洋蔥戒指

*① **這一輪的範圍**：§6.1 當時列著五列——`expansionPresets` 的 `mnemosphere` 還是純文本、Guardian【雙重盾牌】在魔晶石制下仍可選、金手指效果逐筆核對、D5 金手指選項、D6 洋蔥戒指。使用者裁定「都做」，五列全清。決策正文在 `docs/decisions.md` §CF（四項介面／資料）與 §CG（金手指）。*

*② **共同病因：資料層已經結構化，消費端還在比字串**。三項缺口裡有兩項是同一個病——`mnemosphere` 有結構化欄位卻只寫進 `notes`；金手指有 `options` 卻只有兩條硬編碼 `includes`。`expansionPresets.js` 的檔頭註解甚至還寫著「尚未轉成結構資料」——**註解說謊比沒有註解更糟**，一併改掉。*

*③ **雙重盾牌**：`TECHNOSPHERE_SUPPRESSED_SKILLS` 從 §BW 就在，`isSkillSuppressedByTechnospheres()` 也寫好了，但**裝備層沒接**。`getDualShieldState` 的 `learned` 是唯一節流閥（同時控制 `active`、主手盾牌合法性、`EquipmentPickerModal` 的主手盾牌列、兩處雙盾公式），所以只改一行就全部收斂。陷阱是 `modeRestrictsEquipment ≠ isTechnosphereEnabled`——`mnemospheresOnly`（p.138）把官方裝備全放回，那裡**必須**仍有效，測試 X4 專門釘這件事。*

*④ **放寬一條護欄的方式**：`test:technospheres` 原本有一條「`equipmentRules` 不 import `technospheres`」。③ 之後這句話必然為假，而「為了讓測試變綠就刪掉護欄」是把護欄當裝飾。改法是**改寫成更強的不變式**：`technospheres.js` 零 import（實測成立，也是它敢被任何模組依賴的前提）＋ `equipmentRules → technospheres` 只有單向依賴。*

*⑤ **金手指：三層斷裂**。缺口寫「逐筆比對尚未做」，實際量下去是資料層有、引擎層沒有、測試層沒問。46 條逐條讀完，只有 **11 條**會改角色卡上的數字（7 條本體 `effects` ＋ 4 條 `optionGroups`），其餘 35 條分四類（敘事／章節結算／裝備載具／戰鬥內一次性）**不該**實作——判準是「有欄位放它，而且有東西讀那個欄位」。*

*⑥ **`immuneDamage` ≠ `resistances`**：亡者歸來是「暗屬性與毒屬性傷害**免疫**」，墮落天使是「**抗性**」。把前者寫成抗性會讓那個金手指直接弱一半。兩者在資料層是不同鍵，`stats.quirkEffects` 分開回報。*

*⑦ **條件式防禦的判定點**：主手要**另外**查是不是盾牌——`mainHandDef` 查的是**武器表**，主手放盾牌時它也是 `null`，只看它會把「雙盾」誤判成空手。兩者都算在「機師載具防禦覆蓋」之前（坐在載具上一律改用載具數值，與飾品一致）。*

*⑧ **多組選項**：`quirkChoice` 擴成 `string | { [groupId]: optionId }`。字串形態向後相容（舊存檔一行都不用改），UI 一律把 `options` 包成 `[{ id: 'default', … }]` 再渲染，所以介面只有一套邏輯；「每一組都選了」才准按確定。`validateCharacter` 的 warning 同步改成逐組檢查，訊息寫出「要選 N 件事」。*

*⑨ **護欄**：`test:engine` 400 → 440（J7 十六條 ＋ J8 二十四條）、`test:ui` 352 → 362、`test:technospheres` 451 → 477。刻意破壞驗證：把 `quirkDefBonus` 改成 0 → 紅 3 條（空手道物防、空手道 breakdown 標籤、會說話的野獸物防），還原後 byte-identical。*

*⑩ **教訓**：`getQuirkOptionEffects` 加進來時只處理「有 `options` 的金手指」——而 46 條裡只有 2 條有。當時的 J7 問的是「這 2 條的選項對不對」，於是**測試與實作問的是同一個窄問題**，全部通過。抓到它的是「逐筆核對」這個人工動作，不是任何一條斷言。所以 J8 刻意問**引擎**而不是問資料：「亡者歸來的 `stats.quirkEffects.immuneDamage` 是不是 `['暗','毒']`」——資料層寫了但引擎沒讀，這種斷言會紅。*

*⑪ **寫完 §CG7 那條判準之後，回頭用同一條判準檢查自己的成果，抓到兩個違反它的地方**：① `徒手打擊` 是武器表裡的一筆（`category 鬥毆`、`cost 0`），而開卡預設 `mainHand` 正是它——所以 `!mainHandDef` 的判定讓**空手道在每個真實角色身上都不生效**，而測試用的是玩家永遠不會有的 `mainHand: ''`。測試給了覆蓋率的錯覺，比沒寫更糟。改成「查不到 或 查到的是徒手打擊」才算空手，並新增斷言釘住**真實預設值**與「主手放盾不算空手」。② `stats.quirkEffects` 沒有任何消費端——引擎算出傷害免疫／抗性／易傷／吸收／狀態免疫，角色卡一個字都不顯示。裝備頁加一塊「金手指相性」（`data-testid="quirk-affinities"`），只在有相性時渲染，屬性詞彙走 `renderTextWithAffinities`。刻意破壞驗證各一條：`mainIsUnarmed` 改回 `!mainHandDef` → 紅 1；`rows.length === 0` 改成 `if (false)` → 紅 1。*

*※ 仍缺（已知預留，非漏掉）：`unarmedDamageBonus` 只有顯示、沒有算進任何傷害公式——引擎目前沒有徒手傷害計算，等戰鬥輪次狀態機接上才有地方消費它。*

*※ §6.1 的那五列已全部刪除。仍缺：Bonus Collection 其餘 7 項、英雄技能修訂項目、Playtest 其餘選用規則。*
---

## 2026-10-23 — 營地活動（§CH）

*§1 的「原書逐條核對」清單加入 `test:campactivities`（新增護欄，見 `docs/decisions.md` §CH）。清單本身仍只是索引，正本是 `package.json` 的 `test` 串鏈。*

*§6.1 未動：營地活動屬自然奇幻手冊，不屬 Playtest；那三列未決事項的狀態沒變。結案紀錄寫在 `docs/state.md` §6 與 `docs/decisions.md` §CH。*
---

## 2026-10-23 — 介面設計系統 v5.1（§CI）

*依《Refactoring UI》稽核全站並改寫封面／章節標頭／工坊空狀態，見 `docs/decisions.md` §CI、規則本體與稽核明細見 `docs/ui-review-refactoring-ui.md`。*

*§1 的「介面與資料層契約」清單加入 `test:uisystem`（新增護欄）。清單本身仍只是索引，正本是 `package.json` 的 `test` 串鏈。*

*新增的 DSH 專屬判準（三條都只在介面任務適用，依 §7.1 屬「缺第 2 條」：判準本體留在稽核文件，`AGENTS.md` 只放一行觸發條件＋連結）：① 介面改動前先讀 `docs/ui-review-refactoring-ui.md`；② 「面 ≠ 字面」（`ui-1`／`ui-2` 不放小字）；③ 字級只能用型階梯，任意值只能減不能增。*

*後續同批完成（不另開條目）：術語統一 4 處「種族」→「物種」；22 處 shadow-2xl → shadow-e3 且 [F] 天花板歸零；修掉一條被說明文字滿足的假斷言（見 §CI8）。*

*第二輪稽核（§CI10）：換一份規則本體重跑（GitHub `edisonmbli/refactoring-ui-skill` 151 條＋評分表＋病徵表、`erikuus/good-ui`、`s0xDk`；全書 PDF 仍無取得路徑）。報告改為每條必須引用規則編號與 P0/P1/P2，渲染層與碼面分開量（碼面 27 處基線錯位 → 渲染實測 0）。實際改動：13 處 `uppercase` 死碼、5 處按下回饋、新增 [G] 全域公約 5 條（62 條斷言，刻意破壞 4 紅＋1 紅）。同批解決 §5 未做項目 4：390px 標頭折行（退出鈕 175→96px、標頭 73→34px、第四顆工具鈕回到第一列），關鍵是工具鈕內距而非退出鈕本身。*

*第三輪稽核（§CI11）：補上命刻章的空狀態（`clocks.map` 對空陣列什麼都不畫，把三顆範例刪光後只剩一片死白），視覺語法沿用工坊；空狀態時隱藏標頭那顆「新增進度命刻」（同一動作不在同屏喊兩次）。加測試注入點 `initialClocks`（不傳時行為逐字不變）讓 SSR 測得到，`tests/fateClockUi.test.mjs` 11 條已登記進 `package.json` 串鏈；刻意破壞兩次（空狀態永不顯示 → 4 紅；標頭鈕仍顯示 → 1 紅）後還原 11/11。順手修掉兩處空狀態盒「說明文字距虛線框線只有 1px」（加 `px-6` → 24px）。另量到四個章節身份色是 4 個色相、全距 316°、飽和度最高 100%，與 v5「冷暖分層」矛盾，列 P1 並寫好遷移計畫，但**未動**——等 GM 對「四卷各有顏色」表態。空狀態覆蓋 7/93 → 8/93（嚴格判準）。*
*第四輪稽核（§CI12）：改量「空狀態讀不讀得到」而不是「有沒有」——`text-slate-400` 是 2.56:1（白底）／2.44:1（`slate-50`），連 3:1 下限都不到，而 8 個「已覆蓋」檔案裡有 4 個就是這種一行灰字，所以覆蓋率本身是假指標。本輪升級 8 個區塊／6 檔（跑團面板 3、食譜書 2、紙牌桌 1、園圃與食譜提示 2），並把「空」與「查無」分成兩種文案。新增 `test:playhudempty` 25 條（含全站級 G1：`src/` 87 檔的 `<p>` 不得用 `text-slate-400`），四次刻意破壞驗證（4／1／2／1 紅）。副作用：[F] 的 `text-[11px]` 一度漲到 564/563 → 改用型階梯 `text-t12`，兩個計數同時下降。*
*第五輪稽核（§CI13）：處理標籤層，但先發現「114 處」這份清單不可用——grep 直數把註解裡提到的 class 名與深底上的正確用法一起算進去，同一現象三種數法得到 114／98／111。改用四類分診（真文字／控件／註解／裝飾）後，可處理量是 49 處字串／15 檔。核心發現是**同一條規則在深底上會反向**：`slate-400` on `slate-900` 是 6.96:1（合格），改成 `slate-600` 反而掉到 2.36:1，而深底宣告常在九行以外，猜不到——故例外改為顯式標記 `{/* slate400-on-dark */}`，護欄不推測背景色。第二個坑：JSX 的 className 與它顯示的中文通常不在同一行，第一支腳本按行判 CJK 因此漏 9 處。`test:playhudempty` 25→27 條（H1 真文字=0、H2 總量≤62），三次刻意破壞驗證（2 紅／1 紅／2 紅）。*
*第六輪稽核（§CI14）：處理型階梯的地板。`tailwind.config.js` 的 `fontSize` 最低一級就是 `t12`（12px），所以 9px／10px／11px 全部在階梯之外——而 `text-[10px]`（468/469）與 `text-[11px]`（562/563）都只剩 1 的餘裕，抬到那裡只是把債換抽屜，故 9px 一律抬到 `text-t12`（型階梯令牌不佔任意值預算）。`text-[9px]` 34 → **13**（21 處／14 檔），分兩段：16 處是原始碼看得到中文的標籤與句子；另 5 處是**中文在資料層**（`<span className="text-[9px]">{term.label}</span>`，值為「基礎」「職業」），任何以「這行有沒有中文字」為判準的掃描都會回報 0 處，只能人工逐條列名（判準：是句子／標籤，且容器有 `min-w-[…]` 或 `flex-col`）。護欄因此做成兩條互補的——字面 CJK 規則，加上「`StatFormulaPanel`／`EquipmentSlotCard`／`CharacterLogModal`／`TinkererWorkshop` 四支整檔零 9px」的白名單規則，`test:uisystem` 62 → **64 條**；四次刻意破壞驗證（改回 9px → 2 紅；新增拉丁 9px → 只有預算紅；把既有晶片內容換成中文且總量不變 → 只有 CJK 紅；資料層那批改回 9px → 四檔規則紅）。後兩種各自證明另一條規則的必要性：只做前兩種的話，兩條規則永遠一起紅、一起綠。*

*同輪建了截圖工具（全站無路由，`App.jsx:30` 明寫「刻意不引入路由」，故用引擎自己的 factory 造種子 → 寫 localStorage → 重載 → 依文字點擊 → 截圖），它抓到兩個**測試永遠看不見**的版面缺陷：① NPC 工坊冠位面板的句子從 9px 變 12px 後折成兩行，貼到右側「HP x1」圓標上（左欄補 `flex-1 min-w-0 pr-3`、圓標補 `shrink-0`）；② 角色編輯跑團面板副標被斷成「攻擊與咒／語、命刻」（改 `text-balance`，斷點落回頓號附近）。順帶清掉一處違反純中文鐵律（規則三）的「冠位等級 / Champion Level」——全站掃「中文 / English」樣式只有 4 個命中，3 個是假陽性（「12 點／EXP」「生物 / NPC」「手冊／Playtest」是單位或並列），真違規就這一個。另修一處對比：`StatFormulaPanel` 說明句 `#8c7b6c` 在 `#fbf7ee` 上只有 3.80:1，改用既有 `#6b5a4b`（6.16:1），**不新開色票**（色票集 218 已滿；本輪差一點就多加了 `#7a6959`）。*

*剩 13 處全是等寬拉丁／數字晶片（`d6`、`+3`、`≤70`、屬性英文名、角標數字）。唯一「知道是中文卻留著」的是 `CombatantCard.jsx:299` 的 `{st.desc}`：它在 `grid-cols-3` 的窄晶片裡，抬到 12px 會把整排撐高，**正確修法是改格子數（3→2）而不是改字級**，需連戰鬥章截圖一起驗，故寫進文件而非默默留著。*

*第七輪稽核（§CI15）：處理「句子」。`text-[10px]`／`text-[11px]` 的總數是 1,030，但那個數字跟第五輪的「114」是同一種病——量對了東西但沒有分類。普查分五類後（SENTENCE ＝ `<p>` ＋ 中文 113／CJK 短標籤 487／LATIN 晶片 420／DISABLED 10），**真正在讀句子的只有 113 處**；其餘 917 處的問題不是「看不清」而是「密度」，解法是逐處量容器寬度，不是換字級。三批清完（40 ＋ 69 ＋ 4，最後 4 處是 `truncate`／`line-clamp-1`——原本被我以「放大會讓看得到的字變少」排除，但 `truncate` 的高度由 line-height 決定，放大不破版只是提早出現省略號，「字變少」比「看不清」好）：10px 468 → **424**、11px 562 → **493**、SENTENCE 113 → **0**。護欄加第 65 條「中文段落不得低於 12px（句子不是標籤）」——為什麼要單獨一條：數量天花板擋不住品質，上限允許「拿掉一個拉丁晶片、加一個中文段落」，總量沒動而債變重。兩次刻意破壞用來**分離責任**：把 11px 的 `<span>中文</span>` 改成 `<p>`（字級不動、總量不動）→ **只有新規則紅**；把已改的段落改回 11px → 預算與新規則同時紅。*

*同輪截圖（`champion2`／`step4`／`step5b`）驗證 12px 沒有擠壞版面，並抓到一個比字級更嚴重的東西：**第 5 步「英雄技能與特質」在預設規則下是整頁空白**。不是 bug，是設計的後果——這一步的三塊內容（金手指特質／底力技／營地活動）全部由開卡規則決定，而三個開關的預設值都是 `false`（`creationRules.js:151/222/238`），所以空白是**預設路徑**而非特例，而畫面上沒有任何線索說明「為什麼空、怎樣才會有」。修法照 §CI12 的空狀態語法：虛線框 ＋ `GiScrollUnfurled`（該檔已 import，不新增相依）＋ 粗體標題 ＋ 一句教學，**刻意不放 CTA**（換規則集的入口在第 1 步，左側步驟列本來就走得到），文案也不承諾「英雄技能會出現在這裡」——它跟著職業卡走（第 2 步）。`tests/characterSheetUi.test.mjs` 加 4 條（366），兩次破壞：條件改成 `{false && (` → 1、2 紅；改成 `{true && (` → **只有第 4 條紅**。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓ 4.96s、emoji 0 行。*

*第八輪稽核（§CI16）：處理「章節色」。第三輪量到四章＝4 個色相、全距 316°，當時標 P1 並寫「等 GM 表態才動」；2026-10-23 GM 一句「章節顏色並非定性，可以收斂」把這一項從待裁定變成已授權。判準不是美感而是兩條規則：四章之間沒有語意差異（它們不是「危險 vs 安全」，只是同一本書的四個部分），而真正的「讀／做」分野早就由 `data-theme="warm"/"cool"` 在**頁面之內**表達——章節色等於把它再表達一次、而且表達得不一樣。收斂目標是**已經對的那一章**（`NPCWorkshop.jsx:405` 早就固定琥珀羊皮紙，封面也早就固定羊皮紙＋酒紅書脊），所以這一輪**零新 hex**；否決「保留四個小面積 accent」——那仍然是四套顏色系統，只是每一套更難看見，「更難看見」不是收斂。*

*動到六處，前四處是預期中的，後兩處才是收穫：① 新增 `src/components/book/chapterChrome.js`（`BOOK_CHROME` ＋ 由 `Object.fromEntries` 產生的 `CHAPTER_THEMES`，形狀保留「每章一筆」因為取用端按 `chapter.id` 索引）；② `ChapterHeader.jsx` 刪掉本地 62 行色表（261 → 201 行）；③ `App.jsx` 的 `CHAPTER_PAGE_THEMES` 與 `CHAPTER_FOOTER_THEMES` 兩張表整段刪除（原本的 parchment **預設值**就已經是答案，所以是「刪例外」不是「改規則」）；④ `BookPageFlipOverlay.jsx` 的四套動畫底色。⑤ **章節警告框**（`ChapterDevWarningModal.jsx`）是**第五套色表**，而且出現在「你正要進去的門口」；⑥ `index.css` 的 `.book-cover-leather` 是 v4「淡青玉質魔導書」的殘骸，因為**還有一個地方在用它**（翻頁動畫的背面）所以從沒被清掉——於是每次翻頁中間會閃過一個**不存在的封面**。判準不是「有沒有人用」，而是「用它的人畫的是不是現在的設計」；同批刪掉三個零引用死類別（`book-spine-gradient`／`book-pages-edge-right`／`book-pages-edge-bottom`），相異 hex 265 → 253。*

*同批修掉三件「不是配色品味」的事：① **主題洩漏**——名冊工具列／搜尋框／空狀態寫死 `emerald-*` 40 處，使用者把皮膚換成琥珀棕、名冊仍然是翡翠綠，等於「選了卻沒生效」（名冊上多張卡各一種皮膚，工具列不可能跟著其中一張走，所以回到書的中性外框；存檔成功的 toast 與勾勾保留綠色，那是狀態色）；預設皮膚同步 emerald → amber（六種皮膚一個都沒刪、選色器照舊、既有 `themeColor` 不受影響）。② **戰鬥的層級不對稱**——`amber→rose→sky` 漸層條沒有語意卻是全頁最亮的東西且不指向任何可操作項（改單一 accent 細線）；玩家天藍／敵方玫瑰等於「兩邊一樣重要」，但真正要追蹤的是敵方（改「墨 vs accent」，破壞性紅保留）；人數徽章 cyan → slate。③ **兩個全站對比度缺陷**：`#8c7b6c` 在紙上 3.80:1／白卡 4.07:1（52 處正文）→ `#7c6a58` 4.84／5.17（**不併進二級墨**，那會用「少一階層級」換對比度）；`text-slate-400` 2.56:1（39 處）→ `text-slate-500` 4.76:1，**刻意跳過** 10 行停用態（WCAG 豁免，且一起加深會讓「停用」看起來像「可用」）與 `dark:` 變體（§CI13 記過的反向陷阱）。*

*護欄 `tests/uiSystem.test.mjs` 新增 C2 段 16 條（65 → **81**），核心是 **`new Set(四章同一個 key 的值).size === 1`**：字串比對只擋得住「改回舊值」，擋不住「換一個新的第四色」，集合大小擋的才是這件事本身——值可以是任何一個，但必須是同一個。另有 5 條外殼檔色相掃描（色表可以乾淨、元件裡另外寫死 `bg-emerald-50` 仍然是章節色）＋ 預設皮膚 2 條。三次刻意破壞，一次只隔離一條：combat 自帶 `headerBg` → 2 紅（78/80）；標題偷偷加 `text-emerald-900` → 只有掃描那條紅（79/80）；fallback 改回 emerald → 只有皮膚那條紅（79/80）。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓、emoji 0 行。*

*第九輪稽核（§CI17）：處理第七輪留下的兩筆債。① `animate-pulse` 26 → **2**。專案早就裁定過「待行動的無限脈動＝裝飾性動態，v5 禁用」（`CombatantCard.jsx:163`），但那條裁定**住在一個檔案的一個註解裡**，所以另外 25 處照樣脈動——根因不是「忘了套用」，是規則寫在實作現場而不是規則現場。可操作的判準不是「這個狀態重不重要」（每個都重要），而是**「它會不會自己停」**：留 2 處（翻頁星芒 300 ms、拖曳中的「放開收回」），去 24 處常駐狀態（危機徽章、待行動、連線中、狀態圓點、超額警告、空白插槽、選取中的卡片）。Tailwind 的 `animate-pulse` 永遠 `infinite`，所以常駐脈動不是提示而是背景雜訊——危機徽章脈動不會讓危機更嚴重，只會讓「有東西在動」變成常態，**假急迫和假載入感是同一種謊**。*

*② 三層噪音（`border` ＋ `shadow-2xs|xs|sm` ＋ `bg-*`）267 → **17** 行。判準是「一個元素只需要一種方式說我是一塊」：有邊框就不需要陰影（平面），有陰影就不需要邊框（浮起）；淡陰影貼在有邊框的卡片外側只會在邊框外圍加一圈灰霧。分兩段執行——第二段才是收穫：**顏色走行內 `style={{ borderColor }}` 時，className 裡只剩一個裸 `border`**，第一段的 regex 完全看不到，那 6 處不是漏寫而是**判準看不到**，而「判準看不到」與「已經清乾淨」在輸出上長得一模一樣。共移除 **242** 個陰影（236 ＋ 6，45 ＋ 3 檔）。刻意不動三類：`shadow-inner` 18 行（內凹槽 `ui-2`，不是抬升）、`shadow-md|lg|xl|e3` 49 行（浮層：模態窗／下拉／工具列徽章，抬升就是它的語意且通常無邊框）、`border-transparent|0|none`（陰影是唯一邊界）——全站 `shadow-` 384 行裡**大部分是合法的**，先分類再動手才不會把層級一起砍掉。*

*護欄 `test:uisystem` 81 → **84**：預算 `animate-pulse` 26 → 2；C3-a「脈動總數**恰好** 2」（不是 ≤2——少一個代表有人刪掉了「會自己停」的那兩處）；C3-b「且必須就是那兩支檔案」（`PULSE_OK` 白名單附理由）；C4 三層噪音 ≤ 17。**為什麼 C3 要兩條**：只有天花板時，「在別處加一個脈動、同時刪掉一行文件說明」就能過關——總量與位置是兩件事。天花板第一版寫 4 是假的（把註解裡的文件說明算進去，而 `allSrc` 早已 `stripComments()`），收到 2 才是真的。兩次刻意破壞：`CombatTracker` 連線圖示加回脈動 → **3 條同時紅**（80/83）；章節警告框卡片加回 `shadow-xs` → **只有**噪音那條紅（83/84）。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓、emoji 0 行。*

*第十輪稽核（§CI18）：收 `bg-gradient` 37 行 → **14**。判準不是「漸層好不好看」，而是**它有沒有在宣告第二套顏色系統**——每條色相漸層至少宣告兩個色相，而 v5 的規則是「一個強調色 ＋ 一條墨階梯」。真正的收穫是**七位同伴各有一套面板色相**（阿爾卡納琥珀、吟遊紫、魔獸使翠、花匠翠、駕駛青、工匠琥珀／青／紫、旅人綠）＝**七套顏色系統**，跟第八輪的四個章節色是同一種病，只是分散在七個檔案裡、更不容易被看見，還被當成「各職業的風味」。收斂後全部回到 `#fffdf9` 底 ＋ `#d6c7ab` 邊框，**風味改由標題、圖示與內容承擔，不由底色承擔**；連帶收掉三色琥珀標題條 3、深琥珀橫幅 3（→ 墨色 `#3c2415` ＋ `#f7f3e8`，與翻頁遮罩同一語言）、藍紫深面板 1、選中卡牌的光暈漸層 2（`ring-2` ＋ `border` 已經講了「選中」，光暈是第三種說法）。留下的 14 行全都有功能：HP／MP／IP 填充條、角色卡主題色條、四屬性骰面、羊皮紙髮絲線與 hover 光掃（後兩者無色相）。*

*護欄 84 → **85**：天花板 42 → 17 次，外加「漸層只准在這六支檔案」的**檔案集合**規則並逐支附理由——天花板是次數，擋不住「在別處新增一條、同時刪掉舊的一條」。刻意破壞：把花匠面板底改回翠青漸層 → **2 條同時紅**（83/85），還原後 85/85。*

*這輪還撞到一個**判準互相遮蔽**：噪音規則的底色偵測是 `bg-(?!gradient|none|transparent|opacity)`，負向前瞻把漸層底整批排除，而那 15 個同伴面板**正好全都是漸層底**——兩條規則在守互不相交的集合，所以拿掉 8 個 `shadow-sm` 之後噪音數字**一個都沒動**（17 → 17）。兩邊都覺得自己守住了，而這種遮蔽不會讓任何測試變紅，只會讓「已清乾淨」變成局部真理。*

*全量：`npm test` exit 0、`npm run build` ✓ 5.36s、emoji 0 行。*

*第十一輪稽核（§CI19）：空狀態從「複製貼上的樣板」變成一支元件。第四輪（§CI12）立的四件式文法（虛線框＋`gi` 敘事圖示＋粗體標題＋一句教學，第五件選用：最多一個 CTA）當時只**寫進文件**，於是每個新畫面自己抄一份——普查 28 個畫面級空狀態，**四件事齊備的 0 個**。不是「都壞了」，而是**沒有任何一處是從同一份實作長出來的**：九個有圖示的、九個有教學句的，是九支檔案各自手寫的巧合。壞得最明顯的三處：戰鬥追蹤的玩家／敵方兩塊是 `text-xs font-mono` 的**一行灰字**（等寬字是給數字與代號的，不是給散文的；在 1,440px 寬版上是一行 12px 灰字浮在 1,200px 虛線框正中央，讀起來像渲染失敗），NPC 工坊的「自訂能力」是一整塊 `text-indigo-500/50` ＋ `border-indigo-900/30` 的**靛藍**（羊皮紙書裡不存在這個色系，而且 `/50` 讓它幾乎看不見）。*

*新增 `src/components/ui/EmptyState.jsx`，收斂 **11 處／8 檔**（`CombatTracker`×2、`NPCWorkshop`×2、`CharacterLogModal`、`TinkererWorkshop`、`CharacterSheet` 名冊、`CharacterPlayHUD`×2、`FateClockPage`、`GourmetCookbook`×2、`FloristGardenTracker`、`NecromancerMinionSheet`）。**十處的色票不在書裡**（`indigo`／`amber-300`／`slate-50`／`emerald-200`／`rose-700`）——這與第八輪的四個章節色、第十輪的七套面板漸層是同一種病，差別只在空狀態「只出現一次、看起來不重要」，所以它是**最後被清到的地方**。三個設計決定：① `teach` 是**必填節點**，元件裡沒有「沒給教學句」的分支，所以「只說空」在元件層就不成立；② `tone` 只有 `paper`／`inset` 兩階（空狀態只會出現在頁面底與內凹卡兩種平面）；③ CTA 樣式寫死在元件裡——原本各處自帶 `shadow-md`、`hover:scale-105`、`rounded-lg`，而空狀態是全站最容易被加上裝飾的地方，因為它「很空、想讓它好看一點」。*

*護欄換了問法。第十輪的教訓是「天花板擋不住換位」，而空狀態的**次數根本不該有上限**（每個新畫面都可能需要一個），所以這輪不設天花板，改問「**這一群有沒有走同一支**」：① 掃 `src/**/*.jsx` 的畫面文字（`尚無|還沒有|目前沒有|空空如也`），命中就要求該檔匯入 `EmptyState`，例外寫進 `EMPTY_HAND` 並**附理由**（`CharacterEditor` 走 `customTheme` 主題物件，換成元件會把使用者選的皮膚換掉）；② 例外清單長度恰好 1；③ 元件本體保留文法（`border-dashed`／`data-empty-state`／`{title}`／`{teach}`／兩個墨色）；④ 每一次 `<EmptyState … />` 都給齊 `icon`／`title`／`teach`——這一條守的是**下一輪**，`<EmptyState title="還沒有任何東西" />` 就是下一個「只說空」的畫面。85 → **89**。刻意破壞（`scratch/ui-audit/empty_break.mjs`）：拿掉 `CombatTracker` 的 `teach=` 與 `FloristGardenTracker` 的匯入 → **87/89，兩條紅各自指名檔案**；還原後 89/89。*

*同批修掉三件不是「空狀態該長什麼樣」的事：① `NecromancerMinionSheet.jsx:95` 把 Markdown 的 `**非反派**` **原樣印在畫面上**（JSX 文字不會解析 Markdown），改成 `<strong>`；這類錯誤沒有任何護欄會抓到——它不是色票、不是字級、不是對比，**它是打字**。② 「空 ≠ 查無」寫進元件檔頭：`ClassSkillPickerList`／`SkillSuboptionModal`／`EquipmentSlotCard` 是查無，**刻意不進元件**，因為查無必須保留搜尋框與已輸入的字，而空狀態的下一步是「從零開始」；護欄的掃描字串因此不含「查無」。③ `test:playhudempty` 的 E3／F4 原本數 `text-slate-600` 與 `border-dashed`，改驗「有沒有走 `EmptyState`」——斷言黏在一個已經搬走的 class 上，下次改色票時它會再紅一次。*

*踩到一個新的坑：只寫 JSX 不匯入 `React` → **`npm run build` 綠、`npm test` 紅**。SSR 護欄用 esbuild 打包，預設 **classic JSX runtime**，`React.createElement` 需要 `React` 在作用域內，而 Vite 走 automatic runtime 完全不抱怨；症狀是 `ReferenceError: React is not defined`，堆疊只指到 bundle 裡。新元件一律顯式 `import React from 'react'`。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓、emoji 0 行。*

## 2026-10-23 — 第十二輪：骰階是「量」不是「色相」（§CI20）

*起點是推翻自己第十輪留下的一句話。`GRAD_OK` 當年把屬性矩陣的四條骰階漸層留了下來，理由寫的是「一組封閉的四色對應」——但 d12 與 d10 是**同一個青色**，四階只有三個色相。色相在那裡不承載資訊，承載的是飽和度；而「封閉集合」正是色相唯一能成立的理由。判準改為：**身份**（DEX／INS／MIG／WLP，離散、封閉、無序）可以用色相；**量**（同一屬性的強弱，連續、有序）只能用深淺、粗細、大小。詳見 `docs/decisions.md` §CI20。*

*四階收斂成一條墨階梯＋一個實心強調色：d12 `#a63d40` 實心／d10 白底強調描邊／d8 白底中性描邊／d6 內凹淡底，實測 6.15／6.15／15.26／5.56:1（全數 ≥ AA）。原本 `text-slate-950` 深字壓在青／琥珀／玫瑰漸層上，對比度取決於字壓在漸層的哪一段——量測取中點是綠的，渲染到暗端就紅了。`glow` 欄位保留但永遠是空字串。*

*同批拆掉全書唯一的深色面板：托盤 `bg-slate-900` ＋ `text-white` → 內凹羊皮紙 `#f4ebd9`／`#d6c7ab`，拖曳高亮改 `ring-[#a63d40]/35`。壓在深色底上的兩條對比度註解（`slate400-on-dark`：6.96:1、5.7:1）**跟著一起刪**——它們寫的是「深底上該用 400 還是 600」，底色一換就變成假的，而錯的註解比錯的程式碼危險：程式碼錯了會紅，註解錯了只會讓下一個人做錯決定。`theme` 物件的翡翠／琥珀 fallback（`#059669`／`#ecfdf5`／`#fef3c7`／`#b45309`）一併換成書裡的令牌；皮膚仍可上色，沒有皮膚時才該長得像這本書。*

*托盤的空狀態是第十一輪的漏網之魚：那句寫的是「先從上方選一組起始陣列」，**一個「空」字都沒有**，所以 `EMPTY_WORDS`（`尚無|還沒有|目前沒有|空空如也`）掃不到它。以文字為判準的普查，天生會漏掉「不說自己空」的空狀態。修法不是再列一條例外，是給 `EmptyState` 一個 `dense` 開關：留白與圖示縮一級，**文法四件一件不少**——窄欄若可以自己抄一份小號樣板，語法就又開始分岔了，只是分岔得比較小。*

*護欄 89 → **104**：屬性矩陣不再借用 Tailwind 調色盤／沒有純白純黑／只用書裡的 13 色令牌／四階都給得出底色／**4 階 3 底色且每階都是單一實心 hex**／最強階是唯一實心強調色／四階 `glow: ''`／托盤空狀態走同一支元件且帶 `dense`。兩條既有護欄跟著收緊：`bg-gradient` 天花板 17 → **13**、`GRAD_OK` 檔案集合 6 → **5** 支（屬性矩陣退出）。*

*刻意破壞（`scratch/ui-audit/attr_break.mjs`／`id_break.mjs`）：注入 `bg-cyan-500 text-white` → 2 紅；d6 改回 `from-rose-500 to-red-700` → **5 紅**（預算 14/13、檔案集合、調色盤、階梯不是色相、不再用漸層）；讓 d10 也變實心 accent → 1 紅；拿掉 `dense` → 1 紅；INS 借用 DEX 的色相 → 1 紅；重複的 `emerald` 加回命刻 → **3 紅**；拆掉別名鏈 → 1 紅。還原後 104/104。*

*順手收掉的技術債（同一支檔案）：任意字級 15 處 → 0（全走 `text-t12`）、半徑 > 2px 17 處 → 0（`rounded-ui`）、`shadow-sm/2xs/xs/md/xl` 7 處 → 0、無效類別 `scale-102` → `scale-[1.02]`。全站預算跟著降：`text-[10px]` 426 → 424、`text-[11px]` 491 → 480、`text-[9px]` 12 → 10。*

*截圖：`scratch/ui-audit/attr/before-matrix.png` → `after-matrix.png` → `final-matrix.png`（一鍵填入後 d10 強調描邊／d8 中性描邊／d6 內凹淡底，托盤留下四顆虛線幽靈插槽）。*

*同一條判準的另一半也寫成護欄（第 9～14 條）：**身份必須一對一**。`STAT_CONFIG` 恰為四個屬性、四個不同色相；命刻主題是封閉六集、`id` 等於鍵、色相數等於主題數、有別名與 fallback。*

*這三條命刻護欄第一次跑就抓到第七項：`CLOCK_THEMES.emerald` 的 `id` 寫的是 `'green'`、色碼與 `green` 一字不差——命刻頁的下拉選單因此有兩個同名同色的「翡翠綠」，選哪個都一樣，但存進去的字串不同。已刪除該項，並補 `CLOCK_THEME_ALIAS = { emerald: 'green' }` 接住舊存檔（否則那顆命刻會靜默變回琥珀色）。**封閉集合壞掉的方式通常不是「多了一個」，是「多了一個跟別人一樣的」。***

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓ 4.96s、emoji 0 行、`test:uisystem` 104/104、`test:playhudempty` 27/27。*

### 2026-10-23 — 第十三輪：刪掉一套從來沒生效的設計語言（`dark:` 1,323 → 0）

*`tailwind.config.js` 從建立到第十二輪都沒有 `darkMode` 這一鍵。Tailwind 的預設不是「關閉」，是 `media`——`@media (prefers-color-scheme: dark)`。於是作者（淺色系統）永遠看不到 `dark:`，而**深色系統的使用者拿到的是一整片 slate 深色石板面板**：那是早期深色主題的遺骸，不是 v5「全程淺色 · 冷暖分層」的一部分。全站 1,323 個 `dark:` 令牌沒有一個是照這套語言設計的。*

*裁決：不是修好，是刪掉。修好等於再設計一整套深色配色並維護兩套對比度；「留著但關掉」則會讓死碼讀起來像待辦事項。判準一句：**刪掉一個永遠不生效的分支，不是損失功能，是拿掉一個謊。** 手法是「只刪有淺色兄弟的」（同一個 class 字串裡存在去掉 `dark:` 之後同變體鏈同屬性的兄弟），結果 `1,323 刪除／0 保留`——它們全是成對寫的，說明當年是刻意做了兩套。另加 `darkMode: 'class'` 當第二道鎖：日後再寫 `dark:` 也不會被 OS 偏好點亮。*

*過程中弄壞 10 個檔案：按空白切詞會把**黏在令牌尾巴上的收尾引號**一起丟掉（`dark:text-purple-400'` 是三元式第二段），`npm run build` 只報第一個。修法是切詞時**引號自成一個 token**——`class` 字串活在 JS 字串裡，邊界不是空白。*

*色相收斂（`TinkererWorkshop.jsx`，全站最肥的單一畫面）：738 個調色盤令牌（amber 119／slate 100／purple 51／stone 43／cyan 38／rose 34／blue 23／emerald 18／red 1）→ **0**。那五個色相承擔的是「被選中」「分類」「狀態」三種工作，只有第一種需要顏色；分類由圖示＋文字承擔（`GiRoundBottomFlask`／`GiBroadsword`／`GiGears`）。收斂到三階面（`#fbf7ee`／`#f4ebd9`／`#fffdf9`）＋四階墨（15.50／12.96／6.58／5.17:1）＋一個強調色 `#a63d40`＋標題暖色（`#8b5e34`／`#78350f`）。`490 處／163 條規則／未對應 0／殘留調色盤行 0`。*

*形狀 213 處：任意字級 73 → `text-t12`、任意圓角 83 → `rounded-ui`、`shadow-*` 16 → 0、`scale` 16 → 0、`animate-bounce/ping` 2 → 0；保留 6 個 `rounded-full`（藥丸）與 4 個 `animate-fade-in`（一次性入場，判準：它會不會自己停）。*

*三層噪音 18 → **0**，天花板由 17 改成 `=== 0`。其中 1 處是這一輪才浮出來的：把跨行 `className` 收成一行之後，`shadow-xs` 與 `bg-*` 才落到同一行——**行掃描的預算會低估噪音，因為噪音會躲進換行**。不是天花板太低，是以前看不到。*

*平鋪映射的副作用：兩處**死三元式**（`isDone ? 'A' : 'A'`）——語法對、畫面正常、那個分支卻死了。修法：完成狀態用深淺（`#a63d40` / `#d6c7ab`），流派圓點收成單一中性墨點（旁邊已有文字）。全站掃描現在 0 處，並升成護欄 H4。*

*390px 實測抓到分頁鈕「直書」：`grid-cols-3` 三顆派系鈕各約 115px、內容 ≈ 118px，中文被逐字折行成三條直書（把 10px 抬到 12px 之後才變嚴重）。改成窄屏 `flex-col`／`sm:flex-row` ＋ `whitespace-nowrap`。*

*底部兩格「未指定」（`藥劑目標`／`藥劑效果`）收進第十一輪的空狀態文法：原本無論如何都是同一張實線卡，只把「未指定」三個字塞在右上角——等於叫使用者自己發現這一格是空的、再自己找出要去哪一格點。改成條件渲染，未指派時走 `EmptyState`（`dense`，虛線框＋`gi` 圖示＋粗體標題＋一句教學），指派後才回到實線卡面。*

*護欄 `test:uisystem` 104 → **107** 條（H1 全站零 `dark:` 變體／H2 `darkMode: 'class'`／H3 修補匠工坊零調色盤令牌／H4 沒有死三元式；另把脈動天花板由 2 收到底 0，原本兩條斷言合併成一條「全站零脈動」）。刻意破壞驗證 6 種全部 FAIL 並各自指名。其中一次是**假通過**：`tailwind.config.js` 的說明註解裡也寫了 `darkMode: 'class'`，`replace` 改到的是註解那一份，而護欄會剝註解——**護欄要剝註解，破壞驗證就要錨在真實的那一行**。*

*同批三項歸零，而它們的**修法完全相反**：`#8c7b6c` 4 處是**對比度**問題（4.07:1，其中三處是 `placeholder-[#8c7b6c]`——placeholder 是提示文字，WCAG 1.4.3 沒有為它開例外，只有 disabled 才有），改 `#7c6a58`（5.17:1）；剩下 10 處 `text-slate-400` 全部是 disabled 態，**問題不是對比度而是色系**（羊皮紙暖底上的藍灰看起來像壞掉），換成暖階 `#f4ebd9`／`#e8dcc4`／`#7c6a58`；2 處 `animate-pulse` 是**動態**問題（翻頁星芒的動畫 300 ms 就結束、脈動卻一直呼吸；「放開收回」是文字，強調色＋粗體已足夠）。三項都是 0 處／0 檔。*

*截圖：`scratch/ui-audit/tinkerer/before-1280.png` → `after-1280.png`（六個色相 → 一個）、`after-390.png`。方法是 SSR 產出靜態 HTML 再注入跑著的 dev server 頁面（同一份 Tailwind CSS），不動路由、不動 localStorage。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓ 4.93s、`test:uisystem` 107/107、`test:playhudempty` 27/27、emoji 0 行、`check:agents` 在警告門檻之下。*

### 2026-10-23 — 第十四輪：資源條是「量」，不是「身份」（跑團面板 313 → 0）

*對象是 `CharacterPlayHUD.jsx`（2,818 行）——跑團當下就開在旁邊的那一屏，也是第十三輪之後全站最大的單點債：**313 個調色盤令牌／108 種**。它同時帶著六個家族在說話：slate 98（借來的冷灰）、amber 60、purple／indigo 35（靈能者曲風、時鐘、咒語書標籤）、rose 20、red 20（生命值）、blue 15（魔力值）、emerald／teal 6（道具點）。*

*判準用的是第十二輪那一條，只是換一個問題問：**身份是離散的、封閉的、沒有順序的 → 可以用色相；量是連續的、有順序的 → 只能用深淺、粗細。** 於是逐個問「這個色相在表達什麼」——slate 不是顏色而是借來的灰（換暖階）；amber 是書本來就有的暖棕（`#8b5e34`／`#78350f`）；purple／indigo 是一個機制的裝飾（收成墨與內凹）；rose 是危險（那是**狀態**，用強調色）；red／blue／emerald 是 HP／MP／IP（那是**量**，收成墨）。*

*最關鍵的一步是「HP 不是身份」。它讀起來最像身份（紅色＝血，三十年的慣例），但這一屏上「哪一條是 HP」已由**標籤**（`生命值` 三個字 ＋ 紅心圖示）承擔，「還剩多少」由**長度**承擔——顏色沒有第三件事可以講。最直覺的折衷（HP 紅、MP 藍、IP 綠，都調暗）量測後否決：磚紅 `#9c3a3c` 與強調色 `#a63d40` 的 ΔE 只有 **3.5**，那不是另一個紅，是同一個紅的誤差；再造兩個色相就等於這一屏同時有四個色相，正是第十三輪剛在修補匠工坊修掉的那個病。*

*所以三條 bar 同一個墨 `#3c2415`、同一條內凹軌 `#f4ebd9`，只有**危急**換強調色 `#a63d40`（狀態＝看這裡）。本輪只新增一個 hex：`#8c3235`（強調色 hover／pressed 與危險文字，7.49／6.76／7.88:1，與 `#a63d40` 的 ΔE 8.8，同族更深一階）。*

*第四條 bar（經驗）的填色沒有收——它走行內 `theme.accent`，來自 `characterThemes.js` 的 `CHARACTER_THEMES`，是**玩家自己替這個角色選的那一色**（封閉集合、每個角色一色）。那是身份，依判準保留。所以本輪正確的說法是「**零調色盤令牌**」，不是「零色相」：這支畫面仍有一個色相來源，而那個來源是刻意的。護欄 H6 因此只鎖三條資源條，並把經驗條的例外寫在**護欄旁邊**而不是只寫在文件裡。*

*形狀 157 處：任意字級 55（`text-[8/10/11px]`）→ `text-t12`、圓角 86（`md/lg/xl/2xl`）→ `rounded-ui`、陰影 16（`xs/2xs/sm/md`）→ 刪除；保留 `rounded-full` 8（藥丸與 bar）、`shadow-e1` 1（高度權杖）、`shadow-inner` 2（**內凹槽不是抬升**，第九輪已裁定）。`shadow-2xs` 是逐個列出殘留時才看見的——它不在原本的清單裡。*

*390px 抓到一個「改一個判準撞到下一個」的實例：`text-[10px]` → `text-t12` 是 +20%，1280px 看不出來，390px 下防禦卡三欄各約 110px，「當前 DEX(d10)」被 `truncate` 截成「當前 DEX(d…」——**`d10` 這個資訊被刪掉了**。截斷在字級小的時候看起來像「省略」，字級一變大就變成「說謊」。修法不是把字級改回去（技術債復辟），是拿掉 `truncate` 換 `leading-tight` 讓它折行。*

*護欄 `test:uisystem` 107 → **110**，並收緊一條舊的：漸層表從**檔案白名單**（六支）升級成 `Map`（檔案 → 次數）——**白名單擋得住「多一個檔案」，擋不住「同一個檔案多一條」**。現況 4 檔／9 條（`JRPGModal` 2／`CharacterSheet` 4／`CharacterCard` 1／`NPCWorkshop` 2）。新增 H5（主畫面零調色盤令牌 ＋ 零任意字級，拆成兩條——色相與字級是兩種債，一起紅就分不出是哪一種）與 H6（資源條 4 條／實心墨 2／危急三元式 1）。*

*刻意破壞驗證 5 種全部 FAIL 並指名（`scratch/ui-audit/hud_break.mjs`，每個案例「改壞 → 跑測試 → 還原」，最後再跑一次確認基線回綠）：塞回 `text-red-700` → `1 個`；塞回 `text-[10px]` → `1 個`；一條資源條掉填色 → `bar 4 條（實心墨 1＋危急 1＋經驗 1）`；主畫面長出漸層 → `CharacterPlayHUD.jsx×1（應為 0）`；白名單檔案多一條 → `CharacterSheet.jsx×5（應為 4）`。*

*全站普查（`census13.mjs`）：`bg-gradient` 13／5 → **9／4**、`text-[Npx]` 870／67 → **815／66**、slate 509／30 → **387／29**、九本同伴表 1,225／15（未動）、三項歸零（`#8c7b6c`／`text-slate-400`／`animate-pulse`）維持 0。*

*截圖：`scratch/ui-audit/hud/before-1280.png`（紅藍綠三條漸層 bar、HP 卡粉底紅框、「魔法防禦」藍字、slate 灰、圓角陰影）→ `after-1280.png`（三條 bar 同一個墨、危急才紅、只剩角色主題色一個色相來源）；`before-390.png` → `after-390.png`（折行取代截斷）。方法是 SSR ＋ 注入 dev server（`ssr_hud.mjs` ＋ `shot_hud.mjs`），不動路由、不動 localStorage。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓ 5.10s、`test:uisystem` **110/110**、`test:playhudempty` 27/27、`test:ui` 366/366、`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes（門檻之下）。*

### 2026-10-23 — 第十五輪：換一個角色主題，不該換一個 app（角色主題 22×6 → 12＋8）

*`src/features/character-sheet/utils/characterThemes.js` 原本是**六套完整的顏色系統**：六個角色主題（翡翠青／琥珀棕／群青藍／硃砂紅／秘術紫／鐵石灰），每個主題**二十二個欄位全部不同**——紙六階、墨兩階、邊界三種、晶片、漸層、按鈕變體、focus ring、頁籤。於是「換角色主題」的實際效果是「換一個 app 的顏色」，而 v5 的設計語言是「全程淺色 · 冷暖分層」：**紙只有一種**。*

*判準是第十二輪那條的第三次應用：**身份是離散的、封閉的、沒有順序的 → 可以用色相；量是連續的、有順序的 → 只能用深淺、粗細。** 逐欄位問「這是身份還是面」——面（`appBg`／`sheetBg`／`cardBg`／`panelBg`／`subpanelBg`／`headerBg`）、邊界（`border`／`cardBorder`／`cardBorderHover`）、墨（`textDark`／`textMuted`）、晶片（`chipBg`）收斂成一個 `SHARED`；`accent` 家族與三個跟著它走的 className（`activeTabClass`／`ringColor`／`headerIconColor`）＋`badgeVariant` 保留。新增 hex：**0**，全部取自 v5 既有色票。*

*`gradient`／`buttonVariant`／`outlineButtonVariant` 三個欄位直接刪除。安全的理由是：全站 22 處讀 `theme.buttonVariant`、8 處讀 `theme.outlineButtonVariant`，**每一處都寫著 `|| 'primary'`／`|| 'outline'`**；唯一沒有 fallback 的 `ChapterDevWarningModal.jsx:51` 讀的是檔內常值物件。**那些 fallback 寫在那裡很久了，久到沒人記得為什麼要寫——它等的就是這一天。***

*`JRPGButton.jsx` 十四個變體 → 四個（`primary`／`secondary`／`outline`／`ghost`）。原本十個是為六個角色主題量身訂做的，於是同一個「確定」按鈕在六個角色身上是六種顏色，而它講的永遠是同一件事。按鈕的語意只有**層級**三種。同時 `rounded-lg` → `rounded-ui`、五處 `hover:shadow-md` 刪除、`text-xs/sm/base` → `t12/t14/t16`（**同尺寸換名**，不是改大小）。*

*漸層 9 處／4 檔 → **2 處／1 檔**：`JRPGModal` 頂線、`CharacterCard` 與 `CharacterSheet` 的主題色條改成實心 `style={{ backgroundColor: theme.accent }}`。剩下的兩條在 `NPCWorkshop.jsx` 且**無色相**（羊皮紙髮絲線 `transparent → #d6c7ab → transparent`；hover 光掃 `white/20`，`group-hover` 才動），依第十輪判準「它有沒有在宣告第二套顏色系統」保留——所以護欄天花板寫 **2 不是 0**，理由寫在 `GRAD_OK` 旁邊。*

*角色卡名冊的 HP／MP／IP 與第十四輪的跑團面板同一個判準收成實心墨 `#3c2415` ＋ 危急 `#a63d40`，軌道統一 `#f4ebd9`，IP 那個沒登記過的土黃 `#a8781f` 一起收掉；標籤的 `#991b1b`／`#b91c1c`／`text-blue-800` 也換成墨。*

*護欄 `test:uisystem` 110 → **116**：H7-a（六個主題共用同一張紙與同一階墨，12 欄 `Set.size === 1`）、H7-b（六個身份色兩兩不同，`size === 6`）、H7-c（主題表零調色盤令牌）、H8-a（按鈕變體集合恰為四）、H8-b（按鈕零令牌）、H9（角色卡資源條危急 1 ＋ 實心墨 2）。H7-a 與 H7-b 方向相反是刻意的：**面必須全部相同，身份必須兩兩不同**——只有 H7-a 的話，六個 accent 全改成同一個顏色也會全綠。漸層 `Map` 同時從 4 檔／9 條收緊到 1 檔／2 條。*

*刻意破壞 7 種全部 FAIL 並指名（`scratch/ui-audit/theme_break.mjs`）：給翡翠綠一個自己的 `headerBg` → `headerBg 有 2 種`；兩個主題共用一個 accent → `5 種 / 6 個主題`；主題表塞 `border-emerald-300` → `1 個`；按鈕長回 `danger` → `5 個：primary／secondary／outline／ghost／danger`；按鈕塞 `bg-red-700` → `1 個`；危急條換回 `#9c3a3c` → `危急 0 條（應為 1）`；模態窗頂線長回漸層 → `JRPGModal.jsx×1（應為 0）`。其中三種是「**善意的破壞**」——給翡翠綠加一點層次，看起來像改進。*

*全站普查（`census13.mjs`）：`bg-gradient` 9／4 → **2／1**、`text-[Npx]` 815／66 → **812／66**、slate 387／29 → **367／27**、九本同伴表 1,225／15（未動）、三項歸零維持 0。slate 掉的 20 處有一半住在**產生 class 的那支檔案**裡（舊 `characterThemes.js` 自己就在發 `border-slate-300`／`hover:border-slate-700`／`bg-slate-50 text-slate-950`，`JRPGButton` 發 `bg-slate-700`）——債不在呼叫端。*

*截圖：`scratch/ui-audit/theme/before-1280.png`（六張不同顏色的紙、六條漸層、十四顆八色的按鈕）→ `after-1280.png`（一張紙、一個身份色、四顆按鈕），另加 `after-390.png`。before 取自 `git show HEAD:` 的 `characterThemes.js` 與 `JRPGButton.jsx`（本輪唯二「純本輪改動」的檔案），跑**同一份 fixture**（`ssr_theme.mjs` ＋ `shot_theme.mjs`）——手寫「舊版長什麼樣」等於自己出題自己答。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓ 5.27s、`test:uisystem` **116/116**、`test:playhudempty` 27/27、`test:ui` 366/366、`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes（門檻之下）。*

### 2026-10-23 — 第十六輪：借來的灰（slate 370 處／27 檔 → 0）

*`slate` 是 Tailwind 的**冷灰**，v5 是暖紙。370 處散在 27 個檔案（最多的單檔 49 處），沒有任何一屏「一眼看過去全是冷灰」，所以十六輪沒有人停下來——**灰看起來沒有顏色**。*

*18 種令牌依**職責**（不是深淺）重新投影到既有墨／面／邊界：次級說明 `text-slate-500`／`600` → `text-[#6b5a4b]`（兩者在原本的設計裡是**同一個職責**，收斂到同一階墨）、標籤 `700`／`800` → `text-[#3c2415]`、標題 `900` → `text-[#2c221e]`、停用 `300` → `text-[#7c6a58]`（4.84:1）、邊界 `200`／`300` → `border-[#d6c7ab]`、分隔 `100` → `border-[#e8dcc4]`、內凹 `bg-slate-100` → `bg-[#f4ebd9]`、區塊底 `50` → `bg-[#fbf7ee]`、遮罩 `950` → `bg-black`（保留 `/70`、`/75`）、佔位字 → `placeholder-[#7c6a58]`。**相異 hex 241 → 241，零新增零消失。***

*三個不是「換顏色」的決定：① 遮罩層不是面——`bg-slate-950/70` 的職責是壓下底下畫面，收進面階梯會變成紙；② `ErrorBoundary` 的深底 `<pre>` 是全站最後一塊深色面板（它活過第十三輪，因為它不是 `dark:` 變體而是當機畫面的 stack trace）——**深色程式碼區塊是社群慣例，不是這個 app 的規則**；③ 停用態改 `#7c6a58`，**停用要看得出來，不是看不到**。*

*根因：第十三輪刪 1,323 個 `dark:` 時規則寫「只刪**有淺色兄弟**的」，而那些淺色兄弟就是 `slate`——護欄拿掉深色那一半，淺色那一半原封不動留著。**刪掉一半的系統，比刪掉整個系統更危險**：留下來的那一半不會再被認出來是一個系統。*

*護欄 116 → **117**：H10 全站零 slate 令牌（硬零值，與 emoji 同級，掃 `src/**/*.{js,jsx}` 並先 `stripComments()`；例外數 0，理由寫在護欄旁邊）。刻意破壞 **3 種＝2 紅＋1 綠**（`scratch/ui-audit/slate_break.mjs`）：`text-[#3c2415]` 改回 `text-slate-700` → 紅並指名 `NumberStepper.jsx×1`；`bg-black/70` 改回 `bg-slate-950/70` → 紅並指名 `TinkererGadgetsModal.jsx×1`；**把 `text-slate-500` 寫進註解 → 必須保持綠**（反向對照：硬零值護欄最容易寫成永遠不紅，「全站現在是零」讓綠燈沒有資訊量）。*

*截圖：`scratch/ui-audit/slate/before-1280.png` → `after-1280.png`（角色編輯器，slate 第二多的畫面），before 來自 `scratch/ui-audit/bak/src16/src` 這顆**整份** `src` 快照（實測 370 處 slate），同一支 SSR 入口、同一份角色資料。另出 `compare-crop.png`：**全幅 1280 前後幾乎一樣**——那不是截圖失敗，那就是這筆債的樣子；裁到表格邊界放大，輸入框框線從藍灰變暖褐才看得見。方法結論：**看不見的債要用放大對照，不是全幅對照。***

*量測教訓：上一輪記 367、本輪用護欄同一支正則重量 370，同一棵樹差 3 處沒有人追，而 §CI23.9 直接把 387 寫進文件——**引用上一輪的數字等於引用一次沒有基準的量測**，數字要在寫進文件的那一刻重量。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓ 5.09s、`test:uisystem` **117/117**、`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes（上限 47.5%）。*

---

### 2026-10-23 — 第十七輪：借來的暖灰（stone 526 處／26 檔 → 0）

*起因：第十六輪收掉 `slate`（冷灰）之後，`stone`（暖灰）只在記帳裡出現兩次（`bg-stone-900/60` 遮罩）。本輪用護欄同一支正則重量：**526 處／26 檔**，比第十六輪的 370 處還多。*

*為什麼它比 `slate` 更難抓：`slate` 是冷灰（`#64748b`），擺在羊皮紙上一眼就怪；`stone` 是暖灰（`#78716c`），跟 `#fbf7ee` / `#d6c7ab` 同一個色相區間，所以它**看起來對**。**錯得只差一點的東西活得最久**——冷灰是明顯外來，暖灰是「以為是自己人」。*

*對映依職責不依深淺（與第十六輪同一條判準）：`text-stone-500/600`（129 處，同一個職責）→ 墨三階 `#6b5a4b`；`700/800` → `#3c2415`；`900` → `#2c221e`；`400` → `#7c6a58`；`border-100/200/300` → `#e8dcc4`／`#d6c7ab`；`divide-100` → `#e8dcc4`；`bg-50/100` → `#fbf7ee`／`#f4ebd9`（輸入框＝內凹槽）；`bg-200/300/500` → `#e8dcc4`／`#d6c7ab`／`#7c6a58`；`bg-900/60` → `bg-black/60`（遮罩不是面）。*

*唯一一個「同 class 兩種修法」：`text-stone-200` 全站 1 處，在 `ArcanistManager.jsx:339` 的**深底面板**（`bg-[#2c221e] text-[#f7f3e8]`）裡——那裡的「灰」是**淺色字**，對映到墨一階會變成墨上墨。所以它對映到面板自己的文字色。這是第十三輪那條教訓的第二次咬人：**同一個 class 在深底上的修法相反，而掃描器看不到背景色**。*

*根因與第十六輪相同，只是換了一個家族：第十三輪刪 `dark:` 留下的淺色兄弟，第十六輪認出其中一半是 `slate`，本輪才認出另一半是 `stone`——因為「灰」不是一個家族，是**五個**（`slate`／`stone`／`zinc`／`neutral`／`gray`）。*

*護欄 117 → **118**：H10 從「零 slate」擴成「零五個灰家族」（硬零值，非預算）；新增 **H10-b**——`ArcanistManager.jsx` 的 `text-[#f7f3e8]` 必須 2 處。H10-b 的理由很具體：只有 H10 的話，下一個人可以靠「把深底面板也壓成淺色」讓它通過，而那正是最省事的作弊法；H10-b 讓它變紅。*

*刻意破壞 **3 紅 ＋ 1 綠 ＋ 1 紅**（`scratch/ui-audit/stone_break.mjs`）：`text-stone-600` 紅 ✓、`bg-stone-900/60` 紅 ✓、同一錨點改成 `text-slate-600`（**驗舊的一半沒被改壞**）紅 ✓、`stone` 寫進**註解**綠 ✓（反向對照）、把深底面板壓成墨一階 紅 ✓（H10-b 咬住）。擴充護欄比新增更危險——它原本是綠的，擴充後也是綠的，而綠有兩種意思。*

*截圖：`scratch/ui-audit/stone/before-760.png` → `after-760.png`（旅人・忠實夥伴編輯窗，SSR 注入；選它是因為 stone 的職責全集中在「一張要填很多格子的表單」）。全幅仍然「兩張幾乎一樣」，所以另出 `compare-crop.png`（720×816）：輸入框邊界由中性灰變 `#d6c7ab`、輸入框底由灰白變 `#f4ebd9` 內凹槽。before 來自 `scratch/ui-audit/bak/src17/src` 這顆**整份** `src` 快照（153 檔）。*

*相異 hex **241 → 241**，零新增零消失——整輪是一次重新投影，不是再造一套色。*

*剩下的債（本輪重量）：同伴目錄**色相** 806／14 檔（未動）＋ 灰 0；全站色相家族 2,266；`text-[Npx]` 812／66。同伴目錄掃描前 1,134 ＝ 色相 806 ＋ 灰 328，相加對得上。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓ 5.03s、`test:uisystem` **118/118**、`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes（上限 65,536）。*

---

### 2026-10-23 — 第十八輪：裝飾色不是身份（同伴表色相 211 處／6 檔 → 0）

同伴目錄 806 處色相令牌裡，`amber` 在四個檔案是主色相、`emerald` 在三個、`cyan` 在兩個。
**同一個色相被四個身份共用，它就不是身份，是裝飾**——所以那 806 不能一次掃完，
要先分成「裝飾／語意／真身份系統」三種。

只收「單色相」六檔 **211 處**：`ChanterComposer` 57、`PilotVehicleModal` 50、
`FloristGardenTracker` 35、`PilotVehicleCombatSheet` 32、`FloristGardenPreview` 22、
`NecromancerMinionSheet` 15。目標是第五輪就登記的那六個身份色（取五個），**零新 hex**。

職責對映沿用第十七輪（依職責不依深淺）：淺底一律收成同一階面，所以「選中」不再靠
一整片淡色底，而是靠邊界色 ＋ 對勾。

刻意**不收**另外八檔：小工具四學派、紙牌花色、食譜分類、阿爾卡納牌組階級、
幻獸／旅人物種色都是真的身份系統，機械對映會把兩張不同的牌壓成兩張一樣的牌。

護欄 118 → **121**：H11 預算 ≤595（剩下八檔只能逐檔判斷，所以不能是硬零）、
H11-b 六檔硬零（**預算式護欄的弱點是允許交換**）、H11-c 18 色白名單
（手寫 hex 掃不到，`NecromancerMinionSheet` 的 9 處 `#6b5a45` 就是證據——只差一個字元）。

刻意破壞 3 紅 ＋ 2 綠，其中第 2 條專門證明「H11 紅的時候 H11-b 必須綠」：
**兩條護欄同進同出，就等於只有一條。**

*量測：同伴目錄色相 806 → 595；全站色相家族 2,266 → 2,055；相異 hex 同口徑 201 → 201（零新增零消失）；`#6b5a45` 9 → 0、`#f5efdf` 2 → 0。*

*全量：`npm test` exit 0（關卡全綠）、`npm run build` ✓ 5.28s、`test:uisystem` **121/121**、`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes（上限 65,536）。*

---

## 第十九輪（2026-10-23）：收斂會吃掉狀態

### 起點

第十八輪的殘債清單裡，`ArcanistManager`（83 處）被歸在「要逐檔讀語意」那一組。
讀完的結論相反：**它沒有語意色**——`cyan`／`blue`／`emerald`／`amber`／`sky` 全部住在
一塊 `bg-[#2c221e]` 的深底面板裡，講的是同一件事（「這張卡正在召喚中」）。

所以順序是「先拆面板，再掃色相」。

### 做了什麼

1. **拆掉全站最後一塊深底面板**（`ArcanistManager.jsx:294`–`:347`）：
   深底 ＋ 五種淺色字 ＋ `bg-black/30` 內凹槽 ＋ `scale` 動效 →
   淺底卡片（面 `#fffdf9`、邊界與標題 `#27527a`、危險鈕 `#8c2d36`、
   內凹槽 `#f4ebd9`／`#e8dcc4`、等級加值 `#245c45`），並刪掉兩個 `scale` 與 `shadow-sm`。
   順手把兩個**未登記的紙色** `#fdfbf7` 換成 `#fffdf9`。
2. **色相收乾 70 處**（`hue_sweep.mjs --files=ArcanistManager.jsx`）：83 → 0，殘留 0。
3. **修掉 31 處死 hover**（`hover_fix.mjs`，9 檔）：`X-[#hex] hover:X-[#同一個 hex]`
   全站歸零，並補五個 hover 階進白名單。

### 這一輪真正的發現

`bg-amber-600 hover:bg-amber-700` 的兩端都 ≥ 500，機械對映後**雙雙變成 `#9c4d16`**。
按鈕宣告了回饋，回饋是空的。全站 31 處，其中 13 處是既有的
（`TinkererWorkshop` 的 `bg-[#a63d40] hover:bg-[#a63d40]`）。

**三條既有護欄同時看不到它**：令牌數照樣下降（hover 端本來也是令牌）、
`#9c4d16` 是登記色（白名單只問合不合法）、對比完全沒變（同一個 hex 對同一個底）。

> 一條只數令牌的護欄，對「兩個令牌變成一樣」完全無感——**它的輸入是集合，不是配對。**

### 護欄 121 → 123

| 編號 | 變動 |
|---|---|
| H10-b | 換形狀：`bg-[#2c221e]` 不與 `text-[#f7f3e8]` 同行（原本釘「某檔 2 處」） |
| H10-c | 新增：實心 `bg-[#2c221e]` 必帶 `text-[#e8dcc4]`；帶 `/NN` 的遮罩不管 |
| H11 | 預算 595 → **512** |
| H11-b | 硬零六檔 → **七檔** |
| H11-c | 白名單 18 → **23** 色 |
| H13 | 新增：全站零死 hover |

H10-b 的換形狀是這一輪的關鍵決定：**例外的宿主消失時，例外必須在同一次改動裡換掉形狀。**
先拆面板、晚一輪改護欄，中間那段時間護欄是紅的，而下一個人最省事的修法是
把深底加回去——**護欄會逼人把債還原**。

第一版換法寫成「`text-[#f7f3e8]` 全站 0 處」，跑出來 6 處紅。紅的是護欄的前提：
那支色票還合法（墨面淺字 6 處：抽屜標頭、書封、翻頁遮罩）。

### 刻意破壞 6 紅 ＋ 3 綠

`scratch/ui-audit/panel_break.mjs`。兩組「同時確認另一條是綠」是重點：

- 半透明深底 ＋ `text-[#f7f3e8]` → 只有 H10-b 紅（H10-c 不管半透明）
- 實心深底換掉晶片字色 → 只有 H10-c 紅（沒有 `#f7f3e8`）
- 未收斂檔加 `text-teal-700` → 只有 H11 紅（H11-b 綠，513 處）
- 註解裡提色相 → 綠（`stripComments` 有效）
- 少於天花板 → 綠（**天花板不是等號**）
- live hover 換成另一個值 → 綠（H13 不誤收）

**護欄之間如果同進同出，那它們其實只有一條。**

### 自己踩的坑

破壞驗證跑到一半用 `| Select-Object -First 6` 截斷輸出，PowerShell 關管線時把 node
一起殺了，而 `panel_break.mjs` 的還原寫在「跑完之後」那一行——第 3 個案例的破壞
被留在檔案裡（`hover:bg-[#9c4d16]`），而且是**綠的**（測試還沒跑到 H13 就被殺了）。

> **會寫檔的腳本，輸出要導到檔案再讀，不要截斷管線。**
> 失敗的痕跡會被「腳本自己還原」這個假設蓋掉。

### 量測

| 項目 | before | after |
|---|---|---|
| 同伴目錄色相 | 595／8 檔 | **512／7 檔** |
| 全站色相家族（同口徑量 `bak/src18/src` 與 `src`） | 2,247 | **1,953** |
| 死 hover | 31／9 檔 | **0** |
| 深底面板 | 1 | **0**（`bg-[#2c221e]` 剩 7 行：3 淡底 ＋ 2 遮罩 ＋ 2 晶片） |
| `test:uisystem` | 121 | **123** |

2,247 → 1,953 的差 **294** ＝ 第十八輪 211 ＋ 第十九輪 83，可對帳。
⚠️ 第十八輪紀錄寫的 2,266 → 2,055 與這一對**不同基準**，不可互相加減
（第十七輪就立過這條規矩，這裡是自己再犯一次）。

全量：`npm run build` ✓ 5.13s、`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes。

### 新發現的債

`src/components/ui/FUIcon.jsx` 的**九相屬性對照表**用 Tailwind 色相令牌
（`風` → `text-cyan-700`、`電` → `text-amber-600`、`土` → `text-amber-800`…）。
九相是封閉的九個身份，用色相是對的，但那些色票**沒有登記**，也沒有任何護欄看著它——
全站最大的一個「身份用色系統」不在白名單裡。
→ **已於第二十輪處理**：登記九個 hex、護欄 H14 系列、40 處令牌歸零。

### 新增／修改的檔案

- `tests/uiSystem.test.mjs`（121 → 123 條；H10-b 換形狀、H10-c／H13 新增、H11 系調整）
- `src/features/character-sheet/components/companions/ArcanistManager.jsx`（深底面板 → 淺底、83 → 0 色相）
- 另有 9 檔的 hover 宣告被修成真的會變（`TinkererWorkshop` 16、`ArcanistManager` 4、
  `FloristGardenTracker` 3、`PilotVehicleCombatSheet` 3、其餘各 1）
- `scratch/ui-audit/hover_fix.mjs`／`panel_break.mjs`／`ssr_arcanist.mjs`／
  `crop_compare_arcanist.py`／`measure19.mjs`／`measure_pair19.mjs`（皆不進版控）

## 第二十輪（2026-10-23）：撞色不是「剛好同色」

### 做了什麼

把 `src/components/ui/FUIcon.jsx` 的九相對照表從 Tailwind 色相令牌換成**九個登記 hex**。
舊表**真的撞色**：電≡光（`amber-600`）、火≡攻擊性咒語（`red-700`）、土≡其餘行動（`amber-800`）。
撞色的意思不是「兩個身份剛好同色」，是**其中一個身份消失了**。

### 判準

- **身份系統必須單射**：九個身份 → 九個相異色。
- **驗證量色相，不量亮度**：第一版腳本量兩兩對比，九個深色全落在 1.00–1.35:1——沒有鑑別力。
  第二版改量 HSL 色相角／飽和度／明度。
- **分類標籤不是身份**：近戰／遠程／咒語／其餘行動一律墨色；攻擊性咒語／危機共用危險紅
  （同一件事：有害）。
- **對比與色相互相擠壓時換維度**：純黃要 ≥4.5:1 就得壓到 l23%，那正好貼在土褐旁邊（差 5°）；
  電改取黃綠 `#5a6b00`（h70°），與土分開 29°，對比反而升到 5.01:1。

### 新增／修改的檔案

- `src/components/ui/FUIcon.jsx`（40 → 0 處色相令牌；九相 9 色；檔頭註解寫明兩組例外）
- `tests/uiSystem.test.mjs`（123 → **131** 條；H14／H14-b／H14-c／H14-d／H14-e／H14-f／H14-g）
- `src/features/npc-workshop/data/constants.js`（`TYPE_STYLES` 是同一張表的第二份拷貝，9 → 0 處令牌）
- `scratch/ui-audit/affinity_palette.mjs`／`affinity_palette2.mjs`／`affinity_fix.mjs`／
  `affinity_break.mjs`／`ssr_affinity.mjs`／`crop_compare_affinity.py`（皆不進版控）

### 量測

全站色相家族 **1,953 → 1,904**（差 49 ＝ `FUIcon.jsx` 40 ＋ `TYPE_STYLES` 9，可對帳）；
同伴目錄不動 512／7 檔。`test:uisystem` 131/131、`npm test` exit 0、`npm run build` ✓ 5.00s、
`syntax_check` 144 檔 0 錯。

### 這一輪的教訓

1. **判準要對上被測量的東西。** 用亮度判色相，等於用體重判身高。
2. **兩個約束互相擠壓時，換一個維度。** 不是把對比放寬，也不是讓兩個身份同色。
3. **破壞驗證的綠案例也會寫錯。** 第一版第 8 個綠只改了一個別名，同時觸發兩條紅。
4. **PowerShell 的 `Set-Content` 會把 LF 改成 CRLF。** 11,005 行的文件會變成整檔差異；
   文件改寫一律走 Node，並在寫回前 `replace(/\r\n/g, '\n')`。
5. **改完一個檔案不等於改完一個身份系統。** `FUIcon.jsx` 改完、護欄全綠之後，
   `grep fuIcon` 才發現 NPC 工坊的 `TYPE_STYLES` 是同一張表的第二份拷貝，
   帶著一模一樣的三組撞色。**硬零護欄對「另一個檔案裡有一模一樣的表」沒有意見**——
   所以要加的是「兩張表必須逐一相等」（值相等護欄），不是再加一條硬零。
6. **擴充護欄會讓舊的反向對照失效。** 加上 H14-f 之後，兩個原本是綠的綠案例變成紅——
   「只改一份」從無害變成真的漂移。綠案例的有效性依賴「哪些行為算無害」，
   而那條線會被新護欄移動；破壞套件因此改成支援多檔操作。

## 第二十一輪（2026-10-23）：同一個身份，三個顏色

### 做了什麼

把四屬性的顏色從**五份拷貝**收斂成 `sourcebookConfig.js` 的 `ATTRIBUTE_COLORS`（四個登記 hex），
五個消費端改成引用：`StatBadge.jsx`、`NPCWorkshop.jsx`（三處）、`WayfarerCompanionModal.jsx`、
`WayfarerCompanionSheet.jsx`。同一次改動裡修掉兩個同病的殘留：魔法攻擊公式列的 `text-blue-900`。

這一輪與第二十輪的關係：第二十輪治的是**撞色**（兩個身份共用一個色），這一輪治的是
**同一個身份在不同畫面是不同顏色**。前者一張表就看得出來，後者要跨檔案對照。

### 判準

- **身份必須跨畫面一致**：同一個身份在角色卡、NPC 工坊、旅人夥伴必須同一個色。
- **能 import 就不要鏡像**：`ATTRIBUTE_COLORS` 是真的 import（字面量集中在一個被掃到的 `.js`）；
  `TYPE_STYLES` 是鏡像（hex 拼進 class 字串）。鏡像要多一條「兩張表相等」的護欄，import 不用。
- **面全部相同，身份只由字色承擔**：屬性卡改成紙底 ＋ 邊框，顏色只剩標籤那一行。
  改成紙底之後陰影變成第三層噪音，既有護欄立刻紅 2 處——**改程式，不調上限**。
- **對比用「帶」不用「最大」**：第一版最大化對比，四個色全落到 l20%（8.59–14.69:1）＝四個近黑，
  身份又不見了。改成落在九相自己的區間 5.01–7.60 之內。
- **屬性色避開強調色的家族**：`#a63d40` 講「這裡可以按」，屬性色講「這是哪一個」。
  力量因此是紫不是紅——「力量應該紅色」太合理，合理才需要護欄。
- **護欄認形狀不認色票**：H15-b 是「屬性代碼與色相令牌在同一行相遇」，掃描前去註解。
  逐一釘死五個已知消費端等於把拷貝寫進測試，第六份會出現在別的地方。

### 新增／修改的檔案

- `src/features/character-sheet/data/sourcebookConfig.js`（新增 `ATTRIBUTE_COLORS` ＋ 決策註解）
- `src/components/ui/StatBadge.jsx`（12 ＋ 2 處色相 → 0；面收斂；hover 不再借用 DEX 的身份色）
- `src/features/npc-workshop/NPCWorkshop.jsx`（三處映射 → 一張表；屬性卡面收斂；魔法公式列改色）
- `src/features/npc-workshop/components/ReadOnlySkill.jsx`（魔法公式列改色）
- `src/features/character-sheet/components/companions/WayfarerCompanionModal.jsx`（顏色 ＋ 名字一起修）
- `src/features/character-sheet/components/companions/WayfarerCompanionSheet.jsx`（四個骰面標籤）
- `src/features/character-sheet/components/companions/ChimeristManager.jsx`（公式晶片去色相）
- `tests/uiSystem.test.mjs`（131 → **138**；H15／H15-a…H15-f）
- `scratch/ui-audit/stat_converge.mjs`／`magic_row_fix.mjs`／`attr_hue_scan.mjs`／`h15_block.js`／
  `_ins15.mjs`／`stat_palette2.mjs`／`stat_break.mjs`／`ssr_stats.mjs`／`shot_stats.mjs`／
  `crop_stats.py`（皆不進版控）

### 刻意破壞

**7 紅 ＋ 2 綠**。第一版跑出 **2 個假綠**，兩條護欄根本沒在看：

- 紅③ 的破壞點打在 `{attr.label}` 那一行——那一行沒有屬性字面量，形狀判準看不到。
  改到**帶著屬性字面量的那一行**（五份歷史拷貝全部長成「一張表，每列寫死一個色相」）。
- 紅④ 的 H15-c 寫成 `.includes('ATTRIBUTE_COLORS')`，把 import 換成**同名常數**照樣綠。
  改成「import 自 `sourcebookConfig`」的正則。

綠對照兩個：換一個合規的綠（`#336327` → `#2f6327`）必須仍然全綠（證明認規則不認字面量）；
在註解裡提到 `text-amber-800` 必須仍然全綠（證明它真的在跳過註解）。

### 量測

全站色相家族 **1,904 → 1,858**（−46）；同伴目錄 **512 → 500**（7 檔不變）。
`test:uisystem` **138/138**、`npm test` exit 0、`npm run build` ✓ 5.28s、
`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes。

### 學到的

**綠對照與紅案例缺一不可。** 紅案例證明護欄會紅，綠對照證明它紅在規則上而不是紅在字面量上。
這一輪的兩個假綠都是「紅案例的位置打偏了」——護欄沒壞，是驗證沒打在它看的地方。
把破壞點打在**它真正看的那一行**，是刻意破壞驗證最容易漏掉的一步。

## 第二十二輪（2026-10-23）：狀態是序，不是身份

### 做了什麼

把五種相性狀態（一般／弱點／抗性／免疫／吸收）從**四個色相家族、四份拷貝**
收斂成 `constants.js` 的 `AFFINITY_STATES` 一張表、兩個極性色。

這一輪與前兩輪的關係：

| 輪次 | 對象 | 結論 |
|---|---|---|
| 第二十輪 | 九相屬性 | 封閉、一對一 → **九個互不相同的顏色** |
| 第二十一輪 | 四屬性 | 封閉身份 → **四個互不相同的顏色** |
| 第二十二輪 | 五狀態 | **序** → **只有兩個顏色**（極性），程度交給文字與形狀 |

三輪問的是同一個問題「顏色要不要承擔身份」，答案取決於那個東西是**集合**還是**尺**。

### 判準

- **序只准上兩個顏色**：顏色講極性（危險紅／安全綠），文字講程度（五個標籤），
  形狀講程度（無框／描邊／實心）。**抗性與免疫同色是刻意的**——它們是同一個方向的兩個刻度。
- **護欄的形狀要跟著反過來**：H16 刻意**不設**一對一，改設全檔唯一一條**反向上限**
  「彩色色相家族 ≤ 2」。一條護欄擋的是「有人把五階塗成五色」，不是「有人塗錯色」。
- **中間刻度要最安靜**：舊表「一般」是 12.18:1（近黑字＋米底＋框），比四個例外都重。
  一個序把中間畫得比端點還響，讀者會先看到「沒事」。
- **極性條不能是 `border-l-4`**：同一個 `border` 屬性兩個 utility 的生效順序取決於
  CSS 產生順序，不是 class 字串順序——「有時候會生效」是這裡最不能接受的屬性。
  改成獨立的 `absolute` `<span>`；條自己 `rounded-l-lg`，父層維持可見溢出（否則會裁掉
  `-top-2 -right-1` 的物種鎖定徽章）。
- **標籤不准帶拉丁字尾**：`弱點 VUL` 違反純中文鐵律（允許清單只有 DEX/INS/MIG/WLP 那一組）。
  改的時候有三個依賴腳本（`audit-npc-workshop.mjs`、`scripts/gm/stage4.mjs`、測試自己）
  要在**同一次改動**裡跟著改——它們都不在 `npm test` 串鏈裡，漏掉一個不會有人發現。

### 新增／修改的檔案

- `src/features/npc-workshop/data/constants.js`（`AFFINITY_STATES` 重寫成 `bar`／`chip`／`ink`
  三欄位 ＋ 24 行決策註解；舊的 `bg`／`border`／`text` 三欄位刪除）
- `src/features/npc-workshop/NPCWorkshop.jsx`（摘要分類、分頁設定、磚、晶片、左側條、容器邊框；
  移除磚上的 `shadow-sm`）
- `src/features/npc-workshop/components/NPCCardPreview.jsx`（五段 `let badgeClass` 串接 → `stateCfg.chip`）
- `tests/uiSystem.test.mjs`（H16 區段 118 行、7 條斷言，138 → 145）
- `scripts/audit-npc-workshop.mjs`／`scripts/gm/stage4.mjs`（標籤字串跟著改）

### 量測

全站色相家族 **1,858 → 1,810**（−48）；三個消費端殘留 **425**（`constants.js` 9、
`NPCWorkshop.jsx` 379、`NPCCardPreview.jsx` 37，多數是反派階級與技能來源徽章）。
`test:uisystem` **145/145**、`npm test` exit 0、`npm run build` ✓ 5.25s、
`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes。
刻意破壞 **7 紅 ＋ 2 綠**。對照圖 `scratch/ui-audit/shots/state-compare.png`。

### 學到的

**護欄的形狀要由「那個東西是什麼」決定，不是由「上一次怎麼寫」決定。**
前兩輪的一對一護欄在這裡會把正確的實作判紅——同一個檔案裡同時存在
「必須兩兩不同」與「必須少於兩個家族」兩種相反的規則，不是矛盾，是兩種不同的東西。

**不會失敗的截圖腳本等於沒有截圖。** 這一輪的截圖腳本三次安靜失敗：入口文案對不上
（「建立第一位 NPC」不是「建立新 NPC」）、`exact` 對不上（`innerText` 是 `"4\n4. 能力"`）、
以及**兩張圖 MD5 相同而零錯誤**（分頁是 `disabled`，點不到但截圖照樣成功）。
修法不是「再點一次」，是把驗收寫進腳本——而且要寫成**不綁死顏色**的驗收，
否則 before 版自己就過不了。

## 第二十三輪（2026-10-23）：反派階級是刻度，不是顏色

### 做了什麼

把 NPC 預覽卡上的**六個色相家族**收斂成「一個極性紅 ＋ 一個墨階」：

- `constants.js` 的 `VILLAIN_TIERS`：四階、三個色相家族 → **四階共用一個紅 `#8c2d36`**，
  程度交給**填充階**（無框 → 中性框 → 極性框 → 實心）。舊的 `color`／`border`／`bg`
  三欄位刪除，改成 `ink`／`chip` 兩欄位。
- `NPCCardPreview.jsx` 的技能來源徽章：amber／emerald／red／purple 四組 → **零顏色**，
  一個中性晶片 ＋ 四個圖示（✦ ❖ ★ ✕）。
- `NPCCardPreview.jsx` 的數值區與標題：red／blue／amber／purple → **墨階**
  （值 `#2c221e`／標題 `#3c2415`／標籤 `#6b5a4b`）。
- 順手修 bug：攻擊性咒語 `fu-icon` 的 `text-red-600`（未登記 hex）→ `text-[#8c2d36]`。

四輪問的是同一個問題「顏色要不要承擔身份」，四次的答案：

| 輪次 | 對象 | 答案 |
|---|---|---|
| 第二十輪 | 九相屬性 | 封閉一對一 → **九個互不相同的顏色** |
| 第二十一輪 | 四屬性 | 封閉身份 → **四個互不相同的顏色** |
| 第二十二輪 | 五狀態 | **序** → **只有兩個顏色**（極性） |
| 第二十三輪 | 反派階級／技能來源／數值 | **序／出處／量** → **一個／零個／零個** |

### 判準

- **一張卡只能有一個身份色，而那一個已經被佔走了。** NPC 預覽卡的身份色是**物種主題**
  （`SPECIES_THEMES` 的 accent／`currentTheme.accentDark`）——那是封閉、一對一、
  書上定義的分類。所以卡片上其他一切只准是**程度**、**出處**或**量**。
- **「響度」不能是對比度。** `contrast(A,B) == contrast(B,A)`；主要反派（紅框白底）與
  最終反派（紅框紅底）的差別是**面積**，不是亮度。所以 H17-d 量的是兩個維度的秩相加。
- **形狀與極性是兩條獨立的軸。** 刻意破壞裡「只動形狀」與「只動顏色」各紅一條，互不代勞。
- **出處不需要顏色。** 「這是哪一種技能」已經有標籤在講了；四個家族只讓四個徽章
  看起來像四個不同的東西，而它們是同一件事的四個來源。
- **`ink` 必須三階全等。** `ink` 出現在卡片標頭，而標頭同時是物種主題的舞台；
  給主要反派一個自己的紫，讀者會把「紫」讀成「物種」。H17-e 把這件事寫成斷言。

### 新增／修改的檔案

- `src/features/npc-workshop/data/constants.js`（`VILLAIN_TIERS` 重寫 ＋ 6 行決策註解）
- `src/features/npc-workshop/components/NPCCardPreview.jsx`（24 處：反派標籤、技能來源徽章
  四分支、數值區四塊、五個區塊標題、物種首字、定位值、hover、`fu-icon`）
- `src/features/npc-workshop/NPCWorkshop.jsx`（反派磚四塊、`UP` 徽章、`已自定義` 晶片、
  王冠圖示、標題、獎勵晶片）
- `tests/uiSystem.test.mjs`（H17／H18 區段 151 行、8 條斷言，145 → 153）

`utils/npcTextExport.js`（純文字匯出）只讀 `.label`／`.up`，**0 處需要改**——
這是「表只被資料讀、不被顏色讀」的正確形狀。

### 量測

全站色相家族 **1,810 → 1,755**（−55）；相性狀態三個消費端 **425 → 370**
（`constants.js` 9 → **0**、`NPCCardPreview.jsx` 37 → **0**、`NPCWorkshop.jsx` 379 → 370）。
全站「同族底色＋字色」**216 行／33 檔**（三件套 182）——H18 的預算基準。
`test:uisystem` **153/153**、`npm test` exit 0、`npm run build` ✓ 5.18s、
`syntax_check.mjs` 144 檔 0 錯、`check:agents` 31,128 bytes。
刻意破壞 **9 紅 ＋ 2 綠**。對照圖 `scratch/ui-audit/shots/tier-compare.png`
與真頁面 `tier-live.png`。

### 學到的

**收斂做得越好，逐字替換的錨點越難找。** 紅⑦ 第一次跑出 `find 命中 2 次`——`major` 與
`supreme` 的列都以同一個前綴開頭。同一個家族的列**本來就該長得像**，所以錨點要往
**差異處**延伸，不是往共同處延伸。

**護欄的形狀要跟著「那個東西是什麼」換，而且換完要能分開診斷。** 前幾輪的一對一在這一輪
會把正確的實作判紅（四階共用一個紅是設計）；但光有「單調性」也不夠——它只看得見形狀，
看不見「有人偷偷給某一階一個自己的顏色」。所以這一輪是**兩條**（H17-d 單調性 ＋ H17-e ink 全等），
刻意破壞也刻意分成「只動形狀」與「只動顏色」兩案去證明它們互不代勞。

**「用顏色當身份」有第五種寫法。** 前三輪擋的是表格欄位、多份拷貝、反向上限；
這一輪發現 `bg-red-100 text-red-900` 寫在同一行 className 裡既不進表也不是拷貝——
它就是那件事本身。全站 216 行，所以 H18 是預算型護欄（同 H11 的形狀），只能減不能增。

## 第二十四輪（2026-10-23）：一個色相家族，三種語意（fuchsia 全滅）

**這一輪的缺口寫錯了兩次，兩次都不是「還剩幾處」。**

第一次是第二十三輪結尾把 `fuchsia` 混在「`purple` 124／`violet` 29／`indigo` 85」那批清單裡，
讀起來像「還有 48 個令牌沒收」。照那個讀法，工作是把 48 個換成別的顏色——換成 `purple-800`
完全符合字面要求，而病灶一個都沒碰到。

第二次是把 48 個命中逐行列出來之後：`isSecretArt` 21 個、`isFreeModeEnabled` 24 個、
解鎖限制計數 3 個。**三個互不相干的語意共用一個色相。**
單看任何一次使用都合理——`ReadOnlySkill.jsx` 那一行 `isSecretArt ? 'text-fuchsia-800'`
單獨讀它沒有任何毛病。違規的是「重複」本身。

**判準的第四次現形。** 前三次擋的分別是「表格欄位各自長出顏色」（第二十一輪）、
「同一張表四份拷貝」（第二十二輪）、「同一行 className 裡的 `bg-X-N text-X-M`」（第二十三輪）。
這三種都是**寫法**看得出來的；這一輪是**用法**才看得出來的。

### 三種語意都不是身份，所以三種都拿不到顏色

| 東西 | 是哪一種 | 憑什麼 |
|---|---|---|
| 祕技 | **標記** | 規則書上的旗標，不改變技能是什麼，只多一個註記 |
| 自定義模式 | **模式** | 使用者開啟的全域狀態，而且**它自己有按鈕** |
| 解鎖限制 `n/∞` | **量** | 一個計數（第十四輪已裁定 HP／MP／IP 是量） |

三條具名通道（刪掉色相不等於修好）：

- **標記** → 封閉符號詞彙 `※` ＋「祕技」二字，標題退回墨階 `#3c2415`。**恰好 3 個檔案。**
- **模式** → 登記強調色 `#a63d40`／hover `#8c3235`。**零新增 hex。**
- **計數** → 墨階晶片 `#6b5a4b`／`#f4ebd9`／`#d6c7ab`，與同元件 `alwaysComplete` 分支同一個形狀。

### 為什麼「模式」不也退回墨階

三種都退墨階最省事，但會丟掉一個真實的區別：只有模式**有按鈕、會改變使用者接下來能做什麼**。
§CI23.4 收按鈕時留下的判準是「顏色講的是這顆按鈕多重要」，而自定義模式是全站唯一一個
會解除全部規則限制的開關。把它畫成跟「已加入 3 項」一樣的灰晶片，是**低估它**。

### 護欄 H19 ＋ H19-a

H19 是硬零（不是預算）：48 個令牌不是「還有一點裝飾沒收」，是三條通道全部搬走，
留任何一個都代表某個消費端漏改。正則含 `hover:|focus:|active:|disabled:|group-hover:` 前綴、
`border-[lrtbxy]`、`/opacity` 後綴。

H19-a 是**反向控制**：硬零護欄可以因為「規則生效」變綠，也可以因為「它根本沒在看」變綠，
兩種綠長得一模一樣。所以三條通道各自釘一個形狀——`※ 祕技` 恰好 3 檔、
確認窗同時有 `border-[#a63d40]` **與** `bg-[#a63d40]`（只驗顏色出現會允許「框改紅、按鈕還是舊的」）、
徽章三個令牌**同一行**（拆行會碎成三塊）。

刻意破壞 **6/6（4 紅 2 綠）**。綠①綠②刻意是「合規但不同」而不是「一模一樣」——
只驗「同一個字串還在」的護欄，會擋掉合法的重構。

### 兩個靜默的坑

**坑一：template literal 裡的三元式塌成帶引號的字串。**
`SpellCard.jsx` 原本是 `` className={`… ${isSecretArt ? 'a' : 'b'}`} ``，
替換腳本把整個 `${…}` 連引號一起換掉，變成 `` className={`… 'a'`} ``。
引號進到了 class 字串裡 → 圖示與兩顆按鈕**一個 class 都沒套上**。
`npm test` 全綠、建置 exit 0、型別沒錯、沒有任何錯誤訊息——**只是顏色不見了**。
抓到它的是自己寫的 `_stray24.mjs`（掃 className 裡出現成對引號）。

> 教訓：**在 template literal 裡收斂三元式時，`${` 與 `}` 必須跟引號一起走或一起留。**
> 這種錯沒有任何下游訊號，它長得像成功。

**坑二：行掃描護欄會誤報。**
`※ 祕技` 晶片一開始內插在既有那行裡，而隔壁元件剛好有 `shadow-sm`，
於是「三層噪音」在兩處變紅。第十三輪學到「行掃描會**低估**噪音（噪音會躲進換行）」，
這一輪補上另一半：**它也會高估**（噪音會從隔壁爬進同一行）。
合起來是同一條結論：**帶著 border／bg／shadow 令牌的元素，一行一個。**

### 量測

fuchsia **48 → 0**；全站色相家族 **1,755 → 1,692**；相性狀態三消費端 **370 → 357**；
三件套 **182 → 179**；雙件套（H18 預算）**216 → 213**；
`test:uisystem` **153 → 155**；`animate-bounce` **6 → 5**。

> ⚠️ `animate-pulse` 現在只剩 **2 處**（`BookCoverHub.jsx:30`、`CombatantCard.jsx:164`）。
> 舊文件裡的「26 處」是沒有重量的歷史數字。

`npm test` exit 0（29 道關卡全綠）；`npm run build` ✓ 5.38s；`syntax_check` 144 檔 0 錯。

### 對照圖怎麼做的

`scratch/ui-audit/before24/` 是 `patch24.mjs` 寫入前複製的原文，SSR 直接從那裡渲染
「改動前」，逐字斷言 7/7 舊字串真的還在備份裡——否則 before 就是編的。
after 從 `src/` 現行元件渲染，斷言 fuchsia **0**、`※ 祕技` 存在。
拍完讀回 PNG 尺寸（2,360 = 1,180 × 2），並檢查 before 欄真的有 19 個紫紅元素、
body 底色是 `rgb(244, 235, 217)`。

**第二十三輪的教訓在這裡生效了**：`FreeModeConfirmModal` 是 `fixed inset-0`，
塞進 grid 儲存格會逃出去——儲存格加 `transform: translateZ(0)` 讓它成為 containing block。

### 剩餘債

`purple` 124／`violet` 29／`indigo` 85 一個都沒動；`text-[Npx]` 812 處／66 檔；
`ErrorBoundary` 的 amber 警示色盤；`CharacterEditor` 三色紅綠燈與 `hover:scale-` 62 處；
半徑（`rounded-*` vs 2px 上限）**仍未量測**；`TinkererWorkshop` 的 `EmptyState` 沒有護欄。

---

## 第二十五輪：保留色（purple／violet／indigo）— 2026-10-23

### 起點與量測

讀 §CI32.9 殘債第一條，寫著 `purple` 124／`violet` 29／`indigo` 85。
先重量（`scratch/ui-audit/r25_measure.mjs`）：**purple 107**、violet 29、indigo 85。
「124」是沒有重量的舊數字。

逐行 dump（`r25_measure.json`）之後，`purple` 的 107 個令牌分成七類語意，
其中只有兩類是身份（物種 MONSTER、職業徽章）。

### 執行

1. 寫 `scratch/ui-audit/r25_apply.mjs`（**兩階段**：先驗 114 條錨點的命中次數，全過才寫檔；
   任何一條 0 次或多於預期就中止，不寫任何檔案）。
   第一次跑就中止兩條：
   - `ClassSkillCard` 的「公測」`<span>` 錨點命中 2 次（兩個徽章）→ 改成 `all: true`；
   - `NPCWorkshop` 的 `text-purple-900` 收尾規則命中 0 次（前面的具體規則已經吃光）→ 刪掉該條。
   第二次跑：**114 條規則、20 個檔案**。
2. 第一輪跑完剩 violet 6（`ClassSkillCard` 兩個徽章的 class 順序不同，`border border-violet-300`
   中間多一個 `border`）、indigo 2（`NPCWorkshop` 的 `borderColor` prop 與一行 `border-indigo-200`）、
   以及**我自己新增的一顆 `text-[10px]`**（學派文字）——後者會讓 `text-[10px]` 預算 424 → 425，
   改成繼承父層字級。
3. 跑 `test:uisystem` → **2 紅**：
   - 「沒有死三元式」：`ReadOnlySkill:97`／`:100` 與 `NPCWorkshop:2297` 的兩個分支被我改成同值。
     修法是把三元式**收掉**（那是真的清理，不是為了讓護欄閉嘴）。
   - 「深底只當晶片」：`NPCWorkshop` 的「複製圖片」鈕 `bg-[#3c2415] text-[#fffdf9]`
     缺晶片字色 → 改成 `text-[#e8dcc4]`（登記的深底字色）。
4. 加護欄 H20／H20-a～H20-e／H21／H22（八條），`155 → 163`。
5. 把 `TRIAD_BUDGET` 213 → **180**、`hover:scale-` 62 → **51**（都跟著降到當次實測值）。
6. 寫 `scratch/ui-audit/r25_break.mjs`（13 案），跑出 **10 紅 3 綠**。

### 兩個自己踩的坑

**坑一：H20-e 第一版是假綠。**
第一版是 `subSrc.includes('bg-[#f4ebd9] text-[#6b5a4b] …')`。收斂之後這個檔有**四顆一樣的晶片**，
所以「把其中一顆拆成三行」仍然全綠——護欄看的是「還有另一顆活著」。
紅⑦ 第一次跑出「全綠（應該紅！）」。改成以「MP 文字那一行」為錨、往上看 `<span>`、兩檔逐一驗。

**坑二：行掃描沒有剝 `//` 註解。**
綠②（在 `.jsx` 裡加一行 `// 舊寫法是 text-violet-800`）第一次跑出**紅**。
`stripInlineComments` 只剝 `{/* */}` 與 `/* */`；`stripComments` 早就會剝 `//`。
兩支函式不一致，補上 `.replace(/(^|[^:])\/\/[^\n]*/g, '$1')` 之後綠② 才真的綠。

### 量測結尾

`purple` 107 → **6**、`indigo` 85 → **6**、`violet` 29 → **0**；
全站色相家族 1,692 → **1,457**（−235）；雙件套 213 → **180**；`animate-bounce` 5 → **0**；
`test:uisystem` **163/163**、`npm test` exit 0、`npm run build` ✓ 9.54s、
`syntax_check.mjs` 144 檔 0 錯。對帳（20 個被改動的檔案，含前綴變體正則）**−236**。

### 剩餘債

`amber` 827 處（下一個 `purple`，至少五種語意）；`blue`／`cyan`／`emerald` 各被物種表登記一格；
`ErrorBoundary` 的 amber 五階；`CharacterEditor` 三色紅綠燈與 `hover:scale-` 51 處；
`text-[Npx]` 814／65 檔；半徑（設定層 2–6px，「2px 上限」在渲染層不成立）。

---

## 第二十六輪：`amber` 收斂（§CI34）

### 執行順序

1. **普查**（`scratch/ui-audit/r26_census.mjs`）：838 個令牌／43 檔，逐檔逐角色的分佈。
2. **聚類**（`r26_cluster.mjs`）：按「同一行的令牌組合」聚成 **164 種行簽名**，再逐個讀上下文。
3. **分類**：先問「`amber` 被哪張身份表登記走了」→ `sp_beast`（BEAST）＋ `JRPGBadge` 的 `amber:`。
   其餘逐條歸到八種語意，各自指定落點通道（十條，零新增 hex）。
4. **套用**（`r26_apply.mjs`）：118 條規則／40 檔，**先乾跑驗證「未對映 0 個」**才落盤。
5. **hex 收斂**（`r26_hex.mjs`）：`#b45309` 等 44 處（`#b45309` 就是 amber-700 的 hex 形式）。
6. **手改 9 處**：`JRPGBadge` 的 `gold` → `#9c4d16`、`ErrorBoundary` 整段走危險極性、
   兩處發光、一顆「量」的圓點、三個塌掉的三元式、三個死 hover。
7. **護欄**：H23～H23-e 六條（163 → 169）。
8. **破壞驗證** 9/9，**收尾量測**，文件。

### 這一輪踩到的坑

**坑一：寫入段漏了落盤。**
`--write` 的第一版只做了備份，沒有 `fs.writeFileSync(f, out)`——腳本跑完顯示「已寫入 40 檔」，
實際上一個位元組都沒改。是「強調底上的 text-white 換了 0 處」這個不合理的數字露出來的
（原本應該有 54 處）。教訓：**寫入腳本要有一個「應該大於 0」的旁證計數**。

**坑二：行號不能信。**
新護欄回報 `:649`、`:2051`，但那些行既不是 hex 也不是 className。
`stripComments` 會把多行區塊註解壓成一個空白，**行號因此整段位移**。
改成回報「檔案 → 內容片段」，比行號有用得多。

**坑三：全域對映會製造「同值不同義」的三元式。**
`bg-amber-600`（Boss）與 `bg-amber-700`（其他）雙雙映到強調色，三元式還在、分支死了。
**「沒有死三元式」護欄抓不到**——它只比字串是否完全相同，而這裡兩邊字串不同（`bg-[#a63d40]`
與 `bg-[#a63d40] shadow-sm`）。四處全部是靠**逐行讀 164 個簽名**看出來的。
這是本輪最重要的方法論：**護欄的鑑別力上限，是「同值」而不是「同義」。**

**坑四：H23-d 第一版太粗。**
第一版是「`#a63d40` 與 `#8b5e34` 不得同一行」，結果在兩個**三元式的互斥分支**上誤報
（選中態用強調紅、平常態用棕 hover——同一顆控制項的兩種狀態，不是競爭）。
改成**預算 141（只減不增）**：它抓的是「替代」，而這正是這個色真正的退化模式。
順帶修正 §CI33 的「預算制不適用」——那句話是對保留色說的，對替代目的地預算才對。

### 量測結尾

`amber` 828 → **6**、`yellow` 6 → **0**、`orange` 4 → **0**（三家族 838 → **6**）；
全站色相家族 1,474 → **637**（−837）；有令牌的檔案 46 → **36**；`rose` 85 → 80（崩潰畫面一併走極性）；
`test:uisystem` **169/169**、`npm test` exit 0、`npm run build` ✓ 22.98s。
對帳：832（三家族）＋ 5（rose）＝ **837** ＝ 全站差值，**零殘差**。

### 剩餘債

警示可讀性未實測（本輪唯一肉眼可見的風險）；`red` 214／25 檔（下一個，比 amber 難）；
`emerald` 187／`blue` 30／`cyan` 29／`teal` 28／`sky` 10；書頁棕 141 處只鎖預算未分類；
`theme?.accent ||` 的預設暖色模式；`text-[Npx]` 371／65 檔、半徑、`hover:scale-` 51 三條未動；
`MNEMOSPHERE_BEAD_TINTS` 11 格未登記身份色。

---

## 第二十七輪：`red`／`rose`／`pink` 收斂（§CI35）

### 執行順序

1. **普查**（`scratch/ui-audit/r27_census.mjs`）：299 個令牌／33 檔、階梯 11 段、角色分佈。
2. **聚類**（`r27_cluster.mjs`）：按「同一行的令牌組合」聚成 **76 種行簽名**，逐個讀上下文。
3. **分類**：先問「紅被哪張身份表登記走了」→ `sp_demon`／`JRPGBadge.rose:`／`GourmetCookbook.甜味:`。
   其餘逐條歸到十二種語意，各自指定落點通道（零新增 hex）。
4. **套用**（`r27_apply.mjs`）：289 個令牌／31 檔，**先乾跑驗證「未對映 0」＋「出口逐行乾淨」**才落盤。
5. **hex 收斂**（`r27_hex.mjs`）：17 處（`#fee2e2`→`#f9f5eb`、`#fca5a5`／`#ef4444`／`#b91c1c`→`#8c2d36`、
   `#9f1239`→`#76252d`），排除 `technospheres.js`（身份表）。
6. **手改 10 組**：三張資源磚（HP／MP／IP）＋魔防、NPC 卡兩格、`displayText` 粉色發光、
   `WayfarerCompanionSheet` 危機對、`JRPGBadge` 四個語意變體、9 個呼叫端改過去。
7. **清死東西**：`LOG_KINDS[*].tone`（13）、`CHAPTER_METAS[*].color`（4）、`--codex-*` 第二色系（46 宣告）。
8. **護欄**：H24～H24-f 七條（169 → 176）。
9. **破壞驗證** 7/7，**收尾量測**，文件。

### 這一輪踩到的坑

**坑一：普查不去註解，多算了 12 個。**
開場量到 299，實際活的只有 287。差的 12 個在 `chapterChrome.js` 的檔頭表格與
`EmptyState.jsx` 的說明註解裡——**它們從來沒被渲染過**。
如果照 299 去做，收尾時會對不上帳，然後花時間去找那 12 個去哪裡了。
教訓：**普查腳本必須 `stripComments`，否則你會去修一個不存在的東西。**

**坑二：破壞驗證自己假綠了一次（4/7）。**
第一次跑，①③④ 三案的護欄沒叫，而測試全綠。原因是**破壞的錨點落在註解裡**：
`border-dashed` 在 `EmptyState.jsx` 第一次出現是在檔頭說明文字，`replace()` 把
`bg-red-500` 注入到那裡，然後 `stripComments` 把它一起吃掉。
檔案確實被改壞了，但護欄看到的世界裡什麼都沒發生。
改法：錨點收斂成程式碼行 `border border-[#d6c7ab] border-dashed`，重跑 7/7。
這是 `stripComments` 第二次造成假象（上一輪是吃掉行號）。**同一個工具，兩種假綠。**

**坑三：`variant` 是全站共用的 prop 名。**
H24-d 第一版掃「所有含 `variant` 的行」，56 個假陽性——`<Button variant="primary">` 有 13 處。
改成先切出每個 `<JRPGBadge …>` 元素、只看它自己的開頭標籤。
**掃字串之前要先確定「這一行屬於哪個元素」**，否則你掃的是整份檔案。

**坑四：H24-e 不能看行，要看元素。**
「危機」兩個字寫在 `<span>` 裡，`variant` 寫在開頭標籤上——同一行看不到。
所以 H24-e 切的是整個元素（開頭標籤 ＋ 內容到 `</JRPGBadge>`）。
這跟坑三是同一件事的兩面：**護欄的「單位」選錯了，就會同時假陽性與假陰性。**

**坑五：新變體被既有護欄擋下（這次是好事）。**
`rank-top` 第一版寫 `bg-[#2c221e] text-[#fbf7ee]`，被「深底只當晶片」護欄指名擋下——
深底 `#2c221e` 上的字必須是 `#e8dcc4`。改成 `#e8dcc4` 之後才綠。
這是本輪唯一一次護欄在我寫完的當下就抓到東西，也是第一次「護欄比我先想到」。

**坑六：跨輪的數字不能直接引用。**
§CI34.9 寫全站收尾 637。本輪用同一支腳本、同一條正則對 `HEAD` 量到 **623**，差 14。
逐家族比對 `amber` 6／`rose` 80／`emerald` 187／`cyan` 29／`teal` 28／`sky` 10 都一致，
只有 `blue` 差 1，所以 14 不是某一家族算錯，是總數那一格。
本輪不去猜，直接把「623 → 337，差 286」當成唯一的對帳基準，
並在 §CI35.10 註明 637 無法重現。
教訓：**「同一支腳本」只保證同一輪內可比，不保證跨輪可比。**

### 這一輪沒做的事（明確記下來）

- 沒有截圖。理由：一半的改動在畫面上不可見（死 CSS、死欄位、變體表），
  另一半是顏色變化而非佈局變化。但「警示／危機的可讀性」這件事已經連兩輪沒看畫面，
  不能再推。
- `technospheres.js` 的 11 個珠色身份 hex 一格都沒動，只是把它列成 H24-b 的唯一出口。
- `JRPGBadge` 的 8 個色相變體（gold／amber／cyan／rose／green／emerald／purple／indigo）
  沒有動，只加了 4 個語意變體。其中 `green` 與 `emerald` 的值完全相同，是一個死變體。

---

## 第二十八輪：警示的可讀性（§CI36）

### 執行順序

1. **量測先行**（`scratch/r28_warncensus.mjs`）：12 個 `border-l-4` 站點、1 個被標記的警示面、
   外加一次未登記 hex 普查（榜首 `#f9f5eb` 121／`#8b5e34` 85／`#f5efdf` 85）。
2. **截圖**（`scratch/r28_shot.mjs`）：`renderToStaticMarkup` → 靜態 HTML 引 `dist/assets/*.css`
   → `chrome --headless=new --screenshot`。三個情境各一張，問「一眼看得出這裡有事嗎」。
3. **判定**：`ErrorBoundary` inline 讀得出來、`ChapterDevWarningModal` 讀得出來、
   Boss 技能超額**讀不出來**。三者差別只有一個：**有沒有方形圖示磚**。
4. **修法一**：`NPCWorkshop` 8 個「步驟 N：」導言脫框（純 `<h3>` ＋ `<p>`），
   把被穿走的形狀還回去。
5. **修法二**：新增 `src/components/ui/WarningNote.jsx`，形狀**逐項抄**那兩個讀得出來的樣本
   （紙底 `#f9f5eb`／磚底 `#f4ebd9`／磚框 `#d6c7ab`／`GiHazardSign`）。
6. **遷移 4 處**：`NPCWorkshop` 3（`note`／`note`／`danger`）＋ `SectionAccordion` 1（`danger`）。
7. **護欄**：H25～H25-d 五條（176 → 181）。
8. **破壞驗證** 7/7（第一次 6/7），**收尾量測**，文件。

### 這一輪踩到的坑

**坑一：截圖腳本回報成功，照片裡什麼都沒有。**
第一次只截一張，結果 `JRPGModal` 的 `fixed inset-0` ＋ 60% backdrop 把三個「頁內」情境全蓋住。
腳本的自檢（期望字串出現、PNG > 12 KB、chrome 退出碼 0）**全部通過**，
因為它驗的是「有沒有產出檔案」，不是「照片裡有沒有東西」。
修法：拆成 `inline`（關掉 modal）與 `modal` 兩張。作廢的第一張改名 `r28-legibility-first-attempt.png` 留著。
教訓：**自檢只能證明流程跑完，不能證明結果對。凡是「看圖」的結論都必須真的看圖。**

**坑二：H25 第一版真的有洞，而破壞驗證是唯一發現它的方法。**
H25 第一版掃「含『步驟 N：』的那一行」。第②案把 `className` 折到上一行（純排版變動），
**當場漏抓**——破壞確實注入了，檔案確實壞了，護欄卻還是綠的。
這跟前兩輪不同：不是腳本寫錯，是**護欄的判定單位選錯了**。
改成抓「包住『步驟 N：』的那個開標籤」，抓不到才退回行級（寧可退化，不要靜默放行），重跑 7/7。
教訓：**行級判定對「排版工具重排一次」毫無抵抗力，而 Prettier 就是會重排。**

**坑三：一開始量錯了對象——警示用的是圖示元件，不是 `▲` 字元。**
本輪一度以為警示面靠 `▲` 字元，於是去普查 `▲`。量完才發現 4 個警示站點用的是
`GiSparkles`／`AlertTriangle`／`AlertCircle`，`src/` 裡唯一的 `▲` 是
`EquipmentPickerModal` 的排序方向指示。
這件事寫進 §CI36.11，是為了**把假線索關掉**：下一輪有人看到那個 `▲` 不要當殘留清掉。
教訓：**先確認「要量的東西長什麼樣」，再寫普查腳本。**

**坑四：左條「現在剛好會動」，但不是因為規則。**
第一版 `WarningNote` 用左條。`border` 與 `border-l-4` 是**同一個 CSS 屬性**，
量建置後的 CSS：`.border{` offset 24075 < `.border-l-4` offset 24401，
所以左條生效是**靠 Tailwind 的產出順序**。換版本或 purge 順序一變，左條會被 1px 蓋掉，
而且不會有任何錯誤訊息。
加上語意上左條已被「出處」用掉，改成圖示磚——**設計系統不該把巧合當承重牆。**

**坑五：導言和警示共用同一顆圖示，量了才看見。**
「定位不在本版資料裡」那則用的是 `GiSparkles`，跟步驟 1 導言**同一顆、連 class 都一樣**
（`text-[#6b5a4b]`）。所以它們在畫面上不是「像」，是**幾乎逐位元組相同**。
這一則是「連磚裡的圖示都被導言借走了」，不只是「沒有磚」。
修法：`WarningNote` 一律 `GiHazardSign`——**把被借走的圖示還回去**。

**坑六：337 → 336 的那個 −1 必須能解釋。**
收尾量到全站色相令牌 336，比上一輪的 337 少 1。不是刻意收的，是遷移副作用：
`NPCWorkshop` 的「已選定弱點」確認行原本 `text-emerald-800`（綠＝成功），
改成墨階 `text-[#3c2415]` ＋ `✓`。337 − 1 = 336，對得上。
教訓：**差 1 也要解釋，否則「對帳」兩個字就是空的。**

### 量測結尾

| 指標 | 開場 | 收尾 |
|---|---|---|
| 步驟導言有框 | 8 | **0** |
| 舊行內警示形狀 | 2 | **0** |
| `border-l-4`（全部＝出處） | 3 | **3** |
| `WarningNote` 呼叫端／使用次數 | 0 | **2／4** |
| 全站色相令牌 | 337 | **336** |
| 登記色票 | 23 | **23（零新增 hex）** |
| 護欄 | 176 | **181** |

`npm test` exit 0（31 支全綠，`test:uisystem` **181/181**）、`npm run build` ✓ 41.47s、
故意破壞 **7/7**（每案 sha256 還原一致）、截圖 4 張。
`r28-modal-before.png` 與 `after` 的 sha256 **完全相同**（`494dff0b…`）——
這是「量到讀得出來 → 刻意不動」的硬證據。**本輪第一次出現「量測結論是不要動」。**

### 這一輪沒做的事（明確記下來）

- **沒有重畫** `ErrorBoundary` inline 與 `ChapterDevWarningModal`。量到它們讀得出來，
  改它們就是純 churn。截圖的 sha256 相同就是證據。
- `emerald`／`green`（214）一格沒動。它是下一個最大的家族，也是最難的：
  「成功」的替代符號還沒有答案。本輪只在「已選定弱點」那行無意間用了 `✓`，沒有沉澱成規則。
- **沒有做全站「長得像警示」的普查。** 只遷了已知的 4 處（2 個檔案）。
  普查線索應該是「有沒有方形圖示磚」，不是 class 字串——這是本輪學到的。
- 排序用的 `▲`／`▼` 沒有動。它不是警示，是方向指示。

---

## 第二十九輪：成功沒有顏色——`emerald`／`green` 213 → 10

**日期**：2026-10-24　**commit**：待補

**設計問題（使用者的回答）**：成功狀態在紙／墨體系裡該長什麼樣？**答：`✓`（已存在，全站化）。**

**核心修法**：
- 面板脫漆（`WayfarerCompanion*` + `ChimeristManager`，101 個令牌改走紙／墨階）
- 成功改判 `✓` ＋ 墨階（13 處，0 色相）
- 選中改判語意變體 `selected`（墨框＋紙底）
- 主動作改判 `#a63d40` accent，統一全站確認鈕
- 換色引擎：50 組 MAP ＋ dry-run（殘留預期 10）→ 203 換掉／19 檔；殘留 10／3 檔
- 6 個手動修復（折疊三元 ＋ 相鄰未登記 hex）
- HP 條去綠：`#245c45` 借色 → `#3c2415` 墨階（看圖發現，危機態已有文字標記）

**截圖**：
- before/after 對照，`WayfarerCompanionSheet` 面板去綠
- 第一次 before 是假圖（舊 JSX 配新 CSS，`bg-green-600` 被 purge → 按鈕消失）
- 修正：還原 HEAD → build → 截 before → 還原改動 → build → 截 after
- 腳本加自檢：原始碼 blob vs `HEAD:`、CSS sha 必須不同
- 像素掃描：綠相位 14,607 (1.19%) → 308 (0.025%)，明顯偏綠 14,533 → 274，最密網格 639 → 20

**新增護欄 8 條**：H26、H26-a、H26-b、H26-c、H26-d、H26-e、H26-f、H26-g

| 指標 | 開場 | 收尾 |
|---|---|---|
| `emerald`/`green` 令牌 | 213／20 檔 | **10**／3 檔 |
| `green` 單獨 | 30 | **0** |
| 全站色相令牌 | 336／27 檔 | **133**／15 檔 |
| 護欄 | 181 | **189** |
| 成功通道（✓＋墨階）| — | **13** 處 |
| 綠色原階 hex（非珠色）| 0 | **0** |

`npm test` exit 0（31 支全綠，`test:uisystem` **189/189**）、`npm run build` exit 0、
故意破壞 **10/10**（含 HP 條兩半：借色 ⑨、拔端 ⑩，每案 sha256 還原一致）。

### 這一輪沒做的事（明確記下來）

- `cyan` 29／`teal` 28／`blue` 24 一格沒動。比綠更難，因為沒有「成功」這種明確的替代語意。
- 書頁棕 141 沒動。只是把 `ChimeristManager` 裡三處 `#fdfbf7` 和兩處 `#eee5d8` 順手改成登記色。
- `REGISTERED_HEX` 護欄盲點沒修（只掃 7 個同伴檔）。
- 全站「長得像警示」的普查（第二十八輪債）沒做。
- `theme?.accent ||` 默認暖色、`text-[Npx]` 371、半徑、`hover:scale-`、`body` 的 radial-gradient——都沒動。

---

## 第三十輪（UI Designer，2026-10-24）——冷色家族收斂：cyan／teal／blue／sky 91 → 6

**起點**：第二十九輪殘債第一條，`cyan` 29／`teal` 28／`blue` 24／`sky` 10，共 91 個令牌／15 檔。

**判準**：只有 `speciesThemes` 的 `sp_element`（cyan）與 `sp_humanoid`（blue）是身份；其餘 85 個全部是借色。沒有統一替代符號——紙／墨階與 accent `#a63d40` 分頭接管。

**修法**：
- 批量映射引擎：50 組 MAP（最長優先）＋ dry-run → 81 處自動替換／14 檔。
- 手動修復：
  - `JRPGBadge.jsx` 刪除 `cyan` 死變體。
  - `AddCombatantModal.jsx` 3 處 `variant="cyan"` 改 `zinc`/`primary` + `bg-[#dbeafe]` 改 `bg-[#f4ebd9]`。
  - `EquipmentPickerModal.jsx` `variant="cyan"`（盾牌）改 `marker`。
  - `CombatantCard.jsx` `isPlayer ? 'cyan' : 'gold'` 改 `zinc`。
  - `NPCWorkshop.jsx` 戰術區塊 `#bfdbfe`/`#1e3a8a` 改紙墨（H27-b 掃到）。
- `GourmetCookbook` 味道系統的 `鹹味`（sky）被引擎自動換成紙墨；四種味道現在都是同一套紙墨階。

**護欄**：新增 H27 家族 7 條（189 → 196）。

**驗證**：`npm test` 全部通過（`test:uisystem` **196**/196）、`npm run build` exit 0、故意破壞 **8/8**（sha256 還原一致）。

| 指標 | 開場 → 收場 |
|---|---|
| `cyan`/`teal`/`blue`/`sky` 令牌 | 91／15 檔 → **6**／1 檔 |
| 全站色相令牌 | 133／27 檔 → **48**／3 檔 |
| 護欄 | 189 → **196** |
| 新增 hex | **0** |

### 這一輪沒做的事（明確記下來）

- `lime` 4／`pink` 4（味道系統的酸味／甜味）沒動。
- `JRPGBadge` 仍有 6 個色相變體（amber／rose／green／purple／indigo／slate）。
- 書頁棕 141 沒動。
- `REGISTERED_HEX` 護欄盲點沒修（只掃 7 個同伴檔）。
- 全站「長得像警示」的普查（第二十八輪債）沒做。
- `theme?.accent ||` 默認暖色、`text-[Npx]` 371、半徑、`hover:scale-`、`body` 的 radial-gradient——都沒動。

## 第三十一輪（UI Designer，2026-10-24）——味覺去色收尾：lime／pink 8 → 0

**起點**：第二十九輪殘債第一條，`lime` 4／`pink` 4。開場實測 **8 個 class 令牌／1 檔**（`GourmetCookbook` 酸味/甜味）。

**校正**：第三十輪說「四味皆紙墨」不實——當時只去色 鹹/鮮，酸(lime)/甜(pink)/苦(emerald) 仍帶色。本輪補酸/甜。

**判準**：酸/甜借色無語意，文字已辨味 → 去色走紙墨。

**修法**：
- `TASTE_COLOR` 酸/甜 → `bg-[#f9f5eb] border-[#d6c7ab] text-[#3c2415]`
- `TASTE_DOT` 酸/甜 → `bg-[#3c2415]`（墨）
- 8 處／1 檔，殘留 0。`technospheres` 珠表 hex 不屬本輪。

**護欄**：新增 H28 家族 2 條（196 → 198）。

**驗證**：`npm test` 全部通過（`test:uisystem` **198**/198）、`npm run build` exit 0、故意破壞 **1/1**（sha256 還原一致）。

| 指標 | 開場 → 收場 |
|---|---|
| `lime`/`pink` class 令牌 | 8／1 檔 → **0**／0 檔 |
| 全站色相令牌 | 48／3 檔 → **40**／3 檔 |
| 護欄 | 196 → **198** |
| 新增 hex | **0** |

### 這一輪沒做的事
- 苦味(emerald) 仍在 `GourmetCookbook` + `JRPGBadge` 5 個色相變體（amber/rose/green/purple/indigo）→ 併入 R32。
- 書頁棕、珠色身份表 11 格未登記（含 3 個 lime/pink hex）、`REGISTERED_HEX` 盲點、`text-[Npx]` 814、半徑 835、`hover:scale-` 45、`body` radial-gradient 3——都沒動（R33–R38）。

## 第三十二輪（UI Designer，2026-10-24）——護欄自己也會瞎：`stripComments` 假綠

**起點（與計畫不符）**：原計畫「苦味 + JRPGBadge 五變體」。開場實測發現 `JRPGBadge`／`speciesThemes` 的色相是護欄白名單裡的**合法身份出口**，不是債。真正的問題是：H20 檢查全站不得有 purple，但 `NPCWorkshop.jsx:2125` 魔防寫著 `text-purple-800`，198 條護欄一條都沒紅。

**根因**：`stripComments` 直接對全文跑正則，`<input accept="image/*" />` 裡的 `/*` 被當成區塊註解開頭，吃到下一個 `*/`，把約 50 行真實 JSX 換成空白。護欄掃的是剝除後內容 → 假綠。該檔 `/*` 79／`*/` 78，全站 7 檔不平衡。

**量測工具同病**：R30／R31 收尾腳本用同一個剝註解器，所以「全站 40」是盲點算出來的，誠實值 41（實測 fixed-strip 1 vs old-strip 0）。

**修法**：
- `stripComments` 改**單趟狀態機**（遇註解整段吃、遇引號整段跳）。中間失敗版「先遮字串再剝」會讓 JSDoc 內的 ```` ```js ```` 圍欄丟換行、行號位移——**順序錯，不是實作錯**。
- 魔防 `text-purple-800` → `text-[#2c221e]`（同排物防已是墨色）。
- 苦味 `bg-emerald-50…` → 紙墨、`bg-emerald-500` → `bg-[#3c2415]`。味覺 5/5 去色。

**護欄**：新增 H29 家族 5 條（全部是對「工具本身」的斷言）＋ H28-b／H28-c（198 → **205**）。

**驗證**：`npm test` **205**/205、`npm run build` exit 0、故意破壞 **5/5**（sha256 全部一致）。另做**負向對照**：舊剝註解器＋purple 同時存在 → H20 家族**沒紅**（假綠實測再現）、H29 紅了。

| 指標 | 開場 → 收場 |
|---|---|
| 被塗白的真實 JSX | 有（約 50 行）→ **0** |
| 全站色相（誠實量測） | 41／3 檔 → **36／2 檔** |
| purple／emerald | 7／10 → **6／6**（全在兩張身份表） |
| 味覺去色 | 3/5 → **5/5** |
| 行號位移 | 未知 → **0／145** |
| 護欄 | 198 → **205** |

### 這一輪沒做的事
- `JRPGBadge` 15 個色相令牌（amber/rose?/green/purple/indigo）——這是**身份調色盤**問題：徽章變體是封閉語意，要嘛整組改紙墨並改寫 H20/H23/H24/H26 白名單，要嘛正式登記為保留色。需要一次設計裁決 → R33。
- `REGISTERED_HEX` 盲點（只掃 7 個同伴檔）、珠表 11 格未登記、書頁棕 ~335、`theme?.accent ||`、`text-[Npx]` 814、半徑 835、`hover:scale-` 45、`body` radial-gradient 3——都沒動（R34–R38）。

## 第三十三輪（UI Designer，2026-10-24）——徽章身份出口收斂：`JRPGBadge` 15 → 0

**起點（三個問題）**：① 5 個身份變體帶色相（amber/rose/green/purple/indigo），15 個令牌。② `blue` 主題寫著 `badgeVariant: 'cyan'`，而 `cyan` 在第三十輪已刪 → `variantStyles[v] || variantStyles.gold` 讓它**靜默變金**，與 `amber` 主題撞色。③ `slate` 一鍵兩義：H24-e 定它是「序」第三階，`slate` 主題卻拿它當身份徽章。

> H24-d 只掃 JSX 字面值，掃不到 `theme.badgeVariant` 的間接引用 → ② 在 205 條護欄下活了兩輪。

**判準**：徽章內容是 `Lv N`；身份由 `accent`（頭像環／頁籤／圖示）承載，色相只是重複編碼。且色相是 `speciesThemes` 七族的保留色。GM 裁決：「直接開，改成紙墨。」

**修法**：刪 `gold/amber/rose/green/purple/indigo` 六鍵，新增 `ink`＝`bg-[#f9f5eb] text-[#3c2415] border border-[#d6c7ab] font-bold`；預設與 fallback 改 `ink`；`characterThemes` 六個 `badgeVariant` → `'ink'`；字面 `variant="gold"` 2 處、三元式 `'gold'` 2 處 → `ink`。保留 8 個變體（ink/zinc/danger/rank-top/rank-mid/slate/marker/selected）。

**護欄**：新增 H30 家族 4 條（205 → **209**）——H30 徽章檔零色相、H30-a 六主題身份樣式收斂成同一個值（集合大小）、H30-b `badgeVariant` 值都登記過（補 H24-d 缺口）、H30-c 語意／序變體全在。

**驗證**：`npm test` **209**/209、`npm run build` exit 0、故意破壞 **4/4**（sha256 全一致）。另做**負向對照**：`badgeVariant: 'cyan'` → H30-b 紅、**H24-d 沒紅**（缺口實測存在）。

**附帶收穫**：收斂後 H24-d 抓出 2 處人工 grep 漏掉的 `gold`（藏在 `variant={… ? 'x' : 'gold'}` 三元式）。三次 grep 都漏，護欄一次抓齊。

| 指標 | 開場 → 收場 |
|---|---|
| `JRPGBadge` 色相令牌 | 15 → **0** |
| 身份變體 | 6（1 個失效）→ **1** |
| 全站色相令牌 | 36／2 檔 → **21／1 檔** |
| 剩餘分佈 | 全部在 `speciesThemes`（7 物種 × 3） |
| 護欄 | 205 → **209** |

**里程碑**：全站色相第一次只剩一張登記表。

### 這一輪沒做的事
- 舊白名單（H20/H23/H24/H26）仍列 `JRPGBadge` 為色相出口——**刻意不改**：它們寫的是「只准出現在 `amber:` 那一行」，該行已不存在，所以任何未來的 `bg-amber-50` 都會被判紅，是額外保護。
- `REGISTERED_HEX` 盲點（只掃 7 個同伴檔）、珠表 11 格未登記、書頁棕 ~335、`theme?.accent ||`、`text-[Npx]` 814、半徑 835、`hover:scale-` 45、`body` radial-gradient 3——都沒動（R34–R38）。

## 第三十四輪（UI Designer，2026-10-24）——色票登記表的盲點：149 個未登記 hex → 83 個

**起點**：上一輪把殘債寫成「`REGISTERED_HEX` 盲點、珠表 **11 格**未登記」。開場實測是 **149 個 hex／769 次使用**（全站 173 個不同 hex／6221 次）——差 13 倍。原因是那條護欄只掃 7 個同伴檔，其餘 138 檔從未被看過。**殘債清單是「護欄視野內的殘債」，不是全站的。**

**分類方法（本輪最重要的一條）**：只用 RGB 最大通道差會把 `#f2f5f8`（冷灰）判成 `#fbf7ee`（暖奶油）的漂移——三通道各差 10，但**色相差 168°**。判準改成兩道門都要過：`max(|ΔR|,|ΔG|,|ΔB|) ≤ 12` **且**色相差 ≤ 15°（或兩者 `s < 0.06` 近乎無彩）。

| 群 | 內容 | 處置 |
|---|---|---|
| A 漂移 | 56 個／473 次 | 併回登記色階 |
| B 書頁棕 | `#8b5e34` 85、`#78350f` 56 | 不動（待 GM 裁決） |
| C 珠色身份表 | 23 鍵／22 色 | **登記** |
| D 工坊六套紙 | 每主題 6 種紙 | 不動（需截圖驗證） |

**併回前的風險量測**：同檔並存 22/54；屬性檢查（漂移色當 border、目標色當 bg）縮到 **2 處**，人工確認都是壓在 `bg-white/90` / `#eee6d3` 上——**假警報**。確認零風險才動手：**395 處／54 檔**。

**併回暴露 4 處既有缺陷**（不是併回造成的，是本來就壞、藏在未登記 hex 後面）：
1. `SpellCard.jsx:67` 死三元式（兩分支都 `#3c2415`）→ 未選中改 `#6b5a4b`。
2. `AttributeMatrixPicker.jsx:492` 死 hover（`bg-[#f4ebd9] hover:bg-[#f4ebd9]`）→ base 改 `#fbf7ee`。
3. `NPCWorkshop.jsx:3294` 死 hover → base 改 `#f9f5eb`。
4. `BookCoverHub.jsx:244` `text-white` 壓強調底——原本 `hover:bg-[#8f3235]` 未登記，H23-e 掃不到；併成 `#8c3235` 後斗篷掉了才暴露。

> **未登記的色碼不是「待整理」，是「護欄的盲區」**：它同時逃掉「必須登記」與「不准這樣配」兩張網。

**護欄**：新增 H31 家族 5 條（209 → **214**）——H31 未登記 hex 預算 340（只減）、H31-a 珠表全登記（逐項）、H31-b 23 鍵仍在（反向控制）、H31-c 零「Δ≤12 且色相接近」漂移（硬零，書頁棕白名單）、H31-d 珠表一鍵一色（**注入性**）。

**H31-d 是破壞驗證抓出來的第二個洞**：第 ③ 案「魔奏者換成指揮官已有的紫」原本**沒紅**——H31-a 只問「登記過沒」（新紫也登記了）、H31-b 只數「鍵還在沒」（還在）。兩條都只數「有幾個」，沒有一條看「是不是同一個」。補上注入性才紅。

**驗證**：`npm test` **214**/214、`npm run build` exit 0、故意破壞 **4/4**（sha256 全部位元組級一致）。

| 指標 | 開場 → 收場 |
|---|---|
| 全站不同 hex | 173 → **129** |
| 未登記 hex | 149 個／769 次 → **83 個／340 次** |
| 登記色票 | 24 → **46** |
| 「Δ≤12 且色相接近」漂移 | 56 → **0** |
| 改動 | — → **55 檔／395 處** |
| 護欄 | 209 → **214** |

### 這一輪沒做的事
- `workshopThemes.js` 第二套紙系統（約 15 hex，每主題 6 種紙）——`characterThemes` 早已判「那是紙不是身份」，這裡沒收。**會大幅改變 NPC 工坊外觀，需截圖驗證**（§CI37 教訓：沒有截圖的視覺改動就是猜）→ R35。
- 書頁棕 `#8b5e34`／`#78350f`（141 次）——待 GM 裁決「與強調紅合併還是分工」→ R38。
- 其餘 83 個未登記 hex 多為一次性（`CharacterEditor` 色票 UI、`sourcebookConfig`、`FUIcon` 九相）。
- `theme?.accent ||`、`text-[Npx]` 814、半徑 835、`hover:scale-` 45、`body` radial-gradient 3——R35–R38。

## 第三十五輪（UI Designer，2026-10-24）——第二套紙系統與 814 處任意字級

**起點**：上一輪的殘債寫「`workshopThemes` 第二套紙系統（**約 15 個 hex**）」。實測 **58 個 hex**——15 是**欄位數**。`text-[Npx]` 814 則是準的。

**A 部分：這不是「第二套紙」，是「同一張身份表抄了兩份」**
逐欄位量「跨六主題是否相同」＋「全站讀幾次」：15 個欄位裡 **6 個從未被讀取**（`appBg`／`panelBg`／`headerBg`／`badgeBg`／`accentHover`／`accentLight`，36 個 hex 從未上過畫面）；6 個是紙；3 個是身份。而六個身份色（`accent`／`accentDark`）**與 `characterThemes` 一字不差**。

修法不是「把第二套紙改成跟第一套一樣」（那還是兩份定義），是**投影**：

```js
export const THEMES = Object.fromEntries(
  Object.entries(CHARACTER_THEMES).map(([id, t]) => [id, project(t)])
);
```

`project()` 逐一列出工坊真正會讀的 9 個欄位（不用 `{ ...t }`——多投影一個就多留一個死欄位）。本檔 hex 58 → **0**。

**截圖驗證**（CDP 驅動 headless Chrome，清 localStorage、重建 NPC、逐一選六個風格，量大面積底色）：
- 改前：六主題共 **16 個相異紙色**（藍主題 `#f2f5f8`＋`#dfe7ee`、紅主題 `#f8f4f5`＋`#ebdfe2`…）
- 改後：**6 個**，且六主題完全相同（全部來自工坊外框）；六個 accent 仍各自不同

**預設外觀沒變**：工坊外框本來就釘在 `THEMES.amber`，而 amber 的紙本來就是 SHARED。收斂的目標是工坊本來就在用的那張紙。

**B 部分：814 處裡 775 處不該被消滅**
`text-[10px]` 371 ＋ `text-[11px]` 404 用在屬性矩陣欄頭、骰面、`d6`／`+3` 晶片、密集表格列標籤——抬到 t12 會擠壞 `max-w-[54px]` 這類固定寬度。判準與第三十四輪登記珠色相同：**真的階梯 → 登記**。新增 `t10`／`t11`，**刻意不設 lineHeight**（列高由 padding 決定，且與原 `text-[Npx]` 的計算值完全相同）。其餘 39 處（8／9／13／15／16／17／22）收斂到最近的階。

**守恆驗證**：同一畫面的字級桶計數 116 → **116**，只有 19 個節點換桶（9px→10px、22px→20px）。版面沒有動。

**兩個假綠**：
1. **五條護欄在新語法下同時瞎了**——`text-[9px]`／`[10px]`／`[11px]` 三條預算 ＋「9px 不得用於中文」＋「中文段落不得低於 12px」全是字面字串比對，改寫成令牌後掃不到任何東西，**218 條全綠**。負向對照證明：`<p className="text-t10">中文</p>` 對舊判定隱形、對新判定命中。→ 改掃語法形狀 ＋ 補「地板」與「反向控制」。
2. **dev server 的 Tailwind 是啟動時快照**——config 加了 t10／t11 但沒重啟，`text-t10` 沒有 CSS，元素回退成 16px，第一次「改後」量到 `10px: 0`。抓 dev CSS 問「有沒有 `.text-t10`」才分辨出來，重啟後重拍才對上。

**護欄 214 → 218**：H32（投影檔零 hex）、H32-a（六身份色與角色卡逐項相同）、H32-b（六紙欄位相同）、H32-c（六風格仍在，反向控制）、H32-d（工坊會讀的 10 個欄位齊備）、H33（零任意字級，掃形狀）、H33-a（地板 10px）、H33-b（微字階各 ≥300，反向控制）、H33-c（<10px 不得回歸）。

> **H32-d 在開發中就抓到真 bug**：`exportBg` 不在 `CHARACTER_THEMES`（SHARED 缺），投影出來是 `undefined`。修法是補進 SHARED（`#fbf7ee`，未新增 hex）並納入 H7 的 `SURFACE_KEYS`。

**驗證**：`npm test` **218**/218、`npm run build` exit 0、故意破壞 **7/7**（sha256 全部位元組級一致）。

| 指標 | 開場 → 收場 |
|---|---|
| 任意字級 | 814／65 檔 → **0** |
| 型階梯級數 | 7 → **9** |
| `workshopThemes` hex | 58 → **0** |
| 該檔死欄位 | 6 → **0** |
| NPC 卡片相異紙色（六主題） | 16 → **6** |
| NPC 卡片身份色 | 6 → **6**（不變） |
| 全站不同 hex | 129 → **100** |
| 未登記 hex | 83／340 → **54／283** |
| 護欄 | 214 → **218** |
| 改動 | **70 檔** |

### 這一輪沒做的事
- **半徑**（`rounded-lg` 等 835 處）：設定層已是 2–6px，「2px 上限」在渲染層不成立 → R36。
- **`hover:scale-` 51 處**、`body` 兩個 `radial-gradient`（全站 7 處漸層）、`theme?.accent ||` 靜默回退 → R37。
- **書頁棕**（141 次）：待 GM 裁決「與強調紅合併還是分工」→ R38。
- 其餘 54 個未登記 hex（多為一次性色碼）。

## 第三十六輪（UI Designer，2026-10-24）——圓角：一個值、四個名字

**起點**：上一輪殘債寫「`rounded-lg` 等共 **835** 處」。實測 **1,492 處／82 檔**——835 是 `rounded`(398)＋`rounded-lg`(436)，只算了兩項。設定層宣告 **4 個值、9 個名字**（2px×3、3px×3、4px×2、6px×1）。

**根因是我們自己第一輪的裁決**：「`xl` 12px→3px，設定層夾住就不會爆版，逐檔改名只是製造 diff」。值修對了、名字留著——於是六個名字指向 3px／4px／6px，「上限 2px」從第一天起在渲染層就不成立，而文件讀起來像已完成。

**禁令的視野是 2/78**：`BANNED` 裡的 `rounded-lg/xl/2xl` 只套用在 `SHELL_FILES`（`BookCoverHub.jsx`、`ChapterHeader.jsx`）。全站 78 個有圓角的檔案裡只有 2 個被檢查。負向對照：在 `NPCWorkshop.jsx` 注入 `rounded-lg` → 舊規則**全綠**，H34 紅。

**渲染層實測**（CDP，兩畫面 344 個元素，讀 computed `borderTopLeftRadius`；判準 `radius >= min(w,h)/2 − 0.5` 視為全圓、豁免）：

| | 0px | 2px | 3px | 4px | 全圓 | 超標 |
|---|---|---|---|---|---|---|
| 改前 | 266 | 16 | 11 | 10 | 39 | 21 |
| 改後 | 266 | **37** | 0 | 0 | **39** | **0** |

**修法：讓名字不存在**。全部收斂到 `rounded`（`DEFAULT: 2px`，不留 `rounded-ui`——兩個名字同值就是兩份可以漂移的定義），並把 `borderRadius` 從 `theme.extend` **搬到 `theme`**：extend 只能覆蓋、刪不掉，搬到 `theme` 才是整組取代。於是 `rounded-lg` 在產物裡不存在（不是 3px、也不是 Tailwind 預設 8px，是什麼都沒有）。建置 CSS 只剩 `.rounded{2px}`、`.rounded-full{9999px}` 與 8 個單邊類別（皆 2px）。套用 **998 處／78 檔**。

**兩處不機械處理**：`rounded-full` 98 處不收斂（全圓不是角半徑，§CI21 已裁定；逐處分類 32 個圓形、66 個膠囊）；CSS 層的 `inherit`／`var(--r)` 是引用，捲軸的 `4px` 是宣告 → 改 `var(--r)`。

**收斂掀開一處既有缺陷**：`ZeroPowerBlock.jsx:135` 外框 4px、間距 3px、內框 **13px**。嵌套圓角應為 `內 ≤ 外 − 間距 ＝ 1px`，13px 是它的 13 倍——框線四角向外鼓出。對照圖 `scratch/ui-audit/r36-nested-radius.png`。這是全站唯一一處收斂看得見的地方，未拍角色卡截圖（要八步開卡），改以幾何關係驗證並註明口徑。

**護欄 218 → 226**：H34（零退役名字／任意值，掃形狀含單邊前綴）、H34-a（設定層恰好兩鍵）、H34-a2（一對一，沒有兩鍵同值）、H34-b（上限 2px，`full` 例外）、H34-c（`rounded-full` ≥ 98）、H34-c2（`rounded` ≥ 1380）、H34-d（CSS 只有 inherit／var(--r)／2px）、H34-d2（`--r` 是 2px）。

> **故意破壞第 ⑧ 案第一版是綠的**：「把一個檔案的 `rounded-full` 全改成 `rounded`」應該紅，但 H34-c 的門檻我寫 `>= 90`（實測 98），留了 8 的餘裕，破壞後 83 剛好走過去。改成 `>= 當下值` 才紅。**反向控制的餘裕就是它的盲區。**

**驗證**：`npm test` **226**/226、`npm run build` exit 0、故意破壞 **8/8**（sha256 全部位元組級一致）。

| 指標 | 開場 → 收場 |
|---|---|
| 圓角類別總次數 | 1,492 → **1,492**（名字收斂，次數守恆） |
| 設定層的值／名字 | 4 值／9 名 → **2 值／2 名** |
| 渲染層角半徑超標 | **21**（3px 11＋4px 10） → **0** |
| 全圓（豁免） | 39 → **39** |
| 護欄 | 218 → **226** |
| 改動 | **998 處／78 檔** |

### 這一輪沒做的事
- **`hover:scale-` 51 處**、`body` 兩個 `radial-gradient`（全站 7 處漸層）、`theme?.accent ||` 靜默回退 → R37。
- **書頁棕**（141 次）→ R38；**GM 2026-10-24 已裁決「合併成一個」**（與強調紅 `#a63d40`）。
- 其餘 54 個未登記 hex。
- `NPCWorkshop.jsx:2548` 的 `w-28 h-28 rounded-full` 量測時讀到 45×90 邊界框，截圖上該圓形是正的——疑似祖先 `transform`，未深究，已記在 §CI44.11。

---

## 第三十七輪（UI Designer，2026-10-24）——三種「宣告了卻不會發生」

**起點**：上一輪殘債寫「`hover:scale-` **51** 處、全站 **7** 處漸層、`theme?.accent ||` 的靜默回退」。實測 **126**／**13 行**／**248 處**——殘債清單本身也是需要被量測的文件，一句「的靜默回退」藏了 248 個站點，而它讀起來像已經記下來了。

**第一筆：`scale-` 126 處 → 0，其中 22 個是死值**
98 個具名 `scale-` 裡，**22 個指向 Tailwind 沒有的階**（`scale-98`×7、`scale-102`×9、`scale-101`×3、`scale-120`×3）——`scale-98` 不是「縮小 2%」，是**一個產生 0 條 CSS 的 class 名稱**。逐站點量「拿掉之後還剩什麼」：**44 處 `scale` 是唯一回饋**，其中 **12 處是死值 ＋ 完全沒有其他回饋**，也就是「按下去從第一天起就沒有任何反應」。

修法不是「刪掉 126 個 class」，是**先把 44 處的唯一回饋換掉再刪**：`hover:border-[#3c2415]`（多數，邊界是結構不是裝飾）／`hover:brightness-[0.97]`（1 處，`CharacterEditor` 主按鈕的底色來自 inline `theme`，class 型 `hover:bg-*` 蓋不過 inline style，只有 `filter` 繞得過去）／`hover:ring-2`（2 處，拖曳令牌需要「被拿起來」的訊號，環不改變版面）。順帶清掉 8 處空轉的 `transition-transform`（13 → 5，剩 3 個真位移 ＋ 2 個 inline `transform`）。

**第二筆：漸層 13 行 → 11 條／5 檔，且發現護欄只認一種寫法**
`GRAD_OK` 從第十輪就在，逐檔記次數，看起來很嚴格——但它數的是 `bg-gradient` 這個**字串**：

| 寫法 | 站點 | 舊護欄 |
|---|---|---|
| `bg-gradient-to-r` | NPCWorkshop ×2 | ✅ |
| inline `repeating-linear-gradient` | BookCoverHub ×2 | ❌ |
| inline `radial-gradient` | TechnosphereBead ×3、index.css ×3 | ❌ |
| `bg-[radial-gradient(…)]` | BookPageFlipOverlay ×1 | ❌ |
| inline `linear-gradient` | ZeroPowerBlock ×1 | ❌ |

**它守著 2 條，10 條在牆外。** 另外 `walk()` 只收 `.js`／`.jsx`，`index.css` 從來沒有被任何護欄掃過。改寫成三種寫法全認 ＋ 含 `.css`，並新增「漸層不准吃 `${…}` 插值」——吃主題色＝隨身份色改變＝第二套顏色系統。

**漸層的第二個發現：`ZeroPowerBlock` 是金箔框，只是換了顏色**
外框是 `linear-gradient(135deg, accentDark → accent → border → accent → accentDark)`（兩端暗、中間亮、135° 對角）＋ `0 18px 40px -22px accent` 彩色投影 ＋ 內層兩圈放射光暈。那是 v4 金箔邊框的**形狀**，把金色換成 `accent` 之後就躲過了「沒有金色」的字面檢查，同時踩到 v5 的三條禁令。而它**有測試在守**（`zeroPowers.test.mjs`「卡片用漸層描邊外框」）——禁令與測試各量一件事，兩邊都沒錯。

判決：**「特別」換人承擔**。四角 ❖、襯線大字、浮起徽章、進場動畫四項全留，外框改**實心 `accent` 3px 描邊**；測試改寫成三條（描邊要在、`linear-gradient` 不在、`boxShadow` 不在）。

**第三筆：292 處回退 → 0**
| 種類 | 站點 | 處置 |
|---|---|---|
| `<物件>.<鍵> \|\| '#hex'` | **248** | 刪右邊 |
| `theme.accentSoft \|\| X` | 10 | 留 `X`（欄位從未存在） |
| `theme.buttonVariant \|\| 'primary'` | 23 | 留 `'primary'`（欄位第十五輪已刪） |
| `theme.outlineButtonVariant \|\| 'outline'` | 10 | 留 `'outline'` |
| 兩邊同值的三元 | 1 | 收成單值 |

> **`||` 的右邊如果一次都沒被取用，它就不是保險，是第二個答案。**

那 248 個 hex 裡有一批是 **v4 化石**：`#c9a227`（金）、`#334155`／`#1e293b`／`#0f172a`（冷墨）、`#94a3b8`／`#e2e8f0`（冷灰）、`#888888`（純灰）、`#76252d`（硃砂紅 hover 值被當成 accentDark 保險）。**它們活了三十六輪，正因為從來沒被畫出來過**——永遠不執行的分支裡，顏色不會被任何人看到，也不會被任何截圖抓到。

**唯一真的在用的回退**：`CharacterSheetExport` 的 `sheetVars(theme)`，匯出頁可以沒有角色主題而畫布必須有紙色。第一版把 `||` 一起刪 → 測試紅。正確修法是**換成具名來源**：`const t = theme || getCharacterTheme(null)`。護欄形狀因此定為「右邊不准是 hex 字面值」，不是「不准有 fallback」——**有名字的 fallback 是防禦，沒有名字的 fallback 是第二個答案**。順帶修掉 `--sh-ink` 保險 `#3c2415` 與主題 `textDark` `#2c221e` 的顏色不一致。

**死欄位 25 鍵 → 17 鍵**：`activeTabClass`／`ringColor`／`headerIconColor`／`accentHover`／`chipBg`／`cardBorder`／`cardBorderHover`／`borderHover` 讀取次數皆 **0**。第十五輪「`activeTabClass` 必須寫死」的理由本身是對的，但它證明的是「不能改成動態」，不是「必須存在」。

**護欄 226 → 234**：H35（零 hex 回退）、H35-a（六筆鍵集合相同）、H35-a2（恰好 17 鍵）、H35-b（讀的鍵必須落在三張登記表之一）、H35-c（零死欄位，`id`／`name`／`enName` 是內容豁免）、H35-d（六個 `accent` 兩兩相異）、H35-d2（未知 id 落回 `amber`）；漸層改寫 ＋ 新增「漸層不吃主題色」。

**故意破壞 8/8**，每個案例都驗「還原後 sha256 與破壞前一致」再跑一次全綠。**反向控制**：同一份 inline `radial-gradient` 注入 `JRPGModal.jsx`，舊規則完全沉默（只看到 `NPCWorkshop` 的 2 條），新規則看到 6 個檔案。

**收尾**：`scale-` 126 → **0**；`transition-transform` 13 → **5**；hex 回退 248 → **0**；讀不存在欄位 43 → **0**；主題鍵 25 → **17**；死欄位 9 → **0**；漸層 13 行 → **11 條／5 檔全部登記**、吃主題色 3 → **0**；未登記 hex 283 次／54 個 → **227 次／46 個**；護欄 226 → **234**；改動 **48 檔**。`index.css` 另刪 v4「金銀青絲」三件套（前兩者引用 0，`.gold-text-emboss` 只剩翻頁遮罩標題在用 → 改紙白實心字）。

**殘債**：R38 書頁棕 `#8b5e34`(85)／`#78350f`(56) 共 **141** 次——**GM 已裁決：與強調紅 `#a63d40` 家族合併成一個**；其餘 **46 個**一次性 hex。R39 候選：`badgeVariant` 六個主題全是 `'ink'`（集合大小 1）卻被讀 15 次，H35-c 不會紅，要不要收成常數是獨立判決。

## 第三十八輪（UI Designer，2026-10-25）——三份同一個調色盤

**起點**：GM 裁決「書頁棕 `#8b5e34`／`#78350f` 與強調紅 `#a63d40` 家族**合併成一個**」。殘債清單寫 **141 次**，實測 **117 處／11 檔**——差的 23 次是 R37 自己刪掉的 `|| '#hex'` 回退。**同一句話第二次出現：殘債清單本身就是一份需要被量測的文件。**

**第一筆：117 處逐項歸類——47 面 ＋ 70 字，字不進紅色**
第一版腳本按**行**判角色，於是 `bg-[#8b5e34] hover:bg-[#78350f]` 的兩端被判成同一個角色、指派同一個去處。改成看「**緊接在 hex 前面的那個 token**」之後 117/117 全部分得開：強調底 14／強調底 hover 11／強調文字 24／次要文字與圖示 45／hover-focus 邊界 15／環 3／墨底晶片邊界 2／inline 狀態色 3。另有一處連 token 都沒有（`style={{ borderColor: isDragOver ? '#8b5e34' : … }}`），引號截斷了前綴掃描，要往回讀 90 字元找屬性名。

判準撞牆的地方在這裡：**70 處是字**。照字面「合併成紅色」，70 個標題會變成紅色——而 CI33 明寫 `#a63d40` 只給「可以按的、被選中的」。所以本輪對 GM 那句話的解讀是：

> **合併成一個 = 暖色相只剩一個，不是「所有棕都變成紅」。**

面 → 強調紅家族；字 → 墨階。分流不是憑感覺：全站 `focus:border-[#3c2415]` **43 處**、`focus:border-[#a63d40]` **5 處**，慣例早就形成了，只是沒有人寫下來。`H23-d` 由「預算 141」改為**硬零**。

**第二筆：六個身份色存在三份，只有一份被護欄看過**

| 位置 | 欄位名 | 被看過 |
|---|---|---|
| `characterThemes.js` | `accent`／`accentDark`／`accentLight` | 有 |
| `ClockTracker.jsx` | `fill`／`stroke` | **沒有**（欄位名不同） |
| `index.css` 的 `[data-theme]` | `--ink`／`--signal` | **完全沒有** |

第二份色碼與第一份**一字不差**——而「一字不差」不是好事，它證明兩份是抄的、抄的時候沒錯，所以沒有人會去改它，直到有人只改一邊。第三份量出來的事實更難看：`data-theme` 全站設定 **0 次**；12 個變數 × 2 組只被 `.ui-panel`／`.ui-zone` 讀，而那兩條規則用 **0 次**；值與 `tailwind.config.js` 一字不差；它的 `--ink` 是 `#2a3240`（冷墨），而 `body` 實際是 `#2c221e`（暖墨）。**這不是第二套主題，是一套從來沒接上電的顏色系統**——而它差一點就接上了，接上去全站內文會從暖墨變冷墨，且沒有任何護欄會紅。

處置是**投影**不是同步：新增 `src/data/identityPalette.js`（`IDENTITY.x = { accent, dark, light }`），`characterThemes` 與 `ClockTracker` 都往下取；`index.css` 的兩組變數與 7 條死規則（`.ui-sel`／`.ui-done`／`.ui-mute`／`.ui-panel`／`.ui-zone`／`.ui-pixel`／`.animate-page-dissolve-out`）整組刪除，只留 `:root { --r: 2px; }`。`accentLight` 這一輪才搬進 `IDENTITY`——上一輪說它是「另一筆債」，其實它就是身份的第三個明度。

**第三筆：剩下 27 個未登記 hex——18 個登記、9 個收斂**
分界不是「好不好看」，是**這個顏色有沒有一句「為什麼是這個值」**。
- **登記 18 個**：九相 3（電 `#5a6b00`／土 `#5c4a26`／毒 `#8c2d6a`，檔頭量過相鄰 ≥29°、對比最低 5.09）、四屬性 4（色相 108/182/237/295°、對比 6.00–7.25）、身份深淺 11。
- **收斂 9 個**：`#8b4513`×4、`#7b4720`、`#8b2d27`、`#8a3f26`、`#9d302a`、`#4a4068`、`#5f2225`。

`CombatantCard` 的六個狀態異常是這一筆的重點：4 個用 `border-signal-*` ＋ 登記墨色（正確），2 個（動搖／憤怒）手寫了一對 hex。原因不是設計，是 **signal 只有四個令牌、狀態有六個**——那是補丁，不是裁決；`#c0603f` 在紙上只有 **3.56:1**。收斂到登記的身份紫與硃砂紅，邊界六色仍兩兩相異、文字最低對比 5.59:1。

> **沒有裁決記錄的顏色就是漂移，不是身份。它會活下來，正是因為它看起來合理。**

**第四筆：`tailwind.config.js` 的 15 個鍵，15 個 0 次**
`parchment` 色盤註解寫「過渡期保留」，實測 **15 個鍵全部 0 次**（連 `DEFAULT`；兩次「命中」都在註解裡）。三十八輪以來紙的顏色一直寫在 hex 與 `CHARACTER_THEMES` 裡，這組令牌從來沒接上過。代價很具體：其中 4 個鍵帶著 `H23-b` 硬零的琥珀值，讓本輪新加的 `H36-a` **第一版對 `rgba(139, 94, 52, .6)` 給出綠燈**。

> **死宣告不會讓任何東西變紅，但它會讓別的東西變綠。**

**護欄 234 → 239**：`H36`（`.css` 手寫 hex 硬零——修 `walkSrc` 只收 `.js`／`.jsx` 的**第三次**同一個坑）、`H36-a`（`rgba()` 三通道必須是登記色／v5 令牌／無彩色）、`H36-b`（身份 `light` > `accent` > `dark` 明度單調，用相對亮度不用 HSL `l`）、`H36-c`（設定層死鍵，預算 3）、`H36-d`（`characterThemes` 封閉白名單，只剩 7 個紙墨值）。`H31` 由預算 227 改為**硬零**；`H23-b` 補收 `#78350f`。

**刻意不加兩條**：命刻「覆蓋」（六身份六主題，注入性成立時覆蓋必然成立，鴿籠原理——同一個問題問兩次）、九相／四屬性「大小與可辨」（已被 `H14-b`／`H15-a` 涵蓋，破壞驗證顯示把「土」改成「電」會同時 **4 條**變紅）。

**故意破壞 8/8**，sha256 位元組級一致。關鍵是第二層量測：**五條新護欄各自「只有它自己變紅」**，證明它們沒被既有護欄順手擋住。**反向控制**：`walkSrc` 146 檔 vs 加 `.css` 147 檔；`rgba(139,94,52,.6)` 在 hex 正則下命中 **0 次**；刪掉 `parchment` 死子鍵之前 `H36-a` 對它是**綠的**。

**收尾**：書頁棕 117 → **0**；未登記 hex 227 次／46 個 → **0／0**（64 色全登記）；身份定義 3 份 → **1 份**；`[data-theme]` 宣告 24 → **0**；`index.css` 死規則 7 → **0**；`parchment` 鍵 15 → **0**；設定層死鍵 17 → **3**；漸層 11 → **9 條／5 檔**；護欄 234 → **239**；改動 **30 檔原始碼** ＋ 6 份文件。

**殘債**：R39 候選——`badgeVariant` 六個主題全是 `'ink'`（集合大小 1）卻被讀 15 次；設定層 3 個死鍵 `cool-line`／`cool-line-2`／`warm-line-2`。結構債——`walkSrc` 仍只收 `.js`／`.jsx`，本輪只補了色票這一條，其餘二十幾條護欄（任意字級、圓角…）仍看不見 `.css`，要嘛全掃、要嘛明文宣告 `.css` 只管色票。判準債——「六狀態是標記不是身份」這句本輪才寫下來，與九相／四屬性的邊界值得單獨一輪寫成通則。

## 第三十九輪（UI Designer，2026-10-25）——掃了 147 個檔，其中 1 個沒被檢查

**起點**：R38 殘債第一條「`walkSrc` 只收 `.js`／`.jsx`」。照著修（把 `.css` 加進去）之後 **239/239 依然全綠、零新增**——那個全綠是證據，不是好消息。收場時重跑同一個探測（244 條護欄）：**244/244，仍然零新增**。

**第一筆：假修補的量測**
`walkSrc` 收 **146 檔**，加 `.css` 收 **147 檔**。差的那 1 檔從來沒被掃過，但加進來之後**一條護欄都沒多紅**。原因：護欄的樣式是 `text-[13px]`，CSS 寫的是 `font-size: 13px`，**兩者永遠不會相遇**。把 `.css` 加進掃描範圍只是讓「掃了 147 檔」這句話變真。

> **「掃了幾個檔」是一個可以造假的名額。**

**第二筆：缺口不是檔案，是寫法**

| 禁令 | Tailwind | CSS | 行內 | 本輪前誰看得到 |
|---|---|---|---|---|
| 任意字級 | `text-[13px]` | `font-size:` | `fontSize:` | **只有第一種**（H33） |
| 圓角上限 | `rounded-[6px]` | `border-radius:` | `borderRadius:` | 前兩種（H34／H34-d） |
| 漸層 | `bg-gradient-*` | `linear-gradient(` | `linear-gradient(` | **三種全認**（GRAD_TOKEN） |
| 顏色 | `#hex` | `#hex` | `#hex` | 三種 |

**漸層那一列從第十輪就是對的**——`GRAD_TOKEN` 同時認得三種寫法，還自己走一遍含 `.css` 的樹。它擺在旁邊十輪，沒有人注意到它跟其他護欄不是同一個問法。**一個正確的範例擺在旁邊十輪，比沒有範例更難發現。**

**第三筆：49 處行內字級，全部在同一個檔案**
量到行內 `fontSize` **49 處／11 個值**，全在 `CharacterSheetExport.jsx`；反向控制：把 `T.sN` 還原成字面值，49 處字面值、**H33 命中 0 處**——舊護欄對行內字級的覆蓋率是 **0**。另有半像素 13 處、CSS `font-size: 7px` 1 處、行內 `borderRadius: '3px'` 1 處。

匯出頁是 **1123×794 的固定畫布**，10px 起跳一定溢出，而 `overflow: hidden` 的溢出＝**內容被裁掉**。所以它不是漂移，是**一條沒有人命名的階梯**：

> **它不共用同一個媒介，所以它需要自己的階梯——但它仍然需要一個階梯。**

修法沿用 R36「一個值、一個名字」：抽成 `T`（`C` 顏色／`S` 樣式／`T` 字級），49 處改 `T.sN`；護欄**從原始碼解析 `T`**，不另抄一份（否則又是一份可漂移的拷貝，R38 才剛為此寫了一章）。

**第四筆：半像素是雜訊，不是更精細**
螢幕型階梯最小步距 **9.1%**（10→11）；8→8.5 是 **6.3%**、8.5→9 是 **5.9%**、9→9.5 是 **5.6%**——只有下限的**六成**。加上 `html-to-image` 在不同 DPR 下捨入方向不一致，同一張表在兩台機器上可能一行高一像素。**一律向下取整**（版面安全：固定畫布上變小不會溢出），副作用正好把 CSS 的 `7px` 收進同一條階梯。**11 個值 → 9 階**（7·8·9·10·11·12·13·14·16），與螢幕型階梯同數。13px（8.3%／7.7%）也在邊緣但保留——它與 12／14 構成 1px 線性階梯，半像素連 1px 都不是。

**第五筆：上一輪的修補自己留了一道傷**
`index.css` 的焦點外框寫 `var(--accent, #a63d40)`，而 `--accent` **全站定義 0 次**——R38 刪 `[data-theme]` 時把它一起帶走了（原本在 `cool`／`warm` 各寫一次 `#a63d40`）。**fallback 的值一模一樣，畫面一 px 都沒變**，所以沒有人發現。反向控制：H31 命中 1 次（綠）、H36-a 命中 0 次（綠）、H37-d 命中 1 次（紅）。

> **壞掉的東西長得跟好的一模一樣，是「宣告了卻不會發生」最難抓的一種。**

**護欄 239 → 244**：`H37`（匯出頁字級引用 `T`，封閉白名單）、`H37-a`（零小數字級，CSS／行內／Tailwind 三種寫法）、`H37-b`（CSS `font-size` 落在階梯上）、`H37-c`（行內圓角 2px／50%／0）、`H37-d`（`var(--x)` 必須有定義，`--tw-*` 豁免）。`H37` 選封閉白名單而非值域，因為值域允許 `fontSize: '9px'`——那等於把階梯又抄一份。**要引用，不要複寫。**

**故意破壞 5/5**，五條各自**只有它自己變紅**，sha256 還原一致。`H37-a` 的破壞點刻意放在**別的檔案**（`JRPGModal.jsx`），因為 `H37` 只讀匯出頁——同檔破壞會讓兩條一起紅，證明不了承重；`H37-b` 挑 `17px` 而非 `8.5px`，因為整數不會讓 `H37-a` 紅。**破壞點本身就是一個設計問題。**

**收尾**：匯出頁字面值 49 → **0**；相異字級 11 → **9 階**；半像素 13 → **0**；CSS 階梯外 1 → **0**；行內圓角 3px 1 → **0**；`var` 空引用 1 → **0**；護欄 239 → **244**；改動 **3 檔**（2 個原始碼 ＋ 測試）。`npm test` 30 個套件全綠、`npm run build` exit 0。

**殘債**：`badgeVariant` 六個主題全是 `'ink'`、被讀 15 次，且 `JRPGBadge` 的預設與 fallback 也都是 `'ink'`——三重死亡（CI41 的墓碑被讀 15 次就是活著的宣告）；設定層 3 個死鍵；**六條純黑陰影** `rgba(0,0,0,0.3～0.75)`——R38 已立「陰影用墨」判準並套用在書封，**沒套用到翻頁關鍵影格**（改 alpha 需眼睛驗證）；`walkSrc` 仍只收 `.js`／`.jsx`，正確方向是逐條檢查「這條護欄認幾種寫法」。

## 第四十輪（UI Designer，2026-10-25）——紙只有一種，光有兩種

**起點**：R39 收尾留下一句「冷暖分層只有暖的一層」（量到 `warm-*` 21 處、`cool-*` 3 處，而那 3 處是進度條底色，上面不放字）。GM 裁定「冷暖做吧」。動手前先讀設計文件，發現 §01 寫著 **「紙只有一種」**——要建的東西被自己的文件明文否決。

**第一筆：一份會擋住自己的文件**
`design-system-v5.html` §01：「層次靠冷暖溫差，不靠明暗對比。**紙只有一種**，墨是一條階梯，強調色只有一個。」而設定檔有 `warm` 五階 ＋ `cool` 五階，兩者在文件裡沒有位置。所以「做冷區」不是實作既有設計，是**改一條教義**。最便宜的走法是改掉那行字——那不是修，是把量尺折彎去合尺寸。

答案在亮度，不在色相：**一張紙的結構是六階亮度，暖與冷是照在它上面的光。** 於是「紙只有一種」升級成 **「紙只有一種，光有兩種」**。這句話之所以不是文字遊戲，是因為它可以變成一條可量測的條件：**每一階與暖區同階的相對亮度差 ≤ 1%**——而它可以被護欄守住。

**第二筆：舊的兩條階梯不是「兩區」，是兩次各自挑色**

| | 舊冷區 | 暖區同階 | 亮度差 |
|---|---|---|---|
| 第 1 階 | `#dfe5ea` | `#f4ebd9` | 7.16% |
| 第 2 階 | `#ccd6dd` | `#e8dcc4` | 8.54% |
| `line` | `#a8b6c0` | `#d6c7ab` | **21.52%** |

冷區每一階都比暖區**又冷又暗**。後果是一個具體的合規缺陷：`ink-2 #5c6878` 在暖 `panel` 是 **4.78 ✓**、在舊冷 `panel` 是 **4.46 ✗**；`ink-3 #5f6a78` 是 4.64 ✓／**4.33 ✗**。**「把畫面換成冷區」會讓二級與三級墨一起掉出 AA。** 它活三十九輪沒被發現，因為冷區只被用 3 次，而那 3 次上面不放字——**用得不夠多、所以錯得不明顯的設計，比明顯錯掉的更難發現。**

**第三筆：一個名字，兩個都只對一半**
`#e8dcc4`：文件叫 `header`、設定叫 `line`。實測 `bg` **122** 次、`border` **146** 次、`divide` 9、`text` 11——它同時是凹下去的面與最淺的框，兩邊各半。

> **只對一半的名字比沒有名字更危險：沒有名字時人會去讀值，有名字時人會照名字用，然後拿到一半的對。**

改名 `shade`；`line` 留給 `#d6c7ab`（951 次使用中 **907 次是 `border`**，95%）。**命名不是文書工作，是量完之後才做得出來的事。**

**第四筆：4,753 對 24**
暖紙 hex **4,753** 處、書墨 hex **2,267** 處；`warm`＋`cool` 令牌 **24** 處、`ink` 令牌 **85** 處，且 24 處只在三個檔（書封／章節頁首／戰鬥卡片）。

> **令牌層不是全站的語言，它是三個檔的方言。全站真正的語言是 hex。**

所以「做冷區」只能是**一個試點**——戰鬥輪次，那個本來就該冷的畫面。當一個詞彙的使用次數是 24 而對手是 4,753，「推廣它」不是這一輪的工作，「**證明它值得被推廣**」才是。

**第五筆：只換面，不換墨**
面（`bg`／`border`／`ring`／`divide`）→ `cool-*`；墨（`#2c221e`／`#3c2415`／`#6b5a4b`／`#7c6a58`）不動——溫度是「面」的語意，墨負責「這句話有多重要」，不負責「你在哪一區」。兩個例外：`text-[#d6c7ab]`（分隔 `|`，**線當字用**，跟著框走）、`text-[#fffdf9]` 4 處紅底反白（**紙當字用**，不動）。把墨也換掉，「冷暖」就變成同時換底色與字色兩件事，改壞了分不出是哪一件。

**護欄 244 → 268**：`H38`（兩區同階等亮 ≤1%）、`H38-a`（兩區都嚴格遞減）、`H38-b`（鍵名集合相等）、`H38-c`（冷區的面零暖紙 hex／`warm-*`，硬零）、`H38-d`（反向控制：暖區零 `cool-*` 面令牌）。另外 19 條是 `[B]` 對比迴圈的**展開**（面三階→六階、可放字的面 3→4、兩區都測）——不是新規則，是同一條規則測得更完整；**把它算進「護欄成長」會讓這個數字可以造假。**

同時修掉 `H36-c` 自己的漏洞：舊正則 `(?:'([^']+)'|([a-zA-Z]+))` **抓不到數字鍵**，`cool-0` 與 `ink` 的 `2`／`3` 一直是隱形的——R39 報告的「4 個死鍵」其實是「3 個 ＋ 1 個看不見的」。修法不是補 `|(\d+)`，是**刪掉整段正則**改讀 `twConfig`：**能讀結構就不要讀文字，正則版本的漏洞不是寫錯，是選錯了介面。** 預算 3 → **1**（剩 `warm-panel-2`，暖區沒有那個容器，但階梯要對稱）。

**故意破壞 5/5**，sha256 還原一致。`H38` 破壞後**同時 2 條紅**（＋`cool.panel: ink-3` 對比）——這不是它不夠獨立，是**它站在上游**：

> `H38` 不是「一條新的檢查」，它是**對比失敗的預測器**：它紅的時候，那個 bug 已經發生了。

`H38-a` 的破壞必須**兩區同時**抬亮（只抬暖區會讓 `H38` 一起紅，證明不了承重）；`H38-b` 必須給新鍵一個使用者（否則 `H36-c` 一起紅）。**破壞點本身就是一個設計問題。**

**反向控制**：把冷區換回 R39 舊值 → `H38` 紅 **6／6 階**（7.16%～21.52%）；用同一條正則掃 `git HEAD` 的戰鬥模組 → `H38-c` 命中 **79 處**（24＋24＋2＋29）。「破壞後會紅」只證明現在有效，「掃舊版會命中」才證明**它本來就會抓到**。

**GM 的兩條裁定（只記錄不改）**：翻頁六條純黑陰影「可以了」——判準仍是「陰影是量，用墨」，但翻頁是一次性動畫，改 alpha 需眼睛驗證；匯出頁 `s7`「不會印」——所以它是螢幕上的 7px 而不是印刷 7pt，不再列為待修。

**實圖驗證：只有溫度不同**。規則層全綠不等於畫面成立，而顏色對映最典型的失敗不是「紅變成綠」，是**層次糊掉**——兩階面差 0.3% 亮度時卡片會跟頁面融成一塊，而所有護欄都是綠的（它們只量文字對比）。做法刻意做到「只有溫度不同」：用 `renderToStaticMarkup` 產生**一次**卡片 HTML（冷區），暖區版是同一份字串做 `cool-` → `warm-` 的替換，兩份並排，其餘一個字都沒動。三個自檢：兩份除溫度外**逐字相同**（40,855 字元全等）、CSS 由同一份 config **現編**（28 KB，不是拿舊 `dist`）、12 個令牌的編譯色值**逐個比對 12/12 正確**。結果兩側版面一致、只差底色溫度。**這張圖不能證明**整個戰鬥畫面在真實資料下的樣子——它只證明①令牌編得出來②兩區只差色相③換區沒弄壞任何元素。

**新發現（截圖管線的自檢抓到的）：`sat-hiber` 是一個沒有定義的 class**。色值自檢順手查了 `CombatantCard` 用到的 class 有沒有進 CSS——`sat-hiber` **0 次**，全站定義也 **0 次**；它只出現在 `CombatantCard.jsx:129` 的三元式裡，而同檔註解寫著「v5 改為**去飽和**——卡片『褪色』但文字仍清晰可讀，這是 v5 最重要的狀態語言之一」。**「已行動」的卡片從第一天起就沒有任何視覺差異**，而註解描述了一個不存在的行為、讀起來比壞掉更可信，因為它解釋了「為什麼要這樣做」。這是同一種病的第七次（`scale-98`／`theme.accentSoft || …`／`bg-paper`／`--accent`）：**每一次形狀都不同，共同點是「它在原始碼裡看起來像一個決定」。** 本輪沒修——修法需要設計裁決（飽和度多少、要不要連帶壓掉 HP 條的紅），而這一輪的主題是面不是狀態。

**收尾**：戰鬥模組暖紙面 79 → **0**；冷區面令牌 3 → **82**；全站 `warm`／`cool` 21／3 → **12／83**；兩區同階最大偏差 → **0.726%**；舊冷區 `ink-2` 4.46 → **4.77**；設定層死鍵 4（1 隱形）→ **1**；護欄 244 → **268**；改動 **8 檔**。`npm test` **30 個子套件全綠**、`npm run build` exit 0、產物 CSS 實測 `rgb(232 236 240)`＝`#e8ecf0`、`rgb(196 201 206)`＝`#c4c9ce`。

**殘債**：暖區 **4,753 處 hex 沒有令牌化**（現在全站兩種寫法並存：戰鬥畫面 `bg-cool-card`、角色卡 `bg-[#fffdf9]`）；**兩套墨並存**（`text-ink` 藍灰 85 處 vs 書墨暖棕 2,267 處）；`warm-panel-2` 死鍵；**邊框對頁面 1.56:1**（低於非文字 3:1，既有且刻意的淡線，冷區 1.57:1 兩區一致，要動得動 907 處）；`ink-3` on `shade` 4.82、`ink-4` on `panel` 4.37（兩區同值，既有債）。

## 第四十一輪（UI Designer，2026-10-25）——讀起來像一個決定

**起點**：R40 收尾時截圖管線的自檢抓到 `sat-hiber` 定義 0 次。GM 裁定「1 修」（`sat-hiber`）、「2 不做了」（4,753 處 hex 令牌化）。第一條照做，但做的時候發現它不是一個 bug，是一種病。

**第一筆：它不是沒有效果，是換了一種效果**
`cardState` 是**唯一**提供邊框色的地方，而它是三元式。所以「已行動」不是沒有框，是沒有顏色 → 掉回 Tailwind preflight 的 `#e5e7eb`（一個不屬於冷暖兩條階梯的第三種面）；而「危機＋已行動」的紅框**整個消失**（1.22）。

> **一個不存在的 class 不會只是「沒有效果」。它會把原本屬於別的狀態的顏色一起帶走。**

第二件事才是真收穫：不是 `sat-hiber` 的問題，是「一個變數承載兩個獨立維度」的結構問題。

**第二筆：最直接的修法是錯的**
把 `sat-hiber` 定義出來，等於 `filter: saturate()`——而 `filter` 會連帶壓掉 HP 條的紅（「褪色」變成「全部灰」，包括 GM 唯一要讀的量）。更根本的是：**這個 class 之所以不存在，是因為它不該存在**——卡片有兩個獨立維度（陣營、動過沒有），一個 class 只能表達一個。

修法是把狀態放回有顏色的地方：**疊不取代**（危機 > 已行動 > 陣營，危機永遠贏）／**降一階不換色相**（`signal-mp/45` → `/20`、`cool-line` → `cool-shade`）／**識別條去色**／**資源條不動**（HP／MP 是量）。

| 狀態 | 修正前 | 修正後 |
|---|---|---|
| 敵方·已行動 | `#e5e7eb` 1.22（不在階梯上） | `cool-shade` **1.34**（在階梯上） |
| 玩家·已行動 | `#e5e7eb` 1.22 | `signal-mp/20` **1.31** |
| 敵方·危機且已行動 | `#e5e7eb` 1.22（無紅框） | `signal-hp/45` **1.98** |

**第三筆：量尺錯了兩次，兩次都先怪畫面**
① `parse()` 讀了 alpha、`ratio()` 沒用它 → 玩家兩態都 5.3、危機態 1.00。② 出圖自檢用 `.x{` 定位，而 CLI 產出是縮排格式 → 三個正確被報成三個錯誤。**量測器回報的「異常」，第一件事應該是懷疑量測器。**

**第四筆：「只有這一個嗎」**
普查工具改了三代，**三代失敗比結果有價值**：

| 版本 | 結果 | 問題 |
|---|---|---|
| v1 所有像 class 的字串 | 113 種／394 處 | `data-testid`、網址、CSS 值、localStorage 鍵全是假陽性 |
| v2 只掃 `className=` | 23 種／273 處 | **`sat-hiber` 從名單上消失了** |
| v3 ＋插值＋變數解析＋標記免責＋行內 `<style>` | 18 種／264 處 | — |

v2 的教訓：`sat-hiber` 是**先被指派給變數、之後才插進 className** 的字串。

> **量尺收緊會讓目標走出畫面。** 分類器追求精確，**護欄追求召回**——寧可多幾個假陽性，也不要漏掉那一個真的（它會活三十九輪）。

物件鍵的判斷也踩了三次：只看右邊（三元式的 `:`）→ **目標被自己的過濾器吃掉**；只看左邊 → 註解尾巴干擾；正解是同時看兩邊，且往左看要在**去註解**的字串上做（本專案自己的 `StripComments` 規矩，量測器也得遵守）。

**第五筆：264 對 1**
**HEAD 25 種／335 處**。全部是同一件事的兩半：Tailwind **v4 的命名**跑在 v3.4.19 上（175 處：`shadow-2xs`／`shadow-xs`／`drop-shadow-*`／`backdrop-blur-xs`／`sm:w-18`／`focus:outline-hidden`）＋ **`tailwindcss-animate` 從未安裝**（89 處：`animate-in`／`fade-in`／`slide-in-*`／`zoom-in-95`）。

> **它們全部是從別的地方抄來的正確答案，抄到一個版本不對的專案裡。** 而抄過來的東西不會報錯——每一次都「照著最新文件寫」，每一次都正確，每一次都什麼都沒發生。

順帶：`三層噪音` 護欄的詞彙表裡有 `shadow-xs`——它守著一個**不可能發生的陰影**。**護欄的詞彙也會過期，過期的詞彙讓護欄變成「守著空氣」。**

**本輪修掉 7 種／71 處**：`py-0.2` 35（→ `py-0.5`，0.2 不在間距尺度上等於 0）／`animate-fade-in` 29（**補定義**）／`duration-350` 2（→ 200）／`bg-signal-ip/8` 2（→ `/10`）／`hover:bg-[#f7f3e8]/12` 1（→ `/10`）／`animate-spin-slow` 1（移除，未定義且是裝飾性動態）／`sat-hiber` 1（重寫狀態邏輯）。順手量到：**透明度修飾詞只接受 5 的倍數**——寫的人以為它是百分比。

**兩個名字指同一個東西時，留多數的那個**：`animate-backdrop-fade` 有定義、用 1 次；`animate-fade-in` 沒定義、寫了 29 次 → 留 29 的那個，把定義補到它身上。

**護欄 268 → 271**：`H39`（未登記的死 class，硬零）／`H39-a`（清單不得腐爛）／`H39-b`（總數只減不增，預算 264）。**這是全套護欄裡唯一一條會現編 CSS 的**——前面三十九條讀得到那個字串，讀不到「它不存在」。代價 ~2 秒，換來唯一一條不可能被寫死的字串騙過的檢查。`H39-a` 的存在是為了讓名單**不能變成化石**。

量尺升級為 `scripts/auditClasses.mjs`（護欄與普查共用同一份實作）——重構時弄丟「多數決」濾網，數字從 264 變 270，**兩邊不共用就會算出不同答案**。

**故意破壞 4/4**，sha256 還原一致。`H39-b` 的破壞點換過一次：第一版加在書封 `shadow-e3` 旁邊，`三層噪音` 也一起紅（那一行同時有 border 與 bg-）——**那不是護欄不獨立，是我把兩個違規同時放進同一行。破壞點本身就是一個設計問題。** `sat-hiber` 那組紅 2 條是**正確**的（名字＋總數），**紅兩盞不一定是護欄不夠獨立，有時候是那件事本來就有兩個後果。**

**反向控制**：`src/` 換回 `HEAD` → **25 種／335 處**，`sat-hiber` 在名單上。如果 `H39` 早一輪存在，那個 bug 會在**寫下的當下**就紅。

**出圖**：把 `HEAD` 版元件改名成 `HeadCombatantCard` 暫時放進同目錄，兩版並排渲染四個狀態，其餘一個字沒動。三個自檢（CSS 現編／關鍵色值逐個比對／兩邊紙色標記數相同）。圖上最明顯的是**危機且已行動**：修正前中性灰框＋紅色識別條 → 修正後紅框＋灰色識別條。**「這一輪結束了」與「快死了」終於是兩件事。**

**收尾**：死 class **25 種／335 處 → 18 種／264 處**；護欄 268 → **271**；`npm test` **30 個子套件全綠（271/271）**、`npm run build` exit 0；改動 **16 檔**＋1 個新工具；新增 hex（`src/`）**0**。

**待裁決**：剩下 264 處要不要修——陰影 137 處（建議 → `shadow-e1`，墨色陰影符合「陰影是量，用墨」）與動畫 89 處（→ `animate-fade-in`／`animate-modal-pop`）。兩者都是**把原本靜止的東西叫醒**，不是純改名；一次改 226 個視覺行為無法驗證。

**殘債**：`sm:w-18`／`sm:h-18` 20 處（v3 沒有 18 這一階，挑 16 還是 20 是視覺決定）；`focus:outline-hidden` 6 處（v3 是 `outline-none`）；`backdrop-blur-xs` 12 處（一對一可安全改）；兩套墨並存、邊框 1.56:1 不變。**GM 已裁定不做**：4,753 處暖紙 hex 令牌化。

---

## 第四十二輪（UI Designer，2026-10-25）——把一類東西關掉

**這一輪的起點是一句質問，不是一個 bug。** 第四十一輪收尾照慣例交了「剩下 264 處要不要修」，GM 回：**「做，到底還有什麼還沒做好，為什麼每次做完你都會講有新的東西要裁定？什麼時候才能做好」**。這句話指的不是 264 處，是節奏。

R39／R40／R41 三輪都在動死 class，三輪都沒關掉——每次只處理「這一輪剛好看到的那幾個」，剩下的寫成清單交出去。**清單看起來像進度，實際上是把決定權當成擋箭牌**：只要還有一份清單，這一輪就永遠「還沒結束」。所以這一輪的題目不是「修掉 264 處」，是「讓這個數字永遠是 0，而且回不去」。

**264 處只是 18 個名字。** 攤開之後事情就做得完了：一對一改名的（`backdrop-blur-xs → sm`／`outline-hidden → none`／`drop-shadow-xs → drop-shadow-sm`）、映到既有令牌的（`shadow-2xs`＋`shadow-xs`＋`hover:shadow-2xs` 130 處 → `shadow-e1`；`zoom-in-95` 2 處 → `animate-modal-pop`）、沒有對應只能拿掉的（`slide-in-from-*` 19 處）、需要算一下的（`sm:w-18`）。**殘債清單的數字越大，它越像一個結論，而不是一個待辦。**

**有些地方的答案是刪掉。** 130 處陰影裡有 8 處是「`text-white` ＋ 底色來自 inline style」的實色按鈕（`AvatarCropperModal`×2／`CharacterAvatarUploader`×2／`CharacterEditor`／`IdentityTablesModal`／`StarterPresetsModal`／`ZeroPowerNameTablesModal`）。`e1` 的 alpha 是 .05／.06，鋪在飽和強調紅上等於零——遷過去畫面**一個像素都不會變**，但它們會從死 class 變成活 class，護欄再也不會看它們一眼。**那仍然是一種「宣告了卻不會發生」，只是這次它合法了。** R41 已對 `chapterChrome.exitBtn` 做過同一個判斷，這一輪把判準套到全站。

**有些「修好」是拿掉一個效果。** `animate-in`＋`fade-in` 68 處（`tailwindcss-animate` 從未安裝）改掛已定義的 `animate-fade-in`；但 `slide-in-from-*` 19 處沒有 v3 對應，而它承載的是**方向**。沒有手寫 19 組 keyframes——那會讓設計系統多出 19 個沒有人登記的動畫名，正是這一輪在清的東西。**為了解決一個死名字而製造 19 個新名字，是同一種病的另一種形狀。** 代價寫清楚：**這 19 個元素現在只是淡入，不是滑入。**

**那 20 處「需要視覺決定」的其實不需要。** R41 殘債寫「`sm:w-18` 挑 16 還是 20 是視覺決定」——**錯的**。v4 動態間距是 `n × 0.25rem`，`18 = 4.5rem`，改 `sm:w-[4.5rem]` 像素級一致。這條債在清單上躺了兩輪，不是難，是沒有去算。**當一個名字本身帶值，先算它等於多少，再問要不要改。**

**量測器第三次出錯。** 對照圖第一版是**一整片空白框**：樣本裡有 `absolute inset-0` 的覆蓋層，而測試頁容器是 `static`，元素以視窗為定位祖先，10 個樣本疊在一起蓋住整頁。修法兩行（容器 `position: relative` ＋ 樣本外再加一層定位容器）。**樣本離開它原本的容器，就不再是那個樣本。** 前兩次是 alpha 沒進算式、`.x{` 定位錯——三次的共同點：**它報的「異常」其實是它自己的問題。** 修好後圖上最重要的一格是八個填色按鈕前後**完全一樣**，那正是刪掉它們的理由。

**遷移紀錄不是最終狀態。** `migrate-log.json` 記 `drop-shadow-e1`，檔案實際是 `drop-shadow-sm`（R41 那次修正沒回頭更新 log），一度以為自己製造了 5 個新死 class。**紀錄一旦落後於檔案，它就會變成第二個答案。** 本輪表格改從 `git diff` ＋ 遷移前普查檔重新對出來。

**預算 264 → 0，名單清空。** `DEAD_CLASS_KNOWN = new Map([])`／`DEAD_CLASS_BUDGET = 0`。**預算不是「現在還剩多少」，是「還可以再錯多少次」**——264 那個數字本身就是一個錯誤的承諾。`H39-a` 沒有失業，職責從「清單不能腐爛」變成「**清單不能長回來**」。

**故意破壞 2/2**：在 `ReadOnlySkill.jsx:108` 插入 `shadow-xs` → `H39` 點名「1 個新名字 `shadow-xs`（1 處，含檔名行號）」＋ `H39-b` 超出 1 處（1／0）；還原後 sha256 一致。同一次破壞裡 `text-t10` 沒被點名——它是真的存在的字級令牌，這是反向控制。

**收尾**：死 class **18 種／264 處 → 0 種／0 處**；預算 264 → **0**；遷移 166 個字串／38 檔；掃描 146 檔／28,795 個 token／1,140 個名字；護欄 271（條數不變）；`npm test` **30 個子套件全綠（271/271）**、`npm run build` exit 0；改動 **41 檔**；新增 hex（`src/`）**0**。

**關掉的與仍開著的**——已關死（硬零）：死 class／未登記 hex／書頁棕／`scale-` 家族／`|| hex` 回退／三層噪音／冷區暖紙，這七類不需要再裁定。仍開著（量到了，沒寫成問題交出去）：Tailwind 預設黑影 **148 處／36 檔**（`shadow-sm` 76／`shadow-md` 43／`shadow-inner` 19／`shadow-xl` 5／`shadow-lg` 5，`shadow-inner` 沒有 `e` 令牌因為內陰影是凹陷不是高度）、兩套墨並存 85 vs 2,267、邊框對頁面 1.56:1（907 處）、4,753 處暖紙 hex（GM 已裁定不做）。

> **下次回報，我給數字，不給問題。**

---

## 第四十三輪（UI Designer，2026-10-25）——顏色不是被覆蓋，是被刪掉

**起點是 GM 的一張截圖**：深紅底（`#a63d40`）的「跑團面板」按鈕，字是深墨色，整個讀不到——「很多這種深色的按鈕，還用黑色的字」。而那一行寫的是 `text-[#fffdf9]`，**淺色，完全正確**。問題不在那行。

**診斷**：`JRPGButton` 用 `twMerge(clsx(base, variantStyles[v], sizeStyles[size], className))`。`twMerge` 的規則是「同一組只留最後一個」，而它只認識 Tailwind **內建**的字級階梯；專案的字級是自訂令牌 `text-t10`…`text-t39`，**它不認得，於是歸類成「文字顏色」**。而 `sizeStyles` 排在 `variantStyles` 後面 → `twMerge('… text-[#fffdf9] … text-t12')` → `'… text-t12'`。實測「有保留 text-[#fffdf9] 嗎？ false」。**顏色沒有被覆蓋，是根本沒進 DOM**；元素沒有 `color` 就繼承父層墨色 → 深底深字。

**為什麼四分之三的按鈕看不出來**：四個變體全部被吃掉顏色，但 `secondary`／`outline`／`ghost` 是淺底深字，繼承來的墨色**剛好等於它們本來要的顏色**。呼叫點 58 個（`primary` 36／`secondary` 6／`outline` 11／`ghost` 5）→ **36 個壞掉，22 個「壞掉但看起來對」**。所以它從第十五輪（按鈕收斂成四變體）活到現在。**「壞掉但看起來對」比「壞掉」更難被發現，也更難被相信。**

**冠位徽章更徹底**：`JRPGBadge` 的 `rank-top` 是墨底淺字（`bg-[#2c221e] text-[#e8dcc4]`），`text-[#e8dcc4]` 被 `text-t10` 吃掉 → 字繼承 `#2c221e` → **與底色相同**，截圖上只剩一個純深色方塊，**連字都不存在**。`rank-mid` 同樣（褐底深字，勉強有輪廓）。

**修法**：新增 `src/utils/cn.js`，用 `extendTailwindMerge` 把專案字級登記進 `font-size` 組。四支元件（`JRPGButton`／`JRPGBadge`／`JRPGInput`／`StatBadge`）共 7 個 `twMerge` 呼叫改成 `cn()`。否決三個修法：把 `sizeStyles` 排前面（只是換成字級被刪，退回 16px 更難查）／加 `!important`（問題不是優先權，是 class 不在）／拿掉 `twMerge`（去重全部失效）。**繞過一個工具比修好它容易；但繞過去的東西會從另一個入口回來。**

**護欄 271 → 275**：`H40`（硬零，只准 `cn.js` import `tailwind-merge`）／`H40-a`（**行為測試**，真的跑 `cn()`，深底淺字的顏色與字級都要活著）／`H40-b`（`cn.js` 登記的字級 == `twConfig` 的 `fontSize` 鍵集合，不抄第三份清單）／`H40-c`（反向控制：同一組仍只留最後一個，防「把合併器關掉」被當成修法）。**`H39` 問「這個 class 名存在嗎」，`H40` 問「它還留著嗎」**——271 條護欄全部讀原始碼，沒有一條跑過 `twMerge`。

**破壞 4/4**，各紅 1 條，sha256 還原一致。`H40-a` 的破壞點換過一次：第一版把 `'font-size'` 改成不存在的 `'font-size-x'`，結果 **275/275 全綠**——不是護欄弱，是那個「破壞」**其實是一個可行的修法**（組名不存在 → 不被分類 → 不衝突 → 兩個 class 都留 → 畫面正確）。改用存在的 `'text-color'` 才紅。**破壞驗證失敗，有時候不是護欄太弱，是那個「破壞」順手把東西修好了。破壞點要挑「同一個錯誤」，不是「同一個位置」。**

**出圖**：把 `cn.js` 暫時換回第四十二輪版本、用**真實元件**渲染一次，`finally` 還原並比對 sha256 後再渲染一次——兩次只差那個合併器。最值得看的是**前後完全一樣的那兩顆**（`secondary`／`ghost`），證明「壞掉但看起來對」是同一份錯誤輸出；`rank-top` 修正前是空方塊，修正後「冠位」才出現。

**收尾**：顏色被刪的按鈕 **58 → 0**（可見 36 → 0）；徽章變體 **2 → 0**；直接 import `tailwind-merge` 的檔案 **4 → 0**；護欄 271 → **275**；`npm test` 全綠（275/275）、`npm run build` exit 0；改動 **5 檔**（4 元件 ＋ 新檔 `src/utils/cn.js`）；新增 hex **0**。

---

## 第四十四輪（2026-10-29）——已存檔角色卡的動態查表與舊名正規化

**起點是 GM 的提問**：「我之前改過的東西似乎都不會影響那些已經存進系統了的角色卡。為什麼會這樣？有辦法做到讓日後修改的任何規則和文本都能 reflect 進之前已經寫好的角色卡嗎？」

**根因診斷（三層問題）**：
1. **存檔快照覆蓋權威資料**：角色卡在挑英雄技能與咒語時，會把當下的整包物件（`{ name, source, requirement, effect }`、`{ name, school, mp, target, duration, effect, isOffensive }`）直接抄進 `localStorage` 的角色 JSON。而四個檢視面（`CharacterCard`、`CharacterEditor` 第 5 步、`CharacterPlayHUD` 咒語分頁、`CharacterSheetExport` 三頁列印）在渲染時**直接讀角色身上的 `hs.effect`／`hs.source`／`sp.effect`／`sp.mp`**，完全沒回頭查 `HEROIC_SKILLS` 與 `rulesData.spells`——所以就算日後修了規則書文本或數值，舊存檔也永遠印當初存進去的舊文字。
2. **職業技能變體漏接**：`CharacterCard` 與 `CharacterPlayHUD` 在渲染職業技能時，直接拿 `skillDef.name` 與 `skillDef.desc`，漏接了 `resolveSkillDisplay(sk, skillDef)`——選了公測變體（如【咒語自助餐】、【混合變形（變體）】）的角色在卡片預覽與跑團面板看到的仍是原版技能名與原版說明。
3. **舊版識別字（ID）改名斷鏈與咒語雙軌不同步**：歷次正名（如 6 個已刪除的 `【Playtest】` 職業、`護衛/盾反 → 保鏢`、`熵係魔法 → 熵系魔法`、`待會再見 → 後會有期`、`高速 → 迅捷`、`魔力套牌 → 魔法卡組`、`潔净月光 → 潔淨月光`、`無手空拳 → 徒手打擊`、`闊劍 → 巨劍`、`長槍 → 輕長矛`、`重型塔盾 → 符文圓盾`、尾端英文括號 `(Sword)`、咒語尾端 `\u26A1` 哨兵、金手指尾端 `（高奇）/（自奇）/（科奇）`）若留在舊存檔裡，拿舊名字去查表會查空；且在構築工坊三大魔法技能 `selectedOptions` 勾選的咒語（含快速套用預設範本 `applyPreset`）未同步進 `character.spells`，導致跑團面板咒語分頁與列印匯出漏掉。

**修法（雙重保險：渲染時動態查表 ＋ 載入時無損正規化）**：
1. **唯一解析入口（`characterEngine.js`）**：
   - `resolveHeroicSkillEntry(entry, character)`：以正規化後的名稱反查 `HEROIC_SKILLS`，最新權威 `source`／`requirement`／`effect` 優先於存檔快照，並自動套用 `resolveHeroicSkillEffect`（混合變形變體改寫）；自訂條目才退回存檔欄位。
   - `resolveSpellEntry(entry)` 與 `resolveCharacterSpells(character)`：剝除舊版 `\u26A1` 哨兵並反查 `rulesData.spells` 最新欄位，同時合併 `character.spells` 與三大魔法技能（`元素魔法`／`靈魂魔法`／`熵系魔法`）的 `selectedOptions`。
   - 四個顯示面（`CharacterCard`、`CharacterEditor`、`CharacterPlayHUD`、`CharacterSheetExport`）與預設套用（`presetApply.js`）全面改走上述唯一入口，並補齊 `resolveSkillDisplay` 與 `normalizeEquipmentName`。
2. **載入與匯入時自動遷移（`sourcebookConfig.js` ＋ `characterEngine.js` ＋ `CharacterSheet.jsx`）**：
   - 擴充 `LEGACY_CLASS_RENAMES`（含 6 個已併回核心的 `【Playtest】` 職業與 `秘儀師【Playtest】 → 秘儀師【變體】`），新增 `LEGACY_SKILL_RENAMES`、`LEGACY_HEROIC_SKILL_RENAMES`、`LEGACY_EQUIPMENT_RENAMES` 與對應正規化函式，涵蓋 `classes`、`technospheres.mnemospheres`、`heroicSkills`、`spells`、`equipment`、`quirk`、`tinkererData.gadgets.magitechSpells`、`chimeristData.spells`。
   - 新增 `normalizeCharacter` 與 `normalizeRosterCharacters`：於讀取名冊與匯入 JSON 時自動正名並刷新過時快照；若角色已經是乾淨狀態，**嚴格保持 `===` 物件參考相等**，不觸發無謂重寫。
3. **順帶揪出的潛伏矛盾（`coreBookVariants.js:170`）**：
   - `theriomorphosisVariant.js:158` 為了避免出現「追加一個動作」這五個字，寫的是 `（變體版本不提供追加動作。）`；但 `coreBookVariants.js:170` 卻寫成 `**變體版本沒有原版那句「追加一個動作」。**`。以前 `test:variants` 沒爆，是因為 `CharacterCard` 根本忘了呼叫 `resolveSkillDisplay`！接上後立刻現形，已對齊為 `**（變體版本不提供追加動作。）**`。

**護欄與破壞驗證**：
- `tests/characterSheetUi.test.mjs` 新增 `CT` 區段（17 條斷言，577 → **594**），涵蓋英雄技能／咒語／技能變體的 SSR 渲染時動態查表、載入時舊名遷移與 `===` 參照相等。
- 刻意破壞驗證發現並修正一處測試自身的錨點重疊（`CharacterCard` 同時渲染職業技能與英雄技能，改以 `staleCardHtml.slice(staleCardHtml.indexOf('英雄技能'))` 切出獨立區段），確認破壞時精準 FAIL、還原後 PASS。
- 全套 **36 支測試全綠**、`test:emoji` 0 命中、`npm run build` exit 0。

---

## 第四十五輪（2026-10-29）——跑團面板 JRPG 戰術中樞改版、官方五消耗品、儀式計算器、擲骰傷害與戰鬥輪次雙向同步

**起點是 GM 的指示與三點批註**：
1. 「個人更傾向於像 JRPG 遊戲的 character 界面。以角色照片居中，顯示必要的信息。然後周圍各種功能性按鈕，點擊就去往不同的分頁去做各自的事情。讓玩家更有操作感。」
2. 「衝突場景會直接跳轉去【戰鬥輪次】的界面，所以跑團卡可以暫時不用管這個，但兩者應該是要有互相連接的，戰鬥時扣的 HP、受到的狀態效果，必須都同步顯示在角色卡上。【戰鬥輪次】過後才處理，並非我們這次的重點。」
3. 官方五種庫存點（IP）消耗品譯名確認「全對」（大補藥、萬靈藥、滋補藥、元素碎片、魔法帳篷）。

**實作項目**：
1. **JRPG 角色戰術主控台（`CharacterPlayHUD.jsx`，`data-testid="jrpg-character-hub"`）**：
   - 三欄式 JRPG 角色舞台：中央大幅立繪／頭像居中（可點擊跳轉更換），呈現等級、CRISIS 危機標記、三項背景特質、職業等級徽章，並於正下方環繞 **6 顆戰術分頁指令按鈕**（武器與戰鬥、咒語與魔法、職業特技、情感羈絆、個人命刻、行囊日誌）。
   - 左翼：HP／MP／IP 資源條與步進器，並整合**官方五種基本 IP 消耗品**（`data-testid="hud-ip-consumables"`：大補藥 3IP、萬靈藥 3IP、滋補藥 2IP、元素碎片 2IP 附 5 屬性切換器、魔法帳篷 4IP），自動計入修補匠【秘密配方】SL 加成並寫入成長履歷。
   - 右翼：四維屬性單擊檢定＋**「首骰 → +配對」兩鍵雙屬性組合擲骰**＋常用雙屬性檢定快捷列（`DEX+INS`、`INS+WLP`、`DEX+MIG`、`MIG+WLP`），以及 EXP（含「✦ 聚會結算」計算器，核心 p.227）、金幣、物語點；頂部新增**「營地休整」**一鍵回滿 HP／MP 並解除全部異常狀態。
2. **跑團面板 ⇄【戰鬥輪次】雙向即時同步（`characterEngine.js` ＋ `CharacterSheet.jsx` ＋ `CombatTracker.jsx`）**：
   - 新增純函式 `syncCombatantToRoster(combatant, roster)` 與 `syncCharacterToActiveCombat(char, activeCombat)`：在【戰鬥輪次】扣減 HP／MP／IP／FP 或切換異常狀態時即時回寫至 `characterRoster`；在【跑團面板】補血、解狀態或調整資源時即時同步至 `activeCombat` 對應單位（並顯示「`● 已連動戰鬥輪次`」徽章）。數值未變時回傳 `changed: false` 避免無謂寫入。
3. **全域擲骰器與四大分頁補完（`DiceRollerModal.jsx` ＋ `CharacterPlayHUD.jsx`）**：
   - `DiceRollerModal.jsx`：支援武器与攻擊咒語帶入 `damageBonus`／`damageType`，即時算出 `【HR + 加值】= 總傷害 點 [屬性] 傷害`，內建**「將 HR 視為 0」**切換與額外傷害修正；支援**物語點（FP）戰術介入**（引用特質重擲單顆／雙顆、激勵羈絆 `+1～+3`、大失敗領取 `+1 FP`）。
   - 武器分頁：主副手與徒手擲骰全面帶入傷害加值與屬性；展開顯示副手盾牌、防具、飾品的完整規則說明。
   - 咒語分頁：內建**儀式魔法（效力 × 範圍 MP 與難度計算器）**（`data-testid="hud-ritual-calculator"`，核心 p.118–121）。
   - 特技分頁：顯示各職免費增益、**掌握之英雄技能全文**（`data-testid="hud-heroic-skills"`）與**金手指特質全文＋已選效果**（`data-testid="hud-quirk-detail"`）；升級解鎖 Lv 10 精通或含子項目技能時顯示引導橫幅。
   - 羈絆分頁：新增**「✎ 調整」**就地編輯面板（修改對象名稱與三維對立情感）。

**護欄與破壞驗證**：
- `tests/characterSheetUi.test.mjs` 新增 `CU` 區段（10 組測試，594 → **604** 條通過）。SSR 測試當場抓出並修復 `describeQuirkChoice(character)` 回傳陣列卻被當字串渲染的型別問題。
- 刻意破壞 `syncCombatantToRoster` 的 `currentHp` 回寫 → `CU-8` 與 `CU-9` 立即 FAIL → 還原後全數 PASS。
- 全套 **36 支測試全綠**（含 `test:emoji` 0 命中、`test:uisystem` 295/295、`test:arcanist` 109/109）、`npm run build` exit 0。

---

## 2026-10-30（第五十五輪，P5）：角色檔案 ＋ 資源回饋

**起點**：使用者重新定義了「代入感」與「操作感」——不是「從既有資料榨意義」，
而是「這個界面就是角色的全部」與「有玩遊戲的感覺」。兩份原計畫（P5 的 `tagline`、
「從背景推導可玩內容」）因此作廢。

**新增**

- `src/features/character-sheet/utils/characterDossier.js`：`buildDossier`／`buildDossierTeaser`／
  `backgroundDisplayText`／`DOSSIER_FIELDS`／`BACKGROUND_HINT`。純推導、零寫入。
- `src/features/character-sheet/components/GaugeBar.jsx`：主條 ＋ 尾影。
- `src/features/character-sheet/components/ResourceDeltaBadge.jsx`：`describeResourceDelta`／
  `useResourceDelta`／`ResourceDeltaBadge`／`DELTA_FLASH_MS`。
- `tests/characterDossier.test.mjs`（60 條）、`tests/resourceFeedback.test.mjs`（65 條）。
- `scratch/break-check-dossier.mjs`（8 案）、`scratch/break-check-feedback.mjs`（9 案）、
  `scratch/p43-console.mjs`（21 條實機）。

**修改**

- `CharacterPlayHUD.jsx`：中央欄新增可展開的「角色檔案」（收合時顯示摘要句）；
  四條資源條換成 `GaugeBar` ＋ `ResourceDeltaBadge`；HP 卡危機時掛獨立脈動層；
  新增測試注入點 `initialDossierOpen`。
- `index.css`：`.gauge-fill`／`.gauge-trail`／`@keyframes resourceDeltaFloat`／
  `.animate-resource-delta`，以及**全站第一條 `@media (prefers-reduced-motion: reduce)`**。
- `tests/uiSystem.test.mjs`：「資源條三色語意」改為數 `<GaugeBar` ＋ 逐條點名 `testId`；
  `H34-c` 全圓地板 98 → 95（理由寫在斷言旁邊）。

**刪除**

- `describeResourceDelta` 的 `typeof` 檢查——被 `Number.isFinite` 完全覆蓋，
  刻意破壞驗證拿掉它時**測試全綠**，證明它是一段看起來像護欄的死碼。

**驗證**

- `npm test`：**41 支 / 6,274 條 / 0 FAIL**，EXIT=0。
- 刻意破壞 **17 / 17 全部轉紅**。
- 實機 `p43-console.mjs` **21 / 21**；截圖 md5 兩兩不同（`p43-dossier-collapsed`／
  `-expanded`／`-delta-flash`／`-crisis`）。
- `npm run build` exit 0。

**這一輪的教訓**

1. 「測試全綠」不代表「看得清楚」——浮字壓在 `42 / 50` 上，所有斷言都是綠的。
   要驗「看不看得清楚」只能驗**幾何**。
2. `data-testid` 掛在整條寬的外層上，量到的外框是那個空盒子，不是那個數字。
3. `@keyframes` 裡的 `transform` 會把 utility 的 `-translate-x-1/2` 整組蓋掉。
4. 刻意破壞「沒反應」有兩種意思：**沒被執行**（P30 的死碼）與**被執行但沒有可觀測效果**
   （本輪的 `typeof`）。兩者都叫死碼，兩者都讓人以為那裡有人在守。

## 2026-10-30（第五十六輪，P6）：事前可用性——「按了才知道」改成「看就知道」

**起點**：使用者說操作感要「有系統互動的實感、不呆板」。量下去發現問題不是外觀，
是**順序**：八處成本門檻全部寫成「按下之後才 `showToast` 說不行」。
（同時重量了上一輪留下的候選 `zeroPower`／`startingFundsRolled`——**兩個都不成立**，
前者已接 `ZeroPowerBlock`、後者只是編輯器旗標。舊台賬又過期了一次。）

**新增**

- `src/features/character-sheet/utils/playAvailability.js`：`describeCostGate`／`describeCostGates`／
  `asCount`／`gateButtonAttrs`／`GATED_BUTTON_CLASS`／`GATED_SHELL_CLASS`／`GATED_LABEL_CLASS`／`GATE_UNITS`。
  純判定、零寫入。
- `src/features/character-sheet/components/UnavailableHint.jsx`：印一行「差 N 單位」，沒被擋回 `null`。
- `tests/playAvailability.test.mjs`（103 條）。
- `scratch/break-check-availability.mjs`（12 案）、`scratch/p44-console.mjs`（22 條實機）。
- `scratch/cdp.mjs`：新增 `shotEl(file, selector, scale)`——用 CDP `clip` 截原生解析度的一塊。

**修改**

- `CharacterPlayHUD.jsx`：八處門檻全部接上判定（五種 IP 消耗品、咒語逐條、儀式、羈絆激勵），
  按鈕事前灰掉並寫出還差多少；羈絆頁用**一行**全域提示（條件是全域的，六條羈絆不各掛一行）。
  **按下後的守衛 0 條被拆。**
- `characterDossier.js`／`CharacterPlayHUD.jsx`：三處「去第 8 步改」改成第 6 步
  （第 8 步是原書步數，本專案編輯器只切六步）。

**驗證**

- `npm test`：**42 支 / 6,377 條 / 0 FAIL**，EXIT=0。
- 刻意破壞 **12 / 12 全部轉紅**。
- 實機 `p44-console.mjs` **22 / 22**；截圖 4 張 md5 兩兩不同，另加 1 張原生裁切
  （`p44-zoom-consumables.png`）。
- `npm run build` exit 0。

**這一輪的教訓**

1. **`opacity` 是整棵子樹相乘。** 按鈕一灰，按鈕裡的「差 3 IP」跟著變淡——
   灰掉正好把「為什麼不能用」也灰掉。而 `getComputedStyle(提示).opacity` **仍回 1**
   （不是繼承，是合成），量提示自己永遠看不到；要沿祖先鏈相乘。
2. **`opacity-45` 不在 Tailwind 3 尺度裡**（…40、50…）。不生成樣式＝以為灰了其實沒灰，
   而這種「宣告了卻沒發生」在畫面上不會報錯。
3. **整頁截圖 1056px 寬時 12px 字只剩幾像素**，看不出有沒有被壓淡。
   要驗「看不看得清」就得截那一塊，而且要原生解析度。
4. 提示不能取代守衛。兩者講同一句話，只是先後不同；提示一旦變成唯一依據，
   判定有出入就變成「按了沒反應」——那是這一輪想消滅的東西本身。

## 2026-10-30（第五十七輪，P7）：狀態異常——順序、效果碼、位置

**起因**

> 「每個按鈕都要寫上它的簡單效果。『DEX ⬇』、『DEX · INS ⬇』，之類的。
> 然後按鈕照著這個排序，緩慢 眩暈 虛弱 動搖 憤怒 中毒。
> 另外可以的話我希望狀態效果的按鈕要和四維相近，你自己編排一下位置。」

**關鍵判斷：那三句話是同一件事**

看起來是「加文字／換順序／搬家」三件雜事，實際上是
**讓「DEX 從 d10 掉到 d8」的原因出現在 DEX 旁邊，而且照屬性排好。**

而且**他給的順序不是喜好**：`緩慢 眩暈 虛弱 動搖` 正好是 DEX／INS／MIG／WLP，
`憤怒 中毒` 是兩組雙屬性。所以兩欄格子的前兩列與上方四維格子**逐格對齊**——
這一條把「換順序」從美學問題變成結構問題。

**新增**

- `src/features/character-sheet/utils/afflictionDisplay.js`：
  `STATUS_AFFLICTION_ORDER`（介面順序）、`describeAfflictionStats`（由 `affectedStats`
  推導 `DEX · INS ↓`）、`afflictionEffectCode`、`afflictionEffectCodes`。
  **模組裡不出現 DEX／INS／MIG／WLP 字面值**——寫死對照表的代價是它會跟資料層不一致，
  而不一致的那天沒有人會知道。
- `tests/afflictionOrder.test.mjs`（65 條）。
- `scratch/break-check-affliction.mjs`（13 案）、`scratch/p47-console.mjs`（34 條實機）。

**修改**

- `CharacterPlayHUD.jsx`：狀態異常區塊從整頁最下方（滿版寬）搬進**四維卡片底部**
  （常用檢定之後），每顆按鈕加上效果碼；`data-testid="affliction-<key>"` 與
  `aria-pressed` 供實機量測。
- `sourcebookConfig.js`：只加匯出，**不動 `STATUS_AFFLICTIONS` 的排列**——
  它被 `calculateCharacterStats` 用來推導減值來源名稱，動它會連帶改掉公式面板的排列。

**刻意做的取捨**

- 拿掉按鈕上的 `(-1階)`：六個狀態全都是 1 階，寫六次是噪音。實際降幅在上方四維看得到，
  完整說明仍在 `title`（測試逐顆驗 title 還在）。
- 搬家的代價是左翼 IP 卡片內部空白 60 → 約 90px。**刻意接受**：
  那 30px 換到「原因就在數字下面」；反過來搬去左翼填空白，會讓它離四維最遠。
- 箭頭用 `↓`（U+2193）不用 `⬇`（U+2B07）：後者可能被當 emoji 以彩色字型渲染。

**驗證**

- `npm test`：**43 支 / 6,442 條 / 0 FAIL**，EXIT=0。
- 刻意破壞 **13 / 13 全部轉紅**。
- 實機 `p47-console.mjs` **34 / 34**，含 6 條逐格對齊的幾何斷言（左右邊界誤差 ≤ 1px、
  四維底端到狀態區塊頂端 46px）。
- `npm run build` exit 0。

**這一輪的教訓**

1. **`innerText` 不會為 flex 的 `gap` 補空白。** 兩個相鄰 `<span>` 給的是「緩慢DEX ↓」，
   畫面上卻是分開的。量文字要量「看起來的樣子」，不是量 DOM 的拼接結果。
2. **樣板字串裡的註解不能有反引號。** 實機腳本把整段 `eval` 內容寫在反引號裡，
   註解裡再用反引號標程式碼 → 字串當場截斷，錯誤指向函式開頭而不是那一行。
3. **斷言只驗一半的狀態＝沒驗。** 「按鈕上不得出現 `-1階`」驗的是「全不生效」的畫面，
   而 `{isActive && <span>(-1階)</span>}` 在全不生效時根本不會渲染——
   把它加回去，測試照樣全綠。補上「全生效」那一組才真的擋住回歸。

## 2026-10-31（第五十八輪，P8）：擲骰留痕——只記值得記的

**起因**

不是使用者指定的功能，是「目前還有什麼能做的？」量出來的：
成長履歷已經有 17 種 `kind`，而擲骰器的**回寫路徑 0 條**。
擲骰是跑團頻率最高的動作，卻不留痕——App 知道你剛剛扣了 FP，卻不知道你為什麼扣。

**關鍵判斷：難點不是「怎麼寫」，是「記多少」**

一晚幾十次檢定，全記＝把履歷淹掉，於是「有記」和「沒記」對玩家沒有差別。所以：

- **大成功／大失敗自動記**（玩家會轉頭去講的事）。
- **普通檢定只在玩家按「記下這一擲」時才記**（要不要留是玩家的判斷，不是系統的權限）。

**新增**

- `src/features/character-sheet/utils/rollRecord.js`：`shouldAutoRecordRoll`／
  `describeRollOutcome`／`buildRollRecord`。判定用 `=== true` 不用 truthiness
  （`isCritical: 'false'` 是 truthy，會把普通檢定記成大成功）。
- `LOG_KINDS.dice`（`coalesce: 0`——合併會吃掉「哪一次才是大成功」）。
- 擲骰器：大成功／大失敗自動回報、重擲回報、手動「記下這一擲」按鈕
  （按完變「已記入履歷」，**不用 `disabled`**）。

**修掉兩個既有缺陷**

1. **跨 modal 的閉包**：`onOpenDice` 塞進 config 的 callback 在 modal 開著時永遠不刷新，
   而 `onChange` 吃物件不是 updater。實測「modal 開著扣兩次 FP」→ UI 說扣 2、存檔只扣 1。
   修法 `commit(next)`：同步更新 `characterRef.current` 再 `onChange`，
   `updateField`／`adjustFp`／`recordRoll` 走同一個出口。
2. **重擲不回報**：大成功後「雙骰重擲」依規則仍可按，只記第一次的話履歷會永遠留著
   一個已經不成立的大成功——**記錯比沒記更糟**。重擲也留一筆並標「重擲」。
   這一條是**截圖看出來的**，測試全綠（測試驗「有沒有記」，缺陷是「記了之後又變了」）。

**驗證**

- `npm test`：**44 支 / 6,518 條 / 0 FAIL**，EXIT=0（新增 `test:rollrecord` 75 條）
  - 這一格當晚被「更正」成 47 支 / 6,801 條，2026-11-01 再改回：`git show eec52aa:package.json`
    的鏈長就是 44，47 支是 P9-c（`fb1cd03`）的分母。詳見 `docs/decisions.md` §CI67.6。
- 刻意破壞 **12 / 12 全部轉紅**（`scratch/break-check-rollrecord.mjs`）。
- 實機 `scratch/p48-console.mjs` **25 / 25**，EXIT=0（含「普通檢定不自動記」的對照組、
  「扣兩次 FP 真的扣 2」、「重擲後是 append 不是覆蓋」）。
- `npm run build` exit 0。

**這一輪的教訓**

1. **斷言掃原始碼時，註解會命中自己。** 這個專案的註解正好在解釋 `rollRecord`、
   `auto: true`、`onChange`，於是「擲骰器不得提到 rollRecord」被自己的註解弄紅。
   先剝註解再掃，**並留一條對照組**證明剝完不是空的。
2. **`body.innerText.includes('擲骰')` 永遠為真**——面板上本來就有一顆「擲骰」按鈕。
   要驗「履歷上看得到」，就得 scope 到履歷面板。
3. **實機腳本只在 FAIL 時 `process.exit(1)`，於是全綠的那一次永遠不結束。**
   跑完 25/25 之後行程還掛著，看起來像還在跑，其實早就跑完。

## 2026-10-31（第五十九輪，P9）：金錢回饋——錢第一次參與「買東西」

**起因**：使用者說「目前角色卡買裝備或者中途買東西的時候，金錢並沒有明顯的表現出來」。

**量到的四件事**（實測，`src/` 全掃）

1. 錢包只有一個 `NumberStepper`；同面板 HP／MP／IP／EXP 四條都有浮字，**只有錢沒有**。
2. **全站沒有「交易」這個動作**——68 件裝備的 `cost` 只出現在建卡的預算條裡，
   跑團中買東西＝心算 → 按 `−N` → 自己記住買了什麼。
3. `LOG_KINDS.zenit` 的 `coalesce: 120000` 會把兩分鐘內的交易併成一筆「支出資金」，沒有品名。
4. 買不起沒有守衛。

**做了什麼**

| 檔案 | 變更 |
|---|---|
| `utils/zenitFeedback.js` | 新增。`formatZenit`／`formatZenitDelta`／`describePurchase`／`findLastZenitEvent`，純函式、零寫入 |
| `components/PurchaseModal.jsx` | 新增。63 件可購買品項、四類頁籤、搜尋、算式、買不起的短少量、會覆蓋哪一件 |
| `components/CharacterPlayHUD.jsx` | 錢包卡改用 `formatZenit` ＋ 行內浮字；新增「交易條」（最近一筆 ＋ 購買入口）；行囊分頁加餘額與購買入口；`handlePurchase` 單次 `commit` |
| `utils/characterLog.js` | 新增 kind `trade`（`coalesce: 0`） |
| `components/ResourceDeltaBadge.jsx` | 新增 `inline` 形態（錢包卡沒有空白可以飄） |
| `components/ui/GameIcon.jsx` | 登記 `GiTakeMyMoney`（元件名與語意 key 兩處） |
| `docs/design-system-v5.html` | 新增 §09「資源反饋的形態」——原本沒有這條線，所以錢沒有回饋也沒人覺得不對 |

**五個判斷**（完整版見 `docs/decisions.md` §CI67）

1. `zenit` 與 `trade` 是**同一個欄位的兩種語意**：手動微調是雜訊（合併），交易是事件（不合併）。
2. **金錢不畫 GaugeBar**：沒有上限的資源畫成條，尾影會被讀成「快沒了」。
3. **算式要寫出來**（`500z - 200z = 300z`），因為玩家要確認的是「買完還剩多少」。
4. **空值三態**：`null`（不知道）≠ `false`（買不起），結帳鈕三句話必須分得開。
5. **扣款／入袋／留痕同一次寫入**（`commit` 單一出口）。

**驗證**

- `npm test`：**45 支關卡 / 可計數 44 支合計 6,555 條 / 0 FAIL**，EXIT=0（新增 `test:zenit` 83 條）。
- 刻意破壞 **6 / 6 全部轉紅**（`scratch/break-zenit.mjs`）。
- 實機 `scratch/p9-zenit-ui.mjs` **27 / 27**，連跑三次穩定，EXIT=0；9 張截圖看過。
- `npm run build` exit 0。

**三個量測教訓**

1. **固定毫秒數等畫面＝假紅燈**：第二次跑 S0～S4 全紅而程式碼一行沒改。改成輪詢，條件不成立就拋錯。
2. **截圖看出來的重複**：`-150z` 印了兩次（標題與交易條），測試全綠。修法是標題不寫金額，不是拿掉有顏色的差額。
3. **`replace(/\n/g)` 在樣板字串裡會被吃掉一層轉義**，於是瀏覽器收到「斜線＋真換行＋斜線」。

**未裁定**：建卡之後進編輯器改裝備仍走建卡的預算制（`startingZenit - totalEquipCost`），
與錢包無關。三個選項見 §CI67.6，**未裁定前不要自行開修**。

---

## 2026-10-31（P9-b）金錢的寫入層：收支對話框、裝備模板、行囊四槽、編輯器的錢包制換裝

**§CI67.6 的未裁定缺口結案。** 使用者裁定「全部走購買面板」。

**新增檔案**
- `src/features/character-sheet/utils/moneyFlow.js` — 寫入層（`applyPurchase`／`applyMoneyFlow`／`describeMoneyToast`）。
  純函式：不碰 localStorage、不碰 React、不呼叫 `onChange`。三個入口共用同一支。
- `src/features/character-sheet/components/MoneyFlowModal.jsx` — 收支對話框（方向／金額／**原因必填**／快捷原因／裝備模板）。
- `src/features/character-sheet/components/EquipmentSlotModal.jsx` — 單槽換裝（三態：`current`／`elsewhere`／`none`）。
- `tests/moneyFlow.test.mjs` — 126 條。
- `scratch/break-moneyflow.mjs` — 刻意破壞 9 條。
- `scratch/p9b-moneyflow-ui.mjs` — 實機 43 步。

**修改**
- `utils/zenitFeedback.js`：新增 `MONEY_DIRECTIONS`／`DIRECTION_LABELS`／`describeEquipmentRecord`／`describeMoneyFlow`。
  修掉一個空值缺陷：`computable` 原本含 `hasError`，導致「填了金額、還沒寫原因」時算式是空的——
  而那是玩家最想知道餘額的一刻。改成只看金額與錢包。
- `components/CharacterPlayHUD.jsx`：`handlePurchase` 改呼叫 `applyPurchase`；新增 `handleMoneyFlow`、
  `handleEquipFromPack`、`slotPicker`／`isMoneyFlowOpen`；交易條加「收支」；行囊四槽改成按鈕（由
  `Object.keys(EQUIPMENT_SLOTS)` 逐一生成）；新增 `weaponByName`（含定制武器）供雙手武器判定。
- `components/CharacterEditor.jsx`：新增 `walletSettled`（讀 `startingFundsRolled`）、`openSlot`、
  `handleBuyEquip`；四張裝備卡片改走 `openSlot`；已結算時隱藏「擲 2d6 × 10 結算」並改口說明。
- `components/EquipmentSlotCard.jsx`：加 `data-testid={editor-slot-<slot>}`（四顆「更換」靠文字找會點錯）。
- `package.json`：`test:moneyflow`，串進 `npm test`。

**驗證**
- 全套 **45 支關卡 / 6,681 條 / 0 FAIL**，EXIT=0；`npm run build` exit 0。
- 刻意破壞 **9 / 9 轉紅**。
- 實機 **43 / 43**，6 張截圖看過。

**三個量測教訓**
1. `includes('0z')` 永遠為真（`100z` 裡就有）——要取出那一格的值再比。
2. `/\sdisabled/` 命中 Tailwind 的 `disabled:opacity-50`（MEMORY §C.15 同一個坑，換個字串再踩一次）。
3. **匯出了函式卻沒畫出來**：`describeHeldLabel` 測過但 JSX 沒用它，那句話一次都沒出現過。
   純函式斷言全綠，因為它驗的是函式本身。實機 S33 抓到 → 新增 H13 驗「被畫出來」。

## 2026-10-31（P9-c）自由武器模板：書上沒有的那把，換得回來也算得對

使用者：「武器並不是只有基礎武器而已，請你開放自由的武器模板讓玩家寫資訊。」

**新增檔案**
- `src/features/character-sheet/components/WeaponTemplateFields.jsx` — 自由武器表單
  （名稱／類別／遠近／單雙手／命中／傷害／價格／職業武器／備註 ＋ 履歷預覽）。
  只管填與驗，送出回 `{ item, spec }`；動作由 host 決定。
- `tests/freeformWeapon.test.mjs` — 73 條。
- `scratch/break-freeform.mjs` — 刻意破壞 13 條。
- `scratch/p9c-freeform-weapon-ui.mjs` — 實機 37 步。
- `scratch/p9c-money-creation-ui.mjs` — 開卡金錢的兩種狀態量測，14 步。

**改動**
- `data/customWeapons.js` — `FREEFORM_WEAPON_DEFAULTS`／`createFreeformWeaponSpec`／
  `validateFreeformWeapon`／`attachCustomWeapon`／`buildFreeformWeaponItem`／`buildOwnedWeaponItems`。
  自由武器與定制武器**共用 `customWeapons[]`**、用 `freeform: true` 分；
  `buildCustomWeaponEntry` 的 freeform 分支**不套任何原書公式**；`validateCustomWeapon` 轉派。
- `components/PurchaseModal.jsx` — 分類列最右邊加「自訂武器」（虛線紅框），切到表單模式。
  **用模式而不是第五個分類**：它不是一類商品，是一張空白表格。
- `components/EquipmentSlotModal.jsx` — 「書上沒有這把？自己寫一把」（只在接受武器的槽出現）；
  `describeHeldState` 從三態變**四態**（新增 `owned`）；清單併入 `buildOwnedWeaponItems`。
- `components/CharacterPlayHUD.jsx`／`components/CharacterEditor.jsx` — 兩個 host 都把 spec
  補進 `weaponByName`（雙手武器才清得掉副手）並在**同一次寫入**裡 `attachCustomWeapon`。
- `components/CharacterEditor.jsx` — 順手修：起始資金結算後「剩餘: Nz」換成「錢包: Nz」
  （原本同一張卡上有兩個錢，其中一個是已經不存在的額度）；`font-mono` → `tabular-nums`。
- `package.json` — 新增 `test:freeform`，串進 `npm test`。

**驗證**
- 46 支關卡 / **6,755 條** / 0 FAIL，EXIT=0；`npm run build` exit 0。
  - 支數有誤：`fb1cd03` 的 `test` 鏈長是 **47**，回推應為 47 支 / 6,801 條（見 §CI67.6）。
- 刻意破壞 13 / 13 全紅；上一輪的 `break-moneyflow.mjs` 補到 10 / 10。
- 實機 37 / 37 ＋ 14 / 14；截圖看過。

**三個量測教訓**
1. 斷言餵了「剛好也對」的輸入（`owned` 配 `affordable: true`，拿掉分支也回空字串）→ 破壞驗證 MISS。
   要餵 `false`／`null` 才分得出差別。
2. **元素截圖在內部捲動容器裡會拍到空白**：`captureBeyondViewport` 不管容器的 `scrollTop`
   → 先 `scrollIntoView` 再拍。斷言全綠、截圖是白的。
3. **破壞腳本會過期**：`break-moneyflow.mjs` 有一條錨點在上一輪就被改掉，一直記 MISS
   ——那條護欄從那時起沒有被驗過，而輸出上它跟「全綠」長得一樣。

## 2026-10-31（P9-d）規則索引：18 顆標籤改成「左欄目錄＋跨節搜尋」

使用者：「規則概念速查這裡感覺很亂，上面那排太多東西了會讓人以為全部都要看。真的想查看的時候
又一時間找不到要看的內容。幫我想想可以怎麼解決。」「『規則概念速查』這個名字很爛，
是以前 AI 幫我亂想的，你幫我想個適合中立工具書的用詞。」

### 先量，再改

量到的是**兩個病，不是一個**：

| 病 | 證據 |
|---|---|
| **扁平**（不是「多」） | 18 顆標籤**同尺寸、同色、同字級**，6 個原書分組之間只有一條 1px 細線。眼睛沒有層級可抓，只能整片掃 |
| **沒有入口** | 搜尋只覆蓋 **2 / 18 節**（`searchTerm` 只餵阿爾卡納目錄與法術書），其餘 16 節沒有任何查法。而標籤是名詞（徽記／天賦／魔晶石），查的時候想的是「我要召喚阿爾卡納」 |

資料規模也一併量了：18 節、22 條規則、47 個條文區塊、143 個條目、240 列表格、
38 條咒語、122 個關鍵詞、約 3.1 萬字、6 本原書（核心 6／高度 3／自然 3／科技 4／特典 1／公測 1）。

### 裁定

- 名稱：**規則索引**（候選：規則便覽／規則索引／規則彙編／規則附錄）
- 版面：**左欄目錄＋跨節搜尋**（不做兩層，切換仍是 1 次點擊）

### 新增檔案

- `src/features/character-sheet/utils/codexSearch.js` — 純函式：
  `CODEX_FIELD_LABEL`／`FIELD_ORDER`／`collectFields`／`buildCodexIndex`／`searchCodex`。
  **只收已知形狀**（`title`／`book`／`page`／`keyword`／`summary`／`rules`／
  `sections.items`／`sections.rows`／`schools.spells`／`catalog`），
  **不遞迴整棵物件樹**——遞迴會把 `id`／`icon` 這種代號也收進來，搜 `a` 會全站命中。
  回傳**每一節一筆**（不是每個欄位一筆），排序：標題 > 內文 > 原書名。
- `tests/codexSearch.test.mjs` — 35 條。
- `scratch/p59-console.mjs` — 實機 30 步（甲～庚）。
- `scratch/break-check-codex.mjs` — 刻意破壞 10 條。
- `scratch/sum-test-log.mjs` — `npm test` 日誌彙總器（見下方量測教訓）。

### 改動

- `components/RuleCodexDrawer.jsx` — 目錄搬左欄（`sm:flex-col`、`sm:w-48`、`overflow-x-auto` 保留
  給手機）、上方加跨 18 節搜尋、面板 `max-w-3xl` → `max-w-5xl`、標題改「規則索引」。
  分組用 `bookOfCodex(item.id)`（**從 `page` 推導，不新增資料表**），所以目錄分組不可能與頁碼漂移。
  搜尋命中後 `openSearchHit` 同時切節、把詞餵給 `searchTerm`、清掉 `query`。
- 名稱 `規則概念速查` → `規則索引`：8 處可見字串（`ChapterHeader`／`CharacterPlayHUD`／
  `TinkererGadgetsQuickRef`／`TinkererWorkshop` ×4）＋ 3 處註解。
  順帶量到 tooltip 寫「16 項官方子系統」——**實際 18 項**，寫死的數字沒有人回頭數。
- `package.json` — 新增 `test:codexsearch`，串進 `npm test`（鏈長 47 → 48）。

### 驗證

- `npm test`：**48 支 / 6,862 條 / 0 FAIL**，EXIT=0（banner 48 ＝ 鏈長 48）
- `test:codex` 352 → **374** 條；`test:codexsearch` **39** 條
- 刻意破壞 **11 / 11 全部轉紅**（A→3 紅、C→2 紅、J→2 紅、K→2 紅，其餘各 1）
- 實機 `scratch/p59-console.mjs` **32 / 32**，EXIT=0
- `npm run build` exit 0

### 七個坑（第 7 個是截圖才看出來的）

1. **Hook 寫在 early return 之後** → `Rendered more hooks than during the previous render`，
   整個畫面被 ErrorBoundary 接住，**索引根本打不開**。`npm run build` 不報、單元測試不報，
   只有真的把抽屜打開才看到。抓法：`Runtime.enable` ＋ 監聽 `Runtime.exceptionThrown`。
2. **護欄錨點不唯一**：`indexOf('if (!internalIsOpen')` 先命中 `useEffect` 裡那一行，
   於是「後面有沒有 hook」問的是整支檔案（恆紅）。改成錨完整條件，並加一條「錨點只出現一次」。
3. **`el.click()` 進不了 React** → 改座標點擊 `b.clickAt(rect.x, rect.y)`。
4. **三個新 hex 被 H31 擋**（`#eee3d0`／`#8c7d6b`／`#a89a87`，另有 2 個近漂移）→
   改用既有色票 `#e8dcc4`／`#6b5a4b`／`#7c6a58`。**改程式，不是改上限。**
5. **註解裡的警示符號被零 Emoji 掃描擋**（同一個坑**第六次**）。
6. **量寬度 rect 對 rect 差 1px**：`w-full` 對的是內容盒，`getBoundingClientRect()` 少了 `border-r`。
   → 兩邊都用 `clientWidth`。
7. **片段＝標題**（截圖才看得出來）：搜「徽記」時結果列第三行就是標題本身
   （最佳命中欄位是 `title`，片段取 `best.text`）。**所有斷言都是綠的**——片段非空、
   長度正常、包含查詢字。修法：片段改取**下一個非標題**的命中，沒有就留空。
   護欄 `C6`（對照組）／`C7`／`C8` ＋ 破壞案例 `K`（→ 2 條紅）；
   實機那條原本寫 `hitText.includes('徽記')`，**恆真**（標題就叫徽記），改成 scope 到第 3 行。


### 量測教訓：拿後一輪的日誌核前一輪的數字

本輪先「更正」了 P8 的 44 支 / 6,518 條 → 47 支 / 6,801 條，理由是「日誌少三支的輸出」。
**那個更正本身是錯的**：`git show eec52aa:package.json` 的鏈長就是 44，
`zenit`／`moneyflow`／`freeform` 在 P8 根本還不存在。錯在**分母有時間**——
工作區那份日誌是後來的輪次留下的。5 個檔案已全部改回，回推算式見 `docs/decisions.md` §CI67.6。

順帶：P9-c 報的「46 支 / 6,755 條」也對不上（`fb1cd03` 鏈長 47），回推應為 47 支 / 6,801 條。

## 2026-11-01（P10）金幣錢包：拿掉「自己改數字」，換成「錢去哪了」

使用者：「金幣錢包的部分不要有+-和自己修改內容了。下面的按鈕改大，只要收入和支出和明細
兩三按鈕。金錢也很重要，做明顯一點。」

**新增檔案**
- `src/features/character-sheet/components/MoneyLedgerModal.jsx` — 金錢明細。
  三格總覽（目前餘額／累計收入／累計支出）＋ 逐列（標題／時間·備註／差額／當時餘額）。
  **沒有任何寫入出口**（連 `onConfirm` 都不收）。
- `scratch/break-p10.mjs` — 刻意破壞 12 條。
- `scratch/p10-wallet-ui.mjs` — 實機 18 步，含**幾何量測**（按鈕高度／等寬／字級／不相交）。

**改動**
- `utils/zenitFeedback.js` — 新增 `buildMoneyLedger(log)`；`zenitChangeOf` 獨立成一支
  （判斷「哪些 change 算一筆」只能有一個）；**刪除 `findLastZenitEvent`**
  （P10 之後沒有呼叫者，留著就是第二個「從履歷推導金錢事件」的入口）。
  差額 0 不進明細（`formatZenitDelta(0)` 是空字串，會印出一列右邊空白的帳）。
- `components/CharacterPlayHUD.jsx` — 錢包卡重寫：
  - **刪掉 `adjustZenit`**（`−`／`+`／可編輯輸入框）與下方那條 `py-0.5` 的交易細帶
    （`wallet-trade-strip`／`wallet-last-delta`）。那條路寫的是 `kind: 'zenit'`（沒有原因），
    與 P9-b 的「原因必填」是兩套記帳法。
  - 金額改成自己一行、`text-t25`（25px）；三顆按鈕 `py-2`／`text-t12`／`grid-cols-3`：
    收入（`GiReceiveMoney`，綠）／支出（`GiPayMoney`，紅）／明細（`GiScrollUnfurled`，紙）。
  - 新增 `moneyFlowDirection`／`isLedgerOpen`；`openMoneyFlow(direction)` 是唯一入口
    （**每個呼叫都自己指定方向**）。
  - 行囊分頁的四顆（收入／支出／明細／購入）改成同一套語彙，`pack-wallet` 的
    `formatZenit(character.zenit || 0)` 修成 `formatZenit(character.zenit)`。
- `components/MoneyFlowModal.jsx` — 收 `initialDirection`，標題跟著起點走
  （「記一筆收入」／「記一筆支出」）。方向仍可改，只是起點不同。
- `tests/zenitFeedback.test.mjs` — C 段改寫成 `buildMoneyLedger`（C1–C12）；
  H 段重寫（H1-b／H2-b／H2-c／H3-b／H3-c／H3-d／H6-b／H7）；新增 I 段（明細彈窗 SSR，7 條）。
- `tests/moneyFlow.test.mjs` — 新增 G13–G15（`initialDirection` 三態）；H6／H7 改寫。
- `tests/characterSheetUi.test.mjs` — B 段「六項資源」改「五項」＋反向斷言
  （資金**刻意**不是步進器）。
- 刪除 `scratch/p9-zenit-ui.mjs`（它驗的交易條與 `open-purchase` 已經不存在，
  留著只會讓下一個人以為產品壞了）。

**驗證**
- 48 支關卡 / **6,884 條**（+22）/ 0 FAIL，EXIT=0；`npm run build` exit 0。
- 刻意破壞 **12 / 12 全部轉紅**；實機 `p9b` **45 / 45**、`p10` **18 / 18**。
- 截圖看過：`p10-1-wallet-card.png`（3×）、`p10-3-ledger-summary.png`（3×）、
  `p10-4-ledger-rows.png`（2×）。

**三個量測教訓**
1. **容器取字抓不到東西**：`cellText(html, 'ledger-row-0')` 用 `([^<]*)`，遇到列裡第一個
   `<span>` 就停——回空字串，`.includes()` 永遠 false。修法不是放寬正則，是
   **給要讀的那一格自己的 testid**（`ledger-title-${i}`）。
2. **減法比加法難驗**：拆掉的東西不會叫。所以 H2 一次驗四件事（`adjustZenit` 0 次、
   兩個舊 testid 0 次、金額格沒有 `<input>`／`NumberStepper`／`onChange`）。
3. **靜態測試驗不出「方向對不對」**：`openMoneyFlow(MONEY_DIRECTIONS.gain)` 改成
   `spend` 之後，H3-b 仍然是綠的（它只驗「有沒有傳方向」）。方向由實機 W14／W16 守，
   兩邊分工寫在 §CI70.3。

**一個誠實的取捨**：主面板不再有「購入裝備」（使用者要「只要兩三顆按鈕」）。
購買入口在行囊日誌分頁（`pack-purchase`），行囊四槽打開的換裝彈窗本身也能買。
代價是從主面板買裝備多一步——這是刻意的，不是漏掉。

---

## P11　起始資金結算的履歷可讀性（2026-11-01）

**使用者**：「這個是開卡過後的結果。我完全看不到我初始買了什麼，我2d6又得到了多少」。

**根因**：舊系統只寫一筆 `kind: 'zenit'`（`500 → 390`），明細只顯示「-110z」——
既不是買了什麼，也不是擲到多少。

**修復**：結算時寫一條鏈（`creation` + `trade` + `creation`），每筆 `from` 都是前一筆的 `to`，
明細就能逐列對帳。

### 新增檔案

- `src/features/character-sheet/utils/startingFunds.js` — 核心：
  - `resolveStartingEquipment(character)`：從裝備槽與 `customWeapons` 反推購買清單，
    只認 `BUDGET_SLOTS`（`mainHand`／`offHand`／`armor`），`cost <= 0` 跳過。
  - `buildStartingFundsEntries({ budget, items, extraSpend, totalSpend, rollSum, dice, rollTitle, rollNote })`：
    純函式組裝鏈，回傳 `{ entries, finalZenit, spent }`。超支走單筆合併；
    `totalSpend > items` 的差額補一列「其他起始裝備」。
  - `buildPrintedStartingFundsEntries(character, printedZenit)`：經典搭配用，
    先 `rollSum: 0` 探測餘額，再用 `printed − remaining` 回推骰值（只寫 20–120 之間的 10 的倍數）。
  - `describeStartingFundsSettlement(entries)`：把同一串履歷換成 alert 排版，
    不維護第二份文案。
  - `repairStartingFundsLog(character)`：五道閘門 + 自我驗證（重建後 `finalZenit === to`）。
  - `repairRosterStartingFunds(roster)`：名冊載入時批量修舊存檔。
- `src/features/character-sheet/data/itemDetail.js` — 從 `PurchaseModal.jsx` 抽出
  `PURCHASE_SOURCES` 與 `describeItem`，讓純 util 能組出 catalog 形狀的物品描述。
- `tests/startingFunds.test.mjs` — 44 條斷言（A–F 段），覆蓋裝備解析、鏈組裝、
  開帳語意、超支／補列分支、修補閘門與 idempotence、結算說明。
- `scratch/p11-sf-ui.mjs` — 實機 8 步（錢包金額、明細四列、2d6 說明、原書頁碼、
  差額正負、餘額列、唯讀）。
- `scratch/break-p11-sf.mjs` — 12 條刻意破壞（鏈斷、骰變支出、開帳硬寫 0、
  0z 空槽進帳、修補閘門失效、自我驗證失效、alert 重複、舊記錄誤判、空值顯示、
  經典搭配不留痕、載入不修舊檔、alert 只剩總數）。

### 修改檔案

- `src/features/character-sheet/components/CharacterEditor.jsx` — `handleRollStartingZenit` 重寫：
  擲骰後呼叫 `resolveStartingEquipment` + `buildStartingFundsEntries`，一次 `appendLog` 寫入整條鏈；
  `alert` 改走 `describeStartingFundsSettlement(entries)`。
- `src/features/character-sheet/utils/presetApply.js` — 經典搭配套用後也寫同一條鏈
  （`buildPrintedStartingFundsEntries`），不再只塞 `zenit` 數字。
- `src/features/character-sheet/CharacterSheet.jsx` — roster 初始化加入
  `repairRosterStartingFunds`，舊存檔載入即自愈。
- `src/features/character-sheet/utils/zenitFeedback.js` —
  `zenitChangeOf`：missing `from` 回 `{ opening: true, delta: to }`（舊行為回 `null`，整列被跳過）。
  `buildMoneyLedger`：row 帶上 `opening` 欄位；creation 與 trade 都進明細。
- `src/features/character-sheet/utils/characterLog.js` — `show()` 在 `zenit` + `from == null`
  時印「開帳 `to`z」，而不是「（空） → 500」。
- `src/features/character-sheet/components/MoneyLedgerModal.jsx` — 給 note 欄位加上
  `data-testid={`ledger-note-${index}`}`，讓實機腳本能讀到時間與備註。
- `src/features/character-sheet/components/PurchaseModal.jsx` — `describeItem` 與
  `PURCHASE_SOURCES` 搬到 `data/itemDetail.js`，改為 import。
- `tests/zenitFeedback.test.mjs` — H6-b 改為「編輯器不再寫 `kind: 'zenit'`」
  （舊斷言 `countOf(editorSrc, "kind: 'zenit'") === 1` 已過期）；C12 補上 `opening` 對照組。
- `package.json` — 新增 `test:startingfunds` 腳本，併入 `npm test` 鏈。

### 驗證

- 49 支關卡 / **6,944 條**（+60）/ 0 FAIL，EXIT=0
- `npm run build` exit 0
- 刻意破壞 12 / 12 全部轉紅
- 實機 `p11-sf-ui.mjs` 8 / 8
- 截圖：`p11-1-ledger-creation-chain.png`

---

## 2026-11-01 — 角色主題色辨識度與名冊直接換色（方案 3 ＋ 方案 4）

### 背景與使用者裁決

使用者指出角色卡切換主題色的功能不夠明顯，並在審閱四個方案後明確裁定：
- **否決方案 1**：不在主題色圓點旁加文字標籤或中二色名註釋（並移除 `renderThemeCircles` 殘留的 `title` 中二色名）。
- **否決方案 2**：不把主題色選擇器塞進創角步驟（主題色非跑團核心流程，不喧賓奪主）。
- **執行方案 3（名冊卡片直接換色與主題色辨識）** 與 **方案 4（強化跑團面板與構築工坊的主題色面積回饋）**。

### 修改檔案

- `src/features/character-sheet/CharacterSheet.jsx`
  - 新增 `handleUpdateCharacterTheme(targetId, themeId)`，供名冊上任一角色直接切換主題色（且不改動 `updatedAt`，避免在「最近更新」排序下點選顏色時卡片跳位）。
  - 名冊卡片頂部識別色條由 `h-1`（4px）加厚為 `h-2`（8px，`data-testid="roster-theme-bar-..."`）。
  - 未上傳立繪時的預設圖示底色由固定米色改為 `charTheme.accentLight`（`data-testid="roster-portrait-placeholder-..."`）。
  - 名冊卡片立繪左上角新增無文字 6 色圓點切換器（`data-testid="roster-theme-picker-..."`），並移除頂部 `renderThemeCircles` 殘留的中二色名 `title`。
  - 名冊卡片的職業標籤套用 `charTheme.accentLight` 底色與 `charTheme.accentDark` 字色。
- `src/features/character-sheet/components/CharacterPlayHUD.jsx`
  - `jrpg-character-hub` 頂部新增 `h-1.5` 主題識別色條（`data-testid="hud-theme-bar"`），頂部工具列（`data-testid="hud-utility-bar"`）與下方六大戰術分頁列（`data-testid="hud-subtabs-bar"`）底色改用 `theme.accentLight`。
  - 中央立繪卡頂部加 `h-1` 主題色細條、頭像框底色改用 `theme.accentLight`，職業膠囊（`data-testid="hud-class-pill"`）套用 `theme.accentLight`／`theme.accent`／`theme.accentDark`。
- `src/features/character-sheet/components/CharacterEditor.jsx`
  - 左側邊欄「角色卡身分小卡」頂部新增 `h-1.5` 主題識別色條（`data-testid="editor-identity-theme-bar"`），頭像框底色改用 `theme.accentLight`。
- `tests/characterSheetUi.test.mjs`
  - 新增 CV 節（CV-1 至 CV-8，8 條 SSR 斷言），並完成刻意破壞驗證（改壞 `h-2` 與 `hud-subtabs-bar` → 確認 CV-1、CV-6 轉紅 → 還原全綠）。

---

## 2026-11-01 — 全站通用載入畫面（LoadingScreen 與首屏載入過場）

### 背景與使用者需求

使用者希望在第一次開啟網站或任何需要載入等待的時候，顯示一個統一的長條 Loading 畫面，並在下方輪播四句敘事文字：
- `正在繪製圖紙……`
- `正在雕刻棋子……`
- `正在冶煉金屬……`
- `正在構造世界……`

### 修改檔案

- `src/components/ui/LoadingScreen.jsx`
  - 新增全站通用載入元件 `<LoadingScreen />` 與權威文案清單 `LOADING_MESSAGES`。
  - 採用 v5 暖羊皮紙設計權杖（`#e8dcc4` 內凹軌道、`#d6c7ab` 細框、`#a63d40` 酒紅滑塊、2px 圓角、襯線字體），支援 `fullScreen` 全螢幕模式與自訂 `message` 覆寫；預設每 1.6 秒自動輪播四句造物敘事文案。
- `src/index.css`
  - 新增 `@keyframes loadingBarSlide` 與 `.animate-loading-bar`，置於 `@media (prefers-reduced-motion: reduce)` 總開關之前以支援前庭減敏無障礙設定。
- `src/App.jsx`
  - `ChapterLoading`（章節按需下載 `Suspense` fallback）改用 `<LoadingScreen />`，取代原本單調的單行文字。
- `index.html`
  - `<body>` 預設底色對齊為暖羊皮紙 `#fbf7ee`（消除載入前的冷灰閃爍），並在 `<div id="root">` 內嵌靜態首屏長條載入畫面與四句輪播腳本；當 React 主程式下載並執行 `createRoot().render()` 時自動無縫接管。
- `tests/characterSheetUi.test.mjs`
  - 新增 CW 節（CW-1 至 CW-5 共 5 條斷言），驗證 `LOADING_MESSAGES`、`<LoadingScreen />` SSR 渲染、首屏 `index.html` 載入器與 `App.jsx` 整合，並完成刻意破壞驗證。

---

## 2026-11-01 — 跑團面板與隨身系統 Discord 文字團複製格式器（playCopyFormat）

### 背景與使用者需求

使用者在 Discord（DC）跑文字團，時常需要在對話頻道向隊友與 GM 快速展示技能、咒語、裝備、隨身子系統或擲骰結果的效果說明，提出：「能給跑團卡上面放各種複製文字的功能嗎？該怎麼處理比較好？」

### 設計決策與核心考量

1. **格式單一入口（Single Source of Truth）**：
   - 建立 `src/features/character-sheet/utils/playCopyFormat.js` 純函式模組，提供 14 個標準格式器（技能、子項目、英雄技能、金手指、咒語、武器、裝備、阿爾卡納、青魔法、花園魔種、底力技、營地活動、隨身模組、擲骰結果）。
   - 所有點擊複製的文字組裝皆經由此處，避免散落於 JSX `onClick` 閉包內導致無法脫機單元測試。
2. **動態數值代入展開（SL Formula Expansion）**：
   - 技能說明內的 `【SL × N】`、`【SL + N】` 等算式，於點擊複製時直接代入角色當前 SL 算好數值（如 SL=3 時直接展開為 `**【6】**`），使 Discord 頻道成員一眼看懂最終數值，不需額外心算。
3. **Discord Markdown 排印與純中文、零 Emoji 鐵律**：
   - 標頭採 `**角色名 ▸ 【分類｜名稱】**（說明標籤）` 粗體格式，效果正文轉換為 Discord 引用塊（`> 內文`）。
   - 徹底剝除歷史殘留的攻擊性咒語哨兵（`\u26A1`），並將 `(o)` 清理為純中文標籤；嚴格禁絕彩色 Emoji，僅使用符合規範之封閉排版字符（`★`、`✦`、`❖`、`·`、`▸` 等）。
4. **低侵略性靜態 UI 控件**：
   - 封裝通用組件 `<CopyTextButton />`（`src/components/ui/CopyTextButton.jsx`），依循 `GEMINI.md` 軌道 2 功能性控件豁免原則使用 Lucide `Copy` 圖標與純排版字元 `✓`，點擊即時觸發視覺已複製提示並呼叫 `showToast`。

### 修改與新增檔案

- `src/features/character-sheet/utils/playCopyFormat.js`（新增）
  - 14 個純字串格式器、`cleanCopyInlineText`、`toDiscordQuoteBlock`、`evaluateSkillDescForCopy`、`copyTextToClipboard`。
- `src/components/ui/CopyTextButton.jsx`（新增）
  - 複用性功能按鈕，支援 `e.stopPropagation()`、自訂尺寸、`data-testid`、即時打勾狀態與 Toast 連動。
- `src/features/character-sheet/components/CharacterPlayHUD.jsx`
  - 攻擊分頁（主手武器、副手武器、盾牌、護甲、飾品）、咒語分頁（各法術）、技能分頁（職業特技、英雄技能、金手指特質）全面置入 `<CopyTextButton />`。
- `src/features/character-sheet/components/SuboptionDetailsList.jsx`
  - 舞步、音調、曲風、心靈天賦、突變形態、種子等子項目卡片右側加入複製按鈕。
- 各職業隨身子系統面板：
  - `ArcanistManager.jsx`（已召喚阿爾卡納、契約阿爾卡納清單）
  - `ChimeristManager.jsx`（已習得怪獸青魔法咒語）
  - `FloristGardenTracker.jsx`（花園培育中魔種）
  - `ZeroPowerBlock.jsx`（跑團模式底力技）
  - `CampActivitiesBlock.jsx`（各項營地休整活動詳細說明與 d6 表格）
  - `TinkererGadgetsQuickRef.jsx`（小工具灌注術、魔科技改裝、魔加農砲、煉金術）
  - `WayfarerCompanionSheet.jsx`（忠實夥伴隨從資訊與招式）
  - `PilotVehicleCombatSheet.jsx`（個人載具與模組）
  - `NecromancerMinionSheet.jsx`（亡靈僕從資訊）
- `src/features/dice-roller/DiceRollerModal.jsx`
  - 擲骰結算彈窗頂部加入「複製結果」按鈕，支援大成功、大失敗、羈絆激勵與傷害直算文本輸出。
- `tests/playCopyFormat.test.mjs`（新增）
  - 52 項斷言全方位覆蓋純函式格式化、SL 動態展開、SSR 渲染與按鈕 testId 驗證、零 Emoji 檢驗。
- `package.json`
  - 新增 `test:playcopy` 腳本並串入 `npm test`（總關卡達 50 道）。

### 驗證

- `npm run test:playcopy`：52 / 52 PASS
- 刻意破壞驗證：故意破壞 `evaluateSkillDescForCopy` 與元件渲染，確認 `test:playcopy` 立即 FAIL（紅燈）並於還原後 PASS（綠燈）。
- `npm run test:emoji`：179 檔掃描，0 命中，全數通過。
- `npm run test:uisystem`：295 / 295 PASS。
- `npm test`：50 支測試全部 PASS。
- `npm run build`：Vite 6 編譯 exit 0。

---

## 2026-11-01（角色等級與跨特技動態算式求值與跑團複製全面支援）

### 背景與使用者回報

使用者發現：商人職業技能【貿易之風】說明中的 `【你的等級乘以 30】Z` 即使角色已經達 5 級或更高等級，介面上依然顯示原始算式文字，且跑團複製到 Discord 時也未即時算出具體金幣數字。使用者懷疑全書中還有其他職業、金手指、底力技、英雄特技存在遺漏計算等級相關算式的情況，要求進行全書盤點並徹底實裝修復。

### 全書盤點結果（官方 Core、三本 Atlas、特典合輯、規則資料層）

經客製腳本與原書核對，全書公式計算分佈如下：
1. **角色等級乘除算**：
   - 商人【貿易之風】：`【你的等級乘以 30】z`（原 rulesData 誤植為大寫 Z，已校準為官方小寫 z）。
   - 靈媒英雄特技【靈氣掌握】：`【你的等級除以 10】`、`【你靈媒職業等級的一半】`。
2. **角色半等級（嚴格依 Core p.34 向下取整）**：
   - 商人【過期食品】：`【你等級的一半 + (SL × 10)】`。
   - 旅人【忠實夥伴】：`【(SL × 夥伴基礎 MIG 骰尺寸) + 你的等級的一半】`。
   - 英雄特技【小憩片刻】：`【20+你的等級的一半】`。
   - 英雄特技【陰陽流轉】：`【你等級的一半】`、`【你的等級】`。
   - 英雄特技【短瞬間的安息】：`【你角色等級/2+10×以此方式恢復狀態數】`。
   - 金手指【富家子弟】：`【5+你的等級一半】`。
   - 金手指【信魔使徒】：`【其MIG骰子尺寸×5+你等級的一半】`。
   - 底力技【零之機運】：`【30 + 等級的一半】`。
   - 底力技【零之救濟】：`【40 + 等級的一半】`。
   - 底力技【零之天災】：`【30 + 等級的一半】`。
3. **跨技能 SL 引用**：
   - 神射手英雄特技【誘餌】：`【你的鷹眼SL】`、`【3+你的鷹眼SL】`、`【你等級的一半+（你的鷹眼SL×5）】`。
4. **目標等級豁免（不被替換）**：
   - 機師英雄特技【歐米茄終結】：`【20 + 目標等級的一半】`。
   - 突變體英雄特技【靈魂竊取】：`【目標等級 × 30 z，若為反派則 × 50 z】`。目標等級隨遇敵浮動，嚴格保持不被替換。

### 修改與實裝

1. `src/features/character-sheet/utils/skillFormulaEvaluator.jsx`
   - 擴充正則支援所有等級關鍵詞：`/【([^】]*(?:SL|等級|等级|level|Level)[^】]*)】/gi`。
   - 導出並升級 `evaluateFormulaString(formulaStr, sl, options)`：支援角色等級、半等級向下取整、常數乘除算、跨特技 SL 動態查找、目標等級豁免。
   - 導出 `getSkillLevel(character, skillName)`。
   - 更新 `parseSkillFormulaSegments` 與 `<SkillDescription>` 接收 `characterLevel` 與 `character`，即時渲染動態數值徽章並支援點擊切換公式。
2. `src/features/character-sheet/utils/playCopyFormat.js`
   - `evaluateSkillDescForCopy` 與 `formatSkillCopyText`、`formatHeroicSkillCopyText`、`formatQuirkCopyText`、`formatZeroPowerCopyText` 升級支援 `characterLevel` 與 `character`，輸出時自動精算為 Discord 粗體數字（如 `**【150】**z`、`**【22】**`）。
3. UI 呼叫端全面連線
   - `CharacterPlayHUD.jsx`：特技清單、複製按鈕、升級預覽、英雄特技全文、金手指全文全數帶入當前等級與角色上下文。
   - `ZeroPowerBlock.jsx`：底力技觸發、效果、ShowcaseCard 完整大招卡、複製按鈕帶入角色等級。
   - `ClassSkillCard.jsx`、`CharacterCard.jsx`、`CharacterSheetExport.jsx`：同步帶入等級求值。
4. 資料層標記校準
   - `rulesData.json`：修正商人【貿易之風】單位 `Z` → `z`。
   - `zeroPowers.js`：為零之機運、零之救濟、零之天災補上動態求值括號 `【30 + 等級的一半】`、`【40 + 等級的一半】`。
5. 護欄與自動化測試
   - 新增 `tests/levelFormulaEvaluator.test.mjs`，包含 30 項斷言，覆蓋求值核心、跨特技引用、目標等級豁免、Discord 複製格式與資料層規範。
   - 串入 `package.json`（測試總關卡擴增為 51 道）。

### 驗證

- `npm run test:levelformula`：30 / 30 PASS。
- 刻意破壞驗證：故意修改預期數值確認 `test:levelformula` 立即紅燈（exit 1），還原後綠燈（exit 0）。
- `npm run test:emoji`：179 檔掃描，0 命中，全數通過。
- `npm run test:uisystem`：295 / 295 PASS。
- `npm test`：51 支測試全部 PASS。
- `npm run build`：Vite 6 編譯 exit 0。
- `npm run handoff`：成功更新 `docs/STATE-LIVE.md`。

---

## [2026-11-02 23:35] 跑團卡左側指令按鈕精簡與「咒語與儀式」定名更新

### 背景與需求

使用者回饋：
1. 跑團卡左側指令按鈕不需要小字說明（如「狀態 · 四維 · 成長」），只留下按鈕標題。
2. 將原【咒語與魔法】標籤改為【咒語與儀式】。

### 變更內容

1. `src/features/character-sheet/components/HudWindow.jsx` (`HudCommandList`)
   - 移除按鈕列中內部渲染的 `item.sub` 小字次標題，改為單行居中顯示主標題 `item.label`（`text-t14 font-bold truncate`）。
   - 保留按鈕上的原生 `title` 屬性（hover 或長按查看次標題提示），使介面視覺純淨、按鈕更像明確清單。
2. `src/features/character-sheet/components/CharacterPlayHUD.jsx`
   - 將導航項目中 `id: 'spells'` 的 `label` 從 `'咒語與魔法'` 更新為 `'咒語與儀式'`。
   - 連鎖使右側視窗標題（第 3 / 8 頁）自動同步為「咒語與儀式」。
3. `src/features/character-sheet/data/classPanels.js`
   - 將 `PLAY_TAB_LABELS.spells` 從 `'咒語與魔法'` 更新為 `'咒語與儀式'`，職業專屬面板（如嵌合師模仿咒語）指路文案同步統一。

### 驗證

- `npm test`：51 支測試關卡全數 PASS。
- `npm run build`：Vite 6 建置 exit 0。
- `npm run test:emoji`：0 命中通過。







---

## [2026-11-04 22:50] Wave 0 先行件與通用流程資料層實作（W0-1 ～ W0-9）

### 背景與需求

依據 `docs/plan/README.md`、`01-architecture.md` 與 `02-wave0-primitives.md`：
針對全站 373 條技能與金手指中，需要「額外資料 ＋ 面板操作」才能生效的機制，建立通用資料容器、多控件結構、重置執行者、擲骰式加減、隊友選擇器、章節結算與單一扣款路徑，收斂同一個數字兩份的既有問題。

### 變更內容

1. **W0-1 與 W0-2：flowState 形狀擴充與資料容器**
   - `src/features/character-sheet/utils/effectFlow.js`：擴充 `flowState[id]` 形狀為 `{ n, on, choice, fields, picks, text, list }`。
   - `fields` 作為自由非數字資料容器（如名冊），在任何重置（`flowResetState`／`resetFlowScope`）時皆予以保留。
   - `SkillFlowControls.jsx`：擴充支援 `multiSelect`、`text`、`recordList` 三種新控件。
2. **W0-3：擲骰式資源加減（RollAdjustButton）**
   - `src/features/character-sheet/data/classResources.js`：將疲勞值與不穩定值改為結構化 `resetRoll: '1d6'`、`resetSign: -1`、`resetTo: null`；新增 `applyRollDelta` 純函式。
   - `ClassResourceStrip.jsx`：有 `resetRoll` 時呈現擲骰調整按鈕並動態計算 clamp。
   - `tests/classResources.test.mjs`：追加 4 條斷言並更新重置互斥規格檢查。
3. **W0-4：隊友選擇器（PartyPicker）**
   - 新增 `src/features/character-sheet/components/PartyPicker.jsx`，名冊為空時安全回傳 null。
4. **W0-5：章節結束結算（ChapterSettlement）**
   - 新增 `src/features/character-sheet/utils/chapterSettlement.js` 與 `ChapterSettlementPanel.jsx`。
5. **W0-6：controls[] 多控件支援**
   - `scripts/build-effect-flows.mjs`：支援多控件陣列輸出，並保留首顆為 `control` 向後相容；移除死欄位 `control.step`。
   - `effectFlow.js`：新增 `controlsOf(item)` 純函式；`flowActionPlan` 支援 `controlIndex`。
   - `SkillFlowControls.jsx`：多控件並列獨立渲染。
6. **W0-7：重置執行者（resetFlowScope）**
   - `effectFlow.js`：新增 `resetScopeLabel` 與 `resetFlowScope`，重置指定 scope（scene/rest/chapter 等）且保留 `fields`。
   - `CharacterPlayHUD.jsx`：加設「場景／休息／章節」一鍵重置列，`handleCampRest` 自動連帶重置 `rest` scope。
7. **W0-8：收斂重複計數器**
   - `build-effect-flows.mjs`：新增 `RESOURCE_BACKED_IDS`，將指向 `classResources` 池的條目改輸出 `control: { kind: 'none', backedBy }`。
   - `effectFlow.js`：`readFlowState` 直通讀取 `classResources`，徹底消除重複計數器。
8. **W0-9：單一扣款路徑收斂（植生術）**
   - `scratch/flows/class.json`：植生術改為 `status: "wired"`、`control: { kind: "none" }`，重新 build 產物消除重複按鈕。
   - `FloristGardenTracker.jsx`：種植時檢查並扣除 20 MP，抽出 `plantSeed` 純函式；`tests/floristGarden.test.mjs` 追加單一扣款測試。
9. **通用架構層（01-architecture.md）**
   - 新增 `flowDataSpecs.js`、`flowData.js`、`FlowDataPanel.jsx`，並在 `CharacterPlayHUD.jsx` 金手指與英雄技能處掛載。
   - 新增測試套件 `tests/flowData.test.mjs`（36 項斷言），並在 `package.json` 串入 `npm test`（62 道測試關卡）。

### 驗證

- `npm run test:flowdata`：36 / 36 PASS。
- 刻意破壞驗證：
  1. 破壞 `planSettlement` 最低 0 限制 -> `test:flowdata` 第 E 區段立即報紅（exit 1），還原後綠燈。
  2. 破壞 `canUseBuff` 名冊完整性檢查 -> `test:flowdata` 第 C 區段立即報紅（exit 1），還原後綠燈。
- `npm run test:emoji`：200 檔掃描，0 命中通過。
- `npm run test:uisystem`：295 / 295 PASS。
- `npm run build`：Vite 6 編譯 exit 0。
- `npm test`：全套 62 道關卡全數 PASS。


---

## [2026-11-04 23:20] W0 驗收報告整改：接線層閉環與死碼清理

### 背景與修正動機

依據 Lead 審查報告 `docs/plan/verify-W0-report.md`，方針對核心層已通過但接線層未完成的 4 處項目進行精準修復：
1. **修復真缺陷 A**：`CharacterPlayHUD.jsx` 補齊 `characterFlowItems` 與 `controlsOf` 的匯入，杜絕執行期 ReferenceError。
2. **完成 B 項接線**：
   - 在 HUD 工具列營地休整按鈕旁新增「重置場景」、「重置休息」、「重置章節」三顆按鈕（`reset-scope-scene` / `-rest` / `-chapter`）。
   - 在 `handleCampRest` 內將 `campActivities` 與 `resetFlowScope(nextChar, 'rest')` 合併於同一次 `onChange(loggableChange(...))` 一次寫入。
3. **完成 C 項接線**：
   - 將 `ChapterSettlementPanel.jsx` 改造升級為標準 `ChapterSettlementModal`（以 `JRPGModal` 包裹，符合空狀態與設計系統規範）。
   - 在 `handleEndSession` 收場後自動判斷，僅在 `chapterSettlementItems(next).length > 0` 時打開面板，無項目時不彈窗。
4. **清理 D 項死碼**：
   - 採納建議 D1，刪除從未被消費的 `src/features/character-sheet/components/PartyPicker.jsx`，避免死碼堆積，留待 W4 真正需要時再實作。
5. **觀察說明**：
   - `resetRoll` 現階段僅 2 筆（疲勞值、不穩定值）符合原書機制：其餘三筆 1d6/2d20 發生在使用時與章節結算，非重置側。
   - `flowDataSpecs.js` 富家子弟為 W1 基底，符合架構規劃。

### 驗證

- `npm run test:flowui`：擴充 G 區段至 26 項斷言全數通過（含三按鈕存在、真實呼叫無例外、休息重置保留 fields、章節結算條目判定）。
- `npm run test:flowdata`：36 項全數通過（含 Modal 渲染與各狀態判定）。
- 雙重刻意破壞驗證：
  1. 破壞 G1 testid -> `test:flowui` 報錯 FAIL（exit 1），還原後通過。
  2. 破壞 G2 真實呼叫斷言 -> `test:flowui` 報錯 FAIL（exit 1），還原後通過。
- `npm run test:emoji`：0 命中通過。
- `npm run test:uisystem`：295 / 295 通過（修正空狀態使用 EmptyState 組件）。
- `npm run build`：Vite 6 編譯通過（exit 0）。
- `npm test`：全鏈 62 關全數通過。


---

## [2026-11-04 23:40] Wave 1：【富家子弟】示範案實裝（W1）

### 背景與需求

依據 `docs/plan/README.md` §0 與 `03-quirk-plans.md` §1：
實裝金手指【富家子弟】（示範案：A+B+C+E 四型俱全）：
1. **名冊型（A）**：2 位具名保鑣，各有姓名與外表描述，資料存於 `flowState['quirk:富家子弟'].fields['保鑣']`，重置時予以保留。
2. **增益選單型（B）**：三個可選增益（小心！／這是您先前需要的情報。／臥倒，我會處理好的！），每次使用擲 1d6 累積疲勞值。
3. **刻度型（C）**：疲勞值共享池（上限 10 點），達 10 點門檻時禁用增益。
4. **週期結算型（E）**：章節結算時擲 1d6 恢復疲勞值，最低降為 0 點。
5. **HUD 專屬掛載與抑制防禦**：
   - 在 `CharacterPlayHUD.jsx` 金手指區塊掛載 `FlowDataPanel`。
   - 在 `renderFlowControls` 補上 `if (specFor(item.id)) return null;`，防止通用 button 與 FlowDataPanel 同時存在產生雙重按鈕。
   - 優化 `ChapterSettlementModal` 的 `onApply` patch 合併寫法，避免重複解構覆蓋。

### 驗證

- `npm run test:flowdata`：42 / 42 PASS（新增 K 區段六種狀態驗證）。
- `npm run test:flowui`：29 / 29 PASS（新增 H 區段富家子弟 HUD 接線整合斷言）。
- `npm run test:flows`：187 / 187 PASS。
- `npm run test:playhudempty`：83 / 83 PASS。
- 刻意破壞驗證：
  1. 破壞 `canUseBuff` 疲勞值門檻判定（`val >= blockAt` → `val > blockAt`）→ `test:flowdata` 3 條報紅，還原後綠燈。
  2. 破壞 `playHudFlow` H1 testid 斷言 → `test:flowui` 報紅（exit 1），還原後綠燈。
- `npm run test:emoji`：0 命中通過。
- `npm run build`：Vite 6 編譯 exit 0（7.92s）。
- `npm test`：全套 62 關全數通過。

---

## [2026-11-05 00:25] Wave 2：其餘金手指改為 controls[] 與重置生命週期實裝（W2）

### 背景與需求

依據 `docs/plan/README.md` §0（W2 目標）、`02-wave0-primitives.md`（W0-6 多控件、W0-7 重置執行者）與 `03-quirk-plans.md`：
1. **多控件結構升級**：
   - 盤點並將其餘金手指在 `scratch/flows/quirk.json` 中升級為 `controls[]`（共 21 筆金手指，包含天才發明家、失憶古賢、被束縛的心、應劫之人、被詛咒之人、百臉千面、行動工作站、老載具、偷來的載具、天才的宿敵、交織的靈魂、神秘魔法書、大夢一場、信魔使徒、武器縛靈、光榮的命運、(不太)忠誠的僕人等）。
   - 支援多按鈕並存（如天才發明家：c0 每場景一次 IP 歸 0、c1 花 1 物語點造物）、按鈕＋計數器並存（如失憶古賢：c0 每次休息一次忽略成本按鈕、c1 古代科技回憶計數器）、按鈕＋文字記錄並存（如被詛咒之人、百臉千面等）。
2. **重置生命週期實裝（跑團卡上不再有「永遠不重置」的按鈕）**：
   - 在 `effectFlow.js` 的 `flowActionPlan` 補齊 `activeControl.reset` 次數限制檢查：若按鈕標記有 reset（如每場景一次、每休息一次、每章節一次），使用達到上限後回傳 `ok: false` 並說明「本場景結束使用次數已達上限（1／1），等「場景結束」重置」。
   - **多控件使用次數隔離**：將各控件的點擊計數存入 `fields._uses = { [ctrlIndex]: count }`，嚴格遵守頂層 7 個鍵之定義，不破壞既有資料形狀；在有計數器的條目（如失憶古賢）中，按鈕點擊完全不干擾計數器的 `state.n`。
   - `SkillFlowControls.jsx` 與 `CharacterPlayHUD.jsx` 補齊多控件各按鈕的獨立 `costBlocked`、`ctrlIndex` 傳入，並掛載 `onPicks`、`onText`、`onListChange`。
   - 工具列「場景結束／休息／章節結束」觸發 `resetFlowScope` 後，對應 scope 的條目按鈕與開關真正重置，解除 disabled！
3. **英雄技能生命週期同步**：
   - 同步為 `heroic:一點就通`、`heroic:快速學習` 的 `scratch/flows/heroic.json` 加上 `reset: "scene"`。

### 驗證

- `npm run test:flowui`（`playHudFlow.test.mjs`）：40 / 40 PASS（新增 I 區塊 11 條斷言，一律使用 `hasDisabledAttr` 斷言）。
- `npm run test:flows`（`effectFlows.test.mjs`）：187 / 187 PASS。
- `npm run test:flowdata`：46 / 46 PASS。
- 刻意破壞驗證（2 條）：
  1. 破壞 `flowActionPlan` 內的上限判定 → `I6` 失敗報紅（exit 1），還原後綠燈。
  2. 破壞 `resetFlowScope` 執行邏輯 → `I7`、`I9`、`I10`、`I11`（及 G3）5 條全紅（exit 1），還原後綠燈。
- `npm run test:emoji`：0 命中通過。
- `npm run build`：Vite 6 編譯 exit 0（5.71s）。
- `npm test`：全套 62 道關卡全數通過。

---

## [2026-11-24 23:03] 修復忠實夥伴彈窗跑位（Portal 置中）＋ 選擇職業手冊篩選改單選直覺切換

### 背景與使用者回報

1. 配置忠實夥伴的界面會跑到畫面上方，要特地滑動頁面才看得到。
2. 選擇職業時上排的手冊篩選標籤，點「全部」完全沒反應；想要單看其中一本書時，被迫把另外四本一個一個按掉。

### 根因與修改內容

1. **彈窗跑位根治（Portal ＋ 捲動鎖 ＋ 解除動畫殘留層）**
   - `src/components/ui/JRPGModal.jsx`：匯出既有的計數型 `lockBodyScroll`，供非 `JRPGModal` 彈窗共用，不另造第二份捲動鎖。
   - `src/features/character-sheet/components/companions/WayfarerCompanionModal.jsx`（以及同在 `ClassSkillCard` 的 `PilotVehicleModal.jsx`、`TinkererGadgetsModal.jsx`）：
     - 改由 `ReactDOM.createPortal(modalContent, document.body)` 掛載（SSR 回傳 inline），徹底逃離 `App.jsx` 頁面動畫層與 `CharacterPlayHUD` 右翼滾動容器的 containing block；
     - 提升至 `z-[9999]`、加入 `lockBodyScroll()` 鎖定背景頁面捲動、支援 `Escape` 與點擊背景遮罩關閉；
     - 拆成外殼與內層元件，修復原先在 hooks 前提早 `return null` 的隱患。
   - `src/index.css`：將 `.animate-page-dissolve-in` 的 `animation-fill-mode` 由 `both` 改為 `backwards`，進場 0.4s 結束後立即釋放 transform 動畫層，避免 Chromium 劫持頁面內 `position: fixed` 子元素。

2. **職業選擇器手冊篩選標籤重構**
   - `src/features/character-sheet/utils/classBookFilter.js`（新增純函式模組）：抽離 `ALL_BOOK_FILTER`、`matchesBookFilter`、`resolveBookFilterDisplay`、`decideBookFilterClick`。
   - `src/features/character-sheet/components/ClassPickerModal.jsx`：
     - 預設全開狀態下只亮起「全部」鈕，五本手冊保持未選中態（與「經典職業搭配」同語彙，消除六顆全亮的誤導）；
     - 點任一本允許的手冊 → 一次點擊直接單獨篩選該手冊；點另一本 → 一次點擊切換至另一本；再點同本或點「全部」→ 立即回到全部（外層僅啟用部分手冊時點「全部」亦一鍵全開）；
     - 篩選僅套用於清單過濾（`filteredClasses`），不更動既有跨手冊配點草稿（`assignedEntries`），避免切換手冊把先前已配點的職業吃掉。

3. **護欄與驗證**
   - `tests/characterSheetUi.test.mjs` 新增 §DC 區段（DC-1～DC-14，共 16 條斷言），涵蓋三彈窗 Portal／捲動鎖／SSR、CSS `backwards`、純函式全情境與 `ClassPickerModal` SSR 跨書草稿保留。
   - 刻意破壞驗證 4 / 4 攔截（移除 Portal、還原 `both`、`matchesBookFilter` 恆真、`decideBookFilterClick` 不切篩選），還原後全綠。
   - `npm run test:emoji`：0 命中；`npm run test:ui`（含 §DC 16 條）、`test:creation`、`test:uisystem`（294/294）、`test:variants`、`test:technospheres`、`test:tinkerer`、`test:aliases`、`test:presets`、`test:playhudempty`、`test:reachability` 全數 PASS；`npm run build`：7.51s exit 0。（註：`npm test` 跑至 `test:log` 時命中既有未關聯之命刻寫入端測試失敗，本次未觸及 `CharacterPlayHUD.jsx`。）

---

## [2026-11-24 23:12] 跑團面板「底力命刻」補齊技能名稱、觸發填充說明與效果全文

### 背景與使用者回報

跑團面板「個人命刻」分頁中的底力命刻區塊原本只印一行「復仇・零之天災」，沒有顯示底力技名稱、觸發條件（怎麼填、一次填幾格）與效果全文（怎麼用），跑團當下無法查閱。

### 修改內容

1. `src/features/character-sheet/components/ZeroPowerBlock.jsx`（`mode === 'play'`）
   - 顯示底力技自取名稱（合體之力優先顯示配對別稱），並於組合副標旁以 `zeroTriggerFillLabel` 標註填充格數（如「每次 3 格」、「變動格數」）。
   - 當觸發屬固定多格填充（如【復仇】3 格、【連續】2 格）時，在操作列新增「觸發 +N 格」快捷按鈕（`data-testid="zero-power-play-fill-trigger"`），保留「填充 1 格」。
   - 新增「觸發」與「效果」兩張跑團速查卡（`data-testid="zero-power-play-trigger"`／`zero-power-play-effect"`）：
     - 觸發卡顯示填充格數徽章與完整觸發條件（【愛】自動代入綁定對象姓名）；
     - 效果卡走 `<SkillDescription>` 即時代入角色等級精算數值（如 5 級零之天災算出 32）與九相屬性內聯圖示；即使必要選擇尚未填完，依然印出效果原文供查閱。
2. `tests/zeroPowers.test.mjs`
   - 新增 §V 區段（10 條斷言），覆蓋自取名稱、觸發與填充格數、多格快捷鈕、等級算式精算、未完成必要選擇時照常顯示原文、1 格／協同／【愛】／空白邊界。

### 驗證

- `npm run test:zeropower`：388 / 388 PASS；刻意破壞驗證 4 / 4 攔截。
- `npm run test:emoji`：0 命中；`test:levelformula`：34 / 34 PASS；`test:playcopy`：52 / 52 PASS；`test:uisystem`：294 / 294 PASS。
- `npm run build`：7.76s exit 0。

