import React from 'react';
import {
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  GiCheckedShield,
  GiAngelWings,
  GiCrown,
  GiHealthNormal,
  GiLightningTear,
  GiKnapsack,
  GiSparkles,
  GiBrokenShield,
} from 'react-icons/gi';
import JRPGBadge from '../../../components/ui/JRPGBadge';
import GameIcon from '../../../components/ui/GameIcon';
import FUIcon from '../../../components/ui/FUIcon';
import { DAMAGE_TYPES, TYPE_STYLES, VILLAIN_TIERS, AFFINITY_STATES } from '../../npc-workshop/data/constants';
import { STATUS_AFFLICTIONS, STATUS_AFFLICTION_ORDER } from '../../character-sheet/data/sourcebookConfig';
import { withEn } from '../../../utils/properNouns';
import {
  REVEAL_TIER_LABELS,
  getPressureClockMax,
  projectCombatantForViewer,
} from '../utils/combatEngine';

const AFFLICTION_TONES = {
  slow: 'border-signal-ip text-[#833f12] bg-signal-ip/10',
  dazed: 'border-signal-mp text-[#27527a] bg-signal-mp/10',
  weak: 'border-signal-hp text-[#8c3235] bg-signal-hp/10',
  shaken: 'border-[#5e387c] text-[#4f2e67] bg-[#5e387c]/10',
  enraged: 'border-[#8c2d36] text-[#76252d] bg-[#8c2d36]/10',
  poisoned: 'border-signal-ok text-[#1e4b39] bg-signal-ok/10',
};

// 2026-12-09：匯出給戰鬥輪次頭像列（CombatTurnStrip）共用，退場用字只定義在這裡。
export const DEFEATED_LABELS = {
  surrendered: '投降退場',
  sacrificed: '英雄犧牲',
  escaped: '已撤離戰場',
  slain: '擊倒退場',
};

