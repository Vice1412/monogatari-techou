/**
 * 雲端同步引擎護欄（src/data/cloudSync.js）。
 *
 * 用假伺服器模擬真實後端的規則（只有擁有者／GM 能改卡、只有 GM 能寫團共用資料、版本號不符回 409），
 * 兩台裝置：GM 用真正的 store.js（含寫入攔截與遠端訂閱），玩家用獨立的記憶體 store。
 */
import {
  __setStorageBackend, readJSON, writeJSON, setWriteInterceptor, subscribeRemote, applyRemoteJSON,
} from '../src/data/store.js';
import { STORAGE_KEYS } from '../src/data/keys.js';
import { createCloudSync, emptyShadow, fingerprint, stableStringify } from '../src/data/cloudSync.js';
import { GM_CONTROLLED_FIELDS, mergeOwnCombatant, planCombatEdit } from '../src/data/combatSelfEdit.js';
import { readFileSync } from 'node:fs';

let pass = 0;
let fail = 0;
const check = (label, ok, extra = '') => {
  if (ok) { pass += 1; console.log(`PASS  ${label}`); } else { fail += 1; console.log(`FAIL  ${label} ${extra}`); }
};
const clone = (v) => JSON.parse(JSON.stringify(v));
const R = STORAGE_KEYS.characterRoster;
const COMBAT = STORAGE_KEYS.activeCombat;
const NPC = STORAGE_KEYS.npcLibrary;
const CAMP = 'camp1';
const GM_ID = 'dev_gm';
const P_ID = 'dev_p1';

// ── 假伺服器 ────────────────────────────────────────────────
const makeServer = ({ maxBytes = 1e9 } = {}) => {
  const chars = new Map();
  const docs = new Map();
  const subs = new Set();
  let seq = 0;
  const calls = [];
  const state = { offline: false, deliver: true };
  const err = (status, message = '') => Object.assign(new Error(message || `HTTP ${status}`), { status });
  const notify = (collection, action, record) => {
    if (!state.deliver) return;
    subs.forEach((fn) => fn({ collection, action, record: clone(record) }));
  };
  const transportFor = (deviceId) => {
    const isGm = deviceId === GM_ID;
    const guard = (name) => { calls.push({ deviceId, name }); if (state.offline) throw err(0, 'offline'); };
    return {
      async listCharacters() { guard('listCharacters'); return [...chars.values()].map(clone); },
      async listDocs() { guard('listDocs'); return [...docs.values()].map(clone); },
      async getCharacter(id) { guard('getCharacter'); if (!chars.has(id)) throw err(404); return clone(chars.get(id)); },
      async getDoc(id) { guard('getDoc'); if (!docs.has(id)) throw err(404); return clone(docs.get(id)); },
      async findCharacter(campaign, cid) { guard('findCharacter'); const r = [...chars.values()].find((c) => c.char_id === cid); return r ? clone(r) : null; },
      async createCharacter({ campaign, char_id, owner, data }) {
        guard('createCharacter');
        if (!isGm && owner !== deviceId) throw err(400);
        if ([...chars.values()].some((c) => c.char_id === char_id)) throw err(400, 'duplicate');
        if (JSON.stringify(data).length > maxBytes) throw err(400, 'too big');
        const rec = { id: `c${++seq}`, campaign, char_id, owner, data: clone(data), rev: 0 };
        chars.set(rec.id, rec); notify('characters', 'create', rec); return clone(rec);
      },
      async updateCharacter(id, { data, rev }) {
        guard('updateCharacter');
        const rec = chars.get(id);
        if (!rec || (!isGm && rec.owner !== deviceId)) throw err(404);
        if (rev !== rec.rev) throw err(409);
        rec.data = clone(data); rec.rev += 1; notify('characters', 'update', rec); return clone(rec);
      },
      async deleteCharacter(id) {
        guard('deleteCharacter');
        const rec = chars.get(id);
        if (!rec || (!isGm && rec.owner !== deviceId)) throw err(404);
        chars.delete(id); notify('characters', 'delete', rec);
      },
      async createDoc({ campaign, kind, data }) {
        guard('createDoc');
        if (!isGm) throw err(400);
        const rec = { id: `d${++seq}`, campaign, kind, data: clone(data), rev: 0 };
        docs.set(rec.id, rec); notify('campaign_docs', 'create', rec); return clone(rec);
      },
      async updateDoc(id, { data, rev }) {
        guard('updateDoc');
        const rec = docs.get(id);
        if (!rec || !isGm) throw err(404);
        if (rev !== rec.rev) throw err(409);
        rec.data = clone(data); rec.rev += 1; notify('campaign_docs', 'update', rec); return clone(rec);
      },
      async patchOwnCombatant(campaign, combatant) {
        guard('patchOwnCombatant');
        const ch = [...chars.values()].find((c) => c.char_id === combatant.sourceId);
        if (!ch || (!isGm && ch.owner !== deviceId)) throw err(403);
        const doc = [...docs.values()].find((d) => d.kind === 'activeCombat');
        if (!doc) throw err(404);
        const idx = (doc.data.combatants || []).findIndex((c) => c.sourceType === 'character' && c.sourceId === combatant.sourceId);
        if (idx < 0) throw err(404);
        doc.data.combatants[idx] = mergeOwnCombatant(doc.data.combatants[idx], clone(combatant));
        doc.rev += 1; notify('campaign_docs', 'update', doc); return { rev: doc.rev };
      },
      async subscribe(campaignId, onEvent) { guard('subscribe'); subs.add(onEvent); return () => subs.delete(onEvent); },
    };
  };
  return { chars, docs, calls, state, transportFor, count: (name, dev) => calls.filter((c) => c.name === name && (!dev || c.deviceId === dev)).length };
};

