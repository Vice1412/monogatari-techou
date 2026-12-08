/**
 * 戰鬥輪次第 2 階段：遭遇組、終結點跨場延續、快速單位存入 NPC 名冊。全部為純函式。
 *
 * - 遭遇組：把「目前敵方」存成一組，下次一鍵整組上場。
 *     NPC 名冊來的成員只記 NPC id（上場時照名冊最新資料重新匯出，名冊改了遭遇組跟著變）；
 *     快速單位沒有名冊可查，直接存一份去掉戰鬥中狀態的快照。
 * - 終結點延續（核心 p.101）：反派不能自行補回終結點，只有升級時重滿。
 *     所以衝突結束時把剩下的終結點寫回 NPC 名冊（`ultimaRemaining` ＋ 當時的反派等級
 *     `ultimaTier`），下次上場照存下的數字，而不是重新滿格。
 *     反派等級在工坊被改過（ultimaTier 對不上）就視為新的反派，重新滿格。
 * - 快速單位存入名冊：HP／MP／先攻／防禦／魔防無法由公式反推，改用工坊既有的
 *   「數值覆寫」欄位原樣保存，其餘欄位用工坊的新 NPC 預設值。
 */
import { createNewNPC, resolveStoredUltima } from '../../npc-workshop/utils/npcEngine';
import { isPlayerSideCombatant } from './combatEngine';

const newId = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
const stripSuffix = (name) => String(name || '').replace(/\s[A-Z]$/, '');

// ── 遭遇組 ─────────────────────────────────────────────────

/** 快照只留「這隻怪長什麼樣」，戰鬥中的狀態（受傷、行動、防禦、力竭）全部還原。 */
const toQuickSnapshot = (c) => {
  const { instanceId, ...rest } = c; // eslint-disable-line no-unused-vars
  const turnsMax = c.turnsMax || 1;
  return {
    ...rest,
    name: stripSuffix(c.name),
    hp: { ...c.hp, current: c.hp?.max ?? c.hp?.current ?? 1 },
    mp: { ...c.mp, current: c.mp?.max ?? c.mp?.current ?? 0 },
    ultimaPoints: { current: c.ultimaPoints?.max ?? 0, max: c.ultimaPoints?.max ?? 0 },
    turnsRemaining: turnsMax,
    hasActed: false,
    isGuarding: false,
    coveringId: null,
    isFlying: false,
    tempTags: [],
    statusEffects: { slow: false, dazed: false, weak: false, shaken: false, enraged: false, poisoned: false },
    pressureClock: { filled: 0, max: c.pressureClock?.max ?? 0 },
    isStaggered: false,
    revealTier: 0,
    revealedAffinities: {},
    revealedPressurePoints: {},
    defeatedState: null,
    skills: (c.skills || []).map((sk) => ({ ...sk, isRevealed: false })),
  };
};

/** 由場上敵方建立一個遭遇組；沒有敵方時回傳 null。 */
export const createEncounterGroup = (name, combatants) => {
  const enemies = (Array.isArray(combatants) ? combatants : []).filter((c) => c && !isPlayerSideCombatant(c));
  if (enemies.length === 0) return null;
  const members = enemies.map((c) => (
    c.sourceType === 'npc' && c.sourceId
      ? { kind: 'npc', npcId: c.sourceId, name: stripSuffix(c.name) }
      : { kind: 'snapshot', name: stripSuffix(c.name), combatant: toQuickSnapshot(c) }
  ));
  const fallback = members.map((m) => m.name).join('、');
  return {
    id: newId('enc'),
    name: String(name || '').trim() || fallback,
    members,
    createdAt: new Date().toISOString(),
  };
};

/**
 * 把遭遇組展開成一批可上場的參戰者。
 * NPC 已從名冊刪除的成員會跳過，並回報在 missing 裡。
 */
export const expandEncounterGroup = (group, npcLibrary, exportNpc) => {
  const lib = Array.isArray(npcLibrary) ? npcLibrary : [];
  const out = [];
  const missing = [];
  (group?.members || []).forEach((m) => {
    if (m.kind === 'npc') {
      const npc = lib.find((n) => n.id === m.npcId);
      if (!npc) { missing.push(m.name); return; }
      out.push(exportNpc(npc));
      return;
    }
    if (m.kind === 'snapshot' && m.combatant) {
      out.push({ ...m.combatant, instanceId: newId('comb') });
    }
  });
  return { combatants: out, missing };
};

export const normalizeEncounterGroups = (raw) => (Array.isArray(raw) ? raw : [])
  .filter((g) => g && typeof g === 'object' && typeof g.id === 'string' && Array.isArray(g.members));

// ── 終結點延續 ──────────────────────────────────────────────

// 名冊 NPC 上場時的終結點換算放在 npcEngine.resolveStoredUltima（匯出 NPC 時就要用）。
export { resolveStoredUltima };

/**
 * 衝突結束：把場上「從 NPC 名冊來的反派」剩下的終結點寫回名冊。
 * 同一個反派在場上不只一隻時取最少的那個（保守，避免多算）。
 * @returns {{ library: Array, names: string[] }} names：有寫回的反派名字（給提示用）
 */
export const carryOverVillainUltima = (npcLibrary, combatants) => {
  const lib = Array.isArray(npcLibrary) ? npcLibrary : [];
  const remaining = new Map();
  (Array.isArray(combatants) ? combatants : []).forEach((c) => {
    if (!c || c.sourceType !== 'npc' || !c.sourceId) return;
    if (!c.villainTier || c.villainTier === 'none') return;
    const cur = Math.max(0, Number(c.ultimaPoints?.current) || 0);
    const prev = remaining.get(c.sourceId);
    if (!prev || cur < prev.current) remaining.set(c.sourceId, { current: cur, tier: c.villainTier });
  });
  if (remaining.size === 0) return { library: lib, names: [] };
  const names = [];
  const library = lib.map((npc) => {
    const hit = remaining.get(npc.id);
    if (!hit) return npc;
    names.push(npc.name);
    return { ...npc, ultimaRemaining: hit.current, ultimaTier: hit.tier };
  });
  return { library, names };
};

// ── 快速單位存入 NPC 名冊 ───────────────────────────────────

export const quickCombatantToNpc = (c) => {
  const base = createNewNPC();
  const numOrBlank = (v) => (Number.isFinite(Number(v)) ? Number(v) : '');
  return {
    ...base,
    name: stripSuffix(c?.name) || base.name,
    faction: c?.faction || base.faction,
    tags: [],
    traits: '',
    tactics: '',
    level: Math.max(1, parseInt(c?.level, 10) || 5),
    rank: ['士兵', '精英', '冠位'].includes(c?.rank) ? c.rank : '士兵',
    championMultiplier: Math.max(1, parseInt(c?.championMultiplier, 10) || 1),
    villainTier: c?.villainTier || 'none',
    selectedSpeciesId: null,
    speciesConfig: {},
    affinities: { ...base.affinities, ...(c?.affinities || {}) },
    overrideEnabled: true,
    overrides: {
      hp: numOrBlank(c?.hp?.max),
      mp: numOrBlank(c?.mp?.max),
      init: numOrBlank(c?.initiative),
      def: numOrBlank(c?.defense),
      mdef: numOrBlank(c?.magicDefense),
    },
  };
};
