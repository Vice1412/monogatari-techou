/**
 * 戰鬥輪次第 2 階段：畫面接線護欄（用字經 GM 2026-12-08 確認）。
 *
 *  A. 紀錄與結算提示文字（combatLogText）：相性四種、優勢點後綴、紀錄行、複製全文。
 *  B. 遭遇組（encounterOps）：名冊 NPC 只記 id、快速單位存快照並還原戰鬥中狀態、去掉 A/B 後綴、
 *     沒有敵方不建立、展開時名冊已刪的成員跳過、快照拿到新的 instanceId。
 *  C. 終結點延續（核心 p.101）：衝突結束寫回剩餘點數（同一反派取最少）、非反派與非名冊不寫；
 *     上場時等級相同照存下的數字、等級不同或從未存過則滿格、超出上限夾回。
 *  D. 快速單位存入名冊：HP／MP／先攻／防禦／魔防經「數值覆寫」原樣保存，重新匯出數字不變。
 *  E. SSR：復原按鈕（沒得復原時變灰＋提示）、戰鬥紀錄空狀態與條目、
 *     力竭裁定區塊只在兩條規則都開時出現、受到傷害區塊與當場二選一、遭遇組分頁、快速單位按鈕。
 *  F. 接線：CombatTracker 真的把結算、復原、編號、終結點寫回接上；全站備份含遭遇組。
 *
 * 執行：npm run test:combatphase2ui
 */
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createNewNPC, migrateNpcState, exportNpcToCombatant, calculateNpcStats } from '../src/features/npc-workshop/utils/npcEngine.js';
import { normalizeCombatState } from '../src/features/combat-tracker/utils/combatEngine.js';
import { formatDamageResult, formatCombatLogEntry, formatCombatLogText } from '../src/features/combat-tracker/utils/combatLogText.js';
import {
  createEncounterGroup,
  expandEncounterGroup,
  carryOverVillainUltima,
  resolveStoredUltima,
  quickCombatantToNpc,
} from '../src/features/combat-tracker/utils/encounterOps.js';
import CombatTracker from '../src/features/combat-tracker/CombatTracker.jsx';
import CombatLogPanel from '../src/features/combat-tracker/components/CombatLogPanel.jsx';
import DamagePanel from '../src/features/combat-tracker/components/DamagePanel.jsx';
import AddCombatantModal from '../src/features/combat-tracker/components/AddCombatantModal.jsx';

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; } else { fail += 1; console.error(`  ✗ ${name}`); }
}
const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
const html = (el) => renderToStaticMarkup(el);

const makeNpc = (id, name, patch = {}) => migrateNpcState({ ...createNewNPC(), id, name, ...patch });
const makeFoe = (npc, inst) => ({ ...exportNpcToCombatant(npc), instanceId: inst });

// ── A. 文字 ──────────────────────────────────────────────
{
  const base = { kind: 'damage', hpBefore: 40, hpAfter: 20, superiorityTo: null };
  check('A1 弱點', formatDamageResult({ ...base, affinity: 'vul' }) === '弱點！失去 20 HP');
  check('A2 抗性', formatDamageResult({ ...base, affinity: 'res' }) === '抗性：失去 20 HP');
  check('A3 免疫', formatDamageResult({ ...base, affinity: 'imm', hpAfter: 40 }) === '免疫：未受傷害');
  check('A4 吸收', formatDamageResult({ ...base, affinity: 'abs', hpAfter: 50 }) === '吸收：回復 10 HP');
  check('A5 無相性', formatDamageResult({ ...base, affinity: 'normal' }) === '失去 20 HP');
  check('A6 優勢點後綴', formatDamageResult({ ...base, affinity: 'vul', superiorityTo: 'players' }) === '弱點！失去 20 HP　優勢點 +1（玩家方）');
  check('A7 needsRuling 不產生提示', formatDamageResult({ kind: 'needsRuling' }) === '');
  const dmg = { kind: 'damage', round: 2, name: '哥布林 A', amount: 10, damageType: '火', affinity: 'vul', hpBefore: 40, hpAfter: 20 };
  const heal = { kind: 'heal', round: 3, name: '艾莉絲', amount: 15, resource: 'mp', before: 5, after: 20 };
  check('A8 傷害紀錄行', formatCombatLogEntry(dmg) === '第 2 輪　哥布林 A 受到 10 點火傷害（弱點）　40 ➔ 20');
  check('A9 治療紀錄行', formatCombatLogEntry(heal) === '第 3 輪　艾莉絲 回復 15 MP　5 ➔ 20');
  check('A10 複製全文依時間順序一行一筆', formatCombatLogText([dmg, heal]) === `${formatCombatLogEntry(dmg)}\n${formatCombatLogEntry(heal)}`);
  check('A11 壞輸入不炸', formatCombatLogText(null) === '' && formatCombatLogEntry(null) === '');
}

