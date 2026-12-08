/**
 * 戰鬥輪次第 2 階段：傷害與治療結算、復原堆疊、同名參戰者編號。全部為純函式。
 *
 * 規則來源（官方英文《核心規則書》v1.1，印刷頁碼）：
 * - p.68 攻擊結算第 4 步、p.92 相性：
 *     弱點（VU）失去兩倍 HP；抗性（RS）失去一半；免疫（IM）不失去；吸收（AB）不失去、改為回復等量 HP。
 *     同時有弱點與抗性 ➔ 視為無相性；免疫壓過弱點與抗性；吸收壓過一切。
 *     （「同時具備」的合成已由 combatEngine.getEffectiveAffinities 處理：防禦＝全抗性、力竭等。）
 * - p.33「一律無條件捨去」：減半等除法一律向下取整，最小為 0。
 * - p.84：回復不會超過最大值。
 * - p.83【優勢點】選用規則：
 *     造成傷害時，若目標對該傷害類型為弱點 ➔ HP 損失**不加倍**，改為攻擊方隊伍獲得 1 點；
 *     受到傷害時，若自身免疫或吸收該類型 ➔ 受擊方隊伍獲得 1 點。
 * - 多處技能寫「此傷害無視抗性」（例：p.179 鍛造／霜凍秘法）：抗性視為不存在；
 *   原本「弱點＋抗性」抵銷的情況，抗性被無視後弱點照常生效。
 *
 * 【承壓與力竭】（怪物圖鑑）與【優勢點】（核心 p.83）同時開啟時，力竭目標被打中弱點要怎麼算，
 * 原書沒有寫死兩條選用規則的互動。GM 裁定（2026-12-08）：拆成每團自選，**不給預設值**——
 * 戰場規則 staggerVulnerability 為 'double'（照常兩倍）或 'superiority'（不加倍、攻擊方 +1 優勢點）；
 * 還沒選時，遇到這種情況先不結算，回傳 needsRuling，由畫面請 GM／玩家當場決定。
 */
import {
  STAGGER_VULNERABILITY_MODES,
  getEffectiveAffinities,
  normalizeAffinitiesMap,
  isPlayerSideCombatant,
  gainSuperiorityPoint,
  DEFAULT_BATTLE_RULES
} from './combatEngine';

const toNonNegInt = (v) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * 由「有效相性」與傷害量算出 HP 變化。
 * @returns {{ affinity: string, hpLoss: number, hpGain: number, superiority: null|'attacker'|'defender' }}
 */
export const resolveDamageAgainstAffinity = (affinity, amount, { superiorityRule = false } = {}) => {
  const dmg = toNonNegInt(amount);
  switch (affinity) {
    case 'abs':
      return { affinity, hpLoss: 0, hpGain: dmg, superiority: superiorityRule && dmg > 0 ? 'defender' : null };
    case 'imm':
      return { affinity, hpLoss: 0, hpGain: 0, superiority: superiorityRule && dmg > 0 ? 'defender' : null };
    case 'vul':
      return superiorityRule
        ? { affinity, hpLoss: dmg, hpGain: 0, superiority: dmg > 0 ? 'attacker' : null }
        : { affinity, hpLoss: dmg * 2, hpGain: 0, superiority: null };
    case 'res':
      return { affinity, hpLoss: Math.floor(dmg / 2), hpGain: 0, superiority: null };
    default:
      return { affinity: 'normal', hpLoss: dmg, hpGain: 0, superiority: null };
  }
};

/**
 * 目標對某傷害類型的有效相性（含防禦、力竭），可選「無視抗性」。
 * 無視抗性時重算：抗性拿掉之後，原本被抗性抵銷的弱點要回來。
 */
export const getDamageAffinity = (combatant, damageType, { battleRules = DEFAULT_BATTLE_RULES, ignoreResistances = false } = {}) => {
  const effective = getEffectiveAffinities(combatant, battleRules)[damageType] || 'normal';
  // 免疫、吸收、弱點（含力竭轉出的弱點）不受「無視抗性」影響。
  if (!ignoreResistances || (effective !== 'res' && effective !== 'normal')) return effective;
  // 剩下兩種：抗性（原本的或防禦帶來的）➔ 拿掉；
  // 一般 ➔ 可能是「弱點＋防禦抗性」抵銷而來，抗性被無視後弱點要回來。看原始相性決定。
  const raw = normalizeAffinitiesMap(combatant?.affinities)[damageType];
  return raw === 'vul' ? 'vul' : 'normal';
};

/**
 * 對一名參戰者造成傷害。回傳新的戰場狀態與這一筆的結算明細（給紀錄與畫面回饋用）。
 * 找不到目標、傷害為 0 時狀態原樣回傳，outcome 為 null。
 */
