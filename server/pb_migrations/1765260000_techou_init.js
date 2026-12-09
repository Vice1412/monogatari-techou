/// <reference path="../pb_data/types.d.ts" />
/**
 * 《物語手帳》聯機後端：初始資料結構與權限規則。
 *
 * 權限模型（2026-12-09 定案）：
 *   - GM（團的建立者）可改團內全部資料
 *   - 玩家只能改「自己認領的角色卡」
 *   - 只憑邀請碼加入；身份是每台裝置自動建立的隨機帳號（devices）
 *
 * 規則全部由伺服器強制。前端藏按鈕只是介面提示，不算安全措施（repo 公開，任何人都能直接打 API）。
 *
 * 寫入衝突：characters / campaign_docs 帶 rev 版本號，更新時必須送上「我手上的 rev」，
 * 與伺服器不符就回 409（見 pb_hooks/techou.pb.js），避免兩人同時改時後寫的悄悄蓋掉先寫的。
 *
 * 規則會互相引用（例如 @collection.members），所以先建好全部集合，最後才套用規則。
 */

// 「目前登入者是這個團的成員」——以記錄上的 campaign 欄位為準
const MEMBER =
  '@request.auth.id != "" && @collection.members.campaign ?= campaign && @collection.members.device ?= @request.auth.id';
// 「目前登入者是這個團的 GM」
const GM = '@request.auth.id != "" && campaign.gm = @request.auth.id';

const RULES = {
  devices: {
    listRule: null,
    viewRule: null,
    createRule: '', // 任何人都能建立裝置帳號（即「匿名登入」）
    updateRule: 'id = @request.auth.id',
    deleteRule: null,
  },
  campaigns: {
    // 團本身沒有 campaign 欄位，成員判斷改用 id
    listRule:
      '@request.auth.id != "" && @collection.members.campaign ?= id && @collection.members.device ?= @request.auth.id',
    viewRule:
      '@request.auth.id != "" && @collection.members.campaign ?= id && @collection.members.device ?= @request.auth.id',
    createRule: null, // 只能經 /api/techou/campaigns 建立（可要求 GM 金鑰）
    updateRule:
      '@request.auth.id != "" && gm = @request.auth.id && @request.body.gm:isset = false && @request.body.invite_code:isset = false',
    deleteRule: '@request.auth.id != "" && gm = @request.auth.id',
  },
  members: {
    listRule:
      '@request.auth.id != "" && @collection.members:me.campaign ?= campaign && @collection.members:me.device ?= @request.auth.id',
    viewRule:
      '@request.auth.id != "" && @collection.members:me.campaign ?= campaign && @collection.members:me.device ?= @request.auth.id',
    createRule: null, // 只能經 /api/techou/join 或建團時建立
    updateRule: null,
    // 自己退團（GM 不能退，只能刪團）；或 GM 把玩家踢出
    deleteRule: `role != "gm" && ((@request.auth.id != "" && device = @request.auth.id) || (${GM}))`,
  },
  characters: {
    listRule: MEMBER,
    viewRule: MEMBER,
    // 玩家建卡時 owner 必須是自己；GM 可建無主卡
    createRule: `${MEMBER} && (owner = @request.auth.id || campaign.gm = @request.auth.id)`,
    // GM 全權；玩家只能改自己的卡，且不能改 owner；任何人都不能把卡搬到別的團
    updateRule: `@request.body.campaign:isset = false && ((${GM}) || (owner = @request.auth.id && @request.body.owner:isset = false))`,
    deleteRule: `(${GM}) || (@request.auth.id != "" && owner = @request.auth.id)`,
  },
  campaign_docs: {
    listRule: MEMBER,
    viewRule: MEMBER,
    createRule: GM,
    updateRule: `@request.body.campaign:isset = false && @request.body.kind:isset = false && ${GM}`,
    deleteRule: GM,
  },
};

