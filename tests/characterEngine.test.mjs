/**
 * 角色卡數值引擎測試（characterEngine.js）。
 *
 * 執行：
 *   npx esbuild tests/characterEngine.test.mjs --bundle --platform=node --format=esm \
 *     --outfile=.test-build/characterEngine.mjs --log-level=warning && node .test-build/characterEngine.mjs
 *
 * 全部期望值取自官方英文 Core Rulebook v1.1（印刷頁碼 p.163-164；PDF = 印刷 + 2），逐字引用：
 *
 * - 最大 HP："Your maximum Hit Points are equal to your total character level
 *            + five times your character's base Might die size."
 * - 危機："Your Crisis score is equal to half your maximum Hit Points, rounded down."
 * - 最大 MP："Your maximum Mind Points are equal to your total character level
 *            + five times your character's base Willpower die size."
 * - 最大 IP："Your maximum Inventory Points are equal to 6."
 * - 基礎骰不變式："Note that while some game elements might temporarily alter the die size of your
 *            Attributes, this will never increase or decrease your Hit Points and Mind Points."
 * - 物防："Your Defense is equal to your current Dexterity die size."
 * - 魔防："Your Magic Defense is equal to your current Insight die size."
 * - 先攻："Your Initiative modifier is equal to 0."
 * - 當前骰不變式："Note that some game elements might temporarily alter your Attribute die sizes,
 *            which will affect your Defense and Magic Defense (since these are based on the current
 *            Attribute die size, not your base Attribute die size)."
 * - 免費增益疊加："If two or more of your Classes give you the same free benefits, they will stack!"
 *
 * 官方範例（Camilla，印刷 p.164）：等級 5、基礎 MIG d6、基礎 WLP d8、DEX d8、INS d10；
 * 職業賦予 Weaponmaster（HP +5）與 Orator（MP +5）
 *   -> 最大 HP 40、最大 MP 50、危機 20、最大 IP 6、物防 8、魔防 10、先攻修正 0
 * 本專案對應職業為「武器大師」（HP +5）與「吟唱者」（MP +5）。
 * 本專案屬性以數字儲存骰階（6/8/10/12），故 Camilla 為
 * { level: 5, attributes: { dex: 8, ins: 10, mig: 6, wlp: 8 } }。
 *
 * 注意：官方範例未穿戴任何裝備。本專案 createNewCharacter 的預設裝備
 * （旅行皮甲 + 青銅圓盾 + 守護護符）會額外提供物防／魔防／HP 加值，
 * 故還原官方向量時必須明確清空裝備（見 NEUTRAL_EQUIP）。
 */
import rulesData from '../src/features/character-sheet/data/rulesData.json';
import {
  reduceDieStep,
  createNewCharacter,
  calculateCharacterStats,
  canLevelUp,
  applyLevelUp,
  validateCharacter,
  exportCharacterToCombatant,
  isHpMpChoiceBenefit,
  getCharacterLevel,
  CLASS_MAX_LEVEL,
  MAX_NON_MASTERED_CLASSES,
  resolveLevelUpSkill,
  getQuirkOptionEffects,
  getQuirkEffects,
  getProficiencies,
  getQuirkStartingZenitBonus,
  buildQuirkPatch,
  normalizeBenefitKey,
  resolveChosenBenefit,
  describeFreeBenefit,
  resolveVitalResources,
  syncCreationRulesPatch,
  canOpenHeroicPickerInEditor
} from '../src/features/character-sheet/utils/characterEngine.js';
import { DEFAULT_CREATION_RULES } from '../src/features/character-sheet/data/creationRules.js';
import { INNATE_MIN_LEVELS } from '../src/features/character-sheet/data/technospheres.js';
import { createCustomWeaponSpec } from '../src/features/character-sheet/data/customWeapons.js';
// 屬性名只有一份定義（使用者裁定：照繁中版角色卡 Excel V2.17）
import { ATTRIBUTE_NAMES } from '../src/features/character-sheet/data/sourcebookConfig.js';

let pass = 0;
let fail = 0;
const lines = [];

const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) pass += 1;
  else fail += 1;
  lines.push(
    ok
      ? `  PASS  ${label}`
      : `  FAIL  ${label}\n          期望 ${JSON.stringify(expected)}\n          實得 ${JSON.stringify(actual)}`
  );
};
const section = (t) => lines.push(`\n=== ${t} ===`);

// ─────────────────────────────────────────────────────────── 共用夾具

// 中性裝備：無裝甲 / 冒險服（armors[0]，物防 = 靈巧、魔防 = 洞察）、無盾牌（shields[0]，加值 0）
const NEUTRAL_EQUIP = { mainHand: '', offHand: '無盾牌', armor: '無裝甲 / 冒險服', accessory: '' };
// 輕甲組合：旅行皮甲（物防 = 靈巧 + 1、魔防 = 洞察 + 1、先攻 -1）+ 青銅圓盾（物防 +2）
const LIGHT_EQUIP = { mainHand: '', offHand: '青銅圓盾', armor: '旅行皮甲', accessory: '' };
// 重甲組合：板條甲（物防為固定值 10、魔防 = 洞察、先攻 -2）+ 無盾牌
const HEAVY_EQUIP = { mainHand: '', offHand: '無盾牌', armor: '板條甲', accessory: '' };

const ALL_8 = { dex: 8, ins: 8, mig: 8, wlp: 8 };
const HP_MP_CLASSES = [
  { className: '武器大師', level: 3, skills: [] },
  { className: '吟唱者', level: 2, skills: [] }
];
const AFF_KEYS = ['dazed', 'enraged', 'poisoned', 'shaken', 'slow', 'weak'];

// `startingFundsRolled: true`：起始資金已結算（原書 p.165）。
// 沒有它，每一張 `mk()` 出來的卡都會多一筆「起始資金尚未結算」的 error。
const mk = (over = {}) => createNewCharacter({ equipment: NEUTRAL_EQUIP, startingFundsRolled: true, ...over });
const stats = (over = {}) => calculateCharacterStats(mk(over));
const aff = (...on) => Object.fromEntries(AFF_KEYS.map((k) => [k, on.includes(k)]));
const dice = (s) => [s.currentDex, s.currentIns, s.currentMig, s.currentWlp];
const pen = (s) => [s.dexPenalty, s.insPenalty, s.migPenalty, s.wlpPenalty];

// ─────────────────────────────────────────────────────────── A
section('A. HP / MP / IP / 危機 公式（官方 Camilla 向量 + 免費增益疊加）');

// 資料層前提：本節數值全部建立在下列職業免費增益字串之上；資料一旦被改動，這裡會先失敗
check('資料：武器大師 freeBenefits 為 HP +5',
  rulesData.classes['武器大師'].freeBenefits.includes('最大HP永久提高5點'), true);
check('資料：吟唱者 freeBenefits 為 MP +5',
  rulesData.classes['吟唱者'].freeBenefits.includes('最大MP永久提高5點'), true);
check('資料：暗黑之刃 freeBenefits 為 HP +5',
  rulesData.classes['暗黑之刃'].freeBenefits.includes('最大HP永久提高5點'), true);
check('資料：元素師 freeBenefits 為 MP +5',
  rulesData.classes['元素師'].freeBenefits.includes('最大MP永久提高5點'), true);
check('資料：死靈術士為二選一職業（含「或」）',
  rulesData.classes['死靈術士'].freeBenefits.includes('或'), true);

// 官方範例 Camilla：未穿裝備，故裝備必須清空（否則預設的守護護符會多送 5 點 HP）
const camilla = mk({
  level: 5,
  attributes: { dex: 8, ins: 10, mig: 6, wlp: 8 },
  classes: HP_MP_CLASSES
});
const cs = calculateCharacterStats(camilla);
check('Camilla 最大 HP = 40（等級 5 + 基礎 MIG d6 × 5 + 武器大師 5）', cs.maxHp, 40);
check('Camilla 最大 MP = 50（等級 5 + 基礎 WLP d8 × 5 + 吟唱者 5）', cs.maxMp, 50);
check('Camilla 危機 = 20（最大 HP 一半，向下取整）', cs.crisisThreshold, 20);
check('Camilla 最大 IP = 6', cs.maxIp, 6);
check('Camilla 物防 = 8（當前 DEX d8）', cs.def, 8);
check('Camilla 魔防 = 10（當前 INS d10）', cs.mdef, 10);
check('Camilla 先攻修正 = 0', cs.init, 0);
check('Camilla 基礎骰回報 baseMig = 6', cs.baseMig, 6);
check('Camilla 基礎骰回報 baseWlp = 8', cs.baseWlp, 8);

// HP 公式逐項：等級每 +1 -> HP +1
const hpLv5 = mk({ level: 5, attributes: ALL_8, classes: [{ className: '武器大師', level: 3, skills: [] }] });
const hpLv6 = mk({ level: 6, attributes: ALL_8, classes: [{ className: '武器大師', level: 3, skills: [] }] });
check('HP：等級 5 -> 8 × 5 + 5 + 5 = 50', calculateCharacterStats(hpLv5).maxHp, 50);
check('HP：等級 6 -> 多 1 點 = 51', calculateCharacterStats(hpLv6).maxHp, 51);
check('危機：51 的一半向下取整 = 25', calculateCharacterStats(hpLv6).crisisThreshold, 25);
check('危機：50 的一半 = 25', calculateCharacterStats(hpLv5).crisisThreshold, 25);

// TODO(bug): characterEngine.js:127 以 Math.max(5, ...) 把角色等級夾到至少 5 級，
//   因此等級 1~4 的角色，其 HP / MP / 危機門檻會依原書公式（總等級 + 5 × 基礎骰）算出偏高的值。
//   Fultimator 匯入（fultimatorConverter.js:88 的 parseInt(fChar.lvl) || 5）可產生等級低於 5 的角色，
//   故此路徑可達。以下記錄現況（原書值分別為 46 與 44）。
check('等級 1 的角色：HP 被當成 5 級計算 = 50（現況，原書公式應為 46）',
  calculateCharacterStats(mk({ level: 1, attributes: ALL_8, classes: [{ className: '武器大師', level: 1, skills: [] }] })).maxHp, 50);
check('等級 4 的角色：MP 被當成 5 級計算 = 45（現況，原書公式應為 44）',
  calculateCharacterStats(mk({ level: 4, attributes: ALL_8 })).maxMp, 45);

// 基礎骰每升一階（+2 面）-> HP / MP +10
const mig10 = mk({ level: 5, attributes: { dex: 8, ins: 8, mig: 10, wlp: 8 }, classes: [{ className: '武器大師', level: 3, skills: [] }] });
const wlp10 = mk({ level: 5, attributes: { dex: 8, ins: 8, mig: 8, wlp: 10 }, classes: [{ className: '吟唱者', level: 2, skills: [] }] });
check('HP：基礎 MIG d8 -> d10 = +10 點（60）', calculateCharacterStats(mig10).maxHp, 60);
check('MP：基礎 WLP d8 -> d10 = +10 點（60）', calculateCharacterStats(wlp10).maxMp, 60);

// 無 IP 增益職業 -> 上限 6
check('IP：無 IP 增益職業 -> 6', stats({ attributes: ALL_8 }).maxIp, 6);

// 免費增益疊加（原書：同種免費增益會疊加）
const stackHp = stats({ attributes: ALL_8, classes: [{ className: '武器大師', level: 3, skills: [] }, { className: '暗黑之刃', level: 2, skills: [] }] });
check('疊加：兩個 HP +5 職業 -> 50 + 5 = 55', stackHp.maxHp, 55);
check('疊加：兩個 HP +5 職業 -> MP 不受影響 = 45', stackHp.maxMp, 45);

const stackMp = stats({ attributes: ALL_8, classes: [{ className: '吟唱者', level: 2, skills: [] }, { className: '元素師', level: 3, skills: [] }] });
check('疊加：兩個 MP +5 職業 -> 45 + 5 = 55', stackMp.maxMp, 55);
check('疊加：兩個 MP +5 職業 -> HP 不受影響 = 45', stackMp.maxHp, 45);

const stackIp = stats({ attributes: ALL_8, classes: [{ className: '修補匠', level: 3, skills: [] }, { className: '商人', level: 2, skills: [] }] });
check('疊加：兩個 IP +2 職業 -> 6 + 2 + 2 = 10', stackIp.maxIp, 10);

// 二選一職業（死靈術士）：原書為「HP +5 或 MP +5」，未指定時的預設值屬專案決定
const necro = (chosenBenefit) => stats({
  attributes: ALL_8,
  classes: [{ className: '死靈術士', level: 5, skills: [], ...(chosenBenefit ? { chosenBenefit } : {}) }]
});
check('二選一：未指定 -> 預設 HP +5（專案決定，非原書）', necro().maxHp, 50);
check('二選一：未指定 -> MP 不加', necro().maxMp, 45);
check('二選一：指定 HP -> HP +5', necro('HP').maxHp, 50);
check('二選一：指定 HP -> MP 不加', necro('HP').maxMp, 45);
check('二選一：指定 MP -> MP +5', necro('MP').maxMp, 50);
check('二選一：指定 MP -> HP 不加', necro('MP').maxHp, 45);

// ─────────────────────────────────────────────────────────── B
section('B. 基礎骰 vs 當前骰不變式（HP / MP 必須不受異常狀態影響）');

const clean = stats({ attributes: ALL_8, classes: HP_MP_CLASSES });
const allAff = stats({ attributes: ALL_8, classes: HP_MP_CLASSES, statusAfflictions: aff(...AFF_KEYS) });

check('乾淨角色：最大 HP = 50', clean.maxHp, 50);
check('乾淨角色：最大 MP = 50', clean.maxMp, 50);
check('乾淨角色：四項當前骰 = 基礎骰 8', dice(clean), [8, 8, 8, 8]);
check('乾淨角色：四項減值皆為 0', pen(clean), [0, 0, 0, 0]);

