// 網址位置記憶：把「目前在哪一卷、哪張角色、哪個畫面」寫進網址 # 之後，
// 讓重新整理留在原處、瀏覽器「上一頁」可以退回上一個畫面。
//
// 刻意不引入第三方路由：章節切換仍由 App.jsx 的 activeChapter 主導，
// 這裡只負責「狀態 ⇄ 網址字串」的雙向轉換，以及「不同才寫入」的同步。
//
// 網址格式：
//   （空）                      封面
//   #/character                 角色名冊
//   #/character/play/<id>       某角色的跑團面板
//   #/character/editor/<id>     某角色的構築與成長
//   #/workshop  #/combat
// （舊網址 #/clocks 在 2026-12-09 命刻記錄章下架後會落回封面。）

export const CHAPTER_IDS = ['character', 'workshop', 'combat'];
const CHARACTER_VIEWS = ['play', 'editor'];

const EMPTY = Object.freeze({ chapter: null, view: 'roster', charId: null });

export function parseLocationHash(hash) {
  if (typeof hash !== 'string') return { ...EMPTY };
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const chapter = CHAPTER_IDS.includes(parts[0]) ? parts[0] : null;
  if (!chapter) return { ...EMPTY };
  if (chapter === 'character' && CHARACTER_VIEWS.includes(parts[1]) && parts[2]) {
    let charId = parts[2];
    try { charId = decodeURIComponent(charId); } catch { /* 壞掉的編碼就照原字串比對 */ }
    return { chapter, view: parts[1], charId };
  }
  return { chapter, view: 'roster', charId: null };
}

export function buildLocationHash({ chapter = null, view = 'roster', charId = null } = {}) {
  if (!CHAPTER_IDS.includes(chapter)) return '';
  if (chapter === 'character' && CHARACTER_VIEWS.includes(view) && charId) {
    return `#/character/${view}/${encodeURIComponent(charId)}`;
  }
  return `#/${chapter}`;
}

// 封面時 window.location.hash 是空字串；兩邊都正規化後再比，避免 '#' 與 '' 被當成不同。
function normalize(hash) {
  return !hash || hash === '#' ? '' : hash;
}

export function readCurrentHash() {
  return typeof window === 'undefined' ? '' : normalize(window.location.hash);
}

// 只有跟目前網址不同時才推入瀏覽器歷史；相同就什麼都不做，
// 這樣「上一頁」觸發的狀態回填不會再推一筆、造成無法後退。
export function pushLocationHash(nextHash) {
  if (typeof window === 'undefined' || !window.history?.pushState) return false;
  const next = normalize(nextHash);
  if (next === readCurrentHash()) return false;
  const { pathname, search } = window.location;
  window.history.pushState(null, '', `${pathname}${search}${next}`);
  return true;
}
