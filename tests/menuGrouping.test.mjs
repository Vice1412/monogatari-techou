/**
 * 「存檔」選單與跑團頂部按鈕分組護欄（2026-12-09，使用者確認用字）。
 *
 * 執行：`npm run test:menugroup`（已納入 `npm test` 串接）
 *
 * 守五件事：
 *   A. 存檔選單項目：順序、用字、空名冊／空 NPC 時變灰並改說明、還原在分隔線之後且是檔案選擇器
 *   B. 備份內容與檔名與舊版逐字相同（舊備份檔、「匯入角色」才讀得回來）
 *   C. 封面與章節標頭都換成「存檔」，舊的備份／還原按鈕不再出現
 *   D. 角色名冊與 NPC 工坊不再有「備份名冊」「備份全庫」
 *   E. 跑團頂部：「結束…」三項與說明、「更多」三項、舊的八顆同級按鈕不再平鋪
 */
import React from 'react';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import MenuButton, { computeMenuPosition } from '../src/components/ui/MenuButton.jsx';
import SaveMenu from '../src/components/book/SaveMenu.jsx';
import ChapterHeader from '../src/components/book/ChapterHeader.jsx';
import CharacterPlayHUD from '../src/features/character-sheet/components/CharacterPlayHUD.jsx';
import { STORAGE_KEYS } from '../src/data/keys.js';
import {
  buildSaveMenuItems,
  buildFullBackup,
  BACKUP_FILENAMES
} from '../src/utils/backupFiles.js';
import {
  END_SCOPE_ENTRIES,
  buildEndScopeItems,
  buildMoreItems
} from '../src/features/character-sheet/utils/playToolbarMenus.js';

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const noop = () => {};

// ── A. 存檔選單項目 ────────────────────────────────────────
const full = buildSaveMenuItems({ rosterCount: 2, npcCount: 3, onRestore: noop });
const labels = full.filter((i) => !i.divider).map((i) => i.label);
check('A1 項目順序：備份全部、只備份角色、只備份 NPC、從備份還原',
  JSON.stringify(labels) === JSON.stringify(['備份全部', '只備份角色', '只備份 NPC', '從備份還原']), labels.join('／'));
check('A2 第二行說明逐字',
  full[0].desc === '角色、NPC、戰鬥、命刻存成一個檔案'
  && full[1].desc === '所有角色存成一個檔案，可用「匯入角色」讀回'
  && full[2].desc === '所有 NPC 存成一個檔案'
  && full[4].desc === '會覆蓋目前的資料，覆蓋前會先問你');
check('A3 還原在分隔線之後、淡紅字、是檔案選擇器（只吃 .json）',
  full[3].divider === true && full[4].tone === 'danger' && full[4].file?.accept === '.json');
const empty = buildSaveMenuItems({ rosterCount: 0, npcCount: 0, onRestore: noop });
check('A4 名冊是空的：只備份角色變灰，說明改「還沒有角色」',
  empty[1].disabled === true && empty[1].desc === '還沒有角色');
check('A5 NPC 是空的：只備份 NPC 變灰，說明改「還沒有 NPC」',
  empty[2].disabled === true && empty[2].desc === '還沒有 NPC');
check('A6 有資料時兩項都能按', !full[1].disabled && !full[2].disabled);
check('A7 備份全部永遠能按（含全空）', !empty[0].disabled);

// ── B. 備份內容與檔名 ──────────────────────────────────────
const fake = { [STORAGE_KEYS.npcLibrary]: ['n'], [STORAGE_KEYS.characterRoster]: ['c'] };
const fb = buildFullBackup((k, d) => (k in fake ? fake[k] : d));
check('B1 全站備份含五個資料鍵，且讀的是正確的儲存鍵',
  JSON.stringify(Object.keys(fb)) === JSON.stringify(['version', 'exportedAt', 'npcLibrary', 'characterRoster', 'activeCombat', 'fateClocks', 'encounterGroups'])
  && fb.npcLibrary[0] === 'n' && fb.characterRoster[0] === 'c' && fb.version === '1.0.0');
