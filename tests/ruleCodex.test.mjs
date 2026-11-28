/**
 * 規則概念速查（Rule Codex）測試。
 *
 * 執行：npm run test:codex
 *
 * 守三件事：
 * 1. **覆蓋率**——有「額外子系統章節」的職業，其引用技能都必須接得上速查條目
 * 2. **關鍵字唯一性**——同一關鍵字不得指向兩個條目（`findCodexRule` 只回第一個）
 * 3. **授權合規**——不得收錄畫風／敘述文字與具名範例作品
 *
 * 覆蓋率清單的來源：各書**目錄的頁碼間距**（基準 2 頁，多出來的就是額外章節），
 * 再逐頁翻開確認。詳見 `docs/agents-changelog.md`。
 */
import { RULE_CODEX, findCodexRule } from '../src/features/character-sheet/data/ruleCodexData.js';
import { groupCodexTableRows } from '../src/features/character-sheet/utils/codexTableLayout.js';
import rulesData from '../src/features/character-sheet/data/rulesData.json';
import {
  DANCER_DANCES, CHANTER_DATA, ESPER_GIFTS,
  MUTANT_THERIOFORMS, FLORIST_MAGISEEDS, SYMBOLIST_SYMBOLS,
  SUBOPTION_SKILLS_CONFIG
} from '../src/features/character-sheet/data/skillSuboptionsData.js';
import {
  PILOT_FRAMES, PILOT_ARMOR_MODULES, PILOT_WEAPON_MODULES, PILOT_SUPPORT_MODULES
} from '../src/features/character-sheet/data/pilotVehicleData.js';
import { SET_EFFECTS } from '../src/features/character-sheet/data/aceOfCardsData.js';
import {
  HOPLOSPHERES, MNEMOSPHERE_CLASSES, SLOT_QUALITIES, SLOT_QUALITY_KEYS
} from '../src/features/character-sheet/data/technospheres.js';
import fs from 'node:fs';
import path from 'node:path';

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
const checkTrue = (label, cond) => check(label, !!cond, true);
const section = (t) => lines.push(`\n=== ${t} ===`);

const CLASSES = rulesData.classes || {};

// ─────────────────────────────────────────────────────────── A
section('A. 條目完整性');
const ids = Object.keys(RULE_CODEX);
check('共 18 條（核心 6 + 擴充 10 + 科技選用 1 + 公測 1）', ids.length, 18);

const CORE_IDS = ['arcana', 'rituals', 'gadgets', 'projects', 'companion', 'spellbooks'];
const EXPANSION_IDS = [
  'chanter', 'dancer', 'symbolist',
  'floralist', 'gourmet', 'invoker',
  'esper', 'mutant', 'pilot',
  'aceOfCards'
];
// 魔晶石是**選用規則**，不是職業子系統：沒有任何職業技能會引用它，
// 所以它不進 `EXPANSION_IDS`（那會讓 C2 的「至少被一個技能引用」失敗），
// 但它的 `sections` 結構要跟擴充條目一樣被 E 段驗到。
const TECHNO_IDS = ['technospheres'];
const PLAYTEST_IDS = ['arcanaVariant'];
check('核心 6 條齊全', CORE_IDS.every((x) => ids.includes(x)), true);
check('擴充 10 條齊全', EXPANSION_IDS.every((x) => ids.includes(x)), true);
check('科技奇幻選用規則 1 條齊全', TECHNO_IDS.every((x) => ids.includes(x)), true);
check('公測 1 條齊全', PLAYTEST_IDS.every((x) => ids.includes(x)), true);

