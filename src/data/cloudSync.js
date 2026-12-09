/**
 * 雲端同步引擎（2026-12-09，聯機後端）。
 *
 * 做什麼：把本機的五份資料（角色名冊、NPC 庫、進行中戰鬥、命刻、遭遇組）與伺服器上的「團」保持一致。
 *   - 角色名冊拆成「一張卡一筆」上傳，玩家改自己的卡只會送那一張
 *   - 其餘四份整份一筆（只有 GM 能寫）
 *
 * 怎麼知道本機改了什麼：記住「最後確認過的雲端版本」（shadow），每筆只存 id／版本號／內容指紋。
 *   本機內容的指紋 ≠ shadow 的指紋 ＝ 本機改過、該上傳。離線時改的東西，重連後也這樣比出來補傳。
 *   刻意不存整份內容：角色卡可能帶頭像圖，再存一份副本很容易撐爆瀏覽器的儲存上限。
 *
 * 權限被拒怎麼辦：玩家改了別人的卡、或改了只有 GM 能改的戰鬥資料——本機先擋（不浪費一次請求），
 *   伺服器也會擋；兩種情況都向伺服器取回正確版本蓋回本機，並發出 rejected 事件讓畫面提示。
 * 同時修改：伺服器的版本號跟我手上的不同（409）＝別人剛改過。以伺服器為準蓋回本機，發出 conflict 事件。
 *
 * 本模組不碰網路細節：transport（見 cloudTransport.js）由外部注入，測試用假的伺服器。
 */

import { STORAGE_KEYS } from './keys.js';
import { planCombatEdit } from './combatSelfEdit.js';
import { stableStringify, fingerprint } from './fingerprint.js';

export const ROSTER_KEY = STORAGE_KEYS.characterRoster;

/** 團共用資料：伺服器 kind ➔ 本機鍵 */
export const SYNC_DOCS = Object.freeze({
  npcLibrary: STORAGE_KEYS.npcLibrary,
  activeCombat: STORAGE_KEYS.activeCombat,
  fateClocks: STORAGE_KEYS.fateClocks,
  encounterGroups: STORAGE_KEYS.encounterGroups,
});

const DOC_KIND_BY_KEY = Object.freeze(
  Object.fromEntries(Object.entries(SYNC_DOCS).map(([kind, key]) => [key, kind])),
);

/** 會被同步的本機鍵（個人偏好如配色、音效、NPC 草稿不在其中）。 */
export const SYNCED_KEYS = Object.freeze([ROSTER_KEY, ...Object.values(SYNC_DOCS)]);

export const isSyncedKey = (key) => SYNCED_KEYS.includes(key);

// 內容指紋見 fingerprint.js（另成模組，避免與 combatSelfEdit.js 互相引用）
export { stableStringify, fingerprint };

export const emptyShadow = () => ({ characters: {}, docs: {} });

const statusOf = (err) => (err && typeof err.status === 'number' ? err.status : 0);

/**
 * @param {object} deps
 * @param {object} deps.transport  見 cloudTransport.js 的介面
 * @param {object} deps.store      { readJSON, applyRemoteJSON }
 * @param {object} deps.session    { campaignId, deviceId, role: 'gm'|'player' }
 * @param {() => object} deps.loadShadow
 * @param {(shadow:object) => void} deps.saveShadow
 * @param {number} [deps.debounceMs=600]
 * @param {number} [deps.retryMs=5000]
 */
