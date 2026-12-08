/**
 * 第一階段（止血與順手度）護欄。
 *
 * A. 戰鬥快照不帶原圖：toCombatCharSnapshot 去掉 avatarRaw，其餘欄位原封不動、不改到原物件；
 *    三個建立戰鬥快照的地方都必須走它（不得再出現 `rawCharData: char` 直接塞整張卡）。
 * B. 戰鬥寫回名冊不會弄丟原圖：syncCombatantToRoster 之後名冊角色仍保有 avatarRaw。
 * C. 手機常駐資源列：跑團面板有掛上 MobileVitalsBar，且該列只在窄螢幕出現（lg:hidden）。
 * D. 指令窗標籤不再被省略號截斷。
 * E. 跑團面板最下面捲得到（2026-12-09）：三欄不得再用 calc(100vh - 9rem) 猜高度；
 *    角色中樞在舞台裡 flex-1，三欄 max-h-full；中欄在桌機寬度可捲，不再把超出的部分切掉。
 *
 * 執行：npm run test:phase1
 */
import { readFileSync } from 'node:fs';
import {
  toCombatCharSnapshot,
  exportCharacterToCombatant,
  syncCombatantToRoster,
  createNewCharacter
} from '../src/features/character-sheet/utils/characterEngine.js';

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; } else { fail += 1; console.error(`  ✗ ${name}`); }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// A. 純函式
const char = { ...createNewCharacter(), id: 'c1', name: '測試', avatar: 'data:small', avatarRaw: 'data:huge' };
const snap = toCombatCharSnapshot(char);
check('快照去掉 avatarRaw', !('avatarRaw' in snap));
check('快照保留小頭像', snap.avatar === 'data:small');
check('快照保留其他欄位', snap.id === 'c1' && snap.name === '測試');
check('不改到原物件', char.avatarRaw === 'data:huge');
check('空值不炸', toCombatCharSnapshot(null) === null);
const combatant = exportCharacterToCombatant(char);
check('exportCharacterToCombatant 的快照沒有原圖', combatant.rawCharData && !('avatarRaw' in combatant.rawCharData));

// B. 寫回名冊不丟原圖
const synced = syncCombatantToRoster({ ...combatant, hp: { ...combatant.hp, current: 1 } }, [char]);
check('寫回後 HP 有變', synced.changed && synced.roster[0].currentHp === 1);
check('寫回後名冊仍有原圖', synced.roster[0].avatarRaw === 'data:huge');

// A（接線）：三個建立快照的地方都走單一入口
const sources = {
  'CharacterSheet.jsx': read('src/features/character-sheet/CharacterSheet.jsx'),
  'CharacterPlayHUD.jsx': read('src/features/character-sheet/components/CharacterPlayHUD.jsx'),
  'characterEngine.js': read('src/features/character-sheet/utils/characterEngine.js')
};
for (const [label, src] of Object.entries(sources)) {
  check(`${label} 的 rawCharData 都走 toCombatCharSnapshot`,
    /rawCharData:\s*toCombatCharSnapshot\(/.test(src) && !/rawCharData:\s*(char|character)\s*[,\r\n}]/.test(src));
}

// C. 手機常駐資源列
const hud = sources['CharacterPlayHUD.jsx'];
const bar = read('src/features/character-sheet/components/MobileVitalsBar.jsx');
check('跑團面板有掛 MobileVitalsBar', /<MobileVitalsBar[\s\S]{0,400}onDelta: adjustHp[\s\S]{0,200}onDelta: adjustMp[\s\S]{0,200}onDelta: adjustIp/.test(hud));
check('資源列只在窄螢幕顯示', /className="lg:hidden sticky/.test(bar));
check('資源列釘在章節標頭下方', bar.includes("top: 'var(--chapter-header-h, 52px)'"));

// D. 指令標籤不截斷
const hudWindow = read('src/features/character-sheet/components/HudWindow.jsx');
const labelSpan = hudWindow.match(/<span className="([^"]*)">\{item\.label\}<\/span>/);
check('指令標籤 span 找得到', !!labelSpan);
check('指令標籤不用 truncate', labelSpan && !labelSpan[1].split(/\s+/).includes('truncate'));

// E. 跑團面板最下面捲得到
const hubTag = (hud.match(/data-testid="jrpg-character-hub"[\s\S]{0,260}?>/) || [''])[0];
const hubCls = (hubTag.match(/className="([^"]*)"/) || [, ''])[1].split(/\s+/);
check('E1 角色中樞在舞台裡撐滿剩餘高度（flex 直欄＋flex-1＋min-h-0）',
  ['lg:flex', 'lg:flex-col', 'lg:flex-1', 'lg:min-h-0'].every((c) => hubCls.includes(c)));
check('E2 三欄不再用 100vh 減固定值猜高度', !/lg:max-h-\[calc\(100vh/.test(hud));
const colTags = ['lg:col-span-2', 'lg:col-span-4', 'lg:col-span-6'].map((span) => {
  const m = hud.match(new RegExp('className="[^"]*' + span + ' [^"]*"'));
  return m ? m[0] : '';
});
check('E3 三欄都以剩餘高度為上限（max-h-full）', colTags.every((t) => t.includes('lg:max-h-full')));
const centerTag = (hud.match(/data-testid="hud-center-column"[\s\S]{0,400}?>/) || [''])[0];
check('E4 中欄在桌機寬度可捲（不只 overflow-hidden 切掉）', centerTag.includes('lg:overflow-y-auto'));

console.log(`phase1Guards: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
