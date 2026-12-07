/**
 * 衝突【戰鬥輪次】第 1 階段護欄測試。
 *
 * 執行：`npm run test:combat1`（已掛入 `npm test` 全鏈）
 *
 * 守護範圍：
 * A. 先攻（標準 vs 公測先攻變體）與陣營智慧交替、精英／冠位複數行動燈、團隊合作支援、突襲開戰。
 * B. 六大狀態異常單一來源同源性、舊版錯寫字詞歸零、物種異常免疫防呆、動態四維與 DEF/M.DEF 連動。
 * C. 三大可疊加選用規則（承壓與力竭、前後排防線崩潰與後排禁掩護、優勢點雙向抵銷與回合上限）與 NPC 工坊施壓點。
 * D. 反派終結點（重整態勢／撤離／反派升級發放全隊物語點）、結束衝突保留異常清理場景狀態、研究檢定迷霧投影與 SSR 對照組。
 */

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  PRESSURE_WEAPON_CATEGORIES,
  createNewNPC,
  migrateNpcState,
  togglePressurePoint,
  recommendedPressureCount,
  exportNpcToCombatant,
} from '../src/features/npc-workshop/utils/npcEngine.js';
import {
  createNewCharacter,
  exportCharacterToCombatant,
  syncCharacterToActiveCombat,
} from '../src/features/character-sheet/utils/characterEngine.js';
import { buildAfflictionRows } from '../src/features/character-sheet/utils/afflictionDisplay.js';
import {
  normalizeCombatState,
  getDefaultMaxTurns,
  getPressureClockMax,
  getHighestEnemyInitiative,
  resolveVariantInitiativeSide,
  completeCombatantTurn,
  restoreCombatantTurn,
  startSurpriseRound,
  advanceNextRound,
  toggleBattleRule,
  setCombatantRow,
  gainSuperiorityPoint,
  spendSuperiorityPoint,
  setPressureClockFilled,
  toggleCombatantStatus,
  setCombatantGuard,
  spendVillainUltima,
  escalateVillain,
  setCombatantDefeatedState,
  clearConflictSceneStates,
  setEnemyRevealTier,
  toggleRevealAffinity,
  projectCombatantForViewer,
  computeEffectiveCombatantStats,
} from '../src/features/combat-tracker/utils/combatEngine.js';
import CombatTracker from '../src/features/combat-tracker/CombatTracker.jsx';

const results = [];
const eq = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  results.push({
    name,
    ok,
    detail: ok ? '' : `期望 ${JSON.stringify(expected)}／實得 ${JSON.stringify(actual)}`,
  });
};

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* ────────────────────────────────────────────────────────────────
   輔助建構子
   ──────────────────────────────────────────────────────────────── */
const makeHero = (id, name, extra = {}) => {
  const ch = {
    ...createNewCharacter({ name }),
    id,
    classes: [{ className: '守護者', level: 3, skills: [{ name: '保護', sl: 1 }] }, { className: '元素師', level: 2, skills: [] }],
    ...extra,
  };
  const comb = exportCharacterToCombatant(ch);
  return { ...comb, instanceId: `inst_${id}` };
};

const makeFoe = (id, name, patch = {}) => {
  const npc = migrateNpcState({
    ...createNewNPC(),
    id,
    name,
    ...patch,
  });
  const comb = exportNpcToCombatant(npc);
  return { ...comb, instanceId: `inst_${id}` };
};