check('B2 檔名與舊版相同',
  /^monogatari_techou_full_backup_\d{4}-\d{2}-\d{2}\.json$/.test(BACKUP_FILENAMES.full())
  && /^fu_characters_backup_\d{4}-\d{2}-\d{2}\.json$/.test(BACKUP_FILENAMES.roster())
  && /^monogatari_techou_npc_library_backup_\d{4}-\d{2}-\d{2}\.json$/.test(BACKUP_FILENAMES.npcLibrary()));

// ── C. 封面與章節標頭 ──────────────────────────────────────
const menuHtml = renderToStaticMarkup(React.createElement(SaveMenu, { onRestore: noop, onBackupAll: noop, defaultOpen: true }));
check('C1 存檔選單打開後四項都在，且還原是檔案輸入',
  ['save-menu-all', 'save-menu-roster', 'save-menu-npc', 'save-menu-restore'].every((id) => menuHtml.includes(`data-testid="${id}"`))
  && /data-testid="save-menu-restore"[\s\S]*?type="file"/.test(menuHtml));
check('C2 按鈕文字是「存檔」', /data-testid="save-menu-toggle"[\s\S]*?>存檔<\/span>/.test(menuHtml));
const headerHtml = renderToStaticMarkup(React.createElement(ChapterHeader, {
  chapter: { id: 'character', title: '角色卡', subtitle: '', icon: () => null },
  onExitToCover: noop, onOpenDice: noop, onOpenCodex: noop, onBackup: noop, onRestore: noop
}));
check('C3 章節標頭有「存檔」選單', headerHtml.includes('data-testid="save-menu-toggle"'));
check('C4 章節標頭不再平鋪「備份」「還原全站」',
  !headerHtml.includes('>還原全站<') && !headerHtml.includes('>備份<'));
const coverSrc = fs.readFileSync('src/components/book/BookCoverHub.jsx', 'utf8');
check('C5 封面改用 SaveMenu，舊的「還原」「備份」按鈕字樣不在了',
  coverSrc.includes('<SaveMenu') && !/>還原<\/span>/.test(coverSrc) && !/>備份<\/span>/.test(coverSrc));
check('C6 封面頁尾提醒改指向「存檔」', coverSrc.includes('請先按右上角「存檔」備份'));

// ── D. 頁面內的備份按鈕已移除 ──────────────────────────────
const rosterSrc = fs.readFileSync('src/features/character-sheet/CharacterSheet.jsx', 'utf8');
const npcSrc = fs.readFileSync('src/features/npc-workshop/NPCWorkshop.jsx', 'utf8');
check('D1 角色名冊不再有「備份名冊」，「匯入角色」保留',
  !rosterSrc.includes('<span>備份名冊</span>') && !rosterSrc.includes('handleExportJSON') && rosterSrc.includes('<span>匯入角色</span>'));
check('D2 NPC 工坊不再有「備份全庫」，「匯入單張 NPC」保留',
  !npcSrc.includes('<span>備份全庫</span>') && !npcSrc.includes('handleBackupAllNPCs') && npcSrc.includes('<span>匯入單張 NPC</span>'));

// ── E. 跑團頂部分組 ────────────────────────────────────────
const endItems = buildEndScopeItems(noop);
check('E1 「結束…」三項、順序、說明逐字',
  JSON.stringify(endItems.map((i) => [i.label, i.desc])) === JSON.stringify([
    ['場景結束', '清掉只持續到這個場景的效果'],
    ['休息結束', '清掉只持續到這次休息的效果'],
    ['章節結束', '清掉只持續到這個章節的效果']
  ]));
const calls = [];
buildEndScopeItems((s) => calls.push(s)).forEach((i) => i.onSelect());
check('E2 三項各自呼叫對的範圍（scene／rest／chapter）', calls.join(',') === 'scene,rest,chapter', calls.join(','));
check('E3 範圍代號與 END_SCOPE_ENTRIES 一致', END_SCOPE_ENTRIES.map((e) => e.scope).join(',') === 'scene,rest,chapter');
const more = buildMoreItems({ onEdit: noop, onOpenLog: noop, onPreview: noop });
check('E4 「更多」三項：編輯、履歷、預覽與列印', more.map((i) => i.label).join('／') === '編輯／履歷／預覽與列印');
check('E5 沒有履歷入口時不列「履歷」', buildMoreItems({ onEdit: noop, onPreview: noop }).map((i) => i.label).join('／') === '編輯／預覽與列印');

