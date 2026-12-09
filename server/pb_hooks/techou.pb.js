/// <reference path="../pb_data/types.d.ts" />
/**
 * 《物語手帳》聯機後端：自訂路由與寫入鉤子。
 *
 * 注意：PocketBase 的每個 handler 在獨立的 JS 執行環境裡跑，讀不到本檔頂層變數，
 * 所以共用工具放在 utils.js 並在 handler 內 require。
 */

// ── 建團：登入者成為 GM。若伺服器設了 TECHOU_GM_KEY，須附上正確金鑰 ──
routerAdd('POST', '/api/techou/campaigns', (e) => {
  const u = require(`${__hooks}/utils.js`);
  const body = e.requestInfo().body || {};
  const requiredKey = $os.getenv('TECHOU_GM_KEY');
  if (requiredKey && body.gm_key !== requiredKey) {
    throw new ForbiddenError('GM 金鑰不正確');
  }
  const name = String(body.name || '').trim();
  if (!name) throw new BadRequestError('團名不可空白');

  let result = null;
  e.app.runInTransaction((tx) => {
    const camp = new Record(tx.findCollectionByNameOrId('campaigns'));
    camp.set('name', name.slice(0, 80));
    camp.set('gm', e.auth.id);
    camp.set('invite_code', u.newCode(10));
    tx.save(camp);

    const m = new Record(tx.findCollectionByNameOrId('members'));
    m.set('campaign', camp.id);
    m.set('device', e.auth.id);
    m.set('role', 'gm');
    m.set('display_name', String(body.display_name || 'GM').slice(0, 60));
    tx.save(m);

    result = { campaign: camp.id, invite_code: camp.getString('invite_code') };
  });
  return e.json(200, result);
}, $apis.requireAuth('devices'));

// ── 憑邀請碼加入（已是成員則直接回傳） ──
routerAdd('POST', '/api/techou/join', (e) => {
  const body = e.requestInfo().body || {};
  const code = String(body.invite_code || '').trim().toUpperCase();
  if (!code) throw new BadRequestError('缺少邀請碼');

  let camp;
  try {
    camp = e.app.findFirstRecordByFilter('campaigns', 'invite_code = {:c}', { c: code });
  } catch (err) {
    throw new NotFoundError('邀請碼無效');
  }

  try {
    const existing = e.app.findFirstRecordByFilter(
      'members',
      'campaign = {:c} && device = {:d}',
      { c: camp.id, d: e.auth.id },
    );
    return e.json(200, { campaign: camp.id, role: existing.getString('role'), joined: false });
  } catch (err) {
    // 尚未加入，繼續
  }

  const m = new Record(e.app.findCollectionByNameOrId('members'));
  m.set('campaign', camp.id);
  m.set('device', e.auth.id);
  m.set('role', 'player');
  m.set('display_name', String(body.display_name || '').slice(0, 60));
  e.app.save(m);
  return e.json(200, { campaign: camp.id, role: 'player', joined: true });
}, $apis.requireAuth('devices'));

// ── GM 查看 / 重新產生邀請碼 ──
routerAdd('GET', '/api/techou/campaigns/{id}/invite', (e) => {
  const camp = e.app.findRecordById('campaigns', e.request.pathValue('id'));
  if (camp.getString('gm') !== e.auth.id) throw new ForbiddenError('只有 GM 能查看邀請碼');
  return e.json(200, { invite_code: camp.getString('invite_code') });
}, $apis.requireAuth('devices'));

routerAdd('POST', '/api/techou/campaigns/{id}/invite/rotate', (e) => {
  const u = require(`${__hooks}/utils.js`);
  const camp = e.app.findRecordById('campaigns', e.request.pathValue('id'));
  if (camp.getString('gm') !== e.auth.id) throw new ForbiddenError('只有 GM 能重設邀請碼');
  camp.set('invite_code', u.newCode(10));
  e.app.save(camp);
  return e.json(200, { invite_code: camp.getString('invite_code') });
}, $apis.requireAuth('devices'));

// ── 認領無主角色卡 ──
routerAdd('POST', '/api/techou/characters/{id}/claim', (e) => {
  const u = require(`${__hooks}/utils.js`);
  const ch = e.app.findRecordById('characters', e.request.pathValue('id'));
  if (!u.isMember(e.app, ch.getString('campaign'), e.auth.id)) throw new ForbiddenError('不是這個團的成員');
  const owner = ch.getString('owner');
  if (owner && owner !== e.auth.id) throw new ApiError(409, '這張卡已被其他人認領', {});
  ch.set('owner', e.auth.id);
  ch.set('rev', ch.getInt('rev') + 1);
  e.app.save(ch);
  return e.json(200, { id: ch.id, owner: e.auth.id, rev: ch.getInt('rev') });
}, $apis.requireAuth('devices'));