/* ────────────────────────────────────────────────────────────────
   A. 先攻、複數回合與陣營智慧交替
   ──────────────────────────────────────────────────────────────── */
{
  const h1 = makeHero('h1', '艾莉絲');
  const h2 = makeHero('h2', '雷歐');
  const soldier = makeFoe('e_sol', '帝國步兵', { rank: '士兵' });
  const elite = makeFoe('e_eli', '重裝精英', { rank: '精英' });
  const champ3 = makeFoe('e_ch3', '魔導巨像', { rank: '冠位', championMultiplier: 3, villainTier: 'minor' });

  eq('A1 士兵預設 1 動、精英 2 動、冠位 3 為 3 動',
    [getDefaultMaxTurns(soldier), getDefaultMaxTurns(elite), getDefaultMaxTurns(champ3)],
    [1, 2, 3]);

  eq('A2 場上敵方最高先攻正確取未倒下敵方最大值',
    getHighestEnemyInitiative([h1, { ...soldier, initiative: 7 }, { ...champ3, initiative: 12 }]),
    12);

  eq('A3 公測先攻變體：無反派時玩家方先攻',
    resolveVariantInitiativeSide([h1, soldier, elite]),
    'players');

  eq('A4 公測先攻變體：場上有具終結點之反派時敵方先攻',
    resolveVariantInitiativeSide([h1, champ3]),
    'enemies');

  eq('A5 公測先攻變體：反派終結點耗盡歸零時不再視為反派，回歸玩家方先攻',
    resolveVariantInitiativeSide([h1, { ...champ3, ultimaPoints: { current: 0, max: 5 } }]),
    'players');

  // 智慧交替流程：2 玩家（各 1 動）vs 1 冠位 3（3 動），玩家先攻
  let st = normalizeCombatState({
    round: 1,
    initiativeSide: 'players',
    activeSide: 'players',
    combatants: [h1, h2, champ3],
  });
  st = completeCombatantTurn(st, h1.instanceId);
  eq('A6 玩家 1 行動完 ➔ 自動切往敵方行動', st.activeSide, 'enemies');

  st = completeCombatantTurn(st, champ3.instanceId);
  eq('A7 冠位動第 1 次（剩 2 次），因玩家尚有 1 人未動 ➔ 切回玩家方交替',
    [st.activeSide, st.combatants.find((c) => c.instanceId === champ3.instanceId).turnsRemaining],
    ['players', 2]);

  st = completeCombatantTurn(st, h2.instanceId);
  eq('A8 玩家全員動完 ➔ 切往敵方', st.activeSide, 'enemies');

  st = completeCombatantTurn(st, champ3.instanceId);
  eq('A9 冠位動第 2 次（剩 1 次），因玩家已無剩餘行動 ➔ 維持敵方連續完成剩餘回合',
    [st.activeSide, st.combatants.find((c) => c.instanceId === champ3.instanceId).turnsRemaining],
    ['enemies', 1]);

  st = restoreCombatantTurn(st, h2.instanceId);
  eq('A10 點回空心行動燈可反悔還原 1 次行動',
    st.combatants.find((c) => c.instanceId === h2.instanceId).turnsRemaining,
    1);

  // 團隊合作支援自動解除防禦與掩護（Core p.77）
  let stGuard = setCombatantGuard(st, h2.instanceId, { isGuarding: true, coveringId: h1.instanceId }).state;
  eq('A11 角色已開啟防禦並掩護隊友',
    [
      stGuard.combatants.find((c) => c.instanceId === h2.instanceId).isGuarding,
      stGuard.combatants.find((c) => c.instanceId === h2.instanceId).coveringId,
    ],
    [true, h1.instanceId]);
  stGuard = completeCombatantTurn(stGuard, h2.instanceId, { isSupport: true });
  eq('A12 執行「支援隊友」消耗本輪回合時，立即結束自身防禦與掩護',
    [
      stGuard.combatants.find((c) => c.instanceId === h2.instanceId).turnsRemaining,
      stGuard.combatants.find((c) => c.instanceId === h2.instanceId).isGuarding,
      stGuard.combatants.find((c) => c.instanceId === h2.instanceId).coveringId,
    ],
    [0, false, null]);

  // 突襲開戰
  const stSurprise = startSurpriseRound(st, 'players');
  eq('A13 突襲開戰首輪僅突襲方擁有行動燈，被突襲方本輪行動燈為 0',
    [
      stSurprise.isSurpriseRound,
      stSurprise.combatants.find((c) => c.instanceId === h1.instanceId).turnsRemaining,
      stSurprise.combatants.find((c) => c.instanceId === champ3.instanceId).turnsRemaining,
    ],
    [true, 1, 0]);
}