// 分頁與條目必須一一對應。
// 加了資料卻沒加 `navItems` 分頁，玩家在抽屜裡永遠看不到那一頁——
// 而 `findCodexRule` 照樣查得到，不會有任何錯誤訊息（2026-10-21 加魔晶石時靠這條抓漏）。
const DRAWER_SRC = fs.readFileSync(
  path.resolve(process.cwd(), 'src/features/character-sheet/components/RuleCodexDrawer.jsx'), 'utf8'
);
const NAV_BLOCK = DRAWER_SRC.split('const navItems = [')[1].split('];')[0];
const navIds = [...NAV_BLOCK.matchAll(/\{ id: '([A-Za-z]+)'/g)].map((m) => m[1]);
check('抽屜分頁數與條目數相同', navIds.length, ids.length);
check('每個條目都有分頁（有值＝有資料沒入口）', ids.filter((id) => !navIds.includes(id)), []);
check('每個分頁都有條目（有值＝有入口沒資料）', navIds.filter((id) => !ids.includes(id)), []);

for (const id of ids) {
  const e = RULE_CODEX[id];
  checkTrue(`${id}：有 title`, e.title);
  checkTrue(`${id}：有 page`, e.page);
  checkTrue(`${id}：有 summary`, e.summary);
  checkTrue(`${id}：有 keywords`, Array.isArray(e.keywords) && e.keywords.length > 0);
  checkTrue(`${id}：id 與鍵一致`, e.id === id);
}

// ─────────────────────────────────────────────────────────── B
section('B. 關鍵字唯一性（findCodexRule 只回第一個符合者）');
const kwOwner = {};
for (const id of ids) {
  for (const k of RULE_CODEX[id].keywords) {
    (kwOwner[k] = kwOwner[k] || []).push(id);
  }
}
const conflicts = Object.entries(kwOwner).filter(([, v]) => v.length > 1);
check('沒有關鍵字同時指向兩個條目', conflicts.map(([k]) => k), []);
check('每個關鍵字都能查到條目',
  Object.keys(kwOwner).every((k) => findCodexRule(k) !== null), true);
check('查不到的詞回傳 null', findCodexRule('這個詞不存在'), null);
check('空字串回傳 null', findCodexRule(''), null);

// ─────────────────────────────────────────────────────────── C
section('C. 覆蓋率：有額外子系統章節的職業，其引用技能必須接得上');
// 職業 → 對應速查條目（來源：各書目錄頁碼間距 + 逐頁確認）
const CLASS_CODEX = {
  魔奏者: 'chanter',
  舞者: 'dancer',
  徽記師: 'symbolist',
  植物學家: 'floralist',
  美食家: 'gourmet',
  祈喚者: 'invoker',
  靈能者: 'esper',
  突變體: 'mutant',
  機師: 'pilot',
  卡牌大師: 'aceOfCards'
};
check('對應表 10 個職業', Object.keys(CLASS_CODEX).length, 10);
// 魔晶石是整團的選用規則，不是「某個職業的額外子系統」。
// 若有人把它塞進這張表，C2 會用「沒有技能引用它」逼出一條假的覆蓋率需求。
checkTrue('魔晶石不在職業對應表裡', !Object.values(CLASS_CODEX).includes('technospheres'));

for (const [cls, codexId] of Object.entries(CLASS_CODEX)) {
  const c = CLASSES[cls];
  if (!c) {
    checkTrue(`${cls}：存在於 rulesData`, false);
    continue;
  }
  const kws = RULE_CODEX[codexId].keywords;
  const skills = c.skills || [];
  const linked = skills.filter((s) => kws.some((k) => (s.desc || '').includes(k)));
  checkTrue(`${cls}：至少一個技能接得上（${linked.length}/${skills.length}）`, linked.length > 0);
}

section('C2. 每個子系統都至少被一個技能引用');
for (const codexId of EXPANSION_IDS) {
  const kws = RULE_CODEX[codexId].keywords;
  let hits = 0;
  for (const c of Object.values(CLASSES)) {
    for (const s of c.skills || []) {
      if (kws.some((k) => (s.desc || '').includes(k))) hits += 1;
    }
  }
  checkTrue(`${RULE_CODEX[codexId].title}：被 ${hits} 個技能引用`, hits > 0);
}

section('C3. 技能文字裡的「見【X】」交叉引用必須解析得到速查條目');
// 為什麼要有這一節：§C 只驗「該職業至少有一個關鍵詞命中技能描述」——太寬。
// 2026-10-17 實測發現 5 個職業的交叉引用有 4 個是死引用（舞步表／徽記表／祈喚表／園藝表），
// 全部因為「有別的關鍵詞命中」而通過了 §C。
//
// 根因：漢化把英文的頁碼指路（see next page／see page 144）翻成了不存在的「XX表」表名，
// 而本專案的速查頁名取自**機制名**（舞步／徽記／元素源泉／花園與魔法種子），兩邊對不上。
// 這裡逐一要求：技能文字裡寫的每一個表名，`findCodexRule` 都必須查得到。
const crossRefs = [];
for (const [cls, c] of Object.entries(CLASSES)) {
  for (const s of c.skills || []) {
    const re = /見【([^】]+)】/g;
    let m;
    while ((m = re.exec(s.desc || '')) !== null) crossRefs.push([cls, s.name, m[1]]);
  }
}
checkTrue(`掃到交叉引用（現有 ${crossRefs.length} 處）`, crossRefs.length >= 6);
const unresolved = crossRefs.filter(([, , term]) => findCodexRule(term) === null);
check(
  '每個交叉引用都查得到速查條目（有值＝死引用）',
  unresolved.map(([cls, sk, term]) => `${cls}／${sk} → 【${term}】`),
  []
);

section('C4. 每個子項目技能的「規則速查」入口都必須按得動');
// `SkillSuboptionModal` 的「規則速查」按鈕以 `findCodexRule(skillName)` 為顯示條件——
// 查不到就不顯示。這裡反過來要求：9 個有子項目的技能**全部**都要查得到，
// 否則那個技能就少了一個入口（而且不會有任何錯誤訊息，只是安靜地不出現）。
const suboptionPairs = [];
for (const [cls, skills] of Object.entries(SUBOPTION_SKILLS_CONFIG)) {
  for (const skillName of Object.keys(skills)) suboptionPairs.push([cls, skillName]);
}
checkTrue(`子項目技能共 ${suboptionPairs.length} 個`, suboptionPairs.length >= 9);
check(
  '每個子項目技能都查得到速查條目（有值＝按鈕不會出現）',
  suboptionPairs.filter(([, sk]) => findCodexRule(sk) === null).map(([c, s]) => `${c}／${s}`),
  []
);

// ─────────────────────────────────────────────────────────── D
section('D. 無額外子系統章節的職業，不應有專屬速查條目');
// 基準 2 頁者無額外章節；4 頁者多出來的是「法術列表」而非新機制。
const NO_EXTRA = [
  '嵌合師', '暗黑之刃', '元素師', '熵師', '狂怒鬥士', '守護者', '博學士',
  '吟唱者', '遊蕩者', '神射手', '靈魂術士', '武器大師',
  '指揮官', '商人', '死靈術士'
];
const classTitles = new Set(Object.values(RULE_CODEX).map((e) => e.title));
for (const cls of NO_EXTRA) {
  checkTrue(`${cls}：沒有專屬速查條目`, !classTitles.has(cls));
}

// ─────────────────────────────────────────────────────────── E
section('E. 擴充條目的資料結構');
for (const id of [...EXPANSION_IDS, ...TECHNO_IDS]) {
  const e = RULE_CODEX[id];
  checkTrue(`${id}：使用 sections 陣列`, Array.isArray(e.sections) && e.sections.length > 0);
  const kinds = new Set(e.sections.map((s) => s.kind));
  checkTrue(`${id}：section kind 皆為 rules/table/cards`,
    [...kinds].every((k) => ['rules', 'table', 'cards'].includes(k)));
  for (const sec of e.sections) {
    checkTrue(`${id}／${sec.title}：有 title`, !!sec.title);
    if (sec.kind === 'rules') {
      checkTrue(`${id}／${sec.title}：items 非空`,
        Array.isArray(sec.items) && sec.items.length > 0);
    }
    if (sec.kind === 'table') {
      checkTrue(`${id}／${sec.title}：columns 非空`,
        Array.isArray(sec.columns) && sec.columns.length > 0);
      checkTrue(`${id}／${sec.title}：每列欄數與表頭一致`,
        sec.rows.every((r) => r.length === sec.columns.length));
    }
    if (sec.kind === 'cards') {
      checkTrue(`${id}／${sec.title}：items 非空`,
        Array.isArray(sec.items) && sec.items.length > 0);
      checkTrue(`${id}／${sec.title}：每張卡都有 name 與 body`,
        sec.items.every((i) => i.name && i.body));
    }
  }
}

section('E2. 關鍵數據抽查（逐條對照原書）');
const findSection = (id, titlePart, kind) =>
  RULE_CODEX[id].sections.find(
    (s) => s.title.includes(titlePart) && (!kind || s.kind === kind)
  );

check('魔奏者：音量 3 級', findSection('chanter', '音量', 'table').rows.length, 3);
check('魔奏者：音調 8 種', findSection('chanter', '音調', 'table').rows.length, 8);
check('魔奏者：曲風 7 種', findSection('chanter', '曲風').items.length, 7);
check('舞者：舞步 17 個', findSection('dancer', '舞步', 'table').rows.length, 17);
check('徽記師：徽記 19 個', findSection('symbolist', '徽記一覽', 'table').rows.length, 19);
check('徽記師：特殊規則 10 條', RULE_CODEX.symbolist.sections[0].items.length, 10);
check('植物學家：魔法種子條目 43 列（20 顆 × 各 1~3 個 T 階段）',
  findSection('floralist', '魔法種子一覽', 'table').rows.length, 43);
check('植物學家：20 顆魔法種子',
  new Set(findSection('floralist', '魔法種子一覽', 'table').rows.map((r) => r[0])).size, 20);
check('植物學家：生長命刻 4 格',
  RULE_CODEX.floralist.sections[1].items.some((s) => s.includes('4 格')), true);
check('美食家：口味表 6 面', findSection('gourmet', '食材口味', 'table').rows.length, 6);
check('美食家：效果表 12 條', findSection('gourmet', '美食效果', 'table').rows.length, 12);
check('祈喚者：祈喚 20 個', findSection('invoker', '元素源泉與祈喚', 'table').rows.length, 20);
check('靈能者：天賦 9 個', findSection('esper', '天賦一覽', 'table').rows.length, 9);
check('突變體：混合形態 12 個', findSection('mutant', '混合形態一覽', 'table').rows.length, 12);
check('機師：框架 3 種', findSection('pilot', '框架', 'table').rows.length, 3);
check('機師：防具模組 4 種', findSection('pilot', '防具模組', 'table').rows.length, 4);
check('機師：武裝模組 17 種', findSection('pilot', '武裝模組', 'table').rows.length, 17);
check('機師：支援模組 14 種', findSection('pilot', '支援模組', 'table').rows.length, 14);
check('卡牌大師：效果 8 種', findSection('aceOfCards', '組合效果', 'table').rows.length, 8);

// ── 魔晶石（科技奇幻手冊 p.132~145）
check('魔晶石：五種使用方式', findSection('technospheres', '五種使用方式', 'table').rows.map((r) => r[0]),
  ['不使用', '完整規則', '內嵌魔晶石', '僅職業魔石', '僅附魔魔石']);
check('魔晶石：附魔魔石 36 筆', findSection('technospheres', '附魔魔石一覽', 'table').rows.length, 36);
check('魔晶石：插槽品級四級', findSection('technospheres', '插槽品級', 'table').rows.map((r) => r[0]),
  ['α', 'β', 'γ', 'δ']);
// 原書 p.133 的表格逐字（成本／插槽／職業魔石上限）。
check('魔晶石：插槽成本（原書 p.133）',
  findSection('technospheres', '插槽品級', 'table').rows.map((r) => r[1]),
  ['免費', '+600z', '+1500z', '+1800z']);
check('魔晶石：插槽容量（原書 p.133）',
  findSection('technospheres', '插槽品級', 'table').rows.map((r) => r[2]), ['1', '2', '3', '4']);
check('魔晶石：職業魔石上限（原書 p.133）',
  findSection('technospheres', '插槽品級', 'table').rows.map((r) => r[3]), ['1', '1', '2', '2']);
// 上面三條釘死原書；這一條釘死「速查表與資料層不得分岔」。
check('魔晶石：插槽表與資料層同步',
  findSection('technospheres', '插槽品級', 'table').rows.map((r) => r[1]),
  SLOT_QUALITY_KEYS.map((k) => (SLOT_QUALITIES[k].cost === 0 ? '免費' : `+${SLOT_QUALITIES[k].cost}z`)));

// 兩個變體在「+5 HP／MP」與「職業武器熟練」上拿掉的是相反的那一半（p.138）。
// 這是全篇最容易寫反的一處：漢化在此處把兩個變體寫成同一個方向（見 §BO8）。
const modeDelta = (label) => findSection('technospheres', '五種使用方式', 'table').rows
  .find((r) => r[0] === label)[3];
checkTrue('魔晶石：僅職業魔石＝保留 +5、拿掉職業武器',
  modeDelta('僅職業魔石').includes('保留最大 HP／MP +5')
  && modeDelta('僅職業魔石').includes('拿掉職業近戰與遠程武器'));
checkTrue('魔晶石：僅附魔魔石＝拿掉 +5、保留職業武器',
  modeDelta('僅附魔魔石').includes('拿掉最大 HP／MP +5')
  && modeDelta('僅附魔魔石').includes('保留職業近戰與遠程武器'));

// 開卡五項改動的數字必須與資料層常數一致（§BO2：恰好 3 個職業、各 5 級）。
const OPENING = RULE_CODEX.technospheres.sections.find((s) => s.title === '開卡時的五項改動').items;
checkTrue('魔晶石：開卡寫明恰好三個固有職業', OPENING.some((i) => i.includes('恰好 3 個')));
checkTrue('魔晶石：開卡寫明各 5 級', OPENING.some((i) => i.includes('各 5 級')));
checkTrue('魔晶石：開卡寫明免費一顆 1 級職業魔石', OPENING.some((i) => i.includes('1 級職業魔石')));
checkTrue('魔晶石：開卡寫明職業防具不在其中', OPENING.some((i) => i.includes('職業防具不在其中')));
check('魔晶石：15 個職業魔石全部列名',
  MNEMOSPHERE_CLASSES.filter((n) => !RULE_CODEX.technospheres.sections
    .find((s) => s.title === '職業魔石的規則').items.some((i) => i.includes(n))), []);

// 譯名同步護欄：同一組 8 個效果在「資料層」與「速查手冊」必須逐字相同。
// 2026-10-05 之前兩邊各有一套譯名（鬼牌／滿貫／魔法同花／炫目同花／滿貫狀態 vs
// 小丑牌／頭獎／魔力同花順／盲目同花順／滿堂彩），使用者裁定後統一為
// 小丑牌／四條頭獎／魔法同花順／炫目順子／狀態滿貫。此後任一邊改名都會在這裡撞牆。
const ACE_ROWS = findSection('aceOfCards', '組合效果', 'table').rows;
check('卡牌大師：效果名稱與資料層逐字相同（含順序）',
  ACE_ROWS.map((r) => String(r[0]).replace('（需英雄技能）', '')),
  SET_EFFECTS.map((e) => e.name));
check('卡牌大師：需求欄位與資料層逐字相同（含順序）',
  ACE_ROWS.map((r) => r[1]),
  SET_EFFECTS.map((e) => e.requirement));

// ─────────────────────────────────────────────────────────── F
section('F. 授權合規：不得收錄畫風／敘述與具名範例作品');
// §1 明定官方原書的美術、文字、素材、商業外觀均為保留材料。
// 依 §3，只有「規則、文字與機制」可被引用；本專案採更保守的作法：只收機制。
check('projects 不含具名範例作品', RULE_CODEX.projects?.samples, undefined);
check('rituals 不含敘事範例', RULE_CODEX.rituals?.examples, undefined);
check('gadgets 的煉金術不含畫風描述', RULE_CODEX.gadgets?.alchemy?.desc, undefined);
check('gadgets 的魔科技不含畫風描述', RULE_CODEX.gadgets?.magitech?.desc, undefined);
check('rituals 的學派不含畫風描述',
  (RULE_CODEX.rituals?.disciplines || []).every((d) => d.desc === undefined), true);
check('機師不含具名範例載具',
  RULE_CODEX.pilot.sections.every((s) =>
    !(s.kind === 'table' && s.rows.some((r) => r[0] === '星際戰機' || r[0] === '懸浮滑板'))), true);

// ─────────────────────────────────────────────────────────── G
section('G. 譯名一致性：速查子項目名稱必須與定譯表逐字相同');
// 定譯表來源：繁中版角色卡 Excel V2.17（`skillSuboptionsData.js`／`pilotVehicleData.js`
// 檔頭已各自註明）。核心 6 條的定譯來源是官方核心規則漢化 PDF。
//
// 這道關卡是為 2026-10-05 的失誤而加：速查當時是從英文原書**自行翻譯**的，
// 約 140 處名稱與定譯表不同（舞步 17/17、徽記 9/19、魔法種子 13/20、混合形態 12/12、
// 心靈天賦 7/9、機師支援模組 14/14…），而既有的 A~F 區段**一項都驗不到**——
// 它們只驗結構、數量、關鍵字唯一性與授權合規，驗不到「名稱對不對」。
const normName = (s) => String(s).replace(/（[^）]*）/g, '').replace(/✦/g, '').trim();
const col0 = (rows) => rows.map((r) => normName(r[0]));
const matchNames = (label, expected, actual) => {
  const missing = expected.filter((n) => !actual.includes(normName(n)));
  check(`${label}：${expected.length} 個名稱全部命中定譯`, missing, []);
};

matchNames('舞者',
  DANCER_DANCES.map((d) => d.name),
  col0(findSection('dancer', '舞步', 'table').rows));
matchNames('魔奏者音調',
  CHANTER_DATA.keys.map((k) => k.name),
  col0(findSection('chanter', '音調', 'table').rows));
matchNames('魔奏者曲風',
  CHANTER_DATA.tones.map((t) => t.name),
  findSection('chanter', '曲風').items.map((i) => i.name));
matchNames('徽記師',
  SYMBOLIST_SYMBOLS.map((s) => s.name),
  col0(findSection('symbolist', '徽記一覽', 'table').rows));
matchNames('植物學家',
  FLORIST_MAGISEEDS.map((s) => s.name),
  col0(findSection('floralist', '魔法種子一覽', 'table').rows));
matchNames('靈能者',
  ESPER_GIFTS.map((g) => g.name),
  col0(findSection('esper', '天賦一覽', 'table').rows));
matchNames('突變體',
  MUTANT_THERIOFORMS.map((f) => f.name),
  col0(findSection('mutant', '混合形態一覽', 'table').rows));
matchNames('機師框架',
  PILOT_FRAMES.map((f) => f.name),
  col0(findSection('pilot', '框架', 'table').rows));
matchNames('機師防具模組',
  PILOT_ARMOR_MODULES.map((m) => m.name),
  col0(findSection('pilot', '防具模組', 'table').rows));
matchNames('機師武裝模組',
  PILOT_WEAPON_MODULES.map((m) => m.name),
  col0(findSection('pilot', '武裝模組', 'table').rows));
matchNames('機師支援模組',
  PILOT_SUPPORT_MODULES.map((m) => m.name),
  col0(findSection('pilot', '支援模組', 'table').rows));

// 魔晶石的 36 筆附魔魔石：名稱在**第 2 欄**（第 1 欄是 d66 碼位）。
const HOPLO_ROWS = findSection('technospheres', '附魔魔石一覽', 'table').rows;
matchNames('魔晶石附魔魔石',
  HOPLOSPHERES.map((h) => h.name),
  HOPLO_ROWS.map((r) => normName(r[1])));
check('魔晶石：d66 碼位與資料層逐筆相同（含順序）',
  HOPLO_ROWS.map((r) => r[0]), HOPLOSPHERES.map((h) => h.d66));
check('魔晶石：插槽佔用與資料層逐筆相同',
  HOPLO_ROWS.map((r) => r[2]), HOPLOSPHERES.map((h) => String(h.slots)));
check('魔晶石：凝聚 2 與資料層逐筆相同',
  HOPLO_ROWS.map((r) => r[4]), HOPLOSPHERES.map((h) => h.coag2 || '無'));
check('魔晶石：凝聚 3 與資料層逐筆相同',
  HOPLO_ROWS.map((r) => r[5]), HOPLOSPHERES.map((h) => h.coag3 || '無'));
// 武器限定標記只能出現在 `weaponOnly` 的那 19 筆上（多一個就是抄錯行）。
check('魔晶石：武器限定標記與資料層一致',
  HOPLO_ROWS.filter((r) => String(r[1]).includes('僅武器')).length,
  HOPLOSPHERES.filter((h) => h.weaponOnly).length);
// 表格每格都必須是非空字串：`renderTextWithAffinities(undefined)` 會安靜地渲染成空白，
// 而 E 段只驗「欄數對」，驗不到「格子裡有沒有東西」。
check('魔晶石：附魔魔石表每格都是非空字串',
  HOPLO_ROWS.flat().filter((c) => typeof c !== 'string' || !c.trim()), []);

// 徽記同時維持上限＝SL + 1（已對照原書；`skillSuboptionsData` 的 quotaHint 同值）
checkTrue('徽記師：同時維持上限為 SL+1',
  RULE_CODEX.symbolist.sections[0].items.some((s) => s.includes('加 1')));

// ─────────────────────────────────────────────────────────── H
section('H. 阿爾卡納變體（§BF：ARCANIST (variant), Playtest 2026-10-01 p.24~33）');
// 這條速查的意義是「兩版並列」：核心版 9 個（無脈衝）與變體版 11 個（有脈衝）
// 必須同時存在、互不覆寫。任何一邊被合併掉，下面就會撞牆。
const ARC_CORE = RULE_CODEX.arcana;
const ARC_VAR = RULE_CODEX.arcanaVariant;

check('核心版仍是 9 個阿爾卡納', ARC_CORE.catalog.length, 9);
check('變體版是 11 個範例阿爾卡納', ARC_VAR.catalog.length, 11);
check('核心版目錄標題未被改寫', ARC_CORE.catalogTitle, '9 大阿爾卡納目錄');
check('變體版目錄標題', ARC_VAR.catalogTitle, '11 個範例阿爾卡納');
check('變體版條目掛在「公測修訂」這本書下（分頁分隔線靠它）',
  ARC_VAR.page.split(/\s+/)[0], '公測修訂');

// 兩版的差別本身要被守住：核心版**不該**有脈衝，變體版**必須**有。
check('核心版 9 個都沒有脈衝（這是兩版的根本差別）',
  ARC_CORE.catalog.filter((a) => a.pulse !== undefined).map((a) => a.id), []);
check('變體版 11 個都真的有脈衝',
  ARC_VAR.catalog.filter((a) => typeof a.pulse !== 'string' || !a.pulse.trim()).map((a) => a.id), []);
check('變體版每一筆都有 id／名稱／領域／連結／脈衝／解除',
  ARC_VAR.catalog.filter((a) => !(a.id && a.name && a.domains && a.merge && a.pulse && a.dismiss)).map((a) => a.id), []);
check('變體版 id 不與核心版撞號（撞號會讓召喚面板指錯人）',
  ARC_VAR.catalog.filter((a) => ARC_CORE.catalog.some((c) => c.id === a.id)).map((a) => a.id), []);
check('變體版 id 彼此不重複',
  ARC_VAR.catalog.length - new Set(ARC_VAR.catalog.map((a) => a.id)).size, 0);

// 規則數字（p.25）：召喚 30 點 MP、等級 +5／+10。抄錯就會變成核心版的 40／10／20。
const arcVarRules = ARC_VAR.rules.join('\n');
checkTrue('變體規則寫明召喚費 30 點 MP', arcVarRules.includes('30 點 MP'));
checkTrue('變體規則寫明 20 級 +5', /20 級以上額外 5 點/.test(arcVarRules));
checkTrue('變體規則寫明 40 級 +10', /40 級以上額外 10 點/.test(arcVarRules));
checkTrue('變體規則寫明脈衝只能在衝突場景使用', arcVarRules.includes('衝突場景'));
checkTrue('變體規則寫明自動解除不觸發解除效果', arcVarRules.includes('不會觸發'));
// 核心版仍是 40／10／20，不能被順手改成變體數字。
const arcCoreRules = ARC_CORE.rules.join('\n');
checkTrue('核心版規則仍是 40 點 MP', arcCoreRules.includes('40 點 MP'));
checkTrue('核心版等級加值仍是 10／20', /額外造成 10 點傷害/.test(arcCoreRules) && /額外造成 20 點傷害/.test(arcCoreRules));

// 官方 p.33 指名 5 個「直接對應」的改寫版，缺一個就代表範例抄漏了。
const DIRECT_EQUIVALENTS = ['莫羅茲', '妮妙', '奧法尼爾', '麒麟', '土八該隱'];
check('5 個「直接對應核心版」的範例阿爾卡納都在',
  DIRECT_EQUIVALENTS.filter((n) => !ARC_VAR.catalog.some((a) => a.name.includes(n))), []);

// ─────────────────────────────────────────────── 規則索引：目錄與搜尋
//
// 這一節守的是「找得到」。2026-11-01 之前，18 節是**一顆一顆橫排的標籤**，
// 6 個原書分組只有一條 1px 細線，而搜尋只覆蓋阿爾卡納目錄與法術書兩節
// （`searchTerm`），其餘 16 節沒有任何入口。
//
// 掃原始碼的斷言會命中註解（這個檔案的註解正好在解釋 `bookOfCodex` 與 `searchCodex`），
// 所以先剝註解再掃，並用 `DRAWER_CODE.length` 當對照組證明剝完不是空的。
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const DRAWER_CODE = stripComments(DRAWER_SRC);
checkTrue('剝註解後仍有實際程式碼（對照組）',
  DRAWER_CODE.length > 2000 && DRAWER_CODE.includes('navItems'));

check('名稱是「規則索引」', DRAWER_CODE.includes('規則索引'), true);
check('舊名「規則概念速查」不再出現在抽屜裡', DRAWER_CODE.includes('規則概念速查'), false);
check('面板加寬到 max-w-5xl（左欄要位置，內容欄不能跟著變窄）',
  DRAWER_CODE.includes('max-w-5xl'), true);

// 搜尋：一定要走純函式，不要在元件裡再寫一份比對。
check('抽屜匯入 codexSearch 的兩個函式',
  /import\s*\{[^}]*buildCodexIndex[^}]*searchCodex[^}]*\}\s*from\s*'\.\.\/utils\/codexSearch'/.test(DRAWER_CODE),
  true);
