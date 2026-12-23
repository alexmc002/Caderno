/* Gravação do Caderno de Despesas.
   1) Cada alteração fica logo guardada neste dispositivo (cópia local).
   2) Depois é enviada cifrada para a tua conta (nuvem.js trata da cifra), por partes:
      um documento "meta" (definições, contas, categorias…) e um documento por mês com os movimentos.
   As alterações por enviar ficam numa fila que sobrevive a fechar a app; nada é apagado antes de chegar à nuvem. */
(function (root) {
  'use strict';
  const C = root.Core;
  const LS = 'caderno.v1.';
  const lsGet = k => { try { return root.localStorage.getItem(LS + k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { root.localStorage.setItem(LS + k, v); return true; } catch (e) { return false; } };
  const lsDel = k => { try { root.localStorage.removeItem(LS + k); } catch (e) { /* sem armazenamento local */ } };
  const keys = o => Object.keys(o || {});

  let state = null;            // estado visível = nuvem (base) + alterações por enviar (pending)
  let deleted = new Set();     // ids de movimentos apagados (para nunca os relançar)
  let base = {};               // último retrato dos documentos da nuvem (ou estado inicial, se baseIsSeed)
  let baseIsSeed = false;
  let pending = {};            // docId -> { coleção: { id: valor|null }, settings? }
  let known = {};              // docId -> true se já existe na nuvem
  let cacheKey = null;         // 'u:<id>' ou 'local'
  let col = null, unsub = null, dbRef = null, userId = null;
  let definitive = false, ready = false, connecting = true, loadSlow = false;
  let flushing = false, flushTimer = null, failCount = 0, hardError = null, cacheOk = true;
  let status = { mode: 'a-ligar', sync: 'a-ligar', pending: 0, error: null, cacheOk: true };
  const handlers = { change: [], status: [], ready: [] };
  const emit = (ev, a) => handlers[ev].slice().forEach(f => { try { f(a); } catch (e) { console.error(e); } });

  // ---------------------------------------------------------------- documentos
  // O que as versões antigas da app não sabem ler fica noutra gaveta: essas versões não a veem nem lhe mexem.
  const drawersOf = c => (C.DRAWERS[c] ? [c, C.DRAWERS[c].name] : [c]);
  const drawer = (c, e) => (C.DRAWERS[c] && C.DRAWERS[c].holds(e) ? C.DRAWERS[c].name : c);
  function applyPatch(body, patch) {
    const b = Object.assign({}, body || {});
    for (const k of keys(patch)) {
      if (k === 'settings') b.settings = patch.settings;
      else b[k] = Object.assign({}, b[k] || {}, patch[k]);
    }
    return b;
  }
  function mergedDocs() {
    const d = Object.assign({}, base);
    for (const id of keys(pending)) d[id] = applyPatch(d[id], pending[id]);
    return d;
  }
  function buildFromDocs(docs) {
    const meta = docs.meta || {};
    const raw = { settings: meta.settings };
    for (const c of C.META_COLLS) raw[c] = drawersOf(c).flatMap(d => Object.values(meta[d] || {}));
    const live = {}, nulls = new Set();
    for (const id of keys(docs)) {
      if (id.slice(0, 2) !== 'm-') continue;
      const items = (docs[id] && docs[id].items) || {};
      for (const k of keys(items)) {
        const v = items[k];
        if (v && typeof v === 'object') { const cur = live[k]; if (!cur || (v.updatedAt || 0) >= (cur.updatedAt || 0)) live[k] = v; } else nulls.add(k);
      }
    }
    for (const k of keys(live)) nulls.delete(k);
    raw.movements = live;
    return { st: C.normalizeState(raw), del: nulls };
  }
  function rebuild() { const r = buildFromDocs(mergedDocs()); state = r.st; deleted = r.del; }
  function metaBody(st) {
    const b = { kind: 'meta', v: 1, settings: st.settings };
    for (const c of C.META_COLLS) { for (const d of drawersOf(c)) b[d] = {}; for (const e of st[c]) b[drawer(c, e)][e.id] = e; }
    return b;
  }
  function docsFromState(st) {
    const docs = { meta: metaBody(st) };
    for (const m of st.movements) {
      const id = 'm-' + C.monthKey(m.date);
      (docs[id] || (docs[id] = { kind: 'month', month: C.monthKey(m.date), items: {} })).items[m.id] = m;
    }
    return docs;
  }
  function fullBody(docId) {
    if (docId === 'meta') return metaBody(state);
    const month = docId.slice(2);
    const b = { kind: 'month', month, items: {} };
    for (const m of state.movements) if (C.monthKey(m.date) === month) b.items[m.id] = m;
    return b;
  }
  function bodyToPatch(body) {
    const p = {};
    for (const k of keys(body)) {
      if (k === 'settings') p.settings = body.settings;
      else if (body[k] && typeof body[k] === 'object' && !Array.isArray(body[k])) p[k] = Object.assign({}, body[k]);
    }
    return p;
  }
  function addPatch(docId, key, id, value) {
    const p = pending[docId] || (pending[docId] = {});
    if (key === 'settings') p.settings = value;
    else (p[key] || (p[key] = {}))[id] = value;
  }
  function mergePendingFrom(other) {
    for (const d of keys(other)) for (const k of keys(other[d])) {
      if (k === 'settings') addPatch(d, 'settings', null, other[d].settings);
      else for (const id of keys(other[d][k])) addPatch(d, k, id, other[d][k][id]);
    }
  }
  function pendingCount() {
    let n = 0;
    for (const d of keys(pending)) for (const k of keys(pending[d])) n += k === 'settings' ? 1 : keys(pending[d][k]).length;
    return n;
  }

  // ---------------------------------------------------------------- cópia local
  function saveCache() {
    if (!cacheKey) return;
    const ok = lsSet('cache:' + cacheKey, JSON.stringify({ v: 1, base, baseIsSeed, pending, known, savedAt: Date.now() }));
    lsSet('last', cacheKey);
    if (ok !== cacheOk) { cacheOk = ok; updateStatus(); }
  }
  function loadCache(key) {
    const raw = lsGet('cache:' + key);
    if (!raw) return null;
    try { const c = JSON.parse(raw); if (c && c.v === 1 && c.base && c.pending) return c; } catch (e) { /* cópia local estragada */ }
    return null;
  }
  /** Outro separador gravou: junta o que ele tem por enviar, para o próximo saveCache daqui não o apagar. */
  function onOtherTab(ev) {
    if (!cacheKey || !ev.newValue || ev.key !== LS + 'cache:' + cacheKey) return;
    const c = loadCache(cacheKey);
    if (!c || !keys(c.pending).length) return;
    mergePendingFrom(c.pending);
    rebuild();
    emit('change');
    scheduleFlush(500);
  }
  function useCache(c) { base = c.base || {}; baseIsSeed = !!c.baseIsSeed; pending = c.pending || {}; known = c.known || {}; }
  function seedBase() { base = docsFromState(C.defaultState(Date.now())); baseIsSeed = true; }

  // ---------------------------------------------------------------- estado da gravação
  function updateStatus() {
    const n = pendingCount();
    let sync;
    if (status.mode === 'local') sync = 'local';
    else if (hardError) sync = 'erro';
    else if (!definitive) sync = loadSlow ? 'sem-ligacao' : 'a-ligar';
    else if (n && failCount) sync = 'sem-ligacao';
    else if (n || flushing) sync = 'a-guardar';
    else sync = 'ok';
    status = Object.assign({}, status, { sync, pending: n, error: hardError, cacheOk });
    emit('status', status);
  }
  function markReady() { if (!ready) { ready = true; emit('ready'); } }

  // ---------------------------------------------------------------- alterações
  /** Aplica alterações, guarda já neste dispositivo e põe-nas na fila para a nuvem. Devolve as alterações inversas. */
  function commit(changes) {
    if (!state || !changes || !changes.length) return [];
    const inverse = C.inverseChanges(state, changes);
    let cur = state;
    for (const ch of changes) {
      if (ch.coll === 'settings') addPatch('meta', 'settings', null, C.normSettings(ch.value));
      else if (ch.coll === 'movements') {
        const prev = cur.movements.find(m => m.id === ch.id) || null;
        const val = ch.value ? C.normMovement(ch.value) : null;
        if (ch.value && !val) throw new Error('Movimento inválido.');
        const nd = val ? 'm-' + C.monthKey(val.date) : null;
        const od = prev ? 'm-' + C.monthKey(prev.date) : null;
        if (od && od !== nd) addPatch(od, 'items', ch.id, null);
        if (nd) addPatch(nd, 'items', ch.id, val);
      } else {
        const val = ch.value ? C.NORM[ch.coll](ch.value) : null;
        const home = val && drawer(ch.coll, val);
        // tira-a da outra gaveta, senão a versão velha voltava quando esta fosse apagada
        if (C.DRAWERS[ch.coll]) { const meta = mergedDocs().meta || {}; for (const d of drawersOf(ch.coll)) if (d !== home && (meta[d] || {})[ch.id]) addPatch('meta', d, ch.id, null); }
        addPatch('meta', home || ch.coll, ch.id, val);
      }
      cur = C.applyChanges(cur, [ch]);
    }
    rebuild();
    saveCache();
    emit('change');
    scheduleFlush(500);
    return inverse;
  }

  // ---------------------------------------------------------------- envio para a nuvem
  function scheduleFlush(ms) {
    updateStatus();
    if (!col) return;
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, ms);
  }
  function prune(docId, sent) {
    const p = pending[docId];
    if (!p) return;
    for (const k of keys(sent)) {
      if (k === 'settings') { if (JSON.stringify(p.settings) === JSON.stringify(sent.settings)) delete p.settings; continue; }
      if (!p[k]) continue;
      for (const id of keys(sent[k])) if (JSON.stringify(p[k][id]) === JSON.stringify(sent[k][id])) delete p[k][id];
      if (!keys(p[k]).length) delete p[k];
    }
    if (!keys(p).length) delete pending[docId];
  }
  async function writeDoc(docId, sent) {
    const ref = col.doc(docId);
    if (!known[docId]) { const snap = await ref.get(); if (snap.exists) known[docId] = true; }
    if (known[docId]) {
      try { await ref.update(sent); return; } catch (e) {
        if (!e || e.code !== 'invalid_argument') throw e;
        const snap = await ref.get();
        if (snap.exists) throw e;
        known[docId] = false;
      }
    }
    const body = fullBody(docId);
    if (JSON.stringify(body).length > 250000) throw { code: 'invalid_argument', message: 'o mês ' + docId.slice(2) + ' tem demasiados movimentos para um só documento' };
    await ref.set(body);
    known[docId] = true;
  }
  async function flush() {
    if (flushing || !col || !definitive || hardError) return;
    flushing = true;
    updateStatus();
    const slow = setTimeout(() => { failCount = Math.max(failCount, 1); updateStatus(); }, 15000);
    try {
      for (const docId of keys(pending)) {
        const sent = JSON.parse(JSON.stringify(pending[docId] || {}));
        if (!keys(sent).length) { delete pending[docId]; continue; }
        await writeDoc(docId, sent);
        base[docId] = applyPatch(base[docId] || (docId === 'meta' ? { kind: 'meta', v: 1 } : { kind: 'month', month: docId.slice(2), items: {} }), sent);
        prune(docId, sent);
        saveCache();
      }
      failCount = 0;
    } catch (e) {
      const code = (e && e.code) || 'unavailable';
      if (code === 'quota_exceeded') hardError = 'A tua área na nuvem está cheia. Continua tudo guardado neste dispositivo, mas faz uma cópia de segurança.';
      else if (code === 'invalid_argument' || code === 'transform_error') hardError = 'Não consegui gravar na nuvem (' + ((e && e.message) || 'pedido recusado') + '). Continua tudo guardado neste dispositivo.';
      else if (['revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(code)) goLocal('A ligação à tua conta foi interrompida. Continuo a guardar tudo neste dispositivo.');
      else failCount++;
      console.warn('Gravação na nuvem falhou:', code, e && e.message);
    } finally {
      clearTimeout(slow);
      flushing = false;
      if (pendingCount() && col && !hardError) {
        const delay = failCount ? Math.min(60000, 2000 * Math.pow(2, Math.min(failCount, 5))) + Math.random() * 1000 : 300;
        clearTimeout(flushTimer);
        flushTimer = setTimeout(flush, delay);
      }
      updateStatus();
    }
  }

  // ---------------------------------------------------------------- ligação
  function withTimeout(p, ms, fallback) {
    return Promise.race([p, new Promise(r => setTimeout(() => r(fallback), ms))]);
  }
  async function waitForNuvem(ms) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (root.Nuvem && typeof root.Nuvem.use === 'function') return root.Nuvem;
      await new Promise(r => setTimeout(r, 100));
    }
    return null;
  }
  async function connect() {
    const api = await waitForNuvem(1500);
    if (!api) return null;
    try {
      const [db, user] = await Promise.all([api.use('db'), api.use('user')]);
      if (!db || !user) return null;
      const id = await user.id();
      if (!id) return null;
      return { db, id: String(id) };
    } catch (e) { return null; }
  }
  function goLocal(msg) {
    col = null;
    if (unsub) { try { unsub(); } catch (e) { /* já terminada */ } unsub = null; }
    if (!cacheKey) cacheKey = 'local';
    if (!state) { seedBase(); rebuild(); }
    connecting = false;
    status = Object.assign({}, status, { mode: 'local', msg: msg || null });
    saveCache();
    updateStatus();
    emit('change');
    markReady();
  }
  /** Definições mudadas sobre os dados de exemplo: só as que mudaste passam por cima das tuas, nunca as outras. */
  function rebaseSettings(meta) {
    const mine = pending.meta && pending.meta.settings, seed = baseIsSeed && base.meta && base.meta.settings;
    if (!mine || !seed || !meta || !meta.settings) return;
    const out = Object.assign({}, meta.settings);
    for (const k of keys(mine)) if (JSON.stringify(mine[k]) !== JSON.stringify(seed[k])) out[k] = mine[k];
    pending.meta.settings = out;
  }
  function onSnapshot(snap) {
    const docs = {};
    for (const d of snap.docs) if (d.exists) docs[d.id] = d.data();
    rebaseSettings(docs.meta);
    if (snap.metadata && snap.metadata.fromCache) {
      if (!definitive && keys(docs).length) { base = docs; baseIsSeed = false; rebuild(); emit('change'); }
      return;
    }
    const first = !definitive;
    const before = state ? JSON.stringify(state) : null;
    definitive = true; loadSlow = false; connecting = false;
    known = {};
    for (const id of keys(docs)) known[id] = true;
    if (!keys(docs).length) {
      // Nuvem vazia: primeira utilização nesta conta (ou nuvem apagada) — envia tudo o que existe aqui.
      if (!state) { seedBase(); rebuild(); }
      const full = docsFromState(state);
      base = {}; baseIsSeed = false; pending = {};
      for (const id of keys(full)) pending[id] = bodyToPatch(full[id]);
    } else {
      base = docs; baseIsSeed = false;
      if (!docs.meta) {
        const fallback = state || C.defaultState(Date.now());
        const mp = bodyToPatch(metaBody(fallback));
        const old = pending.meta || {};
        pending.meta = mp;
        mergePendingFrom({ meta: old });
      }
    }
    rebuild();
    lsDel('cache:local');
    saveCache();
    // Só redesenha se algo mudou de facto (o eco das nossas próprias gravações não mexe no ecrã).
    if (first || JSON.stringify(state) !== before) emit('change');
    if (first) markReady();
    if (pendingCount()) scheduleFlush(150); else updateStatus();
  }
  function subscribe() {
    if (!col) return;
    unsub = col.onSnapshot(onSnapshot, err => {
      const code = (err && err.code) || 'unavailable';
      unsub = null;
      if (code === 'unavailable' || code === 'resource_exhausted') { setTimeout(subscribe, 5000 + Math.random() * 3000); return; }
      goLocal('A ligação à nuvem terminou (' + code + '). Continuo a guardar tudo neste dispositivo.');
    });
  }

  async function init() {
    root.addEventListener('storage', onOtherTab);
    const last = lsGet('last');
    if (last) { const c = loadCache(last); if (c) { cacheKey = last; useCache(c); rebuild(); emit('change'); } }
    updateStatus();
    const conn = await withTimeout(connect(), 12000, null);
    if (!conn) { goLocal(null); return; }
    const key = 'u:' + conn.id;
    if (cacheKey !== key) {
      const carry = cacheKey === 'local' ? { pending, base, baseIsSeed } : null;
      const c = loadCache(key);
      if (c) { if (carry) rebaseSettings(c.base.meta); useCache(c); if (carry) mergePendingFrom(carry.pending); }
      else if (carry) { base = carry.base; baseIsSeed = carry.baseIsSeed; pending = carry.pending; known = {}; }
      else { base = {}; baseIsSeed = false; pending = {}; known = {}; }
      cacheKey = key;
      if (keys(base).length || keys(pending).length) { rebuild(); emit('change'); } else state = null;
    }
    dbRef = conn.db; userId = conn.id;
    try { col = dbRef.collection('data/users/' + conn.id); } catch (e) { goLocal('Não consegui abrir a tua área privada na nuvem.'); return; }
    status = Object.assign({}, status, { mode: 'nuvem', msg: null });
    updateStatus();
    setTimeout(() => {
      if (definitive) return;
      loadSlow = true;
      if (!state) { seedBase(); rebuild(); emit('change'); }
      updateStatus();
      markReady();
    }, 10000);
    subscribe();
    root.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && pendingCount()) scheduleFlush(0); });
  }

  root.Store = {
    init,
    commit,
    get state() { return state; },
    get deletedIds() { return deleted; },
    get status() { return status; },
    get ready() { return ready; },
    get definitive() { return definitive || status.mode === 'local'; },
    pendingCount,
    flushNow() { scheduleFlush(0); },
    on(ev, f) { handlers[ev].push(f); },
    off(ev, f) { const i = handlers[ev].indexOf(f); if (i >= 0) handlers[ev].splice(i, 1); },
    _debug() { return { base, pending, known, cacheKey, definitive, hardError, failCount }; },
  };
})(typeof window !== 'undefined' ? window : globalThis);