/* ────────────────────────────────────────────────────────────────
   B. 六大狀態異常同源性、異常免疫防呆與動態防禦重算
   ──────────────────────────────────────────────────────────────── */
{
  const combatFiles = [
    'src/features/combat-tracker/CombatTracker.jsx',
    'src/features/combat-tracker/components/CombatantCard.jsx',
    'src/features/combat-tracker/components/CharacterDrawer.jsx',
    'src/features/combat-tracker/components/AddCombatantModal.jsx',
  ];
  const allCombatCode = combatFiles.map((f) => stripComments(read(f))).join('\n');

  eq('B1 戰鬥模組已徹底清除舊版錯誤名稱「遲緩」與假規則「回合結束受到5毒傷」「限普攻」',
    /遲緩|回合結束受到5毒傷|限普攻/.test(allCombatCode),
    false);
  eq('B2 戰鬥模組已徹底清除中英夾雜「ROUND」「Scene Clocks」與舊稱「英雄方／英雄陣營／英雄待動」',
    /\bROUND\b|Scene Clocks|英雄方|英雄陣營|英雄待動/.test(allCombatCode),
    false);

  // 物種異常免疫防呆：植物預設免疫眩暈、動搖、憤怒
  const plantFoe = makeFoe('e_plant', '食人花', { selectedSpeciesId: 'sp_plant' });
  const baseSt = normalizeCombatState({ combatants: [plantFoe] });
  const resBlocked = toggleCombatantStatus(baseSt, plantFoe.instanceId, 'enraged');
  eq('B3 對免疫憤怒的植物施加憤怒時被防呆攔截，狀態維持 false',
    [resBlocked.blockedByImmunity, resBlocked.state.combatants[0].statusEffects.enraged],
    [true, false]);

  const resAllowed = toggleCombatantStatus(baseSt, plantFoe.instanceId, 'slow');
  eq('B4 對植物施加未免疫的緩慢時正常生效',
    [resAllowed.blockedByImmunity, resAllowed.state.combatants[0].statusEffects.slow],
    [false, true]);

  // 動態四維與 DEF / M.DEF 重算（Core p.94–95）
  const baseEff = computeEffectiveCombatantStats(plantFoe);
  const debuffedFoe = {
    ...plantFoe,
    baseAttributes: { dex: 10, ins: 8, mig: 8, wlp: 8 },
    defense: 11,
    magicDefense: 9,
    statusEffects: { slow: true, enraged: true, dazed: true, weak: false, shaken: false, poisoned: false },
  };
  const debuffedEff = computeEffectiveCombatantStats(debuffedFoe);
  eq('B5 緩慢＋憤怒使 DEX d10 連降兩階至 d6，DEF 同步由 11 降至 7；眩暈＋憤怒使 INS d8 夾底 d6，M.DEF 由 9 降至 7',
    [debuffedEff.attributes.dex, debuffedEff.defense, debuffedEff.attributes.ins, debuffedEff.magicDefense, typeof baseEff.defense],
    [6, 7, 6, 7, 'number']);
}

