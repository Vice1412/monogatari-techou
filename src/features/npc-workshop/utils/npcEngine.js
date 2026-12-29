import {
  DAMAGE_TYPES,
  ROLES_DATA,
  VILLAIN_TIERS,
  syncLevelPassives,
  SPECIES_DATA,
  stripLegacySentinel
} from '../data';
import { CUSTOM_WEAPON_CATEGORIES } from '../../character-sheet/data/customWeapons';
// 攻擊欄位的「選單 vs 寫死值」規則只有一份實作（2026-10-22，見 `docs/decisions.md` §BR）。
// 這裡只用到 `unfreezeAttackField`，且 `attackDisplay.js` 不 import 任何模組，無循環依賴。
import { unfreezeAttackField } from './attackDisplay';

/** 承壓與力竭選用規則（Bestiary Vol. 1 p.346）：施壓點共用核心十種武器類別單一來源。 */
export const PRESSURE_WEAPON_CATEGORIES = CUSTOM_WEAPON_CATEGORIES;

export const normalizePressurePoints = (list) => {
  if (!Array.isArray(list)) return [];
  const valid = new Set(PRESSURE_WEAPON_CATEGORIES);
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (typeof item === 'string' && valid.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
};

export const recommendedPressureCount = (rank) => {
  if (rank === '精英') return 2;
  if (rank === '冠位') return 4;
  return 0;
};

export const togglePressurePoint = (list, category) => {
  const current = normalizePressurePoints(list);
  if (!PRESSURE_WEAPON_CATEGORIES.includes(category)) return current;
  return current.includes(category)
    ? current.filter((c) => c !== category)
    : [...current, category];
};

/**
 * 舊版語意哨兵（U+26A1）。
 * 僅供遷移舊存檔使用；以跳脫序列表示，原始碼中不出現 Emoji 字面量（GEMINI.md 規則一軌道 3）。
 */
const LEGACY_OFFENSIVE_SENTINEL = '\u26A1';

// Bestiary Vol. 1 Quick Assembly (印刷 p.28) 明文：Minor / Heavy / Massive 依 NPC 等級決定。
export const getDynamicValues = (npcLevel, _partyLevel = 5) => {
  const nl = parseInt(npcLevel) || 5;

  let tier = 0;
  if (nl >= 40) tier = 2;
  else if (nl >= 20) tier = 1;

  let small, large, massive;
  if (tier === 0) { small = 10; large = 30; massive = 40; }
  else if (tier === 1) { small = 20; large = 40; massive = 60; }
  else { small = 30; large = 50; massive = 80; }

  const conditionLarge = nl >= 30 ? large : small;
  const attritionHp = nl >= 30 ? 10 : 5;
  const attritionMp = nl >= 30 ? 20 : 10;
  const tempDef = 12 + Math.floor(nl / 20);

  return {
    '[少量]': small,
    '[大量]': large,
    '[巨量]': massive,
    '[條件大量]': conditionLarge,
    '[消耗戰HP]': attritionHp,
    '[消耗戰MP]': attritionMp,
    '[臨時防禦]': tempDef,
    '[碾壓傷害]': nl >= 30 ? 30 : 20
  };
};

export const hasNumericOverride = (val) => (
  val !== undefined && val !== null && val !== '' && Number.isFinite(Number(val))
);

export const getInitialAffinities = () => {
  const init = {};
  DAMAGE_TYPES.forEach(type => { init[type] = 'normal'; });
  return init;
};

/**
 * 切換物種時合併手動相性：保留與新物種固定相性不衝突的手動設定，
 * 只清除會被新物種覆蓋的屬性（避免重複計算額度）。
 */
export const mergeAffinitiesOnSpeciesChange = (currentAffinities, nextSpeciesId, nextSpeciesConfig = { selectedBenefits: [] }) => {
  const merged = getInitialAffinities();
  const nextSpecAffs = getSpeciesAffinities(nextSpeciesId, nextSpeciesConfig);
  DAMAGE_TYPES.forEach((type) => {
    const manual = currentAffinities?.[type];
    const spec = nextSpecAffs[type];
    if (spec && spec !== 'normal') {
      merged[type] = 'normal';
    } else if (manual && manual !== 'normal') {
      merged[type] = manual;
    }
  });
  return merged;
};

// ── 物種相性（唯一實作）──────────────────────────────────────────────
// 2026-10-21 階段 11 裁定：本檔這一份為準，`NPCWorkshop.jsx` 原本自帶的本地版已刪除。
// 兩份的差別只有「不死 b1」一處，而**差錯的是原本這一份**（把固定換暗寫成了讀
// `sp_undead_abs_choice`），詳見下方 `sp_undead` 分支的註解。
export const getSpeciesAffinities = (sid, sCfg) => {
  const affs = {};
  if (!sid || !sCfg) return affs;
  const sBenefits = sCfg.selectedBenefits || [];

  if (sid === 'sp_construct') {
    affs['土'] = 'res';
    affs['毒'] = 'imm';
    if (sCfg.sp_construct_extra_vul && sCfg.sp_construct_extra_vul !== '無') {
      affs[sCfg.sp_construct_extra_vul] = 'vul';
    }
  }

  if (sid === 'sp_demon') {
    const res = Array.isArray(sCfg.sp_demon_resists) ? sCfg.sp_demon_resists : (sCfg.sp_demon_resists ? [sCfg.sp_demon_resists] : []);
    res.forEach(t => { affs[t] = 'res'; });
    if (sBenefits.includes('b1') && sCfg.sp_demon_abs_choice) {
      affs[sCfg.sp_demon_abs_choice] = 'abs';
    }
  }

  if (sid === 'sp_element') {
    affs['毒'] = 'imm';
    if (sCfg.sp_element_immune) affs[sCfg.sp_element_immune] = 'imm';
    if (sCfg.sp_element_extra_vul && sCfg.sp_element_extra_vul !== '無') {
      affs[sCfg.sp_element_extra_vul] = 'vul';
    }
    if (sBenefits.includes('b1') && sCfg.sp_element_abs_choice) {
      if (sCfg.sp_element_abs_choice === '連結於免疫') {
        if (sCfg.sp_element_immune) affs[sCfg.sp_element_immune] = 'abs';
      } else {
        affs[sCfg.sp_element_abs_choice] = 'abs';
      }
    }
  }

  if (sid === 'sp_humanoid') {
    if (sCfg.sp_humanoid_weakness) affs[sCfg.sp_humanoid_weakness] = 'vul';
    if (sBenefits.includes('b1')) {
      const res = sCfg.sp_humanoid_resists || [];
      res.forEach(t => { affs[t] = 'res'; });
    }
  }

  if (sid === 'sp_monster') {
    if (sBenefits.includes('b1')) {
      const res = sCfg.sp_monster_resists || [];
      res.forEach(t => { affs[t] = 'res'; });
    }
  }

  if (sid === 'sp_plant') {
    if (sCfg.sp_plant_weakness) affs[sCfg.sp_plant_weakness] = 'vul';
    if (sBenefits.includes('b2')) {
      const res = sCfg.sp_plant_resists || [];
      res.forEach(t => { affs[t] = 'res'; });
    }
  }

  if (sid === 'sp_undead') {
    affs['光'] = 'vul';
    affs['暗'] = 'imm';
    affs['毒'] = 'imm';
    if (sCfg.sp_undead_extra_vul && sCfg.sp_undead_extra_vul !== '無') affs[sCfg.sp_undead_extra_vul] = 'vul';
    // b1 的原文（`data/speciesData.js:163`）是「將對暗傷害的免疫替換為對暗傷害的吸收」——
    // 固定換「暗」，沒有選擇項。這裡原本寫成 `sCfg.sp_undead_abs_choice`，
    // 而不死物種根本沒有這個 key（物種資料與 UI 都沒有），於是選了 b1 之後
    // 卡面（`NPCCardPreview` 走的就是這一份）仍然顯示「免疫」——選了等於沒選。
    // 2026-10-21 階段 11 裁定：以原書為準，固定換暗。
    if (sBenefits.includes('b1')) affs['暗'] = 'abs';
  }

  return affs;
};

export const resolveTemplateVariables = (text, selections, options = {}) => {
  if (!text) return "";
  const { recursionLimit = 3, npcLevel = 5, partyLevel = 5 } = options;

  let resolved = text;

  // Replace dynamic bracket values first (e.g. [少量], [大量], [巨量], [碾壓傷害])
  const dyn = getDynamicValues(npcLevel, partyLevel);
  Object.keys(dyn).forEach(k => {
    resolved = resolved.replaceAll(k, `${dyn[k]}`);
  });

  let loopCount = 0;
  while (resolved.includes('{') && loopCount < recursionLimit) {
    resolved = resolved.replace(/\{([^}]+)\}/g, (match, key) => {
      let val = selections?.[key];
      if (val === undefined || val === "" || (Array.isArray(val) && val.length === 0)) return `[ ___ ]`;
      if (Array.isArray(val)) {
        return val.join(' / ');
      }
      return val;
    });
    loopCount++;
  }
  return resolved;
};

