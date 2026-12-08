/**
 * 《物語手帳》衝突【戰鬥輪次】核心純函式引擎。
 *
 * 職責：
 * 1. 戰場狀態正規化與舊存檔無縫升級（相容舊版僅有 hasActed 布林值之參戰者）。
 * 2. 先攻判定：核心規則（團隊先攻檢定 vs 敵方最高先攻值）與公測先攻變體（依有無反派自動判定）。
 * 3. 輪次與陣營智慧交替（Core p.62–63、p.295）：精英 2 動、冠位 X 動，行動後自動切往對面尚有行動數之陣營。
 * 4. 六大狀態異常單一來源接入（Core p.94–95）：異常免疫攔截、四維降階與依賴 DEX/INS 之 DEF/M.DEF 動態重算。
 * 5. 跨回合狀態（防禦、掩護、飛行、自訂暫時標籤）、反派終結點與反派升級（Core p.101–103）。
 * 6. 三大可疊加戰鬥選用規則：
 *    - 《怪物圖鑑 Vol.1》p.346–348【承壓與力竭】（精英 4 格／冠位 2+2X 格，力竭清行動破防墜地、中性抗性轉弱點、輪末重置）
 *    - 《公測材料》p.41【前後排】（後排受擊 -5、近戰 -5、禁掩護；後排人數 >= 前排人數時防線崩潰強制推回前排）
 *    - 《核心規則書》p.83【優勢點】（雙向抵銷拔河計量 -5 ~ +5，每人每回合限消耗 1 點追加行動）
 * 7. 敵方情報迷霧投影（Core p.319 研究檢定 7+ / 10+ / 13+ / 全公開 ＋ 單項屬性相性／施壓點／招式揭露）。
 */

import { DAMAGE_TYPES, VILLAIN_TIERS } from '../../npc-workshop/data/constants';
import {
  normalizePressurePoints,
  PRESSURE_WEAPON_CATEGORIES
} from '../../npc-workshop/utils/npcEngine';
import {
  STATUS_AFFLICTIONS,
  STATUS_AFFLICTION_ORDER
} from '../../character-sheet/data/sourcebookConfig';
import { calculateCharacterStats } from '../../character-sheet/utils/characterEngine';

export const DEFAULT_BATTLE_RULES = Object.freeze({
  initiativeVariant: false,
  pressureAndStagger: false,
  combatRows: false,
  superiority: false,
  // 【承壓與力竭】與【優勢點】同時開啟時，力竭目標被打中弱點要怎麼算：
  // 'double'＝照常兩倍傷害；'superiority'＝不加倍、攻擊方獲得 1 優勢點。
  // 刻意沒有預設值（null）：原書沒寫死兩條規則的互動，GM 裁定要和每團玩家講好，不替他們決定。
  staggerVulnerability: null
});

export const STAGGER_VULNERABILITY_MODES = Object.freeze(['double', 'superiority']);

export const REVEAL_TIERS = Object.freeze([0, 7, 10, 13, 'all']);

export const REVEAL_TIER_LABELS = Object.freeze({
  0: '未公開',
  7: '7+ 階級與生命',
  10: '10+ 相性與屬性',
  13: '13+ 招式',
  all: '全公開'
});

export const SUPERIORITY_MAX = 5;

const DICE_LADDER = [6, 8, 10, 12];

const stepDownDie = (baseSize, steps) => {
  const base = Number(baseSize) || 8;
  let idx = DICE_LADDER.indexOf(base);
  if (idx === -1) {
    idx = base >= 12 ? 3 : base >= 10 ? 2 : base >= 8 ? 1 : 0;
  }
  const nextIdx = Math.max(0, idx - Math.max(0, steps));
  return DICE_LADDER[nextIdx];
};

const clampInt = (val, min, max) => {
  const n = parseInt(val, 10);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
};

export const isPlayerSideCombatant = (combatant) => Boolean(
  combatant && (combatant.sourceType === 'character' || combatant.faction === '玩家隊伍')
);

export const getDefaultMaxTurns = (combatant) => {
  if (!combatant) return 1;
  if (isPlayerSideCombatant(combatant)) return 1;
  if (combatant.rank === '精英') return 2;
  if (combatant.rank === '冠位') {
    return Math.max(1, parseInt(combatant.championMultiplier, 10) || 1);
  }
  return 1;
};

export const getPressureClockMax = (combatant) => {
  if (!combatant || isPlayerSideCombatant(combatant)) return 0;
  if (combatant.rank === '精英') return 4;
  if (combatant.rank === '冠位') {
    const mult = Math.max(1, parseInt(combatant.championMultiplier, 10) || 1);
    return 2 + mult * 2;
  }
  return 0;
};

export const normalizeAffinitiesMap = (raw) => {
  const base = {};
  DAMAGE_TYPES.forEach((t) => {
    const v = raw && typeof raw === 'object' ? raw[t] : 'normal';
    base[t] = ['normal', 'vul', 'res', 'imm', 'abs'].includes(v) ? v : 'normal';
  });
  return base;
};

export const normalizeStatusEffects = (raw) => {
  const out = {};
  STATUS_AFFLICTION_ORDER.forEach((key) => {
    out[key] = Boolean(raw && raw[key]);
  });
  return out;
};

