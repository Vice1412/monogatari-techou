/**
 * 網址位置記憶護欄（第一階段 #11）。
 *
 * 核心驗證：
 *  A. 解析：封面、四卷、角色卷的 play/editor/<id>，以及壞網址一律退回安全值。
 *  B. 組回：狀態 ➔ 網址字串，與解析互為往返（含需要編碼的角色 id）。
 *  C. 角色名冊畫面不帶角色 id（避免「上一頁」退回一個看不到差別的網址）。
 *  D. 接線：App.jsx 與 CharacterSheet.jsx 都必須真的呼叫寫入與 popstate 監聽，
 *     防止只有純函式通過、畫面卻沒接上。
 *
 * 執行：npm run test:locationhash
 */
import { readFileSync } from 'node:fs';
import { parseLocationHash, buildLocationHash } from '../src/utils/locationHash.js';

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; } else { fail += 1; console.error(`  ✗ ${name}`); }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A. 解析
check('空字串是封面', same(parseLocationHash(''), { chapter: null, view: 'roster', charId: null }));
check('只有 # 是封面', parseLocationHash('#').chapter === null);
check('未知卷退回封面', parseLocationHash('#/nope').chapter === null);
check('非字串不炸', parseLocationHash(undefined).chapter === null);
for (const ch of ['character', 'workshop', 'combat']) {
  check(`#/${ch} 解析成 ${ch}`, parseLocationHash(`#/${ch}`).chapter === ch);
}
// 2026-12-09：命刻記錄章下架，舊書籤 #/clocks 要落回封面，不能卡在一個不存在的章節。
check('舊網址 #/clocks 退回封面', parseLocationHash('#/clocks').chapter === null);
check('跑團面板', same(parseLocationHash('#/character/play/abc'), { chapter: 'character', view: 'play', charId: 'abc' }));
check('構築與成長', same(parseLocationHash('#/character/editor/abc'), { chapter: 'character', view: 'editor', charId: 'abc' }));
check('未知角色畫面退回名冊', same(parseLocationHash('#/character/hack/abc'), { chapter: 'character', view: 'roster', charId: null }));
check('缺角色 id 退回名冊', parseLocationHash('#/character/play').view === 'roster');
check('其他卷不吃角色畫面', same(parseLocationHash('#/combat/play/abc'), { chapter: 'combat', view: 'roster', charId: null }));
check('壞編碼不炸', parseLocationHash('#/character/play/%E0%A4%A').charId === '%E0%A4%A');

// B. 組回與往返
check('封面組回空字串', buildLocationHash({ chapter: null }) === '');
check('未知卷組回空字串', buildLocationHash({ chapter: 'nope' }) === '');
check('卷組回', buildLocationHash({ chapter: 'combat' }) === '#/combat');
check('跑團面板組回', buildLocationHash({ chapter: 'character', view: 'play', charId: 'abc' }) === '#/character/play/abc');
const oddId = 'char 1/中文#x';
const round = parseLocationHash(buildLocationHash({ chapter: 'character', view: 'editor', charId: oddId }));
check('特殊字元角色 id 往返不失真', round.charId === oddId && round.view === 'editor');

// C. 名冊不帶角色 id
check('名冊即使給了 id 也不寫進網址', buildLocationHash({ chapter: 'character', view: 'roster', charId: 'abc' }) === '#/character');
check('非角色卷不帶角色 id', buildLocationHash({ chapter: 'combat', view: 'play', charId: 'abc' }) === '#/combat');

// D. 接線
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const sheet = readFileSync(new URL('../src/features/character-sheet/CharacterSheet.jsx', import.meta.url), 'utf8');
for (const [label, src] of [['App.jsx', app], ['CharacterSheet.jsx', sheet]]) {
  check(`${label} 有寫入網址`, /pushLocationHash\(buildLocationHash\(/.test(src));
  check(`${label} 有監聽上一頁`, /addEventListener\('popstate'/.test(src));
  check(`${label} 初始狀態讀網址`, /parseLocationHash\(readCurrentHash\(\)\)/.test(src));
}

console.log(`locationHash: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
