/**
 * 戰鬥輪次第 2 階段：傷害結算引擎護欄（damageEngine.js）。
 *
 * 規則依《核心規則書》v1.1（印刷頁碼）：
 *  A. p.68／p.92 相性：弱點×2、抗性減半（p.33 無條件捨去）、免疫 0、吸收改回復；回復不超過上限（p.84）；HP 不低於 0。
 *  B. 合成：防禦＝全抗性（p.70），弱點＋防禦抵銷；免疫、吸收不受防禦影響。
 *  C. 「無視抗性」：抗性與防禦抗性都視為不存在，弱點照常。
 *  D. p.83 優勢點選用規則：弱點不加倍、攻擊方 +1；免疫／吸收 受擊方 +1；方向依目標陣營。
 *  E. 治療、復原堆疊上限、戰鬥紀錄上限、正規化保留紀錄。
 *  F. 同名 NPC 編號 A/B/C，玩家與快速單位不受影響。
 *  G. 力竭 × 優勢點（GM 裁定 2026-12-08：每團自選、不給預設）：沒選就停下來問、不改狀態；
 *     選「照常兩倍」或「改拿優勢點」各自生效；單次指定優先；只開一條規則時不需裁定；裁定可存、可清除、正規化保留。
 *
 * 執行：npm run test:combatdamage
 */
import {
  resolveDamageAgainstAffinity,
  getDamageAffinity,
  applyDamageToCombatant,
  applyHealingToCombatant,
  pushUndoSnapshot,
  popUndoSnapshot,
  appendCombatLog,
  relabelDuplicateCombatants,
  UNDO_LIMIT
} from '../src/features/combat-tracker/utils/damageEngine.js';
import {
  normalizeCombatState,
  createDefaultCombatState,
  setStaggerVulnerabilityRuling,
  needsStaggerVulnerabilityRuling,
  toggleBattleRule,
  DEFAULT_BATTLE_RULES
} from '../src/features/combat-tracker/utils/combatEngine.js';

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; } else { fail += 1; console.error(`  ✗ ${name}`); }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A. 單一相性
check('一般：原值', resolveDamageAgainstAffinity('normal', 15).hpLoss === 15);
check('弱點：兩倍', resolveDamageAgainstAffinity('vul', 15).hpLoss === 30);
check('抗性：減半無條件捨去 15→7', resolveDamageAgainstAffinity('res', 15).hpLoss === 7);
check('抗性：1→0', resolveDamageAgainstAffinity('res', 1).hpLoss === 0);
check('免疫：0', same(resolveDamageAgainstAffinity('imm', 15), { affinity: 'imm', hpLoss: 0, hpGain: 0, superiority: null }));
check('吸收：改回復', same(resolveDamageAgainstAffinity('abs', 15), { affinity: 'abs', hpLoss: 0, hpGain: 15, superiority: null }));
check('負數與亂值當 0', resolveDamageAgainstAffinity('normal', -5).hpLoss === 0 && resolveDamageAgainstAffinity('normal', 'x').hpLoss === 0);

const mk = (over = {}) => ({
  instanceId: 'e1', name: '哥布林', sourceId: 'npc1', sourceType: 'npc', faction: '敵方',
  hp: { current: 40, max: 50, crisisThreshold: 25 }, mp: { current: 10, max: 20 },
  affinities: { 物理: 'normal', 火: 'vul', 冰: 'res', 光: 'imm', 暗: 'abs' }, ...over
});
const st = (c, rules = {}) => ({ ...createDefaultCombatState(), round: 2, combatants: [c], battleRules: { ...createDefaultCombatState().battleRules, ...rules } });

const hpOf = (r) => r.state.combatants[0].hp.current;
check('對戰場：一般扣血', hpOf(applyDamageToCombatant(st(mk()), 'e1', { amount: 10, damageType: '物理' })) === 30);
check('對戰場：弱點扣兩倍', hpOf(applyDamageToCombatant(st(mk()), 'e1', { amount: 10, damageType: '火' })) === 20);
check('對戰場：抗性減半', hpOf(applyDamageToCombatant(st(mk()), 'e1', { amount: 11, damageType: '冰' })) === 35);
check('對戰場：免疫不扣', hpOf(applyDamageToCombatant(st(mk()), 'e1', { amount: 10, damageType: '光' })) === 40);
check('對戰場：吸收回復但不超過上限', hpOf(applyDamageToCombatant(st(mk()), 'e1', { amount: 30, damageType: '暗' })) === 50);
check('對戰場：HP 不低於 0', hpOf(applyDamageToCombatant(st(mk()), 'e1', { amount: 99, damageType: '火' })) === 0);
check('找不到目標原樣回傳', applyDamageToCombatant(st(mk()), 'zz', { amount: 5 }).outcome === null);
check('傷害 0 原樣回傳', applyDamageToCombatant(st(mk()), 'e1', { amount: 0 }).outcome === null);
const out = applyDamageToCombatant(st(mk()), 'e1', { amount: 10, damageType: '火' }).outcome;
check('結算明細', out && out.round === 2 && out.hpBefore === 40 && out.hpAfter === 20 && out.affinity === 'vul' && out.name === '哥布林');
check('不改到原狀態', (() => { const s0 = st(mk()); applyDamageToCombatant(s0, 'e1', { amount: 10 }); return s0.combatants[0].hp.current === 40; })());