// 前半：當前骰確實下降了
check('六狀態全開：當前骰確實下降為 6/6/6/6', dice(allAff), [6, 6, 6, 6]);
check('六狀態全開：減值確實累計為 2/2/2/2', pen(allAff), [2, 2, 2, 2]);

// 後半：最大 HP / MP 完全沒有變動（HP 用基礎力量、MP 用基礎意志）
check('六狀態全開：最大 HP 仍是 50（不受當前骰影響）', allAff.maxHp, clean.maxHp);
check('六狀態全開：最大 MP 仍是 50（不受當前骰影響）', allAff.maxMp, clean.maxMp);
check('六狀態全開：危機門檻仍是 25', allAff.crisisThreshold, 25);
check('六狀態全開：baseMig 仍回報 8', allAff.baseMig, 8);
check('六狀態全開：baseWlp 仍回報 8', allAff.baseWlp, 8);

// 單一狀態逐一驗證：只降當前骰，不動 HP / MP
const weakOnly = stats({ attributes: ALL_8, statusAfflictions: aff('weak') });
check('僅虛弱：當前 MIG 8 -> 6', weakOnly.currentMig, 6);
check('僅虛弱：最大 HP 仍為 45（力量 d8 × 5 + 等級 5）', weakOnly.maxHp, 45);
check('僅虛弱：當前骰其餘三項不動', [weakOnly.currentDex, weakOnly.currentIns, weakOnly.currentWlp], [8, 8, 8]);

const shakenOnly = stats({ attributes: ALL_8, statusAfflictions: aff('shaken') });
check('僅動搖：當前 WLP 8 -> 6', shakenOnly.currentWlp, 6);
check('僅動搖：最大 MP 仍為 45（意志 d8 × 5 + 等級 5）', shakenOnly.maxMp, 45);

const poisonedOnly = stats({ attributes: ALL_8, statusAfflictions: aff('poisoned') });
check('僅中毒：當前 MIG 與 WLP 同時降至 6', [poisonedOnly.currentMig, poisonedOnly.currentWlp], [6, 6]);
check('僅中毒：最大 HP 與最大 MP 皆不變（45 / 45）', [poisonedOnly.maxHp, poisonedOnly.maxMp], [45, 45]);

// ─────────────────────────────────────────────────────────── C
section('C. 物防 / 魔防 使用「當前」骰（B 的鏡像，真正的錯誤類型）');

// 中性裝備下物防 = 當前 DEX、魔防 = 當前 INS
check('中性裝備：物防 = 當前 DEX = 8', clean.def, 8);
check('中性裝備：魔防 = 當前 INS = 8', clean.mdef, 8);
check('中性裝備 + 六狀態：物防降為 6（同一狀態下 HP/MP 不變）', allAff.def, 6);
check('中性裝備 + 六狀態：魔防降為 6（同一狀態下 HP/MP 不變）', allAff.mdef, 6);

const slowOnly = stats({ attributes: ALL_8, statusAfflictions: aff('slow') });
const dazedOnly = stats({ attributes: ALL_8, statusAfflictions: aff('dazed') });
check('僅緩慢：物防 8 -> 6', slowOnly.def, 6);
check('僅緩慢：魔防不受影響 = 8', slowOnly.mdef, 8);
check('僅眩暈：魔防 8 -> 6', dazedOnly.mdef, 6);
check('僅眩暈：物防不受影響 = 8', dazedOnly.def, 8);

// 輕甲組合（旅行皮甲 + 青銅圓盾）：物防 = 當前 DEX + 1 + 2、魔防 = 當前 INS + 1
const lightClean = calculateCharacterStats(mk({ attributes: ALL_8, equipment: LIGHT_EQUIP }));
const lightAff = calculateCharacterStats(mk({ attributes: ALL_8, equipment: LIGHT_EQUIP, statusAfflictions: aff(...AFF_KEYS) }));
check('輕甲：物防 = 8 + 1 + 2 = 11', lightClean.def, 11);
check('輕甲：魔防 = 8 + 1 + 0 = 9', lightClean.mdef, 9);
check('輕甲：先攻 = -1（旅行皮甲）', lightClean.init, -1);
check('輕甲 + 六狀態：物防降為 6 + 1 + 2 = 9', lightAff.def, 9);
check('輕甲 + 六狀態：魔防降為 6 + 1 + 0 = 7', lightAff.mdef, 7);
check('輕甲 + 六狀態：最大 HP / MP 不變（45 / 45）', [lightAff.maxHp, lightAff.maxMp], [45, 45]);
check('輕甲 + 六狀態：先攻仍為 -1（不隨屬性變動）', lightAff.init, -1);

// 重甲（板條甲）：資料檔將物防設為固定值 10，魔防仍為當前 INS
// 註：固定值 10 來自本專案 rulesData.json，不是本測試自行發明的數值。
const heavyClean = calculateCharacterStats(mk({ attributes: ALL_8, equipment: HEAVY_EQUIP }));
const heavySlow = calculateCharacterStats(mk({ attributes: ALL_8, equipment: HEAVY_EQUIP, statusAfflictions: aff('slow') }));
const heavyDazed = calculateCharacterStats(mk({ attributes: ALL_8, equipment: HEAVY_EQUIP, statusAfflictions: aff('dazed') }));
check('重甲：物防 = 固定值 10', heavyClean.def, 10);
check('重甲：魔防 = 當前 INS = 8', heavyClean.mdef, 8);
check('重甲：先攻 = -2（板條甲）', heavyClean.init, -2);
check('重甲 + 緩慢：物防仍為固定值 10（不隨 DEX 變動）', heavySlow.def, 10);
check('重甲 + 眩暈：魔防仍隨當前 INS 降至 6', heavyDazed.mdef, 6);

// 找不到防具／盾牌時的回退行為（characterEngine.js:232-233）
// 目前 armors[0] = 無裝甲 / 冒險服（dex / ins / 0）、shields[0] = 無盾牌（0 / 0 / 0），兩者皆中性，
// 因此「未穿防具」與「回退到索引 0」在數值上恰好一致。
// TODO(bug): 回退到 armors[0] / shields[0] 的語意是錯的——角色沒穿防具時不該套用任何防具公式。
//   目前因 armors[0] 恰為中性而未產生數值偏差；一旦 armors[0] 換成帶加值的防具，
//   所有未指定防具（或防具名稱對不上）的角色都會被靜默套用該防具的物防／魔防公式。
check('資料：armors[0] 為中性無裝甲（物防 = 靈巧、魔防 = 洞察、先攻 0）',
  [rulesData.equipment.armors[0].name, rulesData.equipment.armors[0].defFormula, rulesData.equipment.armors[0].mdefFormula, rulesData.equipment.armors[0].initMod],
  ['無裝甲 / 冒險服', 'dex', 'ins', 0]);
check('資料：shields[0] 為中性無盾牌（加值 0）',
  [rulesData.equipment.shields[0].name, rulesData.equipment.shields[0].defBonus, rulesData.equipment.shields[0].mdefBonus, rulesData.equipment.shields[0].initMod],
  ['無盾牌', 0, 0, 0]);
const unknownArmor = calculateCharacterStats(mk({ attributes: ALL_8, equipment: { mainHand: '', offHand: '不存在的盾牌', armor: '不存在的防具', accessory: '' } }));
check('未知防具名稱 -> 回退 armors[0]，物防 = 當前 DEX = 8', unknownArmor.def, 8);
check('未知盾牌名稱 -> 回退 shields[0]，魔防 = 當前 INS = 8', unknownArmor.mdef, 8);
const noEquip = calculateCharacterStats(mk({ attributes: ALL_8, equipment: {} }));
check('完全沒有裝備欄位 -> 物防 = 當前 DEX = 8', noEquip.def, 8);
check('完全沒有裝備欄位 -> 魔防 = 當前 INS = 8', noEquip.mdef, 8);
check('完全沒有裝備欄位 -> 先攻 = 0', noEquip.init, 0);

// 雙手武器佔滿兩個手部欄位（Core p.131）→ 副手裝備不生效。
// UI 在切換主手時就會自動卸下副手（見 test:equipment §Q），這裡處理的是既有存檔的殘留組合。
const twoHandedWithShield = calculateCharacterStats(mk({
  attributes: ALL_8,
  equipment: { mainHand: '戰斧', offHand: '符文圓盾', armor: '旅行皮甲', accessory: '' }
}));
check('雙手武器 + 副手盾牌：盾牌加值不生效（物防 = 8 + 1，無 +2）', twoHandedWithShield.def, 9);
check('雙手武器 + 副手盾牌：魔防也不吃盾牌（= 8 + 1，無 +2）', twoHandedWithShield.mdef, 9);
check('雙手武器 + 副手盾牌：先攻不計盾牌（旅行皮甲 -1、符文圓盾 0）', twoHandedWithShield.init, -1);
const oneHandedWithShield = calculateCharacterStats(mk({
  attributes: ALL_8,
  equipment: { mainHand: '青銅劍', offHand: '符文圓盾', armor: '旅行皮甲', accessory: '' }
}));
check('對照：單手武器 + 同一個盾牌時加值照算（8 + 1 + 2 = 11）', oneHandedWithShield.def, 11);

// ─────────────────────────────────────────────────────────── D
section('D. 六大異常狀態映射（眩暈／憤怒／中毒／動搖／緩慢／虛弱）');

const d = (name) => stats({ attributes: ALL_8, statusAfflictions: aff(name) });
check('眩暈：僅 INS 減值 1', pen(d('dazed')), [0, 1, 0, 0]);
check('眩暈：當前骰 8/6/8/8', dice(d('dazed')), [8, 6, 8, 8]);
check('憤怒：DEX 與 INS 各減值 1', pen(d('enraged')), [1, 1, 0, 0]);
check('憤怒：當前骰 6/6/8/8', dice(d('enraged')), [6, 6, 8, 8]);
check('中毒：MIG 與 WLP 各減值 1', pen(d('poisoned')), [0, 0, 1, 1]);
check('中毒：當前骰 8/8/6/6', dice(d('poisoned')), [8, 8, 6, 6]);
check('動搖：僅 WLP 減值 1', pen(d('shaken')), [0, 0, 0, 1]);
check('動搖：當前骰 8/8/8/6', dice(d('shaken')), [8, 8, 8, 6]);
check('緩慢：僅 DEX 減值 1', pen(d('slow')), [1, 0, 0, 0]);
check('緩慢：當前骰 6/8/8/8', dice(d('slow')), [6, 8, 8, 8]);
check('虛弱：僅 MIG 減值 1', pen(d('weak')), [0, 0, 1, 0]);
check('虛弱：當前骰 8/8/6/8', dice(d('weak')), [8, 8, 6, 8]);

// 組合：同向疊加
check('緩慢 + 憤怒：DEX 減值累計為 2 -> 8 降兩階 = 6',
  pen(stats({ attributes: ALL_8, statusAfflictions: aff('slow', 'enraged') })), [2, 1, 0, 0]);
check('中毒 + 動搖：WLP 減值累計為 2 -> 8 降兩階 = 6',
  dice(stats({ attributes: ALL_8, statusAfflictions: aff('poisoned', 'shaken') }))[3], 6);

// d6 下限：基礎骰已是 d6 時，再降階仍為 d6（不低於 d6）
const lowDice = { dex: 6, ins: 12, mig: 6, wlp: 8 };
const lowSlow = stats({ attributes: lowDice, statusAfflictions: aff('slow') });
const lowWeak = stats({ attributes: lowDice, statusAfflictions: aff('weak') });
const lowDazed = stats({ attributes: lowDice, statusAfflictions: aff('dazed') });
const lowShaken = stats({ attributes: lowDice, statusAfflictions: aff('shaken') });
check('d6 下限：基礎 DEX d6 + 緩慢 -> 仍為 6', lowSlow.currentDex, 6);
check('d6 下限：基礎 DEX d6 + 緩慢 -> 減值仍計為 1', lowSlow.dexPenalty, 1);
check('d6 下限：基礎 MIG d6 + 虛弱 -> 仍為 6', lowWeak.currentMig, 6);
check('d6 下限：基礎 WLP d8 + 動搖 -> 6', lowShaken.currentWlp, 6);
check('d12 降一階：基礎 INS d12 + 眩暈 -> 10', lowDazed.currentIns, 10);

// ─────────────────────────────────────────────────────────── E
section('E. reduceDieStep：骰階階梯 [6, 8, 10, 12]');

check('0 步：d6 不變', reduceDieStep(6, 0), 6);
check('0 步：d8 不變', reduceDieStep(8, 0), 8);
check('0 步：d10 不變', reduceDieStep(10, 0), 10);
check('0 步：d12 不變', reduceDieStep(12, 0), 12);
check('1 步：d12 -> d10', reduceDieStep(12, 1), 10);
check('1 步：d10 -> d8', reduceDieStep(10, 1), 8);
check('1 步：d8 -> d6', reduceDieStep(8, 1), 6);
check('1 步：d6 已是最低階 -> 6', reduceDieStep(6, 1), 6);
check('2 步：d12 -> d8', reduceDieStep(12, 2), 8);
check('2 步：d10 -> d6', reduceDieStep(10, 2), 6);
check('2 步：d8 -> 夾在 d6', reduceDieStep(8, 2), 6);
check('3 步：d12 -> d6', reduceDieStep(12, 3), 6);
check('過度降階：d12 降 5 階 -> 夾在 d6', reduceDieStep(12, 5), 6);
check('過度降階：d8 降 99 階 -> 夾在 d6', reduceDieStep(8, 99), 6);
check('預設步數 = 1：d8 -> d6', reduceDieStep(8), 6);
check('預設步數 = 1：d12 -> d10', reduceDieStep(12), 10);