const char = { id: 'mg', name: '測試者', level: 5, isDraft: false, attributes: { dex: 8, ins: 6, mig: 10, wlp: 8 }, classes: [], skills: [], equipment: {} };
const hudProps = { character: char, onChange: noop, onBackToRoster: noop, onOpenEditor: noop, showToast: noop, onOpenLog: noop, initialTab: 'profile' };
const hudClosed = renderToStaticMarkup(React.createElement(CharacterPlayHUD, hudProps));
const barAt = hudClosed.indexOf('data-testid="hud-utility-bar"');
const barEnd = hudClosed.indexOf('data-testid="hud-mobile-vitals"');
const bar = barAt >= 0 && barEnd > barAt ? hudClosed.slice(barAt, barEnd) : '';
check('E6 頂部合併為單一條：有「場次／開場」「加入戰鬥」「更多」「營地休整」',
  bar.length > 0
  && bar.includes('data-testid="session-strip"')
  && bar.includes('data-testid="hud-more-menu-toggle"') && bar.includes('>更多</span>')
  && bar.includes('<span>加入戰鬥</span>') && bar.includes('<span>營地休整</span>'));
check('E7 選單收合時，舊的平鋪按鈕與「結束…」按鈕都不在頂部',
  ['data-testid="hud-end-menu-toggle"', '場景結束', '休息結束', '章節結束', '>編輯<', '<span>履歷</span>', '<span>預覽與列印</span>'].every((t) => !bar.includes(t)));
const hudOpen = renderToStaticMarkup(React.createElement(CharacterPlayHUD, { ...hudProps, initialEndMenuOpen: true }));
check('E8 打開「更多」後三顆重置鈕都在', ['scene', 'rest', 'chapter'].every((s) => hudOpen.includes(`data-testid="reset-scope-${s}"`)));

// MenuButton 本身：收合時不渲染項目；打開時有 role="menu"
const mbClosed = renderToStaticMarkup(React.createElement(MenuButton, { label: 'x', testId: 't', items: [{ key: 'a', label: '甲' }] }));
const mbOpen = renderToStaticMarkup(React.createElement(MenuButton, { label: 'x', testId: 't', items: [{ key: 'a', label: '甲' }], defaultOpen: true }));
check('E9 選單收合時不渲染項目、打開時有 role="menu"',
  !mbClosed.includes('甲') && mbClosed.includes('aria-expanded="false"') && mbOpen.includes('role="menu"') && mbOpen.includes('甲'));

// Portal 防裁切與智慧上下翻轉（2026-12-29：修名冊卡片 overflow-hidden 切掉 ⋯ 選單）
const downPos = computeMenuPosition({ rect: { top: 100, bottom: 130, left: 300, right: 340 }, menuHeight: 220, viewportWidth: 1280, viewportHeight: 800, align: 'right' });
check('E10 下方空間充足時向下展開且對齊右側', downPos.openUp === false && downPos.style.top === '134px' && downPos.style.left === '84px');
const upPos = computeMenuPosition({ rect: { top: 700, bottom: 730, left: 300, right: 340 }, menuHeight: 220, viewportWidth: 1280, viewportHeight: 800, align: 'right' });
check('E11 下方空間不足時自動向上展開不溢出視窗', upPos.openUp === true && upPos.style.bottom === '104px');
const mbSrc = fs.readFileSync('src/components/ui/MenuButton.jsx', 'utf8');
check('E12 MenuButton 使用 createPortal 掛載至 document.body 防父容器裁切', mbSrc.includes('createPortal(menuElement, document.body)'));

let failed = 0;
for (const r of results) {
  if (!r.ok) failed += 1;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
}
console.log(`\nmenuGrouping: ${results.length - failed}/${results.length} passed`);
if (failed > 0) process.exit(1);
