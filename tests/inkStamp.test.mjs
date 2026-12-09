/**
 * 印章與擲骰過程護欄（2026-12-09，使用者確認效果與用字）。
 *
 * 執行：`npm run test:inkstamp`（已納入 `npm test` 串接）
 *
 * 守四件事：
 *   A. 純函式：大成功蓋「大成功」、大失敗蓋「大失敗」、一般結果不蓋；減少動態效果時不亂跳
 *   B. 印章元件：用字、可讀標籤、只有剛發生時才帶動畫
 *   C. 擲骰器：結果框不再有英文 CRITICAL／FUMBLE，改用印章；擲骰中有亂跳區；有擲骰聲與蓋印聲
 *   D. 創角：完成創角後小卡上有「創角完成」印章，創角中沒有；按下完成時有蓋印聲
 *   E. 動畫有登記在 index.css，且排在「減少動態效果」總開關之前（否則總開關蓋不掉它）
 */
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InkStamp from '../src/components/ui/InkStamp.jsx';
import CharacterEditor from '../src/features/character-sheet/components/CharacterEditor.jsx';
import { createNewCharacter, lockCharacter } from '../src/features/character-sheet/utils/characterEngine.js';
import { computeRollOutcome } from '../src/features/dice-roller/utils/rollOutcome.js';
import {
  ROLL_ANIMATION_MS,
  rollAnimationMs,
  randomFace,
  rollStampFor
} from '../src/features/dice-roller/utils/rollPresentation.js';

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

// ── A. 純函式 ──────────────────────────────────────────────
const crit = computeRollOutcome(8, 8, 0);
const fumble = computeRollOutcome(1, 1, 0);
const plain = computeRollOutcome(3, 5, 0);
const lowPair = computeRollOutcome(4, 4, 0); // 雙 4 不是大成功（需 6 以上）
check('A1 大成功蓋「大成功」朱紅印', JSON.stringify(rollStampFor(crit)) === JSON.stringify({ text: '大成功', tone: 'seal' }));
check('A2 大失敗蓋「大失敗」酒紅印', JSON.stringify(rollStampFor(fumble)) === JSON.stringify({ text: '大失敗', tone: 'warn' }));
check('A3 一般結果不蓋印', rollStampFor(plain) === null);
check('A4 雙 4 不算大成功，不蓋印（判定仍以規則引擎為準）', rollStampFor(lowPair) === null);
check('A5 沒有結果時不蓋印', rollStampFor(null) === null);
check('A6 減少動態效果時不亂跳（0 毫秒）', rollAnimationMs(true) === 0);
check('A7 平常亂跳約半秒（300–600 毫秒）', rollAnimationMs(false) === ROLL_ANIMATION_MS && ROLL_ANIMATION_MS >= 300 && ROLL_ANIMATION_MS <= 600);
check('A8 假骰面落在 1..面數之間', [0, 0.5, 0.9999].every((r) => { const f = randomFace(6, () => r); return f >= 1 && f <= 6; })
  && randomFace(6, () => 0) === 1 && randomFace(6, () => 0.9999) === 6);

// ── B. 印章元件 ────────────────────────────────────────────
const stampLive = renderToStaticMarkup(React.createElement(InkStamp, { text: '大成功', animate: true, testId: 's' }));
const stampStill = renderToStaticMarkup(React.createElement(InkStamp, { text: '大成功', testId: 's' }));
check('B1 印章顯示用字', stampLive.includes('>大成功<'));
check('B2 印章有可讀標籤「印章：大成功」', stampLive.includes('aria-label="印章：大成功"'));
check('B3 剛發生時帶「蓋下去」動畫', stampLive.includes('animate-stamp'));
check('B4 之後重開不重播動畫', !stampStill.includes('animate-stamp'));

// ── C. 擲骰器 ──────────────────────────────────────────────
const dice = strip(fs.readFileSync('src/features/dice-roller/DiceRollerModal.jsx', 'utf8'));
check('C1 結果框不再出現英文 CRITICAL／FUMBLE', !/CRITICAL|FUMBLE/.test(dice));
check('C2 結果框用印章（rollStampFor ＋ InkStamp）', dice.includes('rollStampFor(rollResult)') && dice.includes('<InkStamp'));
check('C3 大失敗下方說明改為「可領取 1 點物語點」', dice.includes('可領取 1 點物語點'));
check('C4 領取按鈕用字不變', dice.includes("'領取大失敗獎勵 (+1 FP)'"));
check('C5 擲骰中有亂跳區，且結果框在擲骰中藏起來',
  dice.includes('data-testid="dice-rolling"') && dice.includes('{rollResult && !isRolling && ('));
check('C6 擲骰時播擲骰聲、出印章時播蓋印聲（含重擲）',
  dice.includes('playDiceRollSound()') && (dice.match(/if \(rollStampFor\(outcome\)\) playStampSound\(\);/g) || []).length === 2);
check('C7 停下的時間點跟著亂跳時長走（不再寫死 200）', dice.includes('}, duration);') && !dice.includes('}, 200);'));

// ── D. 創角印章 ────────────────────────────────────────────
const renderEditor = (character) => renderToStaticMarkup(React.createElement(CharacterEditor, {
  character, themeId: 'emerald', onChange: () => {}, showToast: () => {}
}));
const draftHtml = renderEditor(createNewCharacter({ name: '印章測試' }));
const lockedChar = lockCharacter(createNewCharacter({ name: '印章測試' }));
check('D0 情境成立：lockCharacter 後角色確實是完成創角狀態', lockedChar.locked === true);
const lockedHtml = renderEditor(lockedChar);
check('D1 完成創角後，小卡上有「創角完成」印章', lockedHtml.includes('data-testid="editor-locked-stamp"') && lockedHtml.includes('>創角完成<'));
check('D2 創角中沒有印章', !draftHtml.includes('editor-locked-stamp'));
check('D3 重開已完成的角色時印章直接在那裡，不重播', !/editor-locked-stamp[^>]*animate-stamp|animate-stamp[^>]*editor-locked-stamp/.test(lockedHtml));
const editorSrc = strip(fs.readFileSync('src/features/character-sheet/components/CharacterEditor.jsx', 'utf8'));
check('D4 按下完成創角時播蓋印聲', /setShowDoneGuide\(true\);\s*playStampSound\(\);/.test(editorSrc));

// ── E. 動畫登記 ────────────────────────────────────────────
const css = fs.readFileSync('src/index.css', 'utf8');
const stampAt = css.indexOf('.animate-stamp');
const reduceAt = css.lastIndexOf('@media (prefers-reduced-motion: reduce)');
check('E1 index.css 有 stampPress 動畫與 .animate-stamp', css.includes('@keyframes stampPress') && stampAt > 0);
check('E2 印章動畫排在「減少動態效果」總開關之前', stampAt > 0 && reduceAt > stampAt);
check('E3 印章動畫不超過 200 毫秒（v5 動態語彙）', /\.animate-stamp\s*\{\s*animation:\s*stampPress\s+(\d+)ms/.test(css)
  && Number(css.match(/\.animate-stamp\s*\{\s*animation:\s*stampPress\s+(\d+)ms/)[1]) <= 200);

// ── 輸出 ───────────────────────────────────────────────────
let failed = 0;
for (const r of results) {
  if (!r.ok) failed += 1;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
}
console.log(`\ninkStamp: ${results.length - failed}/${results.length} passed`);
if (failed > 0) process.exit(1);
