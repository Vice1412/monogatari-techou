/**
 * 擲骰的「表現」判定（2026-12-09，使用者確認效果與用字）。
 * 只管畫面怎麼呈現，不碰規則：大成功／大失敗的判定仍以 `computeRollOutcome` 為唯一權威。
 * 抽成純函式是因為它們藏在事件與計時器裡，SSR 測不到。
 */

/** 骰子亂跳的總時長與每一跳的間隔（毫秒）。 */
export const ROLL_ANIMATION_MS = 450;
export const ROLL_TICK_MS = 60;

/** 使用者開了「減少動態效果」就不亂跳，直接出結果。 */
export const rollAnimationMs = (reducedMotion) => (reducedMotion ? 0 : ROLL_ANIMATION_MS);

/** 讀系統的「減少動態效果」設定；沒有 matchMedia（SSR、舊瀏覽器）時當成沒開。 */
export const prefersReducedMotion = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** 亂跳時顯示的假骰面：1 到 sides 之間。 */
export const randomFace = (sides, rand = Math.random) => Math.floor(rand() * sides) + 1;

/**
 * 結果框要蓋哪一枚印章。
 * @returns {{ text: string, tone: 'seal'|'warn' } | null}
 */
export const rollStampFor = (outcome) => {
  if (!outcome) return null;
  if (outcome.isCritical) return { text: '大成功', tone: 'seal' };
  if (outcome.isFumble) return { text: '大失敗', tone: 'warn' };
  return null;
};
