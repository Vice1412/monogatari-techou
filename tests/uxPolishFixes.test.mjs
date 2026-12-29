/**
 * 使用者體驗打磨護欄（2026-12-26）
 *
 * 執行：npm run test:uxpolish（已納入 npm test 串接）
 *
 * 守住本次从真實玩家／GM 視角修好的 9 項核心不變式：
 *   A. 首頁封面有「規則索引」按鈕，頁尾使用官方 Powered by Fabula Ultima 徽章與全英文授權聲明
 *   B. 防具公式顯示（符文甲冑物防 11／魔防 洞察 + 1）與跑團複製格式不再空白
 *   C. 創角第 6 步底部按鈕：未完成顯示「先看看跑團畫面（還沒完成創角）」，完成後顯示「開始跑團」
 *   D. createSampleNpc() 產出 100% 合規 Lv 5 士兵「森林哥布林」，NPC 工坊空狀態含「載入範例 NPC」
 *   E. 清除殘留用語：「Quick Assembly」與「（見下兩頁）」
 *   F. NPC 工坊存檔時清除草稿鍵並將 state 同步，避免返回名冊誤跳假草稿
 *   G. 戰鬥輪次主戰場（combat-arena-split）在 DOM 順序中排在「場景命刻」與「戰鬥紀錄」之前
 *   H. ClockTracker 小尺寸（size=86）中心圓半徑 ≥ 16，數字不壓格線
 *   I. ChapterHeader 工具列於 <lg 收合文字、NPCWorkshop 以 --chapter-header-h 計算高度、
 *      ThemeColorPicker 支援窄螢幕收合
 */
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import BookCoverHub from '../src/components/book/BookCoverHub.jsx';
import ChapterHeader from '../src/components/book/ChapterHeader.jsx';
import ClockTracker from '../src/components/ui/ClockTracker.jsx';
import ThemeColorPicker from '../src/components/ui/ThemeColorPicker.jsx';
import CharacterEditor from '../src/features/character-sheet/components/CharacterEditor.jsx';
import CombatTracker from '../src/features/combat-tracker/CombatTracker.jsx';
import NPCWorkshop from '../src/features/npc-workshop/NPCWorkshop.jsx';
import { createNewCharacter, lockCharacter } from '../src/features/character-sheet/utils/characterEngine.js';
import { formatArmorDefDisplay } from '../src/features/character-sheet/utils/equipmentRules.js';
import { formatEquipmentCopyText } from '../src/features/character-sheet/utils/playCopyFormat.js';
import rulesData from '../src/features/character-sheet/data/rulesData.json' with { type: 'json' };
import { createSampleNpc, getNpcCompletenessChecks, getNpcCardSummary } from '../src/features/npc-workshop/utils/npcEngine.js';
import { __setStorageBackend } from '../src/data/store.js';

if (typeof globalThis.window === 'undefined') {
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 800,
    location: { search: '', href: 'http://localhost:3000/' },
    addEventListener: () => {},
    removeEventListener: () => {},
    matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
    confirm: () => false,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
  };
}
if (typeof globalThis.document === 'undefined') {
  globalThis.document = {
    activeElement: null,
    createElement: () => ({ style: {}, appendChild: () => {}, removeChild: () => {}, setAttribute: () => {} }),
    getElementById: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
    body: { appendChild: () => {}, removeChild: () => {} },
    head: { appendChild: () => {} },
  };
}

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const read = (p) => fs.readFileSync(p, 'utf8');
const noop = () => {};

// ── A. 封面「規則索引」與頁尾 Logo 融入 ────────────────────
const coverHtml = renderToStaticMarkup(React.createElement(BookCoverHub, {
  onSelectChapter: noop,
  onOpenDice: noop,
  onOpenCodex: noop,
  onBackup: noop,
  onRestore: noop,
  isOpening: false,
}));
check('A1 封面右上渲染「規則索引」按鈕', coverHtml.includes('data-testid="cover-open-codex"') && coverHtml.includes('規則索引'));
check('A2 封面頁尾使用官方 Powered by Fabula Ultima 徽章且移除舊 Mod Logo',
  coverHtml.includes('alt="Powered by Fabula Ultima"') && !coverHtml.includes('Fabula Ultima Mod Logo'));
