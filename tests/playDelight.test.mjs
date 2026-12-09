/**
 * 升級慶祝頁、空畫面旁白、戰鬥輪次頭像列護欄（2026-12-09，使用者確認用字）。
 *
 * 執行：`npm run test:delight`（已納入 `npm test` 串接）
 *
 *   A. 升級摘要純函式：技能升級、新職業、職業魔石三種寫法；沒升成功不慶祝
 *   B. 慶祝頁真的掛在跑團畫面上：標題、等級印章、三行內容、「繼續冒險」；確認升級後不再只跳角落提示
 *   C. 空畫面旁白：三章用字、圖示放大；戰場只缺玩家時不加旁白
 *   D. 頭像列：亮／灰／✕ 三態與滑鼠提示用字、退場用字只定義一處、空戰場不畫
 */
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildLevelUpSummary } from '../src/features/character-sheet/utils/levelUpSummary.js';
import CharacterPlayHUD from '../src/features/character-sheet/components/CharacterPlayHUD.jsx';
import { createNewCharacter } from '../src/features/character-sheet/utils/characterEngine.js';
import EmptyState from '../src/components/ui/EmptyState.jsx';
import CombatTracker from '../src/features/combat-tracker/CombatTracker.jsx';
import CombatTurnStrip, { turnStatusFor } from '../src/features/combat-tracker/components/CombatTurnStrip.jsx';

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const read = (p) => fs.readFileSync(p, 'utf8');

// ── A. 升級摘要 ────────────────────────────────────────────
const before = {
  level: 5,
  classes: [{ className: '暗黑之刃', level: 3, skills: [{ name: '暗影突襲', sl: 2 }] }],
  technospheres: { mnemospheres: [{ id: 'm1', className: '熵師', level: 1, skills: [] }] }
};
const skillUp = {
  ...before, level: 6,
  classes: [{ className: '暗黑之刃', level: 4, skills: [{ name: '暗影突襲', sl: 3 }] }]
};
const s1 = buildLevelUpSummary(before, skillUp, { className: '暗黑之刃', skillName: '暗影突襲' });
check('A1 技能升級：Lv 5 ➔ Lv 6／HP、MP 上限／暗影突襲 SL2 ➔ SL3',
  JSON.stringify(s1) === JSON.stringify({ level: 6, lines: ['Lv 5 ➔ Lv 6', 'HP 上限 +1、MP 上限 +1', '暗影突襲 SL2 ➔ SL3'] }), JSON.stringify(s1));
const newClass = { ...before, level: 6, classes: [...before.classes, { className: '熵師', level: 1, skills: [{ name: '熵系魔法', sl: 1 }] }] };
const s2 = buildLevelUpSummary(before, newClass, { className: '熵師', skillName: '熵系魔法', isNewClass: true });
check('A2 新職業：新職業：熵師 Lv 1（熵系魔法）', s2?.lines[2] === '新職業：熵師 Lv 1（熵系魔法）', JSON.stringify(s2));
const mUp = { ...before, level: 6, technospheres: { mnemospheres: [{ id: 'm1', className: '熵師', level: 2, skills: [{ name: '熵系魔法', sl: 1 }] }] } };
const s3 = buildLevelUpSummary(before, mUp, { skillName: '熵系魔法', mnemosphereId: 'm1' });
check('A3 職業魔石：職業魔石：熵師', s3?.lines[2] === '職業魔石：熵師', JSON.stringify(s3));
check('A4 沒升成功（等級沒變）不慶祝', buildLevelUpSummary(before, before, { className: '暗黑之刃', skillName: '暗影突襲' }) === null);
const firstSkill = { ...before, level: 6, classes: [{ className: '暗黑之刃', level: 4, skills: [{ name: '暗影突襲', sl: 2 }, { name: '黑暗力量', sl: 1 }] }] };
check('A5 既有職業學新技能：只寫「黑暗力量 SL1」（不寫 SL0）',
  buildLevelUpSummary(before, firstSkill, { className: '暗黑之刃', skillName: '黑暗力量' })?.lines[2] === '黑暗力量 SL1');

