/* Interface do Caderno de Despesas */
{
  'use strict';
  const C = window.Core;
  const St = window.Store;

  // ---------------------------------------------------------------- utilidades
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const S = () => St.state;
  const T = () => C.todayISO();
  const now = () => Date.now();
  // Esconder valores (para mostrar a app a alguém): fica guardado só neste dispositivo.
  const HIDE_KEY = 'caderno.v1.hide';
  let hidden = (() => { try { return localStorage.getItem(HIDE_KEY) === '1'; } catch (e) { return false; } })();
  const MASK = '•••,••';
  const money = (c, o) => {
    if (!hidden) return C.formatMoney(c, o);
    const sign = c < 0 ? '−' : o && o.sign && c > 0 ? '+' : '';
    return sign + MASK + (o && o.noSymbol ? '' : '\u00a0€');
  };
  const axisMoney = v => (hidden ? '•••' : C.formatCompact(v));
  const phMoney = c => (hidden ? '•••' : C.moneyInput(c));
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  const ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>',
    chart: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
    wallet: '<path d="M4 7.5h15a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6.5A2.5 2.5 0 0 1 5.5 4H17"/><path d="M16.5 14h.01" stroke-width="3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-.5A5.5 5.5 0 0 1 8 14h2a5.5 5.5 0 0 1 5.5 5.5v.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14a5 5 0 0 1 3 4.6v1.4"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    repeat: '<path d="M17 3l3 3-3 3"/><path d="M4 12v-1a5 5 0 0 1 5-5h11"/><path d="M7 21l-3-3 3-3"/><path d="M20 12v1a5 5 0 0 1-5 5H4"/>',
    tag: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8a1.4 1.4 0 0 1 0 2l-7 7a1.4 1.4 0 0 1-2 0z"/><circle cx="8" cy="8" r="1.3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
    more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    left: '<path d="M15 18l-6-6 6-6"/>',
    right: '<path d="M9 18l6-6-6-6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20.5 20.5 16 16"/>',
    down: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    up: '<path d="M12 16V5M7 9.5l5-5 5 5M5 20h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    alert: '<path d="M12 9v4M12 16.5h.01"/><path d="M10.3 4 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    book: '<path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8.5h6"/>',
    scale: '<path d="M12 4v16M7 20h10M4 8h16"/><path d="M7 8l-3 6a3 3 0 0 0 6 0zM17 8l-3 6a3 3 0 0 0 6 0z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    minus: '<path d="M5 12h14"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1Q11.3 5 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.9 0 3.6-.6 5-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    au: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    ad: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
    hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    bolt: '<path d="M13 3 4 14h7l-1 7 9-11h-7z"/>',
  };
  Object.assign(ICONS, {
    cart: '<path d="M3 4h2l2.4 11h10.2L20 7H6"/><path d="M9 19.5h.01M17 19.5h.01" stroke-width="3"/>', fork: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.5 1.500-3.500 4-3.500 7.500V13H17"/>',
    cup: '<path d="M5 9h12v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM17 10h1.500a2.500 2.500 0 0 1 0 5H17M9 3v3M13 3v3"/>', car: '<path d="M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v2.500M17 16v2.500"/>',
    fuel: '<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3.500 20h12M7.500 8h4M14 11h2a2 2 0 0 1 2 2v3a1.500 1.500 0 0 0 3 0V9l-3-3"/>', bike: '<circle cx="6" cy="16" r="3.500"/><circle cx="18" cy="16" r="3.500"/><path d="M6 16l3.500-7h6L18 16M9.500 9l3.500 7M14.500 6H17"/>',
    wave: '<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>', pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>', plane: '<path d="M3 11l18-7-5 17-4-7z"/>', bed: '<path d="M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', laptop: '<path d="M5 5h14v10H5zM2.500 19h19"/>', cap: '<path d="M2.500 9.500 12 5l9.500 4.500L12 14zM6.500 11.500V16c3 2.500 8 2.500 11 0v-4.500"/>',
    heart: '<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 20 9.200C20 15 12 20 12 20z"/>', pill: '<path d="M6 13l7-7a3.500 3.500 0 0 1 5 5l-7 7a3.500 3.500 0 0 1-5-5zM9.500 9.500l5 5"/>', scissors: '<circle cx="6" cy="7" r="2.500"/><circle cx="6" cy="17" r="2.500"/><path d="M8 8.500 20 17M8 15.500 20 7"/>',
    bag: '<path d="M5 8h14l1 13H4zM8.500 8V6.500a3.500 3.500 0 0 1 7 0V8"/>', shirt: '<path d="M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>', gift: '<path d="M4 9h16v4H4zM5.500 13v7h13v-7M12 9v11M12 9c-5 0-5-5-2-5 1.500 0 2 2 2 5zM12 9c5 0 5-5 2-5-1.500 0-2 2-2 5z"/>',
    bank: '<path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>', doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>', paw: '<path d="M8 17c0-3 2-5 4-5s4 2 4 5-2 3-4 3-4 0-4-3z"/><path d="M5.500 11h.01M9 7h.01M15 7h.01M18.500 11h.01" stroke-width="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', pad: '<path d="M7 8h10a4 4 0 0 1 4 4v2a3 3 0 0 1-5.500 1.500h-7A3 3 0 0 1 3 14v-2a4 4 0 0 1 4-4zM8 10.500v3M6.500 12h3"/>', film: '<path d="M4 5h16v14H4zM8 5v14M16 5v14M4 9.500h4M4 14.500h4M16 9.500h4M16 14.500h4"/>',
    music: '<circle cx="7" cy="17.500" r="2.500"/><circle cx="17" cy="15.500" r="2.500"/><path d="M9.500 17.500V6l10-2v11.500"/>', case: '<path d="M3.500 8h17v11h-17zM9 8V5h6v3M3.500 13h17"/>', cash: '<path d="M3 7h18v10H3z"/><circle cx="12" cy="12" r="2.500"/>', box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
    bulb: '<path d="M9 17a6 6 0 1 1 6 0v1.500H9zM10 21h4"/>', card: '<path d="M3 6h18v12H3zM3 10h18M7 15h3"/>', pig: '<circle cx="12" cy="12" r="9"/><path d="M15.500 9a4.200 4.200 0 1 0 0 6M7 11h5.500M7 13h5.500"/>', glass: '<path d="M6 4h12l-1.500 6a4.600 4.600 0 0 1-9 0zM12 14v6M8.500 20h7"/>', star: '<path d="M12 4l2.400 5 5.600.700-4 3.900 1 5.400-5-2.600-5 2.600 1-5.400-4-3.900 5.600-.700z"/>',
  });
  const ic = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  // ---------------------------------------------------------------- consultas
  const acc = id => S().accounts.find(a => a.id === id);
  const cat = id => S().categories.find(c => c.id === id);
  const subOf = (c, sid) => (c && sid ? c.subs.find(s => s.id === sid) : null);
  const fr = id => S().friends.find(f => f.id === id);
  const tagOf = id => S().tags.find(t => t.id === id);
  const cardOf = id => C.cardOf(S(), id);
  const accName = id => { const a = acc(id); return a ? a.name : 'Conta apagada'; };
  const frName = id => { const f = fr(id); return f ? f.name : 'Amigo apagado'; };
  const catLabel = (cid, sid) => { const c = cat(cid); if (!c) return 'Sem categoria'; const s = subOf(c, sid); return c.name + (s ? ' › ' + s.name : ''); };
  // O emoji continua a ser o que se guarda (as outras versões da app e as cópias entendem-no); no ecrã aparece como ícone, com a cor do assunto.
  const TILE = { '🛒': 'cart verde', '🍽': 'fork laranja', '☕': 'cup laranja', '🍻': 'glass roxo', '🎉': 'star roxo', '🚗': 'car azul', '⛽': 'fuel azul', '🚴': 'bike ciano', '🏊': 'wave ciano', '🏃': 'pulse ciano', '✈': 'plane azul', '🏨': 'bed azul', '📱': 'phone roxo', '💻': 'laptop ciano', '🎓': 'cap ciano', '📚': 'book ciano', '🩺': 'heart castanho', '💊': 'pill castanho', '💈': 'scissors castanho', '🛍': 'bag rosa', '👕': 'shirt rosa', '🎁': 'gift rosa', '🏦': 'bank cinza', '🧾': 'doc cinza', '🏠': 'home ciano', '🐶': 'paw castanho', '👶': 'user rosa', '🎮': 'pad roxo', '🎬': 'film roxo', '🎵': 'music roxo', '💼': 'case verde', '💸': 'cash verde', '📦': 'box laranja', '🎯': 'target verde', '❓': 'tag cinza', '💡': 'bulb laranja',
    '💶': 'cash cinza', '💳': 'card cinza', '🐷': 'pig cinza', '💰': 'pig cinza', '🪙': 'pig laranja', '📈': 'trend azul', '🧺': 'chart verde', '🏛': 'bank ciano', '🏖': 'wave rosa', '🤖': 'gear roxo' };
  /** Quadrado com o ícone de um emoji conhecido, com o próprio emoji (os que escolheste tu) ou com um desenho dado. */
  function tile(emoji, svg, plain) {
    const k = (TILE[String(emoji || '').replace(/\uFE0F/g, '')] || (emoji ? '' : 'tag cinza')).split(' ');
    return svg || k[0] ? `<span class="ico${svg || plain ? '' : ' k-' + k[1]}">${svg || ic(k[0])}</span>` : `<span class="ico">${esc(emoji)}</span>`;
  }
  const catIco = cid => tile((cat(cid) || {}).emoji);
  const accIco = a => tile((a && a.emoji) || '🏦', '', true);
  const incIco = () => `<span class="ico k-in">${ic('ad')}</span>`;
  const liveAccounts = keepId => S().accounts.filter(a => !a.archived || a.id === keepId);
  const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0));

  // ---------------------------------------------------------------- vistas
  const VIEWS = {
    inicio: { t: 'Início', i: 'home' }, contas: { t: 'Contas', i: 'wallet' }, gastos: { t: 'Gastos', i: 'chart' }, movimentos: { t: 'Movimentos', i: 'list' }, planear: { t: 'Planear', i: 'cal' }, mais: { t: 'Mais', i: 'more' },
    investimentos: { t: 'Investimentos', i: 'trend' }, amigos: { t: 'Quem me deve', i: 'users' }, etiquetas: { t: 'Etiquetas', i: 'hash' }, categorias: { t: 'Categorias', i: 'tag' }, definicoes: { t: 'Definições', i: 'gear' },
  };
  const NAV = ['inicio', 'movimentos', 'planear', 'mais'];
  /** Em que lugar da barra fica cada secção. */
  const navOf = v => (NAV.includes(v) ? v : v === 'contas' || v === 'gastos' ? 'inicio' : 'mais');
  // Endereços das secções que se juntaram: quem os tinha guardado continua a chegar lá.
  const OLD = { resumo: ['gastos'], orcamentos: ['planear', 'orcamentos'], subscricoes: ['planear', 'fixas'], recorrentes: ['planear', 'fixas'] };
  const ui = { invBy: 'tipo', view: 'inicio', month: C.monthKey(C.todayISO()), year: C.todayISO().slice(0, 4), period: 'mes', accId: null, q: '', ftype: 'todos', facc: '', fcat: '', ftag: '', fmonth: '', shown: 0, open: {}, catTab: 'despesa', part: 'previsao', fix: '', what: '', gAcc: '', calDay: 0 };

  /** O que está a seguir ao # num endereço: a secção e, em Contas, a conta aberta («contas/id»). */
  const hashOf = url => new URL(url).hash.slice(1) || 'inicio';
  function readHash() {
    const h = hashOf(location.href).split('/')[0];
    if (OLD[h]) { if (OLD[h][1]) ui.part = OLD[h][1]; history.replaceState(history.state, '', '#' + OLD[h][0]); return OLD[h][0]; }
    return VIEWS[h] ? h : 'inicio';
  }
  function hashAcc() {
    const id = hashOf(location.href).split('/')[1];
    try { return id ? decodeURIComponent(id) : null; } catch (e) { return null; }
  }
  function go(v, id) {
    if (!VIEWS[v]) v = 'inicio';
    const h = id ? v + '/' + encodeURIComponent(id) : v;
    if (hashOf(location.href) !== h) { move(h); return; }
    arrive();
    render(true);
  }
  /** Ao mudar de secção as listas voltam a ficar curtas. */
  function arrive() { ui.view = readHash(); ui.accId = ui.view === 'contas' ? hashAcc() : null; ui.shown = 0; }

  /* O gesto de voltar. Com um painel aberto há uma entrada a mais no histórico (held): voltar fecha o painel,
     em vez de sair do ecrã e deitar fora o que escreveste. Cada entrada sabe de onde veio (from). */
  const back = { held: false, leaving: false, next: null, native: false };
  const places = new Map();   // onde ia a lista de cada ecrã, para o reencontrares ao voltar
  history.scrollRestoration = 'manual';
  if (!history.state || history.state.sheet) history.replaceState({ from: null }, '');
  function hold() {
    if (back.held || back.leaving) return;
    try { history.pushState({ sheet: true }, ''); back.held = true; } catch (e) { /* o navegador limita quantas entradas se criam: o painel abre na mesma */ }
  }
  /** Fechado o último painel, tira a entrada a mais. Espera um instante: muitas vezes abre-se logo outro, ou muda-se de ecrã. */
  function release() {
    setTimeout(() => {
      if (stack.length || !back.held) return;
      back.held = false; back.leaving = true;
      history.back();
    }, 0);
  }
  function move(h) {
    if (back.leaving) { back.next = h; return; }
    if (back.held) { back.held = false; location.replace('#' + h); } else location.hash = h;
  }
  window.addEventListener('popstate', e => {
    back.native = !!e.hasUAVisualTransition;
    if (back.leaving) {
      const h = back.next;
      back.leaving = false; back.next = null;
      if (h) move(h); else if (stack.length) hold();
      return;
    }
    if (!back.held || !stack.length || (e.state && e.state.sheet)) return;
    back.held = false;
    const top = stack[stack.length - 1];
    if (top.dirty || stack.length > 1) hold();
    top.dismiss();
  });
  /** Profundidade de um ecrã: secção da barra, secção dentro dela, conta aberta. */
  const depth = h => { const [v, id] = h.split('/'); return id ? 2 : navOf(v) === v ? 0 : 1; };
  window.addEventListener('hashchange', e => {
    const from = hashOf(e.oldURL), to = hashOf(e.newURL), fresh = !history.state;
    places.set(from, { y: window.scrollY, shown: ui.shown });
    if (fresh) history.replaceState({ from }, '');
    closeAll();
    arrive();
    const at = !fresh && places.get(to);
    if (at) ui.shown = at.shown;
    render(true);
    if (at) window.scrollTo(0, at.y);
    if (!back.native && !calm.matches) enter(Math.sign(depth(to) - depth(from)));   // native: o navegador já animou o gesto
    back.native = false;
  });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE = 'cubic-bezier(.16,1,.3,1)';
  /** O ecrã novo entra do lado para onde se anda (1 para dentro, -1 para fora, 0 ao lado). Só o conteúdo se mexe.
      Não usa startViewTransition: enquanto dura, o navegador ignora os toques. */
  function enter(dir) {
    const main = $('#main');
    main.getAnimations().forEach(a => a.cancel());
    main.animate({ opacity: [0, 1], translate: [dir * 28 + 'px 0', '0 0'] }, { duration: 220, easing: EASE });
  }

  // ---------------------------------------------------------------- desenho geral
  let observers = [];
  let renderQueued = false;
  function queueRender() { if (renderQueued) return; renderQueued = true; requestAnimationFrame(() => { renderQueued = false; render(false); }); }

  function applyTheme() {
    const th = S() ? S().settings.theme : 'auto';
    if (th === 'claro' || th === 'escuro') document.documentElement.dataset.mode = th;
    else delete document.documentElement.dataset.mode;
  }
  const BOOT = { top: $('#top').innerHTML, main: $('#main').innerHTML };   // o esqueleto que vem no index.html
  function render(nav) {
    $('#side').innerHTML = sideHTML();
    $('#bottom').innerHTML = bottomHTML();
    if (!S()) {
      for (const k in BOOT) if ($('#' + k).innerHTML !== BOOT[k]) $('#' + k).innerHTML = BOOT[k];
      return;
    }
    applyTheme();
    $('#top').innerHTML = topHTML();
    renderMain(nav);
  }
  function renderMain(nav) {
    observers.forEach(o => o.disconnect());
    observers = [];
    const main = $('#main');
    const ae = document.activeElement;
    const keep = !nav && ae && ae.id && main.contains(ae) ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
    const y = window.scrollY;
    const openDetails = nav ? [] : $$('details[id]', main).filter(x => x.open).map(x => x.id);
    const fn = VIEW_FN[ui.view] || vInicio;
    main.innerHTML = versionNotice() + fn();
    for (const id of openDetails) { const x = document.getElementById(id); if (x) x.open = true; }
    if (AFTER[ui.view]) AFTER[ui.view]();
    if (nav) window.scrollTo(0, 0); else window.scrollTo(0, y);
    if (keep) {
      const el = document.getElementById(keep.id);
      if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(keep.s, keep.e); } catch (e) { /* campo sem seleção */ } }
    }
  }

  function syncInfo() {
    const st = St.status;
    const map = {
      ok: ['ok', 'Guardado', 'Tudo guardado na tua conta, cifrado.'],
      'a-guardar': ['busy', 'A guardar…', 'A enviar as últimas alterações para a nuvem. Já estão guardadas neste dispositivo.'],
      'a-ligar': ['busy', 'A ligar…', 'A ligar à tua conta.'],
      'sem-ligacao': ['warn', 'Sem ligação', 'Não consigo chegar à nuvem agora. Está tudo guardado neste dispositivo e envio assim que houver ligação.'],
      erro: ['bad', 'Erro', st.error || 'Não consegui gravar na nuvem. Está tudo guardado neste dispositivo.'],
      local: ['warn', 'Só neste dispositivo', st.msg || 'A app não está ligada à tua conta: os dados ficam só neste navegador. Faz cópias de segurança com frequência.'],
    };
    return map[st.sync] || map['a-ligar'];
  }
  function syncPill() {
    const [cls, label] = syncInfo();
    return `<button class="sync s-${cls}" data-act="sync-info" aria-label="Estado da gravação: ${esc(label)}"><i></i><span>${esc(label)}</span></button>`;
  }
  function monthSwitch() {
    const k = ui.month;
    const cur = C.monthKey(T());
    return `<div class="msw" role="group" aria-label="Mês">
      <button class="icon-btn" data-act="mprev" aria-label="Mês anterior">${ic('left')}</button>
      <button class="mlabel" data-act="mtoday" ${k === cur ? 'aria-current="date"' : ''} title="Voltar ao mês atual"><span class="full">${esc(C.monthName(k))} ${k.slice(0, 4)}</span><span class="short">${esc(C.monthShort(k))} ${k.slice(2, 4)}</span></button>
      <button class="icon-btn" data-act="mnext" aria-label="Mês seguinte">${ic('right')}</button></div>`;
  }
  function yearSwitch() {
    const cur = T().slice(0, 4);
    return `<div class="msw" role="group" aria-label="Ano">
      <button class="icon-btn" data-act="yprev" aria-label="Ano anterior">${ic('left')}</button>
      <button class="mlabel" data-act="ytoday" ${ui.year === cur ? 'aria-current="date"' : ''} title="Voltar ao ano atual">${esc(ui.year)}</button>
      <button class="icon-btn" data-act="ynext" aria-label="Ano seguinte">${ic('right')}</button></div>`;
  }
  function topHTML() {
    const a = ui.view === 'contas' && acc(ui.accId), up = a ? 'contas' : navOf(ui.view) !== ui.view ? navOf(ui.view) : '';
    const main = C.mainAccount(S());
    const title = a ? a.name : VIEWS[ui.view].t;
    const eye = `<button class="icon-btn eye" data-act="hide-toggle" aria-pressed="${hidden}" aria-label="${hidden ? 'Mostrar valores' : 'Esconder valores'}" title="${hidden ? 'Mostrar valores' : 'Esconder valores'}">${ic(hidden ? 'eyeoff' : 'eye')}</button>`;
    return `${up ? `<button class="icon-btn up${a ? '' : ' phone'}" data-act="up" data-v="${up}" aria-label="Voltar a ${VIEWS[up].t}">${ic('left')}</button>` : ''}<h1 class="tb-title">${esc(ui.view === 'inicio' && main ? main.name : title)}</h1>${eye}${syncPill()}`;
  }
  function bottomHTML() {
    const b = v => `<button data-act="go" data-v="${v}" ${navOf(ui.view) === v ? 'aria-current="page"' : ''}>${ic(VIEWS[v].i)}<span>${VIEWS[v].t}</span></button>`;
    return b('inicio') + b('movimentos') + `<button class="fab" data-act="new">${ic('plus')}<span>Novo</span></button>` + b('planear') + b('mais');
  }
  const CMD_KEY = /Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
  /** Menu do computador: há espaço para as secções todas, por isso não precisa do «Mais». */
  function sideHTML() {
    const item = (act, i, t, on) => `<button class="side-i" ${act} ${on ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></button>`;
    const go = v => item(`data-act="go" data-v="${v}"`, VIEWS[v].i, VIEWS[v].t, ui.view === v);
    return `<p class="side-t">Caderno</p>
      <button class="btn pri" data-act="new" aria-keyshortcuts="n">${ic('plus')}Novo<kbd aria-hidden="true">N</kbd></button>
      <button class="side-i" data-act="cmd" aria-keyshortcuts="Control+K Meta+K">${ic('search')}<span>Procurar</span><kbd aria-hidden="true">${CMD_KEY}</kbd></button>
      <nav aria-label="Secções">${['inicio', 'movimentos', 'contas', 'gastos', 'planear'].map(go).join('')}<hr>${['investimentos', 'amigos', 'etiquetas', 'categorias'].map(go).join('')}<hr>${item('data-act="import-pdf"', 'book', 'Importar extrato')}${go('definicoes')}</nav>`;
  }

  // ---------------------------------------------------------------- linhas de movimento
  function movInfo(m, ctxAcc) {
    const c = cat(m.categoryId);
    const sub = subOf(c, m.subId);
    let ico = catIco(m.categoryId), title, parts = [], sign = 0, cls = '', amt = m.amount, where = '';
    const kindName = sub ? sub.name : c ? c.name : 'Sem categoria';
    switch (m.type) {
      case 'despesa':
        title = m.place || (c ? c.name : 'Despesa');
        parts.push(m.place ? kindName : (sub ? sub.name : ''));
        where = m.paidByFriendId ? 'pago por ' + frName(m.paidByFriendId) : accName(m.accountId);
        if (m.splits.length) parts.push('a tua parte ' + money(C.myShare(m)));
        sign = -1;
        break;
      case 'receita':
        title = m.place || (c ? c.name : 'Receita');
        parts.push(m.place ? kindName : (sub ? sub.name : ''));
        where = accName(m.accountId);
        sign = 1; cls = 'pos'; ico = incIco();
        break;
      case 'reembolso':
        title = m.place || (c ? c.name : 'Reembolso');
        parts.push('reembolso, ' + kindName);
        where = accName(m.accountId);
        sign = 1; cls = 'pos';
        break;
      case 'transferencia': {
        ico = tile('', ic('swap'));
        title = accName(m.accountId) + ' → ' + accName(m.toAccountId);
        const f = acc(m.accountId), t = acc(m.toAccountId);
        parts.push(f && t && f.group === 'dia' && t.group === 'invest' ? 'investido' : f && t && f.group === 'invest' && t.group === 'dia' ? 'retirado do investimento' : cardOf(m.toAccountId) ? 'pagamento do cartão' : 'transferência');
        sign = ctxAcc ? (ctxAcc === m.toAccountId ? 1 : -1) : 0;
        cls = 'mute';
        break;
      }
      case 'divida':
        ico = tile('', ic('users'));
        title = C.DEBT_LABEL[m.debtType] + ': ' + frName(m.friendId);
        if (C.OLD_DEBTS.includes(m.debtType)) { parts.push('dívida de antes da app, não mexe em contas'); sign = 0; }
        else { where = accName(m.accountId); sign = m.debtType === 'emprestei' || m.debtType === 'devolvi' ? -1 : 1; }
        cls = 'mute';
        break;
      case 'acerto':
        ico = tile('', ic('scale'));
        title = 'Acerto de saldo';
        where = accName(m.accountId);
        sign = (m.amount || 0) >= 0 ? 1 : -1;
        amt = Math.abs(m.amount || 0);
        cls = 'mute';
        break;
    }
    if (m.status === 'pendente') parts.unshift('por confirmar');
    if (m.status === 'ok' && C.beforeStart(S(), m)) parts.push('antes do saldo inicial');
    if (m.fxCurrency) parts.push(C.formatFx(m.fxAmount, m.fxCurrency));
    for (const tid of m.tags) { const tg = tagOf(tid); if (tg) parts.push('#' + tg.name); }
    if (m.subscriptionId) parts.push('subscrição');
    if (m.note && m.note !== 'Subscrição') parts.push(m.note);
    const amount = amt == null ? 'por definir' : (sign < 0 ? '−' : sign > 0 ? '+' : '') + money(amt);
    if (ctxAcc && m.accountId === ctxAcc && m.type !== 'transferencia') where = '';
    return { ico, title, sub: parts.filter(Boolean).join(', '), amount, cls, where };
  }
  function movRow(m, ctxAcc, dated) {
    const i = movInfo(m, ctxAcc);
    const sub = [dated ? dayName(m.date) : '', i.sub].filter(Boolean).join(', ');
    return `<button class="row${m.status === 'pendente' ? ' pend' : ''}" data-act="edit-mov" data-id="${esc(m.id)}">
      ${i.ico}
      <span class="mt"><span class="t">${esc(i.title)}</span>${sub ? `<span class="s">${esc(sub)}</span>` : ''}</span>
      <span class="amt num ${i.cls}"><span>${esc(i.amount)}</span>${i.where ? `<small>${esc(i.where)}</small>` : ''}</span></button>`;
  }
  function dayGroups(list) {
    const g = [];
    let cur = null;
    for (const m of list) {
      if (!cur || cur.date !== m.date) { cur = { date: m.date, items: [], spent: 0 }; g.push(cur); }
      cur.items.push(m);
      if (m.status === 'ok') { if (m.type === 'despesa') cur.spent += C.myShare(m); else if (m.type === 'reembolso') cur.spent -= m.amount || 0; }
    }
    return g;
  }
  function movList(list, ctxAcc) {
    return `<div class="dlist">${dayGroups(list).map(g => `<div class="dg"><p class="dh"><b>${esc(dayName(g.date))}</b>${g.spent ? `<span class="num">${esc(money(-g.spent))}</span>` : ''}</p>${g.items.map(m => movRow(m, ctxAcc)).join('')}</div>`).join('')}</div>`;
  }
  /** Os primeiros dias da lista e um botão para ver mais: o caderno todo de uma vez ficava lento. */
  const PAGE = 60;
  function movPage(list, ctxAcc) {
    const max = PAGE + ui.shown;
    let end = Math.min(max, list.length);
    while (end < list.length && list[end].date === list[end - 1].date) end++;   // nunca corta um dia a meio
    return movList(list.slice(0, end), ctxAcc) + (end < list.length ? `<button class="btn wide more" data-act="show-more">Mostrar dias anteriores</button>` : '');
  }
  const empty = (text, btn) => `<div class="empty"><p>${text}</p>${btn || ''}</div>`;

  // ---------------------------------------------------------------- avisos do Início
  function backupAgeDays() {
    const s = S();
    if (!s || !s.settings.lastBackupAt) return null;
    return (now() - s.settings.lastBackupAt) / 86400000;
  }
  function backupNotice() {
    const s = S();
    if (!s.movements.length) return '';
    const age = backupAgeDays();
    if (age != null && age <= 7) return '';
    if (age == null) {
      const first = Math.min(...s.movements.map(m => m.createdAt || now()));
      if (now() - first < 7 * 86400000) return '';
    }
    const text = age == null ? 'Ainda não fizeste nenhuma <b>cópia de segurança</b>.' : `A tua última <b>cópia de segurança</b> tem ${Math.floor(age)} dias.`;
    return `<div class="note warn">${ic('alert', 'ni')}<p>${text} Os dados estão na nuvem, mas uma cópia tua é a melhor garantia.</p><button class="btn sm" data-act="export">${ic('down')}Fazer cópia</button></div>`;
  }
  function syncNotice() {
    const st = St.status;
    if (st.sync === 'local' || st.sync === 'erro') return `<div class="note ${st.sync === 'erro' ? 'crit' : 'warn'}">${ic('alert', 'ni')}<p>${esc(syncInfo()[2])}</p></div>`;
    if (!st.cacheOk) return `<div class="note warn">${ic('alert', 'ni')}<p>Este navegador não deixa guardar a cópia local. A nuvem continua a funcionar, mas faz cópias de segurança.</p></div>`;
    return '';
  }
  function versionNotice() {
    if (!ui.newVersion) return '';
    return `<div class="wrap"><div class="note" role="status">${ic('down', 'ni')}<p><b>Há uma versão nova da app.</b> Os teus dados ficam como estão.</p><button class="btn sm pri" data-act="new-version">Atualizar</button></div></div>`;
  }
  function pendingNotice() {
    const p = S().movements.filter(m => m.status === 'pendente').sort((a, b) => (a.date < b.date ? -1 : 1));
    if (!p.length) return '';
    return `<section class="sec"><h2>Por confirmar <small>${p.length}</small></h2><div class="pends">${p.map(m => {
      const i = movInfo(m);
      const src = [...S().subscriptions, ...S().recurring].find(x => x.id === (m.subscriptionId || m.recurringId));
      const ready = !C.validateMovement(S(), Object.assign({}, m, { status: 'ok' })).length;
      return `<div class="pend-card"><button class="row" data-act="edit-mov" data-id="${esc(m.id)}">${i.ico}<span class="mt"><span class="t">${esc(i.title)}</span><span class="s">${esc([dayName(m.date), src ? C.PERIOD_LABEL[src.period].toLowerCase() : '', accName(m.accountId), m.fxCurrency ? C.formatFx(m.fxAmount, m.fxCurrency) : ''].filter(Boolean).join(', '))}</span></span><span class="amt num ${i.cls}">${esc(i.amount)}</span></button>
        <div class="pend-b"><button class="btn" data-act="skip-pend" data-id="${esc(m.id)}">Saltar desta vez</button><button class="btn pri" data-act="${ready ? 'ok-pend' : 'edit-mov'}" data-id="${esc(m.id)}">${ready ? 'Confirmar' : 'Preencher'}</button></div></div>`;
    }).join('')}</div></section>`;
  }
  function welcomeNotice() {
    const s = S();
    if (s.movements.length || s.accounts.some(a => a.initial)) return '';
    return `<div class="note">${ic('wallet', 'ni')}<p><b>Começa pelas tuas contas.</b> Indica quanto tens hoje em cada uma e apaga ou junta as que quiseres.</p><button class="btn sm" data-act="go" data-v="contas">Ver contas</button></div>`;
  }
  function recurringNotice() {
    const r = S().recurring.filter(x => x.active && !x.day);
    if (!r.length) return '';
    return `<div class="note">${ic('repeat', 'ni')}<p><b>${esc(r.map(x => x.name).join(' e '))}</b> ainda ${r.length === 1 ? 'não tem' : 'não têm'} dia definido. Indica o dia (e o valor, se for fixo) para aparecerem por confirmar todos os meses.</p><button class="btn sm" data-act="plan" data-v="fixas">Configurar</button></div>`;
  }
  function friendRow(f, bal) {
    const txt = bal > 0 ? 'deve-te' : bal < 0 ? 'deves-lhe' : 'contas certas';
    return `<button class="row" data-act="open-friend" data-id="${esc(f.id)}"><span class="ico let">${esc(f.name.slice(0, 1).toUpperCase())}</span><span class="mt"><span class="t">${esc(f.name)}</span><span class="s">${txt}</span></span><span class="amt num ${bal < 0 ? 'neg' : bal > 0 ? 'pos' : 'mute'}">${bal ? esc(money(Math.abs(bal))) : ''}</span></button>`;
  }
  function budgetRow(b) {
    const pctW = b.limit ? Math.min(100, (b.spent / b.limit) * 100) : 0;
    const yr = b.budget.period === 'anual';
    const left = b.limit == null ? 'sem limite' : b.remaining < 0 ? money(-b.remaining) + ' a mais' : 'sobram ' + money(b.remaining);
    return `<button class="rank" data-act="edit-budget" data-id="${esc(b.budget.id)}">${catIco(b.budget.categoryId)}<span class="rk-b"><span class="rk-h"><span class="nm">${esc(catLabel(b.budget.categoryId, b.budget.subId))}</span><span class="v num mr-s ${b.level}">${esc(left)}</span></span>
      ${b.limit == null ? '' : `<span class="bar ${b.level}"><i style="width:${hidden ? 0 : pctW.toFixed(1)}%"></i></span>`}
      <span class="meta">${b.level === 'aviso' ? '<b>Atenção:</b> ' : ''}${esc(money(b.spent))}${b.limit != null ? ' de ' + esc(money(b.limit)) + (yr ? ' por ano' : '') + ' (' + C.formatPct(b.pct) + ')' : ''}</span></span></button>`;
  }
  // ---------------------------------------------------------------- saldo e o que está marcado para os próximos dias
  const AHEAD = 14;
  const forecast = a => C.balanceLine(S(), a.id, T(), 0, AHEAD);
  const dayMonth = iso => +iso.slice(8) + ' ' + C.monthShort(iso.slice(0, 7));
  const longDay = iso => +iso.slice(8) + ' de ' + C.monthName(iso.slice(0, 7));
  const dayName = iso => { const n = C.daysBetween(T(), iso); return n === 0 ? 'Hoje' : n === -1 ? 'Ontem' : n === 1 ? 'Amanhã' : C.formatDayHeader(iso) + (iso.slice(0, 4) !== T().slice(0, 4) ? ' de ' + iso.slice(0, 4) : ''); };
  const planTitle = (x, id) => (x.m.type === 'transferencia' ? x.m.place || (x.cardId && id !== x.cardId ? 'Pagar ' + accName(x.cardId) : id === x.m.toAccountId ? 'De ' + accName(x.m.accountId) : 'Para ' + accName(x.m.toAccountId)) : movInfo(x.m, id).title);
  /** Saldo e os dois botões, no Início e dentro de uma conta. */
  function balBlock(a) {
    const s = S(), sum = C.balanceSummary(s, T()), card = cardOf(a.id), b = card ? -sum.byAccount[a.id] : sum.byAccount[a.id], v = money(card ? Math.abs(b) : b);
    const diff = sum.dia - C.balanceSummary(s, C.addDays(T(), -1)).dia;   // só o dia a dia: a poupança e os investimentos ficam de fora
    const btn = (view, t, txt) => `<button class="btn" data-act="go" data-v="${view}">${t}<small class="num">${esc(txt)}</small></button>`;
    return `<section class="bal" aria-label="Saldo: ${esc(a.name)}">
      <p class="bal-v num${v.length > 11 ? ' long' : ''}${b < 0 && !card ? ' neg' : ''}">${esc(v)}</p>
      ${card ? `<p class="muted">${b > 0 ? 'em dívida' : b < 0 ? 'a teu favor' : 'sem dívida'}</p>` : ''}
      ${ui.view === 'contas' && ui.accId ? '' : `<div class="bal-b">${btn('contas', 'Contas', money(sum.total) + ' no total')}${btn('gastos', 'Gastos', money(C.monthTotals(s, C.monthKey(T())).spent) + ' este mês')}</div>
      <p class="bal-d"><span>Disponível<small>desde ontem</small></span><span class="num">${esc(money(sum.dia))}<small class="${diff > 0 ? 'pos' : ''}">${diff ? esc(money(diff, { sign: true })) : 'sem mudança'}</small></span></p>`}
    </section>`;
  }
  const PER = p => (p ? C.PERIOD_LABEL[p] : '');
  /** Uma linha do que está marcado. `after` é o saldo depois dela, na Previsão. */
  function planRow(x, id, after) {
    const v = x.m.amount == null ? null : C.deltaIn(x.m, id);
    const act = x.movementId ? `data-act="edit-mov" data-id="${esc(x.movementId)}"` : x.cardId ? `data-act="open-acc" data-id="${esc(x.cardId)}"` : `data-act="edit-fix" data-coll="${x.subscriptionId ? 'subscriptions' : 'recurring'}" data-id="${esc(x.subscriptionId || x.recurringId)}"`;
    const late = x.movementId && x.date <= T();
    const when = x.date <= T() || C.daysBetween(T(), x.date) === 1 ? dayName(x.date) : C.weekday(x.date).slice(0, 3) + ', ' + dayMonth(x.date);
    return `<button class="row" ${act}>${movInfo(x.m, id).ico}<span class="mt"><span class="t">${esc(planTitle(x, id))}</span><span class="s">${esc([when[0].toUpperCase() + when.slice(1), late ? 'por confirmar' : PER(x.period).toLowerCase()].filter(Boolean).join(', '))}</span></span><span class="amt num ${v > 0 ? 'pos' : ''}"><span>${v == null ? 'por definir' : esc(money(v, { sign: true }))}</span>${after == null ? '' : `<small>${esc(money(after))}</small>`}</span></button>`;
  }

  // ---------------------------------------------------------------- Início
  function vInicio() {
    const s = S(), a = C.mainAccount(s);
    if (!a) return `<div class="wrap">${empty('Ainda não tens contas.', `<button class="btn pri" data-act="new-acc">${ic('plus')}Nova conta</button>`)}</div>`;
    const todo = syncNotice() + backupNotice() + welcomeNotice() + recurringNotice();
    const next = forecast(a).next.filter(x => x.date > T()).slice(0, 3);
    const recent = s.movements.filter(m => m.status === 'ok' && m.date <= T()).sort(byDateDesc).slice(0, 5);
    return `<div class="wrap"><div class="home"><div>${balBlock(a)}
      <section class="sec"><h2>Últimos movimentos ${recent.length ? `<button class="link" data-act="go" data-v="movimentos">Ver tudo</button>` : ''}</h2>
        ${recent.length ? `<div class="rows">${recent.map(m => movRow(m, null, true)).join('')}</div>` : empty('Ainda não registaste nada.', `<button class="btn pri" data-act="new">${ic('plus')}Registar movimento</button>`)}</section>
      </div><div>
      <section class="sec"><h2>A seguir <button class="link" data-act="plan" data-v="previsao">Ver tudo</button></h2>${next.length ? `<div class="rows">${next.map(x => planRow(x, a.id)).join('')}</div>` : `<p class="muted">Nada marcado nesta conta até ${esc(longDay(C.addDays(T(), AHEAD)))}. Junta as subscrições e contas fixas em Planear.</p>`}</section>
      ${pendingNotice()}
      ${todo ? `<section class="sec todo"><h2>Para tratar</h2>${todo}</section>` : ''}
      </div></div></div>`;
  }

  // ---------------------------------------------------------------- Movimentos
  /** Diz se um movimento corresponde ao que se escreveu: nome, nota, conta, categoria ou valor. */
  function movMatcher(text) {
    const q = C.placeKey(text), byAmount = C.amountMatcher(text);
    if (!q) return () => true;
    return m => C.placeKey([m.place, m.note, catLabel(m.categoryId, m.subId), accName(m.accountId), m.toAccountId ? accName(m.toAccountId) : '', m.friendId ? frName(m.friendId) : '', m.paidByFriendId ? frName(m.paidByFriendId) : '', ...m.splits.map(x => frName(x.friendId)), ...m.tags.map(t => (tagOf(t) || {}).name || ''), m.fxCurrency || ''].join(' ')).includes(q) || !!(byAmount && [m.amount, C.myShare(m), m.fxAmount].some(byAmount));
  }
  function filteredMovements() {
    const s = S();
    const hit = movMatcher(ui.q);
    return s.movements.filter(m => {
      if (ui.fmonth && m.date.slice(0, 7) !== ui.fmonth) return false;
      if (ui.ftype !== 'todos') {
        if (ui.ftype === 'outros') { if (!['reembolso', 'divida', 'acerto'].includes(m.type)) return false; } else if (m.type !== ui.ftype) return false;
      }
      if (ui.facc && m.accountId !== ui.facc && m.toAccountId !== ui.facc) return false;
      if (ui.fcat && m.categoryId !== ui.fcat) return false;
      if (ui.ftag && !m.tags.includes(ui.ftag)) return false;
      return hit(m);
    }).sort(byDateDesc);
  }
  function movListHTML() {
    const list = filteredMovements();
    const q = ui.q.trim();
    const any = q || ui.ftype !== 'todos' || ui.facc || ui.fcat || ui.ftag || ui.fmonth;
    return list.length ? movPage(list) : any ? empty('Nenhum movimento corresponde. Procura outro nome ou valor.', '<button class="btn" data-act="clear-f">Limpar procura</button>') : empty('Ainda não há movimentos.', `<button class="btn pri" data-act="new">${ic('plus')}Registar movimento</button>`);
  }
  function vMovimentos() {
    const s = S();
    const opt = (v, cur, l) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`;
    const types = [['todos', 'Todos os tipos'], ['despesa', 'Despesas'], ['receita', 'Receitas'], ['transferencia', 'Transferências'], ['outros', 'Outros']];
    const months = [...new Set(s.movements.map(m => m.date.slice(0, 7)))].sort().reverse();
    const sel = (k, label, first, opts) => `<select class="in" data-chg="${k}" aria-label="${label}">${first ? opt('', ui[k], first) : ''}${opts}</select>`;
    return `<div class="wrap duo"><div class="filters">
        <label class="search">${ic('search')}<input id="q" class="in" type="search" placeholder="Nome ou valor, por exemplo 42" value="${esc(ui.q)}" data-inp="q" autocomplete="off" aria-label="Procurar por nome, valor ou nota"></label>
        <div class="selects">${sel('ftype', 'Tipo', '', types.map(([v, l]) => opt(v, ui.ftype, l)).join(''))}${sel('facc', 'Conta', 'Todas as contas', liveAccounts(ui.facc).map(a => opt(a.id, ui.facc, a.name)).join(''))}</div>
        <details class="tbl" id="d-filtros" ${ui.fcat || ui.ftag || ui.fmonth ? 'open' : ''}><summary>Mais filtros</summary><div class="selects">
        ${sel('fmonth', 'Mês', 'Todos os meses', months.map(k => opt(k, ui.fmonth, C.monthName(k) + ' de ' + k.slice(0, 4))).join(''))}${sel('fcat', 'Categoria', 'Todas as categorias', s.categories.map(c => opt(c.id, ui.fcat, c.name)).join(''))}${s.tags.length ? sel('ftag', 'Etiqueta', 'Todas as etiquetas', s.tags.map(t => opt(t.id, ui.ftag, '#' + t.name)).join('')) : ''}</div></details>
      </div><div id="mlist">${movListHTML()}</div></div>`;
  }

  // ---------------------------------------------------------------- Gastos
  function deltaHTML(cur, prev, upIsGood, prevName) {
    if (!prev) return `<span class="delta">sem dados de ${esc(prevName)}</span>`;
    const d = (cur - prev) / Math.abs(prev);
    if (Math.abs(d) < 0.005) return `<span class="delta">igual a ${esc(prevName)}</span>`;
    const good = d > 0 === upIsGood;
    return `<span class="delta ${good ? 'good' : 'bad'}">${C.formatPct(Math.abs(d))} ${d > 0 ? 'acima' : 'abaixo'} de ${esc(prevName)}</span>`;
  }
  let lastSeries = null;
  /** Linha com ícone, valor e barra. `act` são os atributos do botão; sem eles não se toca. */
  function barRow(o) {
    const w = Math.max(0, Math.min(100, (o.v / (o.max || 1)) * 100));
    const tag = o.act ? 'button' : 'div';
    return `<${tag} class="rank${o.act ? '' : ' static'}" ${o.act || ''}>${o.ico || ''}<span class="rk-b"><span class="rk-h"><span class="nm">${esc(o.name)}</span><span class="v num">${esc(money(o.v))}</span></span><span class="bar"><i style="width:${hidden ? 0 : w.toFixed(1)}%"></i></span>${o.meta ? `<span class="meta">${o.meta}</span>` : ''}</span></${tag}>`;
  }
  const maxOf = list => Math.max(1, ...list.map(x => x.total));
  function rankRows(rows, total, pn, keyPrefix) {
    const max = maxOf(rows);
    const pnShort = String(pn).replace(/ \(.*\)$/, '');
    return rows.filter(r => r.total !== 0).map(r => {
      const c = cat(r.catId);
      const k = keyPrefix + (r.catId || '_');
      const open = ui.open[k];
      const subs = open ? `<div class="subrank">${r.subs.filter(x => x.total).map(x => barRow({ name: x.subId ? (subOf(c, x.subId) || { name: 'Subcategoria apagada' }).name : 'Sem subcategoria', v: x.total, max })).join('')}</div>` : '';
      const meta = `${total > 0 ? (r.total > 0 && r.total / total < .005 ? '&lt;1%' : C.formatPct(r.total / total)) + ' do gasto, ' : ''}${plural(r.count, 'movimento', 'movimentos')}, ${r.prev ? esc(pnShort) + ': ' + esc(money(r.prev)) : 'nada em ' + esc(pnShort)}`;
      return `<div class="rank-wrap">${barRow({ act: `data-act="rk" data-id="${esc(k)}" aria-expanded="${!!open}"`, ico: catIco(r.catId), name: c ? c.name : 'Sem categoria', v: r.total, max, meta })}${subs}</div>`;
    }).join('');
  }
  function tagsSection(s, start, end) {
    const list = C.tagSummaries(s, start, end).filter(t => t.count && (t.spent || t.income)).sort((a, b) => b.spent - a.spent);
    if (!list.length) return '';
    const max = Math.max(1, ...list.map(t => Math.abs(t.spent)));
    return `<section class="sec"><h2>Por etiqueta</h2>${list.map(t => barRow({ act: `data-act="open-tag" data-id="${esc(t.tag.id)}"`, name: '#' + t.tag.name, v: t.spent, max, meta: plural(t.count, 'movimento', 'movimentos') + (t.income ? ', recebido ' + esc(money(t.income)) : '') })).join('')}</section>`;
  }
  /** O mês em dias: cada um enche conforme o gasto e toca-se para ver o total. */
  function calHTML(s, k) {
    const today = T(), curKey = C.monthKey(today), isCur = k === curKey, n = +C.monthEnd(k).slice(8);
    const per = new Array(n + 1).fill(0);
    for (const m of s.movements) {
      if (m.status !== 'ok' || m.date.slice(0, 7) !== k) continue;
      const d = +m.date.slice(8);
      if (m.type === 'despesa') per[d] += C.myShare(m); else if (m.type === 'reembolso') per[d] -= m.amount || 0;
    }
    const lastDay = k < curKey ? n : isCur ? +today.slice(8) : 0;
    const max = Math.max(1, ...per), sel = Math.min(ui.calDay || (isCur ? lastDay : 0), n);
    const lead = (new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, 1)).getUTCDay() + 6) % 7;
    let cells = '';
    for (let w = 0; w * 7 - lead < n; w++) {
      let sum = 0, past = false;
      for (let i = 0; i < 7; i++) {
        const d = w * 7 + i - lead + 1;
        if (d < 1 || d > n) { cells += '<span></span>'; continue; }
        sum += per[d]; past = past || d <= lastDay;
        cells += `<button class="cal-d${d > lastDay ? ' lf' : ''}" data-act="cal-day" data-v="${d}" aria-pressed="${d === sel}" aria-label="${esc(d + ' de ' + C.monthName(k) + ', ' + money(per[d]))}" style="--v:${per[d] > 0 && !hidden ? Math.max(.08, Math.sqrt(per[d] / max)).toFixed(3) : 0}"><i>${d}</i></button>`;
      }
      cells += `<b class="cal-w">${past && sum ? esc(axisMoney(sum)) : ''}</b>`;
    }
    return `<section class="sec"><h2>Dia a dia <small aria-live="polite">${sel ? 'Dia ' + sel + ', ' + esc(money(per[sel])) : 'Toca num dia'}</small></h2>
      <div class="cal"><span class="cal-h" aria-hidden="true">S</span><span class="cal-h" aria-hidden="true">T</span><span class="cal-h" aria-hidden="true">Q</span><span class="cal-h" aria-hidden="true">Q</span><span class="cal-h" aria-hidden="true">S</span><span class="cal-h" aria-hidden="true">S</span><span class="cal-h" aria-hidden="true">D</span><span></span>${cells}</div></section>`;
  }
  const NO_ACC = 'amigo';     // despesas que um amigo pagou por ti: contam como gasto, mas não saíram de nenhuma conta
  const spendAcc = m => m.accountId || NO_ACC;
  function vGastos() {
    const s = S();
    const year = ui.period === 'ano';
    const br = year ? C.yearBreakdown(s, ui.year, T()) : C.categoryBreakdown(s, ui.month, T());
    const t = br.cur, p = br.prev;
    const pn = year ? br.range.prevKey + (br.range.partial ? ' (até ' + C.formatDateShort(br.range.end) + ')' : '') : C.monthName(br.range.prevKey) + (br.range.partial ? ' (até dia ' + br.range.day + ')' : '');
    const start = year ? ui.year + '-01-01' : C.monthStart(ui.month);
    const end = year ? ui.year + '-12-31' : C.monthEnd(ui.month);
    const byAcc = {};
    for (const m of s.movements) {
      if (m.status !== 'ok' || m.date < start || m.date > end || (m.type !== 'despesa' && m.type !== 'reembolso')) continue;
      byAcc[spendAcc(m)] = (byAcc[spendAcc(m)] || 0) + (m.type === 'despesa' ? C.myShare(m) : -(m.amount || 0));
    }
    const accs = Object.keys(byAcc).filter(id => byAcc[id]).map(id => ({ id, total: byAcc[id] })).sort((a, b) => b.total - a.total);
    const only = byAcc[ui.gAcc] ? ui.gAcc : '';
    const accLabel = id => (id === NO_ACC ? 'Pago por amigos' : accName(id));
    const fs = only ? Object.assign({}, s, { movements: s.movements.filter(m => spendAcc(m) === only) }) : s;
    const fb = !only ? br : year ? C.yearBreakdown(fs, ui.year, T()) : C.categoryBreakdown(fs, ui.month, T());
    const rows = rankRows(fb.rows, fb.cur.spent, pn, year ? 'y:' : 'm:');
    const places = fb.cur.places.slice(0, 10);
    let series = year ? C.monthlySeries(s, ui.year + '-12', 12) : C.monthlySeries(s, ui.month, 12);
    if (!year) { let i0 = 0; while (i0 < series.length - 4 && !series[i0].spent && !series[i0].income) i0++; series = series.slice(i0); }
    lastSeries = series;
    const diff = t.spent - p.spent;
    const cmp = !t.spent && !p.spent ? '' : !p.spent ? `Sem gastos em ${pn} para comparar.` : Math.abs(diff) < 50 ? `O mesmo que em ${pn}.` : `${money(Math.abs(diff))} a ${diff > 0 ? 'mais' : 'menos'} do que em ${pn}.`;
    const less = [t.refunds ? money(t.refunds) + ' de reembolsos' : '', t.owedFromSplits ? money(t.owedFromSplits) + ' das partes dos amigos' : ''].filter(Boolean).join(' e ');
    return `<div class="wrap">
      <div class="per"><div class="chips seg" role="group" aria-label="Período">${chip('period', 'mes', 'Mês', !year)}${chip('period', 'ano', 'Ano', year)}</div>${year ? yearSwitch() : monthSwitch()}</div>
      <p class="hero-s num">${esc(money(t.spent))}</p><p class="muted">${esc(cmp)}${less ? ` Já sem ${esc(less)}.` : ''}</p>
      ${year && br.months ? `<p class="muted">Em média, ${esc(money(Math.round(t.spent / br.months)))} por mês.</p>` : ''}
      <div class="grid2"><div>
        <section class="sec"><h2>De que conta saiu</h2>${accs.length ? accs.map(x => barRow({ act: `data-act="g-acc" data-id="${esc(x.id)}" aria-pressed="${only === x.id}"`, ico: x.id === NO_ACC ? tile('', ic('users')) : accIco(acc(x.id)), name: accLabel(x.id), v: x.total, max: maxOf(accs) })).join('') : empty(year ? 'Sem gastos neste ano.' : 'Sem gastos neste mês.')}</section>
        <section class="sec"><h2><span>Em quê${only ? ', ' + esc(accLabel(only)) : ''}</span>${only ? '<button class="link" data-act="g-acc" data-id="">Todas as contas</button>' : ''}</h2>${rows || empty('Sem gastos neste período.')}</section>
        ${places.length ? `<section class="sec places"><h2>Onde gastas mais</h2>${places.map(x => barRow({ name: x.place, v: x.total, max: maxOf(places), meta: plural(x.count, 'vez', 'vezes') })).join('')}</section>` : ''}
        ${tagsSection(fs, start, end)}
      </div><div>
        ${year ? '' : calHTML(fs, ui.month)}
        <section class="sec"><h2>Entrou, saiu e ficou</h2><div class="stats">
          <div><span>Recebido</span><b class="num">${esc(money(t.income))}</b>${deltaHTML(t.income, p.income, true, pn)}</div>
          <div><span>${t.overspent ? 'Gastaste a mais' : 'Poupado'}</span><b class="num${t.overspent ? ' neg' : ''}">${esc(money(t.overspent || t.savedShown))}</b>${t.income ? `<span class="delta">${t.overspent ? 'do que recebeste' : C.formatPct(t.savingsRate) + ' do que recebeste'}</span>` : ''}</div>
          <div><span>Investido</span><b class="num">${esc(money(t.invested))}</b></div>
          ${t.investVar ? `<div><span>Variação dos investimentos</span><b class="num">${esc(money(t.investVar, { sign: true }))}</b></div>` : ''}
          ${t.adjust ? `<div><span>Acertos de saldo</span><b class="num">${esc(money(t.adjust, { sign: true }))}</b></div>` : ''}
        </div></section>
        <section class="sec"><h2>Mês a mês</h2>
          <div class="legend"><span><i style="background:var(--s1)"></i>Recebido</span><span><i style="background:var(--s2)"></i>Gasto</span></div>
          <div class="fig" id="fig12"><svg role="group" aria-label="Recebido e gasto por mês"></svg><div class="tip" hidden></div></div>
          <details class="tbl" id="d-tab12"><summary>Ver em tabela</summary><table><thead><tr><th>Mês</th><th class="r">Recebido</th><th class="r">Gasto</th><th class="r">Poupado</th></tr></thead><tbody>${series.map(d => `<tr><td>${esc(C.monthShort(d.month) + ' ' + d.month.slice(0, 4))}</td><td class="r">${esc(money(d.income))}</td><td class="r">${esc(money(d.spent))}</td><td class="r">${esc(money(d.savedShown))}</td></tr>`).join('')}</tbody></table></details>
        </section>
      </div></div></div>`;
  }
  function niceStep(raw) {
    if (raw <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
    return 10 * p;
  }
  function barPath(x, yTop, w, h, cls) {
    if (h < 0.5 || w <= 0) return '';
    const r = Math.min(4, w / 2, h);
    const yb = yTop + h;
    return `<path class="${cls}" d="M${x.toFixed(1)},${yb.toFixed(1)}V${(yTop + r).toFixed(1)}Q${x.toFixed(1)},${yTop.toFixed(1)} ${(x + r).toFixed(1)},${yTop.toFixed(1)}H${(x + w - r).toFixed(1)}Q${(x + w).toFixed(1)},${yTop.toFixed(1)} ${(x + w).toFixed(1)},${(yTop + r).toFixed(1)}V${yb.toFixed(1)}Z"/>`;
  }
  function drawSeries() {
    const el = $('#fig12');
    if (!el) return;
    const series = lastSeries || C.monthlySeries(S(), ui.month, 12);
    const hl = ui.period === 'ano' ? (ui.year === T().slice(0, 4) ? C.monthKey(T()) : null) : ui.month;
    const svg = el.querySelector('svg'), tip = el.querySelector('.tip');
    const draw = () => {
      const W = el.clientWidth, H = el.clientHeight;
      if (!W || !H) return;
      const narrow = W < 520;
      const padL = narrow ? 52 : 64, padR = 4, padT = 10, padB = 24;
      const maxV = Math.max(1, ...series.map(d => Math.max(d.spent, d.income, 0)));
      const step = niceStep(maxV / 3);
      const top = Math.ceil(maxV / step) * step;
      const ph = H - padT - padB, pw = W - padL - padR;
      const y = v => padT + ph - (Math.max(0, v) / top) * ph;
      const slot = pw / series.length;
      const bw = Math.max(3, Math.min(14, (slot - 8) / 2));
      let g = '';
      for (let v = 0; v <= top + 0.5; v += step) g += `<line x1="${padL}" x2="${W - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="${v === 0 ? 'base' : 'grid'}"/><text x="${padL - 8}" y="${(y(v) + 4).toFixed(1)}" class="yl" text-anchor="end">${esc(axisMoney(v))}</text>`;
      series.forEach((d, i) => {
        const cx = padL + slot * i + slot / 2;
        g += barPath(cx - bw - 1, y(d.income), bw, y(0) - y(d.income), 's1') + barPath(cx + 1, y(d.spent), bw, y(0) - y(d.spent), 's2');
        if (!(slot < 30 && i % 2 === 1 && i !== series.length - 1)) g += `<text x="${cx.toFixed(1)}" y="${H - 6}" class="xl${d.month === hl ? ' cur' : ''}" text-anchor="middle">${esc(C.monthShort(d.month))}</text>`;
      });
      series.forEach((d, i) => { g += `<rect class="hit" x="${(padL + slot * i).toFixed(1)}" y="${padT}" width="${slot.toFixed(1)}" height="${ph}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(C.formatMonth(d.month) + ': recebido ' + money(d.income) + ', gasto ' + money(d.spent))}"/>`; });
      svg.innerHTML = g;
    };
    const show = (rect) => {
      const i = +rect.dataset.i, d = series[i];
      tip.innerHTML = `<b>${esc(C.formatMonth(d.month))}</b><span><i class="k s1"></i>Recebido <b class="num">${esc(money(d.income))}</b></span><span><i class="k s2"></i>Gasto <b class="num">${esc(money(d.spent))}</b></span><span>Poupado <b class="num">${esc(money(d.savedShown))}</b></span>`;
      tip.hidden = false;
      const r = rect.getBoundingClientRect(), box = el.getBoundingClientRect();
      let x = r.left - box.left + r.width / 2 - tip.offsetWidth / 2;
      x = Math.max(0, Math.min(box.width - tip.offsetWidth, x));
      tip.style.left = x + 'px';
      tip.style.top = '-6px';
      $$('.hit', svg).forEach(h => h.classList.toggle('on', h === rect));
    };
    const hide = () => { tip.hidden = true; $$('.hit', svg).forEach(h => h.classList.remove('on')); };
    // tocar num mês abre-o; com o rato, passar por cima já mostra os valores
    const open = e => { const r = e.target.closest('.hit'); if (!r) return; ui.month = series[+r.dataset.i].month; ui.period = 'mes'; ui.calDay = 0; render(false); window.scrollTo(0, 0); };
    svg.addEventListener('click', open);
    svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
    svg.addEventListener('pointermove', e => { const r = e.target.closest('.hit'); if (r) show(r); });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('focusin', e => { const r = e.target.closest('.hit'); if (r) show(r); });
    svg.addEventListener('focusout', hide);
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    observers.push(ro);
    draw();
  }

  // ---------------------------------------------------------------- Contas
  function vContas() {
    const s = S();
    if (ui.accId && acc(ui.accId)) return vConta(acc(ui.accId));
    const bal = C.balanceSummary(s, T()), main = C.mainAccount(s);
    const next = C.upcoming(s, T(), C.addDays(T(), AHEAD));
    const inv = C.investmentSummary(s, T());
    const under = a => {
      if (a.archived) return 'arquivada';
      const card = cardOf(a.id), pay = card && C.cardNext(s, card, T());
      if (card) return pay.amount ? `paga ${money(pay.amount)} a ${dayMonth(pay.date)}` : 'nada a pagar';
      const r = a.group === 'invest' && inv.rows.find(x => x.account.id === a.id);
      if (r) return 'ganho ' + money(r.gain, { sign: true }) + (r.pct != null ? ' (' + C.formatPct(r.pct, 1) + ')' : '');
      if (main && a.id === main.id) return 'conta principal';
      const n = next.find(x => x.date > T() && (x.m.accountId === a.id || x.m.toAccountId === a.id));
      return n ? 'a seguir: ' + planTitle(n, a.id) + ', ' + dayMonth(n.date) : 'nada marcado';
    };
    const free = a => { const c = cardOf(a.id); return c && c.limit ? `<small>livre ${esc(money(c.limit + bal.byAccount[a.id]))}</small>` : ''; };
    const row = a => `<button class="row" data-act="open-acc" data-id="${esc(a.id)}">${accIco(a)}<span class="mt"><span class="t">${esc(a.name)}</span><span class="s">${esc(under(a))}</span></span><span class="amt num ${bal.byAccount[a.id] < 0 && !cardOf(a.id) ? 'neg' : ''}"><span>${esc(money(bal.byAccount[a.id]))}</span>${free(a)}</span></button>`;
    const grp = (list, title, total, more) => (list.length ? `<section class="sec"><h2>${title} ${total == null ? '' : `<small class="num">${esc(money(total))}</small>`}</h2><div class="rows">${list.map(row).join('')}</div>${more || ''}</section>` : '');
    const of = g => s.accounts.filter(a => (cardOf(a.id) ? 'cartao' : a.group) === g && !a.archived);
    const debt = s.accounts.reduce((n, a) => n + (cardOf(a.id) ? bal.byAccount[a.id] : 0), 0);
    return `<div class="wrap duo"><div><p class="muted">No total</p><p class="hero-s num">${esc(money(bal.total))}</p>
      <div class="actions"><button class="btn" data-act="new" data-type="transferencia">${ic('swap')}Transferir</button><button class="btn" data-act="new" data-type="acerto">${ic('scale')}Acertar saldo</button><button class="btn" data-act="new-acc">${ic('plus')}Nova conta</button></div></div><div>
      ${grp(of('dia'), 'Dia a dia', bal.dia - debt)}
      ${grp(of('cartao'), 'Cartões de crédito', debt)}
      ${grp(of('invest'), 'Poupança e investimento', bal.invest, `<div class="actions"><button class="btn" data-act="go" data-v="investimentos">${ic('trend')}Ver investimentos</button><button class="btn" data-act="inv-update">${ic('edit')}Atualizar valores</button></div>`)}
      ${grp(s.accounts.filter(a => a.archived), 'Arquivadas')}
      </div></div>`;
  }
  /** Próximo pagamento e o que resta do limite de um cartão de crédito. */
  function cardFacts(a, card) {
    const s = S(), pay = C.cardNext(s, card, T()), free = card.limit ? card.limit + C.balances(s, T())[a.id] : null;
    const close = pay.close >= T() ? `O extrato fecha a ${longDay(pay.close)}: até lá, este valor ainda muda com o que gastares.` : `O extrato fechou a ${longDay(pay.close)}: o que gastares agora só se paga no mês seguinte.`;
    return `<div class="stats two"><div><span>A pagar</span><b class="num">${esc(money(pay.amount))}</b><span class="delta">${esc(dayMonth(pay.date) + ', ' + accName(card.payFrom))}</span></div>
      ${free == null ? '' : `<div><span>${free < 0 ? 'Acima do limite' : 'Livre no cartão'}</span><b class="num${free < 0 ? ' neg' : ''}">${esc(money(Math.abs(free)))}</b><span class="delta">limite ${esc(money(card.limit))}</span></div>`}</div>
      <p class="muted small">${esc(close)}${card.payPct < 100 ? ` Pagas ${card.payPct}% e o resto continua em dívida. A app não calcula os juros.` : ''}</p>`;
  }
  /** Pagar o cartão antes do dia. Se já há um pagamento por confirmar, abre esse, para não pagares duas vezes. */
  function payCard(id) {
    const s = S(), card = cardOf(id), pend = s.movements.find(m => m.status === 'pendente' && m.type === 'transferencia' && m.toAccountId === id);
    if (pend) { openMov({ id: pend.id }); return; }
    const v = C.cardNext(s, card, T()).amount || Math.max(0, -C.balances(s, T())[id]);
    openMov({ type: 'transferencia', preset: { accountId: card.payFrom, toAccountId: id, autoAcc: false, amount: v ? C.moneyInput(v) : '' } });
  }
  function vConta(a) {
    const s = S(), main = C.mainAccount(s);
    const list = s.movements.filter(m => m.accountId === a.id || m.toAccountId === a.id).sort(byDateDesc);
    const ir = a.group === 'invest' ? C.investmentSummary(s, T()).rows.find(r => r.account.id === a.id) : null;
    const card = cardOf(a.id);
    return `<div class="wrap duo"><div>${balBlock(a)}
      ${card ? cardFacts(a, card) : ''}
      ${ir ? `<p class="muted">Capital investido ${esc(money(ir.capital))}, ganho <b class="${ir.gain > 0 ? 'pos' : ir.gain < 0 ? 'neg' : ''}">${esc(money(ir.gain, { sign: true }) + (ir.pct != null ? ' (' + C.formatPct(ir.pct, 1) + ')' : ''))}</b></p>` : ''}
      <div class="actions">${card ? `<button class="btn" data-act="pay-card" data-id="${esc(a.id)}">${ic('swap')}Pagar</button>` : ''}${a.group === 'invest' ? `<button class="btn" data-act="inv-update">${ic('trend')}Atualizar valor</button>` : `<button class="btn" data-act="new" data-type="acerto" data-acc="${esc(a.id)}">${ic('scale')}Acertar ${card ? 'dívida' : 'saldo'}</button>`}${card ? '' : `<button class="btn" data-act="new" data-type="transferencia" data-acc="${esc(a.id)}">${ic('swap')}Transferir</button>`}<button class="btn" data-act="edit-acc" data-id="${esc(a.id)}">${ic('edit')}Editar</button>${a.group === 'dia' && !card && !a.archived && main && main.id !== a.id ? `<button class="btn" data-act="set-main" data-id="${esc(a.id)}">${ic('home')}Abrir o caderno nesta conta</button>` : ''}</div>
      ${a.group === 'invest' ? accPositions(a) : ''}
      </div><section class="sec"><h2>Movimentos</h2>${list.length ? movPage(list, a.id) : empty('Esta conta ainda não tem movimentos.')}</section></div>`;
  }

  // ---------------------------------------------------------------- Quem me deve
  function vAmigos() {
    const s = S();
    const b = C.friendBalances(s);
    const owed = s.friends.reduce((n, f) => n + Math.max(0, b[f.id]), 0);
    const owe = s.friends.reduce((n, f) => n + Math.max(0, -b[f.id]), 0);
    const list = s.friends.slice().sort((x, y) => Math.abs(b[y.id]) - Math.abs(b[x.id]) || x.name.localeCompare(y.name, 'pt'));
    return `<div class="wrap duo"><div>
      <div class="stats two"><div><span>Devem-te</span><b class="num pos">${esc(money(owed))}</b></div><div><span>Deves</span><b class="num">${esc(money(owe))}</b></div></div>
      <div class="actions"><button class="btn" data-act="new-friend">${ic('plus')}Novo amigo</button><button class="btn" data-act="new" data-type="divida">${ic('users')}Registar dívida</button></div>
      </div><div>
      ${s.friends.filter(f => C.uncoveredRepayments(s, f.id).length).map(f => `<div class="note warn">${ic('alert', 'ni')}<p>A dívida com <b>${esc(f.name)}</b> não bate certo: há um pagamento de uma dívida que a app não conhecia (provavelmente de antes de começares a usá-la).</p><button class="btn sm" data-act="open-friend" data-id="${esc(f.id)}">Ver</button></div>`).join('')}
      <section class="sec">${list.length ? `<div class="rows">${list.map(f => friendRow(f, b[f.id])).join('')}</div>` : empty('Ainda não tens amigos registados. Quando dividires uma despesa, podes adicioná-los no próprio registo.')}</section>
      <p class="muted small">O que os amigos te devolvem entra na conta mas não conta como receita: o gasto do mês já só tem a tua parte.</p></div></div>`;
  }

  // ---------------------------------------------------------------- Planear: previsão, fixas e orçamentos
  function vPlanear() {
    const parts = { previsao: ['Previsão', partPrevisao], fixas: ['Fixas', partFixas], orcamentos: ['Orçamentos', partOrcamentos] };
    return `<div class="wrap narrow"><div class="chips seg wide" role="group" aria-label="Parte">${Object.keys(parts).map(k => chip('plan', k, parts[k][0], ui.part === k)).join('')}</div><div class="duo">${parts[ui.part][1]()}</div></div>`;
  }
  function whatIf() {
    const line = forecast(C.mainAccount(S())), v = C.parseMoney(ui.what), low = line.days[line.low], left = low.balance - (v || 0);
    const when = line.low === line.today ? 'hoje' : 'no dia ' + longDay(low.date);
    if (!ui.what.trim()) return 'Escreve um valor e vê com quanto ficas no dia mais apertado.';
    if (v == null || v < 0) return 'Escreve só o valor, por exemplo 80 ou 12,50.';
    return left < 0 ? `<b class="neg">Não chega: faltavam-te ${esc(money(-left))} ${esc(when)}.</b>` : `Dá. No dia mais apertado, ${esc(when.replace(/^no /, ''))}, ficas com <b>${esc(money(left))}</b>.`;
  }
  function partPrevisao() {
    const a = C.mainAccount(S());
    if (!a) return empty('Cria primeiro uma conta.');
    const line = forecast(a);
    let bal = line.days[line.today].balance;
    const list = line.next.map(x => planRow(x, a.id, bal += C.deltaIn(x.m, a.id)));
    return `<section class="what"><label class="h2" for="ese">E se eu gastar hoje…</label><span class="what-f"><input id="ese" class="in num" data-inp="what" inputmode="decimal" autocomplete="off" value="${esc(ui.what)}" placeholder="0,00"><b>€</b></span><p id="ese-r" aria-live="polite">${whatIf()}</p></section>
      <section class="sec"><h2>Marcado até ${esc(longDay(C.addDays(T(), AHEAD)))}</h2><p class="muted">${esc(a.name)}, com o saldo depois de cada um.</p>${list.length ? `<div class="rows">${list.join('')}</div>` : empty('Nada marcado nesta conta.', `<button class="btn" data-act="plan" data-v="fixas">Ver fixas</button>`)}</section>`;
  }
  const FIX_KIND = { sub: 'Subscrição', despesa: 'Conta fixa', receita: 'Receita fixa', transferencia: 'Transferência' };
  /** Subscrições e recorrentes numa lista só. */
  function fixedList() {
    const s = S();
    return s.subscriptions.map(x => ({ x, coll: 'subscriptions', kind: 'sub', on: x.status === 'ativa', off: x.status }))
      .concat(s.recurring.map(x => ({ x, coll: 'recurring', kind: x.kind, on: x.active, off: 'pausada' })));
  }
  function fixRow(f) {
    const x = f.x, inc = f.kind === 'receita', ready = f.coll === 'subscriptions' || x.day;
    const next = !f.on ? f.off : !ready ? '<em class="tag warn">falta o dia</em>' : x.nextDate ? 'próxima a ' + esc(dayMonth(x.nextDate)) : '';
    const monthly = x.amount && x.period !== 'mensal' ? money(Math.round(x.amount * C.PER_YEAR[x.period] / 12)) + ' por mês' : '';
    const ico = f.kind === 'transferencia' ? tile('', ic('swap')) : inc ? incIco() : catIco(x.categoryId);
    return `<button class="row" data-act="edit-fix" data-coll="${f.coll}" data-id="${esc(x.id)}">${ico}<span class="mt"><span class="t">${esc(x.name)}</span><span class="s"><b>${PER(x.period)}</b>${next ? ', ' + next : ''}${x.fxCurrency ? ', ' + esc(C.formatFx(x.fxAmount, x.fxCurrency)) : ''}</span></span><span class="amt num ${inc ? 'pos' : ''}"><span>${x.amount ? (x.fxCurrency ? '≈ ' : '') + esc(money(x.amount)) : 'valor variável'}</span>${monthly ? `<small>${esc(monthly)}</small>` : ''}</span></button>`;
  }
  function partFixas() {
    const all = fixedList(), have = Object.keys(FIX_KIND).filter(k => all.some(f => f.kind === k));
    const kind = have.includes(ui.fix) ? ui.fix : '';
    const list = all.filter(f => !kind || f.kind === kind).sort((a, b) => ((a.x.nextDate || '9') < (b.x.nextDate || '9') ? -1 : 1));
    const on = list.filter(f => f.on), off = list.filter(f => !f.on);
    // sem filtro, soma o que sai: receitas e transferências entre contas tuas não são gasto
    const year = on.filter(f => kind || f.kind === 'sub' || f.kind === 'despesa').reduce((n, f) => n + (f.x.amount || 0) * C.PER_YEAR[f.x.period], 0);
    const varies = on.some(f => !f.x.amount);
    const label = { '': 'Saem por mês', receita: 'Entram por mês', transferencia: 'Mudas por mês' }[kind] || 'Pagas por mês';
    return `<div><div class="stats two"><div><span>${label}</span><b class="num">${esc(money(Math.round(year / 12)))}</b></div><div><span>Por ano</span><b class="num">${esc(money(year))}</b></div></div>
      ${have.length > 1 ? `<div class="chips">${chip('fix', '', 'Todas', !kind)}${have.map(k => chip('fix', k, { sub: 'Subscrições', despesa: 'Contas fixas', receita: 'Receitas', transferencia: 'Transferências' }[k], kind === k)).join('')}</div>` : ''}
      </div><div><section class="sec"><div class="rows">${on.map(fixRow).join('') || empty('Ainda não tens nada marcado. Junta a renda, a internet, as subscrições e o ordenado, e a previsão passa a contar com eles.')}</div><button class="btn wide" data-act="new-fix">${ic('plus')}Juntar subscrição ou conta fixa</button></section>
      ${off.length ? `<section class="sec"><h2>Pausadas e canceladas</h2><div class="rows">${off.map(fixRow).join('')}</div></section>` : ''}
      <p class="muted small">${varies ? 'As de valor variável não entram na soma. ' : ''}O valor por mês reparte o ano por 12: as semanais contam 52 vezes por ano e as de 2 em 2 semanas 26.</p></div>`;
  }
  function partOrcamentos() {
    const st = C.budgetStatus(S(), ui.month);
    const mon = st.filter(b => b.budget.period !== 'anual'), yr = st.filter(b => b.budget.period === 'anual');
    const lim = mon.filter(b => b.limit != null), left = lim.reduce((n, b) => n + b.remaining, 0);
    const days = ui.month === C.monthKey(T()) ? C.daysBetween(T(), C.monthEnd(ui.month)) : null;
    return `<div><div class="per">${monthSwitch()}</div>
      ${lim.length ? `<p class="muted">${left < 0 ? 'Passaste' : days == null ? 'Sobraram' : 'Sobram-te'}</p><p class="hero-s num${left < 0 ? ' neg' : ''}">${esc(money(Math.abs(left)))}</p><p class="muted">nos orçamentos de ${esc(C.monthName(ui.month))}${days == null ? '' : days ? ', ' + (days === 1 ? 'falta 1 dia' : 'faltam ' + days + ' dias') : ', hoje é o último dia'}</p>` : ''}
      </div><div><section class="sec"><h2>Por mês</h2>${mon.length ? mon.map(budgetRow).join('') : empty('Sem orçamentos mensais.')}</section>
      ${yr.length ? `<section class="sec"><h2>Por ano <small>${esc(ui.month.slice(0, 4))}, até ${esc(C.monthName(ui.month))}</small></h2>${yr.map(budgetRow).join('')}</section>` : ''}
      <button class="btn wide" data-act="new-budget">${ic('plus')}Novo orçamento</button>
      <p class="muted small">Aviso-te aos ${S().settings.budgetWarnPct}% e aos 100% do limite. Os anuais servem para gastos que vêm de uma vez, como o seguro ou o IUC.</p></div>`;
  }

  // ---------------------------------------------------------------- Mais
  function vMais() {
    const s = S(), fb = C.friendBalances(s), owed = Object.values(fb).reduce((n, v) => n + Math.max(0, v), 0), inv = C.investmentSummary(s, T());
    const age = backupAgeDays();
    const row = (act, i, t, sub, v) => `<button class="row" ${act}>${tile('', ic(i))}<span class="mt"><span class="t">${t}</span>${sub ? `<span class="s">${esc(sub)}</span>` : ''}</span>${v ? `<span class="amt num">${esc(v)}</span>` : ''}</button>`;
    const goTo = v => `data-act="go" data-v="${v}"`;
    return `<div class="wrap narrow"><div class="rows">
      ${row(goTo('amigos'), 'users', 'Quem me deve', s.friends.length ? plural(s.friends.length, 'amigo', 'amigos') : 'Despesas divididas e empréstimos', owed ? money(owed) : '')}
      ${row(goTo('investimentos'), 'trend', 'Investimentos', '', inv.rows.length ? money(inv.value) : '')}
      ${row('data-act="import-pdf"', 'book', 'Importar extrato', 'PDF do banco, lido no teu dispositivo')}
      ${row('data-act="paste"', 'edit', 'Colar movimentos', 'De um extrato que a app não lê')}
      ${row(goTo('etiquetas'), 'hash', 'Etiquetas', plural(s.tags.length, 'etiqueta', 'etiquetas'))}
      ${row(goTo('categorias'), 'tag', 'Categorias', plural(s.categories.length, 'categoria', 'categorias'))}
      ${row('data-act="export"', 'down', 'Fazer cópia de segurança', age == null ? 'Ainda sem cópia' : 'Última: ' + (age < 1 ? 'hoje' : 'há ' + plural(Math.floor(age), 'dia', 'dias')))}
      ${row(goTo('definicoes'), 'gear', 'Definições', 'Conta principal, aspeto, palavra-passe')}
    </div></div>`;
  }

  // ---------------------------------------------------------------- Etiquetas
  function tagRow(x) {
    const period = x.first ? (x.first === x.last ? C.formatDate(x.first) : C.formatDate(x.first) + ' a ' + C.formatDate(x.last)) : 'ainda sem movimentos';
    return `<button class="row" data-act="open-tag" data-id="${esc(x.tag.id)}">${tile('', ic('hash'))}<span class="mt"><span class="t">${esc(x.tag.name)}</span><span class="s">${esc(plural(x.count, 'movimento', 'movimentos') + ', ' + period + (x.income ? ', recebido ' + money(x.income) : ''))}</span></span><span class="amt num">${esc(money(x.spent))}</span></button>`;
  }
  function vEtiquetas() {
    const sums = C.tagSummaries(S()).sort((a, b) => ((b.last || '') < (a.last || '') ? -1 : (b.last || '') > (a.last || '') ? 1 : a.tag.name.localeCompare(b.tag.name, 'pt')));
    const act = sums.filter(x => !x.tag.archived), arch = sums.filter(x => x.tag.archived);
    return `<div class="wrap duo"><div><p class="muted">Uma etiqueta junta movimentos de várias categorias (uma viagem, a época de provas, uma prenda de grupo) para veres quanto custou no total. Adiciona-as no registo, por baixo da nota.</p>
      <div class="actions"><button class="btn" data-act="new-tag">${ic('plus')}Nova etiqueta</button></div></div><div>
      <section class="sec">${act.length ? `<div class="rows">${act.map(tagRow).join('')}</div>` : empty('Ainda não tens etiquetas.')}</section>
      ${arch.length ? `<section class="sec"><h2>Arquivadas</h2><div class="rows">${arch.map(tagRow).join('')}</div></section>` : ''}</div></div>`;
  }

  // ---------------------------------------------------------------- Categorias
  function vCategorias() {
    const s = S();
    const kind = ui.catTab;
    const list = s.categories.filter(c => c.kind === kind);
    return `<div class="wrap duo"><div><div class="chips seg"><button class="chip" data-act="cat-tab" data-v="despesa" aria-pressed="${kind === 'despesa'}">Despesas</button><button class="chip" data-act="cat-tab" data-v="receita" aria-pressed="${kind === 'receita'}">Receitas</button></div>
      <div class="actions"><button class="btn" data-act="new-cat">${ic('plus')}Nova categoria</button></div></div><div>
      <section class="sec"><div class="rows">${list.map((c, i) => {
        const r = C.refsTo(s, c.id);
        return `<div class="row static"><button class="row-main" data-act="edit-cat" data-id="${esc(c.id)}">${tile(c.emoji)}<span class="mt"><span class="t">${esc(c.name)}</span><span class="s">${esc(plural(c.subs.length, 'subcategoria', 'subcategorias') + ', ' + plural(r.movements, 'movimento', 'movimentos'))}</span></span></button>
          <span class="row-acts"><button class="icon-btn" data-act="cat-up" data-id="${esc(c.id)}" ${i === 0 ? 'disabled' : ''} aria-label="Subir ${esc(c.name)}">${ic('au')}</button><button class="icon-btn" data-act="cat-down" data-id="${esc(c.id)}" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Descer ${esc(c.name)}">${ic('ad')}</button></span></div>`;
      }).join('')}</div></section>
      <p class="muted small">No registo rápido, as categorias que usas mais aparecem primeiro. Esta ordem serve de desempate.</p></div></div>`;
  }

  // ---------------------------------------------------------------- Definições
  function vDefinicoes() {
    const s = S();
    const st = s.settings;
    const age = backupAgeDays();
    const accOpts = liveAccounts(st.defaultAccount).map(a => `<option value="${esc(a.id)}" ${st.defaultAccount === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
    const [, label, text] = syncInfo();
    return `<div class="wrap cols">
      <section class="sec"><h2>Conta principal</h2><label class="fld"><span>É a que aparece quando abres o caderno</span><select class="in" data-chg="mainacc">${s.accounts.filter(a => !a.archived && !cardOf(a.id)).map(a => `<option value="${esc(a.id)}" ${a === C.mainAccount(s) ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label></section>
      <section class="sec"><h2>Aspeto</h2><div class="chips seg">${[['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(([v, l]) => `<button class="chip" data-act="theme" data-v="${v}" aria-pressed="${st.theme === v}">${l}</button>`).join('')}</div><p class="muted small">Automático segue o modo do telemóvel ou do computador.</p></section>
      <section class="sec"><h2>Registo rápido</h2><label class="fld"><span>Conta pré-escolhida</span><select class="in" data-chg="defacc"><option value="auto" ${st.defaultAccount === 'auto' ? 'selected' : ''}>Automática, a que usas mais</option>${accOpts}</select></label>
        <label class="fld"><span>Aviso de orçamento a partir de</span><select class="in" data-chg="warnpct">${[70, 75, 80, 85, 90].map(v => `<option value="${v}" ${st.budgetWarnPct === v ? 'selected' : ''}>${v}% do limite</option>`).join('')}</select></label></section>
      <section class="sec"><h2>Regras de sítio <button class="link" data-act="new-rule">Nova regra</button></h2><p class="muted small">Quando o sítio tem estas palavras, sugiro a categoria. Depois de usares um sítio, repito a categoria que escolheste da última vez.</p>
        <details class="tbl" id="d-rules"><summary>Ver as ${s.rules.length} regras</summary><div class="rows">${s.rules.map(r => `<div class="row static"><span class="mt"><span class="t">${esc(r.pattern)}</span><span class="s">${esc(catLabel(r.categoryId, r.subId))}</span></span><span class="row-acts"><button class="icon-btn" data-act="edit-rule" data-id="${esc(r.id)}" aria-label="Editar regra ${esc(r.pattern)}">${ic('edit')}</button><button class="icon-btn" data-act="del-rule" data-id="${esc(r.id)}" aria-label="Apagar regra ${esc(r.pattern)}">${ic('trash')}</button></span></div>`).join('') || '<p class="muted">Sem regras.</p>'}</div></details></section>
      <section class="sec"><h2>Extratos bancários</h2><p class="muted small">Importa os movimentos a partir do PDF do extrato da Trade Republic, da Revolut, do ActivoBank ou de outro banco que mostre o saldo em cada linha. O PDF é lido no teu dispositivo e nada é importado sem confirmares. Se não der, usa «Colar movimentos».</p><div class="actions"><button class="btn" data-act="import-pdf">${ic('book')}Importar extrato</button><button class="btn" data-act="paste">${ic('edit')}Colar movimentos</button></div></section>
      <section class="sec"><h2>Cópia de segurança</h2><p>${age == null ? 'Ainda não fizeste nenhuma cópia.' : 'Última cópia: ' + esc(C.formatDate(C.todayISO(st.lastBackupAt))) + (age >= 1 ? ' (' + plural(Math.floor(age), 'dia', 'dias') + ')' : ' (hoje)') + '.'} A cópia é um ficheiro JSON com tudo: movimentos, contas, categorias, orçamentos, subscrições e definições.</p>
        <div class="actions"><button class="btn pri" data-act="export">${ic('down')}Exportar cópia</button><button class="btn" data-act="import">${ic('up')}Importar cópia</button></div>
        <input type="file" id="imp-file" accept="application/json,.json,text/plain" hidden></section>
      <section class="sec"><h2>Onde estão os dados</h2><p><b>${esc(label)}</b>. ${esc(text)}</p><p class="muted small">${plural(s.movements.length, 'movimento', 'movimentos')}, ${plural(s.accounts.length, 'conta', 'contas')}, ${plural(s.categories.length, 'categoria', 'categorias')}${St.pendingCount() ? ', ' + plural(St.pendingCount(), 'alteração por enviar', 'alterações por enviar') : ''}</p></section>
      <section class="sec"><h2>A tua conta</h2><p>Entraste como <b>${esc(Nuvem.email)}</b>.</p>
        <div class="actions"><button class="btn" data-act="mudar-pw">Mudar palavra-passe</button><button class="btn" data-act="novo-codigo">Novo código de recuperação</button><button class="btn" data-act="sair">Sair</button><button class="btn danger" data-act="apagar-conta">Apagar conta</button></div>
        <p class="muted small">Os teus dados são cifrados com a tua palavra-passe. As cópias que exportas não são: guarda-as num sítio seguro. <a href="privacidade.html" target="_blank" rel="noopener">Informação de privacidade</a></p></section>
    </div>`;
  }

  const VIEW_FN = { inicio: vInicio, contas: vContas, gastos: vGastos, movimentos: vMovimentos, planear: vPlanear, mais: vMais, investimentos: vInvestimentos, amigos: vAmigos, etiquetas: vEtiquetas, categorias: vCategorias, definicoes: vDefinicoes };
  const AFTER = { gastos: drawSeries, investimentos: drawInvest };

  // ---------------------------------------------------------------- painéis, diálogos e avisos
  const stack = [];
  function sheet(title, cls) {
    const lastFocus = document.activeElement;
    // Um painel novo arruma os avisos anteriores (menos os de orçamento), para não taparem o painel.
    $$('#toasts .toast:not(.warn)').forEach(t => t.remove());
    const bg = document.createElement('div');
    bg.className = 'layer-bg';
    const el = document.createElement('div');
    el.className = 'sheet ' + (cls || '');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="sheet-h"><h3></h3><button class="icon-btn" data-act="dismiss" aria-label="Fechar">${ic('x')}</button></div><div class="sheet-b"></div><div class="sheet-f" hidden></div>`;
    el.querySelector('h3').textContent = title;
    el.setAttribute('aria-label', title);
    $('#layer').append(bg, el);
    const api = {
      el, closed: false, onClose: null,
      body(html) { el.querySelector('.sheet-b').innerHTML = html; return api; },
      foot(html) { const f = el.querySelector('.sheet-f'); f.innerHTML = html || ''; f.hidden = !html; return api; },
      on(map) { Object.assign(el._h, map); return api; },
      onInp(map) { Object.assign(el._i, map); return api; },
      onChg(map) { Object.assign(el._c, map); return api; },
      close(atOnce) {
        if (api.closed) return;
        api.closed = true;
        leave(el, bg, atOnce);
        stack.splice(stack.indexOf(api), 1);
        if (!stack.length) { document.body.classList.remove('noscroll'); release(); }
        if (api.onClose) api.onClose();
        if (lastFocus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }
      },
    };
    el._h = { close: () => api.close(), dismiss: () => api.dismiss() };
    el._i = {};
    el._c = {};
    // o X, tocar fora ou Esc não deitam fora o que já escreveste
    api.dirty = false;
    for (const ev of ['input', 'change']) el.addEventListener(ev, () => { api.dirty = true; });
    api.dismiss = async () => { if (!api.dirty || await ask({ title: 'Sair sem guardar?', html: 'O que escreveste aqui perde-se.', cancel: 'Continuar a editar', ok: 'Sair sem guardar', danger: true })) api.close(); };
    bg.addEventListener('click', () => api.dismiss());
    swipe(el, bg, api);
    stack.push(api);
    hold();
    document.body.classList.add('noscroll');
    return api;
  }
  function closeAll() { while (stack.length) stack[stack.length - 1].close(true); }
  const isPhone = () => getComputedStyle($('#bottom')).display !== 'none';   // no computador os painéis abrem ao centro
  /** Quanto o painel está abaixo do sítio dele neste instante, mesmo a meio de uma animação. */
  const lowered = el => Math.max(0, el.getBoundingClientRect().bottom - el.offsetTop - el.offsetHeight);
  /** O painel sai a deslizar. Já não responde a nada: dois toques em «Guardar» não gravam duas vezes. */
  function leave(el, bg, atOnce) {
    const gone = () => { bg.remove(); el.remove(); };
    if (atOnce || calm.matches || document.hidden) { gone(); return; }
    el.inert = true; bg.inert = true; el._h = {};
    const o = { duration: 180, easing: EASE, fill: 'forwards' };
    const from = lowered(el);
    el.animate(isPhone() ? { translate: ['0 ' + from + 'px', '0 100%'] } : { opacity: [1, 0] }, o);
    bg.animate({ opacity: [getComputedStyle(bg).opacity, 0] }, o);
    setTimeout(gone, o.duration);
  }
  /** No telemóvel, arrastar para baixo fecha o painel. Apanha-se a meio de uma animação e volta ao sítio se desistires. */
  function swipe(el, bg, api) {
    let on = false, x0 = 0, y0 = 0, base = 0, d = 0, v = 0, y1 = 0, t1 = 0;   // on: null enquanto não se sabe se é arrasto
    el.addEventListener('touchstart', e => {
      on = e.touches.length === 1 && isPhone() ? null : false;
      for (let n = e.target; on === null && n && n !== el; n = n.parentElement) if (n.scrollTop > 0) on = false;   // aqui o dedo está a andar na lista
      x0 = e.touches[0].clientX; y0 = y1 = e.touches[0].clientY; t1 = e.timeStamp; v = 0;
    }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (on === false) return;
      const y = e.touches[0].clientY;
      if (on === null) {
        const dx = Math.abs(e.touches[0].clientX - x0), dy = y - y0;
        if (!dx && !dy) return;
        on = dy > dx && e.cancelable;
        if (!on) return;
        base = lowered(el);
        for (const n of [el, bg]) { n.style.animation = 'none'; n.getAnimations().forEach(a => a.cancel()); }
      }
      e.preventDefault();
      d = Math.max(0, base + y - y0);
      if (e.timeStamp > t1) v = (y - y1) / (e.timeStamp - t1);
      y1 = y; t1 = e.timeStamp;
      el.style.translate = '0 ' + d + 'px';
      bg.style.opacity = 1 - d / el.offsetHeight;
    }, { passive: false });
    const drop = e => {
      if (on !== true) return;
      on = false;
      const shut = e.type === 'touchend' && (v > 0.5 || (d > el.offsetHeight / 3 && v > -0.1));
      if (shut && !api.dirty) { api.close(); return; }
      if (!calm.matches) {
        el.animate({ translate: ['0 ' + d + 'px', '0 0px'] }, { duration: 260, easing: EASE });
        bg.animate({ opacity: [bg.style.opacity, 1] }, 260);
      }
      el.style.translate = ''; bg.style.opacity = '';
      if (shut) api.dismiss();
    };
    el.addEventListener('touchend', drop);
    el.addEventListener('touchcancel', drop);
  }

  function ask(o) {
    return new Promise(res => {
      const sh = sheet(o.title, 'dlg');
      sh.body(`<p class="dlg-t">${o.html || esc(o.text || '')}</p>`);
      sh.foot(`<button class="btn" data-act="no">${esc(o.cancel || 'Cancelar')}</button><button class="btn ${o.danger ? 'dangerfill' : 'pri'}" data-act="yes">${esc(o.ok || 'Confirmar')}</button>`);
      let done = false;
      const fin = v => { if (done) return; done = true; sh.close(); res(v); };
      sh.on({ yes: () => fin(true), no: () => fin(false), close: () => fin(false) });
      sh.onClose = () => { if (!done) { done = true; res(false); } };
      const yes = sh.el.querySelector('[data-act="yes"]');
      if (yes) yes.focus({ preventScroll: true });
    });
  }
  function toast(msg, o) {
    o = o || {};
    const box = $('#toasts');
    while (box.children.length > 1) box.firstChild.remove();
    const t = document.createElement('div');
    t.className = 'toast ' + (o.kind || '');
    t.setAttribute('role', 'status');
    const span = document.createElement('span');
    span.textContent = msg;
    t.append(span);
    let timer;
    const kill = () => { clearTimeout(timer); t.remove(); };
    if (o.undo && o.undo.length) {
      const b = document.createElement('button');
      b.textContent = 'Anular';
      b.onclick = () => { kill(); St.commit(o.undo); toast('Alteração anulada.'); };
      t.append(b);
    }
    const x = document.createElement('button');
    x.className = 'tx';
    x.setAttribute('aria-label', 'Fechar aviso');
    x.innerHTML = ic('x');
    x.onclick = kill;
    t.append(x);
    box.append(t);
    timer = setTimeout(kill, o.ms || (o.undo ? 7000 : o.kind === 'warn' ? 8000 : 4500));
  }
  function guard(fn) {
    try { return fn(); } catch (e) { console.error(e); toast(e && e.message ? e.message : 'Algo correu mal.', { kind: 'warn' }); return null; }
  }

  // ---------------------------------------------------------------- formulário de movimento
  const TYPE_CHIP = { despesa: 'Despesa', receita: 'Receita', transferencia: 'Transferência', reembolso: 'Reembolso', divida: 'Dívida', acerto: 'Acerto' };
  const SAVED = { despesa: ['Despesa guardada', 'Despesa atualizada'], receita: ['Receita guardada', 'Receita atualizada'], transferencia: ['Transferência guardada', 'Transferência atualizada'], reembolso: ['Reembolso guardado', 'Reembolso atualizado'], divida: ['Dívida registada', 'Dívida atualizada'], acerto: ['Saldo acertado', 'Acerto atualizado'] };
  const DEBT_HELP = { emprestei: 'Sai dinheiro da tua conta e o amigo fica a dever-te.', devolveram: 'Entra dinheiro na tua conta e a dívida do amigo diminui. Não conta como receita.', pedi: 'Entra dinheiro na tua conta e ficas a dever ao amigo. Não conta como receita.', devolvi: 'Sai dinheiro da tua conta e a tua dívida diminui. Não conta como despesa.', jamedevia: 'Uma dívida de antes de começares a usar a app: o amigo já te devia este valor. Não mexe em nenhuma conta.', jalhedevia: 'Uma dívida de antes de começares a usar a app: já devias este valor ao amigo. Não mexe em nenhuma conta.' };
  const chip = (act, v, html, pressed, extra) => `<button class="chip" data-act="${act}" data-v="${esc(v)}" aria-pressed="${!!pressed}" ${extra || ''}>${html}</button>`;

  function newDraft(type, preset) {
    const d = {
      id: null, type: type || 'despesa', status: 'ok', amount: '', date: T(), accountId: null, toAccountId: null, categoryId: null, subId: null,
      place: '', note: '', splitOn: false, splitMode: 'iguais', split: [], paidBy: false, paidByFriendId: null, friendId: null, debtType: 'emprestei',
      target: '', autoAcc: true, autoCat: true, allCats: false, linkedId: null, recurringId: null, subscriptionId: null, createdAt: null, suggestion: null,
      tags: [], fxOn: false, fxCur: null, fxAmt: '', fxRateStr: '', shortKey: null, shorts: [], line: '', read: { place: '' },
    };
    Object.assign(d, preset || {});
    fixAccounts(d);
    return d;
  }
  function draftFrom(m) {
    const d = newDraft(m.type, {});
    Object.assign(d, {
      id: m.id, status: m.status, amount: m.amount == null || m.type === 'acerto' ? '' : C.moneyInput(Math.abs(m.amount)), date: m.date,
      accountId: m.accountId, toAccountId: m.toAccountId, categoryId: m.categoryId, subId: m.subId, place: m.place, note: m.note,
      paidBy: !!m.paidByFriendId, paidByFriendId: m.paidByFriendId, friendId: m.friendId, debtType: m.debtType || 'emprestei',
      target: m.target != null ? C.moneyInput(m.target * owes(m.accountId) || 0) : '', autoAcc: false, autoCat: false, linkedId: m.linkedId, recurringId: m.recurringId,
      subscriptionId: m.subscriptionId, createdAt: m.createdAt, allCats: false,
    });
    if (m.splits.length) {
      d.splitOn = true;
      d.split = m.splits.map(x => ({ friendId: x.friendId, amount: C.moneyInput(x.amount), paid: x.paid, paymentId: x.paymentId }));
      const eqs = C.equalSplit(m.amount || 0, m.splits.length);
      d.splitMode = m.splits.every(x => x.amount === eqs.each) && !m.splits.some(x => x.paid) ? 'iguais' : 'valores';
    }
    if (!d.accountId && m.type !== 'despesa') fixAccounts(d);
    d.tags = m.tags.slice();
    if (m.fxCurrency) { d.fxOn = true; d.fxCur = m.fxCurrency; d.fxAmt = C.moneyInput(m.fxAmount); d.fxRateStr = fmtRate(C.fxRate(m.fxAmount, m.amount)); }
    return d;
  }
  /** Num cartão de crédito escreve-se quanto se deve (120,00) e guarda-se o saldo (−120,00). */
  const owes = id => (cardOf(id) ? -1 : 1);
  function nonMealDefault() { return C.defaultAccountFor(S(), 'despesa', T(), { excludeMeal: true }); }
  function fixAccounts(d) {
    const s = S();
    const live = liveAccounts(d.accountId);
    if (!d.accountId || !live.some(a => a.id === d.accountId)) d.accountId = C.defaultAccountFor(s, d.type, T(), { excludeMeal: true });
    if (d.type === 'transferencia' && (!d.toAccountId || d.toAccountId === d.accountId)) {
      const since = C.addDays(T(), -120), counts = {};
      for (const m of s.movements) if (m.type === 'transferencia' && m.accountId === d.accountId && m.date >= since && live.some(a => a.id === m.toAccountId)) counts[m.toAccountId] = (counts[m.toAccountId] || 0) + 1;
      const usual = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
      const from = acc(d.accountId);
      const other = usual || (live.find(a => a.id !== d.accountId && a.group !== (from ? from.group : 'dia') && !a.meal) || live.find(a => a.id !== d.accountId && !a.meal) || {}).id;
      d.toAccountId = other || null;
    }
    mealPick(d);
  }
  /** Cartão refeição: sugerido em Alimentação/Restauração quando o saldo chega para o valor. Devolve true se mudou a conta. */
  function mealPick(d) {
    if (!d.autoAcc || d.type !== 'despesa' || d.paidBy) return false;
    const meal = S().accounts.find(a => a.meal && !a.archived);
    if (!meal) return false;
    const before = d.accountId;
    const food = C.FOOD_CATEGORIES.includes(d.categoryId);
    const bal = C.balances(S(), T())[meal.id];
    const amount = C.parseMoney(d.amount);
    const fits = bal > 0 && (amount == null || amount <= bal);
    if (food && fits) d.accountId = meal.id;
    else if (d.accountId === meal.id) d.accountId = nonMealDefault();
    return before !== d.accountId;
  }
  function catTiles(d) {
    const kind = d.type === 'receita' ? 'receita' : 'despesa';
    const list = C.sortedCategories(S(), kind, T());
    let shown = list;
    const cap = 7;
    if (!d.allCats && list.length > cap + 1) {
      shown = list.slice(0, cap);
      const sel = list.find(c => c.id === d.categoryId);
      if (sel && !shown.includes(sel)) shown = shown.slice(0, cap - 1).concat(sel);
    }
    const tiles = shown.map(c => `<button class="tile" data-act="f-cat" data-v="${esc(c.id)}" aria-pressed="${d.categoryId === c.id}">${tile(c.emoji)}<span>${esc(c.name).replace(/\//g, '/<wbr>')}</span></button>`).join('');
    const more = shown.length < list.length ? `<button class="tile more" data-act="f-allcats">${tile('', ic('more'))}<span>Todas (${list.length})</span></button>` : '';
    const c = cat(d.categoryId);
    const subs = c && c.subs.length ? `<div class="chips subs">${C.sortedSubs(S(), c, T()).map(x => chip('f-sub', x.id, esc(x.name), d.subId === x.id)).join('')}</div>` : '';
    const hint = d.suggestion ? `<p class="hint ok">${ic('check')}Sugestão pelo sítio: ${esc(catLabel(d.suggestion.categoryId, d.suggestion.subId))}${d.suggestion.source === 'historico' ? ' (como da última vez)' : ''}</p>` : '';
    return `<div class="fld"><span>Categoria${d.type === 'reembolso' ? ' da despesa reembolsada' : ''}</span><div class="tiles">${tiles}${more}</div>${subs}${hint}</div>`;
  }
  function accChips(act, selected, label, d) {
    const bal = C.balances(S(), T());
    const list = liveAccounts(selected).slice().sort((a, b) => (a.group === b.group ? 0 : a.group === 'dia' ? -1 : 1));
    return `<div class="fld"><span>${label}</span><div class="chips scroll">${list.map(a => chip(act, a.id, `${esc(a.name)} <small class="num">${esc(money(bal[a.id]))}</small>`, (!d || !d.paidBy) && selected === a.id)).join('')}${d && d.type === 'despesa' ? chip('f-paidby', '1', ic('user') + 'Pagou um amigo', d.paidBy) : ''}</div></div>`;
  }
  function accSection(d) {
    let h = accChips('f-acc', d.accountId, d.type === 'despesa' ? 'Conta' : 'Conta onde entrou', d.type === 'despesa' ? d : null);
    if (d.type === 'despesa' && d.paidBy) h += `<div class="fld"><span>Quem pagou?</span>${friendChips('f-pbfriend', d.paidByFriendId ? [d.paidByFriendId] : [])}</div><p class="hint">Regista só a <b>tua parte</b>: conta como gasto teu e como dívida ao amigo.</p>`;
    const a = acc(d.accountId), amount = C.parseMoney(d.amount);
    if (d.type === 'despesa' && !d.paidBy && a && amount != null) {
      const bal = C.balances(S(), T())[a.id];
      if (a.meal && amount > bal) h += `<p class="hint warn">${ic('alert')}O ${esc(a.name)} só tem ${esc(money(bal))}: com esta despesa fica negativo. Escolhe outra conta ou divide em duas despesas.</p>`;
    }
    return h;
  }
  function friendChips(act, selected) {
    const s = S();
    return `<div class="chips">${s.friends.map(f => chip(act, f.id, esc(f.name), selected.includes(f.id))).join('')}
      <span class="newf"><input class="in sm" id="nf-${act}" placeholder="Novo amigo" maxlength="40" autocomplete="off" aria-label="Nome do novo amigo"><button class="chip" data-act="f-addfriend" data-for="${act}">${ic('plus')}Adicionar</button></span></div>`;
  }
  function splitBlock(d) {
    let h = `<div class="fld" id="f-split"><button class="toggle" data-act="f-split" aria-pressed="${d.splitOn}"><span class="sw"></span>Dividir com amigos</button>`;
    if (d.splitOn) {
      h += friendChips('f-sfriend', d.split.map(x => x.friendId));
      if (d.split.length) {
        const anyPaid = d.split.some(x => x.paid);
        h += `<div class="chips seg">${chip('f-smode', 'iguais', 'Partes iguais', d.splitMode === 'iguais', anyPaid ? 'disabled' : '')}${chip('f-smode', 'valores', 'Valores', d.splitMode === 'valores')}</div>`;
        h += `<div class="split-list">${d.split.map((x, i) => `<div class="split-row"><span>${esc(frName(x.friendId))}${x.paid ? ' <em class="tag ok">pago</em>' : ''}</span>${d.splitMode === 'valores' && !x.paid ? `<input class="in sm num" inputmode="decimal" autocomplete="off" data-inp="f-samt" data-i="${i}" value="${esc(x.amount)}" placeholder="0,00" aria-label="Parte de ${esc(frName(x.friendId))}">` : `<b class="num" id="f-sv-${i}"></b>`}</div>`).join('')}</div>
          <p class="share">A tua parte: <b class="num" id="f-share"></b></p>`;
      }
    }
    return h + '</div>';
  }
  function dateBlock(d) {
    const t = T(), y = C.addDays(t, -1);
    return `<div class="fld"><span>Data: <b class="date-txt">${esc(C.isISODate(d.date) ? C.formatDate(d.date) + ', ' + C.weekday(d.date) : '—')}</b></span><div class="chips">${chip('f-date', t, 'Hoje', d.date === t)}${chip('f-date', y, 'Ontem', d.date === y)}<input type="date" class="in date" data-inp="f-dateinp" value="${esc(d.date)}" aria-label="Escolher outra data"></div></div>`;
  }
  function dynBlock(d) {
    const place = (label, ph) => `<label class="fld"><span>${label}</span><input class="in" id="f-place" data-inp="f-place" list="dl-places" value="${esc(d.place)}" placeholder="${ph}" autocomplete="off" maxlength="80"></label>`;
    const note = `<label class="fld"><span>Nota</span><input class="in" data-inp="f-note" value="${esc(d.note)}" placeholder="Opcional" maxlength="300" autocomplete="off"></label>`;
    let h = '';
    switch (d.type) {
      case 'despesa':
        h = `<div id="f-cats">${catTiles(d)}</div>${place('Sítio', 'Ex.: Continente')}<div id="f-acc">${accSection(d)}</div>${d.paidBy ? '' : splitBlock(d)}${dateBlock(d)}${note}${tagsBlock(d)}`;
        break;
      case 'receita':
        h = `<div id="f-cats">${catTiles(d)}</div>${place('Origem', 'Ex.: Empresa, Vinted…')}<div id="f-acc">${accSection(d)}</div>${dateBlock(d)}${note}${tagsBlock(d)}`;
        break;
      case 'reembolso':
        h = `<p class="hint">Um reembolso <b>abate ao gasto</b> da categoria e não conta como receita.</p><div id="f-cats">${catTiles(d)}</div>${place('Sítio', 'Ex.: Zara')}<div id="f-acc">${accSection(d)}</div>${dateBlock(d)}${note}${tagsBlock(d)}`;
        break;
      case 'transferencia': {
        const f = acc(d.accountId), t = acc(d.toAccountId);
        const hint = f && t && f.group === 'dia' && t.group === 'invest' ? 'Conta como <b>investido</b>, não como despesa.' : f && t && f.group === 'invest' && t.group === 'dia' ? 'Dinheiro que sai do investimento. Não conta como receita.' : t && cardOf(t.id) ? 'Paga o cartão. Não conta como despesa, porque as compras já contaram.' : 'Passa dinheiro entre as tuas contas. Não conta como despesa nem receita.';
        const fromBal = f ? C.balances(S(), null, d.id)[f.id] : 0;
        h = `${accChips('f-from', d.accountId, 'De')}
          <div class="chips tr-tools"><button class="chip" data-act="f-swap">${ic('swap')}Trocar origem e destino</button>${fromBal > 0 ? `<button class="chip" data-act="f-all">Todo o saldo: <span class="num">${esc(money(fromBal))}</span></button>` : ''}</div>
          ${accChips('f-to', d.toAccountId, 'Para')}<p class="hint">${hint}</p><div class="after" id="f-after" aria-live="polite"></div>${dateBlock(d)}${note}`;
        break;
      }
      case 'divida':
        h = `<div class="fld"><span>O que aconteceu?</span><div class="chips">${C.DEBT_TYPES.filter(t => !C.OLD_DEBTS.includes(t)).map(t => chip('f-debt', t, C.DEBT_LABEL[t], d.debtType === t)).join('')}</div>
            <span class="sub-lbl">Dívida de antes da app</span><div class="chips">${C.OLD_DEBTS.map(t => chip('f-debt', t, C.DEBT_LABEL[t], d.debtType === t)).join('')}</div><p class="hint">${DEBT_HELP[d.debtType]}</p></div>
          <div class="fld"><span>Amigo</span>${friendChips('f-friend', d.friendId ? [d.friendId] : [])}</div>${C.OLD_DEBTS.includes(d.debtType) ? '' : accChips('f-acc', d.accountId, 'Conta')}${dateBlock(d)}${note}`;
        break;
      case 'acerto':
        h = `${accChips('f-acc', d.accountId, 'Conta')}<label class="fld"><span>${cardOf(d.accountId) ? 'Quanto deves neste cartão' : 'Saldo real nesta conta'}</span><input class="in big num" id="f-target" inputmode="decimal" autocomplete="off" data-inp="f-target" value="${esc(d.target)}" placeholder="0,00"></label><p class="hint" id="f-acerto"></p>${dateBlock(d)}${note}`;
        break;
    }
    return h;
  }
  const FX = [['HUF', 'forint húngaro'], ['CZK', 'coroa checa'], ['PLN', 'zlóti polaco'], ['GBP', 'libra'], ['USD', 'dólar americano'], ['CHF', 'franco suíço'], ['DKK', 'coroa dinamarquesa'], ['SEK', 'coroa sueca'], ['NOK', 'coroa norueguesa'], ['RON', 'leu romeno'], ['TRY', 'lira turca'], ['MAD', 'dirham marroquino'], ['BRL', 'real brasileiro'], ['CAD', 'dólar canadiano'], ['AUD', 'dólar australiano'], ['JPY', 'iene']];
  const FX_TYPES = ['despesa', 'receita', 'reembolso'];
  function fmtRate(r) {
    if (r == null || !Number.isFinite(r)) return '';
    return (r >= 100 ? r.toFixed(2) : r >= 1 ? r.toFixed(4) : r.toFixed(6)).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  }
  function parseRate(v) {
    let t = String(v || '').trim().replace(/\s/g, '');
    if (!t) return null;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    const n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  function lastFxCurrency() {
    let best = null;
    for (const m of S().movements) if (m.fxCurrency && (!best || m.date > best.date)) best = m;
    return best ? best.fxCurrency : 'HUF';
  }
  function fxBlock(d) {
    if (!FX_TYPES.includes(d.type)) return '';
    if (!d.fxOn) return `<button class="link fx-link" data-act="f-fx">${ic('globe')}${d.type === 'receita' ? 'Recebi noutra moeda' : 'Paguei noutra moeda'}</button>`;
    const cur = d.fxCur || 'HUF';
    return `<div class="fx"><div class="fx-h"><span>${ic('globe')}Noutra moeda</span><button class="link" data-act="f-fx">Tirar</button></div>
      <div class="fx-grid">
        <label class="fld"><span>Moeda</span><select class="in" data-chg="f-fxcur">${FX.map(([c, n]) => `<option value="${c}" ${c === cur ? 'selected' : ''}>${c}, ${n}</option>`).join('')}</select></label>
        <label class="fld"><span>Valor em ${esc(cur)}</span><input class="in num" id="f-fxamt" data-inp="f-fxamt" inputmode="decimal" autocomplete="off" value="${esc(d.fxAmt)}" placeholder="0,00"></label>
        <label class="fld"><span>Câmbio: 1 € =</span><span class="fx-rate"><input class="in num" id="f-fxrate" data-inp="f-fxrate" inputmode="decimal" autocomplete="off" value="${esc(d.fxRateStr)}" placeholder="Ex.: 390,00"><b>${esc(cur)}</b></span></label>
      </div>
      <p class="hint">O valor em euros, em cima, é o que conta nas contas. Se o banco cobrou outro valor, corrige-o lá e eu acerto o câmbio.</p></div>`;
  }
  function tagsBlock(d) {
    if (!FX_TYPES.includes(d.type)) return '';
    const tags = S().tags.filter(t => !t.archived || d.tags.includes(t.id));
    return `<div class="fld"><span>Etiquetas <small class="opt">opcional, junta uma viagem, a época de provas…</small></span><div class="chips">${tags.map(t => chip('f-tag', t.id, '#' + esc(t.name), d.tags.includes(t.id))).join('')}<span class="newf"><input class="in sm" id="nt-f" placeholder="Nova etiqueta" maxlength="40" autocomplete="off" aria-label="Nova etiqueta"><button class="chip" data-act="f-addtag">${ic('plus')}Criar</button></span></div></div>`;
  }
  function shortcutsBlock(d) {
    if (d.id || (d.type !== 'despesa' && d.type !== 'receita')) { d.shorts = []; return ''; }
    d.shorts = C.frequentEntries(S(), T(), 6).filter(e => e.type === d.type);
    if (!d.shorts.length) return '';
    return `<div class="shortcuts"><span class="sc-lbl">${ic('bolt')}Repetir</span><div class="chips scroll">${d.shorts.map((e, i) => { const c = cat(e.categoryId); return chip('f-short', String(i), `${esc(e.place || (c ? c.name : ''))} <small class="num">${esc(money(e.amount))}</small>`, d.shortKey === e.key); }).join('')}</div></div>`;
  }
  // O registo por escrito só existe nos movimentos novos em que faz sentido: despesas e receitas.
  const lineOn = d => !d.id && (d.type === 'despesa' || d.type === 'receita');
  function lineText(d) {
    const r = d.read;
    if (!d.line.trim()) return 'Escreve numa linha, por exemplo «ontem 34 mercearia». Ou preenche os campos.';
    const got = [r.amount != null ? money(r.amount) : '', r.date ? dayName(r.date).toLowerCase() : '', r.categoryId ? catLabel(r.categoryId, r.subId) : '', r.friendId ? 'a meias com ' + frName(r.friendId) : ''].filter(Boolean);
    return got.length ? 'Percebi: ' + got.join(', ') + '.' + (r.amount == null ? ' Falta o valor.' : '') + (d.accountId ? (d.type === 'receita' ? ' Entra em ' : ' Sai de ') + accName(d.accountId) + '.' : '') : 'Falta o valor, por exemplo 12,50.';
  }
  /** Passa para os campos o que mudou na linha. O que ela não diz, e o que corrigiste à mão, fica como está. */
  function applyLine(d) {
    const was = d.read, r = C.readLine(S(), d.line, T());
    d.read = r;
    const kind = r.type || 'despesa';
    if (kind !== (was.type || 'despesa') && d.type !== kind) Object.assign(d, { type: kind, categoryId: null, subId: null, autoCat: true, splitOn: false, paidBy: false });
    if (r.amount !== was.amount) d.amount = r.amount == null ? '' : C.moneyInput(r.amount);
    if (r.date !== was.date) d.date = r.date || T();
    if (r.place !== was.place) d.place = r.place;
    if (r.accountId !== was.accountId) { d.accountId = r.accountId || null; d.autoAcc = !r.accountId; d.paidBy = false; }
    if (r.friendId !== was.friendId) { d.splitOn = !!r.friendId; d.splitMode = 'iguais'; d.split = r.friendId ? [{ friendId: r.friendId, amount: '', paid: false, paymentId: null }] : []; }
    if (d.autoCat) { d.categoryId = r.categoryId || null; d.subId = r.subId || null; d.suggestion = null; }
    fixAccounts(d);
  }
  function formBody(d) {
    const places = C.knownPlaces(S(), 300);
    return `<div id="f-err" class="ferr" role="alert"></div>
      ${lineOn(d) ? `<input id="f-line" class="line-in" data-inp="f-line" value="${esc(d.line)}" aria-label="Escreve o movimento numa linha" placeholder="12,50 almoço" autocomplete="off" enterkeyhint="done" maxlength="200"><p class="hint" id="f-read" aria-live="polite">${esc(lineText(d))}</p>` : ''}
      <div class="chips types" role="group" aria-label="Tipo de movimento">${C.TYPES.map(t => chip('f-type', t, TYPE_CHIP[t], d.type === t)).join('')}</div>
      ${d.type !== 'acerto' ? `<label class="amt-wrap${lineOn(d) ? ' sm' : ''}"><span class="sr">Valor em euros</span><input id="f-amount" class="amount-in num" data-inp="f-amount" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0,00" value="${esc(d.amount)}"><b>€</b></label>` : ''}
      ${shortcutsBlock(d)}
      <div id="f-fxw">${fxBlock(d)}</div>
      <div id="f-dyn">${dynBlock(d)}</div>
      <datalist id="dl-places">${places.map(p => `<option value="${esc(p)}"></option>`).join('')}</datalist>`;
  }
  function computeSplits(d, amount) {
    const errors = [];
    if (!d.splitOn || !d.split.length || d.paidBy) return { splits: [], errors };
    if (d.splitMode === 'iguais') {
      const { each } = C.equalSplit(amount || 0, d.split.length);
      return { splits: d.split.map(x => ({ friendId: x.friendId, amount: each, paid: x.paid, paymentId: x.paymentId })), errors };
    }
    const splits = d.split.map(x => {
      const v = C.parseMoney(x.amount);
      if (v == null || v <= 0) errors.push('Indica a parte de ' + frName(x.friendId) + ' (por exemplo 12,50).');
      return { friendId: x.friendId, amount: v > 0 ? v : 0, paid: x.paid, paymentId: x.paymentId };
    });
    return { splits, errors };
  }
  function buildMovement(d, confirming) {
    const s = S();
    const t = now();
    const bad = [];
    let amount = null;
    if (d.type !== 'acerto') {
      amount = C.parseMoney(d.amount);
      if (amount == null && (d.status !== 'pendente' || confirming)) bad.push(d.amount.trim() ? 'O valor não é válido. Escreve, por exemplo, 12,50.' : 'Indica o valor.');
      if (amount != null && amount < 0) bad.push('Escreve o valor sem o sinal de menos.');
    }
    const m = {
      id: d.id || C.uid('mv'), type: d.type, status: confirming ? 'ok' : d.status, date: d.date, place: d.place, note: d.note, amount,
      accountId: null, toAccountId: null, categoryId: null, subId: null, splits: [], paidByFriendId: null, friendId: null, debtType: null, target: null,
      linkedId: d.linkedId, recurringId: d.recurringId, subscriptionId: d.subscriptionId, createdAt: d.createdAt || t, updatedAt: t,
    };
    switch (d.type) {
      case 'despesa':
        m.categoryId = d.categoryId; m.subId = d.subId;
        if (d.paidBy) { m.paidByFriendId = d.paidByFriendId; if (!d.paidByFriendId) bad.push('Escolhe o amigo que pagou.'); }
        else { m.accountId = d.accountId; const r = computeSplits(d, amount); m.splits = r.splits; bad.push(...r.errors); }
        break;
      case 'receita': case 'reembolso':
        m.categoryId = d.categoryId; m.subId = d.subId; m.accountId = d.accountId;
        break;
      case 'transferencia':
        m.accountId = d.accountId; m.toAccountId = d.toAccountId;
        break;
      case 'divida':
        m.debtType = d.debtType; m.friendId = d.friendId; m.accountId = C.OLD_DEBTS.includes(d.debtType) ? null : d.accountId;
        break;
      case 'acerto': {
        m.accountId = d.accountId;
        const target = C.parseMoney(d.target);
        if (target == null) bad.push(d.target.trim() ? 'O saldo real não é válido. Escreve, por exemplo, 35,40.' : 'Indica o saldo real da conta.');
        else { const cur = C.balances(s, d.date, d.id)[d.accountId] || 0; m.target = target * owes(d.accountId) || 0; m.amount = m.target - cur; }
        break;
      }
    }
    m.tags = (d.tags || []).filter(id => tagOf(id));
    if (d.fxOn && FX_TYPES.includes(d.type)) {
      const fx = C.parseMoney(d.fxAmt);
      if (!(fx > 0)) bad.push('Indica o valor em ' + (d.fxCur || 'moeda estrangeira') + '.');
      else { m.fxCurrency = d.fxCur || 'HUF'; m.fxAmount = fx; }
    }
    if (!C.isISODate(m.date)) bad.push('Escolhe uma data válida.');
    const nm = C.normMovement(m);
    const errs = bad.length ? bad : (nm ? C.validateMovement(s, nm) : ['Falta informação no movimento.']);
    return { m: nm, errors: [...new Set(errs)] };
  }

  function openMov(opt) {
    opt = opt || {};
    if (!S()) return;
    const ex = opt.id ? S().movements.find(m => m.id === opt.id) : null;
    if (opt.id && !ex) { toast('Este movimento já não existe.'); return; }
    const d = ex ? draftFrom(ex) : newDraft(opt.type || 'despesa', opt.preset);
    const NEW_TITLE = { despesa: 'Nova despesa', receita: 'Nova receita', transferencia: 'Nova transferência', reembolso: 'Novo reembolso', divida: 'Nova dívida', acerto: 'Acertar saldo' };
    const titleFor = () => (ex ? (ex.status === 'pendente' ? 'Confirmar movimento' : ex.type === 'transferencia' && d.type === 'transferencia' ? 'Editar transferência' : 'Editar movimento') : NEW_TITLE[d.type] || 'Novo movimento');
    const sh = sheet(titleFor(), 'mov');
    const errBox = () => sh.el.querySelector('#f-err');
    const paint = (focusAmount) => {
      const h3 = sh.el.querySelector('.sheet-h h3');
      if (h3) { h3.textContent = titleFor(); sh.el.setAttribute('aria-label', titleFor()); }
      sh.body(formBody(d));
      sh.foot(d.status === 'pendente'
        ? `<button class="btn" data-act="f-skip">Saltar desta vez</button><button class="btn pri" data-act="f-save" data-confirm="1">Confirmar</button>`
        : `${ex ? `<button class="btn danger" data-act="f-del" aria-label="Apagar movimento">${ic('trash')}</button>` : ''}<button class="btn pri" data-act="f-save">${ex ? 'Guardar alterações' : 'Guardar'}</button>`);
      live();
      showSelected(sh.el);
      if (focusAmount) { const a = sh.el.querySelector('#f-line') || sh.el.querySelector('#f-amount') || sh.el.querySelector('#f-target'); if (a) { try { a.focus({ preventScroll: true }); } catch (e) { a.focus(); } } }
    };
    const paintDyn = () => { const el = sh.el.querySelector('#f-dyn'); if (el) { el.innerHTML = dynBlock(d); showSelected(el); } live(); };
    const paintPart = (id, html) => { const el = sh.el.querySelector(id); if (el) el.innerHTML = html; };
    const paintAcc = () => { const el = sh.el.querySelector('#f-acc'); if (el) { el.innerHTML = accSection(d); showSelected(el); } };
    const paintFx = () => { const el = sh.el.querySelector('#f-fxw'); if (el) el.innerHTML = fxBlock(d); };
    const fxToAmount = () => {
      const fx = C.parseMoney(d.fxAmt), r = parseRate(d.fxRateStr);
      if (!(fx > 0) || !r) return;
      d.amount = C.moneyInput(C.fxToEur(fx, r));
      const a = sh.el.querySelector('#f-amount');
      if (a) a.value = d.amount;
      live();
      if (d.type === 'despesa' && (mealPick(d) || (acc(d.accountId) || {}).meal)) paintAcc();
    };
    const addTag = () => {
      const input = sh.el.querySelector('#nt-f');
      const name = input ? input.value.trim() : '';
      if (!name) { if (input) input.focus(); return; }
      const existing = S().tags.find(t => t.name.toLowerCase() === name.toLowerCase());
      let id = existing && existing.id;
      if (!id) { id = C.uid('tag'); St.commit([{ coll: 'tags', id, value: { id, name, updatedAt: now() } }]); }
      else if (existing.archived) St.commit([{ coll: 'tags', id, value: Object.assign({}, existing, { archived: false, updatedAt: now() }) }]);
      if (!d.tags.includes(id)) d.tags = d.tags.concat(id);
      paintDyn();
    };
    const showSelected = root => { $$('.chips.scroll .chip[aria-pressed="true"]', root).forEach(c => { const row = c.parentElement; const x = c.offsetLeft - row.offsetLeft - 16; if (x > row.scrollLeft + row.clientWidth - c.offsetWidth - 16 || x < row.scrollLeft) row.scrollLeft = Math.max(0, x); }); };
    const live = () => {
      const amount = C.parseMoney(d.amount);
      if (d.type === 'despesa' && d.splitOn && d.split.length) {
        const { splits } = computeSplits(d, amount);
        const sum = splits.reduce((n, x) => n + x.amount, 0);
        splits.forEach((x, i) => { const el = sh.el.querySelector('#f-sv-' + i); if (el) el.textContent = money(x.amount); });
        const el = sh.el.querySelector('#f-share');
        if (el) { el.textContent = amount == null ? '—' : money(amount - sum); el.classList.toggle('neg', amount != null && amount - sum < 0); }
      }
      if (d.type === 'transferencia') {
        const el = sh.el.querySelector('#f-after');
        if (el) {
          const f = acc(d.accountId), t = acc(d.toAccountId);
          if (!f || !t || f.id === t.id || amount == null || amount <= 0) el.innerHTML = '';
          else {
            const b = C.balances(S(), null, d.id);
            const fa = b[f.id] - amount, ta = b[t.id] + amount;
            el.innerHTML = `<span>Depois da transferência</span><span class="aft-row"><span>${esc(f.name)}</span><b class="num ${fa < 0 ? 'neg' : ''}">${esc(money(fa))}</b></span><span class="aft-row"><span>${esc(t.name)}</span><b class="num">${esc(money(ta))}</b></span>${fa < 0 && !cardOf(f.id) ? `<span class="hint warn">${ic('alert')}${esc(f.name)} fica com saldo negativo.</span>` : ''}`;
          }
        }
      }
      if (d.type === 'acerto') {
        const el = sh.el.querySelector('#f-acerto');
        if (!el) return;
        const k = owes(d.accountId), cur = (C.balances(S(), d.date, d.id)[d.accountId] || 0) * k;
        const target = C.parseMoney(d.target);
        const a = acc(d.accountId);
        let txt = `Na app, a ${C.formatDate(d.date)}, ${k < 0 ? 'deves ' + money(cur) + ' neste cartão' : 'esta conta tem ' + money(cur)}.`;
        if (target != null) txt += target === cur ? ' Está certo, não há nada a acertar.' : ` O acerto ${k < 0 ? 'da dívida ' : ''}será de ${money(target - cur, { sign: true })}.`;
        if (a && a.group === 'invest') txt += ' Numa conta de investimento, o acerto regista a valorização (ou desvalorização) e não conta como receita.';
        else txt += ' O acerto não conta como despesa nem receita.';
        el.textContent = txt;
      }
    };
    const suggest = () => {
      if (!['despesa', 'receita', 'reembolso'].includes(d.type) || !d.autoCat) return;
      const sug = C.suggestCategory(S(), d.place, d.type === 'reembolso' ? 'despesa' : d.type);
      const changed = (sug ? sug.categoryId + sug.subId : '') !== (d.suggestion ? d.suggestion.categoryId + d.suggestion.subId : '');
      if (!changed) return;
      d.suggestion = sug;
      if (sug) { d.categoryId = sug.categoryId; d.subId = sug.subId; } else { d.categoryId = null; d.subId = null; }
      mealPick(d);
      paintPart('#f-cats', catTiles(d));
      paintAcc();
    };
    const addFriend = (forAct) => {
      const input = sh.el.querySelector('#nf-' + forAct);
      const name = input ? input.value.trim() : '';
      if (!name) { if (input) input.focus(); return; }
      const existing = S().friends.find(f => f.name.toLowerCase() === name.toLowerCase());
      let id = existing && existing.id;
      if (!id) { id = C.uid('f'); St.commit([{ coll: 'friends', id, value: { id, name, updatedAt: now() } }]); }
      if (forAct === 'f-sfriend') { if (!d.split.some(x => x.friendId === id)) d.split.push({ friendId: id, amount: '', paid: false, paymentId: null }); }
      else if (forAct === 'f-pbfriend') d.paidByFriendId = id;
      else d.friendId = id;
      paintDyn();
    };
    /** Uma divisão com partes já pagas não se desliga: o pagamento ficava sem despesa. */
    const lockedSplit = () => {
      const paid = d.splitOn && d.split.find(x => x.paid);
      if (paid) toast(frName(paid.friendId) + ' já pagou a parte: desmarca o pagamento em Quem me deve primeiro.', { kind: 'warn' });
      return !!paid;
    };
    const save = (confirming) => {
      const { m, errors } = buildMovement(d, confirming);
      if (errors.length) {
        const box = errBox();
        box.innerHTML = `${ic('alert')}<ul>${errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`;
        box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return;
      }
      const s = S();
      const months = [C.monthKey(m.date)];
      const before = C.budgetStatus(s, months[0]);
      const changes = [{ coll: 'movements', id: m.id, value: m }];
      if (ex && ex.type === 'despesa' && m.type !== 'despesa') for (const p of C.linkedPayments(s, ex)) changes.push({ coll: 'movements', id: p.id, value: null });
      if (m.fxCurrency && m.amount > 0) {
        const r = C.fxRate(m.fxAmount, m.amount), fx = s.settings.fx || {};
        if (r && fx[m.fxCurrency] !== r) changes.push({ coll: 'settings', value: Object.assign({}, s.settings, { fx: Object.assign({}, fx, { [m.fxCurrency]: r }), updatedAt: now() }) });
      }
      // subscrição noutra moeda: o que o banco cobrou agora passa a ser a estimativa
      const sub = m.fxCurrency && m.status === 'ok' && s.subscriptions.find(x => x.id === m.subscriptionId && x.fxCurrency === m.fxCurrency);
      if (sub && sub.amount !== m.amount) changes.push({ coll: 'subscriptions', id: sub.id, value: Object.assign({}, sub, { amount: m.amount, updatedAt: now() }) });
      const inv = guard(() => St.commit(changes));
      if (!inv) return;
      sh.close();
      const verb = SAVED[m.type][ex && ex.status !== 'pendente' ? 1 : 0];
      toast(`${confirming ? 'Confirmado' : verb}, ${money(Math.abs(m.amount || 0))}${m.type === 'transferencia' ? ', ' + accName(m.accountId) + ' → ' + accName(m.toAccountId) : ''}`, { undo: inv });
      budgetToasts(m, before);
    };
    sh.on({
      'f-type': el => { const t = el.dataset.v; if (t === d.type) return; d.type = t; d.categoryId = null; d.subId = null; d.suggestion = null; d.autoCat = true; d.paidBy = false; d.autoAcc = !ex; d.shortKey = null; if (t !== 'despesa') d.splitOn = false; if (!FX_TYPES.includes(t)) d.fxOn = false; fixAccounts(d); paint(); if (d.place && ['despesa', 'receita', 'reembolso'].includes(t)) suggest(); },
      'f-short': el => {
        const e = d.shorts[+el.dataset.v];
        if (!e) return;
        Object.assign(d, { categoryId: e.categoryId, subId: e.subId, place: e.place, accountId: e.accountId, amount: C.moneyInput(e.amount), tags: (e.tags || []).filter(t => tagOf(t)), line: '', read: { place: '' }, autoAcc: false, autoCat: false, suggestion: null, shortKey: e.key, paidBy: false, splitOn: false, split: [], fxOn: false });
        paint();
        const a = sh.el.querySelector('#f-amount');
        if (a) { a.focus({ preventScroll: true }); a.select(); }
      },
      'f-tag': el => { const id = el.dataset.v; d.tags = d.tags.includes(id) ? d.tags.filter(x => x !== id) : d.tags.concat(id); paintDyn(); },
      'f-addtag': () => addTag(),
      'f-fx': () => {
        d.fxOn = !d.fxOn;
        if (d.fxOn && !d.fxCur) d.fxCur = lastFxCurrency();
        if (d.fxOn && !d.fxRateStr) d.fxRateStr = fmtRate((S().settings.fx || {})[d.fxCur]);
        paintFx();
        if (d.fxOn) { const i = sh.el.querySelector('#f-fxamt'); if (i) i.focus({ preventScroll: true }); }
      },
      'f-cat': el => { d.categoryId = el.dataset.v; d.subId = null; d.autoCat = false; d.suggestion = null; mealPick(d); paintDyn(); },
      'f-allcats': () => { d.allCats = true; paintPart('#f-cats', catTiles(d)); },
      'f-sub': el => { d.subId = d.subId === el.dataset.v ? null : el.dataset.v; d.autoCat = false; d.suggestion = null; paintPart('#f-cats', catTiles(d)); },
      'f-acc': el => { d.accountId = el.dataset.v; d.paidBy = false; d.autoAcc = false; paintDyn(); },
      'f-from': el => { const v = el.dataset.v; if (v === d.toAccountId) d.toAccountId = d.accountId; d.accountId = v; fixAccounts(d); paintDyn(); },
      'f-to': el => { const v = el.dataset.v; if (v === d.accountId) d.accountId = d.toAccountId; d.toAccountId = v; fixAccounts(d); paintDyn(); },
      'f-swap': () => { const a = d.accountId; d.accountId = d.toAccountId; d.toAccountId = a; fixAccounts(d); paintDyn(); },
      'f-all': () => { const b = C.balances(S(), null, d.id)[d.accountId] || 0; if (b <= 0) return; d.amount = C.moneyInput(b); const i = sh.el.querySelector('#f-amount'); if (i) i.value = d.amount; live(); },
      'f-paidby': () => { if (lockedSplit()) return; d.paidBy = !d.paidBy; d.autoAcc = false; if (d.paidBy) { d.splitOn = false; } paintDyn(); },
      'f-pbfriend': el => { d.paidByFriendId = el.dataset.v; paintDyn(); },
      'f-friend': el => { d.friendId = el.dataset.v; paintDyn(); },
      'f-debt': el => {
        d.debtType = el.dataset.v;
        const start = S().settings.startDate;
        if (!d.id && C.OLD_DEBTS.includes(d.debtType) && d.date >= start) d.date = C.addDays(start, -1);
        paintDyn();
      },
      'f-split': () => { if (lockedSplit()) return; d.splitOn = !d.splitOn; paintDyn(); },
      'f-sfriend': el => {
        const id = el.dataset.v;
        const i = d.split.findIndex(x => x.friendId === id);
        if (i >= 0) { if (d.split[i].paid) { toast(frName(id) + ' já pagou a parte: desmarca o pagamento em Quem me deve primeiro.', { kind: 'warn' }); return; } d.split.splice(i, 1); }
        else d.split.push({ friendId: id, amount: '', paid: false, paymentId: null });
        paintDyn();
      },
      'f-smode': el => { d.splitMode = el.dataset.v; if (d.splitMode === 'valores') { const { splits } = computeSplits(Object.assign({}, d, { splitMode: 'iguais' }), C.parseMoney(d.amount)); d.split.forEach((x, i) => { if (!x.amount && splits[i]) x.amount = C.moneyInput(splits[i].amount); }); } paintDyn(); },
      'f-addfriend': el => addFriend(el.dataset.for),
      'f-date': el => { d.date = el.dataset.v; paintDyn(); },
      'f-save': el => save(!!el.dataset.confirm),
      'f-del': () => deleteMovement(d.id, sh),
      'f-skip': () => skipPending(d.id, sh),
    });
    sh.onInp({
      'f-line': el => {
        d.line = el.value;
        const type = d.type;
        applyLine(d);
        if (d.type !== type) { paint(); const i = sh.el.querySelector('#f-line'); i.focus({ preventScroll: true }); i.setSelectionRange(d.line.length, d.line.length); return; }
        paintDyn();
        sh.el.querySelector('#f-amount').value = d.amount;
        sh.el.querySelector('#f-read').textContent = lineText(d);
      },
      'f-amount': el => {
        d.amount = el.value; live();
        if (d.type === 'despesa' && (mealPick(d) || (acc(d.accountId) || {}).meal)) paintAcc();
        if (d.fxOn) { const fx = C.parseMoney(d.fxAmt), eur = C.parseMoney(d.amount); if (fx > 0 && eur > 0) { d.fxRateStr = fmtRate(C.fxRate(fx, eur)); const r = sh.el.querySelector('#f-fxrate'); if (r) r.value = d.fxRateStr; } }
      },
      'f-fxamt': el => { d.fxAmt = el.value; fxToAmount(); },
      'f-fxrate': el => { d.fxRateStr = el.value; fxToAmount(); },
      'f-place': el => { d.place = el.value; suggest(); },
      'f-note': el => { d.note = el.value; },
      'f-target': el => { d.target = el.value; live(); },
      'f-samt': el => { const x = d.split[+el.dataset.i]; if (x) x.amount = el.value; live(); },
      'f-dateinp': el => { if (C.isISODate(el.value)) { d.date = el.value; $$('[data-act="f-date"]', sh.el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === d.date))); const dt = sh.el.querySelector('.date-txt'); if (dt) dt.textContent = C.formatDate(d.date) + ', ' + C.weekday(d.date); live(); } },
    });
    sh.onChg({
      'f-fxcur': el => { d.fxCur = el.value; const r = (S().settings.fx || {})[d.fxCur]; d.fxRateStr = fmtRate(r); paintFx(); fxToAmount(); },
    });
    sh.el.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('input:not([type=date])')) {
        if (e.target.id === 'nt-f') { e.preventDefault(); addTag(); return; }
        if (e.target.id && e.target.id.startsWith('nf-')) { e.preventDefault(); addFriend(e.target.id.slice(3)); return; }
        if (e.target.id === 'f-line' || e.target.id === 'f-amount' || e.target.id === 'f-target' || e.target.id === 'f-place') { e.preventDefault(); if (e.target.id === 'f-place') e.target.blur(); else save(d.status === 'pendente'); }
      }
    });
    paint(!ex || ex.status === 'pendente');
  }

  function budgetToasts(m, before) {
    if (m.type === 'despesa' || m.type === 'reembolso') {
      for (const b of C.budgetAlerts(before, C.budgetStatus(S(), C.monthKey(m.date)))) {
        const o = b.budget.period === 'anual' ? 'orçamento anual' : 'orçamento';
        toast(b.level === 'limite' ? `${catLabel(b.budget.categoryId, b.budget.subId)}: ${b.remaining < 0 ? 'excedeste o ' + o + ' em ' + money(-b.remaining) : 'chegaste ao limite do ' + o} (${money(b.spent)} de ${money(b.limit)}).` : `${catLabel(b.budget.categoryId, b.budget.subId)}: já vais em ${C.formatPct(b.pct)} do ${o}.`, { kind: 'warn' });
      }
    }
  }
  /** «Confirmar» de um toque: só quando já não falta nada (senão abre-se o formulário). */
  function confirmPending(id) {
    const m = S().movements.find(x => x.id === id);
    if (!m) return;
    const before = C.budgetStatus(S(), C.monthKey(m.date));
    const inv = guard(() => St.commit([{ coll: 'movements', id, value: Object.assign({}, m, { status: 'ok', updatedAt: now() }) }]));
    if (!inv) return;
    toast(`${movInfo(m).title} confirmado, ${money(m.amount)}.`, { undo: inv });
    budgetToasts(m, before);
  }
  async function deleteMovement(id, sh) {
    const s = S();
    const m = s.movements.find(x => x.id === id);
    if (!m) return;
    const i = movInfo(m);
    const linked = C.linkedPayments(s, m);
    const covers = s.movements.filter(x => x.type === 'despesa' && x.splits.some(sp => sp.paymentId === id));
    let html = `<b>${esc(i.title)}</b>, ${esc(i.amount)}, ${esc(C.formatDate(m.date))}`;
    if (linked.length) html += `<br><br>Também apago ${linked.length === 1 ? 'o pagamento ligado' : 'os ' + linked.length + ' pagamentos ligados'}: ${esc(linked.map(p => frName(p.friendId) + ' ' + money(p.amount)).join(', '))}.`;
    if (covers.length) html += `<br><br>${covers.length === 1 ? 'A parte que este pagamento cobria volta' : 'As partes que este pagamento cobria voltam'} a ficar por pagar.`;
    if (!(await ask({ title: 'Apagar este movimento?', html, ok: 'Apagar', danger: true }))) return;
    const inv = guard(() => St.commit(C.deleteMovementChanges(S(), id, now())));
    if (!inv) return;
    if (sh) sh.close();
    toast('Movimento apagado.', { undo: inv });
  }
  async function skipPending(id, sh) {
    const m = S().movements.find(x => x.id === id);
    if (!m) return;
    if (!(await ask({ title: 'Saltar desta vez?', html: `<b>${esc(m.place || movInfo(m).title)}</b> de ${esc(C.formatDate(m.date))} não entra no caderno. As próximas vezes continuam marcadas.`, ok: 'Saltar', danger: true }))) return;
    const inv = St.commit([{ coll: 'movements', id, value: null }]);
    if (sh) sh.close();
    toast('Saltado desta vez.', { undo: inv });
  }

  // ---------------------------------------------------------------- contas
  const ACC_EMOJIS = ['🏦', '🏠', '🍽️', '💳', '💶', '🐷', '📈', '🪙', '🧾', '💼'];
  function emojiPick(act, list, cur) {
    const all = cur && !list.includes(cur) ? [cur].concat(list) : list;
    return `<div class="emojis">${all.map((e, i) => `<button class="em" data-act="${act}" data-v="${esc(e)}" aria-pressed="${e === cur}" aria-label="Ícone ${i + 1}">${tile(e)}</button>`).join('')}</div>`;
  }
  function openAccount(id) {
    const s = S();
    const ex = id ? acc(id) : null, card = ex && cardOf(id);
    const d = ex ? Object.assign({}, ex, { initialStr: C.moneyInput(ex.initial), costStr: ex.costBasis != null ? C.moneyInput(ex.costBasis) : '', sinceStr: C.accountSince(s, ex) }) : { id: C.uid('acc'), name: '', emoji: '🏦', group: 'dia', initial: 0, initialStr: '', costStr: '', sinceStr: T(), order: Math.max(0, ...s.accounts.map(a => a.order)) + 1, archived: false, meal: false, ibans: [] };
    const payers = s.accounts.filter(a => a.id !== d.id && a.group === 'dia' && !a.meal && !cardOf(a.id) && (!a.archived || (card && a.id === card.payFrom)));
    Object.assign(d, { limitStr: card && card.limit ? C.moneyInput(card.limit) : '', closeStr: card ? String(card.closeDay) : '', payStr: card ? String(card.payDay) : '', payFrom: card ? card.payFrom : (payers.find(a => a === C.mainAccount(s)) || payers[0] || {}).id, part: !!card && card.payPct < 100, pctStr: card && card.payPct < 100 ? String(card.payPct) : '' });
    if (card) { d.group = 'cartao'; d.initialStr = C.moneyInput(-ex.initial || 0); }
    const sh = sheet(ex ? card ? 'Editar cartão' : 'Editar conta' : 'Nova conta');
    const refs = ex ? C.accountRefs(s, ex.id) : { movements: 0, recurring: 0, subscriptions: 0, cards: 0 };
    const cardFields = () => `<div class="two-col"><label class="fld"><span>Fecha no dia</span><input class="in num" data-inp="a-close" inputmode="numeric" maxlength="2" value="${esc(d.closeStr)}" placeholder="Ex.: 20" autocomplete="off"></label>
        <label class="fld"><span>Paga no dia</span><input class="in num" data-inp="a-pay" inputmode="numeric" maxlength="2" value="${esc(d.payStr)}" placeholder="Ex.: 10" autocomplete="off"></label></div>
        <div class="two-col"><label class="fld"><span>Conta que paga</span><select class="in" data-chg="a-from">${payers.some(a => a.id === d.payFrom) ? '' : '<option value="">Escolher…</option>'}${payers.map(a => `<option value="${esc(a.id)}" ${a.id === d.payFrom ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>
        <label class="fld"><span>Limite (opcional)</span><input class="in num" data-inp="a-limit" inputmode="decimal" value="${esc(d.limitStr)}" placeholder="0,00" autocomplete="off"></label></div>
        <div class="fld"><span>Em cada mês pagas</span><div class="chips seg">${chip('a-part', '', 'Tudo', !d.part)}${chip('a-part', '1', 'Uma parte', d.part)}</div></div>
        ${d.part ? `<label class="fld"><span>Percentagem da dívida</span><input class="in num" data-inp="a-pct" inputmode="numeric" maxlength="2" value="${esc(d.pctStr)}" placeholder="Ex.: 10" autocomplete="off"></label><p class="hint">O resto continua em dívida. A app não calcula os juros: no dia, corrige o valor pelo que o banco cobrar.</p>` : ''}`;
    const paint = () => {
      sh.body(`<div id="a-err" class="ferr" role="alert"></div>
        <label class="fld"><span>Nome</span><input class="in" id="a-name" data-inp="a-name" value="${esc(d.name)}" maxlength="60" placeholder="Ex.: Millennium"></label>
        <div class="fld"><span>Ícone</span>${emojiPick('a-em', ACC_EMOJIS, d.emoji)}</div>
        <div class="fld"><span>Grupo</span><div class="chips pers">${chip('a-group', 'dia', 'Dia a dia', d.group === 'dia')}${chip('a-group', 'invest', 'Investimento', d.group === 'invest')}${chip('a-group', 'cartao', 'Cartão de crédito', d.group === 'cartao')}</div>${d.group === 'cartao' ? '<p class="hint">Cada compra conta nos Gastos no dia em que a fazes. O pagamento ao banco é só uma transferência.</p>' : ''}</div>
        ${d.group === 'cartao' ? cardFields() : ''}
        <div class="two-col"><label class="fld"><span>${d.group === 'cartao' ? 'Quanto deves' : 'Saldo inicial'}</span><input class="in num" data-inp="a-initial" inputmode="decimal" value="${esc(d.initialStr)}" placeholder="0,00" autocomplete="off"></label>
        <label class="fld"><span>Em</span><input type="date" class="in" data-inp="a-since" value="${esc(d.sinceStr)}"></label></div>
        <p class="muted small">Movimentos anteriores a esta data contam nos Gastos, mas não mexem ${d.group === 'cartao' ? 'na dívida (já estão dentro dela)' : 'no saldo (já estão dentro dele)'}.</p>
        ${d.group === 'cartao' ? '' : d.group === 'invest' ? `<label class="fld"><span>Capital investido até essa data (opcional)</span><input class="in num" data-inp="a-cost" inputmode="decimal" value="${esc(d.costStr)}" placeholder="Igual ao saldo inicial" autocomplete="off"></label><p class="muted small">Se o saldo inicial já tinha ganhos, indica quanto lá puseste: é a base para calcular a rentabilidade.</p>` : `<button class="toggle" data-act="a-meal" aria-pressed="${d.meal}"><span class="sw"></span>É um cartão refeição (sugerido em Alimentação e Restauração)</button>`}
        ${ex ? `<button class="toggle" data-act="a-arch" aria-pressed="${d.archived}"><span class="sw"></span>Arquivada (deixa de aparecer no registo)</button>` : ''}
        ${ex ? `<p class="muted small">${refs.movements ? plural(refs.movements, 'movimento usa', 'movimentos usam') + ' esta conta: em vez de a apagar, podes arquivá-la.' : 'Sem movimentos: podes apagá-la.'}</p>` : ''}`);
      sh.foot(`${ex && !refs.movements && !refs.recurring && !refs.subscriptions && !refs.cards ? `<button class="btn danger" data-act="a-del" aria-label="Apagar conta">${ic('trash')}</button>` : ''}<button class="btn pri" data-act="a-save">Guardar</button>`);
    };
    sh.on({
      'a-group': el => {
        const was = d.group, v = C.parseMoney(d.initialStr);
        d.group = el.dataset.v;
        // uma conta que já existe muda de sinal: o saldo de −50 é uma dívida de 50
        if (ex && v && (was === 'cartao') !== (d.group === 'cartao')) d.initialStr = C.moneyInput(-v);
        if (d.group === 'cartao' && d.emoji === '🏦') d.emoji = '💳';
        paint();
      },
      'a-part': el => { d.part = !!el.dataset.v; paint(); },
      'a-meal': () => { d.meal = !d.meal; paint(); },
      'a-arch': () => { d.archived = !d.archived; paint(); },
      'a-save': () => {
        const initial = d.initialStr.trim() === '' ? 0 : C.parseMoney(d.initialStr);
        const costBasis = d.group === 'invest' && d.costStr.trim() !== '' ? C.parseMoney(d.costStr) : null;
        const isCard = d.group === 'cartao', errs = [];
        const day = t => (/^\d{1,2}$/.test(t.trim()) && +t >= 1 && +t <= 31 ? +t : null);
        const closeDay = day(d.closeStr), payDay = day(d.payStr), limit = d.limitStr.trim() === '' ? null : C.parseMoney(d.limitStr), payPct = d.part ? +d.pctStr : 100;
        if (d.group === 'invest' && d.costStr.trim() !== '' && (costBasis == null || costBasis < 0)) errs.push('O capital investido não é válido. Escreve, por exemplo, 900,00, ou deixa vazio.');
        if (!d.name.trim()) errs.push('Dá um nome à conta.');
        if (initial == null) errs.push((isCard ? 'O que deves' : 'O saldo inicial') + ' não é válido. Escreve, por exemplo, 120,50.');
        if (isCard) {
          if (!closeDay || !payDay) errs.push('Indica em que dia fecha o extrato e em que dia pagas, de 1 a 31. Vêm no extrato do cartão.');
          if (!payers.some(a => a.id === d.payFrom)) errs.push('Escolhe a conta que paga o cartão.');
          if (d.limitStr.trim() !== '' && !(limit > 0)) errs.push('O limite não é válido. Escreve, por exemplo, 1500, ou deixa vazio.');
          if (!(Number.isInteger(payPct) && payPct >= 1 && payPct <= 100)) errs.push('Indica a percentagem que pagas, de 1 a 99.');
        }
        if (S().accounts.some(a => a.id !== d.id && a.name.trim().toLowerCase() === d.name.trim().toLowerCase())) errs.push('Já tens uma conta com este nome.');
        if (errs.length) { sh.el.querySelector('#a-err').innerHTML = `${ic('alert')}<ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`; return; }
        if (!C.isISODate(d.sinceStr)) errs.push('Escolhe a data do saldo inicial.');
        if (errs.length) { sh.el.querySelector('#a-err').innerHTML = `${ic('alert')}<ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`; return; }
        const since = d.sinceStr === S().settings.startDate ? null : d.sinceStr;
        const value = { id: d.id, name: d.name.trim(), emoji: d.emoji.trim(), group: isCard ? 'dia' : d.group, initial: isCard ? -initial || 0 : initial, costBasis, since, ibans: d.ibans || [], order: d.order, archived: d.archived, meal: d.group === 'dia' && d.meal, updatedAt: now() };
        const changes = [{ coll: 'accounts', id: d.id, value }];
        if (isCard) changes.push({ coll: 'cards', id: d.id, value: { id: d.id, limit, closeDay, payDay, payFrom: d.payFrom, payPct, updatedAt: now(),
          nextDate: card && card.payDay === payDay ? card.nextDate : C.firstOccurrence(C.addDays(T(), 1), { period: 'mensal', day: payDay }) } });
        else if (card) changes.push({ coll: 'cards', id: d.id, value: null });
        const inv = St.commit(changes);
        sh.close();
        toast(isCard ? (ex ? 'Cartão atualizado.' : 'Cartão criado.') : ex ? 'Conta atualizada.' : 'Conta criada.', { undo: inv });
      },
      'a-del': async () => {
        if (!(await ask({ title: 'Apagar esta conta?', html: `<b>${esc(ex.name)}</b> não tem movimentos e vai ser apagada.`, ok: 'Apagar', danger: true }))) return;
        const inv = St.commit([{ coll: 'accounts', id: ex.id, value: null }].concat(card ? { coll: 'cards', id: ex.id, value: null } : []));
        sh.close();
        if (ui.accId === ex.id) go('contas');
        toast('Conta apagada.', { undo: inv });
      },
    });
    sh.on({ 'a-em': el => { d.emoji = el.dataset.v; paint(); } });
    sh.onInp({ 'a-name': el => { d.name = el.value; }, 'a-initial': el => { d.initialStr = el.value; }, 'a-cost': el => { d.costStr = el.value; }, 'a-since': el => { d.sinceStr = el.value; },
      'a-close': el => { d.closeStr = el.value; }, 'a-pay': el => { d.payStr = el.value; }, 'a-limit': el => { d.limitStr = el.value; }, 'a-pct': el => { d.pctStr = el.value; } });
    sh.onChg({ 'a-from': el => { d.payFrom = el.value; } });
    paint();
    if (!ex) { const n = sh.el.querySelector('#a-name'); if (n) n.focus({ preventScroll: true }); }
  }

  // ---------------------------------------------------------------- amigos
  function openFriend(id) {
    const sh = sheet('Amigo');
    const paint = () => {
      const s = S();
      const f = fr(id);
      if (!f) { sh.close(); return; }
      sh.el.querySelector('h3').textContent = f.name;
      const bal = C.friendBalances(s)[id] || 0;
      const items = C.friendItems(s, id);
      const title = m => m.place || catLabel(m.categoryId, m.subId);
      const unc = C.uncoveredRepayments(s, id);
      const fixHtml = unc.length ? `<div class="note warn">${ic('alert', 'ni')}<p>${unc.map(u => u.kind === 'jamedevia'
        ? `Registaste que ${esc(f.name)} te devolveu <b>${esc(money(u.movement.amount))}</b> (${esc(C.formatDate(u.movement.date))}), mas a app não sabia que ${esc(f.name)} te devia ${esc(money(u.amount))}.`
        : `Registaste que devolveste <b>${esc(money(u.movement.amount))}</b> a ${esc(f.name)} (${esc(C.formatDate(u.movement.date))}), mas a app não sabia que lhe devias ${esc(money(u.amount))}.`).join(' ')} Se era uma dívida de antes de começares a usar a app, corrige com um toque.</p><button class="btn sm pri" data-act="fr-fixold">Corrigir</button></div>` : '';
      sh.body(`<div class="fr-head"><p class="muted">${bal > 0 ? esc(f.name) + ' deve-te' : bal < 0 ? 'Deves a ' + esc(f.name) : 'Contas certas'}</p><p class="hero-s num ${bal > 0 ? 'pos' : ''}">${esc(money(Math.abs(bal)))}</p></div>
        ${fixHtml}
        <div class="actions">${bal > 0 ? `<button class="btn pri" data-act="fr-settle">${ic('check')}Recebi tudo</button>` : ''}${bal < 0 ? `<button class="btn pri" data-act="fr-pay">${ic('check')}Paguei tudo</button>` : ''}
          <button class="btn" data-act="fr-debt" data-v="emprestei">Emprestei</button><button class="btn" data-act="fr-debt" data-v="pedi">Pedi emprestado</button><button class="btn" data-act="fr-debt" data-v="jamedevia">Dívida de antes da app</button></div>
        ${items.open.length ? `<section class="sec"><h2>Por pagar</h2><div class="rows">${items.open.map(({ movement: m, split }) => `<div class="row static"><span class="mt"><span class="t">${esc(title(m))}</span><span class="s">${esc(C.formatDate(m.date) + ', total ' + money(m.amount))}</span></span><span class="amt num">${esc(money(split.amount))}</span><span class="row-acts"><button class="btn sm" data-act="fr-mark" data-id="${esc(m.id)}">Marcar pago</button></span></div>`).join('')}</div></section>` : ''}
        ${items.paid.length ? `<section class="sec"><h2>Já pagos</h2><div class="rows">${items.paid.slice(0, 15).map(({ movement: m, split }) => `<div class="row static"><span class="mt"><span class="t">${esc(title(m))}</span><span class="s">${esc(C.formatDate(m.date))}</span></span><span class="amt num mute">${esc(money(split.amount))}</span><span class="row-acts"><button class="btn sm ghost" data-act="fr-unmark" data-id="${esc(m.id)}">Desmarcar</button></span></div>`).join('')}</div></section>` : ''}
        ${items.debts.length || items.paidBy.length ? `<section class="sec"><h2>Empréstimos e pagamentos</h2>${movList(items.debts.concat(items.paidBy).sort(byDateDesc))}</section>` : ''}
        <section class="sec"><h2>Nome</h2><div class="inline"><input class="in" id="fr-name" value="${esc(f.name)}" maxlength="60" aria-label="Nome"><button class="btn" data-act="fr-rename">Guardar</button></div>
        ${C.friendRefs(s, id) === 0 ? `<button class="btn danger" data-act="fr-del">${ic('trash')}Apagar amigo</button>` : ''}</section>`);
    };
    const pickPayment = (title, intro, defType, fn) => {
      const p = sheet(title, 'dlg');
      const pd = { date: T(), accountId: C.defaultAccountFor(S(), defType, T(), { excludeMeal: true }) };
      const pp = () => {
        p.body(`<p>${intro}</p>${accChips('pp-acc', pd.accountId, 'Conta')}<label class="fld"><span>Data</span><input type="date" class="in" data-inp="pp-date" value="${esc(pd.date)}"></label>`);
        p.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="pp-ok">Confirmar</button>`);
      };
      p.on({ 'pp-acc': el => { pd.accountId = el.dataset.v; pp(); }, 'pp-ok': () => { if (!C.isISODate(pd.date)) { toast('Escolhe uma data válida.', { kind: 'warn' }); return; } const r = guard(() => fn(pd)); if (r !== null) p.close(); } });
      p.onInp({ 'pp-date': el => { pd.date = el.value; } });
      pp();
    };
    sh.on({
      'fr-settle': () => {
        const bal = C.friendBalances(S())[id] || 0;
        pickPayment('Recebi tudo', `${esc(frName(id))} pagou-te <b>${esc(money(bal))}</b>. Onde entrou o dinheiro? (Não conta como receita.)`, 'divida', pd => {
          const inv = St.commit(C.settleFriendChanges(S(), id, { date: pd.date, accountId: pd.accountId, now: now() }));
          toast('Contas certas com ' + frName(id) + '.', { undo: inv }); paint(); return true;
        });
      },
      'fr-pay': () => {
        const bal = C.friendBalances(S())[id] || 0;
        pickPayment('Paguei tudo', `Pagaste <b>${esc(money(-bal))}</b> a ${esc(frName(id))}. De que conta saiu? (Não conta como despesa.)`, 'divida', pd => {
          const inv = St.commit(C.payFriendChanges(S(), id, { date: pd.date, accountId: pd.accountId, now: now() }));
          toast('Contas certas com ' + frName(id) + '.', { undo: inv }); paint(); return true;
        });
      },
      'fr-mark': async el => {
        const m = S().movements.find(x => x.id === el.dataset.id);
        const split = m && m.splits.find(x => x.friendId === id && !x.paid);
        if (!split) return;
        const had = C.freeRepayment(S(), id, split.amount);
        if (had && await ask({ title: 'É este pagamento?', html: `Já registaste que ${esc(frName(id))} te devolveu <b>${esc(money(had.amount))}</b> a ${esc(C.formatDate(had.date))}. Se for esse, ligo-o a esta parte e não conto o dinheiro outra vez.`, cancel: 'Não, é outro', ok: 'Sim, é esse' })) {
          const inv = St.commit(C.coverSplitChanges(S(), m.id, id, had.id, now()));
          toast('Parte marcada como paga.', { undo: inv }); paint(); return;
        }
        pickPayment('Marcar como pago', `${esc(frName(id))} pagou <b>${esc(money(split.amount))}</b> de ${esc(m.place || catLabel(m.categoryId))}. Onde entrou o dinheiro?`, 'divida', pd => {
          const inv = St.commit(C.markSplitPaidChanges(S(), m.id, id, { date: pd.date, accountId: pd.accountId, now: now() }));
          toast('Parte marcada como paga.', { undo: inv }); paint(); return true;
        });
      },
      'fr-unmark': async el => {
        if (!(await ask({ title: 'Desmarcar o pagamento?', html: 'A parte volta a ficar por pagar e apago a entrada de dinheiro que foi registada.', ok: 'Desmarcar', danger: true }))) return;
        const inv = guard(() => St.commit(C.unmarkSplitPaidChanges(S(), el.dataset.id, id, now())));
        if (inv) { toast('Pagamento desmarcado.', { undo: inv }); paint(); }
      },
      'fr-debt': el => { const t = el.dataset.v, start = S().settings.startDate; openMov({ type: 'divida', preset: Object.assign({ debtType: t, friendId: id }, C.OLD_DEBTS.includes(t) ? { date: C.addDays(start, -1) } : {}) }); },
      'fr-fixold': () => {
        const ch = C.fixOldDebtChanges(S(), id, now());
        if (!ch.length) return;
        const inv = St.commit(ch);
        toast('Dívida antiga registada, contas certas com ' + frName(id) + '.', { undo: inv });
        paint();
      },
      'fr-rename': () => {
        const v = sh.el.querySelector('#fr-name').value.trim();
        if (!v) return;
        St.commit([{ coll: 'friends', id, value: Object.assign({}, fr(id), { name: v, updatedAt: now() }) }]);
        sh.dirty = false; toast('Nome guardado.'); paint();
      },
      'fr-del': async () => {
        if (!(await ask({ title: 'Apagar este amigo?', html: `<b>${esc(frName(id))}</b> não aparece em nenhum movimento.`, ok: 'Apagar', danger: true }))) return;
        const inv = St.commit([{ coll: 'friends', id, value: null }]);
        sh.close(); toast('Amigo apagado.', { undo: inv });
      },
    });
    const refresh = () => { if (!sh.closed) { sh.dirty = false; paint(); } };
    St.on('change', refresh);
    sh.onClose = () => St.off('change', refresh);
    paint();
  }
  function newFriend() {
    const sh = sheet('Novo amigo', 'dlg');
    sh.body(`<label class="fld"><span>Nome</span><input class="in" id="nf-name" maxlength="60" autocomplete="off"></label>`);
    sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="nf-ok">Adicionar</button>`);
    const ok = () => {
      const v = sh.el.querySelector('#nf-name').value.trim();
      if (!v) return;
      const id = C.uid('f');
      St.commit([{ coll: 'friends', id, value: { id, name: v, updatedAt: now() } }]);
      sh.close(); toast(v + ' adicionado.');
    };
    sh.on({ 'nf-ok': ok });
    sh.el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    sh.el.querySelector('#nf-name').focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- seletores de categoria (painéis)
  function catSelect(name, kind, selected, allowEmpty) {
    return `<select class="in" data-chg="${name}">${allowEmpty ? '<option value="">Escolher…</option>' : ''}${S().categories.filter(c => c.kind === kind).map(c => `<option value="${esc(c.id)}" ${selected === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`;
  }
  function subSelect(name, catId, selected, emptyLabel) {
    const c = cat(catId);
    return `<select class="in" data-chg="${name}" ${c && c.subs.length ? '' : 'disabled'}><option value="">${esc(emptyLabel || 'Sem subcategoria')}</option>${c ? c.subs.map(x => `<option value="${esc(x.id)}" ${selected === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('') : ''}</select>`;
  }
  function accSelect(name, selected, allowEmpty) {
    return `<select class="in" data-chg="${name}">${allowEmpty && !selected ? '<option value="">Escolher…</option>' : ''}${liveAccounts(selected).map(a => `<option value="${esc(a.id)}" ${selected === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`;
  }
  const errList = errs => `${ic('alert')}<ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`;

  // ---------------------------------------------------------------- orçamentos
  function openBudget(id) {
    const s = S();
    const ex = id ? s.budgets.find(b => b.id === id) : null;
    const first = s.categories.find(c => c.kind === 'despesa');
    const d = ex ? { categoryId: ex.categoryId, subId: ex.subId, period: ex.period, amount: ex.amount != null ? C.moneyInput(ex.amount) : '' } : { categoryId: first ? first.id : null, subId: null, period: 'mensal', amount: '' };
    const sh = sheet(ex ? 'Orçamento' : 'Novo orçamento');
    const paint = () => {
      sh.body(`<div id="b-err" class="ferr" role="alert"></div>
        <label class="fld"><span>Categoria</span>${catSelect('b-cat', 'despesa', d.categoryId)}</label>
        <label class="fld"><span>Subcategoria</span>${subSelect('b-sub', d.categoryId, d.subId, 'Toda a categoria')}</label>
        <div class="fld"><span>Período</span><div class="chips seg">${chip('b-period', 'mensal', 'Mensal', d.period === 'mensal')}${chip('b-period', 'anual', 'Anual', d.period === 'anual')}</div></div>
        <label class="fld"><span>${d.period === 'anual' ? 'Limite por ano' : 'Limite por mês'}</span><input class="in big num" id="b-amt" data-inp="b-amt" inputmode="decimal" autocomplete="off" value="${esc(d.amount)}" placeholder="${d.period === 'anual' ? 'Ex.: 1.200,00' : 'Ex.: 150,00'}"></label>
        <p class="muted small">${d.period === 'anual' ? 'Conta os gastos de janeiro a dezembro.' : 'Conta os gastos de cada mês.'} Deixa vazio para acompanhar sem limite.</p>`);
      sh.foot(`${ex ? `<button class="btn danger" data-act="b-del" aria-label="Apagar orçamento">${ic('trash')}</button>` : ''}<button class="btn pri" data-act="b-save">Guardar</button>`);
    };
    sh.onChg({ 'b-cat': el => { d.categoryId = el.value; d.subId = null; paint(); }, 'b-sub': el => { d.subId = el.value || null; } });
    sh.on({ 'b-period': el => { d.period = el.dataset.v; paint(); } });
    sh.onInp({ 'b-amt': el => { d.amount = el.value; } });
    sh.on({
      'b-save': () => {
        const amount = d.amount.trim() === '' ? null : C.parseMoney(d.amount);
        const errs = [];
        if (!cat(d.categoryId)) errs.push('Escolhe uma categoria.');
        if (d.amount.trim() !== '' && (amount == null || amount <= 0)) errs.push('O limite não é válido. Escreve, por exemplo, 150,00.');
        if (S().budgets.some(b => b.id !== (ex && ex.id) && b.categoryId === d.categoryId && (b.subId || null) === (d.subId || null) && b.period === d.period)) errs.push(d.period === 'anual' ? 'Já existe um orçamento anual para esta categoria.' : 'Já existe um orçamento mensal para esta categoria.');
        if (errs.length) { sh.el.querySelector('#b-err').innerHTML = errList(errs); return; }
        const bid = ex ? ex.id : C.uid('b');
        const inv = St.commit([{ coll: 'budgets', id: bid, value: { id: bid, categoryId: d.categoryId, subId: d.subId, period: d.period, amount, updatedAt: now() } }]);
        sh.close(); toast('Orçamento guardado.', { undo: inv });
      },
      'b-del': async () => {
        if (!(await ask({ title: 'Apagar este orçamento?', html: `${esc(catLabel(ex.categoryId, ex.subId))}. Os movimentos não mudam.`, ok: 'Apagar', danger: true }))) return;
        const inv = St.commit([{ coll: 'budgets', id: ex.id, value: null }]);
        sh.close(); toast('Orçamento apagado.', { undo: inv });
      },
    });
    paint();
  }

  // ---------------------------------------------------------------- fixas: subscrições, contas, receitas e transferências que se repetem
  function openFixed(coll, id) {
    const s = S();
    const ex = id ? s[coll].find(x => x.id === id) : null;
    if (id && !ex) return;
    const kindOf = () => (coll === 'subscriptions' ? 'sub' : d.kind);
    const d = ex ? Object.assign({}, ex, { amountStr: ex.amount ? C.moneyInput(ex.amount) : '', fxStr: ex.fxCurrency ? C.moneyInput(ex.fxAmount) : '', ask: coll === 'subscriptions' ? ex.confirm : !ex.auto, on: coll === 'subscriptions' ? ex.status : ex.active ? 'ativa' : 'pausada' })
      : { id: C.uid('fix'), name: '', amountStr: '', fxCurrency: null, fxStr: '', period: 'mensal', kind: 'despesa', accountId: C.defaultAccountFor(s, 'despesa', T(), { excludeMeal: true }), toAccountId: null, categoryId: 'c_subscricoes', subId: null, ask: false, on: 'ativa' };
    // a próxima vez: numa parada, a data guardada já passou e conta-se a partir de hoje
    const due = ex && ex.nextDate && ex.nextDate >= T() ? ex.nextDate : ex && ex.day ? C.computeNextDate(s, ex, T(), coll === 'subscriptions') || '' : '';
    d.next = due;
    const fixCat = () => { const c = cat(d.categoryId); if (!c || c.kind !== (kindOf() === 'receita' ? 'receita' : 'despesa')) { d.categoryId = null; d.subId = null; } };
    fixCat();
    const sh = sheet(ex ? ex.name : 'Subscrição ou conta fixa');
    const launched = ex ? s.movements.filter(m => (coll === 'subscriptions' ? m.subscriptionId : m.recurringId) === ex.id && m.status === 'ok').sort(byDateDesc) : [];
    const paint = () => {
      const k = kindOf(), fx = k === 'sub' && d.fxCurrency;
      const kinds = !ex ? Object.keys(FIX_KIND) : coll === 'subscriptions' ? [] : ['despesa', 'receita', 'transferencia'];
      sh.body(`<div id="x-err" class="ferr" role="alert"></div>
        ${kinds.length ? `<div class="chips types${kinds.length > 3 ? ' kinds' : ''}" role="group" aria-label="Tipo">${kinds.map(v => chip('x-kind', v, FIX_KIND[v], k === v)).join('')}</div>` : ''}
        <label class="fld"><span>Nome</span><input class="in" id="x-name" data-inp="x-name" value="${esc(d.name)}" maxlength="60" autocomplete="off" placeholder="${{ sub: 'Ex.: Ginásio', despesa: 'Ex.: Renda', receita: 'Ex.: Ordenado', transferencia: 'Ex.: Para a poupança' }[k]}"></label>
        <div class="fld"><span>Repete</span><div class="chips pers" role="group" aria-label="Repete">${Object.keys(C.PERIOD_LABEL).map(v => chip('x-per', v, C.PERIOD_LABEL[v], d.period === v)).join('')}</div></div>
        <div class="two-col"><label class="fld"><span>${fx ? 'Estimativa em euros' : 'Valor em euros'}</span><input class="in num" data-inp="x-amt" inputmode="decimal" autocomplete="off" value="${esc(d.amountStr)}" placeholder="${d.ask && !fx ? 'Vazio se varia' : '0,00'}"></label>
        <label class="fld"><span>Próxima vez</span><input type="date" class="in" data-inp="x-next" value="${esc(d.next)}" min="${T()}"></label></div>
        <button class="toggle" data-act="x-ask" aria-pressed="${d.ask || !!fx}" ${fx ? 'disabled' : ''}><span class="sw"></span>Pedir confirmação no dia</button>
        <p class="hint">${fx ? 'Nesse dia fica por confirmar no Início e só escreves os euros que o banco cobrou.' : d.ask ? 'Nesse dia fica por confirmar no Início: confirmas com um toque ou corriges o valor.' : 'Nesse dia o movimento entra sozinho.'}</p>
        <div class="${k === 'transferencia' ? 'two-col' : ''}"><label class="fld"><span>${k === 'transferencia' ? 'Da conta' : 'Conta'}</span>${accSelect('x-acc', d.accountId)}</label>
        ${k === 'transferencia' ? `<label class="fld"><span>Para a conta</span>${accSelect('x-to', d.toAccountId, true)}</label>` : ''}</div>
        ${k === 'transferencia' ? '' : `<div class="two-col"><label class="fld"><span>Categoria</span>${catSelect('x-cat', k === 'receita' ? 'receita' : 'despesa', d.categoryId, !d.categoryId)}</label><label class="fld"><span>Subcategoria</span>${subSelect('x-sub', d.categoryId, d.subId)}</label></div>`}
        ${k === 'sub' ? `<div class="${fx ? 'two-col' : ''}"><label class="fld"><span>Moeda da cobrança</span><select class="in" data-chg="x-cur"><option value="">EUR, euro</option>${FX.map(([c, n]) => `<option value="${c}" ${c === d.fxCurrency ? 'selected' : ''}>${c}, ${n}</option>`).join('')}</select></label>
        ${fx ? `<label class="fld"><span>Valor em ${esc(d.fxCurrency)}</span><input class="in num" data-inp="x-fx" inputmode="decimal" autocomplete="off" value="${esc(d.fxStr)}" placeholder="0,00"></label>` : ''}</div>` : ''}
        ${ex ? `<div class="fld"><span>Estado</span><div class="chips seg">${(k === 'sub' ? ['ativa', 'pausada', 'cancelada'] : ['ativa', 'pausada']).map(v => chip('x-on', v, v[0].toUpperCase() + v.slice(1), d.on === v)).join('')}</div></div>` : ''}
        ${launched.length ? `<section class="sec"><h2>Já lançadas</h2>${movList(launched.slice(0, 6))}</section>` : ''}`);
      sh.foot(`${ex ? `<button class="btn danger" data-act="x-del" aria-label="Apagar ${esc(ex.name)}">${ic('trash')}</button>` : ''}<button class="btn pri" data-act="x-save">Guardar</button>`);
    };
    sh.onInp({ 'x-name': el => { d.name = el.value; }, 'x-amt': el => { d.amountStr = el.value; }, 'x-fx': el => { d.fxStr = el.value; }, 'x-next': el => { d.next = el.value; } });
    sh.onChg({ 'x-cur': el => { d.fxCurrency = el.value || null; paint(); }, 'x-acc': el => { d.accountId = el.value; }, 'x-to': el => { d.toAccountId = el.value || null; }, 'x-cat': el => { d.categoryId = el.value; d.subId = null; paint(); }, 'x-sub': el => { d.subId = el.value || null; } });
    sh.on({
      'x-per': el => { d.period = el.dataset.v; paint(); },
      'x-ask': () => { d.ask = !d.ask; paint(); },
      'x-on': el => { d.on = el.dataset.v; paint(); },
      'x-kind': el => {
        const v = el.dataset.v;
        if (v === kindOf()) return;
        if (!ex) { coll = v === 'sub' ? 'subscriptions' : 'recurring'; d.ask = v === 'despesa' || v === 'receita'; }
        if (v !== 'sub') { d.kind = v; d.fxCurrency = null; if (d.categoryId === 'c_subscricoes') d.categoryId = null; } else d.categoryId = 'c_subscricoes';
        fixCat(); paint();
      },
      'x-save': () => {
        const sub = coll === 'subscriptions', k = kindOf(), blank = d.amountStr.trim() === '';
        const amount = blank ? null : C.parseMoney(d.amountStr);
        const fxAmount = d.fxCurrency ? C.parseMoney(d.fxStr) : null;
        const setup = ex && !sub && !ex.day && !d.next;   // o ordenado e o subsídio vêm de origem sem dia: podem continuar assim
        const errs = [];
        if (!d.name.trim()) errs.push('Dá um nome.');
        if (blank ? !d.ask || d.fxCurrency : !(amount > 0)) errs.push(blank ? 'Indica o valor, por exemplo 12,99.' : 'O valor não é válido. Escreve, por exemplo, 12,99.');
        if (d.fxCurrency && !(fxAmount > 0)) errs.push('Indica o valor em ' + d.fxCurrency + '.');
        if (!setup && (!C.isISODate(d.next) || d.next < T())) errs.push('Escolhe a próxima vez: hoje ou um dia a seguir.');
        if (!acc(d.accountId)) errs.push('Escolhe a conta.');
        if (k === 'transferencia') { if (!acc(d.toAccountId) || d.toAccountId === d.accountId) errs.push('Escolhe duas contas diferentes.'); } else if (!cat(d.categoryId)) errs.push('Escolhe a categoria.');
        if (errs.length) { const box = sh.el.querySelector('#x-err'); box.innerHTML = errList(errs); box.scrollIntoView({ block: 'nearest' }); return; }
        const on = d.on === 'ativa';
        const value = { id: d.id, name: d.name.trim(), amount: amount || (sub ? 0 : null), period: d.period, accountId: d.accountId, categoryId: k === 'transferencia' ? null : d.categoryId, subId: d.subId, updatedAt: now(),
          day: ex ? ex.day : null, month: ex ? ex.month : 1, startDate: ex ? ex.startDate : null, nextDate: ex ? ex.nextDate : null };
        // só muda o dia quando mexeste nele: uma de dia 31 que calha a 28 de fevereiro continua a ser de dia 31
        if (!setup && (!ex || d.next !== due || d.period !== ex.period || !ex.day)) Object.assign(value, { day: +d.next.slice(8), month: +d.next.slice(5, 7), startDate: d.next });
        if (!setup && on) value.nextDate = d.next;
        Object.assign(value, sub ? { status: d.on, confirm: d.ask, fxCurrency: d.fxCurrency, fxAmount } : { kind: d.kind, active: on, auto: !d.ask, toAccountId: d.toAccountId });
        const changes = [{ coll, id: d.id, value }];
        for (const m of S().movements) {
          if (sub || m.recurringId !== d.id || m.status !== 'pendente') continue;
          changes.push({ coll: 'movements', id: m.id, value: Object.assign({}, m, { type: value.kind, accountId: value.accountId, toAccountId: value.toAccountId, categoryId: value.categoryId, subId: value.subId, place: value.name, amount: value.amount != null ? value.amount : m.amount, updatedAt: now() }) });
        }
        const inv = guard(() => St.commit(changes));
        if (!inv) return;
        sh.close();
        const auto = automate(true, d.id);
        toast(`${value.name} ${ex ? 'atualizado' : 'guardado'}: ${C.PERIOD_LABEL[value.period].toLowerCase()}${on && value.nextDate ? ', ' + dayName(value.nextDate).toLowerCase() : ''}.`, { undo: auto.concat(inv) });
      },
      'x-del': async () => {
        if (!(await ask({ title: 'Apagar?', html: `<b>${esc(ex.name)}</b> deixa de ser lançado. Os movimentos já lançados ficam. Se for só por uns tempos, muda o estado para «Pausada».`, ok: 'Apagar', danger: true }))) return;
        const changes = [{ coll, id: ex.id, value: null }];
        if (coll === 'recurring') for (const m of S().movements) if (m.recurringId === ex.id && m.status === 'pendente') changes.push({ coll: 'movements', id: m.id, value: null });
        const inv = St.commit(changes);
        sh.close(); toast('Apagado.', { undo: inv });
      },
    });
    paint();
    if (!ex) { const n = sh.el.querySelector('#x-name'); if (n) n.focus({ preventScroll: true }); }
  }

  // ---------------------------------------------------------------- categorias
  const EMOJIS = ['🛒', '🍽️', '☕', '🍻', '🎉', '🚗', '⛽', '🚴', '🏊', '🏃', '✈️', '🏨', '📱', '💻', '🎓', '📚', '🩺', '💊', '💈', '🛍️', '👕', '🎁', '🏦', '🧾', '🏠', '🐶', '👶', '🎮', '🎬', '🎵', '💼', '💸', '📦', '🎯', '❓', '💡'];
  function openCategory(id, kind) {
    const s = S();
    const ex = id ? cat(id) : null;
    const k = ex ? ex.kind : (kind || 'despesa');
    const d = { name: ex ? ex.name : '', emoji: ex ? ex.emoji : '', names: {}, added: [], newSub: '' };
    const sh = sheet(ex ? 'Editar categoria' : (k === 'receita' ? 'Nova categoria de receita' : 'Nova categoria de despesa'));
    const paint = () => {
      const c = ex ? cat(ex.id) : null;
      if (ex && !c) { sh.close(); return; }
      const subs = (c ? c.subs : []).map(x => ({ id: x.id, name: d.names[x.id] != null ? d.names[x.id] : x.name, saved: true })).concat(d.added.map((n, i) => ({ id: 'new' + i, name: n, saved: false })));
      sh.body(`<div id="c-err" class="ferr" role="alert"></div>
        <label class="fld"><span>Nome</span><input class="in" id="c-name" data-inp="c-name" value="${esc(d.name)}" maxlength="60"></label>
        <div class="fld"><span>Ícone</span>${emojiPick('c-em', EMOJIS, d.emoji)}</div>
        <label class="fld"><span>Ou um emoji teu</span><input class="in" id="c-emoji" data-inp="c-emoji" value="${esc(TILE[d.emoji.replace(/\uFE0F/g, '')] ? '' : d.emoji)}" maxlength="8" autocomplete="off"></label>
        <section class="sec"><h2>Subcategorias</h2>${subs.map(x => `<div class="inline sub-ed"><input class="in" value="${esc(x.name)}" data-inp="c-subname" data-id="${esc(x.id)}" maxlength="60" aria-label="Nome da subcategoria">${x.saved ? `<button class="icon-btn" data-act="c-subdel" data-id="${esc(x.id)}" aria-label="Juntar ou apagar ${esc(x.name)}">${ic('trash')}</button>` : `<button class="icon-btn" data-act="c-subrm" data-id="${esc(x.id)}" aria-label="Retirar">${ic('x')}</button>`}</div>`).join('') || '<p class="muted small">Sem subcategorias.</p>'}
          <div class="inline"><input class="in" id="c-new" placeholder="Nova subcategoria" maxlength="60" autocomplete="off" aria-label="Nova subcategoria"><button class="btn" data-act="c-subadd">${ic('plus')}Adicionar</button></div></section>
        ${ex ? `<section class="sec"><h2>Juntar ou apagar</h2><p class="muted small">Os movimentos, orçamentos, regras e subscrições desta categoria passam para a que escolheres (as subcategorias também).</p><button class="btn danger" data-act="c-merge">${ic('trash')}Juntar ou apagar «${esc(ex.name)}»</button></section>` : ''}`);
      sh.foot(`<button class="btn pri" data-act="c-save">Guardar</button>`);
    };
    sh.onInp({
      'c-name': el => { d.name = el.value; },
      'c-emoji': el => { d.emoji = el.value; },
      'c-subname': el => { const sid = el.dataset.id; if (sid.startsWith('new')) d.added[+sid.slice(3)] = el.value; else d.names[sid] = el.value; },
    });
    sh.on({
      'c-em': el => { d.emoji = el.dataset.v; paint(); },
      'c-subadd': () => { const i = sh.el.querySelector('#c-new'); const v = i.value.trim(); if (!v) { i.focus(); return; } d.added.push(v); paint(); const n = sh.el.querySelector('#c-new'); if (n) n.focus(); },
      'c-subrm': el => { d.added.splice(+el.dataset.id.slice(3), 1); paint(); },
      'c-subdel': el => subDeleteFlow(ex.id, el.dataset.id, () => { delete d.names[el.dataset.id]; paint(); }),
      'c-merge': () => catDeleteFlow(ex.id, () => sh.close()),
      'c-save': () => {
        const name = d.name.trim();
        const errs = [];
        if (!name) errs.push('Dá um nome à categoria.');
        if (S().categories.some(c => c.kind === k && c.id !== (ex && ex.id) && c.name.trim().toLowerCase() === name.toLowerCase())) errs.push('Já existe uma categoria com este nome.');
        const cur = ex ? cat(ex.id) : null;
        const subs = (cur ? cur.subs : []).map(x => ({ id: x.id, name: (d.names[x.id] != null ? d.names[x.id] : x.name).trim() || x.name }));
        for (const n of d.added.map(x => x.trim()).filter(Boolean)) {
          if (subs.some(x => x.name.toLowerCase() === n.toLowerCase())) continue;
          let sid = C.slug((ex ? ex.id.replace(/^c_/, '') : 'c') + '-' + n) || C.uid('sub');
          while (subs.some(x => x.id === sid)) sid += '-2';
          subs.push({ id: sid, name: n });
        }
        if (errs.length) { sh.el.querySelector('#c-err').innerHTML = errList(errs); return; }
        const cid = ex ? ex.id : C.uid('c');
        const order = ex ? ex.order : Math.max(0, ...S().categories.map(c => c.order)) + 1;
        const inv = St.commit([{ coll: 'categories', id: cid, value: { id: cid, kind: k, name, emoji: d.emoji.trim(), order, subs, updatedAt: now() } }]);
        sh.close(); toast(ex ? 'Categoria guardada.' : 'Categoria criada.', { undo: inv });
      },
    });
    sh.el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'c-new') { e.preventDefault(); sh.el.querySelector('[data-act="c-subadd"]').click(); } });
    paint();
  }
  function subDeleteFlow(catId, subId, done) {
    const c = cat(catId);
    const sub = subOf(c, subId);
    if (!sub) return;
    const refs = C.refsTo(S(), catId, subId);
    const sh = sheet('Juntar ou apagar «' + sub.name + '»', 'dlg');
    let target = '';
    sh.body(`<p>${refs.total ? `«${esc(sub.name)}» é usada em ${esc(plural(refs.movements, 'movimento', 'movimentos'))}${refs.budgets || refs.rules || refs.subscriptions || refs.recurring ? ' (e noutras definições)' : ''}. Para onde passam?` : `«${esc(sub.name)}» não é usada em nenhum movimento.`}</p>
      ${refs.total ? `<label class="fld"><span>Passar para</span><select class="in" data-chg="sd-t"><option value="">Sem subcategoria (só ${esc(c.name)})</option>${c.subs.filter(x => x.id !== subId).map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>` : ''}`);
    sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn dangerfill" data-act="sd-ok">${refs.total ? 'Juntar e apagar' : 'Apagar'}</button>`);
    sh.onChg({ 'sd-t': el => { target = el.value; } });
    sh.on({ 'sd-ok': () => { const inv = guard(() => St.commit(C.mergeSubChanges(S(), catId, subId, target || null, now()))); if (!inv) return; sh.close(); toast('Subcategoria apagada.', { undo: inv }); done(); } });
  }
  function catDeleteFlow(catId, done) {
    const c = cat(catId);
    if (!c) return;
    const refs = C.refsTo(S(), catId);
    const others = S().categories.filter(x => x.kind === c.kind && x.id !== c.id);
    if (!others.length) { toast('Precisas de ter pelo menos uma categoria deste tipo.', { kind: 'warn' }); return; }
    const sh = sheet('Juntar ou apagar «' + c.name + '»', 'dlg');
    let target = refs.total ? others[0].id : '';
    sh.body(`<p>${refs.total ? `«${esc(c.name)}» tem ${esc(plural(refs.movements, 'movimento', 'movimentos'))}. Escolhe a categoria que fica com eles (e com as subcategorias, orçamentos e regras).` : `«${esc(c.name)}» não é usada. Podes apagá-la ou juntá-la a outra.`}</p>
      <label class="fld"><span>Juntar a</span><select class="in" data-chg="cd-t">${refs.total ? '' : '<option value="">Não juntar, só apagar</option>'}${others.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>`);
    sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn dangerfill" data-act="cd-ok">${refs.total ? 'Juntar e apagar' : 'Confirmar'}</button>`);
    sh.onChg({ 'cd-t': el => { target = el.value; } });
    sh.on({
      'cd-ok': () => {
        const inv = guard(() => St.commit(target ? C.mergeCategoryChanges(S(), catId, target, now()) : C.deleteCategoryChanges(S(), catId, null, now())));
        if (!inv) return;
        sh.close(); done(); toast(target ? 'Categorias juntas.' : 'Categoria apagada.', { undo: inv });
      },
    });
  }
  function moveCategory(id, dir) {
    const c = cat(id);
    if (!c) return;
    const list = S().categories.filter(x => x.kind === c.kind);
    const i = list.indexOf(c), j = i + dir;
    if (j < 0 || j >= list.length) return;
    const reordered = list.slice();
    reordered.splice(i, 1);
    reordered.splice(j, 0, c);
    const changes = [];
    reordered.forEach((x, n) => { if (x.order !== n) changes.push({ coll: 'categories', id: x.id, value: Object.assign({}, x, { order: n, updatedAt: now() }) }); });
    St.commit(changes);
  }

  // ---------------------------------------------------------------- regras
  function openRule(id) {
    const s = S();
    const ex = id ? s.rules.find(r => r.id === id) : null;
    const first = s.categories.find(c => c.kind === 'despesa');
    const d = ex ? Object.assign({}, ex) : { id: C.uid('rule'), pattern: '', categoryId: first ? first.id : null, subId: null };
    const sh = sheet(ex ? 'Regra de sítio' : 'Nova regra de sítio', 'dlg');
    const paint = () => {
      sh.body(`<div id="ru-err" class="ferr" role="alert"></div><label class="fld"><span>Quando o sítio tiver</span><input class="in" data-inp="ru-p" value="${esc(d.pattern)}" maxlength="60" placeholder="Ex.: Decathlon"></label>
        <label class="fld"><span>Sugerir a categoria</span>${catSelect('ru-cat', 'despesa', d.categoryId)}</label><label class="fld"><span>Subcategoria</span>${subSelect('ru-sub', d.categoryId, d.subId)}</label>`);
      sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="ru-ok">Guardar</button>`);
    };
    sh.onInp({ 'ru-p': el => { d.pattern = el.value; } });
    sh.onChg({ 'ru-cat': el => { d.categoryId = el.value; d.subId = null; paint(); }, 'ru-sub': el => { d.subId = el.value || null; } });
    sh.on({
      'ru-ok': () => {
        if (!C.placeKey(d.pattern)) { sh.el.querySelector('#ru-err').innerHTML = errList(['Escreve as palavras do sítio.']); return; }
        const inv = St.commit([{ coll: 'rules', id: d.id, value: { id: d.id, pattern: d.pattern.trim(), categoryId: d.categoryId, subId: d.subId, updatedAt: now() } }]);
        sh.close(); toast('Regra guardada.', { undo: inv });
      },
    });
    paint();
  }

  // ---------------------------------------------------------------- cópias de segurança
  let downloadsCap = null;
  function prepareDownloads() {
    try { if (window.Nuvem && typeof window.Nuvem.use === 'function') downloadsCap = window.Nuvem.use('downloads').catch(() => null); } catch (e) { downloadsCap = null; }
  }
  function markBackup() { const s = S(); St.commit([{ coll: 'settings', value: Object.assign({}, s.settings, { lastBackupAt: now(), updatedAt: now() }) }]); }
  async function doExport() {
    const json = C.exportBackup(S(), now());
    const name = 'caderno-despesas-' + T() + '.json';
    const dl = downloadsCap ? await downloadsCap : null;
    if (dl) {
      try {
        await dl.save({ filename: name, data: json });
        markBackup();
        toast('Cópia guardada: ' + name);
        return;
      } catch (e) {
        const code = e && e.code;
        if (code === 'declined') { toast('Cópia cancelada.'); return; }
        if (code === 'rate_limited') { toast('Já há um pedido aberto. Tenta de novo daqui a pouco.', { kind: 'warn' }); return; }
      }
    }
    copySheet(json, name);
  }
  function copySheet(json, name) {
    const sh = sheet('Cópia de segurança');
    sh.body(`<p>Aqui não consigo descarregar ficheiros. Copia o texto abaixo e guarda-o num ficheiro <b>${esc(name)}</b> (ou numa nota). Para restaurar, usa “Importar cópia” › “Colar texto”.</p><textarea class="in code" id="cp-txt" readonly rows="10">${esc(json)}</textarea>`);
    sh.foot(`<button class="btn" data-act="close">Fechar</button><button class="btn pri" data-act="cp-copy">${ic('copy')}Copiar</button>`);
    sh.on({
      'cp-copy': async () => {
        try { await navigator.clipboard.writeText(json); markBackup(); toast('Copiado. Cola-o num ficheiro ou numa nota.'); }
        catch (e) { const t = sh.el.querySelector('#cp-txt'); t.focus(); t.select(); toast('Não consegui copiar sozinho: o texto está selecionado, copia-o tu.', { kind: 'warn' }); }
      },
    });
  }
  function importFlow() {
    const sh = sheet('Importar cópia', 'dlg');
    sh.body(`<p>Escolhe o ficheiro JSON de uma cópia do Caderno. Antes de substituir, mostro-te o que tem.</p>
      <div class="actions"><button class="btn pri" data-act="im-file">${ic('up')}Escolher ficheiro</button></div>
      <details class="tbl"><summary>Ou colar o texto da cópia</summary><textarea class="in code" id="im-txt" rows="6" placeholder='{"app":"caderno-de-despesas", …}'></textarea><button class="btn" data-act="im-paste">Ler texto</button></details>`);
    sh.on({
      'im-file': () => {
        const input = document.getElementById('imp-file') || (() => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json,text/plain'; i.id = 'imp-file'; i.hidden = true; document.body.append(i); return i; })();
        input.value = '';
        input.onchange = () => {
          const f = input.files && input.files[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => { sh.close(); reviewImport(String(r.result || '')); };
          r.onerror = () => toast('Não consegui ler o ficheiro.', { kind: 'warn' });
          r.readAsText(f);
        };
        input.click();
      },
      'im-paste': () => { const t = sh.el.querySelector('#im-txt').value; if (!t.trim()) return; sh.close(); reviewImport(t); },
    });
  }
  function reviewImport(text) {
    let parsed;
    try { parsed = C.parseBackup(text); } catch (e) { toast(e.message, { kind: 'warn', ms: 8000 }); return; }
    const n = parsed.state;
    const cur = S();
    const sh = sheet('Substituir os dados?', 'dlg');
    sh.body(`<p>Cópia ${parsed.exportedAt ? 'de <b>' + esc(C.formatDate(C.todayISO(new Date(parsed.exportedAt)))) + '</b>' : 'sem data'}:</p>
      <ul class="facts"><li>${esc(plural(n.movements.length, 'movimento', 'movimentos'))} (agora tens ${cur.movements.length})</li><li>${esc(plural(n.accounts.length, 'conta', 'contas'))}, ${esc(plural(n.categories.length, 'categoria', 'categorias'))}</li><li>${esc(plural(n.subscriptions.length, 'subscrição', 'subscrições'))}, ${esc(plural(n.friends.length, 'amigo', 'amigos'))}, ${esc(plural(n.budgets.length, 'orçamento', 'orçamentos'))}</li><li>Total do dinheiro na cópia: ${esc(money(C.balanceSummary(n, T()).total))}</li></ul>
      <p><b>Tudo o que tens agora é substituído pelo conteúdo da cópia.</b> Se tiveres dúvidas, exporta primeiro os dados atuais.</p>`);
    sh.foot(`<button class="btn" data-act="im-exp">${ic('down')}Exportar atuais</button><button class="btn dangerfill" data-act="im-ok">Substituir tudo</button>`);
    sh.on({
      'im-exp': () => doExport(),
      'im-ok': () => {
        const changes = C.replaceAllChanges(S(), n);
        if (!changes.length) { sh.close(); toast('A cópia é igual aos dados atuais.'); return; }
        const inv = guard(() => St.commit(changes));
        if (!inv) return;
        sh.close();
        toast('Cópia restaurada, ' + plural(n.movements.length, 'movimento', 'movimentos') + '.', { undo: inv });
        automate(true);
      },
    });
  }

  // ---------------------------------------------------------------- extratos bancários (PDF)
  // O PDF é lido aqui, no dispositivo, com o pdf.js (carregado só quando é preciso). O PDF nunca sai do dispositivo.
  const Imp = window.Importer;
  const PDFJS = new URL('./lib/', location.href).href;
  let pdfLib = null;
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => res();
      s.onerror = () => { s.remove(); rej(new Error('Não consegui carregar ' + src)); };
      document.head.append(s);
    });
  }
  async function getPdfLib() {
    if (pdfLib) return pdfLib;
    const base = PDFJS;
    await loadScript(base + 'pdf.min.js');
    const lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
    if (!lib || !lib.getDocument) throw new Error('O leitor de PDF não arrancou.');
    lib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
    pdfLib = lib;
    return lib;
  }
  const userErr = msg => Object.assign(new Error(msg), { user: true });
  async function pdfItems(file, onPage) {
    let lib;
    try { lib = await getPdfLib(); } catch (e) { throw userErr('Não consegui carregar o leitor de PDF. Confirma a ligação à internet e tenta outra vez.'); }
    const data = new Uint8Array(await file.arrayBuffer());
    let doc;
    try { doc = await lib.getDocument({ data, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0 }).promise; } catch (e) {
      if (e && e.name === 'PasswordException') throw userErr('este PDF tem palavra-passe. Descarrega o extrato outra vez sem palavra-passe (ou guarda uma cópia sem ela) e tenta de novo.');
      throw userErr('não é um PDF que eu consiga abrir.');
    }
    const items = [];
    try {
      const n = Math.min(doc.numPages, 80);
      for (let p = 1; p <= n; p++) {
        if (onPage) onPage(p, n);
        const page = await doc.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        for (const it of tc.items) {
          if (!it.str || !it.str.trim()) continue;
          const t = it.transform;
          if (Math.abs(t[1]) > 0.01 * Math.abs(t[0]) + 1e-6 || Math.abs(t[2]) > 0.01 * Math.abs(t[3]) + 1e-6) continue; // texto rodado (margens)
          const [x, y] = vp.convertToViewportPoint(t[4], t[5]);
          items.push({ p, x, y, w: it.width, s: it.str, h: vp.height });
        }
        page.cleanup();
      }
    } finally { doc.destroy(); }
    return items;
  }
  function statementFlow() {
    const sh = sheet('Importar extratos', 'dlg');
    sh.body(`<p>Escolhe um ou mais extratos em PDF da <b>Trade Republic</b>, da <b>Revolut</b> ou do <b>ActivoBank</b>. Podes escolher vários ao mesmo tempo.</p>
      <p>Também tento ler os de <b>outros bancos</b>, se tiverem o saldo em cada linha. Só os aceito se todos os valores baterem certo com os saldos.</p>
      <ul class="facts"><li>O PDF é lido aqui, no teu dispositivo, e não é enviado para lado nenhum.</li><li>Antes de importar, mostro-te tudo: categorias, transferências entre as tuas contas e o que já está na app.</li><li>Movimentos de antes do saldo inicial de uma conta contam nos Gastos, mas não mexem no saldo.</li></ul>
      <p class="imp-status" id="st-status" role="status" aria-live="polite"></p>`);
    sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="st-pick">${ic('up')}Escolher PDF</button>`);
    sh.on({
      'st-pick': () => {
        let input = document.getElementById('st-file');
        if (!input) { input = document.createElement('input'); input.type = 'file'; input.id = 'st-file'; input.accept = 'application/pdf,.pdf'; input.multiple = true; input.hidden = true; document.body.append(input); }
        input.value = '';
        input.onchange = () => { const files = [...(input.files || [])]; if (files.length) readStatements(files, sh); };
        input.click();
      },
    });
  }
  async function readStatements(files, sh) {
    const status = t => { const el = sh.el.querySelector('#st-status'); if (el) el.innerHTML = t; };
    const pick = sh.el.querySelector('[data-act="st-pick"]');
    if (pick) pick.disabled = true;
    const sts = [], errs = [];
    for (const f of files) {
      try {
        status(`<span class="spin"></span>A ler ${esc(f.name)}…`);
        const items = await pdfItems(f, (p, n) => status(`<span class="spin"></span>A ler ${esc(f.name)}, página ${p} de ${n}`));
        sts.push(Imp.parse(items, f.name));
      } catch (e) {
        console.error(e);
        errs.push(`<b>${esc(f.name)}</b>: ${esc(e && e.user ? e.message : 'não consegui ler este ficheiro.')}`);
      }
    }
    if (sh.closed) return;
    if (pick) pick.disabled = false;
    if (!sts.length) { status(`<span class="imp-err">${ic('alert')}<span>${errs.join('<br>')}</span></span>`); sh.el.querySelector('#st-status').scrollIntoView({ block: 'end' }); return; }
    sh.close();
    reviewStatements(sts, errs);
  }

  const IMP_KIND = { despesa: 'Despesa', receita: 'Receita', reembolso: 'Reembolso', transferencia: 'Transferência', ignorar: 'Não importar' };
  // Uma conta nova ainda não existe na app enquanto se revê a importação.
  const impAcc = (r, id) => (r.sp.newAccount && r.sp.newAccount.id === id ? r.sp.newAccount.name : accName(id));
  function impInfo(r) {
    const e = r.eff, out = r.amount < 0;
    let ico = tile('', ic('swap')), title, sub = [];
    if (e.kind === 'transferencia') {
      const other = e.counterId ? impAcc(r, e.counterId) : 'que conta?';
      title = out ? impAcc(r, r.acc) + ' → ' + other : other + ' → ' + impAcc(r, r.acc);
      const t = acc(e.counterId), f = acc(r.acc);
      sub.push(e.guess ? 'conta provável, confirma' : t && f && t.group !== f.group ? (out ? 'investido' : 'retirado do investimento') : 'transferência entre contas');
    } else if (e.kind === 'par') { title = 'Já vem no outro extrato'; sub.push('é a mesma transferência'); }
    else if (e.kind === 'ignorar') { ico = tile('', ic('minus')); title = e.place || r.a.raw; sub.push('não importar'); }
    else {
      const c = cat(e.categoryId);
      ico = e.kind === 'receita' ? incIco() : catIco(e.categoryId);
      title = e.place || (c ? c.name : IMP_KIND[e.kind]);
      sub.push((e.kind === 'reembolso' ? 'reembolso, ' : '') + catLabel(e.categoryId, e.subId));
      sub.push(impAcc(r, r.acc));
    }
    if (r.dup) sub.unshift(r.dup.how === 'pendente' ? 'confirma o que estava por confirmar' : 'já está na app');
    if (r.needs) sub.unshift('escolhe a outra conta');
    const cls = e.kind === 'transferencia' || e.kind === 'par' || e.kind === 'ignorar' ? 'mute' : out ? '' : 'pos';
    return { ico, title, sub: sub.filter(Boolean).join(', '), amount: (out ? '−' : '+') + money(Math.abs(r.amount)), cls };
  }
  /** Mostra os Movimentos no mês mais recente do que acabou de entrar. */
  function showImported(rows) {
    const dates = rows.filter(r => r.include).map(r => r.date).sort();
    if (dates.length) { ui.fmonth = C.monthKey(dates[dates.length - 1]); ui.ftype = 'todos'; ui.facc = ''; ui.fcat = ''; ui.ftag = ''; ui.q = ''; }
    go('movimentos');
    $$('#toasts .toast:not(.warn)').forEach(t => t.remove());
  }
  function pasteFlow() {
    const sh = sheet('Colar movimentos', 'imp');
    let text = '', rows = [];
    const write = () => {
      sh.body(`<p>Para o que a app não lê sozinha: extratos de outros bancos, recibos, viagens ou uma lista tua.</p>
        <ol class="facts"><li>Copia as instruções e cola-as no Claude, ou noutra IA, com o teu extrato ou lista.</li><li>Cola aqui a resposta.</li><li>Revê tudo antes de registar.</li></ol>
        <button class="btn" data-act="pt-guide">${ic('copy')}Copiar instruções</button>
        <p class="muted small">As instruções levam os nomes das tuas contas, categorias e amigos, sem valores. O que enviares à IA sai da proteção desta app: tira o que não queres partilhar, como IBAN e moradas.</p>
        <label class="fld"><span>Movimentos, um por linha</span><textarea class="in code" id="pt-txt" rows="9" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="data | tipo | valor | conta | sítio | categoria">${esc(text)}</textarea></label>`);
      sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="pt-read">Rever</button>`);
    };
    const review = () => {
      const bad = rows.filter(r => !r.m), good = rows.filter(r => r.m), dups = good.filter(r => r.dup).length, n = good.filter(r => r.include).length;
      const sc = sh.el.querySelector('.sheet-b'), top = sc.scrollTop;
      sh.body(`${bad.length ? `<section class="sec"><h2>Por corrigir <small>${bad.length}</small></h2><p class="muted small">Estas linhas não são registadas. Volta ao texto para as corrigires.</p><div class="rows">${bad.map(r => `<div class="row static imp-row need"><span class="row-main"><span class="mt"><span class="t">Linha ${r.n}: ${esc(r.line.slice(0, 160))}</span><span class="s">${esc(r.errs.join(' '))}</span></span></span></div>`).join('')}</div></section>` : ''}
        ${good.length ? `<section class="sec"><h2>Movimentos <small>${good.length}</small></h2>${dups ? `<p class="muted small">${dups === 1 ? '1 parece que já está na app e ficou' : dups + ' parecem já estar na app e ficaram'} por marcar.</p>` : ''}<div class="rows">${good.map(r => {
          const i = movInfo(r.m), old = r.dup && S().movements.find(m => m.id === r.dup.id);
          return `<div class="row static imp-row${r.include ? '' : ' off'}"><button class="ck" data-act="pt-ck" data-id="${r.uid}" role="checkbox" aria-checked="${r.include}" aria-label="Registar ${esc(i.title)}, ${esc(i.amount)}">${ic('check')}</button>
            <span class="row-main">${i.ico}<span class="mt"><span class="t">${esc(i.title)}</span><span class="s">${esc([C.formatDate(r.date), i.sub].filter(Boolean).join(', '))}</span>${old ? `<span class="s">Parece já estar na app: ${esc(movInfo(old).title + ', ' + C.formatDate(old.date))}</span>` : ''}</span><span class="amt num ${i.cls}"><span>${esc(i.amount)}</span>${i.where ? `<small>${esc(i.where)}</small>` : ''}</span></span></div>`;
        }).join('')}</div></section>` : ''}`);
      sc.scrollTop = top;
      sh.foot(`<button class="btn" data-act="pt-back">Voltar ao texto</button><button class="btn pri" data-act="pt-go" ${n ? '' : 'disabled'}>${ic('check')}${n ? 'Registar ' + n : 'Nada a registar'}</button>`);
    };
    sh.on({
      close: () => sh.dismiss(),
      'pt-guide': async () => {
        const g = Imp.textGuide(S());
        try { await navigator.clipboard.writeText(g); toast('Instruções copiadas. Cola-as na conversa com a IA.'); }
        catch (e) { const t = sh.el.querySelector('#pt-txt'); t.value = g; t.focus(); t.select(); toast('Não consegui copiar sozinho: o texto está selecionado, copia-o tu.', { kind: 'warn' }); }
      },
      'pt-read': () => {
        text = sh.el.querySelector('#pt-txt').value;
        rows = Imp.parseText(S(), text, now());
        if (!rows.length) { toast('Cola primeiro os movimentos.'); return; }
        review();
        sh.el.querySelector('.sheet-b').scrollTop = 0;
      },
      'pt-back': write,
      'pt-ck': el => { const r = rows.find(x => x.uid === el.dataset.id); r.include = !r.include; review(); sh.el.querySelector(`.ck[data-id="${r.uid}"]`).focus({ preventScroll: true }); },
      'pt-go': () => {
        const changes = Imp.textChanges(rows), bad = rows.filter(r => !r.m).length;
        const inv = guard(() => St.commit(changes));
        if (!inv) return;
        sh.close();
        showImported(rows);
        toast('Registei ' + plural(changes.length, 'movimento', 'movimentos') + (bad ? ' (' + plural(bad, 'linha por corrigir ficou', 'linhas por corrigir ficaram') + ' de fora)' : '') + '.', { undo: inv, ms: 9000 });
      },
    });
    write();
  }
  function reviewStatements(sts, errs) {
    let plan = Imp.plan(S(), sts);
    const view = { filter: 'importar' };
    const sh = sheet('Rever importação', 'imp');
    const live = r => r.acc && r.acc !== 'skip';
    const accOpts = (sp) => {
      const cur = sp.accountId;
      const opts = liveAccounts(cur).map(a => `<option value="${esc(a.id)}" ${cur === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
      const nm = sp.newAccount ? sp.newAccount.name : (sp.st.bank === 'activo' ? 'Activo ' + sp.sec.label.replace(/^Conta /, '') : sp.st.bankName);
      return `${opts}<option value="new" ${cur === 'new' ? 'selected' : ''}>Criar conta nova: ${esc(nm)}</option><option value="skip" ${cur === 'skip' ? 'selected' : ''}>Não importar</option>`;
    };
    const secCard = sp => {
      const sec = sp.sec, n = sec.rows.length;
      const accId = sp.accountId === 'new' ? (sp.newAccount && sp.newAccount.id) : sp.accountId;
      const a = acc(accId) || (sp.newAccount && sp.newAccount.id === accId ? sp.newAccount : null);
      const okBal = sec.mismatch === 0 && sec.checked === n;
      const lines = [];
      if (sec.currency !== 'EUR') lines.push(`<p class="muted small">Conta em ${esc(sec.currency)}: por agora só importo movimentos em euros.</p>`);
      else {
        lines.push(okBal ? `<p class="small ok-line">${ic('check')}Conferi os ${n} movimentos com os saldos do extrato${sec.closing != null ? ', final ' + esc(money(sec.closing)) : ''}</p>`
          : `<p class="small warn-line">${ic('alert')}${sec.mismatch ? plural(sec.mismatch, 'valor não bate', 'valores não batem') + ' certo com o saldo do extrato: confirma esses movimentos.' : 'Não consegui conferir os saldos deste extrato.'}</p>`);
        if (sp.st.bank === 'outro') lines.push(`<p class="small warn-line">${ic('alert')}Ainda não conheço bem o formato deste banco. Confirma as datas e as descrições antes de importar.</p>`);
        lines.push(`<label class="imp-map"><span>Para a conta</span><select class="in" data-chg="imp-map" data-id="${esc(sp.uid)}">${accOpts(sp)}</select></label>`);
        if (a && sp.accountId !== 'skip') {
          const since = C.accountSince(S(), a);
          if (sp.accountId === 'new') lines.push(`<p class="muted small">Conta nova com o saldo inicial do extrato: ${esc(money(sec.opening || 0))} a ${esc(C.formatDate(sec.from))}.</p>`);
          else if (sec.to && sec.to < since) lines.push(`<p class="muted small">Anterior ao saldo inicial (${esc(C.formatDate(since))}): conta nos Gastos, não mexe no saldo.</p>`);
          else if (sec.from && sec.from < since) lines.push(`<p class="muted small">Antes de ${esc(C.formatDate(since))}: conta nos Gastos, não mexe no saldo.</p>`);
          if (sp.accountId !== 'new' && sec.to && sec.to >= since && sec.closing != null) {
            const res = Imp.changes(S(), plan, now());
            const after = C.balances(C.applyChanges(S(), res.changes), sec.to)[a.id];
            const diff = sec.closing - after;
            lines.push(diff === 0 ? `<p class="small ok-line">${ic('check')}Depois de importar, o saldo da app a ${esc(C.formatDate(sec.to))} bate com o extrato.</p>`
              : `<p class="small warn-line">${ic('alert')}Depois de importar, a app fica com ${esc(money(after))} a ${esc(C.formatDate(sec.to))} e o extrato diz ${esc(money(sec.closing))} (diferença de ${esc(money(Math.abs(diff)))}). Revê o que fica de fora, ou acerta o saldo na conta depois.</p>`);
          }
          const pend = plan.rows.filter(r => r.sp === sp && r.eff.kind === 'transferencia' && (r.needs || r.eff.guess)).length;
          if (pend) lines.push(`<label class="fld"><span>${pend === 1 ? '1 transferência tua sem a outra conta identificada' : pend + ' transferências tuas sem a outra conta identificada'}</span><select class="in" data-chg="imp-bulk" data-id="${esc(sp.uid)}"><option value="">${sp.bulkCounter ? '' : 'Escolher a outra conta para todas…'}</option>${liveAccounts(sp.bulkCounter).filter(x => x.id !== accId).map(x => `<option value="${esc(x.id)}" ${sp.bulkCounter === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`);
        }
      }
      const per = sec.from && sec.to ? C.formatDate(sec.from) + ' a ' + C.formatDate(sec.to) : '';
      return `<div class="imp-sec"><div class="imp-sec-h">${tile('', ic('bank'))}<span class="mt"><span class="t">${esc(sp.st.bankName + ', ' + sec.label)}</span><span class="s">${esc([per, plural(n, 'movimento', 'movimentos')].filter(Boolean).join(', '))}</span></span></div>${lines.join('')}</div>`;
    };
    const rowHTML = r => {
      const i = impInfo(r);
      const lock = ['ignorar', 'par'].includes(r.eff.kind);
      return `<div class="row imp-row${r.include ? '' : ' off'}${r.needs ? ' need' : ''}">
        <button class="ck" data-act="ir-ck" data-id="${esc(r.uid)}" role="checkbox" aria-checked="${r.include}" aria-label="Importar ${esc(i.title)}" ${lock ? 'disabled' : ''}>${ic('check')}</button>
        <button class="row-main" data-act="ir-edit" data-id="${esc(r.uid)}">${i.ico}<span class="mt"><span class="t">${esc(i.title)}</span><span class="s">${esc(i.sub)}</span></span><span class="amt num ${i.cls}">${esc(i.amount)}</span></button></div>`;
    };
    const paint = () => {
      const t = plan.totals;
      const rows = plan.rows.filter(live);
      const out = rows.filter(r => !r.include).length;
      const shown = rows.filter(r => view.filter === 'todos' || (view.filter === 'importar' ? r.include : !r.include)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
      const groups = [];
      for (const r of shown) { const g = groups[groups.length - 1]; if (g && g.date === r.date) g.items.push(r); else groups.push({ date: r.date, items: [r] }); }
      const parts = [];
      if (t.spent) parts.push(money(t.spent) + ' em despesas');
      if (t.income) parts.push(money(t.income) + ' em receitas');
      if (t.refunds) parts.push(money(t.refunds) + ' em reembolsos');
      if (t.transfers) parts.push(plural(t.transfers, 'transferência entre contas', 'transferências entre contas'));
      const skipped = [t.dups ? plural(t.dups, 'já estava na app', 'já estavam na app') : '', t.pairs ? plural(t.pairs, 'é a outra ponta de uma transferência', 'são a outra ponta de transferências') : '', t.ignored ? plural(t.ignored, 'não é para importar', 'não são para importar') : '', t.needs ? plural(t.needs, 'precisa que escolhas a conta', 'precisam que escolhas a conta') : ''].filter(Boolean);
      const sc = sh.el.querySelector('.sheet-b');
      const top = sc ? sc.scrollTop : 0;
      sh.body(`${errs.length ? `<div class="note warn">${ic('alert', 'ni')}<p>${errs.join('<br>')}</p></div>` : ''}
        <section class="sec"><h2>Extratos</h2>${plan.sections.map(secCard).join('')}</section>
        <section class="sec"><h2>Movimentos</h2>
          <p class="imp-sum">${t.n ? `Vou importar <b>${esc(plural(t.n, 'movimento', 'movimentos'))}</b>${parts.length ? ': ' + esc(parts.join(', ')) : ''}.` : 'Não há movimentos novos para importar.'}</p>
          ${skipped.length ? `<p class="muted small">Ficam de fora: ${esc(skipped.join(', '))}. Toca num movimento para o mudar.</p>` : '<p class="muted small">Toca num movimento para mudar a categoria, o tipo ou a conta.</p>'}
          <div class="chips seg imp-filter">${chip('ir-filter', 'importar', 'A importar <small>' + t.n + '</small>', view.filter === 'importar')}${chip('ir-filter', 'fora', 'Ficam de fora <small>' + out + '</small>', view.filter === 'fora')}${chip('ir-filter', 'todos', 'Todos <small>' + rows.length + '</small>', view.filter === 'todos')}</div>
          ${groups.length ? groups.map(g => `<div class="day"><span>${esc(C.formatDayHeader(g.date))}</span></div><div class="rows">${g.items.map(rowHTML).join('')}</div>`).join('') : empty(view.filter === 'fora' ? 'Nada fica de fora.' : 'Nada para mostrar.')}
        </section>`);
      sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="ir-go" ${t.n ? '' : 'disabled'}>${ic('check')}${t.n ? 'Importar ' + t.n : 'Nada a importar'}</button>`);
      const sc2 = sh.el.querySelector('.sheet-b');
      if (sc2) sc2.scrollTop = top;
    };
    sh.on({
      'ir-filter': el => { view.filter = el.dataset.v; paint(); const sc = sh.el.querySelector('.sheet-b'); const f = sh.el.querySelector('.imp-filter'); if (sc && f) sc.scrollTop = Math.max(0, f.offsetTop - 12); },
      'ir-ck': el => {
        const r = plan.rows.find(x => x.uid === el.dataset.id);
        if (!r) return;
        if (r.needs) { editRow(r.uid); return; }
        plan = Imp.setRow(S(), plan, r.uid, { include: !r.include }).plan;
        paint();
      },
      'ir-edit': el => editRow(el.dataset.id),
      'ir-go': () => {
        const res = Imp.changes(S(), plan, now());
        if (!res.made && !res.confirmed) { toast('Não há nada para importar.'); return; }
        const inv = guard(() => St.commit(res.changes));
        if (!inv) return;
        sh.close();
        showImported(plan.rows);
        toast('Importei ' + plural(res.made, 'movimento', 'movimentos') + (res.confirmed ? ' e confirmei ' + res.confirmed : '') + (res.skipped ? ' (' + res.skipped + ' com dados em falta ficaram de fora)' : '') + '.', { undo: inv, ms: 9000 });
      },
    });
    sh.onChg({
      'imp-map': el => { plan = Imp.setMapping(S(), plan, el.dataset.id, el.value, now()); paint(); },
      'imp-bulk': el => { const sp = plan.sections.find(x => x.uid === el.dataset.id); if (!sp) return; sp.bulkCounter = el.value || null; for (const r of plan.rows) if (r.sp === sp && r.eff.kind === 'transferencia' && (r.needs || r.eff.guess) && r.user.counterId === undefined) r.user.counterId = el.value || undefined; plan = Imp.refresh(S(), plan); paint(); },
    });
    function editRow(uid) {
      const r = plan.rows.find(x => x.uid === uid);
      if (!r) return;
      const out = r.amount < 0;
      const d = { kind: r.eff.kind === 'par' ? 'transferencia' : r.eff.kind, place: r.eff.place || '', categoryId: r.eff.categoryId, subId: r.eff.subId, counterId: r.eff.counterId || '', same: true };
      const kinds = out ? ['despesa', 'transferencia', 'ignorar'] : ['receita', 'reembolso', 'transferencia', 'ignorar'];
      const others = plan.rows.filter(o => o !== r && !o.user.edited && C.placeKey(o.auto.place) && C.placeKey(o.auto.place) === C.placeKey(r.auto.place) && o.auto.kind === r.auto.kind && Math.sign(o.amount) === Math.sign(r.amount)).length;
      const ed = sheet('Movimento do extrato');
      const dup = r.dup ? S().movements.find(m => m.id === r.dup.id) : null;
      const pain = () => {
        const catKind = d.kind === 'receita' ? 'receita' : 'despesa';
        if (['despesa', 'receita', 'reembolso'].includes(d.kind)) {
          const c = cat(d.categoryId);
          if (!c || c.kind !== catKind) { const s = C.suggestCategory(S(), d.place, catKind) || {}; d.categoryId = s.categoryId || (S().categories.find(x => x.kind === catKind) || {}).id; d.subId = s.subId || null; }
        }
        let h = `<div class="imp-orig"><p class="num big-amt ${out ? '' : 'pos'}">${esc((out ? '−' : '+') + money(Math.abs(r.amount)))}</p><p class="muted small">${esc(C.formatDate(r.date) + ', ' + impAcc(r, r.acc))}</p><p class="small">No extrato: <i>${esc(r.a.raw)}</i></p></div>`;
        if (dup) { const mi = movInfo(dup); h += `<div class="note">${ic('alert', 'ni')}<p>${r.dup.how === 'pendente' ? 'Encontrei este movimento por confirmar na app: ' : 'Parece que já está na app: '}<b>${esc(mi.title)}</b>, ${esc(C.formatDate(dup.date))}, ${esc(mi.amount)}. ${r.dup.how === 'pendente' ? 'Ao importar, fica confirmado.' : 'Só o importes se for outro movimento.'}</p></div>`; }
        if (r.eff.why && d.kind === r.auto.kind) h += `<p class="hint">${esc(r.eff.why)}</p>`;
        h += `<div class="fld"><span>O que é?</span><div class="chips">${kinds.map(k => chip('e-kind', k, IMP_KIND[k], d.kind === k)).join('')}</div></div>`;
        if (['despesa', 'receita', 'reembolso'].includes(d.kind)) {
          h += `<label class="fld"><span>Sítio ou descrição</span><input class="in" data-inp="e-place" value="${esc(d.place)}" maxlength="80" autocomplete="off"></label>
            <div class="two-col"><label class="fld"><span>Categoria</span>${catSelect('e-cat', catKind, d.categoryId)}</label><label class="fld"><span>Subcategoria</span>${subSelect('e-sub', d.categoryId, d.subId)}</label></div>`;
          if (d.kind === 'reembolso') h += `<p class="hint">Um reembolso abate às despesas desta categoria e não conta como receita.</p>`;
        } else if (d.kind === 'transferencia') {
          h += `<label class="fld"><span>${out ? 'Para que conta foi?' : 'De que conta veio?'}</span><select class="in" data-chg="e-counter"><option value="">Escolher…</option>${liveAccounts(d.counterId).filter(a => a.id !== r.acc).map(a => `<option value="${esc(a.id)}" ${d.counterId === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>`;
        } else h += `<p class="hint">Fica de fora da importação.</p>`;
        if (others && d.kind !== 'ignorar') h += `<button class="toggle" data-act="e-same" aria-pressed="${d.same}"><span class="sw"></span>${others === 1 ? 'Fazer o mesmo no outro movimento' : 'Fazer o mesmo nos outros ' + others + ' movimentos'} de «${esc(r.auto.place)}»</button>`;
        ed.body(h);
      };
      pain();
      ed.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="e-save">Guardar</button>`);
      ed.on({
        'e-kind': el => { d.kind = el.dataset.v; if (!d.place) d.place = r.auto.place || ''; pain(); },
        'e-same': () => { d.same = !d.same; pain(); },
        'e-save': () => {
          if (d.kind === 'transferencia' && !d.counterId) { toast('Escolhe a outra conta.', { kind: 'warn' }); return; }
          const patch = { kind: d.kind, include: d.kind === 'ignorar' ? false : (r.dup && r.dup.how !== 'pendente' ? r.include : true) };
          if (['despesa', 'receita', 'reembolso'].includes(d.kind)) Object.assign(patch, { place: d.place.trim(), categoryId: d.categoryId, subId: d.subId || null, counterId: null });
          if (d.kind === 'transferencia') Object.assign(patch, { counterId: d.counterId });
          const res = Imp.setRow(S(), plan, r.uid, patch, d.same && others > 0);
          plan = res.plan;
          ed.close();
          paint();
          if (res.also) toast('Também mudei ' + plural(res.also, 'movimento igual', 'movimentos iguais') + '.');
        },
      });
      ed.onInp({ 'e-place': el => { d.place = el.value; } });
      ed.onChg({
        'e-cat': el => { d.categoryId = el.value; d.subId = null; pain(); },
        'e-sub': el => { d.subId = el.value || null; },
        'e-counter': el => { d.counterId = el.value; },
      });
    }
    paint();
  }

  // ---------------------------------------------------------------- etiquetas (painéis)
  function openTag(id) {
    const sh = sheet('Etiqueta');
    const paint = () => {
      const s = S();
      const t = tagOf(id);
      if (!t) { sh.close(); return; }
      sh.el.querySelector('h3').textContent = '#' + t.name;
      const x = C.tagSummaries(s).find(r => r.tag.id === id);
      const list = s.movements.filter(m => m.tags.includes(id)).sort(byDateDesc);
      const cats = Object.keys(x.byCat).map(k => ({ k, v: x.byCat[k] })).filter(r => r.v).sort((a, b) => b.v - a.v);
      const max = Math.max(1, ...cats.map(r => r.v));
      sh.body(`<div class="fr-head"><p class="muted">Gasto com esta etiqueta${x.first ? ', ' + esc(x.first === x.last ? C.formatDate(x.first) : C.formatDate(x.first) + ' a ' + C.formatDate(x.last)) : ''}</p><p class="hero-s num">${esc(money(x.spent))}</p>${x.income ? `<p class="muted small">Recebido: ${esc(money(x.income))}</p>` : ''}</div>
        ${cats.length ? `<section class="sec"><h2>Por categoria</h2>${cats.map(r => barRow({ ico: catIco(r.k), name: (cat(r.k) || { name: 'Sem categoria' }).name, v: r.v, max })).join('')}</section>` : ''}
        <section class="sec"><h2>Movimentos <small>${list.length}</small></h2>${list.length ? movList(list) : empty('Ainda sem movimentos. Escolhe esta etiqueta quando registares uma despesa.')}</section>
        <section class="sec"><h2>Nome</h2><div class="inline"><input class="in" id="tg-name" value="${esc(t.name)}" maxlength="40" aria-label="Nome da etiqueta"><button class="btn" data-act="tg-rename">Guardar</button></div>
          <button class="toggle" data-act="tg-arch" aria-pressed="${t.archived}"><span class="sw"></span>Arquivada (deixa de aparecer no registo)</button>
          <button class="btn danger" data-act="tg-del">${ic('trash')}Apagar etiqueta</button></section>`);
    };
    sh.on({
      'tg-rename': () => { const v = sh.el.querySelector('#tg-name').value.trim(); if (!v) return; if (S().tags.some(t => t.id !== id && t.name.toLowerCase() === v.toLowerCase())) { toast('Já tens uma etiqueta com esse nome.', { kind: 'warn' }); return; } St.commit([{ coll: 'tags', id, value: Object.assign({}, tagOf(id), { name: v, updatedAt: now() }) }]); sh.dirty = false; toast('Nome guardado.'); paint(); },
      'tg-arch': () => { const t = tagOf(id); St.commit([{ coll: 'tags', id, value: Object.assign({}, t, { archived: !t.archived, updatedAt: now() }) }]); paint(); },
      'tg-del': async () => {
        const n = S().movements.filter(m => m.tags.includes(id)).length;
        if (!(await ask({ title: 'Apagar esta etiqueta?', html: `<b>#${esc(tagOf(id).name)}</b> sai de ${esc(plural(n, 'movimento', 'movimentos'))}. Os movimentos ficam como estão.`, ok: 'Apagar', danger: true }))) return;
        const inv = St.commit(C.deleteTagChanges(S(), id, now()));
        sh.close(); toast('Etiqueta apagada.', { undo: inv });
      },
    });
    const refresh = () => { if (!sh.closed) { sh.dirty = false; paint(); } };
    St.on('change', refresh);
    sh.onClose = () => St.off('change', refresh);
    paint();
  }
  function newTag() {
    const sh = sheet('Nova etiqueta', 'dlg');
    sh.body(`<label class="fld"><span>Nome</span><input class="in" id="ntg-name" maxlength="40" autocomplete="off" placeholder="Ex.: Ironman 2027, Viagem Budapeste"></label>`);
    sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="ntg-ok">Criar</button>`);
    const ok = () => {
      const v = sh.el.querySelector('#ntg-name').value.trim();
      if (!v) return;
      if (S().tags.some(t => t.name.toLowerCase() === v.toLowerCase())) { toast('Já tens uma etiqueta com esse nome.', { kind: 'warn' }); return; }
      const id = C.uid('tag');
      St.commit([{ coll: 'tags', id, value: { id, name: v, updatedAt: now() } }]);
      sh.close(); toast('#' + v + ' criada.');
    };
    sh.on({ 'ntg-ok': ok });
    sh.el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    sh.el.querySelector('#ntg-name').focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- investimentos (painel)
  // ---------------------------------------------------------------- Investimentos (carteira, evolução e posições)
  const ASSET_EMOJI = { etf: '🧺', acao: '📈', cripto: '🪙', obrigacao: '🏛️', fundo: '💼', ppr: '🏖️', robo: '🤖', outro: '📦', liquidez: '💶' };
  /** 1234.5 → «1.234,5» (até maxDec casas, sem zeros a mais). */
  function fmtNum(n, minDec, maxDec) {
    if (n == null || !Number.isFinite(n)) return '—';
    const [i, f = ''] = Math.abs(n).toFixed(maxDec).split('.');
    let dec = f.replace(/0+$/, '');
    while (dec.length < minDec) dec += '0';
    return (n < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec ? ',' + dec : '');
  }
  const fmtPrice = p => (hidden ? '•••' : fmtNum(p, 2, p >= 100 ? 2 : p >= 1 ? 4 : 6)) + '\u00a0€';
  const fmtUnits = u => (hidden ? '•••' : fmtNum(u, 0, 8));
  const decInput = n => (n == null ? '' : String(+n.toFixed(8)).replace('.', ','));
  const pctTxt = pct => (pct > 0 ? '+' : pct < 0 ? '−' : '') + C.formatPct(Math.abs(pct), 1);
  const gainTxt = (g, pct) => money(g, { sign: true }) + (pct != null ? ' (' + pctTxt(pct) + ')' : '');
  const gainCls = g => (g > 0 ? 'pos' : g < 0 ? 'neg' : '');
  const posLabel = p => (p.ticker ? p.ticker + ' ' : '') + p.name;
  let lastInvSeries = null;

  function vInvestimentos() {
    const s = S();
    const accs = s.accounts.filter(a => a.group === 'invest' && !a.archived);
    if (!accs.length) return `<div class="wrap">${empty('Ainda não tens contas de investimento. Cria uma (por exemplo, a corretora) e escolhe o grupo «Investimento».')}<div class="actions"><button class="btn pri" data-act="new-acc">${ic('plus')}Nova conta</button></div></div>`;
    const pf = C.portfolio(s, T());
    const ser = C.investSeries(s, T());
    if (ser.length && ser[ser.length - 1].date < T()) { const x = C.investmentSummary(s, T()); ser.push({ date: T(), value: x.value, capital: x.capital, gain: x.gain, now: true }); }
    lastInvSeries = ser;
    const age = pf.lastUpdate ? C.daysBetween(pf.lastUpdate, T()) : null;
    const updTxt = pf.lastUpdate ? 'Valores atualizados ' + (age === 0 ? 'hoje' : 'há ' + plural(age, 'dia', 'dias') + ' (' + C.formatDate(pf.lastUpdate) + ')') : 'Ainda não atualizaste os valores';
    const by = ui.invBy || 'tipo';
    let rows = [], base = pf.allocTotal;
    if (by === 'tipo') rows = pf.types.map(t => ({ ico: tile(ASSET_EMOJI[t.key]), label: C.ASSET_LABEL[t.key], v: t.value }));
    else if (by === 'posicao') {
      rows = pf.open.map(x => ({ ico: tile(ASSET_EMOJI[x.position.assetType]), label: posLabel(x.position), v: x.value, id: x.position.id }))
        .concat(pf.accounts.filter(a => a.cash > 0).map(a => ({ ico: tile(ASSET_EMOJI.liquidez), label: 'Por investir, ' + a.account.name, v: a.cash })))
        .sort((a, b) => b.v - a.v);
    } else { rows = pf.accounts.filter(a => a.value > 0).map(a => ({ ico: accIco(a.account), label: a.account.name, v: a.value, acc: a.account.id })).sort((a, b) => b.v - a.v); base = rows.reduce((n, r) => n + r.v, 0); }
    const max = Math.max(1, ...rows.map(r => r.v));
    const alloc = rows.map(r => barRow({ act: r.id ? `data-act="open-pos" data-id="${esc(r.id)}"` : r.acc ? `data-act="open-acc" data-id="${esc(r.acc)}"` : '', ico: r.ico, name: r.label, v: r.v, max, meta: esc(base ? C.formatPct(r.v / base, 1) : '') })).join('');
    const over = pf.accounts.filter(a => a.cash < 0);
    const posRow = x => {
      const p = x.position;
      const sub = [C.ASSET_ONE[p.assetType], accName(p.accountId), x.openDate ? 'desde ' + C.formatDate(x.openDate) : '', 'investido ' + money(x.cost)].filter(Boolean).join(', ');
      return `<button class="row" data-act="open-pos" data-id="${esc(p.id)}">${tile(ASSET_EMOJI[p.assetType])}<span class="mt"><span class="t">${esc(posLabel(p))}</span><span class="s">${esc(sub)}</span></span><span class="amt2"><b class="num">${esc(money(x.value))}</b><small class="num ${gainCls(x.gain)}">${esc(gainTxt(x.gain, x.pct))}${x.estimated ? ', estimado' : ''}</small></span></button>`;
    };
    // capital da conta a partir das posições (só sem vendas, para não sugerir contas erradas)
    const mismatch = pf.accounts.map(a => {
      const sold = s.positions.some(p => p.accountId === a.account.id && p.lots.some(l => l.kind === 'venda'));
      if (sold || a.account.costBasis != null || !a.positions.length) return null;
      const base = a.account.initial;
      const suggest = a.positions.reduce((n, x) => n + x.cost, 0) + Math.max(0, a.cash) - (a.capital - base);
      return suggest > 0 && Math.abs(suggest - base) > Math.max(100, base * 0.01) ? Object.assign({ suggest, base }, a) : null;
    }).filter(Boolean);
    const tableRows = ser.slice().reverse().map(p => `<tr><td>${esc(C.formatDate(p.date))}</td><td class="r">${esc(money(p.value))}</td><td class="r">${esc(money(p.capital))}</td><td class="r ${gainCls(p.gain)}">${esc(money(p.gain, { sign: true }))}</td></tr>`).join('');
    return `<div class="wrap">
      <div class="stats three"><div><span>Valor hoje</span><b class="num">${esc(money(pf.value))}</b></div><div><span>Capital</span><b class="num">${esc(money(pf.capital))}</b></div><div><span>Ganho</span><b class="num ${gainCls(pf.gain)}">${esc(money(pf.gain, { sign: true }))}</b></div></div>
      <p class="muted small inv-upd">${esc(updTxt)}${pf.pct != null ? ', rendimento ' + esc(pctTxt(pf.pct)) : ''}${pf.realized ? ', realizado em vendas ' + esc(money(pf.realized, { sign: true })) : ''}</p>
      <div class="actions"><button class="btn pri" data-act="inv-update">${ic('trend')}Atualizar valores</button><button class="btn" data-act="new-pos">${ic('plus')}Nova posição</button><button class="btn" data-act="new" data-type="transferencia">${ic('swap')}Investir mais</button></div>
      ${age != null && age > 31 ? `<div class="note warn">${ic('alert', 'ni')}<p>A última atualização foi há ${esc(plural(age, 'dia', 'dias'))}. Atualiza os valores para a evolução ficar certa.</p></div>` : ''}
      <div class="grid2"><div>
        <section class="sec mono"><h2>Evolução</h2>
          ${ser.length ? `<div class="legend"><span><i style="background:var(--s1)"></i>Valor</span><span><i style="background:var(--s2)"></i>Capital investido</span></div>
          <div class="fig inv-fig" id="fig-inv"><svg role="img" aria-label="Evolução do valor e do capital investido"></svg><div class="tip" hidden></div></div>
          ${!pf.lastUpdate ? `<p class="muted small inv-hint">Por agora a linha do valor segue o capital, porque ainda não atualizaste os valores. Toca em <b>Atualizar valores</b> de vez em quando (por exemplo, no fim de cada mês) e passas a ver aqui os ganhos e as perdas.</p>` : ser.length < 2 ? `<p class="muted small inv-hint">A linha começa hoje e cresce a cada dia e a cada atualização de valores.</p>` : ''}
          <details class="tbl" id="d-tabinv"><summary>Ver em tabela</summary><table><thead><tr><th>Data</th><th class="r">Valor</th><th class="r">Capital</th><th class="r">Ganho</th></tr></thead><tbody>${tableRows}</tbody></table></details>`
          : `<p class="muted">Ainda sem valores para desenhar.</p>`}
        </section>
        <section class="sec"><h2>Contas</h2><div class="rows">${pf.accounts.map(a => `<button class="row" data-act="open-acc" data-id="${esc(a.account.id)}">${accIco(a.account)}<span class="mt"><span class="t">${esc(a.account.name)}</span><span class="s">${esc(['capital ' + money(a.capital), a.positions.length ? plural(a.positions.length, 'posição', 'posições') : '', a.positions.length && a.cash > 0 ? 'por investir ' + money(a.cash) : ''].filter(Boolean).join(', '))}</span></span><span class="amt2"><b class="num">${esc(money(a.value))}</b><small class="num ${gainCls(a.gain)}">${esc(gainTxt(a.gain, a.pct))}</small></span></button>`).join('')}</div></section>
      </div><div>
        <section class="sec"><h2>Onde está o dinheiro</h2>
          <div class="chips seg">${chip('inv-by', 'tipo', 'Por tipo', by === 'tipo')}${chip('inv-by', 'posicao', 'Por posição', by === 'posicao')}${chip('inv-by', 'conta', 'Por conta', by === 'conta')}</div>
          ${rows.length ? `<div class="inv-alloc">${alloc}</div>` : empty('Sem valores para mostrar.')}
          ${!pf.open.length && by !== 'conta' ? `<p class="muted small">Adiciona as tuas posições (ETFs, ações, cripto…) para veres onde está o dinheiro dentro de cada conta. O que não estiver numa posição aparece como «Por investir».</p>` : ''}
          ${over.map(a => `<p class="small warn-line">${ic('alert')}As posições da ${esc(a.account.name)} valem ${esc(money(a.positionsValue))}, mais do que a conta na app (${esc(money(a.value))}). Atualiza os valores.</p>`).join('')}
        </section>
        <section class="sec"><h2><span>Posições <small class="num">${esc(money(pf.open.reduce((n, x) => n + x.value, 0)))}</small></span><button class="link" data-act="new-pos">${ic('plus')}Nova</button></h2>
          ${pf.open.length ? `<div class="rows">${pf.open.map(posRow).join('')}</div>` : empty('Ainda sem posições. Regista cada ETF, ação ou cripto com a data de abertura, o preço de compra e o montante.')}
          ${mismatch.map(a => `<div class="note">${ic('alert', 'ni')}<p>Pelas tuas posições, puseste cerca de <b>${esc(money(a.suggest))}</b> na ${esc(a.account.name)} até ${esc(C.formatDate(C.accountSince(s, a.account)))}, mas o capital da conta parte do saldo inicial (${esc(money(a.base))}). Para o ganho da conta contar desde as compras, usa esse valor como capital investido.</p><button class="btn sm" data-act="inv-setcap" data-id="${esc(a.account.id)}" data-v="${a.suggest}">Usar ${esc(money(a.suggest))}</button></div>`).join('')}
          ${pf.closed.length ? `<details class="tbl" id="d-posclosed"><summary>Posições fechadas (${pf.closed.length})</summary><div class="rows">${pf.closed.map(x => `<button class="row" data-act="open-pos" data-id="${esc(x.position.id)}">${tile(ASSET_EMOJI[x.position.assetType])}<span class="mt"><span class="t">${esc(posLabel(x.position))}</span><span class="s">${esc('fechada a ' + C.formatDate(x.closeDate) + ', ' + accName(x.position.accountId))}</span></span><span class="amt2"><b class="num ${gainCls(x.realized)}">${esc(money(x.realized, { sign: true }))}</b><small>realizado</small></span></button>`).join('')}</div></details>` : ''}
        </section>
      </div></div>
      <p class="muted small">Valor: o que as contas de investimento valem na última atualização, mais o que transferiste desde então. Capital: o dinheiro que lá puseste (saldo inicial ou capital investido, mais transferências). As atualizações de valor não contam como receita nem como despesa.</p>
    </div>`;
  }
  /** Posições de uma conta de investimento (na página da conta). */
  function accPositions(a) {
    const pf = C.portfolio(S(), T());
    const r = pf.accounts.find(x => x.account.id === a.id);
    const list = r ? r.positions : [];
    return `<section class="sec"><h2><span>Posições</span><button class="link" data-act="new-pos" data-acc="${esc(a.id)}">${ic('plus')}Nova</button></h2>
      ${list.length ? `<div class="rows">${list.map(x => `<button class="row" data-act="open-pos" data-id="${esc(x.position.id)}">${tile(ASSET_EMOJI[x.position.assetType])}<span class="mt"><span class="t">${esc(posLabel(x.position))}</span><span class="s">${esc(C.ASSET_ONE[x.position.assetType] + ', investido ' + money(x.cost))}</span></span><span class="amt2"><b class="num">${esc(money(x.value))}</b><small class="num ${gainCls(x.gain)}">${esc(gainTxt(x.gain, x.pct))}</small></span></button>`).join('')}</div>
      ${r && r.cash > 0 ? `<p class="muted small">Por investir: ${esc(money(r.cash))}</p>` : ''}` : `<p class="muted small">Sem posições registadas nesta conta.</p>`}
      <button class="link" data-act="go" data-v="investimentos">${ic('chart')}Ver todos os investimentos</button></section>`;
  }

  function drawInvest() {
    const el = $('#fig-inv');
    const pts = lastInvSeries || [];
    if (!el || !pts.length) return;
    const svg = el.querySelector('svg'), tip = el.querySelector('.tip');
    const tm = d => Date.parse(d + 'T00:00:00Z');
    const t0 = tm(pts[0].date), t1 = tm(pts[pts.length - 1].date);
    const tEnd = Math.max(t1, t0 + 30 * 864e5);
    const isoOf = t => new Date(t).toISOString().slice(0, 10);
    let geo = null, cur = -1;
    const draw = () => {
      const W = el.clientWidth, H = el.clientHeight;
      if (!W || !H) return;
      const narrow = W < 520;
      const padL = narrow ? 50 : 62, padR = narrow ? 58 : 74, padT = 12, padB = 26;
      const vals = pts.flatMap(p => [p.value, p.capital]);
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const span = Math.max(hi - lo, Math.abs(hi) * 0.04, 1000);
      const step = niceStep(span / 3);
      const top = Math.ceil((hi + span * 0.08) / step) * step;
      let bot = Math.floor((lo - span * 0.08) / step) * step;
      if (lo >= 0 && bot < 0) bot = 0;
      const ph = H - padT - padB, pw = W - padL - padR;
      const x = d => padL + ((tm(d) - t0) / (tEnd - t0)) * pw;
      const yl = v => (hidden ? '•••' : step >= 50000 ? C.formatCompact(v) : C.formatMoney(Math.round(v / 100) * 100).replace(/,00(?=\s?€)/, ''));
      const y = v => padT + ph - ((v - bot) / (top - bot || 1)) * ph;
      let g = '';
      for (let v = bot; v <= top + 0.5; v += step) g += `<line x1="${padL}" x2="${W - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="${v === bot ? 'base' : 'grid'}"/><text x="${padL - 8}" y="${(y(v) + 4).toFixed(1)}" class="yl" text-anchor="end">${esc(yl(v))}</text>`;
      const long = (tEnd - t0) / 864e5 > 120;
      const lab = d => (long ? C.monthShort(C.monthKey(d)) + ' ' + d.slice(2, 4) : d.slice(8, 10) + '/' + d.slice(5, 7));
      let lastX = -1e9;
      const n = pts.length, want = Math.min(n, narrow ? 3 : 5);
      const idx = [...new Set(Array.from({ length: want }, (_, k) => Math.round((k * (n - 1)) / Math.max(1, want - 1))))];
      for (const i of idx) {
        const px = x(pts[i].date);
        if (px - lastX < 54) continue;
        g += `<text x="${px.toFixed(1)}" y="${H - 6}" class="xl" text-anchor="${i === 0 ? 'start' : i === n - 1 && tEnd === t1 ? 'end' : 'middle'}">${esc(lab(pts[i].date))}</text>`;
        lastX = px;
      }
      if (tEnd > t1 && W - padR - lastX > 60) g += `<text x="${(W - padR).toFixed(1)}" y="${H - 6}" class="xl" text-anchor="end">${esc(lab(isoOf(tEnd)))}</text>`;
      const path = k => pts.map((p, i) => (i ? 'L' : 'M') + x(p.date).toFixed(1) + ',' + y(p[k]).toFixed(1)).join('');
      g += `<path class="ln s2" d="${path('capital')}"/><path class="ln s1" d="${path('value')}"/>`;
      if (pts.length <= 60) g += pts.map((p, i) => p.now && i > 0 ? '' : `<circle class="dot s2" data-i="${i}" cx="${x(p.date).toFixed(1)}" cy="${y(p.capital).toFixed(1)}" r="4"/><circle class="dot s1" data-i="${i}" cx="${x(p.date).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="4"/>`).join('');
      const last = pts[n - 1];
      let yv = y(last.value), yc = y(last.capital);
      if (Math.abs(yv - yc) < 15) { const m = (yv + yc) / 2; if (last.value >= last.capital) { yv = m - 8; yc = m + 8; } else { yv = m + 8; yc = m - 8; } }
      const lx = x(last.date) + 9;
      g += `<text x="${lx.toFixed(1)}" y="${(yv + 4).toFixed(1)}" class="dl">Valor</text><text x="${lx.toFixed(1)}" y="${(yc + 4).toFixed(1)}" class="dl">Capital</text>`;
      g += `<line class="xh" x1="0" x2="0" y1="${padT}" y2="${padT + ph}" visibility="hidden"/>`;
      g += `<rect class="hitall" x="${padL - 6}" y="${padT}" width="${pw + 12}" height="${ph}" tabindex="0" aria-label="Valores por data: usa as setas"/>`;
      svg.innerHTML = g;
      geo = { x, y };
      if (cur >= 0) show(cur);
    };
    const show = i => {
      if (!geo) return;
      cur = i;
      const p = pts[i];
      tip.innerHTML = `<b>${esc(C.formatDate(p.date))}</b><span><i class="k s1"></i>Valor <b class="num">${esc(money(p.value))}</b></span><span><i class="k s2"></i>Capital <b class="num">${esc(money(p.capital))}</b></span><span>Ganho <b class="num ${gainCls(p.gain)}">${esc(gainTxt(p.gain, p.capital > 0 ? p.gain / p.capital : null))}</b></span>`;
      tip.hidden = false;
      const px = geo.x(p.date), py = Math.min(geo.y(p.value), geo.y(p.capital));
      const box = el.getBoundingClientRect();
      let left = px - tip.offsetWidth / 2;
      left = Math.max(0, Math.min(box.width - tip.offsetWidth, left));
      tip.style.left = left + 'px';
      const below = py - 10 - tip.offsetHeight < 0;
      tip.classList.toggle('below', below);
      tip.style.top = (below ? py + 14 : py - 10) + 'px';
      const xh = svg.querySelector('.xh');
      if (xh) { xh.setAttribute('x1', px.toFixed(1)); xh.setAttribute('x2', px.toFixed(1)); xh.setAttribute('visibility', 'visible'); }
      $$('.dot', svg).forEach(d => d.classList.toggle('on', +d.dataset.i === i));
    };
    const hide = () => { cur = -1; tip.hidden = true; const xh = svg.querySelector('.xh'); if (xh) xh.setAttribute('visibility', 'hidden'); $$('.dot', svg).forEach(d => d.classList.remove('on')); };
    const near = cx => { let best = 0, bd = 1e9; pts.forEach((p, i) => { const dx = Math.abs(geo.x(p.date) - cx); if (dx < bd) { bd = dx; best = i; } }); return best; };
    svg.addEventListener('pointermove', e => { if (!geo) return; const r = svg.getBoundingClientRect(); show(near(e.clientX - r.left)); });
    svg.addEventListener('pointerdown', e => { if (!geo) return; const r = svg.getBoundingClientRect(); show(near(e.clientX - r.left)); });
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
    svg.addEventListener('focusin', () => show(cur >= 0 ? cur : pts.length - 1));
    svg.addEventListener('focusout', hide);
    svg.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      show(Math.max(0, Math.min(pts.length - 1, (cur < 0 ? pts.length - 1 : cur) + (e.key === 'ArrowRight' ? 1 : -1))));
    });
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    observers.push(ro);
    draw();
  }

  // ---- uma posição: números, compras e vendas, valores ao longo do tempo
  function openPosition(id) {
    const sh = sheet('Posição');
    const paint = () => {
      const p = S().positions.find(x => x.id === id);
      if (!p) { sh.close(); return; }
      const x = C.positionStats(p, T());
      const lots = p.lots.slice().reverse();
      const kv = [
        x.units != null ? ['Unidades', fmtUnits(x.units)] : null,
        x.avgPrice != null ? ['Preço médio de compra', fmtPrice(x.avgPrice)] : null,
        x.units && x.value && x.open ? ['Preço atual (estimado)', fmtPrice(x.value / 100 / x.units)] : null,
        ['Investido', money(x.cost)],
        x.openDate ? ['Aberta em', C.formatDate(x.openDate)] : null,
        x.valueDate ? ['Último valor', money(p.history[p.history.length - 1].value) + ' a ' + C.formatDate(x.valueDate)] : null,
        x.realized ? ['Realizado em vendas', money(x.realized, { sign: true })] : null,
      ].filter(Boolean);
      sh.body(`<div class="acc-head">${tile(ASSET_EMOJI[p.assetType])}<div><p class="muted">${esc([C.ASSET_ONE[p.assetType], accName(p.accountId)].join(', '))}</p><p class="t-name">${esc(posLabel(p))}</p>
        <p class="hero-s num">${esc(x.open ? money(x.value) : 'Fechada')}</p>${x.open ? `<p class="small num ${gainCls(x.gain)}">${esc(gainTxt(x.gain, x.pct))}${x.estimated ? ', estimado' : ''}</p>` : ''}</div></div>
        ${x.open && x.estimated ? `<p class="hint">${x.valueDate ? 'Compraste ou vendeste depois da última atualização: o valor é uma estimativa até atualizares.' : 'Ainda sem valor atualizado: por agora conta o que custou.'}</p>` : ''}
        <div class="kv">${kv.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
        <div class="actions">${x.open ? `<button class="btn pri" data-act="p-upd">${ic('trend')}Atualizar valor</button><button class="btn" data-act="p-buy">${ic('plus')}Reforçar</button><button class="btn" data-act="p-sell">${ic('minus')}${p.assetType === 'robo' ? 'Retirar' : 'Vender'}</button>` : ''}<button class="btn" data-act="p-edit">${ic('edit')}Editar</button></div>
        <section class="sec"><h2>${p.assetType === 'robo' ? 'Depósitos e levantamentos' : 'Compras e vendas'}</h2><div class="rows">${lots.map(l => `<button class="row" data-act="p-lot" data-id="${esc(l.id)}">${tile('', ic(l.kind === 'compra' ? 'plus' : 'minus'))}<span class="mt"><span class="t">${p.assetType === 'robo' ? (l.kind === 'compra' ? 'Depósito' : 'Levantamento') : l.kind === 'compra' ? 'Compra' : 'Venda'}, ${esc(C.formatDate(l.date))}</span><span class="s">${esc(l.all && l.kind === 'venda' ? 'vendeu tudo' + (l.units ? ', ' + fmtUnits(l.units) + ' unidades' : '') : [l.units != null ? fmtUnits(l.units) + ' unidades' : '', l.price != null ? 'a ' + fmtPrice(l.price) : ''].filter(Boolean).join(' ') || (p.assetType === 'robo' ? 'robo-advisor' : 'sem preço por unidade'))}</span></span><span class="amt num ${l.kind === 'venda' ? 'pos' : ''}">${esc((l.kind === 'venda' ? '+' : '−') + money(l.amount))}</span></button>`).join('')}</div></section>
        ${p.history.length ? `<section class="sec"><h2>Valores registados</h2><div class="kv">${p.history.slice().reverse().map(h => `<div><span>${esc(C.formatDate(h.date))}</span><b>${esc(money(h.value))}</b></div>`).join('')}</div></section>` : ''}
        ${p.note ? `<p class="muted small">${esc(p.note)}</p>` : ''}`);
    };
    sh.on({
      'p-upd': () => openInvestUpdate(id),
      'p-buy': () => openLotForm(id, 'compra'),
      'p-sell': () => openLotForm(id, 'venda'),
      'p-edit': () => openPosForm(id),
      'p-lot': el => openLotForm(id, null, el.dataset.id),
    });
    paint();
    St.on('change', paint);
    sh.onClose = () => St.off('change', paint);
  }

  /** Campos de preço, montante e unidades (com dois, a app calcula o terceiro). */
  function lotFields(d, kind, robo) {
    const sell = kind === 'venda';
    if (robo) return `<label class="fld"><span>${sell ? 'Montante que retiraste' : 'Montante investido'}</span><input class="in num" data-inp="l-amount" inputmode="decimal" value="${esc(d.amountStr)}" placeholder="0,00 €" autocomplete="off"></label>
      <p class="hint">Num robo-advisor não precisas de unidades nem de preços: basta o montante. O que a carteira vale atualizas em «Atualizar valores».</p><p class="hint" id="l-hint" aria-live="polite"></p>`;
    return `<div class="two-col"><label class="fld"><span>${sell ? 'Preço de venda' : 'Preço de compra'} (por unidade)</span><input class="in num" data-inp="l-price" inputmode="decimal" value="${esc(d.priceStr)}" placeholder="Ex.: 112,35" autocomplete="off"></label>
      <label class="fld"><span>${sell ? 'Montante recebido' : 'Montante investido'}</span><input class="in num" data-inp="l-amount" inputmode="decimal" value="${esc(d.amountStr)}" placeholder="0,00 €" autocomplete="off"></label></div>
      ${sell && d.all ? '' : `<label class="fld"><span>Unidades${sell ? ' vendidas' : ' (opcional)'}</span><input class="in num" data-inp="l-units" inputmode="decimal" value="${esc(d.unitsStr)}" placeholder="${sell ? '' : 'Calculo eu a partir do preço e do montante'}" autocomplete="off"></label>`}
      <p class="hint" id="l-hint" aria-live="polite"></p>`;
  }
  function readLot(d) {
    const price = C.parseDecimal(d.priceStr), units = d.all ? null : C.parseDecimal(d.unitsStr);
    const amount = (d.amountStr || '').trim() ? C.parseMoney(d.amountStr) : null;
    return { price, units, amount, bad: ((d.priceStr || '').trim() && !price) || ((d.unitsStr || '').trim() && !d.all && !units) || ((d.amountStr || '').trim() && (amount == null || amount <= 0)) };
  }
  function lotHint(sh, d) {
    const el = sh.el.querySelector('#l-hint');
    if (!el) return;
    const r = readLot(d);
    const sv = C.solveLot(r.price, r.amount, r.units);
    let t = '';
    if (r.bad) t = 'Confirma os números: usa vírgula para as casas decimais.';
    else if (r.amount && r.price && !r.units) t = '≈ ' + fmtUnits(sv.units) + ' unidades';
    else if (r.amount && r.units && !r.price) t = 'Preço ≈ ' + fmtPrice(sv.price) + ' por unidade';
    else if (r.price && r.units && !r.amount) t = 'Montante ≈ ' + money(sv.amount);
    else if (r.amount && r.price && r.units && Math.abs(r.price * r.units * 100 - r.amount) > Math.max(100, r.amount * 0.02)) t = 'Preço × unidades dá ' + money(Math.round(r.price * r.units * 100)) + ' (a diferença pode ser comissão).';
    el.textContent = t;
  }

  function openPosForm(id, accId) {
    const s = S();
    const ex = id ? s.positions.find(x => x.id === id) : null;
    const accs = s.accounts.filter(a => a.group === 'invest' && (!a.archived || (ex && ex.accountId === a.id)));
    if (!accs.length) { toast('Cria primeiro uma conta de investimento (em Contas, grupo «Investimento»).', { kind: 'warn' }); return; }
    const d = ex ? { name: ex.name, ticker: ex.ticker || '', assetType: ex.assetType, accountId: ex.accountId, note: ex.note }
      : { name: '', ticker: '', assetType: 'etf', accountId: accId && accs.some(a => a.id === accId) ? accId : accs[0].id, date: T(), priceStr: '', amountStr: '', unitsStr: '', valueStr: '', note: '' };
    const sh = sheet(ex ? 'Editar posição' : 'Nova posição');
    const paint = () => {
      sh.body(`<div id="p-err" class="ferr" role="alert"></div>
        ${d.assetType === 'robo' ? `<label class="fld"><span>Nome</span><input class="in" id="p-name" data-inp="p-name" value="${esc(d.name)}" maxlength="60" placeholder="Ex.: Robo-advisor Revolut" autocomplete="off"></label>` : `<div class="two-col"><label class="fld"><span>Nome</span><input class="in" id="p-name" data-inp="p-name" value="${esc(d.name)}" maxlength="60" placeholder="Ex.: Vanguard FTSE All-World" autocomplete="off"></label>
        <label class="fld"><span>Ticker (opcional)</span><input class="in" data-inp="p-ticker" value="${esc(d.ticker)}" maxlength="16" placeholder="Ex.: VWCE" autocomplete="off" autocapitalize="characters"></label></div>`}
        <div class="fld"><span>Tipo</span><div class="chips">${C.ASSET_TYPES.map(t => chip('p-type', t, C.ASSET_ONE[t], d.assetType === t)).join('')}</div></div>
        <div class="fld"><span>Conta</span><div class="chips">${accs.map(a => chip('p-acc', a.id, esc(a.name), d.accountId === a.id)).join('')}</div></div>
        ${ex ? '' : `<h3 class="sub-h">Abertura da posição</h3>
        <label class="fld"><span>Data de abertura, <b class="date-txt">${esc(C.formatDate(d.date) + ', ' + C.weekday(d.date))}</b></span><input type="date" class="in" data-inp="p-date" value="${esc(d.date)}" max="${esc(T())}"></label>
        ${lotFields(d, 'compra', d.assetType === 'robo')}
        <label class="fld"><span>Quanto vale hoje? (opcional)</span><input class="in num" data-inp="p-value" inputmode="decimal" value="${esc(d.valueStr)}" placeholder="Se já souberes, vês logo o ganho" autocomplete="off"></label>`}
        <label class="fld"><span>Nota (opcional)</span><input class="in" data-inp="p-note" value="${esc(d.note)}" maxlength="200" autocomplete="off"></label>
        ${ex ? '' : `<p class="muted small">Registar a posição não mexe nos saldos: o dinheiro já está na conta de investimento. Para lá pôr mais dinheiro, usa «Investir mais» (uma transferência).</p>`}`);
      sh.foot(`${ex ? `<button class="btn danger" data-act="p-del" aria-label="Apagar posição">${ic('trash')}</button>` : ''}<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="p-save">Guardar</button>`);
      if (!ex) lotHint(sh, d);
    };
    sh.onInp({
      'p-name': el => { d.name = el.value; }, 'p-ticker': el => { d.ticker = el.value; }, 'p-note': el => { d.note = el.value; },
      'p-date': el => { if (C.isISODate(el.value)) { d.date = el.value; const t = sh.el.querySelector('.date-txt'); if (t) t.textContent = C.formatDate(d.date) + ', ' + C.weekday(d.date); } },
      'l-price': el => { d.priceStr = el.value; lotHint(sh, d); }, 'l-amount': el => { d.amountStr = el.value; lotHint(sh, d); }, 'l-units': el => { d.unitsStr = el.value; lotHint(sh, d); },
      'p-value': el => { d.valueStr = el.value; },
    });
    sh.on({
      'p-type': el => {
        d.assetType = el.dataset.v;
        if (d.assetType === 'robo') { d.priceStr = ''; d.unitsStr = ''; d.ticker = ''; if (!d.name.trim()) { const a = S().accounts.find(x => x.id === d.accountId); d.name = 'Robo-advisor' + (a ? ' ' + a.name.split(' ')[0] : ''); } }
        paint();
      },
      'p-acc': el => { d.accountId = el.dataset.v; paint(); },
      'p-save': () => {
        const errs = [];
        if (!d.name.trim()) errs.push('Escreve o nome (por exemplo, o nome do ETF ou da ação).');
        if (!accs.some(a => a.id === d.accountId)) errs.push('Escolhe a conta.');
        let lot = null, value = null;
        if (!ex) {
          const r = readLot(d);
          if (r.bad) errs.push('Confirma os números: usa vírgula para as casas decimais.');
          lot = C.solveLot(r.price, r.amount, r.units);
          if (!lot.amount) errs.push('Escreve o montante investido (ou o preço e as unidades).');
          if (!C.isISODate(d.date) || d.date > T()) errs.push('A data de abertura não pode ser no futuro.');
          if ((d.valueStr || '').trim()) { value = C.parseMoney(d.valueStr); if (value == null || value < 0) errs.push('O valor de hoje não é válido.'); }
        }
        if (errs.length) { sh.el.querySelector('#p-err').innerHTML = errList(errs); return; }
        const t = now();
        const value2 = ex
          ? Object.assign({}, ex, { name: d.name.trim(), ticker: d.ticker.trim(), assetType: d.assetType, accountId: d.accountId, note: d.note.trim(), updatedAt: t })
          : { id: C.uid('pos'), name: d.name.trim(), ticker: d.ticker.trim(), assetType: d.assetType, accountId: d.accountId, note: d.note.trim(), order: S().positions.length, updatedAt: t,
            lots: [{ id: C.uid('lot'), kind: 'compra', date: d.date, amount: lot.amount, price: lot.price, units: lot.units, at: t }], history: value != null ? [{ date: T(), value, at: t + 1 }] : [] };
        const inv = guard(() => St.commit([{ coll: 'positions', id: value2.id, value: value2 }]));
        if (!inv) return;
        sh.close();
        toast(ex ? 'Posição atualizada.' : 'Posição registada: ' + posLabel(C.normPosition(value2)) + '.', { undo: inv });
      },
      'p-del': async () => {
        const ok = await ask({ title: 'Apagar a posição?', text: 'Apagas «' + posLabel(ex) + '» com as compras, vendas e valores registados. O saldo da conta não muda.', ok: 'Apagar', danger: true });
        if (!ok) return;
        const inv = guard(() => St.commit([{ coll: 'positions', id: ex.id, value: null }]));
        if (!inv) return;
        closeAll();
        toast('Posição apagada.', { undo: inv });
      },
    });
    paint();
    if (!ex) { const f = sh.el.querySelector('#p-name'); if (f) f.focus({ preventScroll: true }); }
  }

  /** Reforçar (compra), vender, ou corrigir uma compra/venda já registada. */
  function openLotForm(posId, kind, lotId) {
    const p = S().positions.find(x => x.id === posId);
    if (!p) return;
    const ex = lotId ? p.lots.find(l => l.id === lotId) : null;
    kind = ex ? ex.kind : kind;
    const sell = kind === 'venda';
    const without = C.normPosition(Object.assign({}, p, { lots: p.lots.filter(l => !ex || l.id !== ex.id) }));
    const st = C.positionStats(without, T());
    const d = { date: ex ? ex.date : T(), priceStr: ex && ex.price ? decInput(ex.price) : '', amountStr: ex ? C.moneyInput(ex.amount) : '', unitsStr: ex && ex.units ? decInput(ex.units) : '', all: sell && (ex ? ex.all : st.units == null) };
    const robo = p.assetType === 'robo';
    const sh = sheet(ex ? (robo ? (sell ? 'Corrigir levantamento' : 'Corrigir depósito') : sell ? 'Corrigir venda' : 'Corrigir compra') : (sell ? (robo ? 'Retirar' : 'Vender') : 'Reforçar') + ', ' + (p.ticker || p.name));
    const paint = () => {
      sh.body(`<div id="l-err" class="ferr" role="alert"></div>
        <label class="fld"><span>Data: <b class="date-txt">${esc(C.formatDate(d.date) + ', ' + C.weekday(d.date))}</b></span><input type="date" class="in" data-inp="l-date" value="${esc(d.date)}" max="${esc(T())}"></label>
        ${sell ? (st.units != null ? `<button class="toggle" data-act="l-all" aria-pressed="${d.all}"><span class="sw"></span>Vendi tudo (${esc(fmtUnits(st.units))} unidades)</button>` : `<p class="hint">Esta posição não tem unidades registadas, por isso uma venda fecha a posição toda.</p>`) : ''}
        ${lotFields(d, kind, p.assetType === 'robo')}
        ${sell ? `<p class="muted small">O ganho realizado é o que recebeste menos o custo médio do que vendeste. Se o dinheiro sair da corretora, regista também a transferência.</p>` : `<p class="muted small">Reforçar não mexe nos saldos: compras com dinheiro que já está na conta. Se puseste dinheiro novo, regista também a transferência («Investir mais»).</p>`}`);
      sh.foot(`${ex && p.lots.length > 1 ? `<button class="btn danger" data-act="l-del" aria-label="Apagar">${ic('trash')}</button>` : ''}<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="l-save">Guardar</button>`);
      lotHint(sh, d);
    };
    sh.onInp({
      'l-date': el => { if (C.isISODate(el.value)) { d.date = el.value; const t = sh.el.querySelector('.date-txt'); if (t) t.textContent = C.formatDate(d.date) + ', ' + C.weekday(d.date); } },
      'l-price': el => { d.priceStr = el.value; lotHint(sh, d); }, 'l-amount': el => { d.amountStr = el.value; lotHint(sh, d); }, 'l-units': el => { d.unitsStr = el.value; lotHint(sh, d); },
    });
    sh.on({
      'l-all': () => { d.all = !d.all; paint(); },
      'l-save': () => {
        const r = readLot(d), errs = [];
        if (r.bad) errs.push('Confirma os números: usa vírgula para as casas decimais.');
        let lot = C.solveLot(r.price, r.amount, d.all ? null : r.units);
        if (sell && d.all) lot = { amount: r.amount, price: r.price, units: st.units };
        if (!lot.amount) errs.push(sell ? 'Escreve quanto recebeste.' : 'Escreve o montante investido (ou o preço e as unidades).');
        if (!C.isISODate(d.date) || d.date > T()) errs.push('A data não pode ser no futuro.');
        if (sell && !d.all && st.units != null) {
          if (!lot.units) errs.push('Escreve quantas unidades vendeste (ou escolhe «Vendi tudo»).');
          else if (lot.units > st.units + 1e-8) errs.push('Só tens ' + fmtUnits(st.units) + ' unidades.');
        }
        if (sell && !st.open && !ex) errs.push('Esta posição já está fechada.');
        if (errs.length) { sh.el.querySelector('#l-err').innerHTML = errList(errs); return; }
        const nl = { id: ex ? ex.id : C.uid('lot'), kind, date: d.date, amount: lot.amount, price: lot.price, units: lot.units, all: sell && (d.all || (st.units != null && lot.units >= st.units - 1e-8)), at: ex ? ex.at : now() };
        const value = Object.assign({}, p, { lots: p.lots.filter(l => !ex || l.id !== ex.id).concat(nl), updatedAt: now() });
        const inv = guard(() => St.commit([{ coll: 'positions', id: p.id, value }]));
        if (!inv) return;
        sh.close();
        const after = C.positionStats(C.normPosition(value), T());
        toast(sell ? (after.open ? 'Venda registada.' : 'Posição fechada, realizado ' + money(after.realized, { sign: true }) + '.') : ex ? 'Compra corrigida.' : 'Reforço registado.', { undo: inv });
      },
      'l-del': async () => {
        const ok = await ask({ title: sell ? 'Apagar esta venda?' : 'Apagar esta compra?', text: (sell ? 'Venda' : 'Compra') + ' de ' + C.formatDate(ex.date) + ', ' + money(ex.amount) + '.', ok: 'Apagar', danger: true });
        if (!ok) return;
        const inv = guard(() => St.commit([{ coll: 'positions', id: p.id, value: Object.assign({}, p, { lots: p.lots.filter(l => l.id !== ex.id), updatedAt: now() }) }]));
        if (!inv) return;
        sh.close();
        toast(sell ? 'Venda apagada.' : 'Compra apagada.', { undo: inv });
      },
    });
    paint();
  }

  /** «Atualizar valores»: valor de cada conta; nas contas com posições, o valor de cada posição e o dinheiro por investir. */
  function openInvestUpdate(focusPos) {
    const s = S();
    const list = s.accounts.filter(a => a.group === 'invest' && !a.archived);
    if (!list.length) { toast('Ainda não tens contas de investimento.', { kind: 'warn' }); return; }
    const d = { date: T(), vals: {}, pvals: {}, cash: {} };
    const sh = sheet('Atualizar investimentos');
    let pf = null, bal = null;
    const posOf = a => { const r = pf.accounts.find(x => x.account.id === a.id); return r && r.positions.length ? r : null; };
    const paint = () => {
      bal = C.balances(S(), d.date);
      pf = C.portfolio(S(), d.date);
      const blocks = list.map(a => {
        const r = posOf(a);
        if (!r) return `<label class="inv-row"><span class="ir-n"><span>${esc(a.name)}</span><small>na app: <b class="num">${esc(money(bal[a.id]))}</b></small></span><input class="in num" inputmode="decimal" autocomplete="off" data-inp="iv-val" data-id="${esc(a.id)}" value="${esc(d.vals[a.id] || '')}" placeholder="${esc(phMoney(bal[a.id]))}" aria-label="Valor atual de ${esc(a.name)}"><span class="ir-d num" id="ivd-${esc(a.id)}"></span></label>`;
        return `<div class="inv-acc"><p class="inv-acc-h"><b>${esc(a.name)}</b><small>na app: <b class="num">${esc(money(bal[a.id]))}</b></small></p>
          ${r.positions.map(x => `<label class="inv-row"><span class="ir-n"><span>${esc(posLabel(x.position))}</span><small>${esc(x.valueDate ? 'último ' + money(x.position.history.filter(h => h.date <= d.date).slice(-1)[0].value) + ' a ' + C.formatDate(x.valueDate) : 'investido ' + money(x.cost))}</small></span><input class="in num" inputmode="decimal" autocomplete="off" data-inp="iv-pos" data-id="${esc(x.position.id)}" value="${esc(d.pvals[x.position.id] || '')}" placeholder="${esc(phMoney(x.value))}" aria-label="Valor atual de ${esc(posLabel(x.position))}"><span class="ir-d num" id="ivp-${esc(x.position.id)}"></span></label>`).join('')}
          <label class="inv-row"><span class="ir-n"><span>Por investir</span><small>dinheiro parado na conta</small></span><input class="in num" inputmode="decimal" autocomplete="off" data-inp="iv-cash" data-id="${esc(a.id)}" value="${esc(d.cash[a.id] || '')}" placeholder="${esc(phMoney(Math.max(0, r.cash)))}" aria-label="Dinheiro por investir em ${esc(a.name)}"><span class="ir-d"></span></label>
          <p class="inv-tot">Total da conta <b class="num" id="ivt-${esc(a.id)}"></b> <span class="ir-d num" id="ivd-${esc(a.id)}"></span></p></div>`;
      });
      sh.body(`<p class="muted">Escreve o valor que vês hoje em cada app. Eu registo a diferença como valorização (ou desvalorização): não conta como receita nem como despesa. O que deixares em branco fica como está.</p>
        <div class="inv-rows">${blocks.join('')}</div>
        <label class="fld"><span>Data: <b class="date-txt">${esc(C.formatDate(d.date) + ', ' + C.weekday(d.date))}</b></span><input type="date" class="in" data-inp="iv-date" value="${esc(d.date)}" max="${esc(T())}"></label>
        <div id="iv-err" class="ferr" role="alert"></div>`);
      sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn pri" data-act="iv-ok">Guardar valores</button>`);
      diffs();
    };
    const parseIn = v => { const t = (v || '').trim(); if (!t) return undefined; const c = C.parseMoney(t); return c == null || c < 0 ? null : c; };
    const collect = () => {
      const t = {}, pv = {}, bad = [];
      for (const a of list) {
        const r = posOf(a);
        if (!r) {
          const v = parseIn(d.vals[a.id]);
          if (v === null) bad.push('O valor de ' + a.name + ' não é válido.'); else if (v !== undefined) t[a.id] = v;
          continue;
        }
        let typed = false, sum = 0;
        for (const x of r.positions) {
          const v = parseIn(d.pvals[x.position.id]);
          if (v === null) { bad.push('O valor de ' + posLabel(x.position) + ' não é válido.'); continue; }
          if (v !== undefined) { pv[x.position.id] = v; typed = true; sum += v; } else sum += x.value;
        }
        const c = parseIn(d.cash[a.id]);
        if (c === null) bad.push('O dinheiro por investir em ' + a.name + ' não é válido.');
        else if (c !== undefined) typed = true;
        sum += c != null ? c : Math.max(0, r.cash);
        if (typed) t[a.id] = sum;
      }
      return { t, pv, bad };
    };
    const diffs = () => {
      const { t, pv } = collect();
      for (const a of list) {
        const el = sh.el.querySelector('#ivd-' + CSS.escape(a.id));
        const v = t[a.id];
        if (el) { el.textContent = v == null ? '' : v === bal[a.id] ? 'igual' : money(v - bal[a.id], { sign: true }); el.className = 'ir-d num ' + (v == null || v === bal[a.id] ? '' : v > bal[a.id] ? 'pos' : 'neg'); }
        const tot = sh.el.querySelector('#ivt-' + CSS.escape(a.id));
        if (tot) tot.textContent = money(v != null ? v : bal[a.id]);
        const r = posOf(a);
        if (r) for (const x of r.positions) {
          const e2 = sh.el.querySelector('#ivp-' + CSS.escape(x.position.id));
          const v2 = pv[x.position.id];
          if (e2) { e2.textContent = v2 == null ? '' : money(v2 - x.cost, { sign: true }); e2.className = 'ir-d num ' + (v2 == null ? '' : v2 > x.cost ? 'pos' : v2 < x.cost ? 'neg' : ''); e2.title = 'Ganho face ao investido'; }
        }
      }
    };
    sh.onInp({
      'iv-val': el => { d.vals[el.dataset.id] = el.value; diffs(); },
      'iv-pos': el => { d.pvals[el.dataset.id] = el.value; diffs(); },
      'iv-cash': el => { d.cash[el.dataset.id] = el.value; diffs(); },
      'iv-date': el => { if (C.isISODate(el.value) && el.value <= T()) { d.date = el.value; paint(); } },
    });
    sh.on({
      'iv-ok': () => {
        const { t, pv, bad } = collect();
        if (bad.length) { sh.el.querySelector('#iv-err').innerHTML = errList(bad); return; }
        const changes = C.positionValueChanges(S(), pv, d.date, now()).concat(C.investUpdateChanges(S(), t, d.date, now()));
        if (!changes.length) { sh.close(); toast('Os valores já estavam certos.'); return; }
        const total = changes.filter(c => c.coll === 'movements').reduce((n, c) => n + c.value.amount, 0);
        const inv = guard(() => St.commit(changes));
        if (!inv) return;
        sh.close();
        toast('Valores atualizados, variação ' + money(total, { sign: true }) + '.', { undo: inv });
      },
    });
    paint();
    const first = (focusPos && sh.el.querySelector('[data-inp="iv-pos"][data-id="' + CSS.escape(focusPos) + '"]')) || sh.el.querySelector('[data-inp="iv-val"],[data-inp="iv-pos"]');
    if (first) first.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- outros painéis
  function syncSheet() {
    const [cls, label, text] = syncInfo();
    const n = St.pendingCount();
    const sh = sheet('Gravação', 'dlg');
    sh.body(`<p class="sync-big s-${cls}"><i></i><b>${esc(label)}</b></p><p>${esc(text)}</p>${n ? `<p class="muted small">${esc(plural(n, 'alteração à espera de envio', 'alterações à espera de envio'))}.</p>` : ''}<p class="muted small">Cada alteração fica logo guardada neste dispositivo e é cifrada antes de sair daqui: nem quem gere a app consegue ler os teus valores. As cópias de segurança JSON são uma garantia extra.</p>`);
    sh.foot(`${n ? '<button class="btn" data-act="sy-now">Tentar enviar já</button>' : ''}<button class="btn pri" data-act="close">OK</button>`);
    sh.on({ 'sy-now': () => { St.flushNow(); sh.close(); } });
  }
  // ---------------------------------------------------------------- a tua conta
  const Nuvem = window.Nuvem;
  function passwordSheet(o) {
    const sh = sheet(o.title, 'dlg');
    const fld = (n, l, ac) => `<label class="fld"><span>${l}</span><input class="in" type="password" id="${n}" autocomplete="${ac}"></label>`;
    sh.body(`${o.html}${fld('pw-old', 'Palavra-passe atual', 'current-password')}${o.nova ? fld('pw-new', 'Palavra-passe nova (mínimo ' + Nuvem.minPassword + ' caracteres)', 'new-password') : ''}<p class="note warn" id="pw-msg" role="alert" hidden></p>`);
    sh.foot(`<button class="btn" data-act="close">Cancelar</button><button class="btn ${o.danger ? 'dangerfill' : 'pri'}" data-act="pw-ok">${o.ok}</button>`);
    const val = id => { const e = sh.el.querySelector(id); return e ? e.value : ''; };
    const say = t => { const p = sh.el.querySelector('#pw-msg'); p.textContent = t; p.hidden = !t; };
    sh.on({ 'pw-ok': async b => {
      if (!val('#pw-old')) return say('Escreve a tua palavra-passe atual.');
      if (o.nova && val('#pw-new').length < Nuvem.minPassword) return say('A palavra-passe nova precisa de pelo menos ' + Nuvem.minPassword + ' caracteres.');
      say(''); b.disabled = true;
      try { await o.run(val('#pw-old'), val('#pw-new')); sh.close(); } catch (e) { say(Nuvem.explain(e)); b.disabled = false; }
    } });
  }
  async function signOut() {
    const n = St.pendingCount();
    if (await ask({ title: 'Sair deste dispositivo?', html: n ? `Tens <b>${esc(plural(n, 'alteração por enviar', 'alterações por enviar'))}</b>. Se saíres agora, perdem-se. Liga-te à internet e espera por «Guardado».` : 'Os teus dados continuam guardados na tua conta. A cópia neste dispositivo é apagada.', ok: n ? 'Sair e perder' : 'Sair', danger: !!n })) await Nuvem.sair();
  }

  // ---------------------------------------------------------------- automação (subscrições e recorrentes)
  let autoDay = null, seenDay = T();
  /** Mudou o dia com a app aberta: se estavas no mês (ou ano) corrente, passa para o novo. */
  function rollDay() {
    const t = T();
    if (t === seenDay) return;
    if (ui.month === C.monthKey(seenDay)) ui.month = C.monthKey(t);
    if (ui.year === seenDay.slice(0, 4)) ui.year = t.slice(0, 4);
    seenDay = t;
    queueRender();
  }
  const byHand = new Set(); // lançados por guardar uma subscrição ou recorrente: se anulares e guardares outra vez, voltam a ser lançados
  /** Lança o que já venceu. Devolve como desfazer o que lançou da subscrição ou recorrente `id`, para o «Anular» de quem a guardou. */
  function automate(force, id) {
    if (!S() || !St.definitive) return [];
    const today = T();
    if (!force && autoDay === today) return [];
    autoDay = today;
    const ch = C.generateDue(S(), today, now(), id ? new Set([...St.deletedIds].filter(x => !byHand.has(x))) : St.deletedIds);
    if (!ch.length) return [];
    const inv = St.commit(ch);
    const subs = ch.filter(c => c.coll === 'movements' && c.value && c.value.status === 'ok').length;
    const recs = ch.filter(c => c.coll === 'movements' && c.value && c.value.status === 'pendente').length;
    if (subs) toast(subs === 1 ? 'Lancei 1 movimento que estava marcado.' : `Lancei ${subs} movimentos que estavam marcados.`);
    if (recs) toast(recs === 1 ? 'Tens 1 movimento por confirmar.' : `Tens ${recs} movimentos por confirmar.`);
    const own = inv.filter(c => c.id === id || (c.coll === 'movements' && /^[sr]_/.test(c.id) && c.id.slice(2).startsWith(id + '_')));
    for (const c of own) if (c.coll === 'movements') byHand.add(c.id);
    return own;
  }

  // ---------------------------------------------------------------- comandos (computador)
  /** Escrever para ir a uma secção, abrir uma conta, achar um movimento ou registar um. */
  function openCommands() {
    const sh = sheet('Procurar', 'cmd');
    const s = S(), cmd = (t, i, act, data, key, sub) => ({ t, ico: ic(i), act, data: data || {}, key, sub });
    const all = [
      cmd('Nova despesa', 'plus', 'new', { type: 'despesa' }, 'N'), cmd('Nova receita', 'plus', 'new', { type: 'receita' }), cmd('Nova transferência', 'swap', 'new', { type: 'transferencia' }, 'T'),
      ...Object.keys(VIEWS).filter(v => v !== 'mais').map(v => cmd(VIEWS[v].t, VIEWS[v].i, 'go', { v })),
      cmd('Importar extrato', 'book', 'import-pdf'), cmd('Colar movimentos', 'edit', 'paste'), cmd('Fazer cópia de segurança', 'down', 'export'), cmd(hidden ? 'Mostrar valores' : 'Esconder valores', hidden ? 'eye' : 'eyeoff', 'hide-toggle'),
      ...liveAccounts().map(a => cmd(a.name, 'wallet', 'open-acc', { id: a.id }, '', 'Conta')), ...s.friends.map(f => cmd(f.name, 'users', 'open-friend', { id: f.id }, '', 'Amigo')),
    ];
    let list = [], at = 0;
    sh.body(`<input id="cmd-q" class="in" enterkeyhint="go" data-inp="cmd-q" placeholder="Secção, conta, movimento ou valor" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="cmd-l" aria-label="Procurar"><div id="cmd-l" class="cmd-l" role="listbox" aria-label="Resultados"></div>`);
    const inp = sh.el.querySelector('#cmd-q'), box = sh.el.querySelector('#cmd-l');
    const mark = () => { [...box.children].forEach((b, i) => b.setAttribute('aria-selected', i === at)); if (list.length) { inp.setAttribute('aria-activedescendant', 'cmd-' + at); box.children[at].scrollIntoView({ block: 'nearest' }); } else inp.removeAttribute('aria-activedescendant'); };
    const paint = () => {
      const q = C.placeKey(inp.value), hit = movMatcher(inp.value);
      list = q ? all.filter(x => C.placeKey(x.t).includes(q)).concat(S().movements.filter(hit).sort(byDateDesc).slice(0, 6).map(m => { const i = movInfo(m); return { t: i.title, ico: ic('list'), act: 'edit-mov', data: { id: m.id }, sub: dayName(m.date), v: i.amount }; })) : all.slice(0, 14);
      at = 0;
      box.innerHTML = list.map((x, i) => `<button class="cmd-i" id="cmd-${i}" role="option" tabindex="-1" data-act="cmd-run" data-i="${i}">${x.ico}<span class="t">${esc(x.t)}</span>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}${x.v ? `<span class="num">${esc(x.v)}</span>` : ''}${x.key ? `<kbd>${x.key}</kbd>` : ''}</button>`).join('') || '<p class="muted">Nada corresponde. Procura outro nome ou valor.</p>';
      mark();
    };
    const run = x => { if (!x) return; sh.close(true); ACT[x.act]({ dataset: x.data }); };
    sh.on({ 'cmd-run': el => run(list[+el.dataset.i]) });
    sh.onInp({ 'cmd-q': () => { sh.dirty = false; paint(); } });
    inp.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && list.length) { e.preventDefault(); at = (at + step + list.length) % list.length; mark(); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); run(list[at]); }
    });
    paint();
    inp.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- ações globais
  function clearFilters() { Object.assign(ui, { q: '', ftype: 'todos', facc: '', fcat: '', ftag: '', fmonth: '', shown: 0 }); }
  function setMain(id) {
    const s = S(), a = acc(id);
    if (!a) return;
    const inv = St.commit([{ coll: 'settings', value: Object.assign({}, s.settings, { fallbackAccount: id, updatedAt: now() }) }]);
    toast('O caderno passa a abrir em ' + a.name + '.', { undo: inv });
  }
  const ACT = {
    go: el => { closeAll(); if (el.dataset.v === 'movimentos') clearFilters(); go(el.dataset.v); },
    new: el => { closeAll(); const t = el.dataset.type; const preset = {}; if (el.dataset.acc) { preset.accountId = el.dataset.acc; preset.autoAcc = false; } openMov({ type: t || 'despesa', preset }); },
    'edit-mov': el => openMov({ id: el.dataset.id }),
    'skip-pend': el => skipPending(el.dataset.id),
    'ok-pend': el => confirmPending(el.dataset.id),
    plan: el => { ui.part = el.dataset.v; if (ui.view === 'planear') render(false); else go('planear'); },
    fix: el => { ui.fix = el.dataset.v; renderMain(false); },
    'cal-day': el => { ui.calDay = +el.dataset.v; renderMain(false); const b = $(`.cal [data-v="${el.dataset.v}"]`); if (b) b.focus({ preventScroll: true }); },
    'g-acc': el => { ui.gAcc = ui.gAcc === el.dataset.id ? '' : el.dataset.id; renderMain(false); },
    'show-more': () => { ui.shown += PAGE; renderMain(false); },
    'clear-f': () => { clearFilters(); renderMain(false); },
    'set-main': el => setMain(el.dataset.id),
    'new-version': () => {
      // Sem cópia local, recarregar perdia o que ainda não chegou à nuvem.
      if (!St.status.cacheOk && St.status.pending) toast('Ainda há alterações por enviar. Tenta outra vez quando o estado disser «Guardado».', { kind: 'warn' });
      else location.reload();
    },
    mprev: () => { ui.calDay = 0; ui.month = C.addMonths(ui.month, -1); render(false); },
    mnext: () => { ui.calDay = 0; ui.month = C.addMonths(ui.month, 1); render(false); },
    mtoday: () => { ui.calDay = 0; ui.month = C.monthKey(T()); render(false); },
    yprev: () => { ui.year = String(+ui.year - 1); render(false); },
    ynext: () => { ui.year = String(+ui.year + 1); render(false); },
    ytoday: () => { ui.year = T().slice(0, 4); render(false); },
    period: el => {
      const v = el.dataset.v;
      if (v === ui.period) return;
      if (v === 'ano') ui.year = ui.month.slice(0, 4);
      else ui.month = ui.year === T().slice(0, 4) ? C.monthKey(T()) : ui.year + '-12';
      ui.period = v;
      render(false);
    },
    'open-tag': el => openTag(el.dataset.id),
    'new-tag': () => newTag(),
    'inv-update': () => openInvestUpdate(),
    'hide-toggle': () => {
      hidden = !hidden;
      try { localStorage.setItem(HIDE_KEY, hidden ? '1' : '0'); } catch (e) { /* sem armazenamento: vale só até fechares a app */ }
      $$('#toasts .toast:not(.warn)').forEach(t => t.remove());
      render(false);
      toast(hidden ? 'Valores escondidos. Toca no olho para os voltares a ver.' : 'Valores à vista.');
    },
    'new-pos': el => openPosForm(null, el.dataset.acc),
    'open-pos': el => openPosition(el.dataset.id),
    'inv-by': el => { ui.invBy = el.dataset.v; render(false); },
    'inv-setcap': el => {
      const a = acc(el.dataset.id), v = +el.dataset.v;
      if (!a || !(v > 0)) return;
      const inv = guard(() => St.commit([{ coll: 'accounts', id: a.id, value: Object.assign({}, a, { costBasis: v, updatedAt: now() }) }]));
      if (inv) toast('Capital investido da ' + a.name + ': ' + money(v) + '.', { undo: inv });
    },
    'sync-info': () => syncSheet(),
    cmd: () => openCommands(),
    rk: el => { const k = el.dataset.id; ui.open[k] = !ui.open[k]; renderMain(false); },
    'open-acc': el => { closeAll(); go('contas', el.dataset.id); },
    up: el => { if (history.state && history.state.from === el.dataset.v) history.back(); else go(el.dataset.v); },
    'pay-card': el => payCard(el.dataset.id),
    'edit-acc': el => openAccount(el.dataset.id),
    'new-acc': () => openAccount(null),
    'open-friend': el => openFriend(el.dataset.id),
    'new-friend': () => newFriend(),
    'edit-budget': el => openBudget(el.dataset.id),
    'new-budget': () => openBudget(null),
    'edit-fix': el => openFixed(el.dataset.coll, el.dataset.id),
    'new-fix': () => openFixed('subscriptions', null),
    'cat-tab': el => { ui.catTab = el.dataset.v; renderMain(false); },
    'new-cat': () => openCategory(null, ui.catTab),
    'edit-cat': el => openCategory(el.dataset.id),
    'cat-up': el => moveCategory(el.dataset.id, -1),
    'cat-down': el => moveCategory(el.dataset.id, 1),
    'new-rule': () => openRule(null),
    'edit-rule': el => openRule(el.dataset.id),
    'del-rule': async el => {
      const r = S().rules.find(x => x.id === el.dataset.id);
      if (!r || !(await ask({ title: 'Apagar esta regra?', html: `«${esc(r.pattern)}» deixa de sugerir ${esc(catLabel(r.categoryId, r.subId))}.`, ok: 'Apagar', danger: true }))) return;
      const inv = St.commit([{ coll: 'rules', id: r.id, value: null }]);
      toast('Regra apagada.', { undo: inv });
    },
    theme: el => { const s = S(); St.commit([{ coll: 'settings', value: Object.assign({}, s.settings, { theme: el.dataset.v, updatedAt: now() }) }]); },
    export: () => doExport(),
    import: () => importFlow(),
    'import-pdf': () => { closeAll(); statementFlow(); },
    paste: () => { closeAll(); pasteFlow(); },
    sair: () => signOut(),
    'mudar-pw': () => passwordSheet({ title: 'Mudar palavra-passe', html: '<p class="muted small">Os outros dispositivos onde entraste vão pedir a palavra-passe nova.</p>', nova: true, ok: 'Mudar', run: async (a, b) => { await Nuvem.mudarPalavraPasse(a, b); toast('Palavra-passe mudada.'); } }),
    'novo-codigo': () => passwordSheet({ title: 'Novo código de recuperação', html: '<p>O código anterior deixa de servir assim que confirmares o novo.</p>', ok: 'Continuar', run: async p => { const box = document.createElement('div'); box.className = 'code-over'; await Nuvem.novoCodigo(p, box, () => { box.remove(); toast('Código novo guardado.'); }); document.body.append(box); } }),
    'apagar-conta': () => passwordSheet({ title: 'Apagar conta?', html: '<p><b>Apaga a conta e todos os teus dados, sem volta atrás.</b> Se quiseres guardar alguma coisa, exporta primeiro uma cópia.</p>', ok: 'Apagar tudo', danger: true, run: p => Nuvem.apagarConta(p) }),
  };
  const INP = {
    what: el => { ui.what = el.value; $('#ese-r').innerHTML = whatIf(); },
    q: el => { ui.q = el.value; ui.shown = 0; const box = $('#mlist'); if (box) box.innerHTML = movListHTML(); },
  };
  const CHG = {
    ...Object.fromEntries(['ftype', 'facc', 'fcat', 'ftag', 'fmonth'].map(k => [k, el => { ui[k] = el.value; ui.shown = 0; renderMain(false); }])),
    mainacc: el => setMain(el.value),
    defacc: el => { const s = S(); St.commit([{ coll: 'settings', value: Object.assign({}, s.settings, { defaultAccount: el.value, updatedAt: now() }) }]); toast('Conta pré-escolhida guardada.'); },
    warnpct: el => { const s = S(); St.commit([{ coll: 'settings', value: Object.assign({}, s.settings, { budgetWarnPct: +el.value, updatedAt: now() }) }]); },
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const act = el.dataset.act;
    const sh = el.closest('.sheet');
    const h = (sh && sh._h && sh._h[act]) || ACT[act];
    if (!h) return;
    e.preventDefault();
    if (!S() && act !== 'close') return;
    try { const r = h(el, e); if (r && r.catch) r.catch(err => { console.error(err); toast(err.message || 'Algo correu mal.', { kind: 'warn' }); }); } catch (err) { console.error(err); toast(err.message || 'Algo correu mal.', { kind: 'warn' }); }
  });
  document.addEventListener('input', e => {
    const el = e.target.closest('[data-inp]');
    if (!el) return;
    const sh = el.closest('.sheet');
    const h = (sh && sh._i && sh._i[el.dataset.inp]) || INP[el.dataset.inp];
    if (h) h(el, e);
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-chg]');
    if (!el) return;
    const sh = el.closest('.sheet');
    const h = (sh && sh._c && sh._c[el.dataset.chg]) || CHG[el.dataset.chg];
    if (h) h(el, e);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && stack.length) { e.preventDefault(); stack[stack.length - 1].dismiss(); return; }
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && !stack.length && S()) { e.preventDefault(); openCommands(); return; }
    const typing = e.target.closest('input, textarea, select, [contenteditable]');
    if (!typing && !stack.length && !e.metaKey && !e.ctrlKey && !e.altKey && S()) {
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openMov({}); }
      else if (e.key === 't' || e.key === 'T') { e.preventDefault(); openMov({ type: 'transferencia' }); }
    }
  });

  // ---------------------------------------------------------------- arranque
  arrive();
  St.on('change', () => {
    queueRender();
    if (St.definitive && autoDay !== T()) setTimeout(() => automate(false), 0);
  });
  St.on('status', () => {
    const pill = $('#top .sync');
    if (pill) pill.outerHTML = syncPill();
  });
  St.on('ready', () => { automate(false); queueRender(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { rollDay(); automate(false); } });
  setInterval(() => { rollDay(); automate(false); }, 60000);
  if (navigator.serviceWorker) {
    let hadVersion = !!navigator.serviceWorker.controller;   // na primeira visita não há versão antiga para trocar
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadVersion) { ui.newVersion = true; queueRender(); }
      hadVersion = true;
    });
  }
  render(true);
  Nuvem.entrar().then(y => (y ? St.init() : null)).then(prepareDownloads).catch(e => { console.error(e); toast('Não consegui arrancar a gravação: ' + (e.message || e), { kind: 'warn' }); });
  window.CadernoUI = { ui, render, openMov };
}