check('A3 封面頁尾授權聲明為全英文並含官方 §6 必要項目',
  coverHtml.includes('independent production by')
  && coverHtml.includes('not endorsed or sponsored in any way')
  && coverHtml.includes('Fabula Ultima Third-Party Tabletop License 1.0')
  && coverHtml.includes('AI Content Notice:')
  && !coverHtml.includes('AI 生成內容聲明'));

// ── B. 防具物防／魔防公式顯示與複製 ────────────────────────
const runeArmor = rulesData.equipment.armors.find((a) => a.name === '符文甲冑');
const runeDisp = formatArmorDefDisplay(runeArmor);
check('B1 符文甲冑回傳正確物防／魔防顯示', runeDisp.def === '11' && runeDisp.mdef === '洞察 + 1', JSON.stringify(runeDisp));
const lightArmor = rulesData.equipment.armors.find((a) => a.name === '戰鬥輕甲');
const lightVar = formatArmorDefDisplay(lightArmor, { initiativeVariant: true });
check('B2 先攻變體下戰鬥輕甲顯示物防／魔防', Boolean(lightVar.def) && Boolean(lightVar.mdef), JSON.stringify(lightVar));
const armorCopy = formatEquipmentCopyText({ slotLabel: '防具裝甲', item: runeArmor, characterName: '測試者' });
check('B3 防具複製文字含物防 11 與魔防 洞察 + 1', armorCopy.includes('物防：11') && armorCopy.includes('魔防：洞察 + 1'), armorCopy);

// ── C. 創角第 6 步底部按鈕文字 ─────────────────────────────
const renderTab6 = (char) => renderToStaticMarkup(React.createElement(CharacterEditor, {
  character: char,
  themeId: 'emerald',
  initialTab: 6,
  onChange: noop,
  showToast: noop,
  onEnterPlayMode: noop,
}));
const tagOf = (html, id) => {
  const at = html.indexOf(`data-testid="${id}"`);
  if (at < 0) return '';
  return html.slice(html.lastIndexOf('<button', at), html.indexOf('</button>', at));
};
const draftTab6 = renderTab6(createNewCharacter({ name: '草稿' }));
const lockedTab6 = renderTab6(lockCharacter(createNewCharacter({ name: '定稿' })));
check('C1 未完成創角時第 6 步底部顯示「先看看跑團畫面（還沒完成創角）」',
  tagOf(draftTab6, 'enter-play-preview').includes('先看看跑團畫面（還沒完成創角）'));
check('C2 已完成創角時第 6 步底部顯示「開始跑團」',
  tagOf(lockedTab6, 'enter-play-preview').includes('開始跑團')
  && !tagOf(lockedTab6, 'enter-play-preview').includes('還沒完成創角'));

// ── D. 範例 NPC 與空狀態按鈕 ───────────────────────────────
const sample = createSampleNpc();
const sampleSummary = getNpcCardSummary(sample);
const sampleChecks = getNpcCompletenessChecks(sample, {
  usedRoleSkills: 0,
  maxRoleSkills: 0,
  usedSpells: 0,
  maxSpells: 0,
  totalVulCount: sampleSummary.vulnerabilities.length,
});
check('D1 createSampleNpc 產出 Lv 5 士兵「森林哥布林」',
  sample.name === '森林哥布林' && sample.level === 5 && sample.rank === '士兵' && sample.role === '暴徒' && sample.selectedSpeciesId === 'sp_humanoid');
check('D2 範例 NPC 弱點足夠且無缺戰術提醒',
  sampleSummary.vulnerabilities.length >= 2 && sampleChecks.reminders.length === 0,
  JSON.stringify({ vuls: sampleSummary.vulnerabilities, reminders: sampleChecks.reminders }));
const emptyNpcHtml = (() => {
  const mem = new Map();
  __setStorageBackend({
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k),
  });
  try {
    return renderToStaticMarkup(React.createElement(NPCWorkshop, {
      setHeaderExtraLeft: noop,
      setHeaderExtraRight: noop,
      onSubNavChange: null,
    }));
  } finally {
    __setStorageBackend(null);
  }
})();
check('D3 NPC 工坊空狀態渲染「載入範例 NPC」按鈕',
  emptyNpcHtml.includes('data-testid="load-sample-npc"') && emptyNpcHtml.includes('載入範例 NPC'));

