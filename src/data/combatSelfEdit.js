/**
 * 玩家在戰鬥輪次裡改「自己的角色」（2026-12-09，GM 裁定：玩家可改自己角色的數值）。
 *
 * 戰鬥資料整份只有 GM 能寫；玩家只能透過伺服器的 /api/techou/combat/self 換掉自己那位參戰者，
 * 而且回合與站位等 GM 掌控的欄位一律沿用伺服器上的值。
 *
 * 欄位清單與伺服器 `server/pb_hooks/utils.js` 必須一致（tests/cloudSync.test.mjs 比對兩邊原始碼）；
 * 來源是 characterEngine.js 的 syncCharacterToActiveCombat「同步角色卡時保留的欄位」。
 */
import { fingerprint } from './fingerprint.js';

export const GM_CONTROLLED_FIELDS = Object.freeze([
  'instanceId', 'sourceId', 'sourceType',
  'turnsMax', 'turnsRemaining', 'hasActed',
  'row', 'isGuarding', 'coveringId', 'isFlying',
  'tempTags', 'defeatedState', 'superioritySpentThisTurn',
]);

/** 玩家送來的參戰者，蓋上伺服器既有的 GM 欄位。 */
export const mergeOwnCombatant = (existing, incoming) => {
  const merged = { ...incoming };
  GM_CONTROLLED_FIELDS.forEach((k) => {
    if (Object.prototype.hasOwnProperty.call(existing, k)) merged[k] = existing[k];
    else delete merged[k];
  });
  return merged;
};

const isCharacterCombatant = (c) => Boolean(c && c.sourceType === 'character' && c.sourceId);

/**
 * 比對伺服器與本機的戰鬥資料，算出玩家「能送的」與「會被退回的」。
 * @param {{serverData:object, localData:object, isMine:(charId:string)=>boolean}} p
 * @returns {{patches:object[], expected:object, hasDisallowed:boolean}}
 *   patches：要送給 /combat/self 的參戰者（每位自己的角色一筆）
 *   expected：只套用允許的修改後，戰鬥資料應有的樣子
 *   hasDisallowed：本機還改了別的（別人的角色、回合數、GM 欄位…），那些會被退回
 */
export const planCombatEdit = ({ serverData, localData, isMine }) => {
  const server = serverData && typeof serverData === 'object' ? serverData : {};
  const local = localData && typeof localData === 'object' ? localData : {};
  const serverList = Array.isArray(server.combatants) ? server.combatants : [];
  const localList = Array.isArray(local.combatants) ? local.combatants : [];
  const patches = [];
  const expectedList = serverList.map((sc) => {
    if (!isCharacterCombatant(sc) || !isMine(sc.sourceId)) return sc;
    const lc = localList.find((c) => isCharacterCombatant(c) && c.sourceId === sc.sourceId);
    if (!lc) return sc;
    const merged = mergeOwnCombatant(sc, lc);
    if (fingerprint(merged) === fingerprint(sc)) return sc;
    patches.push(lc);
    return merged;
  });
  const expected = { ...server, combatants: expectedList };
  return { patches, expected, hasDisallowed: fingerprint(expected) !== fingerprint(local) };
};
