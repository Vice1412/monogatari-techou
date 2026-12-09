/**
 * 前端同步引擎 × 真實後端 端到端驗證：GM 與玩家兩台「裝置」走真正的 SDK、真正的即時推送。
 *
 * 用法（對一個空的、可丟棄的實例）：
 *   npx esbuild server/tests/sync-e2e.mjs --bundle --platform=node --format=esm --outfile=.test-build/sync-e2e.mjs
 *   TECHOU_URL=http://127.0.0.1:8097 TECHOU_GM_KEY=<金鑰> node --experimental-eventsource .test-build/sync-e2e.mjs
 */
import { createCloudSync } from '../../src/data/cloudSync.js';
import { createClient, ensureDevice, campaignApi, createTransport } from '../../src/data/cloudTransport.js';
import { STORAGE_KEYS } from '../../src/data/keys.js';

const URL = process.env.TECHOU_URL || 'http://127.0.0.1:8097';
const GM_KEY = process.env.TECHOU_GM_KEY || '';
const R = STORAGE_KEYS.characterRoster;
const COMBAT = STORAGE_KEYS.activeCombat;
const NPC = STORAGE_KEYS.npcLibrary;

let pass = 0;
let fail = 0;
const check = (label, ok, extra = '') => {
  if (ok) { pass += 1; console.log(`PASS  ${label}`); } else { fail += 1; console.log(`FAIL  ${label} ${extra}`); }
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await wait(100); } return fn(); };

const makeStore = () => {
  const map = new Map();
  return {
    readJSON: (k, fb = null) => (map.has(k) ? JSON.parse(map.get(k)) : fb),
    writeJSON: (k, v) => map.set(k, JSON.stringify(v)),
    applyRemoteJSON: (k, v) => { if (v === null || v === undefined) map.delete(k); else map.set(k, JSON.stringify(v)); return true; },
  };
};

const makeDevice = async () => {
  const pb = createClient(URL, null, () => {});
  const { deviceId } = await ensureDevice(pb, null);
  return { pb, deviceId, store: makeStore(), events: [] };
};

const startEngine = async (dev, campaignId, role, mode) => {
  let shadow = null;
  dev.engine = createCloudSync({
    transport: createTransport(dev.pb),
    store: dev.store,
    session: { campaignId, deviceId: dev.deviceId, role },
    loadShadow: () => shadow,
    saveShadow: (s) => { shadow = JSON.parse(JSON.stringify(s)); },
    debounceMs: 0,
    retryMs: 500,
  });
  dev.engine.on('rejected', (e) => dev.events.push({ type: 'rejected', ...e }));
  dev.engine.on('conflict', (e) => dev.events.push({ type: 'conflict', ...e }));
  dev.shadow = () => shadow;
  return dev.engine.start(mode);
};

const edit = (dev, id, patch) => dev.store.writeJSON(R, dev.store.readJSON(R, []).map((c) => (c.id === id ? { ...c, ...patch } : c)));
const find = (dev, id) => dev.store.readJSON(R, []).find((c) => c.id === id);