export const calculateNpcBudgets = (npc) => {
  if (!npc) return {
    roleSkills: { max: 0, used: 0 },
    customization: { max: 1, used: 0 },
    bossSkills: { max: 0, used: 0 },
    resistances: { max: 0, used: 0 },
    immunities: { max: 0, used: 0 },
    weaknesses: { min: 1, current: 0 }
  };

  const lvl = parseInt(npc.level) || 5;
  const rank = npc.rank || '士兵';

  // 1. Rank Bonus
  let rankBonus = 0;
  if (rank === '精英') rankBonus = 1;
  else if (rank === '冠位') rankBonus = Math.max(1, parseInt(npc.championMultiplier) || 1);

  // 2. Level Bonus
  let levelBonus = 0;
  if (lvl >= 20) levelBonus += 1;
  if (lvl >= 40) levelBonus += 1;
  if (lvl >= 60) levelBonus += 1;

  // 3. Negative Skill Bonus（工坊存於 selectedNegativeSkills；亦相容舊 skills 內的 negativeSkill）
  const skills = npc.skills || [];
  const selectedNegCount = Array.isArray(npc.selectedNegativeSkills) ? npc.selectedNegativeSkills.length : 0;
  const legacyNegCount = skills.filter(s => s.source === 'negativeSkill' || s.category === 'negative').length;
  const negBonus = selectedNegCount > 0 ? selectedNegCount : (legacyNegCount > 0 ? 1 : 0);

  // 4. Species Bonus（Bestiary Vol. 1 p.70-73：類人 3 選增益已包含額外技能選項，無額外固有 +1；植物額外技能為 b6；野獸／類人／魔獸可選 2 次）
  let speciesBonus = 0;
  const sid = npc.selectedSpeciesId;
  const sBenefits = npc.speciesConfig?.selectedBenefits || [];
  const speciesSkillBenefitIds = {
    sp_beast: 'b5', sp_construct: 'b4', sp_demon: 'b4', sp_element: 'b4',
    sp_humanoid: 'b5', sp_monster: 'b4', sp_plant: 'b6', sp_undead: 'b4'
  };
  const targetSpeciesBenefit = speciesSkillBenefitIds[sid];
  if (targetSpeciesBenefit) {
    speciesBonus = sBenefits.filter(b => b === targetSpeciesBenefit).length;
  }

  // 5. Weakness Bonus（Bestiary Vol. 1 p.29：物理弱點送 1 個額外定位技能，包含物種給予或手動分配）
  const speciesAffs = getSpeciesAffinities(sid, npc.speciesConfig);
  const mergedPhysical = (npc.isFreeModeEnabled && npc.affinities?.['物理'] && npc.affinities['物理'] !== 'normal')
    ? npc.affinities['物理']
    : (speciesAffs['物理'] || npc.affinities?.['物理']);
  const weaknessBonus = mergedPhysical === 'vul' ? 1 : 0;

  const totalRoleSkills = rankBonus + levelBonus + negBonus + speciesBonus + weaknessBonus;

  // Used role skills count（排除自訂能力 source === 'custom'）
  const usedRoleSkills = skills.filter(s =>
    s.source === 'roleSkill' ||
    s.isRoleSkill ||
    (s.category === 'rule' && s.source !== 'custom' && s.source !== 'customization' && s.source !== 'negativeSkill' && s.source !== 'levelPassive' && s.source !== 'bossSkill')
  ).length;

  // Customization
  const usedCustomization = skills.filter(s => s.source === 'customization').length;

  // Boss Skills
  const maxBossSkills = rank === '冠位' ? (1 + (negBonus > 0 ? 1 : 0)) : 0;
  const usedBossSkills = skills.filter(s => s.category === 'boss' || s.source === 'bossSkill').length;

  // Resistances and Immunities
  let maxRes = 0;
  let maxImm = 0;
  if (npc.role === '獵人') {
    if (lvl >= 50) maxRes = 2;
  } else {
    if (lvl >= 10) maxRes = 2;
    if (lvl >= 30) maxImm = 1;
  }

  let usedRes = 0;
  let usedImm = 0;
  let currentVul = 0;

  DAMAGE_TYPES.forEach(type => {
    const userAff = npc.affinities?.[type] || 'normal';
    const specAff = speciesAffs[type];

    if (userAff === 'res' && specAff !== 'res') usedRes++;
    if (userAff === 'imm' && specAff !== 'imm') usedImm++;
    if (userAff === 'vul') currentVul++;
  });

  const requiredVul = npc.role === '暴徒' ? 2 : 1;

  return {
    roleSkills: { max: totalRoleSkills, used: usedRoleSkills },
    customization: { max: 1, used: usedCustomization },
    bossSkills: { max: maxBossSkills, used: usedBossSkills },
    resistances: { max: maxRes, used: usedRes },
    immunities: { max: maxImm, used: usedImm },
    weaknesses: { min: requiredVul, current: currentVul }
  };
};

