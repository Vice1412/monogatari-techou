import React, { useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Info,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  SlidersHorizontal,
  Play,
  Check,
  Eye
} from 'lucide-react';
import {
  GiSparkles,
  GiPadlock,
  GiCrossedSwords,
  GiBroadsword,
  GiShield,
  GiPocketWatch,
  GiSpellBook,
  GiHazardSign,
  GiCheckMark,
  GiQuillInk,
  GiCoins,
  GiRollingDices,
  GiLaurelCrown,
  GiScrollUnfurled,
  GiPalette,
  GiRoundShield,
  GiCrystalBall,
  GiAnvil
} from 'react-icons/gi';
import GameIcon from '../../../components/ui/GameIcon';
import JRPGButton from '../../../components/ui/JRPGButton';
import JRPGBadge from '../../../components/ui/JRPGBadge';
import { JRPGInput } from '../../../components/ui/JRPGInput';
import StatBadge from '../../../components/ui/StatBadge';
import JRPGModal from '../../../components/ui/JRPGModal';
import { renderTextWithAffinities } from '../../../components/ui/FUIcon';
import TermHint from '../../../components/ui/TermHint';
import { TERMS } from '../data/glossary';
import IdentityTablesModal from './IdentityTablesModal';
import CharacterClassicPreviewCard from './CharacterClassicPreviewCard';
import CreationDoneGuide from './CreationDoneGuide';
import AttributeMatrixPicker from './AttributeMatrixPicker';
import ClassSkillCard from './ClassSkillCard';
import ClassPickerModal from './ClassPickerModal';
import ArcanistStarterBinding from './ArcanistStarterBinding';
import EquipmentPickerModal from './EquipmentPickerModal';
// 錢包制換裝（P9-b）：起始資金結算之後，換裝備就是「買裝備」，
// 走與跑團面板完全同一支 `applyPurchase`（扣款／換裝／履歷同一次寫入）。
import EquipmentSlotModal from './EquipmentSlotModal';
import { applyPurchase } from '../utils/moneyFlow';
import CustomWeaponForgeModal from './CustomWeaponForgeModal';
import {
  CUSTOM_WEAPON_BASE,
  buildCustomWeaponEntries,
  // 自由武器（P10）：玩家自己寫的武器與定制武器共用同一個 customWeapons 陣列，
  // 買下來的同時把 spec 存進去，換裝才找得到這把武器（雙手武器要清副手也靠它）。
  buildCustomWeaponEntry,
  attachCustomWeapon,
  describeCustomWeapon,
  equipCustomWeapon,
  groupCustomWeapons,
  equippedFormIndex,
  nextFormFor,
  syncEquipmentNames
} from '../data/customWeapons';
import EquipmentSlotCard from './EquipmentSlotCard';
import rulesData from '../data/rulesData.json';
import { DEFAULT_CREATION_RULES, resolveCreationRules, PLAYTEST_SOURCEBOOK_KEY, classCountPhrase, classCountRange } from '../data/creationRules';
import { loggableChange, appendLog, formatLogTime } from '../utils/characterLog';
import {
  buildStartingFundsEntries,
  describeStartingFundsSettlement,
  resolveStartingEquipment
} from '../utils/startingFunds';
import { splitParagraphs } from '../utils/paragraphs';
import CharacterAvatarUploader from './CharacterAvatarUploader';
import { getCharacterTheme, CHARACTER_THEMES } from '../utils/characterThemes';
import { resolveHeroicSkillEffect } from '../data/theriomorphosisVariant';
import { isInitiativeVariant } from '../data/initiativeVariant';
import {
  SOURCEBOOKS,
  CANONICAL_THEMES,
  normalizeTheme,
  generateRandomIdentity,
  getClassInfo
} from '../data/sourcebookConfig';
import StarterPresetsModal from './StarterPresetsModal';
import CharacterPreviewModal from './CharacterPreviewModal';
import CreationRulesPanel from './CreationRulesPanel';
import HeroicSkillPickerModal from './HeroicSkillPickerModal';
import QuirkPickerModal from './QuirkPickerModal';
import ZeroPowerBlock from './ZeroPowerBlock';
import CampActivitiesBlock from './CampActivitiesBlock';
import { campActivityAccess } from '../data/campActivities';
import TechnospherePanel from './TechnospherePanel';
import MnemosphereSection from './MnemosphereSection';
import { isTechnosphereEnabled, getTechnosphereEquipmentSpend } from '../data/technospheres';

/** 編輯器的分頁數量。夾制 initialTab 時不能讀 TABS（宣告在下面，會踩 TDZ），所以另存常數。 */
const TAB_COUNT = 6;
import { applyPreset } from '../utils/presetApply';
import { creationStepGuide } from '../utils/creationGuide';
import {
  calculateCharacterStats,
  deriveCreationState,
  isCharacterLocked,
  lockCharacter,
  unlockCharacter,
  CREATION_STEPS,
  LOCKED_CREATION_TABS,
  getCharacterLevel,
  checkHeroicSkillRequirement,
  heroicSkillMaxAcquisitions,
  attributeDieUpgradesAllowed,
  attributeDieUpgradesUsed,
  HEROIC_SKILLS,
  HEROIC_SKILL_SOURCE_LABELS,
  resolveHeroicSkillEntry,
  buildQuirkPatch,
  describeFreeBenefit,
  syncCreationRulesPatch,
  canOpenHeroicPickerInEditor
} from '../utils/characterEngine';
import {
  EQUIPMENT_SLOTS,
  diceFromStats,
  evaluateWeapon,
  computeArmorOutcome,
  computeShieldOutcome,
  checkEquippable,
  buildLoadoutIssues,
  totalStartingEquipCost,
  getEquipmentIcon,
  getDualShieldState,
  applyEquipmentChoice,
  isTwoHanded,
  CATEGORY_ICON
} from '../utils/equipmentRules';
import ErrorBoundary from '../../../components/ui/ErrorBoundary';
import InkStamp from '../../../components/ui/InkStamp';
import { playStampSound } from '../../../utils/soundEffects';
import { withEn } from '../../../utils/properNouns';

