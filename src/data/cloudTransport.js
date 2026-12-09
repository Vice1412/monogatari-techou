/**
 * 聯機後端的網路層（2026-12-09）：用官方 PocketBase SDK（MIT）連 `server/` 那台後端。
 *
 * 只做「怎麼跟伺服器說話」，不做任何同步判斷（判斷在 cloudSync.js）。
 * SDK 內建的登入狀態保存會直接寫 localStorage，違反「只經 store.js」的規定，
 * 所以改用記憶體版 BaseAuthStore，變動時交給呼叫端經 store.js 存起來。
 */
import PocketBase, { BaseAuthStore } from 'pocketbase';

/** 預設後端位址；開發時可用環境變數 VITE_TECHOU_API 換成本機。 */
export const DEFAULT_API_URL = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_TECHOU_API)
  || 'https://techou-api.8567543.xyz';

const randomToken = (len) => {
  const bytes = new Uint8Array(len);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, len * 2);
};

/**
 * @param {string} url
 * @param {{token:string, record:object}|null} savedAuth
 * @param {(auth:{token:string, record:object}|null) => void} onAuthChange
 */
export const createClient = (url, savedAuth, onAuthChange) => {
  const authStore = new BaseAuthStore();
  if (savedAuth && savedAuth.token) authStore.save(savedAuth.token, savedAuth.record || null);
  authStore.onChange((token, record) => onAuthChange(token ? { token, record } : null));
  const pb = new PocketBase(url, authStore);
  pb.autoCancellation(false); // 同步會同時發多個請求，不能讓 SDK 自動取消前一個
  return pb;
};

/**
 * 確保這台裝置有身份：沒有就自動建立隨機帳號（玩家不必註冊）。
 * @returns {Promise<{device:{email:string,password:string}, deviceId:string}>}
 */
export const ensureDevice = async (pb, savedDevice) => {
  if (pb.authStore.isValid && pb.authStore.record) {
    try {
      await pb.collection('devices').authRefresh();
      return { device: savedDevice, deviceId: pb.authStore.record.id };
    } catch (e) {
      if (e.status === 0) throw e; // 網路斷線：別誤以為帳號失效
    }
  }
  let device = savedDevice;
  if (!device || !device.email || !device.password) {
    device = { email: `d_${randomToken(10)}@devices.techou.invalid`, password: randomToken(16) };
    await pb.collection('devices').create({ email: device.email, password: device.password, passwordConfirm: device.password });
  }
  await pb.collection('devices').authWithPassword(device.email, device.password);
  return { device, deviceId: pb.authStore.record.id };
};

const post = (pb, path, body) => pb.send(path, { method: 'POST', body });

/** 團務 API（對應 server/pb_hooks/techou.pb.js 的自訂路由）。 */
export const campaignApi = (pb) => ({
  create: ({ name, gmKey, displayName }) => post(pb, '/api/techou/campaigns', { name, gm_key: gmKey, display_name: displayName }),
  join: ({ inviteCode, displayName }) => post(pb, '/api/techou/join', { invite_code: inviteCode, display_name: displayName }),
  get: (campaignId) => pb.collection('campaigns').getOne(campaignId),
  members: (campaignId) => pb.collection('members').getFullList({ filter: pb.filter('campaign = {:c}', { c: campaignId }), sort: 'created' }),
  leave: (memberId) => pb.collection('members').delete(memberId),
  getInvite: (campaignId) => pb.send(`/api/techou/campaigns/${campaignId}/invite`, { method: 'GET' }),
  rotateInvite: (campaignId) => post(pb, `/api/techou/campaigns/${campaignId}/invite/rotate`, {}),
  claim: (recordId) => post(pb, `/api/techou/characters/${recordId}/claim`, {}),
  getClaimCode: (recordId) => pb.send(`/api/techou/characters/${recordId}/claim-code`, { method: 'GET' }),
  reclaim: ({ campaignId, claimCode }) => post(pb, '/api/techou/reclaim', { campaign: campaignId, claim_code: claimCode }),
  /** GM 把卡改派給某位成員（GM 有權改 owner）。 */
  assign: (recordId, deviceId, rev) => pb.collection('characters').update(recordId, { owner: deviceId, rev }),
});

/** cloudSync 需要的資料傳輸介面。 */
export const createTransport = (pb) => {
  const chars = () => pb.collection('characters');
  const docs = () => pb.collection('campaign_docs');
  const byCampaign = (c) => pb.filter('campaign = {:c}', { c });
  return {
    listCharacters: (c) => chars().getFullList({ filter: byCampaign(c), sort: 'created' }),
    listDocs: (c) => docs().getFullList({ filter: byCampaign(c) }),
    getCharacter: (id) => chars().getOne(id),
    getDoc: (id) => docs().getOne(id),
    findCharacter: async (c, cid) => {
      try {
        return await chars().getFirstListItem(pb.filter('campaign = {:c} && char_id = {:k}', { c, k: cid }));
      } catch (e) {
        if (e.status === 404) return null;
        throw e;
      }
    },
    createCharacter: (body) => chars().create(body),
    updateCharacter: (id, body) => chars().update(id, body),
    deleteCharacter: (id) => chars().delete(id),
    createDoc: (body) => docs().create(body),
    updateDoc: (id, body) => docs().update(id, body),
    /** 玩家換掉自己在戰鬥中的那位參戰者（伺服器合併，GM 欄位沿用伺服器值）。 */
    patchOwnCombatant: (c, combatant) => pb.send('/api/techou/combat/self', { method: 'POST', body: { campaign: c, combatant } }),
    subscribe: async (c, onEvent, onReconnect) => {
      // 先登記 PB_CONNECT：第一次連上不算，之後每次重連都要整團重拉，補回斷線期間錯過的推送
      let connectedOnce = false;
      const offConnect = await pb.realtime.subscribe('PB_CONNECT', () => {
        if (connectedOnce) onReconnect();
        connectedOnce = true;
      });
      const offChars = await chars().subscribe('*', (e) => onEvent({ collection: 'characters', action: e.action, record: e.record }), { filter: byCampaign(c) });
      const offDocs = await docs().subscribe('*', (e) => onEvent({ collection: 'campaign_docs', action: e.action, record: e.record }), { filter: byCampaign(c) });
      return () => { offChars(); offDocs(); offConnect(); };
    },
  };
};