// ── B. 慶祝頁 ──────────────────────────────────────────────
const hudBase = { character: createNewCharacter({ name: '升級測試' }), onChange: () => {}, onBackToRoster: () => {}, onOpenEditor: () => {}, showToast: () => {} };
const celebHtml = renderToStaticMarkup(React.createElement(CharacterPlayHUD, { ...hudBase, initialLevelUpCelebration: s1 }));
const plainHtml = renderToStaticMarkup(React.createElement(CharacterPlayHUD, hudBase));
check('B1 慶祝頁標題「升級！」與等級印章「Lv 6」',
  celebHtml.includes('data-testid="levelup-celebration"') && celebHtml.includes('升級！') && celebHtml.includes('aria-label="印章：Lv 6"'));
check('B2 三行內容都畫出來', s1.lines.every((l) => celebHtml.includes(l)));
check('B3 關閉按鈕「繼續冒險」', celebHtml.includes('繼續冒險'));
check('B4 平常不顯示慶祝頁', !plainHtml.includes('levelup-celebration'));
const hudSrc = strip(read('src/features/character-sheet/components/CharacterPlayHUD.jsx'));
check('B5 兩個升級出口都改開慶祝頁並播蓋印聲（固有職業、職業魔石）',
  (hudSrc.match(/setLevelUpCelebration\(summaryM?\);\s*playStampSound\(\);/g) || []).length === 2);