// ── E. 清除殘留用語 ────────────────────────────────────────
const npcSrc = read('src/features/npc-workshop/NPCWorkshop.jsx');
check('E1 NPCWorkshop 畫面文字不含「依 Quick Assembly 規則」', !npcSrc.includes('依 Quick Assembly 規則'));
const elemMagic = rulesData.classes['元素師'].skills.find((s) => s.name === '元素魔法');
const entMagic = rulesData.classes['熵師'].skills.find((s) => s.name === '熵系魔法');
check('E2 元素魔法與熵系魔法不再含「見下兩頁」',
  !elemMagic.desc.includes('見下兩頁') && !entMagic.desc.includes('見下兩頁'));

// ── F. NPC 存檔清除草稿 ────────────────────────────────────
const saveFnAt = npcSrc.indexOf('const handleSaveToLibrary = () => {');
const saveFnEnd = npcSrc.indexOf('const hasUnsavedDraft = (offer) => {', saveFnAt);
const saveFn = saveFnAt >= 0 && saveFnEnd > saveFnAt ? npcSrc.slice(saveFnAt, saveFnEnd) : '';
check('F1 handleSaveToLibrary 同步 state 並清除 npcDraft 與 draftOffer',
  saveFn.includes('setState(stamped)') && saveFn.includes('removeKey(STORAGE_KEYS.npcDraft)') && saveFn.includes('setDraftOffer(null)'),
  `len=${saveFn.length}`);
check('F2 自動暫存草稿 effect 在 library 分頁或聯機玩家視角時不重寫草稿',
  npcSrc.includes("if (!state || activeMainTab === 'library' || isOnlinePlayer) return undefined;"));

// ── G. 戰鬥輪次區塊順序 ────────────────────────────────────
const combatHtml = renderToStaticMarkup(React.createElement(CombatTracker, {
  initialState: { round: 1, combatants: [], sceneClocks: [], log: [] },
}));
const arenaAt = combatHtml.indexOf('data-testid="combat-arena-split"');
const clocksAt = combatHtml.indexOf('場景命刻');
const logAt = combatHtml.indexOf('戰鬥紀錄');
check('G1 戰鬥輪次主戰場排在「場景命刻」與「戰鬥紀錄」之前',
  arenaAt > 0 && clocksAt > arenaAt && logAt > arenaAt,
  `arena=${arenaAt}, clocks=${clocksAt}, log=${logAt}`);

// ── H. ClockTracker 中心圓尺寸 ─────────────────────────────
const clockHtml = renderToStaticMarkup(React.createElement(ClockTracker, {
  totalSegments: 6,
  filledSegments: 1,
  size: 86,
}));
const radii = [...clockHtml.matchAll(/r="([0-9.]+)"/g)].map((m) => Number(m[1]));
const innerRadius = Math.min(...radii);
check('H1 ClockTracker size=86 中心實心圓半徑 ≥ 16（不壓格線）',
  radii.length >= 2 && innerRadius >= 16,
  `radii=${radii.join(',')}`);

// ── I. 標頭收合、高度動態計算與 ThemeColorPicker ────────────
const headerHtml = renderToStaticMarkup(React.createElement(ChapterHeader, {
  chapter: { id: 'workshop', title: 'NPC工坊', subtitle: '', icon: () => null },
  onExitToCover: noop,
  onOpenDice: noop,
  onOpenCodex: noop,
  onBackup: noop,
  onRestore: noop,
}));
check('I1 ChapterHeader 工具文字使用 hidden lg:inline 避免 1280px 折行',
  (headerHtml.match(/hidden lg:inline/g) || []).length >= 4);
check('I2 NPCWorkshop 外層使用 --chapter-header-h 計算高度',
  emptyNpcHtml.includes('var(--chapter-header-h, 52px)'));
const pickerHtml = renderToStaticMarkup(React.createElement(ThemeColorPicker, {
  themes: [{ id: 'a', name: '琥珀棕', accent: '#a63d40' }, { id: 'b', name: '翡翠青', accent: '#245c45' }],
  selectedId: 'a',
  onSelect: noop,
  defaultOpen: true,
}));
check('I3 ThemeColorPicker 在窄螢幕收合為單顆按鈕並可展開色名清單',
  pickerHtml.includes('data-testid="theme-color-picker"') && pickerHtml.includes('role="menu"') && pickerHtml.includes('翡翠青'));

let failed = 0;
for (const r of results) {
  if (!r.ok) failed += 1;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail && !r.ok ? ` — ${r.detail}` : ''}`);
}
console.log(`\nuxPolishFixes: ${results.length - failed}/${results.length} passed`);
if (failed > 0) process.exit(1);
