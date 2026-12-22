// Extratos de bancos sem leitor próprio, com dados inventados. Correr com: node testes/outros-bancos.js
const assert = require('assert');
const C = require('../core.js'), I = require('../importer.js');
const eur = c => (c < 0 ? '-' : '') + String(Math.floor(Math.abs(c) / 100)).replace(/\B(?=(\d{3})+$)/g, '.') + ',' + String(Math.abs(c) % 100).padStart(2, '0');
// linhas = listas de [x, texto]; cada linha fica 15 pontos abaixo da anterior
const pdf = linhas => linhas.flatMap((l, i) => l.map(([x, s]) => ({ p: 1, x, y: 30 + i * 15, w: s.length * 5, h: 842, s })));
const mov = (data, d, a, bal) => [[40, data], [120, d], [a < 0 ? 350 : 420, eur(Math.abs(a))], [500, eur(bal)]];
const read = linhas => I.parse(pdf(linhas), 'x.pdf').sections[0].rows.map(r => [r.date, r.title, r.amount]);
const refuse = linhas => assert.throws(() => I.parse(pdf(linhas), 'x.pdf'), e => e.user && /Colar movimentos/.test(e.message));

const base = [[[40, 'Banco Exemplo']], [[40, 'Extrato emitido em 30/11/2026']], mov('02/11/2026', 'LOJA A', -1000, 99000), mov('05/11/2026', 'VENCIMENTO', 150000, 249000), mov('09/11/2026', 'LOJA B', -2550, 246450), mov('10/11/2026', 'LOJA C', -100, 246350)];
assert.deepEqual(read(base), [['2026-11-02', 'LOJA A', -1000], ['2026-11-05', 'VENCIMENTO', 150000], ['2026-11-09', 'LOJA B', -2550], ['2026-11-10', 'LOJA C', -100]]);
refuse(base.filter((l, i) => i !== 4));                                                    // falta uma linha
refuse(base.map((l, i) => (i === 4 ? mov('09/11/2026', 'LOJA B', -2551, 246450) : l)));    // um valor mal lido
refuse(base.map(l => l.slice(0, 3)));                                                      // sem saldos
refuse([base[0], [[40, 'Saldo inicial'], [500, eur(90000)]], ...base.slice(2)]);           // o saldo inicial não bate

// Datas sem ano, nas duas ordens, em qualquer mês, e a passar de um ano para o outro.
for (let m = 1; m <= 11; m++) for (const [f, sep] of [[(d, x) => [d, x], '/'], [(d, x) => [x, d], '.']]) {
  const dd = [3, 5, 9, 12, 20], p2 = n => String(n).padStart(2, '0');
  let bal = 100000;
  const l = dd.map(d => mov(f(p2(d), p2(m)).join(sep), 'LOJA', -100, bal -= 100));
  assert.deepEqual(read([[[40, `Extrato de 01/${p2(m)}/2026 a 28/${p2(m)}/2026`]], ...l]).map(r => r[0]), dd.map(d => `2026-${p2(m)}-${p2(d)}`));
}
assert.deepEqual(read([[[40, 'Emitido em 10/01/2026']], mov('29/12', 'A', -100, 900), mov('03/01', 'B', -100, 800)]).map(r => r[0]), ['2025-12-29', '2026-01-03']);

// Proposta: ordenado é receita, compra é despesa, e não há reembolsos inventados.
const s = C.defaultState(Date.UTC(2026, 11, 1)), p = I.plan(s, [I.parse(pdf(base), 'x.pdf')]);
assert.deepEqual(p.rows.map(r => r.eff.kind), ['despesa', 'receita', 'despesa', 'despesa']);
assert.equal(p.rows[1].eff.categoryId, 'c_ordenado');
assert.equal(p.sections[0].newAccount.initial, 100000);
const after = C.applyChanges(s, I.changes(s, p).changes);
assert.equal(C.balances(after)[p.sections[0].newAccount.id], 246350);
assert(I.plan(after, [I.parse(pdf(base), 'x.pdf')]).rows.every(r => r.dup && !r.include));   // importar outra vez não repete
// novobanco, «Saldos e Movimentos»: hífenes e parênteses tipográficos, do mais recente para o mais antigo. Nomes inventados.
const nb = (d, t, a, bal) => [[40, d], [90, d], [150, t], [400, (a < 0 ? '‐ ' : '+ ') + eur(Math.abs(a)) + ' €'], [500, (bal < 0 ? '‐ ' : '+ ') + eur(Math.abs(bal)) + ' €']];
const st = I.parse(pdf([
  [[40, 'ANA MARIA EXEMPLO SILVA']], [[40, 'Resumo de Conta']], [[40, 'Saldo Contabilistico'], [180, '+ 20,00 €']], [[40, 'Movimentos ‐ EUR']],
  [[40, 'Conta 0000 1111 2222 ﴾22‐12‐2026 16:50:18﴿']], [[40, 'DATA'], [90, 'DATA VALOR'], [150, 'DESCRIÇÃO'], [400, 'MOVIMENTO'], [500, 'SALDO CONTROLO']],
  nb('22‐12‐2026', 'DEPOSITO NUMERARIO ﴾ATM﴿', 2500, 2000), nb('21‐12‐2026', 'COMPRA MB CARTAO **** 123* LOJA EXEMPLO LISBOA', -1000, -500),
  nb('20‐12‐2026', 'TRF IMEDIATA C/CARTAO ﴾MBWAY﴿‐APP TERCEIROS P/ RUI COSTA', -500, 500), nb('19‐12‐2026', 'TRF CRED SEPA+ Online 123456789 P/ Ana Maria Exem', -9000, 1000),
  nb('18‐12‐2026', 'COBRANCA SDD AGUAS EXEMPLO ADC 123456', -1000, 10000), nb('17‐12‐2026', 'TRANSFERENCIA CONTA SERVICO DE 0000 1111 3333', 6000, 11000), nb('16‐12‐2026', 'PAGAMENTO BAIXO VALOR CARTAO **** **** ****123*', -250, 5000)]), 'x.pdf');
assert.deepEqual([st.bankName, st.holder, st.sections[0].opening, st.sections[0].mismatch], ['novobanco', 'ANA MARIA EXEMPLO SILVA', 5250, 0]);
const q = I.plan(s, [st]).rows.map(r => [r.date.slice(8), r.amount, r.eff.kind, r.eff.place]);
assert.deepEqual(q, [['16', -250, 'despesa', 'Pagamento de baixo valor'], ['17', 6000, 'transferencia', ''], ['18', -1000, 'despesa', 'Aguas Exemplo'], ['19', -9000, 'transferencia', ''], ['20', -500, 'despesa', 'Rui Costa'], ['21', -1000, 'despesa', 'Loja Exemplo Lisboa'], ['22', 2500, 'transferencia', '']]);
console.log('ok');
