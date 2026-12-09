import React, { useState } from 'react';
import {
  QUICK_VITAL_STEPS,
  vitalDeltaFromInput,
  formatQuickStep
} from '../utils/quickVitalAdjust';

/**
 * 生命值／魔力值下方的快速增減列（2026-12-09，使用者確認用字）。
 *
 * 第一排：−10 −5 −1 ＋1 ＋5 ＋10
 * 第二排：輸入點數 ➔ [受傷／消耗] [回復]
 *
 * 只透過 `onDelta` 回報增減量，所以履歷標題（承受傷害／回復 HP…）與夾制
 * 都沿用呼叫端原本的 adjustHp／adjustMp，不另開一條記錄路徑。
 */
export default function QuickVitalAdjust({
  onDelta,
  downLabel,
  upLabel = '回復',
  ariaLabel,
  testId,
  accentClassName = 'text-[#3c2415]',
  disabled = false
}) {
  const [draft, setDraft] = useState('');

  const apply = (direction) => {
    const delta = vitalDeltaFromInput(draft, direction);
    if (delta === null) return;
    onDelta(delta);
    setDraft('');
  };

  const chip = `min-w-9 px-1.5 py-1 rounded border border-[#d6c7ab] bg-[#fbf7ee] hover:bg-[#f4ebd9] font-mono font-bold text-t11 leading-none tabular-nums transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${accentClassName}`;

  return (
    <div className="mt-1.5 space-y-1.5" data-testid={testId}>
      <div className="flex flex-wrap items-center gap-1">
        {QUICK_VITAL_STEPS.map((step) => (
          <button
            key={step}
            type="button"
            disabled={disabled}
            onClick={() => onDelta(step)}
            data-testid={`${testId}-step-${step}`}
            aria-label={`${ariaLabel} ${formatQuickStep(step)}`}
            className={chip}
          >
            {formatQuickStep(step)}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <input
          type="text"
          inputMode="numeric"
          value={draft}
          disabled={disabled}
          placeholder="點數"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setDraft('');
          }}
          data-testid={`${testId}-input`}
          aria-label={`${ariaLabel}點數`}
          className="w-16 px-1.5 py-1 text-center font-mono font-bold text-t12 rounded border border-[#d6c7ab] bg-[#fffdf9] text-[#2c221e] outline-none focus:ring-1"
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => apply('down')}
          data-testid={`${testId}-down`}
          className="px-2 py-1 rounded bg-[#a63d40] hover:bg-[#8c3235] text-[#fffdf9] font-bold text-t11 transition-colors disabled:opacity-30"
        >
          {downLabel}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => apply('up')}
          data-testid={`${testId}-up`}
          className={`px-2 py-1 rounded bg-[#e8dcc4] hover:bg-[#d6c7ab] font-bold text-t11 transition-colors disabled:opacity-30 ${accentClassName}`}
        >
          {upLabel}
        </button>
      </div>
    </div>
  );
}
