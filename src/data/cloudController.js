/**
 * 聯機控制中心（2026-12-09）：全站唯一的「目前連到哪個團」狀態與操作入口。
 *
 * 畫面只跟這裡打交道（建團、加入、退團、認領、看狀態），不直接碰 cloudSync／cloudTransport。
 * 持久化全部經 store.js：
 *   cloudSession：伺服器位址、裝置身份、登入憑證、團、身份、未完成的第一次對齊模式
 *   cloudShadow ：見 cloudSync.js
 *   cloudStash  ：加入團之前本機原有的個人資料，退團時放回
 */
import { STORAGE_KEYS } from './keys.js';
import { readJSON, writeJSON, readRaw, applyRemoteJSON, setWriteInterceptor } from './store.js';
import { createCloudSync, SYNCED_KEYS, emptyShadow } from './cloudSync.js';
import { DEFAULT_API_URL, createClient, ensureDevice, campaignApi, createTransport } from './cloudTransport.js';

let pb = null;
let engine = null;
// members：團員名單（名冊標籤顯示「某某的」用）；shadowAt：同步紀錄變動的時間，讓名冊標籤跟著重畫
let state = { status: 'idle', campaignId: null, campaignName: '', role: null, deviceId: null, lastEvent: null, members: [], shadowAt: 0 };
const listeners = new Set();

const setState = (patch) => {
  state = { ...state, ...patch };
  Array.from(listeners).forEach((fn) => { try { fn(state); } catch (e) { console.error('cloudController 訂閱者發生例外:', e); } });
};

const readSession = () => readJSON(STORAGE_KEYS.cloudSession, null) || {};
const writeSession = (patch) => {
  const next = { ...readSession(), ...patch };
  writeJSON(STORAGE_KEYS.cloudSession, next);
  return next;
};

const getClient = () => {
  const s = readSession();
  const url = s.url || DEFAULT_API_URL;
  if (!pb || pb.baseURL !== url) {
    pb = createClient(url, s.auth || null, (auth) => writeSession({ auth }));
  }
  return pb;
};

const signIn = async () => {
  const client = getClient();
  const { device, deviceId } = await ensureDevice(client, readSession().device);
  writeSession({ device });
  setState({ deviceId });
  return deviceId;
};

/** 收起本機原有的個人資料（只收一次：已經收過就不覆蓋，避免把團的資料當成個人資料收進去）。 */
const stashLocal = () => {
  if (readJSON(STORAGE_KEYS.cloudStash, null)) return;
  const stash = {};
  SYNCED_KEYS.forEach((k) => { stash[k] = readRaw(k); });
  writeJSON(STORAGE_KEYS.cloudStash, stash);
};

const restoreStash = () => {
  const stash = readJSON(STORAGE_KEYS.cloudStash, null);
  if (!stash) return;
  SYNCED_KEYS.forEach((k) => {
    const raw = stash[k];
    let value = null;
    if (raw !== null && raw !== undefined) { try { value = JSON.parse(raw); } catch (e) { value = null; } }
    applyRemoteJSON(k, value);
  });
  writeJSON(STORAGE_KEYS.cloudStash, null);
};

const stopEngine = () => {
  if (engine) engine.stop();
  engine = null;
  setWriteInterceptor(null);
};

const connect = async (mode) => {
  stopEngine();
  const s = readSession();
  setState({ status: 'syncing', campaignId: s.campaignId, campaignName: s.campaignName || '', role: s.role || null });
  const deviceId = await signIn();
  engine = createCloudSync({
    transport: createTransport(getClient()),
    store: { readJSON, applyRemoteJSON },
    session: { campaignId: s.campaignId, deviceId, role: s.role },
    loadShadow: () => readJSON(STORAGE_KEYS.cloudShadow, null),
    saveShadow: (sh) => { writeJSON(STORAGE_KEYS.cloudShadow, sh); setState({ shadowAt: Date.now() }); refreshMembersIfUnknown(sh); },
  });
  engine.on('status', (status) => setState({ status }));
  engine.on('ready', () => { if (readSession().pendingMode) writeSession({ pendingMode: null }); });
  engine.on('rejected', (e) => setState({ lastEvent: { type: 'rejected', ...e, at: Date.now() } }));
  engine.on('conflict', (e) => setState({ lastEvent: { type: 'conflict', ...e, at: Date.now() } }));
  engine.on('error', (err) => console.warn('聯機同步暫時失敗，稍後重試:', err));
  setWriteInterceptor((key) => engine && engine.onLocalWrite(key));
  const ok = await engine.start(mode);
  refreshMembers();
  return ok;
};

// 有人剛加入團、認領了卡，名單裡還沒有他：補抓一次名單（最多五秒一次），標籤才會顯示他的稱呼。
let lastMembersFetch = 0;
const refreshMembersIfUnknown = (sh) => {
  const known = new Set(state.members.map((m) => m.device));
  const owners = Object.values((sh && sh.characters) || {}).map((c) => c.owner).filter(Boolean);
  if (owners.every((o) => known.has(o)) || Date.now() - lastMembersFetch < 5000) return;
  lastMembersFetch = Date.now();
  refreshMembers();
};

const refreshMembers = async () => {
  const s = readSession();
  if (!s.campaignId) return;
  try {
    setState({ members: await campaignApi(getClient()).members(s.campaignId) });
  } catch (e) { /* 名單拿不到只影響標籤上的稱呼 */ }
};

const requireCampaign = () => {
  const s = readSession();
  if (!s.campaignId) throw new Error('尚未加入任何團');
  return s;
};

