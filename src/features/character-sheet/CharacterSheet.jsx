import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Download,
  Upload,
  Trash2,
  Copy,
  Play,
  Search,
  Filter,
  ArrowUpDown,
  FileCode,
  Info
} from 'lucide-react';
import {
  GiCrossedSwords,
  GiHazardSign,
  GiCheckMark,
  GiSpellBook,
  GiScrollQuill,
  GiQuillInk,
  GiScrollUnfurled,
  GiShield,
  GiLaurelCrown
} from 'react-icons/gi';
import GameIcon from '../../components/ui/GameIcon';
import FUIcon from '../../components/ui/FUIcon';
import CharacterEditor from './components/CharacterEditor';
import CharacterPlayHUD from './components/CharacterPlayHUD';
import CharacterLogModal from './components/CharacterLogModal';
import { createNewCharacter, calculateCharacterStats, getCharacterLevel } from './utils/characterEngine';
// F-015（2026-10-27）：名冊卡上的「這張卡是哪個規則開的」徽章，唯一來源在 creationRules。
import { describeRuleBadges } from './data/creationRules';
// 里程碑（P4，2026-10-30）：全部由既有資料推導，沒有寫入端，玩家不用填任何東西。
import { deriveMilestones, milestoneCountText } from './utils/milestones';
import { CHARACTER_THEMES, getCharacterTheme } from './utils/characterThemes';
import {
  isFultimatorCharacter,
  convertFultimatorToMonogatari,
  convertMonogatariToFultimator
} from './utils/fultimatorConverter.js';
import JRPGButton from '../../components/ui/JRPGButton';
import JRPGModal from '../../components/ui/JRPGModal';
import {
  removeCharacterFromRoster,
  restoreCharacterToRoster,
  splitImportBatch,
  findImportConflict,
  overwriteCharacterInRoster,
  addImportAsNewCard
} from './utils/rosterOps';
import EmptyState from '../../components/ui/EmptyState';
import JRPGBadge from '../../components/ui/JRPGBadge';
import ThemeColorPicker from '../../components/ui/ThemeColorPicker';
import { STORAGE_KEYS } from '../../data/keys';
import { readJSON, writeJSON, subscribeRemote } from '../../data/store';
import { cloud } from '../../data/cloudController';
import { useCloud } from '../../data/useCloud';
import { CLOUD_TEXT } from '../../utils/cloudMenu';
import RosterCloudBar from './components/RosterCloudBar';
import { parseLocationHash, buildLocationHash, readCurrentHash, pushLocationHash } from '../../utils/locationHash';
import { findDuplicateStartingHeroicSkills, normalizeCharacter, normalizeRosterCharacters, syncCharacterToActiveCombat, toCombatCharSnapshot } from './utils/characterEngine';
import { formatInitiative, isInitiativeVariant } from './data/initiativeVariant';
import { normalizeRosterClassNames } from './data/sourcebookConfig';
// P11（2026-11-01）：舊存檔裡「結算只寫一筆差額」的起始資金履歷，載入時一次性補成完整的一串。
import { repairRosterStartingFunds } from './utils/startingFunds';

const STORAGE_KEY = STORAGE_KEYS.characterRoster;

// 名冊載入的唯一入口：開頁讀取與聯機收到別人的修改都走這裡。
// 舊存檔的識別字正名與快照刷新（§BF：秘儀師【Playtest】 → 秘儀師【變體】，並同步最新規則文本）。
// 不刪任何資料，只是把舊鍵與過期快照對齊現行權威資料；元件的 writeJSON 會自然寫回。
// 最後一道是 P11 的履歷修補：只動「整份履歷剛好一筆 zenit」的角色，動不了的原樣放回。
const loadRoster = (parsed) => (Array.isArray(parsed)
  ? repairRosterStartingFunds(normalizeRosterCharacters(normalizeRosterClassNames(parsed)))
  : []);

