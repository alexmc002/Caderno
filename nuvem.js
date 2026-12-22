/* Caderno: contas de utilizador e ligação à base de dados (Supabase).
   Dá ao store.js a mesma interface que ele já usava: use('db'), use('user') e use('downloads'). */
(function (root) {
  'use strict';
  const cfg = root.CADERNO_CONFIG || {};
  const configured = /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(cfg.supabaseUrl || '') && !/…/.test(cfg.supabaseKey || '…');
  const UID = 'caderno.v1.uid', PRE = 'caderno.v1.', MINPW = 12;
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* sem armazenamento */ } },
  };
  const $ = s => document.querySelector(s);
  const err = (code, message) => Object.assign(new Error(message || code), { code });

  // ---------------------------------------------------------------- cifra
  /* Palavra-passe --PBKDF2--> semente --HKDF--> «acesso» (vai para o servidor em vez da palavra-passe) + «fecho» (fica aqui).
     Uma chave aleatória cifra os dados; o servidor só a guarda trancada pelo «fecho» e pelo código de recuperação. */
  const enc = new TextEncoder(), dec = new TextDecoder(), subtle = root.crypto && root.crypto.subtle;
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const hkdf = async (bytes, info) => new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode('caderno/v1/' + info) }, await subtle.importKey('raw', bytes, 'HKDF', false, ['deriveBits']), 256));
  const aes = bytes => subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function seal(key, bytes, aad) {
    const iv = rnd(12), ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(aad) }, key, bytes));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    return b64(out);
  }
  async function open(key, text, aad) {
    const u = unb64(text);
    return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: enc.encode(aad) }, key, u.subarray(12)));
  }
  async function fromPassword(email, password) {
    const salt = await subtle.digest('SHA-256', enc.encode('caderno/v1/' + email.trim().toLowerCase()));
    const base = await subtle.importKey('raw', enc.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
    const seed = new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, base, 256));
    return { access: b64(await hkdf(seed, 'acesso')), lock: await aes(await hkdf(seed, 'fecho')) };
  }
  // Código de recuperação: 32 símbolos (160 bits), sem letras que se confundem (I, L, O, U).
  const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const newCode = () => [...rnd(32)].map(x => ABC[x & 31]).join('').match(/.{4}/g).join('-');
  const cleanCode = t => t.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  async function fromCode(code) {
    const u = enc.encode(cleanCode(code));
    return { proof: b64(await hkdf(u, 'prova')), lock: await aes(await hkdf(u, 'fecho-codigo')) };
  }
  const WRAP = 'chave-dos-dados';

  // As chaves prontas a usar ficam neste dispositivo, em IndexedDB, sem poderem ser lidas nem exportadas.
  const idb = fn => new Promise((res, rej) => {
    const o = indexedDB.open('caderno', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('chaves');
    o.onerror = () => rej(o.error);
    o.onsuccess = () => { const t = o.result.transaction('chaves', 'readwrite'), r = fn(t.objectStore('chaves')); t.oncomplete = () => { o.result.close(); res(r && r.result); }; t.onabort = () => { o.result.close(); rej(t.error); }; };
  });
  let keyring = null;       // { data, ids }
  async function keepKey(uid, raw) {
    const k = { data: await aes(await hkdf(raw, 'dados')), ids: await subtle.importKey('raw', await hkdf(raw, 'nomes'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) };
    await idb(s => { s.clear(); return s.put(k, uid); });
  }

  /* Cada item segue sozinho, para dois dispositivos se poderem juntar no servidor sem ele ler nada.
     O nome do item também vai escondido, e o tamanho é arredondado. */
  const where = (doc, coll, name) => [me.id, doc, coll, name].join('/');
  async function hideName(doc, coll, id) { return b64(new Uint8Array(await subtle.sign('HMAC', keyring.ids, enc.encode([doc, coll, id].join('/')))).subarray(0, 16)); }
  async function sealJSON(obj, aad) { const j = JSON.stringify(obj), n = enc.encode(j).length; return { c: await seal(keyring.data, enc.encode(j + ' '.repeat((256 - n % 256) % 256)), aad) }; }
  const openJSON = async (e, aad) => { if (!e || typeof e.c !== 'string') throw new Error('item por cifrar'); return JSON.parse(dec.decode(await open(keyring.data, e.c, aad))); };
  async function encryptBody(doc, body) {
    const out = {};
    for (const k of Object.keys(body)) {
      const v = body[k];
      if (k === 'settings') out.settings = await sealJSON(v, where(doc, 'settings', ''));
      else if (v && typeof v === 'object') {
        out[k] = {};
        await Promise.all(Object.keys(v).map(async id => { const n = await hideName(doc, k, id); out[k][n] = await sealJSON({ i: id, v: v[id] }, where(doc, k, n)); }));
      }
      // o resto (tipo de documento, versão, mês) já se vê no nome do documento e não precisa de ir
    }
    return out;
  }
  async function decryptBody(doc, body) {
    const out = doc === 'meta' ? { kind: 'meta', v: 1 } : { kind: 'month', month: doc.slice(2), items: {} };
    try {
      for (const k of Object.keys(body)) {
        if (k === 'settings') { out.settings = await openJSON(body.settings, where(doc, 'settings', '')); continue; }
        out[k] = {};
        await Promise.all(Object.keys(body[k]).map(async n => { const x = await openJSON(body[k][n], where(doc, k, n)); out[k][x.i] = x.v; }));
      }
    } catch (e) { throw err('dados ilegíveis', 'Não consegui decifrar ' + doc); }
    return out;
  }

  let me = null;            // { id, email } de quem entrou neste dispositivo
  try { me = JSON.parse(ls.get(UID)); } catch (e) { me = null; }
  if (!me || !me.id) me = null;
  let leaving = false;

  // Nenhum pedido fica pendurado para sempre numa rede má.
  const timedFetch = (url, o) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    return fetch(url, Object.assign({}, o, { signal: c.signal })).finally(() => clearTimeout(t));
  };
  const sb = configured ? root.supabase.createClient(cfg.supabaseUrl.replace(/\/$/, ''), cfg.supabaseKey, {
    auth: { storageKey: 'caderno.sessao', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true },
    global: { fetch: timedFetch },
  }) : null;

  /** Só deixa passar pedidos com sessão válida da pessoa certa: sem isto, «sem acesso» podia parecer «sem dados». */
  async function needSession() {
    const { data, error } = await sb.auth.getSession();
    if (data && data.session && me && data.session.user.id === me.id) return;
    if (!error) gate('A tua sessão terminou. Entra outra vez: o que está neste dispositivo não se perdeu.');
    throw err('unavailable', 'sem sessão');
  }
  function check(r) {
    if (!r.error) return r.data;
    const c = String(r.error.code || '');
    if (c === '23514' || c === '22023' || c === 'P0002' || c === '22P05') throw err('invalid_argument', r.error.message);
    if (c === '53100') throw err('quota_exceeded', r.error.message);
    throw err('unavailable', r.error.message);
  }

  // ---------------------------------------------------------------- documentos
  let writes = 0;           // muda a cada gravação: uma leitura feita a meio é descartada e repetida
  function collection() {
    const save = async (id, patch, create) => {
      writes++;
      try {
        await needSession();
        check(await sb.rpc('gravar_documento', { p_id: id, p_alteracoes: await encryptBody(id, patch), p_criar: create }));
      } finally { writes++; }
    };
    return {
      doc: id => ({
        async get() {
          await needSession();
          const rows = check(await sb.from('documentos').select('id').eq('id', id));
          return { exists: rows.length > 0 };
        },
        update: patch => save(id, patch, false),
        set: body => save(id, body, true),
      }),
      onSnapshot(ok, fail) {
        let live = true, busy = false, last = null, timer = null, delivered = false;
        const read = async () => {
          if (!live || busy) return;
          busy = true;
          let again = 0;
          try {
            await needSession();
            const w = writes;
            const rows = check(await sb.from('documentos').select('id,corpo,atualizado_em').order('id'));
            if (!live) return;
            const sig = JSON.stringify(rows.map(r => [r.id, r.atualizado_em]));
            const plain = {};
            if (sig !== last) for (const r of rows) plain[r.id] = await decryptBody(r.id, r.corpo);
            if (!live) return;
            if (w !== writes || w % 2) again = 1500;
            else {
              if (sig !== last) { last = sig; delivered = true; ok({ docs: rows.map(r => ({ id: r.id, exists: true, data: () => plain[r.id] })), metadata: { fromCache: false } }); }
            }
          } catch (e) {
            if (!live) return;
            if (!delivered) { stop(); fail(e.code ? e : err('unavailable', e.message)); return; }
          } finally { busy = false; }
          if (again && live) setTimeout(read, again);
        };
        const wake = () => { if (document.visibilityState === 'visible') read(); };
        const stop = () => { live = false; clearInterval(timer); document.removeEventListener('visibilitychange', wake); root.removeEventListener('online', wake); };
        document.addEventListener('visibilitychange', wake);
        root.addEventListener('online', wake);
        timer = setInterval(wake, 60000);
        read();
        return stop;
      },
    };
  }

  // ---------------------------------------------------------------- cópias de segurança
  const downloads = {
    async save({ filename, data, type }) {
      const file = new File([data], filename, { type: type || 'application/json' });
      const iosApp = navigator.standalone === true;   // no iPhone, a app instalada guarda melhor pela folha de partilha
      if (iosApp && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === 'AbortError') throw err('declined'); }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    },
  };

  // ---------------------------------------------------------------- entrar e criar conta
  function explain(e) {
    const c = String((e && e.code) || ''), m = String((e && e.message) || '');
    if (c === 'invalid_credentials' || /invalid login credentials/i.test(m)) return 'O email ou a palavra-passe não estão certos.';
    if (c === '28P01') return 'O email, a palavra-passe ou o código não estão certos.';
    if (c === 'sem-cifra') return 'Este navegador não consegue cifrar os dados. Atualiza-o ou abre a app noutro.';
    if (c === '23505') return 'Esta conta já foi configurada noutro dispositivo. Entra outra vez.';
    if (c === 'user_already_exists' || c === 'email_exists') return 'Já existe uma conta com este email. Usa «Entrar».';
    if (c === 'weak_password') return 'Essa palavra-passe é fácil de adivinhar. Escolhe outra.';
    if (c === 'same_password') return 'A palavra-passe nova tem de ser diferente da atual.';
    if (c === 'email_not_confirmed') return 'A conta existe, mas falta confirmar o email.';
    if (/rate_limit/.test(c) || (e && e.status === 429)) return 'Demasiadas tentativas. Espera uns minutos.';
    if (c === 'signup_disabled') return 'A criação de contas está fechada de momento.';
    if (/database error|sem convite/i.test(m)) return 'Este email ainda não tem convite. Pede a quem te enviou o link para o adicionar.';
    return 'Não consegui ligar ao servidor. Confirma a internet e tenta outra vez.';
  }
  const rpc = async (name, args) => { const r = await sb.rpc(name, args); if (r.error) throw r.error; return r.data; };
  /** Mostra um código novo e só avança depois de a pessoa provar que o guardou. */
  function showCode(box, title, done) {
    const code = newCode();
    box.innerHTML = `<div class="gate-in"><h1>${title}</h1>
      <p>Os teus dados são cifrados neste dispositivo. <b>Se perderes a palavra-passe, só este código os recupera.</b> Ninguém o pode reenviar, nem quem gere a app.</p>
      <p class="code" id="r-code">${code}</p>
      <div class="actions"><button class="btn" type="button" id="r-copy">Copiar</button><button class="btn" type="button" id="r-file">Guardar em ficheiro</button></div>
      <p class="muted small">Guarda-o fora do telemóvel ou no gestor de palavras-passe.</p>
      <form id="r-form"><label class="fld"><span>Para confirmar, escreve os últimos 4 caracteres</span><input class="in" id="r-last" autocomplete="off" autocapitalize="characters" maxlength="4" required></label>
      <p class="note warn" id="r-msg" role="alert" hidden></p>
      <button class="btn pri wide" type="submit">Já guardei o código</button></form></div>`;
    const say = t => { const p = box.querySelector('#r-msg'); p.textContent = t; p.hidden = !t; };
    box.querySelector('#r-copy').onclick = async ev => { try { await navigator.clipboard.writeText(code); ev.target.textContent = 'Copiado'; } catch (e) { say('Não consegui copiar. Seleciona o código e copia-o tu.'); } };
    box.querySelector('#r-file').onclick = () => downloads.save({ filename: 'caderno-codigo-de-recuperacao.txt', data: 'Caderno de Despesas: código de recuperação\nConta: ' + (me && me.email) + '\n\n' + code + '\n', type: 'text/plain' }).catch(() => {});
    box.querySelector('#r-form').onsubmit = async ev => {
      ev.preventDefault();
      if (cleanCode(box.querySelector('#r-last').value) !== code.slice(-4)) return say('Não corresponde ao fim do código.');
      const b = ev.target.querySelector('[type=submit]'); b.disabled = true; say('');
      try { await done(code); } catch (e) { say(explain(e)); b.disabled = false; }
    };
  }
  function gate(msg) {
    if ($('#gate')) return;
    const box = document.createElement('div');
    box.id = 'gate';
    let mode = 'entrar';
    const T = {
      entrar: ['Caderno de Despesas', 'Entra para abrires o teu caderno.', 'Entrar'],
      criar: ['Caderno de Despesas', 'Usa o email para o qual recebeste o convite.', 'Criar conta'],
      recuperar: ['Recuperar o acesso', 'Precisas do código de recuperação que guardaste ao criar a conta.', 'Definir palavra-passe nova'],
    };
    const paint = keep => {
      const nova = mode !== 'entrar', [h, p, go] = T[mode];
      box.innerHTML = `<main class="gate-in"><h1>${h}</h1><p class="muted">${p}</p>
        <p class="note warn" id="g-msg" role="alert" hidden></p>
        <form id="g-form">
          <label class="fld"><span>Email</span><input class="in" type="email" name="email" autocomplete="username" autocapitalize="none" required></label>
          ${mode === 'recuperar' ? '<label class="fld"><span>Código de recuperação</span><input class="in" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>' : ''}
          <label class="fld"><span>${mode === 'recuperar' ? 'Palavra-passe nova' : 'Palavra-passe'}</span><input class="in" type="password" name="pw" autocomplete="${nova ? 'new-password' : 'current-password'}" ${nova ? `minlength="${MINPW}"` : ''} required></label>
          ${nova ? `<p class="muted small">Pelo menos ${MINPW} caracteres. É ela que protege os teus dados: usa uma longa, que não uses noutro sítio.</p>` : ''}
          ${mode === 'criar' ? '<label class="gate-ok"><input type="checkbox" name="ok" required><span>Li a <a href="privacidade.html" target="_blank" rel="noopener">informação de privacidade</a> e sei que isto é uma versão de teste.</span></label>' : ''}
          <button class="btn pri wide" type="submit">${go}</button>
        </form>
        <div>${mode === 'entrar' ? '<button class="btn ghost wide" type="button" data-m="criar">Tenho convite: criar conta</button><button class="btn ghost wide" type="button" data-m="recuperar">Esqueci-me da palavra-passe</button>' : '<button class="btn ghost wide" type="button" data-m="entrar">Já tenho conta: entrar</button>'}</div></main>`;
      if (keep) box.querySelector('[name=email]').value = keep;
      box.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { const v = box.querySelector('[name=email]').value; mode = b.dataset.m; paint(v); }; });
      $('#g-form').onsubmit = submit;
    };
    const say = t => { const p = $('#g-msg'); if (p) { p.textContent = t || ''; p.hidden = !t; } };
    async function enter(u, raw) {
      await keepKey(u.id, raw);
      ls.set(UID, JSON.stringify({ id: u.id, email: u.email }));
      // Nunca mostrar, nem por um instante, a cópia local de outra pessoa.
      if (ls.get(PRE + 'cache:u:' + u.id)) ls.set(PRE + 'last', 'u:' + u.id); else ls.del(PRE + 'last');
      location.reload();
    }
    async function submit(ev) {
      ev.preventDefault();
      const f = ev.target, b = f.querySelector('[type=submit]'), label = b.textContent;
      const email = f.email.value.trim().toLowerCase(), password = f.pw.value;
      say(''); b.disabled = true; b.textContent = 'Um momento…';
      try {
        if (!subtle) throw err('sem-cifra');
        const k = await fromPassword(email, password);
        if (mode === 'recuperar') {
          const c = await fromCode(f.code.value);
          const raw = await open(c.lock, await rpc('recuperar_ler', { p_email: email, p_prova: c.proof }), WRAP);
          await rpc('recuperar_gravar', { p_email: email, p_prova: c.proof, p_nova: k.access, p_por_senha: await seal(k.lock, raw, WRAP) });
        }
        const r = mode === 'criar' ? await sb.auth.signUp({ email, password: k.access }) : await sb.auth.signInWithPassword({ email, password: k.access });
        if (r.error) throw r.error;
        if (!r.data.session) throw err('email_not_confirmed');
        const u = r.data.user;
        if (mode === 'recuperar') await sb.auth.signOut({ scope: 'others' });
        const q = await sb.from('chaves').select('por_senha').eq('user_id', u.id);
        if (q.error) throw q.error;
        if (q.data.length) return await enter(u, await open(k.lock, q.data[0].por_senha, WRAP));
        // Conta acabada de criar (ou criada e nunca terminada): gerar a chave e o código.
        const raw = rnd(32);
        me = { id: u.id, email: u.email };
        showCode(box, 'Guarda este código', async code => {
          const c = await fromCode(code);
          await rpc('criar_chaves', { p_por_senha: await seal(k.lock, raw, WRAP), p_por_codigo: await seal(c.lock, raw, WRAP), p_prova: c.proof });
          await enter(u, raw);
        });
      } catch (e) { say(e && e.name === 'OperationError' ? 'A palavra-passe entrou, mas não abre os dados. Usa «Esqueci-me da palavra-passe» com o código de recuperação.' : explain(e)); b.disabled = false; b.textContent = label; }
    }
    document.body.append(box);
    document.body.classList.add('gated');
    if (!configured) {
      box.innerHTML = '<main class="gate-in"><h1>Falta configurar</h1><p>Preenche o ficheiro <b>config.js</b> com o endereço e a chave do teu projeto Supabase (LEIA-ME, passo 3).</p></main>';
      return;
    }
    paint(me && me.email);
    say(msg);
  }
  /** Confirma a palavra-passe e devolve a chave dos dados, por instantes, para a voltar a trancar. */
  async function unlock(password) {
    const k = await fromPassword(me.email, password);
    const a = await sb.auth.signInWithPassword({ email: me.email, password: k.access });
    if (a.error) throw a.error;
    const q = await sb.from('chaves').select('por_senha').eq('user_id', me.id);
    if (q.error) throw q.error;
    return { access: k.access, raw: await open(k.lock, q.data[0].por_senha, WRAP) };
  }

  if (sb) sb.auth.onAuthStateChange(ev => {
    if (ev === 'SIGNED_OUT' && me && !leaving) gate('A tua sessão terminou. Entra outra vez: o que está neste dispositivo não se perdeu.');
  });

  async function wipeDevice() {
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('caderno.')) localStorage.removeItem(k); } catch (e) { /* sem armazenamento */ }
    try { await idb(s => s.clear()); } catch (e) { /* sem armazenamento */ }
  }

  root.Nuvem = {
    get email() { return me && me.email; },
    minPassword: MINPW,
    explain,
    /** Verdadeiro se já há alguém com sessão neste dispositivo; senão mostra o ecrã de entrada. */
    async entrar() {
      if (!configured || !me) { gate(); return false; }
      try { keyring = await idb(s => s.get(me.id)); } catch (e) { keyring = null; }
      if (!keyring) { gate('Para abrir os teus dados neste dispositivo, entra outra vez.'); return false; }
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      return true;
    },
    async use(what) {
      if (what === 'db') return { collection };
      if (what === 'user') return { id: async () => me && me.id };
      if (what === 'downloads') return downloads;
      return null;
    },
    async mudarPalavraPasse(atual, nova) {
      const { access, raw } = await unlock(atual), k = await fromPassword(me.email, nova);
      await rpc('mudar_senha', { p_atual: access, p_nova: k.access, p_por_senha: await seal(k.lock, raw, WRAP) });
      await sb.auth.signOut({ scope: 'others' });
    },
    /** `box` recebe o ecrã do código; o antigo só deixa de servir depois de confirmares o novo. */
    async novoCodigo(password, box, done) {
      const { access, raw } = await unlock(password);
      showCode(box, 'O teu código novo', async code => {
        const c = await fromCode(code);
        await rpc('mudar_codigo', { p_atual: access, p_por_codigo: await seal(c.lock, raw, WRAP), p_prova: c.proof });
        done();
      });
    },
    async sair() {
      leaving = true;
      try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { /* sem rede: sai na mesma deste dispositivo */ }
      await wipeDevice();
      location.reload();
    },
    async apagarConta(password) {
      const a = await sb.auth.signInWithPassword({ email: me.email, password: (await fromPassword(me.email, password)).access });
      if (a.error) throw a.error;
      await rpc('apagar_conta');
      leaving = true;
      await wipeDevice();
      location.reload();
    },
  };

  if ('serviceWorker' in navigator) root.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(r => {
    // Instalada no telemóvel, a app passa dias aberta sem recarregar: procura uma versão nova sempre que volta ao ecrã.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); });
  }).catch(e => console.warn('Sem modo offline:', e.message)));
})(window);