// 玩家裝置的獨立記憶體 store（模擬另一個瀏覽器）
const makeMiniStore = () => {
  const map = new Map();
  const remote = [];
  return {
    readJSON: (k, fb = null) => (map.has(k) ? JSON.parse(map.get(k)) : fb),
    writeJSON: (k, v) => { map.set(k, JSON.stringify(v)); },
    applyRemoteJSON: (k, v) => { if (v === null || v === undefined) map.delete(k); else map.set(k, JSON.stringify(v)); remote.push(k); return true; },
    remote,
  };
};

const makeEngine = ({ server, deviceId, role, store, shadowBox = { v: null } }) => createCloudSync({
  transport: server.transportFor(deviceId),
  store,
  session: { campaignId: CAMP, deviceId, role },
  loadShadow: () => (shadowBox.v ? clone(shadowBox.v) : null),
  saveShadow: (s) => { shadowBox.v = clone(s); },
  debounceMs: 0,
  retryMs: 10,
});
const realStore = { readJSON, applyRemoteJSON };
const wait = (ms = 15) => new Promise((r) => setTimeout(r, ms));
const char = (id, extra = {}) => ({ id, name: id, hp: 30, ...extra });

const main = async () => {
  // ── A. 指紋 ──
  check('A1 欄位順序不同、內容相同 → 指紋相同', fingerprint({ a: 1, b: [1, { x: 2, y: 3 }] }) === fingerprint({ b: [1, { y: 3, x: 2 }], a: 1 }));
  check('A2 內容不同 → 指紋不同', fingerprint({ a: 1 }) !== fingerprint({ a: 2 }));
  check('A3 undefined 欄位與不存在等價（JSON 往返後一致）', stableStringify({ a: 1, b: undefined }) === stableStringify({ a: 1 }));

  // ── B. GM 建團上傳 ──
  __setStorageBackend(null);
  const server = makeServer();
  writeJSON(R, [char('char_gm1'), char('char_gm2')]);
  writeJSON(NPC, [{ id: 'npc1', name: '哥布林' }]);
  const gmShadow = { v: null };
  const gm = makeEngine({ server, deviceId: GM_ID, role: 'gm', store: realStore, shadowBox: gmShadow });
  let gmReady = null;
  gm.on('ready', (m) => { gmReady = m; });
  await gm.start('create');
  check('B1 建團後角色卡逐張上傳（2 張）', server.chars.size === 2, `size=${server.chars.size}`);
  check('B2 GM 建的卡沒有擁有者（可供玩家認領）', [...server.chars.values()].every((c) => c.owner === ''));
  check('B3 NPC 庫上傳成團共用資料', [...server.docs.values()].some((d) => d.kind === 'npcLibrary' && d.data[0].name === '哥布林'));
  check('B4 建團完成發出 ready(create)', gmReady === 'create');
  check('B5 沒有本機資料的共用項目不會被上傳成空的', ![...server.docs.values()].some((d) => d.kind === 'activeCombat'));

  // ── C. 玩家加入：本機整份換成團的內容 ──
  const pStore = makeMiniStore();
  pStore.writeJSON(R, [char('char_mine_private')]);
  const pShadow = { v: null };
  const player = makeEngine({ server, deviceId: P_ID, role: 'player', store: pStore, shadowBox: pShadow });
  const rejected = [];
  const conflicts = [];
  player.on('rejected', (e) => rejected.push(e));
  player.on('conflict', (e) => conflicts.push(e));
  await player.start('join');
  const pRoster = () => pStore.readJSON(R, []);
  check('C1 加入後本機名冊＝團的名冊', pRoster().map((c) => c.id).sort().join() === 'char_gm1,char_gm2', JSON.stringify(pRoster().map((c) => c.id)));
  check('C2 本機原有的私人角色沒有被上傳進團', ![...server.chars.values()].some((c) => c.char_id === 'char_mine_private'));
  check('C3 加入後拿到團的 NPC 庫', pStore.readJSON(NPC, [])[0]?.name === '哥布林');

  // GM 頁面訂閱遠端更新（從這裡開始計數：之後玩家的修改都該通知到 GM 的頁面）
  let remoteHits = 0;
  const unsubRemote = subscribeRemote(R, () => { remoteHits += 1; });

  // ── D. 玩家新建自己的卡、只改自己的卡 ──
  pStore.writeJSON(R, [...pRoster(), char('char_p1')]);
  await player.flush();
  const p1rec = [...server.chars.values()].find((c) => c.char_id === 'char_p1');
  check('D1 玩家新建的卡上傳，擁有者是自己', p1rec?.owner === P_ID);
  const updatesBefore = server.count('updateCharacter', P_ID);
  pStore.writeJSON(R, pRoster().map((c) => (c.id === 'char_p1' ? { ...c, hp: 12 } : c)));
  await player.flush();
  check('D2 改自己的卡：伺服器收到新值', p1rec && server.chars.get(p1rec.id).data.hp === 12);
  check('D3 只送了那一張（1 次更新）', server.count('updateCharacter', P_ID) - updatesBefore === 1);

  // ── E. 玩家改別人的卡：本機先擋並退回 ──
  const gm1 = [...server.chars.values()].find((c) => c.char_id === 'char_gm1');
  const u0 = server.count('updateCharacter', P_ID);
  pStore.writeJSON(R, pRoster().map((c) => (c.id === 'char_gm1' ? { ...c, hp: 1 } : c)));
  await player.flush();
  check('E1 改別人的卡：沒有送出請求', server.count('updateCharacter', P_ID) === u0);
  check('E2 發出 rejected 事件並帶角色 id', rejected.some((e) => e.charId === 'char_gm1'));
  check('E3 本機退回伺服器版本', pRoster().find((c) => c.id === 'char_gm1').hp === 30);
  check('E4 伺服器沒被改', server.chars.get(gm1.id).data.hp === 30);

  // ── F. 玩家寫戰鬥資料：只有 GM 能寫 ──
  pStore.writeJSON(COMBAT, { round: 9 });
  await player.flush();
  check('F1 玩家寫戰鬥資料被擋，本機清回「雲端沒有」', pStore.readJSON(COMBAT, null) === null);
  check('F2 沒有送出建立請求', server.count('createDoc', P_ID) === 0);

  // ── G. GM 改動即時到玩家，且不會回傳造成迴圈 ──
  writeJSON(R, readJSON(R, []).map((c) => (c.id === 'char_gm2' ? { ...c, hp: 5 } : c)));
  await gm.flush();
  await wait();
  check('G1 玩家本機收到 GM 的修改', pRoster().find((c) => c.id === 'char_gm2').hp === 5);
  const pu = server.count('updateCharacter', P_ID);
  await player.flush();
  check('G2 收到遠端修改後玩家不會回傳（無新更新請求）', server.count('updateCharacter', P_ID) === pu);
  // GM 本機也收到玩家改的 char_p1（遠端訂閱有通知頁面）
  check('G3 GM 本機收到玩家的卡，並通知了頁面訂閱者', readJSON(R, []).find((c) => c.id === 'char_p1')?.hp === 12 && remoteHits > 0, `hits=${remoteHits}`);
  unsubRemote();

  // ── H. 同時修改：伺服器較新 → 409 → 以伺服器為準 ──
  server.state.deliver = false; // 玩家暫時收不到推送
  writeJSON(R, readJSON(R, []).map((c) => (c.id === 'char_p1' ? { ...c, hp: 40 } : c))); // GM 改了玩家的卡
  await gm.flush();
  pStore.writeJSON(R, pRoster().map((c) => (c.id === 'char_p1' ? { ...c, hp: 3 } : c))); // 玩家也改
  await player.flush();
  server.state.deliver = true;
  check('H1 玩家的舊版本修改被 409 擋下，本機改成伺服器的值', pRoster().find((c) => c.id === 'char_p1').hp === 40);
  check('H2 發出 conflict 事件', conflicts.some((e) => e.charId === 'char_p1'));
  check('H3 伺服器保留 GM 的修改', server.chars.get(p1rec.id).data.hp === 40);

  // ── I. 離線修改，恢復後補傳 ──
  let lastStatus = null;
  player.on('status', (s) => { lastStatus = s; });
  server.state.offline = true;
  pStore.writeJSON(R, pRoster().map((c) => (c.id === 'char_p1' ? { ...c, hp: 22 } : c)));
  await player.flush();
  check('I1 離線時狀態變 offline', lastStatus === 'offline');
  check('I2 本機修改保留', pRoster().find((c) => c.id === 'char_p1').hp === 22);
  server.state.offline = false;
  await wait(40);
  await player.flush();
  check('I3 恢復連線後自動補傳', server.chars.get(p1rec.id).data.hp === 22);

  // ── J. 關掉頁面再打開（resume）：離線期間的修改補傳 ──
  player.stop();
  pStore.writeJSON(R, pRoster().map((c) => (c.id === 'char_p1' ? { ...c, hp: 18 } : c)));
  const player2 = makeEngine({ server, deviceId: P_ID, role: 'player', store: pStore, shadowBox: pShadow });
  player2.on('rejected', (e) => rejected.push(e));
  await player2.start('resume');
  check('J1 重新打開後補傳關閉期間的修改', server.chars.get(p1rec.id).data.hp === 18);
  check('J2 其他卡沒有被誤送', server.count('updateCharacter', P_ID) <= 6);

  // ── K. 刪卡 ──
  const rj = rejected.length;
  pStore.writeJSON(R, pRoster().filter((c) => c.id !== 'char_gm1'));
  await player2.flush();
  check('K1 玩家刪別人的卡：本機恢復', pRoster().some((c) => c.id === 'char_gm1') && rejected.length === rj + 1);
  pStore.writeJSON(R, pRoster().filter((c) => c.id !== 'char_p1'));
  await player2.flush();
  check('K2 玩家刪自己的卡：伺服器也刪', !server.chars.has(p1rec.id));
  await wait();
  check('K3 GM 本機同步移除', !readJSON(R, []).some((c) => c.id === 'char_p1'));
  player2.stop();

  // ── L. 內容太大被拒：保留本機、不無限重試 ──
  const big = makeServer({ maxBytes: 200 });
  const bStore = makeMiniStore();
  const bEng = makeEngine({ server: big, deviceId: GM_ID, role: 'gm', store: bStore });
  const bRej = [];
  bEng.on('rejected', (e) => bRej.push(e));
  bStore.writeJSON(R, [char('char_big', { avatar: 'x'.repeat(500) })]);
  await bEng.start('create');
  check('L1 太大的卡被拒時本機保留（沒有被刪掉）', bStore.readJSON(R, []).some((c) => c.id === 'char_big'));
  check('L2 發出 rejected 事件', bRej.some((e) => e.charId === 'char_big' && e.status === 400));
  const tries = big.count('createCharacter');
  await bEng.flush();
  check('L3 內容沒變就不再重送', big.count('createCharacter') === tries);
  bStore.writeJSON(R, [char('char_big', { avatar: 'small' })]);
  await bEng.flush();
  check('L4 改小之後重新上傳成功', [...big.chars.values()].some((c) => c.char_id === 'char_big'));
  bEng.stop();

  // ── M. 上傳到一半重來：伺服器已有同一張卡 → 取回而不是刪掉 ──
  const dup = makeServer();
  const dStore = makeMiniStore();
  await dup.transportFor(GM_ID).createCharacter({ campaign: CAMP, char_id: 'char_dup', owner: '', data: char('char_dup', { hp: 7 }) });
  dStore.writeJSON(R, [char('char_dup', { hp: 7 })]);
  const dEng = makeEngine({ server: dup, deviceId: GM_ID, role: 'gm', store: dStore });
  const dRej = [];
  dEng.on('rejected', (e) => dRej.push(e));
  await dEng.start('create');
  check('M1 撞號時取回伺服器那張，本機保留', dStore.readJSON(R, []).some((c) => c.id === 'char_dup') && dRej.length === 0);
  check('M2 之後修改走更新而非重建', (dStore.writeJSON(R, [char('char_dup', { hp: 8 })]), await dEng.flush(), [...dup.chars.values()][0].data.hp === 8));
  dEng.stop();

  // ── N. 加入時第一次就斷線：重試仍用 join 模式，私人角色不外流 ──
  const nServer = makeServer();
  await nServer.transportFor(GM_ID).createCharacter({ campaign: CAMP, char_id: 'char_team', owner: '', data: char('char_team') });
  const nStore = makeMiniStore();
  nStore.writeJSON(R, [char('char_secret')]);
  nServer.state.offline = true;
  const nEng = makeEngine({ server: nServer, deviceId: P_ID, role: 'player', store: nStore });
  let nReady = null;
  nEng.on('ready', (m) => { nReady = m; });
  const first = await nEng.start('join');
  check('N1 斷線時 start 回報失敗', first === false && nReady === null);
  nServer.state.offline = false;
  await wait(60);
  check('N2 重試成功且仍是 join 模式', nReady === 'join', `ready=${nReady}`);
  check('N3 私人角色沒有上傳', ![...nServer.chars.values()].some((c) => c.char_id === 'char_secret'));
  check('N4 本機換成團的內容', nStore.readJSON(R, []).map((c) => c.id).join() === 'char_team');
  nEng.stop();

  // ── O. 寫入攔截：真正的 store.writeJSON 會排程上傳 ──
  setWriteInterceptor((k) => gm.onLocalWrite(k));
  writeJSON(R, readJSON(R, []).map((c) => (c.id === 'char_gm1' ? { ...c, hp: 29 } : c)));
  await wait(30);
  check('O1 writeJSON 後自動上傳（不必手動 flush）', server.chars.get(gm1.id).data.hp === 29);
  const before = server.calls.length;
  writeJSON(STORAGE_KEYS.characterTheme, 'amber');
  await wait(30);
  check('O2 個人偏好（配色）不會觸發任何請求', server.calls.length === before);
  setWriteInterceptor(null);
  gm.stop();
  check('O3 停止後 shadow 結構完整', JSON.stringify(Object.keys(emptyShadow())) === JSON.stringify(Object.keys(gmShadow.v)));

  // ── P. 玩家改自己角色在戰鬥中的數值（GM 裁定 B） ──
  const ps = makeServer();
  const gStore = makeMiniStore();
  const qStore = makeMiniStore();
  const g = makeEngine({ server: ps, deviceId: GM_ID, role: 'gm', store: gStore });
  await g.start('create');
  const q = makeEngine({ server: ps, deviceId: P_ID, role: 'player', store: qStore });
  const qRej = [];
  q.on('rejected', (e) => qRej.push(e));
  await q.start('join');
  qStore.writeJSON(R, [char('char_me')]);
  await q.flush();
  gStore.writeJSON(COMBAT, {
    round: 1,
    combatants: [
      { instanceId: 'i1', sourceType: 'character', sourceId: 'char_me', hp: { current: 30 }, hasActed: false, row: 'front' },
      { instanceId: 'n1', sourceType: 'npc', sourceId: 'npc1', hp: { current: 50 } },
    ],
  });
  await g.flush();
  const qc = () => qStore.readJSON(COMBAT, null);
  const gc = () => gStore.readJSON(COMBAT, null);
  check('P1 玩家收到 GM 開的戰鬥', qc()?.combatants?.length === 2);
  const setMine = (patch) => qStore.writeJSON(COMBAT, { ...qc(), combatants: qc().combatants.map((c) => (c.sourceId === 'char_me' ? { ...c, ...patch } : c)) });
  setMine({ hp: { current: 12 } });
  await q.flush();
  check('P2 玩家改自己的 HP：伺服器與 GM 都變 12', gc().combatants[0].hp.current === 12 && [...ps.docs.values()][0].data.combatants[0].hp.current === 12);
  check('P3 只改允許的部分時不發出 rejected', qRej.length === 0, JSON.stringify(qRej));
  setMine({ hp: { current: 10 }, hasActed: true, row: 'back' });
  await q.flush();
  check('P4 數值生效（10），回合與站位退回 GM 的值', qc().combatants[0].hp.current === 10 && qc().combatants[0].hasActed === false && qc().combatants[0].row === 'front', JSON.stringify(qc().combatants[0]));
  check('P5 部分退回時發出 rejected（partial）', qRej.some((e) => e.key === COMBAT && e.partial === true));
  const n = qRej.length;
  qStore.writeJSON(COMBAT, { ...qc(), combatants: qc().combatants.map((c) => (c.sourceId === 'npc1' ? { ...c, hp: { current: 1 } } : c)) });
  await q.flush();
  check('P6 玩家改 NPC：退回且沒送請求', qc().combatants[1].hp.current === 50 && ps.count('patchOwnCombatant', P_ID) === 2 && qRej.length === n + 1);
  qStore.writeJSON(COMBAT, { ...qc(), round: 5 });
  await q.flush();
  check('P7 玩家改回合數：退回', qc().round === 1 && gc().round === 1);
  check('P8 純函式：沒改任何東西時沒有要送的', planCombatEdit({ serverData: gc(), localData: gc(), isMine: () => true }).patches.length === 0);
  g.stop(); q.stop();

  // ── Q. 前端與伺服器的「GM 掌控欄位」清單一致 ──
  const serverUtils = readFileSync(new URL('../server/pb_hooks/utils.js', import.meta.url), 'utf8');
  const m = /GM_CONTROLLED_FIELDS = \[([\s\S]*?)\]/.exec(serverUtils);
  const serverFields = m ? [...m[1].matchAll(/'([A-Za-z]+)'/g)].map((x) => x[1]) : [];
  check('Q1 GM 掌控欄位：前端與伺服器清單完全一致', serverFields.length > 0 && JSON.stringify(serverFields) === JSON.stringify([...GM_CONTROLLED_FIELDS]), JSON.stringify(serverFields));

  console.log(`\ncloudSync: ${pass}/${pass + fail} passed`);
  process.exit(fail === 0 ? 0 : 1);
};

main().catch((e) => { console.error(e); process.exit(1); });
