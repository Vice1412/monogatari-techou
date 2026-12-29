/**
 * Round 1 多人聯機實測修正護欄（2026-12-29）
 * 覆蓋：戰鬥防劇透與權限隔離、規則數值與圖示、名冊與 NPC 工坊修正、彈窗無障礙屬性。
 * 嚴守零彩色 Emoji（npm run test:emoji）。
 */
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  formatCombatLogEntryForViewer,
  formatCombatLogTextForViewer,
} from '../src/features/combat-tracker/utils/combatLogText.js';
import CombatantCard from '../src/features/combat-tracker/components/CombatantCard.jsx';
import CharacterDrawer from '../src/features/combat-tracker/components/CharacterDrawer.jsx';
import {
  getWeaponMasteryAccuracyBonus,
  formatShieldDefDisplay,
} from '../src/features/character-sheet/utils/equipmentRules.js';
import FUIcon from '../src/components/ui/FUIcon.jsx';
import JRPGModal from '../src/components/ui/JRPGModal.jsx';
import { pickLastUsedCharacter } from '../src/features/character-sheet/utils/rosterOps.js';
import { mergeAffinitiesOnSpeciesChange } from '../src/features/npc-workshop/utils/npcEngine.js';
import { getChineseKeyLabel } from '../src/features/npc-workshop/utils/displayText.jsx';
import { buildMoreItems } from '../src/features/character-sheet/utils/playToolbarMenus.js';
import CharacterCard from '../src/features/character-sheet/components/CharacterCard.jsx';
import CharacterPlayHUD from '../src/features/character-sheet/components/CharacterPlayHUD.jsx';

let pass = 0;
let fail = 0;
const check = (name, ok, info = '') => {
  if (ok) {
    pass += 1;
    console.log(`PASS ${name}`);
  } else {
    fail += 1;
    console.log(`FAIL ${name} ${info}`);
  }
};

const render = (el) => renderToStaticMarkup(el);

const unrevealedEnemy = {
  instanceId: 'enemy_1',
  name: '遺跡守衛魔像',
  kind: 'npc',
  side: 'enemies',
  rank: '精英',
  level: 5,
  species: '構裝體',
  revealTier: 0,
  hp: { current: 70, max: 100, crisisThreshold: 50 },
  mp: { current: 20, max: 40 },
  turnsMax: 2,
  turnsRemaining: 2,
  affinities: { 物理: 'normal', 電: 'vul', 土: 'res', 毒: 'imm' },
  statusImmunities: ['中毒'],
  afflictions: {},
  stats: { dex: 8, ins: 8, mig: 10, wlp: 8, def: 10, mdef: 9, init: 10 },
};

const revealed10Enemy = { ...unrevealedEnemy, revealTier: 10 };

const playerPc = {
  instanceId: 'pc_1',
  name: '艾爾',
  kind: 'pc',
  side: 'players',
  hp: { current: 38, max: 45, crisisThreshold: 22 },
  mp: { current: 40, max: 50 },
  ip: { current: 6, max: 6 },
  turnsMax: 1,
  turnsRemaining: 1,
  afflictions: {},
};

const damageEntry = {
  kind: 'damage',
  round: 1,
  targetId: 'enemy_1',
  name: '遺跡守衛魔像',
  amount: 30,
  damageType: '電',
  affinity: 'vul',
  hpBefore: 100,
  hpAfter: 70,
};

// A. 戰鬥防劇透與權限隔離
const gmLogLine = formatCombatLogEntryForViewer(damageEntry, { isGmView: true, combatants: [unrevealedEnemy] });
check('A1 GM 紀錄看到血量前後與弱點標籤', gmLogLine.includes('100 ➔ 70') && gmLogLine.includes('（弱點）'), gmLogLine);

const pUnrevealedLine = formatCombatLogEntryForViewer(damageEntry, { isGmView: false, combatants: [unrevealedEnemy] });
check('A2 玩家看未揭示敵人紀錄不漏血量與弱點', !pUnrevealedLine.includes('100 ➔ 70') && !pUnrevealedLine.includes('（弱點）') && pUnrevealedLine.includes('30 點電傷害'), pUnrevealedLine);

const pRevealed10Line = formatCombatLogEntryForViewer(damageEntry, { isGmView: false, combatants: [revealed10Enemy] });
check('A3 玩家看 10+ 敵人紀錄顯示弱點與血量', pRevealed10Line.includes('（弱點）') && pRevealed10Line.includes('100 ➔ 70'), pRevealed10Line);

const pRevealed7OnlyLine = formatCombatLogEntryForViewer(damageEntry, { isGmView: false, combatants: [{ ...unrevealedEnemy, revealTier: 7 }] });
check('A4 玩家看 7+ 敵人紀錄有血量但仍隱藏未知弱點', pRevealed7OnlyLine.includes('100 ➔ 70') && !pRevealed7OnlyLine.includes('（弱點）'), pRevealed7OnlyLine);

