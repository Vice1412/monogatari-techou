/**
 * 跑團畫面「生命值／魔力值快速增減」＋「屬性擲骰提示」護欄（2026-12-09）。
 *
 * 執行：`npm run test:quickvital`（已納入 `npm test` 串接）
 *
 * 守四件事：
 *   A. 純函式：輸入框只收正整數；方向只由按鈕決定（輸入 -5 不會變成回復）
 *   B. 元件：六顆快捷鍵依序存在、輸入框與兩顆方向鈕帶對用字
 *   C. 跑團畫面真的掛上了（HP 用「受傷」、MP 用「消耗」），而不是只有元件存在
 *   D. 屬性區有常駐的擲骰提示，且四張屬性卡都有骰子圖示
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import QuickVitalAdjust from '../src/features/character-sheet/components/QuickVitalAdjust.jsx';
import CharacterPlayHUD from '../src/features/character-sheet/components/CharacterPlayHUD.jsx';
import {
  QUICK_VITAL_STEPS,
  parseVitalAmount,
  vitalDeltaFromInput,
  formatQuickStep
} from '../src/features/character-sheet/utils/quickVitalAdjust.js';

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });

// ── A. 純函式 ──────────────────────────────────────────────
check('A1 快捷鍵依序為 −10 −5 −1 ＋1 ＋5 ＋10',
  JSON.stringify(QUICK_VITAL_STEPS) === JSON.stringify([-10, -5, -1, 1, 5, 10]));
check('A2 正整數可解析（含前後空白）', parseVitalAmount(' 17 ') === 17);
for (const bad of ['', '   ', '0', '-5', '+5', '3.5', 'abc', null, undefined]) {
  check(`A3 非正整數「${String(bad)}」一律回傳 null`, parseVitalAmount(bad) === null);
}
check('A4 受傷 17 ➔ −17', vitalDeltaFromInput('17', 'down') === -17);
check('A5 回復 17 ➔ ＋17', vitalDeltaFromInput('17', 'up') === 17);
check('A6 輸入 -5 按受傷不會變成回復（回傳 null，不做事）', vitalDeltaFromInput('-5', 'down') === null);
check('A7 快捷鍵文字用全形加減號', formatQuickStep(-10) === '−10' && formatQuickStep(5) === '＋5');

// ── B. 元件 ────────────────────────────────────────────────
const compHtml = renderToStaticMarkup(React.createElement(QuickVitalAdjust, {
  onDelta: () => {}, downLabel: '受傷', ariaLabel: '生命值', testId: 'hp-quick'
}));
check('B1 六顆快捷鍵逐一存在',
  QUICK_VITAL_STEPS.every((s) => compHtml.includes(`data-testid="hp-quick-step-${s}"`)));
check('B2 快捷鍵依畫面順序排列',
  QUICK_VITAL_STEPS.map((s) => compHtml.indexOf(`data-testid="hp-quick-step-${s}"`))
    .every((pos, i, arr) => pos >= 0 && (i === 0 || pos > arr[i - 1])));
check('B3 輸入框淡字為「點數」', /data-testid="hp-quick-input"[^>]*placeholder="點數"|placeholder="點數"[^>]*data-testid="hp-quick-input"/.test(compHtml));
check('B4 方向鈕為「受傷」與預設「回復」',
  />受傷<\/button>/.test(compHtml) && />回復<\/button>/.test(compHtml)
  && compHtml.includes('data-testid="hp-quick-down"') && compHtml.includes('data-testid="hp-quick-up"'));

// ── C／D. 跑團畫面 ─────────────────────────────────────────
const char = {
  id: 'qv', name: '測試者', level: 5, isDraft: false,
  attributes: { dex: 8, ins: 6, mig: 10, wlp: 8 },
  classes: [], skills: [], equipment: {}, currentHp: 30, currentMp: 20
};
const hudHtml = renderToStaticMarkup(React.createElement(CharacterPlayHUD, {
  character: char, onChange: () => {}, onBackToRoster: () => {},
  onOpenEditor: () => {}, showToast: () => {}, initialTab: 'profile'
}));
const section = (id, len = 3000) => {
  const at = hudHtml.indexOf(`data-testid="${id}"`);
  return at < 0 ? '' : hudHtml.slice(at, at + len);
};
const hpQuick = section('hp-quick');
const mpQuick = section('mp-quick');
check('C1 跑團畫面掛上生命值快速增減，方向鈕為「受傷／回復」',
  hpQuick.includes('data-testid="hp-quick-step-10"') && hpQuick.includes('>受傷</button>') && hpQuick.includes('>回復</button>'));
check('C2 跑團畫面掛上魔力值快速增減，方向鈕為「消耗／回復」',
  mpQuick.includes('data-testid="mp-quick-step--10"') && mpQuick.includes('>消耗</button>') && mpQuick.includes('>回復</button>'));
const mpAt = hpQuick.indexOf('data-testid="mp-quick"');
const hpOnly = mpAt < 0 ? hpQuick : hpQuick.slice(0, mpAt);
check('C3 生命值那組沒有誤用「消耗」', hpOnly.length > 0 && !hpOnly.includes('>消耗</button>'));
check('D1 屬性區有常駐擲骰提示',
  section('attr-roll-hint', 200).includes('※ 點兩個屬性就能擲骰；同一個點兩次＝單屬性檢定'));
check('D2 四張屬性卡逐一都有骰子圖示',
  ['dex', 'ins', 'mig', 'wlp'].every((k) => hudHtml.includes(`data-testid="attr-roll-${k}-icon"`)));

// ── 輸出 ───────────────────────────────────────────────────
let failed = 0;
for (const r of results) {
  if (!r.ok) failed += 1;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
}
console.log(`\nquickVitalAdjust: ${results.length - failed}/${results.length} passed`);
if (failed > 0) process.exit(1);
