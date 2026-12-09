/**
 * 跑團畫面「生命值／魔力值快速增減」的判定（2026-12-09）。
 *
 * 為什麼：GM 喊「你受到 17 點傷害」時，原本只能按 17 下 −，或自己心算 65−17 再填回去。
 * 現在有兩條捷徑：固定快捷鍵（±1／±5／±10），以及「輸入點數 ➔ 按受傷／回復」。
 *
 * 判定抽成純函式是因為它們都藏在 onClick 裡，SSR 測不到。
 * 夾制（不低於 0、不超過上限）仍由呼叫端的 adjustHp／adjustMp 負責，這裡不重寫一份。
 */

/** 快捷鍵的增減量，依畫面由左到右排列。 */
export const QUICK_VITAL_STEPS = [-10, -5, -1, 1, 5, 10];

/**
 * 把輸入框的文字解析成「點數」：只接受正整數。
 * 方向由玩家按的按鈕決定（受傷／回復），所以這裡刻意不接受正負號，
 * 免得「輸入 -5 再按受傷」變成回復 5 點這種反直覺結果。
 *
 * @returns {number | null} 正整數；空白、非數字、0、負數、小數一律回傳 null
 */
export const parseVitalAmount = (raw) => {
  const text = String(raw ?? '').trim();
  if (!/^\d+$/.test(text)) return null;
  const n = Number(text);
  return n > 0 ? n : null;
};

/**
 * 輸入框 ＋ 方向按鈕 ➔ 要交給 onDelta 的增減量。
 *
 * @param {string} raw 輸入框內容
 * @param {'down' | 'up'} direction down＝受傷／消耗，up＝回復
 * @returns {number | null} 無法解析時回傳 null（呼叫端不做任何事）
 */
export const vitalDeltaFromInput = (raw, direction) => {
  const amount = parseVitalAmount(raw);
  if (amount === null) return null;
  return direction === 'down' ? -amount : amount;
};

/** 快捷鍵上的字：負數用全形減號「−」，正數用全形加號「＋」，與既有步進器一致。 */
export const formatQuickStep = (step) => (step < 0 ? `−${Math.abs(step)}` : `＋${step}`);