// ── B. 遭遇組 ────────────────────────────────────────────
const gob = makeNpc('npc_gob', '哥布林');
const boss = makeNpc('npc_boss', '魔導巨像', { rank: '冠位', championMultiplier: 2, villainTier: 'minor' });
const quick = {
  ...makeFoe(gob, 'inst_q'),
  sourceType: 'quick', sourceId: 'quick_1', name: '支援小兵 B',
  hp: { current: 3, max: 40, crisisThreshold: 20 }, mp: { current: 0, max: 20 },
  hasActed: true, turnsRemaining: 0, isStaggered: true, isGuarding: true,
  skills: [{ id: 's1', name: '咬', isRevealed: true }],
};
{
  const hero = { instanceId: 'inst_h', sourceType: 'character', sourceId: 'c1', faction: '玩家隊伍', name: '艾莉絲' };
  const field = [hero, { ...makeFoe(gob, 'inst_g1'), name: '哥布林 A' }, { ...makeFoe(gob, 'inst_g2'), name: '哥布林 B' }, quick];
  const g = createEncounterGroup('  森林伏擊  ', field);
  check('B1 只收敵方（3 名）', g && g.members.length === 3);
  check('B2 名冊 NPC 只記 id', g.members[0].kind === 'npc' && g.members[0].npcId === 'npc_gob' && !('combatant' in g.members[0]));
  check('B3 名字去掉 A/B 後綴', g.members[0].name === '哥布林' && g.members[2].name === '支援小兵');
  check('B4 名稱去頭尾空白', g.name === '森林伏擊');
  const snap = g.members[2].combatant;
  check('B5 快照還原戰鬥中狀態',
    snap.hp.current === 40 && snap.mp.current === 20 && snap.hasActed === false && snap.turnsRemaining === snap.turnsMax
    && snap.isStaggered === false && snap.isGuarding === false && snap.skills[0].isRevealed === false && !('instanceId' in snap));
  check('B6 沒填名稱時用成員名', createEncounterGroup('', field).name === '哥布林、哥布林、支援小兵');
  check('B7 沒有敵方不建立', createEncounterGroup('x', [hero]) === null);

  const { combatants, missing } = expandEncounterGroup(g, [gob], exportNpcToCombatant);
  check('B8 展開：名冊 NPC 重新匯出＋快照', combatants.length === 3 && combatants[0].sourceId === 'npc_gob' && combatants[2].sourceType === 'quick');
  check('B9 快照拿到新的 instanceId', typeof combatants[2].instanceId === 'string' && combatants[2].instanceId !== 'inst_q');
  const gone = expandEncounterGroup(g, [], exportNpcToCombatant);
  check('B10 名冊已刪的成員跳過並回報', gone.combatants.length === 1 && gone.missing.join() === '哥布林,哥布林');
  check('B11 missing 預設為空', missing.length === 0);
}

