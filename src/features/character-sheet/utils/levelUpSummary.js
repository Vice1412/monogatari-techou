/**
 * 升級慶祝頁的內容（2026-12-09，使用者確認用字）。
 *
 * 純函式：比較升級前後的角色，說出「這一級拿到了什麼」。
 * 不判斷規則——升不升得了由 `applyLevelUp` 決定；它沒升（回傳原角色），這裡就回 null，不慶祝。
 */
import { getCharacterLevel } from './characterEngine';

const skillSl = (skills, name) => (skills || []).find((s) => s.name === name)?.sl || 0;

/**
 * @param {object} before 升級前的角色
 * @param {object} after  `applyLevelUp` 的結果
 * @param {{ className?: string, skillName: string, isNewClass?: boolean, mnemosphereId?: string }} pick
 * @returns {{ level: number, lines: string[] } | null}
 */
export const buildLevelUpSummary = (before, after, { className, skillName, isNewClass = false, mnemosphereId = null } = {}) => {
  if (!before || !after) return null;
  const from = getCharacterLevel(before);
  const to = getCharacterLevel(after);
  if (!(to > from)) return null;

  const lines = [`Lv ${from} ➔ Lv ${to}`, 'HP 上限 +1、MP 上限 +1'];

  if (mnemosphereId) {
    const m = (after.technospheres?.mnemospheres || []).find((x) => x.id === mnemosphereId);
    lines.push(`職業魔石：${m?.className || className || ''}`);
  } else if (isNewClass) {
    lines.push(`新職業：${className} Lv 1（${skillName}）`);
  } else {
    const findSkills = (char) => (char.classes || []).find((c) => c.className === className)?.skills;
    const oldSl = skillSl(findSkills(before), skillName);
    const newSl = skillSl(findSkills(after), skillName);
    lines.push(oldSl > 0 ? `${skillName} SL${oldSl} ➔ SL${newSl}` : `${skillName} SL${newSl}`);
  }
  return { level: to, lines };
};
