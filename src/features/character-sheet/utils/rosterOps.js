// 角色名冊的純函式操作：刪除與復原、匯入撞號、最近使用。
// 抽出來是為了能直接測：這些都是「按一下就改到玩家資料」的動作，藏在 onClick 裡測不到。

export const newCharacterId = () => `char_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

/**
 * 從名冊移除一張卡，並回傳復原需要的資訊（卡片本身與原本的位置）。
 * 找不到時 removed 為 null、名冊原樣回傳。
 */
export const removeCharacterFromRoster = (roster, charId) => {
  const list = Array.isArray(roster) ? roster : [];
  const index = list.findIndex(c => c && c.id === charId);
  if (index < 0) return { roster: list, removed: null };
  return {
    roster: [...list.slice(0, index), ...list.slice(index + 1)],
    removed: { char: list[index], index }
  };
};

/**
 * 把刪掉的卡放回原位。若這段期間同 id 的卡又出現（例如重新匯入），就不再放一次，避免重複。
 */
export const restoreCharacterToRoster = (roster, removed) => {
  const list = Array.isArray(roster) ? roster : [];
  if (!removed || !removed.char) return list;
  if (list.some(c => c && c.id === removed.char.id)) return list;
  const at = Math.max(0, Math.min(removed.index ?? 0, list.length));
  return [...list.slice(0, at), removed.char, ...list.slice(at)];
};

/** 匯入的卡在名冊裡是否已有同 id 的一張；有就回傳那一張。 */
export const findImportConflict = (roster, incoming) => {
  if (!incoming || !incoming.id || !Array.isArray(roster)) return null;
  return roster.find(c => c && c.id === incoming.id) || null;
};

/** 匯入時選「覆蓋」：同 id 的那張就地換成匯入的版本（保留在名冊中的位置）。 */
export const overwriteCharacterInRoster = (roster, incoming) =>
  (Array.isArray(roster) ? roster : []).map(c => (c && c.id === incoming.id ? incoming : c));

/** 匯入時選「另存新卡」：換一個新 id 放在名冊最前面，原卡不動。 */
export const addImportAsNewCard = (roster, incoming, makeId = newCharacterId) => [
  { ...incoming, id: makeId(), updatedAt: new Date().toISOString() },
  ...(Array.isArray(roster) ? roster : [])
];

/**
 * 把匯入的一批卡分成「可以直接加入」與「名冊裡已有同 id、要先問玩家」兩組。
 * 同一批裡若自己就重複 id，只認第一張，後面的當成撞號一起問。
 */
export const splitImportBatch = (roster, incomingList) => {
  const fresh = [];
  const conflicts = [];
  const seen = new Set((Array.isArray(roster) ? roster : []).map(c => c && c.id).filter(Boolean));
  (Array.isArray(incomingList) ? incomingList : []).forEach(card => {
    if (!card) return;
    if (card.id && seen.has(card.id)) conflicts.push(card);
    else {
      fresh.push(card);
      if (card.id) seen.add(card.id);
    }
  });
  return { fresh, conflicts };
};

/** 封面「繼續上次的角色」：優先從自己的角色中挑選最近更新的那一張；onlyPreferred 為真且尚無自己的卡時回傳 null。 */
export const pickLastUsedCharacter = (roster, { preferCharIds = null, onlyPreferred = false } = {}) => {
  const list = (Array.isArray(roster) ? roster : []).filter(c => c && c.id);
  if (list.length === 0) return null;
  let pool = list;
  if (preferCharIds) {
    const allowed = new Set(preferCharIds);
    const mine = list.filter(c => allowed.has(c.id));
    if (mine.length > 0) pool = mine;
    else if (onlyPreferred) return null;
  }
  const time = (c) => {
    const t = Date.parse(c.updatedAt || '');
    return Number.isFinite(t) ? t : 0;
  };
  return pool.reduce((best, c) => (time(c) > time(best) ? c : best), pool[0]);
};

/**
 * 封面「繼續上次的角色」要用的最小摘要。刻意不呼叫角色引擎：封面在首屏，
 * 引進角色引擎會把整卷角色卡的程式碼拉進首屏下載（見 App.jsx 按需下載的說明）。
 * 等級直接讀卡上存的 level（升級會寫回這一欄）；讀不到就不顯示，不猜。
 * 已定稿的卡回到跑團面板；還在創角的卡回到構築與成長。
 */
export const summarizeForCover = (char) => {
  if (!char || !char.id) return null;
  const level = parseInt(char.level, 10);
  return {
    id: char.id,
    name: char.name || '冒險者',
    level: Number.isFinite(level) && level > 0 ? level : null,
    view: char.locked === true ? 'play' : 'editor'
  };
};
