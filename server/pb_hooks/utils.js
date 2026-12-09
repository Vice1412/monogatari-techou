// 《物語手帳》聯機後端：hook 共用工具（由各 handler 內 require 載入）

// 去掉容易看錯的 0/O/1/I/L
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// 參戰者身上由 GM 掌控的欄位：玩家更新自己的角色時，這些一律沿用伺服器上的值。
// 與前端 `src/data/combatSelfEdit.js` 的 GM_CONTROLLED_FIELDS 必須一致（tests/cloudSync.test.mjs 會比對）；
// 來源是 characterEngine.js 的 syncCharacterToActiveCombat「同步角色卡時保留的欄位」。
const GM_CONTROLLED_FIELDS = [
  'instanceId', 'sourceId', 'sourceType',
  'turnsMax', 'turnsRemaining', 'hasActed',
  'row', 'isGuarding', 'coveringId', 'isFlying',
  'tempTags', 'defeatedState', 'superioritySpentThisTurn',
];

module.exports = {
  GM_CONTROLLED_FIELDS,

  mergeOwnCombatant: (existing, incoming) => {
    const merged = Object.assign({}, incoming);
    GM_CONTROLLED_FIELDS.forEach((k) => {
      if (Object.prototype.hasOwnProperty.call(existing, k)) merged[k] = existing[k];
      else delete merged[k];
    });
    return merged;
  },

  newCode: (len) => $security.randomStringWithAlphabet(len, ALPHABET),

  isMember: (app, campaignId, deviceId) => {
    try {
      app.findFirstRecordByFilter('members', 'campaign = {:c} && device = {:d}', { c: campaignId, d: deviceId });
      return true;
    } catch (err) {
      return false;
    }
  },
};
