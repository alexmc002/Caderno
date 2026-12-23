// Dois separadores abertos sem internet: nenhum pode apagar o que o outro tem por enviar. Correr com: node testes/gravacao.js
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const disk = new Map(), tabs = [];
function openTab() {
  const on = {};
  const w = {
    console, clearTimeout, setTimeout: (f, ms) => setTimeout(f, ms).unref(), addEventListener: (ev, f) => { on[ev] = f; },
    localStorage: {
      getItem: k => (disk.has(k) ? disk.get(k) : null), removeItem: k => disk.delete(k),
      setItem: (k, v) => { disk.set(k, v); for (const t of tabs) if (t.w !== w && t.on.storage) t.on.storage({ key: k, newValue: v }); },
    },
    Nuvem: { use: async x => (x === 'user' ? { id: async () => 'eu' } : { collection: () => ({ onSnapshot: () => () => {} }) }) },
  };
  w.window = w;
  vm.createContext(w);
  for (const f of ['core.js', 'store.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), w);
  tabs.push({ w, on });
  return w;
}
const spend = (w, id, amount) => w.Store.commit([{ coll: 'movements', id, value: { id, type: 'despesa', date: '2026-12-20', amount, accountId: 'acc_corrente', categoryId: 'c_outros', createdAt: 1, updatedAt: 1 } }]);
const seen = w => w.Store.state.movements.map(m => m.id + ':' + m.amount).sort().join(' ');

(async () => {
  const first = openTab();
  disk.set('caderno.v1.cache:u:eu', JSON.stringify({ v: 1, base: { meta: { settings: first.Core.defaultState(1).settings } }, pending: {}, known: {} }));
  disk.set('caderno.v1.last', 'u:eu');
  tabs.length = 0;
  const a = openTab(), b = openTab();
  await a.Store.init(); await b.Store.init();
  spend(a, 'x', 100); spend(b, 'y', 200); spend(a, 'x', 150);
  assert.equal(seen(a), 'x:150 y:200');
  assert.equal(seen(b), 'x:150 y:200');
  tabs.length = 0;
  const c = openTab(); await c.Store.init();
  assert.equal(seen(c), 'x:150 y:200', 'ao reabrir');
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
