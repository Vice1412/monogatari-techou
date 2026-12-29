/**
 * 第一階段（止血與順手度）中「會新增畫面文字」的五項護欄（用字已經使用者 2026-12-08 確認）。
 *
 * E. 刪除與復原、匯入撞號、最近使用（rosterOps 純函式）。
 * F. 存檔失敗回報：store 寫入失敗時記下、同鍵成功後除名，訂閱者收到通知；紅色橫條依狀態顯示。
 * G. 接線：刪除鈕只開確認視窗、匯入不再直接覆蓋、定稿後引導、封面繼續上次的角色、App 掛橫條。
 *
 * 執行：npm run test:phase1safety
 */
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  removeCharacterFromRoster,
  restoreCharacterToRoster,
  findImportConflict,
  overwriteCharacterInRoster,
  addImportAsNewCard,
  splitImportBatch,
  pickLastUsedCharacter,
  summarizeForCover
} from '../src/features/character-sheet/utils/rosterOps.js';
import { writeJSON, __setStorageBackend, getFailingSaveKeys, subscribeSaveStatus } from '../src/data/store.js';
import SaveFailureBanner from '../src/components/ui/SaveFailureBanner.jsx';
import CreationDoneGuide from '../src/features/character-sheet/components/CreationDoneGuide.jsx';

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; } else { fail += 1; console.error(`  ✗ ${name}`); }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// E. rosterOps
const A = { id: 'a', name: '甲', updatedAt: '2026-01-01T00:00:00Z' };
const B = { id: 'b', name: '乙', updatedAt: '2026-03-01T00:00:00Z' };
const C = { id: 'c', name: '丙', updatedAt: '2026-02-01T00:00:00Z' };
const del = removeCharacterFromRoster([A, B, C], 'b');
check('刪除後名冊少一張', same(del.roster.map(c => c.id), ['a', 'c']));
check('刪除記下原位置', del.removed && del.removed.index === 1 && del.removed.char === B);
check('刪除不存在的 id 不動名冊', removeCharacterFromRoster([A], 'zz').removed === null);
check('復原放回原位', same(restoreCharacterToRoster(del.roster, del.removed).map(c => c.id), ['a', 'b', 'c']));
check('已有同 id 時復原不重複', restoreCharacterToRoster([A, B], del.removed).length === 2);
check('原位置超出時放到最後', same(restoreCharacterToRoster([A], { char: B, index: 9 }).map(c => c.id), ['a', 'b']));
check('找得到撞號', findImportConflict([A, B], { id: 'b' }) === B);
check('沒撞號回 null', findImportConflict([A], { id: 'x' }) === null);
const B2 = { ...B, name: '乙二' };
const ow = overwriteCharacterInRoster([A, B, C], B2);
check('覆蓋就地取代、位置不變', ow[1] === B2 && ow.length === 3);
const asNew = addImportAsNewCard([A, B], B2, () => 'new_id');
check('另存新卡換新 id 放最前', asNew[0].id === 'new_id' && asNew[0].name === '乙二' && asNew.length === 3);
check('另存新卡不動原卡', asNew[2] === B);
const split = splitImportBatch([A], [{ id: 'a' }, { id: 'n1' }, { id: 'n1' }, { id: 'n2' }]);
check('分批：沒撞號的直接加入', same(split.fresh.map(c => c.id), ['n1', 'n2']));
check('分批：撞名冊與同批重複都要問', same(split.conflicts.map(c => c.id), ['a', 'n1']));
check('最近使用取 updatedAt 最新', pickLastUsedCharacter([A, B, C]) === B);
check('空名冊沒有最近使用', pickLastUsedCharacter([]) === null);
check('封面摘要：未定稿回構築與成長',
  same(summarizeForCover({ id: 'a', name: '甲', level: '5' }), { id: 'a', name: '甲', level: 5, view: 'editor' }));
check('封面摘要：定稿回跑團面板、沒名字用冒險者、等級讀不到就不顯示',
  same(summarizeForCover({ id: 'a', locked: true }), { id: 'a', name: '冒險者', level: null, view: 'play' }));

// F. 存檔失敗回報
let full = false;
const mem = new Map();
__setStorageBackend({
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => {
    if (full) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
    mem.set(k, String(v));
  },
  removeItem: (k) => { mem.delete(k); },
  key: (i) => Array.from(mem.keys())[i] ?? null,
  get length() { return mem.size; }
});
const seen = [];
const unsub = subscribeSaveStatus((keys) => seen.push(keys));
const origError = console.error;
console.error = () => {};
check('正常寫入不通知', writeJSON('k1', 1) === true && seen.length === 0);
full = true;
check('寫入失敗回傳 false', writeJSON('k1', 2) === false);
check('失敗後記下該鍵並通知', same(getFailingSaveKeys(), ['k1']) && same(seen.at(-1), ['k1']));
writeJSON('k1', 3);
check('同鍵連續失敗不重複通知', seen.length === 1);
full = false;
check('同鍵寫入成功後除名並通知', writeJSON('k1', 4) === true && same(getFailingSaveKeys(), []) && same(seen.at(-1), []));
console.error = origError;
unsub();
__setStorageBackend(null);