// 未知輸入（不在階梯上）：退路公式為 baseDie - steps × 2，下限 6
check('未知輸入 d20 降 1 階 -> 18（退路公式）', reduceDieStep(20, 1), 18);
check('未知輸入 d14 降 1 階 -> 12（退路公式）', reduceDieStep(14, 1), 12);
check('未知輸入 d7 降 1 階 -> 夾在 6', reduceDieStep(7, 1), 6);
check('未知輸入 d4 降 1 階 -> 夾在 6', reduceDieStep(4, 1), 6);
check('未知輸入 d0 降 1 階 -> 夾在 6', reduceDieStep(0, 1), 6);
// 註：呼叫端一律傳入數字基礎骰；undefined 會落到退路公式而得到 NaN，僅記錄現況。
check('未知輸入 undefined -> NaN（呼叫端不會產生此輸入）', Number.isNaN(reduceDieStep(undefined, 1)), true);

// ─────────────────────────────────────────────────────────── F
section('F. createNewCharacter：全新角色卡預設結構');

const fresh = createNewCharacter();
check('等級預設 5', fresh.level, 5);
check('EXP 預設 0', fresh.exp, 0);
check('澤尼特預設 500（官方起始裝備預算）', fresh.zenit, 500);
check('物語點預設 3', fresh.fabulaPoints, 3);
// 四維屬性**預設是空的**（0 = 尚未指派）——原書 p.162 給了三組建議陣列，
// 但選哪一組是玩家的決定，系統不替他先套「萬事通」（使用者指示 2026-10-06）。
check('四項屬性預設為 0（尚未指派，不先套萬事通）',
  [fresh.attributes.dex, fresh.attributes.ins, fresh.attributes.mig, fresh.attributes.wlp], [0, 0, 0, 0]);
check('屬性骰階總和預設為 0（尚未分配，不是 32）',
  fresh.attributes.dex + fresh.attributes.ins + fresh.attributes.mig + fresh.attributes.wlp, 0);
// 0 不能被當成「d0 的屬性」偷偷算進六項數值——`attributesUnset` 讓介面顯示「—」
check('四維未指派時，六項數值標記為不成立',
  calculateCharacterStats(fresh).attributesUnset, true);
check('指派完成後就不再是不成立',
  calculateCharacterStats(mk({ attributes: { dex: 10, ins: 8, mig: 8, wlp: 6 } })).attributesUnset, false);
check('只指派一項仍算不成立',
  calculateCharacterStats(mk({ attributes: { dex: 10, ins: 0, mig: 0, wlp: 0 } })).attributesUnset, true);
check('六大狀態旗標齊備且全為 false',
  AFF_KEYS.map((k) => fresh.statusAfflictions[k]), [false, false, false, false, false, false]);
check('當前 HP / MP / IP 皆為 null（null 代表等於最大值）',
  [fresh.currentHp, fresh.currentMp, fresh.currentIp], [null, null, null]);
check('職業清單預設為空', fresh.classes, []);
// 2026-10-06 起預設全開（使用者裁定；上限仍由 allowedSourcebooks 把關）
// 2026-10-19：公測修訂不再是「手冊」——它是開卡規則的【開放公測修訂內容】開關（§BE），
// 預設關閉，所以 `enabledSourcebooks` 預設不含 playtest；打開開關時 resolve 會自動補上。
check('啟用來源手冊預設全開（不含公測修訂）', fresh.enabledSourcebooks,
  ['core', 'highFantasy', 'technoFantasy', 'naturalFantasy', 'bonus']);
check('情感羈絆預設 0 條（原書 p.154 創角八步驟無羈絆；羈絆於遊戲中建立 p.57）', fresh.bonds.length, 0);
check('個人命刻預設 0 座（原書創角八步驟無命刻，不預先種一條；見 §AB 的預設羈絆）', fresh.clocks.length, 0);
check('咒語與英雄技能預設為空', [fresh.spells.length, fresh.heroicSkills.length], [0, 0]);
check('預設主手為徒手打擊', fresh.equipment.mainHand, '徒手打擊');
check('預設副手也為徒手打擊（開卡兩手皆空手）', fresh.equipment.offHand, '徒手打擊');
check('預設不穿防具', fresh.equipment.armor, '無裝甲 / 冒險服');
check('預設不佩戴飾品', fresh.equipment.accessory, '');

// overrides 為最上層覆寫（不做深層合併）
const overridden = createNewCharacter({ level: 12, name: '覆寫測試' });
check('overrides 覆寫等級', overridden.level, 12);
check('overrides 覆寫姓名', overridden.name, '覆寫測試');
check('overrides 未提及的欄位保持預設（防具）', overridden.equipment.armor, '無裝甲 / 冒險服');

// id 唯一性
const idA = createNewCharacter().id;
const idB = createNewCharacter().id;
check('id 具 char_ 前綴', idA.startsWith('char_'), true);
check('兩次建立的 id 不相同', idA === idB, false);

// ─────────────────────────────────────────────────────────── G
section('G. canLevelUp / applyLevelUp：10 EXP = 1 級，等級上限 50');

check('EXP 10 / 等級 5 -> 可升級', canLevelUp({ exp: 10, level: 5 }), true);
check('EXP 9 / 等級 5 -> 不可升級', canLevelUp({ exp: 9, level: 5 }), false);
check('EXP 0 / 等級 5 -> 不可升級', canLevelUp({ exp: 0, level: 5 }), false);
check('EXP 100 / 等級 49 -> 可升級', canLevelUp({ exp: 100, level: 49 }), true);
check('EXP 100 / 等級 50 -> 已達上限，不可升級', canLevelUp({ exp: 100, level: 50 }), false);
check('缺 exp 欄位 -> 視為 0，不可升級', canLevelUp({ level: 5 }), false);

const growBase = mk({
  level: 5,
  exp: 10,
  attributes: ALL_8,
  classes: [{ className: '武器大師', level: 3, skills: [{ name: '碎骨擊', sl: 2 }] }]
});
check('升級前：最大 HP = 50', calculateCharacterStats(growBase).maxHp, 50);
check('升級前：最大 MP = 45', calculateCharacterStats(growBase).maxMp, 45);

// EXP 不足時原物件原樣回傳
const noGrow = mk({ level: 5, exp: 9, classes: [{ className: '武器大師', level: 3, skills: [] }] });
check('EXP 不足 -> 原物件原樣回傳', applyLevelUp(noGrow, { className: '武器大師', skillName: '碎骨擊' }) === noGrow, true);

// 提升既有技能 SL
const raised = applyLevelUp(growBase, { className: '武器大師', skillName: '碎骨擊' });
check('提升既有技能：角色等級 5 -> 6', raised.level, 6);
check('提升既有技能：扣除 10 EXP -> 0', raised.exp, 0);
check('提升既有技能：職業等級 3 -> 4', raised.classes[0].level, 4);
check('提升既有技能：技能 SL 2 -> 3', raised.classes[0].skills[0].sl, 3);
check('提升既有技能：技能數量不變（1）', raised.classes[0].skills.length, 1);
check('提升既有技能：原角色未被修改（等級仍為 5）', growBase.level, 5);
check('提升既有技能：原角色職業等級仍為 3', growBase.classes[0].level, 3);
check('提升既有技能：原角色技能 SL 仍為 2', growBase.classes[0].skills[0].sl, 2);
check('提升既有技能：原角色 EXP 仍為 10', growBase.exp, 10);

// 等級 +1 -> 最大 HP / MP 各 +1，且當前值同步 +1
check('升級後：最大 HP = 51（等級 +1）', calculateCharacterStats(raised).maxHp, 51);
check('升級後：最大 MP = 46（等級 +1）', calculateCharacterStats(raised).maxMp, 46);
check('升級後：當前 HP = 51（原為 null，先取滿值再 +1）', raised.currentHp, 51);
check('升級後：當前 MP = 46', raised.currentMp, 46);
check('升級後：當前 HP 等於新的最大 HP', raised.currentHp, calculateCharacterStats(raised).maxHp);

// 當前值未滿時：以實際當前值 +1 為準
const wounded = mk({
  level: 5,
  exp: 10,
  currentHp: 20,
  currentMp: 5,
  attributes: ALL_8,
  classes: [{ className: '武器大師', level: 3, skills: [{ name: '碎骨擊', sl: 2 }] }]
});
const healed = applyLevelUp(wounded, { className: '武器大師', skillName: '碎骨擊' });
check('未滿血升級：當前 HP 20 -> 21', healed.currentHp, 21);
check('未滿血升級：當前 MP 5 -> 6', healed.currentMp, 6);
check('未滿血升級：新的最大 HP = 51', calculateCharacterStats(healed).maxHp, 51);

// 在既有職業上新增技能
const newSkill = applyLevelUp(growBase, { className: '武器大師', skillName: '劍刃風暴' });
check('新增技能：技能數量 1 -> 2', newSkill.classes[0].skills.length, 2);
check('新增技能：新技能 SL = 1', newSkill.classes[0].skills[1].sl, 1);
check('新增技能：新技能名稱正確', newSkill.classes[0].skills[1].name, '劍刃風暴');
check('新增技能：職業等級仍 +1 = 4', newSkill.classes[0].level, 4);

// 加入新職業
const newClass = applyLevelUp(growBase, { className: '吟唱者', skillName: '譴責', isNewClass: true });
check('新職業：職業數量 1 -> 2', newClass.classes.length, 2);
check('新職業：新職業等級 = 1', newClass.classes[1].level, 1);
check('新職業：新職業首個技能 SL = 1', newClass.classes[1].skills[0].sl, 1);
check('新職業：新職業名稱正確', newClass.classes[1].className, '吟唱者');
check('新職業：最大 MP 因吟唱者而 +5（等級 6 -> 46 + 5 = 51）', calculateCharacterStats(newClass).maxMp, 51);

// 已達上限 50 級時不動作
const capped = mk({ level: 50, exp: 100, classes: [{ className: '武器大師', level: 3, skills: [] }] });
check('已達 50 級 -> 原物件原樣回傳', applyLevelUp(capped, { className: '武器大師', skillName: '碎骨擊' }) === capped, true);

// 已修正（2026-10-06）：className 不存在於 classes 時，原本會扣 10 EXP 並提升角色等級，
//   但職業與技能完全沒動 → 玩家付出 10 EXP 卻什麼都沒得到。
//   現在改成「找不到那個職業就原物件原樣回傳」——EXP 不能被扣掉。
const lostExp = applyLevelUp(growBase, { className: '不存在的職業', skillName: '不存在的技能' });
check('未知職業升級：原物件原樣回傳（EXP 不會被扣）', lostExp === growBase, true);
check('未知職業升級：角色等級維持 5', lostExp.level, 5);
check('未知職業升級：EXP 維持 10', lostExp.exp, 10);
check('未知職業升級：職業清單完全沒有變動', lostExp.classes.length, 1);

// ── Core p.228 的兩條升級限制（2026-10-22 補）────────────────────────
//
// 「You can never have more than ten levels in a Class. Once you put the tenth level
//  in a Class, that Class has been mastered ... and you can no longer invest levels into it.」
// 「You can never have more than three non-mastered Classes. If you want to further
//  diversify your character, you must first master some of the Classes you acquired.」
//
// 這兩條以前完全沒有實作：`applyLevelUp` 會把職業一路推到 11 級，
// 也會無條件 push 第 4、第 5 個職業。
check('常數：單一職業上限 10 級', CLASS_MAX_LEVEL, 10);
check('常數：未精通職業上限 3 個', MAX_NON_MASTERED_CLASSES, 3);

const masteredChar = mk({
  level: 11,
  exp: 10,
  classes: [{ className: '武器大師', level: 10, skills: [{ name: '碎骨擊', sl: 5 }] }]
});
const masteredUp = applyLevelUp(masteredChar, { className: '武器大師', skillName: '劍刃風暴' });
check('已精通（10 級）的職業不能再投：原物件原樣回傳', masteredUp === masteredChar, true);
check('已精通：EXP 不會被扣', masteredUp.exp, 10);
check('已精通：職業等級停在 10', masteredUp.classes[0].level, 10);
check('已精通：沒有多出技能', masteredUp.classes[0].skills.length, 1);

const threeFresh = mk({
  level: 6,
  exp: 10,
  classes: [
    { className: '武器大師', level: 2, skills: [] },
    { className: '吟唱者', level: 2, skills: [] },
    { className: '元素師', level: 2, skills: [] }
  ]
});
const fourthBlocked = applyLevelUp(threeFresh, { className: '舞者', skillName: '起舞', isNewClass: true });
check('三個未精通職業時不能再開第四個：原物件原樣回傳', fourthBlocked === threeFresh, true);
check('三個未精通職業時：職業清單原封不動', fourthBlocked.classes.length, 3);
check('三個未精通職業時：角色等級沒有動', fourthBlocked.level, 6);

// 精通一個之後就讓出位置——這正是原書那句「you must first master some of them」的意思。
// 注意這裡**不是**「最多三個職業」，是「最多三個**未精通**職業」：10 級那個不算。
const oneMastered = mk({
  level: 12,
  exp: 10,
  classes: [
    { className: '武器大師', level: 10, skills: [] },
    { className: '吟唱者', level: 1, skills: [] },
    { className: '元素師', level: 1, skills: [] }
  ]
});
const fourthOk = applyLevelUp(oneMastered, { className: '舞者', skillName: '起舞', isNewClass: true });
check('精通一個之後可以再開新職業', fourthOk.classes.length, 4);
check('新開的職業：等級 1、首個技能 SL 1',
  [fourthOk.classes[3].level, fourthOk.classes[3].skills[0].sl], [1, 1]);
check('新開的職業：名稱正確', fourthOk.classes[3].className, '舞者');
check('新開職業不影響已精通的職業', fourthOk.classes[0].level, 10);
check('新開職業：角色等級 +1', fourthOk.level, 13);

