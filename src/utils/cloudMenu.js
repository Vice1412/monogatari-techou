/**
 * 聯機介面的文字與選單（2026-12-09，用字經使用者「照預覽」確認）。
 *
 * 全站聯機相關的畫面文字只寫在這裡：選單、狀態、提示條、名冊標籤、錯誤訊息。
 * 元件只負責擺放，不另寫文案，這樣改一個字只要改一處。
 */
import { STORAGE_KEYS } from '../data/keys.js';

export const CLOUD_TEXT = Object.freeze({
  button: '聯機',
  buttonInCampaign: (name) => name || '未命名的團',
  status: { synced: '已同步', syncing: '同步中…', offline: '離線（連上後補傳）' },
  role: { gm: 'GM', player: '玩家' },

  hubTitle: '聯機',
  hubJoin: '加入團',
  hubJoinHint: '玩家 · 輸入邀請碼',
  hubCreate: '建立新團',
  hubCreateHint: 'GM',
  membersTitle: '隊伍',
  membersEmpty: '讀取中…',
  unnamedMember: '未命名玩家',
  playerClaimHint: '尚未認領角色',
  gmRoleHint: '帶團控場',
  claimableTitle: '待認領角色',
  youBadge: '我',
  goRoster: '角色名冊',
  goCombat: '戰鬥輪次',
  goPlay: '開始跑團',
  goViewChar: '檢視角色',
  goMyChar: '我的角色卡',
  assignPlaceholder: '指派給…',
  unassignOption: '改回待認領',
  unassignedSlot: '空著的隊伍格',
  readySummary: (ready, total) => `已認領 ${ready} / ${total}`,

  menuCreate: '建立新團',
  menuJoin: '加入團',
  menuReclaim: '換裝置取回',
  menuInvite: (code) => `邀請碼：${code || '……'}`,
  menuCopyCode: '複製',
  menuCopyLink: '複製連結',
  menuRotate: '重設',
  menuLeave: '離開這個團',

  createTitle: '建立新團',
  createName: '團名',
  createDisplayName: '稱呼',
  createDisplayPlaceholder: '例如：小明',
  createGmKeyToggle: '建立金鑰（選填）',
  createGmKey: '建立金鑰',
  createGmKeyHint: '伺服器有設才需填寫',
  createNote: '會帶入目前的名冊、NPC 與戰鬥。',
  createSubmit: '建立新團',
  createDone: (code) => `已建立。邀請碼：${code}`,

  joinTitle: '加入團',
  joinCode: '邀請碼',
  joinDisplayName: '稱呼',
  joinDisplayPlaceholder: '例如：小明',
  joinNote: '離開團時會還原原本的單機資料。',
  joinSubmit: '加入',

  reclaimTitle: '換裝置取回',
  reclaimCode: '認領碼',
  reclaimSubmit: '取回',

  leaveConfirmPlayer: '離開這個團？會換回原本的單機資料；團內資料不會被刪。',
  leaveConfirmGm: '離開這個團？本機保留現有內容；團內資料不會被刪。',
  leaveSubmit: '離開',
  cancel: '取消',
  ok: '好',
  back: '返回',

  tagMine: '我的',
  tagClaimable: '可認領',
  tagOwnedBy: (name) => `${name || '其他玩家'}的`,
  claim: '認領',
  claimCodeToggle: '認領碼',
  claimCodeLine: (code) => `認領碼：${code}`,
  claimCodeHint: '※ 換裝置輸入即可取回',
  assign: '改派給…',

  copied: '已複製',
  askGmToAdd: '請 GM 把你的角色加進戰鬥輪次',

  errBadInvite: '邀請碼不對',
  errBadGmKey: '需要建立金鑰，或金鑰不對',
  errBadClaimCode: '認領碼不對',
  errNetwork: '連不上伺服器，請稍後再試',
});

/** 右上角按鈕旁的狀態小字；沒加入團時不顯示。 */
export const cloudStatusText = (state) => (state && state.campaignId ? CLOUD_TEXT.status[state.status] || '' : '');

