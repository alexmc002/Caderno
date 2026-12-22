// Movimentos colados. Correr com: node testes/colar.js
const assert = require('assert');
const C = require('../core.js'), I = require('../importer.js');
const now = Date.UTC(2026, 11, 22, 12), s = C.defaultState(now);
s.friends = [C.NORM.friends({ id: 'f1', name: 'Luísa' }), C.NORM.friends({ id: 'f2', name: 'Rui Sá' })];
const [conta, , cash] = s.accounts;
const one = l => I.parseText(s, l, now)[0];
const bad = (l, re) => { const r = one(l); assert(!r.m && !r.include, l); assert.match(r.errs.join(' '), re); };

let m = one('2026-12-20 | despesa | 1.234,56 | conta a ordem | Café Central | restauracao > cafés e snacks | nota: com a equipa').m;
assert.deepEqual([m.type, m.amount, m.accountId, m.place, m.categoryId, m.subId, m.note], ['despesa', 123456, conta.id, 'Café Central', 'c_restauracao', 'restauracao_cafes-e-snacks', 'com a equipa']);
m = one('| 20/12/2026 | transferência | 40 € | Conta à ordem > Dinheiro |').m;
assert.deepEqual([m.date, m.type, m.amount, m.accountId, m.toAccountId], ['2026-12-20', 'transferencia', 4000, conta.id, cash.id]);
m = one('2026-12-20 | despesa | 30,00 |  | Táxi | Viagens | pago por: luisa').m;
assert.deepEqual([m.accountId, m.paidByFriendId], [null, 'f1']);
assert.equal(one('2026-12-20 | receita | 5,00 | Dinheiro | Feira | Vendas').m.categoryId, 'c_vendas');
assert(one('2026-12-20 | despesa | 5,00 | Dinheiro | Pingo Doce').m.categoryId);

bad('2026-12-20 | despesa | 5,00 | Conta X | Loja | Outros', /Não tens a conta «Conta X»/);
bad('2026-12-20 | despesa | 5,00 | Dinheiro | Loja | Inventada', /Não tens a categoria/);
bad('2026-12-20 | despesa | 5,00 | Dinheiro | Loja | Viagens > Nada', /Não tens a subcategoria/);
bad('2026-13-40 | despesa | 5,00 | Dinheiro | Loja | Outros', /data/);
bad('2026-12-20 | despesa | -5,00 | Dinheiro | Loja | Outros', /maior que zero/);
bad('2026-12-20 | despesa | 2400 JPY | Dinheiro | Loja | Outros', /em euros/);
bad('2026-12-20 | despesa | 5,00 | Dinheiro | Loja | Outros | dividir: Luísa 9,00', /somam mais/);
bad('2026-12-20 | despesa | 5,00 | Dinheiro | Loja | Outros | dividir: Zé 1,00', /Não tens o amigo «Zé»/);
bad('2026-12-20 | receita | 5,00 | Dinheiro | Loja | Vendas | dividir: Luísa 1,00', /Só uma despesa/);
bad('2026-12-20 | despesa | 5,00 | Dinheiro | Loja | Outros | moeda: HUF', /colunas a mais/);
bad('2026-12-20 | acerto | 5,00 | Dinheiro', /Não conheço o tipo/);
bad('2026-12-20 | constructor | 5,00 | Dinheiro', /Não conheço o tipo/);
bad('Aqui estão os movimentos:', /Não percebi/);

// Viagem dividida, dentro de um bloco de código e com cabeçalho de tabela.
const trip = '```\n| data | tipo | valor | conta |\n|---|---|---|---|\n2026-12-10 | despesa | 54,00 | Conta à ordem | Hotel | Viagens > Alojamento | dividir: Luísa 27,00\n2026-12-11 | devolveram | 27,00 | Conta à ordem | Luísa\n2026-12-11 | despesa | 1,00 | Dinheiro | Café | Viagens > Comida\n2026-12-11 | despesa | 1,00 | Dinheiro | Café | Viagens > Comida\n```';
const rows = I.parseText(s, trip, now);
assert.deepEqual(rows.map(r => r.include), [true, true, true, true]);
const ch = I.textChanges(rows), after = C.applyChanges(s, ch);
assert.equal(ch[0].value.splits[0].paymentId, ch[1].value.id);
assert.equal(ch[1].value.linkedId, ch[0].value.id);
assert.equal(C.friendBalances(after).f1, 0);
assert.equal(C.uncoveredRepayments(after, 'f1').length, 0);
assert(ch.every(c => !C.validateMovement(after, c.value).length));
// Colar outra vez: tudo repetido. Com mais um café igual, só esse é novo.
assert(I.parseText(after, trip, now).every(r => r.dup && !r.include));
assert.equal(I.parseText(after, trip + '\n2026-12-11 | despesa | 1,00 | Dinheiro | Café | Viagens > Comida', now).filter(r => r.include).length, 1);
const paid = I.parseText(s, '2026-12-20 | despesa | 30,00 | | Táxi | Viagens | pago por: Luísa', now);
assert(I.parseText(C.applyChanges(s, I.textChanges(paid)), '2026-12-20 | despesa | 30,00 | | Táxi | Viagens | pago por: Luísa', now)[0].dup);
// Sem o pagamento marcado, a parte fica por pagar.
rows[1].include = false;
assert.equal(I.textChanges(rows)[0].value.splits[0].paid, false);
// As instruções têm todos os nomes e nenhum saldo.
const g = I.textGuide(Object.assign({}, s, { accounts: s.accounts.map((a, i) => Object.assign({}, a, { initial: 987654 + i })) }));
for (const x of s.accounts.concat(s.categories, s.friends)) assert(g.includes(x.name), x.name);
assert(!/9876/.test(g));
// Extratos que a app não conhece.
assert.throws(() => I.parse([{ p: 1, x: 10, y: 10, w: 90, h: 800, s: 'Banco Exemplo, extrato de dezembro' }]), e => e.user && /com segurança.*Colar movimentos/.test(e.message));
assert.throws(() => I.parse([]), e => e.user && /não tem texto/.test(e.message));
console.log('ok');