// 已經有的職業不能當「新職業」——那會 push 出兩筆同名條目，
// `getCharacterLevel` 的職業總和與 `masteredClasses` 都會跟著壞。
const dup = applyLevelUp(oneMastered, { className: '吟唱者', skillName: '譴責', isNewClass: true });
check('已擁有的職業不能走「新職業」這條路', dup === oneMastered, true);
check('已擁有的職業：清單沒有重複條目', dup.classes.filter((c) => c.className === '吟唱者').length, 1);
// ─────────────────────────────────────────────────────────── G2
// 「投的那一點要投在**那個職業的技能**上」——以前 `applyLevelUp` 是「找不到就 push」，
// 傳什麼字串都收。實測（2026-10-22，§CE）：連測試自己都在傳不存在的技能名
// （`博學士` 的技能表裡沒有「萬能知識」、`舞者` 沒有「舞步」），引擎一聲不吭地
// 把它們寫進技能表。那筆技能會計入 `totalSkillLevels`，讓技能點預算莫名超支。
const skillVerdict = (cls, sk) => resolveLevelUpSkill(cls, sk);
check('G2a 真技能 -> ok', skillVerdict('武器大師', '碎骨擊').ok, true);
check('G2b 真技能 -> 帶回它自己的 maxSL', skillVerdict('武器大師', '碎骨擊').maxSL, 4);
check('G2c 別人的技能 -> 不 ok', skillVerdict('武器大師', '譴責').ok, false);
check('G2d 不存在的技能 -> 不 ok，且說得出理由',
  [skillVerdict('武器大師', '不存在的技能').ok, skillVerdict('武器大師', '不存在的技能').reason],
  [false, 'not-in-class']);
check('G2e 空字串 -> 不 ok，理由是 empty', skillVerdict('武器大師', '').reason, 'empty');
check('G2f 前後空白會被吃掉，帶回正規化後的名字',
  [skillVerdict('武器大師', '  碎骨擊  ').ok, skillVerdict('武器大師', '  碎骨擊  ').name],
  [true, '碎骨擊']);

const wrongSkillChar = mk({
  level: 6,
  exp: 10,
  classes: [{ className: '武器大師', level: 2, skills: [] }]
});
const wrongSkillUp = applyLevelUp(wrongSkillChar, { className: '武器大師', skillName: '譴責' });
check('G2g 投了別的職業的技能 -> 原物件原樣回傳', wrongSkillUp === wrongSkillChar, true);
check('G2h 那筆技能沒有被寫進技能表', wrongSkillUp.classes[0].skills.length, 0);
check('G2i EXP 沒有被扣', wrongSkillUp.exp, 10);

const newClassWrongSkill = applyLevelUp(oneMastered, { className: '舞者', skillName: '碎骨擊', isNewClass: true });
check('G2j 新職業的第一個技能也必須屬於它', newClassWrongSkill === oneMastered, true);

// 技能 SL 上限：`maxSL` 是每個技能自己的數字（碎骨擊 4、劍刃風暴 1）。
const fullSL = mk({
  level: 8,
  exp: 10,
  classes: [{ className: '武器大師', level: 3, skills: [{ name: '碎骨擊', sl: 4 }] }]
});
const fullSLUp = applyLevelUp(fullSL, { className: '武器大師', skillName: '碎骨擊' });
check('G2k 技能已達 maxSL -> 原物件原樣回傳', fullSLUp === fullSL, true);
check('G2l 已達 maxSL：職業等級也沒有偷偷 +1', fullSLUp.classes[0].level, 3);

// 未精通職業超過三個：升級路徑擋住了，但匯入與手改存檔不經過那裡。
const fourClasses = mk({
  level: 9,
  classes: [
    { className: '武器大師', level: 2, skills: [] },
    { className: '吟唱者', level: 2, skills: [] },
    { className: '元素師', level: 2, skills: [] },
    { className: '舞者', level: 2, skills: [] }
  ]
});
check('G2m 四個未精通職業 -> 一筆 error（p.228）',
  validateCharacter(fourClasses).errors.some((w) => w.message.includes('未精通的職業有 4 個')), true);
check('G2n 三個未精通職業 -> 不報',
  validateCharacter(oneMastered).warnings.some((w) => w.message.includes('未精通')), false);
check('G2o 起始等級時不重複報（那時 classCountMax 已經說了）',
  validateCharacter(mk({ level: 5, classes: [
    { className: '武器大師', level: 2, skills: [] },
    { className: '吟唱者', level: 2, skills: [] },
    { className: '元素師', level: 1, skills: [] }
  ] })).warnings.some((w) => w.message.includes('未精通')), false);

// ─────────────────────────────────────────────────────────── H
section('H. exportCharacterToCombatant：導出至戰鬥輪次追蹤器');

const expChar = mk({
  level: 5,
  attributes: ALL_8,
  classes: [{ className: '武器大師', level: 3, skills: [{ name: '碎骨擊', sl: 2 }] }, { className: '吟唱者', level: 2, skills: [{ name: '譴責', sl: 3 }] }]
});
const exported = exportCharacterToCombatant(expChar);
check('當前 HP 為 null -> 帶入最大 HP 50', exported.hp.current, 50);
check('hp.max = 50', exported.hp.max, 50);
check('hp.crisisThreshold = 25', exported.hp.crisisThreshold, 25);
check('當前 MP 為 null -> 帶入最大 MP 50', exported.mp.current, 50);
check('mp.max = 50', exported.mp.max, 50);
check('當前 IP 為 null -> 帶入最大 IP 6', exported.ip.current, 6);
check('ip.max = 6', exported.ip.max, 6);
check('物防帶入 8', exported.defense, 8);
check('魔防帶入 8', exported.magicDefense, 8);
check('先攻帶入 0', exported.initiative, 0);
check('屬性帶入「當前」骰', [exported.attributes.dex, exported.attributes.ins, exported.attributes.mig, exported.attributes.wlp], [8, 8, 8, 8]);
check('角色定位 = 職業名以斜線串接', exported.role, '武器大師 / 吟唱者');
check('等級帶入 5', exported.level, 5);
check('來源類型為 character', exported.sourceType, 'character');
check('來源 id 對應角色 id', exported.sourceId, expChar.id);
check('尚可行動旗標為 false', exported.hasActed, false);
check('技能 id 為 職業_技能', exported.skills.map((s) => s.id), ['武器大師_碎骨擊', '吟唱者_譴責']);
check('技能名稱附帶 SL', exported.skills.map((s) => s.name), ['碎骨擊 (SL 2)', '譴責 (SL 3)']);
check('實例 id 具 comb_ 前綴', exported.instanceId.startsWith('comb_'), true);
// 第一階段起快照改走 toCombatCharSnapshot（去掉裁切前原圖 avatarRaw），不再是同一個物件；
// 這條原本守的「戰鬥抽屜拿得到完整角色資料」不變：除 avatarRaw 外每個欄位都要原樣保留。
check('保留原始角色資料（除 avatarRaw 外逐欄相同）',
  Object.keys(expChar).filter((k) => k !== 'avatarRaw').every((k) => exported.rawCharData[k] === expChar[k])
    && !('avatarRaw' in exported.rawCharData),
  true);
check('導出不會修改原角色的當前 HP', expChar.currentHp, null);

// 已設定當前值時必須被尊重
const setChar = mk({
  level: 5,
  attributes: ALL_8,
  classes: HP_MP_CLASSES,
  currentHp: 13,
  currentMp: 7,
  currentIp: 2,
  statusAfflictions: aff('dazed', 'slow')
});
const exportedSet = exportCharacterToCombatant(setChar);
check('已設定當前 HP 13 -> 尊重原值', exportedSet.hp.current, 13);
check('已設定當前 MP 7 -> 尊重原值', exportedSet.mp.current, 7);
check('已設定當前 IP 2 -> 尊重原值', exportedSet.ip.current, 2);
check('hp.max 仍為 50', exportedSet.hp.max, 50);
check('危機門檻隨最大 HP 為 25', exportedSet.hp.crisisThreshold, 25);
check('狀態效果原樣帶入', exportedSet.statusEffects, aff('dazed', 'slow'));
check('屬性帶入「當前」骰（緩慢 + 眩暈）', [exportedSet.attributes.dex, exportedSet.attributes.ins], [6, 6]);
check('物防為當前 DEX = 6', exportedSet.defense, 6);
check('魔防為當前 INS = 6', exportedSet.magicDefense, 6);

// 已修正（2026-10-06）：`char.fabulaPoints || 3` 把 0 當成缺值，物語點 0 會被還原成 3 點。
//   改成 `??`（只擋 null／undefined）之後，0 就是 0。
check('物語點 0 -> 保持 0', exportCharacterToCombatant(mk({ fabulaPoints: 0 })).fabulaPoints, 0);
check('物語點 2 -> 原值 2', exportCharacterToCombatant(mk({ fabulaPoints: 2 })).fabulaPoints, 2);
check('物語點未設定 -> 才用預設 3',
  exportCharacterToCombatant(mk({ fabulaPoints: null })).fabulaPoints, 3);

// ─────────────────────────────────────────────────────────── I
section('I. validateCharacter：創角完整度校驗');

const validChar = mk({
  name: '測試冒險者',
  identity: '流浪劍客',
  origin: '無名村落',
  theme: '希望',
  // 四維預設是空的（見「四項屬性預設為 0」），合規角色必須自己帶上配置
  attributes: ALL_8,
  // 第 6 步「命名與背景」的另外兩格（原書第 8 步的稱呼與外貌描述在本專案的對應）
  gender: '女',
  background: '四處漂泊的劍客。',
  equipment: { ...NEUTRAL_EQUIP, mainHand: '青銅劍' },
  classes: [
    { className: '武器大師', level: 3, skills: [{ name: '碎骨擊', sl: 3 }] },
    { className: '吟唱者', level: 2, skills: [{ name: '譴責', sl: 2 }] }
  ]
});
const validRes = validateCharacter(validChar);
check('合規角色：0 筆問題', validRes.totalIssues, 0);
check('合規角色：isValid = true', validRes.isValid, true);
check('合規角色：hasWarnings = false', validRes.hasWarnings, false);
check('合規角色：errors 為空', validRes.errors.length, 0);

const hasField = (res, field) => res.warnings.some((w) => w.field === field);
const findField = (res, field) => res.warnings.find((w) => w.field === field);

// 步驟 3：屬性骰必須是官方三組陣列之一，或由它們加上等級獎勵（20／40 級各 +1 階）推出來
// （屬性排在職業之後——原書 p.154 第 4 步職業、第 5 步屬性）。
// 2026-10-06 起不再是「總和必須為 32」：那條在 20 級升過一次（d10→d12，總和 34）就會誤報。
const badSum = validateCharacter({ ...validChar, attributes: { dex: 10, ins: 8, mig: 8, wlp: 8 } });
check('d10,d8,d8,d8（不在官方陣列上）-> 產生 attributes 警告', hasField(badSum, 'attributes'), true);
check('d10,d8,d8,d8 -> 警告層級為 warning', findField(badSum, 'attributes').type, 'warning');
check('d10,d8,d8,d8 -> 警告屬於步驟 3', findField(badSum, 'attributes').step, 3);
check('d10,d8,d8,d8 -> 訊息載明升級次數', findField(badSum, 'attributes').message.includes('已升級 1 次'), true);
check('d10,d8,d8,d8 -> 不是 error，isValid 仍為 true', badSum.isValid, true);
check('官方陣列 -> 不產生 attributes 警告', hasField(validRes, 'attributes'), false);

// 步驟 2：5 級起始必須配置 2~3 個職業
const cls = (n) => ['武器大師', '吟唱者', '暗黑之刃', '元素師'].slice(0, n)
  .map((c) => ({ className: c, level: 1, skills: [] }));
const zero = validateCharacter({ ...validChar, classes: cls(0) });
const one = validateCharacter({ ...validChar, classes: cls(1) });
const two = validateCharacter({ ...validChar, classes: cls(2) });
const three = validateCharacter({ ...validChar, classes: cls(3) });
const four = validateCharacter({ ...validChar, classes: cls(4) });
check('0 個職業 -> 2 筆 error（職業數 ＋ 沒有職業卻拿著職業武器）', zero.errors.length, 2);
check('0 個職業 -> error 欄位為 classes', zero.errors[0].field, 'classes');
check('0 個職業 -> 另一筆是裝備的職業武器熟練度（青銅劍是職業武器）', zero.errors[1].field, 'equipment');
check('0 個職業 -> isValid = false', zero.isValid, false);
check('1 個職業 -> 1 筆 error', one.errors.length, 1);
check('1 個職業 -> isValid = false', one.isValid, false);
check('2 個職業 -> 無 error', two.errors.length, 0);
check('2 個職業 -> isValid = true', two.isValid, true);
check('3 個職業 -> 無 error', three.errors.length, 0);
check('3 個職業 -> isValid = true', three.isValid, true);
check('4 個職業 -> 1 筆 error', four.errors.length, 1);
check('4 個職業 -> isValid = false', four.isValid, false);

// 職業數量限制只在 5 級創角時生效
const lv6 = validateCharacter({ ...validChar, level: 6, classes: cls(0) });
check('6 級時 0 個職業 -> 不再有職業數 error（只剩裝備的熟練度那筆）',
  lv6.errors.map((w) => w.field), ['equipment']);

// 步驟 2：技能 SL 總和必須等於角色等級
const badSkills = validateCharacter({
  ...validChar,
  classes: [
    { className: '武器大師', level: 3, skills: [{ name: '碎骨擊', sl: 2 }] },
    { className: '吟唱者', level: 2, skills: [{ name: '譴責', sl: 2 }] }
  ]
});
check('技能總和 4 ≠ 等級 5 -> 產生 skills 警告', hasField(badSkills, 'skills'), true);
check('技能總和 4 ≠ 等級 5 -> 警告層級為 warning（不阻斷）', findField(badSkills, 'skills').type, 'warning');
check('技能總和 4 ≠ 等級 5 -> isValid 仍為 true', badSkills.isValid, true);
check('技能總和 5 = 等級 5 -> 不產生 skills 警告', hasField(validRes, 'skills'), false);
check('totalSkillLevels 正確累計為 5', calculateCharacterStats(validChar).totalSkillLevels, 5);
check('isLevelMatched 為 true', calculateCharacterStats(validChar).isLevelMatched, true);

// 步驟 1：基本身世欄位
const noName = validateCharacter({ ...validChar, name: '   ' });
check('姓名為空白 -> 產生 name 警告', hasField(noName, 'name'), true);
check('身份未填 -> 產生 identity 提示', hasField(validateCharacter({ ...validChar, identity: '' }), 'identity'), true);
check('故鄉未填 -> 產生 origin 提示', hasField(validateCharacter({ ...validChar, origin: '' }), 'origin'), true);