export default function CombatantCard({
  combatant,
  allCombatants = [],
  battleRules = {},
  activeSide = 'players',
  isGmView = true,
  canEdit = null,
  canControlTurn = null,
  onCompleteTurn,
  onRestoreTurn,
  onQuickHpDelta,
  onSetRow,
  onClearGuard,
  onStepPressure,
  onSetDefeated,
  onEscalation,
  onSpendUltima,
  onOpenDrawer,
  onRemove,
}) {
  if (!combatant) return null;

  const view = projectCombatantForViewer(combatant, { isGmView, battleRules });
  const isPlayer = view.isPlayer;
  const effectiveCanEdit = canEdit === null ? (isGmView || isPlayer) : Boolean(canEdit);
  const effectiveCanControlTurn = canControlTurn === null ? (isGmView || isPlayer) : Boolean(canControlTurn);
  const statusImmunities = Array.isArray(combatant.statusImmunities) ? combatant.statusImmunities.filter(Boolean) : [];
  const mySide = isPlayer ? 'players' : 'enemies';
  const isMySideActive = activeSide === mySide;

  const curHp = combatant.hp?.current ?? 50;
  const maxHp = combatant.hp?.max ?? 50;
  const crisisThreshold = combatant.hp?.crisisThreshold ?? Math.floor(maxHp / 2);
  const isZeroHp = curHp <= 0;
  const isCrisis = !isZeroHp && curHp <= crisisThreshold;
  const hpPercent = Math.max(0, Math.min(100, Math.round((curHp / Math.max(1, maxHp)) * 100)));

  const curMp = combatant.mp?.current ?? 30;
  const maxMp = combatant.mp?.max ?? 30;
  const mpPercent = maxMp > 0 ? Math.max(0, Math.min(100, Math.round((curMp / maxMp) * 100))) : 0;

  const turnsMax = Math.max(0, combatant.turnsMax ?? 1);
  const turnsRem = Math.max(0, combatant.turnsRemaining ?? 0);
  const isExhausted = Boolean(combatant.defeatedState) || combatant.isStaggered || turnsRem <= 0;

  const pressureMax = battleRules.pressureAndStagger ? getPressureClockMax(combatant) : 0;
  const pressureFilled = Math.min(pressureMax, combatant.pressureClock?.filled ?? 0);

  const coveringTarget = combatant.coveringId
    ? allCombatants.find((x) => x.instanceId === combatant.coveringId)
    : null;
  const coveredByActors = allCombatants.filter((x) => x.coveringId === combatant.instanceId && !x.defeatedState);

  const activeAfflictionKeys = STATUS_AFFLICTION_ORDER.filter((k) => Boolean(combatant.statusEffects?.[k]));

  const notableAffinities = DAMAGE_TYPES
    .map((type) => ({ type, state: view.visibleAffinities[type] }))
    .filter((item) => item.state && item.state !== 'normal' && item.state !== 'unknown');
  const hasUnknownAffinities = DAMAGE_TYPES.some((type) => view.visibleAffinities[type] === 'unknown');

  const cardTone = combatant.defeatedState
    ? 'border-cool-shade bg-cool-panel-2/70 opacity-75'
    : combatant.isStaggered
      ? 'border-signal-accent bg-signal-accent/5'
      : isCrisis
        ? 'crisis-pulse-active border-signal-hp bg-signal-hp/5'
        : isExhausted
          ? isPlayer
            ? 'border-signal-mp/20 hover:border-signal-mp/45 bg-cool-card'
            : 'border-cool-shade hover:border-cool-line bg-cool-card'
          : isPlayer
            ? 'border-signal-mp/55 hover:border-signal-mp bg-cool-card'
            : 'border-cool-line hover:border-ink-3 bg-cool-card';

  const identityTone = combatant.defeatedState || isExhausted
    ? 'bg-cool-line'
    : isPlayer
      ? 'bg-signal-mp'
      : 'bg-signal-accent';

  const isBackRow = Boolean(isPlayer && battleRules.combatRows && combatant.row === 'back');
  const rankDisplay = combatant.rank === '冠位' && (combatant.championMultiplier || 1) > 1
    ? `冠位 ${combatant.championMultiplier}`
    : combatant.rank;

  return (
    <div
      data-testid={`combatant-card-${combatant.instanceId}`}
      className={`rounded border transition-all duration-160 overflow-hidden flex flex-col relative ${cardTone} ${isBackRow ? 'sm:ml-5' : ''}`}
    >
      <div className={`h-1 w-full transition-colors duration-160 ${identityTone}`} />

      {/* 輪到該陣營且掛著上輪防禦時：頂端一鍵解除提醒 */}
      {effectiveCanControlTurn && isMySideActive && !isExhausted && (combatant.isGuarding || combatant.coveringId) && (
        <div
          data-testid={`guard-reminder-${combatant.instanceId}`}
          className="px-3 py-1.5 bg-signal-ip/15 border-b border-signal-ip/40 flex items-center justify-between gap-2 text-t12"
        >
          <span className="text-[#833f12] font-bold flex items-center gap-1.5">
            <GiCheckedShield className="w-3.5 h-3.5 shrink-0" />
            <span>上輪防禦維持中（新回合開始時結束）</span>
          </span>
          <button
            type="button"
            onClick={() => onClearGuard?.(combatant.instanceId)}
            className="px-2 py-0.5 rounded bg-cool-card border border-signal-ip text-[#833f12] font-bold hover:bg-cool-panel transition-colors duration-120 shrink-0"
          >
            解除上輪防禦
          </button>
        </div>
      )}

      {/* 卡片頭部：頭像、名稱、階級／反派、行動燈號 */}
      <div className="p-3 border-b border-cool-line/70 bg-cool-panel-2/60 flex items-start gap-2.5">
        <div className="w-10 h-10 rounded bg-cool-panel border border-cool-line overflow-hidden shrink-0 flex items-center justify-center font-serif text-sm text-ink font-bold">
          {combatant.avatar ? (
            combatant.avatar.startsWith('http') || combatant.avatar.startsWith('data:') ? (
              <img src={combatant.avatar} alt={combatant.name} className="w-full h-full object-cover" />
            ) : (
              <GameIcon name={combatant.avatar} size={22} className="text-ink" />
            )
          ) : (
            combatant.name?.[0] || '戰'
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="font-serif font-bold text-t16 text-ink truncate">
              {combatant.name}
            </h4>
            {view.showRankAndSpecies ? (
              <>
                <JRPGBadge variant={isPlayer ? 'zinc' : 'ink'} size="xs">
                  Lv {combatant.level}
                </JRPGBadge>
                {!isPlayer && rankDisplay && (
                  <JRPGBadge
                    variant={combatant.rank === '冠位' ? 'rank-top' : combatant.rank === '精英' ? 'rank-mid' : 'slate'}
                    size="xs"
                  >
                    {rankDisplay}
                  </JRPGBadge>
                )}
              </>
            ) : (
              <span className="text-t11 text-ink-3 font-bold px-1.5 py-0.5 rounded bg-cool-panel border border-cool-line">
                情報未知
              </span>
            )}
            {!isPlayer && isGmView && (
              <span className="text-t10 px-1.5 py-0.5 rounded bg-cool-panel border border-cool-line text-ink-2 font-bold">
                {REVEAL_TIER_LABELS[combatant.revealTier ?? 0]}
              </span>
            )}
          </div>

          {/* 副標題列：職業／物種 ＋ 雙防 ＋ 先攻（避免折行時行尾殘留孤立 ·） */}
          <div className="flex items-center gap-x-2 gap-y-0.5 text-t11 text-ink-2 mt-0.5 flex-wrap tabular-nums">
            {view.showRankAndSpecies && (
              <span>
                {isPlayer
                  ? (combatant.role || '冒險者')
                  : withEn(combatant.species && combatant.species !== '無' ? combatant.species : combatant.role)}
              </span>
            )}
            {view.showStatsAndDef ? (
              <span className="inline-flex items-center gap-x-2 flex-wrap whitespace-nowrap">
                <span>DEF {view.effectiveStats.defense}</span>
                <span>M.DEF {view.effectiveStats.magicDefense}</span>
                {!battleRules.initiativeVariant && !isPlayer && (
                  <span>先攻 {combatant.initiative >= 0 ? `+${combatant.initiative}` : combatant.initiative}</span>
                )}
              </span>
            ) : (
              <span className="text-ink-3 whitespace-nowrap">DEF 未知 · M.DEF 未知</span>
            )}
          </div>
        </div>

        {/* 右上行動燈號與操作 */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div
            data-testid={`turn-lamps-${combatant.instanceId}`}
            className="flex items-center gap-1.5"
            title={(isGmView || isPlayer) ? '實心圓代表剩餘行動次數；點擊空心圓可還原行動' : '剩餘行動次數'}
          >
            {Array.from({ length: Math.max(1, turnsMax) }).map((_, idx) => {
              const lit = !combatant.defeatedState && !combatant.isStaggered && idx < turnsRem;
              const canOperate = effectiveCanControlTurn;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!canOperate}
                  data-testid={`turn-lamp-${combatant.instanceId}-${idx}`}
                  onClick={() => canOperate && (lit ? onCompleteTurn?.(combatant.instanceId, false) : onRestoreTurn?.(combatant.instanceId))}
                  className={`w-3.5 h-3.5 rounded-full transition-colors duration-120 ${
                    lit
                      ? isPlayer
                        ? 'bg-signal-mp border border-signal-mp'
                        : 'bg-signal-accent border border-signal-accent'
                      : 'bg-cool-card border-2 border-cool-line hover:border-ink-2'
                  } ${!canOperate ? 'cursor-default' : ''}`}
                  title={canOperate ? (lit ? '點擊消耗 1 次行動' : '點擊還原 1 次行動') : undefined}
                />
              );
            })}
          </div>

          {effectiveCanControlTurn && !combatant.defeatedState && !combatant.isStaggered && (
            <div className="flex items-center gap-1">
              {turnsRem > 0 ? (
                <>
                  <button
                    type="button"
                    data-testid={`btn-act-${combatant.instanceId}`}
                    onClick={() => onCompleteTurn?.(combatant.instanceId, false)}
                    className={`px-2 py-0.5 rounded text-t11 font-bold transition-colors duration-120 text-white ${
                      isPlayer ? 'bg-signal-mp hover:bg-[#27527a]' : 'bg-signal-accent hover:bg-[#8c3235]'
                    }`}
                  >
                    完成行動
                  </button>
                  {isPlayer && (
                    <button
                      type="button"
                      data-testid={`btn-support-${combatant.instanceId}`}
                      onClick={() => onCompleteTurn?.(combatant.instanceId, true)}
                      className="px-1.5 py-0.5 rounded text-t11 font-bold bg-cool-panel border border-cool-line text-ink hover:bg-cool-shade transition-colors duration-120"
                      title="團隊合作支援隊友檢定，消耗本輪回合並結束自身防禦"
                    >
                      支援隊友
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onRestoreTurn?.(combatant.instanceId)}
                  className="px-2 py-0.5 rounded text-t11 font-bold bg-cool-panel border border-cool-line text-ink-2 hover:text-ink transition-colors duration-120"
                >
                  已行動
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 前後排切換列（啟用前後排且為玩家陣營時顯示） */}
      {effectiveCanControlTurn && isPlayer && battleRules.combatRows && !combatant.defeatedState && (
        <div
          data-testid={`row-bar-${combatant.instanceId}`}
          className="px-3 py-1.5 border-b border-cool-line/70 bg-cool-panel-2/40 flex items-center justify-between gap-2 text-t11"
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid={`row-front-${combatant.instanceId}`}
              aria-pressed={!isBackRow}
              onClick={() => onSetRow?.(combatant.instanceId, 'front')}
              className={`px-2 py-0.5 rounded border font-bold transition-colors duration-120 ${
                !isBackRow
                  ? 'bg-signal-mp text-white border-signal-mp'
                  : 'bg-cool-card text-ink-2 border-cool-line hover:text-ink'
              }`}
            >
              前排
            </button>
            <button
              type="button"
              data-testid={`row-back-${combatant.instanceId}`}
              aria-pressed={isBackRow}
              onClick={() => onSetRow?.(combatant.instanceId, 'back')}
              className={`px-2 py-0.5 rounded border font-bold transition-colors duration-120 ${
                isBackRow
                  ? 'bg-ink text-white border-ink'
                  : 'bg-cool-card text-ink-2 border-cool-line hover:text-ink'
              }`}
            >
              後排
            </button>
          </div>
          {isBackRow && (
            <span className="text-t10 text-ink-2 font-bold">
              受擊 -5 · 近戰 -5 · 禁掩護
            </span>
          )}
        </div>
      )}

      {/* 核心資源區：緊湊雙軌 HP / MP ＋ IP／物語點／反派終結點 */}
      <div className="px-3 py-2.5 border-b border-cool-line/70 bg-cool-card space-y-2 tabular-nums">
        {/* HP 列 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 font-bold text-signal-hp">
              <GiHealthNormal className="w-3.5 h-3.5 shrink-0" />
              <span>HP</span>
              {isCrisis && (
                <span className="text-t11 text-signal-hp font-bold inline-flex items-center gap-0.5 px-1 rounded bg-signal-hp/10 border border-signal-hp/30">
                  <FUIcon code="w" size="text-t11" /> 危機
                </span>
              )}
              {isZeroHp && (
                <span className="text-t11 text-white bg-signal-hp px-1.5 rounded font-bold">
                  倒下
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {view.showHpMpNumbers ? (
                <span className="text-xs text-ink">
                  <strong className="text-sm text-signal-hp font-bold">{curHp}</strong>
                  <span className="text-ink-3"> / {maxHp}</span>
                </span>
              ) : (
                <span className="text-t11 text-ink-3 font-bold">數值未知</span>
              )}
              {effectiveCanEdit && (
                <div className="flex items-center gap-0.5 ml-1">
                  {[-5, -1, 1, 5].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onQuickHpDelta?.(combatant.instanceId, d)}
                      className="px-1.5 py-0.5 rounded bg-cool-panel-2 border border-cool-line hover:border-ink-2 text-t10 font-bold text-ink transition-colors duration-120"
                    >
                      {d > 0 ? `+${d}` : d}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-cool-shade overflow-hidden">
            {view.showHpMpNumbers ? (
              <div
                className="h-full bg-signal-hp transition-all duration-200"
                style={{ width: `${hpPercent}%` }}
              />
            ) : (
              <div
                data-testid={`hp-bar-hidden-${combatant.instanceId}`}
                className="h-full w-full bg-cool-line"
                title="HP 數值尚未公開"
              />
            )}
          </div>
        </div>

        {/* MP 與附屬資源同一緊湊列 */}
        <div className="flex items-center justify-between gap-3 pt-0.5 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[140px]">
            <span className="inline-flex items-center gap-1 text-t11 font-bold text-signal-mp shrink-0">
              <GiLightningTear className="w-3 h-3" /> MP
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-cool-shade overflow-hidden">
              {view.showHpMpNumbers ? (
                <div
                  className="h-full bg-signal-mp transition-all duration-200"
                  style={{ width: `${mpPercent}%` }}
                />
              ) : (
                <div className="h-full w-full bg-cool-line" title="MP 數值尚未公開" />
              )}
            </div>
            <span className="text-t11 text-ink shrink-0">
              {view.showHpMpNumbers ? `${curMp}/${maxMp}` : '未知'}
            </span>
          </div>

          {isPlayer && (
            <div className="flex items-center gap-2 text-t11 font-bold shrink-0">
              <span className="inline-flex items-center gap-1 text-[#833f12]">
                <GiKnapsack className="w-3 h-3" /> IP {combatant.ip?.current ?? 6}/{combatant.ip?.max ?? 6}
              </span>
              <span className="text-ink-3">·</span>
              <span className="inline-flex items-center gap-1 text-[#4f2e67]">
                <GiSparkles className="w-3 h-3" /> 物語點 {combatant.fabulaPoints ?? 3}
              </span>
            </div>
          )}

          {!isPlayer && combatant.villainTier && combatant.villainTier !== 'none' && isGmView && (
            <div
              data-testid={`villain-badge-${combatant.instanceId}`}
              className="inline-flex items-center gap-1 text-t11 font-bold text-[#8c2d36] px-1.5 py-0.5 rounded bg-signal-hp/10 border border-signal-hp/30 shrink-0"
            >
              <GiCrown className="w-3.5 h-3.5" />
              <span>
                {VILLAIN_TIERS[combatant.villainTier]?.label} · 終結點 {combatant.ultimaPoints?.current ?? 0}
              </span>
            </div>
          )}
        </div>

        {/* 0 HP 或已退場時之快捷裁定條 */}
        {(isZeroHp || combatant.defeatedState) && effectiveCanControlTurn && (
          <div
            data-testid={`defeated-bar-${combatant.instanceId}`}
            className="pt-1.5 border-t border-cool-line/60 flex items-center justify-between gap-1.5 flex-wrap text-t11"
          >
            {combatant.defeatedState ? (
              <>
                <span className="font-bold text-[#8c2d36]">
                  狀態：{DEFEATED_LABELS[combatant.defeatedState] || combatant.defeatedState}
                </span>
                <button
                  type="button"
                  onClick={() => onSetDefeated?.(combatant.instanceId, null)}
                  className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                >
                  重返戰場
                </button>
              </>
            ) : isPlayer ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-ink-2 font-bold">歸零裁定：</span>
                <button
                  type="button"
                  onClick={() => onSetDefeated?.(combatant.instanceId, 'surrendered')}
                  className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                >
                  投降
                </button>
                <button
                  type="button"
                  onClick={() => onSetDefeated?.(combatant.instanceId, 'sacrificed')}
                  className="px-2 py-0.5 rounded bg-signal-hp text-white font-bold hover:bg-[#8c3235]"
                >
                  犧牲
                </button>
              </div>
            ) : combatant.villainTier && combatant.villainTier !== 'none' ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-ink-2 font-bold">反派歸零：</span>
                {(combatant.ultimaPoints?.current ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => onSpendUltima?.(combatant.instanceId, 'escape')}
                    className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                  >
                    撤離（-1 終結點）
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSetDefeated?.(combatant.instanceId, 'surrendered')}
                  className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                >
                  投降
                </button>
                {combatant.villainTier !== 'supreme' && (
                  <button
                    type="button"
                    onClick={() => onEscalation?.(combatant.instanceId)}
                    className="px-2 py-0.5 rounded bg-signal-accent text-white font-bold hover:bg-[#8c3235]"
                  >
                    反派升級
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-ink-2 font-bold">敵方歸零：</span>
                <button
                  type="button"
                  onClick={() => onSetDefeated?.(combatant.instanceId, 'slain')}
                  className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                >
                  擊倒退場
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 承壓與力竭列（啟用承壓規則且為精英／冠位敵人時顯示） */}
      {pressureMax > 0 && (
        <div
          data-testid={`pressure-bar-${combatant.instanceId}`}
          className={`px-3 py-2 border-b border-cool-line/70 space-y-1.5 ${
            combatant.isStaggered ? 'bg-signal-accent/10' : 'bg-cool-panel-2/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-t11 font-bold text-ink flex items-center gap-1">
              <GiBrokenShield className="w-3.5 h-3.5 text-[#8c2d36]" />
              <span>承壓命刻</span>
              <span className="text-ink-2 tabular-nums">({pressureFilled}/{pressureMax})</span>
            </span>

            {combatant.isStaggered ? (
              <span
                data-testid={`stagger-badge-${combatant.instanceId}`}
                className="text-t11 font-bold px-2 py-0.5 rounded bg-signal-accent text-white"
              >
                ✦ 力竭破防 ✦
              </span>
            ) : isGmView && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onStepPressure?.(combatant.instanceId, pressureFilled - 1)}
                  className="px-1.5 py-0.5 rounded bg-cool-card border border-cool-line text-t10 font-bold text-ink hover:bg-cool-panel"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => onStepPressure?.(combatant.instanceId, pressureFilled + 1)}
                  className="px-1.5 py-0.5 rounded bg-cool-card border border-cool-line text-t10 font-bold text-ink hover:bg-cool-panel"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => onStepPressure?.(combatant.instanceId, pressureFilled + 2)}
                  className="px-1.5 py-0.5 rounded bg-cool-card border border-cool-line text-t10 font-bold text-[#8c2d36] hover:bg-cool-panel"
                >
                  +2
                </button>
              </div>
            )}
          </div>

          {/* 命刻分段格子 */}
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${pressureMax}, minmax(0, 1fr))` }}>
            {Array.from({ length: pressureMax }).map((_, i) => {
              const filled = i < pressureFilled;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!isGmView}
                  onClick={() => isGmView && onStepPressure?.(combatant.instanceId, i + 1 === pressureFilled ? i : i + 1)}
                  className={`h-2 rounded transition-colors duration-120 border ${
                    filled
                      ? 'bg-signal-accent border-signal-accent'
                      : 'bg-cool-card border-cool-line hover:border-ink-2'
                  }`}
                  title={isGmView ? `設定承壓命刻為 ${i + 1} 格` : undefined}
                />
              );
            })}
          </div>

          {/* 施壓點徽章 */}
          <div className="flex items-center gap-1 flex-wrap text-t11">
            <span className="text-ink-2 font-bold">施壓點：</span>
            {view.visiblePressurePoints.length > 0 ? (
              view.visiblePressurePoints.map((cat) => (
                <span
                  key={cat}
                  className="px-1.5 py-0.5 rounded bg-cool-card border border-cool-line text-ink font-bold text-t10"
                >
                  {cat}
                </span>
              ))
            ) : !view.showAllAffinities && view.hiddenPressureCount > 0 ? (
              <span className="text-ink-3 font-bold">未知（{view.hiddenPressureCount} 項）</span>
            ) : (
              <span className="text-ink-3">未設定</span>
            )}
            {!view.showAllAffinities && view.visiblePressurePoints.length > 0 && view.hiddenPressureCount > 0 && (
              <span className="text-ink-3 text-t10">＋未知 {view.hiddenPressureCount} 項</span>
            )}
          </div>
        </div>
      )}

      {/* 相性與跨回合狀態緊湊徽章區 */}
      <div className="px-3 py-2 bg-cool-panel-2/30 space-y-1.5 flex-1">
        {/* 九相特殊相性摘要列 */}
        {(notableAffinities.length > 0 || (!isPlayer && hasUnknownAffinities)) && (
          <div className="flex items-center gap-1.5 flex-wrap text-t11">
            {notableAffinities.map(({ type, state }) => {
              const stInfo = AFFINITY_STATES[state];
              const typeStyle = TYPE_STYLES[type];
              return (
                <span
                  key={type}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-t10 font-bold ${
                    state === 'vul'
                      ? 'border-signal-hp/50 bg-signal-hp/10 text-[#8c2d36]'
                      : 'border-signal-ok/50 bg-signal-ok/10 text-[#1e4b39]'
                  }`}
                >
                  <span className={`fu-icon ${typeStyle?.color || ''}`}>{typeStyle?.fuIcon}</span>
                  <span>{type}·{stInfo?.label}</span>
                </span>
              );
            })}
            {!isPlayer && hasUnknownAffinities && !view.showAllAffinities && (
              <span className="text-t10 text-ink-3 font-bold">
                {notableAffinities.length > 0 ? '其餘相性未知' : '屬性相性：未知'}
              </span>
            )}
          </div>
        )}

        {/* 異常狀態免疫摘要（敵人公開情報或 GM 視角下直接顯示，防止誤上異常） */}
        {!isPlayer && (isGmView || view.showStatsAndDef) && statusImmunities.length > 0 && (
          <div
            data-testid={`status-immunities-${combatant.instanceId}`}
            className="flex items-center gap-1 flex-wrap text-t10 font-bold text-[#1e4b39]"
          >
            <span className="px-1.5 py-0.5 rounded border border-signal-ok/50 bg-signal-ok/10">
              免疫異常：{statusImmunities.join('、')}
            </span>
          </div>
        )}

        {/* 生效中的狀態異常、防禦、掩護、飛行與自訂暫時標籤 */}
        <div className="flex items-center gap-1 flex-wrap">
          {combatant.isGuarding && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-signal-mp bg-signal-mp/10 text-[#27527a] text-t10 font-bold">
              <GiCheckedShield className="w-3 h-3" /> 防禦中
            </span>
          )}
          {coveringTarget && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-signal-mp bg-signal-mp/10 text-[#27527a] text-t10 font-bold">
              掩護：{coveringTarget.name}
            </span>
          )}
          {coveredByActors.map((actor) => (
            <span
              key={actor.instanceId}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-cool-line bg-cool-panel text-ink text-t10 font-bold"
            >
              受 {actor.name} 掩護
            </span>
          ))}
          {combatant.isFlying && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-signal-ip bg-signal-ip/10 text-[#833f12] text-t10 font-bold">
              <GiAngelWings className="w-3 h-3" /> 飛行中
            </span>
          )}
          {activeAfflictionKeys.map((k) => (
            <span
              key={k}
              className={`px-1.5 py-0.5 rounded border text-t10 font-bold ${AFFLICTION_TONES[k]}`}
            >
              {STATUS_AFFLICTIONS[k]?.name}
            </span>
          ))}
          {(combatant.tempTags || []).map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 rounded border border-cool-line bg-cool-card text-ink text-t10 font-bold"
            >
              ✦ {tag}
            </span>
          ))}
          {!combatant.isGuarding
            && !coveringTarget
            && coveredByActors.length === 0
            && !combatant.isFlying
            && activeAfflictionKeys.length === 0
            && (combatant.tempTags || []).length === 0 && (
            <span className="text-t11 text-ink-3">目前無附加狀態</span>
          )}
        </div>
      </div>

      {/* 卡片底部操作列 */}
      <div className="px-3 py-2 bg-cool-panel-2/60 border-t border-cool-line/70 flex items-center justify-between gap-2 mt-auto">
        <button
          type="button"
          data-testid={`open-drawer-${combatant.instanceId}`}
          onClick={() => onOpenDrawer?.(combatant.instanceId)}
          className="text-xs text-signal-accent hover:text-[#8c3235] flex items-center gap-1.5 font-bold transition-colors duration-120"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>數值與狀態／詳情</span>
        </button>

        {isGmView && (
          <button
            type="button"
            onClick={() => onRemove?.(combatant.instanceId)}
            className="text-ink-3 hover:text-signal-hp p-1 transition-colors duration-120"
            title="移出戰場"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