export default function CharacterSheet({ onOpenDice = null, onOpenCombat = null, onSubNavChange = null, startWithNewCharacter = false, onStartedNewCharacter = null }) {
  const [roster, setRoster] = useState(() => loadRoster(readJSON(STORAGE_KEY, [])));
  const cloudState = useCloud();
  const isOtherPlayersChar = (char) => Boolean(
    cloudState.campaignId
    && cloudState.role === 'player'
    && char
    && cloud.ownerOf(char.id)
    && cloud.ownerOf(char.id) !== cloudState.deviceId
  );

  // 重新整理時回到網址記住的角色與畫面；網址裡的角色已不在名冊（被刪或換了裝置）就退回名冊。
  const [initialLocation] = useState(() => {
    const loc = parseLocationHash(readCurrentHash());
    const found = loc.chapter === 'character' && loc.charId && roster.some(c => c.id === loc.charId);
    return found ? loc : { view: 'roster', charId: null };
  });
  const [activeCharId, setActiveCharId] = useState(initialLocation.charId);
  const [viewMode, setViewMode] = useState(initialLocation.view); // 'roster' | 'play' | 'editor'
  const [isLogOpen, setIsLogOpen] = useState(false);  // 成長履歷彈窗
  const [editorTab, setEditorTab] = useState(1);      // 編輯器開啟時要停在哪個分頁
  const [toastMessage, setToastMessage] = useState(null);
  const [toastType, setToastType] = useState('info');
  // 提示裡可帶一顆動作鈕（例如刪除後的「復原」）；計時器用 ref，新提示會取消舊計時，
  // 不會出現「前一則的計時把後一則提前收掉」。
  const [toastAction, setToastAction] = useState(null);
  const toastTimerRef = useRef(null);
  // 刪除確認：要刪的那張卡；匯入撞號：還沒決定怎麼處理的卡（一次問一張）。
  const [pendingDelete, setPendingDelete] = useState(null);
  const [importConflicts, setImportConflicts] = useState([]);

  // Gallery Search, Filter & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'name_asc' | 'level_desc' | 'level_asc'

  useEffect(() => {
    writeJSON(STORAGE_KEY, roster);
  }, [roster]);

  // 聯機：別人改了團裡的角色卡，畫面跟著換（不然畫面上的舊名冊下一次寫入會把別人的修改蓋回去）。
  useEffect(() => subscribeRemote(STORAGE_KEY, (next) => setRoster(loadRoster(next))), []);

  // 開局名額的同團重複檢查（Playtest Materials 2026-10-01 p.4）——只有這一頁看得到整份名冊。
  //
  // 開卡規則**存在各角色身上**（`char.creationRules`），所以這裡不必傳規則進來；
  // 只有「那張卡自己」開了開局英雄技能，它的名額才算數。見 `CreationRulesPanel` 的說明。
  const duplicateStartingHeroic = findDuplicateStartingHeroicSkills(roster);

  const showToast = (msg, type = 'info', { action = null, duration = 2500 } = {}) => {
    setToastType(type || 'info');
    setToastMessage(msg);
    setToastAction(action);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      setToastAction(null);
    }, duration);
  };
  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const handleOpenPlayMode = (char) => {
    setActiveCharId(char.id);
    setViewMode('play');
  };

  const handleOpenEditorMode = (char) => {
    setActiveCharId(char.id);
    setEditorTab(1);
    setViewMode('editor');
  };

  // 成長履歷：名冊與跑團卡都能開，內容是同一份（角色物件內的 log）
  const handleOpenLog = (char) => {
    if (!char) return;
    setActiveCharId(char.id);
    setIsLogOpen(true);
  };

  const handleCreateCharacter = () => {
    const fresh = createNewCharacter();
    setRoster(prev => [fresh, ...prev]);
    setActiveCharId(fresh.id);
    setViewMode('editor');
    showToast('已建立新角色');
  };

  // 封面「建立我的第一個角色」：一進卷就開新卡。ref 防止開發模式的 StrictMode 重跑 effect 時建出兩張。
  const startedNewRef = useRef(false);
  useEffect(() => {
    if (!startWithNewCharacter || startedNewRef.current) return;
    startedNewRef.current = true;
    handleCreateCharacter();
    onStartedNewCharacter?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startWithNewCharacter]);

  // 刪除分兩步：先開確認視窗（handleDeleteCharacter），確認後才真的移除（confirmDeleteCharacter），
  // 並給 10 秒「復原」——角色卡只存在這台裝置，誤刪就是永久遺失。
  const handleDeleteCharacter = (charId) => {
    const target = roster.find(c => c.id === charId);
    if (target) setPendingDelete(target);
  };

  const confirmDeleteCharacter = () => {
    const target = pendingDelete;
    setPendingDelete(null);
    if (!target) return;
    const { roster: nextRoster, removed } = removeCharacterFromRoster(roster, target.id);
    if (!removed) return;
    setRoster(nextRoster);
    if (activeCharId === target.id) {
      setActiveCharId(null);
      setViewMode('roster');
    }
    const name = target.name || '冒險者';
    showToast(`已刪除【${name}】`, 'info', {
      duration: 10000,
      action: {
        label: '復原',
        onClick: () => {
          setRoster(prev => restoreCharacterToRoster(prev, removed));
          setToastMessage(null);
          setToastAction(null);
          clearTimeout(toastTimerRef.current);
        }
      }
    });
  };

  // 匯入撞號：玩家對眼前這一張選「覆蓋」或「另存新卡」，取消則這張不匯入；處理完換下一張。
  const resolveImportConflict = (choice) => {
    const [current, ...rest] = importConflicts;
    if (current) {
      if (choice === 'overwrite') setRoster(prev => overwriteCharacterInRoster(prev, current));
      if (choice === 'new') setRoster(prev => addImportAsNewCard(prev, current));
    }
    setImportConflicts(rest);
  };

  const handleDuplicateCharacter = (char) => {
    const cloned = {
      ...JSON.parse(JSON.stringify(char)),
      id: `char_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: `${char.name || '冒險者'}【副本】`,
      updatedAt: new Date().toISOString()
    };
    setRoster(prev => [cloned, ...prev]);
    showToast('已複製角色');
  };

  const handleUpdateActiveCharacter = (updatedChar) => {
    setRoster(prev => prev.map(c => c.id === updatedChar.id ? updatedChar : c));
    // 雙向同步：若此角色正在【戰鬥輪次】參戰中，同步更新其 HP／MP／IP／FP／異常狀態
    const activeCombat = readJSON(STORAGE_KEYS.activeCombat, null);
    if (activeCombat) {
      const { activeCombat: syncedCombat, changed } = syncCharacterToActiveCombat(updatedChar, activeCombat);
      if (changed) {
        writeJSON(STORAGE_KEYS.activeCombat, syncedCombat);
      }
    }
  };

  const handleSendToCombatDirect = (char) => {
    try {
      const stats = calculateCharacterStats(char);
      const activeCombat = readJSON(STORAGE_KEYS.activeCombat, { combatants: [] });
      const combatants = activeCombat.combatants || [];

      const curHp = char.currentHp !== null && char.currentHp !== undefined ? char.currentHp : stats.maxHp;
      const curMp = char.currentMp !== null && char.currentMp !== undefined ? char.currentMp : stats.maxMp;
      const curIp = char.currentIp !== null && char.currentIp !== undefined ? char.currentIp : stats.maxIp;

      const existingIdx = combatants.findIndex(c => c.sourceId === char.id);
      // 聯機中的玩家不能把新角色加進戰鬥輪次（伺服器只讓 GM 加）；已在裡面的照常更新自己的數值。
      if (cloud.isPlayerInCampaign() && existingIdx < 0) { showToast(CLOUD_TEXT.askGmToAdd); return; }
      const combatantData = {
        instanceId: `comb_${char.id}_${Date.now()}`,
        sourceId: char.id,
        sourceType: 'character',
        name: char.name || '冒險者',
        avatar: char.avatar || null,
        faction: '玩家隊伍',
        level: getCharacterLevel(char),
        rank: '玩家',
        role: (char.classes || []).map(c => c.className).join(' / ') || '冒險者',
        species: '玩家',
        hp: {
          current: curHp,
          max: stats.maxHp,
          crisisThreshold: stats.crisisThreshold
        },
        mp: {
          current: curMp,
          max: stats.maxMp
        },
        ip: {
          current: curIp,
          max: stats.maxIp
        },
        fabulaPoints: char.fabulaPoints ?? 3,
        attributes: {
          dex: stats.currentDex,
          ins: stats.currentIns,
          mig: stats.currentMig,
          wlp: stats.currentWlp
        },
        defense: stats.def,
        magicDefense: stats.mdef,
        initiative: stats.init,
        hasActed: false,
        statusEffects: { ...char.statusAfflictions },
        skills: (char.classes || []).flatMap(cl => (cl.skills || []).map(sk => ({
          id: `${cl.className}_${sk.name}`,
          name: `${sk.name} (SL ${sk.sl})`,
          category: 'skill',
          desc: `【${cl.className}】技能`,
          isRevealed: true
        }))),
        rawCharData: toCombatCharSnapshot(char)
      };

      if (existingIdx >= 0) {
        combatants[existingIdx] = combatantData;
      } else {
        combatants.push(combatantData);
      }

      activeCombat.combatants = combatants;
      writeJSON(STORAGE_KEYS.activeCombat, activeCombat);
      showToast(`已把 ${char.name} 加入戰鬥輪次`);
    } catch (e) {
      console.error(e);
      showToast('加入失敗，這個角色的資料可能不完整。');
    }
  };

  // Full Roster Export
  // Single Character Export (Native or Fultimator format)
  const handleExportSingleCharacter = (char, format = 'native') => {
    const isFult = format === 'fultimator';
    const data = isFult ? convertMonogatariToFultimator(char) : char;
    const filename = isFult
      ? `fultimator_${(char.name || 'pc').replace(/\s+/g, '_')}_${Date.now()}.json`
      : `fu_char_${(char.name || 'pc').replace(/\s+/g, '_')}_${Date.now()}.json`;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(isFult ? `已下載 ${char.name}（Fultimator 格式）` : `已下載 ${char.name} 的角色檔`);
  };

  // Import JSON with automatic Fultimator schema detection
  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (Array.isArray(parsed)) {
          let fultimatorCount = 0;
          const convertedList = parsed.map(item => {
            if (isFultimatorCharacter(item)) {
              fultimatorCount++;
              return normalizeCharacter(convertFultimatorToMonogatari(item));
            }
            return normalizeCharacter(item);
          });
          // 名冊裡已有同 id 的卡不再直接覆蓋：先把沒撞號的加進來，撞號的逐張詢問。
          const { fresh, conflicts } = splitImportBatch(roster, convertedList);
          setRoster(prev => [...fresh, ...prev]);
          if (conflicts.length > 0) setImportConflicts(prev => [...prev, ...conflicts]);
          if (fresh.length > 0) showToast(fultimatorCount > 0
            ? `已匯入 ${fresh.length} 個角色（其中 ${fultimatorCount} 個從 Fultimator 轉換）`
            : `已匯入 ${fresh.length} 個角色`);
        } else if (parsed && typeof parsed === 'object') {
          if (isFultimatorCharacter(parsed)) {
            const converted = normalizeCharacter(convertFultimatorToMonogatari(parsed));
            setRoster(prev => [converted, ...prev]);
            showToast(`已匯入 ${converted.name}（從 Fultimator 轉換）`);
          } else {
            const normalized = normalizeCharacter(parsed);
            const { fresh, conflicts } = splitImportBatch(roster, [normalized]);
            if (conflicts.length > 0) {
              // 同一張卡再匯入一次：以前會變成兩張同 id 的卡，現在先問要覆蓋還是另存。
              setImportConflicts(prev => [...prev, ...conflicts]);
            } else {
              setRoster(prev => [...fresh, ...prev]);
              showToast(`已匯入 ${normalized.name || '冒險者'}`);
            }
          }
        }
      } catch (err) {
        showToast('讀不懂這個檔案。請確認它是《物語手帳》或 Fultimator 匯出的角色檔。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const activeChar = roster.find(c => c.id === activeCharId) || roster[0] || null;

  useEffect(() => {
    if (!activeChar && viewMode !== 'roster') {
      setViewMode('roster');
    }
  }, [activeChar, viewMode]);

  // 名冊／跑團面板／構築與成長 的切換寫進網址，讓「上一頁」能退回名冊、重新整理留在原處。
  const locationCharId = viewMode === 'roster' ? null : activeChar?.id || null;
  useEffect(() => {
    pushLocationHash(buildLocationHash({ chapter: 'character', view: viewMode, charId: locationCharId }));
  }, [viewMode, locationCharId]);

  // 瀏覽器「上一頁／下一頁」停在角色卷內時，把畫面對回網址；網址已離開角色卷則交給 App 翻書。
  useEffect(() => {
    const onPop = () => {
      const loc = parseLocationHash(readCurrentHash());
      if (loc.chapter !== 'character') return;
      setActiveCharId(loc.charId);
      setViewMode(loc.charId ? loc.view : 'roster');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Available classes in existing roster for filter dropdown
  const availableClasses = useMemo(() => {
    const set = new Set();
    roster.forEach(c => {
      (c.classes || []).forEach(cl => {
        if (cl.className) set.add(cl.className);
      });
    });
    return Array.from(set).sort();
  }, [roster]);

  // Filtered and Sorted Roster for Gallery
  const filteredRoster = useMemo(() => {
    let list = [...roster];

    // Search keyword (name, identity, theme, classes)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(c => {
        const nameMatch = (c.name || '').toLowerCase().includes(q);
        const identityMatch = (c.identity || '').toLowerCase().includes(q);
        const themeMatch = (c.theme || '').toLowerCase().includes(q);
        const classMatch = (c.classes || []).some(cl => (cl.className || '').toLowerCase().includes(q));
        return nameMatch || identityMatch || themeMatch || classMatch;
      });
    }

    // Filter by class
    if (classFilter !== 'all') {
      list = list.filter(c => (c.classes || []).some(cl => cl.className === classFilter));
    }

    // Sort
    list.sort((a, b) => {
      if (sortBy === 'name_asc') {
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortBy === 'level_desc') {
        return getCharacterLevel(b) - getCharacterLevel(a);
      }
      if (sortBy === 'level_asc') {
        return getCharacterLevel(a) - getCharacterLevel(b);
      }
      // 'recent'
      return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
    });

    return list;
  }, [roster, searchQuery, classFilter, sortBy]);

  // Update only themeColor to prevent overwriting modified character data with stale closures
  const handleUpdateCharacterTheme = (targetId, themeId) => {
    if (!targetId) return;
    setRoster(prev => prev.map(c => {
      if (c.id === targetId) {
        return { ...c, themeColor: themeId };
      }
      return c;
    }));
  };

  const handleUpdateActiveCharacterTheme = (themeId) => {
    const targetId = activeChar?.id || activeCharId;
    handleUpdateCharacterTheme(targetId, themeId);
  };

  // Persistent theme color picker for top right header (collapses to 1 swatch below xl)
  const renderThemeCircles = (char) => {
    if (!char) return null;
    const currentThemeId = char.themeColor || 'amber';
    const currentTheme = getCharacterTheme(currentThemeId);

    return (
      <ThemeColorPicker
        themes={Object.values(CHARACTER_THEMES)}
        selectedId={currentThemeId}
        onSelect={handleUpdateActiveCharacterTheme}
        borderColor={currentTheme.border}
      />
    );
  };

  useEffect(() => {
    if (!onSubNavChange) return;

    if (viewMode === 'editor') {
      onSubNavChange({
        label: '返回角色名冊',
        subTitle: `編輯：${activeChar?.name || '冒險者'}`,
        onBack: () => setViewMode('roster'),
        extraRight: renderThemeCircles(activeChar),
        theme: getCharacterTheme(activeChar?.themeColor)
      });
    } else if (viewMode === 'play') {
      onSubNavChange({
        label: '返回角色名冊',
        subTitle: `跑團中：${activeChar?.name || '冒險者'}`,
        onBack: () => setViewMode('roster'),
        extraRight: renderThemeCircles(activeChar),
        theme: getCharacterTheme(activeChar?.themeColor)
      });
    } else {
      onSubNavChange(null);
    }
  }, [viewMode, activeChar?.id, activeChar?.name, activeChar?.themeColor, activeChar?.updatedAt, onSubNavChange]);

  return (
    <div className="space-y-6">
      {/* Mode 1: Character Roster (Overview & Gallery) */}
      {viewMode === 'roster' && (
        <div className="space-y-6">
          {/* Top Control Bar: Search & Filters on left, Actions on right (Matches NPC Workshop hierarchy) */}
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 pb-4 border-b border-[#d6c7ab]">
            {/* Search Input & Filter Dropdowns */}
            <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
              <div className="relative min-w-[200px] max-w-xs flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6b5a4b]/60 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜尋姓名、身份、職業..."
                  className="w-full pl-9 pr-3 py-2 rounded border border-[#d6c7ab] bg-white/90 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3c2415]/25 text-xs text-[#2c221e] placeholder:text-[#6b5a4b]/50 transition-all"
                />
              </div>

              {availableClasses.length > 0 && (
                <div className="flex items-center gap-1.5 bg-white border border-[#d6c7ab] px-2.5 py-1.5 rounded">
                  <Filter className="w-3.5 h-3.5 text-[#6b5a4b]" />
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="bg-transparent text-xs font-medium text-[#2c221e] focus:outline-none cursor-pointer"
                  >
                    <option value="all">全部職業（{roster.length}）</option>
                    {availableClasses.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
              )}

              {roster.length > 1 && (
                <div className="flex items-center gap-1.5 bg-white border border-[#d6c7ab] px-2.5 py-1.5 rounded">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#6b5a4b]" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-transparent text-xs font-medium text-[#2c221e] focus:outline-none cursor-pointer"
                  >
                    <option value="recent">最近更新</option>
                    <option value="name_asc">角色名稱（筆劃/字母）</option>
                    <option value="level_desc">等級（高至低）</option>
                    <option value="level_asc">等級（低至高）</option>
                  </select>
                </div>
              )}

              {(searchQuery || classFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => { setSearchQuery(''); setClassFilter('all'); }}
                  className="text-xs px-2.5 py-1.5 rounded text-[#6b5a4b] hover:bg-[#f4ebd9] transition-colors font-medium"
                >
                  重設
                </button>
              )}
            </div>

            {/* Actions: Import, Create（名冊備份已移到右上角「存檔」選單，2026-12-09） */}
            <div className="flex items-center gap-2 justify-end shrink-0 flex-wrap">
              {roster.length > 0 && (
                <span className="text-xs font-mono font-medium text-[#6b5a4b] mr-1 hidden md:inline">
                  顯示 {filteredRoster.length} / 共 {roster.length} 位
                </span>
              )}

              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJSON}
                  className="hidden"
                />
                <span
                  className="bg-white hover:bg-[#f4ebd9] text-[#2c221e] border border-[#d6c7ab] px-3.5 py-2 rounded font-bold flex items-center gap-1.5 transition-all justify-center text-xs cursor-pointer"
                  title="可匯入《物語手帳》或 Fultimator 匯出的角色檔"
                >
                  <Upload className="w-3.5 h-3.5 text-[#6b5a4b]" />
                  <span>匯入角色</span>
                </span>
              </label>

              <button
                type="button"
                onClick={handleCreateCharacter}
                className="bg-[#a63d40] hover:bg-[#8c3235] text-[#fffdf9] px-4 py-2 rounded font-bold flex items-center gap-1.5 shadow-md transition-all justify-center text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>建立新角色</span>
              </button>
            </div>
          </div>

          {/* 開局名額的「同團不得重複」（Playtest Materials 2026-10-01 p.4）。
              這是團務層級的規則，所以只有持有名冊的這一頁檢查得到。 */}
          {duplicateStartingHeroic.length > 0 && (
            <div className="mt-4 rounded border-2 border-[#d6c7ab] bg-[#f9f5eb] px-4 py-3 flex items-start gap-2.5">
              <GiLaurelCrown className="w-4 h-4 text-[#6b5a4b] shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed text-[#2c221e]">
                <strong>開局英雄技能重複</strong>
                ：同一團不能有兩個角色用開局名額拿同一個英雄技能。
                <ul className="mt-1 list-disc list-inside">
                  {duplicateStartingHeroic.map((d) => (
                    <li key={d.name}>
                      【{d.name}】被 {d.characters.join('、')} 同時用開局名額取得
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Roster Empty State (Matches NPC Workshop empty card) */}
          {roster.length === 0 ? (
            <EmptyState
              kind="roster"
              icon={GiScrollUnfurled}
              title="還沒有角色"
              narration="這本手帳還在等它的第一位主角。"
              hero
              teach="名冊只存在這台裝置上，記得定期備份。"
              action={{ label: '建立第一位角色', onClick: handleCreateCharacter, icon: Plus }}
              minHeight="320px"
            />
          ) : filteredRoster.length === 0 ? (
            <div className="text-center py-16 bg-[#fffdf9] rounded border border-[#d6c7ab] border-dashed flex flex-col items-center justify-center">
              <p className="text-[#2c221e] font-bold text-base">找不到符合條件的冒險者</p>
              <p className="text-[#6b5a4b]/70 text-xs mt-1"></p>
              <button
                type="button"
                onClick={() => { setSearchQuery(''); setClassFilter('all'); }}
                className="mt-4 text-xs font-bold text-[#6b5a4b] hover:underline"
              >
                清除所有篩選條件
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredRoster.map(char => {
                const charTheme = getCharacterTheme(char.themeColor);
                const stats = calculateCharacterStats(char);
                const curHp = char.currentHp ?? stats.maxHp;
                const curMp = char.currentMp ?? stats.maxMp;
                const curIp = char.currentIp ?? stats.maxIp;
                const isCrisis = curHp <= stats.crisisThreshold;
                // 屬性還沒指派完 → 六項數值不成立（見 calculateCharacterStats 的 attributesUnset）
                const statsUnset = Boolean(stats.attributesUnset);
                // 先攻變體（公測 p.34）：名冊上的先攻同樣不顯示數字。
                const initiativeVariant = isInitiativeVariant(char);
                // 開卡規則徽章（F-015）：四張卡四組規則，外觀原本完全一致，只能一張一張點進去分辨。
                const ruleBadges = describeRuleBadges(char.creationRules);
                const ruleBadgesShown = ruleBadges.slice(0, 4);
                const ruleBadgesRest = ruleBadges.slice(4);
                const isReadOnlyOther = isOtherPlayersChar(char);

                return (
                  <div
                    key={char.id}
                    className="bg-[#fffdf9] rounded hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col group relative border"
                    style={{ borderColor: isCrisis ? '#8c2d36' : charTheme.border }}
                  >
                    <div
                      data-testid={`roster-theme-bar-${char.id}`}
                      className="h-2 shrink-0 transition-colors"
                      style={{ backgroundColor: charTheme.accent }}
                    />

                    {/* 頂部半身/全身立繪區（約佔 40%-50% 高度） */}
                    <div
                      onClick={() => (isReadOnlyOther ? handleOpenPlayMode(char) : handleOpenEditorMode(char))}
                      className="relative w-full h-64 sm:h-72 overflow-hidden flex items-center justify-center shrink-0 cursor-pointer group/portrait transition-colors"
                      style={{ backgroundColor: charTheme.accentLight }}
                      title="點擊前往編輯此角色與肖像"
                    >
                      {/* 立繪圖片或 GameIcon 象徵 */}
                      {char.avatar && (char.avatar.startsWith('http') || char.avatar.startsWith('data:')) ? (
                        <img
                          src={char.avatar}
                          alt={char.name}
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover/portrait:scale-105"
                        />
                      ) : (
                        <div
                          data-testid={`roster-portrait-placeholder-${char.id}`}
                          className="w-full h-full flex flex-col items-center justify-center transition-colors"
                          style={{ backgroundColor: charTheme.accentLight }}
                        >
                          <GameIcon
                            name={char.avatar || char.classes?.[0]?.className || 'GiSparkles'}
                            className="w-16 h-16 opacity-75 transition-transform duration-300 group-hover/portrait:scale-110"
                            style={{ color: charTheme.accent }}
                          />
                          <span className="text-t10 text-[#7c6a58] mt-2 font-mono">未上傳立繪</span>
                        </div>
                      )}

                      {/* 左上浮層：名冊直接切換主題色（隊友唯讀卡隱藏） */}
                      {!isReadOnlyOther && (
                      <div
                        data-testid={`roster-theme-picker-${char.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#fffdf9]/90 border"
                        style={{ borderColor: charTheme.border }}
                      >
                        {Object.values(CHARACTER_THEMES).map((t) => {
                          const isSelected = (char.themeColor || 'amber') === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateCharacterTheme(char.id, t.id);
                              }}
                              className={`w-3.5 h-3.5 rounded-full transition-all flex items-center justify-center cursor-pointer ${
                                isSelected ? 'scale-110' : 'opacity-65 hover:opacity-100'
                              }`}
                              style={{
                                backgroundColor: t.accent,
                                boxShadow: isSelected ? `0 0 0 1.5px #fffdf9, 0 0 0 3px ${t.accent}` : undefined
                              }}
                            >
                              {isSelected && <span className="w-1 h-1 rounded-full bg-[#fffdf9] block" />}
                            </button>
                          );
                        })}
                      </div>
                      )}

                      {/* 頂部浮層：等級徽章與危機標籤 */}
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
                        <JRPGBadge variant={charTheme.badgeVariant} size="xs" className="shadow-sm">
                          Lv {getCharacterLevel(char)}
                        </JRPGBadge>
                        {isCrisis && (
                          <JRPGBadge variant="danger" size="xs" className="flex items-center gap-1 font-mono shadow-sm">
                            <FUIcon name="crisis" className="text-xs leading-none" />
                            <span>危機</span>
                          </JRPGBadge>
                        )}
                      </div>

                      {/* 懸停編輯提示 */}
                      <div className="absolute inset-0 bg-[#3c2415]/10 opacity-0 group-hover/portrait:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                        <span className="px-2 py-1 rounded bg-[#fffdf9]/95 text-t10 font-bold text-[#3c2415] shadow-sm">
                          更換肖像
                        </span>
                      </div>

                      {/* 漸變融合遮罩：由透明平滑過渡至背景色 #fffdf9，無縫沒入下半部 */}
                      <svg className="absolute inset-x-0 bottom-0 h-28 w-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 100">
                        <defs>
                          <linearGradient id={`portrait-fade-${char.id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#fffdf9" stopOpacity="0" />
                            <stop offset="60%" stopColor="#fffdf9" stopOpacity="0.75" />
                            <stop offset="100%" stopColor="#fffdf9" stopOpacity="1" />
                          </linearGradient>
                        </defs>
                        <rect width="100" height="100" fill={`url(#portrait-fade-${char.id})`} />
                      </svg>

                      {/* 角色姓名與身世主題：自然浮現在漸隱過渡處 */}
                      <div className="absolute inset-x-0 bottom-1 px-4 z-10 pointer-events-none">
                        <h4
                          className="font-serif font-bold text-t16 truncate transition-colors"
                          style={{ color: charTheme.textDark }}
                        >
                          {char.name || '冒險者'}
                        </h4>
                        <div className="text-t11 text-[#7c6a58] mt-0.5 truncate">
                          {char.identity || '未設定身份'} · <span style={{ color: charTheme.accent, fontWeight: 'bold' }}>{char.theme || '未設定主題'}</span>
                        </div>
                      </div>
                    </div>

                    {/* 下半部分數據面板 */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5 bg-[#fffdf9]">
                      {/* 1. 狀態條：HP、MP、IP 橫向極簡進度條 */}
                      <div className="space-y-2">
                        {/* HP Gauge */}
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between text-t11 font-mono leading-none">
                            <span className="font-bold flex items-center gap-1" style={{ color: isCrisis ? '#a63d40' : '#3c2415' }}>
                              HP
                              {isCrisis && <FUIcon name="crisis" className="text-xs inline-block" />}
                            </span>
                            <span className="font-bold text-[#3c2415]">{statsUnset ? '—' : `${curHp} / ${stats.maxHp}`}</span>
                          </div>
                          <div className="h-1.5 w-full bg-[#f4ebd9] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${isCrisis ? 'bg-gauge-crisis' : 'bg-gauge-hp'}`}
                              style={{ width: `${Math.max(0, Math.min(100, (curHp / stats.maxHp) * 100))}%` }}
                            />
                          </div>
                        </div>

                        {/* MP Gauge */}
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between text-t11 font-mono leading-none">
                            <span className="font-bold text-[#3c2415]">MP</span>
                            <span className="font-bold text-[#3c2415]">{statsUnset ? '—' : `${curMp} / ${stats.maxMp}`}</span>
                          </div>
                          <div className="h-1.5 w-full bg-[#f4ebd9] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300 bg-gauge-mp"
                              style={{ width: `${Math.max(0, Math.min(100, (curMp / stats.maxMp) * 100))}%` }}
                            />
                          </div>
                        </div>

                        {/* IP Gauge */}
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between text-t11 font-mono leading-none">
                            <span className="font-bold text-[#6b5a4b]">IP</span>
                            <span className="font-bold text-[#3c2415]">{curIp} / {stats.maxIp}</span>
                          </div>
                          <div className="h-1.5 w-full bg-[#f4ebd9] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300 bg-gauge-ip"
                              style={{ width: `${Math.max(0, Math.min(100, (curIp / stats.maxIp) * 100))}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* 2. 職業信息：簡潔的文本標籤 */}
                      <div className="text-t11 font-mono flex items-center gap-1 flex-wrap text-[#6b5a4b]">
                        <span className="font-bold text-[#3c2415]">職業</span>
                        {char.classes && char.classes.length > 0 ? (
                          char.classes.map((c, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 rounded font-bold transition-colors"
                              style={{ backgroundColor: charTheme.accentLight, color: charTheme.accentDark }}
                            >
                              【{c.className} Lv{c.level}】
                            </span>
                          ))
                        ) : (
                          <span className="text-[#7c6a58]">尚未選職業</span>
                        )}
                      </div>

                      {/* 2.5 開卡規則徽章（F-015，2026-10-27）
                          以前名冊上完全看不出這張卡是哪個規則開的——把卡名剔除後，
                          全文搜「魔晶石／底力／營地活動」一個都沒中。20 張卡要點 20 次才分得出。
                          這裡只印「與官方核心規則不同」的項目（`describeRuleBadges` 是唯一來源），
                          完整清單仍在角色卡展開後的「此團開卡規則」。 */}
                      <div
                        className="flex items-center gap-1 flex-wrap"
                        data-testid={`roster-rules-${char.id}`}
                        title={ruleBadges.map((b) => b.label).join('、')}
                      >
                        {ruleBadgesShown.map((badge) => (
                          <span
                            key={badge.key}
                            className="text-t10 font-bold px-1.5 py-0.5 rounded border bg-[#f4ebd9]/70 border-[#e8dcc4] text-[#6b5a4b]"
                          >
                            {badge.label}
                          </span>
                        ))}
                        {ruleBadgesRest.length > 0 && (
                          <span
                            className="text-t10 font-bold px-1.5 py-0.5 rounded border bg-[#f4ebd9]/40 border-[#e8dcc4] text-[#7c6a58]"
                            title={ruleBadgesRest.map((b) => b.label).join('、')}
                          >
                            +{ruleBadgesRest.length}
                          </span>
                        )}
                      </div>

                      {/* 3. 核心屬性：橫向四屬性微圓角小卡片 */}
                      <div className="grid grid-cols-4 gap-1.5 text-center font-mono">
                        {[
                          { key: 'dex', label: 'DEX', cur: stats.currentDex, base: stats.baseDex },
                          { key: 'ins', label: 'INS', cur: stats.currentIns, base: stats.baseIns },
                          { key: 'mig', label: 'MIG', cur: stats.currentMig, base: stats.baseMig },
                          { key: 'wlp', label: 'WLP', cur: stats.currentWlp, base: stats.baseWlp }
                        ].map(attr => (
                          <div
                            key={attr.key}
                            className="py-1 px-0.5 rounded bg-[#f4ebd9]/80 border border-[#e8dcc4] flex flex-col items-center"
                          >
                            <span className="text-t10 font-bold text-[#7c6a58]">{attr.label}</span>
                            <span className="text-t12 font-black text-[#3c2415] flex items-center gap-0.5">
                              <span>d{attr.cur}</span>
                              {attr.cur < attr.base && (
                                <span className="text-t10 text-[#8c2d36] line-through">d{attr.base}</span>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* 4. 衍生屬性：DEF, M.DEF, INIT 數值一行排布 */}
                      <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#f4ebd9]/60 border border-[#e8dcc4] text-t11 font-mono">
                        <span className="text-[#6b5a4b]" title="物理防禦（被物理／武器攻擊時的命中門檻）">DEF <strong className="text-[#3c2415]">{statsUnset ? '—' : stats.def}</strong></span>
                        <span className="text-[#d6c7ab]">|</span>
                        <span className="text-[#2c221e]" title="魔法防禦（被攻擊性咒語攻擊時的命中門檻）">M.DEF <strong className="text-[#2c221e]">{stats.mdef}</strong></span>
                        <span className="text-[#d6c7ab]">|</span>
                        <span className="text-[#6b5a4b]" title="先攻修正（負值代表較慢，裝備越重扣越多）">INIT <strong className="text-[#3c2415]">{formatInitiative(stats.init, initiativeVariant)}</strong></span>
                      </div>

                      {/* 4.5 里程碑（P4，2026-10-30）
                          只印**已達成**的，而且跟上面的開卡規則徽章用同一套視覺——
                          名冊是一眼掃過去的地方，多一種顏色就多一次「這是什麼」。
                          沒有里程碑就整列不出現：新卡不需要一排空殼。 */}
                      {(() => {
                        const ms = deriveMilestones(char);
                        if (ms.achieved.length === 0) return null;
                        const shownMs = ms.achieved.slice(0, 2);
                        const restMs = ms.achieved.length - shownMs.length;
                        return (
                          <div
                            className="flex items-center gap-1 flex-wrap"
                            data-testid={`roster-milestones-${char.id}`}
                            title={ms.achieved.map((m) => `${m.label}：${m.hint}`).join('\n')}
                          >
                            <span className="text-t10 font-bold text-[#8c3235] flex items-center gap-0.5 shrink-0">
                              <GiLaurelCrown className="w-3 h-3" /> {milestoneCountText(ms)}
                            </span>
                            {shownMs.map((m) => (
                              <span
                                key={m.id}
                                className="text-t10 font-bold px-1.5 py-0.5 rounded border bg-[#f4ebd9]/70 border-[#e8dcc4] text-[#6b5a4b]"
                              >
                                {m.label}
                              </span>
                            ))}
                            {restMs > 0 && (
                              <span
                                className="text-t10 font-bold px-1.5 py-0.5 rounded border bg-[#f4ebd9]/40 border-[#e8dcc4] text-[#7c6a58]"
                                title={ms.achieved.slice(2).map((m) => m.label).join('、')}
                              >
                                +{restMs}
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      {/* 4.8 聯機：歸屬標籤、認領、改派（沒連團時不出現） */}
                      <RosterCloudBar charId={char.id} />

                      {/* 5. 底部操作區（隊友角色卡事前鎖為唯讀，只留檢視／下載／履歷） */}
                      <div className="pt-2 mt-auto border-t border-[#e8dcc4] flex flex-wrap items-center justify-between gap-1.5 gap-y-2">
                        <div className="flex items-center gap-0.5 shrink-0">
                          {!isReadOnlyOther && (
                            <button
                              type="button"
                              onClick={() => handleDuplicateCharacter(char)}
                              className="p-1.5 rounded text-[#6b5a4b] hover:text-[#3c2415] hover:bg-[#f4ebd9] transition-colors"
                              title="複製角色"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {!isReadOnlyOther && !(cloudState.campaignId && cloudState.role === 'player') && (
                            <button
                              type="button"
                              onClick={() => handleSendToCombatDirect(char)}
                              className="p-1.5 rounded text-[#6b5a4b] hover:text-[#76252d] hover:bg-[#f9f5eb] transition-colors"
                              title="加入戰鬥輪次"
                            >
                              <GiCrossedSwords className="w-3.5 h-3.5 text-[#8c2d36]" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleExportSingleCharacter(char, 'native')}
                            className="p-1.5 rounded text-[#6b5a4b] hover:text-[#2c221e] hover:bg-[#f4ebd9] transition-colors"
                            title="下載角色檔"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportSingleCharacter(char, 'fultimator')}
                            className="p-1.5 rounded text-[#6b5a4b] hover:text-[#2c221e] hover:bg-[#f4ebd9] transition-colors font-mono text-t10 font-bold"
                            title="下載 Fultimator 格式"
                          >
                            <FileCode className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenLog(char)}
                            className="p-1.5 rounded text-[#6b5a4b] hover:text-[#2c221e] hover:bg-[#f4ebd9] transition-colors"
                            title="成長履歷"
                          >
                            <GiScrollQuill className="w-3.5 h-3.5" />
                          </button>
                          {!isReadOnlyOther && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCharacter(char.id)}
                              className="p-1.5 rounded text-[#6b5a4b] hover:text-[#8c2d36] hover:bg-[#f9f5eb] transition-colors"
                              title="刪除角色"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 ml-auto shrink-0">
                          {isReadOnlyOther ? (
                            <span
                              data-testid={`roster-readonly-${char.id}`}
                              className="text-t11 font-bold text-[#6b5a4b] px-2 py-0.5 rounded bg-[#f4ebd9] border border-[#e8dcc4] whitespace-nowrap"
                            >
                              唯讀
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenEditorMode(char)}
                              className="px-2.5 py-1 rounded border border-[#d6c7ab] bg-[#fffdf9] hover:bg-[#f4ebd9] text-t11 font-bold text-[#3c2415] transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                              title="建角、升級後選技能"
                            >
                              <GiQuillInk className="w-3.5 h-3.5 shrink-0" style={{ color: charTheme.accent }} />
                              <span>編輯</span>
                            </button>
                          )}

                          <JRPGButton
                            variant="primary"
                            size="xs"
                            icon={Play}
                            className="whitespace-nowrap shrink-0"
                            onClick={() => handleOpenPlayMode(char)}
                            title={isReadOnlyOther ? '僅供檢視隊友目前狀態' : '跑團時用：HP／MP、狀態、攻擊與咒語、命刻'}
                          >
                            {isReadOnlyOther ? '檢視角色' : '開始跑團'}
                          </JRPGButton>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Live Play HUD */}
      {viewMode === 'play' && activeChar && (
        <CharacterPlayHUD
          character={activeChar}
          themeId={activeChar.themeColor || 'amber'}
          readOnly={isOtherPlayersChar(activeChar)}
          onOpenCombat={onOpenCombat}
          onChange={(updated) => {
            if (isOtherPlayersChar(activeChar)) return;
            handleUpdateActiveCharacter(updated);
          }}
          onBackToRoster={() => setViewMode('roster')}
          onOpenEditor={(tab) => {
            // 一定要驗型別：`onClick={onOpenEditor}` 會把**點擊事件物件**當成第一個參數傳進來，
            // 一旦存進 state，編輯器就會試著把那個物件渲染出來 → 整棵樹炸掉（畫面全黑＝死機）。
            setEditorTab(typeof tab === 'number' && tab >= 1 ? tab : 1);
            setViewMode('editor');
          }}
          onOpenLog={() => handleOpenLog(activeChar)}
          onOpenDice={onOpenDice}
          roster={roster}
          onPartnerCleared={(partnerId) => {
            /* 【合體之力】施展後雙方命刻一起清空（原文 p.131）——
               自己那份由 ZeroPowerBlock 寫回，伙伴那份在這裡寫。 */
            if (!partnerId) return;
            setRoster((prev) =>
              prev.map((c) =>
                c.id === partnerId
                  ? { ...c, zeroPower: { ...(c.zeroPower || {}), clock: 0 } }
                  : c
              )
            );
          }}
          showToast={showToast}
        />
      )}

      {/* 成長履歷彈窗（名冊與跑團卡共用同一份） */}
      <CharacterLogModal
        isOpen={isLogOpen}
        onClose={() => setIsLogOpen(false)}
        theme={getCharacterTheme(activeChar?.themeColor)}
        character={activeChar}
        onChange={handleUpdateActiveCharacter}
        showToast={showToast}
      />

      {/* Mode 3: Step-by-Step Builder Wizard */}
      {viewMode === 'editor' && activeChar && (
        <CharacterEditor
          character={activeChar}
          themeId={activeChar.themeColor || 'amber'}
          onChange={handleUpdateActiveCharacter}
          onBackToRoster={() => setViewMode('roster')}
          onEnterPlayMode={() => setViewMode('play')}
          initialTab={editorTab}
          showToast={showToast}
          // 底力技的「整團不得重複」需要看得到隊友（見 data/zeroPowers.js 的團隊約束）
          roster={roster}
        />
      )}

      {/* Toast Notification
          `role="status"`（隱含 aria-live="polite"）讓螢幕閱讀器能收到「已存檔／已定稿／
          已卸下副手」這類回饋——原本這些訊息只有視覺變化，讀屏使用者完全收不到
          （2026-10-20 實測：全站 `[aria-live],[role="status"],[role="alert"]` 回傳空集合，
          見 `docs/playtest/findings.md` F-007）。
          **容器必須常駐**：live region 要先存在於 DOM，內容變化才會被播報；
          條件渲染整個容器等於每次都插入新節點，播報不會觸發。所以無訊息時
          用 `sr-only` 收起來，而不是從 DOM 移除。 */}
      <JRPGModal
        isOpen={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        title="刪除角色卡？"
        maxWidth="max-w-md"
        actionButtons={(
          <>
            <JRPGButton variant="outline" size="sm" onClick={() => setPendingDelete(null)} data-testid="delete-cancel">取消</JRPGButton>
            <JRPGButton variant="primary" size="sm" onClick={confirmDeleteCharacter} data-testid="delete-confirm">刪除</JRPGButton>
          </>
        )}
      >
        <p className="text-t14 text-[#2c221e]" data-testid="delete-confirm-text">
          【{pendingDelete?.name || '冒險者'}】的角色卡會從這台裝置移除。
        </p>
      </JRPGModal>

      <JRPGModal
        isOpen={importConflicts.length > 0}
        onClose={() => resolveImportConflict('cancel')}
        title="匯入角色"
        maxWidth="max-w-md"
        actionButtons={(
          <>
            <JRPGButton variant="outline" size="sm" onClick={() => resolveImportConflict('cancel')} data-testid="import-conflict-cancel">取消</JRPGButton>
            <JRPGButton variant="secondary" size="sm" onClick={() => resolveImportConflict('new')} data-testid="import-conflict-new">另存新卡</JRPGButton>
            <JRPGButton variant="primary" size="sm" onClick={() => resolveImportConflict('overwrite')} data-testid="import-conflict-overwrite">覆蓋</JRPGButton>
          </>
        )}
      >
        <p className="text-t14 text-[#2c221e]" data-testid="import-conflict-text">
          名冊裡已經有【{(findImportConflict(roster, importConflicts[0]) || importConflicts[0])?.name || '冒險者'}】，要用匯入的檔案覆蓋它，還是另存成一張新卡？
        </p>
      </JRPGModal>

      {(() => {
        const toastEl = (
          <div
            role="status"
            aria-live="polite"
            className={
              toastMessage
                ? `fixed top-[calc(var(--chapter-header-h,52px)+12px)] left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] bg-white border-2 px-4 py-2 rounded shadow-e3 flex items-center gap-2 font-medium text-xs animate-fade-in ${
                    toastAction ? 'pointer-events-auto' : 'pointer-events-none'
                  } ${
                    (toastType === 'warning' || toastType === 'error')
                      ? 'border-[#8c2d36] text-[#8c2d36]'
                      : 'border-[#3c2415] text-[#2c221e]'
                  }`
                : 'sr-only'
            }
          >
            {toastMessage && (
              (toastType === 'warning' || toastType === 'error') ? (
                <GiHazardSign className="w-4 h-4 text-[#8c2d36] shrink-0" />
              ) : toastType === 'success' ? (
                <GiCheckMark className="w-4 h-4 text-[#3c2415] shrink-0" />
              ) : (
                <Info className="w-4 h-4 text-[#6b5a4b] shrink-0" />
              )
            )}
            <span className="min-w-0 break-words">{toastMessage || ''}</span>
            {toastMessage && toastAction && (
              <>
                <button
                  type="button"
                  data-testid="toast-action"
                  onClick={toastAction.onClick}
                  className="ml-1 px-2 py-0.5 rounded border border-[#3c2415] bg-[#f4ebd9] hover:bg-[#e8dcc4] text-[#2c221e] font-bold shrink-0 cursor-pointer"
                >
                  {toastAction.label}
                </button>
                <button
                  type="button"
                  aria-label="關閉提示"
                  onClick={() => {
                    clearTimeout(toastTimerRef.current);
                    setToastMessage(null);
                    setToastAction(null);
                  }}
                  className="ml-0.5 px-1 text-[#6b5a4b] hover:text-[#2c221e] font-bold shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </>
            )}
          </div>
        );
        return typeof document !== 'undefined' ? createPortal(toastEl, document.body) : toastEl;
      })()}
    </div>
  );
}
