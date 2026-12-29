import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  RotateCcw,
  Trash2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Eye,
  EyeOff,
  Flag,
  Undo2,
} from 'lucide-react';
import {
  GiCheckedShield,
  GiCrossedSwords,
  GiPocketWatch,
  GiSpikedDragonHead,
  GiScales,
  GiSparkles,
} from 'react-icons/gi';
import JRPGButton from '../../components/ui/JRPGButton';
import EmptyState from '../../components/ui/EmptyState';
import JRPGBadge from '../../components/ui/JRPGBadge';
import ClockTracker from '../../components/ui/ClockTracker';
import CombatantCard from './components/CombatantCard';
import CombatTurnStrip from './components/CombatTurnStrip';
import AddCombatantModal from './components/AddCombatantModal';
import CharacterDrawer from './components/CharacterDrawer';
import CombatLogPanel from './components/CombatLogPanel';
import { STAGGER_RULING_OPTIONS } from './components/DamagePanel';
import {
  applyDamageToCombatant,
  applyHealingToCombatant,
  appendCombatLog,
  pushUndoSnapshot,
  popUndoSnapshot,
  relabelDuplicateCombatants,
} from './utils/damageEngine';
import {
  createEncounterGroup,
  expandEncounterGroup,
  normalizeEncounterGroups,
  carryOverVillainUltima,
  quickCombatantToNpc,
} from './utils/encounterOps';
import { migrateNpcState, exportNpcToCombatant } from '../npc-workshop/utils/npcEngine';
import { syncCombatantToRoster } from '../character-sheet/utils/characterEngine';
import { VILLAIN_TIERS } from '../npc-workshop/data/constants';
import { STORAGE_KEYS } from '../../data/keys';
import { readJSON, writeJSON, subscribeRemote } from '../../data/store';
import { useCloud } from '../../data/useCloud';
import { cloud } from '../../data/cloudController';
import { clampResource } from '../../../shared/schema';
import {
  SUPERIORITY_MAX,
  normalizeCombatState,
  normalizeCombatant,
  isPlayerSideCombatant,
  getHighestEnemyInitiative,
  hasActiveVillainOnField,
  resolveVariantInitiativeSide,
  countSideTurns,
  completeCombatantTurn,
  restoreCombatantTurn,
  adjustCombatantTurns,
  startSurpriseRound,
  advanceNextRound,
  toggleBattleRule,
  setCombatantRow,
  gainSuperiorityPoint,
  spendSuperiorityPoint,
  setPressureClockFilled,
  toggleCombatantPressurePoint,
  toggleCombatantStatus,
  setCombatantGuard,
  clearCombatantGuard,
  toggleCombatantFlying,
  addCombatantTempTag,
  removeCombatantTempTag,
  spendVillainUltima,
  escalateVillain,
  grantPartyFabulaPoint,
  setCombatantDefeatedState,
  clearConflictSceneStates,
  setEnemyRevealTier,
  toggleRevealAffinity,
  toggleRevealPressurePoint,
  toggleRevealSkill,
  enforceCombatRowCollapse,
  setStaggerVulnerabilityRuling,
  needsStaggerVulnerabilityRuling,
} from './utils/combatEngine';

const COMBAT_STORAGE_KEY = STORAGE_KEYS.activeCombat;

const BATTLE_RULE_ITEMS = [
  {
    key: 'initiativeVariant',
    label: '先攻變體',
    desc: '不擲先攻骰：無反派時玩家方先攻；有反派時敵方先攻',
  },
  {
    key: 'pressureAndStagger',
    label: '承壓與力竭',
    desc: '精英／冠位附承壓命刻與武器施壓點；填滿力竭作廢本輪行動並將中性與抗性全轉弱點',
  },
  {
    key: 'combatRows',
    label: '前後排',
    desc: '玩家陣營可切換前／後排（後排受擊 -5、近戰 -5、禁掩護；後排人數 ≥ 前排自動推回前排）',
  },
  {
    key: 'superiority',
    label: '優勢點',
    desc: '雙方共用拔河計量（上限 5 點），每人每回合可消耗 1 點追加一次行動',
  },
];