// 羈絆**不是**創角步驟：原書 p.154 的八個步驟沒有羈絆，羈絆於休息場景建立（p.57）。
// 所以「沒有羈絆」不該產生任何驗證警告（以前這裡會催玩家「建議至少建立 1 個」）。
check('無羈絆 -> 不產生 bonds 警告（羈絆不在創角驗證範圍內）',
  hasField(validateCharacter({ ...validChar, bonds: [] }), 'bonds'), false);

// ─────────────────────────────────────────────────────────── J
section('J. 數值構成公式（breakdown）與免費增益二選一');

// 逐項加總工具：字串值（骰階）不計入加總
const sumTerms = (b) => (b?.terms || []).reduce((s, t) => s + (typeof t.value === 'number' ? t.value : 0), 0);

// ── J1 bonusHp / bonusMp / bonusIp 必須真的存在
// 原本回傳物件缺這三個欄位，導致角色卡與跑團卡的提示顯示「被動加成(+undefined)」。
const fortChar = mk({
  attributes: ALL_8,
  classes: [{ className: '守護者', level: 5, skills: [{ name: '不動要塞', sl: 5 }] }]
});
const fortStats = calculateCharacterStats(fortChar);
check('J1 守護者＋不動要塞 SL5：bonusHp = 免費增益 5 + 技能 15 = 20', fortStats.bonusHp, 20);
check('J1 bonusMp = 0', fortStats.bonusMp, 0);
check('J1 bonusIp = 0', fortStats.bonusIp, 0);
check('J1 三個 bonus 欄位皆為數字（不再是 undefined）',
  [fortStats.bonusHp, fortStats.bonusMp, fortStats.bonusIp].every((v) => typeof v === 'number'), true);
check('J1 maxHp = 基礎 40 + 等級 5 + 加成 20 = 65', fortStats.maxHp, 65);

// ── J2 逐項加總不變式：所有數字項相加必須等於該項總額
check('J2 HP：逐項相加等於 maxHp', sumTerms(fortStats.breakdown.hp), fortStats.maxHp);
check('J2 MP：逐項相加等於 maxMp', sumTerms(fortStats.breakdown.mp), fortStats.maxMp);
check('J2 IP：逐項相加等於 maxIp', sumTerms(fortStats.breakdown.ip), fortStats.maxIp);
check('J2 危機合計 = 65 的一半向下取整 = 32', fortStats.breakdown.crisis.total, 32);
check('J2 危機第一項為最大生命值 65', fortStats.breakdown.crisis.terms[0].value, 65);
check('J2 危機第二項為 ÷ 2', fortStats.breakdown.crisis.terms[1].value, '÷ 2');

// ── J3 標籤必須說明這筆數字的身分
const hpLabels = fortStats.breakdown.hp.terms.map((t) => t.label);
check('J3 HP 首項標籤為基礎力量', hpLabels[0], `基礎${ATTRIBUTE_NAMES.mig} d8 × 5`);
check('J3 HP 次項標籤為角色等級', hpLabels[1], '角色等級 Lv 5');
check('J3 HP 含職業免費增益項', hpLabels.includes('守護者 免費增益'), true);
check('J3 HP 含特技 SL 項（帶職業名與 SL 與倍率）', hpLabels.includes('守護者 不動要塞 SL 5 × 3'), true);
check('J3 每一項都有 label / value / kind',
  fortStats.breakdown.hp.terms.every((t) => t.label && t.value !== undefined && t.kind), true);

// ── J4 裝備／屬性構成
const neutralStats = stats({ attributes: ALL_8 });
check('J4 中性裝備物防逐項相加 = 8', sumTerms(neutralStats.breakdown.def), neutralStats.def);
check('J4 中性裝備魔防逐項相加 = 8', sumTerms(neutralStats.breakdown.mdef), neutralStats.mdef);
check('J4 中性裝備先攻沒有任何加成項', neutralStats.breakdown.init.terms.length, 0);

const lightStats = calculateCharacterStats(mk({ attributes: ALL_8, equipment: LIGHT_EQUIP }));
check('J4 輕甲物防 = 靈巧 8 + 防具 1 + 盾牌 2 = 11', sumTerms(lightStats.breakdown.def), lightStats.def);
check('J4 輕甲物防第一項標籤為當前靈巧', lightStats.breakdown.def.terms[0].label, `當前${ATTRIBUTE_NAMES.dex} d8`);
check('J4 輕甲魔防 = 洞察 8 + 防具 1 = 9', sumTerms(lightStats.breakdown.mdef), lightStats.mdef);
check('J4 輕甲先攻逐項相加 = -1', sumTerms(lightStats.breakdown.init), lightStats.init);

const heavyStats = calculateCharacterStats(mk({ attributes: ALL_8, equipment: HEAVY_EQUIP }));
check('J4 重甲物防為單一固定值項', heavyStats.breakdown.def.terms.length, 1);
check('J4 重甲物防固定值 10', heavyStats.breakdown.def.terms[0].value, 10);
check('J4 重甲魔防仍為當前洞察（逐項相加 = 8）', sumTerms(heavyStats.breakdown.mdef), heavyStats.mdef);

const slowStats = stats({ attributes: ALL_8, statusAfflictions: aff('slow') });
check('J4 緩慢：DEX 構成含基礎骰與狀態兩項', slowStats.breakdown.attributes.dex.terms.length, 2);
check('J4 緩慢：DEX 首項為基礎骰 d8', slowStats.breakdown.attributes.dex.terms[0].value, 'd8');
check('J4 緩慢：DEX 次項標籤載明狀態名稱', slowStats.breakdown.attributes.dex.terms[1].label, '狀態 緩慢 降 1 階');
check('J4 緩慢：DEX 合計為 d6', slowStats.breakdown.attributes.dex.total, 6);
check('J4 未受影響的 INS 只有基礎骰一項', slowStats.breakdown.attributes.ins.terms.length, 1);

const bothStats = stats({ attributes: ALL_8, statusAfflictions: aff('slow', 'enraged') });
check('J4 緩慢＋憤怒：DEX 狀態項標籤列出兩個狀態名',
  bothStats.breakdown.attributes.dex.terms[1].label, '狀態 憤怒、緩慢 降 2 階');

// ── J5 飾品 / 英雄技能 / 金手指的來源標籤
const gearStats = calculateCharacterStats(mk({
  attributes: ALL_8,
  equipment: { mainHand: '', offHand: '無盾牌', armor: '無裝甲 / 冒險服', accessory: '守護護符' }
}));
check('J5 飾品守護護符以「飾品 + 名稱」為標籤', gearStats.breakdown.hp.terms.some((t) => t.label === '飾品 守護護符'), true);
check('J5 飾品讓 maxHp = 45 + 5 = 50', gearStats.maxHp, 50);

const heroicStats = calculateCharacterStats(mk({ attributes: ALL_8, heroicSkills: ['額外HP', '額外MP', '額外IP'] }));
check('J5 英雄技能額外HP +10', heroicStats.bonusHp, 10);
check('J5 英雄技能額外MP +10', heroicStats.bonusMp, 10);
check('J5 英雄技能額外IP +4', heroicStats.bonusIp, 4);
check('J5 英雄技能標籤', heroicStats.breakdown.hp.terms.some((t) => t.label === '英雄技能 額外HP'), true);

const quirkStats = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '倖存者（自奇）' }));
check('J5 金手指倖存者 HP +5 / MP +5', [quirkStats.bonusHp, quirkStats.bonusMp], [5, 5]);
check('J5 金手指標籤帶金手指名稱',
  quirkStats.breakdown.mp.terms.some((t) => t.label === '金手指 倖存者（自奇）'), true);

// ── J7 金手指「選項」（§CF）
//
// 原書有 11 個金手指寫著「選擇一個選項」，但其中只有兩個的選項會改數值：
// 倖存者③「永久 +2 IP」、墮落天使③「最大 MP +10」。其餘 9 個是純敘事選項
// （寫下預言、指定羈絆對象、挑一個聯繫人……），效果寫在 desc 文字裡，不需要單選 UI。
// 以前金手指只有名稱比對，根本無法承載「選項」——那兩筆等於不存在。
const QUIRK_OPTION_QUIRKS = rulesData.quirks.filter((q) => Array.isArray(q.options));
check('J7 原書寫「選擇一個選項」的共 11 個',
  rulesData.quirks.filter((q) => q.desc && q.desc.includes('選擇一個選項')).length, 11);
// ※ 這條原本寫「只有 2 個會改數值，所以只有它們有結構化選項」。
//   F-027（2026-10-27）之後**不再成立，而且不該成立**：
//   天才的宿敵（選擅長領域：儀式／技能／咒語）沒有機械效果，但那個選擇要能記錄下來、
//   要能印在紙卡上——「選了什麼」本身就是玩家需要的資訊，不是只有「會改數字」才值得存。
//   所以守的對象換成兩件事：
//   ①**會改數值**的仍然只有那兩個（下面那條 EFFECT_OPTIONS 才是真正的守門員）；
//   ②新增的敘事選項**不得偷偷帶 effects**——那會讓一個純敘事選擇改到角色數值。
check('J7 有結構化選項的金手指（含純敘事）',
  QUIRK_OPTION_QUIRKS.map((q) => q.name).sort(), ['倖存者', '墮落天使', '天才的宿敵'].sort());
check('J7 只有真的會改數值的金手指才帶 effects',
  [...new Set(QUIRK_OPTION_QUIRKS.filter((q) => q.options.some((o) => o.effects)).map((q) => q.name))].sort(),
  ['倖存者', '墮落天使'].sort());
check('J7 天才的宿敵是 3 選 1 的純敘事選項（不得帶 effects）',
  (rulesData.quirks.find((q) => q.name === '天才的宿敵').options || []).map((o) => o.id).sort(),
  ['ritual', 'skill', 'spell'].sort());
check('J7 天才的宿敵的選項沒有任何一個帶 effects',
  (rulesData.quirks.find((q) => q.name === '天才的宿敵').options || []).some((o) => o.effects), false);

const EFFECT_OPTIONS = QUIRK_OPTION_QUIRKS
  .flatMap((q) => q.options.filter((o) => o.effects).map((o) => `${q.name}/${o.id}`))
  .sort();
// 2026-10-27（F-025）新增 `倖存者/proficiency`。
// 這條以前寫的是「只有倖存者③與墮落天使③帶機械效果」——那不是規則，是**缺陷的形狀**：
// 倖存者① 原書寫「獲得裝備職業近戰武器、職業遠程武器、職業盾牌與職業防具的能力」，
// 但資料層沒有 `effects`，所以選了之後四項熟練度**全部仍是 false**，玩家在裝備步驟被擋下，
// 而且看不出是 App 沒做。所以這條斷言從「只有 2 個」改成「恰好這 3 個」，
// 並在下面 §J9 逐一驗證這三個效果真的進到引擎。
check('J7 帶結構化效果的選項恰好這 3 個（倖存者①②③ 與墮落天使③）',
  EFFECT_OPTIONS, ['倖存者/ip', '倖存者/proficiency', '墮落天使/mp'].sort());

const survivorBase = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '倖存者' }));
const survivorIp = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '倖存者', quirkChoice: 'ip' }));
check('J7 倖存者沒選選項 → 最大 IP 仍是 6（行為與以前相同）', survivorBase.maxIp, 6);
check('J7 倖存者③ → 最大 IP 6 + 2 = 8', survivorIp.maxIp, 8);
check('J7 倖存者③ 的標籤寫進 breakdown',
  survivorIp.breakdown.ip.terms.some((t) => t.label === '金手指 倖存者 選項'), true);
check('J7 倖存者①（裝備熟練）不影響 IP（它的效果在熟練度，不在 IP）',
  calculateCharacterStats(mk({ attributes: ALL_8, quirk: '倖存者', quirkChoice: 'proficiency' })).maxIp, 6);

const angelBase = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '墮落天使' }));
const angelMp = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '墮落天使', quirkChoice: 'mp' }));
check('J7 墮落天使③ → 最大 MP 多 10', angelMp.maxMp - angelBase.maxMp, 10);

check('J7 選了資料裡沒有的 id → 沒有加值',
  calculateCharacterStats(mk({ attributes: ALL_8, quirk: '倖存者', quirkChoice: 'no-such-id' })).maxIp, 6);
check('J7 沒選金手指時 quirkChoice 無效',
  calculateCharacterStats(mk({ attributes: ALL_8, quirk: '無', quirkChoice: 'ip' })).maxIp, 6);
check('J7 名稱自己加了註記也認得（舊存檔相容）',
  calculateCharacterStats(mk({ attributes: ALL_8, quirk: '倖存者（自奇）', quirkChoice: 'ip' })).maxIp, 8);
// 這條守的是「沒有結構化效果的選項要回空物件」。原本拿倖存者①當例子，
// 但 F-025 之後倖存者① 有 `profs` 效果了，所以改拿墮落天使①（道具）——
// 它永遠不會有 `effects`，因為「獲得一個價值 1000z 以下的道具」不可能由 App 代選。
check('J7 getQuirkOptionEffects 對純敘事選項回空物件',
  getQuirkOptionEffects({ quirk: '墮落天使', quirkChoice: 'item' }), {});
check('J7 getQuirkOptionEffects 精確回 effects',
  getQuirkOptionEffects({ quirk: '墮落天使', quirkChoice: 'mp' }), { mp: 10 });
check('J7 新建角色 quirkChoice 預設空字串（不替玩家選）',
  createNewCharacter().quirkChoice, '');
check('J7 帶選項的金手指沒選 → 一筆 warning',
  validateCharacter(mk({ attributes: ALL_8, quirk: '倖存者' })).warnings
    .some((w) => w.field === 'quirkChoice'), true);