// ── 擁有者或 GM 查看認領碼（換裝置時用） ──
routerAdd('GET', '/api/techou/characters/{id}/claim-code', (e) => {
  const ch = e.app.findRecordById('characters', e.request.pathValue('id'));
  const camp = e.app.findRecordById('campaigns', ch.getString('campaign'));
  if (ch.getString('owner') !== e.auth.id && camp.getString('gm') !== e.auth.id) {
    throw new ForbiddenError('只有擁有者或 GM 能查看認領碼');
  }
  return e.json(200, { claim_code: ch.getString('claim_code') });
}, $apis.requireAuth('devices'));

// ── 新裝置憑認領碼取回角色卡（須先加入該團） ──
routerAdd('POST', '/api/techou/reclaim', (e) => {
  const u = require(`${__hooks}/utils.js`);
  const body = e.requestInfo().body || {};
  const campaignId = String(body.campaign || '');
  const code = String(body.claim_code || '').trim().toUpperCase();
  if (!campaignId || !code) throw new BadRequestError('缺少團或認領碼');
  if (!u.isMember(e.app, campaignId, e.auth.id)) throw new ForbiddenError('請先用邀請碼加入這個團');

  let ch;
  try {
    ch = e.app.findFirstRecordByFilter('characters', 'campaign = {:c} && claim_code = {:k}', { c: campaignId, k: code });
  } catch (err) {
    throw new NotFoundError('認領碼無效');
  }
  ch.set('owner', e.auth.id);
  ch.set('claim_code', u.newCode(8)); // 用過即換，舊碼外流也無法再搶走
  ch.set('rev', ch.getInt('rev') + 1);
  e.app.save(ch);
  return e.json(200, { id: ch.id, char_id: ch.getString('char_id'), rev: ch.getInt('rev') });
}, $apis.requireAuth('devices'));

// ── 玩家更新「自己的角色」在戰鬥中的數值（2026-12-09，GM 裁定：玩家可改自己角色的數值） ──
// 只換那一位參戰者；回合與站位等 GM 掌控的欄位一律沿用伺服器上的值（清單見 utils.js）。
// 在伺服器上合併：GM 同時在改別的參戰者也不會被蓋掉，所以不需要 rev。
routerAdd('POST', '/api/techou/combat/self', (e) => {
  const u = require(`${__hooks}/utils.js`);
  const body = e.requestInfo().body || {};
  const campaignId = String(body.campaign || '');
  const incoming = body.combatant;
  if (!campaignId || !incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    throw new BadRequestError('缺少團或參戰者資料');
  }
  const charId = String(incoming.sourceId || '');
  if (!charId) throw new BadRequestError('參戰者缺少角色 id');
  if (!u.isMember(e.app, campaignId, e.auth.id)) throw new ForbiddenError('不是這個團的成員');

  let ch;
  try {
    ch = e.app.findFirstRecordByFilter('characters', 'campaign = {:c} && char_id = {:k}', { c: campaignId, k: charId });
  } catch (err) {
    throw new ForbiddenError('團裡沒有這張角色卡');
  }
  const camp = e.app.findRecordById('campaigns', campaignId);
  if (ch.getString('owner') !== e.auth.id && camp.getString('gm') !== e.auth.id) {
    throw new ForbiddenError('只能改自己的角色');
  }

  let result = null;
  e.app.runInTransaction((tx) => {
    let doc;
    try {
      doc = tx.findFirstRecordByFilter('campaign_docs', 'campaign = {:c} && kind = "activeCombat"', { c: campaignId });
    } catch (err) {
      throw new NotFoundError('目前沒有進行中的戰鬥');
    }
    const data = JSON.parse(doc.getString('data') || '{}');
    const list = Array.isArray(data.combatants) ? data.combatants : [];
    const idx = list.findIndex((c) => c && c.sourceType === 'character' && c.sourceId === charId);
    if (idx < 0) throw new NotFoundError('這個角色不在戰鬥輪次裡');
    list[idx] = u.mergeOwnCombatant(list[idx], incoming);
    data.combatants = list;
    doc.set('data', data);
    doc.set('rev', doc.getInt('rev') + 1);
    tx.save(doc);
    result = { rev: doc.getInt('rev') };
  });
  return e.json(200, result);
}, $apis.requireAuth('devices'));

// ── 建立時：rev 歸零；角色卡產生認領碼 ──
onRecordCreateRequest((e) => {
  const u = require(`${__hooks}/utils.js`);
  e.record.set('rev', 0);
  if (e.collection.name === 'characters') e.record.set('claim_code', u.newCode(8));
  e.next();
}, 'characters', 'campaign_docs');

// ── 更新時：檢查 rev，不符回 409；通過則 +1 ──
onRecordUpdateRequest((e) => {
  const body = e.requestInfo().body || {};
  const current = e.record.original().getInt('rev');
  if (body.rev === undefined || body.rev === null) {
    throw new BadRequestError('更新必須附上 rev（你手上的版本號）');
  }
  if (Number(body.rev) !== current) {
    throw new ApiError(409, '資料已被其他人更新，請重新載入後再改', { rev: current });
  }
  e.record.set('rev', current + 1);
  e.next();
}, 'characters', 'campaign_docs');
