// Cartões de crédito: a compra é o gasto, o pagamento é uma transferência. Correr com: node testes/cartoes.js
const assert = require('assert');
const C = require('../core.js');
const set = (s, ...ch) => C.applyChanges(s, ch.map(([coll, value]) => ({ coll, id: value.id, value })));
const mv = (id, date, amount, x) => ['movements', Object.assign({ id, date, amount, type: 'despesa', accountId: 'visa', categoryId: 'c_compras' }, x)];
const card = x => ['cards', Object.assign({ id: 'visa', limit: 150000, closeDay: 20, payDay: 10, payFrom: 'acc_corrente', payPct: 100, nextDate: '2026-02-10' }, x)];
const base = (x, initial) => set(C.defaultState(1), ['accounts', { id: 'acc_corrente', name: 'Conta à ordem', initial: 100000, since: '2026-01-01' }], ['accounts', { id: 'visa', name: 'Visa', order: 9, initial: initial || 0, since: '2026-01-01' }], card(x));
const run = (s, today, gone) => C.applyChanges(s, C.generateDue(s, today, 1, gone));
const pay = (s, d) => s.movements.find(m => m.id === 'c_visa_' + d);

// a compra conta logo; o saldo da conta não mexe e o Disponível desconta a dívida
let s = set(base(), mv('tenis', '2026-01-10', 8000), mv('depois', '2026-01-25', 3000));
assert.equal(C.monthTotals(s, '2026-01').spent, 11000);
assert.equal(C.balances(s).acc_corrente, 100000);
assert.equal(C.balanceSummary(s).dia, 89000);
// só se paga o que estava no extrato, e fica por confirmar
assert.deepEqual(C.cardNext(s, s.cards[0], '2026-02-01'), { date: '2026-02-10', close: '2026-01-20', amount: 8000 });
assert.deepEqual(C.balanceLine(s, 'acc_corrente', '2026-02-01', 0, 14).days.slice(-1)[0].balance, 92000);
s = run(s, '2026-02-10');
assert.deepEqual([pay(s, '2026-02-10').status, pay(s, '2026-02-10').amount, s.cards[0].nextDate], ['pendente', 8000, '2026-03-10']);
assert.equal(C.generateDue(s, '2026-02-10', 1).length, 0);
s = set(s, ['movements', Object.assign({}, pay(s, '2026-02-10'), { status: 'ok' })]);
assert.deepEqual([C.balances(s).acc_corrente, C.balances(s).visa], [92000, -3000]);
assert.equal(C.monthTotals(s, '2026-02').spent, 0);
assert.equal(C.cardNext(s, s.cards[0], '2026-02-11').amount, 3000);

// só uma parte, com a dívida inicial; pagar antes desconta, e tudo pago não lança nada
s = base({ payPct: 10 }, -50000);
assert.equal(C.cardNext(s, s.cards[0], '2026-02-01').amount, 5000);
s = set(s, mv('antes', '2026-02-01', 2000, { type: 'transferencia', accountId: 'acc_corrente', toAccountId: 'visa' }));
assert.equal(C.cardNext(s, s.cards[0], '2026-02-02').amount, 3000);
s = set(base(null, -5000), mv('tudo', '2026-02-01', 5000, { type: 'transferencia', accountId: 'acc_corrente', toAccountId: 'visa' }));
assert.equal(pay(run(s, '2026-02-10'), '2026-02-10'), undefined);
// acertar a dívida para baixo depois do fecho: nunca se paga mais do que se deve
s = set(base(null, -5000), mv('ac', '2026-02-01', 4000, { type: 'acerto', target: -1000 }));
assert.equal(C.cardNext(s, s.cards[0], '2026-02-02').amount, 1000);

// dois meses sem abrir a app: um pagamento por mês, sem pagar a mesma compra duas vezes, e o que saltaste não volta
s = set(base(), mv('a', '2026-01-10', 8000), mv('b', '2026-02-10', 2000), ['subscriptions', { id: 'n', name: 'N', amount: 500, day: 15, startDate: '2026-02-15', nextDate: '2026-02-15', accountId: 'visa', categoryId: 'c_subscricoes' }]);
const late = run(s, '2026-03-12');
assert.deepEqual([pay(late, '2026-02-10').amount, pay(late, '2026-03-10').amount], [8000, 2500]);
assert.equal(pay(run(s, '2026-02-10', new Set(['c_visa_2026-02-10'])), '2026-02-10'), undefined);
// a previsão já conta com o que ainda vai cair no cartão até ao fecho
assert.equal(C.cardNext(s, s.cards[0], '2026-02-12').amount, 2500 + 8000);
// dias que não existem em fevereiro
s = set(base({ closeDay: 31, payDay: 31, nextDate: '2026-02-28' }), mv('a', '2026-01-31', 1000), mv('b', '2026-02-02', 500));
assert.equal(C.cardNext(s, s.cards[0], '2026-02-03').amount, 1000);

// nunca é a conta principal nem recebe o ordenado, e quem o paga não se apaga
s = base();
assert.equal(C.mainAccount(C.applyChanges(s, [{ coll: 'settings', value: Object.assign({}, s.settings, { fallbackAccount: 'visa' }) }])).id, 'acc_corrente');
assert.notEqual(C.defaultAccountFor(set(s, mv('a', '2026-01-10', 1)), 'receita', '2026-01-11'), 'visa');
assert.equal(C.accountRefs(s, 'acc_corrente').cards, 1);

// cópias: com cartões, uma versão antiga recusa-as; a conta em si não leva campos que ela apagasse
assert.equal(JSON.parse(C.exportBackup(s)).format, 3);
assert.deepEqual(C.parseBackup(C.exportBackup(s)).state, C.normalizeState(s));
assert.equal(JSON.parse(C.exportBackup(C.defaultState(1))).format, 1);
assert.ok(!('limit' in s.accounts.find(a => a.id === 'visa')));
console.log('ok');