/* ────────────────────────────────────────────────────────────────
   C. 三大選用規則與 NPC 工坊施壓點
   ──────────────────────────────────────────────────────────────── */
{
  eq('C1 施壓點十種武器類別與核心定制武器完全同源（使用「鬥毆」而非「格鬥」）',
    PRESSURE_WEAPON_CATEGORIES,
    ['奧術', '弓', '鬥毆', '匕首', '火器', '連枷', '重型', '矛', '劍', '投擲']);

  eq('C2 精英建議 2 項施壓點、冠位建議 4 項、士兵 0 項',
    [recommendedPressureCount('士兵'), recommendedPressureCount('精英'), recommendedPressureCount('冠位')],
    [0, 2, 4]);

  let pts = togglePressurePoint([], '鬥毆');
  pts = togglePressurePoint(pts, '火器');
  pts = togglePressurePoint(pts, '不存在的類別');
  eq('C3 togglePressurePoint 僅接受合法武器類別並支援開關切換',
    [pts, togglePressurePoint(pts, '鬥毆')],
    [['鬥毆', '火器'], ['火器']]);

  const soldier = makeFoe('s1', '小兵', { rank: '士兵' });
  const elite = makeFoe('el1', '精英騎士', { rank: '精英', pressurePoints: ['矛', '重型'] });
  const champ3 = makeFoe('ch1', '冠位機兵', {
    rank: '冠位',
    championMultiplier: 3,
    pressurePoints: ['鬥毆', '火器', '重型', '矛'],
    affinities: { 物理: 'res', 火: 'normal', 冰: 'imm', 電: 'abs' },
  });

  eq('C4 承壓命刻格數：士兵 0、精英 4、冠位 3 為 8（2 + 2×3）',
    [getPressureClockMax(soldier), getPressureClockMax(elite), getPressureClockMax(champ3)],
    [0, 4, 8]);

  // 承壓未滿時跨輪保留；填滿力竭時清行動、破防、墜地、抗性轉弱點；輪末清空恢復！
  let st = normalizeCombatState({
    round: 1,
    battleRules: { pressureAndStagger: true, combatRows: true, superiority: true, initiativeVariant: false },
    combatants: [
      makeHero('p1', '勇者A'),
      makeHero('p2', '勇者B'),
      makeHero('p3', '勇者C'),
      { ...champ3, isGuarding: true, isFlying: true },
    ],
  });

  const partial = setPressureClockFilled(st, champ3.instanceId, 5);
  eq('C5 承壓命刻未填滿（5/8）時不觸發力竭',
    [partial.triggeredStagger, partial.state.combatants[3].isStaggered],
    [false, false]);

  const nextR2 = advanceNextRound(partial.state);
  eq('C6 推進至下一輪時，未力竭敵人的承壓命刻保留原格數（5/8 不歸零）',
    nextR2.combatants[3].pressureClock.filled,
    5);

  const fullStagger = setPressureClockFilled(nextR2, champ3.instanceId, 8);
  const staggeredBoss = fullStagger.state.combatants[3];
  const staggeredProj = projectCombatantForViewer(staggeredBoss, {
    isGmView: true,
    battleRules: fullStagger.state.battleRules,
  });
  eq('C7 承壓命刻填滿（8/8）瞬間觸發力竭：清空剩餘行動燈、破除防禦、強制墜地',
    [
      fullStagger.triggeredStagger,
      staggeredBoss.isStaggered,
      staggeredBoss.turnsRemaining,
      staggeredBoss.isGuarding,
      staggeredBoss.isFlying,
    ],
    [true, true, 0, false, false]);

  eq('C8 力竭期間有效相性：一般（火）與抗性（物理）全轉弱點，免疫（冰）與吸收（電）保持不變',
    [
      staggeredProj.effectiveAffinities['物理'],
      staggeredProj.effectiveAffinities['火'],
      staggeredProj.effectiveAffinities['冰'],
      staggeredProj.effectiveAffinities['電'],
    ],
    ['vul', 'vul', 'imm', 'abs']);

  const nextR3 = advanceNextRound(fullStagger.state);
  const recoveredBoss = nextR3.combatants[3];
  eq('C9 力竭敵人在輪末推進至下一輪後：承壓命刻歸零、脫離力竭並回充完整 3 顆行動燈（重置後可再次行動）',
    [recoveredBoss.isStaggered, recoveredBoss.pressureClock.filled, recoveredBoss.turnsRemaining],
    [false, 0, 3]);
  const actedAgain = completeCombatantTurn(nextR3, champ3.instanceId);
  eq('C9b 重置回充後實際執行行動成功扣減為 2 顆燈',
    actedAgain.combatants[3].turnsRemaining,
    2);

  // 前後排與防線崩潰
  const rowOk = setCombatantRow(st, 'inst_p3', 'back');
  eq('C10 3 名玩家中 1 人退後排（前 2 後 1，後 < 前）：合法保留後排',
    [rowOk.rowCollapsed, rowOk.state.combatants[2].row],
    [false, 'back']);

  const backGuardErr = setCombatantGuard(rowOk.state, 'inst_p3', { isGuarding: true, coveringId: 'inst_p1' });
  eq('C11 後排角色嘗試掩護他人時遭規則阻擋',
    Boolean(backGuardErr.error),
    true);

  const rowCollapseByMove = setCombatantRow(rowOk.state, 'inst_p2', 'back');
  eq('C12 第 2 人也退後排導致「後 2 >= 前 1」：防線崩潰，全員強制推回前排',
    [rowCollapseByMove.rowCollapsed, rowCollapseByMove.state.combatants.slice(0, 3).map((c) => c.row)],
    [true, ['front', 'front', 'front']]);

  // 前排投降引發防線崩潰
  const rowOk2 = setCombatantRow(st, 'inst_p3', 'back').state;
  const collapseBySurrender = setCombatantDefeatedState(rowOk2, 'inst_p1', 'surrendered');
  eq('C13 前排有人投降使在場剩「前 1 後 1」：立即觸發防線崩潰將後排推回前排',
    [collapseBySurrender.rowCollapsed, collapseBySurrender.state.combatants[2].row],
    [true, 'front']);

  // 優勢點雙向抵銷與每回合限用 1 次
  let supSt = gainSuperiorityPoint(st, 'players', 2);
  supSt = gainSuperiorityPoint(supSt, 'enemies', 1);
  eq('C14 優勢點雙向抵銷：玩家 +2 後敵方獲 1 點 ➔ 抵銷為玩家 +1', supSt.superiorityPool, 1);

  const spend1 = spendSuperiorityPoint(supSt, 'inst_p1');
  const spend2 = spendSuperiorityPoint(gainSuperiorityPoint(spend1.state, 'players', 1), 'inst_p1');
  eq('C15 消耗 1 點優勢點追加 1 動成功，同一角色本回合再次消耗被攔截',
    [spend1.ok, spend1.state.combatants[0].turnsRemaining, spend2.ok],
    [true, 2, false]);

  // 跨模組同步保留戰鬥跨回合欄位
  const heroChar = createNewCharacter({ name: '同步測試角' });
  heroChar.id = 'sync_char_1';
  const activeMock = {
    round: 2,
    combatants: [{
      ...exportCharacterToCombatant(heroChar),
      instanceId: 'keep_inst',
      turnsMax: 1,
      turnsRemaining: 0,
      row: 'back',
      isGuarding: true,
      isFlying: true,
      tempTags: ['加速'],
    }],
  };
  const synced = syncCharacterToActiveCombat({ ...heroChar, currentHp: 22 }, activeMock);
  const sc = synced.activeCombat.combatants[0];
  eq('C16 跑團面板同步回戰場時，完整保留 instanceId、後排、防禦、飛行、行動燈與暫時標籤',
    [sc.instanceId, sc.hp.current, sc.turnsRemaining, sc.row, sc.isGuarding, sc.isFlying, sc.tempTags],
    ['keep_inst', 22, 0, 'back', true, true, ['加速']]);
}