const bannerOn = renderToStaticMarkup(React.createElement(SaveFailureBanner, { onBackup: () => {}, initialFailingKeys: ['k1'] }));
check('有失敗鍵時出現紅色橫條', bannerOn.includes('data-testid="save-failure-banner"') && bannerOn.includes('存檔失敗：瀏覽器的儲存空間已滿'));
check('橫條帶下載全站備份按鈕', bannerOn.includes('data-testid="save-failure-backup"') && bannerOn.includes('下載全站備份'));
const bannerOff = renderToStaticMarkup(React.createElement(SaveFailureBanner, { onBackup: () => {}, initialFailingKeys: [] }));
check('沒有失敗時不出現', bannerOff === '');

const guideTheme = { accent: '#a63d40', subpanelBg: '#f4ebd9', textDark: '#2c221e', cardBg: '#fffdf9', border: '#d6c7ab' };
const guide = renderToStaticMarkup(React.createElement(CreationDoneGuide, { theme: guideTheme, onEnterPlayMode: () => {}, onOpenPreview: () => {} }));
check('定稿引導文字與兩顆按鈕', guide.includes('創角完成。接下來可以：') && guide.includes('開始跑團') && guide.includes('預覽與列印'));

// G. 接線
const sheetSrc = read('src/features/character-sheet/CharacterSheet.jsx');
const delFn = sheetSrc.match(/const handleDeleteCharacter = \(charId\) => \{([\s\S]*?)\n  \};/);
check('刪除鈕只開確認視窗、不直接改名冊', !!delFn && delFn[1].includes('setPendingDelete') && !delFn[1].includes('setRoster'));
check('確認視窗標題與按鈕',
  sheetSrc.includes('title="刪除角色卡？"') && sheetSrc.includes('data-testid="delete-confirm">刪除<') && sheetSrc.includes('data-testid="delete-cancel">取消<'));
check('確認內文', sheetSrc.includes('的角色卡會從這台裝置移除。'));
check('刪除後提示帶復原',
  sheetSrc.includes("label: '復原'") && sheetSrc.includes('restoreCharacterToRoster(prev, removed)') && sheetSrc.includes('duration: 10000'));
check('匯入走分批，不再整批覆蓋',
  (sheetSrc.match(/splitImportBatch\(roster,/g) || []).length === 2 && !sheetSrc.includes('if (!combined.some(c => c.id === item.id)) combined.push(item);'));
check('撞號視窗三選項',
  ['import-conflict-overwrite">覆蓋<', 'import-conflict-new">另存新卡<', 'import-conflict-cancel">取消<'].every(t => sheetSrc.includes(t)));
check('撞號視窗內文', sheetSrc.includes('】，要用匯入的檔案覆蓋它，還是另存成一張新卡？'));
check('撞號視窗說的是名冊裡那張的名字，不是匯入檔的', sheetSrc.includes('名冊裡已經有【{(findImportConflict(roster, importConflicts[0]) || importConflicts[0])?.name'));

const editorSrc = read('src/features/character-sheet/components/CharacterEditor.jsx');
check('定稿後才顯示引導',
  /locked && showDoneGuide && \(\s*<CreationDoneGuide/.test(editorSrc) && /onChange\(lockCharacter\(character\)\);\s*setShowDoneGuide\(true\)/.test(editorSrc));
const earlyReturn = editorSrc.indexOf('if (!character) return null;');
const guideState = editorSrc.indexOf('const [showDoneGuide');
check('引導的 state 宣告在提早 return 之前（hook 規則）', earlyReturn > 0 && guideState > 0 && guideState < earlyReturn);

const appSrc = read('src/App.jsx');
check('App 掛存檔失敗橫條並接備份', /<SaveFailureBanner onBackup=\{handleFullBackup\} \/>/.test(appSrc));
check('App 不引入角色引擎（守首屏下載量）', !appSrc.includes("features/character-sheet/utils/characterEngine'"));
check('封面接上繼續上次的角色', appSrc.includes('continueCharacter={lastCharacter}') && appSrc.includes('onContinueCharacter={handleContinueCharacter}'));
const coverSrc = read('src/components/book/BookCoverHub.jsx');
check('封面按鈕文字', coverSrc.includes('繼續：{continueCharacter.name}'));
// 2026-12-08：名冊是空的時，封面給新手一個直達建角的入口；有角色時改顯示「繼續編輯」，兩者不同時出現。
check('封面新手入口只在沒有「繼續編輯」時出現', coverSrc.includes('{!continueCharacter && onCreateFirstCharacter && ('));
// 授權 §8：作品標題不得含「Fabula」「Fabula Ultima」（docs/decisions.md §K8）。書名區（<header>）一律不得出現；頁尾授權區的英文相容聲明不受此限。
// 先去掉 JSX 註解：說明這條規則的註解本身就會寫到那兩個字。
const coverHeader = (coverSrc.match(/<header[\s\S]*?<\/header>/) || [''])[0].replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
check('封面書名區不含遊戲名（授權 §8）', coverHeader.length > 0 && !/Fabula/i.test(coverHeader));
check('封面新手入口文字與加入團按鈕', coverSrc.includes('第一次使用？') && coverSrc.includes('建立角色') && coverSrc.includes('data-testid="cover-join-campaign"'));
check('封面新手入口接到角色卷並直接開新卡', appSrc.includes('onCreateFirstCharacter={handleCreateFirstCharacter}') && appSrc.includes('startWithNewCharacter={startWithNewCharacter}') && sheetSrc.includes('if (!startWithNewCharacter || startedNewRef.current) return;'));

console.log(`phase1Safety: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