// ── C. 終結點延續 ────────────────────────────────────────
{
  const full = makeFoe(boss, 'inst_b1');
  const maxUp = full.ultimaPoints.max;
  check('C0 冠位反派有終結點', maxUp > 0 && full.ultimaPoints.current === maxUp);
  const spent = { ...full, ultimaPoints: { current: maxUp - 2, max: maxUp } };
  const spentMore = { ...makeFoe(boss, 'inst_b2'), ultimaPoints: { current: maxUp - 3, max: maxUp } };
  const { library, names } = carryOverVillainUltima([gob, boss], [makeFoe(gob, 'inst_g'), spentMore, spent]);
  const saved = library.find((n) => n.id === 'npc_boss');
  check('C1 寫回剩餘點數（同一反派取最少）', saved.ultimaRemaining === maxUp - 3 && saved.ultimaTier === 'minor');
  check('C2 非反派不寫', !('ultimaRemaining' in library.find((n) => n.id === 'npc_gob')));
  check('C3 回報名字', names.join() === '魔導巨像');
  check('C4 沒有反派時名冊原樣', carryOverVillainUltima([gob], [makeFoe(gob, 'x')]).names.length === 0);
  check('C5 快速單位反派不寫（沒有名冊卡）',
    carryOverVillainUltima([boss], [{ ...spent, sourceType: 'quick', sourceId: 'npc_boss' }]).names.length === 0);

  check('C6 下次上場照存下的數字', makeFoe(saved, 'again').ultimaPoints.current === maxUp - 3);
  check('C7 反派等級改過就滿格', resolveStoredUltima({ ultimaRemaining: 1, ultimaTier: 'minor' }, 'major', 10) === 10);
  check('C8 從未存過就滿格', resolveStoredUltima({}, 'minor', 5) === 5);
  check('C9 超出上限夾回、負數夾 0',
    resolveStoredUltima({ ultimaRemaining: 99, ultimaTier: 'minor' }, 'minor', 5) === 5
    && resolveStoredUltima({ ultimaRemaining: -2, ultimaTier: 'minor' }, 'minor', 5) === 0);
  check('C10 存 0 點就是 0 點（不是滿格）', resolveStoredUltima({ ultimaRemaining: 0, ultimaTier: 'minor' }, 'minor', 5) === 0);
}

// ── D. 快速單位存入名冊 ──────────────────────────────────
{
  const q = { ...quick, defense: 11, magicDefense: 9, initiative: 6, level: 12, rank: '精英', affinities: { 火: 'vul' } };
  const npc = migrateNpcState(quickCombatantToNpc(q));
  const stats = calculateNpcStats(npc);
  check('D1 名字去後綴、等級與階級保留', npc.name === '支援小兵' && npc.level === 12 && npc.rank === '精英');
  check('D2 數值覆寫原樣保存', stats.HP === 40 && stats.MP === 20 && stats.Init === 6 && stats.Def === 11 && stats.MDef === 9);
  check('D3 相性保留', npc.affinities['火'] === 'vul');
  check('D4 有新的 NPC id', typeof npc.id === 'string' && npc.id.startsWith('npc_'));
  const back = exportNpcToCombatant(npc);
  check('D5 重新上場 HP 上限不變', back.hp.max === 40 && back.defense === 11);
}

