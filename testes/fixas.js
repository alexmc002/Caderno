// Fixas: semanais, previsão e registo por escrito. Correr com: node testes/fixas.js
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const C = require('../core.js');
const T = '2026-12-23';
const sub = x => Object.assign({ id: 's1', name: 'Cabaz', amount: 1250, period: 'semanal', day: 24, startDate: '2026-12-24', nextDate: '2026-12-24', accountId: 'acc_corrente', categoryId: 'c_alimentacao', updatedAt: 1 }, x);
const base = () => C.applyChanges(C.defaultState(1), [{ coll: 'settings', value: { startDate: '2026-01-01' } }, { coll: 'accounts', id: 'acc_corrente', value: { id: 'acc_corrente', name: 'Conta à ordem', initial: 10000 } }]);
const mov = (id, date, amount, x) => ({ coll: 'movements', id, value: Object.assign({ id, date, amount, type: 'despesa', accountId: 'acc_corrente', categoryId: 'c_outros' }, x) });

// semanal: datas, total e lançamento, sem repetir
let s = C.applyChanges(base(), [{ coll: 'subscriptions', id: 's1', value: sub() }]);
assert.equal(C.computeNextDate(s, s.subscriptions[0], '2026-12-25', true), '2026-12-31');
assert.deepEqual(C.subscriptionTotals(s), { monthly: 5417, annual: 65000, count: 1 });
let ch = C.generateDue(s, '2027-01-08', 1);
assert.deepEqual(ch.filter(c => c.coll === 'movements').map(c => c.id), ['s_s1_2026-12-24', 's_s1_2026-12-31', 's_s1_2027-01-07']);
s = C.applyChanges(s, ch);
assert.equal(s.subscriptions[0].nextDate, '2027-01-14');
assert.equal(C.generateDue(s, '2027-01-08', 1).length, 0);
// com confirmação: fica por confirmar, e pode não ter valor
ch = C.generateDue(C.applyChanges(base(), [{ coll: 'subscriptions', id: 's1', value: sub({ confirm: true, amount: 0, nextDate: T }) }]), T, 1);
assert.deepEqual([ch[0].value.status, ch[0].value.amount], ['pendente', null]);
// cópia de segurança: a versão antiga (formato 1) recusa-a em vez de ler semanal como mensal
assert.equal(JSON.parse(C.exportBackup(base())).format, 1);
assert.equal(JSON.parse(C.exportBackup(s)).format, 2);
assert.equal(C.parseBackup(C.exportBackup(s)).state.subscriptions[0].period, 'semanal');

// recorrentes: transferência de 2 em 2 semanas, lançada sem perguntar
ch = C.generateDue(C.applyChanges(base(), [{ coll: 'recurring', id: 'r1', value: { id: 'r1', name: 'Poupança', kind: 'transferencia', amount: 5000, period: 'quinzenal', day: 23, startDate: T, nextDate: T, auto: true, accountId: 'acc_corrente', toAccountId: 'acc_cash' } }]), T, 1);
assert.deepEqual([ch[0].value.type, ch[0].value.status, ch[0].value.toAccountId, ch[1].value.nextDate], ['transferencia', 'ok', 'acc_cash', '2027-01-06']);

// previsão: passado, por confirmar (só a partir de amanhã), marcado e ponto mais baixo
s = C.applyChanges(base(), [mov('a', '2026-12-20', 1000), mov('p', T, 500, { status: 'pendente' }), mov('f', '2026-12-26', 200),
  { coll: 'subscriptions', id: 's1', value: sub() }, { coll: 'recurring', id: 'r_ordenado', value: { id: 'r_ordenado', name: 'Ordenado', kind: 'receita', amount: 90000, day: 28, nextDate: '2026-12-28', accountId: 'acc_corrente', categoryId: 'c_ordenado' } }]);
const line = C.balanceLine(s, 'acc_corrente', T, 14, 14), at = d => line.days.find(x => x.date === d).balance;
assert.equal(line.days.length, 29);
assert.deepEqual(['2026-12-19', '2026-12-20', T, '2026-12-24', '2026-12-26', '2026-12-28', '2027-01-06'].map(at), [10000, 9000, 9000, 7250, 7050, 97050, 95800]);
assert.equal(line.days[line.low].date, '2026-12-26');
assert.equal(at(T), C.balances(s, T).acc_corrente);
assert.equal(C.mainAccount(s).id, 'acc_corrente');

// registo por escrito
s = C.applyChanges(s, [{ coll: 'accounts', id: 'casa', value: { id: 'casa', name: 'Conta da casa', order: 9 } }, { coll: 'friends', id: 'rita', value: { id: 'rita', name: 'Rita' } }]);
const read = t => C.readLine(s, t, T);
assert.deepEqual(read('ontem 34 mercearia conta da casa'), { date: '2026-12-22', accountId: 'casa', amount: 3400, place: 'Mercearia', categoryId: 'c_alimentacao', subId: null });
assert.deepEqual(read('12,50 almoço'), { amount: 1250, place: 'Almoço', categoryId: 'c_restauracao', subId: null });
assert.deepEqual(read('48,60 jantar a meias com a Rita'), { friendId: 'rita', amount: 4860, place: 'Jantar', categoryId: 'c_restauracao', subId: null });
assert.equal(read('dia 28 1.234,5€ Continente').date, '2026-11-28');
assert.equal(read('dia 28 1.234,5€ Continente').amount, 123450);
assert.equal(read('20 Lidl refeição').accountId, 'acc_refeicao');
for (const l of ['15 almoco conta ordem', '15 almoço da conta à ordem', 'almoço 15 conta a ordem', '15 almoço ordem', 'almoço ordem 15€']) {
  const x = read(l);
  assert.deepEqual([x.accountId, x.place.toLowerCase().replace('ç', 'c'), x.amount], ['acc_corrente', 'almoco', 1500], l);
}
assert.equal(read('20 almoço dinheiro').accountId, 'acc_cash');
assert.equal(read('34 mercearia casa').accountId, 'casa');
assert.equal(read('30 casa dos presentes').accountId, undefined);
assert.equal(read('recebi 900 ordenado').type, 'receita');
assert.deepEqual(read(''), { place: '' });

// a nuvem guarda-as à parte, para uma versão antiga da app nunca as reescrever como mensais
const disk = new Map();
const w = { console, clearTimeout, setTimeout: (f, ms) => setTimeout(f, ms).unref(), addEventListener() {}, document: { visibilityState: 'visible' },
  localStorage: { getItem: k => (disk.has(k) ? disk.get(k) : null), setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) }, Nuvem: { use: async () => null } };
w.window = w;
vm.createContext(w);
for (const f of ['core.js', 'store.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), w);
(async () => {
  await w.Store.init();
  const put = v => w.Store.commit([{ coll: 'subscriptions', id: 's1', value: v }]);
  const cloud = () => { const m = w.Store._debug().pending.meta; return ['subscriptions', 'fixas'].map(c => (((m[c] || {}).s1) || {}).period || null); };
  put(sub({ period: 'mensal' }));
  assert.deepEqual(cloud(), ['mensal', null]);
  const undo = put(sub({ updatedAt: 2 }));
  assert.deepEqual(cloud(), [null, 'semanal']);
  assert.equal(w.Store.state.subscriptions[0].period, 'semanal');
  w.Store.commit(undo);
  assert.deepEqual(cloud(), ['mensal', null]);
  put(sub({ updatedAt: 3 })); put(null);
  assert.deepEqual(cloud(), [null, null]);
  assert.equal(w.Store.state.subscriptions.length, 0);
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