export const calculateNpcStats = (npc) => {
  if (!npc || !npc.role || !ROLES_DATA[npc.role]) return {};
  const roleData = ROLES_DATA[npc.role];
  const lvlData = roleData.levels[npc.level] || roleData.levels[5];

  const defaultDEX = lvlData.dex || roleData.base.DEX;
  const defaultINS = lvlData.ins || roleData.base.INS;
  const defaultMIG = lvlData.mig || roleData.base.MIG;
  const defaultWLP = lvlData.wlp || roleData.base.WLP;

  const customDice = npc.customDice || {};
  const isFree = npc.isFreeModeEnabled;

  const finalDEX = (isFree && customDice.DEX) ? customDice.DEX : defaultDEX;
  const finalINS = (isFree && customDice.INS) ? customDice.INS : defaultINS;
  const finalMIG = (isFree && customDice.MIG) ? customDice.MIG : defaultMIG;
  const finalWLP = (isFree && customDice.WLP) ? customDice.WLP : defaultWLP;

  const parseDice = d => parseInt(String(d).replace('d', ''), 10) || 8;
  const defMIGVal = parseDice(defaultMIG);
  const effMIGVal = parseDice(finalMIG);
  const defWLPVal = parseDice(defaultWLP);
  const effWLPVal = parseDice(finalWLP);
  const effDEXVal = parseDice(finalDEX);
  const effINSVal = parseDice(finalINS);

  const skills = npc.skills || [];
  // Bestiary Vol. 1 p.28 (The Juggernaut 範例)：暴徒客製化 +10 HP 需於套用精英倍率前先加算
  const isBruteCustHp = (sk) => Boolean(sk && sk.source === 'customization' && (sk.libId === 'brute_cust_0' || sk.id === 'brute_cust_0') && sk.modifiers?.hp);
  const preRankHpBonus = skills.reduce((sum, sk) => (isBruteCustHp(sk) ? sum + sk.modifiers.hp : sum), 0);

  let baseHP = lvlData.hp + (effMIGVal - defMIGVal) * 5 + preRankHpBonus;
  let baseMP = lvlData.mp + (effWLPVal - defWLPVal) * 5;

  // Bestiary Vol. 1 p.28：先攻基準為 (DEX + INS) / 2，隨等級屬性成長與自由模式骰子連動
  const computedBaseInit = Math.floor((effDEXVal + effINSVal) / 2);

  let stats = {
    DEX: finalDEX,
    INS: finalINS,
    MIG: finalMIG,
    WLP: finalWLP,
    HP: baseHP,
    MP: baseMP,
    Init: computedBaseInit,
    Def: effDEXVal + roleData.base.def,
    MDef: effINSVal + roleData.base.mdef,
    Acc: lvlData.acc,
    Dmg: lvlData.dmg,
    MagicAccModifier: 0,
    magicFormula: npc.magicFormula || '[INS + WLP]',
    statusImmunities: [],
    spellList: []
  };

  if (npc.rank === "精英") {
    stats.HP *= 2;
    stats.Init += 2;
  } else if (npc.rank === "冠位") {
    const mult = Math.max(1, parseInt(npc.championMultiplier) || 1);
    stats.HP *= mult;
    stats.MP *= 2;
    stats.Init += mult;
  }

  // Species adjustments
  if (npc.selectedSpeciesId) {
    const sid = npc.selectedSpeciesId;
    const sCfg = npc.speciesConfig || {};
    const sBenefits = sCfg.selectedBenefits || [];

    if (sid === 'sp_beast' && sBenefits.includes('b1')) stats.HP += 10;
    if (sid === 'sp_monster' && sBenefits.includes('b5')) stats.HP += 10;
    if (sid === 'sp_plant' && sBenefits.includes('b1')) stats.HP += 10;

    const mpBenefitIds = {
      sp_beast: ['b2'], sp_demon: ['b2'], sp_element: ['b2'],
      sp_humanoid: ['b2'], sp_monster: ['b2'], sp_plant: ['b3'], sp_undead: ['b2']
    };
    if (mpBenefitIds[sid]?.some(id => sBenefits.includes(id))) stats.MP += 10;

    if (sid === 'sp_plant') stats.statusImmunities.push('眩暈', '動搖', '憤怒');
    if (['sp_construct', 'sp_element', 'sp_undead'].includes(sid)) stats.statusImmunities.push('中毒');

    if (sid === 'sp_construct' && sBenefits.includes('b1')) {
      const chosen = sCfg.sp_construct_imm_status || [];
      chosen.forEach(s => {
        if (s && !stats.statusImmunities.includes(s)) stats.statusImmunities.push(s);
      });
    }
  }

  // Skills passive modifiers
  skills.forEach(skill => {
    if (skill.source === 'levelPassive') {
      if (skill.libId === "sab_p10" && skill.selections) {
        if (skill.selections.bonus === "命中檢定") stats.Acc += 3;
        if (skill.selections.bonus === "施法檢定") stats.MagicAccModifier += 3;
      }
      if (skill.libId === "hun_p10") stats.Acc += 3;
    }
    if (skill.modifiers) {
      if (skill.modifiers.hp && !isBruteCustHp(skill)) stats.HP += skill.modifiers.hp;
      if (skill.modifiers.mp) stats.MP += skill.modifiers.mp;
      if (skill.modifiers.def) stats.Def += skill.modifiers.def;
      if (skill.modifiers.mdef) stats.MDef += skill.modifiers.mdef;
      if (skill.modifiers.init) stats.Init += skill.modifiers.init;
      if (skill.modifiers.magicAcc) stats.MagicAccModifier += skill.modifiers.magicAcc;
    }
    if (skill.selectionsConfig && skill.selections) {
      skill.selectionsConfig.forEach(cfg => {
        const val = skill.selections[cfg.key];
        if (val && cfg.key.startsWith('imm') && !stats.statusImmunities.includes(val) && val !== "無") {
          stats.statusImmunities.push(val);
        }
      });
    }
  });

  // Bestiary Vol. 1 p.69：【狀態束縛】失去且無法獲得眩暈、動搖、緩慢、虛弱之免疫
  const hasStatusBind = (npc.selectedNegativeSkills || []).some(s => s.id === 'ns_8');
  if (hasStatusBind) {
    const blocked = new Set(['眩暈', '動搖', '緩慢', '虛弱']);
    stats.statusImmunities = stats.statusImmunities.filter(st => !blocked.has(st));
  }

  stats.baseStats = {
    HP: stats.HP,
    MP: stats.MP,
    Init: stats.Init,
    Def: stats.Def,
    MDef: stats.MDef
  };

  if (npc.overrideEnabled && npc.overrides) {
    if (hasNumericOverride(npc.overrides.hp)) stats.HP = Number(npc.overrides.hp);
    if (hasNumericOverride(npc.overrides.mp)) stats.MP = Number(npc.overrides.mp);
    if (hasNumericOverride(npc.overrides.init)) stats.Init = Number(npc.overrides.init);
    if (hasNumericOverride(npc.overrides.def)) stats.Def = Number(npc.overrides.def);
    if (hasNumericOverride(npc.overrides.mdef)) stats.MDef = Number(npc.overrides.mdef);
  }

  return stats;
};