check('J7 選好了就不再警告',
  validateCharacter(mk({ attributes: ALL_8, quirk: '倖存者', quirkChoice: 'ip' })).warnings
    .some((w) => w.field === 'quirkChoice'), false);

// ── J8 金手指的相性、免疫與條件式防禦（§CG）
//
// 46 個金手指裡只有 11 個帶明確數值。這一段守的是「資料層寫了，引擎就真的算」——
// 以前引擎只有兩段 `quirkName.includes(...)` 的硬編碼，其餘全部落空。
const fxOf = (over) => calculateCharacterStats(mk({ attributes: ALL_8, ...over })).quirkEffects;

const undeadFx = fxOf({ quirk: '亡者歸來' });
check('J8 亡者歸來：暗／毒傷害免疫',
  undeadFx.immuneDamage, ['暗', '毒']);
check('J8 亡者歸來：光易傷', undeadFx.vulnerabilities, ['光']);
check('J8 亡者歸來：免疫中毒', undeadFx.immuneStatuses, ['中毒']);

const robotFx = fxOf({ quirk: '機器人' });
check('J8 機器人：毒免疫、土抗性、免疫中毒',
  [robotFx.immuneDamage, robotFx.resistances, robotFx.immuneStatuses],
  [['毒'], ['土'], ['中毒']]);

check('J8 墮落天使：暗／光抗性', fxOf({ quirk: '墮落天使' }).resistances, ['暗', '光']);

const noneFx = fxOf({ quirk: '無' });
check('J8 沒選金手指時全部為空（不影響任何人）',
  [noneFx.resistances, noneFx.vulnerabilities, noneFx.immuneDamage, noneFx.immuneStatuses],
  [[], [], [], []]);

// 條件式防禦：NEUTRAL_EQUIP 是空手、無盾、無甲
const bareNoQuirk = calculateCharacterStats(mk({ attributes: ALL_8 }));
const unarmed = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '空手道' }));
check('J8 空手道：空手空盾 → 物防 +1',
  unarmed.breakdown.def.total - bareNoQuirk.breakdown.def.total, 1);
check('J8 空手道：空手空盾 → 魔防 +1',
  unarmed.breakdown.mdef.total - bareNoQuirk.breakdown.mdef.total, 1);
check('J8 空手道的物防標籤寫進 breakdown',
  unarmed.breakdown.def.terms.some((t) => t.label === '金手指 空手道 物防 +1'), true);
check('J8 空手道的徒手傷害 +6', unarmed.quirkEffects.unarmedDamageBonus, 6);

const armedWith = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '空手道', equipment: LIGHT_EQUIP }));
const armedWithout = calculateCharacterStats(mk({ attributes: ALL_8, equipment: LIGHT_EQUIP }));
check('J8 空手道：拿了盾牌就不給加值',
  armedWith.breakdown.def.total - armedWithout.breakdown.def.total, 0);

// ⚠️ `徒手打擊` 是武器表裡的一筆（category 鬥毆、cost 0、hands 1），而開卡預設的
// mainHand 正是它——所以「空手」不能寫成 `!mainHandDef`，否則每個新角都拿不到空手道。
const UNARMED_EQUIP = { mainHand: '徒手打擊', offHand: '徒手打擊', armor: '無裝甲 / 冒險服', accessory: '' };
const unarmedReal = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '空手道', equipment: UNARMED_EQUIP }));
const unarmedRealBare = calculateCharacterStats(mk({ attributes: ALL_8, equipment: UNARMED_EQUIP }));
check('J8 空手道：開卡預設的「徒手打擊」也算空手',
  unarmedReal.breakdown.def.total - unarmedRealBare.breakdown.def.total, 1);

// 主手放盾牌時 `mainHandDef`（武器表查詢）也是 null，只看它會把雙盾誤判成空手。
const shieldInMain = { mainHand: '青銅圓盾', offHand: '無盾牌', armor: '無裝甲 / 冒險服', accessory: '' };
const shieldMainWith = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '空手道', equipment: shieldInMain }));
const shieldMainBare = calculateCharacterStats(mk({ attributes: ALL_8, equipment: shieldInMain }));
check('J8 空手道：主手拿盾不算空手（不能誤判）',
  shieldMainWith.breakdown.def.total - shieldMainBare.breakdown.def.total, 0);

const beastBare = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '會說話的野獸' }));
check('J8 會說話的野獸：防具欄空 → 物防 +2',
  beastBare.breakdown.def.total - bareNoQuirk.breakdown.def.total, 2);
const beastArmored = calculateCharacterStats(mk({
  attributes: ALL_8, quirk: '會說話的野獸', equipment: { ...NEUTRAL_EQUIP, armor: '旅行皮甲' }
}));
const beastArmoredBare = calculateCharacterStats(mk({
  attributes: ALL_8, equipment: { ...NEUTRAL_EQUIP, armor: '旅行皮甲' }
}));
check('J8 會說話的野獸：穿了防具就不給加值',
  beastArmored.breakdown.def.total - beastArmoredBare.breakdown.def.total, 0);

// 多組選項（`optionGroups`）：草木成精要選「免疫狀態」＋「易傷屬性」兩件事
const plantFx = fxOf({ quirk: '草木成精', quirkChoice: { immune: '眩暈', vuln: '火' } });
check('J8 草木成精：兩組都選了 → 兩個效果都生效',
  [plantFx.immuneStatuses, plantFx.vulnerabilities], [['眩暈'], ['火']]);

const plantHalf = fxOf({ quirk: '草木成精', quirkChoice: { immune: '憤怒' } });
check('J8 草木成精：只選一半 → 只有那一半生效',
  [plantHalf.immuneStatuses, plantHalf.vulnerabilities], [['憤怒'], []]);

const ghostFx = fxOf({ quirk: '通智幽魂', quirkChoice: { resist1: '火', resist2: '冰', vuln: '暗' } });
check('J8 通智幽魂：兩組抗性＋一組易傷',
  [ghostFx.resistances, ghostFx.vulnerabilities], [['火', '冰'], ['暗']]);

check('J8 巫術後裔：吸收', fxOf({ quirk: '巫術後裔', quirkChoice: { absorb: '毒' } }).absorption, ['毒']);

check('J8 getQuirkEffects 把本體與選項分開回報',
  (() => {
    const q = getQuirkEffects({ quirk: '倖存者', quirkChoice: 'ip' });
    return [q.body.hp, q.body.mp, q.option.ip];
  })(), [5, 5, 2]);
check('J8 getQuirkEffects 對沒選金手指回固定形狀（不是 null）',
  getQuirkEffects({ quirk: '無' }).resistances, []);

const plantWarn = (choice) => validateCharacter(mk({ attributes: ALL_8, quirk: '草木成精', quirkChoice: choice }))
  .warnings.find((w) => w.field === 'quirkChoice');
check('J8 多組金手指沒選時警告寫出「要選 2 件事」',
  plantWarn('')?.message, '金手指「草木成精」要選 2 件事（原書：選擇選項）');
check('J8 多組金手指只選一半時仍然警告',
  Boolean(plantWarn({ immune: '眩暈' })), true);
check('J8 多組金手指兩組都選了就不再警告',
  plantWarn({ immune: '眩暈', vuln: '火' }), undefined);

// ── J6 二選一判定：必須只看「最大 HP 或 最大 MP」
const fbOf = (cn) => {
  const c = rulesData.classes[cn] || {};
  return (c.freeBenefits || '') + ' ' + (c.freeBonus || '');
};
const CHOICE_CLASSES = ['秘儀師【變體】', '死靈術士', '舞者', '祈喚者', '植物學家', '卡牌大師'];
CHOICE_CLASSES.forEach((cn) => {
  check(`J6 ${cn} 判定為 HP/MP 二選一`, isHpMpChoiceBenefit(fbOf(cn)), true);
});
// 「或」出現在武器類別（而不是 HP/MP 兩側）時不得誤判——原本這是
// 暗黑之刃【Playtest】的案例；該職業已於 2026-10-19 依使用者裁定刪除（§BE），
// 改用合成字串保留同一條回歸護欄（被測的是 `isHpMpChoiceBenefit` 的判定規則）。
check('J6 「職業近戰 或 遠程」屬武器類別，不得判為 HP/MP 二選一',
  isHpMpChoiceBenefit('HP +5，職業近戰 或 遠程（二選一）'), false);
check('J6 守護者（固定 HP +5）不得判為二選一', isHpMpChoiceBenefit(fbOf('守護者')), false);
check('J6 機師（固定 HP +5，近戰/遠程皆給）不得判為二選一', isHpMpChoiceBenefit(fbOf('機師')), false);
check('J6 全 29 個職業中，僅 6 個屬 HP/MP 二選一',
  Object.keys(rulesData.classes).filter((cn) => isHpMpChoiceBenefit(fbOf(cn))).length, 6);

// ── J7 二選一的實際數值
const choiceStats = (cn, benefit) => calculateCharacterStats(mk({
  attributes: ALL_8,
  classes: [{ className: cn, level: 5, skills: [], ...(benefit ? { chosenBenefit: benefit } : {}) }]
}));
CHOICE_CLASSES.forEach((cn) => {
  check(`J7 ${cn} 指定 MP -> HP 45 / MP 50`, [choiceStats(cn, 'MP').maxHp, choiceStats(cn, 'MP').maxMp], [45, 50]);
  check(`J7 ${cn} 指定 HP -> HP 50 / MP 45`, [choiceStats(cn, 'HP').maxHp, choiceStats(cn, 'HP').maxMp], [50, 45]);
  check(`J7 ${cn} 未指定 -> 沿用既有預設 HP +5`, [choiceStats(cn).maxHp, choiceStats(cn).maxMp], [50, 45]);
});
// 非二選一職業即使被指定 chosenBenefit，也不能改變固定 HP +5
// （原本用 暗黑之刃【Playtest】 驗這條；該職業已刪除，改用守護者驗同一個不變式）
check('J7 非二選一職業（守護者）即使被指定 MP，仍為固定 HP +5',
  [choiceStats('守護者', 'MP').maxHp, choiceStats('守護者', 'MP').maxMp], [50, 45]);

// ── J8 二選一職業的標籤要標明點數落在哪一邊
check('J8 二選一選 HP 時標籤為（HP）',
  choiceStats('舞者', 'HP').breakdown.hp.terms.some((t) => t.label === '舞者 免費增益（HP）'), true);
check('J8 二選一選 MP 時標籤為（MP）',
  choiceStats('舞者', 'MP').breakdown.mp.terms.some((t) => t.label === '舞者 免費增益（MP）'), true);
check('J8 未指定時標籤仍為（HP）',
  choiceStats('舞者').breakdown.hp.terms.some((t) => t.label === '舞者 免費增益（HP）'), true);

// ── J9 機師載具的防禦覆蓋（Techno Fantasy Atlas p.161）
const mountedStats = calculateCharacterStats(mk({
  attributes: ALL_8,
  pilotVehicle: { isMounted: true, activeModules: ['standard_plating', 'shield_module', 'shield_module'] }
}));
check('J9 標準鍍層 物防 11 + 盾牌模組 2×2 = 15', mountedStats.def, 15);
check('J9 標準鍍層 魔防 10 + 盾牌模組 2×2 = 14', mountedStats.mdef, 14);
check('J9 載具物防逐項相加 = 15', sumTerms(mountedStats.breakdown.def), 15);
check('J9 載具物防首項為模組固定值 11', mountedStats.breakdown.def.terms[0].value, 11);

const flexStats = calculateCharacterStats(mk({
  attributes: ALL_8,
  pilotVehicle: { isMounted: true, activeModules: ['flexible_plating'] }
}));
check('J9 柔性鍍層 物防 = 靈巧 8 + 2 = 10', flexStats.def, 10);
check('J9 柔性鍍層 魔防 = 洞察 8 + 1 = 9', flexStats.mdef, 9);
check('J9 柔性鍍層物防逐項相加 = 10', sumTerms(flexStats.breakdown.def), 10);

// ─────────────────────────────────────────────────────────── K
section('K. 等級的單一讀取點、裝備回退、物語點（2026-10-06 修正）');

// 等級：玩家可以直接編輯那個欄位（編輯器有 5～50 的數字框），所以它才是權威。
// 以前「卡片讀 char.level、三頁表格讀職業等級總和」，同一張卡會顯示兩個不同的等級。
check('getCharacterLevel 讀玩家設定的等級', getCharacterLevel(mk({ level: 7 })), 7);
check('沒有等級時退回開卡規則的起始等級',
  getCharacterLevel({}), DEFAULT_CREATION_RULES.startingLevel);
check('等級最低就是開卡規則的起始等級（使用者裁定：開卡規則就是最低 5）',
  calculateCharacterStats(mk({ level: 1 })).maxHp,
  calculateCharacterStats(mk({ level: 5 })).maxHp);
check('起始等級由開卡規則決定（不是寫死 5）',
  calculateCharacterStats(mk({ level: 3 })).maxHp
    === calculateCharacterStats(mk({ level: DEFAULT_CREATION_RULES.startingLevel })).maxHp,
  true);

// 職業等級總和與角色等級對不上時，要**講出來**，而不是偷偷用另一個數字蓋掉
const drifted = mk({ level: 5, classes: [{ className: '武器大師', level: 2, skills: [] }] });
check('職業等級總和與角色等級不一致 -> 產生一則提醒',
  validateCharacter(drifted).warnings.some((w) => w.message.includes('職業等級總和為 2')),
  true);
check('兩者一致時不提醒',
  validateCharacter(mk({ level: 5, classes: [{ className: '武器大師', level: 3, skills: [] }, { className: '吟唱者', level: 2, skills: [] }] }))
    .warnings.some((w) => w.message.includes('職業等級總和')),
  false);