export default function CombatTracker({
  initialState = null,
  initialRulesOpen = false,
  initialDrawerId = null,
  initialDrawerTab = 'tactical',
}) {
  const [combatState, setCombatState] = useState(() => {
    if (initialState) return normalizeCombatState(initialState);
    const saved = readJSON(COMBAT_STORAGE_KEY, null);
    return normalizeCombatState(saved);
  });

  const [isRulesOpen, setIsRulesOpen] = useState(Boolean(initialRulesOpen));
  const [isClocksExpanded, setIsClocksExpanded] = useState(true);
  const [previewAsPlayer, setPreviewAsPlayer] = useState(false);
  const [mobileSideTab, setMobileSideTab] = useState('all'); // 'all' | 'players' | 'enemies'
  const [bannerAlert, setBannerAlert] = useState('');

  // 事件橫幅 5 秒後自動淡出收起，避免長期佔據戰場上方
  useEffect(() => {
    if (!bannerAlert) return undefined;
    const timer = setTimeout(() => setBannerAlert(''), 5000);
    return () => clearTimeout(timer);
  }, [bannerAlert]);

  // 彈窗與戰術側欄狀態
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [drawerCombatantId, setDrawerCombatantId] = useState(initialDrawerId);

  // 讀取怪物庫與角色名冊
  const [npcLibrary, setNpcLibrary] = useState([]);
  const [characterRoster, setCharacterRoster] = useState([]);
  const [encounterGroups, setEncounterGroups] = useState(
    () => normalizeEncounterGroups(readJSON(STORAGE_KEYS.encounterGroups, [])),
  );

  // 聯機：GM 或其他人改了戰鬥、名冊、NPC 庫、遭遇組，畫面跟著換。
  useEffect(() => {
    const offs = [
      subscribeRemote(COMBAT_STORAGE_KEY, (next) => setCombatState(normalizeCombatState(next))),
      subscribeRemote(STORAGE_KEYS.characterRoster, (next) => setCharacterRoster(Array.isArray(next) ? next : [])),
      subscribeRemote(STORAGE_KEYS.npcLibrary, (next) => setNpcLibrary(Array.isArray(next) ? next.map(migrateNpcState) : [])),
      subscribeRemote(STORAGE_KEYS.encounterGroups, (next) => setEncounterGroups(normalizeEncounterGroups(next || []))),
    ];
    return () => offs.forEach((off) => off());
  }, []);

  useEffect(() => {
    const savedNpcs = readJSON(STORAGE_KEYS.npcLibrary, []);
    setNpcLibrary(Array.isArray(savedNpcs) ? savedNpcs.map(migrateNpcState) : []);

    const savedChars = readJSON(STORAGE_KEYS.characterRoster, []);
    setCharacterRoster(Array.isArray(savedChars) ? savedChars : []);
  }, [isAddModalOpen]);

  // 復原堆疊：只放記憶體（見 damageEngine 註解）；undoCount 只用來讓按鈕即時變灰。
  const undoStackRef = useRef([]);
  const [undoCount, setUndoCount] = useState(0);

  // 持久化寫入單一權威鍵並雙向回寫角色名冊
  // recordUndo：預設每次改動都先存一份改動前的戰場，供「復原上一步」退回。
  const commitCombatState = (updater, { recordUndo = true } = {}) => {
    setCombatState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next === prev) return prev;
      // React 嚴格模式會把 updater 跑兩次；同一份 prev 只收一次。
      const stack = undoStackRef.current;
      if (recordUndo && stack[stack.length - 1] !== prev) {
        undoStackRef.current = pushUndoSnapshot(stack, prev);
        setUndoCount(undoStackRef.current.length);
      }
      writeJSON(COMBAT_STORAGE_KEY, next);

      // 同步所有在場玩家角色之 HP / MP / IP / 物語點 / 六大異常回角色卡名冊
      const savedRoster = readJSON(STORAGE_KEYS.characterRoster, []);
      if (Array.isArray(savedRoster) && savedRoster.length > 0) {
        let curRoster = savedRoster;
        let anyChanged = false;
        next.combatants.forEach((c) => {
          if (c.sourceType === 'character' && c.sourceId) {
            const res = syncCombatantToRoster(c, curRoster);
            if (res.changed) {
              curRoster = res.roster;
              anyChanged = true;
            }
          }
        });
        if (anyChanged) {
          writeJSON(STORAGE_KEYS.characterRoster, curRoster);
          setCharacterRoster(curRoster);
        }
      }
      return next;
    });
  };

  const { round, initiativeSide, activeSide, isSurpriseRound, superiorityPool, battleRules, combatants, sceneClocks } = combatState;
  const cloudState = useCloud();
  const isOnlinePlayer = Boolean(cloudState.campaignId && cloudState.role === 'player');
  const isGmView = !isOnlinePlayer && !previewAsPlayer;
  const isOwnCombatant = (c) => Boolean(
    c && c.sourceType === 'character' && c.sourceId && cloud.ownerOf(c.sourceId) === cloudState.deviceId,
  );
  const canEditCombatant = (c) => isGmView
    || (!isOnlinePlayer && isPlayerSideCombatant(c))
    || (isOnlinePlayer && isOwnCombatant(c));
  const canControlTurn = isGmView || !isOnlinePlayer;

  const playerCombatants = combatants.filter(isPlayerSideCombatant);
  const enemyCombatants = combatants.filter((c) => !isPlayerSideCombatant(c));

  const playerCounts = countSideTurns(combatants, 'players');
  const enemyCounts = countSideTurns(combatants, 'enemies');
  const allTurnsDone = (playerCombatants.length + enemyCombatants.length) > 0
    && playerCounts.remaining === 0
    && enemyCounts.remaining === 0;

  const maxEnemyInit = getHighestEnemyInitiative(combatants);
  const hasVillain = hasActiveVillainOnField(combatants);
  const drawerCombatant = drawerCombatantId
    ? combatants.find((c) => c.instanceId === drawerCombatantId) || null
    : null;

  // 參戰者調度與移除
  const handleAddCombatant = (rawNew) => {
    const batch = (Array.isArray(rawNew) ? rawNew : [rawNew]).map(normalizeCombatant).filter(Boolean);
    if (batch.length === 0) return;
    const normalized = batch.find((c) => !isPlayerSideCombatant(c) && c.villainTier !== 'none') || batch[batch.length - 1];

    commitCombatState((prev) => {
      // 同一隻 NPC 上場第二隻起自動加 A、B、C
      const merged = relabelDuplicateCombatants([...prev.combatants, ...batch]);
      const { combatants: rowChecked, collapsed } = enforceCombatRowCollapse(merged, prev.battleRules.combatRows);
      if (collapsed) {
        setBannerAlert('防線崩潰：後排人數達前排以上，全員強制推回前排');
      } else if (!isPlayerSideCombatant(normalized) && normalized.villainTier !== 'none') {
        setBannerAlert(`反派【${normalized.name}】登場！可於戰術面板一鍵為全體玩家發放 1 點物語點`);
      }

      const nextInitSide = prev.battleRules.initiativeVariant
        ? resolveVariantInitiativeSide(rowChecked)
        : prev.initiativeSide;
      const nextActiveSide = prev.round === 1 && prev.combatants.length === 0
        ? nextInitSide
        : prev.activeSide;

      return {
        ...prev,
        initiativeSide: nextInitSide,
        activeSide: nextActiveSide,
        combatants: rowChecked,
      };
    });
  };

  // 遭遇組：存目前敵方、整組上場、刪除
  const saveEncounterGroups = (list) => {
    writeJSON(STORAGE_KEYS.encounterGroups, list);
    setEncounterGroups(list);
  };

  const handleSaveEncounterGroup = (name) => {
    const group = createEncounterGroup(name, combatants);
    if (group) saveEncounterGroups([...encounterGroups, group]);
  };

  const handleDeployEncounterGroup = (groupId) => {
    const group = encounterGroups.find((g) => g.id === groupId);
    if (!group) return;
    const lib = readJSON(STORAGE_KEYS.npcLibrary, []);
    const { combatants: list } = expandEncounterGroup(group, Array.isArray(lib) ? lib.map(migrateNpcState) : [], exportNpcToCombatant);
    handleAddCombatant(list);
  };

  const handleDeleteEncounterGroup = (groupId) => {
    saveEncounterGroups(encounterGroups.filter((g) => g.id !== groupId));
  };

  // 快速單位存入 NPC 名冊
  const handleSaveQuickToLibrary = (instanceId) => {
    const c = combatants.find((x) => x.instanceId === instanceId);
    if (!c) return;
    const lib = readJSON(STORAGE_KEYS.npcLibrary, []);
    const next = [...(Array.isArray(lib) ? lib : []), quickCombatantToNpc(c)];
    writeJSON(STORAGE_KEYS.npcLibrary, next);
    setNpcLibrary(next.map(migrateNpcState));
    setBannerAlert('已存入 NPC 名冊');
  };

  const handleRemoveCombatant = (instanceId) => {
    if (drawerCombatantId === instanceId) setDrawerCombatantId(null);
    commitCombatState((prev) => {
      const filtered = prev.combatants.filter((c) => c.instanceId !== instanceId);
      const { combatants: rowChecked, collapsed } = enforceCombatRowCollapse(filtered, prev.battleRules.combatRows);
      if (collapsed) setBannerAlert('防線崩潰：全員強制推回前排');
      return { ...prev, combatants: rowChecked };
    });
  };

  // 先攻與輪次控制
  const handleToggleInitiativeSide = () => {
    commitCombatState((prev) => {
      const nextSide = prev.initiativeSide === 'players' ? 'enemies' : 'players';
      return {
        ...prev,
        initiativeSide: nextSide,
        activeSide: prev.round === 1 ? nextSide : prev.activeSide,
      };
    });
  };

  const handleToggleActiveSide = () => {
    commitCombatState((prev) => ({
      ...prev,
      activeSide: prev.activeSide === 'players' ? 'enemies' : 'players',
    }));
  };

  const handleTriggerSurprise = () => {
    commitCombatState((prev) => startSurpriseRound(prev, prev.initiativeSide));
    setBannerAlert(`突襲開戰啟動：首輪僅【${initiativeSide === 'players' ? '玩家方' : '敵方'}】擁有行動權`);
  };

  const handleNextRound = () => {
    commitCombatState((prev) => advanceNextRound(prev));
    setBannerAlert('');
  };

  const handleEndConflict = () => {
    commitCombatState((prev) => clearConflictSceneStates(prev));
    const lib = readJSON(STORAGE_KEYS.npcLibrary, []);
    const { library, names } = carryOverVillainUltima(lib, combatants);
    if (names.length > 0) {
      writeJSON(STORAGE_KEYS.npcLibrary, library);
      setNpcLibrary(library.map(migrateNpcState));
      setBannerAlert(`已把【${names.join('、')}】剩餘的終結點存回 NPC 名冊`);
      return;
    }
    setBannerAlert('衝突結束：已清除防禦、掩護、前後排、力竭與本場景暫時狀態（保留六大狀態異常）');
  };

  const handleResetCombat = () => {
    if (window.confirm('確定要清空戰場並重置為第 1 輪嗎？')) {
      setDrawerCombatantId(null);
      setBannerAlert('');
      commitCombatState((prev) => ({
        ...prev,
        round: 1,
        isSurpriseRound: false,
        superiorityPool: 0,
        combatants: [],
      }));
    }
  };

  // 戰場規則與優勢點
  const handleToggleRule = (ruleKey) => {
    commitCombatState((prev) => {
      const { state: next, rowCollapsed } = toggleBattleRule(prev, ruleKey);
      if (rowCollapsed) {
        setBannerAlert('防線崩潰：全員強制推回前排');
      }
      return next;
    });
  };

  const handleSuperiorityStep = (side) => {
    commitCombatState((prev) => gainSuperiorityPoint(prev, side, 1));
  };

  const handleSpendSuperiority = (instanceId) => {
    commitCombatState((prev) => {
      const res = spendSuperiorityPoint(prev, instanceId);
      if (!res.ok && res.reason) setBannerAlert(res.reason);
      return res.state;
    });
  };

  // 卡片與側欄動作連接
  const handleCompleteTurn = (instanceId, isSupport = false) => {
    commitCombatState((prev) => completeCombatantTurn(prev, instanceId, { isSupport }));
  };

  const handleRestoreTurn = (instanceId) => {
    commitCombatState((prev) => restoreCombatantTurn(prev, instanceId));
  };

  const handleAdjustTurns = (instanceId, delta) => {
    commitCombatState((prev) => adjustCombatantTurns(prev, instanceId, delta));
  };

  const handleResourceDelta = (instanceId, resourceKey, delta) => {
    commitCombatState((prev) => ({
      ...prev,
      combatants: prev.combatants.map((c) => {
        if (c.instanceId !== instanceId) return c;
        if (resourceKey === 'hp') {
          const max = c.hp?.max ?? 50;
          const next = clampResource((c.hp?.current ?? max) + delta, max);
          return { ...c, hp: { ...c.hp, current: next } };
        }
        if (resourceKey === 'mp') {
          const max = c.mp?.max ?? 30;
          const next = clampResource((c.mp?.current ?? max) + delta, max);
          return { ...c, mp: { ...c.mp, current: next } };
        }
        if (resourceKey === 'ip' && c.ip) {
          const max = c.ip?.max ?? 6;
          const next = clampResource((c.ip?.current ?? max) + delta, max);
          return { ...c, ip: { ...c.ip, current: next } };
        }
        if (resourceKey === 'fp') {
          const next = Math.max(0, (c.fabulaPoints ?? 3) + delta);
          return { ...c, fabulaPoints: next };
        }
        return c;
      }),
    }));
  };

  const handleSetRow = (instanceId, row) => {
    commitCombatState((prev) => {
      const { state: next, rowCollapsed } = setCombatantRow(prev, instanceId, row);
      if (rowCollapsed) {
        setBannerAlert('防線崩潰：後排人數達前排以上，全員強制推回前排');
      } else {
        setBannerAlert('');
      }
      return next;
    });
  };

  const handleStepPressure = (instanceId, nextFilled) => {
    commitCombatState((prev) => {
      const { state: next, triggeredStagger } = setPressureClockFilled(prev, instanceId, nextFilled);
      if (triggeredStagger) {
        const target = next.combatants.find((c) => c.instanceId === instanceId);
        setBannerAlert(`✦ 力竭破防 ✦【${target?.name || '敵方'}】本輪剩餘行動全數作廢，中性與抗性轉為弱點！`);
      }
      return next;
    });
  };

  const handleToggleStatus = (instanceId, statusKey) => {
    let outcome = { blockedByImmunity: false };
    commitCombatState((prev) => {
      const res = toggleCombatantStatus(prev, instanceId, statusKey);
      outcome = res;
      return res.state;
    });
    return outcome;
  };

  const handleSetGuard = (instanceId, payload) => {
    let outcome = { error: null };
    commitCombatState((prev) => {
      const res = setCombatantGuard(prev, instanceId, payload);
      outcome = res;
      return res.state;
    });
    return outcome;
  };

  const handleClearGuard = (instanceId) => {
    commitCombatState((prev) => clearCombatantGuard(prev, instanceId));
  };

  const handleToggleFlying = (instanceId) => {
    commitCombatState((prev) => toggleCombatantFlying(prev, instanceId));
  };

  const handleAddTag = (instanceId, tag) => {
    commitCombatState((prev) => addCombatantTempTag(prev, instanceId, tag));
  };

  const handleRemoveTag = (instanceId, tag) => {
    commitCombatState((prev) => removeCombatantTempTag(prev, instanceId, tag));
  };

  const handleSetVillainTier = (instanceId, tierKey) => {
    const up = VILLAIN_TIERS[tierKey]?.up || 0;
    commitCombatState((prev) => {
      const mapped = prev.combatants.map((c) => (
        c.instanceId === instanceId
          ? { ...c, villainTier: tierKey, ultimaPoints: { current: up, max: up } }
          : c
      ));
      const nextInit = prev.battleRules.initiativeVariant
        ? resolveVariantInitiativeSide(mapped)
        : prev.initiativeSide;
      return { ...prev, initiativeSide: nextInit, combatants: mapped };
    });
  };

  const handleSpendUltima = (instanceId, mode) => {
    commitCombatState((prev) => spendVillainUltima(prev, instanceId, mode).state);
  };

  const handleEscalateVillain = (instanceId) => {
    commitCombatState((prev) => {
      const res = escalateVillain(prev, instanceId);
      if (res.ok) {
        const label = VILLAIN_TIERS[res.nextTier]?.label || '';
        setBannerAlert(`★ 反派升級 ★ 晉升為【${label}】（終結點重滿 ${res.newUp}），全體玩家已獲得 1 點物語點！`);
      }
      return res.state;
    });
  };

  const handleGrantPartyFp = () => {
    commitCombatState((prev) => grantPartyFabulaPoint(prev, 1));
    setBannerAlert('已為場上全體玩家發放 1 點物語點');
  };

  const handleSetDefeated = (instanceId, outcome) => {
    commitCombatState((prev) => {
      const res = setCombatantDefeatedState(prev, instanceId, outcome);
      if (res.rowCollapsed) setBannerAlert('防線崩潰：全員強制推回前排');
      return res.state;
    });
  };

  // 受到傷害、治療、力竭裁定（戰鬥輪次第 2 階段）
  // 結算明細先用目前畫面上的戰場算一次回傳給側欄顯示；寫入時在 updater 內用最新狀態重算，兩者同源。
  const withLog = (res) => (res.outcome && res.outcome.kind !== 'needsRuling'
    ? appendCombatLog(res.state, res.outcome)
    : res.state);

  const handleApplyDamage = (instanceId, payload) => {
    const preview = applyDamageToCombatant(combatState, instanceId, payload);
    if (preview.outcome?.kind === 'damage') {
      commitCombatState((prev) => withLog(applyDamageToCombatant(prev, instanceId, payload)));
    }
    return preview.outcome;
  };

  const handleResolveStaggerRuling = (instanceId, mode, payload) => {
    const run = (st) => applyDamageToCombatant(setStaggerVulnerabilityRuling(st, mode), instanceId, { ...payload, staggerMode: mode });
    const preview = run(combatState);
    commitCombatState((prev) => withLog(run(prev)));
    return preview.outcome;
  };

  const handleHeal = (instanceId, payload) => {
    commitCombatState((prev) => withLog(applyHealingToCombatant(prev, instanceId, payload)));
  };

  const handleSetStaggerRuling = (mode) => {
    commitCombatState((prev) => setStaggerVulnerabilityRuling(prev, mode));
  };

  const handleUndo = () => {
    const { stack, snapshot } = popUndoSnapshot(undoStackRef.current);
    if (!snapshot) return;
    undoStackRef.current = stack;
    setUndoCount(stack.length);
    commitCombatState(snapshot, { recordUndo: false });
  };

  const handleClearLog = () => {
    commitCombatState((prev) => ({ ...prev, log: [] }));
  };

  // 場景命刻管理
  const handleAddSceneClock = () => {
    const newClock = {
      id: `sc_${Date.now()}`,
      title: '新場景命刻',
      totalSegments: 6,
      filledSegments: 0,
      theme: 'red',
      type: 'circle',
    };
    commitCombatState((prev) => ({ ...prev, sceneClocks: [...prev.sceneClocks, newClock] }));
    setIsClocksExpanded(true);
  };

  const handleUpdateSceneClock = (clkId, patch) => {
    commitCombatState((prev) => ({
      ...prev,
      sceneClocks: prev.sceneClocks.map((c) => (c.id === clkId ? { ...c, ...patch } : c)),
    }), { recordUndo: !('title' in patch) });
  };

  const handleRemoveSceneClock = (clkId) => {
    commitCombatState((prev) => ({
      ...prev,
      sceneClocks: prev.sceneClocks.filter((c) => c.id !== clkId),
    }));
  };

  return (
    <div data-testid="combat-tracker-root" className="space-y-4">
      {/* 頂部戰場指揮列 */}
      <div className="bg-cool-card rounded border border-cool-line p-4 space-y-3 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-signal-accent" />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
          {/* 左側：第 N 輪 ＋ 當前行動聚光燈 ＋ 先攻與雙方待動 */}
          <div className="flex items-center gap-3.5 flex-wrap">
            <div
              data-testid="combat-round-badge"
              className="px-3.5 py-2 rounded bg-cool-panel border border-cool-line flex flex-col items-center justify-center shrink-0 tabular-nums"
            >
              <span className="text-lg font-serif font-black text-ink leading-tight">
                第 {round} 輪
              </span>
              {isSurpriseRound && (
                <span className="text-t10 font-bold text-[#8c2d36] mt-0.5">突襲輪</span>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-serif font-black text-lg text-ink flex items-center gap-1.5">
                  <GiCrossedSwords className="w-5 h-5 text-ink-2" />
                  <span>戰鬥輪次</span>
                </h2>

                {/* 當前行動聚光燈 */}
                {isGmView ? (
                  <button
                    type="button"
                    data-testid="active-side-spotlight"
                    onClick={handleToggleActiveSide}
                    title="點擊可手動切換當前行動陣營"
                    className={`px-2.5 py-1 rounded text-xs font-bold border transition-colors duration-120 ${
                      activeSide === 'players'
                        ? 'bg-signal-mp text-white border-signal-mp'
                        : 'bg-signal-accent text-white border-signal-accent'
                    }`}
                  >
                    當前行動：{activeSide === 'players' ? '玩家方' : '敵方'}
                  </button>
                ) : (
                  <span
                    data-testid="active-side-spotlight"
                    className={`px-2.5 py-1 rounded text-xs font-bold border ${
                      activeSide === 'players'
                        ? 'bg-signal-mp text-white border-signal-mp'
                        : 'bg-signal-accent text-white border-signal-accent'
                    }`}
                  >
                    當前行動：{activeSide === 'players' ? '玩家方' : '敵方'}
                  </span>
                )}

                {/* 本場先攻與模式標籤 */}
                {isGmView ? (
                  <button
                    type="button"
                    data-testid="initiative-side-btn"
                    onClick={handleToggleInitiativeSide}
                    title="點擊切換本場先攻陣營"
                    className="px-2 py-1 rounded bg-cool-panel-2 border border-cool-line text-t11 font-bold text-ink hover:bg-cool-panel transition-colors duration-120"
                  >
                    本場先攻：{initiativeSide === 'players' ? '玩家方' : '敵方'}
                  </button>
                ) : (
                  <span
                    data-testid="initiative-side-btn"
                    className="px-2 py-1 rounded bg-cool-panel-2 border border-cool-line text-t11 font-bold text-ink"
                  >
                    本場先攻：{initiativeSide === 'players' ? '玩家方' : '敵方'}
                  </span>
                )}

                {(isGmView || battleRules.initiativeVariant) && (
                  <span className="text-t11 text-ink-2 font-bold tabular-nums">
                    {battleRules.initiativeVariant
                      ? `（先攻變體 · ${hasVillain ? '場上有反派' : '場上無反派'}）`
                      : `（標準先攻 · 敵方最高先攻：${maxEnemyInit}）`}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 text-xs flex-wrap tabular-nums">
                <span className="text-[#27527a] font-bold">
                  玩家待動 {playerCounts.remaining} / {playerCounts.total}
                </span>
                <span className="text-cool-line">|</span>
                <span className="text-[#8c2d36] font-bold">
                  敵方待動 {enemyCounts.remaining} / {enemyCounts.total}
                </span>
                {isGmView && round === 1 && !isSurpriseRound && combatants.length > 0 && (
                  <>
                    <span className="text-cool-line">|</span>
                    <button
                      type="button"
                      data-testid="btn-surprise-start"
                      onClick={handleTriggerSurprise}
                      className="text-t11 font-bold text-ink-2 hover:text-signal-accent underline"
                    >
                      突襲開戰
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 右側：主控按鈕列（聯機玩家僅顯示唯讀提示，不露出會樂觀閃回的 GM 按鈕） */}
          <div className="flex items-center gap-2 flex-wrap">
            {isOnlinePlayer ? (
              <span
                data-testid="combat-player-mode-badge"
                className="px-2.5 py-1.5 rounded bg-cool-panel-2 border border-cool-line text-t11 font-bold text-ink-2"
              >
                玩家同步模式：可調整自己角色的 HP／MP／狀態；輪次與敵方由 GM 控制
              </span>
            ) : (
              <>
                {isGmView && (
                  <>
                    <JRPGButton
                      variant="primary"
                      size="sm"
                      icon={ChevronRight}
                      onClick={handleNextRound}
                      className={allTurnsDone ? 'ring-2 ring-signal-ip' : ''}
                    >
                      推進至下一輪{allTurnsDone ? '（全員已動）' : ''}
                    </JRPGButton>

                    <button
                      type="button"
                      data-testid="btn-undo-combat"
                      onClick={handleUndo}
                      disabled={undoCount === 0}
                      className="px-2.5 py-1.5 rounded bg-cool-panel-2 border border-cool-line hover:border-ink-2 text-xs font-bold text-ink inline-flex items-center gap-1 transition-colors duration-120 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={undoCount === 0 ? '沒有可以復原的動作' : '復原上一步'}
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>復原上一步</span>
                    </button>

                    <JRPGButton
                      variant="secondary"
                      size="sm"
                      icon={Plus}
                      onClick={() => setIsAddModalOpen(true)}
                    >
                      調度參戰者
                    </JRPGButton>

                    <button
                      type="button"
                      data-testid="btn-toggle-battle-rules"
                      aria-expanded={isRulesOpen}
                      onClick={() => setIsRulesOpen((v) => !v)}
                      className={`px-3 py-1.5 rounded border text-xs font-bold inline-flex items-center gap-1.5 transition-colors duration-120 ${
                        isRulesOpen
                          ? 'bg-ink text-white border-ink'
                          : 'bg-cool-panel-2 text-ink border-cool-line hover:bg-cool-panel'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>戰場規則</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  data-testid="btn-preview-player-view"
                  aria-pressed={previewAsPlayer}
                  onClick={() => setPreviewAsPlayer((v) => !v)}
                  className={`px-2.5 py-1.5 rounded border text-xs font-bold inline-flex items-center gap-1.5 transition-colors duration-120 ${
                    previewAsPlayer
                      ? 'bg-signal-ip text-white border-signal-ip'
                      : 'bg-cool-panel-2 text-ink-2 border-cool-line hover:text-ink'
                  }`}
                  title="切換檢視玩家螢幕在情報迷霧下看到的畫面"
                >
                  {previewAsPlayer ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{previewAsPlayer ? '玩家視角預覽中（點此返回 GM）' : '預覽玩家視角'}</span>
                </button>

                {isGmView && (
                  <>
                    <button
                      type="button"
                      data-testid="btn-end-conflict"
                      onClick={handleEndConflict}
                      className="px-2.5 py-1.5 rounded bg-cool-panel-2 border border-cool-line hover:border-ink-2 text-xs font-bold text-ink inline-flex items-center gap-1 transition-colors duration-120"
                      title="結束衝突並清除防禦、掩護、前後排與本場景暫時狀態（保留六大異常）"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>結束衝突</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetCombat}
                      className="p-1.5 text-ink-2 hover:text-signal-hp hover:bg-cool-panel rounded transition-colors border border-transparent hover:border-cool-line"
                      title="重置戰場"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* 2026-12-09（使用者確認用字）：頭像列，一眼看出這一輪誰還沒動。 */}
        <CombatTurnStrip combatants={combatants} onRevealCard={() => setMobileSideTab('all')} />

        {/* 戰場規則開關抽屜 */}
        {isRulesOpen && (
          <div
            data-testid="battle-rules-drawer"
            className="pt-3 border-t border-cool-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
          >
            {BATTLE_RULE_ITEMS.map((item) => {
              const active = Boolean(battleRules[item.key]);
              return (
                <button
                  key={item.key}
                  type="button"
                  data-testid={`rule-toggle-${item.key}`}
                  aria-pressed={active}
                  onClick={() => handleToggleRule(item.key)}
                  className={`p-3 rounded border text-left transition-colors duration-120 flex flex-col justify-between gap-1 ${
                    active
                      ? 'bg-signal-accent/10 border-signal-accent text-ink'
                      : 'bg-cool-panel-2 border-cool-line text-ink-2 hover:text-ink'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-bold text-ink">{item.label}</span>
                    <span className={`text-t10 font-bold px-1.5 py-0.5 rounded ${
                      active ? 'bg-signal-accent text-white' : 'bg-cool-panel text-ink-3'
                    }`}>
                      {active ? '已啟用' : '關閉'}
                    </span>
                  </div>
                  <p className="text-t12 text-ink-2 leading-snug">{item.desc}</p>
                </button>
              );
            })}
            {needsStaggerVulnerabilityRuling(battleRules) && (
              <div
                data-testid="rule-stagger-ruling"
                className="sm:col-span-2 lg:col-span-4 p-3 rounded border border-cool-line bg-cool-panel-2 space-y-2"
              >
                <span className="text-xs font-bold text-ink">力竭目標的弱點傷害</span>
                <div className="flex gap-1.5 flex-wrap">
                  {STAGGER_RULING_OPTIONS.map((opt) => {
                    const active = battleRules.staggerVulnerability === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        data-testid={`rule-stagger-ruling-${opt.mode}`}
                        aria-pressed={active}
                        onClick={() => handleSetStaggerRuling(opt.mode)}
                        className={`px-2.5 py-1 rounded border text-xs font-bold transition-colors duration-120 ${
                          active
                            ? 'bg-signal-accent text-white border-signal-accent'
                            : 'bg-cool-card text-ink border-cool-line hover:bg-cool-panel'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-t12 text-ink-2 leading-snug">承壓與力竭、優勢點兩條都開啟時才需要選。建議開團前和玩家講好。</p>
              </div>
            )}
          </div>
        )}

        {/* 優勢點雙向拔河條（啟用優勢點規則時顯示） */}
        {battleRules.superiority && (
          <div
            data-testid="superiority-tug-bar"
            className="pt-3 border-t border-cool-line flex flex-col sm:flex-row items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-ink">
              <GiScales className="w-4 h-4 text-signal-ip" />
              <span>優勢點</span>
              <span className="text-t11 text-ink-2">
                {superiorityPool > 0
                  ? `玩家方持有 +${superiorityPool}`
                  : superiorityPool < 0
                    ? `敵方持有 +${Math.abs(superiorityPool)}`
                    : '雙方平衡（0）'}
              </span>
            </div>

            <div className="flex items-center gap-1 flex-wrap tabular-nums">
              <button
                type="button"
                data-testid="sup-gain-players"
                onClick={() => handleSuperiorityStep('players')}
                className="px-2 py-1 rounded bg-signal-mp text-white text-t11 font-bold hover:bg-[#27527a] mr-1"
              >
                玩家方 +1
              </button>

              {[5, 4, 3, 2, 1].map((n) => (
                <span
                  key={`p_${n}`}
                  className={`w-6 h-6 rounded text-t10 font-bold flex items-center justify-center border ${
                    superiorityPool >= n
                      ? 'bg-signal-mp text-white border-signal-mp'
                      : 'bg-cool-panel-2 text-ink-3 border-cool-line'
                  }`}
                >
                  +{n}
                </span>
              ))}

              <span className={`w-6 h-6 rounded text-t10 font-bold flex items-center justify-center border ${
                superiorityPool === 0
                  ? 'bg-ink text-white border-ink'
                  : 'bg-cool-panel text-ink-2 border-cool-line'
              }`}>
                0
              </span>

              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={`e_${n}`}
                  className={`w-6 h-6 rounded text-t10 font-bold flex items-center justify-center border ${
                    superiorityPool <= -n
                      ? 'bg-signal-accent text-white border-signal-accent'
                      : 'bg-cool-panel-2 text-ink-3 border-cool-line'
                  }`}
                >
                  +{n}
                </span>
              ))}

              <button
                type="button"
                data-testid="sup-gain-enemies"
                onClick={() => handleSuperiorityStep('enemies')}
                className="px-2 py-1 rounded bg-signal-accent text-white text-t11 font-bold hover:bg-[#8c3235] ml-1"
              >
                敵方 +1
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 戰場事件即時提示橫幅 */}
      {bannerAlert && (
        <div
          data-testid="combat-banner-alert"
          className="px-4 py-2.5 rounded bg-cool-card border border-signal-accent/50 flex items-center justify-between gap-3 text-xs font-bold text-ink"
        >
          <span className="flex items-center gap-2">
            <GiSparkles className="w-4 h-4 text-signal-accent shrink-0" />
            <span>{bannerAlert}</span>
          </span>
          <button
            type="button"
            onClick={() => setBannerAlert('')}
            className="text-t11 text-ink-2 hover:text-ink shrink-0"
          >
            關閉
          </button>
        </div>
      )}

      {/* 手機窄螢幕陣營切換頁籤 */}
      <div className="flex lg:hidden items-center gap-1.5">
        {[
          { key: 'all', label: `全場 (${combatants.length})` },
          { key: 'players', label: `玩家陣營 (${playerCombatants.length})` },
          { key: 'enemies', label: `敵方陣營 (${enemyCombatants.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setMobileSideTab(t.key)}
            className={`flex-1 py-1.5 rounded border text-xs font-bold transition-colors duration-120 ${
              mobileSideTab === t.key
                ? 'bg-ink text-white border-ink'
                : 'bg-cool-card text-ink-2 border-cool-line'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* JRPG 左右對峙主戰場：左＝玩家陣營，右＝敵方陣營（優先置頂於首屏） */}
      <div data-testid="combat-arena-split" className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* 左欄：玩家陣營 */}
        <section
          data-testid="combat-players-column"
          className={`space-y-3 ${mobileSideTab === 'enemies' ? 'hidden lg:block' : ''}`}
        >
          <div className="flex items-center justify-between border-b-2 border-signal-mp/50 pb-2">
            <div className="flex items-center gap-2">
              <GiCheckedShield className="w-4 h-4 text-signal-mp" />
              <h3 className="font-serif font-bold text-base text-ink">
                玩家陣營
              </h3>
              <JRPGBadge variant="zinc" size="xs">
                {playerCombatants.length} 人
              </JRPGBadge>
              {activeSide === 'players' && playerCombatants.length > 0 && (
                <span className="text-t11 font-bold px-2 py-0.5 rounded bg-signal-mp/15 text-[#27527a] border border-signal-mp/40">
                  ● 行動中
                </span>
              )}
            </div>
          </div>

          {playerCombatants.length === 0 ? (
            <EmptyState
              kind="combat-players"
              icon={GiCheckedShield}
              title="還沒有玩家上場"
              // 2026-12-09（使用者確認用字）：整個戰場都空時才加旁白與大圖示；只缺玩家時維持原樣。
              narration={combatants.length === 0 ? '戰場還很安靜，等冒險者上場。' : undefined}
              hero={combatants.length === 0}
              teach="點上方「調度參戰者」→「玩家名冊選取」派冒險者上場。"
            />
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {playerCombatants.map((c) => (
                <CombatantCard
                  key={c.instanceId}
                  combatant={c}
                  allCombatants={combatants}
                  battleRules={battleRules}
                  activeSide={activeSide}
                  isGmView={isGmView}
                  canEdit={canEditCombatant(c)}
                  canControlTurn={canControlTurn}
                  onCompleteTurn={handleCompleteTurn}
                  onRestoreTurn={handleRestoreTurn}
                  onQuickHpDelta={(id, d) => handleResourceDelta(id, 'hp', d)}
                  onSetRow={handleSetRow}
                  onClearGuard={handleClearGuard}
                  onSetDefeated={handleSetDefeated}
                  onOpenDrawer={setDrawerCombatantId}
                  onRemove={handleRemoveCombatant}
                />
              ))}
            </div>
          )}
        </section>

        {/* 右欄：敵方陣營 */}
        <section
          data-testid="combat-enemies-column"
          className={`space-y-3 ${mobileSideTab === 'players' ? 'hidden lg:block' : ''}`}
        >
          <div className="flex items-center justify-between border-b-2 border-signal-accent/50 pb-2">
            <div className="flex items-center gap-2">
              <GiCrossedSwords className="w-4 h-4 text-signal-accent" />
              <h3 className="font-serif font-bold text-base text-[#8c2d36]">
                敵方陣營
              </h3>
              <JRPGBadge variant="slate" size="xs">
                {enemyCombatants.length} 隻
              </JRPGBadge>
              {activeSide === 'enemies' && enemyCombatants.length > 0 && (
                <span className="text-t11 font-bold px-2 py-0.5 rounded bg-signal-accent/15 text-[#8c2d36] border border-signal-accent/40">
                  ● 行動中
                </span>
              )}
            </div>
          </div>

          {enemyCombatants.length === 0 ? (
            <EmptyState
              kind="combat-enemies"
              icon={GiSpikedDragonHead}
              title="戰場上還沒有敵方"
              teach="點上方「調度參戰者」→「怪物庫選取」派兵上場。"
              tone="inset"
            />
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {enemyCombatants.map((c) => (
                <CombatantCard
                  key={c.instanceId}
                  combatant={c}
                  allCombatants={combatants}
                  battleRules={battleRules}
                  activeSide={activeSide}
                  isGmView={isGmView}
                  canEdit={canEditCombatant(c)}
                  canControlTurn={canControlTurn}
                  onCompleteTurn={handleCompleteTurn}
                  onRestoreTurn={handleRestoreTurn}
                  onQuickHpDelta={(id, d) => handleResourceDelta(id, 'hp', d)}
                  onClearGuard={handleClearGuard}
                  onStepPressure={handleStepPressure}
                  onSetDefeated={handleSetDefeated}
                  onEscalation={handleEscalateVillain}
                  onSpendUltima={handleSpendUltima}
                  onOpenDrawer={setDrawerCombatantId}
                  onRemove={handleRemoveCombatant}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 可收折場景命刻區 */}
      <div className="bg-cool-card rounded border border-cool-line p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsClocksExpanded((v) => !v)}
            className="flex items-center gap-2 text-left"
          >
            <GiPocketWatch className="w-4 h-4 text-[#8c2d36]" />
            <h3 className="font-serif font-bold text-sm text-ink">
              場景命刻
            </h3>
            <JRPGBadge variant="slate" size="xs">
              {sceneClocks.length}
            </JRPGBadge>
            {isClocksExpanded ? <ChevronUp className="w-4 h-4 text-ink-3" /> : <ChevronDown className="w-4 h-4 text-ink-3" />}
          </button>

          {isGmView && (
            <JRPGButton
              variant="ghost"
              size="xs"
              icon={Plus}
              onClick={handleAddSceneClock}
            >
              新增場景命刻
            </JRPGButton>
          )}
        </div>

        {isClocksExpanded && (
          sceneClocks.length === 0 ? (
            <EmptyState
              kind="combat-clocks"
              icon={GiPocketWatch}
              title="目前沒有場景命刻"
              teach="點右上角「新增場景命刻」建立衝突目標或戰場倒數計時。"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 border-t border-cool-line/70">
              {sceneClocks.map((clk) => (
                <div key={clk.id} className="relative group bg-cool-page p-2.5 rounded border border-cool-line space-y-1.5">
                  {isGmView && (
                    <div className="flex items-center justify-between gap-1">
                      <input
                        type="text"
                        value={clk.title}
                        onChange={(e) => handleUpdateSceneClock(clk.id, { title: e.target.value })}
                        className="flex-1 min-w-0 bg-transparent border-b border-transparent hover:border-cool-line focus:border-ink text-xs font-bold text-ink focus:outline-none px-1 py-0.5"
                      />
                      <select
                        value={clk.totalSegments || 6}
                        onChange={(e) => {
                          const total = parseInt(e.target.value, 10) || 6;
                          handleUpdateSceneClock(clk.id, {
                            totalSegments: total,
                            filledSegments: Math.min(clk.filledSegments || 0, total),
                          });
                        }}
                        className="bg-cool-card border border-cool-line rounded px-1 py-0.5 text-t10 font-bold text-ink"
                        title="命刻總格數"
                      >
                        {[4, 6, 8, 10, 12].map((seg) => (
                          <option key={seg} value={seg}>{seg} 格</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveSceneClock(clk.id)}
                        className="text-ink-3 hover:text-signal-hp p-0.5"
                        title="刪除此命刻"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <ClockTracker
                    title={isGmView ? '' : clk.title}
                    totalSegments={clk.totalSegments || 6}
                    filledSegments={clk.filledSegments || 0}
                    theme={clk.theme || 'red'}
                    type={clk.type || 'circle'}
                    size={86}
                    showControls={isGmView}
                    onChange={isGmView ? (newVal) => handleUpdateSceneClock(clk.id, { filledSegments: newVal }) : null}
                  />
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* 戰鬥紀錄 */}
      <CombatLogPanel
        log={combatState.log}
        onClear={isGmView ? handleClearLog : null}
        isGmView={isGmView}
        combatants={combatants}
        battleRules={battleRules}
      />

      {/* 調度參戰者彈窗 */}
      <AddCombatantModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        npcLibrary={npcLibrary}
        characterRoster={characterRoster}
        existingCombatants={combatants}
        onAddCombatant={handleAddCombatant}
        encounterGroups={encounterGroups}
        onSaveEncounterGroup={handleSaveEncounterGroup}
        onDeployEncounterGroup={handleDeployEncounterGroup}
        onDeleteEncounterGroup={handleDeleteEncounterGroup}
      />

      {/* 戰術操作與角色詳情面板 */}
      <CharacterDrawer
        isOpen={!!drawerCombatant}
        onClose={() => setDrawerCombatantId(null)}
        combatant={drawerCombatant}
        allCombatants={combatants}
        battleRules={battleRules}
        superiorityPool={superiorityPool}
        isGmView={isGmView}
        canEdit={drawerCombatant ? canEditCombatant(drawerCombatant) : false}
        canControlTurn={canControlTurn}
        initialTab={initialDrawerTab}
        onResourceDelta={handleResourceDelta}
        onApplyDamage={isGmView ? handleApplyDamage : undefined}
        onResolveStaggerRuling={handleResolveStaggerRuling}
        onHeal={handleHeal}
        onSaveQuickToLibrary={handleSaveQuickToLibrary}
        onAdjustTurns={handleAdjustTurns}
        onSpendSuperiority={handleSpendSuperiority}
        onToggleStatus={handleToggleStatus}
        onSetGuard={handleSetGuard}
        onToggleFlying={handleToggleFlying}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
        onSetVillainTier={handleSetVillainTier}
        onSpendUltima={handleSpendUltima}
        onEscalateVillain={handleEscalateVillain}
        onGrantPartyFp={handleGrantPartyFp}
        onTogglePressurePoint={(id, cat) => commitCombatState((prev) => toggleCombatantPressurePoint(prev, id, cat))}
        onSetRevealTier={(id, tier) => commitCombatState((prev) => setEnemyRevealTier(prev, id, tier))}
        onToggleRevealAffinity={(id, type) => commitCombatState((prev) => toggleRevealAffinity(prev, id, type))}
        onToggleRevealPressurePoint={(id, cat) => commitCombatState((prev) => toggleRevealPressurePoint(prev, id, cat))}
        onToggleRevealSkill={(id, skId) => commitCombatState((prev) => toggleRevealSkill(prev, id, skId))}
      />
    </div>
  );
}