check('B6 角落提示只在沒升成功時才出現（退路），不再是升級後的主要回饋',
  /if \(summary\) \{[\s\S]*?\} else \{\s*showToast\(`升到 Lv/.test(hudSrc) && /if \(summaryM\) \{[\s\S]*?\} else \{\s*showToast\(`升到 Lv/.test(hudSrc));

// ── C. 空畫面旁白 ──────────────────────────────────────────
const emptyHero = renderToStaticMarkup(React.createElement(EmptyState, { title: 't', teach: 'x', narration: '旁白', hero: true, icon: (p) => React.createElement('svg', p) }));
const emptyPlain = renderToStaticMarkup(React.createElement(EmptyState, { title: 't', teach: 'x', icon: (p) => React.createElement('svg', p) }));
check('C1 EmptyState：有旁白時畫在標題上方、圖示放大一倍',
  emptyHero.includes('data-testid="empty-narration"') && emptyHero.indexOf('旁白') < emptyHero.indexOf('>t<') && emptyHero.includes('w-16 h-16'));
check('C2 EmptyState：沒傳就跟原本一樣（無旁白、原尺寸）', !emptyPlain.includes('empty-narration') && emptyPlain.includes('w-9 h-9'));
const sheetSrc = read('src/features/character-sheet/CharacterSheet.jsx');
check('C3 角色名冊旁白「這本手帳還在等它的第一位主角。」＋大圖示',
  /title="還沒有角色"\s*narration="這本手帳還在等它的第一位主角。"\s*hero/.test(sheetSrc));
const npcSrc = read('src/features/npc-workshop/NPCWorkshop.jsx');
check('C4 NPC 名冊旁白「故事裡的敵人、盟友和路人，都從這一頁開始。」排在「還沒有 NPC」上方、圖示放大',
  npcSrc.includes('w-24 h-24') && npcSrc.indexOf('故事裡的敵人、盟友和路人，都從這一頁開始。') > 0
  && npcSrc.indexOf('故事裡的敵人、盟友和路人，都從這一頁開始。') < npcSrc.indexOf('還沒有 NPC</p>'));
const emptyField = renderToStaticMarkup(React.createElement(CombatTracker, { initialState: { combatants: [] } }));
check('C5 整個戰場都空：玩家欄有旁白「戰場還很安靜，等冒險者上場。」', emptyField.includes('戰場還很安靜，等冒險者上場。'));
const enemyOnly = renderToStaticMarkup(React.createElement(CombatTracker, {
  initialState: { combatants: [{ instanceId: 'e9', faction: '敵方', name: '哥布林', turnsRemaining: 1, turnsMax: 1 }] }
}));
check('C6 只缺玩家（場上已有敵人）：維持原樣，不加旁白',
  enemyOnly.includes('還沒有玩家上場') && !enemyOnly.includes('戰場還很安靜'));

// ── D. 頭像列 ──────────────────────────────────────────────
const hero = { instanceId: 'p1', sourceType: 'character', name: '艾莉絲', turnsRemaining: 1, turnsMax: 1 };
const heroDone = { instanceId: 'p2', sourceType: 'character', name: '貝恩', turnsRemaining: 0, turnsMax: 1 };
const foeOut = { instanceId: 'e1', faction: '敵方', name: '哥布林', turnsRemaining: 1, turnsMax: 1, defeatedState: 'slain' };
const foeStag = { instanceId: 'e2', faction: '敵方', name: '巨像', turnsRemaining: 1, turnsMax: 1, isStaggered: true };
check('D1 還能動：亮、提示「艾莉絲：還能行動」', JSON.stringify(turnStatusFor(hero)) === JSON.stringify({ state: 'ready', label: '艾莉絲：還能行動' }));
check('D2 動完：灰、提示「貝恩：這一輪已行動」', JSON.stringify(turnStatusFor(heroDone)) === JSON.stringify({ state: 'done', label: '貝恩：這一輪已行動' }));
check('D3 退場：✕、沿用現有用字「哥布林：擊倒退場」', JSON.stringify(turnStatusFor(foeOut)) === JSON.stringify({ state: 'out', label: '哥布林：擊倒退場' }));
check('D4 失衡這一輪不能動，與「待動」計數一致算動完', turnStatusFor(foeStag).state === 'done');
const stripHtml = renderToStaticMarkup(React.createElement(CombatTurnStrip, { combatants: [hero, heroDone, foeOut] }));
check('D5 左邊「玩家方」右邊「敵方」，頭像各歸各邊',
  stripHtml.indexOf('玩家方') < stripHtml.indexOf('敵方')
  && stripHtml.indexOf('turn-avatar-p1') < stripHtml.indexOf('turn-strip-enemies')
  && stripHtml.indexOf('turn-avatar-e1') > stripHtml.indexOf('turn-strip-enemies'));
const tagOf = (id) => (stripHtml.match(new RegExp(`<button[^>]*turn-avatar-${id}[^>]*>`)) || [''])[0];
check('D6 動完與退場變灰，還能動的不灰',
  !tagOf('p1').includes('grayscale') && tagOf('p2').includes('grayscale') && tagOf('e1').includes('grayscale'));
check('D7 只有退場的蓋 ✕', (stripHtml.match(/✕/g) || []).length === 1);
check('D8 滑鼠提示用字', stripHtml.includes('title="艾莉絲：還能行動"') && stripHtml.includes('title="貝恩：這一輪已行動"') && stripHtml.includes('title="哥布林：擊倒退場"'));
check('D9 空戰場不畫頭像列', renderToStaticMarkup(React.createElement(CombatTurnStrip, { combatants: [] })) === '');
check('D10 戰鬥輪次頁真的掛上頭像列',
  renderToStaticMarkup(React.createElement(CombatTracker, { initialState: { combatants: [hero, foeOut] } })).includes('data-testid="combat-turn-strip"'));
const stripSrc = strip(read('src/features/combat-tracker/components/CombatTurnStrip.jsx'));
check('D11 退場用字只定義在 CombatantCard（頭像列匯入，不另抄一份）',
  stripSrc.includes("import { DEFEATED_LABELS } from './CombatantCard'") && !stripSrc.includes("'擊倒退場'"));

let failed = 0;
for (const r of results) {
  if (!r.ok) failed += 1;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail && !r.ok ? ` — ${r.detail}` : ''}`);
}
console.log(`\nplayDelight: ${results.length - failed}/${results.length} passed`);
if (failed > 0) process.exit(1);