/** 某張卡在伺服器上的紀錄（id／版本／擁有者），沒同步過就是 null。 */
const shadowOf = (charId) => {
  const sh = readJSON(STORAGE_KEYS.cloudShadow, null) || emptyShadow();
  return sh.characters?.[charId] || null;
};

export const cloud = {
  /** App 啟動時呼叫一次：上次有連著團就自動接回。 */
  init() {
    const s = readSession();
    if (!s.campaignId) return Promise.resolve(false);
    return connect(s.pendingMode || 'resume').catch((err) => {
      console.warn('聯機啟動失敗:', err);
      setState({ status: 'offline' });
      return false;
    });
  },

  getState: () => state,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  isConnected: () => Boolean(readSession().campaignId),
  /** 以玩家身份連在團裡（戰鬥輪次的加入只有 GM 能做）。 */
  isPlayerInCampaign: () => { const s = readSession(); return Boolean(s.campaignId && s.role !== 'gm'); },
  refreshMembers,
  /** 在全站提示條顯示一句話（文字由呼叫端從 CLOUD_TEXT 取）。 */
  notify(text) { setState({ lastEvent: { type: 'notice', text, at: Date.now() } }); },

  /** GM 建團：本機現有資料整份成為團的初始內容。回傳邀請碼。 */
  async createCampaign({ name, gmKey, displayName }) {
    await signIn();
    const res = await campaignApi(getClient()).create({ name, gmKey, displayName });
    writeJSON(STORAGE_KEYS.cloudShadow, null);
    writeSession({ campaignId: res.campaign, campaignName: name, role: 'gm', displayName, pendingMode: 'create' });
    await connect('create');
    return res.invite_code;
  },

  /** 憑邀請碼加入：本機原有資料先收起來（退團時放回），畫面換成團的內容。 */
  async joinCampaign({ inviteCode, displayName }) {
    await signIn();
    const api = campaignApi(getClient());
    const res = await api.join({ inviteCode: String(inviteCode || '').trim(), displayName });
    let campaignName = '';
    try { campaignName = (await api.get(res.campaign)).name; } catch (e) { /* 名字拿不到不影響加入 */ }
    stashLocal();
    writeJSON(STORAGE_KEYS.cloudShadow, null);
    writeSession({ campaignId: res.campaign, campaignName, role: res.role, displayName, pendingMode: 'join' });
    await connect('join');
    return { campaignName, role: res.role };
  },

  /**
   * 離開團：停止同步、本機放回加入前的個人資料。
   * GM 的資料本來就是自己的，退出時保留本機現況（不放回、也不刪雲端）。
   * @param {{removeMembership?: boolean}} opts 玩家是否同時從團員名單移除自己
   */
  async leaveCampaign({ removeMembership = false } = {}) {
    const s = readSession();
    if (removeMembership && s.campaignId && s.role !== 'gm' && state.deviceId) {
      try {
        const members = await campaignApi(getClient()).members(s.campaignId);
        const me = members.find((m) => m.device === state.deviceId);
        if (me) await campaignApi(getClient()).leave(me.id);
      } catch (e) { console.warn('退團時移除團員資格失敗（本機仍會離開）:', e); }
    }
    stopEngine();
    if (s.role !== 'gm') restoreStash(); else writeJSON(STORAGE_KEYS.cloudStash, null);
    writeJSON(STORAGE_KEYS.cloudShadow, null);
    writeSession({ campaignId: null, campaignName: '', role: null, pendingMode: null });
    setState({ status: 'idle', campaignId: null, campaignName: '', role: null, lastEvent: null, members: [] });
  },

  async getInviteCode() { const s = requireCampaign(); return (await campaignApi(getClient()).getInvite(s.campaignId)).invite_code; },
  async rotateInviteCode() { const s = requireCampaign(); return (await campaignApi(getClient()).rotateInvite(s.campaignId)).invite_code; },
  async listMembers() { const s = requireCampaign(); return campaignApi(getClient()).members(s.campaignId); },

  /** 這張卡的擁有者裝置 id（'' ＝ 無主；null ＝ 還沒同步上去）。 */
  ownerOf(charId) { const sh = shadowOf(charId); return sh ? sh.owner : null; },
  isMine(charId) { const sh = shadowOf(charId); return Boolean(sh && state.deviceId && sh.owner === state.deviceId); },

  async claimCharacter(charId) {
    const sh = shadowOf(charId);
    if (!sh) throw new Error('這張卡還沒同步到團裡');
    await campaignApi(getClient()).claim(sh.id);
    if (engine) await connect('resume');
  },
  async getClaimCode(charId) {
    const sh = shadowOf(charId);
    if (!sh) throw new Error('這張卡還沒同步到團裡');
    return (await campaignApi(getClient()).getClaimCode(sh.id)).claim_code;
  },
  async reclaimCharacter(claimCode) {
    const s = requireCampaign();
    const res = await campaignApi(getClient()).reclaim({ campaignId: s.campaignId, claimCode: String(claimCode || '').trim() });
    if (engine) await connect('resume');
    return res.char_id;
  },
  /** GM 把卡改派給團員（deviceId 傳 '' ＝ 收回成無主）。 */
  async assignCharacter(charId, deviceId) {
    const sh = shadowOf(charId);
    if (!sh) throw new Error('這張卡還沒同步到團裡');
    await campaignApi(getClient()).assign(sh.id, deviceId, sh.rev);
    if (engine) await connect('resume');
  },
};
