import React, { useEffect, useState } from 'react';
import { GiCrossedSwords } from 'react-icons/gi';
import { DAMAGE_TYPES } from '../../npc-workshop/data/constants';
import { formatDamageResult } from '../utils/combatLogText';

/**
 * 戰術側欄「受到傷害」區塊（戰鬥輪次第 2 階段）。
 *
 * 輸入傷害量與類型，相性、防禦、力竭、優勢點全部交給 damageEngine 結算，
 * 這裡只負責收輸入、顯示結果，以及「力竭 × 優勢點」還沒裁定時的當場二選一。
 *
 * onApplyDamage(payload) 回傳 damageEngine 的 outcome：
 *   kind 'damage'      ➔ 顯示結算提示
 *   kind 'needsRuling' ➔ 顯示二選一；選了之後由 onResolveRuling(mode, payload) 記下裁定並重新結算
 */
export const STAGGER_RULING_OPTIONS = Object.freeze([
  { mode: 'double', label: '照常兩倍傷害' },
  { mode: 'superiority', label: '不加倍，改由攻擊方獲得優勢點' }
]);

export default function DamagePanel({ combatantId, onApplyDamage, onResolveRuling, initialPending = null }) {
  const [amount, setAmount] = useState('');
  const [damageType, setDamageType] = useState(DAMAGE_TYPES[0]);
  const [ignoreResistances, setIgnoreResistances] = useState(false);
  const [resultText, setResultText] = useState('');
  // initialPending 只給 SSR 測試注入；生產端不傳。
  const [pending, setPending] = useState(initialPending);

  useEffect(() => {
    setResultText('');
    setPending(initialPending);
  }, [combatantId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOutcome = (outcome, payload) => {
    if (!outcome) { setResultText(''); return; }
    if (outcome.kind === 'needsRuling') { setPending(payload); setResultText(''); return; }
    setPending(null);
    setResultText(formatDamageResult(outcome));
  };

  const handleApply = (e) => {
    e?.preventDefault?.();
    const n = parseInt(amount, 10);
    if (!Number.isFinite(n) || n <= 0) return;
    const payload = { amount: n, damageType, ignoreResistances };
    handleOutcome(onApplyDamage?.(payload), payload);
  };

  const handleRuling = (mode) => {
    if (!pending) return;
    handleOutcome(onResolveRuling?.(mode, pending), pending);
  };

  return (
    <form
      data-testid="drawer-damage-panel"
      onSubmit={handleApply}
      className="p-3.5 rounded bg-cool-card border border-cool-line space-y-2.5 tabular-nums"
    >
      <div className="text-xs font-bold text-ink flex items-center gap-1.5">
        <GiCrossedSwords className="w-3.5 h-3.5 text-signal-hp" />
        <span>受到傷害</span>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <input
          type="number"
          min="1"
          data-testid="drawer-damage-amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-20 px-2 py-1 rounded bg-cool-panel-2 border border-cool-line text-xs font-bold text-ink focus:outline-none focus:border-ink"
        />
        <select
          data-testid="drawer-damage-type"
          value={damageType}
          onChange={(e) => setDamageType(e.target.value)}
          className="px-2 py-1 rounded bg-cool-panel-2 border border-cool-line text-xs font-bold text-ink"
        >
          {DAMAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <label className="flex items-center gap-1 text-xs font-bold text-ink-2 cursor-pointer">
          <input
            type="checkbox"
            data-testid="drawer-damage-ignore-res"
            checked={ignoreResistances}
            onChange={(e) => setIgnoreResistances(e.target.checked)}
          />
          無視抗性
        </label>
        <button
          type="submit"
          data-testid="drawer-damage-apply"
          className="px-2.5 py-1 rounded bg-signal-hp text-white text-xs font-bold hover:bg-[#8c3235]"
        >
          套用傷害
        </button>
      </div>

      {pending && (
        <div data-testid="drawer-stagger-ruling" className="p-2.5 rounded border border-signal-hp/40 bg-signal-hp/10 space-y-2">
          <p className="text-xs font-bold text-[#8c2d36]">這個目標正在力竭，弱點傷害要怎麼算？</p>
          <div className="flex gap-1.5 flex-wrap">
            {STAGGER_RULING_OPTIONS.map((opt) => (
              <button
                key={opt.mode}
                type="button"
                data-testid={`drawer-stagger-ruling-${opt.mode}`}
                onClick={() => handleRuling(opt.mode)}
                className="px-2.5 py-1 rounded bg-cool-panel border border-cool-line text-ink text-xs font-bold hover:bg-cool-shade"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {resultText && (
        <p data-testid="drawer-damage-result" role="status" className="text-xs font-bold text-ink">
          {resultText}
        </p>
      )}
    </form>
  );
}
