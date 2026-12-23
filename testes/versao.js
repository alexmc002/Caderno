// O nome da cache tem de mudar com o código, senão os dispositivos ficam na versão antiga. Correr com: node testes/versao.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f));
const h = require('crypto').createHash('sha256');
for (const f of ['app.css', 'core.js', 'importer.js', 'index.html', 'nuvem.js', 'privacidade.html', 'privacidade.js', 'store.js', 'ui.js']) h.update(read(f));
const want = 'caderno-' + h.digest('hex').slice(0, 12);
assert.ok(String(read('sw.js')).includes(`'${want}'`), 'Em sw.js, muda CACHE para ' + want);
console.log('ok');
