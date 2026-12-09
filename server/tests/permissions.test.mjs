/**
 * 聯機後端權限護欄：對一個「空的、可丟棄的」PocketBase 實例實際打 API，逐條驗證誰能做什麼。
 *
 * 用法：
 *   TECHOU_URL=http://127.0.0.1:8097 TECHOU_GM_KEY=<金鑰> node server/tests/permissions.test.mjs
 *
 * ※ 會建立測試用裝置帳號與團，請勿對正式資料庫執行。
 */

const BASE = (process.env.TECHOU_URL || 'http://127.0.0.1:8097').replace(/\/$/, '');
const GM_KEY = process.env.TECHOU_GM_KEY || '';

let pass = 0;
let fail = 0;
const check = (label, ok, extra = '') => {
  if (ok) { pass += 1; console.log(`[通過] ${label}`); } else { fail += 1; console.log(`[失敗] ${label} ${extra}`); }
};

let rateLimited = 0;
const api = async (method, path, { token, body } = {}) => {
  // 伺服器開了限流（登入等端點每幾秒只放行少量請求），測試連打會吃 429：等一下重試
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* 無內容 */ }
    if (res.status === 429 && attempt < 10) {
      rateLimited += 1;
      await new Promise((r) => setTimeout(r, 1000));
      continue;
    }
    return { status: res.status, data };
  }
};

const rand = () => Math.random().toString(36).slice(2, 10);

// 模擬前端「第一次打開」：自動建立隨機裝置帳號並登入
const newDevice = async (name) => {
  const email = `d_${rand()}${rand()}@devices.techou.invalid`;
  const password = rand() + rand() + rand();
  const c = await api('POST', '/api/collections/devices/records', {
    body: { email, password, passwordConfirm: password, name },
  });
  if (c.status !== 200) throw new Error(`建立裝置失敗 ${c.status} ${JSON.stringify(c.data)}`);
  const a = await api('POST', '/api/collections/devices/auth-with-password', { body: { identity: email, password } });
  return { id: a.data.record.id, token: a.data.token, name };
};

