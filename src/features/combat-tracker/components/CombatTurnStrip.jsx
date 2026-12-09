import React from 'react';
import GameIcon from '../../../components/ui/GameIcon';
import { isPlayerSideCombatant } from '../utils/combatEngine';
import { DEFEATED_LABELS } from './CombatantCard';

/**
 * 戰鬥輪次的頭像列（2026-12-09，使用者確認用字）。
 *
 * 「第 N 輪」下方一條：左邊玩家方、右邊敵方。還能行動的頭像亮著，這一輪動完的變灰，
 * 退場的蓋 ✕。GM 一眼就知道還有誰沒動，不用一張張卡片看。點頭像捲到那張卡。
 *
 * 狀態判定與「待動」計數（countSideTurns）同一套：失衡（isStaggered）這一輪不能行動，算動完。
 */

// 退場用字從 CombatantCard 匯入（同一件事只叫一個名字，只定義一處）。
/** @returns {{ state: 'ready'|'done'|'out', label: string }} */
export const turnStatusFor = (c) => {
  const name = c?.name || '參戰者';
  if (c?.defeatedState) {
    return { state: 'out', label: `${name}：${DEFEATED_LABELS[c.defeatedState] || c.defeatedState}` };
  }
  const remaining = c?.isStaggered ? 0 : (Number(c?.turnsRemaining) || 0);
  return remaining > 0
    ? { state: 'ready', label: `${name}：還能行動` }
    : { state: 'done', label: `${name}：這一輪已行動` };
};

const isImage = (src) => typeof src === 'string' && (src.startsWith('http') || src.startsWith('data:'));

function Avatar({ combatant, onJump }) {
  const { state, label } = turnStatusFor(combatant);
  const dim = state !== 'ready';
  return (
    <button
      type="button"
      data-testid={`turn-avatar-${combatant.instanceId}`}
      data-turn-state={state}
      title={label}
      aria-label={label}
      onClick={() => onJump?.(combatant.instanceId)}
      className={`relative w-9 h-9 rounded border overflow-hidden shrink-0 flex items-center justify-center font-serif text-sm font-bold text-ink bg-cool-panel transition-opacity duration-150 ${
        isPlayerSideCombatant(combatant) ? 'border-signal-mp/60' : 'border-signal-accent/60'
      } ${dim ? 'opacity-40 grayscale' : ''}`}
    >
      {combatant.avatar ? (
        isImage(combatant.avatar) ? (
          <img src={combatant.avatar} alt="" className="w-full h-full object-cover" />
        ) : (
          <GameIcon name={combatant.avatar} size={20} className="text-ink" />
        )
      ) : (
        combatant.name?.[0] || '戰'
      )}
      {state === 'out' && (
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-t20 font-black text-[#8c2d36]">✕</span>
      )}
    </button>
  );
}

/**
 * `onRevealCard(id)`：點頭像前先讓那張卡看得見。手機上戰鬥輪次可以只看一邊陣營
 * （另一邊是 `hidden`），點到被藏起來那邊的頭像時，捲動找不到東西，看起來像沒反應。
 * 呼叫端在這裡把分頁切回「全部」，下一個畫面再捲過去。
 */
export default function CombatTurnStrip({ combatants = [], onRevealCard }) {
  if (combatants.length === 0) return null;
  const players = combatants.filter(isPlayerSideCombatant);
  const enemies = combatants.filter((c) => !isPlayerSideCombatant(c));
  const jump = (id) => {
    if (typeof document === 'undefined') return;
    onRevealCard?.(id);
    setTimeout(() => {
      document.querySelector(`[data-testid="combatant-card-${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 30);
  };
  const side = (label, list, tone, testId) => (
    <div data-testid={testId} className="flex items-center gap-2 min-w-0 flex-wrap">
      <span className={`text-t12 font-bold shrink-0 ${tone}`}>{label}</span>
      {list.map((c) => <Avatar key={c.instanceId} combatant={c} onJump={jump} />)}
    </div>
  );
  return (
    <div data-testid="combat-turn-strip" className="pt-3 border-t border-cool-line flex items-center justify-between gap-4 flex-wrap">
      {side('玩家方', players, 'text-[#27527a]', 'turn-strip-players')}
      {side('敵方', enemies, 'text-[#8c2d36]', 'turn-strip-enemies')}
    </div>
  );
}