// ── E. SSR ──────────────────────────────────────────────
{
  const g1 = makeFoe(gob, 'inst_g1');
  const both = normalizeCombatState({ combatants: [g1], battleRules: { pressureAndStagger: true, superiority: true } });
  const one = normalizeCombatState({ combatants: [g1], battleRules: { pressureAndStagger: true, superiority: false } });

  const h1 = html(React.createElement(CombatTracker, { initialState: both, initialRulesOpen: true }));
  check('E1 復原按鈕存在且一開始變灰', /data-testid="btn-undo-combat"[^>]*disabled=""/.test(h1) || /disabled=""[^>]*data-testid="btn-undo-combat"/.test(h1));
  check('E2 沒得復原時的提示', h1.includes('title="沒有可以復原的動作"') && h1.includes('復原'));
  check('E2b 低頻操作已收進「更多」選單（重置戰場不平鋪）', h1.includes('data-testid="combat-more-menu-toggle"') && !h1.includes('title="重置戰場"'));
  check('E3 兩條規則都開：顯示力竭弱點裁定', h1.includes('data-testid="rule-stagger-ruling"') && h1.includes('力竭目標的弱點傷害')
    && h1.includes('照常兩倍傷害') && h1.includes('不加倍，改由攻擊方獲得優勢點')
    && h1.includes('承壓與力竭、優勢點兩條都開啟時才需要選。建議開團前和玩家講好。'));
  const h2 = html(React.createElement(CombatTracker, { initialState: one, initialRulesOpen: true }));
  check('E4 只開一條：不顯示裁定', !h2.includes('data-testid="rule-stagger-ruling"'));
  const chosen = normalizeCombatState({ ...both, battleRules: { ...both.battleRules, staggerVulnerability: 'superiority' } });
  const h3 = html(React.createElement(CombatTracker, { initialState: chosen, initialRulesOpen: true }));
  check('E5 已選的裁定標成按下', /data-testid="rule-stagger-ruling-superiority"[^>]*aria-pressed="true"/.test(h3));
  check('E6 戰鬥紀錄面板掛在戰場上', h1.includes('data-testid="combat-log-panel"') && h1.includes('戰鬥紀錄'));

  const hd = html(React.createElement(CombatTracker, { initialState: both, initialDrawerId: 'inst_g1', initialDrawerTab: 'tactical' }));
  check('E7 戰術側欄有受到傷害區塊', hd.includes('data-testid="drawer-damage-panel"') && hd.includes('受到傷害') && hd.includes('無視抗性') && hd.includes('套用傷害'));

  const ruling = html(React.createElement(DamagePanel, { combatantId: 'x', initialPending: { amount: 10, damageType: '火' } }));
  check('E8 當場二選一', ruling.includes('這個目標正在力竭，弱點傷害要怎麼算？')
    && ruling.includes('data-testid="drawer-stagger-ruling-double"') && ruling.includes('data-testid="drawer-stagger-ruling-superiority"'));

  const emptyLog = html(React.createElement(CombatLogPanel, { log: [] }));
  check('E9 紀錄空狀態', emptyLog.includes('還沒有紀錄。') && emptyLog.includes('套用傷害或治療後會記在這裡。') && !emptyLog.includes('複製成文字'));
  const fullLog = html(React.createElement(CombatLogPanel, { log: [
    { kind: 'damage', round: 1, name: '甲', amount: 5, damageType: '物理', affinity: 'normal', hpBefore: 10, hpAfter: 5 },
    { kind: 'heal', round: 2, name: '乙', amount: 3, resource: 'hp', before: 1, after: 4 },
  ] }));
  check('E10 紀錄最新在上、有複製鈕', fullLog.indexOf('乙 回復') < fullLog.indexOf('甲 受到') && fullLog.includes('複製成文字'));
  check('E10b 沒接清空時不顯示清空鈕', !fullLog.includes('data-testid="combat-log-clear"'));
  const clearLog = html(React.createElement(CombatLogPanel, { onClear: () => {}, log: [
    { kind: 'heal', round: 1, name: '乙', amount: 3, resource: 'hp', before: 1, after: 4 },
  ] }));
  check('E10c 有紀錄時顯示「清空紀錄」', clearLog.includes('data-testid="combat-log-clear"') && clearLog.includes('清空紀錄'));
  check('E10d 沒有紀錄時不顯示清空鈕', !html(React.createElement(CombatLogPanel, { onClear: () => {}, log: [] })).includes('combat-log-clear'));

  const modalEmpty = html(React.createElement(AddCombatantModal, {
    isOpen: true, onClose: () => {}, initialTab: 'encounter', existingCombatants: [],
    encounterGroups: [], onDeployEncounterGroup: () => {}, onSaveEncounterGroup: () => {},
  }));
  check('E11 遭遇組分頁與空狀態', modalEmpty.includes('data-testid="add-tab-encounter"')
    && modalEmpty.includes('還沒有遭遇組。') && modalEmpty.includes('先把敵人加上場，再按『把目前敵方存成遭遇組』。')
    && modalEmpty.includes('placeholder="例：森林伏擊・哥布林三隻"'));
  check('E12 場上沒敵人時存檔鈕變灰', /disabled=""[^>]*data-testid="encounter-save"|data-testid="encounter-save"[^>]*disabled=""/.test(modalEmpty));
  const group = createEncounterGroup('森林伏擊', [g1]);
  const modalList = html(React.createElement(AddCombatantModal, {
    isOpen: true, onClose: () => {}, initialTab: 'encounter', existingCombatants: [g1],
    encounterGroups: [group], onDeployEncounterGroup: () => {}, onSaveEncounterGroup: () => {},
  }));
  check('E13 遭遇組條目與兩顆按鈕', modalList.includes('森林伏擊') && modalList.includes('整組上場') && modalList.includes('刪除遭遇組'));

  const qState = normalizeCombatState({ combatants: [quick] });
  const hq = html(React.createElement(CombatTracker, { initialState: qState, initialDrawerId: 'inst_q', initialDrawerTab: 'tactical' }));
  check('E14 快速單位有「存入 NPC 名冊」', hq.includes('data-testid="drawer-save-quick-npc"') && hq.includes('存入 NPC 名冊'));
  check('E15 名冊 NPC 沒有這顆鈕', !hd.includes('data-testid="drawer-save-quick-npc"'));
}