const pLogText = formatCombatLogTextForViewer([damageEntry], { isGmView: false, combatants: [unrevealedEnemy] });
check('A5 整份紀錄複製文字亦遵守防劇透', !pLogText.includes('100 ➔ 70') && !pLogText.includes('（弱點）'), pLogText);

const enemyCardPlayer = render(React.createElement(CombatantCard, {
  combatant: unrevealedEnemy,
  allCombatants: [unrevealedEnemy, playerPc],
  isGmView: false,
  canEdit: false,
  canControlTurn: false,
}));
check('A6 玩家看未揭示敵人卡不透過血條寬度漏出真實百分比', !enemyCardPlayer.includes('width:70%') && !enemyCardPlayer.includes('width: 70%'), enemyCardPlayer.slice(0, 300));
check('A7 玩家看未揭示敵人卡隱藏免疫異常', !enemyCardPlayer.includes('免疫異常'), '');
check('A8 玩家看敵人卡無回合／防禦／前後排控制鈕', !enemyCardPlayer.includes('結束本回合') && !enemyCardPlayer.includes('完成行動') && !enemyCardPlayer.includes('防禦中'), '');

const enemyCardGm = render(React.createElement(CombatantCard, {
  combatant: unrevealedEnemy,
  allCombatants: [unrevealedEnemy, playerPc],
  isGmView: true,
  canEdit: true,
  canControlTurn: true,
}));
check('A9 GM 看敵人卡顯示免疫異常：中毒', enemyCardGm.includes('免疫異常') && enemyCardGm.includes('中毒'), '');

const enemyCard10 = render(React.createElement(CombatantCard, {
  combatant: revealed10Enemy,
  allCombatants: [revealed10Enemy, playerPc],
  isGmView: false,
  canEdit: false,
  canControlTurn: false,
}));
check('A10 玩家看 10+ 敵人卡顯示免疫異常：中毒', enemyCard10.includes('免疫異常') && enemyCard10.includes('中毒'), '');

const drawerReadOnly = render(React.createElement(CharacterDrawer, {
  isOpen: true,
  onClose: () => {},
  combatant: playerPc,
  allCombatants: [playerPc, unrevealedEnemy],
  isGmView: false,
  canEdit: false,
  canControlTurn: false,
}));
check('A11 唯讀檢視抽屜不顯示完整角色卡分頁與回合防禦控制', !drawerReadOnly.includes('完整角色卡') && !drawerReadOnly.includes('防禦狀態') && !drawerReadOnly.includes('增加回合'), '');

// B. 規則數值與圖示無障礙
const wmChar = {
  classes: [
    { name: '武器大師', skills: [{ name: '近戰武器掌握', sl: 2 }] },
    { name: '神射手', skills: [{ name: '遠程武器掌握', sl: 3 }] },
  ],
};
check('B1 近戰武器掌握 SL 2 加 +2 命中（遠程不吃）', getWeaponMasteryAccuracyBonus(wmChar, { range: '近戰' }) === 2);
check('B2 遠程武器掌握 SL 3 加 +3 命中', getWeaponMasteryAccuracyBonus(wmChar, { range: '遠程' }) === 3);
check('B3 盾牌防禦優先讀取 defBonus / mdefBonus', (() => {
  const s = formatShieldDefDisplay({ defBonus: 2, mdefBonus: 2 });
  const e = formatShieldDefDisplay(null);
  return s.def === '+2' && s.mdef === '+2' && e.def === '+0' && e.mdef === '+0';
})());

const fuIconHtml = render(React.createElement(FUIcon, { name: 'offensive' }));
check('B4 FUIcon 帶 aria-hidden="true" 不朗讀底層英文字母', fuIconHtml.includes('aria-hidden="true"') && fuIconHtml.includes('fu-icon'), fuIconHtml);

const hudSrc = fs.readFileSync(path.resolve('src/features/character-sheet/components/CharacterPlayHUD.jsx'), 'utf8');
check('B5 CharacterPlayHUD 不再有重複內聯攻擊性咒語 o 圖示', !hudSrc.includes('<span className="fu-icon text-[#8c3235] font-bold" title="攻擊性咒語">o</span>'));

// C. 名冊與 NPC 工坊修正
const roster = [
  { id: 'mine', name: '艾爾', updatedAt: '2026-12-01T00:00:00Z' },
  { id: 'teammate', name: '阿嵐', updatedAt: '2026-12-29T00:00:00Z' },
];
check('C1 pickLastUsedCharacter 優先選自己的卡即使隊友較新', pickLastUsedCharacter(roster, { preferCharIds: ['mine'], onlyPreferred: true })?.id === 'mine');
check('C2 pickLastUsedCharacter onlyPreferred 無自己卡時回傳 null', pickLastUsedCharacter(roster, { preferCharIds: ['nobody'], onlyPreferred: true }) === null);