const sse = async (dev, topic) => {
  // 訂閱實時事件，回傳收到的事件陣列與關閉函式
  const ctrl = new AbortController();
  const res = await fetch(BASE + '/api/realtime', { signal: ctrl.signal });
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  const events = [];
  let buf = '';
  let clientId = null;
  const ready = new Promise((resolve) => {
    (async () => {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
            const ev = /event:(.*)/.exec(chunk)?.[1]?.trim();
            const data = /data:(.*)/.exec(chunk)?.[1];
            if (ev === 'PB_CONNECT') { clientId = JSON.parse(data).clientId; resolve(); } else if (ev) events.push({ ev, data: JSON.parse(data) });
          }
        }
      } catch (e) { /* 關閉 */ }
    })();
  });
  await ready;
  const sub = await api('POST', '/api/realtime', { token: dev.token, body: { clientId, subscriptions: [topic] } });
  if (sub.status !== 204) throw new Error(`訂閱失敗 ${sub.status} ${JSON.stringify(sub.data)}`);
  return { events, close: () => ctrl.abort() };
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const main = async () => {
  const gm = await newDevice('GM');
  const p1 = await newDevice('玩家一');
  const p2 = await newDevice('玩家二');
  const outsider = await newDevice('路人');
  check('任何人都能建立裝置帳號並登入', !!gm.token && !!outsider.token);

  // ── 建團 ──
  if (GM_KEY) {
    const noKey = await api('POST', '/api/techou/campaigns', { token: gm.token, body: { name: '測試團' } });
    check('沒有 GM 金鑰不能建團', noKey.status === 403, `status=${noKey.status}`);
  }
  const anon = await api('POST', '/api/techou/campaigns', { body: { name: 'x', gm_key: GM_KEY } });
  check('未登入不能建團', anon.status === 401, `status=${anon.status}`);
  const created = await api('POST', '/api/techou/campaigns', { token: gm.token, body: { name: '測試團', gm_key: GM_KEY, display_name: 'GM' } });
  check('GM 憑金鑰建團成功並拿到邀請碼', created.status === 200 && !!created.data?.invite_code, JSON.stringify(created.data));
  const camp = created.data.campaign;
  const invite = created.data.invite_code;

  const directCreate = await api('POST', '/api/collections/campaigns/records', { token: outsider.token, body: { name: 'hack', gm: outsider.id } });
  check('不能繞過路由直接建團', directCreate.status >= 400, `status=${directCreate.status}`);

  // ── 加入 ──
  const bad = await api('POST', '/api/techou/join', { token: outsider.token, body: { invite_code: 'WRONGCODE1' } });
  check('錯的邀請碼加入失敗', bad.status === 404, `status=${bad.status}`);
  const j1 = await api('POST', '/api/techou/join', { token: p1.token, body: { invite_code: invite.toLowerCase(), display_name: '玩家一' } });
  const j2 = await api('POST', '/api/techou/join', { token: p2.token, body: { invite_code: invite, display_name: '玩家二' } });
  check('玩家憑邀請碼加入（不分大小寫）', j1.data?.joined === true && j2.data?.role === 'player', JSON.stringify([j1.data, j2.data]));
  const again = await api('POST', '/api/techou/join', { token: p1.token, body: { invite_code: invite } });
  check('重複加入不會多一筆', again.data?.joined === false);

  // ── 看得到什麼 ──
  const pView = await api('GET', `/api/collections/campaigns/records/${camp}`, { token: p1.token });
  check('成員看得到團', pView.status === 200);
  check('成員看不到邀請碼欄位', pView.data && !('invite_code' in pView.data), JSON.stringify(pView.data));
  const oView = await api('GET', `/api/collections/campaigns/records/${camp}`, { token: outsider.token });
  check('路人看不到團', oView.status === 404, `status=${oView.status}`);
  const pInv = await api('GET', `/api/techou/campaigns/${camp}/invite`, { token: p1.token });
  check('玩家不能查邀請碼', pInv.status === 403, `status=${pInv.status}`);
  const gInv = await api('GET', `/api/techou/campaigns/${camp}/invite`, { token: gm.token });
  check('GM 能查邀請碼', gInv.data?.invite_code === invite);
  const mList = await api('GET', `/api/collections/members/records?filter=${encodeURIComponent(`campaign="${camp}"`)}`, { token: p2.token });
  check('成員看得到團員名單（3 人）', mList.data?.totalItems === 3, `total=${mList.data?.totalItems}`);
  const oList = await api('GET', '/api/collections/members/records', { token: outsider.token });
  check('路人看不到任何團員', oList.data?.totalItems === 0, `total=${oList.data?.totalItems}`);

  // ── 角色卡：建立 ──
  const c1 = await api('POST', '/api/collections/characters/records', { token: p1.token, body: { campaign: camp, char_id: 'char_p1', owner: p1.id, data: { hp: 40 } } });
  check('玩家建立自己的卡', c1.status === 200, `status=${c1.status} ${JSON.stringify(c1.data)}`);
  check('建卡時 rev 由伺服器設為 0、認領碼不外露', c1.data?.rev === 0 && !('claim_code' in (c1.data || {})), JSON.stringify(c1.data));
  const forged = await api('POST', '/api/collections/characters/records', { token: p1.token, body: { campaign: camp, char_id: 'char_forged', owner: p2.id } });
  check('玩家不能替別人建卡', forged.status >= 400, `status=${forged.status}`);
  const oCreate = await api('POST', '/api/collections/characters/records', { token: outsider.token, body: { campaign: camp, char_id: 'char_x', owner: outsider.id } });
  check('路人不能在團裡建卡', oCreate.status >= 400, `status=${oCreate.status}`);
  const charId = c1.data.id;

  // ── 實時訂閱：成員收得到，路人收不到 ──
  const sP2 = await sse(p2, 'characters/*');
  const sOut = await sse(outsider, 'characters/*');

  // ── 角色卡：修改 ──
  const p2Edit = await api('PATCH', `/api/collections/characters/records/${charId}`, { token: p2.token, body: { rev: 0, data: { hp: 1 } } });
  check('玩家二改不了玩家一的卡', p2Edit.status === 404 || p2Edit.status === 403, `status=${p2Edit.status}`);
  const noRev = await api('PATCH', `/api/collections/characters/records/${charId}`, { token: p1.token, body: { data: { hp: 35 } } });
  check('更新沒附 rev 被拒絕', noRev.status === 400, `status=${noRev.status}`);
  const ok1 = await api('PATCH', `/api/collections/characters/records/${charId}`, { token: p1.token, body: { rev: 0, data: { hp: 35 } } });
  check('玩家改自己的卡成功，rev 0 -> 1', ok1.status === 200 && ok1.data?.rev === 1, `status=${ok1.status} ${JSON.stringify(ok1.data)}`);
  const stale = await api('PATCH', `/api/collections/characters/records/${charId}`, { token: p1.token, body: { rev: 0, data: { hp: 30 } } });
  check('拿舊 rev 更新回 409（不會悄悄覆蓋）', stale.status === 409, `status=${stale.status}`);
  const steal = await api('PATCH', `/api/collections/characters/records/${charId}`, { token: p1.token, body: { rev: 1, owner: p2.id } });
  check('玩家不能把卡轉給別人', steal.status >= 400, `status=${steal.status}`);
  const move = await api('PATCH', `/api/collections/characters/records/${charId}`, { token: gm.token, body: { rev: 1, campaign: 'zzzzzzzzzzzzzzz' } });
  check('連 GM 也不能把卡搬到別的團', move.status >= 400, `status=${move.status}`);
  const gmEdit = await api('PATCH', `/api/collections/characters/records/${charId}`, { token: gm.token, body: { rev: 1, data: { hp: 20 } } });
  check('GM 能改玩家的卡', gmEdit.status === 200 && gmEdit.data?.rev === 2, `status=${gmEdit.status}`);

  await sleep(800);
  check('同團玩家即時收到卡片更新', sP2.events.some((e) => e.data?.record?.id === charId), `events=${sP2.events.length}`);
  check('路人收不到任何卡片更新', sOut.events.length === 0, `events=${sOut.events.length}`);
  sP2.close(); sOut.close();

  // ── 認領 ──
  const gmCard = await api('POST', '/api/collections/characters/records', { token: gm.token, body: { campaign: camp, char_id: 'char_free', data: {} } });
  check('GM 能建無主卡', gmCard.status === 200 && !gmCard.data?.owner, `status=${gmCard.status}`);
  const claim2 = await api('POST', `/api/techou/characters/${gmCard.data.id}/claim`, { token: p2.token });
  check('玩家二認領無主卡', claim2.status === 200 && claim2.data?.owner === p2.id, JSON.stringify(claim2.data));
  const claim1 = await api('POST', `/api/techou/characters/${gmCard.data.id}/claim`, { token: p1.token });
  check('已被認領的卡別人搶不走', claim1.status === 409, `status=${claim1.status}`);
  const oClaim = await api('POST', `/api/techou/characters/${gmCard.data.id}/claim`, { token: outsider.token });
  check('路人不能認領', oClaim.status === 403, `status=${oClaim.status}`);

  // ── 換裝置：認領碼 ──
  const code = await api('GET', `/api/techou/characters/${charId}/claim-code`, { token: p1.token });
  check('擁有者能查自己的認領碼', !!code.data?.claim_code);
  const p2Code = await api('GET', `/api/techou/characters/${charId}/claim-code`, { token: p2.token });
  check('別人查不到我的認領碼', p2Code.status === 403, `status=${p2Code.status}`);
  const p1b = await newDevice('玩家一的新手機');
  const early = await api('POST', '/api/techou/reclaim', { token: p1b.token, body: { campaign: camp, claim_code: code.data.claim_code } });
  check('新裝置沒加入團前不能取回', early.status === 403, `status=${early.status}`);
  await api('POST', '/api/techou/join', { token: p1b.token, body: { invite_code: invite } });
  const re = await api('POST', '/api/techou/reclaim', { token: p1b.token, body: { campaign: camp, claim_code: code.data.claim_code.toLowerCase() } });
  check('新裝置憑認領碼取回自己的卡', re.status === 200 && re.data?.char_id === 'char_p1', JSON.stringify(re.data));
  const reuse = await api('POST', '/api/techou/reclaim', { token: p2.token, body: { campaign: camp, claim_code: code.data.claim_code } });
  check('認領碼用過即失效', reuse.status === 404, `status=${reuse.status}`);
  const oldDev = await api('PATCH', `/api/collections/characters/records/${charId}`, { token: p1.token, body: { rev: re.data.rev, data: { hp: 99 } } });
  check('舊裝置失去修改權', oldDev.status === 404 || oldDev.status === 403, `status=${oldDev.status}`);

  // ── 團共用資料 ──
  const d1 = await api('POST', '/api/collections/campaign_docs/records', { token: gm.token, body: { campaign: camp, kind: 'activeCombat', data: { round: 1 } } });
  check('GM 能寫團共用資料', d1.status === 200, `status=${d1.status} ${JSON.stringify(d1.data)}`);
  const pDoc = await api('POST', '/api/collections/campaign_docs/records', { token: p1b.token, body: { campaign: camp, kind: 'npcLibrary', data: [] } });
  check('玩家不能建團共用資料', pDoc.status >= 400, `status=${pDoc.status}`);
  const pDocEdit = await api('PATCH', `/api/collections/campaign_docs/records/${d1.data.id}`, { token: p1b.token, body: { rev: 0, data: { round: 9 } } });
  check('玩家不能改團共用資料', pDocEdit.status === 404 || pDocEdit.status === 403, `status=${pDocEdit.status}`);
  const pDocRead = await api('GET', `/api/collections/campaign_docs/records/${d1.data.id}`, { token: p2.token });
  check('玩家看得到團共用資料', pDocRead.status === 200 && pDocRead.data?.data?.round === 1);
  const oDocs = await api('GET', '/api/collections/campaign_docs/records', { token: outsider.token });
  check('路人看不到團共用資料', oDocs.data?.totalItems === 0, `total=${oDocs.data?.totalItems}`);

  // ── 玩家改自己角色在戰鬥中的數值（/api/techou/combat/self） ──
  const combatData = {
    round: 1,
    combatants: [
      { instanceId: 'i1', sourceType: 'character', sourceId: 'char_p1', hp: { current: 30, max: 40 }, hasActed: false, row: 'front' },
      { instanceId: 'i2', sourceType: 'character', sourceId: 'char_free', hp: { current: 20, max: 20 } },
      { instanceId: 'n1', sourceType: 'npc', sourceId: 'npc_x', hp: { current: 50, max: 50 } },
    ],
  };
  const setCombat = await api('PATCH', `/api/collections/campaign_docs/records/${d1.data.id}`, { token: gm.token, body: { rev: 0, data: combatData } });
  check('GM 開戰（寫入參戰者）', setCombat.status === 200, `status=${setCombat.status}`);
  const selfOk = await api('POST', '/api/techou/combat/self', {
    token: p1b.token,
    body: { campaign: camp, combatant: { sourceId: 'char_p1', sourceType: 'character', instanceId: 'hack', hp: { current: 12, max: 40 }, hasActed: true, row: 'back' } },
  });
  check('玩家改自己角色在戰鬥中的數值成功', selfOk.status === 200, `status=${selfOk.status} ${JSON.stringify(selfOk.data)}`);
  const afterSelf = (await api('GET', `/api/collections/campaign_docs/records/${d1.data.id}`, { token: gm.token })).data;
  const me1 = afterSelf.data.combatants[0];
  check('數值換成玩家送的（HP 30 -> 12）', me1.hp.current === 12);
  check('回合與站位仍是 GM 的（未行動、前排、原 instanceId）', me1.hasActed === false && me1.row === 'front' && me1.instanceId === 'i1', JSON.stringify(me1));
  check('其他參戰者與回合數沒被動到', afterSelf.data.round === 1 && afterSelf.data.combatants[1].hp.current === 20 && afterSelf.data.combatants[2].hp.current === 50);
  check('戰鬥資料版本號 +1', afterSelf.rev === 2 && selfOk.data.rev === 2, `rev=${afterSelf.rev}`);
  const selfOther = await api('POST', '/api/techou/combat/self', { token: p1b.token, body: { campaign: camp, combatant: { sourceId: 'char_free', hp: { current: 1 } } } });
  check('玩家不能改別人角色在戰鬥中的數值', selfOther.status === 403, `status=${selfOther.status}`);
  const selfNpc = await api('POST', '/api/techou/combat/self', { token: p1b.token, body: { campaign: camp, combatant: { sourceId: 'npc_x', hp: { current: 1 } } } });
  check('玩家不能改 NPC', selfNpc.status === 403, `status=${selfNpc.status}`);
  const selfOut = await api('POST', '/api/techou/combat/self', { token: outsider.token, body: { campaign: camp, combatant: { sourceId: 'char_p1', hp: { current: 1 } } } });
  check('路人不能改戰鬥', selfOut.status === 403, `status=${selfOut.status}`);
  await api('POST', '/api/collections/characters/records', { token: p1b.token, body: { campaign: camp, char_id: 'char_p1_second', owner: p1b.id, data: {} } });
  const selfAbsent = await api('POST', '/api/techou/combat/self', { token: p1b.token, body: { campaign: camp, combatant: { sourceId: 'char_p1_second', hp: { current: 1 } } } });
  check('自己的角色不在戰鬥中就不能加進去（加入仍由 GM 做）', selfAbsent.status === 404, `status=${selfAbsent.status}`);
  const finalCombat = (await api('GET', `/api/collections/campaign_docs/records/${d1.data.id}`, { token: gm.token })).data;
  check('被拒的請求都沒有改到戰鬥資料', finalCombat.rev === 2 && finalCombat.data.combatants.length === 3);

  // ── 退團與踢人 ──
  const gmMember = mList.data.items.find((m) => m.role === 'gm');
  const kickGm = await api('DELETE', `/api/collections/members/records/${gmMember.id}`, { token: p2.token });
  check('玩家不能踢掉 GM', kickGm.status >= 400, `status=${kickGm.status}`);
  const p2Member = mList.data.items.find((m) => m.device === p2.id);
  const leave = await api('DELETE', `/api/collections/members/records/${p2Member.id}`, { token: p2.token });
  check('玩家能自己退團', leave.status === 204, `status=${leave.status}`);
  const afterLeave = await api('GET', `/api/collections/characters/records/${charId}`, { token: p2.token });
  check('退團後看不到團內角色卡', afterLeave.status === 404, `status=${afterLeave.status}`);

  check('限流有作用（測試途中至少吃過一次 429）', rateLimited > 0, `429 次數=${rateLimited}`);
  console.log(`\n通過 ${pass} / 失敗 ${fail}`);
  process.exit(fail === 0 ? 0 : 1);
};

main().catch((e) => { console.error('[錯誤]', e); process.exit(2); });