// ── F. 接線 ─────────────────────────────────────────────
{
  const src = read('src/features/combat-tracker/CombatTracker.jsx');
  check('F1 側欄接上傷害、裁定、治療、快速單位存檔',
    /onApplyDamage=\{isGmView \? handleApplyDamage/.test(src) && src.includes('onResolveStaggerRuling={handleResolveStaggerRuling}')
    && src.includes('onHeal={handleHeal}') && src.includes('onSaveQuickToLibrary={handleSaveQuickToLibrary}'));
  check('F2 結算寫入紀錄', /appendCombatLog\(res\.state, res\.outcome\)/.test(src));
  check('F3 每次改動前存復原快照', /pushUndoSnapshot\(stack, prev\)/.test(src) && /onClick=\{handleUndo\}/.test(src));
  check('F4 加入參戰者時重新編號', /relabelDuplicateCombatants\(\[\.\.\.prev\.combatants/.test(src));
  check('F5 結束衝突寫回終結點', /carryOverVillainUltima\(lib, combatants\)/.test(src) && src.includes('剩餘的終結點存回 NPC 名冊'));
  check('F6 遭遇組接上彈窗', src.includes('onDeployEncounterGroup={handleDeployEncounterGroup}'));
  check('F6b 清空紀錄接上（僅 GM 可清）、且走 commit（可復原）', src.includes('onClear={isGmView ? handleClearLog : null}') && /const handleClearLog = \(\) => \{\s*commitCombatState\(\(prev\) => \(\{ \.\.\.prev, log: \[\] \}\)\);/.test(src));
  const panelSrc = read('src/features/combat-tracker/components/CombatLogPanel.jsx');
  check('F6c 清空前先確認', panelSrc.includes("if (window.confirm('要清空全部戰鬥紀錄嗎？')) onClear();"));
  const engine = read('src/features/npc-workshop/utils/npcEngine.js');
  check('F7 匯出 NPC 用存下的終結點', /current: resolveStoredUltima\(npc, villainTier, maxUltima\)/.test(engine));
  const app = read('src/App.jsx');
  // 2026-12-09：備份內容組裝搬到 `src/utils/backupFiles.js`（存檔選單共用）；還原仍在 App。守的不變式不變。
  const backupSrc = read('src/utils/backupFiles.js');
  check('F8 全站備份與還原含遭遇組', /encounterGroups: read\(STORAGE_KEYS\.encounterGroups/.test(backupSrc) && /writeJSON\(STORAGE_KEYS\.encounterGroups/.test(app));
}

console.log(`combatPhase2Ui: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