// B. 防禦
const guard = mk({ isGuarding: true });
check('防禦：一般變抗性', getDamageAffinity(guard, '物理') === 'res');
check('防禦：弱點被抵銷成一般', getDamageAffinity(guard, '火') === 'normal');
check('防禦：免疫不變', getDamageAffinity(guard, '光') === 'imm');
check('防禦：吸收不變', getDamageAffinity(guard, '暗') === 'abs');

// C. 無視抗性
check('無視抗性：抗性變一般', getDamageAffinity(mk(), '冰', { ignoreResistances: true }) === 'normal');
check('無視抗性：防禦抗性變一般', getDamageAffinity(guard, '物理', { ignoreResistances: true }) === 'normal');
check('無視抗性：防禦抵銷的弱點恢復', getDamageAffinity(guard, '火', { ignoreResistances: true }) === 'vul');
check('無視抗性：免疫照舊', getDamageAffinity(mk(), '光', { ignoreResistances: true }) === 'imm');

// D. 優勢點
const supE = applyDamageToCombatant(st(mk(), { superiority: true }), 'e1', { amount: 10, damageType: '火' });
check('優勢點：弱點不加倍', hpOf(supE) === 30);
check('優勢點：打敵人弱點 ➔ 玩家方 +1', supE.state.superiorityPool === 1 && supE.outcome.superiorityTo === 'players');
const supI = applyDamageToCombatant(st(mk(), { superiority: true }), 'e1', { amount: 10, damageType: '光' });
check('優勢點：敵人免疫 ➔ 敵方 +1', supI.state.superiorityPool === -1 && supI.outcome.superiorityTo === 'enemies');
const pc = mk({ instanceId: 'p1', sourceType: 'character', sourceId: 'c1', faction: '玩家隊伍', affinities: { 火: 'vul', 暗: 'abs' } });
const supP = applyDamageToCombatant(st(pc, { superiority: true }), 'p1', { amount: 10, damageType: '火' });
check('優勢點：打玩家弱點 ➔ 敵方 +1', supP.state.superiorityPool === -1);
const supPA = applyDamageToCombatant(st(pc, { superiority: true }), 'p1', { amount: 10, damageType: '暗' });
check('優勢點：玩家吸收 ➔ 玩家方 +1 且照樣回復', supPA.state.superiorityPool === 1 && hpOf(supPA) === 50);
check('沒開優勢點不動點數', applyDamageToCombatant(st(mk()), 'e1', { amount: 10, damageType: '火' }).state.superiorityPool === 0);

// E. 治療、復原、紀錄
const healed = applyHealingToCombatant(st(mk()), 'e1', { amount: 30 });
check('治療 HP 不超過上限', hpOf(healed) === 50 && healed.outcome.before === 40 && healed.outcome.after === 50);
const mpHeal = applyHealingToCombatant(st(mk()), 'e1', { amount: 5, resource: 'mp' });
check('治療 MP', mpHeal.state.combatants[0].mp.current === 15);
let stack = [];
for (let i = 0; i < UNDO_LIMIT + 5; i += 1) stack = pushUndoSnapshot(stack, { i });
check('復原堆疊有上限、保留最新', stack.length === UNDO_LIMIT && stack[stack.length - 1].i === UNDO_LIMIT + 4);
const popped = popUndoSnapshot(stack);
check('復原取出最後一份', popped.snapshot.i === UNDO_LIMIT + 4 && popped.stack.length === UNDO_LIMIT - 1);
check('空堆疊復原回 null', popUndoSnapshot([]).snapshot === null);
let logged = st(mk());
for (let i = 0; i < 205; i += 1) logged = appendCombatLog(logged, { kind: 'damage', amount: i }, 200);
check('紀錄有上限、保留最新', logged.log.length === 200 && logged.log[199].amount === 204 && !!logged.log[0].at);
check('正規化保留紀錄', normalizeCombatState(logged).log.length === 200);
check('舊存檔沒有紀錄時補空陣列', same(normalizeCombatState({ combatants: [] }).log, []));