const mergedAff = mergeAffinitiesOnSpeciesChange({ 火: 'vul', 土: 'vul', 毒: 'res', 冰: 'res' }, 'sp_construct', { selectedBenefits: [] });
check('C3 切換物種保留不衝突的手動相性並清除被物種覆蓋的屬性', mergedAff['火'] === 'vul' && mergedAff['冰'] === 'res' && mergedAff['土'] === 'normal' && mergedAff['毒'] === 'normal', JSON.stringify(mergedAff));

const leakedKeys = ['_displayType', '_displayTrigger', '_displayStatus', 'bind_daze', 'bind_shaken', 'bind_slow', 'bind_weak', 'attack_type'];
check('C4 NPC 模板內部鍵全部翻成中文', leakedKeys.every((k) => {
  const label = getChineseKeyLabel(k);
  return label && label !== k && /[\u4e00-\u9fff]/.test(label);
}), leakedKeys.map((k) => `${k}=${getChineseKeyLabel(k)}`).join(', '));

const rolesSrc = fs.readFileSync(path.resolve('src/features/npc-workshop/data/roles.js'), 'utf8');
check('C5 roles.js 不含未渲染的 *(...)* Markdown 殘留', !rolesSrc.includes('*(') && !rolesSrc.includes(')*'));

const modalHtml = render(React.createElement(JRPGModal, { isOpen: true, onClose: () => {}, title: '新增羈絆' }, React.createElement('div', null, '內容')));
check('C6 JRPGModal 含 role="dialog"、aria-modal="true" 與實心底色', modalHtml.includes('role="dialog"') && modalHtml.includes('aria-modal="true"') && modalHtml.includes('bg-[#fffdf9]'), modalHtml.slice(0, 300));

// D. Round 3 修正護欄
const readOnlyMore = buildMoreItems({ onEdit: null, onPreview: () => {} });
check('D1 buildMoreItems 於 onEdit 為 null 時不含「編輯」項目', !readOnlyMore.some((i) => i.key === 'edit' || i.label === '編輯') && readOnlyMore.some((i) => i.key === 'preview'));

const cardBondsHtml = render(React.createElement(CharacterCard, {
  character: {
    id: 'c_bond',
    name: '阿嵐・蒼雷',
    attributes: { dex: 8, ins: 8, mig: 8, wlp: 8 },
    classes: [{ className: '元素師', skills: [] }],
    bonds: [{ id: 'b1', target: '新手小明', feelings: ['admiration', 'loyalty'] }],
  },
}));
check('D2 CharacterCard 將羈絆情感鍵翻為中文', cardBondsHtml.includes('欽佩') && cardBondsHtml.includes('忠誠') && !cardBondsHtml.includes('admiration') && !cardBondsHtml.includes('loyalty'));

const readOnlyHudHtml = render(React.createElement(CharacterPlayHUD, {
  character: {
    id: 'c_ro',
    name: '艾爾',
    attributes: { dex: 6, ins: 8, mig: 8, wlp: 8 },
    classes: [{ className: '詠唱者', skills: [] }],
    statusAfflictions: { slow: true },
    bonds: [],
    clocks: [],
    exp: 0,
  },
  onChange: () => {},
  onBackToRoster: () => {},
  onOpenEditor: () => {},
  readOnly: true,
}));
check('D3 CharacterPlayHUD readOnly 隱藏修改按鈕並停用異常狀態按鈕', !readOnlyHudHtml.includes('data-testid="session-strip"') && !readOnlyHudHtml.includes('全滿') && !readOnlyHudHtml.includes('✦ 聚會結算') && !readOnlyHudHtml.includes('點擊前往編輯上傳') && /data-testid="affliction-slow"[^>]*disabled=""|disabled=""[^>]*data-testid="affliction-slow"/.test(readOnlyHudHtml));
check('D4 CharacterPlayHUD 於基礎 d6 且緩慢啟用時顯示「已達最低 d6」', readOnlyHudHtml.includes('已達最低 d6'));

const npcSrc = fs.readFileSync(path.resolve('src/features/npc-workshop/NPCWorkshop.jsx'), 'utf8');
check('D5 NPCWorkshop handleRoleChange 使用 seedDefaultSkillSelections', npcSrc.includes('newRoleSkills = ROLES_DATA[newRole].defaultSkills.map(seedDefaultSkillSelections);'));

console.log(`\nplaytestRound1Fixes: ${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