migrate((app) => {
  const base = (name, fields, indexes = []) => new Collection({ type: 'base', name, fields, indexes });
  const stamps = [
    { type: 'autodate', name: 'created', onCreate: true },
    { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
  ];

  // ── devices：每台裝置一個隨機帳號（PocketBase 沒有內建匿名登入） ──
  const devices = new Collection({
    type: 'auth',
    name: 'devices',
    fields: [{ type: 'text', name: 'name', max: 60 }, ...stamps],
  });
  app.save(devices);

  // ── campaigns：團 ──
  const campaigns = base('campaigns', [
    { type: 'text', name: 'name', required: true, max: 80 },
    { type: 'relation', name: 'gm', required: true, collectionId: devices.id, maxSelect: 1, cascadeDelete: false },
    { type: 'text', name: 'invite_code', hidden: true, max: 32 },
    ...stamps,
  ], ['CREATE UNIQUE INDEX idx_campaigns_invite ON campaigns (invite_code)']);
  app.save(campaigns);

  // ── members：誰在哪個團、什麼身份 ──
  const members = base('members', [
    { type: 'relation', name: 'campaign', required: true, collectionId: campaigns.id, maxSelect: 1, cascadeDelete: true },
    { type: 'relation', name: 'device', required: true, collectionId: devices.id, maxSelect: 1, cascadeDelete: true },
    { type: 'select', name: 'role', required: true, values: ['gm', 'player'], maxSelect: 1 },
    { type: 'text', name: 'display_name', max: 60 },
    ...stamps,
  ], ['CREATE UNIQUE INDEX idx_members_campaign_device ON members (campaign, device)']);
  app.save(members);

  // ── characters：角色卡，一張一筆 ──
  const characters = base('characters', [
    { type: 'relation', name: 'campaign', required: true, collectionId: campaigns.id, maxSelect: 1, cascadeDelete: true },
    { type: 'text', name: 'char_id', required: true, max: 80 }, // 前端原有的 char_xxx id
    { type: 'relation', name: 'owner', required: false, collectionId: devices.id, maxSelect: 1, cascadeDelete: false },
    { type: 'json', name: 'data', maxSize: 2000000 },
    { type: 'number', name: 'rev', onlyInt: true },
    { type: 'text', name: 'claim_code', hidden: true, max: 16 },
    ...stamps,
  ], ['CREATE UNIQUE INDEX idx_characters_campaign_char ON characters (campaign, char_id)']);
  app.save(characters);

  // ── campaign_docs：團共用資料（NPC 庫、進行中戰鬥、命刻、遭遇組），僅 GM 可寫 ──
  const docs = base('campaign_docs', [
    { type: 'relation', name: 'campaign', required: true, collectionId: campaigns.id, maxSelect: 1, cascadeDelete: true },
    {
      type: 'select',
      name: 'kind',
      required: true,
      values: ['npcLibrary', 'activeCombat', 'fateClocks', 'encounterGroups'],
      maxSelect: 1,
    },
    { type: 'json', name: 'data', maxSize: 5000000 },
    { type: 'number', name: 'rev', onlyInt: true },
    ...stamps,
  ], ['CREATE UNIQUE INDEX idx_docs_campaign_kind ON campaign_docs (campaign, kind)']);
  app.save(docs);

  // ── 全部集合都在了，才套用互相引用的規則 ──
  for (const [name, rules] of Object.entries(RULES)) {
    const c = app.findCollectionByNameOrId(name);
    for (const [k, v] of Object.entries(rules)) c[k] = v;
    app.save(c);
  }

  // ── 伺服器設定：限流、Cloudflare 後的真實 IP ──
  const settings = app.settings();
  settings.meta.appName = 'monogatari-techou';
  settings.rateLimits.enabled = true;
  settings.trustedProxy.headers = ['CF-Connecting-IP'];
  // 每日 04:00（UTC）內建完整備份，保留 14 份，存於 pb_data/backups
  settings.backups.cron = '0 4 * * *';
  settings.backups.cronMaxKeep = 14;
  app.save(settings);
}, (app) => {
  for (const name of ['campaign_docs', 'characters', 'members', 'campaigns', 'devices']) {
    try {
      app.delete(app.findCollectionByNameOrId(name));
    } catch (e) {
      // 不存在就略過
    }
  }
});