export const applyDamageToCombatant = (state, instanceId, { amount, damageType = '物理', ignoreResistances = false, staggerMode = null } = {}) => {
  const target = state?.combatants?.find((c) => c.instanceId === instanceId);
  const dmg = toNonNegInt(amount);
  if (!target || dmg === 0) return { state, outcome: null };

  const battleRules = { ...DEFAULT_BATTLE_RULES, ...(state.battleRules || {}) };
  const affinity = getDamageAffinity(target, damageType, { battleRules, ignoreResistances });

  // 力竭目標 × 弱點 × 兩條選用規則都開：照本團裁定；沒裁定就停下來問，不替玩家決定。
  let superiorityRule = Boolean(battleRules.superiority);
  const staggerConflict = superiorityRule && battleRules.pressureAndStagger && target.isStaggered && affinity === 'vul';
  if (staggerConflict) {
    const mode = STAGGER_VULNERABILITY_MODES.includes(staggerMode) ? staggerMode : battleRules.staggerVulnerability;
    if (!STAGGER_VULNERABILITY_MODES.includes(mode)) {
      return {
        state,
        outcome: { kind: 'needsRuling', instanceId, name: target.name, amount: dmg, damageType, ignoreResistances: Boolean(ignoreResistances) }
      };
    }
    superiorityRule = mode === 'superiority';
  }
  const res = resolveDamageAgainstAffinity(affinity, dmg, { superiorityRule });

  const before = target.hp?.current ?? 0;
  const max = target.hp?.max ?? before;
  const after = Math.max(0, Math.min(max, before - res.hpLoss + res.hpGain));

  let next = {
    ...state,
    combatants: state.combatants.map((c) => (
      c.instanceId === instanceId ? { ...c, hp: { ...c.hp, current: after } } : c
    ))
  };

  const targetIsPlayer = isPlayerSideCombatant(target);
  let superiorityTo = null;
  if (res.superiority === 'defender') superiorityTo = targetIsPlayer ? 'players' : 'enemies';
  if (res.superiority === 'attacker') superiorityTo = targetIsPlayer ? 'enemies' : 'players';
  if (superiorityTo) next = gainSuperiorityPoint(next, superiorityTo, 1);

  return {
    state: next,
    outcome: {
      kind: 'damage',
      instanceId,
      name: target.name,
      round: state.round,
      amount: dmg,
      damageType,
      ignoreResistances: Boolean(ignoreResistances),
      affinity: res.affinity,
      hpBefore: before,
      hpAfter: after,
      superiorityTo
    }
  };
};

/** 治療（HP 或 MP）：不超過最大值（p.84）。 */
export const applyHealingToCombatant = (state, instanceId, { amount, resource = 'hp' } = {}) => {
  const target = state?.combatants?.find((c) => c.instanceId === instanceId);
  const heal = toNonNegInt(amount);
  const key = resource === 'mp' ? 'mp' : 'hp';
  if (!target || heal === 0 || !target[key]) return { state, outcome: null };
  const before = target[key].current ?? 0;
  const after = Math.min(target[key].max ?? before, before + heal);
  return {
    state: {
      ...state,
      combatants: state.combatants.map((c) => (
        c.instanceId === instanceId ? { ...c, [key]: { ...c[key], current: after } } : c
      ))
    },
    outcome: { kind: 'heal', instanceId, name: target.name, round: state.round, amount: heal, resource: key, before, after }
  };
};

// ── 復原堆疊 ────────────────────────────────────────────────
// 只存在記憶體（不寫進瀏覽器儲存）：整份戰場快照存幾十份會很快塞滿空間，
// 而「復原」是當下手滑的補救，不需要跨重新整理保留。

export const UNDO_LIMIT = 30;

export const pushUndoSnapshot = (stack, snapshot, limit = UNDO_LIMIT) => {
  const list = Array.isArray(stack) ? stack : [];
  if (!snapshot) return list;
  const next = [...list, snapshot];
  return next.length > limit ? next.slice(next.length - limit) : next;
};

export const popUndoSnapshot = (stack) => {
  const list = Array.isArray(stack) ? stack : [];
  if (list.length === 0) return { stack: list, snapshot: null };
  return { stack: list.slice(0, -1), snapshot: list[list.length - 1] };
};

// ── 戰鬥紀錄 ────────────────────────────────────────────────
// 紀錄只存結構化資料（誰、第幾輪、多少、什麼類型、相性），文字由畫面端組，
// 這樣改用字不必動資料，也不會把舊措辭永久寫進存檔。

export const COMBAT_LOG_LIMIT = 200;

export const appendCombatLog = (state, entry, limit = COMBAT_LOG_LIMIT) => {
  if (!entry) return state;
  const log = Array.isArray(state.log) ? state.log : [];
  const stamped = { ...entry, at: entry.at || new Date().toISOString() };
  const next = [...log, stamped];
  return { ...state, log: next.length > limit ? next.slice(next.length - limit) : next };
};

// ── 同名參戰者編號 ───────────────────────────────────────────
// 同一隻 NPC 上場第二隻起，依序加上 A、B、C…；第一隻在第二隻出現時補上 A。

const SUFFIXES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const stripSuffix = (name) => String(name || '').replace(/\s[A-Z]$/, '');

/**
 * 加入一名新參戰者後，替同一來源（同 NPC）的所有實例重新編號。
 * 只動「來源相同」的那一組，玩家角色與其他 NPC 不受影響；只有一隻時不加字母。
 */
export const relabelDuplicateCombatants = (combatants) => {
  const list = Array.isArray(combatants) ? combatants : [];
  const groups = new Map();
  list.forEach((c) => {
    if (!c || isPlayerSideCombatant(c) || !c.sourceId) return;
    const key = c.sourceId;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c.instanceId);
  });
  const labels = new Map();
  groups.forEach((ids) => {
    if (ids.length < 2) return;
    ids.forEach((id, i) => labels.set(id, SUFFIXES[i % SUFFIXES.length]));
  });
  return list.map((c) => {
    if (!c || !labels.has(c.instanceId)) return c;
    const name = `${stripSuffix(c.name)} ${labels.get(c.instanceId)}`;
    return name === c.name ? c : { ...c, name };
  });
};
