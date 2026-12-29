import React from 'react';
import NumberStepper from '../../../components/ui/NumberStepper';

/**
 * 手機版常駐資源列（第一階段 #5）。
 *
 * 為什麼：手機寬度下跑團面板是單欄，排在最前面的是整欄寬的立繪（GM 裁定「圖必須是主體」，
 * 所以不縮圖），HP／MP／IP 的增減要往下捲很遠才按得到；而桌邊玩家最常按的正是這三個。
 * 這一列只在窄螢幕出現（`lg:hidden`），釘在章節標頭下方，捲到哪裡都按得到。
 * 桌機三欄版面本來就看得到狀態窗，不重複顯示。
 *
 * 只收值與增減回呼：夾制、紀錄、戰鬥同步全部留在呼叫端既有的 adjustHp／adjustMp／adjustIp，
 * 這裡不另寫一份規則。
 */
const ROWS = [
  { key: 'hp', label: 'HP', ariaLabel: '生命值', valueClass: 'text-[#8c3235]' },
  { key: 'mp', label: 'MP', ariaLabel: '魔力值', valueClass: 'text-[#3c2415]' },
  { key: 'ip', label: 'IP', ariaLabel: '道具點', valueClass: 'text-[#3c2415]' }
];

export default function MobileVitalsBar({ vitals, theme }) {
  return (
    <div
      data-testid="hud-mobile-vitals"
      className="lg:hidden sticky z-30 -mx-1 px-2 py-1 rounded border-2 bg-[#fffdf9] grid grid-cols-3 gap-1"
      style={{ top: 'var(--chapter-header-h, 52px)', borderColor: theme.border }}
    >
      {ROWS.map(row => {
        const v = vitals[row.key];
        return (
          <div key={row.key} data-testid={`hud-mobile-vitals-${row.key}`} className="flex flex-col items-center gap-0.5 min-w-0">
            <span className="text-t10 leading-none font-bold font-mono text-[#6b5a4b]">
              {row.label} <span className="font-normal">/ {v.max}</span>
            </span>
            <NumberStepper
              value={v.current}
              onDelta={v.onDelta}
              ariaLabel={row.ariaLabel}
              width="w-9"
              inputClassName={row.valueClass}
            />
          </div>
        );
      })}
    </div>
  );
}