// 魔晶石制是**規則明訂的例外**（p.134）：「invest 1 level into an Innate Class or into a
// mnemosphere of their choice」——投進魔石時職業等級不會 +1，所以「職業等級總和」本來就會
// 落在角色等級之後。2026-10-22 之前這裡用等號比，於是 p.134 **自己舉的例子**
// （20 級角色只有 5 級在固有職業、其餘 15 級投在魔石）會被報成漂移。
// p.140 補上真正的下限：「must invest at least 5 levels among three Innate Classes」。
const TECHNOMANCY_RULES = { ...DEFAULT_CREATION_RULES, technospheres: 'full', startingLevel: 15 };
const techno = (levels, rules = TECHNOMANCY_RULES) => mk({
  level: rules.startingLevel,
  classes: levels.map((lv, i) => ({
    className: ['元素師', '靈能者', '靈師'][i], level: lv, skills: []
  })),
  creationRules: rules
});

check('K10 魔晶石制：職業等級總和低於角色等級不是漂移（p.134 的例子）',
  validateCharacter(techno([2, 2, 1])).warnings.some((w) => w.message.includes('職業等級總和')),
  false);
check('K11 魔晶石制：職業總和 4 級 < 5 級下限 -> 報 p.140',
  validateCharacter(techno([2, 1, 1])).warnings.some((w) => w.message.includes('至少 5 級')),
  true);
check('K12 那一條是 error（擋定稿），不是 warning',
  validateCharacter(techno([2, 1, 1])).errors.some((w) => w.message.includes('至少 5 級')),
  true);
check('K13 職業總和剛好 5 級 -> 不報',
  validateCharacter(techno([2, 2, 1])).warnings.some((w) => w.message.includes('至少')),
  false);
check('K14 職業總和超過角色等級 -> 仍要報（點數守恆）',
  validateCharacter(techno([10, 10, 10])).warnings.some((w) => w.message.includes('超過角色等級')),
  true);
check('K15 起始等級 3 級（GM 自訂）-> 下限跟著降到 3，不是硬套 5',
  validateCharacter(techno([1, 1, 1], { ...DEFAULT_CREATION_RULES, technospheres: 'full', startingLevel: 3 }))
    .warnings.some((w) => w.message.includes('至少')),
  false);
check('K16 下限常數就是 p.140 的 5 級', INNATE_MIN_LEVELS, 5);

// 裝備回退：一律回**具名的中性條目**，不是「資料表第一筆」
// （第一筆剛好是中性值只是運氣；哪天有人把新裝備插到最前面就會靜默多給加值）
const noArmorName = calculateCharacterStats(mk({
  attributes: ALL_8,
  equipment: { armor: '資料表裡沒有的名字', mainHand: '徒手打擊', offHand: '無盾牌' }
}));
const neutralArmor = calculateCharacterStats(mk({ attributes: ALL_8 }));
check('防具名字查不到 -> 等同中性裝甲（物防）', noArmorName.def, neutralArmor.def);
check('防具名字查不到 -> 等同中性裝甲（魔防）', noArmorName.mdef, neutralArmor.mdef);
check('回退是「具名中性條目」而不是陣列第一筆',
  rulesData.equipment.armors[0].name, '無裝甲 / 冒險服');
check('盾牌表的第一筆也是中性條目（回退才不會白送加值）',
  rulesData.equipment.shields[0].name, '無盾牌');
const unknownShield = calculateCharacterStats(mk({
  attributes: ALL_8,
  equipment: { armor: '無裝甲 / 冒險服', mainHand: '徒手打擊', offHand: '資料表裡沒有的盾' }
}));
check('副手名字查不到 -> 等同無盾牌', unknownShield.def, neutralArmor.def);

// ─────────────────────────────────────────────────────────── 死靈術士【殘酷的誕生】的僕從
section('死靈術士【殘酷的誕生】：僕從代價（HP／MP 上限各減去該 NPC 的等級）');
const noMinion = stats();
const withMinion = stats({ necroData: { minion: { active: true, npcLevel: 7 } } });
check('有僕從時最大 HP 減去 NPC 等級', noMinion.maxHp - withMinion.maxHp, 7);
check('有僕從時最大 MP 減去 NPC 等級', noMinion.maxMp - withMinion.maxMp, 7);
// 官方：「如果你的僕從被摧毀，你的 HP 和 MP 上限會恢復正常」
const destroyed = stats({ necroData: { minion: { active: false, npcLevel: 7 } } });
check('僕從被摧毀後 HP 上限恢復正常', destroyed.maxHp, noMinion.maxHp);
check('僕從被摧毀後 MP 上限恢復正常', destroyed.maxMp, noMinion.maxMp);
// 沒有 active 這個旗標（舊存檔或半填狀態）不該倒扣
check('沒有 active 旗標時不倒扣', stats({ necroData: { minion: { npcLevel: 7 } } }).maxHp, noMinion.maxHp);
check('NPC 等級 0 不會倒扣', stats({ necroData: { minion: { active: true, npcLevel: 0 } } }).maxHp, noMinion.maxHp);

// ─────────────────────────────────────────────────────────── L
section('L. 定制武器進引擎（HF p.106）');

const cwSpec = createCustomWeaponSpec({
  name: '戰車', category: '重型', range: '近戰', accuracy: 'DEX + MIG',
  customizations: ['defenseBoost', 'magicDefenseBoost']
});
const cwChar = mk({
  attributes: ALL_8,
  equipment: { mainHand: '戰車', offHand: '無盾牌', armor: '無裝甲 / 冒險服', accessory: '' },
  customWeapons: [cwSpec]
});
const cwStats = calculateCharacterStats(cwChar);
const plainStats = calculateCharacterStats(mk({ attributes: ALL_8 }));

check('定制武器被引擎認得（主手解析得到條目）', cwStats.mainHandWeapon?.isCustomWeapon, true);
check('【物防提升】+2 進物防', cwStats.def, plainStats.def + 2);
check('【魔防提升】+2 進魔防', cwStats.mdef, plainStats.mdef + 2);
check('逐項分解看得到物防提升',
  cwStats.breakdown.def.terms.some((t) => t.label.includes('物防提升')), true);
check('物防提升的逐項相加等於合計', sumTerms(cwStats.breakdown.def), cwStats.def);
check('【物防提升】回報 countsAsShield（技能判定要用）', cwStats.countsAsShield, true);
check('沒選物防提升就不算盾牌',
  calculateCharacterStats(mk({
    attributes: ALL_8,
    equipment: { mainHand: '戰車', offHand: '無盾牌', armor: '無裝甲 / 冒險服', accessory: '' },
    customWeapons: [createCustomWeaponSpec({ name: '戰車', customizations: ['accurate'] })]
  })).countsAsShield, false);
check('雙手定制武器 → 副手不生效（維持 §U 的規則）',
  calculateCharacterStats(mk({
    attributes: ALL_8,
    equipment: { mainHand: '戰車', offHand: '符文圓盾', armor: '無裝甲 / 冒險服', accessory: '' },
    customWeapons: [cwSpec]
  })).def, cwStats.def);

// 規則沒開就不該存在
check('規則未開放卻帶著定制武器 → 錯誤',
  validateCharacter({ ...cwChar, creationRules: { ...DEFAULT_CREATION_RULES, allowCustomWeapon: false } })
    .errors.some((e) => e.message.includes('未開放【定制武器】')), true);
check('規則開放時沒有這條錯誤',
  validateCharacter({ ...cwChar, creationRules: { ...DEFAULT_CREATION_RULES, allowCustomWeapon: true } })
    .errors.some((e) => e.message.includes('未開放【定制武器】')), false);
check('規格本身不合法（超出名額）→ 錯誤',
  validateCharacter({
    ...cwChar,
    creationRules: { ...DEFAULT_CREATION_RULES, allowCustomWeapon: true },
    customWeapons: [createCustomWeaponSpec({ name: '壞的', customizations: ['quick', 'accurate', 'defenseBoost'] })]
  }).errors.some((e) => e.message.includes('超出名額')), true);

// ─────────────────────────────────────────────────────────── M
section('M. 金手指選項真的生效（F-025，2026-10-27）');

// 這一段守的是 P12 測試抓到的「選了等於沒選」。
// 三個選項在原書都有明確的機械後果，但以前資料層只寫了說明文字、沒有結構化效果，
// 所以選了之後角色卡一個數字都不會變，玩家也看不出是 App 沒做。
//
// 判定方式刻意不寫死金手指名稱：全部從資料層的 `effects` 推導，
// 這樣下一個金手指要給熟練度或起始資金時，只要改 JSON 就會被這裡守到。

// ── 倖存者①：裝備熟練度
const profOf = (over) => getProficiencies(mk({ attributes: ALL_8, ...over }));
const NO_PROF = { martialMelee: false, martialRanged: false, martialArmor: false, martialShields: false };

check('M 沒選金手指 → 四項職業武裝熟練度全 false', profOf({}), NO_PROF);
check('M 倖存者但沒選選項 → 仍是四項全 false（不替玩家決定）', profOf({ quirk: '倖存者' }), NO_PROF);
check('M 倖存者①（裝備熟練）→ 四項全部 true',
  profOf({ quirk: '倖存者', quirkChoice: 'proficiency' }),
  { martialMelee: true, martialRanged: true, martialArmor: true, martialShields: true });
// 反向控制：同一組的四項要能各自獨立。若哪天有人把 OR 迴圈寫成「設一項就全設」，
// 上面那條會照樣綠燈（因為期望值剛好也是四項全 true），只有這條會叫。
check('M 倖存者③（+2 IP）不會順帶給熟練度', profOf({ quirk: '倖存者', quirkChoice: 'ip' }), NO_PROF);
check('M 倖存者②（學咒語）不會順帶給熟練度', profOf({ quirk: '倖存者', quirkChoice: 'spell' }), NO_PROF);

// ── 【類別訓練】（公測英雄技能）：所選類別 → 那一項熟練度（第三期）
// 原文：「從十種武器類別中選擇一種……你獲得裝備屬於所選類別的職業武器之能力」。
// 所選類別存在 `flowState['heroic:類別訓練'].choice`（跑團卡的下拉寫入）。
// 以前這條完全沒接：選了技能，熟練度仍然四項全 false，畫面卻沒有任何解釋。
const trained = (choice) => getProficiencies(mk({
  attributes: ALL_8,
  flowState: { 'heroic:類別訓練': { n: 0, on: false, choice } }
}));
check('M 類別訓練選「劍」→ 近戰武器熟練', trained('劍').martialMelee, true);
check('M 類別訓練選「劍」→ 不會順帶給遠程', trained('劍').martialRanged, false);
check('M 類別訓練選「弓」→ 遠程武器熟練', trained('弓').martialRanged, true);
// 技能原文寫「奧祕／格鬥」，裝備表的 category 是「奧術／鬥毆」——值一律用資料層的字。
check('M 類別訓練選「奧術」→ 近戰（原文寫「奧祕」，值是資料層的「奧術」）',
  trained('奧術').martialMelee, true);
// 反向：它只給**武器**，不給防具與盾牌。多給一項會讓玩家以為自己能穿重甲。
check('M 類別訓練不給職業防具', trained('劍').martialArmor, false);
check('M 類別訓練不給職業盾牌', trained('劍').martialShields, false);
check('M 沒選類別 → 四項全 false（不替玩家決定）', trained(''), NO_PROF);
check('M 選了不存在的類別 → 四項全 false（不猜）', trained('雷射砲'), NO_PROF);

// ── 富家子弟：起始資金 +1000z
// 原書寫「你的初始資金將增加 1000z」。這裡驗的是「引擎算得出這個加成」；
// 「編輯器換金手指時會不會重複加／該不該退」屬於 UI 行為，由 §CJ 那類的元件測試守。
const ZENIT_BASE = mk({ attributes: ALL_8 }).zenit;
check('M 富家子弟的起始資金加成是 1000', getQuirkStartingZenitBonus({ quirk: '富家子弟' }), 1000);
check('M 沒選金手指 → 起始資金加成 0', getQuirkStartingZenitBonus({ quirk: '無' }), 0);
check('M 金手指加成不會自己跑進 zenit（zenit 仍是第 1 步擲出的值）',
  mk({ attributes: ALL_8, quirk: '富家子弟' }).zenit, ZENIT_BASE);
// 這條說明「為什麼編輯器需要 applyQuirkChoice 那個帳本」：
// 起始資金在第 1 步就結算了，金手指在第 5 步才選，所以不可能在結算時算進去。
// 若哪天有人以為「引擎會自動加」，這條會立刻失敗並指向正確做法。
check('M 起始資金與金手指加成是兩個獨立欄位（不是同一個數字）',
  [typeof mk({ attributes: ALL_8, quirk: '富家子弟' }).zenit, getQuirkStartingZenitBonus({ quirk: '富家子弟' })],
  ['number', 1000]);

// ── 玩家代選不了的選項：要有一句「去哪挑」，不能靜靜地什麼都不說
const MANUAL_OPTIONS = QUIRK_OPTION_QUIRKS
  .flatMap((q) => q.options.filter((o) => o.manual).map((o) => `${q.name}/${o.id}`))
  .sort();
check('M 有 3 個選項需要玩家自己去別處挑（咒語 ×2、道具 ×1）',
  MANUAL_OPTIONS, ['倖存者/spell', '墮落天使/item', '墮落天使/spell'].sort());
check('M 需要代選的選項都寫了 `manual` 指路，不是空白',
  MANUAL_OPTIONS.filter((k) => {
    const [qn, oid] = k.split('/');
    const q = rulesData.quirks.find((x) => x.name === qn);
    const o = q.options.find((x) => x.id === oid);
    return !o.manual || o.manual.trim().length < 4;
  }), []);
// 反向控制：`manual` 只該出現在「沒有結構化效果」的選項上。
// 兩者同時存在代表資料互相矛盾——到底 App 會代做，還是要玩家自己做？
check('M 有結構化效果的選項不該再叫人自己去挑',
  QUIRK_OPTION_QUIRKS.flatMap((q) => q.options.filter((o) => o.effects && o.manual).map((o) => `${q.name}/${o.id}`)), []);

