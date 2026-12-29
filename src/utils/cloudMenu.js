/**
 * 聯機介面的文字與選單（2026-12-09，用字經使用者「照預覽」確認）。
 *
 * 全站聯機相關的畫面文字只寫在這裡：選單、狀態、提示條、名冊標籤、錯誤訊息。
 * 元件只負責擺放，不另寫文案，這樣改一個字只要改一處。
 */
import { STORAGE_KEYS } from '../data/keys.js';

export const CLOUD_TEXT = Object.freeze({
  button: '聯機',
  buttonInCampaign: (name) => `聯機：${name || '未命名的團'}`,
  status: { synced: '已同步', syncing: '同步中…', offline: '離線（連上後補傳）' },

  menuCreate: '建立新團（我是 GM）',
  menuJoin: '用邀請碼加入',
  menuReclaim: '換裝置取回角色卡',
  menuInvite: (code) => `邀請碼：${code || '……'}`,
  menuCopyLink: '複製邀請連結',
  menuRotate: '重設邀請碼',
  menuLeave: '離開這個團',

  createTitle: '建立新團',
  createName: '團名',
  createDisplayName: '你的稱呼',
  createGmKey: 'GM 金鑰',
  createGmKeyHint: '向架設伺服器的人索取',
  createNote: '你現在的角色名冊、NPC 名冊、戰鬥輪次會成為這個團的初始內容。',
  createSubmit: '建立',
  createDone: (code) => `建好了。把邀請碼給玩家：${code}`,

  joinTitle: '用邀請碼加入',
  joinCode: '邀請碼',
  joinDisplayName: '你的稱呼',
  joinNote: '加入後畫面換成團的內容；你原本的資料會先收起來，離開團時放回。',
  joinSubmit: '加入',

  reclaimTitle: '換裝置取回角色卡',
  reclaimCode: '認領碼',
  reclaimSubmit: '取回',

  leaveConfirmPlayer: '離開這個團？畫面會換回加入前的資料；團裡的資料不會被刪。',
  leaveConfirmGm: '離開這個團？本機保留現在的內容；團裡的資料不會被刪。',
  leaveSubmit: '離開',
  cancel: '取消',
  ok: '好',

  tagMine: '我的',
  tagClaimable: '可認領',
  unnamedMember: '其他玩家',
  tagOwnedBy: (name) => `${name || '其他玩家'}的`,
  claim: '認領',
  claimCodeLine: (code) => `認領碼：${code}　※ 換裝置時在新裝置輸入這組碼就能取回（用過會換新的）`,
  assign: '改派給…',

  copied: '已複製',
  askGmToAdd: '請 GM 把你的角色加進戰鬥輪次',

  errBadInvite: '邀請碼不對',
  errBadGmKey: 'GM 金鑰不對',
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
      { key: 'info', label: state.campaignName || '目前房間', desc: '身分：GM', disabled: true, testId: 'cloud-menu-info' },
      { divider: true, key: 'd0' },
      { key: 'invite', label: CLOUD_TEXT.menuInvite(inviteCode), onSelect: on.copyInvite, disabled: !inviteCode, testId: 'cloud-menu-invite' },
      { key: 'link', label: CLOUD_TEXT.menuCopyLink, onSelect: on.copyLink, disabled: !inviteCode, testId: 'cloud-menu-link' },
      { key: 'rotate', label: CLOUD_TEXT.menuRotate, onSelect: on.rotate, testId: 'cloud-menu-rotate' },
      { divider: true, key: 'd1' },
      { key: 'leave', label: CLOUD_TEXT.menuLeave, onSelect: on.leave, tone: 'danger', testId: 'cloud-menu-leave' },
    ];
  }
  return [
    { key: 'info', label: state.campaignName || '目前房間', desc: '身分：玩家', disabled: true, testId: 'cloud-menu-info' },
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
