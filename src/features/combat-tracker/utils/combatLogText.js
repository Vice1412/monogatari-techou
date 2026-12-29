// 戰鬥輪次第 2 階段的畫面文字（用字經 GM 2026-12-08 確認）。
// 紀錄存的是結構化資料（damageEngine），文字只在這裡組——改用字不必動存檔。

const AFFINITY_TAG = { vul: '弱點', res: '抗性', imm: '免疫', abs: '吸收' };
const SIDE_LABEL = { players: '玩家方', enemies: '敵方' };

/** 套用傷害後的短提示：「弱點！失去 20 HP」等；開優勢點時再接「優勢點 +1（玩家方）」。 */
export const formatDamageResult = (outcome) => {
  if (!outcome || outcome.kind !== 'damage') return '';
  const lost = Math.max(0, (outcome.hpBefore ?? 0) - (outcome.hpAfter ?? 0));
  const gained = Math.max(0, (outcome.hpAfter ?? 0) - (outcome.hpBefore ?? 0));
  let main;
  switch (outcome.affinity) {
    case 'vul': main = `弱點！失去 ${lost} HP`; break;
    case 'res': main = `抗性：失去 ${lost} HP`; break;
    case 'imm': main = '免疫：未受傷害'; break;
    case 'abs': main = `吸收：回復 ${gained} HP`; break;
    default: main = `失去 ${lost} HP`;
  }
  return outcome.superiorityTo ? `${main}　優勢點 +1（${SIDE_LABEL[outcome.superiorityTo]}）` : main;
};

const typeLabel = (damageType) => (damageType ? `${damageType}` : '物理');

import { projectCombatantForViewer } from './combatEngine';

/** 戰鬥紀錄的一行：「第 2 輪　哥布林 A 受到 10 點火傷害（弱點）　40 ➔ 20」。 */
export const formatCombatLogEntry = (entry) => {
  if (!entry) return '';
  const round = `第 ${entry.round ?? 1} 輪`;
  if (entry.kind === 'damage') {
    const tag = AFFINITY_TAG[entry.affinity] ? `（${AFFINITY_TAG[entry.affinity]}）` : '';
    return `${round}　${entry.name} 受到 ${entry.amount} 點${typeLabel(entry.damageType)}傷害${tag}　${entry.hpBefore} ➔ ${entry.hpAfter}`;
  }
  if (entry.kind === 'heal') {
    const res = entry.resource === 'mp' ? 'MP' : 'HP';
    return `${round}　${entry.name} 回復 ${entry.amount} ${res}　${entry.before} ➔ ${entry.after}`;
  }
  return '';
};

/**
 * 依檢視者身分過濾戰鬥紀錄（防止玩家視角透過紀錄反推未公開敵人的總血量與弱點）。
 */
export const formatCombatLogEntryForViewer = (entry, { isGmView = true, combatants = [], battleRules = {} } = {}) => {
  if (!entry) return '';
  if (isGmView) return formatCombatLogEntry(entry);

  const list = Array.isArray(combatants) ? combatants : [];
  const target = (entry.targetId && list.find((c) => c && c.instanceId === entry.targetId))
    || list.find((c) => c && c.name === entry.name)
    || null;
  if (!target) return formatCombatLogEntry(entry);

  const view = projectCombatantForViewer(target, { isGmView: false, battleRules });
  if (view.isPlayer) return formatCombatLogEntry(entry);

  const round = `第 ${entry.round ?? 1} 輪`;
  if (entry.kind === 'damage') {
    const dmgType = typeLabel(entry.damageType);
    const affKnown = view.visibleAffinities?.[dmgType] && view.visibleAffinities[dmgType] !== 'unknown';
    const tag = affKnown && AFFINITY_TAG[entry.affinity] ? `（${AFFINITY_TAG[entry.affinity]}）` : '';
    const hpTail = view.showHpMpNumbers ? `　${entry.hpBefore} ➔ ${entry.hpAfter}` : '';
    return `${round}　${entry.name} 受到 ${entry.amount} 點${dmgType}傷害${tag}${hpTail}`;
  }
  if (entry.kind === 'heal') {
    const res = entry.resource === 'mp' ? 'MP' : 'HP';
    const valTail = view.showHpMpNumbers ? `　${entry.before} ➔ ${entry.after}` : '';
    return `${round}　${entry.name} 回復 ${entry.amount} ${res}${valTail}`;
  }
  return '';
};

/** 「複製成文字」：整份紀錄一行一筆，可直接貼到 Discord。 */
export const formatCombatLogText = (log) => (Array.isArray(log) ? log : [])
  .map(formatCombatLogEntry)
  .filter(Boolean)
  .join('\n');

export const formatCombatLogTextForViewer = (log, options = {}) => (Array.isArray(log) ? log : [])
  .map((entry) => formatCombatLogEntryForViewer(entry, options))
  .filter(Boolean)
  .join('\n');
