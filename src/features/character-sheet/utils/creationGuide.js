import { resolveCreationRules, classCountRange } from '../data/creationRules';

/**
 * 創角步驟清單在「還沒按過完成創角」時的灰字導引（2026-12-08 GM 裁定）。
 *
 * 為什麼要分兩種狀態：新卡一建立就顯示「2 項必須修正、8 項提醒」與一排紅點，
 * 新手還沒動手就像被扣分。按下「完成創角」之前，每一步只說「這一步要填什麼」；
 * 按過之後才換成 validateCharacter 的缺漏訊息與紅橘點。
 *
 * 第 2 步的職業數與起始等級跟著開卡規則走（classCountRange 是唯一入口）。
 * 第 5 步只有在三個開放項目全關時才說「可以跳過」；有開放項目時回傳 null，
 * 由呼叫端沿用原本的步驟訊息。
 *
 * @param {number} stepId 1~6
 * @param {object} rules creationRules（可為 diff，會先 resolve）
 * @param {{ stepFiveHasContent?: boolean }} [opts]
 * @returns {string|null}
 */
export const creationStepGuide = (stepId, rules, { stepFiveHasContent = false } = {}) => {
  const r = resolveCreationRules(rules);
  switch (stepId) {
    case 1: return '身份、主題、故鄉';
    case 2: return `選 ${classCountRange(r)} 個職業，分配 ${r.startingLevel} 級`;
    case 3: return '分配四項屬性骰';
    case 4: return '買裝備，再擲起始資金';
    case 5: return stepFiveHasContent ? null : '本團沒有開放，可以跳過';
    case 6: return '取名字、寫背景';
    default: return null;
  }
};