/* ────────────────────────────────────────────────────────────────
   D. 反派終結點、反派升級、結束衝突與情報迷霧 SSR 對照組
   ──────────────────────────────────────────────────────────────── */
{
  const p1 = makeHero('vp1', '艾莉絲', { fabulaPoints: 3 });
  const villain = {
    ...makeFoe('v1', '暗黑將軍', { rank: '精英', villainTier: 'minor', affinities: { 火: 'vul', 冰: 'res' } }),
    mp: { current: 10, max: 80 },
    statusEffects: { slow: true, dazed: true, weak: false, shaken: false, enraged: false, poisoned: true },
  };

  let st = normalizeCombatState({
    round: 2,
    battleRules: { initiativeVariant: true, pressureAndStagger: true, combatRows: true, superiority: true },
    combatants: [
      { ...p1, isGuarding: true, tempTags: ['屏障'] },
      villain,
    ],
  });

  const rec = spendVillainUltima(st, villain.instanceId, 'recovery');
  const vAfterRec = rec.state.combatants[1];
  eq('D1 反派重整態勢：扣 1 終結點、扣 1 行動燈、清除全異常並恢復 50 MP',
    [
      vAfterRec.ultimaPoints.current,
      vAfterRec.turnsRemaining,
      vAfterRec.mp.current,
      Object.values(vAfterRec.statusEffects).some(Boolean),
    ],
    [4, 1, 60, false]);

  const esc = escalateVillain(rec.state, villain.instanceId);
  eq('D2 反派升級：次要反派升為主要反派（終結點重滿 10），且全體玩家獲得 +1 物語點（3 ➔ 4）',
    [esc.ok, esc.state.combatants[1].villainTier, esc.state.combatants[1].ultimaPoints.current, esc.state.combatants[0].fabulaPoints],
    [true, 'major', 10, 4]);

  // 結束衝突：清場景暫時狀態但保留六大狀態異常
  const dirtySt = toggleCombatantStatus(esc.state, p1.instanceId, 'poisoned').state;
  const endedSt = clearConflictSceneStates(dirtySt);
  eq('D3 結束衝突：清除防禦與暫時標籤並回第 1 輪，但完整保留玩家身上的中毒狀態異常',
    [
      endedSt.round,
      endedSt.combatants[0].isGuarding,
      endedSt.combatants[0].tempTags,
      endedSt.combatants[0].statusEffects.poisoned,
    ],
    [1, false, [], true]);

  // 情報迷霧四層對照組
  const hiddenProj = projectCombatantForViewer(villain, { isGmView: false });
  eq('D4 迷霧 0（未公開）：玩家看不到血魔數字、雙防與火弱點',
    [hiddenProj.showHpMpNumbers, hiddenProj.showStatsAndDef, hiddenProj.visibleAffinities['火']],
    [false, false, 'unknown']);

  const singleFireSt = toggleRevealAffinity(st, villain.instanceId, '火');
  const singleFireProj = projectCombatantForViewer(singleFireSt.combatants[1], { isGmView: false });
  eq('D5 單點公開「火」相性：階層仍為 0 時，玩家看得到火弱點，但冰抗性仍為 unknown',
    [singleFireProj.visibleAffinities['火'], singleFireProj.visibleAffinities['冰']],
    ['vul', 'unknown']);

  const tier7St = setEnemyRevealTier(st, villain.instanceId, 7);
  const tier7Proj = projectCombatantForViewer(tier7St.combatants[1], { isGmView: false });
  const tier10St = setEnemyRevealTier(st, villain.instanceId, 10);
  const tier10Proj = projectCombatantForViewer(tier10St.combatants[1], { isGmView: false });
  eq('D6 研究 7+ 公開血魔數字但不公開雙防；10+ 公開雙防與全部九相相性',
    [
      tier7Proj.showHpMpNumbers,
      tier7Proj.showStatsAndDef,
      tier10Proj.showStatsAndDef,
      tier10Proj.visibleAffinities['冰'],
    ],
    [true, false, true, 'res']);

  // SSR 渲染驗證（主戰場 ＋ 規則抽屜 ＋ 戰術側欄六大異常同源檢查）
  const htmlMain = renderToStaticMarkup(
    React.createElement(CombatTracker, {
      initialState: st,
      initialRulesOpen: true,
      initialDrawerId: villain.instanceId,
      initialDrawerTab: 'tactical',
    })
  );

  eq('D7 SSR 渲染包含左右對峙戰場、優勢點拔河條、承壓命刻條與規則開關抽屜',
    [
      htmlMain.includes('data-testid="combat-arena-split"'),
      htmlMain.includes('data-testid="combat-players-column"'),
      htmlMain.includes('data-testid="combat-enemies-column"'),
      htmlMain.includes('data-testid="superiority-tug-bar"'),
      htmlMain.includes(`data-testid="pressure-bar-${villain.instanceId}"`),
      htmlMain.includes('data-testid="battle-rules-drawer"'),
    ],
    [true, true, true, true, true, true]);

  // 擷取戰術側欄內的六顆狀態異常按鈕，比對順序與效果碼
  const drawerBtns = [];
  const btnRe = /<button\b[^>]*data-testid="combat-affliction-([a-z]+)"[^>]*>([\s\S]*?)<\/button>/g;
  let m;
  while ((m = btnRe.exec(htmlMain))) {
    drawerBtns.push({
      key: m[1],
      text: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    });
  }
  const expectedRows = buildAfflictionRows();
  eq('D8 戰術側欄渲染的六大狀態異常順序與效果碼逐字同源於跑團面板 buildAfflictionRows',
    drawerBtns.map((b) => `${b.key}:${b.text}`),
    expectedRows.map((r) => `${r.key}:${r.name} ${r.effect}`));

  const htmlReveal = renderToStaticMarkup(
    React.createElement(CombatTracker, {
      initialState: st,
      initialDrawerId: villain.instanceId,
      initialDrawerTab: 'reveal',
    })
  );
  eq('D9 情報揭露分頁渲染全部 5 個研究公開階層按鈕',
    ['0', '7', '10', '13', 'all'].map((t) => htmlReveal.includes(`data-testid="reveal-tier-${t}"`)),
    [true, true, true, true, true]);
}

/* ────────────────────────────────────────────────────────────────
   Z. 斷言器自我體檢
   ──────────────────────────────────────────────────────────────── */
{
  const lenBefore = results.length;
  eq('__self_check__', 'A', 'B');
  const caught = results.length === lenBefore + 1 && results[results.length - 1].ok === false;
  results.pop();
  eq('Z1 斷言器本身於值不相等時必回傳失敗', caught, true);
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${'='.repeat(56)}`);
for (const r of results) {
  console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? `  —— ${r.detail}` : ''}`);
}
console.log(`\n  通過 ${results.length - failed.length} / ${results.length}${failed.length ? `　失敗 ${failed.length}` : '　（全部通過）'}`);
console.log(`${'='.repeat(56)}`);
process.exit(failed.length ? 1 : 0);