const main = async () => {
  // GM 建團，本機資料上傳
  const gm = await makeDevice();
  gm.store.writeJSON(R, [{ id: 'char_gm', name: '預做的角色', hp: 30 }]);
  gm.store.writeJSON(NPC, [{ id: 'npc1', name: '哥布林' }]);
  const created = await campaignApi(gm.pb).create({ name: '端到端測試團', gmKey: GM_KEY, displayName: 'GM' });
  const camp = created.campaign;
  check('建團成功', Boolean(camp && created.invite_code));
  check('GM 第一次對齊成功', await startEngine(gm, camp, 'gm', 'create'));
  const serverChars = await gm.pb.collection('characters').getFullList({ filter: `campaign="${camp}"` });
  check('GM 本機角色已上傳到伺服器', serverChars.length === 1 && serverChars[0].char_id === 'char_gm');

  // 玩家加入
  const p = await makeDevice();
  p.store.writeJSON(R, [{ id: 'char_private', name: '別團的角色' }]);
  const joined = await campaignApi(p.pb).join({ inviteCode: created.invite_code, displayName: '玩家一' });
  check('玩家憑邀請碼加入', joined.role === 'player');
  check('玩家第一次對齊成功', await startEngine(p, camp, 'player', 'join'));
  check('玩家本機換成團的名冊', find(p, 'char_gm')?.hp === 30 && !find(p, 'char_private'));
  check('玩家拿到團的 NPC 庫', p.store.readJSON(NPC, [])[0]?.name === '哥布林');

  // 玩家建卡 → GM 即時看到
  p.store.writeJSON(R, [...p.store.readJSON(R, []), { id: 'char_p', name: '玩家的卡', hp: 25 }]);
  await p.engine.flush();
  check('玩家新卡經即時推送出現在 GM 本機', await until(() => find(gm, 'char_p')?.hp === 25));

  // 玩家改自己的卡 → GM 即時看到
  edit(p, 'char_p', { hp: 11 });
  await p.engine.flush();
  check('玩家改自己的卡，GM 即時看到', await until(() => find(gm, 'char_p')?.hp === 11));

  // 玩家改別人的卡 → 退回
  edit(p, 'char_gm', { hp: 1 });
  await p.engine.flush();
  check('玩家改 GM 的卡被退回', find(p, 'char_gm')?.hp === 30 && p.events.some((e) => e.type === 'rejected' && e.charId === 'char_gm'));
  await wait(500);
  check('GM 那邊的卡沒被動到', find(gm, 'char_gm')?.hp === 30);

  // 玩家寫戰鬥 → 退回
  p.store.writeJSON(COMBAT, { round: 3 });
  await p.engine.flush();
  check('玩家寫戰鬥資料被退回', p.store.readJSON(COMBAT, null) === null);

  // GM 寫戰鬥 → 玩家即時看到
  gm.store.writeJSON(COMBAT, { round: 1, combatants: [{ instanceId: 'i1', sourceType: 'character', sourceId: 'char_p', hp: { current: 11 }, hasActed: false }] });
  await gm.engine.flush();
  check('GM 開戰，玩家即時看到', await until(() => p.store.readJSON(COMBAT, null)?.round === 1));

  // 玩家改自己角色在戰鬥中的 HP → GM 即時看到；改回合數 → 退回
  const pc = () => p.store.readJSON(COMBAT, null);
  p.store.writeJSON(COMBAT, { ...pc(), combatants: pc().combatants.map((c) => ({ ...c, hp: { current: 4 }, hasActed: true })) });
  await p.engine.flush();
  check('玩家在戰鬥中改自己的 HP，GM 即時看到', await until(() => gm.store.readJSON(COMBAT, null)?.combatants?.[0]?.hp?.current === 4));
  check('玩家改的「已行動」被退回成 GM 的值', pc().combatants[0].hasActed === false);
  p.store.writeJSON(COMBAT, { ...pc(), round: 9 });
  await p.engine.flush();
  check('玩家改回合數被退回', pc().round === 1 && gm.store.readJSON(COMBAT, null).round === 1);

  // GM 改玩家的卡 → 玩家即時看到
  edit(gm, 'char_p', { hp: 7 });
  await gm.engine.flush();
  check('GM 改玩家的卡（例如扣血），玩家即時看到', await until(() => find(p, 'char_p')?.hp === 7));

  // 認領 GM 預做的卡 → 之後玩家就能改
  const rec = serverChars[0];
  await campaignApi(p.pb).claim(rec.id);
  check('認領後玩家本機記得自己是擁有者', await until(() => p.shadow()?.characters?.char_gm?.owner === p.deviceId));
  edit(p, 'char_gm', { hp: 28 });
  await p.engine.flush();
  check('認領後玩家能改這張卡，GM 即時看到', await until(() => find(gm, 'char_gm')?.hp === 28));

  // 同時修改：兩邊幾乎同時改同一張卡，最後兩邊一致
  edit(gm, 'char_p', { hp: 99 });
  edit(p, 'char_p', { hp: 1 });
  await Promise.all([gm.engine.flush(), p.engine.flush()]);
  await wait(1200);
  const a = find(gm, 'char_p')?.hp;
  const b = find(p, 'char_p')?.hp;
  check('同時修改後兩邊最終一致（不會各說各話）', a === b && (a === 99 || a === 1), `gm=${a} player=${b}`);

  gm.engine.stop();
  p.engine.stop();
  console.log(`\nsync-e2e: ${pass}/${pass + fail} passed`);
  process.exit(fail === 0 ? 0 : 1);
};

main().catch((e) => { console.error('[錯誤]', e?.status, e?.message, e?.response || ''); process.exit(2); });
