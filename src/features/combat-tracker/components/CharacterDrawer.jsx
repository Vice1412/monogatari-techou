import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Plus,
  X,
} from 'lucide-react';
import {
  GiCheckedShield,
  GiAngelWings,
  GiCrown,
  GiSparkles,
  GiCrossedSwords,
  GiScrollUnfurled,
} from 'react-icons/gi';
import JRPGModal from '../../../components/ui/JRPGModal';
import JRPGButton from '../../../components/ui/JRPGButton';
import EmptyState from '../../../components/ui/EmptyState';
import NPCCardPreview from '../../npc-workshop/components/NPCCardPreview';
import CharacterCard from '../../character-sheet/components/CharacterCard';
import DamagePanel from './DamagePanel';
import { DAMAGE_TYPES, TYPE_STYLES, VILLAIN_TIERS, AFFINITY_STATES } from '../../npc-workshop/data/constants';
import { PRESSURE_WEAPON_CATEGORIES, recommendedPressureCount } from '../../npc-workshop/utils/npcEngine';
import { buildAfflictionRows } from '../../character-sheet/utils/afflictionDisplay';
import {
  REVEAL_TIERS,
  REVEAL_TIER_LABELS,
  projectCombatantForViewer,
} from '../utils/combatEngine';

const AFFLICTION_ACTIVE_CLASS = {
  slow: 'border-signal-ip text-[#833f12] bg-signal-ip/15',
  dazed: 'border-signal-mp text-[#27527a] bg-signal-mp/15',
  weak: 'border-signal-hp text-[#8c3235] bg-signal-hp/15',
  shaken: 'border-[#5e387c] text-[#4f2e67] bg-[#5e387c]/15',
  enraged: 'border-[#8c2d36] text-[#76252d] bg-[#8c2d36]/15',
  poisoned: 'border-signal-ok text-[#1e4b39] bg-signal-ok/15',
};

const QUICK_TAGS = ['加速', '屏障', '光環', '加強', '挑釁', '下回合 -1 動作'];

