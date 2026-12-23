// Pesquisa por montante. Correr com: node testes/pesquisa.js
const assert = require('assert');
const C = require('../core.js');
const hits = (q, ...cents) => { const f = C.amountMatcher(q); return f && cents.filter(f); };

assert.deepEqual(hits('42', 4199, 4200, 4235, 4299, 4300, 42000), [4200, 4235, 4299]);
assert.deepEqual(hits('42,3', 4229, 4230, 4235, 4240), [4230, 4235]);
assert.deepEqual(hits('42,35', 4234, 4235, 4236), [4235]);
assert.deepEqual(hits('42.35 €', 4235, 4236), [4235]);
assert.deepEqual(hits('−42,35', -4235, 4235), [-4235, 4235]);
assert.deepEqual(hits('1.234,56', 123456, 123), [123456]);
assert.deepEqual(hits('1.234', 123, 123456), [123456]);
assert.deepEqual(hits('0', null, 50), [50]);
for (const q of ['', '€', 'continente', '42 abc', ',', '1,234,5']) assert.equal(C.amountMatcher(q), null, q);
console.log('ok');
