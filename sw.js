/* Guarda a app no dispositivo para abrir sem internet. Os dados não passam por aqui. */
// Muda este nome sempre que publicares (testes/versao.js diz qual): é o que faz os dispositivos irem buscar a versão nova.
const CACHE = 'caderno-2c84418be28d';
const FILES = ["./","app.css","config.js","core.js","icone-180.png","icone-192.png","icone-512.png","importer.js","letras/instrument-sans-latin-400-normal.woff2","letras/instrument-sans-latin-500-normal.woff2","letras/instrument-sans-latin-700-normal.woff2","letras/instrument-sans-latin-ext-400-normal.woff2","letras/instrument-sans-latin-ext-500-normal.woff2","letras/instrument-sans-latin-ext-700-normal.woff2","letras/schibsted-grotesk-latin-700-normal.woff2","letras/schibsted-grotesk-latin-ext-700-normal.woff2","lib/pdf.min.js","lib/pdf.worker.min.js","lib/supabase.js","manifest.webmanifest","nuvem.js","privacidade.html","privacidade.js","store.js","ui.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('caderno-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const cached = () => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('./') : undefined)));
  // config.js vem sempre da rede quando há rede: é o único ficheiro que se edita à mão.
  if (u.pathname.endsWith('/config.js')) { e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => cached().then(r => r || Response.error()))); return; }
  e.respondWith(cached().then(r => r || fetch(e.request)));
});