// F. 同名編號
const g1 = mk({ instanceId: 'a1' });
const g2 = mk({ instanceId: 'a2' });
const other = mk({ instanceId: 'b1', sourceId: 'npc2', name: '史萊姆' });
const hero = { ...pc, name: '勇者' };
const labeled = relabelDuplicateCombatants([g1, other, hero, g2]);
check('同 NPC 兩隻：A、B', labeled[0].name === '哥布林 A' && labeled[3].name === '哥布林 B');
check('單隻不加字母', labeled[1].name === '史萊姆');
check('玩家不受影響', labeled[2].name === '勇者');
const again = relabelDuplicateCombatants([...labeled, mk({ instanceId: 'a3' })]);
check('再加一隻：C，且不重複疊字母', again[4].name === '哥布林 C' && again[0].name === '哥布林 A');
const afterRemove = relabelDuplicateCombatants([again[0]]);
check('剩一隻時保留原名（不自動拿掉，避免 GM 記錯）', afterRemove[0].name === '哥布林 A');

// G. 力竭 × 優勢點
check('預設沒有裁定', DEFAULT_BATTLE_RULES.staggerVulnerability === null && createDefaultCombatState().battleRules.staggerVulnerability === null);
const both = { pressureAndStagger: true, superiority: true };
const staggered = mk({ isStaggered: true });
const ask = applyDamageToCombatant(st(staggered, both), 'e1', { amount: 10, damageType: '物理' });
check('兩條都開、沒裁定：回傳 needsRuling', ask.outcome && ask.outcome.kind === 'needsRuling' && ask.outcome.amount === 10);
check('沒裁定時不扣血、不動優勢點', hpOf(ask) === 40 && ask.state.superiorityPool === 0);
const dbl = applyDamageToCombatant(st(staggered, { ...both, staggerVulnerability: 'double' }), 'e1', { amount: 10, damageType: '物理' });
check('裁定照常兩倍：扣 20、不給優勢點', hpOf(dbl) === 20 && dbl.state.superiorityPool === 0);
const sup = applyDamageToCombatant(st(staggered, { ...both, staggerVulnerability: 'superiority' }), 'e1', { amount: 10, damageType: '物理' });
check('裁定改拿優勢點：扣 10、玩家方 +1', hpOf(sup) === 30 && sup.state.superiorityPool === 1);
const once = applyDamageToCombatant(st(staggered, both), 'e1', { amount: 10, damageType: '物理', staggerMode: 'double' });
check('當場單次指定優先', hpOf(once) === 20);
check('亂填的單次指定不算數、照樣問', applyDamageToCombatant(st(staggered, both), 'e1', { amount: 10, staggerMode: 'x' }).outcome.kind === 'needsRuling');
check('只開力竭：照常兩倍、不問', hpOf(applyDamageToCombatant(st(staggered, { pressureAndStagger: true }), 'e1', { amount: 10 })) === 20);
check('兩條都開但目標沒力竭：照優勢點規則、不問', applyDamageToCombatant(st(mk(), both), 'e1', { amount: 10, damageType: '火' }).outcome.kind === 'damage');
check('兩條都開、力竭目標吸收：不問（不是弱點）', applyDamageToCombatant(st(staggered, both), 'e1', { amount: 10, damageType: '暗' }).outcome.kind === 'damage');
check('需要裁定的判斷', needsStaggerVulnerabilityRuling(both) && !needsStaggerVulnerabilityRuling({ superiority: true }));
const ruled = setStaggerVulnerabilityRuling(st(mk(), both), 'superiority');
check('裁定可存', ruled.battleRules.staggerVulnerability === 'superiority');
check('裁定正規化保留', normalizeCombatState(ruled).battleRules.staggerVulnerability === 'superiority');
check('裁定可清除', setStaggerVulnerabilityRuling(ruled, null).battleRules.staggerVulnerability === null);
check('亂值不存', setStaggerVulnerabilityRuling(ruled, 'whatever').battleRules.staggerVulnerability === null);
check('正規化丟掉亂值', normalizeCombatState({ battleRules: { staggerVulnerability: 'x' } }).battleRules.staggerVulnerability === null);
check('裁定不能被開關切換亂改', toggleBattleRule(ruled, 'staggerVulnerability') === ruled);

console.log(`combatDamage: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