// ── 換金手指的帳本：`buildQuirkPatch`
// 這三條守的是「畫面看不出來、但錢會算錯」的錯法。用純函式驗，不靠點按鈕。
const richStart = mk({ attributes: ALL_8, zenit: 500 });
const patchToRich = buildQuirkPatch(richStart, '富家子弟', '');
check('M 換成富家子弟 → zenit 從 500 變 1500', patchToRich.zenit, 1500);
check('M 換成富家子弟 → 帳本記住已經補了 1000', patchToRich.quirkZenitBonus, 1000);
check('M 換成富家子弟 → 同時寫入金手指名稱與選項（一次寫完，不留中間狀態）',
  [patchToRich.quirk, patchToRich.quirkChoice], ['富家子弟', '']);

// 錯誤類型 1：來回換金手指重複加。
const afterRich = { ...richStart, ...patchToRich };
check('M 富家子弟 → 無 → 富家子弟，金額只加一次（1500 而不是 2500）',
  (() => {
    const off = { ...afterRich, ...buildQuirkPatch(afterRich, '無', '') };
    const on = { ...off, ...buildQuirkPatch(off, '富家子弟', '') };
    return [off.zenit, on.zenit];
  })(), [500, 1500]);

// 錯誤類型 2：換走時沒退。
check('M 從富家子弟換成別的金手指 → 1000z 要退回',
  (() => {
    const off = { ...afterRich, ...buildQuirkPatch(afterRich, '倖存者', 'ip') };
    return [off.zenit, off.quirkZenitBonus];
  })(), [500, 0]);

// 錯誤類型 3：帳本沒更新。上面兩條已經間接守住，這裡再直接檢查一次帳本本身。
check('M 帳本跟著金手指一起歸零，不是只改 zenit',
  buildQuirkPatch({ ...afterRich }, '無', '').quirkZenitBonus, 0);

// 差額為 0 時不要動 zenit —— 否則每次換金手指都留一筆「金額沒變」的歷史。
check('M 沒加成的金手指之間互換 → 欄位包裡沒有 zenit（不寫無意義的歷史）',
  Object.prototype.hasOwnProperty.call(buildQuirkPatch(mk({ attributes: ALL_8 }), '倖存者', 'ip'), 'zenit'), false);
// 邊界：錢不夠扣的時候不能變成負數。
check('M zenit 不足 1000 時換走富家子弟 → 歸零而不是負數',
  buildQuirkPatch({ quirk: '富家子弟', quirkChoice: '', quirkZenitBonus: 1000, zenit: 300 }, '無', '').zenit, 0);

// ─────────────────────────────────────────────────────────── N
section('N. 徒手傷害加進攻擊公式（F-024，2026-10-27）');

// 這一段守的是「算對了但沒接到公式上」。
// 【空手道】的 +6 一直都有算出來、編輯器也印得出來，但跑團面板的攻擊公式
// 讀的是**武器條目自己的 `damage`**（`【HR + 0】物理`），所以實戰永遠是 +0。
// 玩家看到「編輯器說 +6、打團寫 +0」，只能自己記著手動加。
const UNARMED_ONLY = { mainHand: '徒手打擊', offHand: '徒手打擊', armor: '無裝甲 / 冒險服', accessory: '' };
const karate = calculateCharacterStats(mk({ attributes: ALL_8, quirk: '空手道', equipment: UNARMED_ONLY }));
const karateBare = calculateCharacterStats(mk({ attributes: ALL_8, equipment: UNARMED_ONLY }));

check('N 空手道：quirkEffects 的徒手加成是 6', karate.quirkEffects.unarmedDamageBonus, 6);
check('N 空手道：引擎產出的主手武器傷害式含 HR + 6（這才是修好的地方）',
  karate.mainHandWeapon.damage, '【HR + 6】物理');
check('N 沒有金手指：主手武器傷害式維持 HR + 0', karateBare.mainHandWeapon.damage, '【HR + 0】物理');

// 30 級後改成 +10（原書寫在同一個條目裡）
const karate30 = calculateCharacterStats(mk({ attributes: ALL_8, level: 30, quirk: '空手道', equipment: UNARMED_ONLY }));
check('N 空手道 30 級：徒手加成變 10', karate30.quirkEffects.unarmedDamageBonus, 10);
check('N 空手道 30 級：傷害式含 HR + 10', karate30.mainHandWeapon.damage, '【HR + 10】物理');
check('N 空手道 29 級：仍是 +6（升級門檻不能提前）',
  calculateCharacterStats(mk({ attributes: ALL_8, level: 29, quirk: '空手道', equipment: UNARMED_ONLY })).mainHandWeapon.damage,
  '【HR + 6】物理');

// 拿著武器時不該多 6 點——加成只屬於「徒手」。
// 刻意挑【短匕首】（HR + 4）而不是【青銅劍】（HR + 6）：後者的 +6 剛好跟空手道的加成一樣，
// 就算程式錯誤地把加成也套上去，數字會變成 +12 才被抓到，看起來反而像「測試很弱」。
const karateArmed = calculateCharacterStats(mk({
  attributes: ALL_8, quirk: '空手道',
  equipment: { mainHand: '短匕首', offHand: '無盾牌', armor: '無裝甲 / 冒險服', accessory: '' }
}));
check('N 空手道拿短匕首：匕首的 HR 不受影響（仍是資料上的 +4）',
  karateArmed.mainHandWeapon.damage, '【HR + 4】物理');
check('N 空手道拿短匕首：不是徒手，所以引擎沒有改寫它的傷害式',
  karateArmed.mainHandWeapon.unarmedDamageBonus, undefined);
check('N 空手道拿短匕首：加成仍記在 quirkEffects 裡（資料沒丟，只是不套用）',
  karateArmed.quirkEffects.unarmedDamageBonus, 6);

// ⚠️ 這一條是「改到共用資料」的護欄。`mainHandDef` 是 `rulesData` 的共享物件，
// 如果直接改它的 `damage`，加成會寫進全站共用的武器表——下一個角色、NPC、
// 甚至對手的徒手攻擊都會變成 +6，而且重新整理也不會恢復。
check('N 計算完之後，武器表裡的徒手打擊仍是 HR + 0（沒有污染共用資料）',
  rulesData.equipment.weapons.find((w) => w.name === '徒手打擊').damage, '【HR + 0】物理');

// 跑團面板那兩處顯示屬於 UI 層，護欄寫在 `characterSheetUi.test.mjs` 的 §CK
// （那個檔才有讀原始碼的 `read()` 輔助函式）。

section('O. 免費增益二選一：一個判定入口（F-018，2026-10-27）');

// 這一節守的是「同一份資料有兩種寫法，就一定有人比錯」。
// 2026-10-27 之前：UI 按鈕寫大寫 `'HP'`／`'MP'`，但修改記錄與列印卡拿小寫 `'mp'`／`'hp'` 去比，
// 於是永遠不相等——玩家選了 MP，記錄卻寫「改為 最大 HP +5」，列印卡則什麼都不印。
check('O 正規化：MP → MP', normalizeBenefitKey('MP'), 'MP');
check('O 正規化：小寫 mp → MP', normalizeBenefitKey('mp'), 'MP');
check('O 正規化：混寫 Mp → MP', normalizeBenefitKey('Mp'), 'MP');
check('O 正規化：小寫 hp → HP', normalizeBenefitKey('hp'), 'HP');
check('O 正規化：空值 → 空字串', [normalizeBenefitKey(''), normalizeBenefitKey(null), normalizeBenefitKey(undefined)], ['', '', '']);
check('O 正規化：不認得的值 → 空字串（不要猜）', normalizeBenefitKey('IP'), '');

// resolveChosenBenefit 是二選一的唯一判定入口
check('O 舞者選 mp（舊存檔小寫）→ 判定為 MP',
  resolveChosenBenefit(rulesData.classes['舞者'], { className: '舞者', chosenBenefit: 'mp' }), 'MP');
check('O 舞者未選 → 預設 HP（不能兩邊都加）',
  resolveChosenBenefit(rulesData.classes['舞者'], { className: '舞者' }), 'HP');
check('O 守護者不是二選一 → 回空字串（固定增益沒有選擇）',
  resolveChosenBenefit(rulesData.classes['守護者'], { className: '守護者', chosenBenefit: 'MP' }), '');

// 實際數值：6 個職業用**小寫**存也必須算對（這正是舊存檔會踩到的情況）
CHOICE_CLASSES.forEach((cn) => {
  const s = choiceStats(cn, 'mp');
  check(`O ${cn} 存小寫 mp 也要得到 MP 50`, [s.maxHp, s.maxMp], [45, 50]);
});

// 標籤：三個消費端共用 describeFreeBenefit，說法不可能再漂移
check('O describeFreeBenefit 選 MP → 最大 MP +5',
  describeFreeBenefit(rulesData.classes['舞者'], { className: '舞者', chosenBenefit: 'MP' }), '最大 MP +5');
check('O describeFreeBenefit 選小寫 mp → 最大 MP +5',
  describeFreeBenefit(rulesData.classes['舞者'], { className: '舞者', chosenBenefit: 'mp' }), '最大 MP +5');
check('O describeFreeBenefit 未選 → 最大 HP +5',
  describeFreeBenefit(rulesData.classes['舞者'], { className: '舞者' }), '最大 HP +5');
check('O describeFreeBenefit 非二選一 → 印資料層原文',
  describeFreeBenefit(rulesData.classes['守護者'], { className: '守護者' }), 'HP +5，職業防具/盾牌');

// ─────────────────────────────────────────────────────────── P
section('P. 資源現值/上限解析、開卡等級同步與定稿後英雄技能領取');
const NEUTRAL_GEAR = { mainHand: '無武器', offHand: '無盾牌', armor: '無防具', accessory: '' };
const freshVitalChar = createNewCharacter({
  attributes: { dex: 8, ins: 8, mig: 8, wlp: 6 },
  level: 5,
  equipment: NEUTRAL_GEAR
});
// MIG d8×5 + Lv5 = 45, WLP d6×5 + Lv5 = 35, IP = 6
check('P1 新角 null 資源解析為滿上限',
  resolveVitalResources(freshVitalChar),
  { maxHp: 45, maxMp: 35, maxIp: 6, curHp: 45, curMp: 35, curIp: 6 });
check('P2 明確設為 0 時保留 0（不得回退為上限）',
  resolveVitalResources({ ...freshVitalChar, currentMp: 0, currentIp: 0 }),
  { maxHp: 45, maxMp: 35, maxIp: 6, curHp: 45, curMp: 0, curIp: 0 });
check('P3 精簡 mock 自帶 maxHp 時優先採納',
  resolveVitalResources({ currentHp: 10, maxHp: 40 }).maxHp, 40);
check('P4 statsOverride 最優先',
  resolveVitalResources({ ...freshVitalChar, currentMp: null }, { maxMp: 99 }).curMp, 99);

// syncCreationRulesPatch：未定稿改起始等級 → level 與未結算資金同步；已定稿不動 level
const patchTo30 = syncCreationRulesPatch(freshVitalChar, { startingLevel: 30 });
check('P5 未定稿把起始等級調到 30：同步 level=30 與起始預算 2000z',
  [patchTo30.level, patchTo30.zenit], [30, 2000]);
const richChar = { ...freshVitalChar, ...buildQuirkPatch(freshVitalChar, '富家子弟', '') };
const richTo30 = syncCreationRulesPatch(richChar, { startingLevel: 30 });
check('P6 未定稿調高起始等級保留金手指資金加成（2000 + 1000 = 3000z）',
  richTo30.zenit, 3000);
const rolledChar = { ...freshVitalChar, startingFundsRolled: true, zenit: 320 };
const rolledTo30 = syncCreationRulesPatch(rolledChar, { startingLevel: 30 });
check('P7 已結算起始資金後調規則：只同步 level，不覆寫錢包 zenit',
  [rolledTo30.level, rolledTo30.zenit], [30, undefined]);
const lockedCharForRules = { ...freshVitalChar, locked: true };
const lockedPatch = syncCreationRulesPatch(lockedCharForRules, { startingLevel: 30 });
check('P8 已定稿改開卡規則：不追溯改寫 level 與 zenit',
  [lockedPatch.level, lockedPatch.zenit], [undefined, undefined]);

// canOpenHeroicPickerInEditor
check('P9 未定稿時永遠允許打開英雄技能選單',
  canOpenHeroicPickerInEditor({ ...freshVitalChar, locked: false }), true);
check('P10 定稿但尚未精通任何職業：關閉選單入口',
  canOpenHeroicPickerInEditor({ ...freshVitalChar, locked: true }), false);
const lockedMasteredOne = {
  ...freshVitalChar,
  locked: true,
  level: 10,
  classes: [{ className: '修補匠', level: 10, skills: [] }],
  heroicSkills: []
};
check('P11 定稿後精通 1 個職業且尚未領取：開放步驟 5 選擇英雄技能',
  canOpenHeroicPickerInEditor(lockedMasteredOne), true);
check('P12 領滿 1 個精通名額後再次隱藏入口',
  canOpenHeroicPickerInEditor({ ...lockedMasteredOne, heroicSkills: [{ name: '緊急修復' }] }), false);
const lockedPlaytest = {
  ...lockedMasteredOne,
  creationRules: { startingHeroicSkill: true },
  heroicSkills: [{ name: '強健身軀' }]
};
check('P13 開啟開局贈送英雄技能時：第 1 次精通不重複給名額（已拿 1 個即滿）',
  canOpenHeroicPickerInEditor(lockedPlaytest), false);
check('P14 開啟開局贈送規則且精通第 2 個職業：再次開放領取第 2 個英雄技能',
  canOpenHeroicPickerInEditor({
    ...lockedPlaytest,
    classes: [{ className: '修補匠', level: 10, skills: [] }, { className: '學者', level: 10, skills: [] }]
  }), true);

// ─────────────────────────────────────────────────────────── 結果
console.log(lines.join('\n'));
console.log(`\n${'='.repeat(56)}`);
console.log(`  通過 ${pass} / ${pass + fail}${fail > 0 ? `　失敗 ${fail}` : '　（全部通過）'}`);
console.log(`${'='.repeat(56)}`);
process.exit(fail > 0 ? 1 : 0);
