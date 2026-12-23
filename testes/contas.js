// Contas que mexem em dinheiro: saldos, divisão, amigos, cobranças automáticas e Anular. Correr com: node testes/contas.js
const assert = require('assert');
const C = require('../core.js');
const T = '2026-03-15';
let s = C.defaultState(Date.UTC(2026, 0, 1));
s = C.applyChanges(s, [{ coll: 'friends', id: 'rui', value: { id: 'rui', name: 'Rui' } }]);
const mv = o => C.normMovement(Object.assign({ date: T, accountId: 'acc_corrente', createdAt: 1, updatedAt: 1 }, o));
const add = (st, ...ms) => C.applyChanges(st, ms.map(m => ({ coll: 'movements', id: m.id, value: m })));
const ordem = st => C.balances(st).acc_corrente;

// Dividir nunca perde nem inventa cêntimos.
for (const [total, n] of [[1000, 2], [1, 3], [999, 1], [100, 0]]) { const x = C.equalSplit(total, n); assert.equal(x.mine + x.each * n, total); assert.ok(x.mine >= x.each); }

// Sai o total da conta, mas só a minha parte é gasto; pagar a parte não é receita.
s = add(s, mv({ id: 'jantar', type: 'despesa', amount: 1000, categoryId: 'c_restauracao', splits: [{ friendId: 'rui', amount: 333 }] }));
assert.equal(ordem(s), -1000);
assert.equal(C.monthTotals(s, '2026-03').spent, 667);
assert.equal(C.friendBalances(s).rui, 333);
const paid = C.applyChanges(s, C.markSplitPaidChanges(s, 'jantar', 'rui', { accountId: 'acc_corrente', date: T, now: 2 }));
assert.equal(ordem(paid), -667);
assert.equal(C.friendBalances(paid).rui, 0);
assert.equal(C.monthTotals(paid, '2026-03').income, 0);
// Apagar a despesa leva o pagamento que só a servia.
const gone = C.applyChanges(paid, C.deleteMovementChanges(paid, 'jantar', 3));
assert.equal(gone.movements.length, 0);

// Subscrição a 31: fevereiro usa o último dia, nada repete, e Anular repõe tudo.
const sub = { id: 'n', name: 'N', amount: 500, period: 'mensal', day: 31, accountId: 'acc_corrente', categoryId: 'c_subscricoes', status: 'ativa', nextDate: '2026-01-31' };
const st = C.applyChanges(s, [{ coll: 'subscriptions', id: 'n', value: sub }]);
const due = C.generateDue(st, T, 4, new Set());
assert.deepEqual(due.filter(c => c.coll === 'movements').map(c => c.value.date), ['2026-01-31', '2026-02-28']);
const after = C.applyChanges(st, due);
assert.equal(after.subscriptions[0].nextDate, '2026-03-31');
assert.deepEqual(C.generateDue(after, T, 5, new Set()), []);
assert.deepEqual(C.normalizeState(C.applyChanges(after, C.inverseChanges(st, due))), C.normalizeState(st));

// Uma cópia de segurança volta igual.
assert.deepEqual(C.parseBackup(C.exportBackup(after, 6)).state, C.normalizeState(after));
console.log('ok');