/**
 * 「聯機 ▾」選單的項目。
 * @param {object} p
 * @param {object} p.state    cloud.getState()
 * @param {string|null} p.inviteCode  GM 開選單時取得的邀請碼
 * @param {object} p.on       { create, join, reclaim, copyInvite, copyLink, rotate, leave }
 */
export const buildCloudMenuItems = ({ state, inviteCode = null, on }) => {
  if (!state || !state.campaignId) {
    return [
      { key: 'create', label: CLOUD_TEXT.menuCreate, onSelect: on.create, testId: 'cloud-menu-create' },
      { key: 'join', label: CLOUD_TEXT.menuJoin, onSelect: on.join, testId: 'cloud-menu-join' },
    ];
  }
  if (state.role === 'gm') {
    return [
      { key: 'info', label: state.campaignName || '目前的團', desc: '身分：GM', disabled: true, testId: 'cloud-menu-info' },
      { divider: true, key: 'd0' },
      { key: 'invite', label: CLOUD_TEXT.menuInvite(inviteCode), onSelect: on.copyInvite, disabled: !inviteCode, testId: 'cloud-menu-invite' },
      { key: 'link', label: CLOUD_TEXT.menuCopyLink, onSelect: on.copyLink, disabled: !inviteCode, testId: 'cloud-menu-link' },
      { key: 'rotate', label: CLOUD_TEXT.menuRotate, onSelect: on.rotate, testId: 'cloud-menu-rotate' },
      { divider: true, key: 'd1' },
      { key: 'leave', label: CLOUD_TEXT.menuLeave, onSelect: on.leave, tone: 'danger', testId: 'cloud-menu-leave' },
    ];
  }
  return [
    { key: 'info', label: state.campaignName || '目前的團', desc: '身分：玩家', disabled: true, testId: 'cloud-menu-info' },
    { divider: true, key: 'd0' },
    { key: 'reclaim', label: CLOUD_TEXT.menuReclaim, onSelect: on.reclaim, testId: 'cloud-menu-reclaim' },
    { divider: true, key: 'd1' },
    { key: 'leave', label: CLOUD_TEXT.menuLeave, onSelect: on.leave, tone: 'danger', testId: 'cloud-menu-leave' },
  ];
};

/** 同步引擎的 rejected／conflict 事件 ➔ 提示條文字。 */
export const describeCloudEvent = (ev) => {
  if (!ev) return null;
  if (ev.type === 'notice') return ev.text || null;
  if (ev.type === 'conflict') {
    return ev.key === STORAGE_KEYS.characterRoster ? '別人剛改了這張卡，已換成最新內容' : '別人剛改了這份資料，已換成最新內容';
  }
  if (ev.type !== 'rejected') return null;
  if (ev.key === STORAGE_KEYS.characterRoster) {
    return ev.status === 400 ? '這張卡太大（多半是頭像圖），沒有上傳到團裡' : '這張卡不是你的，改動已退回';
  }
  if (ev.key === STORAGE_KEYS.activeCombat) return '戰鬥輪次只能改你自己角色的數值，其他改動已退回';
  return '這份資料只有 GM 能改，改動已退回';
};

/** 伺服器錯誤 ➔ 彈窗裡的錯誤字。 */
export const describeCloudError = (err, context) => {
  const st = err && typeof err.status === 'number' ? err.status : 0;
  if (context === 'join' && st === 404) return CLOUD_TEXT.errBadInvite;
  if (context === 'create' && st === 403) return CLOUD_TEXT.errBadGmKey;
  if (context === 'reclaim' && st === 404) return CLOUD_TEXT.errBadClaimCode;
  return CLOUD_TEXT.errNetwork;
};

/**
 * 名冊卡片上的歸屬標籤。
 * @returns {null|{kind:'mine'|'claimable'|'other', label:string}}  null ＝ 沒連團或這張還沒同步上去
 */