check('搜尋框真的存在（data-testid="codex-search"）',
  DRAWER_CODE.includes('data-testid="codex-search"'), true);
check('元件裡沒有自己寫一份 includes 比對（判定留在純函式）',
  DRAWER_CODE.includes('.toLowerCase().includes('), false);
check('點搜尋結果會把字串交給區塊內篩選', DRAWER_CODE.includes('setSearchTerm(term)'), true);

// 目錄：分組必須由 `bookOfCodex` 推導，不能手寫一份書名清單。
// 手寫清單的症狀是「新增一本書的條目時，它默默被歸到上一組」。
check('分組由 bookOfCodex 推導', DRAWER_CODE.includes('bookOfCodex(item.id)'), true);
check('沒有手寫的書名陣列（新增原書時不會漏改）',
  /\[\s*'核心手冊'\s*,/.test(DRAWER_CODE), false);
check('目錄在 sm 以上是直欄（sm:flex-col），不是一排標籤',
  DRAWER_CODE.includes('sm:flex-col'), true);
check('舊的「18 顆自動換行標籤」已經不在（sm:flex-wrap）',
  DRAWER_CODE.includes('sm:flex-wrap'), false);
check('手機仍可橫向滑動（overflow-x-auto 沒有被拿掉）',
  DRAWER_CODE.includes('overflow-x-auto'), true);
check('每個目錄項目都有 testid（截圖與實機腳本要靠它定位）',
  DRAWER_CODE.includes('data-testid={`codex-nav-${item.id}`}'), true);

// 「查無」不是「空狀態」：要留在原地、保留搜尋框與已輸入的字。
check('查無時留在原地（有 codex-no-hit 區塊）',
  DRAWER_CODE.includes('data-testid="codex-no-hit"'), true);
check('查無不走 EmptyState（那支服務的是「從零開始」）',
  DRAWER_CODE.includes('EmptyState'), false);

// Hook 不得出現在 early return 之後。
// 2026-11-01 實際踩到：`useMemo` 寫在 `if (!internalIsOpen) return null;` 之後，
// 抽屜關著時那兩個 hook 不執行、打開時才執行 → React 判定 hook 數量改變，
// 整個畫面被 ErrorBoundary 接住（「Rendered more hooks than during the previous render」）。
// **build 不會報、單元測試也不會報**，只有真的把抽屜打開才看得到。
// 錨點要用**完整的 early return**，不能只寫 `if (!internalIsOpen`——
// 檔案裡還有另一處 `useEffect(() => { if (!internalIsOpen) return; …})` 比它更早，
// `indexOf` 會抓到那一個，於是「後面有沒有 hook」問的是整支檔案（恆紅）。
const EARLY_RETURN_ANCHOR = 'if (!internalIsOpen || !mounted';
const EARLY_RETURN_AT = DRAWER_CODE.indexOf(EARLY_RETURN_ANCHOR);
checkTrue('early return 只出現一次（錨點唯一，否則下面那條問錯地方）',
  EARLY_RETURN_AT > 0 && DRAWER_CODE.indexOf(EARLY_RETURN_ANCHOR, EARLY_RETURN_AT + 1) === -1);
const AFTER_EARLY_RETURN = DRAWER_CODE.slice(EARLY_RETURN_AT);
check('early return 之後不得再出現任何 hook',
  /\buse(State|Effect|Ref|Memo|Callback|Reducer)\(/.test(AFTER_EARLY_RETURN), false);

// ─────────────────────────────────────────────── I. 排版與人類閱讀習慣護欄（2026-11-26）
section('I. 排版與人類閱讀習慣護欄');
check('條列清單一律走 list-outside 懸掛縮排（零 list-inside 折行貼圓點）',
  DRAWER_CODE.includes('list-inside') === false && DRAWER_CODE.includes('list-outside'), true);
check('煉金術效果表不再使用 max-h-60 窗中窗雙重捲軸',
  DRAWER_CODE.includes('max-h-60'), false);
check('造物專案不再把三張乘數表硬塞成 lg:grid-cols-3（避免 124px 細長麵條欄）',
  DRAWER_CODE.includes('lg:grid-cols-3'), false);
check('底部「關閉並返回」按鈕具備 shrink-0 與 whitespace-nowrap（窄螢幕不斷成「關閉並返／回」）',
  /shrink-0\s+whitespace-nowrap[^>]*>\s*<span>關閉並返回<\/span>/.test(DRAWER_CODE), true);
check('目錄搜尋結果標題獨立成行 block（不被右側計數擠成 75px 單字孤兒換行）',
  /block[^"]*"[^>]*>\s*\{hit\.title\}/.test(DRAWER_CODE), true);
check('通用表格具備欄數最小寬度保護與欄位智慧斷行（不把公式拆成三行、窄螢幕不壓成 25px 竹竿）',
  DRAWER_CODE.includes('codexTableMinWidth(sec.columns.length)') &&
  DRAWER_CODE.includes('codexTableCellClass(sec.columns, ci, cell)'), true);
DRAWER_CODE.includes('codexTableCellClass(sec.columns, ci, cell'), true);
check('頂層 currentRule.rules 也走 renderTextWithAffinities 內聯屬性渲染',
  /currentRule\.rules\.map[\s\S]{0,160}renderTextWithAffinities\(r\)/.test(DRAWER_CODE), true);

// ─────────────────────────────────────────────── J. 多階段同名條目合併分組（魔法種子／元素源泉）
section('J. 多階段同名條目合併分組（消除首欄重複與同線混淆）');
const floralistSeedSec = findSection('floralist', '魔法種子一覽', 'table');
const floralistGrouped = groupCodexTableRows(floralistSeedSec.columns, floralistSeedSec.rows);
check('魔法種子一覽啟用多階段合併（hasMultiRowGroups === true）',
  floralistGrouped.hasMultiRowGroups, true);
check('魔法種子 43 列精準收攏為 20 個獨立種子組（每顆種子只印一次名稱）',
  floralistGrouped.groups.length, 20);
check('魔法種子各組總列數仍完整等於 43 列（不漏任何生長命刻階段）',
  floralistGrouped.groups.reduce((sum, g) => sum + g.rows.length, 0), 43);
check('墓地阿福花收攏為 1 組 3 階段（1 / 2 / 3）',
  floralistGrouped.groups.find((g) => g.head === '墓地阿福花')?.rows.map((r) => r[1]),
  ['1', '2', '3']);
check('熾焰菊為單階段種子（1 組 1 列）',
  floralistGrouped.groups.find((g) => g.head === '熾焰菊')?.rows.length, 1);

const invokerSec = findSection('invoker', '元素源泉與祈喚', 'table');
const invokerGrouped = groupCodexTableRows(invokerSec.columns, invokerSec.rows);
check('元素源泉與祈喚 20 列精準收攏為 5 種源泉組（每種源泉 × 4 個祈喚）',
  invokerGrouped.hasMultiRowGroups && invokerGrouped.groups.length === 5
  && invokerGrouped.groups.every((g) => g.rows.length === 4),
  true);

const dancerSec = findSection('dancer', '舞步', 'table');
const dancerGrouped = groupCodexTableRows(dancerSec.columns, dancerSec.rows);
check('單列型表格（舞步 17 個）不觸發多列合併（維持一般單純列）',
  dancerGrouped.hasMultiRowGroups, false);
check('雙欄表格即使首欄同名也不誤合併（保護 2 欄簡單對照表）',
  groupCodexTableRows(['名稱', '效果'], [['甲', '一'], ['甲', '二']]).hasMultiRowGroups, false);
check('空陣列或異常輸入安全回傳空分組',
  groupCodexTableRows(['甲', '乙', '丙'], []), { hasMultiRowGroups: false, groups: [] });

check('RuleCodexDrawer 實際接入 groupCodexTableRows 並以 rowSpan 合併同名首欄',
  DRAWER_CODE.includes('groupCodexTableRows(sec.columns, sec.rows)')
  && DRAWER_CODE.includes('rowSpan={ci === 0 && group.rows.length > 1 ? group.rows.length : undefined}')
  && DRAWER_CODE.includes('ci === 0 && subIdx > 0'),
  true);
check('RuleCodexDrawer 區分「跨組實線 border-t-2 border-[#d6c7ab]」與「組內細虛線 border-dashed border-[#e8dcc4]」',
  DRAWER_CODE.includes('border-t-2 border-[#d6c7ab]')
  && DRAWER_CODE.includes('border-t border-dashed border-[#e8dcc4]')
  && DRAWER_CODE.includes('data-testid="codex-row-group"'),
  true);

// ─────────────────────────────────────────────────────────── 結果
console.log(lines.join('\n'));
console.log(`\n${'='.repeat(56)}`);
console.log(`  通過 ${pass} / ${pass + fail}${fail > 0 ? `　失敗 ${fail}` : '　（全部通過）'}`);
console.log(`${'='.repeat(56)}`);
process.exit(fail > 0 ? 1 : 0);