export const normalizeCombatant = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const isPlayer = isPlayerSideCombatant(raw);
  const maxHp = Math.max(1, parseInt(raw.hp?.max, 10) || 50);
  const curHp = clampInt(raw.hp?.current ?? maxHp, 0, maxHp);
  const crisisThreshold = Number.isFinite(parseInt(raw.hp?.crisisThreshold, 10))
    ? parseInt(raw.hp.crisisThreshold, 10)
    : Math.floor(maxHp / 2);

  const maxMp = Math.max(0, parseInt(raw.mp?.max, 10) ?? 30);
  const curMp = clampInt(raw.mp?.current ?? maxMp, 0, maxMp);

  const defaultTurns = getDefaultMaxTurns(raw);
  const turnsMax = Number.isFinite(parseInt(raw.turnsMax, 10))
    ? Math.max(0, parseInt(raw.turnsMax, 10))
    : defaultTurns;
  const turnsRemaining = Number.isFinite(parseInt(raw.turnsRemaining, 10))
    ? clampInt(raw.turnsRemaining, 0, turnsMax)
    : (raw.hasActed ? 0 : turnsMax);

  const villainTier = VILLAIN_TIERS[raw.villainTier] ? raw.villainTier : 'none';
  const defaultUpMax = VILLAIN_TIERS[villainTier]?.up || 0;
  const upMax = Number.isFinite(parseInt(raw.ultimaPoints?.max, 10))
    ? Math.max(0, parseInt(raw.ultimaPoints.max, 10))
    : defaultUpMax;
  const upCur = Number.isFinite(parseInt(raw.ultimaPoints?.current, 10))
    ? clampInt(raw.ultimaPoints.current, 0, Math.max(upMax, defaultUpMax))
    : defaultUpMax;

  const pressureMax = getPressureClockMax(raw);
  const pressureFilled = pressureMax > 0
    ? clampInt(raw.pressureClock?.filled ?? 0, 0, pressureMax)
    : 0;
  const isStaggered = pressureMax > 0
    ? Boolean(raw.isStaggered || pressureFilled >= pressureMax)
    : false;

  const baseAttrs = {
    dex: parseInt(raw.baseAttributes?.dex ?? raw.attributes?.dex, 10) || 8,
    ins: parseInt(raw.baseAttributes?.ins ?? raw.attributes?.ins, 10) || 8,
    mig: parseInt(raw.baseAttributes?.mig ?? raw.attributes?.mig, 10) || 8,
    wlp: parseInt(raw.baseAttributes?.wlp ?? raw.attributes?.wlp, 10) || 8
  };

  const revealTier = REVEAL_TIERS.includes(raw.revealTier) ? raw.revealTier : 0;

  return {
    ...raw,
    instanceId: raw.instanceId || `comb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sourceType: raw.sourceType || (isPlayer ? 'character' : 'npc'),
    name: raw.name || (isPlayer ? '冒險者' : '未命名敵人'),
    faction: isPlayer ? '玩家隊伍' : (raw.faction || '敵方'),
    level: Math.max(1, parseInt(raw.level, 10) || 5),
    rank: raw.rank || (isPlayer ? '玩家' : '士兵'),
    championMultiplier: raw.rank === '冠位' ? Math.max(1, parseInt(raw.championMultiplier, 10) || 1) : 1,
    villainTier,
    ultimaPoints: {
      current: upCur,
      max: Math.max(upMax, upCur)
    },
    hp: {
      current: curHp,
      max: maxHp,
      crisisThreshold
    },
    mp: {
      current: curMp,
      max: maxMp
    },
    ip: isPlayer
      ? {
          current: clampInt(raw.ip?.current ?? raw.ip?.max ?? 6, 0, Math.max(0, parseInt(raw.ip?.max, 10) || 6)),
          max: Math.max(0, parseInt(raw.ip?.max, 10) || 6)
        }
      : (raw.ip || null),
    fabulaPoints: isPlayer ? Math.max(0, parseInt(raw.fabulaPoints, 10) ?? 3) : 0,
    baseAttributes: baseAttrs,
    attributes: {
      dex: parseInt(raw.attributes?.dex, 10) || baseAttrs.dex,
      ins: parseInt(raw.attributes?.ins, 10) || baseAttrs.ins,
      mig: parseInt(raw.attributes?.mig, 10) || baseAttrs.mig,
      wlp: parseInt(raw.attributes?.wlp, 10) || baseAttrs.wlp
    },
    defense: parseInt(raw.defense, 10) || 8,
    magicDefense: parseInt(raw.magicDefense, 10) || 8,
    initiative: parseInt(raw.initiative, 10) || 0,
    turnsMax,
    turnsRemaining: isStaggered || raw.defeatedState ? 0 : turnsRemaining,
    hasActed: isStaggered || Boolean(raw.defeatedState) || turnsRemaining <= 0,
    row: isPlayer ? (raw.row === 'back' ? 'back' : 'front') : null,
    isGuarding: isStaggered ? false : Boolean(raw.isGuarding),
    coveringId: isStaggered ? null : (raw.coveringId || null),
    isFlying: isStaggered ? false : Boolean(raw.isFlying),
    tempTags: Array.isArray(raw.tempTags)
      ? raw.tempTags.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim())
      : [],
    statusEffects: normalizeStatusEffects(raw.statusEffects),
    statusImmunities: Array.isArray(raw.statusImmunities) ? [...raw.statusImmunities] : [],
    affinities: normalizeAffinitiesMap(raw.affinities),
    pressurePoints: normalizePressurePoints(raw.pressurePoints),
    pressureClock: {
      filled: pressureFilled,
      max: pressureMax
    },
    isStaggered,
    revealTier: isPlayer ? 'all' : revealTier,
    revealedAffinities: (raw.revealedAffinities && typeof raw.revealedAffinities === 'object')
      ? { ...raw.revealedAffinities }
      : {},
    revealedPressurePoints: (raw.revealedPressurePoints && typeof raw.revealedPressurePoints === 'object')
      ? { ...raw.revealedPressurePoints }
      : {},
    defeatedState: raw.defeatedState || null,
    superioritySpentThisTurn: Boolean(raw.superioritySpentThisTurn),
    skills: Array.isArray(raw.skills) ? raw.skills.map((s) => ({ ...s })) : []
  };
};

/**
 * 公測 p.41【前後排】防線崩潰判定：
 * 在場未投降／未退場的玩家陣營成員中，一旦「後排人數 >= 前排人數」（且後排有人），
 * 所有後排成員立即強制推回前排。
 */
export const enforceCombatRowCollapse = (combatants, combatRowsEnabled = false) => {
  if (!Array.isArray(combatants)) return { combatants: [], collapsed: false };
  if (!combatRowsEnabled) return { combatants, collapsed: false };

  const activePlayers = combatants.filter((c) => isPlayerSideCombatant(c) && !c.defeatedState);
  const frontCount = activePlayers.filter((c) => c.row !== 'back').length;
  const backCount = activePlayers.filter((c) => c.row === 'back').length;

  if (backCount > 0 && backCount >= frontCount) {
    const next = combatants.map((c) => (
      isPlayerSideCombatant(c) && c.row === 'back'
        ? { ...c, row: 'front' }
        : c
    ));
    return { combatants: next, collapsed: true };
  }
  return { combatants, collapsed: false };
};

export const createDefaultCombatState = () => ({
  round: 1,
  initiativeSide: 'players',
  activeSide: 'players',
  isSurpriseRound: false,
  superiorityPool: 0,
  battleRules: { ...DEFAULT_BATTLE_RULES },
  combatants: [],
  log: [],
  sceneClocks: [
    { id: 'sc_1', title: '主要目標／戰場倒數', totalSegments: 6, filledSegments: 0, theme: 'red', type: 'circle' }
  ]
});

export const normalizeCombatState = (raw) => {
  if (!raw || typeof raw !== 'object') return createDefaultCombatState();
  const battleRules = {
    initiativeVariant: raw.battleRules?.initiativeVariant === true,
    pressureAndStagger: raw.battleRules?.pressureAndStagger === true,
    combatRows: raw.battleRules?.combatRows === true,
    superiority: raw.battleRules?.superiority === true,
    staggerVulnerability: STAGGER_VULNERABILITY_MODES.includes(raw.battleRules?.staggerVulnerability)
      ? raw.battleRules.staggerVulnerability
      : null
  };
  const normList = Array.isArray(raw.combatants)
    ? raw.combatants.map(normalizeCombatant).filter(Boolean)
    : [];
  const { combatants } = enforceCombatRowCollapse(normList, battleRules.combatRows);
  const initiativeSide = raw.initiativeSide === 'enemies' ? 'enemies' : 'players';
  const activeSide = raw.activeSide === 'enemies' ? 'enemies' : 'players';

  return {
    round: Math.max(1, parseInt(raw.round, 10) || 1),
    initiativeSide,
    activeSide,
    isSurpriseRound: Boolean(raw.isSurpriseRound),
    superiorityPool: clampInt(raw.superiorityPool ?? 0, -SUPERIORITY_MAX, SUPERIORITY_MAX),
    battleRules,
    combatants,
    sceneClocks: Array.isArray(raw.sceneClocks) ? raw.sceneClocks : [],
    // 第 2 階段戰鬥紀錄（結構化資料，上限 200 筆；見 damageEngine.appendCombatLog）
    log: Array.isArray(raw.log) ? raw.log.filter((e) => e && typeof e === 'object').slice(-200) : []
  };
};

/**
 * 計算參戰者當前有效四維骰面與動態 DEF / M.DEF（Core p.94–95）。
 * 玩家角色若有 rawCharData，直接走角色引擎 calculateCharacterStats 單一入口（自動處理重甲固定值 vs 輕甲靈巧加成）；
 * NPC 則依當前 DEX/INS 與基礎骰面的差值連動調整（除非於自由模式覆寫了固定防禦）。
 */
export const computeEffectiveCombatantStats = (combatant) => {
  if (!combatant) {
    return {
      attributes: { dex: 8, ins: 8, mig: 8, wlp: 8 },
      penalties: { dex: 0, ins: 0, mig: 0, wlp: 0 },
      defense: 8,
      magicDefense: 8
    };
  }

  const statuses = combatant.statusEffects || {};
  const penalties = { dex: 0, ins: 0, mig: 0, wlp: 0 };
  STATUS_AFFLICTION_ORDER.forEach((key) => {
    if (!statuses[key]) return;
    const def = STATUS_AFFLICTIONS[key];
    (def?.affectedStats || []).forEach((statKey) => {
      if (penalties[statKey] !== undefined) penalties[statKey] += 1;
    });
  });

  if (isPlayerSideCombatant(combatant) && combatant.rawCharData) {
    const simChar = {
      ...combatant.rawCharData,
      statusAfflictions: { ...statuses }
    };
    const calc = calculateCharacterStats(simChar);
    return {
      attributes: {
        dex: calc.currentDex,
        ins: calc.currentIns,
        mig: calc.currentMig,
        wlp: calc.currentWlp
      },
      penalties,
      defense: calc.def,
      magicDefense: calc.mdef
    };
  }

  const base = combatant.baseAttributes || combatant.attributes || { dex: 8, ins: 8, mig: 8, wlp: 8 };
  const eff = {
    dex: stepDownDie(base.dex, penalties.dex),
    ins: stepDownDie(base.ins, penalties.ins),
    mig: stepDownDie(base.mig, penalties.mig),
    wlp: stepDownDie(base.wlp, penalties.wlp)
  };
  const dexDiff = eff.dex - (Number(base.dex) || 8);
  const insDiff = eff.ins - (Number(base.ins) || 8);

  return {
    attributes: eff,
    penalties,
    defense: combatant.defOverridden ? combatant.defense : Math.max(0, (combatant.defense ?? 8) + dexDiff),
    magicDefense: combatant.mdefOverridden ? combatant.magicDefense : Math.max(0, (combatant.magicDefense ?? 8) + insDiff)
  };
};

/** 計算九相當前有效相性（融合【防禦】全抗性與【力竭】中性／抗性轉弱點）。 */
export const getEffectiveAffinities = (combatant, battleRules = DEFAULT_BATTLE_RULES) => {
  const base = normalizeAffinitiesMap(combatant?.affinities);
  const out = {};
  const staggered = Boolean(battleRules?.pressureAndStagger && combatant?.isStaggered);
  const guarding = Boolean(!staggered && combatant?.isGuarding);

  DAMAGE_TYPES.forEach((type) => {
    const raw = base[type] || 'normal';
    if (raw === 'abs' || raw === 'imm') {
      out[type] = raw;
      return;
    }
    if (staggered) {
      // Bestiary Vol.1 p.348：力竭時一般（-）與抗性（RS）均視為弱點（VU），所有弱點正常造成雙倍傷害
      out[type] = 'vul';
      return;
    }
    if (guarding) {
      // Core p.70 & p.92：防禦獲得全傷害類型抗性；同時具備弱點與抗性時抵銷為一般
      out[type] = raw === 'vul' ? 'normal' : 'res';
      return;
    }
    out[type] = raw;
  });
  return out;
};

/**
 * 記下本團對「力竭目標的弱點傷害」的裁定（見 DEFAULT_BATTLE_RULES.staggerVulnerability）。
 * 傳 null 可清除裁定，回到「每次遇到再問」。
 */
export const setStaggerVulnerabilityRuling = (state, mode) => {
  const next = STAGGER_VULNERABILITY_MODES.includes(mode) ? mode : null;
  return { ...state, battleRules: { ...(state.battleRules || DEFAULT_BATTLE_RULES), staggerVulnerability: next } };
};

/** 兩條規則都開啟時，才需要這個裁定。 */
export const needsStaggerVulnerabilityRuling = (battleRules) => Boolean(
  battleRules?.pressureAndStagger && battleRules?.superiority
);

/** 場上在戰敵方的最高先攻值（供標準先攻檢定難度顯示）。 */
export const getHighestEnemyInitiative = (combatants = []) => {
  const activeEnemies = combatants.filter((c) => !isPlayerSideCombatant(c) && !c.defeatedState);
  if (activeEnemies.length === 0) return 0;
  return activeEnemies.reduce((max, c) => Math.max(max, Number(c.initiative) || 0), -99);
};

/** 場上是否存在具備剩餘終結點之在戰反派（Core p.101：終結點歸零者不再視為反派）。 */
export const hasActiveVillainOnField = (combatants = []) => combatants.some((c) => (
  !isPlayerSideCombatant(c)
  && !c.defeatedState
  && c.villainTier
  && c.villainTier !== 'none'
  && (c.ultimaPoints?.current ?? 0) > 0
));

/** 公測先攻變體自動判定哪一方獲得先攻。 */
export const resolveVariantInitiativeSide = (combatants = []) => (
  hasActiveVillainOnField(combatants) ? 'enemies' : 'players'
);

export const countSideTurns = (combatants = [], side = 'players') => {
  const wantPlayer = side === 'players';
  const units = combatants.filter((c) => isPlayerSideCombatant(c) === wantPlayer && !c.defeatedState);
  const remaining = units.reduce((sum, c) => sum + (c.isStaggered ? 0 : (Number(c.turnsRemaining) || 0)), 0);
  const total = units.reduce((sum, c) => sum + (Number(c.turnsMax) || 0), 0);
  return { remaining, total, unitCount: units.length };
};

/**
 * 智慧陣營交替判定（Core p.62）：
 * 當前陣營剛完成 1 次行動後，若對面陣營尚有未動完的行動燈，自動將聚光燈切給對面；
 * 若對面已全數動完（或處於突襲輪），則留在仍有剩餘行動燈的一方。
 */
export const resolveNextActiveSide = (combatants, justActedSide, { isSurpriseRound = false } = {}) => {
  const curSide = justActedSide === 'enemies' ? 'enemies' : 'players';
  const otherSide = curSide === 'players' ? 'enemies' : 'players';
  const curCounts = countSideTurns(combatants, curSide);
  const otherCounts = countSideTurns(combatants, otherSide);

  if (isSurpriseRound) {
    return curCounts.remaining > 0 ? curSide : otherSide;
  }
  if (otherCounts.remaining > 0) return otherSide;
  if (curCounts.remaining > 0) return curSide;
  return curSide;
};

/** 消耗 1 顆行動燈（完成行動或團隊合作支援隊友）。 */
export const completeCombatantTurn = (state, instanceId, { isSupport = false } = {}) => {
  const target = state.combatants.find((c) => c.instanceId === instanceId);
  if (!target || target.defeatedState || target.isStaggered || target.turnsRemaining <= 0) {
    return state;
  }
  const actedSide = isPlayerSideCombatant(target) ? 'players' : 'enemies';
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    const rem = Math.max(0, c.turnsRemaining - 1);
    return {
      ...c,
      turnsRemaining: rem,
      hasActed: rem <= 0,
      superioritySpentThisTurn: false,
      // Core p.77：透過團隊合作支援他人時，持續至自身下回合開始的效果（防禦／掩護）立即結束
      ...(isSupport ? { isGuarding: false, coveringId: null } : {})
    };
  });

  const nextActiveSide = resolveNextActiveSide(nextCombatants, actedSide, {
    isSurpriseRound: state.isSurpriseRound
  });

  return {
    ...state,
    combatants: nextCombatants,
    activeSide: nextActiveSide
  };
};

/** 點回 1 顆已消耗的行動燈（手動反悔）。 */
export const restoreCombatantTurn = (state, instanceId) => {
  const target = state.combatants.find((c) => c.instanceId === instanceId);
  if (!target || target.defeatedState || target.isStaggered) return state;
  const max = Math.max(1, target.turnsMax || getDefaultMaxTurns(target));
  if (target.turnsRemaining >= max) return state;

  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    const rem = Math.min(max, c.turnsRemaining + 1);
    return { ...c, turnsRemaining: rem, hasActed: rem <= 0 };
  });
  return {
    ...state,
    combatants: nextCombatants,
    activeSide: isPlayerSideCombatant(target) ? 'players' : 'enemies'
  };
};

/** 本輪臨時增減行動數（例如受【停滯】減少 1 動作，或特殊技能追加回合）。 */
export const adjustCombatantTurns = (state, instanceId, delta) => {
  const d = parseInt(delta, 10) || 0;
  if (d === 0) return state;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId || c.defeatedState || c.isStaggered) return c;
    const nextMax = Math.max(0, (c.turnsMax || 0) + d);
    const nextRem = clampInt((c.turnsRemaining || 0) + d, 0, nextMax);
    return {
      ...c,
      turnsMax: nextMax,
      turnsRemaining: nextRem,
      hasActed: nextRem <= 0
    };
  });
  return { ...state, combatants: nextCombatants };
};

/** 啟動突襲開戰（Core p.82）：首輪僅突襲方擁有行動權。 */
export const startSurpriseRound = (state, ambushSide = 'players') => {
  const side = ambushSide === 'enemies' ? 'enemies' : 'players';
  const wantPlayer = side === 'players';
  const nextCombatants = state.combatants.map((c) => {
    if (c.defeatedState) return c;
    const baseMax = getDefaultMaxTurns(c);
    if (isPlayerSideCombatant(c) === wantPlayer && !c.isStaggered) {
      return { ...c, turnsMax: baseMax, turnsRemaining: baseMax, hasActed: false };
    }
    return { ...c, turnsMax: baseMax, turnsRemaining: 0, hasActed: true };
  });
  return {
    ...state,
    round: 1,
    isSurpriseRound: true,
    initiativeSide: side,
    activeSide: side,
    combatants: nextCombatants
  };
};

/**
 * 推進至下一輪（Core p.59 & Bestiary Vol.1 p.348）：
 * 1. 全體未倒下單位恢復標準行動燈。
 * 2. 處於【力竭】狀態之敵人於輪末清空承壓命刻並解除力竭；未力竭者保留已累積之承壓格數！
 * 3. 當前行動聚光燈回到本場先攻陣營。
 */
export const advanceNextRound = (state) => {
  const nextCombatants = state.combatants.map((c) => {
    if (c.defeatedState) {
      return { ...c, turnsRemaining: 0, hasActed: true, superioritySpentThisTurn: false };
    }
    const maxTurns = getDefaultMaxTurns(c);
    const wasStaggered = Boolean(c.isStaggered);
    return {
      ...c,
      turnsMax: maxTurns,
      turnsRemaining: maxTurns,
      hasActed: false,
      superioritySpentThisTurn: false,
      isStaggered: false,
      pressureClock: wasStaggered
        ? { ...c.pressureClock, filled: 0 }
        : { ...c.pressureClock }
    };
  });

  const initSide = state.initiativeSide === 'enemies' ? 'enemies' : 'players';
  const initCounts = countSideTurns(nextCombatants, initSide);
  const fallbackSide = initSide === 'players' ? 'enemies' : 'players';

  return {
    ...state,
    round: (state.round || 1) + 1,
    isSurpriseRound: false,
    activeSide: initCounts.remaining > 0 ? initSide : fallbackSide,
    combatants: nextCombatants
  };
};

/** 切換戰場四項選用規則（各自獨立可疊加）。 */
export const toggleBattleRule = (state, ruleKey) => {
  // 只有開關型規則能切換；staggerVulnerability 是二選一裁定，走 setStaggerVulnerabilityRuling。
  if (typeof DEFAULT_BATTLE_RULES[ruleKey] !== 'boolean') return state;
  const nextVal = !state.battleRules?.[ruleKey];
  const nextRules = { ...(state.battleRules || DEFAULT_BATTLE_RULES), [ruleKey]: nextVal };

  let nextCombatants = state.combatants.map((c) => {
    if (ruleKey === 'pressureAndStagger' && !nextVal && c.isStaggered) {
      const rem = c.defeatedState ? 0 : Math.max(1, c.turnsRemaining || 0);
      return { ...c, isStaggered: false, turnsRemaining: rem, hasActed: rem <= 0 };
    }
    if (ruleKey === 'pressureAndStagger' && nextVal) {
      const pMax = getPressureClockMax(c);
      return {
        ...c,
        pressureClock: { filled: clampInt(c.pressureClock?.filled ?? 0, 0, pMax), max: pMax }
      };
    }
    return c;
  });

  let collapsed = false;
  if (ruleKey === 'combatRows' && nextVal) {
    const res = enforceCombatRowCollapse(nextCombatants, true);
    nextCombatants = res.combatants;
    collapsed = res.collapsed;
  }

  let nextInitSide = state.initiativeSide;
  let nextActiveSide = state.activeSide;
  if (ruleKey === 'initiativeVariant' && nextVal) {
    nextInitSide = resolveVariantInitiativeSide(nextCombatants);
    if (state.round === 1) nextActiveSide = nextInitSide;
  }

  return {
    state: {
      ...state,
      battleRules: nextRules,
      initiativeSide: nextInitSide,
      activeSide: nextActiveSide,
      combatants: nextCombatants
    },
    rowCollapsed: collapsed
  };
};

/** 設定玩家陣營前後排位置，並自動執行防線崩潰檢查。 */
export const setCombatantRow = (state, instanceId, targetRow) => {
  const row = targetRow === 'back' ? 'back' : 'front';
  const mapped = state.combatants.map((c) => {
    if (c.instanceId !== instanceId || !isPlayerSideCombatant(c)) return c;
    return {
      ...c,
      row,
      // Playtest p.41：後排角色不能掩護他人
      coveringId: row === 'back' ? null : c.coveringId
    };
  });
  const { combatants, collapsed } = enforceCombatRowCollapse(mapped, state.battleRules?.combatRows);
  return {
    state: { ...state, combatants },
    rowCollapsed: collapsed
  };
};

/**
 * 增減【優勢點】（Core p.83）：
 * 正值代表玩家方持有（+1 ~ +5），負值代表敵方持有（-1 ~ -5）。
 * 當一方獲得 1 點時，若對方目前持有優勢點，改為抵銷對方 1 點（自然等同於 +1 或 -1 步進！）。
 */
export const gainSuperiorityPoint = (state, side = 'players', amount = 1) => {
  const step = Math.max(0, parseInt(amount, 10) || 0);
  if (step === 0) return state;
  const dir = side === 'enemies' ? -1 : 1;
  const nextPool = clampInt((state.superiorityPool || 0) + dir * step, -SUPERIORITY_MAX, SUPERIORITY_MAX);
  return { ...state, superiorityPool: nextPool };
};

/** 消耗 1 點優勢點為指定角色本回合追加 1 次行動（Core p.83：每人每回合限消耗 1 點）。 */
export const spendSuperiorityPoint = (state, instanceId) => {
  const target = state.combatants.find((c) => c.instanceId === instanceId);
  if (!target || target.defeatedState || target.isStaggered || target.superioritySpentThisTurn) {
    return { state, ok: false, reason: '此角色本回合無法再消耗優勢點' };
  }
  const isPlayer = isPlayerSideCombatant(target);
  const pool = state.superiorityPool || 0;
  if (isPlayer && pool <= 0) return { state, ok: false, reason: '玩家方目前沒有優勢點' };
  if (!isPlayer && pool >= 0) return { state, ok: false, reason: '敵方目前沒有優勢點' };

  const nextPool = isPlayer ? pool - 1 : pool + 1;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    const nextMax = (c.turnsMax || 1) + 1;
    const nextRem = (c.turnsRemaining || 0) + 1;
    return {
      ...c,
      turnsMax: nextMax,
      turnsRemaining: nextRem,
      hasActed: false,
      superioritySpentThisTurn: true
    };
  });

  return {
    state: { ...state, superiorityPool: nextPool, combatants: nextCombatants },
    ok: true
  };
};

/**
 * 更新精英／冠位之【承壓命刻】格數（Bestiary Vol.1 p.347–348）：
 * 填滿瞬間立即觸發【力竭破防】：清空本輪剩餘行動燈、破除防禦與掩護、飛行強制墜地！
 */
export const setPressureClockFilled = (state, instanceId, nextFilled) => {
  let triggeredStagger = false;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    const max = getPressureClockMax(c);
    if (max <= 0) return c;
    const filled = clampInt(nextFilled, 0, max);
    const nowStaggered = filled >= max;
    if (nowStaggered && !c.isStaggered) {
      triggeredStagger = true;
      return {
        ...c,
        pressureClock: { filled, max },
        isStaggered: true,
        turnsRemaining: 0,
        hasActed: true,
        isGuarding: false,
        coveringId: null,
        isFlying: false
      };
    }
    return {
      ...c,
      pressureClock: { filled, max },
      isStaggered: nowStaggered ? c.isStaggered : false
    };
  });

  return {
    state: { ...state, combatants: nextCombatants },
    triggeredStagger
  };
};

/** 在戰鬥卡上直接切換敵人的武器施壓點設定。 */
export const toggleCombatantPressurePoint = (state, instanceId, category) => {
  if (!PRESSURE_WEAPON_CATEGORIES.includes(category)) return state;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    const cur = normalizePressurePoints(c.pressurePoints);
    const next = cur.includes(category) ? cur.filter((x) => x !== category) : [...cur, category];
    return { ...c, pressurePoints: next };
  });
  return { ...state, combatants: nextCombatants };
};

/** 切換六大狀態異常（含物種／裝備狀態免疫防呆檢查）。 */
export const toggleCombatantStatus = (state, instanceId, statusKey) => {
  if (!STATUS_AFFLICTION_ORDER.includes(statusKey)) return { state, blockedByImmunity: false };
  const target = state.combatants.find((c) => c.instanceId === instanceId);
  if (!target) return { state, blockedByImmunity: false };

  const isCurrentlyActive = Boolean(target.statusEffects?.[statusKey]);
  const statusDef = STATUS_AFFLICTIONS[statusKey];
  const statusName = statusDef?.name || statusKey;

  if (!isCurrentlyActive && Array.isArray(target.statusImmunities) && target.statusImmunities.includes(statusName)) {
    return { state, blockedByImmunity: true, statusName };
  }

  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    return {
      ...c,
      statusEffects: {
        ...c.statusEffects,
        [statusKey]: !isCurrentlyActive
      }
    };
  });

  return { state: { ...state, combatants: nextCombatants }, blockedByImmunity: false, statusName };
};

/**
 * 設定【防禦】與【掩護對象】（Core p.70 & Playtest p.41）：
 * 1. 後排角色無法掩護他人；
 * 2. 不能掩護自己，也不能掩護「已經正在掩護別人」的角色。
 */
export const setCombatantGuard = (state, instanceId, { isGuarding, coveringId = null }) => {
  const actor = state.combatants.find((c) => c.instanceId === instanceId);
  if (!actor || actor.isStaggered || actor.defeatedState) return { state, error: '目前狀態無法執行防禦' };

  let validCoverId = isGuarding ? (coveringId || null) : null;
  if (validCoverId) {
    if (state.battleRules?.combatRows && actor.row === 'back') {
      return { state, error: '處於後排時無法掩護其他角色' };
    }
    if (validCoverId === instanceId) {
      validCoverId = null;
    } else {
      const coverTarget = state.combatants.find((c) => c.instanceId === validCoverId);
      if (!coverTarget || coverTarget.coveringId) {
        return { state, error: '無法掩護已經在掩護他人的角色' };
      }
    }
  }

  const nextCombatants = state.combatants.map((c) => (
    c.instanceId === instanceId
      ? { ...c, isGuarding: Boolean(isGuarding), coveringId: validCoverId }
      : c
  ));
  return { state: { ...state, combatants: nextCombatants }, error: null };
};

export const clearCombatantGuard = (state, instanceId) => {
  const nextCombatants = state.combatants.map((c) => (
    c.instanceId === instanceId ? { ...c, isGuarding: false, coveringId: null } : c
  ));
  return { ...state, combatants: nextCombatants };
};

export const toggleCombatantFlying = (state, instanceId) => {
  const nextCombatants = state.combatants.map((c) => (
    c.instanceId === instanceId && !c.isStaggered
      ? { ...c, isFlying: !c.isFlying }
      : c
  ));
  return { ...state, combatants: nextCombatants };
};

export const addCombatantTempTag = (state, instanceId, rawTag) => {
  const tag = typeof rawTag === 'string' ? rawTag.trim() : '';
  if (!tag) return state;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    if ((c.tempTags || []).includes(tag)) return c;
    return { ...c, tempTags: [...(c.tempTags || []), tag] };
  });
  return { ...state, combatants: nextCombatants };
};

export const removeCombatantTempTag = (state, instanceId, tagText) => {
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    return { ...c, tempTags: (c.tempTags || []).filter((t) => t !== tagText) };
  });
  return { ...state, combatants: nextCombatants };
};

/**
 * 反派消耗 1 點【終結點】（Core p.101）：
 * - 'escape'：安全撤離戰場（標記 defeatedState: 'escaped'，清除行動燈）
 * - 'reroll'：援引特質重擲檢定（扣 1 點終結點）
 * - 'recovery'：重整態勢（花 1 動作扣 1 終結點，解除全部六大異常並恢復 50 MP）
 */
export const spendVillainUltima = (state, instanceId, actionType) => {
  const target = state.combatants.find((c) => c.instanceId === instanceId);
  const curUp = target?.ultimaPoints?.current ?? 0;
  if (!target || curUp <= 0) return { state, ok: false };

  let nextState = state;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    const nextUp = Math.max(0, curUp - 1);
    if (actionType === 'escape') {
      return {
        ...c,
        ultimaPoints: { ...c.ultimaPoints, current: nextUp },
        defeatedState: 'escaped',
        turnsRemaining: 0,
        hasActed: true,
        isGuarding: false,
        coveringId: null
      };
    }
    if (actionType === 'recovery') {
      const nextMp = Math.min(c.mp.max, (c.mp.current ?? 0) + 50);
      const nextRem = Math.max(0, (c.turnsRemaining || 0) - 1);
      return {
        ...c,
        ultimaPoints: { ...c.ultimaPoints, current: nextUp },
        mp: { ...c.mp, current: nextMp },
        statusEffects: normalizeStatusEffects({}),
        turnsRemaining: nextRem,
        hasActed: nextRem <= 0
      };
    }
    return {
      ...c,
      ultimaPoints: { ...c.ultimaPoints, current: nextUp }
    };
  });

  nextState = { ...state, combatants: nextCombatants };
  if (actionType === 'recovery' && (target.turnsRemaining || 0) > 0) {
    nextState = {
      ...nextState,
      activeSide: resolveNextActiveSide(nextCombatants, isPlayerSideCombatant(target) ? 'players' : 'enemies', {
        isSurpriseRound: state.isSurpriseRound
      })
    };
  }
  return { state: nextState, ok: true };
};

/**
 * 反派升級（Escalation，Core p.102）：
 * 次要反派（5）➔ 主要反派（10）➔ 最終反派（15）；
 * 立即重滿新位階之終結點、解除倒下狀態，並為場上全體玩家角色各 +1 點物語點！
 */
export const escalateVillain = (state, instanceId) => {
  const target = state.combatants.find((c) => c.instanceId === instanceId);
  if (!target) return { state, ok: false };
  const nextTier = target.villainTier === 'minor'
    ? 'major'
    : target.villainTier === 'major'
      ? 'supreme'
      : target.villainTier === 'none'
        ? 'minor'
        : null;
  if (!nextTier) return { state, ok: false };

  const newUp = VILLAIN_TIERS[nextTier].up;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId === instanceId) {
      return {
        ...c,
        villainTier: nextTier,
        ultimaPoints: { current: newUp, max: newUp },
        defeatedState: c.defeatedState === 'surrendered' ? null : c.defeatedState
      };
    }
    if (isPlayerSideCombatant(c)) {
      return { ...c, fabulaPoints: (c.fabulaPoints ?? 3) + 1 };
    }
    return c;
  });

  return { state: { ...state, combatants: nextCombatants }, ok: true, nextTier, newUp };
};

/** 反派登場時一鍵發放全體玩家 1 點物語點（Core p.103）。 */
export const grantPartyFabulaPoint = (state, amount = 1) => {
  const add = Math.max(1, parseInt(amount, 10) || 1);
  const nextCombatants = state.combatants.map((c) => (
    isPlayerSideCombatant(c)
      ? { ...c, fabulaPoints: Math.max(0, (c.fabulaPoints ?? 3) + add) }
      : c
  ));
  return { ...state, combatants: nextCombatants };
};

/** 設定 0 HP 倒下結算狀態（投降／犧牲／撤離／擊倒，或解除重返戰場），並重檢前後排防線。 */
export const setCombatantDefeatedState = (state, instanceId, outcome = null) => {
  const mapped = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) {
      return outcome && c.coveringId === instanceId ? { ...c, coveringId: null } : c;
    }
    if (!outcome) {
      const rem = Math.min(c.turnsMax || 1, Math.max(0, c.turnsRemaining || 0));
      return { ...c, defeatedState: null, hasActed: rem <= 0 };
    }
    return {
      ...c,
      defeatedState: outcome,
      turnsRemaining: 0,
      hasActed: true,
      isGuarding: false,
      coveringId: null,
      isFlying: false
    };
  });
  const { combatants, collapsed } = enforceCombatRowCollapse(mapped, state.battleRules?.combatRows);
  return { state: { ...state, combatants }, rowCollapsed: collapsed };
};

/** 結束衝突一鍵清理場景暫時狀態（保留六大狀態異常，Core p.77 & p.95）。 */
export const clearConflictSceneStates = (state) => {
  const nextCombatants = state.combatants.map((c) => {
    const maxTurns = getDefaultMaxTurns(c);
    return {
      ...c,
      row: isPlayerSideCombatant(c) ? 'front' : null,
      isGuarding: false,
      coveringId: null,
      isFlying: false,
      tempTags: [],
      isStaggered: false,
      pressureClock: { ...(c.pressureClock || { max: 0 }), filled: 0 },
      turnsMax: maxTurns,
      turnsRemaining: maxTurns,
      hasActed: false,
      superioritySpentThisTurn: false,
      defeatedState: c.defeatedState === 'surrendered' ? null : c.defeatedState
    };
  });
  return {
    ...state,
    round: 1,
    isSurpriseRound: false,
    superiorityPool: 0,
    combatants: nextCombatants
  };
};

/** 敵方情報揭露控制（7+ / 10+ / 13+ / all 及單項切換）。 */
export const setEnemyRevealTier = (state, instanceId, tier) => {
  if (!REVEAL_TIERS.includes(tier)) return state;
  const nextCombatants = state.combatants.map((c) => (
    c.instanceId === instanceId ? { ...c, revealTier: tier } : c
  ));
  return { ...state, combatants: nextCombatants };
};

export const toggleRevealAffinity = (state, instanceId, dmgType) => {
  if (!DAMAGE_TYPES.includes(dmgType)) return state;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    const cur = c.revealedAffinities || {};
    return { ...c, revealedAffinities: { ...cur, [dmgType]: !cur[dmgType] } };
  });
  return { ...state, combatants: nextCombatants };
};

export const toggleRevealPressurePoint = (state, instanceId, category) => {
  if (!PRESSURE_WEAPON_CATEGORIES.includes(category)) return state;
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    const cur = c.revealedPressurePoints || {};
    return { ...c, revealedPressurePoints: { ...cur, [category]: !cur[category] } };
  });
  return { ...state, combatants: nextCombatants };
};

export const toggleRevealSkill = (state, instanceId, skillId) => {
  const nextCombatants = state.combatants.map((c) => {
    if (c.instanceId !== instanceId) return c;
    return {
      ...c,
      skills: (c.skills || []).map((sk) => (
        sk.id === skillId ? { ...sk, isRevealed: !sk.isRevealed } : sk
      ))
    };
  });
  return { ...state, combatants: nextCombatants };
};

const tierMeets = (currentTier, requiredNum) => {
  if (currentTier === 'all') return true;
  const n = Number(currentTier) || 0;
  return n >= requiredNum;
};

/**
 * 依據觀看者身分（GM 全知 vs 玩家迷霧視角）投影參戰者可見資訊（Core p.319）：
 * - 未公開（0）：名稱、頭像、危機警示、異常狀態、跨回合標記、行動燈、無數字血量比例。
 * - 7+ 體質：公開階級、物種、HP 與 MP 具體數字。
 * - 10+ 相性與能力：公開特質、四維骰面、DEF / M.DEF、全部九相相性、全部武器施壓點。
 * - 13+ 招式：公開基本攻擊與咒語（特殊規則與其餘行動需全公開或單點眼睛公開）。
 */
export const projectCombatantForViewer = (combatant, { isGmView = true, battleRules = DEFAULT_BATTLE_RULES } = {}) => {
  if (!combatant) return null;
  const isPlayer = isPlayerSideCombatant(combatant);
  const fullAccess = Boolean(isGmView || isPlayer || combatant.revealTier === 'all');
  const tier = combatant.revealTier ?? 0;

  const showTier7 = fullAccess || tierMeets(tier, 7);
  const showTier10 = fullAccess || tierMeets(tier, 10);
  const showTier13 = fullAccess || tierMeets(tier, 13);

  const effectiveStats = computeEffectiveCombatantStats(combatant);
  const effectiveAffinities = getEffectiveAffinities(combatant, battleRules);

  const visibleAffinities = {};
  DAMAGE_TYPES.forEach((type) => {
    const unlocked = showTier10 || Boolean(combatant.revealedAffinities?.[type]);
    visibleAffinities[type] = unlocked ? effectiveAffinities[type] : 'unknown';
  });

  const allPressure = normalizePressurePoints(combatant.pressurePoints);
  const visiblePressurePoints = showTier10
    ? allPressure
    : allPressure.filter((cat) => Boolean(combatant.revealedPressurePoints?.[cat]));
  const hiddenPressureCount = Math.max(0, allPressure.length - visiblePressurePoints.length);

  const visibleSkills = (combatant.skills || []).filter((sk) => {
    if (fullAccess || sk.isRevealed) return true;
    if (showTier13 && (sk.category === 'attack' || sk.category === 'spell')) return true;
    return false;
  });

  return {
    isPlayer,
    fullAccess,
    showRankAndSpecies: showTier7,
    showHpMpNumbers: showTier7,
    showStatsAndDef: showTier10,
    showAllAffinities: showTier10,
    showAttackAndSpells: showTier13,
    effectiveStats,
    effectiveAffinities,
    visibleAffinities,
    visiblePressurePoints,
    hiddenPressureCount,
    visibleSkills
  };
};
