/**
 * 手機版護欄（2026-12-09，375 寬實測後修的四件事）。
 *
 * 執行：`npm run test:mobile`（已納入 `npm test` 串接）
 *
 *   A. 創角編輯器：手機上也有「完成創角／改回創角中」（以前只在桌面左欄，手機完成不了創角）
 *   B. 戰鬥輪次頭像列：點頭像前先把被藏起來的那一邊叫出來（手機可只看一邊陣營）
 *   C. NPC 名冊卡片按鈕字不換行（以前「編輯」被擠成「編／輯」）、標頭「儲存」不換行
 *   D. NPC 定位卡：手機隱藏兩側箭頭（以前卡片被擠到 229px，內容被切掉 27px）
 */
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CharacterEditor from '../src/features/character-sheet/components/CharacterEditor.jsx';
import { createNewCharacter, lockCharacter } from '../src/features/character-sheet/utils/characterEngine.js';

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const read = (p) => fs.readFileSync(p, 'utf8');
// 用 indexOf 切出整顆按鈕（樣板字串裡的正規式反斜線容易被吃掉，改用字串搜尋）。
const tagOf = (html, id) => {
  const at = html.indexOf(`data-testid="${id}"`);
  if (at < 0) return '';
  return html.slice(html.lastIndexOf('<button', at), html.indexOf('</button>', at));
};

// ── A. 創角編輯器 ──────────────────────────────────────────
const render = (character) => renderToStaticMarkup(React.createElement(CharacterEditor, {
  character, themeId: 'emerald', onChange: () => {}, showToast: () => {}, onEnterPlayMode: () => {}
}));
const draft = render(createNewCharacter({ name: '手機測試' }));
const locked = render(lockCharacter(createNewCharacter({ name: '手機測試' })));
const mobileBtnDraft = tagOf(draft, 'lock-character-mobile');
const mobileBtnLocked = tagOf(locked, 'lock-character-mobile');
check('A1 創角中：手機列有「完成創角」鈕', mobileBtnDraft.includes('完成創角'));
check('A2 完成後：手機列有「改回創角中」鈕與「創角完成」印章',
  mobileBtnLocked.includes('改回創角中') && locked.includes('data-testid="editor-locked-stamp-mobile"'));
check('A3 創角中沒有手機印章', !draft.includes('editor-locked-stamp-mobile'));
const editorSrc = strip(read('src/features/character-sheet/components/CharacterEditor.jsx'));
// 手機鈕必須住在 md:hidden 的手機頂部條裡，桌面那顆住在 md:flex 左欄——兩顆各管一種螢幕。
const mobileHeaderAt = editorSrc.indexOf('className="md:hidden w-full flex flex-col gap-2');
const mobileBtnAt = editorSrc.indexOf('data-testid="lock-character-mobile"');
const mainCanvasAt = editorSrc.indexOf('className="flex-1 w-full min-w-0 rounded border p-4 sm:p-7');
check('A4 手機鈕在手機頂部條（md:hidden）裡', mobileHeaderAt > 0 && mobileBtnAt > mobileHeaderAt && mobileBtnAt < mainCanvasAt);
check('A5 手機鈕與桌面鈕同一個行為（onClick 相同）',
  (editorSrc.match(/onClick=\{locked \? handleUnlock : handleLockClick\}/g) || []).length === 2);

// ── B. 頭像列 ──────────────────────────────────────────────
const stripSrc = strip(read('src/features/combat-tracker/components/CombatTurnStrip.jsx'));
check('B1 點頭像先 onRevealCard 再捲動', /onRevealCard\?\.\(id\);\s*setTimeout\(/.test(stripSrc));
const trackerSrc = strip(read('src/features/combat-tracker/CombatTracker.jsx'));
check('B2 戰鬥輪次把分頁切回「全部」', trackerSrc.includes("onRevealCard={() => setMobileSideTab('all')}"));

// ── C. NPC 名冊卡片與標頭 ──────────────────────────────────
const npcSrc = read('src/features/npc-workshop/NPCWorkshop.jsx');
const rowAt = npcSrc.indexOf('<Edit3 size={13} /> 編輯</button>');
const row = npcSrc.slice(npcSrc.lastIndexOf('<div className="mt-auto flex flex-wrap gap-1.5">', rowAt), npcSrc.indexOf('<GiCrossedSwords size={13} /> 入戰</button>', rowAt) + '<GiCrossedSwords size={13} /> 入戰</button>'.length);
// 按 </button> 切段：原始碼裡的 onClick 有箭頭函式（=>），用 [^>]* 抓標籤會在箭頭處斷掉。
const textBtns = row.split('</button>').filter((seg) => /(編輯|預覽|複製|入戰)\s*$/.test(seg));
check('C1 卡片四顆有字的按鈕都不換行（編輯、預覽、複製、入戰）',
  textBtns.length === 4 && textBtns.every((b) => b.includes('whitespace-nowrap')), `找到 ${textBtns.length} 顆`);
const saveTag = (npcSrc.match(/<button[^>]*title="儲存至 NPC 名冊 \(Ctrl\+S\)"/) || [''])[0];
const saveTagFull = npcSrc.slice(npcSrc.lastIndexOf('<button', npcSrc.indexOf('title="儲存至 NPC 名冊 (Ctrl+S)"')), npcSrc.indexOf('title="儲存至 NPC 名冊 (Ctrl+S)"'));
check('C2 標頭「儲存」不換行、不被壓縮', saveTagFull.includes('whitespace-nowrap') && saveTagFull.includes('shrink-0'), saveTag ? '' : '找不到儲存鈕');

// ── D. NPC 定位卡箭頭 ──────────────────────────────────────
const arrowTag = (label) => {
  const at = npcSrc.indexOf(`aria-label="${label}"`);
  return at < 0 ? '' : npcSrc.slice(at, npcSrc.indexOf('>', at));
};
check('D1 兩側箭頭在手機隱藏、平板以上照舊',
  ['上一個定位', '下一個定位'].every((l) => arrowTag(l).includes('hidden sm:inline-flex')));

let failed = 0;
for (const r of results) {
  if (!r.ok) failed += 1;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail && !r.ok ? ` — ${r.detail}` : ''}`);
}
console.log(`\nmobileLayout: ${results.length - failed}/${results.length} passed`);
if (failed > 0) process.exit(1);