export default function CharacterDrawer({
  isOpen,
  onClose,
  combatant,
  allCombatants = [],
  battleRules = {},
  superiorityPool = 0,
  isGmView = true,
  canEdit: canEditProp = null,
  canControlTurn: canControlTurnProp = null,
  initialTab = 'tactical',
  onResourceDelta,
  onApplyDamage,
  onResolveStaggerRuling,
  onHeal,
  onSaveQuickToLibrary,
  onAdjustTurns,
  onSpendSuperiority,
  onToggleStatus,
  onSetGuard,
  onToggleFlying,
  onAddTag,
  onRemoveTag,
  onSetVillainTier,
  onSpendUltima,
  onEscalateVillain,
  onGrantPartyFp,
  onTogglePressurePoint,
  onSetRevealTier,
  onToggleRevealAffinity,
  onToggleRevealPressurePoint,
  onToggleRevealSkill,
}) {
  const [tab, setTab] = useState(initialTab);
  const [hpInput, setHpInput] = useState('10');
  const [mpInput, setMpInput] = useState('10');
  const [tagInput, setTagInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    setTab(initialTab || 'tactical');
    setFeedbackMsg('');
  }, [combatant?.instanceId, initialTab]);

  if (!isOpen || !combatant) return null;

  const view = projectCombatantForViewer(combatant, { isGmView, battleRules });
  const isPlayer = view.isPlayer;
  const canEdit = canEditProp === null ? (isGmView || isPlayer) : Boolean(canEditProp);
  const canControlTurn = canControlTurnProp === null ? (isGmView || isPlayer) : Boolean(canControlTurnProp);
  const afflictionRows = buildAfflictionRows();
  const effStats = view.effectiveStats;

  const sameSideAllies = allCombatants.filter(
    (c) => c.instanceId !== combatant.instanceId
      && (c.sourceType === 'character' || c.faction === '玩家隊伍') === isPlayer
      && !c.defeatedState
  );

  const canSpendSup = battleRules.superiority
    && !combatant.superioritySpentThisTurn
    && !combatant.defeatedState
    && !combatant.isStaggered
    && ((isPlayer && superiorityPool > 0) || (!isPlayer && superiorityPool < 0));

  // 「恢復」走治療結算（不超過上限、記進戰鬥紀錄）；「扣減」仍是直接改數字，給不經相性的消耗用。
  const handleApplyHpInput = (sign) => {
    const val = Math.max(0, parseInt(hpInput, 10) || 0);
    if (val <= 0) return;
    if (sign > 0 && onHeal) onHeal(combatant.instanceId, { amount: val, resource: 'hp' });
    else onResourceDelta?.(combatant.instanceId, 'hp', sign * val);
  };

  const handleApplyMpInput = (sign) => {
    const val = Math.max(0, parseInt(mpInput, 10) || 0);
    if (val <= 0) return;
    if (sign > 0 && onHeal) onHeal(combatant.instanceId, { amount: val, resource: 'mp' });
    else onResourceDelta?.(combatant.instanceId, 'mp', sign * val);
  };

  const handleStatusClick = (statusKey) => {
    const res = onToggleStatus?.(combatant.instanceId, statusKey);
    if (res?.blockedByImmunity) {
      setFeedbackMsg(`${combatant.name} 對【${res.statusName}】狀態免疫，無法施加`);
    } else {
      setFeedbackMsg('');
    }
  };

  const handleGuardChange = (nextGuarding, nextCoverId = null) => {
    const res = onSetGuard?.(combatant.instanceId, {
      isGuarding: nextGuarding,
      coveringId: nextGuarding ? nextCoverId : null,
    });
    if (res?.error) {
      setFeedbackMsg(res.error);
    } else {
      setFeedbackMsg('');
    }
  };

  const handleAddCustomTag = (e) => {
    e.preventDefault();
    if (!tagInput.trim()) return;
    onAddTag?.(combatant.instanceId, tagInput.trim());
    setTagInput('');
  };

  return (
    <JRPGModal
      isOpen={isOpen}
      onClose={onClose}
      title={`${combatant.name} · 戰術面板`}
      maxWidth="max-w-3xl"
    >
      <div data-testid="combat-tactical-drawer" className="space-y-4">
        {/* 分頁切換（無編輯權限時只直接顯示情報／角色卡，不顯示無效分頁鈕） */}
        {canEdit && (
          <div className="flex items-center gap-2 border-b border-cool-line pb-2 flex-wrap">
            <button
              type="button"
              data-testid="drawer-tab-tactical"
              onClick={() => setTab('tactical')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-colors duration-120 border ${
                tab === 'tactical'
                  ? 'bg-signal-accent text-white border-signal-accent'
                  : 'bg-cool-panel text-ink-2 border-cool-line hover:text-ink'
              }`}
            >
              數值與狀態
            </button>
            {!isPlayer && isGmView && (
              <button
                type="button"
                data-testid="drawer-tab-reveal"
                onClick={() => setTab('reveal')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-colors duration-120 border ${
                  tab === 'reveal'
                    ? 'bg-signal-accent text-white border-signal-accent'
                    : 'bg-cool-panel text-ink-2 border-cool-line hover:text-ink'
                }`}
              >
                情報揭露（{REVEAL_TIER_LABELS[combatant.revealTier ?? 0]}）
              </button>
            )}
            <button
              type="button"
              data-testid="drawer-tab-sheet"
              onClick={() => setTab('sheet')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-colors duration-120 border ${
                tab === 'sheet'
                  ? 'bg-signal-accent text-white border-signal-accent'
                  : 'bg-cool-panel text-ink-2 border-cool-line hover:text-ink'
              }`}
            >
              完整角色卡
            </button>
          </div>
        )}

        {feedbackMsg && (
          <div
            data-testid="drawer-feedback-alert"
            className="px-3 py-2 rounded bg-signal-hp/10 border border-signal-hp/40 text-xs font-bold text-[#8c2d36]"
          >
            △ {feedbackMsg}
          </div>
        )}

        {/* 分頁 1：數值與狀態 */}
        {canEdit && tab === 'tactical' && (
          <div className="space-y-4">
            {/* 第 2 階段：輸入傷害量與類型，自動套用相性、防禦、力竭與優勢點 */}
            {onApplyDamage && (
              <DamagePanel
                combatantId={combatant.instanceId}
                onApplyDamage={(payload) => onApplyDamage(combatant.instanceId, payload)}
                onResolveRuling={(mode, payload) => onResolveStaggerRuling?.(combatant.instanceId, mode, payload)}
              />
            )}

            {/* 快速單位用完可以留下來：存成 NPC 名冊裡的一張卡 */}
            {combatant.sourceType === 'quick' && isGmView && onSaveQuickToLibrary && (
              <button
                type="button"
                data-testid="drawer-save-quick-npc"
                onClick={() => onSaveQuickToLibrary(combatant.instanceId)}
                className="px-2.5 py-1 rounded bg-cool-panel-2 border border-cool-line text-ink text-xs font-bold hover:bg-cool-panel"
              >
                存入 NPC 名冊
              </button>
            )}

            {/* 直接調整數值區 */}
            <div className="p-3.5 rounded bg-cool-card border border-cool-line space-y-3 tabular-nums">
              <div className="text-xs font-bold text-ink flex items-center justify-between">
                <span>直接調整數值</span>
                <span className="text-t11 text-ink-2">
                  HP {combatant.hp?.current}/{combatant.hp?.max} · MP {combatant.mp?.current}/{combatant.mp?.max}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* HP 輸入 */}
                <div className="p-2.5 rounded bg-cool-panel-2 border border-cool-line space-y-2">
                  <div className="text-t11 font-bold text-signal-hp">生命值 HP</div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      data-testid="drawer-hp-input"
                      value={hpInput}
                      onChange={(e) => setHpInput(e.target.value)}
                      className="w-20 px-2 py-1 rounded bg-cool-card border border-cool-line text-xs font-bold text-ink focus:outline-none focus:border-ink"
                    />
                    <button
                      type="button"
                      data-testid="drawer-hp-sub"
                      onClick={() => handleApplyHpInput(-1)}
                      className="px-2.5 py-1 rounded bg-signal-hp text-white text-xs font-bold hover:bg-[#8c3235]"
                    >
                      扣減 HP
                    </button>
                    <button
                      type="button"
                      data-testid="drawer-hp-add"
                      onClick={() => handleApplyHpInput(1)}
                      className="px-2.5 py-1 rounded bg-signal-ok text-white text-xs font-bold hover:bg-[#245c45]"
                    >
                      恢復 HP
                    </button>
                  </div>
                </div>

                {/* MP 輸入 */}
                <div className="p-2.5 rounded bg-cool-panel-2 border border-cool-line space-y-2">
                  <div className="text-t11 font-bold text-signal-mp">精神力 MP</div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      data-testid="drawer-mp-input"
                      value={mpInput}
                      onChange={(e) => setMpInput(e.target.value)}
                      className="w-20 px-2 py-1 rounded bg-cool-card border border-cool-line text-xs font-bold text-ink focus:outline-none focus:border-ink"
                    />
                    <button
                      type="button"
                      data-testid="drawer-mp-sub"
                      onClick={() => handleApplyMpInput(-1)}
                      className="px-2.5 py-1 rounded bg-signal-mp text-white text-xs font-bold hover:bg-[#27527a]"
                    >
                      扣減 MP
                    </button>
                    <button
                      type="button"
                      data-testid="drawer-mp-add"
                      onClick={() => handleApplyMpInput(1)}
                      className="px-2.5 py-1 rounded bg-cool-panel border border-cool-line text-ink text-xs font-bold hover:bg-cool-shade"
                    >
                      恢復 MP
                    </button>
                  </div>
                </div>
              </div>

              {/* 玩家 IP 與物語點 ／ 行動次數微調 */}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-cool-line/70 flex-wrap text-xs">
                {isPlayer && (
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#833f12]">
                        IP {combatant.ip?.current ?? 6}/{combatant.ip?.max ?? 6}
                      </span>
                      <button
                        type="button"
                        onClick={() => onResourceDelta?.(combatant.instanceId, 'ip', -1)}
                        className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onResourceDelta?.(combatant.instanceId, 'ip', 1)}
                        className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                      >
                        +1
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#4f2e67]">
                        物語點 {combatant.fabulaPoints ?? 3}
                      </span>
                      <button
                        type="button"
                        onClick={() => onResourceDelta?.(combatant.instanceId, 'fp', -1)}
                        className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onResourceDelta?.(combatant.instanceId, 'fp', 1)}
                        className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-ink font-bold hover:bg-cool-shade"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                )}

                {canControlTurn && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-ink-2">
                    本輪行動：{combatant.turnsRemaining}/{combatant.turnsMax}
                  </span>
                  <button
                    type="button"
                    data-testid="drawer-turn-minus"
                    onClick={() => onAdjustTurns?.(combatant.instanceId, -1)}
                    className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-t11 font-bold text-ink hover:bg-cool-shade"
                  >
                    -1 行動
                  </button>
                  <button
                    type="button"
                    data-testid="drawer-turn-plus"
                    onClick={() => onAdjustTurns?.(combatant.instanceId, 1)}
                    className="px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-t11 font-bold text-ink hover:bg-cool-shade"
                  >
                    +1 行動
                  </button>
                  {canSpendSup && (
                    <button
                      type="button"
                      data-testid="drawer-spend-superiority"
                      onClick={() => onSpendSuperiority?.(combatant.instanceId)}
                      className="px-2 py-0.5 rounded bg-signal-accent text-white text-t11 font-bold hover:bg-[#8c3235]"
                    >
                      消耗 1 點追加行動
                    </button>
                  )}
                </div>
                )}
              </div>
            </div>

            {/* 四維即時骰面 ＋ 六大狀態異常（與跑團面板同源 4+2 網格） */}
            <div className="p-3.5 rounded bg-cool-card border border-cool-line space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-ink">當前屬性與六大狀態異常</span>
                <div className="flex items-center gap-2 text-t11 font-bold text-ink tabular-nums">
                  <span>DEX d{effStats.attributes.dex}</span>
                  <span>·</span>
                  <span>INS d{effStats.attributes.ins}</span>
                  <span>·</span>
                  <span>MIG d{effStats.attributes.mig}</span>
                  <span>·</span>
                  <span>WLP d{effStats.attributes.wlp}</span>
                  <span className="text-ink-3">|</span>
                  <span>DEF {effStats.defense}</span>
                  <span>·</span>
                  <span>M.DEF {effStats.magicDefense}</span>
                </div>
              </div>

              <div data-testid="drawer-affliction-grid" className="grid grid-cols-4 gap-1.5">
                {afflictionRows.map((row) => {
                  const isActive = Boolean(combatant.statusEffects?.[row.key]);
                  const isImmune = (combatant.statusImmunities || []).includes(row.name);
                  const spanClass = row.stats.length > 1 ? 'col-span-2' : 'col-span-1';
                  return (
                    <button
                      key={row.key}
                      type="button"
                      data-testid={`combat-affliction-${row.key}`}
                      aria-pressed={isActive}
                      onClick={() => handleStatusClick(row.key)}
                      title={`${row.name}：${row.desc}${isImmune ? '（此單位免疫）' : ''}`}
                      className={`${spanClass} px-2 py-1.5 rounded border text-xs transition-colors duration-120 flex items-center justify-between gap-1 ${
                        isActive
                          ? `${AFFLICTION_ACTIVE_CLASS[row.key]} font-bold`
                          : isImmune
                            ? 'border-cool-shade bg-cool-panel-2 text-ink-3 cursor-not-allowed'
                            : 'border-cool-line bg-cool-card text-ink hover:border-ink-2'
                      }`}
                    >
                      <span className="font-bold">{row.name}</span>
                      <span className="text-t11">{isImmune ? '免疫' : row.effect}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 跨回合狀態：防禦、掩護對象、飛行、自訂暫時標籤（由 GM／單機控場，聯機玩家不可改） */}
            {canControlTurn && (
            <div className="p-3.5 rounded bg-cool-card border border-cool-line space-y-3">
              <div className="text-xs font-bold text-ink">跨回合狀態與暫時標籤</div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  data-testid="drawer-toggle-guard"
                  aria-pressed={Boolean(combatant.isGuarding)}
                  onClick={() => handleGuardChange(!combatant.isGuarding, combatant.coveringId)}
                  className={`px-3 py-1.5 rounded border text-xs font-bold flex items-center gap-1.5 transition-colors duration-120 ${
                    combatant.isGuarding
                      ? 'bg-signal-mp text-white border-signal-mp'
                      : 'bg-cool-panel-2 text-ink border-cool-line hover:bg-cool-panel'
                  }`}
                >
                  <GiCheckedShield className="w-3.5 h-3.5" />
                  <span>防禦中</span>
                </button>

                {combatant.isGuarding && sameSideAllies.length > 0 && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-ink-2 font-bold">掩護對象：</span>
                    <select
                      data-testid="drawer-cover-select"
                      value={combatant.coveringId || ''}
                      onChange={(e) => handleGuardChange(true, e.target.value || null)}
                      className="px-2 py-1 rounded bg-cool-card border border-cool-line text-xs font-bold text-ink focus:outline-none"
                    >
                      <option value="">不掩護他人</option>
                      {sameSideAllies.map((ally) => (
                        <option
                          key={ally.instanceId}
                          value={ally.instanceId}
                          disabled={Boolean(ally.coveringId)}
                        >
                          {ally.name}{ally.coveringId ? '（正在掩護他人）' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  data-testid="drawer-toggle-flying"
                  aria-pressed={Boolean(combatant.isFlying)}
                  onClick={() => onToggleFlying?.(combatant.instanceId)}
                  className={`px-3 py-1.5 rounded border text-xs font-bold flex items-center gap-1.5 transition-colors duration-120 ${
                    combatant.isFlying
                      ? 'bg-signal-ip text-white border-signal-ip'
                      : 'bg-cool-panel-2 text-ink border-cool-line hover:bg-cool-panel'
                  }`}
                >
                  <GiAngelWings className="w-3.5 h-3.5" />
                  <span>飛行中</span>
                </button>
              </div>

              {/* 暫時狀態標籤 */}
              <div className="space-y-2 pt-2 border-t border-cool-line/70">
                <form onSubmit={handleAddCustomTag} className="flex items-center gap-1.5 flex-wrap">
                  <input
                    type="text"
                    placeholder="輸入持續咒語或狀態（如：屏障、挑釁：魔像）"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    className="flex-1 min-w-[180px] px-2.5 py-1 rounded bg-cool-panel-2 border border-cool-line text-xs text-ink focus:outline-none focus:border-ink"
                  />
                  <JRPGButton type="submit" variant="secondary" size="xs" icon={Plus}>
                    新增狀態標籤
                  </JRPGButton>
                </form>

                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-t11 text-ink-2 font-bold mr-1">常用快貼：</span>
                  {QUICK_TAGS.map((qt) => (
                    <button
                      key={qt}
                      type="button"
                      onClick={() => onAddTag?.(combatant.instanceId, qt)}
                      className="px-2 py-0.5 rounded bg-cool-panel-2 border border-cool-line text-t11 text-ink hover:bg-cool-panel"
                    >
                      + {qt}
                    </button>
                  ))}
                </div>

                {(combatant.tempTags || []).length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {(combatant.tempTags || []).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cool-panel border border-cool-line text-xs font-bold text-ink"
                      >
                        <span>✦ {tag}</span>
                        <button
                          type="button"
                          onClick={() => onRemoveTag?.(combatant.instanceId, tag)}
                          className="text-ink-3 hover:text-signal-hp"
                          title="移除標籤"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            )}

            {/* 敵方專屬：反派終結點與武器施壓點設定 */}
            {!isPlayer && isGmView && (
              <div className="p-3.5 rounded bg-cool-card border border-cool-line space-y-4">
                {/* 反派控制 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                      <GiCrown className="w-4 h-4 text-[#8c2d36]" />
                      <span>反派位階與終結點</span>
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {Object.entries(VILLAIN_TIERS).map(([tierKey, info]) => (
                        <button
                          key={tierKey}
                          type="button"
                          onClick={() => onSetVillainTier?.(combatant.instanceId, tierKey)}
                          className={`px-2 py-0.5 rounded border text-t11 font-bold transition-colors duration-120 ${
                            (combatant.villainTier || 'none') === tierKey
                              ? 'bg-signal-accent text-white border-signal-accent'
                              : 'bg-cool-panel-2 text-ink-2 border-cool-line hover:text-ink'
                          }`}
                        >
                          {info.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {combatant.villainTier && combatant.villainTier !== 'none' && (
                    <div className="p-2.5 rounded bg-cool-panel-2 border border-cool-line space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                        <span className="font-bold text-[#8c2d36] tabular-nums">
                          目前終結點：{combatant.ultimaPoints?.current ?? 0} / {combatant.ultimaPoints?.max ?? 5}
                        </span>
                        <button
                          type="button"
                          data-testid="drawer-grant-party-fp"
                          onClick={() => onGrantPartyFp?.()}
                          className="px-2 py-0.5 rounded bg-cool-card border border-cool-line text-t11 font-bold text-[#4f2e67] hover:bg-cool-panel inline-flex items-center gap-1"
                        >
                          <GiSparkles className="w-3 h-3" /> 全體玩家獲得 1 點物語點
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          disabled={(combatant.ultimaPoints?.current ?? 0) <= 0}
                          onClick={() => onSpendUltima?.(combatant.instanceId, 'reroll')}
                          className="px-2.5 py-1 rounded bg-cool-card border border-cool-line text-t11 font-bold text-ink hover:bg-cool-panel disabled:opacity-50"
                        >
                          重擲檢定（-1）
                        </button>
                        <button
                          type="button"
                          data-testid="drawer-villain-recovery"
                          disabled={(combatant.ultimaPoints?.current ?? 0) <= 0}
                          onClick={() => onSpendUltima?.(combatant.instanceId, 'recovery')}
                          className="px-2.5 py-1 rounded bg-cool-card border border-cool-line text-t11 font-bold text-ink hover:bg-cool-panel disabled:opacity-50"
                        >
                          重整態勢（-1：清異常＋回 50 MP）
                        </button>
                        <button
                          type="button"
                          disabled={(combatant.ultimaPoints?.current ?? 0) <= 0}
                          onClick={() => onSpendUltima?.(combatant.instanceId, 'escape')}
                          className="px-2.5 py-1 rounded bg-cool-card border border-cool-line text-t11 font-bold text-ink hover:bg-cool-panel disabled:opacity-50"
                        >
                          撤離戰場（-1）
                        </button>
                        {combatant.villainTier !== 'supreme' && (
                          <button
                            type="button"
                            data-testid="drawer-villain-escalate"
                            onClick={() => onEscalateVillain?.(combatant.instanceId)}
                            className="px-2.5 py-1 rounded bg-signal-accent text-white text-t11 font-bold hover:bg-[#8c3235]"
                          >
                            反派升級
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 精英與冠位：武器施壓點現場設定 */}
                {(combatant.rank === '精英' || combatant.rank === '冠位') && (
                  <div className="space-y-2 pt-3 border-t border-cool-line/70">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-ink flex items-center gap-1.5">
                        <GiCrossedSwords className="w-3.5 h-3.5 text-[#8c2d36]" />
                        <span>武器施壓點設定</span>
                      </span>
                      <span className="text-t11 text-ink-2 font-bold">
                        已選 {(combatant.pressurePoints || []).length} 項（{combatant.rank}建議 {recommendedPressureCount(combatant.rank)} 項）
                      </span>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
                      {PRESSURE_WEAPON_CATEGORIES.map((cat) => {
                        const active = (combatant.pressurePoints || []).includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            data-testid={`drawer-pressure-${cat}`}
                            aria-pressed={active}
                            onClick={() => onTogglePressurePoint?.(combatant.instanceId, cat)}
                            className={`py-1.5 px-1 rounded border text-t11 font-bold transition-colors duration-120 ${
                              active
                                ? 'bg-signal-accent text-white border-signal-accent'
                                : 'bg-cool-panel-2 text-ink border-cool-line hover:bg-cool-panel'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 分頁 2：敵方情報揭露（僅 GM 可見） */}
        {!isPlayer && isGmView && tab === 'reveal' && (
          <div data-testid="drawer-reveal-panel" className="space-y-4">
            {/* 研究檢定三階快捷鈕 */}
            <div className="p-3.5 rounded bg-cool-card border border-cool-line space-y-2.5">
              <div className="text-xs font-bold text-ink">
                情報公開階層（對應【研究】開放檢定結果）
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {REVEAL_TIERS.map((tier) => {
                  const active = (combatant.revealTier ?? 0) === tier;
                  return (
                    <button
                      key={String(tier)}
                      type="button"
                      data-testid={`reveal-tier-${tier}`}
                      aria-pressed={active}
                      onClick={() => onSetRevealTier?.(combatant.instanceId, tier)}
                      className={`px-3 py-1.5 rounded border text-xs font-bold transition-colors duration-120 ${
                        active
                          ? 'bg-signal-accent text-white border-signal-accent'
                          : 'bg-cool-panel-2 text-ink border-cool-line hover:bg-cool-panel'
                      }`}
                    >
                      {REVEAL_TIER_LABELS[tier]}
                    </button>
                  );
                })}
              </div>
              <p className="text-t12 text-ink-2">
                ※ 7+ 公開階級、物種與 HP／MP 數字；10+ 公開特質、屬性、雙防、全相性與施壓點；13+ 公開基本攻擊與咒語。亦可於下方單獨點選公開個別屬性相性或招式。
              </p>
            </div>

            {/* 九相單項公開 */}
            <div className="p-3.5 rounded bg-cool-card border border-cool-line space-y-2.5">
              <div className="text-xs font-bold text-ink">單項屬性相性公開（受傷命中時點擊即公開）</div>
              <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
                {DAMAGE_TYPES.map((type) => {
                  const unlockedByTier = combatant.revealTier === 'all' || Number(combatant.revealTier) >= 10;
                  const singleRevealed = Boolean(combatant.revealedAffinities?.[type]);
                  const isShown = unlockedByTier || singleRevealed;
                  const affKey = combatant.affinities?.[type] || 'normal';
                  const tStyle = TYPE_STYLES[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      data-testid={`reveal-aff-${type}`}
                      onClick={() => onToggleRevealAffinity?.(combatant.instanceId, type)}
                      className={`p-2 rounded border text-center flex flex-col items-center gap-0.5 transition-colors duration-120 ${
                        isShown
                          ? 'bg-signal-ip/15 border-signal-ip text-ink font-bold'
                          : 'bg-cool-panel-2 border-cool-line text-ink-3 hover:text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-1 text-xs font-bold">
                        <span className={`fu-icon ${tStyle?.color || ''}`}>{tStyle?.fuIcon}</span>
                        <span>{type}</span>
                      </span>
                      <span className="text-t10">{AFFINITY_STATES[affKey]?.label || '一般'}</span>
                      <span className="text-t10 inline-flex items-center gap-0.5">
                        {isShown ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {unlockedByTier ? '階層公開' : singleRevealed ? '已公開' : '隱藏'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {(combatant.pressurePoints || []).length > 0 && (
                <div className="pt-2 border-t border-cool-line/70 flex items-center gap-1.5 flex-wrap">
                  <span className="text-t11 font-bold text-ink-2">單項施壓點公開：</span>
                  {(combatant.pressurePoints || []).map((cat) => {
                    const unlockedByTier = combatant.revealTier === 'all' || Number(combatant.revealTier) >= 10;
                    const single = Boolean(combatant.revealedPressurePoints?.[cat]);
                    const isShown = unlockedByTier || single;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => onToggleRevealPressurePoint?.(combatant.instanceId, cat)}
                        className={`px-2 py-0.5 rounded border text-t11 font-bold inline-flex items-center gap-1 ${
                          isShown
                            ? 'bg-signal-ip/15 border-signal-ip text-ink'
                            : 'bg-cool-panel-2 border-cool-line text-ink-3'
                        }`}
                      >
                        {isShown ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 招式逐項公開 */}
            <div className="p-3.5 rounded bg-cool-card border border-cool-line space-y-2">
              <div className="text-xs font-bold text-ink">招式與特殊規則單獨公開</div>
              {(combatant.skills || []).length === 0 ? (
                <EmptyState
                  kind="combat-npc-skills"
                  icon={GiScrollUnfurled}
                  title="此單位無登錄招式"
                  teach="快速建立的小兵預設不帶招式；從怪物庫匯入即可顯示完整招式表。"
                />
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {(combatant.skills || []).map((sk) => {
                    const unlockedByTier = combatant.revealTier === 'all'
                      || (Number(combatant.revealTier) >= 13 && (sk.category === 'attack' || sk.category === 'spell'));
                    const isShown = unlockedByTier || Boolean(sk.isRevealed);
                    return (
                      <div
                        key={sk.id}
                        className={`p-2 rounded border text-xs flex items-start justify-between gap-2 ${
                          isShown
                            ? 'bg-signal-ip/10 border-signal-ip/60 text-ink'
                            : 'bg-cool-panel-2 border-cool-line text-ink-2'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold">{sk.name}</div>
                          {sk.desc && <p className="text-t12 text-ink-2 mt-0.5">{sk.desc}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleRevealSkill?.(combatant.instanceId, sk.id)}
                          className="px-2 py-1 rounded bg-cool-card border border-cool-line text-t11 font-bold text-ink inline-flex items-center gap-1 shrink-0"
                        >
                          {isShown ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{isShown ? '已公開' : '公開'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 分頁 3：完整角色卡（玩家或 GM 全知視角顯示原卡；玩家看敵人則顯示已揭露情報卡） */}
        {(tab === 'sheet' || (!canEdit && tab === 'tactical')) && (
          <div className="space-y-4">
            {isPlayer && combatant.rawCharData ? (
              <CharacterCard character={combatant.rawCharData} />
            ) : isGmView && combatant.rawNpcData ? (
              <NPCCardPreview npc={combatant.rawNpcData} />
            ) : (
              <div className="p-4 bg-cool-card rounded border border-cool-line space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-cool-line pb-2">
                  <h4 className="font-serif font-bold text-base text-ink">{combatant.name}</h4>
                  {view.showRankAndSpecies && (
                    <span className="text-ink-2 font-bold">
                      Lv {combatant.level} · {combatant.rank} · {combatant.species}
                    </span>
                  )}
                </div>

                {view.showStatsAndDef ? (
                  <div className="space-y-2">
                    {combatant.traits && (
                      <div className="text-ink-2">
                        <strong className="text-ink">特質：</strong>{combatant.traits}
                      </div>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-bold text-ink tabular-nums">
                      <div>DEX d{effStats.attributes.dex}</div>
                      <div>INS d{effStats.attributes.ins}</div>
                      <div>MIG d{effStats.attributes.mig}</div>
                      <div>WLP d{effStats.attributes.wlp}</div>
                      <div>DEF {effStats.defense}</div>
                      <div>M.DEF {effStats.magicDefense}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-ink-3 font-bold">能力數值與特質尚未查明（需【研究】檢定 10+）</div>
                )}

                <div className="pt-2 border-t border-cool-line/70 space-y-1.5">
                  <div className="font-bold text-ink">已公開招式與情報</div>
                  {view.visibleSkills.length === 0 ? (
                    <div className="text-ink-3">尚未查明任何招式（需【研究】檢定 13+ 或實戰揭露）</div>
                  ) : (
                    view.visibleSkills.map((sk) => (
                      <div key={sk.id} className="p-2 rounded bg-cool-panel-2 border border-cool-line">
                        <div className="font-bold text-ink">{sk.name}</div>
                        {sk.desc && <div className="text-t11 text-ink-2 mt-0.5">{sk.desc}</div>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </JRPGModal>
  );
}