export const createNewNPC = () => {
  let initialSkills = ROLES_DATA["暴徒"].defaultSkills.map(s => ({
    ...s,
    id: `${s.id}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    libId: s.id,
    isDefault: true
  }));
  initialSkills = syncLevelPassives("暴徒", 5, initialSkills);

  return {
    id: `npc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: "新創魔獸 / NPC",
    faction: "未分類",
    tags: ["野生魔獸"],
    traits: "兇猛、野性、敏銳",
    story: "",
    tactics: "優先攻擊落單或脆弱的敵人。",
    role: "暴徒",
    level: 5,
    rank: "士兵",
    championMultiplier: 1,
    partyLevel: 5,
    villainTier: "none",
    avatarBase64: null,
    avatarScale: 1,
    avatarFit: 'cover',
    avatarOffsetX: 0,
    avatarOffsetY: 0,
    skills: initialSkills,
    selectedSpeciesId: 'sp_beast',
    speciesConfig: { selectedBenefits: [] },
    overrideEnabled: false,
    overrides: { hp: '', mp: '', init: '', def: '', mdef: '' },
    affinities: getInitialAffinities(),
    pressurePoints: [],
    customDice: {},
    isFreeModeEnabled: false,
    updatedAt: new Date().toISOString()
  };
};

/**
 * 範例 NPC 工廠：回傳 1 隻符合《怪物圖鑑》Lv 5 士兵規則的「森林哥布林」。
 * 供空狀態一鍵載入，讓首次進來的 GM 可以直接體驗預覽卡與戰鬥輪次。
 */
export const createSampleNpc = () => {
  const stamp = `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const brute = ROLES_DATA['暴徒'];
  const defaultSkills = brute.defaultSkills.map((s) => {
    const base = {
      ...s,
      id: `${s.id}_${stamp}`,
      libId: s.id,
      isDefault: true,
      attack: s.attack ? { ...s.attack } : undefined,
    };
    if (s.id === 'b1') {
      base.customName = '生鏽彎刀';
      base.selections = { distance: '近戰', type: '物理' };
    } else if (s.id === 'b2') {
      base.customName = '跳劈重擊';
      base.selections = { type: '物理' };
    }
    return base;
  });

  const custSkillDef = (brute.availableSkills || []).find((s) => s.id === 'brute_cust_1');
  const skillsWithCust = custSkillDef
    ? [
      ...defaultSkills,
      {
        ...custSkillDef,
        id: `${custSkillDef.id}_${stamp}`,
        libId: custSkillDef.id,
        selections: { effect: '普通攻擊造成 5 點額外傷害' },
      },
    ]
    : defaultSkills;

  const syncedSkills = syncLevelPassives('暴徒', 5, skillsWithCust);

  return {
    id: `npc_sample_${stamp}`,
    name: '森林哥布林',
    faction: '範例怪物',
    tags: ['哥布林', '森林'],
    traits: '狡猾、成群行動、熟悉林地',
    story: '棲息在邊境林地的哥布林斥候，擅長借由地形發動突襲並迅速圍攻落單目標。',
    tactics: '優先圍攻落單或防禦偏低的冒險者；陷入危機時依賴壞脾氣強化普通攻擊反撲。',
    role: '暴徒',
    level: 5,
    rank: '士兵',
    championMultiplier: 1,
    partyLevel: 5,
    villainTier: 'none',
    avatarBase64: null,
    avatarScale: 1,
    avatarFit: 'cover',
    avatarOffsetX: 0,
    avatarOffsetY: 0,
    skills: syncedSkills,
    selectedSpeciesId: 'sp_humanoid',
    speciesConfig: {
      selectedBenefits: ['b1', 'b3'],
      sp_humanoid_weakness: '光',
      sp_humanoid_resists: ['土', '毒'],
      sp_humanoid_bg: '森林伏擊',
    },
    overrideEnabled: false,
    overrides: { hp: '', mp: '', init: '', def: '', mdef: '' },
    affinities: { ...getInitialAffinities(), 火: 'vul', 冰: 'vul' },
    pressurePoints: [],
    customDice: {},
    isFreeModeEnabled: false,
    updatedAt: new Date().toISOString(),
  };
};

/**
 * 階段 1 遷移：清除舊存檔中的閃電語意哨兵（U+26A1），改由結構化 `isOffensive` 欄位表達。
 *
 * 舊存檔可能以三種形式攜帶哨兵：
 *   1. 技能名稱（`customName` / `originalName`）
 *   2. 咒語書選項（`spellConfig.options`）與已選咒語（`selectedSpells[].name`）
 *   3. 物種咒語（`speciesConfig.spell` 與 `speciesConfig.spellSelections` 的鍵）
 *
 * 純讀取路徑已由 `stripLegacySentinel` 容忍哨兵，但**名稱等值比較**
 * （如 `stats.spellList.some(s => s.name === spellName)`）必須靠本函式正規化，
 * 否則會產生重複咒語項目。
 *
 * @param {object} npc - NPC 狀態物件（不會被就地修改）
 * @returns {object} 已正規化的新物件
 */
export const migrateSpellSentinel = (npc) => {
  if (!npc || typeof npc !== 'object') return npc;
  const out = { ...npc };
  const hasSentinel = (v) => typeof v === 'string' && v.includes(LEGACY_OFFENSIVE_SENTINEL);

  // 1) 技能：名稱、咒語書選項、已選咒語
  if (Array.isArray(out.skills)) {
    out.skills = out.skills.map((sk) => {
      if (!sk || typeof sk !== 'object') return sk;
      const next = { ...sk };
      const wasOffensive = hasSentinel(next.customName) || hasSentinel(next.originalName);

      if (hasSentinel(next.customName)) next.customName = stripLegacySentinel(next.customName);
      if (hasSentinel(next.originalName)) next.originalName = stripLegacySentinel(next.originalName);

      if (next.spellConfig && Array.isArray(next.spellConfig.options)) {
        next.spellConfig = {
          ...next.spellConfig,
          options: next.spellConfig.options.map((o) => (hasSentinel(o) ? stripLegacySentinel(o) : o))
        };
      }

      if (Array.isArray(next.selectedSpells)) {
        next.selectedSpells = next.selectedSpells.map((sp) => {
          if (typeof sp === 'string') return hasSentinel(sp) ? stripLegacySentinel(sp) : sp;
          if (sp && typeof sp === 'object' && hasSentinel(sp.name)) return { ...sp, name: stripLegacySentinel(sp.name) };
          return sp;
        });
      }

      // 舊資料僅以哨兵表達攻擊性者，補上結構化欄位
      if (wasOffensive) {
        next.spellData = { ...(next.spellData || {}), isOffensive: true };
      }
      return next;
    });
  }

  // 2) 物種設定：咒語選擇與其 selections 的鍵
  if (out.speciesConfig && typeof out.speciesConfig === 'object') {
    const sc = { ...out.speciesConfig };
    Object.keys(sc).forEach((k) => {
      if (hasSentinel(sc[k])) sc[k] = stripLegacySentinel(sc[k]);
    });
    if (sc.spellSelections && typeof sc.spellSelections === 'object') {
      const nextSel = {};
      Object.entries(sc.spellSelections).forEach(([k, v]) => {
        nextSel[hasSentinel(k) ? stripLegacySentinel(k) : k] = v;
      });
      sc.spellSelections = nextSel;
    }
    out.speciesConfig = sc;
  }

  return out;
};

// ── 存檔遷移（唯一實作）──────────────────────────────────────────────
// 2026-10-21 階段 11 裁定：本檔這一份為準，`NPCWorkshop.jsx` 原本自帶的本地版已刪除。
//
// 為什麼要裁定：兩份並存時，同一張卡會依「誰先載入」而遷移成不同形狀——
// 工坊走本地版（補齊形狀、修舊技能 id、補齊定位預設技能），戰鬥房間走這一份（只補
// `affinities`／`customDice`／`villainTier`）。於是 `skills: undefined` 的壞卡在工坊裡
// 打得開，被 `CombatTracker` 載到就是 `reading 'map'`。這與 `getDynamicValues` 那次
// 收斂（見 `NPCWorkshop.jsx:73`）是同一個病：**測試綠燈只保證被測到的那一份正確。**
//
// 取捨：以本地版為主體（它才是 2026-10-21 階段 10 補過形狀保證的那一份），
// 併入本檔原本多出來的三件事——`!npc` 回傳全新卡、補 `id`、`faction` 預設「未分類」。
export const migrateNpcState = (npc) => {
  if (!npc || typeof npc !== 'object') return createNewNPC();
  const migrated = migrateSpellSentinel({ ...npc });

  // 0. 形狀保證（2026-10-21，階段 10）。
  //    舊檔、手改過的備份檔、被外部工具截斷的卡都可能缺欄位，或把陣列存成 null。
  //    以前這裡只補 `affinities` 與 `customDice`，於是 `skills: undefined` 一路活到
  //    編輯頁的 `.map`，一按「編輯」就是全頁 ErrorBoundary，而訊息只寫
  //    「Cannot read properties of undefined (reading 'map')」——看不出是哪張卡、哪個欄位。
  //    這裡只補型別、不動既有的合法值；補完之後下游才敢用 `.map`／`.filter`。
  const asArray = (v) => (Array.isArray(v) ? v : []);
  const asObject = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  ['skills', 'linkedNpcs', 'selectedNegativeSkills', 'selectedBossSkills', 'customRules', 'tags']
    .forEach((k) => { migrated[k] = asArray(migrated[k]); });
  ['speciesConfig', 'customDice', 'attributes'].forEach((k) => { migrated[k] = asObject(migrated[k]); });
  migrated.overrides = { hp: '', mp: '', init: '', def: '', mdef: '', ...asObject(migrated.overrides) };
  // 舊存檔的 overrides 預設為全 0（未啟用覆寫）；僅在未啟用時清回空字串，避免開啟覆寫開關時瞬間歸零
  if (!migrated.overrideEnabled) {
    ['hp', 'mp', 'init', 'def', 'mdef'].forEach((k) => {
      if (migrated.overrides[k] === 0) migrated.overrides[k] = '';
    });
  }
  ['name', 'traits', 'story', 'tactics', 'faction'].forEach((k) => {
    if (typeof migrated[k] !== 'string') migrated[k] = k === 'name' ? DEFAULT_NPC_NAME : '';
  });
  // 職業與等級是整份面板的索引鍵：認不得的職業會讓右側每一步都讀到 undefined。
  // 但**只補缺、不改寫既有的值**——`role` 是字串就原樣留著，即使本版不認識它。
  // （`tests/npcWorkshop.test.mjs` G 段有一條「未知定位仍可遷移」在守這件事；
  //  真正該修的是渲染端：`case 4` 的兩個 `ROLES_DATA[state.role].availableSkills`
  //  已於 2026-10-21 階段 11 改成 `?.` ＋ 空陣列回退，所以未知定位不再崩頁。）
  if (typeof migrated.role !== 'string' || !migrated.role) migrated.role = '暴徒';
  const lv = Number(migrated.level);
  if (!Number.isFinite(lv) || lv <= 0) migrated.level = 5;
  if (!migrated.rank) migrated.rank = '士兵';

  if (!migrated.id) migrated.id = `npc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  if (!migrated.faction) migrated.faction = "未分類";
  if (!migrated.affinities) migrated.affinities = getInitialAffinities();
  else if (typeof migrated.affinities.vulnerabilities === 'string') migrated.affinities = getInitialAffinities();
  migrated.pressurePoints = normalizePressurePoints(migrated.pressurePoints);
  if (!migrated.villainTier) migrated.villainTier = "none";
  if (migrated.avatarScale === undefined) migrated.avatarScale = 1;
  if (!migrated.avatarFit) migrated.avatarFit = 'cover';
  if (migrated.avatarOffsetX === undefined) migrated.avatarOffsetX = 0;
  if (migrated.avatarOffsetY === undefined) migrated.avatarOffsetY = 0;

  if (migrated.role && ROLES_DATA[migrated.role]) {
    // 1. Repair: Ensure skills that look like defaults (legacy) have libId and isDefault
    migrated.skills = migrated.skills.map((s) => {
      // Legacy skills might have id 'b1', 'b2' but no libId or isDefault flag
      if (s && !s.libId && s.id && /^[bhmu][1-9]$/.test(s.id)) {
        return { ...s, libId: s.id, isDefault: true };
      }
      return s;
    }).filter((s) => s && typeof s === 'object');

    // 2. Sync level passives
    migrated.skills = syncLevelPassives(migrated.role, migrated.level || 5, migrated.skills);

    // 3. Ensure all default skills for current role exist
    ROLES_DATA[migrated.role].defaultSkills.forEach((ds) => {
      if (!migrated.skills.some((s) => s.libId === ds.id)) {
        migrated.skills.push({ ...ds, id: `${ds.id}_${Date.now()}`, libId: ds.id, isDefault: true });
      }
    });

    // 4. Final safety: Deduplicate default skills by libId (keep the first one found)
    const seenLibIds = new Set();
    migrated.skills = migrated.skills.filter((s) => {
      if (s.libId && /^[bhmu][1-9]$/.test(s.libId)) {
        if (seenLibIds.has(s.libId)) return false;
        seenLibIds.add(s.libId);
      }
      return true;
    });
  }

  // 5. 清掉舊版「凍結」在資料裡的攻擊欄位（2026-10-22，見 `docs/decisions.md` §BR／§BU）。
  //    舊版編輯面板會把字面值寫進 `attack.distance`／`formula`／`type`，那個值之後
  //    永遠蓋掉卡片選單——使用者看到的是「選了屬性卻不跟著、存檔後鎖死」。
  //    顯示端（`resolveAttack`）早就以選單為準，所以這一步**不改變任何畫面**，
  //    只是把資料清乾淨，免得下一個人打開備份檔還以為那裡的值有意義。
  //
  //    ※ 刻意比存檔路徑**保守**：只在「該欄位確實有選值」時才還原成 `{key}`。
  //      若選單是空的（例：使用者從沒選過距離），寫死的 `近戰` 是畫面上唯一的值，
  //      把它換成佔位符會讓卡片從「近戰」變成「待配置項目」——那是**畫面退化**，
  //      不是清理。存檔路徑不設這個條件，因為那是使用者自己按的動作，而且編輯面板
  //      就擺著一個空白的「選擇」下拉，狀態是可見的。
  migrated.skills = migrated.skills.map((s) => {
    if (!s || !s.attack || !Array.isArray(s.selectionsConfig)) return s;
    const next = { ...s.attack };
    let changed = false;
    ['distance', 'formula', 'type'].forEach((key) => {
      const picked = s.selections?.[key];
      if (picked === undefined || picked === null || picked === '') return;
      const unfrozen = unfreezeAttackField(s.attack[key], key, s.selectionsConfig);
      if (unfrozen !== s.attack[key]) {
        next[key] = unfrozen;
        changed = true;
      }
    });
    return changed ? { ...s, attack: next } : s;
  });

  return migrated;
};

// Convert NPC to Combatant specification for Combat Room
/**
 * 名冊 NPC 上場時的終結點（核心 p.101：反派不能自行補回終結點，只有升級時重滿）。
 * 衝突結束時剩下的點數會存回名冊（ultimaRemaining ＋ 當時的反派等級 ultimaTier）；
 * 反派等級沒變就照存下的數字，等級被改過或從沒存過則滿格。
 */
export const resolveStoredUltima = (npc, villainTier, maxUltima) => {
  const stored = Number(npc?.ultimaRemaining);
  if (npc?.ultimaRemaining === undefined || npc?.ultimaRemaining === null || !Number.isFinite(stored)) return maxUltima;
  if (npc?.ultimaTier !== villainTier) return maxUltima;
  return Math.max(0, Math.min(maxUltima, Math.floor(stored)));
};

export const exportNpcToCombatant = (npc) => {
  const stats = calculateNpcStats(npc);
  const maxHp = stats.HP || 50;
  const maxMp = stats.MP || 30;
  const rank = npc.rank || '士兵';
  const championMultiplier = rank === '冠位'
    ? Math.max(1, parseInt(npc.championMultiplier, 10) || 1)
    : 1;
  const turnsMax = rank === '精英' ? 2 : rank === '冠位' ? championMultiplier : 1;
  const pressureMax = rank === '精英' ? 4 : rank === '冠位' ? (2 + championMultiplier * 2) : 0;
  const villainTier = VILLAIN_TIERS[npc.villainTier] ? npc.villainTier : 'none';
  const maxUltima = VILLAIN_TIERS[villainTier]?.up || 0;

  // Species-derived affinities merge
  const speciesAffs = getSpeciesAffinities(npc.selectedSpeciesId, npc.speciesConfig);
  const finalAffs = { ...npc.affinities, ...speciesAffs };

  const baseAttrs = {
    dex: parseInt(String(stats.DEX).replace('d', ''), 10) || 8,
    ins: parseInt(String(stats.INS).replace('d', ''), 10) || 8,
    mig: parseInt(String(stats.MIG).replace('d', ''), 10) || 8,
    wlp: parseInt(String(stats.WLP).replace('d', ''), 10) || 8
  };

  return {
    instanceId: `comb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    sourceId: npc.id,
    sourceType: 'npc',
    name: npc.name || 'NPC',
    avatar: npc.avatarBase64 || null,
    faction: npc.faction && npc.faction !== '未分類' ? npc.faction : '敵方',
    level: npc.level || 5,
    rank,
    championMultiplier,
    villainTier,
    ultimaPoints: {
      current: resolveStoredUltima(npc, villainTier, maxUltima),
      max: maxUltima
    },
    role: npc.role || '暴徒',
    species: npc.selectedSpeciesId ? (SPECIES_DATA.find(s => s.id === npc.selectedSpeciesId)?.name || '未知') : '無',
    traits: npc.traits || '',
    hp: {
      current: maxHp,
      max: maxHp,
      crisisThreshold: Math.floor(maxHp / 2)
    },
    mp: {
      current: maxMp,
      max: maxMp
    },
    baseAttributes: { ...baseAttrs },
    attributes: { ...baseAttrs },
    defense: stats.Def ?? 8,
    magicDefense: stats.MDef ?? 8,
    defOverridden: Boolean(npc.overrideEnabled && hasNumericOverride(npc.overrides?.def)),
    mdefOverridden: Boolean(npc.overrideEnabled && hasNumericOverride(npc.overrides?.mdef)),
    initiative: stats.Init ?? 0,
    turnsMax,
    turnsRemaining: turnsMax,
    hasActed: false,
    statusEffects: {
      slow: false,
      dazed: false,
      weak: false,
      shaken: false,
      enraged: false,
      poisoned: false
    },
    statusImmunities: stats.statusImmunities || [],
    affinities: finalAffs,
    pressurePoints: normalizePressurePoints(npc.pressurePoints),
    pressureClock: {
      filled: 0,
      max: pressureMax
    },
    isStaggered: false,
    isGuarding: false,
    coveringId: null,
    isFlying: false,
    tempTags: [],
    revealTier: 0,
    revealedAffinities: {},
    revealedPressurePoints: {},
    defeatedState: null,
    skills: (npc.skills || [])
      .filter(sk => sk && sk.source !== 'levelPassive' && !sk.hideInPreview)
      .map(sk => ({
        id: sk.id,
        name: (sk.customName && sk.customName.trim()) || sk.originalName || sk.name || sk.skillName || '招式',
        category: sk.category || 'attack',
        desc: sk.customDesc !== undefined ? sk.customDesc : (sk.originalDesc || sk.attack?.extra || sk.desc || ''),
        isRevealed: false
      })),
    rawNpcData: npc
  };
};

/**
 * 自訂能力上下排序（純函式）。只在 custom_ 技能之間交換相對位置，不動其他技能。
 */
export const moveCustomSkill = (skills, targetId, direction) => {
  if (!Array.isArray(skills)) return [];
  const customIndices = [];
  skills.forEach((s, idx) => {
    if (s && typeof s.id === 'string' && s.id.startsWith('custom_')) {
      customIndices.push(idx);
    }
  });
  const pos = customIndices.findIndex(idx => skills[idx].id === targetId);
  if (pos === -1) return skills;
  const swapPos = direction === 'up' ? pos - 1 : pos + 1;
  if (swapPos < 0 || swapPos >= customIndices.length) return skills;
  const next = [...skills];
  const a = customIndices[pos];
  const b = customIndices[swapPos];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
};

/**
 * 自訂能力複製（純函式）。插入於原項目正後方，名稱附加「（副本）」。
 */
export const duplicateCustomSkill = (skills, targetId) => {
  if (!Array.isArray(skills)) return [];
  const idx = skills.findIndex(s => s && s.id === targetId);
  if (idx === -1) return skills;
  const orig = skills[idx];
  const baseName = (orig.customName || orig.originalName || '自訂能力').trim();
  const copyName = `${baseName}（副本）`;
  const clone = JSON.parse(JSON.stringify(orig));
  clone.id = `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  clone.originalName = copyName;
  clone.customName = copyName;
  clone.source = 'custom';
  const next = [...skills];
  next.splice(idx + 1, 0, clone);
  return next;
};

/**
 * 自訂能力事後切換分類（純函式）。切換至 attack / spell 時自動補齊預設結構。
 */
export const convertSkillCategory = (skill, newCategory) => {
  if (!skill || skill.category === newCategory) return skill;
  const next = { ...skill, category: newCategory };
  if (newCategory === 'attack') {
    next.attack = skill.attack || {
      distance: '近戰',
      formula: '[DEX + MIG]',
      baseDmg: 5,
      type: '物理',
      extra: skill.customDesc || skill.originalDesc || ''
    };
    delete next.spellData;
  } else if (newCategory === 'spell') {
    next.spellData = skill.spellData || {
      mp: '10',
      baseMp: '10',
      targetType: '一個生物',
      maxTargets: '3',
      target: '一個生物',
      duration: '瞬發',
      isOffensive: false
    };
    delete next.attack;
  } else {
    delete next.attack;
    delete next.spellData;
  }
  return next;
};

/**
 * 計算自由模式下「目前實際偏離原書」的項目摘要（純函式，供常駐橫幅使用）。
 */
export const getFreeModeDeviations = (npc, opts = {}) => {
  if (!npc || !npc.isFreeModeEnabled) return [];
  const items = [];
  const diceCount = Object.values(npc.customDice || {}).filter(Boolean).length;
  if (diceCount > 0) items.push(`體質骰子 ${diceCount} 項`);

  const ovCount = npc.overrideEnabled
    ? ['hp', 'mp', 'init', 'def', 'mdef'].filter(k => hasNumericOverride(npc.overrides?.[k])).length
    : 0;
  if (ovCount > 0) items.push(`手動覆寫 ${ovCount} 項`);

  const speciesAffs = getSpeciesAffinities(npc.selectedSpeciesId, npc.speciesConfig);
  const overriddenSpeciesAffCount = Object.entries(speciesAffs).filter(([type, spVal]) => {
    const manual = npc.affinities?.[type];
    return manual && manual !== 'normal' && manual !== spVal;
  }).length;
  if (overriddenSpeciesAffCount > 0) items.push(`覆寫物種相性 ${overriddenSpeciesAffCount} 項`);

  if (opts.overBudgetSkillCount > 0) items.push(`超額技能 ${opts.overBudgetSkillCount} 項`);
  if (opts.overBudgetAffinityCount > 0) items.push(`超額相性 ${opts.overBudgetAffinityCount} 項`);
  if (opts.overSpeciesBenefitCount > 0) items.push(`超額物種增益 ${opts.overSpeciesBenefitCount} 項`);

  return items;
};

/**
 * 複製 NPC 檔案庫條目（純函式）。產生新 ID 與「（副本）」名稱，供檔案庫卡片一鍵複製使用。
 */
export const duplicateNpcRecord = (npc) => {
  if (!npc) return null;
  const clone = JSON.parse(JSON.stringify(npc));
  const baseName = (clone.name || DEFAULT_NPC_NAME).trim();
  clone.id = `npc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  clone.name = `${baseName}（副本）`;
  clone.updatedAt = new Date().toISOString();
  return clone;
};

/**
 * 計算 NPC 檔案庫卡片摘要（純函式）：核心數值、最終弱點清單、物種名稱。
 */
export const getNpcCardSummary = (npc) => {
  if (!npc) return { stats: { HP: 0, MP: 0, Init: 0, Def: 0, MDef: 0 }, vulnerabilities: [], speciesName: '' };
  const stats = calculateNpcStats(npc);
  const speciesAffs = getSpeciesAffinities(npc.selectedSpeciesId, npc.speciesConfig);
  const vulnerabilities = DAMAGE_TYPES.filter(type => {
    const manual = npc.affinities?.[type];
    const sp = speciesAffs[type];
    const eff = npc.isFreeModeEnabled
      ? (manual && manual !== 'normal' ? manual : (sp || 'normal'))
      : (sp || manual || 'normal');
    return eff === 'vul';
  });
  const speciesObj = SPECIES_DATA.find(s => s.id === npc.selectedSpeciesId);
  return {
    stats,
    vulnerabilities,
    speciesName: speciesObj ? speciesObj.name : '',
  };
};

/**
 * 新 NPC 的預設名字（2026-12-09 GM 裁定由「未知實體」改為「未命名 NPC」）。
 * 舊存檔與舊版預設值仍然算「還沒取名」，所以判斷一律走 isPlaceholderNpcName。
 */
export const DEFAULT_NPC_NAME = '未命名 NPC';
const PLACEHOLDER_NPC_NAMES = [DEFAULT_NPC_NAME, '未知實體', '未命名實體', '新怪物'];
export const isPlaceholderNpcName = (name) => {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  return !trimmed || PLACEHOLDER_NPC_NAMES.includes(trimmed);
};

/**
 * 計算 NPC 構築 6 步進度副標與「完整度自檢」提醒（純函式，對齊 Bestiary Vol. 1 p.27 順序）。
 */
export const getNpcCompletenessChecks = (npc, ctx = {}) => {
  if (!npc) return { reminders: [], stepMeta: {} };
  const {
    usedRoleSkills = 0,
    maxRoleSkills = 0,
    usedSpells = 0,
    maxSpells = 0,
    totalVulCount = 0,
  } = ctx;

  const speciesObj = SPECIES_DATA.find(s => s.id === npc.selectedSpeciesId);
  const customCount = (npc.skills || []).filter(s => s && typeof s.id === 'string' && s.id.startsWith('custom_')).length;
  const bossCount = (npc.selectedBossSkills || []).length;
  const negCount = (npc.selectedNegativeSkills || []).length;
  const hasRealName = !isPlaceholderNpcName(npc.name);
  const hasTactics = Boolean(npc.tactics && npc.tactics.trim());

  const reminders = [];
  if (!npc.selectedSpeciesId) {
    reminders.push({ step: 5, text: '尚未選擇物種（卡片將不含物種抗性）。' });
  }
  if (!npc.isFreeModeEnabled && totalVulCount === 0) {
    reminders.push({ step: 3, text: 'Quick Assembly 建議至少設定 1 項弱點。' });
  }
  const remainSkills = maxRoleSkills - usedRoleSkills;
  if (remainSkills > 0) {
    reminders.push({ step: 3, text: `尚餘 ${remainSkills} 項定位技能額度未使用。` });
  }
  const remainSpells = maxSpells - usedSpells;
  if (remainSpells > 0) {
    reminders.push({ step: 3, text: `尚餘 ${remainSpells} 項咒語容量未使用。` });
  }
  if (!hasRealName || !hasTactics) {
    reminders.push({ step: 6, text: '建議於第 6 步補上專屬名稱與戰術輪替。' });
  }

  const step3Parts = [];
  if (maxRoleSkills > 0) step3Parts.push(`技能 ${usedRoleSkills}/${maxRoleSkills}`);
  if (customCount > 0) step3Parts.push(`自訂 ${customCount}`);
  const step3Sub = step3Parts.length > 0 ? step3Parts.join('・') : '相性與基本攻擊';
  const step3Warn = (!npc.isFreeModeEnabled && totalVulCount === 0) || remainSkills > 0 || remainSpells > 0;

  const step4Parts = [];
  if (npc.rank === '冠位') step4Parts.push(`冠位 ${bossCount} 項`);
  if (negCount > 0) step4Parts.push(`負面 ${negCount} 項`);
  const step4Sub = step4Parts.length > 0 ? step4Parts.join('・') : '選配';

  const stepMeta = {
    1: { sub: npc.role || '未選擇', status: npc.role ? 'done' : 'warn' },
    2: { sub: `Lv.${npc.level || 5} ${npc.rank || '小兵'}`, status: 'done' },
    3: { sub: step3Sub, status: step3Warn ? 'warn' : 'done' },
    4: { sub: step4Sub, status: 'done' },
    5: { sub: speciesObj ? speciesObj.name : '尚未選擇', status: speciesObj ? 'done' : 'warn' },
    6: { sub: hasRealName && hasTactics ? '已完成定型' : '建議補充名稱／戰術', status: hasRealName && hasTactics ? 'done' : 'warn' },
  };

  return { reminders, stepMeta };
};

/**
 * 產生步驟 3 地鐵站點進度條的動態站點清單（純函式）。
 * 只包含當前 NPC 用得到的站點：嚴謹模式無「自由數值」，無咒語書時無「咒語書」。
 */
export const buildStep3Stations = ({
  isFreeMode = false,
  hasSpellbooks = false,
  usedRoleSkills = 0,
  maxRoleSkills = 0,
  usedSpells = 0,
  maxSpells = 0,
  vulCount = 0,
  customCount = 0,
} = {}) => {
  const list = [];
  if (isFreeMode) {
    list.push({ id: 'free-stats', label: '自由數值', meta: '' });
  }
  list.push({ id: 'villain', label: '反派', meta: '' });
  list.push({ id: 'affinities', label: '相性', meta: vulCount > 0 ? `弱${vulCount}` : '' });
  list.push({ id: 'attacks', label: '基礎攻擊', meta: '' });
  list.push({
    id: 'skills',
    label: '定位技能',
    meta: maxRoleSkills > 0 ? `${usedRoleSkills}/${maxRoleSkills}` : '',
  });
  if (hasSpellbooks) {
    list.push({
      id: 'spells',
      label: '咒語書',
      meta: maxSpells > 0 ? `${usedSpells}/${maxSpells}` : '',
    });
  }
  list.push({
    id: 'custom',
    label: '自訂能力',
    meta: customCount > 0 ? `${customCount}` : '',
  });
  return list;
};

/**
 * 依捲動位置決定步驟 3 目前亮起的站點 ID（純函式，供 scroll-spy 使用）。
 */
export const resolveActiveStep3Station = (stationOffsets, scrollTop, threshold = 110) => {
  if (!Array.isArray(stationOffsets) || stationOffsets.length === 0) return '';
  let activeId = stationOffsets[0].id;
  for (const st of stationOffsets) {
    if (st.offsetTop <= scrollTop + threshold) {
      activeId = st.id;
    } else {
      break;
    }
  }
  return activeId;
};