export const ownerTag = ({ owner, deviceId, members = [] }) => {
  if (owner === null || owner === undefined) return null;
  if (owner === '') return { kind: 'claimable', label: CLOUD_TEXT.tagClaimable };
  if (deviceId && owner === deviceId) return { kind: 'mine', label: CLOUD_TEXT.tagMine };
  const m = members.find((x) => x.device === owner);
  return { kind: 'other', label: CLOUD_TEXT.tagOwnedBy(m && m.display_name) };
};

/** 本裝置在團裡是否已經認領／擁有至少一張角色卡。 */
export const hasOwnedCharacter = (roster, ownerOf, deviceId) => {
  if (!deviceId || !Array.isArray(roster) || typeof ownerOf !== 'function') return false;
  return roster.some((c) => c && c.id && ownerOf(c.id) === deviceId);
};

/** 輕量計算角色等級與職業摘要（不引入 characterEngine，守首屏下載量）。 */
const summarizeChar = (c) => {
  const classes = Array.isArray(c.classes) ? c.classes.filter((x) => x && x.className) : [];
  const levelFromClasses = classes.reduce((sum, cl) => sum + (Number(cl.level) || 0), 0);
  const level = levelFromClasses > 0 ? levelFromClasses : (Number(c.level) || 0);
  const classText = classes.map((cl) => cl.className).join('／');
  return {
    id: c.id,
    name: c.name || '冒險者',
    avatar: c.avatar || null,
    themeColor: c.themeColor || 'amber',
    level,
    classText,
    primaryClass: classes[0]?.className || '',
  };
};

/**
 * 把團員名單與角色名冊組成「旅團／隊伍視圖」（純函式，供面板與測試共用）。
 * 回傳：{ rows（每位團員綁定其認領的角色）, claimable（無主可認領卡）, playerCount, readyPlayerCount }
 */
export const buildPartyView = ({ members = [], roster = [], ownerOf, deviceId = null } = {}) => {
  const safeMembers = Array.isArray(members) ? members : [];
  const safeRoster = Array.isArray(roster) ? roster.filter((c) => c && c.id) : [];
  const getOwner = typeof ownerOf === 'function' ? ownerOf : () => null;

  const byOwner = new Map();
  const claimable = [];
  for (const c of safeRoster) {
    const owner = getOwner(c.id);
    const summary = summarizeChar(c);
    if (owner === '') {
      claimable.push(summary);
    } else if (owner) {
      if (!byOwner.has(owner)) byOwner.set(owner, []);
      byOwner.get(owner).push(summary);
    }
  }

  const rows = safeMembers.map((m) => ({
    device: m.device,
    displayName: m.display_name || CLOUD_TEXT.unnamedMember,
    role: m.role === 'gm' ? 'gm' : 'player',
    isSelf: Boolean(deviceId && m.device === deviceId),
    characters: byOwner.get(m.device) || [],
  }));

  // GM 排最前，其次自己，再來其他隊友
  rows.sort((a, b) => {
    if (a.role !== b.role) return a.role === 'gm' ? -1 : 1;
    if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
    return 0;
  });

  const playerRows = rows.filter((r) => r.role === 'player');
  const readyPlayerCount = playerRows.filter((r) => r.characters.length > 0).length;

  return {
    rows,
    claimable,
    playerCount: playerRows.length,
    readyPlayerCount,
  };
};

/** 邀請連結：目前網址去掉 hash／參數，加上 ?join=邀請碼。 */
export const buildInviteLink = (href, code) => {
  const base = String(href || '').split('#')[0].split('?')[0];
  return `${base}?join=${encodeURIComponent(code)}`;
};

/** 從網址讀邀請碼（?join=XXXX），沒有就 null。 */
export const readInviteFromUrl = (search) => {
  const m = /[?&]join=([^&#]+)/.exec(String(search || ''));
  return m ? decodeURIComponent(m[1]) : null;
};
