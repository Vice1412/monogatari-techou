import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Tag,
} from 'lucide-react';
import {
  GiDragonHead,
  GiVisoredHelm,
  GiCrossedSwords,
} from 'react-icons/gi';
import JRPGModal from '../../../components/ui/JRPGModal';
import JRPGButton from '../../../components/ui/JRPGButton';
import { JRPGInput, JRPGSelect } from '../../../components/ui/JRPGInput';
import JRPGBadge from '../../../components/ui/JRPGBadge';
import EmptyState from '../../../components/ui/EmptyState';
import { VILLAIN_TIERS } from '../../npc-workshop/data/constants';
import { exportNpcToCombatant } from '../../npc-workshop/utils/npcEngine';
import { exportCharacterToCombatant } from '../../character-sheet/utils/characterEngine';
import { withEn } from '../../../utils/properNouns';
import { isPlayerSideCombatant } from '../utils/combatEngine';

export default function AddCombatantModal({
  isOpen,
  onClose,
  npcLibrary = [],
  characterRoster = [],
  existingCombatants = [],
  onAddCombatant,
  encounterGroups = [],
  onSaveEncounterGroup,
  onDeployEncounterGroup,
  onDeleteEncounterGroup,
  initialTab = 'npc',
}) {
  const [tab, setTab] = useState(initialTab);
  const [encounterName, setEncounterName] = useState('');
  const hasEnemyOnField = existingCombatants.some((c) => c && !isPlayerSideCombatant(c));
  const [search, setSearch] = useState('');
  const [selectedFaction, setSelectedFaction] = useState('ALL');

  // 快速自訂小兵／召喚物表單狀態
  const [quickName, setQuickName] = useState('支援小兵');
  const [quickLevel, setQuickLevel] = useState(5);
  const [quickFaction, setQuickFaction] = useState('敵方');
  const [quickRank, setQuickRank] = useState('士兵');
  const [quickChampMult, setQuickChampMult] = useState(2);
  const [quickVillainTier, setQuickVillainTier] = useState('none');
  const [quickHp, setQuickHp] = useState(40);
  const [quickMp, setQuickMp] = useState(20);
  const [quickDef, setQuickDef] = useState(8);
  const [quickMDef, setQuickMDef] = useState(8);
  const [quickInit, setQuickInit] = useState(7);

  const factions = useMemo(() => {
    const s = new Set(['未分類']);
    npcLibrary.forEach((n) => {
      if (n.faction && n.faction.trim()) s.add(n.faction.trim());
    });
    return Array.from(s);
  }, [npcLibrary]);

  const filteredNpcs = useMemo(() => (
    npcLibrary.filter((n) => {
      if (selectedFaction !== 'ALL' && (n.faction || '未分類') !== selectedFaction) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const mName = (n.name || '').toLowerCase().includes(q);
        const mRole = (n.role || '').toLowerCase().includes(q);
        const mTags = (n.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!mName && !mRole && !mTags) return false;
      }
      return true;
    })
  ), [npcLibrary, selectedFaction, search]);

  const filteredChars = useMemo(() => {
    if (!search.trim()) return characterRoster;
    const q = search.toLowerCase();
    return characterRoster.filter(
      (c) => (c.name || '').toLowerCase().includes(q) || (c.identity || '').toLowerCase().includes(q)
    );
  }, [characterRoster, search]);

  const countOnField = (sourceId) => existingCombatants.filter((c) => c.sourceId === sourceId).length;

  const handleAddNpc = (npc) => {
    const combatant = exportNpcToCombatant(npc);
    onAddCombatant(combatant);
  };

  const handleAddChar = (char) => {
    const combatant = exportCharacterToCombatant(char);
    onAddCombatant(combatant);
  };

  const handleAddAllChars = () => {
    filteredChars.forEach((char) => {
      if (countOnField(char.id) === 0) {
        onAddCombatant(exportCharacterToCombatant(char));
      }
    });
  };

  const handleAddQuick = (e) => {
    e.preventDefault();
    const isPlayerSide = quickFaction === '玩家隊伍';
    const mult = quickRank === '冠位' ? Math.max(1, parseInt(quickChampMult, 10) || 2) : 1;
    const turnsMax = isPlayerSide ? 1 : quickRank === '精英' ? 2 : quickRank === '冠位' ? mult : 1;
    const pressureMax = isPlayerSide ? 0 : quickRank === '精英' ? 4 : quickRank === '冠位' ? (2 + mult * 2) : 0;
    const vTier = isPlayerSide ? 'none' : quickVillainTier;
    const upMax = VILLAIN_TIERS[vTier]?.up || 0;
    const hpVal = Math.max(1, parseInt(quickHp, 10) || 40);
    const mpVal = Math.max(0, parseInt(quickMp, 10) || 20);

    const combatant = {
      instanceId: `comb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sourceId: `quick_${Date.now()}`,
      sourceType: 'quick',
      name: quickName || '小兵',
      avatar: null,
      faction: quickFaction,
      level: Math.max(1, parseInt(quickLevel, 10) || 5),
      rank: isPlayerSide ? '玩家' : quickRank,
      championMultiplier: mult,
      villainTier: vTier,
      ultimaPoints: { current: upMax, max: upMax },
      role: '臨時單位',
      species: '臨時',
      hp: {
        current: hpVal,
        max: hpVal,
        crisisThreshold: Math.floor(hpVal / 2),
      },
      mp: {
        current: mpVal,
        max: mpVal,
      },
      baseAttributes: { dex: 8, ins: 8, mig: 8, wlp: 8 },
      attributes: { dex: 8, ins: 8, mig: 8, wlp: 8 },
      defense: parseInt(quickDef, 10) || 8,
      magicDefense: parseInt(quickMDef, 10) || 8,
      initiative: parseInt(quickInit, 10) || 0,
      turnsMax,
      turnsRemaining: turnsMax,
      hasActed: false,
      row: isPlayerSide ? 'front' : null,
      isGuarding: false,
      coveringId: null,
      isFlying: false,
      tempTags: [],
      statusEffects: { slow: false, dazed: false, weak: false, shaken: false, enraged: false, poisoned: false },
      statusImmunities: [],
      affinities: {},
      pressurePoints: [],
      pressureClock: { filled: 0, max: pressureMax },
      isStaggered: false,
      revealTier: isPlayerSide ? 'all' : 0,
      revealedAffinities: {},
      revealedPressurePoints: {},
      defeatedState: null,
      skills: [],
    };
    onAddCombatant(combatant);
    onClose();
  };

  return (
    <JRPGModal
      isOpen={isOpen}
      onClose={onClose}
      title="調度參戰者"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-cool-line/80 pb-2 flex-wrap">
          <button
            type="button"
            data-testid="add-tab-npc"
            onClick={() => setTab('npc')}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1.5 border ${
              tab === 'npc'
                ? 'bg-signal-accent text-white border-signal-accent'
                : 'bg-cool-panel text-ink-2 hover:text-ink hover:bg-cool-shade border-cool-line'
            }`}
          >
            <GiDragonHead className="w-3.5 h-3.5" /> 怪物庫選取 ({npcLibrary.length})
          </button>
          <button
            type="button"
            data-testid="add-tab-character"
            onClick={() => setTab('character')}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1.5 border ${
              tab === 'character'
                ? 'bg-signal-accent text-white border-signal-accent'
                : 'bg-cool-panel text-ink-2 hover:text-ink hover:bg-cool-shade border-cool-line'
            }`}
          >
            <GiVisoredHelm className="w-3.5 h-3.5" /> 玩家名冊選取 ({characterRoster.length})
          </button>
          <button
            type="button"
            data-testid="add-tab-quick"
            onClick={() => setTab('quick')}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1.5 border ${
              tab === 'quick'
                ? 'bg-signal-accent text-white border-signal-accent'
                : 'bg-cool-panel text-ink-2 hover:text-ink hover:bg-cool-shade border-cool-line'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>快速建立小兵／召喚物</span>
          </button>
          {onDeployEncounterGroup && (
            <button
              type="button"
              data-testid="add-tab-encounter"
              onClick={() => setTab('encounter')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1.5 border ${
                tab === 'encounter'
                  ? 'bg-signal-accent text-white border-signal-accent'
                  : 'bg-cool-panel text-ink-2 hover:text-ink hover:bg-cool-shade border-cool-line'
              }`}
            >
              <GiCrossedSwords className="w-3.5 h-3.5" /> 遭遇組 ({encounterGroups.length})
            </button>
          )}
        </div>

        {/* 分頁 4：遭遇組 */}
        {tab === 'encounter' && onDeployEncounterGroup && (
          <div data-testid="encounter-tab" className="space-y-3">
            <form
              className="flex items-center gap-2 flex-wrap"
              onSubmit={(e) => {
                e.preventDefault();
                if (!hasEnemyOnField) return;
                onSaveEncounterGroup?.(encounterName);
                setEncounterName('');
              }}
            >
              <input
                type="text"
                data-testid="encounter-name"
                value={encounterName}
                onChange={(e) => setEncounterName(e.target.value)}
                placeholder="例：森林伏擊・哥布林三隻"
                className="flex-1 min-w-[200px] px-3 py-1.5 rounded bg-cool-panel-2 border border-cool-line text-xs text-ink focus:outline-none focus:border-ink"
              />
              <JRPGButton type="submit" variant="secondary" size="sm" disabled={!hasEnemyOnField} data-testid="encounter-save">
                把目前敵方存成遭遇組
              </JRPGButton>
            </form>

            {encounterGroups.length === 0 ? (
              <EmptyState
                kind="encounter-groups"
                icon={GiCrossedSwords}
                title="還沒有遭遇組。"
                teach="先把敵人加上場，再按『把目前敵方存成遭遇組』。"
              />
            ) : (
              <ul className="space-y-2">
                {encounterGroups.map((g) => (
                  <li key={g.id} data-testid="encounter-item" className="p-3 rounded border border-cool-line bg-cool-card flex items-center justify-between gap-2 flex-wrap">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-ink break-words">{g.name}</div>
                      <div className="text-t12 text-ink-2 break-words">{(g.members || []).map((m) => m.name).join('、')}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <JRPGButton
                        variant="primary"
                        size="xs"
                        data-testid="encounter-deploy"
                        onClick={() => { onDeployEncounterGroup(g.id); onClose(); }}
                      >
                        整組上場
                      </JRPGButton>
                      <button
                        type="button"
                        data-testid="encounter-delete"
                        onClick={() => onDeleteEncounterGroup?.(g.id)}
                        className="px-2 py-1 rounded border border-cool-line text-t12 font-bold text-ink-2 hover:text-signal-hp hover:border-signal-hp"
                      >
                        刪除遭遇組
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* 分頁 1：怪物庫 */}
        {tab === 'npc' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="搜尋怪物名稱、定位或標籤..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-cool-card border border-cool-line rounded pl-8 pr-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <select
                value={selectedFaction}
                onChange={(e) => setSelectedFaction(e.target.value)}
                className="bg-cool-card border border-cool-line rounded px-2.5 py-1.5 text-xs text-ink focus:outline-none font-medium"
              >
                <option value="ALL">全部陣營 ({npcLibrary.length})</option>
                {factions.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {filteredNpcs.length === 0 ? (
                <EmptyState
                  kind="combat-add-npc"
                  icon={GiDragonHead}
                  title="找不到符合條件的怪物"
                  teach="請先在【NPC工坊】儲存怪物，或切至「快速建立小兵／召喚物」臨時新增。"
                />
              ) : (
                filteredNpcs.map((npc) => (
                  <div
                    key={npc.id}
                    className="p-3 rounded bg-cool-card border border-cool-line hover:border-ink-2 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded bg-cool-panel border border-cool-line flex items-center justify-center font-bold text-ink text-sm shrink-0">
                        {npc.name?.[0] || '魔'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs text-ink truncate">{npc.name}</span>
                          <JRPGBadge variant="ink" size="xs">Lv {npc.level}</JRPGBadge>
                          <JRPGBadge variant="slate" size="xs">
                            {npc.rank === '冠位' && (npc.championMultiplier || 1) > 1
                              ? `冠位 ${npc.championMultiplier}`
                              : npc.rank}
                          </JRPGBadge>
                          {npc.villainTier && npc.villainTier !== 'none' && (
                            <JRPGBadge variant="rank-top" size="xs">
                              {VILLAIN_TIERS[npc.villainTier]?.label}
                            </JRPGBadge>
                          )}
                        </div>
                        <div className="text-t11 text-ink-2 mt-0.5">
                          <span>{withEn(npc.role)}</span>
                          {npc.faction && (
                            <span className="ml-2 text-ink font-bold inline-flex items-center gap-0.5">
                              <Tag className="w-2.5 h-2.5" />
                              {npc.faction}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {countOnField(npc.id) > 0 && (
                        <span className="text-t11 font-bold text-ink-2 tabular-nums">
                          在場 ×{countOnField(npc.id)}
                        </span>
                      )}
                      <JRPGButton
                        variant="primary"
                        size="xs"
                        data-testid={`add-npc-${npc.id}`}
                        onClick={() => handleAddNpc(npc)}
                      >
                        + 加入戰場
                      </JRPGButton>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 分頁 2：玩家名冊 */}
        {tab === 'character' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="搜尋角色姓名或身份..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-cool-card border border-cool-line rounded pl-8 pr-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                />
              </div>
              {filteredChars.length > 0 && (
                <JRPGButton
                  variant="secondary"
                  size="xs"
                  data-testid="add-all-chars"
                  onClick={handleAddAllChars}
                >
                  未上場全數加入
                </JRPGButton>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {filteredChars.length === 0 ? (
                <EmptyState
                  kind="combat-add-char"
                  icon={GiVisoredHelm}
                  title="名冊內找不到角色"
                  teach="請先在【角色卡助手】建立冒險者角色。"
                />
              ) : (
                filteredChars.map((char) => (
                  <div
                    key={char.id}
                    className="p-3 rounded bg-cool-card border border-cool-line hover:border-signal-mp flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded bg-cool-panel border border-cool-line flex items-center justify-center font-bold text-ink text-sm shrink-0">
                        {char.name?.[0] || '勇'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-ink truncate">{char.name}</span>
                          <JRPGBadge variant="zinc" size="xs">Lv {char.level || 5}</JRPGBadge>
                        </div>
                        <div className="text-t11 text-ink-2 truncate mt-0.5">
                          {char.identity}
                        </div>
                      </div>
                    </div>

                    {countOnField(char.id) > 0 ? (
                      <span className="px-2.5 py-1 rounded bg-cool-panel border border-cool-line text-t11 font-bold text-ink-2">
                        已在場上
                      </span>
                    ) : (
                      <JRPGButton
                        variant="primary"
                        size="xs"
                        data-testid={`add-char-${char.id}`}
                        onClick={() => handleAddChar(char)}
                      >
                        + 加入陣營
                      </JRPGButton>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 分頁 3：快速自訂小兵／召喚物 */}
        {tab === 'quick' && (
          <form onSubmit={handleAddQuick} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <JRPGInput
                label="名稱"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
              />
              <JRPGSelect
                label="歸屬陣營"
                value={quickFaction}
                onChange={(e) => setQuickFaction(e.target.value)}
                options={[
                  { value: '敵方', label: '敵方陣營' },
                  { value: '玩家隊伍', label: '玩家陣營（友方召喚物／隨從）' },
                ]}
              />
            </div>

            {quickFaction !== '玩家隊伍' && (
              <div className="grid grid-cols-3 gap-3">
                <JRPGSelect
                  label="敵方階級"
                  value={quickRank}
                  onChange={(e) => setQuickRank(e.target.value)}
                  options={[
                    { value: '士兵', label: '士兵（1 動）' },
                    { value: '精英', label: '精英（2 動）' },
                    { value: '冠位', label: '冠位（多動）' },
                  ]}
                />
                {quickRank === '冠位' && (
                  <JRPGInput
                    label="冠位倍率（幾動）"
                    type="number"
                    value={quickChampMult}
                    onChange={(e) => setQuickChampMult(e.target.value)}
                  />
                )}
                <JRPGSelect
                  label="反派位階"
                  value={quickVillainTier}
                  onChange={(e) => setQuickVillainTier(e.target.value)}
                  options={Object.entries(VILLAIN_TIERS).map(([k, v]) => ({
                    value: k,
                    label: v.up > 0 ? `${v.label}（終結點 ${v.up}）` : v.label,
                  }))}
                />
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <JRPGInput
                label="最大 HP"
                type="number"
                value={quickHp}
                onChange={(e) => setQuickHp(e.target.value)}
              />
              <JRPGInput
                label="最大 MP"
                type="number"
                value={quickMp}
                onChange={(e) => setQuickMp(e.target.value)}
              />
              <JRPGInput
                label="等級"
                type="number"
                value={quickLevel}
                onChange={(e) => setQuickLevel(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <JRPGInput
                label="DEF"
                type="number"
                value={quickDef}
                onChange={(e) => setQuickDef(e.target.value)}
              />
              <JRPGInput
                label="M.DEF"
                type="number"
                value={quickMDef}
                onChange={(e) => setQuickMDef(e.target.value)}
              />
              <JRPGInput
                label="先攻值"
                type="number"
                value={quickInit}
                onChange={(e) => setQuickInit(e.target.value)}
              />
            </div>

            <div className="flex justify-end pt-2">
              <JRPGButton type="submit" variant="primary" size="sm">
                + 確認建立並上場
              </JRPGButton>
            </div>
          </form>
        )}
      </div>
    </JRPGModal>
  );
}