export default function CharacterEditor({
  character,
  themeId = null,
  onSelectGlobalTheme = null,
  onChange,
  onBackToRoster,
  onEnterPlayMode = null,
  showToast = null,
  // 開卡規則：預設為官方核心規則；GM 自訂開局時由上游傳入該團的規則
  // （見 data/creationRules.js——起始等級、起始資金、必修職業、開放拓展都由此決定）
  creationRules = null,
  // 開啟時要停在哪一個分頁（例如從跑團卡的升級流程連過來看「職業與技能」）
  initialTab = 1,
  // 只供 SSR 測試直接渲染「已按過完成創角」的狀態；生產端不傳，預設 false。
  initialCheckRequested = false,
  // 同團的其他角色（底力技的「不得有兩名以上角色擁有相同觸發／效果」需要看得到隊友）。
  // 不傳就是空陣列：此時底力技區塊完全正常，只是沒有「隊友已選」的提示。
  roster = [],
  // SSR 護欄用：允許測試展開右側「古典雙線即時預覽抽屜」；生產端預設收合不搶表單寬度。
  defaultPreviewOpen = false,
  // 從空名冊「從官方預設構築開始」進來時直接打開構築視窗；生產端一般建角預設 false。
  initialPresetsOpen = false
}) {
  // 分頁編號一定要是合法數字。這裡是最後一道防線：
  // 曾經有一次呼叫端寫成 `onClick={onOpenEditor}`，React 就把**點擊事件物件**當成分頁編號傳進來，
  // 而編輯器會把 activeTab 直接渲染在「步驟 {activeTab}/{TABS.length}」上——
  // 於是 React 拋出 "Objects are not valid as a React child"，整棵樹被卸載、畫面全黑。
  // 就算呼叫端再犯，這裡也不會讓它變成當機。
  // 註：不能在這裡讀 TABS——它宣告在下面，useState 的初始值會在那一行之前執行（TDZ）。
  const [activeTab, setActiveTab] = useState(
    () => (Number.isInteger(initialTab) && initialTab >= 1 && initialTab <= TAB_COUNT ? initialTab : 1)
  );
  const [isPresetsModalOpen, setIsPresetsModalOpen] = useState(Boolean(initialPresetsOpen));
  const [isValidationModalOpen, setIsValidationModalOpen] = useState(false);
  const [isIdentityModalOpen, setIsIdentityModalOpen] = useState(false);
  const [isPreviewDrawerOpen, setIsPreviewDrawerOpen] = useState(Boolean(defaultPreviewOpen));
  const [isCardPreviewModalOpen, setIsCardPreviewModalOpen] = useState(false);
  // 只在「這次剛按下完成創角」時顯示下一步引導；之後再打開編輯器不會一直跳出來。
  const [showDoneGuide, setShowDoneGuide] = useState(false);
  // 按過一次「完成創角」才顯示缺漏與紅橘點（2026-12-08 GM 裁定：新卡不要一打開就像被扣分）。
  const [checkRequested, setCheckRequested] = useState(initialCheckRequested === true);
  // 舊譯名（負疚／職責）先正規化成官方主題名，否則舊卡的選單會落在「自訂」那一側
  const [isCustomTheme, setIsCustomTheme] = useState(() => !CANONICAL_THEMES.includes(normalizeTheme(character?.theme)) && Boolean(character?.theme));
  const [isClassPickerOpen, setIsClassPickerOpen] = useState(false);
  const [newlyAddedClassName, setNewlyAddedClassName] = useState(null);
  // 英雄技能選擇器（表格式，見 HeroicSkillPickerModal）
  const [isHeroicPickerOpen, setIsHeroicPickerOpen] = useState(false);
  // 金手指選擇器（只列題目、點開看細節，見 QuirkPickerModal）
  const [isQuirkPickerOpen, setIsQuirkPickerOpen] = useState(false);
  // 目前開啟中的裝備選擇欄位（null = 未開啟）
  const [pickerSlot, setPickerSlot] = useState(null);
  // 錢包制換裝的槽位（null = 未開啟）。與 `pickerSlot` 是兩個彈窗，因為它們
  // 回答兩個不同的問題：「這件東西我有沒有資格拿」與「我買不買得起」。
  const [buySlot, setBuySlot] = useState(null);
  // 定制武器鍛造台（`forgeEditingId` 為空字串＝開一把全新的）
  const [isForgeOpen, setIsForgeOpen] = useState(false);
  const [forgeEditingId, setForgeEditingId] = useState('');
  const customWeaponList = character.customWeapons || [];
  // 可變形的兩個型態是同一把武器（見 data/customWeapons.js 的 groupCustomWeapons），
  // 所以列表與「N 把」的計數都用**分組後**的數量。
  const customWeaponGroups = groupCustomWeapons(customWeaponList);

  /** 鍛造完成：同 id 覆蓋、新 id 追加（可變形會一次交出兩個型態） */
  const handleSaveCustomWeapons = (specs) => {
    const list = [...(character.customWeapons || [])];
    specs.forEach((spec) => {
      const idx = list.findIndex((x) => x.id === spec.id);
      if (idx >= 0) list[idx] = spec; else list.push(spec);
    });
    // 改名要跟著改裝備欄（裝備記的是名字，不是 id）——不然主手會留著一個不存在的名字，
    // 可變形武器也會退回顯示第一個型態。見 data/customWeapons.js 的 syncEquipmentNames。
    const { equipment, renamed } = syncEquipmentNames(character.equipment, character.customWeapons, list);
    const patch = { customWeapons: list };
    if (renamed) patch.equipment = equipment;
    updateField(patch, {
      kind: 'equipment',
      title: `鍛造${CUSTOM_WEAPON_BASE.label}：${specs[0]?.name || ''}`
    });
    setIsForgeOpen(false);
  };

  /** 刪除一把（可變形的話連第二型態一起刪，否則會留下孤兒型態） */
  const handleRemoveCustomWeapon = (id) => {
    const target = (character.customWeapons || []).find((w) => w.id === id);
    const keep = (character.customWeapons || []).filter((w) => (
      w.id !== id && w.id !== target?.transformingId
    ));
    // 被刪掉的正好是主手 → 回到徒手打擊，不要留著一個不存在的武器名
    const equipment = target && character.equipment?.mainHand === target.name
      ? { ...character.equipment, mainHand: '徒手打擊' }
      : character.equipment;
    updateField({ customWeapons: keep, equipment }, {
      kind: 'equipment',
      title: `移除${CUSTOM_WEAPON_BASE.label}：${target?.name || ''}`
    });
  };

  /**
   * 裝到主手。
   *
   * 這裡**必須**解構 `{ equipment, clearedOffHand }`——`applyEquipmentChoice` 回傳的是
   * 包裝過的結果，不是裝備物件本身。原本寫成 `const next = applyEquipmentChoice(...)` 再
   * `updateField('equipment', next)`，等於把整包塞進 equipment 欄位，`mainHand` 變成 undefined，
   * 按鈕看起來完全沒反應（而且污染裝備物件）。現在邏輯在 `equipCustomWeapon` 純函式裡，測試驗得到。
   */
  const handleEquipCustomWeapon = (name) => {
    const { equipment: nextEquipment, clearedOffHand } = equipCustomWeapon(character, name, weaponByName);
    updateField('equipment', nextEquipment, {
      kind: 'equipment',
      title: `更換主手武器：${name}`
    });
    if (clearedOffHand && showToast) {
      showToast(`已卸下副手「${clearedOffHand}」——定制武器佔滿兩個手部欄位`);
    }
  };

  if (!character) return null;

  const theme = getCharacterTheme(character.themeColor || themeId);

  // 開卡規則（起始等級／起始資金／必修職業／開放拓展…）
  //
  // **規則存在角色身上**（`character.creationRules`，存的是與官方預設不同的欄位 diff）。
  // 舊存檔沒有這個欄位 → `resolveCreationRules(undefined)` 補成官方標準，行為與以前相同。
  // `creationRules` 這個 prop 保留給呼叫端明確覆寫（測試與未來的 GM 需求匯入用）。
  const rules = resolveCreationRules(creationRules ?? character.creationRules);

  // 營地活動（自然奇幻手冊 p.130–133）的可用性與上限。
  // 判定在 `data/campActivities.js`：規則是整團開關，但金手指【老大哥／歐尼醬】
  // 另外允許「團隊沒開時仍然可以使用，且可選 3 種」——所以不能只寫 `rules.campActivities`。
  const campAccess = campActivityAccess(character, rules);

  // Validation checklist（以這一團的規則驗證，不是寫死的官方標準）
  const stats = calculateCharacterStats(character);

  // 等級獎勵：屬性骰 +1 階（原書 p.229：20／40 級各一次）。傳給屬性選擇器顯示升級列。
  const remainingDieUpgrades = Math.max(
    0,
    attributeDieUpgradesAllowed(character.level) - (attributeDieUpgradesUsed(character.attributes) ?? 0)
  );

  // 創角狀態的**單一來源**（2026-10-26，群 A 重構：F-004／F-005／F-010）。
  // 以前這裡有三份各自計算的數字——頁首數「有 error 的步驟」、自檢卡數「error 條數」、
  // 導航列數「每步一個圓點」——分母不同卻長得像同一件事。現在全部從 `creation` 出來。
  const creation = deriveCreationState(character, rules);
  const { validation, checklist, checklistById, canLock } = creation;
  // 有沒有「只是建議補、不擋完成創角」的步驟（左欄標「可補」）。
  const hasOptionalSteps = checklist.some((s) => s.status === 'todo');

  // 英雄技能的前提（原書 p.232；開局名額見 Playtest Materials 2026-10-01 p.4）：
  // **不能選的原因要在選之前看見**，不是選完才被擋。判定與 `validateCharacter` 共用同一份。
  const ownedClassNames = (character.classes || []).map((c) => c.className);
  const charLevel = getCharacterLevel(character);

  // 開局名額只有一個（Playtest 原文：an additional Heroic Skill）。
  // 「用到名額」＝這個技能已經取得，而且它**不是**靠精通拿的（精通路徑不受名額限制）。
  //
  // 舊版是從 `heroicOptions` 反推（`o.already && o.needsSlot`）。那個陣列已經移除——
  // 逐列判定搬到 `HeroicSkillPickerModal`（表格要顯示「為什麼不能選」），
  // 但名額狀態還要在第 5 步的標題上顯示，所以在這裡獨立算一次。
  const creationSlotUsed = (character.heroicSkills || []).filter((entry) => {
    const def = HEROIC_SKILLS.find((h) => h.name === (entry?.name || entry));
    if (!def) return false;
    const byMastery = checkHeroicSkillRequirement(def, {
      masteredClasses: stats.masteredClasses,
      classes: ownedClassNames,
      level: charLevel
    }).ok;
    if (byMastery) return false;
    return checkHeroicSkillRequirement(def, {
      classes: ownedClassNames,
      level: charLevel,
      atCreation: true
    }).ok;
  }).length;
  const creationSlotFull = Boolean(rules.startingHeroicSkill) && creationSlotUsed >= 1;

  // 英雄技能的出處（使用者要求「必須要標出出處」）。
  // 一律透過 `resolveHeroicSkillEntry` 以 `HEROIC_SKILLS` 權威資料優先於存檔快照。
  const heroicSourceOf = (entry) => {
    const resolved = resolveHeroicSkillEntry(entry, character);
    return HEROIC_SKILL_SOURCE_LABELS[resolved.source] || '';
  };

  // 定稿狀態：創角欄位凍結，只留成長相關的欄位可以動
  const locked = isCharacterLocked(character);
  const frozenTab = locked && LOCKED_CREATION_TABS.includes(activeTab);

  const handleLock = () => {
    onChange(lockCharacter(character));
    setShowDoneGuide(true);
    playStampSound();
    if (showToast) showToast('已完成創角');
  };

  // 還有缺漏時按「完成創角」＝請系統檢查；沒有缺漏才真的定稿。
  const handleLockClick = () => {
    if (canLock) handleLock();
    else setCheckRequested(true);
  };

  const handleUnlock = () => {
    if (typeof window !== 'undefined' && !window.confirm('改回創角中，會重新開放身世、屬性和名字。確定嗎？')) return;
    onChange(unlockCharacter(character));
    setShowDoneGuide(false);
    if (showToast) showToast('已改回創角中');
  };

  /**
   * 所有欄位變更的唯一出口。
   *
   * `field` 可傳字串（單一欄位）或物件（一次改多個欄位）。物件形式是必要的：
   * 結算起始資金要同時寫入 `zenit` 與 `startingFundsRolled`，分兩次呼叫會各自
   * 以同一個過期的 `character` 為基礎，第二次會把第一次的結果蓋掉。
   *
   * `meta` 有值時會留下一筆成長履歷（見 utils/characterLog.js）；
   * `fields: []` 表示「只留標題、不比對欄位」（用於職業／技能這類陣列變更）。
   */
  const updateField = (field, value, meta = null) => {
    const patch = typeof field === 'object' && field !== null ? field : { [field]: value };
    const base = {
      ...character,
      ...patch,
      updatedAt: new Date().toISOString()
    };
    const changedFields = Object.keys(patch);
    onChange(meta ? loggableChange(character, base, { fields: changedFields, ...meta }) : base);
  };

  const updateAttribute = (attr, val) => {
    onChange({
      ...character,
      attributes: {
        ...(character.attributes || {}),
        [attr]: val
      },
      updatedAt: new Date().toISOString()
    });
  };

  const toggleSourcebook = (sbKey) => {
    const cur = character.enabledSourcebooks ?? rules.defaultSourcebooks;
    const exists = cur.includes(sbKey);
    // 超出這一團開放的上限時直接拒絕（GM 自訂開局）
    if (!exists && !rules.allowedSourcebooks.includes(sbKey)) {
      if (showToast) showToast(`此團未開放《${SOURCEBOOKS[sbKey]?.name || sbKey}》`);
      return;
    }
    const updated = exists ? cur.filter(k => k !== sbKey) : [...cur, sbKey];
    updateField('enabledSourcebooks', updated);
  };

  // Filter available classes according to enabled sourcebooks
  //
  // 公測修訂**不是手冊**（2026-10-19 使用者裁定，§BE）：它由開卡規則的
  // 【開放公測修訂內容】單獨控制。所以這裡把 `playtest` 當成「規則算出來的隱含來源」——
  // 開關開著就補進清單（秘儀師【變體】可選），關著就剝掉；
  // **不改寫角色身上既有的 `enabledSourcebooks`**（舊資料不覆寫）。
  const enabledBooks = (() => {
    const base = character.enabledSourcebooks ?? rules.defaultSourcebooks;
    const withoutPlaytest = base.filter((k) => k !== PLAYTEST_SOURCEBOOK_KEY);
    return rules.allowPlaytest
      ? [...withoutPlaytest, PLAYTEST_SOURCEBOOK_KEY]
      : withoutPlaytest;
  })();
  const availableClassNames = [
    ...new Set(
      Object.keys(SOURCEBOOKS)
        .filter(sbKey => enabledBooks.includes(sbKey))
        .flatMap(sbKey => SOURCEBOOKS[sbKey].classes)
        .filter(cName => rulesData.classes[cName])
    )
  ];

  // Class & Skill handlers
  /**
   * 一次確認多個職業（使用者要求：在同一個彈窗裡把各職業的技能點完再一次確定，
   * 不要再「選職業 → 點技能 → 確認 → 再選職業」來回）。
   *
   * `entries` = `[{ className, skills: [{ name, sl }] }]`，只含真的有點到等級的職業。
   */
  const handleSelectClassesFromPicker = (entries = []) => {
    const curClasses = character.classes || [];
    const additions = [];
    (entries || []).forEach(({ className, skills }) => {
      if (!className || !rulesData.classes[className]) return;
      if (curClasses.some((c) => c.className === className)) return;
      const activeSkills = (skills || []).filter((s) => s.sl > 0);
      const totalLevel = activeSkills.reduce((sum, s) => sum + s.sl, 0);
      if (totalLevel < 1) return;
      additions.push({ className, level: totalLevel, skills: activeSkills });
    });
    if (additions.length === 0) return;

    const summary = additions.map((a) => `【${a.className}】${a.level} 級`).join('、');
    updateField('classes', [...curClasses, ...additions], {
      kind: 'skill',
      title: `修習 ${summary}`,
      fields: []
    });
    setNewlyAddedClassName(additions[additions.length - 1].className);
  };

  /** 一次把某幾本手冊設為開放／關閉（上排「全部」鈕用；逐本呼叫會遺失更新） */
  const setEnabledSourcebooks = (keys) => {
    const wanted = (keys || []).filter((k) => rules.allowedSourcebooks.includes(k));
    if (wanted.length === 0) return;
    updateField('enabledSourcebooks', wanted);
  };

  // 既有職業已經吃掉的技能等級——一次確定多個職業時要把總額算進去（見 ClassPickerModal）
  const usedSkillLevels = (character.classes || []).reduce(
    (sum, c) => sum + (c.skills || []).reduce((s, sk) => s + (sk.sl || 0), 0),
    0
  );

  // 免費增益二選一（最大 HP 或 最大 MP）：寫入 classes[].chosenBenefit，引擎據此決定 +5 落在 HP 還是 MP
  //
  // 2026-10-27（F-018）：這行記錄以前寫 `benefit === 'mp'`，但傳進來的 `benefit` 是
  // 大寫 `'MP'`（ClassSkillCard 的按鈕就是 `['HP','MP']`），所以**永遠不相等**——
  // 玩家明明選了 MP，修改記錄卻寫「改為 最大 HP +5」。改成問引擎要標籤，
  // 三處（記錄／列印卡／數值）從此不可能各說各話。
  const handleUpdateClassBenefit = (classIdx, benefit) => {
    const curClasses = JSON.parse(JSON.stringify(character.classes || []));
    if (!curClasses[classIdx]) return;
    curClasses[classIdx].chosenBenefit = benefit;
    const label = describeFreeBenefit(
      rulesData.classes[curClasses[classIdx].className],
      curClasses[classIdx]
    );
    updateField('classes', curClasses, {
      kind: 'skill',
      title: `【${curClasses[classIdx].className}】免費增益改為 ${label}`,
      fields: []
    });
  };

  const handleUpdateClassSkills = (classIdx, updatedSkills) => {
    const curClasses = JSON.parse(JSON.stringify(character.classes || []));
    if (!curClasses[classIdx]) return;
    const beforeSkills = (character.classes || [])[classIdx]?.skills || [];
    curClasses[classIdx].skills = updatedSkills;
    curClasses[classIdx].level = updatedSkills.reduce((sum, s) => sum + s.sl, 0);

    // 同步技能中所選的咒語至 character.spells
    const allKnownSpellNames = new Set();
    curClasses.forEach(cl => {
      (cl.skills || []).forEach(sk => {
        if (['元素魔法', '靈魂魔法', '熵系魔法'].includes(sk.name) && Array.isArray(sk.selectedOptions)) {
          sk.selectedOptions.forEach(spName => allKnownSpellNames.add(spName));
        }
      });
    });

    const currentSpells = character.spells || [];
    // 保留非三大核心學派的法術（如自訂或其它來源）
    const nonCoreSpells = currentSpells.filter(sp => !['元素', '靈魂', '熵系'].includes(sp.school));
    const newClassSpells = Array.from(allKnownSpellNames).map(spName => {
      const found = (rulesData.spells || []).find(s => s.name === spName);
      return found ? { ...found } : { name: spName };
    });

    const className = curClasses[classIdx].className;
    // 逐技能比對 SL，記錄「升級後把點數加在哪一個技能上」
    const skillChanges = updatedSkills
      .map(sk => ({
        field: `skill:${sk.name}`,
        from: beforeSkills.find(b => b.name === sk.name)?.sl ?? 0,
        to: sk.sl
      }))
      .filter(c => c.from !== c.to);

    onChange(loggableChange(character, {
      ...character,
      classes: curClasses,
      spells: [...nonCoreSpells, ...newClassSpells],
      updatedAt: new Date().toISOString()
    }, {
      kind: 'skill',
      title: `調整【${className}】的技能`,
      changes: skillChanges
    }));
  };

  const handleRemoveClass = (classNameToRemove) => {
    const remainingClasses = (character.classes || []).filter(c => c.className !== classNameToRemove);
    const allKnownSpellNames = new Set();
    remainingClasses.forEach(cl => {
      (cl.skills || []).forEach(sk => {
        if (['元素魔法', '靈魂魔法', '熵系魔法'].includes(sk.name) && Array.isArray(sk.selectedOptions)) {
          sk.selectedOptions.forEach(spName => allKnownSpellNames.add(spName));
        }
      });
    });

    const currentSpells = character.spells || [];
    const nonCoreSpells = currentSpells.filter(sp => !['元素', '靈魂', '熵系'].includes(sp.school));
    const newClassSpells = Array.from(allKnownSpellNames).map(spName => {
      const found = (rulesData.spells || []).find(s => s.name === spName);
      return found ? { ...found } : { name: spName };
    });

    onChange(loggableChange(character, {
      ...character,
      classes: remainingClasses,
      spells: [...nonCoreSpells, ...newClassSpells],
      updatedAt: new Date().toISOString()
    }, {
      kind: 'skill',
      title: `移除職業【${classNameToRemove}】`,
      fields: []
    }));
    if (newlyAddedClassName === classNameToRemove) {
      setNewlyAddedClassName(null);
    }
  };

  // 情感羈絆在編輯器裡沒有處理函式：羈絆不屬創角（原書 p.154 的八步驟沒有羈絆；
  // p.57 說明羈絆於休息場景建立），所以這個分頁已移除。
  // 羈絆一律在跑團面板（CharacterPlayHUD 的「情感羈絆」分頁）新增與調整。

  // Apply Starter Preset
  // 官方經典職業搭配只提供官方欄位（屬性／職業技能／裝備／資金／金手指）；
  // 身分、主題、出身、羈絆屬玩家自訂，套用時一律保留現值不動。
  // 技能子選擇（咒語／舞步／音調曲風／天賦／混合形態／魔法種子／徽記）內嵌在
  // `classes[].skills[].selectedOptions`，隨 `classes` 深拷貝一併帶入。
  // 純邏輯抽在 `utils/presetApply.js`，以便測試覆蓋。
  const handleApplyPreset = (preset) => {
    onChange(applyPreset(character, preset));
    setIsPresetsModalOpen(false);
  };

  // 命刻的增刪已移除——創角八步驟（原書 p.154）沒有這一項，命刻是跑團中的 GM 工具。
  // 跑團面板（CharacterPlayHUD）的「個人命刻」分頁仍有完整的增刪與填充。

  // 創角步驟＝原書 p.154 的八個步驟（身世／屬性／職業與技能／裝備／特質與命刻，
  // 其中「名字」併入身世、「HP/MP/IP 等數值」由引擎自動算）。
  // **沒有情感羈絆**：羈絆不屬創角，見 CREATION_STEPS 的說明。
  // 分頁標籤描述的是「玩家在這裡做什麼決定」，不是「角色卡的章節」（見 §V1 的診斷）。
  //
  // 原本這裡是一份手抄的標籤陣列，而 `characterEngine.js` 的 `CREATION_STEPS` 另有一份——
  // 兩份各自被不同的測試釘住，於是**同時都綠**卻互相矛盾：第 5 步在這邊叫「英雄技能與特質」、
  // 在那邊叫「特質與命刻」，導航列於是同一格出現兩個名字（2026-10-20 實測，見
  // `docs/playtest/findings.md` F-003）。改成從 `CREATION_STEPS` 派生後，
  // 名稱只有一個來源，漂移在結構上就不可能發生。
  //
  // 原本每列還帶著一個 `icon` 欄位，但**它從來沒有被讀取**——導航列畫的是編號徽章
  // （見下面的 `{t.id}`），而 `test:ui` 卻用它來數分頁，等於用死資料當護欄。
  // 2026-10-06 移除，護欄改成直接比對標籤序列。
  const TABS = CREATION_STEPS.map((step) => ({ id: step.id, label: step.label }));
  // 上面那個 useState 的夾制用 TAB_COUNT（不能讀 TABS，會踩 TDZ）；test:ui 有一條護欄綁住兩者相等。
  if (TABS.length !== TAB_COUNT) {
    throw new Error(`TABS 有 ${TABS.length} 個分頁，但 TAB_COUNT 是 ${TAB_COUNT}——請一起改`);
  }

  // Attribute sum
  const attrSum = (character.attributes?.dex || 0) + (character.attributes?.ins || 0) + (character.attributes?.mig || 0) + (character.attributes?.wlp || 0);

  // ── 裝備配置：所有顯示數字都以「目前這張卡的屬性骰」即時換算。
  // 換算規則集中在 utils/equipmentRules.js，選裝彈窗與這裡共用同一份實作，
  // 避免「選單上算一套、角色卡上算另一套」。
  const equipDice = diceFromStats(stats);
  const weaponByName = new Map([
    ...rulesData.equipment.weapons.map(w => [w.name, w]),
    // 定制武器（HF p.106）也要進這張表——裝備挑選器、預算試算、載入衝突檢查
    // 全部共用它，所以只要進來一次，底下每一處都會自動認得這把武器。
    ...buildCustomWeaponEntries(character).map(w => [w.name, w])
  ]);
  const armorByName = new Map(rulesData.equipment.armors.map(a => [a.name, a]));
  const shieldByName = new Map(rulesData.equipment.shields.map(s => [s.name, s]));
  const accessoryByName = new Map(rulesData.equipment.accessories.map(a => [a.name, a]));

  // 起始裝備花費（原書 p.164）：只計**基本武器／防具／盾牌**。
  // 飾品是稀有物品，不從起始預算出——以前這裡把飾品算進去，而 equipmentRules 的
  // buildLoadoutIssues 不算，同一張卡在兩處得到不同的「已花費」。現在兩邊共用同一支函式。
  //
  // 魔晶石開啟時，插槽品級與附魔魔石算進**同一筆**預算（科技奇幻手冊 p.133 的價格表、
  // p.140 的採購清單）。職業魔石不算——那是創角免費給的獎勵，不是商店貨。
  const techOn = isTechnosphereEnabled(rules.technospheres);
  const techSpend = techOn ? getTechnosphereEquipmentSpend(character.technospheres) : 0;
  const totalEquipCost = totalStartingEquipCost(character.equipment, {
    weaponMap: weaponByName,
    shieldMap: shieldByName,
    armorMap: armorByName,
    extraSpend: techSpend
  });
  const remainingBudget = rules.startingZenit - totalEquipCost;

  /**
   * 起始資金結算了沒有（P9-b）。
   *
   * 這一條是「編輯器裡的裝備要不要錢」的開關，也是本輪最重要的分界：
   *
   *   - **未結算**：裝備花的是「500z 起始預算」，不是錢包。這是一套**額度**制度，
   *     換掉一把劍只是把額度還回去——收費的話玩家會被收兩次。
   *   - **已結算**：`zenit` 已經是真的錢（`handleRollStartingZenit` 把剩餘預算
   *     ＋ 2d6×10 寫進去了）。這時候換裝備就是買裝備，必須從錢包扣。
   *
   * 改動前兩種情況都走預算制，於是「已定稿的角色回編輯器換一把 500z 的劍」
   * 完全免費——而跑團面板裡同一把劍要 500z。**同一個動作，兩個價錢。**
   */
  const walletSettled = character.startingFundsRolled === true;

  /** 四張裝備卡片的開法：結算前走預算挑選器，結算後走錢包購買面板。 */
  const openSlot = (slotKey) => {
    if (walletSettled) setBuySlot(slotKey);
    else setPickerSlot(slotKey);
  };

  /**
   * 已結算的角色在編輯器裡換裝備（P9-b）。
   *
   * 與跑團面板共用 `applyPurchase`，差別只有兩個：
   *   - 這裡要再過一次 `applyEquipmentChoice`（雙手武器清空副手）——
   *     挑選器本來就會做，所以兩邊都必須做，否則「在編輯器買雙手劍」會留下副手。
   *   - 這裡沒有 toast 系統，`showToast` 可能是 undefined。
   */
  const handleBuyEquip = (item, { owned = false, spec = null } = {}) => {
    if (!buySlot) return;

    if (owned) {
      // 已持有 → 只是換位置。收第二次錢會讓「把盾從副手換到主手」變成付費動作。
      const { equipment: nextEquipment, clearedOffHand } = applyEquipmentChoice(
        character.equipment,
        buySlot,
        item.name,
        weaponByName
      );
      const changes = [{ field: buySlot, from: character.equipment?.[buySlot] || '', to: item.name }];
      if (clearedOffHand) changes.push({ field: 'offHand', from: clearedOffHand, to: '無盾牌' });
      onChange(loggableChange(character, {
        ...character,
        equipment: nextEquipment,
        updatedAt: new Date().toISOString()
      }, {
        kind: 'equipment',
        title: `換上 ${item.name}`,
        note: `裝備到${EQUIPMENT_SLOTS[buySlot].label}`,
        changes
      }));
      setBuySlot(null);
      if (showToast) showToast(`${item.name} 已換到${EQUIPMENT_SLOTS[buySlot].label}（已持有，不另收費）`);
      return;
    }

    const result = applyPurchase(character, item, {
      equip: true,
      slot: buySlot,
      slotLabel: EQUIPMENT_SLOTS[buySlot].label,
      // 現場寫的那把武器還沒進 `customWeapons`，所以不在 `weaponByName` 裡。
      // 不補進去的話「買一把雙手的自訂武器」會漏掉清空副手這一步。
      resolveEquipment: (equipment, slot, name) => {
        const map = spec
          ? new Map([...weaponByName, [spec.name, buildCustomWeaponEntry(spec)]])
          : weaponByName;
        return applyEquipmentChoice(equipment, slot, name, map);
      }
    });

    if (!result.ok) {
      const gate = result.gate || {};
      if (showToast) {
        showToast(gate.shortText ? `資金不足：${gate.shortText}` : '錢包金額尚未記錄，無法結帳', 'warning');
      }
      return;
    }

    // 同一次寫入：扣款 ＋ 換裝 ＋ 把這把武器存進 `customWeapons`。
    // 分兩次的話第二次讀到的是舊角色（§D.24），而且只留交易不存規格的話，
    // 玩家換下來之後就再也裝不回去了。
    onChange(spec ? attachCustomWeapon(result.character, spec) : result.character);
    setBuySlot(null);
    if (showToast) {
      showToast(
        result.cleared
          ? `購入【${item.name}】-${item.cost}z，副手「${result.cleared}」已卸下（雙手武器）`
          : `購入【${item.name}】-${item.cost}z`
      );
    }
  };

  /**
   * 結算起始資金（原書 p.165：起始資金 ＝ 剩餘裝備預算 ＋ 2d6 × 10）。
   *
   * P11 改寫：原本只寫**一筆**履歷（「擲起始資金 2d6 × 10」，差額 500 → 390），
   * 於是明細上那一列是 **-110z**——那個數字既不是「買了什麼」，也不是「擲到多少」。
   * 使用者的原話：「我完全看不到我初始買了什麼，我2d6又得到了多少。」
   *
   * 現在寫成一串有先後關係的事件（預算 → 每一件裝備 → 擲骰），
   * 每一筆的 `from` 都是前一筆的 `to`，所以明細可以逐列對帳。
   * 仍然是**一次寫入**：`appendLog` 吃陣列，`onChange` 只呼叫一次。
   */
  const handleRollStartingZenit = () => {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const rollSum = (d1 + d2) * 10;
    const { items, extraSpend, totalSpend } = resolveStartingEquipment(character);
    const { entries, finalZenit } = buildStartingFundsEntries({
      budget: rules.startingZenit,
      items,
      extraSpend,
      totalSpend,
      rollSum,
      dice: [d1, d2]
    });
    // `startingFundsRolled` 是「起始資金尚未結算」那條提醒的開關；
    // 欄位與履歷在同一個物件裡寫完，不會有「錢改了、記錄沒寫」的中間狀態。
    onChange(appendLog({
      ...character,
      zenit: finalZenit,
      startingFundsRolled: true,
      updatedAt: new Date().toISOString()
    }, entries));
    // 結算那一刻就把「買了什麼、擲到多少」印出來。
    // 只印「已結算為 120z」的話，玩家看到的就是一個沒有來源的數字——
    // 那正是使用者抱怨的事（「我完全看不到我初始買了什麼」）。
    alert(
      `[2d6 擲骰] [${d1}] + [${d2}] = ${d1 + d2}（× 10 = ${rollSum}z）\n\n`
      + `${describeStartingFundsSettlement(entries)}\n\n`
      + `起始儲蓄 ${finalZenit}z。以上每一筆都寫進「金錢明細」了。`
    );
  };

  /**
   * 換金手指（F-025，2026-10-27）。
   *
   * 為什麼不能只寫 `quirk` 與 `quirkChoice` 兩個欄位：
   * 【富家子弟】原書寫「你的初始資金將增加 1000z」。金手指在**第 5 步**選，
   * 而起始資金在**第 1 步**就結算了——所以「結算時把加成算進去」這條路永遠加不到。
   * 只能改成「換過去的當下補、換回來的時候退」。
   *
   * `character.quirkZenitBonus` 是這件事的帳本：記住「已經補過多少」。
   * 有它才不會出現兩種錯：
   * - 來回換金手指時**重複加**（1000 → 2000 → 3000）；
   * - 從富家子弟換走時**沒退**（角色白拿 1000z）。
   *
   * 實際算式在引擎的 `buildQuirkPatch` 裡（純函式，測試測得到）；
   * 這裡只負責把它交給 `updateField`，一次寫完四個欄位，
   * 避免「寫了 zenit 卻沒寫帳本」的中間狀態。
   */
  const applyQuirkChoice = (nextName, choiceId) => {
    updateField(buildQuirkPatch(character, nextName, choiceId));
  };

  const mainHandName = character.equipment?.mainHand || '';
  const mainShield = shieldByName.get(mainHandName) || null;
  // 空手＝原書 p.130 的徒手打擊：空格的手部欄位自動視為裝備它
  const mainWeapon = mainShield
    ? null
    : (weaponByName.get(mainHandName) || (mainHandName ? null : weaponByName.get('徒手打擊')));

  const offHandName = character.equipment?.offHand || '';
  const offShield = shieldByName.get(offHandName) || null;
  const offWeapon = offShield ? null : (weaponByName.get(offHandName) || null);
  const offWeaponEval = offWeapon ? evaluateWeapon(offWeapon, equipDice) : null;
  const offShieldOutcome = computeShieldOutcome(offShield);

  // 守護者【雙重盾牌】：兩手皆盾時合併視為格鬥類別雙手近戰武器「雙盾」，
  // 攻擊改用該技能的命中與傷害公式——盾牌本身沒有攻擊資料。
  // 魔晶石制下【雙重盾牌】失效（科技奇幻手冊 p.133）——`dualShield.learned` 為假，
  // 主手就不能拿盾牌，攻擊也不會切成「雙盾」的公式。
  const dualShield = getDualShieldState(character, {
    mainIsShield: Boolean(mainShield),
    offIsShield: Boolean(offShield),
    technosphereMode: rules.technospheres
  });
  const mainAttack = dualShield.active ? dualShield.weapon : mainWeapon;
  const mainWeaponEval = mainAttack ? evaluateWeapon(mainAttack, equipDice) : null;

  const armorName = character.equipment?.armor || '無裝甲 / 冒險服';
  const armor = armorByName.get(armorName) || null;
  // 先攻變體（公測 p.34）：防具側寫與先攻減值都跟著變，挑裝備時的試算必須同一個判定。
  const initiativeVariant = isInitiativeVariant(character);
  const armorOutcome = computeArmorOutcome(armor, equipDice, { initiativeVariant });

  const accessoryName = character.equipment?.accessory || '';
  const accessory = accessoryByName.get(accessoryName) || null;

  const mainProficiency = mainShield
    ? checkEquippable(mainShield, 'mainHand', stats.profs, { isShield: true })
    : checkEquippable(mainWeapon, 'mainHand', stats.profs);
  const offProficiency = offShield
    ? checkEquippable(offShield, 'offHand', stats.profs, { isShield: true })
    : checkEquippable(offWeapon, 'offHand', stats.profs);
  const armorProficiency = checkEquippable(armor, 'armor', stats.profs);

  const offHandOccupied = Boolean(offHandName) && offHandName !== '無盾牌';
  // 雙手武器佔滿兩個手部欄位（Core p.131）：副手格會被主手吃掉
  const mainTakesBothHands = isTwoHanded(mainWeapon);
  const twoHandedConflict = mainTakesBothHands && offHandOccupied;

  const loadoutIssues = buildLoadoutIssues({
    character,
    stats,
    weaponMap: weaponByName,
    armorMap: armorByName,
    shieldMap: shieldByName,
    accessoryMap: accessoryByName,
    extraSpend: techSpend
  });

  // 更換某個欄位時，該欄位原本的花費會被釋出，所以可動用預算要把它的成本加回去
  const slotCost = {
    mainHand: (mainWeapon || mainShield)?.cost || 0,
    offHand: (offShield || offWeapon)?.cost || 0,
    armor: armor?.cost || 0,
    accessory: 0
  };
  const pickerBudget = Math.max(0, rules.startingZenit - (totalEquipCost - (slotCost[pickerSlot] || 0)));

  const mainHandMetrics = mainWeaponEval
    ? [
        { label: '命中檢定', value: mainWeaponEval.accuracyLabel },
        { label: '傷害', value: mainWeaponEval.damageFormula },
        { label: '價格', value: `${mainAttack.cost}z` }
      ]
    : [];
  const mainHandNote = dualShield.active
    ? `兩手皆盾，合併視為格鬥類別雙手近戰武器；傷害 ${dualShield.weapon.damage}${dualShield.defenseMasterySL > 0 ? `，額外 +${dualShield.defenseMasterySL}（防守掌握 SL）` : ''}`
    : (mainWeaponEval
        ? `${mainAttack.category} · ${mainAttack.hands === 2 ? '雙手' : '單手'}${mainAttack.range}${mainAttack.note ? ` · ${mainAttack.note}` : ''}`
        : (mainShield ? '單獨一面盾牌不能攻擊；需與副手盾牌合併為「雙盾」' : null));
  const mainHandBadges = [];
  if (dualShield.active) {
    mainHandBadges.push({ label: '雙盾', variant: theme.badgeVariant });
  } else if (mainWeapon?.category) {
    mainHandBadges.push({ label: mainWeapon.category, variant: theme.badgeVariant });
  }
  if (mainTakesBothHands) mainHandBadges.push({ label: '雙手', variant: 'zinc' });
  if (mainWeapon?.martial || mainShield?.martial) mainHandBadges.push({ label: '職業', variant: 'marker' });

  const offHandMetrics = offShield
    ? [
        { label: '物防', value: `+${offShieldOutcome.defBonus}` },
        { label: '魔防', value: `+${offShieldOutcome.mdefBonus}` },
        { label: '先攻', value: offShieldOutcome.initMod === 0 ? '±0' : String(offShieldOutcome.initMod) }
      ]
    : (offWeaponEval
        ? [
            { label: '命中檢定', value: offWeaponEval.accuracyLabel },
            { label: '傷害', value: offWeaponEval.damageFormula },
            { label: '價格', value: `${offWeapon.cost}z` }
          ]
        : []);

  const armorMetrics = [
    { label: '物防', value: String(armorOutcome.def) },
    { label: '魔防', value: String(armorOutcome.mdef) },
    { label: '先攻', value: initiativeVariant ? '不計' : (armorOutcome.initMod === 0 ? '±0' : String(armorOutcome.initMod)) }
  ];

  const mainHandWarning = twoHandedConflict
    ? '雙手武器佔滿兩個手部欄位，副手必須空出'
    : (mainShield && !dualShield.learned
        ? '盾牌裝備於主手需要守護者【雙重盾牌】'
        : (mainProficiency.ok ? null : mainProficiency.reason));
  const offHandWarning = offHandOccupied && !offProficiency.ok ? offProficiency.reason : null;
  const armorWarningText = armorProficiency.ok ? null : armorProficiency.reason;

  const mainHandLabel = mainShield?.name || mainWeapon?.name || (mainHandName || '未設定');
  const offHandLabel = offShield?.name || offWeapon?.name || (offHandName || '無盾牌');
  const armorLabel = armor?.name || armorName;
  const accessoryLabel = accessory?.name || (accessoryName || '不佩戴飾品');

  // 裝備圖示一律取自使用者的裝備設計器對照表（見 equipmentRules.js 的 EQUIPMENT_ICONS）
  // 定制武器沒有自己的圖示（名字是玩家取的）→ 退回**該類別**的圖示，
  // 一把定制的弓就該長得像弓，而不是每個人都一把劍。
  const customMainIcon = mainWeapon?.isCustomWeapon ? (CATEGORY_ICON[mainWeapon.category] || 'cat_sword') : null;
  const mainHandIcon = customMainIcon || getEquipmentIcon(
    dualShield.active ? '雙盾' : (mainShield?.name || mainWeapon?.name || ''),
    'slot_mainhand'
  );
  const offHandIcon = offShield
    ? getEquipmentIcon(offShield.name, 'slot_offhand')
    : (offWeapon ? getEquipmentIcon(offWeapon.name, 'slot_offhand') : 'slot_offhand');
  const armorIcon = getEquipmentIcon(armor?.name || '', 'slot_armor');

  const mainHandMissing = Boolean(mainHandName) && !mainWeapon && !mainShield;
  const offHandMissing = Boolean(offHandName) && !offShield && !offWeapon;
  const armorMissing = Boolean(character.equipment?.armor) && !armor;
  const accessoryMissing = Boolean(accessoryName) && !accessory;

  return (
    <div className="space-y-4">
      {/* 桌面與手機自適應架構：仿 NPC 工坊的左側導航清單 */}
      <div className="flex flex-col md:flex-row gap-5 items-start">
        
        {/* ==================== 桌面端左側邊欄 (Left Sidebar - md+ 顯示) ==================== */}
        <div className="hidden md:flex w-60 shrink-0 flex-col gap-3 sticky top-4">
          {/* 角色卡身分小卡 */}
          <div
            className="relative rounded p-3.5 border shadow-e1 transition-colors overflow-hidden"
            style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
          >
            <div data-testid="editor-identity-theme-bar" className="h-1.5 -mx-3.5 -mt-3.5 mb-3 transition-colors" style={{ backgroundColor: theme.accent }} />
            <div className="flex items-center gap-3">
              <div
                onClick={() => setActiveTab(1)}
                className="w-11 h-11 rounded border overflow-hidden shrink-0 flex items-center justify-center font-serif shadow-inner cursor-pointer group relative transition-colors"
                style={{ borderColor: theme.border, backgroundColor: theme.accentLight }}
                title="點擊前往基礎身世設定更換或調整頭像"
              >
                {character.avatar && (character.avatar.startsWith('http') || character.avatar.startsWith('data:')) ? (
                  <img src={character.avatar} alt={character.name} className="w-full h-full object-cover" />
                ) : (
                  <GameIcon
                    name={character.avatar || character.classes?.[0]?.className || 'sword'}
                    size={26}
                    style={{ color: theme.accent }}
                  />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-t12 font-bold">
                  更換
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5 mb-0.5">
                  <h3 className="font-serif font-black text-sm truncate" style={{ color: theme.textDark }}>
                    {character.name || '新冒險者'}
                  </h3>
                  <JRPGBadge variant={theme.badgeVariant} size="xs">
                    Lv {getCharacterLevel(character)}
                  </JRPGBadge>
                </div>
                <p className="text-t12 truncate" style={{ color: theme.textMuted }}>
                  {character.identity || '未設定身份'}
                </p>
              </div>
            </div>
            {/* 2026-12-09：完成創角的印章（使用者確認用字）。剛按下那一刻才「蓋下去」（showDoneGuide 只在
                這次按下後為真）；之後重開這張卡，印章直接在那裡。改回創角中就消失。 */}
            {locked && (
              <InkStamp
                testId="editor-locked-stamp"
                text="創角完成"
                size="sm"
                rotate={-10}
                animate={showDoneGuide}
                className="absolute bottom-1.5 right-2"
              />
            )}
          </div>

          {/* 定稿狀態卡：「還在創角」與「已經在跑」的分界 */}
          <div
            className="rounded border shadow-e1 p-3 flex flex-col gap-2 transition-colors"
            style={{
              backgroundColor: theme.cardBg,
              borderColor: locked ? theme.accent : theme.border
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <GameIcon name="GiPadlock" size={13} style={{ color: locked ? theme.accent : theme.textMuted }} />
                <span className="text-t11 font-black" style={{ color: theme.textDark }}>
                  {locked ? '已完成創角' : '創角中'}
                </span>
              </div>
              {locked && character.lockedAt && (
                <span className="text-t10 font-mono shrink-0" style={{ color: theme.textMuted }}>
                  {formatLogTime(character.lockedAt)}
                </span>
              )}
            </div>

            <p className="text-t12 leading-relaxed" style={{ color: theme.textMuted }}>
              {locked
                ? '身世、屬性和名字已鎖住；技能和裝備還能改。'
                : canLock
                  // 2026-12-09：必填都好、但還有「可補」的步驟時，不能說「都填好了」——左欄明明還標著。
                  ? (hasOptionalSteps
                    ? '必填的都好了，可以按「完成創角」。標「可補」的之後再填也行。'
                    : `${TABS.length} 個步驟都填好了，可以按「完成創角」。`)
                  // F-010：這裡以前只數「有 error 的步驟數」，跟左側自檢卡的「error 條數」
                  // 和導航列的圓點數都不一樣。現在兩個數字都講清楚自己在數什麼：
                  // 「必須修正」＝擋定稿的，「提醒」＝不擋但建議補的。
                  : checkRequested
                    ? `還差 ${creation.blockerCount} 個地方才能完成，點下面的步驟去補。`
                    : '照左邊的步驟往下填。填完按「完成創角」，會幫你檢查有沒有漏。'}
            </p>

            <button
              type="button"
              data-testid="lock-character"
              onClick={locked ? handleUnlock : handleLockClick}
              className={`w-full text-t11 font-bold px-2.5 py-2 rounded border transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                locked ? 'hover:bg-[#f9f5eb]' : ''
              }`}
              style={{
                backgroundColor: locked ? theme.cardBg : (canLock ? '#a63d40' : theme.subpanelBg),
                borderColor: locked ? theme.border : (canLock ? '#8c3235' : theme.border),
                color: locked ? theme.textDark : (canLock ? '#fffdf9' : theme.textDark)
              }}
              // F-005：灰掉的時候要說「現在為什麼不能按」，不是「按下去會怎樣」。
              // `creation.lockHint` 會列出實際缺口（例如「尚缺：尚未選擇任何職業、起始資金尚未結算」）。
              title={locked ? '改回創角中，會重新開放身世、屬性和名字' : creation.lockHint}
            >
              <GiPadlock className="w-3.5 h-3.5" />
              {locked ? '改回創角中' : '完成創角'}
            </button>

            {locked && showDoneGuide && (
              <CreationDoneGuide
                theme={theme}
                onEnterPlayMode={onEnterPlayMode}
                onOpenPreview={() => setIsCardPreviewModalOpen(true)}
              />
            )}
          </div>

          {/* 創角流程縱向清單（步驟數＝TABS，不含情感羈絆） */}
          <div
            className="rounded border shadow-e1 p-2 flex flex-col gap-1 transition-colors"
            style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
          >
            <div className="px-2 py-1 flex items-center justify-between gap-2">
              <span className="text-t10 font-mono font-bold text-[#6b5a4b] uppercase tracking-wider">
                創角流程
              </span>
              {/* F-010 的另一半：新手問「5 個點但只有 2 項，那 3 個點是不用管的嗎？」
                  ——答案是「要管，但不擋定稿」。與其讓他猜，不如把圖例寫出來。
                  顏色也一併分開：原本兩種點都是深紅（#8c2d36／#a63d40），根本看不出差別。 */}
              {checkRequested && (
              <span
                className="text-t10 text-[#6b5a4b] flex items-center gap-1.5 shrink-0"
                data-testid="checklist-legend"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#8c2d36]" aria-hidden="true" />
                <span data-testid="legend-blocking">必須修正</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#9c4d16] ml-1" aria-hidden="true" />
                <span data-testid="legend-reminder">提醒</span>
              </span>
              )}
            </div>

            {TABS.map(t => {
              const step = checklistById.get(t.id) || { status: 'todo', message: '', issueCount: 0 };
              const isTabActive = activeTab === t.id;
              const isFrozen = locked && LOCKED_CREATION_TABS.includes(t.id);
              // 還沒按過「完成創角」：未完成的步驟只說要填什麼，不亮紅橘點。
              // 第 5 步在三個開放項目全關時永遠算「已完成」，所以完成態也要說「可以跳過」。
              const stepFiveHasContent = !!(rules.allowQuirk || rules.zeroPowers || campAccess.enabled);
              const guide = (step.status !== 'done' && !checkRequested) || (t.id === 5 && step.status === 'done')
                ? creationStepGuide(t.id, rules, { stepFiveHasContent })
                : null;
              const quiet = step.status !== 'done' && !checkRequested;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  // 圓點只有 8px，塞不進「幾項」；所以把數字放進 title，
                  // 而且**每一步都說自己的數字**——這樣「5 個點」與「N 項」就不再是兩個世界的東西。
                  title={
                    quiet
                      ? (step.status === 'todo' ? `第 ${t.id} 步：可補（不影響完成創角）` : `第 ${t.id} 步：待填`)
                      : step.status === 'error'
                      ? `第 ${t.id} 步：${step.errorCount} 項必須修正${
                        step.issueCount > step.errorCount ? `、${step.issueCount - step.errorCount} 項提醒` : ''
                      }`
                      : step.status === 'todo'
                        ? `第 ${t.id} 步：${step.issueCount} 項提醒（不影響完成創角）`
                        : `第 ${t.id} 步：已完成`
                  }
                  className={`w-full text-left px-2.5 py-2 rounded text-xs font-bold transition-all flex items-center justify-between group cursor-pointer ${
                    isTabActive
                      ? 'text-white shadow-sm'
                      : 'hover:bg-[#fbf7ee] text-[#3c2415]'
                  }`}
                  style={isTabActive ? { backgroundColor: theme.accent, color: '#fffdf9' } : {}}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-t11 font-mono font-black shrink-0 transition-colors ${
                        isTabActive
                          ? 'bg-white/20 text-white'
                          : 'bg-[#f4ebd9] text-[#6b5a4b] group-hover:bg-[#e8dcc4]'
                      }`}
                    >
                      {t.id}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold leading-tight flex items-center gap-1">
                        {t.label}
                        {isFrozen && <GameIcon name="GiPadlock" size={10} className="shrink-0" />}
                      </div>
                      {/* 這一行以前是標籤的重複；改成「這一格還缺什麼」，導航列就變成進度表 */}
                      <div className={`text-t10 leading-tight mt-0.5 truncate ${
                        isTabActive ? 'text-white/80' : 'text-[#6b5a4b]'
                      }`}>
                        {guide || step.message}
                      </div>
                    </div>
                  </div>

                  {/* 狀態：完成打勾、必須修正紅點、提醒琥珀點。
                      顏色必須真的不一樣——原本兩個點都是深紅（#8c2d36／#a63d40），
                      畫面上分不出來，於是「哪個點擋定稿」變成要猜的事。 */}
                  {/* 2026-12-09：還沒按「完成創角」時，「待填」只給會擋完成的步驟；只是建議補的標「可補」。 */}
                  {quiet && step.status === 'todo' ? (
                    <span className={`text-t10 shrink-0 ${isTabActive ? 'text-white/80' : 'text-[#6b5a4b]'}`} data-testid={`step-optional-${t.id}`}>可補</span>
                  ) : quiet ? (
                    <span className={`text-t10 shrink-0 ${isTabActive ? 'text-white/80' : 'text-[#6b5a4b]'}`} data-testid={`step-pending-${t.id}`}>待填</span>
                  ) : step.status === 'error' ? (
                    <span className="w-2 h-2 rounded-full bg-[#8c2d36] ring-2 ring-[#8c2d36]/30 shrink-0" aria-hidden="true" />
                  ) : step.status === 'todo' ? (
                    <span className="w-2 h-2 rounded-full bg-[#9c4d16] shrink-0" aria-hidden="true" />
                  ) : (
                    <GiCheckMark className={`w-3.5 h-3.5 shrink-0 ${isTabActive ? 'text-white' : 'text-[#6b5a4b]'}`} />
                  )}
                </button>
              );
            })}
          </div>

          {/* 檢查結果：按過「完成創角」才出現 */}
          {checkRequested && (
          <button
            type="button"
            onClick={() => setIsValidationModalOpen(true)}
            className={`w-full text-left p-3 rounded border transition-all shadow-e1 flex flex-col gap-1.5 cursor-pointer ${
              creation.blockerCount > 0
                ? 'bg-[#f9f5eb] border-[#8c2d36]/50 hover:border-[#8c2d36]'
                : creation.suggestionCount > 0
                  ? 'bg-[#f9f5eb] border-[#d6c7ab] hover:border-[#7c6a58]'
                  : 'bg-[#f9f5eb] border-[#d6c7ab] hover:border-[#3c2415]'
            }`}
            title="點擊查看完整官方創角規則驗證報告"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-xs">
                {creation.blockerCount > 0 ? (
                  <GiHazardSign className="w-4 h-4 text-[#8c2d36] shrink-0" />
                ) : creation.suggestionCount > 0 ? (
                  <Info className="w-4 h-4 text-[#6b5a4b] shrink-0" />
                ) : (
                  <GiCheckMark className="w-4 h-4 text-[#3c2415] shrink-0" />
                )}
                <span className={creation.blockerCount > 0 ? 'text-[#8c2d36]' : 'text-[#2c221e]'}>
                  檢查結果
                </span>
              </div>
              <span
                className={`text-t10 font-mono font-bold px-1.5 py-0.5 rounded ${
                  creation.blockerCount > 0
                    ? 'bg-[#e8dcc4] text-[#8c2d36]'
                    : creation.suggestionCount > 0
                      ? 'bg-[#e8dcc4] text-[#3c2415]'
                      : 'bg-[#e8dcc4] text-[#2c221e]'
                }`}
                data-testid="validation-badge"
              >
                {/* 與頁首**同一個來源**（`creation`）。以前這裡數「error 條數」、
                    頁首數「有 error 的步驟數」，於是同一張卡會出現 2 和 3 兩個數字。 */}
                {creation.blockerCount > 0
                  ? `${creation.blockerCount} 項必須修正`
                  : creation.suggestionCount > 0
                    ? `${creation.suggestionCount} 項提醒`
                    : '全部完成'}
              </span>
            </div>
            <p className={`text-t11 leading-tight ${
              creation.blockerCount > 0
                ? 'text-[#8c2d36]'
                : creation.suggestionCount > 0
                  ? 'text-[#6b5a4b]'
                  : 'text-[#3c2415]'
            }`}>
              {creation.blockerCount > 0
                ? `${creation.suggestionCount > 0 ? `另有 ${creation.suggestionCount} 項提醒 · ` : ''}點擊查看詳情`
                : creation.suggestionCount > 0
                  ? '可以完成，還有幾項建議'
                  : '都填好了'}
            </p>
          </button>
          )}

          {/* 快捷操作區 (預覽、跑團) */}
          <div
            className="rounded border shadow-e1 p-2.5 flex flex-col gap-2 transition-colors"
            style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
          >

            {/* 右側古典雙線即時預覽抽屜開關（預設收合，需要邊填邊看時一鍵展開） */}
            <button
              type="button"
              data-testid="toggle-pc-preview-drawer"
              onClick={() => setIsPreviewDrawerOpen(prev => !prev)}
              className="w-full text-left px-3 py-2 rounded border transition-all shadow-e1 hover:opacity-90 cursor-pointer"
              style={{
                borderColor: isPreviewDrawerOpen ? theme.accent : theme.border,
                color: isPreviewDrawerOpen ? '#fffdf9' : theme.textDark,
                backgroundColor: isPreviewDrawerOpen ? theme.accent : theme.cardBg
              }}
              title="在右側展開預覽，邊填邊看；預覽上方可以列印"
            >
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>{isPreviewDrawerOpen ? '收起預覽' : '預覽與列印'}</span>
              </span>
              <span className="block text-t10 leading-tight mt-0.5 font-normal" style={{ color: isPreviewDrawerOpen ? '#fffdf9' : theme.textMuted }}>
                邊填邊看，也能列印
              </span>
            </button>

            {/* 開始跑團：完成創角後才出現（2026-12-08 GM 裁定）。還沒完成時第 6 步底部仍有「先看看跑團畫面」。 */}
            {onEnterPlayMode && locked && (
              <JRPGButton
                variant="primary"
                size="sm"
                icon={Play}
                onClick={onEnterPlayMode}
                className="w-full justify-center"
              >
                <span className="flex flex-col items-center leading-tight">
                  <span>開始跑團</span>
                  {/* 9px→12px 之後這行會折成兩行，而預設斷行把「咒語」切成「咒／語」。
                      `text-balance` 讓兩行長度接近，斷點落在頓號附近而不是詞中間。 */}
                  <span className="text-t12 font-normal opacity-90 text-balance">HP／MP／狀態、攻擊與咒語、命刻</span>
                </span>
              </JRPGButton>
            )}
          </div>
        </div>

        {/* ==================== 手機端頂部步驟條 (Mobile Header - md 以下顯示) ==================== */}
        <div
          className="md:hidden w-full flex flex-col gap-2 rounded p-3 border shadow-e1 transition-colors"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-serif font-black text-xs truncate" style={{ color: theme.textDark }}>
                {character.name || '新冒險者'}
              </span>
              <JRPGBadge variant={theme.badgeVariant} size="xs">
                Lv {getCharacterLevel(character)}
              </JRPGBadge>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {checkRequested && (
              <button
                type="button"
                onClick={() => setIsValidationModalOpen(true)}
                className={`px-2 py-1 rounded border text-t11 font-bold flex items-center gap-1 shadow-e1 cursor-pointer ${
                  creation.blockerCount > 0
                    ? 'bg-[#f9f5eb] text-[#8c2d36] border-[#8c2d36]/50'
                    : 'bg-[#f9f5eb] text-[#3c2415] border-[#d6c7ab]'
                }`}
                title="檢查結果"
              >
                {creation.blockerCount > 0 ? (
                  <GiHazardSign className="w-3 h-3 text-[#8c2d36]" />
                ) : creation.suggestionCount > 0 ? (
                  <Info className="w-3 h-3 text-[#6b5a4b]" />
                ) : (
                  <GiCheckMark className="w-3 h-3 text-[#3c2415]" />
                )}
                {/* 第三處計數（同一排的快捷鈕）。以前它也有自己的一套 `filter`，
                    三個地方各算各的，正是 F-010「三個數字互相打架」的成因之一。 */}
                <span data-testid="validation-badge-compact">
                  {creation.blockerCount > 0
                    ? `${creation.blockerCount} 必須修正`
                    : creation.suggestionCount > 0
                      ? `${creation.suggestionCount} 提醒`
                      : '全部完成'}
                </span>
              </button>
              )}
              <button
                type="button"
                onClick={() => setIsCardPreviewModalOpen(true)}
                className="px-2 py-1 rounded border text-t11 font-bold shadow-e1 cursor-pointer"
                style={{ borderColor: theme.border, color: theme.textDark, backgroundColor: theme.cardBg }}
              >
                預覽與列印
              </button>
              {onEnterPlayMode && locked && (
                <button
                  type="button"
                  onClick={onEnterPlayMode}
                  className="px-2 py-1 rounded text-white text-t11 font-bold cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  開始跑團
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1 border-t" style={{ borderColor: theme.border }}>
            <span className="text-t11 font-bold text-[#6b5a4b] shrink-0">步驟 {activeTab}/{TABS.length}:</span>
            <select
              value={activeTab}
              onChange={e => setActiveTab(Number(e.target.value))}
              className="flex-1 text-xs font-bold border rounded px-2.5 py-1 outline-none"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textDark }}
            >
              {TABS.map(t => {
                const step = checklistById.get(t.id);
                // 與桌面步驟清單同一條規則：按過「完成創角」前，未完成的步驟不標 △／✕。
                const mark = step?.status === 'done' ? '✓' : !checkRequested ? '' : step?.status === 'todo' ? '△' : '✕';
                return (
                  <option key={t.id} value={t.id}>{t.id}. {mark ? `${mark} ` : ''}{t.label}</option>
                );
              })}
            </select>
          </div>

          {/* 2026-12-09 修「手機上按不到完成創角」：定稿卡只在桌面左欄（md 以上）出現，
              手機上完全沒有「完成創角／改回創角中」，於是手機玩家永遠完成不了創角、也看不到「開始跑團」。
              這裡給手機一列同樣的狀態＋按鈕＋印章，用字與行為都與桌面那顆相同（同一個 onClick）。 */}
          <div className="flex items-center gap-2 pt-2 border-t" style={{ borderColor: theme.border }}>
            <GameIcon name="GiPadlock" size={13} style={{ color: locked ? theme.accent : theme.textMuted }} />
            <span className="text-t12 font-black shrink-0" style={{ color: theme.textDark }}>
              {locked ? '已完成創角' : '創角中'}
            </span>
            {locked && (
              <InkStamp
                testId="editor-locked-stamp-mobile"
                text="創角完成"
                size="sm"
                rotate={-10}
                animate={showDoneGuide}
              />
            )}
            <button
              type="button"
              data-testid="lock-character-mobile"
              onClick={locked ? handleUnlock : handleLockClick}
              className="ml-auto shrink-0 text-t12 font-bold px-3 py-1.5 rounded border flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: locked ? theme.cardBg : (canLock ? '#a63d40' : theme.subpanelBg),
                borderColor: locked ? theme.border : (canLock ? '#8c3235' : theme.border),
                color: locked ? theme.textDark : (canLock ? '#fffdf9' : theme.textDark)
              }}
              title={locked ? '改回創角中，會重新開放身世、屬性和名字' : creation.lockHint}
            >
              <GiPadlock className="w-3.5 h-3.5" />
              {locked ? '改回創角中' : '完成創角'}
            </button>
          </div>
          {locked && showDoneGuide && (
            <CreationDoneGuide
              theme={theme}
              onEnterPlayMode={onEnterPlayMode}
              onOpenPreview={() => setIsCardPreviewModalOpen(true)}
            />
          )}
        </div>

        {/* ==================== 主編輯區域 (Right Main Canvas) ==================== */}
        <div
          className="flex-1 w-full min-w-0 rounded border p-4 sm:p-7 shadow-e1 space-y-6 transition-colors"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textDark }}
        >
          <ErrorBoundary inline label={TABS.find(t => t.id === activeTab)?.label || '編輯步驟'}>
          {/* 此團開卡規則：放在 fieldset 外面，定稿後仍可調整——它是 GM 的需求，
              不是玩家的創角決定（改動只影響這一張卡，不會追溯其他角色）。 */}
          <CreationRulesPanel
            rules={rules}
            diff={character.creationRules || {}}
            onChange={(next) => updateField(syncCreationRulesPatch(character, next), null, { kind: 'note', title: '調整開卡規則' })}
            theme={theme}
          />

          {/* 定稿後凍結創角分頁：`fieldset[disabled]` 會連同內部所有表單控件一起停用，
              所以不必逐個 input 加 disabled（也才不會漏掉任何一個） */}
          <fieldset
            disabled={frozenTab}
            className="border-0 p-0 m-0 min-w-0 disabled:opacity-60"
          >

          {/* ==================== TAB 1: 基礎身世 ==================== */}
          {activeTab === 1 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <h4 className="font-serif font-black text-lg flex items-center gap-2" style={{ color: theme.textDark }}>
                  <span style={{ color: theme.accent }}>1.</span> {TABS.find((t) => t.id === 1).label}
                </h4>
                {(character.classes && character.classes.length > 0) && (
                  <button
                    type="button"
                    data-testid="open-presets-compact-step1"
                    onClick={() => setIsPresetsModalOpen(true)}
                    className="text-t12 font-bold px-3 py-1.5 rounded border transition-colors flex items-center gap-1.5 cursor-pointer hover:bg-[#f4ebd9] whitespace-nowrap"
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.border,
                      color: theme.textDark
                    }}
                  >
                    <GiSparkles className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} />
                    <span>套用官方預設構築</span>
                  </button>
                )}
              </div>

              {/* 2026-12-29：還沒選職業時把「官方預設構築」拉到標題正下方當明確起點，避免縮在角落沒人看到 */}
              {(!character.classes || character.classes.length === 0) && !locked && (
                <div
                  data-testid="presets-callout-step1"
                  className="rounded border-2 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{ backgroundColor: theme.accentLight, borderColor: theme.accent }}
                >
                  <div className="min-w-0">
                    <p className="text-t14 font-bold flex items-center gap-1.5" style={{ color: theme.textDark }}>
                      <GiSparkles className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
                      <span>不想從零選？</span>
                    </p>
                    <p className="text-t12 mt-0.5" style={{ color: theme.textMuted }}>
                      職業、技能、屬性、裝備一次填好
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="open-presets-callout"
                    onClick={() => setIsPresetsModalOpen(true)}
                    className="shrink-0 px-4 py-2 rounded bg-[#a63d40] hover:bg-[#8c3235] text-[#fffdf9] text-t12 font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <GiSparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>套用官方預設構築</span>
                  </button>
                </div>
              )}

              {/* 角色肖像與頭像上傳 (參照 NPC 工坊規格) */}
              <CharacterAvatarUploader
                character={character}
                onChange={onChange}
                theme={theme}
                onToast={showToast}
              />

              {/* 姓名不在這裡——原書第 8 步把它放在最後，見分頁 6「命名與背景」 */}

              {/* 角色等級：由開卡規則決定（GM 在「此團開卡規則」設定起始等級）。
                  ※ **刻意做成唯讀**——升級走跑團面板的「經驗升級」（消耗 10 EXP，
                  見 CharacterPlayHUD）。以前這裡是可輸入的數字框，玩家會誤以為可以自己調，
                  而實際上那是 GM 在規則面板調的東西。 */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold" style={{ color: theme.textDark }}>
                    起始等級
                  </label>
                </div>
                <div
                  className="w-full rounded px-3 py-2 text-xs border shadow-sm font-mono font-bold flex items-center justify-between gap-2"
                  style={{ backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark }}
                >
                  <span>{rules.startingLevel} 級</span>
                  <span className="text-t10 font-sans font-normal" style={{ color: theme.textMuted }}>
                    由 GM 的開卡規則決定
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="text-xs font-bold" style={{ color: theme.textDark }}>
                    身份
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsIdentityModalOpen(true)}
                      className="text-t11 px-2.5 py-1 rounded border font-bold transition-colors flex items-center gap-1.5 shadow-e1 hover:opacity-90 cursor-pointer"
                      style={{ backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark }}
                      title="點開查看官方 60 種身分、40 種特質與 20 種細節對照表 (d6+d20)"
                    >
                      <GiSpellBook className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                      <span>沒靈感？看範例</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newId = generateRandomIdentity();
                        updateField('identity', newId);
                      }}
                      className="text-t11 px-2 py-1 rounded border font-bold transition-colors flex items-center gap-1 shadow-e1 hover:opacity-90 cursor-pointer"
                      style={{ backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark }}
                      title="投擲 1d6+1d20 隨機生成身份"
                    >
                      <GiRollingDices className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                      <span>隨機</span>
                    </button>
                  </div>
                </div>
                <JRPGInput
                  value={character.identity || ''}
                  onChange={e => updateField('identity', e.target.value)}
                  placeholder="例：失去記憶的原帝國魔導兵、被神明驅逐的聖樂使"
                  theme={theme}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold" style={{ color: theme.textDark }}>
                        主題
                      </label>
                      <label className="flex items-center gap-1 text-t11 cursor-pointer font-medium select-none" style={{ color: theme.textMuted }}>
                        <input
                          type="checkbox"
                          checked={isCustomTheme}
                          onChange={e => {
                            const checked = e.target.checked;
                            setIsCustomTheme(checked);
                            if (!checked && !CANONICAL_THEMES.includes(normalizeTheme(character.theme))) {
                              // 從自訂切回清單時**不代選**——退回「請選擇主題」，讓玩家自己挑
                              updateField('theme', '');
                            }
                          }}
                          className="w-3.5 h-3.5 rounded cursor-pointer"
                          style={{ accentColor: theme.accent }}
                        />
                        <span>自訂</span>
                      </label>
                    </div>
                    {isCustomTheme ? (
                      <JRPGInput
                        value={character.theme || ''}
                        onChange={e => updateField('theme', e.target.value)}
                        placeholder="例：救贖、追尋..."
                        theme={theme}
                      />
                    ) : (
                      <select
                        value={normalizeTheme(character.theme)}
                        onChange={e => updateField('theme', e.target.value)}
                        className="w-full rounded px-3 py-2 text-xs outline-none shadow-sm border cursor-pointer"
                        style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textDark }}
                      >
                        {/* 主題預設是空的——**不替玩家先選一個**。原書 p.158 說「如果這是你的
                            第一位角色，強烈建議你從下面的列表選擇」，那是建議玩家選，不是系統代選。 */}
                        <option value="">請選擇主題</option>
                        {CANONICAL_THEMES.map(tName => (
                          <option key={tName} value={tName}>{tName}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  <JRPGInput
                    label="故鄉"
                    value={character.origin || ''}
                    onChange={e => updateField('origin', e.target.value)}
                    placeholder="例：浮空島王國、千年翡翠古林"
                    theme={theme}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* 初始持有金幣：由開卡規則決定（GM 在「此團開卡規則」設定起始金額），
                      或由「擲 2d6 × 10」／官方經典職業搭配一次寫入。
                      ※ **刻意做成唯讀**——玩家在跑團中花錢、賺錢是跑團面板的事，
                      這裡不該是一個可以隨手改的數字框。 */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold" style={{ color: theme.textDark }}>
                        {/* 還沒結算起始資金時，這個數字是裝備預算（核心書 p.165），不是起始資金。 */}
                        {character.startingFundsRolled === false
                          ? '裝備預算'
                          : <TermHint entry={TERMS.startingZenit} align="end">持有金幣</TermHint>}
                      </label>
                      <span className="text-t10 font-bold" style={{ color: theme.textMuted }}>
                        由開卡規則決定
                      </span>
                    </div>
                    <div
                      className="w-full rounded px-3 py-2 text-xs border shadow-sm font-mono font-bold"
                      style={{ backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark }}
                    >
                      {character.zenit !== undefined ? character.zenit : rules.startingZenit} z
                    </div>
                  </div>
                  <JRPGInput
                    label="初始物語點"
                    type="number"
                    value={character.fabulaPoints !== undefined ? character.fabulaPoints : 3}
                    onChange={e => updateField('fabulaPoints', parseInt(e.target.value, 10) || 3)}
                    theme={theme}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: 屬性 ====================
              排在職業之後：原書的順序是先選職業（第 4 步）再分配屬性（第 5 步），
              且 p.162 明說分配屬性骰時要考慮職業與技能的選擇。 */}
          {activeTab === 3 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h4 className="font-serif font-black text-lg flex items-center gap-2" style={{ color: theme.textDark }}>
                  <span style={{ color: theme.accent }}>3.</span> 基礎屬性骰配置
                </h4>
                <p className="text-xs text-[#6b5a4b] mt-0.5">
                  屬性代表骰子面數（d6~d12），將骰子分配至各項屬性。
                </p>
              </div>

              {/* 2x2 四宮格拖曳分配矩陣 */}
              <AttributeMatrixPicker
                attributes={character.attributes || { dex: 0, ins: 0, mig: 0, wlp: 0 }}
                remainingUpgrades={remainingDieUpgrades}
                onChange={(newAttrs) => {
                  onChange({
                    ...character,
                    attributes: newAttrs,
                    updatedAt: new Date().toISOString()
                  });
                }}
                theme={theme}
              />
            </div>
          )}

          {/* ==================== TAB 2: 職業與技能 ==================== */}
          {activeTab === 2 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h4 className="font-serif font-black text-lg flex items-center gap-2" style={{ color: theme.textDark }}>
                    <span style={{ color: theme.accent }}>2.</span> {TABS.find((t) => t.id === 2).label}
                  </h4>
                  <p className="text-xs text-[#6b5a4b] mt-0.5">
                    把 {rules.startingLevel} 級分給 {classCountRange(rules)} 個職業，每 1 級換 1 點技能。
                  </p>
                </div>
                {!locked && (
                  <button
                    type="button"
                    data-testid="open-presets-step2"
                    onClick={() => setIsPresetsModalOpen(true)}
                    className="shrink-0 text-t12 font-bold px-3 py-1.5 rounded border transition-colors flex items-center gap-1.5 cursor-pointer hover:bg-[#f4ebd9] whitespace-nowrap"
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.border,
                      color: theme.textDark
                    }}
                  >
                    <GiSparkles className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} />
                    <span>套用官方預設構築</span>
                  </button>
                )}
              </div>

              {/* Sourcebook Expansion Toggles */}
              <div
                className="p-3 rounded border flex items-center justify-between flex-wrap gap-2 transition-colors"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.border }}
              >
                <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: theme.textDark }}>
                  <GiSpellBook className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                  要用哪些書的職業：
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {/* 公測修訂不在這裡——它是開卡規則的【開放公測修訂內容】開關（§BE） */}
                  {Object.keys(SOURCEBOOKS)
                    .filter((sbKey) => sbKey !== PLAYTEST_SOURCEBOOK_KEY)
                    .map(sbKey => {
                      const sb = SOURCEBOOKS[sbKey];
                      const isEnabled = enabledBooks.includes(sbKey);

                      return (
                        <button
                          key={sbKey}
                          type="button"
                          onClick={() => toggleSourcebook(sbKey)}
                          className="text-xs px-2.5 py-1 rounded border font-bold transition-all flex items-center gap-1.5 shadow-e1 cursor-pointer"
                          style={
                            isEnabled
                              ? { backgroundColor: theme.accent, borderColor: theme.accentDark, color: '#fffdf9' }
                              : { backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textDark }
                          }
                        >
                          {isEnabled ? <GiCheckMark className="w-3 h-3" /> : null}
                          <span>{sb.shortName}</span>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Level Budget Guard Bar */}
              <div
                className="p-2.5 rounded border text-xs font-mono flex items-center justify-between transition-colors"
                style={
                  stats.isLevelMatched
                    ? { backgroundColor: theme.panelBg, borderColor: theme.border, color: theme.textDark }
                    : { backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark }
                }
              >
                <span>
                  技能點：<strong>{stats.totalSkillLevels}</strong> / {getCharacterLevel(character)}
                </span>
                <span className="flex items-center gap-1">
                  {stats.isLevelMatched ? (
                    <>
                      <GiCheckMark className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                      <span>剛好用完</span>
                    </>
                  ) : (
                    <>
                      <GiHazardSign className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                      <span>
                        {stats.totalSkillLevels < (getCharacterLevel(character))
                          ? `尚缺 ${(getCharacterLevel(character)) - stats.totalSkillLevels} 點`
                          : `超出 ${stats.totalSkillLevels - (getCharacterLevel(character))} 點`}
                      </span>
                    </>
                  )}
                </span>
              </div>

              {/* Action Bar */}
              <div
                className="flex items-center justify-between p-3.5 rounded border transition-colors flex-wrap gap-2"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.border }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#3c2415]">
                    已選 <strong className="font-mono text-sm" style={{ color: theme.accent }}>{(character.classes || []).length}</strong> 個職業
                    {character.level <= rules.startingLevel && <span className="text-t11 text-[#6b5a4b] ml-1">（需要 {classCountPhrase(rules)} 個）</span>}
                  </span>
                </div>

                <JRPGButton
                  variant="primary"
                  size="sm"
                  icon={Plus}
                  onClick={() => setIsClassPickerOpen(true)}
                  disabled={locked || ((character.classes || []).length >= rules.classCountMax && (character.level || rules.startingLevel) <= rules.startingLevel)}
                  title={locked ? '已完成創角。要加職業，請先按「改回創角中」' : undefined}
                >
                  選擇職業
                </JRPGButton>
              </div>

              {/* Configured Classes & Skills */}
              <div className="space-y-4">
                {(!character.classes || character.classes.length === 0) ? (
                  <div
                    className="p-8 rounded border border-dashed text-center space-y-3"
                    style={{ borderColor: theme.border, backgroundColor: theme.panelBg }}
                  >
                    <div
                      className="w-12 h-12 rounded mx-auto flex items-center justify-center border shadow-e1"
                      style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.accent }}
                    >
                      <GiBroadsword size={24} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-serif font-black text-sm text-[#3c2415]">尚未選擇任何職業</h4>
                      <p className="text-xs text-[#6b5a4b] max-w-md mx-auto leading-relaxed">
                        開局要把 {rules.startingLevel} 級分給 {classCountRange(rules)} 個職業。
                      </p>
                    </div>
                    <JRPGButton
                      variant="primary"
                      size="sm"
                      icon={Plus}
                      onClick={() => setIsClassPickerOpen(true)}
                      disabled={locked}
                      title={locked ? '已完成創角。要加職業，請先按「改回創角中」' : undefined}
                    >
                      選擇職業
                    </JRPGButton>
                  </div>
                ) : (
                  (character.classes || []).map((cl, cIdx) => (
                    <ClassSkillCard
                      key={cl.className}
                      classItem={cl}
                      classIndex={cIdx}
                      character={character}
                      theme={theme}
                      isInitialEdit={newlyAddedClassName === cl.className}
                      onUpdateSkills={handleUpdateClassSkills}
                      onUpdateClassBenefit={handleUpdateClassBenefit}
                      onRemoveClass={handleRemoveClass}
                      onUpdateCharacter={onChange}
                    />
                  ))
                )}
              </div>

              {/* 職業魔石（科技奇幻手冊 p.134）：升級點「投進固有職業**或**職業魔石」，
                  兩者是同一個池子、成長方式逐字相同（p.135 `just as with standard Class
                  advancement`），所以它住在第 2 步。裝進插槽才是第 4 步的事
                  （`TechnospherePanel`）——p.135 的條件是「裝備著才生效」。
                  規則沒開時元件自己回傳 null，這裡不必再判斷一次。 */}
              <MnemosphereSection
                character={character}
                theme={theme}
                disabled={locked}
                onChange={(next, meta) => updateField('technospheres', next, meta)}
              />

              {/* 開局自選阿爾卡納：只在角色真的持有【綁定和召喚】時出現（見 ArcanistStarterBinding） */}
              <ArcanistStarterBinding character={character} onChange={onChange} locked={locked} />

              {/* 職業選擇器彈窗 */}
              <ClassPickerModal
                isOpen={isClassPickerOpen}
                onClose={() => setIsClassPickerOpen(false)}
                theme={theme}
                enabledBooks={enabledBooks}
                onToggleSourcebook={toggleSourcebook}
                existingClassNames={(character.classes || []).map(c => c.className)}
                onSelectClasses={handleSelectClassesFromPicker}
                onSetSourcebooks={setEnabledSourcebooks}
                budgetUsed={usedSkillLevels}
                creationRules={rules}
                locked={locked}
              />
            </div>
          )}

          {/* ==================== TAB 4: 裝備配置 ==================== */}
          {activeTab === 4 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h4 className="font-serif font-black text-lg flex items-center gap-2" style={{ color: theme.textDark }}>
                  <span style={{ color: theme.accent }}>4.</span> 裝備配置
                </h4>
                <p className="text-xs text-[#6b5a4b] mt-0.5">
                  命中、傷害和防禦會照你的屬性骰算好；不能裝備的會寫出原因。
                </p>
              </div>

              {/* 即時結算：裝備一改，這三個數字就是玩家最在意的結果 */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'def', label: '物理防禦', value: stats.def, icon: GiRoundShield },
                  { key: 'mdef', label: '魔法防禦', value: stats.mdef, icon: GiCrystalBall },
                  { key: 'init', label: '先攻修正', value: stats.init, icon: GiPocketWatch }
                ].map((tile) => {
                  const TileIcon = tile.icon;
                  return (
                    <div
                      key={tile.key}
                      className="rounded border p-2.5 flex items-center gap-2.5"
                      style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
                    >
                      <span
                        className="w-8 h-8 rounded border flex items-center justify-center shrink-0"
                        style={{ backgroundColor: theme.panelBg, borderColor: theme.border, color: theme.accent }}
                      >
                        <TileIcon size={17} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-t10 font-bold truncate" style={{ color: theme.textMuted }}>
                          {tile.label}
                        </div>
                        <div className="font-mono font-black text-lg leading-tight" style={{ color: theme.textDark }}>
                          {stats.attributesUnset
                            ? '—'
                            : (tile.key === 'init' && tile.value > 0 ? `+${tile.value}` : tile.value)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 金手指相性（§CG）：免疫／抗性／易傷／吸收只存在於 stats.quirkEffects 裡。
                  不畫出來，玩家選了「亡者歸來」也不會知道自己免疫暗毒、弱光——
                  那等於引擎算了、介面沒說。沒有任何相性時整塊不渲染。 */}
              {(() => {
                const fx = stats.quirkEffects || {};
                const rows = [
                  // 標籤本身就寫了「免疫／抗性／易傷／吸收／狀態免疫」，所以字色不必再上色相。
                  // 只有「易傷」是真的會壞事 → 走登記危險紅；其餘走墨階。
                  { label: '傷害免疫', values: fx.immuneDamage, tone: '#2c221e' },
                  { label: '抗性', values: fx.resistances, tone: '#2c221e' },
                  { label: '易傷', values: fx.vulnerabilities, tone: '#8c2d36' },
                  { label: '吸收', values: fx.absorption, tone: '#2c221e' },
                  { label: '狀態免疫', values: fx.immuneStatuses, tone: '#2c221e' }
                ].filter((row) => Array.isArray(row.values) && row.values.length > 0);
                if (rows.length === 0) return null;
                return (
                  <div
                    data-testid="quirk-affinities"
                    className="p-3 rounded border space-y-1.5"
                    style={{ backgroundColor: theme.panelBg, borderColor: theme.border }}
                  >
                    <div className="text-xs font-bold" style={{ color: theme.textDark }}>
                      金手指相性
                      {fx.unarmedDamageBonus ? `　徒手傷害 +${fx.unarmedDamageBonus}` : ''}
                    </div>
                    {rows.map((row) => (
                      <div key={row.label} className="flex items-baseline gap-2 text-t11">
                        <span className="font-bold shrink-0" style={{ color: theme.textMuted }}>{row.label}</span>
                        <span style={{ color: row.tone }}>{renderTextWithAffinities(row.values.join('、'))}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Proficiencies Indicator */}
              <div
                className="p-3 rounded border flex items-center justify-between text-xs flex-wrap gap-2"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.border }}
              >
                <span className="font-bold" style={{ color: theme.textDark }}>可以用的職業裝備：</span>
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 rounded text-t11 font-bold border"
                    style={stats.profs.martialMelee ? { backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark } : { backgroundColor: '#f4ebd9', borderColor: '#d6c7ab', color: '#6b5a4b' }}
                  >
                    職業近戰 {stats.profs.martialMelee ? '✓' : '✗'}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded text-t11 font-bold border"
                    style={stats.profs.martialRanged ? { backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark } : { backgroundColor: '#f4ebd9', borderColor: '#d6c7ab', color: '#6b5a4b' }}
                  >
                    職業遠程 {stats.profs.martialRanged ? '✓' : '✗'}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded text-t11 font-bold border"
                    style={stats.profs.martialArmor ? { backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark } : { backgroundColor: '#f4ebd9', borderColor: '#d6c7ab', color: '#6b5a4b' }}
                  >
                    職業防具 {stats.profs.martialArmor ? '✓' : '✗'}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded text-t11 font-bold border"
                    style={stats.profs.martialShields ? { backgroundColor: theme.subpanelBg, borderColor: theme.border, color: theme.textDark } : { backgroundColor: '#f4ebd9', borderColor: '#d6c7ab', color: '#6b5a4b' }}
                  >
                    職業盾牌 {stats.profs.martialShields ? '✓' : '✗'}
                  </span>
                </div>
              </div>

              {/* 500 Zenit Starting Budget Tracker */}
              <div
                className="p-3 rounded border space-y-2 shadow-e1"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.border }}
              >
                <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                  <div className="flex items-center gap-1.5 font-bold" style={{ color: theme.textDark }}>
                    <GiCoins className="w-4 h-4" style={{ color: theme.accent }} />
                    <span>起始裝備預算 {rules.startingZenit}z</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums text-xs">
                    <span>已花費: <strong style={{ color: theme.accent }}>{totalEquipCost}z</strong> / {rules.startingZenit}z</span>
                    {/* 結算之後「剩餘預算」就沒有意義了——它算的是一套已經不存在的額度。
                        留著它，玩家會在同一張卡上看到兩個不同的錢（剩餘 250z／錢包 380z），
                        而其中一個是假的（P9-c 實機量測抓到的：下面的文案已經改口，
                        上面這個數字卻還在講預算）。所以結算後這一格換成錢包。 */}
                    {walletSettled ? (
                      <span className="font-bold" style={{ color: theme.accent }}>
                        錢包: {character.zenit ?? 0}z
                      </span>
                    ) : (
                      <span className={remainingBudget < 0 ? 'text-[#8c2d36] font-bold' : 'font-bold'} style={remainingBudget >= 0 ? { color: theme.accent } : undefined}>
                        剩餘: {remainingBudget}z
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t flex-wrap gap-2 text-xs" style={{ borderColor: `${theme.border}80` }}>
                  <span className="text-xs text-[#6b5a4b]">
                    {walletSettled
                      // 結算之後「剩餘預算」這個數字已經沒有意義了——它算的是
                      // 一套已經不存在的額度。留著它，玩家會以為換裝備還免費。
                      // 金額只在上面那一格印一次（`錢包: 380z`），這裡不再重複一次——
                      // 兩行相鄰都寫 380z 只是噪音。
                      ? '起始資金已擲完。之後買裝備會從錢包扣錢。'
                      : '剩下的預算加上 2d6 × 10，就是開局的錢'}
                  </span>
                  {!walletSettled && (
                    <button
                      type="button"
                      onClick={handleRollStartingZenit}
                      className="px-2.5 py-1 rounded border text-xs font-bold transition-all shadow-e1 flex items-center gap-1 shrink-0 cursor-pointer"
                      style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textDark }}
                    >
                      <GiRollingDices className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                      <span>擲 2d6 × 10</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 載入衝突：規則上明確不成立的組合，選完立刻看得到，不用等跑團才被 GM 抓 */}
              {loadoutIssues.length > 0 && (
                <div className="p-3 rounded border border-[#d6c7ab] bg-[#f9f5eb] text-[#3c2415] text-xs space-y-1">
                  {loadoutIssues.map((issue, idx) => (
                    <div key={`${issue.message}_${idx}`} className="flex items-center gap-1.5">
                      <GiHazardSign className="w-3.5 h-3.5 text-[#6b5a4b] shrink-0" />
                      <span>{issue.message}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* 魔晶石（科技奇幻手冊 p.132–145）：它換掉整套裝備制度，所以住在第 4 步。
                  規則沒開時元件自己回傳 null，這裡不必再判斷一次。 */}
              <TechnospherePanel
                character={character}
                theme={theme}
                disabled={locked}
                onChange={(next, meta) => updateField('technospheres', next, meta)}
              />

              {/* 四個槽位：每格直接顯示「這一格換算成什麼」，要比較時才開選擇彈窗。
                  主手換成雙手武器時，這張卡會平滑長成滿版、並把副手格吃進來（虛線佔位），
                  讓「這件武器佔了兩隻手」是看得見的事實，而不是一行要自己讀的警告。 */}
              <div className="flex flex-wrap gap-3 items-stretch">
                <div
                  className="min-w-0"
                  style={{
                    flexGrow: 1,
                    flexShrink: 1,
                    flexBasis: mainTakesBothHands ? '100%' : 'calc(50% - 0.375rem)',
                    minWidth: 'min(100%, 250px)',
                    transition: 'flex-basis 340ms cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                >
                  <EquipmentSlotCard
                    theme={theme}
                    slotDef={EQUIPMENT_SLOTS.mainHand}
                    itemName={mainHandLabel}
                    itemIcon={mainHandIcon}
                    itemMissing={mainHandMissing}
                    badges={mainHandBadges}
                    metrics={mainHandMetrics}
                    note={mainHandNote}
                    warning={mainHandWarning}
                    mergedNote={mainTakesBothHands ? '被主手佔用（雙手武器）' : null}
                    onOpen={() => openSlot('mainHand')}
                  />
                </div>

                {!mainTakesBothHands && (
                  <div
                    className="min-w-0"
                    style={{
                      flexGrow: 1,
                      flexShrink: 1,
                      flexBasis: 'calc(50% - 0.375rem)',
                      minWidth: 'min(100%, 250px)'
                    }}
                  >
                    <EquipmentSlotCard
                      theme={theme}
                      slotDef={EQUIPMENT_SLOTS.offHand}
                      itemName={offHandLabel}
                      itemIcon={offHandIcon}
                      itemMissing={offHandMissing}
                      badges={offShield?.martial ? [{ label: '職業', variant: 'marker' }] : []}
                      metrics={offHandMetrics}
                      note={offShield?.desc || null}
                      warning={offHandWarning}
                      onOpen={() => openSlot('offHand')}
                    />
                  </div>
                )}

                <div
                  className="min-w-0"
                  style={{
                    flexGrow: 1,
                    flexShrink: 1,
                    flexBasis: 'calc(50% - 0.375rem)',
                    minWidth: 'min(100%, 250px)'
                  }}
                >
                  <EquipmentSlotCard
                    theme={theme}
                    slotDef={EQUIPMENT_SLOTS.armor}
                    itemName={armorLabel}
                    itemIcon={armorIcon}
                    itemMissing={armorMissing}
                    badges={armor?.martial ? [{ label: '職業', variant: 'marker' }] : []}
                    metrics={armorMetrics}
                    note={armor?.desc || null}
                    warning={armorWarningText}
                    onOpen={() => openSlot('armor')}
                  />
                </div>

                <div
                  className="min-w-0"
                  style={{
                    flexGrow: 1,
                    flexShrink: 1,
                    flexBasis: 'calc(50% - 0.375rem)',
                    minWidth: 'min(100%, 250px)'
                  }}
                >
                  <EquipmentSlotCard
                    theme={theme}
                    slotDef={EQUIPMENT_SLOTS.accessory}
                    itemName={accessoryLabel}
                    itemIcon="slot_accessory"
                    itemMissing={accessoryMissing}
                    badges={accessory ? [{ label: '稀有物品', variant: 'zinc' }] : []}
                    metrics={[]}
                    note={accessory?.desc || '飾品都算稀有物品，要跟大家討論過才能取得。'}
                    onOpen={() => openSlot('accessory')}
                  />
                </div>
              </div>

              {/* 定制武器（高度奇幻手冊 p.106 的選用規則）——只在規則開放時出現 */}
              <div className="p-3 rounded border space-y-2" style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-1.5">
                    <GameIcon name="cat_sword" size={16} />
                    <span className="text-xs font-bold" style={{ color: theme.textDark }}>{CUSTOM_WEAPON_BASE.label}</span>
                    <span className="text-t11 text-[#6b5a4b]">
                      {customWeaponGroups.length > 0 ? `${customWeaponGroups.length} 把` : '尚未鍛造'}
                    </span>
                  </div>
                  {rules.allowCustomWeapon ? (
                    <button
                      type="button"
                      onClick={() => { setForgeEditingId(''); setIsForgeOpen(true); }}
                      className="px-2.5 py-1 rounded border text-xs font-bold transition-all shadow-e1 flex items-center gap-1 shrink-0 cursor-pointer"
                      style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textDark }}
                    >
                      <GiAnvil className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                      <span>鍛造{CUSTOM_WEAPON_BASE.label}</span>
                    </button>
                  ) : (
                    <span className="text-t11 text-[#6b5a4b]">
                      此團未開放，請在第 1 步的「開卡規則」打開
                    </span>
                  )}
                </div>

                {customWeaponGroups.length > 0 && (
                  <div className="space-y-1.5">
                    {customWeaponGroups.map((group) => {
                      // 可變形的兩個型態是**同一把武器**（原書 p.107：只有一個特性，兩型態共用）。
                      // 規格層存成兩筆只是因為兩個型態各自要有類別／命中／傷害，
                      // 介面照規格層分兩列的話，玩家看到的會是「兩把武器」——那不對。
                      const idx = equippedFormIndex(group, character.equipment?.mainHand);
                      const isEquipped = idx >= 0;
                      const shown = isEquipped ? group.forms[idx] : group.forms[0];
                      const other = group.isTransforming ? nextFormFor(group, character.equipment?.mainHand) : null;
                      return (
                        <div
                          key={group.id}
                          className="flex items-center gap-2 p-2 rounded border text-xs"
                          style={{ backgroundColor: theme.subpanelBg, borderColor: theme.border }}
                        >
                          <GameIcon name={CATEGORY_ICON[shown.category] || 'cat_sword'} size={16} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold" style={{ color: theme.textDark }}>{group.name}</span>
                              {group.isTransforming && (
                                <span className="text-t10 px-1.5 py-0.5 rounded border" style={{ borderColor: theme.border, color: theme.textDark }}>
                                  可變形
                                </span>
                              )}
                              {shown.martial && (
                                <span className="text-t10 px-1.5 py-0.5 rounded border" style={{ borderColor: theme.border, color: theme.accent }}>
                                  職業武器
                                </span>
                              )}
                              {isEquipped && (
                                <span className="text-t10 px-1.5 py-0.5 rounded border" style={{ borderColor: theme.border, color: theme.accent }}>
                                  已裝備主手
                                </span>
                              )}
                            </div>
                            <p className="text-t12 truncate" style={{ color: theme.textDark }}>
                              {group.isTransforming && (
                                <span className="font-bold">〔{idx === 0 ? '形態一' : idx === 1 ? '形態二' : '未裝備'}〕</span>
                              )}
                              {describeCustomWeapon(shown)}
                            </p>
                          </div>
                          {isEquipped && other ? (
                            // 已裝備的可變形武器：一顆按鈕切換形態（原書：衝突中每回合一次）
                            <button
                              type="button"
                              onClick={() => handleEquipCustomWeapon(other.name)}
                              title="衝突場景中只能在你的回合、且每回合一次（HF p.107）"
                              className="px-2 py-1 rounded border text-t11 font-bold shrink-0 cursor-pointer"
                              style={{ borderColor: theme.border, color: theme.accent }}
                            >
                              切換形態
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEquipCustomWeapon(shown.name)}
                              className="px-2 py-1 rounded border text-t11 font-bold shrink-0 cursor-pointer"
                              style={{ borderColor: theme.border, color: theme.textDark }}
                            >
                              裝到主手
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => { setForgeEditingId(group.id); setIsForgeOpen(true); }}
                            className="px-2 py-1 rounded border text-t11 font-bold shrink-0 cursor-pointer"
                            style={{ borderColor: theme.border, color: theme.textDark }}
                          >
                            編輯
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomWeapon(group.id)}
                            className="px-2 py-1 rounded border text-t11 font-bold shrink-0 cursor-pointer"
                            style={{ borderColor: theme.border, color: '#76252d' }}
                          >
                            刪除
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 裝備選擇彈窗 */}
              <EquipmentPickerModal
                isOpen={pickerSlot !== null}
                slot={pickerSlot || 'mainHand'}
                onClose={() => setPickerSlot(null)}
                theme={theme}
                character={character}
                stats={stats}
                remainingBudget={pickerBudget}
                onSelect={(name) => {
                  if (!pickerSlot) return;
                  // 換上雙手武器時副手必須空出——由規則層判定，這裡只負責提示與記錄
                  const { equipment: nextEquipment, clearedOffHand } = applyEquipmentChoice(
                    character.equipment,
                    pickerSlot,
                    name,
                    weaponByName
                  );
                  const base = {
                    ...character,
                    equipment: nextEquipment,
                    updatedAt: new Date().toISOString()
                  };
                  const changes = [{
                    field: pickerSlot,
                    from: character.equipment?.[pickerSlot] || '',
                    to: name
                  }];
                  if (clearedOffHand) {
                    changes.push({ field: 'offHand', from: clearedOffHand, to: '無盾牌' });
                  }
                  onChange(loggableChange(character, base, {
                    kind: 'equipment',
                    title: `更換${EQUIPMENT_SLOTS[pickerSlot].label}`,
                    changes
                  }));
                  if (clearedOffHand && showToast) {
                    showToast(`雙手武器要用兩隻手，已卸下副手「${clearedOffHand}」`);
                  }
                }}
              />

              {/* 錢包制換裝（P9-b）：起始資金結算之後，換裝備就是買裝備。
                  與跑團面板的「更換主手武器」是同一個元件、同一支寫入函式，
                  所以兩邊算出來的錢一定一樣。 */}
              <EquipmentSlotModal
                isOpen={buySlot !== null}
                onClose={() => setBuySlot(null)}
                theme={theme}
                character={character}
                slot={buySlot}
                wallet={character.zenit}
                onConfirm={handleBuyEquip}
              />
            </div>
          )}

          {/* 定制武器鍛造台（HF p.106）：與裝備挑選器並列，只在裝備分頁渲染 */}
          <CustomWeaponForgeModal
            isOpen={isForgeOpen}
            onClose={() => setIsForgeOpen(false)}
            theme={theme}
            character={character}
            editingId={forgeEditingId}
            onSave={handleSaveCustomWeapons}
          />

          {/* ==================== TAB 5: 英雄技能與金手指 ==================== */}
          {activeTab === 5 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h4 className="font-serif font-black text-lg flex items-center gap-2" style={{ color: theme.textDark }}>
                  <span style={{ color: theme.accent }}>5.</span> {TABS.find((t) => t.id === 5).label}
                </h4>
                <p className="text-xs text-[#6b5a4b] mt-0.5">
                  <TermHint entry={TERMS.mastery} />職業後解鎖<TermHint entry={TERMS.heroicSkill} />；其餘項目由開卡規則決定。
                </p>
              </div>

              {/* 空狀態：這一步的三塊內容（金手指／底力技／營地活動）**全部由開卡規則決定**。
                  三者都沒開時，這頁原本只剩標題與一行副標——標題承諾「英雄技能與金手指」，
                  畫面卻是一片空白，而且沒有任何線索說明「為什麼是空的、要怎樣才會有」。
                  依 §CI12 的空狀態語法補（虛線框 ＋ gi 敘事圖示 ＋ 粗體標題 ＋ 一句教學），
                  並**刻意不放 CTA**：換規則集的入口在第 1 步，左側步驟列本來就走得到，
                  同一動作不在同屏喊兩次（§CI11 的教訓）。
                  英雄技能本身不在這頁——它跟著職業卡走（第 2 步），所以這段文案不承諾它會出現在這裡。 */}
              {!rules.allowQuirk && !rules.zeroPowers && !campAccess.enabled && (
                <div
                  className="p-8 rounded border border-dashed text-center space-y-3"
                  style={{ borderColor: theme.border, backgroundColor: theme.panelBg }}
                >
                  <div
                    className="w-12 h-12 rounded mx-auto flex items-center justify-center border shadow-e1"
                    style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.accent }}
                  >
                    <GiScrollUnfurled size={24} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-serif font-black text-sm text-[#3c2415]">
                      本團沒有開放這一步
                    </h4>
                    <p className="text-t12 text-[#6b5a4b] max-w-md mx-auto leading-relaxed">
                      金手指、底力技和營地活動，要 GM 在第 1 步的「開卡規則」打開才會出現。
                    </p>
                  </div>
                </div>
              )}

              {/* 金手指：開卡規則沒開就直接整塊收掉。
                  ※ 沒開的話清單裡只剩「無特殊金手指」，留一個只能選「無」的下拉是純噪音
                  （見 §U 的「不能選的原因要在選之前看見」——那是對**選項**的要求；
                  整條規則關閉時，這個入口本身就不該存在）。 */}
              {rules.allowQuirk && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <label className="text-xs font-bold" style={{ color: theme.textDark }}>
                      金手指
                    </label>
                    <JRPGButton
                      variant="outline"
                      size="xs"
                      icon={GiSparkles}
                      onClick={() => setIsQuirkPickerOpen(true)}
                    >
                      {character.quirk && character.quirk !== '無' ? '更換金手指' : '選擇金手指'}
                    </JRPGButton>
                  </div>

                  {character.quirk && character.quirk !== '無' ? (
                    <div
                      className="rounded p-3 border space-y-1.5 shadow-e1"
                      style={{ backgroundColor: theme.subpanelBg, borderColor: theme.accent }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif font-black text-sm" style={{ color: theme.textDark }}>
                          {character.quirk}
                        </span>
                        <button
                          type="button"
                          // 移除金手指必須走 `buildQuirkPatch`（`updateField(buildQuirkPatch(character, '無'))`）——
                          // 這裡原本直接寫 `updateField('quirk', '無')`，繞過了「補／退起始資金」那條唯一入口。
                          // 後果：拿了【富家子弟】的角色按「移除」之後 **1000z 不會退**，
                          // 而 `quirkZenitBonus` 帳本還留著 1000，下次再選一次也不會補。
                          // 也就是說，畫面上「移除」成功了，錢包卻永遠多那 1000。
                          onClick={() => updateField(buildQuirkPatch(character, '無', ''))}
                          className="text-t11 text-[#6b5a4b] hover:text-[#76252d] cursor-pointer"
                        >
                          移除
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {splitParagraphs(rulesData.quirks.find(q => q.name === character.quirk)?.desc).map((block, bi) => (
                          <div key={bi} className="space-y-0.5">
                            {block.map((line, li) => (
                              <p key={li} className="text-t11 leading-relaxed" style={{ color: theme.textDark }}>
                                {renderTextWithAffinities(line)}
                              </p>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-t12" style={{ color: theme.textMuted }}>
                      還沒選。金手指是選用規則，不選也可以。
                    </p>
                  )}
                </div>
              )}

              {/* 底力技（高度奇幻手冊 p.124–131）：開卡規則沒開就整塊收掉，
                  理由與上面的金手指完全相同——整條規則關閉時，這個入口本身就不該存在。
                  與金手指不同的是，底力技有「整團不得重複」的約束，所以要把隊友傳進來。 */}
              {rules.zeroPowers && (
                <ZeroPowerBlock
                  character={character}
                  theme={theme}
                  mode="edit"
                  roster={roster}
                  onChange={(zeroPower) => updateField('zeroPower', zeroPower)}
                  showToast={showToast}
                />
              )}

              {/* 營地活動（自然奇幻手冊 p.130–133）：同樣是「規則沒開就整塊收掉」。
                  但它多一個金手指出口——【老大哥／歐尼醬】明文允許「團隊沒開時仍然可以使用，
                  且可以選 3 種」，所以判斷用 `campAccess.enabled`（規則或金手指任一成立），
                  並在區塊裡註明是不是金手指給的（否則玩家會以為 GM 開了規則）。 */}
              {campAccess.enabled && (
                <CampActivitiesBlock
                  character={character}
                  theme={theme}
                  mode="edit"
                  allowance={campAccess.allowance}
                  quirkGrant={campAccess.quirkGrant}
                  onChange={(campActivities) => updateField('campActivities', campActivities)}
                  showToast={showToast}
                />
              )}


              {/* 英雄技能：開卡規則沒開「開局英雄技能」、又還沒精通任何職業時，這裡
                  **完全沒有可做的事**——原書 p.232 的取得條件是「將一個職業提升到 10 級」，
                  5 級開卡根本到不了。留一個按了也只會被停用的入口只是噪音，所以整塊收掉
                  （使用者要求：「開卡規則沒有允許金手指或開局英雄技能，就直接把第 5 頁的
                  按鈕都隱藏」）。升級到精通之後它會自己回來——那時才真的有東西可選。
                  個別技能另有指定的職業與等級前提，不合格的選項直接停用並寫出原因。 */}
              {(rules.startingHeroicSkill || stats.masteredClasses.length > 0) && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <label className="text-xs font-bold" style={{ color: theme.textDark }}>
                    英雄技能
                  </label>
                  <span className="flex items-center gap-2 flex-wrap">
                    {stats.masteredClasses.length > 0 ? (
                      <span className="text-xs font-bold font-mono" style={{ color: theme.textDark }}>
                        已精通：{stats.masteredClasses.join('、')}，可以選英雄技能
                      </span>
                    ) : (
                      <span className="text-t11 font-bold" style={{ color: '#a63d40' }}>
                        需先精通一個職業（單一職業達 10 級）
                      </span>
                    )}
                    {rules.startingHeroicSkill && (
                      <span
                        className="text-t11 font-bold"
                        style={{ color: creationSlotFull ? '#a63d40' : theme.accent }}
                      >
                        開局名額：{creationSlotFull ? '已使用' : '還有一個'}
                      </span>
                    )}
                  </span>
                </div>

                {rules.startingHeroicSkill && (
                  <p className="text-t12 leading-relaxed" style={{ color: theme.textMuted }}>
                    本團開放「開局送一個英雄技能」：開局可以先拿一個，之後第一次精通職業時就不再拿。
                    標 ◈ 的技能可以用這個名額（要有該職業，不必精通）。
                  </p>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  {/* 舊版這裡是一個 `<select>` ＋「添加」鈕：條件與效果都看不到，158 筆擠在
                      一個下拉裡也沒辦法過濾。改成開表格（見 HeroicSkillPickerModal）。
                      **不因為「沒精通」而停用**——停用等於看不到有哪些技能可以往哪走；
                      表格會逐列寫出「為什麼現在不能選」。
                      **定稿後整個入口收起來**（使用者裁定：目錄是創角輔助；已經拿到的技能
                      在下面的清單與角色卡／跑團面板照常顯示）。 */}
                  {canOpenHeroicPickerInEditor(character, rules, stats) && (
                    <>
                      <JRPGButton
                        variant="primary"
                        size="xs"
                        icon={GiLaurelCrown}
                        onClick={() => setIsHeroicPickerOpen(true)}
                      >
                        選擇英雄技能
                      </JRPGButton>
                      <span className="text-t11" style={{ color: theme.textMuted }}>
                        表格列出每一條的條件與效果，預設只顯示與你的職業有關的
                      </span>
                    </>
                  )}
                </div>

                <div className="space-y-2">
                  {(character.heroicSkills || []).map((hs, idx) => {
                    const resolved = resolveHeroicSkillEntry(hs, character);
                    return (
                      <div
                        key={idx}
                        className="rounded p-3 border text-xs flex items-start justify-between gap-3 shadow-sm"
                        style={{ backgroundColor: theme.panelBg, borderColor: theme.border }}
                      >
                        <div>
                          <div className="font-bold flex items-center gap-1.5" style={{ color: theme.textDark }}>
                            <GiLaurelCrown className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
                            <span>{resolved.name}</span>
                            {heroicSourceOf(hs) && (
                              <span
                                className="text-t10 px-1.5 py-0.5 rounded border font-bold shrink-0"
                                style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textMuted }}
                              >
                                {heroicSourceOf(hs)}
                              </span>
                            )}
                          </div>
                          <p className="text-t11 text-[#6b5a4b] mt-0.5">{renderTextWithAffinities(resolved.effect)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateField('heroicSkills', character.heroicSkills.filter((_, i) => i !== idx));
                          }}
                          className="text-[#6b5a4b] hover:text-[#76252d] font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
              )}

              {/* 個人誓約命刻：**已移除**（2026-10-06 使用者裁定）。
                  原書的創角八步驟（p.154）沒有命刻這一項——命刻是**跑團中**由 GM 用來追蹤
                  進度的工具（Core 的 Clocks 規則），不是開卡時要玩家自己種幾座的東西。
                  跑團面板的「個人命刻」分頁仍然保留，那裡才是它的位置。 */}
            </div>
          )}

          {/* ==================== TAB 6: 命名與背景 ====================
              原書第 8 步（p.154）：「描述你的角色並選擇名字和稱呼」。
              p.170 說明了為什麼放在最後——「先掌握了角色的外貌與能力，取名就容易多了」。
              官方角色卡上與姓名並排的那一格是「稱呼」，本專案依使用者裁定改為**性別**；
              原書同一步的「外貌描述」改為**角色背景**（頭像已由分頁 1 的頭像上傳承載）。 */}
          {activeTab === 6 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h4 className="font-serif font-black text-lg flex items-center gap-2" style={{ color: theme.textDark }}>
                  <span style={{ color: theme.accent }}>6.</span> 命名與背景
                </h4>
                <p className="text-xs text-[#6b5a4b] mt-0.5">
                  最後一步：取名字、寫背景。
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <JRPGInput
                  label="角色姓名"
                  value={character.name || ''}
                  onChange={e => updateField('name', e.target.value)}
                  placeholder="例：雷恩"
                  theme={theme}
                />
                <JRPGInput
                  label="性別"
                  value={character.gender || ''}
                  onChange={e => updateField('gender', e.target.value)}
                  placeholder="例：女"
                  theme={theme}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold" style={{ color: theme.textDark }}>
                  角色背景
                </label>
                <textarea
                  value={character.background || ''}
                  onChange={e => updateField('background', e.target.value)}
                  rows={7}
                  placeholder="他從哪裡來、經歷過什麼、為什麼會走上這條路……"
                  className="w-full rounded px-3.5 py-2.5 text-xs outline-none shadow-sm border leading-relaxed resize-y"
                  style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textDark }}
                />
              </div>
            </div>
          )}
          </fieldset>
          </ErrorBoundary>

          {/* 英雄技能選擇器（表格式：條件與效果全文 ＋ 過濾）。
              ※ **必須掛在這裡（`fieldset` 外面、不分頁）**——它原本被我放在 `activeTab === 2`
              的區塊裡，於是在第 5 步按「選擇英雄技能」只改了 state、彈窗根本沒掛載，
              要切回第 2 頁才會冒出來。使用者回報「按了沒有直接跳出技能視窗」。 */}
          <HeroicSkillPickerModal
            isOpen={isHeroicPickerOpen}
            onClose={() => setIsHeroicPickerOpen(false)}
            character={character}
            rules={rules}
            stats={stats}
            theme={theme}
            slotBlocked={creationSlotFull}
            onPick={(skill) => {
              updateField('heroicSkills', [...(character.heroicSkills || []), skill]);
            }}
          />

          {/* 金手指選擇器：只列題目，點進去看細節。與英雄技能同一個理由掛在最外層。 */}
          <QuirkPickerModal
            isOpen={isQuirkPickerOpen}
            onClose={() => setIsQuirkPickerOpen(false)}
            theme={theme}
            selectedName={character.quirk === '無' ? '' : (character.quirk || '')}
            selectedChoice={character.quirkChoice || ''}
            onPick={(q, choiceId) => applyQuirkChoice(q.name, choiceId)}
            onClear={() => applyQuirkChoice('無', '')}
          />

          {/* Wizard Footer Navigation Bar */}
          <div className="pt-5 border-t flex items-center justify-between gap-3 flex-wrap" style={{ borderColor: theme.border }}>
            <button
              type="button"
              disabled={activeTab <= 1}
              onClick={() => setActiveTab(prev => Math.max(1, prev - 1))}
 className="px-4 py-2 rounded border bg-white hover:bg-[#fbf7ee] disabled:opacity-30 disabled:pointer-events-none text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: theme.border, color: theme.textDark }}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>上一步</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsCardPreviewModalOpen(true)}
 className="px-4 py-2 rounded border bg-white hover:bg-[#fbf7ee] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                style={{ borderColor: theme.border, color: theme.textDark }}
                title="看整張卡，可以列印或存成 PNG／PDF"
              >
                <GiScrollUnfurled className="w-4 h-4" style={{ color: theme.accent }} />
                <span>預覽與列印</span>
              </button>

              {activeTab < TABS.length ? (
                <button
                  type="button"
                  onClick={() => setActiveTab(prev => Math.min(TABS.length, prev + 1))}
                  className="px-5 py-2 rounded text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  <span>下一步</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                onEnterPlayMode && (
                  <div className="flex flex-col items-end gap-1">
                    {!locked && canLock && (
                      <p className="text-t12 font-bold" style={{ color: theme.accent }}>
                        填完了嗎？請按左側「完成創角」即可開始跑團
                      </p>
                    )}
                    <JRPGButton
                      variant="primary"
                      size="md"
                      icon={Play}
                      onClick={onEnterPlayMode}
                      data-testid="enter-play-preview"
                      // F-004：這顆以前叫「完成創角，進入跑團面板」，跟左側那顆灰掉的
                      // 「完成創角」幾乎同名，行為卻相反——它不定稿、不檢查、也不設 `locked`。
                      // 實測按下去會帶著一張「職業 0 個、屬性全 0、locked 仍是 false」的卡進面板。
                      //
                      // 修法不是拿掉它（先去看看面板是合理需求），是**讓名字說實話**：
                      // 它只負責「去看」，不負責「完成」。全站文案含「完成創角」的按鈕
                      // 因此只剩左側那一顆，而那顆在 blockers > 0 時是停用的。
                      title={
                        locked
                          ? '前往跑團畫面'
                          : canLock
                            ? '規則檢查已通過。這顆只帶你去看跑團畫面，不會完成創角；要完成請按左側「完成創角」'
                            : '這顆只帶你去看跑團畫面目前長什麼樣，不會完成創角'
                      }
                    >
                      {locked ? '開始跑團' : '先看看跑團畫面（還沒完成創角）'}
                    </JRPGButton>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* ==================== 右側古典雙線即時預覽抽屜（預設收合） ==================== */}
        {isPreviewDrawerOpen && (
          <aside
            data-testid="pc-live-preview-drawer"
            className="w-full xl:w-[380px] shrink-0 xl:sticky xl:top-4 space-y-2"
          >
            <div className="flex items-center justify-between px-1 text-t11 font-bold" style={{ color: theme.textMuted }}>
              <span className="flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                預覽
              </span>
              <span className="flex items-center gap-3">
                <button
                  type="button"
                  data-testid="pc-preview-drawer-print"
                  onClick={() => setIsCardPreviewModalOpen(true)}
                  className="underline hover:opacity-80 cursor-pointer"
                >
                  列印
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreviewDrawerOpen(false)}
                  className="underline hover:opacity-80 cursor-pointer"
                >
                  收合
                </button>
              </span>
            </div>
            <CharacterClassicPreviewCard
              character={character}
              stats={stats}
              theme={theme}
              mainHandLabel={mainHandLabel}
              offHandLabel={offHandLabel}
              armorLabel={armorLabel}
              accessoryLabel={accessoryLabel}
              mainWeaponEval={mainWeaponEval}
            />
          </aside>
        )}
      </div>

      {/* Character Card View Modal（抽成元件，跑團面板也能開同一個） */}
      <CharacterPreviewModal
        isOpen={isCardPreviewModalOpen}
        onClose={() => setIsCardPreviewModalOpen(false)}
        character={character}
        stats={stats}
        theme={theme}
        themeId={themeId}
        showToast={showToast}
        closeLabel="返回編輯"
        secondaryAction={onEnterPlayMode ? { label: '開始跑團', onClick: onEnterPlayMode } : null}
        onAvatarClick={() => {
          setIsCardPreviewModalOpen(false);
          setActiveTab(1);
        }}
      />


      {/* Starter Presets Modal */}
      <StarterPresetsModal
        isOpen={isPresetsModalOpen}
        onClose={() => setIsPresetsModalOpen(false)}
        theme={theme}
        onApply={handleApplyPreset}
      />

      {/* Validation Checklist Drawer / Modal */}
      <JRPGModal
        isOpen={isValidationModalOpen}
        onClose={() => setIsValidationModalOpen(false)}
        title="檢查結果"
        maxWidth="max-w-lg"
        theme={theme}
        actionButtons={
          <JRPGButton
            variant="primary"
            size="sm"
            onClick={() => setIsValidationModalOpen(false)}
          >
            關閉
          </JRPGButton>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-[#6b5a4b] leading-relaxed -mt-1">
            「<strong>必須修正</strong>」要補完才能完成創角；「<strong>提醒</strong>」只是建議，不補也能玩。
          </p>

          <div className="space-y-2">
            {validation.warnings.map((w, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setActiveTab(w.step);
                  setIsValidationModalOpen(false);
                }}
                className={`p-3 rounded border text-xs flex items-center justify-between gap-3 cursor-pointer transition-all shadow-sm ${
                  w.type === 'error'
                    ? 'border-[#8c2d36]/50 bg-[#f9f5eb] text-[#8c2d36]'
                    : 'border-[#d6c7ab] bg-[#f9f5eb] text-[#3c2415]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {w.type === 'error' ? (
                    <GiHazardSign className="w-4 h-4 text-[#8c2d36] shrink-0" />
                  ) : (
                    <Info className="w-4 h-4 text-[#6b5a4b] shrink-0" />
                  )}
                  {/* 每一列都要自己說「我擋不擋定稿」——
                      以前整份清單長得一樣，玩家只能從顏色猜（而兩種顏色都是深紅）。 */}
                  <span
                    className={`text-t10 font-bold px-1 py-0.5 rounded shrink-0 ${
                      w.type === 'error'
                        ? 'bg-[#8c2d36] text-[#fffdf9]'
                        : 'bg-[#e8dcc4] text-[#6b5a4b]'
                    }`}
                  >
                    {w.type === 'error' ? '必須修正' : '提醒'}
                  </span>
                  <span>{w.message}</span>
                </div>
                <span className="font-bold underline shrink-0 text-t11">去第 {w.step} 步 ➔</span>
              </div>
            ))}

            {validation.warnings.length === 0 && (
              <div
                className="p-4 rounded border text-center text-xs font-bold flex items-center justify-center gap-2"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.border, color: theme.textDark }}
              >
                <GiCheckMark className="w-5 h-5" style={{ color: theme.accent }} />
                <span>都填好了，可以完成創角。</span>
              </div>
            )}
          </div>
        </div>
      </JRPGModal>

      {/* Official Identity Tables Inspiration Modal */}
      <IdentityTablesModal
        isOpen={isIdentityModalOpen}
        onClose={() => setIsIdentityModalOpen(false)}
        onSelectIdentity={(idStr) => updateField('identity', idStr)}
        currentIdentity={character.identity || ''}
        theme={theme}
      />
    </div>
  );
}