export function createCloudSync({ transport, store, session, loadShadow, saveShadow, debounceMs = 600, retryMs = 5000 }) {
  let shadow = emptyShadow();
  let running = false;
  let flushing = null;
  let dirty = false;
  let timer = null;
  let unsubscribe = null;
  let status = 'idle';
  let startMode = 'resume';
  // 伺服器不收的內容（例如超過大小上限）：保留本機、暫停同步這一筆，直到內容再變。
  // 刻意不退回也不刪除——那會讓玩家的卡直接消失。key ➔ 被拒時的內容指紋
  const blocked = new Map();
  const listeners = new Map();

  const emit = (event, payload) => {
    Array.from(listeners.get(event) || []).forEach((fn) => {
      try { fn(payload); } catch (e) { console.error(`cloudSync 事件處理失敗（${event}）:`, e); }
    });
  };
  const setStatus = (s) => { if (s !== status) { status = s; emit('status', s); } };
  const persist = () => saveShadow(shadow);
  const isGm = () => session.role === 'gm';

  const readRoster = () => {
    const r = store.readJSON(ROSTER_KEY, []);
    return Array.isArray(r) ? r.filter((c) => c && typeof c === 'object' && c.id) : [];
  };

  // ── 遠端 ➔ 本機 ────────────────────────────────────────────

  /** 套用一筆伺服器上的角色卡。force：版本號沒變也照樣蓋回本機（用於退回被拒的修改）。 */
  const applyCharacter = (rec, { force = false } = {}) => {
    const cid = rec.char_id;
    const prev = shadow.characters[cid];
    if (!force && prev && rec.rev <= prev.rev) return;
    const h = fingerprint(rec.data);
    shadow.characters[cid] = { id: rec.id, rev: rec.rev, owner: rec.owner || '', h };

    const roster = readRoster();
    const idx = roster.findIndex((c) => c.id === cid);
    const local = idx >= 0 ? roster[idx] : null;
    if (local && fingerprint(local) === h) return;
    const hadPendingLocal = Boolean(local && prev && fingerprint(local) !== prev.h);
    const next = roster.slice();
    if (idx >= 0) next[idx] = rec.data; else next.push(rec.data);
    store.applyRemoteJSON(ROSTER_KEY, next);
    if (hadPendingLocal && !force) emit('conflict', { key: ROSTER_KEY, charId: cid });
  };

  const removeCharacter = (cid) => {
    delete shadow.characters[cid];
    const roster = readRoster();
    if (roster.some((c) => c.id === cid)) store.applyRemoteJSON(ROSTER_KEY, roster.filter((c) => c.id !== cid));
  };

  const applyDoc = (rec, { force = false } = {}) => {
    const key = SYNC_DOCS[rec.kind];
    if (!key) return;
    const prev = shadow.docs[rec.kind];
    if (!force && prev && rec.rev <= prev.rev) return;
    const h = fingerprint(rec.data);
    shadow.docs[rec.kind] = { id: rec.id, rev: rec.rev, h };
    const local = store.readJSON(key, null);
    if (local !== null && fingerprint(local) === h) return;
    const hadPendingLocal = Boolean(local !== null && prev && fingerprint(local) !== prev.h);
    store.applyRemoteJSON(key, rec.data);
    if (hadPendingLocal && !force) emit('conflict', { key });
  };

  const handleEvent = ({ collection, action, record }) => {
    if (!record || record.campaign !== session.campaignId) return;
    if (collection === 'characters') {
      if (action === 'delete') removeCharacter(record.char_id);
      else applyCharacter(record);
    } else if (collection === 'campaign_docs') {
      if (action === 'delete') {
        delete shadow.docs[record.kind];
        if (SYNC_DOCS[record.kind]) store.applyRemoteJSON(SYNC_DOCS[record.kind], null);
      } else applyDoc(record);
    }
    persist();
  };

  /** 拉取整團資料並與本機對齊（啟動與斷線重連時）。 */
  const pullAll = async ({ replaceLocal = false } = {}) => {
    const [chars, docs] = await Promise.all([
      transport.listCharacters(session.campaignId),
      transport.listDocs(session.campaignId),
    ]);
    if (replaceLocal) {
      shadow = emptyShadow();
      store.applyRemoteJSON(ROSTER_KEY, chars.map((r) => r.data));
      chars.forEach((r) => { shadow.characters[r.char_id] = { id: r.id, rev: r.rev, owner: r.owner || '', h: fingerprint(r.data) }; });
      Object.entries(SYNC_DOCS).forEach(([kind, key]) => {
        const rec = docs.find((d) => d.kind === kind);
        store.applyRemoteJSON(key, rec ? rec.data : null);
        if (rec) shadow.docs[kind] = { id: rec.id, rev: rec.rev, h: fingerprint(rec.data) };
      });
    } else {
      const seen = new Set(chars.map((r) => r.char_id));
      Object.keys(shadow.characters).forEach((cid) => { if (!seen.has(cid)) removeCharacter(cid); });
      chars.forEach((r) => applyCharacter(r));
      const seenDocs = new Set(docs.map((d) => d.kind));
      Object.keys(shadow.docs).forEach((kind) => {
        if (!seenDocs.has(kind)) { delete shadow.docs[kind]; store.applyRemoteJSON(SYNC_DOCS[kind], null); }
      });
      docs.forEach((d) => applyDoc(d));
    }
    persist();
  };

  // ── 本機 ➔ 遠端 ────────────────────────────────────────────

  /** 比對本機與 shadow，列出要送的修改。 */
  const blockKey = (op) => (op.kind ? `doc:${op.kind}` : `char:${op.cid}`);
  const isBlocked = (op) => blocked.get(blockKey(op)) === fingerprint(op.data);

  const computeOps = () => {
    const ops = [];
    const roster = readRoster();
    const localIds = new Set();
    roster.forEach((c) => {
      localIds.add(c.id);
      const s = shadow.characters[c.id];
      if (!s) ops.push({ type: 'createChar', cid: c.id, data: c });
      else if (fingerprint(c) !== s.h) ops.push({ type: 'updateChar', cid: c.id, data: c });
    });
    Object.keys(shadow.characters).forEach((cid) => { if (!localIds.has(cid)) ops.push({ type: 'deleteChar', cid }); });
    Object.entries(SYNC_DOCS).forEach(([kind, key]) => {
      const local = store.readJSON(key, null);
      if (local === null) return; // 本機清掉（例如錯誤畫面重置戰鬥）不代表要刪雲端那份
      const s = shadow.docs[kind];
      if (!s || fingerprint(local) !== s.h) ops.push({ type: 'putDoc', kind, data: local });
    });
    return ops.filter((op) => op.type === 'deleteChar' || !isBlocked(op));
  };

  /** 我有沒有權限做這件事（伺服器也會檢查；這裡先擋是為了即時退回、不浪費請求）。 */
  const allowed = (op) => {
    if (isGm()) return true;
    if (op.type === 'putDoc') return false;
    if (op.type === 'createChar') return true;
    const s = shadow.characters[op.cid];
    return Boolean(s && s.owner === session.deviceId);
  };

  /** 把本機退回伺服器上的正確版本。 */
  const revert = async (op) => {
    if (op.type === 'putDoc') {
      const s = shadow.docs[op.kind];
      if (s) applyDoc(await transport.getDoc(s.id), { force: true });
      else store.applyRemoteJSON(SYNC_DOCS[op.kind], null);
    } else if (op.type === 'createChar') {
      removeCharacter(op.cid);
    } else {
      const s = shadow.characters[op.cid];
      if (s) applyCharacter(await transport.getCharacter(s.id), { force: true });
    }
    persist();
  };

  const runOp = async (op) => {
    if (op.type === 'createChar') {
      const rec = await transport.createCharacter({
        campaign: session.campaignId,
        char_id: op.cid,
        owner: isGm() ? '' : session.deviceId,
        data: op.data,
      });
      shadow.characters[op.cid] = { id: rec.id, rev: rec.rev, owner: rec.owner || '', h: fingerprint(op.data) };
    } else if (op.type === 'updateChar') {
      const s = shadow.characters[op.cid];
      const rec = await transport.updateCharacter(s.id, { data: op.data, rev: s.rev });
      shadow.characters[op.cid] = { ...s, rev: rec.rev, h: fingerprint(op.data) };
    } else if (op.type === 'deleteChar') {
      await transport.deleteCharacter(shadow.characters[op.cid].id);
      delete shadow.characters[op.cid];
    } else if (op.type === 'putDoc') {
      const s = shadow.docs[op.kind];
      const rec = s
        ? await transport.updateDoc(s.id, { data: op.data, rev: s.rev })
        : await transport.createDoc({ campaign: session.campaignId, kind: op.kind, data: op.data });
      shadow.docs[op.kind] = { id: rec.id, rev: rec.rev, h: fingerprint(op.data) };
    }
    persist();
  };

  /**
   * 玩家改了戰鬥資料：只把「自己角色的數值」送到 /combat/self（伺服器合併），
   * 再拉回伺服器版本蓋掉本機——其餘改動（別人的角色、回合數、GM 欄位）因此自然退回。
   */
  const playerCombatEdit = async (op) => {
    const s = shadow.docs.activeCombat;
    const server = await transport.getDoc(s.id);
    const plan = planCombatEdit({
      serverData: server.data,
      localData: op.data,
      isMine: (cid) => shadow.characters[cid]?.owner === session.deviceId,
    });
    let refused = false;
    for (const patch of plan.patches) {
      try {
        await transport.patchOwnCombatant(session.campaignId, patch);
      } catch (err) {
        const st = statusOf(err);
        if (st === 403 || st === 404 || st === 400) refused = true; else throw err;
      }
    }
    applyDoc(plan.patches.length ? await transport.getDoc(s.id) : server, { force: true });
    persist();
    if (plan.hasDisallowed || refused) emit('rejected', { key: SYNC_DOCS.activeCombat, partial: plan.patches.length > 0 && !refused });
  };

  const eventPayload = (op) => (op.kind ? { key: SYNC_DOCS[op.kind] } : { key: ROSTER_KEY, charId: op.cid });

  const flushOnce = async () => {
    dirty = false;
    const ops = computeOps();
    if (ops.length === 0) { setStatus('synced'); return; }
    setStatus('syncing');
    for (const op of ops) {
      if (!running) return;
      if (!isGm() && op.type === 'putDoc' && op.kind === 'activeCombat' && shadow.docs.activeCombat) {
        await playerCombatEdit(op);
        continue;
      }
      if (!allowed(op)) {
        emit('rejected', eventPayload(op));
        await revert(op);
        continue;
      }
      try {
        await runOp(op);
        blocked.delete(blockKey(op));
      } catch (err) {
        const st = statusOf(err);
        if (st === 409) {
          // 別人先改了：以伺服器為準
          if (op.kind) applyDoc(await transport.getDoc(shadow.docs[op.kind].id), { force: true });
          else applyCharacter(await transport.getCharacter(shadow.characters[op.cid].id), { force: true });
          persist();
          emit('conflict', eventPayload(op));
        } else if (st === 400 && op.type === 'createChar') {
          // 最常見是同一張卡已在伺服器上（例如上傳到一半斷線、重試時又建一次）：取回那一張
          const existing = await transport.findCharacter(session.campaignId, op.cid);
          if (existing) {
            applyCharacter(existing, { force: true });
            persist();
          } else {
            blocked.set(blockKey(op), fingerprint(op.data));
            emit('rejected', { ...eventPayload(op), status: st, message: err.message });
          }
        } else if (st === 400 || ((st === 403 || st === 404) && (op.type === 'createChar' || (op.type === 'putDoc' && !shadow.docs[op.kind])))) {
          // 內容不被接受、或新建被拒：保留本機，暫停同步這一筆
          blocked.set(blockKey(op), fingerprint(op.data));
          emit('rejected', { ...eventPayload(op), status: st, message: err.message });
        } else if (st === 403 || st === 404) {
          // 沒有權限改既有資料：退回伺服器版本
          emit('rejected', { ...eventPayload(op), status: st, message: err.message });
          await revert(op);
        } else {
          throw err; // 網路斷線等：保留本機修改，稍後重試
        }
      }
    }
    setStatus('synced');
  };

  const flush = async () => {
    if (!running) return;
    if (flushing) { dirty = true; return flushing; }
    flushing = (async () => {
      try {
        do { await flushOnce(); } while (dirty && running);
      } catch (err) {
        setStatus('offline');
        emit('error', err);
        if (running) timer = setTimeout(() => { timer = null; flush(); }, retryMs);
      } finally {
        flushing = null;
      }
    })();
    return flushing;
  };

  const schedule = () => {
    if (!running) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; flush(); }, debounceMs);
  };

  /**
   * 連線並完成第一次對齊。失敗時**用同一個模式**重試：
   * 若「剛加入」第一次拉取就失敗卻改用 resume 重試，本機原有的個人角色會被當成「新卡」上傳進團裡。
   */
  const attemptStart = async () => {
    setStatus('syncing');
    try {
      if (startMode !== 'create') await pullAll({ replaceLocal: startMode === 'join' });
      if (!unsubscribe) {
        unsubscribe = await transport.subscribe(session.campaignId, handleEvent, () => {
          // 斷線重連：期間錯過的推送靠整團重拉補回
          pullAll().then(() => flush()).catch((err) => { setStatus('offline'); emit('error', err); });
        });
      }
    } catch (err) {
      setStatus('offline');
      emit('error', err);
      if (running) timer = setTimeout(() => { timer = null; if (running) attemptStart(); }, retryMs);
      return false;
    }
    const finished = startMode;
    startMode = 'resume';
    emit('ready', finished);
    await flush();
    return true;
  };

  return {
    /**
     * @param {'resume'|'join'|'create'} mode
     *   resume：沿用上次的 shadow，離線期間的修改補傳
     *   join  ：剛加入的團，本機內容整份換成團的內容（原本的個人資料由呼叫端先收進 stash）
     *   create：剛建的團（GM），本機內容整份上傳成團的初始資料
     * 第一次對齊成功時發出 ready 事件（帶模式）；呼叫端據此把持久化的「待完成模式」清掉。
     */
    async start(mode = 'resume') {
      running = true;
      startMode = mode;
      // shadow 只在這裡設定一次：create 模式上傳到一半重試時，已上傳的不能被當成「還沒傳」
      shadow = mode === 'resume' ? { ...emptyShadow(), ...(loadShadow() || {}) } : emptyShadow();
      return attemptStart();
    },
    stop() {
      running = false;
      if (timer) { clearTimeout(timer); timer = null; }
      if (unsubscribe) { try { unsubscribe(); } catch (e) { /* 已關閉 */ } unsubscribe = null; }
      setStatus('idle');
    },
    /** 交給 store.setWriteInterceptor。 */
    onLocalWrite(key) {
      if (running && isSyncedKey(key)) schedule();
    },
    flush,
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(fn);
      return () => listeners.get(event)?.delete(fn);
    },
    getStatus: () => status,
    /** 測試用 */
    _shadow: () => shadow,
  };
}
