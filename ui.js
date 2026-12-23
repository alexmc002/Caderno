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
  const ic = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  // ---------------------------------------------------------------- consultas
  const acc = id => S().accounts.find(a => a.id === id);
  const cat = id => S().categories.find(c => c.id === id);
  const subOf = (c, sid) => (c && sid ? c.subs.find(s => s.id === sid) : null);
  const fr = id => S().friends.find(f => f.id === id);
  const tagOf = id => S().tags.find(t => t.id === id);
  const accName = id => { const a = acc(id); return a ? a.name : 'Conta apagada'; };
  const frName = id => { const f = fr(id); return f ? f.name : 'Amigo apagado'; };
  const catLabel = (cid, sid) => { const c = cat(cid); if (!c) return 'Sem categoria'; const s = subOf(c, sid); return c.name + (s ? ' › ' + s.name : ''); };
  const catEmoji = cid => { const c = cat(cid); return (c && c.emoji) || '•'; };
  const liveAccounts = keepId => S().accounts.filter(a => !a.archived || a.id === keepId);
  const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0));

  // ---------------------------------------------------------------- vistas
  const VIEWS = {
    inicio: { t: 'Início', i: 'home' }, movimentos: { t: 'Movimentos', i: 'list' }, resumo: { t: 'Resumo', i: 'chart' },
    contas: { t: 'Contas', i: 'wallet' }, investimentos: { t: 'Investimentos', i: 'trend' }, amigos: { t: 'Quem me deve', i: 'users' }, orcamentos: { t: 'Orçamentos', i: 'target' },
    subscricoes: { t: 'Subscrições', i: 'cal' }, recorrentes: { t: 'Recorrentes', i: 'repeat' }, etiquetas: { t: 'Etiquetas', i: 'hash' }, categorias: { t: 'Categorias', i: 'tag' },
    definicoes: { t: 'Definições', i: 'gear' },
  };
  const MONTH_VIEWS = ['inicio', 'movimentos', 'resumo', 'orcamentos'];
  const ui = { invBy: 'tipo', view: 'inicio', month: C.monthKey(C.todayISO()), year: C.todayISO().slice(0, 4), period: 'mes', accId: null, q: '', ftype: 'todos', facc: '', fcat: '', ftag: '', open: {}, catTab: 'despesa' };

  function readHash() { const h = (location.hash || '').replace('#', ''); return VIEWS[h] ? h : 'inicio'; }
  function go(v) {
    if (!VIEWS[v]) v = 'inicio';
    if (v !== 'contas') ui.accId = null;
    if (readHash() !== v) { location.hash = v; return; }
    ui.view = v;
    render(true);
  }
  window.addEventListener('hashchange', () => {
    const v = readHash();
    if (v !== 'contas') ui.accId = null;
    ui.view = v;
    closeAll();
    render(true);
  });

  // ---------------------------------------------------------------- desenho geral
  let observers = [];
  let renderQueued = false;
  function queueRender() { if (renderQueued) return; renderQueued = true; requestAnimationFrame(() => { renderQueued = false; render(false); }); }

  function applyTheme() {
    const th = S() ? S().settings.theme : 'auto';
    if (th === 'claro' || th === 'escuro') document.documentElement.dataset.mode = th;
    else delete document.documentElement.dataset.mode;
  }
  function render(nav) {
    if (!S()) {
      $('#main').innerHTML = `<div class="boot"><div class="boot-mark">${ic('book')}</div><p>A abrir o caderno…</p></div>`;
      return;
    }
    applyTheme();
    $('#side').innerHTML = sideHTML();
    const top = $('#top');
    top.className = 'top' + (ui.view === 'inicio' ? ' home-top' : '');
    top.innerHTML = topHTML();
    $('#bottom').innerHTML = bottomHTML();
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
    const v = VIEWS[ui.view];
    const title = ui.view === 'inicio' ? `<span class="brand-sm">${ic('book')}<span>Caderno</span></span><h1 class="dt">Início</h1>` : `<h1>${esc(ui.view === 'contas' && ui.accId && acc(ui.accId) ? acc(ui.accId).name : v.t)}</h1>`;
    const yearMode = ui.view === 'resumo' && ui.period === 'ano';
    const sw = yearMode ? yearSwitch() : MONTH_VIEWS.includes(ui.view) || (ui.view === 'contas' && ui.accId) ? monthSwitch() : '<span class="tb-gap"></span>';
    const eye = `<button class="icon-btn eye" data-act="hide-toggle" aria-pressed="${hidden}" aria-label="${hidden ? 'Mostrar valores' : 'Esconder valores'}" title="${hidden ? 'Mostrar valores' : 'Esconder valores'}">${ic(hidden ? 'eyeoff' : 'eye')}</button>`;
    return `<div class="tb-title">${title}</div>${sw}${eye}${syncPill()}<button class="btn pri sm desk" data-act="new">${ic('plus')}Novo</button>`;
  }
  function bottomHTML() {
    const b = (v, label) => `<button data-act="go" data-v="${v}" ${ui.view === v ? 'aria-current="page"' : ''}>${ic(VIEWS[v].i)}<span>${label}</span></button>`;
    const more = !['inicio', 'movimentos', 'resumo'].includes(ui.view);
    return b('inicio', 'Início') + b('movimentos', 'Movimentos') +
      `<button class="fab" data-act="new" aria-label="Registar movimento">${ic('plus')}</button>` +
      b('resumo', 'Resumo') + `<button data-act="more" ${more ? 'aria-current="page"' : ''}>${ic('more')}<span>Mais</span></button>`;
  }
  function sideHTML() {
    const item = v => `<button class="nav" data-act="go" data-v="${v}" ${ui.view === v ? 'aria-current="page"' : ''}>${ic(VIEWS[v].i)}<span>${VIEWS[v].t}</span></button>`;
    const age = backupAgeDays();
    return `<div class="brand"><span class="mark">${ic('book')}</span>Caderno<small>de despesas</small></div>
      <button class="btn pri wide" data-act="new">${ic('plus')}Registar movimento</button>
      <button class="btn wide" data-act="new" data-type="transferencia">${ic('swap')}Transferir entre contas</button>
      <nav aria-label="Secções">${['inicio', 'movimentos', 'resumo'].map(item).join('')}<hr>${['contas', 'investimentos', 'amigos', 'orcamentos', 'subscricoes', 'recorrentes'].map(item).join('')}<hr>${['etiquetas', 'categorias', 'definicoes'].map(item).join('')}</nav>
      <p class="side-foot">${age == null ? 'Ainda sem cópia de segurança.' : 'Última cópia: ' + (age < 1 ? 'hoje' : plural(Math.floor(age), 'dia', 'dias') + ' atrás')}<br><kbd>N</kbd> regista um movimento, <kbd>T</kbd> transfere</p>`;
  }

  // ---------------------------------------------------------------- linhas de movimento
  function movInfo(m, ctxAcc) {
    const c = cat(m.categoryId);
    const sub = subOf(c, m.subId);
    let icon = c ? (c.emoji || '•') : '•', title, parts = [], sign = 0, cls = '', amt = m.amount, where = '', svg = '';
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
        sign = 1; cls = 'pos';
        break;
      case 'reembolso':
        title = m.place || (c ? c.name : 'Reembolso');
        parts.push('reembolso, ' + kindName);
        where = accName(m.accountId);
        sign = 1; cls = 'pos';
        break;
      case 'transferencia': {
        icon = ''; svg = ic('swap');
        title = accName(m.accountId) + ' → ' + accName(m.toAccountId);
        const f = acc(m.accountId), t = acc(m.toAccountId);
        parts.push(f && t && f.group === 'dia' && t.group === 'invest' ? 'investido' : f && t && f.group === 'invest' && t.group === 'dia' ? 'retirado do investimento' : 'transferência');
        sign = ctxAcc ? (ctxAcc === m.toAccountId ? 1 : -1) : 0;
        cls = 'mute';
        break;
      }
      case 'divida':
        icon = ''; svg = ic('users');
        title = C.DEBT_LABEL[m.debtType] + ': ' + frName(m.friendId);
        if (C.OLD_DEBTS.includes(m.debtType)) { parts.push('dívida de antes da app, não mexe em contas'); sign = 0; }
        else { where = accName(m.accountId); sign = m.debtType === 'emprestei' || m.debtType === 'devolvi' ? -1 : 1; }
        cls = 'mute';
        break;
      case 'acerto':
        icon = ''; svg = ic('scale');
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
    return { icon, svg, title, sub: parts.filter(Boolean).join(', '), amount, cls, where };
  }
  function movRow(m, ctxAcc) {
    const i = movInfo(m, ctxAcc);
    return `<button class="row${m.status === 'pendente' ? ' pend' : ''}" data-act="edit-mov" data-id="${esc(m.id)}">
      <span class="ico">${i.svg || esc(i.icon)}</span>
      <span class="mt"><span class="t">${esc(i.title)}</span>${i.sub ? `<span class="s">${esc(i.sub)}</span>` : ''}</span>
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
    return `<div class="dlist">${dayGroups(list).map(g => {
      const mk = g.date.slice(0, 7);
      const sum = g.items.length > 1 && g.spent ? `<p class="dsum"><span>total do dia</span><b>${esc(money(g.spent))}</b></p>` : '';
      return `<div class="dg"><div class="dm" aria-hidden="true"><b>${+g.date.slice(8)}</b><span>${esc(C.weekday(g.date).slice(0, 3))}</span>${mk !== ui.month ? `<em>${esc(C.monthShort(mk) + (mk.slice(0, 4) !== ui.month.slice(0, 4) ? ' ' + mk.slice(2, 4) : ''))}</em>` : ''}</div>
        <div class="dr"><span class="sr">${esc(C.formatDayHeader(g.date))}</span>${g.items.map(m => movRow(m, ctxAcc)).join('')}${sum}</div></div>`;
    }).join('')}</div>`;
  }
  const empty = (text, btn) => `<div class="empty"><p>${text}</p>${btn || ''}</div>`;

  // ---------------------------------------------------------------- Início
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
    return `<section class="sec"><h2>Por confirmar <small>${p.length}</small></h2><div class="rows">${p.map(m => {
      const i = movInfo(m);
      return `<div class="row pend static"><span class="ico">${i.svg || esc(i.icon)}</span><span class="mt"><span class="t">${esc(i.title)}</span><span class="s">${esc(C.formatDate(m.date) + ', ' + accName(m.accountId) + (m.fxCurrency ? ', ' + C.formatFx(m.fxAmount, m.fxCurrency) : ''))}</span></span>
        <span class="row-acts"><button class="btn sm ghost" data-act="skip-pend" data-id="${esc(m.id)}">Ignorar</button><button class="btn sm pri" data-act="edit-mov" data-id="${esc(m.id)}">${m.amount == null ? 'Preencher' : 'Confirmar'}</button></span></div>`;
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
    return `<div class="note">${ic('repeat', 'ni')}<p><b>${esc(r.map(x => x.name).join(' e '))}</b> ainda ${r.length === 1 ? 'não tem' : 'não têm'} dia definido. Indica o dia (e o valor, se for fixo) para aparecerem por confirmar todos os meses.</p><button class="btn sm" data-act="go" data-v="recorrentes">Configurar</button></div>`;
  }
  function budgetNotice() {
    const st = C.budgetStatus(S(), ui.month).filter(b => b.level === 'aviso' || b.level === 'limite');
    if (!st.length) return '';
    return st.map(b => { const o = b.budget.period === 'anual' ? 'orçamento anual de ' + b.year : 'orçamento'; return `<div class="note ${b.level === 'limite' ? 'crit' : 'warn'}">${ic('alert', 'ni')}<p><b>${esc(catLabel(b.budget.categoryId, b.budget.subId))}</b>: ${b.level === 'limite' ? (b.remaining < 0 ? 'excedeste o ' + o + ' em ' + esc(money(-b.remaining)) : 'chegaste ao limite do ' + o) : 'já vais em ' + C.formatPct(b.pct) + ' do ' + o} (${esc(money(b.spent))} de ${esc(money(b.limit))}).</p></div>`; }).join('');
  }
  function accountsBlock() {
    const s = S();
    const bal = C.balanceSummary(s, T());
    const grp = (g, title) => {
      const list = s.accounts.filter(a => a.group === g && !a.archived);
      if (!list.length) return '';
      const total = list.reduce((n, a) => n + bal.byAccount[a.id], 0);
      return `<div class="day"><span>${title}</span><span class="num">${esc(money(total))}</span></div><div class="rows">${list.map(a => `<button class="row" data-act="open-acc" data-id="${esc(a.id)}"><span class="ico">${esc(a.emoji || '•')}</span><span class="mt"><span class="t">${esc(a.name)}</span></span><span class="amt num ${bal.byAccount[a.id] < 0 ? 'neg' : ''}">${esc(money(bal.byAccount[a.id]))}</span></button>`).join('')}</div>`;
    };
    return `<section class="sec"><h2><span>Contas <small class="num">${esc(money(bal.total))}</small></span><button class="link" data-act="new" data-type="transferencia">${ic('swap')}Transferir</button></h2>${grp('dia', 'Dia a dia')}${grp('invest', 'Investimento')}</section>`;
  }
  function friendsBlock() {
    const s = S();
    if (!s.friends.length) return '';
    const b = C.friendBalances(s);
    const list = s.friends.filter(f => b[f.id] !== 0).sort((x, y) => Math.abs(b[y.id]) - Math.abs(b[x.id]));
    const owed = s.friends.reduce((n, f) => n + Math.max(0, b[f.id]), 0);
    return `<section class="sec"><h2>Quem me deve <small class="num">${esc(money(owed))}</small></h2>${list.length ? `<div class="rows">${list.slice(0, 5).map(f => friendRow(f, b[f.id])).join('')}</div>` : '<p class="muted">Contas certas com toda a gente.</p>'}</section>`;
  }
  function friendRow(f, bal) {
    const txt = bal > 0 ? 'deve-te' : bal < 0 ? 'deves-lhe' : 'contas certas';
    return `<button class="row" data-act="open-friend" data-id="${esc(f.id)}"><span class="ico">${esc(f.name.slice(0, 1).toUpperCase())}</span><span class="mt"><span class="t">${esc(f.name)}</span><span class="s">${txt}</span></span><span class="amt num ${bal < 0 ? 'neg' : bal > 0 ? 'pos' : 'mute'}">${bal ? esc(money(Math.abs(bal))) : ''}</span></button>`;
  }
  function budgetsMini() {
    const st = C.budgetStatus(S(), ui.month).filter(b => b.limit != null);
    if (!st.length) return `<section class="sec"><h2>Orçamentos</h2><div class="note">${ic('target', 'ni')}<p>Define limites para Restauração, Vida social, Compras e Desporto e eu aviso-te aos 80% e aos 100%.</p><button class="btn sm" data-act="go" data-v="orcamentos">Definir</button></div></section>`;
    return `<section class="sec"><h2>Orçamentos <button class="link" data-act="go" data-v="orcamentos">Ver todos</button></h2>${st.map(budgetRow).join('')}</section>`;
  }
  function budgetRow(b) {
    const c = cat(b.budget.categoryId);
    const pctW = b.limit ? Math.min(100, (b.spent / b.limit) * 100) : 0;
    const fill = b.level === 'limite' ? 'var(--st-crit)' : b.level === 'aviso' ? 'var(--st-warn)' : 'var(--st-ok)';
    const yr = b.budget.period === 'anual';
    const rest = yr ? ' até ao fim de ' + b.year : '';
    const label = b.limit == null ? 'Sem limite' : b.level === 'limite' ? (b.remaining < 0 ? 'Excedido em ' + money(-b.remaining) : 'Limite atingido') : b.level === 'aviso' ? 'Atenção, faltam ' + money(b.remaining) + rest : 'Faltam ' + money(b.remaining) + rest;
    const flag = '';
    return `<button class="meter-row" data-act="edit-budget" data-id="${esc(b.budget.id)}">
      <span class="mr-h"><span>${esc((c && c.emoji) || '•')} ${esc(catLabel(b.budget.categoryId, b.budget.subId))}${yr ? ' <em class="tag">anual</em>' : ''}</span><span class="num">${esc(money(b.spent))}${b.limit != null ? ' <small>de ' + esc(money(b.limit)) + (yr ? ' por ano' : '') + '</small>' : ''}</span></span>
      ${b.limit == null ? '' : `<span class="meter" style="--fill:${fill}"><i style="width:${pctW.toFixed(1)}%"></i></span>`}
      <span class="mr-s ${b.level}">${flag}${esc(label)}${b.limit != null ? ' (' + C.formatPct(b.pct) + ' usado)' : ''}</span></button>`;
  }
  // ---------------------------------------------------------------- organizador do mês: cada dia enche conforme o gasto
  function calHTML(k, t, prev, range) {
    const today = T();
    const curKey = C.monthKey(today);
    const isCur = k === curKey;
    const n = +C.monthEnd(k).slice(8);
    const per = new Array(n + 1).fill(0);
    for (const m of S().movements) {
      if (m.status !== 'ok' || m.date.slice(0, 7) !== k) continue;
      const d = +m.date.slice(8);
      if (m.type === 'despesa') per[d] += C.myShare(m); else if (m.type === 'reembolso') per[d] -= m.amount || 0;
    }
    const lastDay = k < curKey ? n : isCur ? +today.slice(8) : 0;
    const max = Math.max(1, ...per);
    const cell = v => (hidden ? '•••' : String(Math.round(v / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
    const lead = (new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, 1)).getUTCDay() + 6) % 7;
    const rows = [];
    let row = new Array(lead).fill(null);
    for (let d = 1; d <= n; d++) { row.push(d); if (row.length === 7) { rows.push(row); row = []; } }
    if (row.length) { while (row.length < 7) row.push(null); rows.push(row); }
    const cells = rows.map(r => {
      const past = r.filter(d => d && d <= lastDay);
      const tot = past.reduce((a, d) => a + per[d], 0);
      return `<div class="cal-r">${r.map(d => {
        if (!d) return '<span class="cal-d off"></span>';
        if (d > lastDay) return `<span class="cal-d lf"><i>${d}</i></span>`;
        const v = per[d];
        return `<span class="cal-d${v > 0 ? ' has' : ''}${isCur && d === lastDay ? ' today' : ''}" style="--v:${v > 0 && !hidden ? Math.max(0.06, v / max).toFixed(3) : 0}" title="${esc(d + ' de ' + C.monthName(k) + ': ' + money(v))}"><i>${d}</i>${v ? `<em>${esc(cell(v))}<u> €</u></em>` : ''}</span>`;
      }).join('')}<b class="cal-w">${past.length ? esc(axisMoney(tot)) : ''}</b></div>`;
    }).join('');
    const prevName = C.monthName(range.prevKey);
    const diff = t.spent - prev.spent;
    const until = range.partial ? ', até dia ' + range.day : '';
    let line;
    if (k > curKey) line = 'Este mês ainda não começou.';
    else if (!t.spent && !prev.spent) line = isCur ? 'Ainda sem gastos este mês.' : 'Sem gastos neste mês.';
    else if (!prev.spent) line = `Sem gastos em ${esc(prevName)} para comparar.`;
    else if (Math.abs(diff) < 50) line = `O mesmo que em ${esc(prevName)}${until}.`;
    else line = `<span class="${diff > 0 ? 'up' : 'down'}">${diff > 0 ? 'Mais' : 'Menos'} <b>${esc(money(Math.abs(diff)))}</b></span> do que em ${esc(prevName)}${until}.`;
    let top = 0; for (let d = 1; d <= lastDay; d++) if (per[d] > per[top]) top = d;
    const label = `Gastos por dia em ${C.monthName(k)}.` + (top ? ` O dia com mais gastos foi ${top}: ${money(per[top])}.` : '');
    return {
      line: `<p class="pg-d">${line}</p>${t.owedFromSplits ? `<p class="pg-n">Já sem contar ${esc(money(t.owedFromSplits))} das partes dos amigos.</p>` : ''}`,
      board: `<div class="cal" role="img" aria-label="${esc(label)}"><div class="cal-h" aria-hidden="true"><span>seg</span><span>ter</span><span>qua</span><span>qui</span><span>sex</span><span>sáb</span><span>dom</span><span>semana</span></div>${cells}</div>`,
    };
  }
  function vInicio() {
    const s = S();
    const k = ui.month;
    const t = C.monthTotals(s, k);
    const bal = C.balanceSummary(s, T());
    const isCur = k === C.monthKey(T());
    const recent = s.movements.filter(m => m.status === 'ok' && C.monthKey(m.date) === k).sort(byDateDesc).slice(0, 6);
    const range = C.comparisonRange(k, T());
    const prev = C.periodTotals(s, range.start, range.end);
    const cal = calHTML(k, t, prev, range);
    const total = money(t.spent);
    const todo = syncNotice() + backupNotice() + welcomeNotice() + recurringNotice();
    return `<div class="wrap"><div class="home">
      <div class="o-pg">
        <section class="pg" aria-label="Gasto do mês">
          <p class="pg-l">${isCur ? 'Gastaste este mês' : 'Gastaste em ' + esc(C.formatMonth(k))}</p>
          <p class="pg-v num${total.length > 10 ? ' long' : ''}">${esc(total)}</p>
          ${cal.line}
        </section>
        ${cal.board}
        <div class="figs">
          <div><span>Recebido</span><b>${esc(money(t.income))}</b></div>
          ${t.overspent ? `<div><span>Gastaste mais do que recebeste</span><b class="neg">${esc(money(t.overspent))}</b></div>` : `<div><span>Poupado${t.savingsRate != null ? ' (' + C.formatPct(t.savingsRate) + ')' : ''}</span><b>${esc(money(t.savedShown))}</b></div>`}
          <div><span>Saldo dia a dia</span><b>${esc(money(bal.dia))}</b></div>
        </div>
      </div>
      <div class="col">
        ${todo ? `<section class="sec todo o-todo"><h2>Para tratar</h2>${todo}</section>` : ''}
        <div class="o-pend">${pendingNotice()}</div>
        <section class="sec o-rec"><h2>Últimos movimentos ${recent.length ? '<button class="link" data-act="go" data-v="movimentos">Ver todos</button>' : ''}</h2>
          ${recent.length ? movList(recent) : empty(isCur ? 'Ainda não registaste nada este mês. Toca em <b>＋</b> para o primeiro movimento.' : 'Não há movimentos neste mês.', `<button class="btn pri" data-act="new">${ic('plus')}Registar movimento</button>`)}</section>
      </div>
      <div class="col">
        <div class="o-bud">${budgetsMini()}</div>
        <div class="o-acc">${accountsBlock()}</div>
        <div class="o-fr">${friendsBlock()}</div>
      </div></div></div>`;
  }
  function cmpLabel(range) { return C.monthName(range.prevKey) + (range.partial ? ' (até dia ' + range.day + ')' : ''); }
  function deltaWords(cur, prev, prevName) {
    if (!prev && !cur) return 'Nada gasto ainda';
    if (!prev) return 'Sem gastos em ' + prevName + ' para comparar';
    const d = (cur - prev) / Math.abs(prev);
    if (Math.abs(d) < 0.005) return 'Igual a ' + prevName;
    return C.formatPct(Math.abs(d)) + (d > 0 ? ' acima de ' : ' abaixo de ') + prevName;
  }

  // ---------------------------------------------------------------- Movimentos
  function filteredMovements() {
    const s = S();
    const q = C.placeKey(ui.q), byAmount = C.amountMatcher(ui.q);
    const start = C.monthStart(ui.month), end = C.monthEnd(ui.month);
    return s.movements.filter(m => {
      if (!q && (m.date < start || m.date > end)) return false;
      if (ui.ftype !== 'todos') {
        if (ui.ftype === 'outros') { if (!['reembolso', 'divida', 'acerto'].includes(m.type)) return false; } else if (m.type !== ui.ftype) return false;
      }
      if (ui.facc && m.accountId !== ui.facc && m.toAccountId !== ui.facc) return false;
      if (ui.fcat && m.categoryId !== ui.fcat) return false;
      if (ui.ftag && !m.tags.includes(ui.ftag)) return false;
      if (q) {
        const hay = C.placeKey([m.place, m.note, catLabel(m.categoryId, m.subId), accName(m.accountId), m.toAccountId ? accName(m.toAccountId) : '', m.friendId ? frName(m.friendId) : '', m.paidByFriendId ? frName(m.paidByFriendId) : '', ...m.splits.map(x => frName(x.friendId)), ...m.tags.map(t => (tagOf(t) || {}).name || ''), m.fxCurrency || ''].join(' '));
        if (!hay.includes(q) && !(byAmount && [m.amount, C.myShare(m), m.fxAmount].some(byAmount))) return false;
      }
      return true;
    }).sort(byDateDesc);
  }
  function movListHTML() {
    const list = filteredMovements();
    const q = ui.q.trim();
    let spent = 0, income = 0;
    for (const m of list) { if (m.status !== 'ok') continue; if (m.type === 'despesa') spent += C.myShare(m); else if (m.type === 'reembolso') spent -= m.amount; else if (m.type === 'receita') income += m.amount; }
    const head = `<p class="list-sum">${q ? 'Em todos os meses, ' : ''}${plural(list.length, 'movimento', 'movimentos')}, gasto <b class="num">${esc(money(spent))}</b>, recebido <b class="num">${esc(money(income))}</b></p>`;
    return head + (list.length ? movList(list) : empty(q ? 'Nada encontrado para “' + esc(q) + '”.' : 'Não há movimentos com estes filtros neste mês.'));
  }
  function vMovimentos() {
    const s = S();
    const types = [['todos', 'Todos'], ['despesa', 'Despesas'], ['receita', 'Receitas'], ['transferencia', 'Transferências'], ['outros', 'Outros']];
    const accOpts = liveAccounts(ui.facc).map(a => `<option value="${esc(a.id)}" ${ui.facc === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
    const catOpts = s.categories.map(c => `<option value="${esc(c.id)}" ${ui.fcat === c.id ? 'selected' : ''}>${esc((c.emoji ? c.emoji + ' ' : '') + c.name)}</option>`).join('');
    return `<div class="wrap"><div class="filters">
        <label class="search">${ic('search')}<input id="q" class="in" type="search" placeholder="Pesquisar sítio, valor, nota…" value="${esc(ui.q)}" data-inp="q" autocomplete="off" aria-label="Pesquisar"></label>
        <div class="chips scroll">${types.map(([v, l]) => `<button class="chip" data-act="ftype" data-v="${v}" aria-pressed="${ui.ftype === v}">${l}</button>`).join('')}</div>
        <div class="selects"><select class="in" data-chg="facc" aria-label="Conta"><option value="">Todas as contas</option>${accOpts}</select>
        <select class="in" data-chg="fcat" aria-label="Categoria"><option value="">Todas as categorias</option>${catOpts}</select>
        ${s.tags.length ? `<select class="in" data-chg="ftag" aria-label="Etiqueta"><option value="">Todas as etiquetas</option>${s.tags.map(t => `<option value="${esc(t.id)}" ${ui.ftag === t.id ? 'selected' : ''}>#${esc(t.name)}</option>`).join('')}</select>` : ''}</div>
      </div><div id="mlist">${movListHTML()}</div>
      <div class="actions"><button class="btn sm ghost" data-act="import-pdf">${ic('book')}Importar extrato (PDF)</button><button class="btn sm ghost" data-act="paste">${ic('edit')}Colar movimentos</button></div></div>`;
  }

  // ---------------------------------------------------------------- Resumo
  function deltaHTML(cur, prev, upIsGood, prevName) {
    if (!prev) return `<span class="delta">sem dados de ${esc(prevName)}</span>`;
    const d = (cur - prev) / Math.abs(prev);
    if (Math.abs(d) < 0.005) return `<span class="delta">igual a ${esc(prevName)}</span>`;
    const good = d > 0 === upIsGood;
    return `<span class="delta ${good ? 'good' : 'bad'}">${C.formatPct(Math.abs(d))} ${d > 0 ? 'acima' : 'abaixo'} de ${esc(prevName)}</span>`;
  }
  let lastSeries = null;
  function rankRows(rows, total, pn, keyPrefix) {
    const max = Math.max(1, ...rows.map(r => r.total));
    const pnShort = String(pn).replace(/ \(.*\)$/, '');
    return rows.filter(r => r.total !== 0).map(r => {
      const c = cat(r.catId);
      const k = keyPrefix + (r.catId || '_');
      const open = ui.open[k];
      const subs = open ? `<div class="subrank">${r.subs.filter(x => x.total).map(x => `<div class="rank sub"><span class="nm">${esc(x.subId ? (subOf(c, x.subId) || { name: 'Subcategoria apagada' }).name : 'Sem subcategoria')}</span><span class="v num">${esc(money(x.total))}</span><span class="bar"><i style="width:${Math.max(0, (x.total / max) * 100).toFixed(1)}%"></i></span></div>`).join('')}</div>` : '';
      return `<div class="rank-wrap"><button class="rank" data-act="rk" data-id="${esc(k)}" aria-expanded="${!!open}">
        <span class="nm">${esc((c && c.emoji) || '•')} ${esc(c ? c.name : 'Sem categoria')}</span><span class="v num">${esc(money(r.total))}</span>
        <span class="bar"><i style="width:${Math.max(0, (r.total / max) * 100).toFixed(1)}%"></i></span>
        <span class="meta">${total > 0 ? (r.total > 0 && r.total / total < .005 ? '&lt;1%' : C.formatPct(r.total / total)) + ' do gasto, ' : ''}${plural(r.count, 'movimento', 'movimentos')}, ${r.prev ? esc(pnShort) + ': ' + esc(money(r.prev)) : 'nada em ' + esc(pnShort)}</span></button>${subs}</div>`;
    }).join('');
  }
  function investBlock() {
    const inv = C.investmentSummary(S(), T());
    if (!inv.rows.length) return '';
    return `<div class="kv inv">
        <div><span>Capital investido</span><b class="num">${esc(money(inv.capital))}</b></div>
        <div><span>Valor atual</span><b class="num">${esc(money(inv.value))}</b></div>
        <div class="tot"><span>Ganho${inv.pct != null ? ' (' + C.formatPct(inv.pct, 1) + ')' : ''}</span><b class="num ${inv.gain > 0 ? 'pos' : inv.gain < 0 ? 'neg' : ''}">${esc(money(inv.gain, { sign: true }))}</b></div>
      </div>`;
  }
  function tagsSection(start, end) {
    const list = C.tagSummaries(S(), start, end).filter(t => t.count && (t.spent || t.income)).sort((a, b) => b.spent - a.spent);
    if (!list.length) return '';
    const max = Math.max(1, ...list.map(t => Math.abs(t.spent)));
    return `<section class="sec"><h2>Por etiqueta</h2>${list.map(t => `<button class="rank" data-act="open-tag" data-id="${esc(t.tag.id)}"><span class="nm">#${esc(t.tag.name)}</span><span class="v num">${esc(money(t.spent))}</span><span class="bar"><i style="width:${Math.max(0, (t.spent / max) * 100).toFixed(1)}%"></i></span><span class="meta">${plural(t.count, 'movimento', 'movimentos')}${t.income ? ', recebido ' + esc(money(t.income)) : ''}</span></button>`).join('')}</section>`;
  }
  function vResumo() {
    const s = S();
    const year = ui.period === 'ano';
    const br = year ? C.yearBreakdown(s, ui.year, T()) : C.categoryBreakdown(s, ui.month, T());
    const t = br.cur, p = br.prev;
    const pn = year ? br.range.prevKey + (br.range.partial ? ' (até ' + C.formatDateShort(br.range.end) + ')' : '') : cmpLabel(br.range);
    const start = year ? ui.year + '-01-01' : C.monthStart(ui.month);
    const end = year ? ui.year + '-12-31' : C.monthEnd(ui.month);
    const where = year ? 'em ' + ui.year : 'em ' + C.monthName(ui.month);
    const bal = C.balanceSummary(s, T());
    const fb = C.friendBalances(s);
    const owed = Object.values(fb).reduce((n, v) => n + Math.max(0, v), 0);
    const owe = Object.values(fb).reduce((n, v) => n + Math.max(0, -v), 0);
    const rows = rankRows(br.rows, t.spent, pn, year ? 'y:' : 'm:');
    const pmax = Math.max(1, ...t.places.slice(0, 10).map(x => x.total));
    const places = t.places.slice(0, 10).map((x, i) => `<div class="rank static"><span class="nm"><b class="pos-n">${i + 1}</b>${esc(x.place)}</span><span class="v num">${esc(money(x.total))}</span><span class="bar"><i style="width:${Math.max(0, (x.total / pmax) * 100).toFixed(1)}%"></i></span><span class="meta">${plural(x.count, 'vez', 'vezes')}</span></div>`).join('');
    const budgetKey = year ? (ui.year === T().slice(0, 4) ? C.monthKey(T()) : ui.year + '-12') : ui.month;
    const budgets = C.budgetStatus(s, budgetKey).filter(b => b.limit != null && (!year || b.budget.period === 'anual'));
    let series = year ? C.monthlySeries(s, ui.year + '-12', 12) : C.monthlySeries(s, ui.month, 12);
    if (!year) { let i0 = 0; while (i0 < series.length - 4 && !series[i0].spent && !series[i0].income) i0++; series = series.slice(i0); }
    lastSeries = series;
    const avg = year && br.months ? Math.round(t.spent / br.months) : null;
    return `<div class="wrap">
      <div class="chips seg period" role="group" aria-label="Período">${chip('period', 'mes', 'Mês', !year)}${chip('period', 'ano', 'Ano', year)}</div>
      <div class="stats lead">
        <div><span>Gasto</span><b class="num">${esc(money(t.spent))}</b>${deltaHTML(t.spent, p.spent, false, pn)}</div>
        <div><span>Recebido</span><b class="num">${esc(money(t.income))}</b>${deltaHTML(t.income, p.income, true, pn)}</div>
        <div><span>Poupado</span><b class="num">${esc(money(t.savedShown))}</b><span class="delta">${!t.income ? (year ? 'ainda sem receitas este ano' : 'ainda sem receitas este mês') : t.overspent ? 'gastaste mais ' + esc(money(t.overspent)) + ' do que recebeste' : C.formatPct(t.savingsRate) + ' do que recebeste'}</span></div>
        <div><span>Investido</span><b class="num">${esc(money(t.invested))}</b><span class="delta">transferências para investimento</span></div>
      </div>
      ${avg != null ? `<p class="avg">Média de gasto por mês: <b class="num">${esc(money(avg))}</b> <span class="muted">(${plural(br.months, 'mês', 'meses')} com dados)</span></p>` : ''}
      ${t.refunds || t.owedFromSplits ? `<p class="muted small">O gasto já desconta ${[t.refunds ? esc(money(t.refunds)) + ' de reembolsos' : '', t.owedFromSplits ? esc(money(t.owedFromSplits)) + ' que amigos te devem ou já pagaram' : ''].filter(Boolean).join(' e ')}.</p>` : ''}
      <div class="grid2"><div>
        <section class="sec"><h2>Para onde foi o dinheiro</h2>${rows || empty(year ? 'Sem gastos neste ano.' : 'Sem gastos neste mês.')}</section>
        <section class="sec places"><h2>Onde gastas mais</h2>${places || empty('Escreve o sítio quando registas uma despesa e aqui aparece o ranking.')}</section>
        ${tagsSection(start, end)}
      </div><div>
        <section class="sec"><h2>${year ? 'Mês a mês em ' + esc(ui.year) : series.length < 12 ? 'Mês a mês' : 'Últimos 12 meses'}</h2>
          <div class="legend"><span><i style="background:var(--s1)"></i>Recebido</span><span><i style="background:var(--s2)"></i>Gasto</span></div>
          <div class="fig" id="fig12"><svg role="img" aria-label="Recebido e gasto por mês"></svg><div class="tip" hidden></div></div>
          <details class="tbl" id="d-tab12"><summary>Ver em tabela</summary><table><thead><tr><th>Mês</th><th class="r">Recebido</th><th class="r">Gasto</th><th class="r">Poupado</th></tr></thead><tbody>${series.map(d => `<tr><td>${esc(C.monthShort(d.month) + ' ' + d.month.slice(0, 4))}</td><td class="r">${esc(money(d.income))}</td><td class="r">${esc(money(d.spent))}</td><td class="r">${esc(money(d.savedShown))}</td></tr>`).join('')}</tbody></table></details>
        </section>
        <section class="sec"><h2>Investimentos <button class="link" data-act="go" data-v="investimentos">${ic('chart')}Ver investimentos</button></h2>
          ${investBlock()}
          <div class="kv">
          <div><span>Investido ${esc(where)}</span><b class="num">${esc(money(t.invested))}</b></div>
          <div><span>Variação registada ${esc(where)}</span><b class="num">${esc(money(t.investVar, { sign: true }))}</b></div>
          </div></section>
        <section class="sec"><h2>O teu dinheiro hoje</h2><div class="kv">
          <div><span>Dia a dia</span><b class="num">${esc(money(bal.dia))}</b></div>
          <div><span>Investimento</span><b class="num">${esc(money(bal.invest))}</b></div>
          <div class="tot"><span>Total</span><b class="num">${esc(money(bal.total))}</b></div>
          ${owed || owe ? `<div><span>Devem-te</span><b class="num">${esc(money(owed))}</b></div><div><span>Deves</span><b class="num">${esc(money(owe))}</b></div>` : ''}
          ${t.adjust ? `<div><span>Acertos de saldo (dia a dia) ${esc(where)}</span><b class="num">${esc(money(t.adjust, { sign: true }))}</b></div>` : ''}
        </div></section>
        ${budgets.length ? `<section class="sec"><h2>${year ? 'Orçamentos anuais' : 'Orçamentos'}</h2>${budgets.map(budgetRow).join('')}</section>` : ''}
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
      series.forEach((d, i) => { g += `<rect class="hit" x="${(padL + slot * i).toFixed(1)}" y="${padT}" width="${slot.toFixed(1)}" height="${ph}" data-i="${i}" tabindex="0" aria-label="${esc(C.formatMonth(d.month) + ': recebido ' + money(d.income) + ', gasto ' + money(d.spent))}"/>`; });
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
    const bal = C.balanceSummary(s, T());
    const inv = C.investmentSummary(s, T());
    const gainTxt = id => { const r = inv.rows.find(x => x.account.id === id); return r ? 'ganho ' + money(r.gain, { sign: true }) + (r.pct != null ? ' (' + C.formatPct(r.pct, 1) + ')' : '') : 'investimento'; };
    const grp = (g, title) => {
      const list = s.accounts.filter(a => a.group === g && !a.archived);
      const total = list.reduce((n, a) => n + bal.byAccount[a.id], 0);
      const head = g === 'invest' ? `<h2><span>${title} <small class="num">${esc(money(total))}</small></span><button class="link" data-act="inv-update">${ic('trend')}Atualizar valores</button></h2>` : `<h2>${title} <small class="num">${esc(money(total))}</small></h2>`;
      return `<section class="sec">${head}<div class="rows">${list.map(a => `<button class="row" data-act="open-acc" data-id="${esc(a.id)}"><span class="ico">${esc(a.emoji || '•')}</span><span class="mt"><span class="t">${esc(a.name)}</span>${g === 'invest' ? `<span class="s">${esc(gainTxt(a.id))}</span>` : ''}</span><span class="amt num ${bal.byAccount[a.id] < 0 ? 'neg' : ''}">${esc(money(bal.byAccount[a.id]))}</span></button>`).join('') || '<p class="muted">Sem contas.</p>'}</div>${g === 'invest' && list.length ? investBlock() : ''}${g === 'invest' ? `<button class="link" data-act="go" data-v="investimentos">${ic('chart')}Ver investimentos: evolução e posições</button>` : ''}</section>`;
    };
    const archived = s.accounts.filter(a => a.archived);
    return `<div class="wrap">
      <div class="stats three"><div><span>Dia a dia</span><b class="num">${esc(money(bal.dia))}</b></div><div><span>Investimento</span><b class="num">${esc(money(bal.invest))}</b></div><div><span>Total</span><b class="num">${esc(money(bal.total))}</b></div></div>
      <div class="actions"><button class="btn" data-act="new-acc">${ic('plus')}Nova conta</button><button class="btn" data-act="new" data-type="transferencia">${ic('swap')}Transferir</button><button class="btn" data-act="new" data-type="acerto">${ic('scale')}Acertar saldo</button></div>
      <div class="grid2"><div>${grp('dia', 'Dia a dia')}</div><div>${grp('invest', 'Investimento')}
      ${archived.length ? `<section class="sec"><h2>Arquivadas</h2><div class="rows">${archived.map(a => `<button class="row" data-act="open-acc" data-id="${esc(a.id)}"><span class="ico">${esc(a.emoji || '•')}</span><span class="mt"><span class="t">${esc(a.name)}</span><span class="s">arquivada</span></span><span class="amt num">${esc(money(bal.byAccount[a.id]))}</span></button>`).join('')}</div></section>` : ''}
      </div></div></div>`;
  }
  function vConta(a) {
    const s = S();
    const bal = C.balances(s, T())[a.id];
    const start = C.monthStart(ui.month), end = C.monthEnd(ui.month);
    const list = s.movements.filter(m => (m.accountId === a.id || m.toAccountId === a.id) && m.date >= start && m.date <= end).sort(byDateDesc);
    const ir = a.group === 'invest' ? C.investmentSummary(s, T()).rows.find(r => r.account.id === a.id) : null;
    return `<div class="wrap"><button class="back" data-act="back-acc">${ic('left')}Contas</button>
      <div class="acc-head"><span class="ico big">${esc(a.emoji || '•')}</span><div><p class="muted">${a.group === 'invest' ? 'Investimento' : 'Dia a dia'}${a.archived ? ', arquivada' : ''}</p><p class="hero-s num ${bal < 0 ? 'neg' : ''}">${esc(money(bal))}</p><p class="muted small">${ir ? 'Capital investido ' + esc(money(ir.capital)) + ', ganho <b class="' + (ir.gain > 0 ? 'pos' : ir.gain < 0 ? 'neg' : '') + '">' + esc(money(ir.gain, { sign: true })) + (ir.pct != null ? ' (' + C.formatPct(ir.pct, 1) + ')' : '') + '</b>' : 'Saldo inicial ' + esc(money(a.initial))}</p></div></div>
      <div class="actions">${a.group === 'invest' ? `<button class="btn" data-act="inv-update">${ic('trend')}Atualizar valor</button>` : `<button class="btn" data-act="new" data-type="acerto" data-acc="${esc(a.id)}">${ic('scale')}Acertar saldo</button>`}<button class="btn" data-act="new" data-type="transferencia" data-acc="${esc(a.id)}">${ic('swap')}Transferir</button><button class="btn" data-act="edit-acc" data-id="${esc(a.id)}">${ic('edit')}Editar</button></div>
      ${a.group === 'invest' ? accPositions(a) : ''}
      <section class="sec"><h2>Movimentos de ${esc(C.monthName(ui.month))}</h2>${list.length ? movList(list, a.id) : empty('Sem movimentos nesta conta neste mês.')}</section></div>`;
  }

  // ---------------------------------------------------------------- Quem me deve
  function vAmigos() {
    const s = S();
    const b = C.friendBalances(s);
    const owed = s.friends.reduce((n, f) => n + Math.max(0, b[f.id]), 0);
    const owe = s.friends.reduce((n, f) => n + Math.max(0, -b[f.id]), 0);
    const list = s.friends.slice().sort((x, y) => Math.abs(b[y.id]) - Math.abs(b[x.id]) || x.name.localeCompare(y.name, 'pt'));
    return `<div class="wrap">
      <div class="stats two"><div><span>Devem-te</span><b class="num pos">${esc(money(owed))}</b></div><div><span>Deves</span><b class="num">${esc(money(owe))}</b></div></div>
      <div class="actions"><button class="btn" data-act="new-friend">${ic('plus')}Novo amigo</button><button class="btn" data-act="new" data-type="divida">${ic('users')}Registar dívida</button></div>
      ${s.friends.filter(f => C.uncoveredRepayments(s, f.id).length).map(f => `<div class="note warn">${ic('alert', 'ni')}<p>A dívida com <b>${esc(f.name)}</b> não bate certo: há um pagamento de uma dívida que a app não conhecia (provavelmente de antes de começares a usá-la).</p><button class="btn sm" data-act="open-friend" data-id="${esc(f.id)}">Ver</button></div>`).join('')}
      <section class="sec">${list.length ? `<div class="rows">${list.map(f => friendRow(f, b[f.id])).join('')}</div>` : empty('Ainda não tens amigos registados. Quando dividires uma despesa, podes adicioná-los no próprio registo.')}</section>
      <p class="muted small">O que os amigos te devolvem entra na conta mas não conta como receita: o gasto do mês já só tem a tua parte.</p></div>`;
  }

  // ---------------------------------------------------------------- Orçamentos
  function vOrcamentos() {
    const st = C.budgetStatus(S(), ui.month);
    const mon = st.filter(b => b.budget.period !== 'anual'), yr = st.filter(b => b.budget.period === 'anual');
    return `<div class="wrap"><p class="muted">Recebes um aviso aos ${S().settings.budgetWarnPct}% e aos 100% do limite. Os orçamentos anuais servem para gastos que vêm de uma vez (IUC, seguro, inscrições em provas, subscrições anuais).</p>
      <div class="actions"><button class="btn" data-act="new-budget">${ic('plus')}Novo orçamento</button></div>
      <section class="sec"><h2>Mensais <small>${esc(C.formatMonth(ui.month))}</small></h2>${mon.length ? mon.map(budgetRow).join('') : empty('Sem orçamentos mensais.')}</section>
      <section class="sec"><h2>Anuais <small>${esc(ui.month.slice(0, 4))}, até ${esc(C.monthName(ui.month))}</small></h2>${yr.length ? yr.map(budgetRow).join('') : empty('Sem orçamentos anuais. Cria um e escolhe “Anual”.')}</section></div>`;
  }

  // ---------------------------------------------------------------- Subscrições
  function vSubscricoes() {
    const s = S();
    const tot = C.subscriptionTotals(s);
    const row = x => {
      const c = cat(x.categoryId);
      return `<button class="row" data-act="edit-sub" data-id="${esc(x.id)}"><span class="ico">${esc((c && c.emoji) || '📱')}</span><span class="mt"><span class="t">${esc(x.name)}</span><span class="s">${esc((x.period === 'anual' ? 'anual, ' + x.day + ' de ' + C.MESES[x.month - 1] : x.period === 'quinzenal' ? 'de 2 em 2 semanas' : 'mensal, dia ' + x.day) + ', ' + accName(x.accountId) + (x.fxCurrency ? ', ' + C.formatFx(x.fxAmount, x.fxCurrency) : ''))}</span></span><span class="amt num">${x.fxCurrency ? '≈ ' : ''}${esc(money(x.amount))}<small>${x.status === 'ativa' && x.nextDate ? 'próxima ' + esc(C.formatDateShort(x.nextDate)) : x.status}</small></span></button>`;
    };
    const act = s.subscriptions.filter(x => x.status === 'ativa').sort((a, b) => ((a.nextDate || '9') < (b.nextDate || '9') ? -1 : 1));
    const rest = st => s.subscriptions.filter(x => x.status === st);
    return `<div class="wrap">
      <div class="stats three"><div><span>Por mês</span><b class="num">${esc(money(tot.monthly))}</b></div><div><span>Por ano</span><b class="num">${esc(money(tot.annual))}</b></div><div><span>Ativas</span><b class="num">${tot.count}</b></div></div>
      <div class="actions"><button class="btn" data-act="new-sub">${ic('plus')}Nova subscrição</button></div>
      <section class="sec"><h2>Ativas, próximas cobranças</h2>${act.length ? `<div class="rows">${act.map(row).join('')}</div>` : empty('Ainda não tens subscrições. Adiciona-as com o nome, o valor e o dia de cobrança.')}</section>
      ${rest('pausada').length ? `<section class="sec"><h2>Pausadas</h2><div class="rows">${rest('pausada').map(row).join('')}</div></section>` : ''}
      ${rest('cancelada').length ? `<section class="sec"><h2>Canceladas</h2><div class="rows">${rest('cancelada').map(row).join('')}</div></section>` : ''}
      <p class="muted small">Cada subscrição ativa é lançada sozinha como despesa no dia da cobrança. As que são cobradas noutra moeda ficam por confirmar, para escreveres os euros. Os valores anuais contam 1/12 no custo por mês; os de 2 em 2 semanas contam 26 cobranças por ano.</p></div>`;
  }

  // ---------------------------------------------------------------- Recorrentes
  function vRecorrentes() {
    const s = S();
    const pend = s.movements.filter(m => m.status === 'pendente' && m.recurringId);
    return `<div class="wrap"><p class="muted">No dia indicado aparece um movimento <b>por confirmar</b>: confirmas com um toque ou corriges o valor.</p>
      <div class="actions"><button class="btn" data-act="new-rec">${ic('plus')}Novo recorrente</button></div>
      <section class="sec"><div class="rows">${s.recurring.map(r => `<button class="row" data-act="edit-rec" data-id="${esc(r.id)}"><span class="ico">${esc(catEmoji(r.categoryId))}</span><span class="mt"><span class="t">${esc(r.name)}${!r.active ? ' <em class="tag">parado</em>' : !r.day ? ' <em class="tag warn">por configurar</em>' : ''}</span><span class="s">${esc((r.kind === 'receita' ? 'receita' : 'despesa') + ', ' + (r.day ? 'dia ' + r.day : 'sem dia') + ', ' + accName(r.accountId) + (r.nextDate && r.active ? ', próximo ' + C.formatDate(r.nextDate) : ''))}</span></span><span class="amt num ${r.kind === 'receita' ? 'pos' : ''}">${r.amount != null ? esc(money(r.amount)) : '<small>valor variável</small>'}</span></button>`).join('') || empty('Sem recorrentes.')}</div></section>
      ${pend.length ? `<section class="sec"><h2>Por confirmar</h2>${movList(pend.sort(byDateDesc))}</section>` : ''}</div>`;
  }

  // ---------------------------------------------------------------- Etiquetas
  function tagRow(x) {
    const period = x.first ? (x.first === x.last ? C.formatDate(x.first) : C.formatDate(x.first) + ' a ' + C.formatDate(x.last)) : 'ainda sem movimentos';
    return `<button class="row" data-act="open-tag" data-id="${esc(x.tag.id)}"><span class="ico">#</span><span class="mt"><span class="t">${esc(x.tag.name)}</span><span class="s">${esc(plural(x.count, 'movimento', 'movimentos') + ', ' + period + (x.income ? ', recebido ' + money(x.income) : ''))}</span></span><span class="amt num">${esc(money(x.spent))}</span></button>`;
  }
  function vEtiquetas() {
    const sums = C.tagSummaries(S()).sort((a, b) => ((b.last || '') < (a.last || '') ? -1 : (b.last || '') > (a.last || '') ? 1 : a.tag.name.localeCompare(b.tag.name, 'pt')));
    const act = sums.filter(x => !x.tag.archived), arch = sums.filter(x => x.tag.archived);
    return `<div class="wrap"><p class="muted">Uma etiqueta junta movimentos de várias categorias — uma viagem, a época de provas, uma prenda de grupo — para veres quanto custou no total. Adiciona-as no registo, por baixo da nota.</p>
      <div class="actions"><button class="btn" data-act="new-tag">${ic('plus')}Nova etiqueta</button></div>
      <section class="sec">${act.length ? `<div class="rows">${act.map(tagRow).join('')}</div>` : empty('Ainda não tens etiquetas.')}</section>
      ${arch.length ? `<section class="sec"><h2>Arquivadas</h2><div class="rows">${arch.map(tagRow).join('')}</div></section>` : ''}</div>`;
  }

  // ---------------------------------------------------------------- Categorias
  function vCategorias() {
    const s = S();
    const kind = ui.catTab;
    const list = s.categories.filter(c => c.kind === kind);
    return `<div class="wrap"><div class="chips seg"><button class="chip" data-act="cat-tab" data-v="despesa" aria-pressed="${kind === 'despesa'}">Despesas</button><button class="chip" data-act="cat-tab" data-v="receita" aria-pressed="${kind === 'receita'}">Receitas</button></div>
      <div class="actions"><button class="btn" data-act="new-cat">${ic('plus')}Nova categoria</button></div>
      <section class="sec"><div class="rows">${list.map((c, i) => {
        const r = C.refsTo(s, c.id);
        return `<div class="row static"><button class="row-main" data-act="edit-cat" data-id="${esc(c.id)}"><span class="ico">${esc(c.emoji || '•')}</span><span class="mt"><span class="t">${esc(c.name)}</span><span class="s">${esc(plural(c.subs.length, 'subcategoria', 'subcategorias') + ', ' + plural(r.movements, 'movimento', 'movimentos'))}</span></span></button>
          <span class="row-acts"><button class="icon-btn" data-act="cat-up" data-id="${esc(c.id)}" ${i === 0 ? 'disabled' : ''} aria-label="Subir ${esc(c.name)}">${ic('au')}</button><button class="icon-btn" data-act="cat-down" data-id="${esc(c.id)}" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Descer ${esc(c.name)}">${ic('ad')}</button></span></div>`;
      }).join('')}</div></section>
      <p class="muted small">No registo rápido, as categorias que usas mais aparecem primeiro. Esta ordem serve de desempate.</p></div>`;
  }

  // ---------------------------------------------------------------- Definições
  function vDefinicoes() {
    const s = S();
    const st = s.settings;
    const age = backupAgeDays();
    const accOpts = liveAccounts(st.defaultAccount).map(a => `<option value="${esc(a.id)}" ${st.defaultAccount === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
    const [, label, text] = syncInfo();
    return `<div class="wrap narrow">
      <section class="sec"><h2>Aspeto</h2><div class="chips seg">${[['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(([v, l]) => `<button class="chip" data-act="theme" data-v="${v}" aria-pressed="${st.theme === v}">${l}</button>`).join('')}</div><p class="muted small">Automático segue o modo do telemóvel ou do computador.</p></section>
      <section class="sec"><h2>Registo rápido</h2><label class="fld"><span>Conta pré-escolhida</span><select class="in" data-chg="defacc"><option value="auto" ${st.defaultAccount === 'auto' ? 'selected' : ''}>Automática — a que usas mais</option>${accOpts}</select></label>
        <label class="fld"><span>Aviso de orçamento a partir de</span><select class="in" data-chg="warnpct">${[70, 75, 80, 85, 90].map(v => `<option value="${v}" ${st.budgetWarnPct === v ? 'selected' : ''}>${v}% do limite</option>`).join('')}</select></label></section>
      <section class="sec"><h2>Regras de sítio <button class="link" data-act="new-rule">Nova regra</button></h2><p class="muted small">Quando o sítio tem estas palavras, sugiro a categoria. Depois de usares um sítio, repito a categoria que escolheste da última vez.</p>
        <details class="tbl" id="d-rules"><summary>Ver as ${s.rules.length} regras</summary><div class="rows">${s.rules.map(r => `<div class="row static"><span class="mt"><span class="t">${esc(r.pattern)}</span><span class="s">${esc(catEmoji(r.categoryId) + ' ' + catLabel(r.categoryId, r.subId))}</span></span><span class="row-acts"><button class="icon-btn" data-act="edit-rule" data-id="${esc(r.id)}" aria-label="Editar regra ${esc(r.pattern)}">${ic('edit')}</button><button class="icon-btn" data-act="del-rule" data-id="${esc(r.id)}" aria-label="Apagar regra ${esc(r.pattern)}">${ic('trash')}</button></span></div>`).join('') || '<p class="muted">Sem regras.</p>'}</div></details></section>
      <section class="sec"><h2>Extratos bancários</h2><p class="muted small">Importa os movimentos a partir do PDF do extrato da Trade Republic, da Revolut, do ActivoBank ou de outro banco que mostre o saldo em cada linha. O PDF é lido no teu dispositivo e nada é importado sem confirmares. Se não der, usa «Colar movimentos».</p><div class="actions"><button class="btn" data-act="import-pdf">${ic('book')}Importar extrato</button><button class="btn" data-act="paste">${ic('edit')}Colar movimentos</button></div></section>
      <section class="sec"><h2>Cópia de segurança</h2><p>${age == null ? 'Ainda não fizeste nenhuma cópia.' : 'Última cópia: ' + esc(C.formatDate(C.todayISO(st.lastBackupAt))) + (age >= 1 ? ' (' + plural(Math.floor(age), 'dia', 'dias') + ')' : ' (hoje)') + '.'} A cópia é um ficheiro JSON com tudo: movimentos, contas, categorias, orçamentos, subscrições e definições.</p>
        <div class="actions"><button class="btn pri" data-act="export">${ic('down')}Exportar cópia</button><button class="btn" data-act="import">${ic('up')}Importar cópia</button></div>
        <input type="file" id="imp-file" accept="application/json,.json,text/plain" hidden></section>
      <section class="sec"><h2>Onde estão os dados</h2><p><b>${esc(label)}</b> — ${esc(text)}</p><p class="muted small">${plural(s.movements.length, 'movimento', 'movimentos')}, ${plural(s.accounts.length, 'conta', 'contas')}, ${plural(s.categories.length, 'categoria', 'categorias')}${St.pendingCount() ? ', ' + plural(St.pendingCount(), 'alteração por enviar', 'alterações por enviar') : ''}</p></section>
      <section class="sec"><h2>A tua conta</h2><p>Entraste como <b>${esc(Nuvem.email)}</b>.</p>
        <div class="actions"><button class="btn" data-act="mudar-pw">Mudar palavra-passe</button><button class="btn" data-act="novo-codigo">Novo código de recuperação</button><button class="btn" data-act="sair">Sair</button><button class="btn danger" data-act="apagar-conta">Apagar conta</button></div>
        <p class="muted small">Os teus dados são cifrados com a tua palavra-passe. As cópias que exportas não são: guarda-as num sítio seguro. <a href="privacidade.html" target="_blank" rel="noopener">Informação de privacidade</a></p></section>
    </div>`;
  }

  const VIEW_FN = { inicio: vInicio, movimentos: vMovimentos, resumo: vResumo, contas: vContas, investimentos: vInvestimentos, amigos: vAmigos, orcamentos: vOrcamentos, subscricoes: vSubscricoes, recorrentes: vRecorrentes, etiquetas: vEtiquetas, categorias: vCategorias, definicoes: vDefinicoes };
  const AFTER = { resumo: drawSeries, investimentos: drawInvest };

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
      close() {
        if (api.closed) return;
        api.closed = true;
        bg.remove(); el.remove();
        stack.splice(stack.indexOf(api), 1);
        if (!stack.length) document.body.classList.remove('noscroll');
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
    stack.push(api);
    document.body.classList.add('noscroll');
    return api;
  }
  function closeAll() { while (stack.length) stack[stack.length - 1].close(); }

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
      tags: [], fxOn: false, fxCur: null, fxAmt: '', fxRateStr: '', shortKey: null, shorts: [],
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
      target: m.target != null ? C.moneyInput(m.target) : '', autoAcc: false, autoCat: false, linkedId: m.linkedId, recurringId: m.recurringId,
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
    const tiles = shown.map(c => `<button class="tile" data-act="f-cat" data-v="${esc(c.id)}" aria-pressed="${d.categoryId === c.id}"><span class="e">${esc(c.emoji || '•')}</span><span>${esc(c.name).replace(/\//g, '/<wbr>')}</span></button>`).join('');
    const more = shown.length < list.length ? `<button class="tile more" data-act="f-allcats"><span class="e">${ic('more')}</span><span>Todas (${list.length})</span></button>` : '';
    const c = cat(d.categoryId);
    const subs = c && c.subs.length ? `<div class="chips subs">${C.sortedSubs(S(), c, T()).map(x => chip('f-sub', x.id, esc(x.name), d.subId === x.id)).join('')}</div>` : '';
    const hint = d.suggestion ? `<p class="hint ok">${ic('check')}Sugestão pelo sítio: ${esc(catLabel(d.suggestion.categoryId, d.suggestion.subId))}${d.suggestion.source === 'historico' ? ' (como da última vez)' : ''}</p>` : '';
    return `<div class="fld"><span>Categoria${d.type === 'reembolso' ? ' da despesa reembolsada' : ''}</span><div class="tiles">${tiles}${more}</div>${subs}${hint}</div>`;
  }
  function accChips(act, selected, label, d) {
    const bal = C.balances(S(), T());
    const list = liveAccounts(selected).slice().sort((a, b) => (a.group === b.group ? 0 : a.group === 'dia' ? -1 : 1));
    return `<div class="fld"><span>${label}</span><div class="chips scroll">${list.map(a => chip(act, a.id, `${esc(a.emoji)} ${esc(a.name)} <small class="num">${esc(money(bal[a.id]))}</small>`, (!d || !d.paidBy) && selected === a.id)).join('')}${d && d.type === 'despesa' ? chip('f-paidby', '1', '👤 Pagou um amigo', d.paidBy) : ''}</div></div>`;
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
        const hint = f && t && f.group === 'dia' && t.group === 'invest' ? 'Conta como <b>investido</b>, não como despesa.' : f && t && f.group === 'invest' && t.group === 'dia' ? 'Dinheiro que sai do investimento. Não conta como receita.' : 'Passa dinheiro entre as tuas contas. Não conta como despesa nem receita.';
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
        h = `${accChips('f-acc', d.accountId, 'Conta')}<label class="fld"><span>Saldo real nesta conta</span><input class="in big num" id="f-target" inputmode="decimal" autocomplete="off" data-inp="f-target" value="${esc(d.target)}" placeholder="0,00"></label><p class="hint" id="f-acerto"></p>${dateBlock(d)}${note}`;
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
        <label class="fld"><span>Moeda</span><select class="in" data-chg="f-fxcur">${FX.map(([c, n]) => `<option value="${c}" ${c === cur ? 'selected' : ''}>${c} — ${n}</option>`).join('')}</select></label>
        <label class="fld"><span>Valor em ${esc(cur)}</span><input class="in num" id="f-fxamt" data-inp="f-fxamt" inputmode="decimal" autocomplete="off" value="${esc(d.fxAmt)}" placeholder="0,00"></label>
        <label class="fld"><span>Câmbio: 1 € =</span><span class="fx-rate"><input class="in num" id="f-fxrate" data-inp="f-fxrate" inputmode="decimal" autocomplete="off" value="${esc(d.fxRateStr)}" placeholder="Ex.: 390,00"><b>${esc(cur)}</b></span></label>
      </div>
      <p class="hint">O valor em euros, em cima, é o que conta nas contas. Se o banco cobrou outro valor, corrige-o lá e eu acerto o câmbio.</p></div>`;
  }
  function tagsBlock(d) {
    if (!FX_TYPES.includes(d.type)) return '';
    const tags = S().tags.filter(t => !t.archived || d.tags.includes(t.id));
    return `<div class="fld"><span>Etiquetas <small class="opt">opcional — junta uma viagem, a época de provas…</small></span><div class="chips">${tags.map(t => chip('f-tag', t.id, '#' + esc(t.name), d.tags.includes(t.id))).join('')}<span class="newf"><input class="in sm" id="nt-f" placeholder="Nova etiqueta" maxlength="40" autocomplete="off" aria-label="Nova etiqueta"><button class="chip" data-act="f-addtag">${ic('plus')}Criar</button></span></div></div>`;
  }
  function shortcutsBlock(d) {
    if (d.id || (d.type !== 'despesa' && d.type !== 'receita')) { d.shorts = []; return ''; }
    d.shorts = C.frequentEntries(S(), T(), 6).filter(e => e.type === d.type);
    if (!d.shorts.length) return '';
    return `<div class="shortcuts"><span class="sc-lbl">${ic('bolt')}Repetir</span><div class="chips scroll">${d.shorts.map((e, i) => { const c = cat(e.categoryId); return chip('f-short', String(i), `${esc((c && c.emoji) || '•')} ${esc(e.place || (c ? c.name : ''))} <small class="num">${esc(money(e.amount))}</small>`, d.shortKey === e.key); }).join('')}</div></div>`;
  }
  function formBody(d) {
    const places = C.knownPlaces(S(), 300);
    return `<div id="f-err" class="ferr" role="alert"></div>
      <div class="chips types" role="group" aria-label="Tipo de movimento">${C.TYPES.map(t => chip('f-type', t, TYPE_CHIP[t], d.type === t)).join('')}</div>
      ${d.type !== 'acerto' ? `<label class="amt-wrap"><span class="sr">Valor em euros</span><input id="f-amount" class="amount-in num" data-inp="f-amount" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0,00" value="${esc(d.amount)}"><b>€</b></label>` : ''}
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
        else { const cur = C.balances(s, d.date, d.id)[d.accountId] || 0; m.target = target; m.amount = target - cur; }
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
        ? `<button class="btn" data-act="f-skip">Ignorar</button><button class="btn pri" data-act="f-save" data-confirm="1">Confirmar</button>`
        : `${ex ? `<button class="btn danger" data-act="f-del" aria-label="Apagar movimento">${ic('trash')}</button>` : ''}<button class="btn pri" data-act="f-save">${ex ? 'Guardar alterações' : 'Guardar'}</button>`);
      live();
      showSelected(sh.el);
      if (focusAmount) { const a = sh.el.querySelector('#f-amount') || sh.el.querySelector('#f-target'); if (a) { try { a.focus({ preventScroll: true }); } catch (e) { a.focus(); } } }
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
            el.innerHTML = `<span>Depois da transferência</span><span class="aft-row"><span>${esc(f.name)}</span><b class="num ${fa < 0 ? 'neg' : ''}">${esc(money(fa))}</b></span><span class="aft-row"><span>${esc(t.name)}</span><b class="num">${esc(money(ta))}</b></span>${fa < 0 ? `<span class="hint warn">${ic('alert')}${esc(f.name)} fica com saldo negativo.</span>` : ''}`;
          }
        }
      }
      if (d.type === 'acerto') {
        const el = sh.el.querySelector('#f-acerto');
        if (!el) return;
        const cur = C.balances(S(), d.date, d.id)[d.accountId] || 0;
        const target = C.parseMoney(d.target);
        const a = acc(d.accountId);
        let txt = `Na app, a ${C.formatDate(d.date)}, esta conta tem ${money(cur)}.`;
        if (target != null) txt += target === cur ? ' Está certo — não há nada a acertar.' : ` O acerto será de ${money(target - cur, { sign: true })}.`;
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
      if (m.type === 'despesa' || m.type === 'reembolso') {
        for (const b of C.budgetAlerts(before, C.budgetStatus(S(), months[0]))) {
          const o = b.budget.period === 'anual' ? 'orçamento anual' : 'orçamento';
          toast(b.level === 'limite' ? `⛔ ${catLabel(b.budget.categoryId, b.budget.subId)}: ${b.remaining < 0 ? 'excedeste o ' + o + ' em ' + money(-b.remaining) : 'chegaste ao limite do ' + o} (${money(b.spent)} de ${money(b.limit)}).` : `⚠️ ${catLabel(b.budget.categoryId, b.budget.subId)}: já vais em ${C.formatPct(b.pct)} do ${o}.`, { kind: 'warn' });
        }
      }
    };
    sh.on({
      'f-type': el => { const t = el.dataset.v; if (t === d.type) return; d.type = t; d.categoryId = null; d.subId = null; d.suggestion = null; d.autoCat = true; d.paidBy = false; d.autoAcc = !ex; d.shortKey = null; if (t !== 'despesa') d.splitOn = false; if (!FX_TYPES.includes(t)) d.fxOn = false; fixAccounts(d); paint(); if (d.place && ['despesa', 'receita', 'reembolso'].includes(t)) suggest(); },
      'f-short': el => {
        const e = d.shorts[+el.dataset.v];
        if (!e) return;
        Object.assign(d, { categoryId: e.categoryId, subId: e.subId, place: e.place, accountId: e.accountId, amount: C.moneyInput(e.amount), tags: (e.tags || []).filter(t => tagOf(t)), autoAcc: false, autoCat: false, suggestion: null, shortKey: e.key, paidBy: false, splitOn: false, split: [], fxOn: false });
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
        if (e.target.id === 'f-amount' || e.target.id === 'f-target' || e.target.id === 'f-place') { e.preventDefault(); if (e.target.id === 'f-place') e.target.blur(); else save(d.status === 'pendente'); }
      }
    });
    paint(!ex || ex.status === 'pendente');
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
    if (!(await ask({ title: 'Ignorar este movimento?', html: `<b>${esc(m.place || catLabel(m.categoryId))}</b> de ${esc(C.formatDate(m.date))} deixa de aparecer por confirmar. Os próximos meses continuam.`, ok: 'Ignorar', danger: true }))) return;
    const inv = St.commit([{ coll: 'movements', id, value: null }]);
    if (sh) sh.close();
    toast('Movimento ignorado.', { undo: inv });
  }

  // ---------------------------------------------------------------- contas
  function openAccount(id) {
    const s = S();
    const ex = id ? acc(id) : null;
    const d = ex ? Object.assign({}, ex, { initialStr: C.moneyInput(ex.initial), costStr: ex.costBasis != null ? C.moneyInput(ex.costBasis) : '', sinceStr: C.accountSince(s, ex) }) : { id: C.uid('acc'), name: '', emoji: '🏦', group: 'dia', initial: 0, initialStr: '', costStr: '', sinceStr: T(), order: Math.max(0, ...s.accounts.map(a => a.order)) + 1, archived: false, meal: false, ibans: [] };
    const sh = sheet(ex ? 'Editar conta' : 'Nova conta');
    const refs = ex ? C.accountRefs(s, ex.id) : { movements: 0, recurring: 0, subscriptions: 0 };
    const paint = () => {
      sh.body(`<div id="a-err" class="ferr" role="alert"></div>
        <div class="two-col"><label class="fld emoji-f"><span>Emoji</span><input class="in" data-inp="a-emoji" value="${esc(d.emoji)}" maxlength="8" aria-label="Emoji"></label>
        <label class="fld"><span>Nome</span><input class="in" id="a-name" data-inp="a-name" value="${esc(d.name)}" maxlength="60" placeholder="Ex.: Millennium"></label></div>
        <div class="fld"><span>Grupo</span><div class="chips seg">${chip('a-group', 'dia', 'Dia a dia', d.group === 'dia')}${chip('a-group', 'invest', 'Investimento', d.group === 'invest')}</div></div>
        <div class="two-col"><label class="fld"><span>Saldo inicial</span><input class="in num" data-inp="a-initial" inputmode="decimal" value="${esc(d.initialStr)}" placeholder="0,00" autocomplete="off"></label>
        <label class="fld"><span>Em</span><input type="date" class="in" data-inp="a-since" value="${esc(d.sinceStr)}"></label></div>
        <p class="muted small">Movimentos anteriores a esta data contam no Resumo, mas não mexem no saldo (já estão dentro dele).</p>
        ${d.group === 'invest' ? `<label class="fld"><span>Capital investido até essa data (opcional)</span><input class="in num" data-inp="a-cost" inputmode="decimal" value="${esc(d.costStr)}" placeholder="Igual ao saldo inicial" autocomplete="off"></label><p class="muted small">Se o saldo inicial já tinha ganhos, indica quanto lá puseste: é a base para calcular a rentabilidade.</p>` : `<button class="toggle" data-act="a-meal" aria-pressed="${d.meal}"><span class="sw"></span>É um cartão refeição (sugerido em Alimentação e Restauração)</button>`}
        ${ex ? `<button class="toggle" data-act="a-arch" aria-pressed="${d.archived}"><span class="sw"></span>Arquivada (deixa de aparecer no registo)</button>` : ''}
        ${ex ? `<p class="muted small">${refs.movements ? plural(refs.movements, 'movimento usa', 'movimentos usam') + ' esta conta: em vez de a apagar, podes arquivá-la.' : 'Sem movimentos: podes apagá-la.'}</p>` : ''}`);
      sh.foot(`${ex && !refs.movements && !refs.recurring && !refs.subscriptions ? `<button class="btn danger" data-act="a-del" aria-label="Apagar conta">${ic('trash')}</button>` : ''}<button class="btn pri" data-act="a-save">Guardar</button>`);
    };
    sh.on({
      'a-group': el => { d.group = el.dataset.v; paint(); },
      'a-meal': () => { d.meal = !d.meal; paint(); },
      'a-arch': () => { d.archived = !d.archived; paint(); },
      'a-save': () => {
        const initial = d.initialStr.trim() === '' ? 0 : C.parseMoney(d.initialStr);
        const costBasis = d.group === 'invest' && d.costStr.trim() !== '' ? C.parseMoney(d.costStr) : null;
        const errs = [];
        if (d.group === 'invest' && d.costStr.trim() !== '' && (costBasis == null || costBasis < 0)) errs.push('O capital investido não é válido. Escreve, por exemplo, 900,00, ou deixa vazio.');
        if (!d.name.trim()) errs.push('Dá um nome à conta.');
        if (initial == null) errs.push('O saldo inicial não é válido. Escreve, por exemplo, 120,50.');
        if (S().accounts.some(a => a.id !== d.id && a.name.trim().toLowerCase() === d.name.trim().toLowerCase())) errs.push('Já tens uma conta com este nome.');
        if (errs.length) { sh.el.querySelector('#a-err').innerHTML = `${ic('alert')}<ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`; return; }
        if (!C.isISODate(d.sinceStr)) errs.push('Escolhe a data do saldo inicial.');
        if (errs.length) { sh.el.querySelector('#a-err').innerHTML = `${ic('alert')}<ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`; return; }
        const since = d.sinceStr === S().settings.startDate ? null : d.sinceStr;
        const value = { id: d.id, name: d.name.trim(), emoji: d.emoji.trim(), group: d.group, initial, costBasis, since, ibans: d.ibans || [], order: d.order, archived: d.archived, meal: d.group === 'invest' ? false : d.meal, updatedAt: now() };
        const inv = St.commit([{ coll: 'accounts', id: d.id, value }]);
        sh.close();
        toast(ex ? 'Conta atualizada.' : 'Conta criada.', { undo: inv });
      },
      'a-del': async () => {
        if (!(await ask({ title: 'Apagar esta conta?', html: `<b>${esc(ex.name)}</b> não tem movimentos e vai ser apagada.`, ok: 'Apagar', danger: true }))) return;
        const inv = St.commit([{ coll: 'accounts', id: ex.id, value: null }]);
        sh.close();
        if (ui.accId === ex.id) { ui.accId = null; render(true); }
        toast('Conta apagada.', { undo: inv });
      },
    });
    sh.onInp({ 'a-name': el => { d.name = el.value; }, 'a-emoji': el => { d.emoji = el.value; }, 'a-initial': el => { d.initialStr = el.value; }, 'a-cost': el => { d.costStr = el.value; }, 'a-since': el => { d.sinceStr = el.value; } });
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
    return `<select class="in" data-chg="${name}">${allowEmpty ? '<option value="">Escolher…</option>' : ''}${S().categories.filter(c => c.kind === kind).map(c => `<option value="${esc(c.id)}" ${selected === c.id ? 'selected' : ''}>${esc((c.emoji ? c.emoji + ' ' : '') + c.name)}</option>`).join('')}</select>`;
  }
  function subSelect(name, catId, selected, emptyLabel) {
    const c = cat(catId);
    return `<select class="in" data-chg="${name}" ${c && c.subs.length ? '' : 'disabled'}><option value="">${esc(emptyLabel || 'Sem subcategoria')}</option>${c ? c.subs.map(x => `<option value="${esc(x.id)}" ${selected === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('') : ''}</select>`;
  }
  function accSelect(name, selected) {
    return `<select class="in" data-chg="${name}">${liveAccounts(selected).map(a => `<option value="${esc(a.id)}" ${selected === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`;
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

  // ---------------------------------------------------------------- subscrições
  function openSubscription(id) {
    const s = S();
    const ex = id ? s.subscriptions.find(x => x.id === id) : null;
    const d = ex ? Object.assign({}, ex, { amountStr: C.moneyInput(ex.amount), dayStr: String(ex.day), fxStr: ex.fxCurrency ? C.moneyInput(ex.fxAmount) : '', anchorStr: ex.nextDate || ex.startDate || T() }) : { id: C.uid('sub'), name: '', amountStr: '', fxCurrency: null, fxStr: '', period: 'mensal', dayStr: '', anchorStr: T(), month: +T().slice(5, 7), accountId: C.defaultAccountFor(s, 'despesa', T(), { excludeMeal: true }), categoryId: 'c_subscricoes', subId: null, status: 'ativa', startDate: T(), nextDate: null };
    if (!cat(d.categoryId)) { const f = s.categories.find(c => c.kind === 'despesa'); d.categoryId = f ? f.id : null; }
    const sh = sheet(ex ? 'Subscrição' : 'Nova subscrição');
    const launched = ex ? s.movements.filter(m => m.subscriptionId === ex.id).sort(byDateDesc) : [];
    const paint = () => {
      sh.body(`<div id="s-err" class="ferr" role="alert"></div>
        <label class="fld"><span>Nome</span><input class="in" id="s-name" data-inp="s-name" value="${esc(d.name)}" maxlength="60" placeholder="Ex.: Spotify"></label>
        <div class="two-col"><label class="fld"><span>${d.fxCurrency ? 'Estimativa em euros' : 'Valor'}</span><input class="in num" data-inp="s-amt" inputmode="decimal" autocomplete="off" value="${esc(d.amountStr)}" placeholder="0,00"></label>
        ${d.period === 'quinzenal' ? `<label class="fld"><span>Próxima cobrança</span><input type="date" class="in" data-inp="s-anchor" value="${esc(d.anchorStr)}"></label>` : `<label class="fld"><span>Dia de cobrança</span><input class="in num" data-inp="s-day" inputmode="numeric" value="${esc(d.dayStr)}" placeholder="1–31" maxlength="2"></label>`}</div>
        <div class="${d.fxCurrency ? 'two-col' : ''}"><label class="fld"><span>Moeda da cobrança</span><select class="in" data-chg="s-cur"><option value="">EUR — euro</option>${FX.map(([c, n]) => `<option value="${c}" ${c === d.fxCurrency ? 'selected' : ''}>${c} — ${n}</option>`).join('')}</select></label>
        ${d.fxCurrency ? `<label class="fld"><span>Valor em ${esc(d.fxCurrency)}</span><input class="in num" data-inp="s-fx" inputmode="decimal" autocomplete="off" value="${esc(d.fxStr)}" placeholder="0,00"></label>` : ''}</div>
        ${d.fxCurrency ? '<p class="hint">No dia da cobrança aparece por confirmar no Início e só escreves os euros que o banco cobrou. A estimativa serve para os totais e atualiza-se quando confirmas.</p>' : ''}
        <div class="fld"><span>Periodicidade</span><div class="chips seg">${chip('s-period', 'mensal', 'Mensal', d.period === 'mensal')}${chip('s-period', 'quinzenal', '2 em 2 semanas', d.period === 'quinzenal')}${chip('s-period', 'anual', 'Anual', d.period === 'anual')}</div></div>
        ${d.period === 'quinzenal' ? '<p class="muted small">Cobrada de 14 em 14 dias a partir da próxima cobrança.</p>' : ''}
        ${d.period === 'anual' ? `<label class="fld"><span>Mês da cobrança</span><select class="in" data-chg="s-month">${C.MESES.map((n, i) => `<option value="${i + 1}" ${d.month === i + 1 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
        <label class="fld"><span>Conta</span>${accSelect('s-acc', d.accountId)}</label>
        <div class="two-col"><label class="fld"><span>Categoria</span>${catSelect('s-cat', 'despesa', d.categoryId)}</label><label class="fld"><span>Subcategoria</span>${subSelect('s-sub', d.categoryId, d.subId)}</label></div>
        <div class="fld"><span>Estado</span><div class="chips seg">${['ativa', 'pausada', 'cancelada'].map(v => chip('s-status', v, v[0].toUpperCase() + v.slice(1), d.status === v)).join('')}</div></div>
        ${!ex && d.period !== 'quinzenal' ? `<label class="fld"><span>Primeira cobrança a partir de</span><input type="date" class="in" data-inp="s-start" value="${esc(d.startDate)}"></label>` : ''}
        ${ex && ex.nextDate && ex.status === 'ativa' ? `<p class="muted small">Próxima cobrança: ${esc(C.formatDate(ex.nextDate))}.</p>` : ''}
        ${launched.length ? `<section class="sec"><h2>Cobranças lançadas</h2>${movList(launched.slice(0, 6))}</section>` : ''}`);
      sh.foot(`${ex ? `<button class="btn danger" data-act="s-del" aria-label="Apagar subscrição">${ic('trash')}</button>` : ''}<button class="btn pri" data-act="s-save">Guardar</button>`);
    };
    sh.onInp({ 's-name': el => { d.name = el.value; }, 's-amt': el => { d.amountStr = el.value; }, 's-fx': el => { d.fxStr = el.value; }, 's-day': el => { d.dayStr = el.value; }, 's-start': el => { d.startDate = el.value; }, 's-anchor': el => { d.anchorStr = el.value; } });
    sh.onChg({ 's-cur': el => { d.fxCurrency = el.value || null; paint(); }, 's-month': el => { d.month = +el.value; }, 's-acc': el => { d.accountId = el.value; }, 's-cat': el => { d.categoryId = el.value; d.subId = null; paint(); }, 's-sub': el => { d.subId = el.value || null; } });
    sh.on({
      's-period': el => { d.period = el.dataset.v; paint(); },
      's-status': el => { d.status = el.dataset.v; paint(); },
      's-save': () => {
        const amount = C.parseMoney(d.amountStr);
        const q = d.period === 'quinzenal', qOk = C.isISODate(d.anchorStr);
        const day = q ? (qOk ? +d.anchorStr.slice(8) : 0) : parseInt(d.dayStr, 10);
        const errs = [];
        if (!d.name.trim()) errs.push('Dá um nome à subscrição.');
        if (amount == null || amount <= 0) errs.push(d.fxCurrency ? 'Indica quanto costuma dar em euros (por exemplo 12,99).' : 'Indica o valor (por exemplo 12,99).');
        const fxAmount = d.fxCurrency ? C.parseMoney(d.fxStr) : null;
        if (d.fxCurrency && !(fxAmount > 0)) errs.push('Indica o valor em ' + d.fxCurrency + '.');
        if (q) { if (!qOk) errs.push('Escolhe a data da próxima cobrança.'); }
        else if (!(day >= 1 && day <= 31)) errs.push('O dia de cobrança tem de estar entre 1 e 31.');
        if (!acc(d.accountId)) errs.push('Escolhe a conta.');
        if (!cat(d.categoryId)) errs.push('Escolhe a categoria.');
        if (!ex && !q && !C.isISODate(d.startDate)) errs.push('Escolhe uma data de início válida.');
        if (errs.length) { sh.el.querySelector('#s-err').innerHTML = errList(errs); return; }
        const value = { id: d.id, name: d.name.trim(), amount, fxCurrency: d.fxCurrency, fxAmount, period: d.period, day, month: d.month, accountId: d.accountId, categoryId: d.categoryId, subId: d.subId, status: d.status, startDate: q ? d.anchorStr : ex ? ex.startDate : d.startDate, nextDate: ex ? ex.nextDate : null, updatedAt: now() };
        const ruleChanged = !ex || ex.day !== day || ex.period !== d.period || ex.month !== d.month || (q && ex.startDate !== d.anchorStr) || (ex.status !== 'ativa' && d.status === 'ativa') || !ex.nextDate;
        if (d.status === 'ativa' && ruleChanged) value.nextDate = C.computeNextDate(S(), value, T(), true);
        const changes = [{ coll: 'subscriptions', id: d.id, value }];
        const inv = St.commit(changes);
        sh.close();
        const auto = automate(true, d.id);
        toast(ex ? 'Subscrição atualizada.' : 'Subscrição criada' + (value.nextDate ? ', primeira cobrança a ' + C.formatDate(value.nextDate) : '') + '.', { undo: auto.concat(inv) });
      },
      's-del': async () => {
        if (!(await ask({ title: 'Apagar esta subscrição?', html: `<b>${esc(ex.name)}</b> deixa de ser lançada. As cobranças já lançadas ficam nos movimentos. Se só a cancelaste, podes mudar o estado para “Cancelada”.`, ok: 'Apagar', danger: true }))) return;
        const inv = St.commit([{ coll: 'subscriptions', id: ex.id, value: null }]);
        sh.close(); toast('Subscrição apagada.', { undo: inv });
      },
    });
    paint();
    if (!ex) { const n = sh.el.querySelector('#s-name'); if (n) n.focus({ preventScroll: true }); }
  }

  // ---------------------------------------------------------------- recorrentes
  function openRecurring(id) {
    const s = S();
    const ex = id ? s.recurring.find(x => x.id === id) : null;
    const d = ex ? Object.assign({}, ex, { amountStr: ex.amount != null ? C.moneyInput(ex.amount) : '', dayStr: ex.day ? String(ex.day) : '' }) : { id: C.uid('rec'), name: '', kind: 'despesa', amountStr: '', dayStr: '', accountId: C.defaultAccountFor(s, 'despesa', T(), { excludeMeal: true }), categoryId: null, subId: null, active: true, nextDate: null };
    if (!cat(d.categoryId) || cat(d.categoryId).kind !== d.kind) d.categoryId = null;
    const sh = sheet(ex ? ex.name : 'Novo recorrente');
    const paint = () => {
      sh.body(`<div id="r-err" class="ferr" role="alert"></div>
        <label class="fld"><span>Nome</span><input class="in" data-inp="r-name" value="${esc(d.name)}" maxlength="60" placeholder="Ex.: Ginásio"></label>
        <div class="fld"><span>Tipo</span><div class="chips seg">${chip('r-kind', 'receita', 'Receita', d.kind === 'receita')}${chip('r-kind', 'despesa', 'Despesa', d.kind === 'despesa')}</div></div>
        <div class="two-col"><label class="fld"><span>Valor</span><input class="in num" data-inp="r-amt" inputmode="decimal" autocomplete="off" value="${esc(d.amountStr)}" placeholder="Vazio se varia"></label>
        <label class="fld"><span>Dia do mês</span><input class="in num" data-inp="r-day" inputmode="numeric" maxlength="2" value="${esc(d.dayStr)}" placeholder="1–31"></label></div>
        <label class="fld"><span>Conta</span>${accSelect('r-acc', d.accountId)}</label>
        <div class="two-col"><label class="fld"><span>Categoria</span>${catSelect('r-cat', d.kind, d.categoryId, !d.categoryId)}</label><label class="fld"><span>Subcategoria</span>${subSelect('r-sub', d.categoryId, d.subId)}</label></div>
        <button class="toggle" data-act="r-active" aria-pressed="${d.active}"><span class="sw"></span>Ativo</button>
        <p class="muted small">No dia indicado aparece um movimento por confirmar. Se o valor variar, deixa-o vazio e preenches ao confirmar. Se o dia calhar num mês mais curto, uso o último dia do mês.</p>`);
      sh.foot(`${ex ? `<button class="btn danger" data-act="r-del" aria-label="Apagar recorrente">${ic('trash')}</button>` : ''}<button class="btn pri" data-act="r-save">Guardar</button>`);
    };
    sh.onInp({ 'r-name': el => { d.name = el.value; }, 'r-amt': el => { d.amountStr = el.value; }, 'r-day': el => { d.dayStr = el.value; } });
    sh.onChg({ 'r-acc': el => { d.accountId = el.value; }, 'r-cat': el => { d.categoryId = el.value; d.subId = null; paint(); }, 'r-sub': el => { d.subId = el.value || null; } });
    sh.on({
      'r-kind': el => { if (d.kind === el.dataset.v) return; d.kind = el.dataset.v; d.categoryId = null; d.subId = null; paint(); },
      'r-active': () => { d.active = !d.active; paint(); },
      'r-save': () => {
        const amount = d.amountStr.trim() === '' ? null : C.parseMoney(d.amountStr);
        const day = d.dayStr.trim() === '' ? null : parseInt(d.dayStr, 10);
        const errs = [];
        if (!d.name.trim()) errs.push('Dá um nome ao recorrente.');
        if (d.amountStr.trim() !== '' && (amount == null || amount <= 0)) errs.push('O valor não é válido. Escreve, por exemplo, 950,00, ou deixa vazio.');
        if (day != null && !(day >= 1 && day <= 31)) errs.push('O dia tem de estar entre 1 e 31.');
        if (!acc(d.accountId)) errs.push('Escolhe a conta.');
        if (!cat(d.categoryId)) errs.push('Escolhe a categoria.');
        if (errs.length) { sh.el.querySelector('#r-err').innerHTML = errList(errs); return; }
        const value = { id: d.id, name: d.name.trim(), kind: d.kind, amount, day, accountId: d.accountId, categoryId: d.categoryId, subId: d.subId, active: d.active, nextDate: ex ? ex.nextDate : null, updatedAt: now() };
        if (!day || !d.active) value.nextDate = day ? value.nextDate : null;
        if (day && d.active && (!ex || ex.day !== day || !ex.nextDate || !ex.active)) value.nextDate = C.computeNextDate(S(), value, T(), false);
        const changes = [{ coll: 'recurring', id: d.id, value }];
        for (const m of S().movements) {
          if (m.recurringId !== d.id || m.status !== 'pendente') continue;
          changes.push({ coll: 'movements', id: m.id, value: Object.assign({}, m, { type: value.kind, accountId: value.accountId, categoryId: value.categoryId, subId: value.subId, place: value.name, amount: value.amount != null ? value.amount : m.amount, updatedAt: now() }) });
        }
        const inv = St.commit(changes);
        sh.close();
        const auto = automate(true, d.id);
        toast(value.nextDate ? 'Guardado, próximo a ' + C.formatDate(value.nextDate) + '.' : 'Guardado.', { undo: auto.concat(inv) });
      },
      'r-del': async () => {
        if (!(await ask({ title: 'Apagar este recorrente?', html: `<b>${esc(ex.name)}</b> deixa de aparecer por confirmar. Os movimentos já confirmados ficam.`, ok: 'Apagar', danger: true }))) return;
        const changes = [{ coll: 'recurring', id: ex.id, value: null }];
        for (const m of S().movements) if (m.recurringId === ex.id && m.status === 'pendente') changes.push({ coll: 'movements', id: m.id, value: null });
        const inv = St.commit(changes);
        sh.close(); toast('Recorrente apagado.', { undo: inv });
      },
    });
    paint();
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
        <div class="two-col"><label class="fld emoji-f"><span>Emoji</span><input class="in" id="c-emoji" data-inp="c-emoji" value="${esc(d.emoji)}" maxlength="8"></label>
        <label class="fld"><span>Nome</span><input class="in" id="c-name" data-inp="c-name" value="${esc(d.name)}" maxlength="60"></label></div>
        <div class="emojis">${EMOJIS.map(e => `<button class="em" data-act="c-em" data-v="${e}" aria-label="Usar ${e}">${e}</button>`).join('')}</div>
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
      'c-em': el => { d.emoji = el.dataset.v; const i = sh.el.querySelector('#c-emoji'); if (i) i.value = d.emoji; },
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
      <label class="fld"><span>Juntar a</span><select class="in" data-chg="cd-t">${refs.total ? '' : '<option value="">Não juntar — só apagar</option>'}${others.map(x => `<option value="${esc(x.id)}">${esc((x.emoji ? x.emoji + ' ' : '') + x.name)}</option>`).join('')}</select></label>`);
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
      <ul class="facts"><li>O PDF é lido aqui, no teu dispositivo, e não é enviado para lado nenhum.</li><li>Antes de importar, mostro-te tudo: categorias, transferências entre as tuas contas e o que já está na app.</li><li>Movimentos de antes do saldo inicial de uma conta contam no Resumo, mas não mexem no saldo.</li></ul>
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
    let icon = '•', title, sub = [];
    if (e.kind === 'transferencia') {
      icon = '⇄';
      const other = e.counterId ? impAcc(r, e.counterId) : 'que conta?';
      title = out ? impAcc(r, r.acc) + ' → ' + other : other + ' → ' + impAcc(r, r.acc);
      const t = acc(e.counterId), f = acc(r.acc);
      sub.push(e.guess ? 'conta provável — confirma' : t && f && t.group !== f.group ? (out ? 'investido' : 'retirado do investimento') : 'transferência entre contas');
    } else if (e.kind === 'par') { icon = '⇄'; title = 'Já vem no outro extrato'; sub.push('é a mesma transferência'); }
    else if (e.kind === 'ignorar') { icon = '–'; title = e.place || r.a.raw; sub.push('não importar'); }
    else {
      const c = cat(e.categoryId);
      icon = (c && c.emoji) || '•';
      title = e.place || (c ? c.name : IMP_KIND[e.kind]);
      sub.push((e.kind === 'reembolso' ? 'reembolso, ' : '') + catLabel(e.categoryId, e.subId));
      sub.push(impAcc(r, r.acc));
    }
    if (r.dup) sub.unshift(r.dup.how === 'pendente' ? 'confirma o que estava por confirmar' : 'já está na app');
    if (r.needs) sub.unshift('escolhe a outra conta');
    const cls = e.kind === 'transferencia' || e.kind === 'par' || e.kind === 'ignorar' ? 'mute' : out ? '' : 'pos';
    return { icon, title, sub: sub.filter(Boolean).join(', '), amount: (out ? '−' : '+') + money(Math.abs(r.amount)), cls };
  }
  /** Mostra os Movimentos no mês mais recente do que acabou de entrar. */
  function showImported(rows) {
    const dates = rows.filter(r => r.include).map(r => r.date).sort();
    if (dates.length) { ui.month = C.monthKey(dates[dates.length - 1]); ui.ftype = 'todos'; ui.facc = ''; ui.fcat = ''; ui.ftag = ''; ui.q = ''; }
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
            <span class="row-main"><span class="ico">${i.svg || esc(i.icon)}</span><span class="mt"><span class="t">${esc(i.title)}</span><span class="s">${esc([C.formatDate(r.date), i.sub].filter(Boolean).join(', '))}</span>${old ? `<span class="s">Parece já estar na app: ${esc(movInfo(old).title + ', ' + C.formatDate(old.date))}</span>` : ''}</span><span class="amt num ${i.cls}"><span>${esc(i.amount)}</span>${i.where ? `<small>${esc(i.where)}</small>` : ''}</span></span></div>`;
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
          : `<p class="small warn-line">${ic('alert')}${sec.mismatch ? plural(sec.mismatch, 'valor não bate', 'valores não batem') + ' certo com o saldo do extrato — confirma esses movimentos.' : 'Não consegui conferir os saldos deste extrato.'}</p>`);
        if (sp.st.bank === 'outro') lines.push(`<p class="small warn-line">${ic('alert')}Ainda não conheço bem o formato deste banco. Confirma as datas e as descrições antes de importar.</p>`);
        lines.push(`<label class="imp-map"><span>Para a conta</span><select class="in" data-chg="imp-map" data-id="${esc(sp.uid)}">${accOpts(sp)}</select></label>`);
        if (a && sp.accountId !== 'skip') {
          const since = C.accountSince(S(), a);
          if (sp.accountId === 'new') lines.push(`<p class="muted small">Conta nova com o saldo inicial do extrato: ${esc(money(sec.opening || 0))} a ${esc(C.formatDate(sec.from))}.</p>`);
          else if (sec.to && sec.to < since) lines.push(`<p class="muted small">Anterior ao saldo inicial (${esc(C.formatDate(since))}): conta no Resumo, não mexe no saldo.</p>`);
          else if (sec.from && sec.from < since) lines.push(`<p class="muted small">Antes de ${esc(C.formatDate(since))}: conta no Resumo, não mexe no saldo.</p>`);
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
      return `<div class="imp-sec"><div class="imp-sec-h"><span class="ico">🏦</span><span class="mt"><span class="t">${esc(sp.st.bankName + ', ' + sec.label)}</span><span class="s">${esc([per, plural(n, 'movimento', 'movimentos')].filter(Boolean).join(', '))}</span></span></div>${lines.join('')}</div>`;
    };
    const rowHTML = r => {
      const i = impInfo(r);
      const lock = ['ignorar', 'par'].includes(r.eff.kind);
      return `<div class="row imp-row${r.include ? '' : ' off'}${r.needs ? ' need' : ''}">
        <button class="ck" data-act="ir-ck" data-id="${esc(r.uid)}" role="checkbox" aria-checked="${r.include}" aria-label="Importar ${esc(i.title)}" ${lock ? 'disabled' : ''}>${ic('check')}</button>
        <button class="row-main" data-act="ir-edit" data-id="${esc(r.uid)}"><span class="ico">${i.svg || esc(i.icon)}</span><span class="mt"><span class="t">${esc(i.title)}</span><span class="s">${esc(i.sub)}</span></span><span class="amt num ${i.cls}">${esc(i.amount)}</span></button></div>`;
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
        ${cats.length ? `<section class="sec"><h2>Por categoria</h2>${cats.map(r => { const c = cat(r.k); return `<div class="rank static"><span class="nm">${esc((c && c.emoji) || '•')} ${esc(c ? c.name : 'Sem categoria')}</span><span class="v num">${esc(money(r.v))}</span><span class="bar"><i style="width:${Math.max(0, (r.v / max) * 100).toFixed(1)}%"></i></span></div>`; }).join('')}</section>` : ''}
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
    if (by === 'tipo') rows = pf.types.map(t => ({ label: (ASSET_EMOJI[t.key] || '•') + ' ' + C.ASSET_LABEL[t.key], v: t.value }));
    else if (by === 'posicao') {
      rows = pf.open.map(x => ({ label: (ASSET_EMOJI[x.position.assetType] || '•') + ' ' + posLabel(x.position), v: x.value, id: x.position.id }))
        .concat(pf.accounts.filter(a => a.cash > 0).map(a => ({ label: ASSET_EMOJI.liquidez + ' Por investir, ' + a.account.name, v: a.cash })))
        .sort((a, b) => b.v - a.v);
    } else { rows = pf.accounts.filter(a => a.value > 0).map(a => ({ label: (a.account.emoji || '•') + ' ' + a.account.name, v: a.value, acc: a.account.id })).sort((a, b) => b.v - a.v); base = rows.reduce((n, r) => n + r.v, 0); }
    const max = Math.max(1, ...rows.map(r => r.v));
    const alloc = rows.map(r => `<${r.id || r.acc ? 'button' : 'div'} class="rank${r.id || r.acc ? '' : ' static'}" ${r.id ? `data-act="open-pos" data-id="${esc(r.id)}"` : r.acc ? `data-act="open-acc" data-id="${esc(r.acc)}"` : ''}><span class="nm">${esc(r.label)}</span><span class="v num">${esc(money(r.v))}</span><span class="bar"><i style="width:${Math.max(0, (r.v / max) * 100).toFixed(1)}%"></i></span><span class="meta">${esc(base ? C.formatPct(r.v / base, 1) : '')}</span></${r.id || r.acc ? 'button' : 'div'}>`).join('');
    const over = pf.accounts.filter(a => a.cash < 0);
    const posRow = x => {
      const p = x.position;
      const sub = [C.ASSET_ONE[p.assetType], accName(p.accountId), x.openDate ? 'desde ' + C.formatDate(x.openDate) : '', 'investido ' + money(x.cost)].filter(Boolean).join(', ');
      return `<button class="row" data-act="open-pos" data-id="${esc(p.id)}"><span class="ico">${esc(ASSET_EMOJI[p.assetType] || '•')}</span><span class="mt"><span class="t">${esc(posLabel(p))}</span><span class="s">${esc(sub)}</span></span><span class="amt2"><b class="num">${esc(money(x.value))}</b><small class="num ${gainCls(x.gain)}">${esc(gainTxt(x.gain, x.pct))}${x.estimated ? ', estimado' : ''}</small></span></button>`;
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
        <section class="sec"><h2>Evolução</h2>
          ${ser.length ? `<div class="legend"><span><i style="background:var(--s1)"></i>Valor</span><span><i style="background:var(--s2)"></i>Capital investido</span></div>
          <div class="fig inv-fig" id="fig-inv"><svg role="img" aria-label="Evolução do valor e do capital investido"></svg><div class="tip" hidden></div></div>
          ${!pf.lastUpdate ? `<p class="muted small inv-hint">Por agora a linha do valor segue o capital, porque ainda não atualizaste os valores. Toca em <b>Atualizar valores</b> de vez em quando (por exemplo, no fim de cada mês) e passas a ver aqui os ganhos e as perdas.</p>` : ser.length < 2 ? `<p class="muted small inv-hint">A linha começa hoje e cresce a cada dia e a cada atualização de valores.</p>` : ''}
          <details class="tbl" id="d-tabinv"><summary>Ver em tabela</summary><table><thead><tr><th>Data</th><th class="r">Valor</th><th class="r">Capital</th><th class="r">Ganho</th></tr></thead><tbody>${tableRows}</tbody></table></details>`
          : `<p class="muted">Ainda sem valores para desenhar.</p>`}
        </section>
        <section class="sec"><h2>Contas</h2><div class="rows">${pf.accounts.map(a => `<button class="row" data-act="open-acc" data-id="${esc(a.account.id)}"><span class="ico">${esc(a.account.emoji || '•')}</span><span class="mt"><span class="t">${esc(a.account.name)}</span><span class="s">${esc(['capital ' + money(a.capital), a.positions.length ? plural(a.positions.length, 'posição', 'posições') : '', a.positions.length && a.cash > 0 ? 'por investir ' + money(a.cash) : ''].filter(Boolean).join(', '))}</span></span><span class="amt2"><b class="num">${esc(money(a.value))}</b><small class="num ${gainCls(a.gain)}">${esc(gainTxt(a.gain, a.pct))}</small></span></button>`).join('')}</div></section>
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
          ${pf.closed.length ? `<details class="tbl" id="d-posclosed"><summary>Posições fechadas (${pf.closed.length})</summary><div class="rows">${pf.closed.map(x => `<button class="row" data-act="open-pos" data-id="${esc(x.position.id)}"><span class="ico">${esc(ASSET_EMOJI[x.position.assetType] || '•')}</span><span class="mt"><span class="t">${esc(posLabel(x.position))}</span><span class="s">${esc('fechada a ' + C.formatDate(x.closeDate) + ', ' + accName(x.position.accountId))}</span></span><span class="amt2"><b class="num ${gainCls(x.realized)}">${esc(money(x.realized, { sign: true }))}</b><small>realizado</small></span></button>`).join('')}</div></details>` : ''}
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
      ${list.length ? `<div class="rows">${list.map(x => `<button class="row" data-act="open-pos" data-id="${esc(x.position.id)}"><span class="ico">${esc(ASSET_EMOJI[x.position.assetType] || '•')}</span><span class="mt"><span class="t">${esc(posLabel(x.position))}</span><span class="s">${esc(C.ASSET_ONE[x.position.assetType] + ', investido ' + money(x.cost))}</span></span><span class="amt2"><b class="num">${esc(money(x.value))}</b><small class="num ${gainCls(x.gain)}">${esc(gainTxt(x.gain, x.pct))}</small></span></button>`).join('')}</div>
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
      sh.body(`<div class="acc-head"><span class="ico big">${esc(ASSET_EMOJI[p.assetType] || '•')}</span><div><p class="muted">${esc([C.ASSET_ONE[p.assetType], accName(p.accountId)].join(', '))}</p><p class="t-name">${esc(posLabel(p))}</p>
        <p class="hero-s num">${esc(x.open ? money(x.value) : 'Fechada')}</p>${x.open ? `<p class="small num ${gainCls(x.gain)}">${esc(gainTxt(x.gain, x.pct))}${x.estimated ? ', estimado' : ''}</p>` : ''}</div></div>
        ${x.open && x.estimated ? `<p class="hint">${x.valueDate ? 'Compraste ou vendeste depois da última atualização: o valor é uma estimativa até atualizares.' : 'Ainda sem valor atualizado: por agora conta o que custou.'}</p>` : ''}
        <div class="kv">${kv.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
        <div class="actions">${x.open ? `<button class="btn pri" data-act="p-upd">${ic('trend')}Atualizar valor</button><button class="btn" data-act="p-buy">${ic('plus')}Reforçar</button><button class="btn" data-act="p-sell">${ic('minus')}${p.assetType === 'robo' ? 'Retirar' : 'Vender'}</button>` : ''}<button class="btn" data-act="p-edit">${ic('edit')}Editar</button></div>
        <section class="sec"><h2>${p.assetType === 'robo' ? 'Depósitos e levantamentos' : 'Compras e vendas'}</h2><div class="rows">${lots.map(l => `<button class="row" data-act="p-lot" data-id="${esc(l.id)}"><span class="ico">${l.kind === 'compra' ? '＋' : '－'}</span><span class="mt"><span class="t">${p.assetType === 'robo' ? (l.kind === 'compra' ? 'Depósito' : 'Levantamento') : l.kind === 'compra' ? 'Compra' : 'Venda'}, ${esc(C.formatDate(l.date))}</span><span class="s">${esc(l.all && l.kind === 'venda' ? 'vendeu tudo' + (l.units ? ', ' + fmtUnits(l.units) + ' unidades' : '') : [l.units != null ? fmtUnits(l.units) + ' unidades' : '', l.price != null ? 'a ' + fmtPrice(l.price) : ''].filter(Boolean).join(' ') || (p.assetType === 'robo' ? 'robo-advisor' : 'sem preço por unidade'))}</span></span><span class="amt num ${l.kind === 'venda' ? 'pos' : ''}">${esc((l.kind === 'venda' ? '+' : '−') + money(l.amount))}</span></button>`).join('')}</div></section>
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
        <div class="fld"><span>Tipo</span><div class="chips">${C.ASSET_TYPES.map(t => chip('p-type', t, ASSET_EMOJI[t] + ' ' + C.ASSET_ONE[t], d.assetType === t)).join('')}</div></div>
        <div class="fld"><span>Conta</span><div class="chips">${accs.map(a => chip('p-acc', a.id, esc((a.emoji || '') + ' ' + a.name), d.accountId === a.id)).join('')}</div></div>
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
        if (!r) return `<label class="inv-row"><span class="ir-n"><span>${esc(a.emoji)} ${esc(a.name)}</span><small>na app: <b class="num">${esc(money(bal[a.id]))}</b></small></span><input class="in num" inputmode="decimal" autocomplete="off" data-inp="iv-val" data-id="${esc(a.id)}" value="${esc(d.vals[a.id] || '')}" placeholder="${esc(phMoney(bal[a.id]))}" aria-label="Valor atual de ${esc(a.name)}"><span class="ir-d num" id="ivd-${esc(a.id)}"></span></label>`;
        return `<div class="inv-acc"><p class="inv-acc-h"><b>${esc(a.emoji)} ${esc(a.name)}</b><small>na app: <b class="num">${esc(money(bal[a.id]))}</b></small></p>
          ${r.positions.map(x => `<label class="inv-row"><span class="ir-n"><span>${esc(posLabel(x.position))}</span><small>${esc(x.valueDate ? 'último ' + money(x.position.history.filter(h => h.date <= d.date).slice(-1)[0].value) + ' a ' + C.formatDate(x.valueDate) : 'investido ' + money(x.cost))}</small></span><input class="in num" inputmode="decimal" autocomplete="off" data-inp="iv-pos" data-id="${esc(x.position.id)}" value="${esc(d.pvals[x.position.id] || '')}" placeholder="${esc(phMoney(x.value))}" aria-label="Valor atual de ${esc(posLabel(x.position))}"><span class="ir-d num" id="ivp-${esc(x.position.id)}"></span></label>`).join('')}
          <label class="inv-row"><span class="ir-n"><span>${ASSET_EMOJI.liquidez} Por investir</span><small>dinheiro parado na conta</small></span><input class="in num" inputmode="decimal" autocomplete="off" data-inp="iv-cash" data-id="${esc(a.id)}" value="${esc(d.cash[a.id] || '')}" placeholder="${esc(phMoney(Math.max(0, r.cash)))}" aria-label="Dinheiro por investir em ${esc(a.name)}"><span class="ir-d"></span></label>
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
  function moreSheet() {
    const sh = sheet('Mais');
    sh.body(`<div class="more-grid">${['contas', 'investimentos', 'amigos', 'orcamentos', 'subscricoes', 'recorrentes', 'etiquetas', 'categorias', 'definicoes'].map(v => `<button class="more-i" data-act="go" data-v="${v}" ${ui.view === v ? 'aria-current="page"' : ''}>${ic(VIEWS[v].i)}<span>${VIEWS[v].t}</span></button>`).join('')}</div>
      <div class="actions"><button class="btn" data-act="new" data-type="transferencia">${ic('swap')}Transferir</button><button class="btn" data-act="inv-update">${ic('trend')}Atualizar investimentos</button><button class="btn" data-act="import-pdf">${ic('book')}Importar extrato</button><button class="btn" data-act="paste">${ic('edit')}Colar movimentos</button><button class="btn" data-act="export">${ic('down')}Cópia de segurança</button></div>`);
  }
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
    if (subs) toast(subs === 1 ? 'Lancei 1 cobrança de subscrição.' : `Lancei ${subs} cobranças de subscrições.`);
    if (recs) toast(recs === 1 ? 'Tens 1 movimento por confirmar.' : `Tens ${recs} movimentos por confirmar.`);
    const own = inv.filter(c => c.id === id || (c.coll === 'movements' && /^[sr]_/.test(c.id) && c.id.slice(2).startsWith(id + '_')));
    for (const c of own) if (c.coll === 'movements') byHand.add(c.id);
    return own;
  }

  // ---------------------------------------------------------------- ações globais
  const ACT = {
    go: el => { closeAll(); go(el.dataset.v); },
    more: () => moreSheet(),
    new: el => { closeAll(); const t = el.dataset.type; const preset = {}; if (el.dataset.acc) { preset.accountId = el.dataset.acc; preset.autoAcc = false; } openMov({ type: t || 'despesa', preset }); },
    'edit-mov': el => openMov({ id: el.dataset.id }),
    'skip-pend': el => skipPending(el.dataset.id),
    'new-version': () => {
      // Sem cópia local, recarregar perdia o que ainda não chegou à nuvem.
      if (!St.status.cacheOk && St.status.pending) toast('Ainda há alterações por enviar. Tenta outra vez quando o estado disser «Guardado».', { kind: 'warn' });
      else location.reload();
    },
    mprev: () => { ui.month = C.addMonths(ui.month, -1); render(false); },
    mnext: () => { ui.month = C.addMonths(ui.month, 1); render(false); },
    mtoday: () => { ui.month = C.monthKey(T()); render(false); },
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
    ftype: el => { ui.ftype = el.dataset.v; renderMain(false); },
    rk: el => { const k = el.dataset.id; ui.open[k] = !ui.open[k]; renderMain(false); },
    'open-acc': el => { closeAll(); ui.accId = el.dataset.id; if (ui.view !== 'contas') go('contas'); else render(true); },
    'back-acc': () => { ui.accId = null; render(true); },
    'edit-acc': el => openAccount(el.dataset.id),
    'new-acc': () => openAccount(null),
    'open-friend': el => openFriend(el.dataset.id),
    'new-friend': () => newFriend(),
    'edit-budget': el => openBudget(el.dataset.id),
    'new-budget': () => openBudget(null),
    'edit-sub': el => openSubscription(el.dataset.id),
    'new-sub': () => openSubscription(null),
    'edit-rec': el => openRecurring(el.dataset.id),
    'new-rec': () => openRecurring(null),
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
    q: el => { ui.q = el.value; const box = $('#mlist'); if (box) box.innerHTML = movListHTML(); },
  };
  const CHG = {
    facc: el => { ui.facc = el.value; renderMain(false); },
    fcat: el => { ui.fcat = el.value; renderMain(false); },
    ftag: el => { ui.ftag = el.value; renderMain(false); },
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
    const typing = e.target.closest('input, textarea, select, [contenteditable]');
    if (!typing && !stack.length && !e.metaKey && !e.ctrlKey && !e.altKey && S()) {
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openMov({}); }
      else if (e.key === 't' || e.key === 'T') { e.preventDefault(); openMov({ type: 'transferencia' }); }
    }
  });

  // ---------------------------------------------------------------- arranque
  ui.view = readHash();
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

