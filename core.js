/* Caderno de Despesas — núcleo de cálculo (sem interface).
   Todos os valores são cêntimos inteiros. Datas no formato AAAA-MM-DD. */
(function (root) {
  'use strict';

  const VERSION = 1;
  const COLLS = ['accounts', 'categories', 'friends', 'rules', 'budgets', 'recurring', 'subscriptions', 'tags', 'positions', 'cards', 'movements'];
  const META_COLLS = COLLS.filter(c => c !== 'movements');
  const TYPES = ['despesa', 'receita', 'transferencia', 'reembolso', 'divida', 'acerto'];
  const DEBT_TYPES = ['emprestei', 'devolveram', 'pedi', 'devolvi', 'jamedevia', 'jalhedevia'];
  const OLD_DEBTS = ['jamedevia', 'jalhedevia'];   // dívidas de antes da app: não mexem em nenhuma conta
  const TYPE_LABEL = { despesa: 'Despesa', receita: 'Receita', transferencia: 'Transferência', reembolso: 'Reembolso', divida: 'Dívida', acerto: 'Acerto de saldo' };
  const DEBT_LABEL = { emprestei: 'Emprestei', devolveram: 'Devolveram-me', pedi: 'Pedi emprestado', devolvi: 'Devolvi', jamedevia: 'Já me devia', jalhedevia: 'Já lhe devia' };
  /** +1: o amigo fica a dever-me mais; −1: fica a dever-me menos (ou passo eu a dever). */
  const DEBT_SIGN = { emprestei: 1, devolvi: 1, jamedevia: 1, devolveram: -1, pedi: -1, jalhedevia: -1 };
  const FOOD_CATEGORIES = ['c_alimentacao', 'c_restauracao'];

  // ---------------------------------------------------------------- utilidades
  const isInt = Number.isInteger;
  const pad2 = n => String(n).padStart(2, '0');
  const clone = o => JSON.parse(JSON.stringify(o));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const byOrder = (a, b) => (a.order - b.order) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

  function toInt(v, def) {
    if (v === null || v === undefined || v === '') return def;
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : def;
  }
  function str(v, max) { return v == null ? '' : String(v).slice(0, max || 200); }
  function idOrNull(v) { return v == null || v === '' ? null : String(v); }

  function stripAccents(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function slug(s) { return stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  /** Chave para comparar sítios: sem acentos, minúsculas, só letras e números. */
  function placeKey(s) { return stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

  let uidCounter = 0;
  function uid(prefix) {
    uidCounter = (uidCounter + 1) % 1296;
    return (prefix || 'id') + '_' + Date.now().toString(36) + uidCounter.toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 6);
  }

  // ---------------------------------------------------------------- dinheiro
  /** Converte texto ("12,50", "1.234,56", "7.5 €") em cêntimos. Devolve null se não for válido. */
  function parseMoney(input) {
    if (input == null) return null;
    if (typeof input === 'number') return Number.isFinite(input) ? Math.round(input * 100) : null;
    let s = String(input).replace(/[\s  ]/g, '').replace(/€|eur/gi, '');
    if (!s) return null;
    let neg = false;
    if (/^[-−]/.test(s)) { neg = true; s = s.slice(1); } else if (s[0] === '+') s = s.slice(1);
    if (!/^[0-9.,]+$/.test(s)) return null;
    const lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
    let intPart, frac = '';
    if (lastComma >= 0 && lastDot >= 0) {
      const dec = Math.max(lastComma, lastDot);
      const thou = dec === lastComma ? '.' : ',';
      const head = s.slice(0, dec);
      if (head.indexOf(dec === lastComma ? ',' : '.') >= 0) return null;
      const groups = head.split(thou);
      if (groups.length > 1 && !groups.slice(1).every(g => g.length === 3)) return null;
      intPart = groups.join('');
      frac = s.slice(dec + 1);
    } else if (lastComma >= 0 || lastDot >= 0) {
      const sep = lastComma >= 0 ? ',' : '.';
      const parts = s.split(sep);
      if (parts.length > 2) {
        if (!parts.slice(1).every(p => p.length === 3)) return null;
        intPart = parts.join('');
      } else if (sep === '.' && parts[1].length === 3 && parts[0] !== '' && parts[0] !== '0') {
        intPart = parts[0] + parts[1]; // "1.234" lê-se 1234 (milhares, como em Portugal)
      } else { intPart = parts[0]; frac = parts[1]; }
    } else intPart = s;
    if (intPart === '') intPart = '0';
    if (!/^\d+$/.test(intPart) || !/^\d*$/.test(frac) || frac.length > 2) return null;
    const cents = parseInt(intPart, 10) * 100 + parseInt((frac + '00').slice(0, 2), 10);
    if (!Number.isSafeInteger(cents)) return null;
    return neg ? -cents : cents;
  }

  /**
   * Pesquisa por montante: "42" encontra 42,00 a 42,99, "42,3" encontra 42,30 a 42,39 e "42,35" só 42,35.
   * Devolve null se o texto não for um valor.
   */
  function amountMatcher(text) {
    const s = String(text || '').replace(/[\s  ]/g, '').replace(/€|eur$/gi, '').replace(/^[-−+]/, '');
    if (!/^\d/.test(s)) return null;
    const lo = parseMoney(s);
    if (lo == null) return null;
    const dec = (s.match(/[.,](\d{0,2})$/) || ['', ''])[1].length;
    const hi = lo + [99, 9, 0][dec];
    return cents => cents != null && Math.abs(cents) >= lo && Math.abs(cents) <= hi;
  }

  /** Formata cêntimos como "1.234,56 €" (sinal opcional). */
  function formatMoney(cents, opts) {
    if (cents == null || !Number.isFinite(cents)) return '—';
    const o = opts || {};
    const abs = Math.abs(Math.round(cents));
    const euros = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const body = euros + ',' + pad2(abs % 100) + (o.noSymbol ? '' : ' €');
    const sign = cents < 0 ? '−' : (o.sign && cents > 0 ? '+' : '');
    return sign + body;
  }
  /** Para pôr num campo de texto: "12,50" (sem símbolo nem separador de milhares). */
  function moneyInput(cents) {
    if (cents == null) return '';
    const abs = Math.abs(cents);
    return (cents < 0 ? '-' : '') + Math.floor(abs / 100) + ',' + pad2(abs % 100);
  }
  /** Valor curto para eixos de gráfico: "850 €", "1,2 mil €". */
  function formatCompact(cents) {
    const e = Math.round(cents / 100);
    if (Math.abs(e) < 1000) return e + ' €';
    const k = e / 1000;
    const t = (Math.abs(k) >= 10 ? Math.round(k) : Math.round(k * 10) / 10).toString().replace('.', ',');
    return t + ' mil €';
  }
  function formatPct(ratio, digits) {
    if (ratio == null || !Number.isFinite(ratio)) return '—';
    const v = ratio * 100;
    return (digits ? v.toFixed(digits) : String(Math.round(v))).replace('.', ',').replace(/^-/, '−') + '%';
  }

  // ---------------------------------------------------------------- datas
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  function toISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayISO(now) { return toISO(now instanceof Date ? now : new Date(now == null ? Date.now() : now)); }
  function parseISO(s) { const p = s.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function isISODate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const { y, m, d } = parseISO(s);
    return y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
  }
  function addDays(iso, n) {
    const { y, m, d } = parseISO(iso);
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
  }
  function daysBetween(a, b) {
    const A = parseISO(a), B = parseISO(b);
    return Math.round((Date.UTC(B.y, B.m - 1, B.d) - Date.UTC(A.y, A.m - 1, A.d)) / 86400000);
  }
  function monthKey(iso) { return iso.slice(0, 7); }
  function monthStart(key) { return key + '-01'; }
  function monthEnd(key) { const p = key.split('-'); return key + '-' + pad2(daysInMonth(+p[0], +p[1])); }
  function addMonths(key, n) {
    const p = key.split('-');
    const total = (+p[0]) * 12 + (+p[1] - 1) + n;
    return Math.floor(total / 12) + '-' + pad2((total % 12 + 12) % 12 + 1);
  }
  function formatDate(iso) { if (!iso) return '—'; const { y, m, d } = parseISO(iso); return pad2(d) + '/' + pad2(m) + '/' + y; }
  function formatDateShort(iso) { const { m, d } = parseISO(iso); return pad2(d) + '/' + pad2(m); }
  function formatMonth(key) { const p = key.split('-'); return MESES[+p[1] - 1] + ' de ' + p[0]; }
  function monthName(key) { return MESES[+key.split('-')[1] - 1]; }
  function monthShort(key) { return MESES_CURTOS[+key.split('-')[1] - 1]; }
  function weekday(iso) { const { y, m, d } = parseISO(iso); return DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; }
  function formatDayHeader(iso) { const { m, d } = parseISO(iso); const w = weekday(iso); return w[0].toUpperCase() + w.slice(1) + ', ' + d + ' de ' + MESES[m - 1]; }

  // ---------------------------------------------------------------- recorrência
  function occurrenceInMonth(key, day) { const p = key.split('-'); return key + '-' + pad2(Math.min(day, daysInMonth(+p[0], +p[1]))); }
  const STEP = { semanal: 7, quinzenal: 14 };   // as que contam dias em vez de meses
  const PERIOD_LABEL = { semanal: 'Semanal', quinzenal: 'De 2 em 2 semanas', mensal: 'Mensal', anual: 'Anual' };
  const PER_YEAR = { semanal: 52, quinzenal: 26, mensal: 12, anual: 1 };
  /** Primeira data de cobrança igual ou posterior a `fromISO`. rule = {period, day, month, anchor} */
  function firstOccurrence(fromISO, rule) {
    if (!rule || !rule.day || !isISODate(fromISO)) return null;
    const step = STEP[rule.period];
    if (step) {
      // de 7 em 7 ou de 14 em 14 dias, a contar da data de referência (anchor = startDate da subscrição)
      if (!isISODate(rule.anchor)) return null;
      if (fromISO <= rule.anchor) return rule.anchor;
      return addDays(rule.anchor, Math.ceil(daysBetween(rule.anchor, fromISO) / step) * step);
    }
    if (rule.period === 'anual') {
      const y = parseISO(fromISO).y;
      for (let yy = y; yy <= y + 1; yy++) {
        const d = occurrenceInMonth(yy + '-' + pad2(rule.month || 1), rule.day);
        if (d >= fromISO) return d;
      }
      return null;
    }
    const k = monthKey(fromISO);
    const d = occurrenceInMonth(k, rule.day);
    return d >= fromISO ? d : occurrenceInMonth(addMonths(k, 1), rule.day);
  }
  /** Ocorrência seguinte a uma data de cobrança. */
  function nextOccurrence(iso, rule) {
    if (STEP[rule.period]) return addDays(iso, STEP[rule.period]);
    if (rule.period === 'anual') return occurrenceInMonth((parseISO(iso).y + 1) + '-' + pad2(rule.month || 1), rule.day);
    return occurrenceInMonth(addMonths(monthKey(iso), 1), rule.day);
  }
  function ruleOf(item) { return { period: item.period, day: item.day, month: item.month, anchor: item.startDate }; }

  // ---------------------------------------------------------------- normalização
  function normSettings(s) {
    s = s && typeof s === 'object' ? s : {};
    return {
      theme: ['auto', 'claro', 'escuro'].includes(s.theme) ? s.theme : 'auto',
      defaultAccount: typeof s.defaultAccount === 'string' && s.defaultAccount ? s.defaultAccount : 'auto',
      fallbackAccount: typeof s.fallbackAccount === 'string' && s.fallbackAccount ? s.fallbackAccount : 'acc_corrente',
      startDate: isISODate(s.startDate) ? s.startDate : '2026-12-01',
      lastBackupAt: toInt(s.lastBackupAt, null),
      budgetWarnPct: clamp(toInt(s.budgetWarnPct, 80), 1, 100),
      fx: normFx(s.fx),
      importMap: normImportMap(s.importMap),
      importHolders: Array.isArray(s.importHolders) ? [...new Set(s.importHolders.map(x => str(x, 80).trim()).filter(Boolean))].slice(0, 4) : [],
      updatedAt: toInt(s.updatedAt, 0),
    };
  }
  /** Para cada extrato importado, a conta da app onde vai (ou «skip»). */
  function normImportMap(m) {
    const out = {};
    if (m && typeof m === 'object' && !Array.isArray(m)) for (const k of Object.keys(m).slice(0, 40)) { const v = m[k]; if (typeof v === 'string' && v && v.length <= 80 && k.length <= 80) out[k] = v; }
    return out;
  }
  function normFx(fx) {
    const out = {};
    if (fx && typeof fx === 'object') for (const k of Object.keys(fx)) { const v = Number(fx[k]); if (/^[A-Z]{3}$/.test(k) && Number.isFinite(v) && v > 0) out[k] = Math.round(v * 1e6) / 1e6; }
    return out;
  }
  function normAccount(a) {
    if (!a || typeof a !== 'object' || !a.id) return null;
    return {
      id: String(a.id), name: str(a.name, 60) || 'Conta', emoji: str(a.emoji, 16),
      group: a.group === 'invest' ? 'invest' : 'dia', initial: toInt(a.initial, 0),
      order: toInt(a.order, 0), archived: a.archived === true, meal: a.meal === true,
      costBasis: a.group === 'invest' ? toInt(a.costBasis, null) : null, since: isISODate(a.since) ? a.since : null,
      ibans: Array.isArray(a.ibans) ? [...new Set(a.ibans.map(x => String(x).replace(/\s/g, '').toUpperCase().slice(-8)).filter(x => /^[A-Z0-9]{8}$/.test(x)))].slice(0, 6) : [],
      updatedAt: toInt(a.updatedAt, 0),
    };
  }
  /** Condições de um cartão de crédito (o id é o da conta). Ficam fora da conta porque uma versão antiga da app as apagava ao regravá-la; para ela o cartão é só uma conta com saldo negativo. */
  function normCard(c) {
    if (!c || typeof c !== 'object' || !c.id) return null;
    const limit = toInt(c.limit, null);
    return {
      id: String(c.id), limit: limit > 0 ? limit : null, closeDay: clamp(toInt(c.closeDay, 20), 1, 31), payDay: clamp(toInt(c.payDay, 10), 1, 31),
      payFrom: idOrNull(c.payFrom), payPct: clamp(toInt(c.payPct, 100), 1, 100), nextDate: isISODate(c.nextDate) ? c.nextDate : null, updatedAt: toInt(c.updatedAt, 0),
    };
  }
  function normCategory(c) {
    if (!c || typeof c !== 'object' || !c.id) return null;
    const subs = [], seen = new Set();
    for (const s of (Array.isArray(c.subs) ? c.subs : [])) {
      if (!s || !s.id || seen.has(String(s.id))) continue;
      seen.add(String(s.id));
      subs.push({ id: String(s.id), name: str(s.name, 60) || 'Subcategoria' });
    }
    return {
      id: String(c.id), kind: c.kind === 'receita' ? 'receita' : 'despesa', name: str(c.name, 60) || 'Categoria',
      emoji: str(c.emoji, 16), order: toInt(c.order, 0), subs, updatedAt: toInt(c.updatedAt, 0),
    };
  }
  function normFriend(f) {
    if (!f || typeof f !== 'object' || !f.id) return null;
    return { id: String(f.id), name: str(f.name, 60) || 'Amigo', updatedAt: toInt(f.updatedAt, 0) };
  }
  function normRule(r) {
    if (!r || typeof r !== 'object' || !r.id) return null;
    return { id: String(r.id), pattern: str(r.pattern, 60), categoryId: idOrNull(r.categoryId), subId: idOrNull(r.subId), updatedAt: toInt(r.updatedAt, 0) };
  }
  function normBudget(b) {
    if (!b || typeof b !== 'object' || !b.id) return null;
    const amt = toInt(b.amount, null);
    return { id: String(b.id), categoryId: idOrNull(b.categoryId), subId: idOrNull(b.subId), period: b.period === 'anual' ? 'anual' : 'mensal', amount: amt != null && amt > 0 ? amt : null, updatedAt: toInt(b.updatedAt, 0) };
  }
  function normRecurring(r) {
    if (!r || typeof r !== 'object' || !r.id) return null;
    const amt = toInt(r.amount, null), day = toInt(r.day, null);
    return {
      id: String(r.id), name: str(r.name, 60) || 'Recorrente', kind: ['despesa', 'transferencia'].includes(r.kind) ? r.kind : 'receita',
      amount: amt != null && amt > 0 ? amt : null, day: day != null && day >= 1 && day <= 31 ? day : null,
      accountId: idOrNull(r.accountId), categoryId: idOrNull(r.categoryId), subId: idOrNull(r.subId),
      toAccountId: r.kind === 'transferencia' ? idOrNull(r.toAccountId) : null, auto: r.auto === true,
      period: PER_YEAR[r.period] ? r.period : 'mensal', month: clamp(toInt(r.month, 1), 1, 12), startDate: isISODate(r.startDate) ? r.startDate : null,
      active: r.active !== false, nextDate: isISODate(r.nextDate) ? r.nextDate : null, updatedAt: toInt(r.updatedAt, 0),
    };
  }
  function normSubscription(s) {
    if (!s || typeof s !== 'object' || !s.id) return null;
    const fx = /^[A-Z]{3}$/.test(s.fxCurrency || '') && s.fxCurrency !== 'EUR' && toInt(s.fxAmount, null) > 0;
    return {
      id: String(s.id), name: str(s.name, 60) || 'Subscrição', amount: Math.max(0, toInt(s.amount, 0)),
      period: PER_YEAR[s.period] ? s.period : 'mensal', day: clamp(toInt(s.day, 1), 1, 31), month: clamp(toInt(s.month, 1), 1, 12),
      accountId: idOrNull(s.accountId), categoryId: idOrNull(s.categoryId), subId: idOrNull(s.subId),
      status: ['ativa', 'pausada', 'cancelada'].includes(s.status) ? s.status : 'ativa', confirm: s.confirm === true,
      startDate: isISODate(s.startDate) ? s.startDate : null, nextDate: isISODate(s.nextDate) ? s.nextDate : null,
      fxCurrency: fx ? s.fxCurrency : null, fxAmount: fx ? toInt(s.fxAmount, null) : null,   // cobrada noutra moeda: `amount` é só a estimativa em euros
      updatedAt: toInt(s.updatedAt, 0),
    };
  }
  /** O que as versões antigas da app liam mal (uma semanal passava a mensal, por exemplo) é gravado à parte, numa gaveta que elas não abrem (store.js). */
  const DRAWERS = {
    subscriptions: { name: 'fixas', holds: s => s.period === 'semanal' || s.confirm },
    recurring: { name: 'repetidas', holds: r => r.period !== 'mensal' || r.auto || r.kind === 'transferencia' },
  };
  function normTag(t) {
    if (!t || typeof t !== 'object' || !t.id) return null;
    return { id: String(t.id), name: str(t.name, 40).trim() || 'Etiqueta', archived: t.archived === true, updatedAt: toInt(t.updatedAt, 0) };
  }
  // ---- posições de investimento (ETFs, ações, cripto…): compras e vendas, e o valor de cada vez que atualizas
  const ASSET_TYPES = ['etf', 'acao', 'cripto', 'obrigacao', 'fundo', 'ppr', 'robo', 'outro'];
  const ASSET_LABEL = { etf: 'ETF', acao: 'Ações', cripto: 'Cripto', obrigacao: 'Obrigações', fundo: 'Fundos', ppr: 'PPR', robo: 'Robo-advisor', outro: 'Outros', liquidez: 'Por investir' };
  const ASSET_ONE = { etf: 'ETF', acao: 'Ação', cripto: 'Cripto', obrigacao: 'Obrigação', fundo: 'Fundo', ppr: 'PPR', robo: 'Robo-advisor', outro: 'Outro' };
  const posNum = (v, dp) => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? +n.toFixed(dp) : null; };
  function normLot(l) {
    if (!l || typeof l !== 'object') return null;
    const kind = l.kind === 'venda' ? 'venda' : 'compra';
    const amount = Math.abs(toInt(l.amount, 0));
    if (!amount && !(kind === 'venda' && l.all === true)) return null;
    return { id: idOrNull(l.id) || uid('lot'), kind, date: isISODate(l.date) ? l.date : todayISO(), amount, units: posNum(l.units, 8), price: posNum(l.price, 6), all: kind === 'venda' && l.all === true, at: toInt(l.at, 0) };
  }
  function normPosition(p) {
    if (!p || typeof p !== 'object' || !p.id) return null;
    const lots = (Array.isArray(p.lots) ? p.lots : []).map(normLot).filter(Boolean)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.kind === b.kind ? 0 : a.kind === 'compra' ? -1 : 1))).slice(0, 400);
    const byDate = new Map();
    for (const h of Array.isArray(p.history) ? p.history : []) if (h && isISODate(h.date) && Number.isFinite(+h.value) && +h.value >= 0) byDate.set(h.date, { value: Math.round(+h.value), at: toInt(h.at, 0) });
    const history = [...byDate].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, h]) => ({ date, value: h.value, at: h.at })).slice(-240);
    return {
      id: String(p.id), name: str(p.name, 60).trim() || 'Posição', ticker: str(p.ticker, 16).trim().toUpperCase() || null,
      assetType: ASSET_TYPES.includes(p.assetType) ? p.assetType : 'outro', accountId: idOrNull(p.accountId),
      lots, history, note: str(p.note, 200), order: toInt(p.order, 0), updatedAt: toInt(p.updatedAt, 0),
    };
  }
  function normSplit(s) {
    if (!s || typeof s !== 'object' || !s.friendId) return null;
    return { friendId: String(s.friendId), amount: Math.max(0, toInt(s.amount, 0)), paid: s.paid === true, paymentId: s.paid === true ? idOrNull(s.paymentId) : null };
  }
  /** Um movimento tem sempre todos os campos (vazios a null), para a gravação por partes nunca deixar restos. */
  function normMovement(m) {
    if (!m || typeof m !== 'object' || !m.id || !TYPES.includes(m.type) || !isISODate(m.date)) return null;
    const type = m.type;
    const status = m.status === 'pendente' ? 'pendente' : 'ok';
    let amount = toInt(m.amount, null);
    if (amount == null && status === 'ok') amount = 0;
    if (type !== 'acerto' && amount != null) amount = Math.abs(amount);
    return {
      id: String(m.id), type, status, date: m.date,
      accountId: type === 'divida' && OLD_DEBTS.includes(m.debtType) ? null : idOrNull(m.accountId),
      toAccountId: type === 'transferencia' ? idOrNull(m.toAccountId) : null,
      amount,
      categoryId: ['despesa', 'receita', 'reembolso'].includes(type) ? idOrNull(m.categoryId) : null,
      subId: ['despesa', 'receita', 'reembolso'].includes(type) ? idOrNull(m.subId) : null,
      place: str(m.place, 80).trim(), note: str(m.note, 300).trim(),
      splits: type === 'despesa' && Array.isArray(m.splits) ? m.splits.map(normSplit).filter(Boolean) : [],
      paidByFriendId: type === 'despesa' ? idOrNull(m.paidByFriendId) : null,
      friendId: type === 'divida' ? idOrNull(m.friendId) : null,
      debtType: type === 'divida' && DEBT_TYPES.includes(m.debtType) ? m.debtType : null,
      linkedId: idOrNull(m.linkedId),
      target: type === 'acerto' ? toInt(m.target, null) : null,
      recurringId: idOrNull(m.recurringId), subscriptionId: idOrNull(m.subscriptionId),
      tags: Array.isArray(m.tags) ? [...new Set(m.tags.filter(x => x != null && x !== '').map(String))].slice(0, 12) : [],
      importKey: m.importKey ? str(m.importKey, 160) : null,
      fxCurrency: typeof m.fxCurrency === 'string' && /^[A-Z]{3}$/.test(m.fxCurrency) && m.fxCurrency !== 'EUR' && toInt(m.fxAmount, null) > 0 ? m.fxCurrency : null,
      fxAmount: typeof m.fxCurrency === 'string' && /^[A-Z]{3}$/.test(m.fxCurrency) && m.fxCurrency !== 'EUR' && toInt(m.fxAmount, null) > 0 ? toInt(m.fxAmount, null) : null,
      createdAt: toInt(m.createdAt, 0), updatedAt: toInt(m.updatedAt, 0),
    };
  }
  const NORM = { accounts: normAccount, categories: normCategory, friends: normFriend, rules: normRule, budgets: normBudget, recurring: normRecurring, subscriptions: normSubscription, tags: normTag, positions: normPosition, cards: normCard, movements: normMovement };

  /** Aceita listas ou mapas por id; ignora entradas vazias; nunca inventa dados. */
  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Os dados não têm o formato esperado.');
    const s = { version: VERSION, settings: normSettings(raw.settings) };
    for (const c of COLLS) {
      const src = raw[c];
      const arr = Array.isArray(src) ? src : (src && typeof src === 'object' ? Object.keys(src).map(k => src[k]) : []);
      const seen = new Map();
      for (const e of arr) {
        const n = NORM[c](e);
        if (!n) continue;
        const prev = seen.get(n.id);
        if (!prev || n.updatedAt >= prev.updatedAt) seen.set(n.id, n);
      }
      s[c] = [...seen.values()];
    }
    s.accounts.sort(byOrder);
    s.categories.sort(byOrder);
    s.movements.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt));
    return s;
  }

  // ---------------------------------------------------------------- estado inicial
  const DEFAULT_ACCOUNTS = [
    { id: 'acc_corrente', name: 'Conta à ordem', emoji: '🏦', group: 'dia', initial: 0 },
    { id: 'acc_refeicao', name: 'Cartão Refeição', emoji: '🍽️', group: 'dia', initial: 0, meal: true },
    { id: 'acc_cash', name: 'Dinheiro', emoji: '💶', group: 'dia', initial: 0 },
  ];
  const DEFAULT_CATEGORIES = [
    ['despesa', 'alimentacao', '🛒', 'Alimentação', ['Supermercado', 'Mercearia/Padaria']],
    ['despesa', 'restauracao', '🍽️', 'Restauração', ['Almoço no trabalho', 'Refeições fora', 'Take-away/Entregas', 'Cafés e snacks']],
    ['despesa', 'vida-social', '🍻', 'Vida social', ['Saídas/Bares', 'Eventos/Concertos', 'Cinema/Cultura']],
    ['despesa', 'transporte', '🚗', 'Transporte', ['Combustível', 'Portagens/Via Verde', 'Estacionamento', 'Seguro', 'IUC', 'Manutenção/Inspeção', 'TVDE', 'Transportes públicos']],
    ['despesa', 'desporto', '🚴', 'Desporto', ['Inscrições em provas', 'Bicicleta', 'Equipamento e vestuário', 'Nutrição e suplementos', 'Piscina/Ginásio', 'Viagens para provas', 'Fisioterapia/Massagens']],
    ['despesa', 'viagens', '✈️', 'Viagens', ['Voos/Transportes', 'Alojamento', 'Comida', 'Atividades']],
    ['despesa', 'subscricoes', '📱', 'Subscrições', ['Streaming', 'Apps/Software', 'Telemóvel', 'Plataformas de treino']],
    ['despesa', 'formacao', '🎓', 'Formação', ['Cursos', 'Certificações', 'Livros']],
    ['despesa', 'saude', '🩺', 'Saúde', ['Consultas', 'Farmácia', 'Dentista/Óculos']],
    ['despesa', 'cuidados', '💈', 'Cuidados pessoais', ['Barbeiro', 'Higiene/Cosmética']],
    ['despesa', 'compras', '🛍️', 'Compras', ['Roupa', 'Tecnologia', 'Quarto/Casa', 'Outros']],
    ['despesa', 'presentes', '🎁', 'Presentes', ['Aniversários', 'Natal', 'Outros']],
    ['despesa', 'taxas', '🏦', 'Taxas e impostos', ['Comissões', 'IRS', 'Multas']],
    ['despesa', 'outros', '❓', 'Outros', []],
    ['receita', 'ordenado', '💼', 'Ordenado', []],
    ['receita', 'subsidio', '🍽️', 'Subsídio de refeição', []],
    ['receita', 'premios', '🎯', 'Prémios/Bónus', []],
    ['receita', 'juros', '💸', 'Juros', []],
    ['receita', 'vendas', '📦', 'Vendas', []],
    ['receita', 'ofertas', '🎁', 'Ofertas recebidas', []],
    ['receita', 'irs', '🧾', 'Reembolso de IRS', []],
    ['receita', 'outras-receitas', '❓', 'Outras', []],
  ];
  const DEFAULT_RULES = [
    ['Continente', 'alimentacao', 'Supermercado'], ['Pingo Doce', 'alimentacao', 'Supermercado'], ['Lidl', 'alimentacao', 'Supermercado'],
    ['Aldi', 'alimentacao', 'Supermercado'], ['Mercadona', 'alimentacao', 'Supermercado'], ['Auchan', 'alimentacao', 'Supermercado'],
    ['Intermarché', 'alimentacao', 'Supermercado'], ['Minipreço', 'alimentacao', 'Supermercado'],
    ['Galp', 'transporte', 'Combustível'], ['BP', 'transporte', 'Combustível'], ['Repsol', 'transporte', 'Combustível'],
    ['Prio', 'transporte', 'Combustível'], ['Cepsa', 'transporte', 'Combustível'], ['Shell', 'transporte', 'Combustível'],
    ['Uber', 'transporte', 'TVDE'], ['Bolt', 'transporte', 'TVDE'], ['Via Verde', 'transporte', 'Portagens/Via Verde'],
    ['Uber Eats', 'restauracao', 'Take-away/Entregas'], ['Bolt Food', 'restauracao', 'Take-away/Entregas'], ['Glovo', 'restauracao', 'Take-away/Entregas'],
  ];

  function defaultState(now) {
    now = now || Date.now();
    const s = { version: VERSION, settings: normSettings({ updatedAt: now, startDate: todayISO(new Date(now)) }) };
    s.accounts = DEFAULT_ACCOUNTS.map((a, i) => normAccount(Object.assign({}, a, { order: i, updatedAt: now })));
    s.categories = DEFAULT_CATEGORIES.map(([kind, key, emoji, name, subs], i) => normCategory({
      id: 'c_' + key, kind, emoji, name, order: i, updatedAt: now, subs: subs.map(n => ({ id: key + '_' + slug(n), name: n })),
    }));
    s.friends = [];
    s.rules = DEFAULT_RULES.map(([pattern, key, sub]) => normRule({ id: 'rule_' + slug(pattern), pattern, categoryId: 'c_' + key, subId: sub ? key + '_' + slug(sub) : null, updatedAt: now }));
    s.budgets = ['restauracao', 'vida-social', 'compras', 'desporto'].map(k => normBudget({ id: 'b_' + k, categoryId: 'c_' + k, amount: null, updatedAt: now }));
    s.recurring = [
      normRecurring({ id: 'r_ordenado', name: 'Ordenado', kind: 'receita', accountId: 'acc_corrente', categoryId: 'c_ordenado', updatedAt: now }),
      normRecurring({ id: 'r_subsidio', name: 'Subsídio de refeição', kind: 'receita', accountId: 'acc_refeicao', categoryId: 'c_subsidio', updatedAt: now }),
    ];
    s.subscriptions = [];
    s.tags = [];
    s.positions = [];
    s.cards = [];
    s.movements = [];
    return s;
  }

  // ---------------------------------------------------------------- alterações
  /** Aplica alterações [{coll, id, value|null}] ou {coll:'settings', value} e devolve um estado novo. */
  function applyChanges(state, changes) {
    const s = Object.assign({}, state);
    const touched = {};
    for (const ch of changes) {
      if (ch.coll === 'settings') { s.settings = normSettings(ch.value); continue; }
      if (!NORM[ch.coll]) throw new Error('Coleção desconhecida: ' + ch.coll);
      if (!touched[ch.coll]) { s[ch.coll] = s[ch.coll].slice(); touched[ch.coll] = true; }
      const arr = s[ch.coll];
      const i = arr.findIndex(e => e.id === ch.id);
      if (ch.value == null) { if (i >= 0) arr.splice(i, 1); continue; }
      const v = NORM[ch.coll](ch.value);
      if (!v) continue;
      if (i >= 0) arr[i] = v; else arr.push(v);
    }
    if (touched.accounts) s.accounts.sort(byOrder);
    if (touched.categories) s.categories.sort(byOrder);
    return s;
  }
  /** Alterações que desfazem `changes` (para o botão Anular). */
  function inverseChanges(state, changes) {
    const inv = [];
    let cur = state;
    for (const ch of changes) {
      if (ch.coll === 'settings') inv.unshift({ coll: 'settings', value: cur.settings });
      else inv.unshift({ coll: ch.coll, id: ch.id, value: cur[ch.coll].find(e => e.id === ch.id) || null });
      cur = applyChanges(cur, [ch]);
    }
    return inv;
  }

  // ---------------------------------------------------------------- cálculos
  function myShare(m) {
    if (m.type !== 'despesa') return 0;
    let s = 0;
    for (const x of m.splits) s += x.amount;
    return (m.amount || 0) - s;
  }
  function equalSplit(total, nFriends) {
    if (!nFriends || nFriends < 0) return { each: 0, mine: total };
    const each = Math.floor(total / (nFriends + 1));
    return { each, mine: total - each * nFriends };
  }
  /** Efeito de um movimento em cada conta: [[contaId, cêntimos]]. Pendentes não contam. */
  function accountDeltas(m) {
    if (m.status === 'pendente') return [];
    const a = m.amount || 0;
    switch (m.type) {
      case 'despesa': return m.accountId ? [[m.accountId, -a]] : [];
      case 'receita': case 'reembolso': return [[m.accountId, a]];
      case 'transferencia': return [[m.accountId, -a], [m.toAccountId, a]];
      case 'divida': return OLD_DEBTS.includes(m.debtType) || !m.accountId ? [] : [[m.accountId, (m.debtType === 'emprestei' || m.debtType === 'devolvi') ? -a : a]];
      case 'acerto': return [[m.accountId, a]];
    }
    return [];
  }
  /** Data do saldo inicial de uma conta: o que vem antes já está dentro desse saldo. */
  function accountSince(state, a) { return (a && a.since) || (state.settings && state.settings.startDate) || '0000-00-00'; }
  /** Saldos de todas as contas, contando movimentos até `asOf` (inclusive).
      Movimentos anteriores ao saldo inicial da conta contam no Resumo, mas não mexem no saldo. */
  function balances(state, asOf, excludeId) {
    const b = {}, since = {};
    for (const a of state.accounts) { b[a.id] = a.initial; since[a.id] = accountSince(state, a); }
    for (const m of state.movements) {
      if ((asOf && m.date > asOf) || m.id === excludeId) continue;
      for (const [id, d] of accountDeltas(m)) if (id in b && m.date >= since[id]) b[id] += d;
    }
    return b;
  }
  /** Movimentos que não contam no saldo de uma conta por serem anteriores ao saldo inicial. */
  function beforeStart(state, m) {
    return accountDeltas(m).some(([id]) => { const a = state.accounts.find(x => x.id === id); return a && m.date < accountSince(state, a); });
  }
  function balanceSummary(state, asOf) {
    const b = balances(state, asOf);
    let dia = 0, invest = 0;
    for (const a of state.accounts) { if (a.group === 'invest') invest += b[a.id]; else dia += b[a.id]; }
    return { byAccount: b, dia, invest, total: dia + invest };
  }

  /** Totais de um período [start, end]. gasto = parte própria das despesas − reembolsos. */
  function periodTotals(state, start, end) {
    const group = {};
    for (const a of state.accounts) group[a.id] = a.group;
    const r = { spent: 0, expenses: 0, refunds: 0, income: 0, invested: 0, investVar: 0, adjust: 0, count: 0, owedFromSplits: 0, byCat: {}, incomeByCat: {}, byPlace: {} };
    for (const m of state.movements) {
      if (m.status === 'pendente' || m.date < start || m.date > end) continue;
      r.count++;
      if (m.type === 'despesa' || m.type === 'reembolso') {
        const v = m.type === 'despesa' ? myShare(m) : -(m.amount || 0);
        r.spent += v;
        if (m.type === 'despesa') { r.expenses += v; r.owedFromSplits += (m.amount || 0) - v; } else r.refunds += m.amount || 0;
        const key = m.categoryId || '_';
        const c = r.byCat[key] || (r.byCat[key] = { total: 0, count: 0, subs: {} });
        c.total += v; c.count++;
        const sk = m.subId || '_';
        c.subs[sk] = (c.subs[sk] || 0) + v;
        const pk = placeKey(m.place);
        if (pk) {
          const p = r.byPlace[pk] || (r.byPlace[pk] = { place: m.place, total: 0, count: 0, last: '' });
          p.total += v; p.count++;
          if (m.date >= p.last) { p.last = m.date; p.place = m.place; }
        }
      } else if (m.type === 'receita') {
        r.income += m.amount || 0;
        const key = m.categoryId || '_';
        r.incomeByCat[key] = (r.incomeByCat[key] || 0) + (m.amount || 0);
      } else if (m.type === 'transferencia') {
        const f = group[m.accountId], t = group[m.toAccountId];
        if (f === 'dia' && t === 'invest') r.invested += m.amount || 0;
        else if (f === 'invest' && t === 'dia') r.invested -= m.amount || 0;
      } else if (m.type === 'acerto') {
        if (group[m.accountId] === 'invest') r.investVar += m.amount || 0; else r.adjust += m.amount || 0;
      }
    }
    r.saved = r.income - r.spent;                 // diferença real (pode ser negativa)
    r.savedShown = Math.max(0, r.saved);          // o "Poupado" que se mostra nunca é negativo
    r.overspent = Math.max(0, -r.saved);          // quanto se gastou acima do recebido
    r.savingsRate = r.income > 0 ? r.savedShown / r.income : null;
    r.places = Object.keys(r.byPlace).map(k => r.byPlace[k]).filter(p => p.total !== 0).sort((a, b) => b.total - a.total);
    return r;
  }
  function monthTotals(state, key) { return periodTotals(state, monthStart(key), monthEnd(key)); }

  /** Período do mês anterior com que se compara: o mês inteiro, ou — no mês corrente — só até ao mesmo dia. */
  function comparisonRange(key, today) {
    const prevKey = addMonths(key, -1);
    if (!today || key !== monthKey(today)) return { prevKey, start: monthStart(prevKey), end: monthEnd(prevKey), partial: false, day: null };
    const day = +today.slice(8, 10);
    const p = prevKey.split('-');
    const end = prevKey + '-' + pad2(Math.min(day, daysInMonth(+p[0], +p[1])));
    return { prevKey, start: monthStart(prevKey), end, partial: end !== monthEnd(prevKey), day };
  }
  /** Ano anterior para comparar: inteiro, ou — no ano corrente — até ao mesmo dia. */
  function yearComparisonRange(year, today) {
    const y = +year, prevYear = String(y - 1);
    if (!today || String(today).slice(0, 4) !== String(year)) return { prevKey: prevYear, start: prevYear + '-01-01', end: prevYear + '-12-31', partial: false, day: null };
    let md = today.slice(5);
    if (md === '02-29' && !isISODate(prevYear + '-02-29')) md = '02-28';
    const end = prevYear + '-' + md;
    return { prevKey: prevYear, start: prevYear + '-01-01', end, partial: end !== prevYear + '-12-31', day: today };
  }
  /** Meses com dados num ano (do primeiro movimento até ao mês atual ou dezembro) — para a média mensal. */
  function activeMonths(state, year, today) {
    let first = null;
    for (const m of state.movements) if (m.status === 'ok' && m.date.slice(0, 4) === String(year) && (!first || m.date < first)) first = m.date;
    if (!first) return 0;
    const last = today && today.slice(0, 4) === String(year) ? monthKey(today) : year + '-12';
    let n = 0;
    for (let k = monthKey(first); k <= last; k = addMonths(k, 1)) n++;
    return n;
  }
  function breakdown(cur, prev) {
    return Object.keys(cur.byCat).map(catId => {
      const c = cur.byCat[catId];
      return {
        catId: catId === '_' ? null : catId, total: c.total, count: c.count,
        prev: prev.byCat[catId] ? prev.byCat[catId].total : 0,
        subs: Object.keys(c.subs).map(sk => ({ subId: sk === '_' ? null : sk, total: c.subs[sk] })).sort((a, b) => b.total - a.total),
      };
    }).sort((a, b) => b.total - a.total);
  }
  function yearBreakdown(state, year, today) {
    const cur = periodTotals(state, year + '-01-01', year + '-12-31');
    const range = yearComparisonRange(year, today);
    const prev = periodTotals(state, range.start, range.end);
    return { key: String(year), prevKey: range.prevKey, range, cur, prev, rows: breakdown(cur, prev), months: activeMonths(state, year, today) };
  }
  /** Gastos por categoria no mês, com o mês anterior para comparar (no mês corrente, até ao mesmo dia). */
  function categoryBreakdown(state, key, today) {
    const cur = monthTotals(state, key);
    const range = comparisonRange(key, today);
    const prev = periodTotals(state, range.start, range.end);
    return { key, prevKey: range.prevKey, range, cur, prev, rows: breakdown(cur, prev) };
  }
  function monthlySeries(state, endKey, n) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const k = addMonths(endKey, -i);
      const t = monthTotals(state, k);
      out.push({ month: k, spent: t.spent, income: t.income, saved: t.saved, savedShown: t.savedShown });
    }
    return out;
  }

  // ---------------------------------------------------------------- amigos e dívidas
  /** Saldo de cada amigo: positivo = deve-me; negativo = devo-lhe. */
  function friendBalances(state) {
    const b = {};
    for (const f of state.friends) b[f.id] = 0;
    for (const m of state.movements) {
      if (m.status === 'pendente') continue;
      if (m.type === 'despesa') {
        for (const s of m.splits) if (s.friendId in b) b[s.friendId] += s.amount;
        if (m.paidByFriendId && m.paidByFriendId in b) b[m.paidByFriendId] -= m.amount || 0;
      } else if (m.type === 'divida' && m.friendId in b) {
        b[m.friendId] += (DEBT_SIGN[m.debtType] || 0) * (m.amount || 0);
      }
    }
    return b;
  }
  /** Pagamentos que não batem certo com o que a app sabe: alguém te "devolveu" mais do que devia (ou tu devolveste
      mais do que devias). Quase sempre é uma dívida de antes da app — devolve o que falta registar. */
  function uncoveredRepayments(state, friendId) {
    const evs = [];
    for (const m of state.movements) {
      if (m.status === 'pendente') continue;
      if (m.type === 'despesa') {
        for (const s of m.splits) if (s.friendId === friendId) evs.push({ m, d: s.amount });
        if (m.paidByFriendId === friendId) evs.push({ m, d: -(m.amount || 0) });
      } else if (m.type === 'divida' && m.friendId === friendId) evs.push({ m, d: (DEBT_SIGN[m.debtType] || 0) * (m.amount || 0), repay: m.debtType === 'devolveram' || m.debtType === 'devolvi' ? m.debtType : null });
    }
    evs.sort((a, b) => (a.m.date < b.m.date ? -1 : a.m.date > b.m.date ? 1 : (a.m.createdAt || 0) - (b.m.createdAt || 0)));
    let bal = 0; // positivo: o amigo deve-me
    const out = [];
    for (const e of evs) {
      const a = e.m.amount || 0;
      if (e.repay === 'devolveram') {
        const missing = a - Math.max(0, Math.min(a, bal));
        if (missing > 0) { out.push({ movement: e.m, kind: 'jamedevia', amount: missing }); bal += missing; }
      } else if (e.repay === 'devolvi') {
        const missing = a - Math.max(0, Math.min(a, -bal));
        if (missing > 0) { out.push({ movement: e.m, kind: 'jalhedevia', amount: missing }); bal -= missing; }
      }
      bal += e.d;
    }
    return out.filter(x => x.amount > 0);
  }
  /** Regista as dívidas antigas que faltam (uma por pagamento que não batia certo). */
  function fixOldDebtChanges(state, friendId, now) {
    const start = state.settings.startDate;
    return uncoveredRepayments(state, friendId).map(u => {
      const date = u.movement.date < start ? u.movement.date : addDays(start, -1);
      const m = normMovement({ id: uid('mv'), type: 'divida', debtType: u.kind, friendId, amount: u.amount, date, note: 'Dívida de antes da app', createdAt: Math.min(u.movement.createdAt || now, now) - 1, updatedAt: now });
      return { coll: 'movements', id: m.id, value: m };
    });
  }
  function friendItems(state, friendId) {
    const open = [], paid = [], debts = [], paidBy = [];
    for (const m of state.movements) {
      if (m.status === 'pendente') continue;
      if (m.type === 'despesa') {
        for (const s of m.splits) if (s.friendId === friendId) (s.paid ? paid : open).push({ movement: m, split: s });
        if (m.paidByFriendId === friendId) paidBy.push(m);
      } else if (m.type === 'divida' && m.friendId === friendId) debts.push(m);
    }
    const desc = (a, b) => ((a.movement || a).date < (b.movement || b).date ? 1 : -1);
    return { open: open.sort(desc), paid: paid.sort(desc), debts: debts.sort(desc), paidBy: paidBy.sort(desc) };
  }
  function findMovement(state, id) { return state.movements.find(m => m.id === id) || null; }
  function catName(state, id) { const c = state.categories.find(x => x.id === id); return c ? c.name : 'despesa'; }

  /** Marca como paga a parte de um amigo: cria a entrada de dinheiro (não é receita) e liga-a à despesa. */
  function markSplitPaidChanges(state, expenseId, friendId, o) {
    const exp = findMovement(state, expenseId);
    const split = exp && exp.splits.find(s => s.friendId === friendId && !s.paid);
    if (!split) throw new Error('Esta parte já está paga ou não existe.');
    const pay = normMovement({
      id: uid('mv'), type: 'divida', debtType: 'devolveram', friendId, accountId: o.accountId, amount: split.amount,
      date: o.date, linkedId: expenseId, note: 'Parte de ' + (exp.place || catName(state, exp.categoryId)), createdAt: o.now, updatedAt: o.now,
    });
    const newExp = clone(exp);
    newExp.splits = newExp.splits.map(s => (s.friendId === friendId ? Object.assign({}, s, { paid: true, paymentId: pay.id }) : s));
    newExp.updatedAt = o.now;
    return [{ coll: 'movements', id: pay.id, value: pay }, { coll: 'movements', id: exp.id, value: newExp }];
  }
  /** Um "Devolveram-me" já registado à mão que ainda chega para pagar esta parte (o mais recente). */
  function freeRepayment(state, friendId, amount) {
    let best = null;
    for (const p of state.movements) {
      if (p.type !== 'divida' || p.debtType !== 'devolveram' || p.friendId !== friendId || p.status === 'pendente') continue;
      const used = state.movements.reduce((n, m) => n + m.splits.reduce((k, s) => k + (s.paymentId === p.id ? s.amount : 0), 0), 0);
      if ((p.amount || 0) - used >= amount && (!best || p.date >= best.date)) best = p;
    }
    return best;
  }
  /** Liga uma parte a um pagamento que já existe, sem criar outra entrada de dinheiro. */
  function coverSplitChanges(state, expenseId, friendId, paymentId, now) {
    const n = clone(findMovement(state, expenseId));
    n.splits = n.splits.map(s => (s.friendId === friendId && !s.paid ? Object.assign({}, s, { paid: true, paymentId }) : s));
    n.updatedAt = now;
    return [{ coll: 'movements', id: n.id, value: n }];
  }
  function unmarkSplitPaidChanges(state, expenseId, friendId, now) {
    const exp = findMovement(state, expenseId);
    const split = exp && exp.splits.find(s => s.friendId === friendId && s.paid);
    if (!split) throw new Error('Esta parte não está marcada como paga.');
    const shares = split.paymentId ? state.movements.reduce((n, m) => n + (m.type === 'despesa' ? m.splits.filter(s => s.paid && s.paymentId === split.paymentId).length : 0), 0) : 0;
    if (shares > 1) throw new Error('Este pagamento cobre várias partes. Para o desfazer, apaga esse pagamento no histórico do amigo.');
    const newExp = clone(exp);
    newExp.splits = newExp.splits.map(s => (s.friendId === friendId ? Object.assign({}, s, { paid: false, paymentId: null }) : s));
    newExp.updatedAt = now;
    const changes = [{ coll: 'movements', id: exp.id, value: newExp }];
    const pay = split.paymentId && findMovement(state, split.paymentId);
    if (pay && pay.amount <= split.amount) changes.unshift({ coll: 'movements', id: split.paymentId, value: null });
    return changes;
  }
  /** "Recebi tudo": um só pagamento com o saldo em dívida e todas as partes abertas marcadas como pagas. */
  function settleFriendChanges(state, friendId, o) {
    const bal = friendBalances(state)[friendId] || 0;
    if (bal <= 0) throw new Error('Este amigo não te deve nada.');
    const pay = normMovement({ id: uid('mv'), type: 'divida', debtType: 'devolveram', friendId, accountId: o.accountId, amount: bal, date: o.date, note: 'Acerto de contas', createdAt: o.now, updatedAt: o.now });
    const changes = [{ coll: 'movements', id: pay.id, value: pay }];
    for (const m of state.movements) {
      if (m.type !== 'despesa' || m.status === 'pendente' || !m.splits.some(s => s.friendId === friendId && !s.paid)) continue;
      const n = clone(m);
      n.splits = n.splits.map(s => (s.friendId === friendId && !s.paid ? Object.assign({}, s, { paid: true, paymentId: pay.id }) : s));
      n.updatedAt = o.now;
      changes.push({ coll: 'movements', id: m.id, value: n });
    }
    return changes;
  }
  /** "Paguei tudo": devolve o que devo a um amigo. */
  function payFriendChanges(state, friendId, o) {
    const bal = friendBalances(state)[friendId] || 0;
    if (bal >= 0) throw new Error('Não deves nada a este amigo.');
    const pay = normMovement({ id: uid('mv'), type: 'divida', debtType: 'devolvi', friendId, accountId: o.accountId, amount: -bal, date: o.date, note: 'Acerto de contas', createdAt: o.now, updatedAt: o.now });
    return [{ coll: 'movements', id: pay.id, value: pay }];
  }
  /** Pagamentos que desaparecem com a despesa (os que só servem esta despesa). */
  function linkedPayments(state, m) {
    if (!m || m.type !== 'despesa') return [];
    const out = [];
    for (const s of m.splits) {
      if (!s.paid || !s.paymentId) continue;
      const elsewhere = state.movements.some(x => x.id !== m.id && x.type === 'despesa' && x.splits.some(t => t.paymentId === s.paymentId));
      const p = findMovement(state, s.paymentId);
      if (!elsewhere && p && p.amount <= s.amount && !out.includes(p)) out.push(p);
    }
    return out;
  }
  function deleteMovementChanges(state, id, now) {
    const m = findMovement(state, id);
    if (!m) return [];
    const changes = [{ coll: 'movements', id, value: null }];
    for (const x of state.movements) {
      if (x.id === id || x.type !== 'despesa' || !x.splits.some(s => s.paymentId === id)) continue;
      const n = clone(x);
      n.splits = n.splits.map(s => (s.paymentId === id ? Object.assign({}, s, { paid: false, paymentId: null }) : s));
      n.updatedAt = now;
      changes.push({ coll: 'movements', id: x.id, value: n });
    }
    for (const p of linkedPayments(state, m)) changes.push({ coll: 'movements', id: p.id, value: null });
    return changes;
  }

  // ---------------------------------------------------------------- orçamentos
  function budgetStatus(state, key, warnPct) {
    const warn = (warnPct || (state.settings && state.settings.budgetWarnPct) || 80) / 100;
    const tm = monthTotals(state, key);
    const ty = periodTotals(state, key.slice(0, 4) + '-01-01', monthEnd(key));
    return state.budgets.map(b => {
      const c = (b.period === 'anual' ? ty : tm).byCat[b.categoryId];
      const spent = c ? (b.subId ? (c.subs[b.subId] || 0) : c.total) : 0;
      const limit = b.amount;
      const pct = limit ? spent / limit : null;
      const level = limit == null ? 'sem-limite' : pct >= 1 ? 'limite' : pct >= warn ? 'aviso' : 'ok';
      return { budget: b, spent, limit, pct, level, remaining: limit == null ? null : limit - spent, year: key.slice(0, 4) };
    });
  }
  /** Orçamentos que subiram de nível (ok → aviso → limite) entre dois momentos. */
  function budgetAlerts(before, after) {
    const rank = { 'sem-limite': -1, ok: 0, aviso: 1, limite: 2 };
    return after.filter(a => {
      if (a.level !== 'aviso' && a.level !== 'limite') return false;
      const b = before.find(x => x.budget.id === a.budget.id);
      return rank[a.level] > (b ? rank[b.level] : 0);
    });
  }

  // ---------------------------------------------------------------- cartões de crédito
  // Um cartão é uma conta do dia a dia com saldo negativo: a compra é o gasto e o pagamento é uma transferência para ele.
  /** As condições do cartão, ou null se a conta não for um cartão. */
  function cardOf(state, id) {
    const a = state.accounts.find(x => x.id === id);
    return (a && a.group === 'dia' && state.cards.find(c => c.id === id)) || null;
  }
  const cardRule = c => ({ period: 'mensal', day: c.payDay });
  /** Fecho do extrato que se paga em `date`: o último dia de fecho antes dessa data. */
  function cardClose(card, date) {
    const k = monthKey(date), d = occurrenceInMonth(k, card.closeDay);
    return d < date ? d : occurrenceInMonth(addMonths(k, -1), card.closeDay);
  }
  /** Quanto o banco cobra em `date`: a parte combinada do que devias no fecho, menos o que já pagaste desde então, e nunca mais do que deves.
      O que está por confirmar conta como confirmado. `more` são movimentos que ainda não estão no caderno. */
  function cardPayment(state, card, date, more) {
    const a = state.accounts.find(x => x.id === card.id), since = accountSince(state, a), close = cardClose(card, date);
    let owed = -a.initial, closed = -a.initial, paid = 0;
    for (const m of state.movements.concat(more || [])) {
      if (m.date > date || m.date < since) continue;
      const v = deltaIn(Object.assign({}, m, { status: 'ok' }), a.id);
      owed -= v;
      if (m.date <= close) closed -= v; else if (m.type === 'transferencia') paid += v;
    }
    return Math.max(0, Math.min(owed, Math.round(closed * card.payPct / 100) - paid));
  }
  /** Próximo pagamento do cartão, já com o que está marcado até lá: { date, close, amount }. */
  function cardNext(state, card, today) {
    const date = card.nextDate > today ? card.nextDate : firstOccurrence(addDays(today, 1), cardRule(card));
    const x = upcoming(state, today, date).find(u => u.cardId === card.id && u.date === date);
    return { date, close: cardClose(card, date), amount: x ? x.m.amount : 0 };
  }

  // ---------------------------------------------------------------- subscrições e recorrentes
  function subscriptionTotals(state) {
    let annual = 0, count = 0;
    for (const s of state.subscriptions) {
      if (s.status !== 'ativa') continue;
      count++;
      annual += s.amount * PER_YEAR[s.period];
    }
    return { monthly: Math.round(annual / 12), annual, count };
  }
  /** Próxima data a lançar, sem repetir uma cobrança que já exista neste mês (ou ano). */
  function computeNextDate(state, item, today, isSub) {
    const rule = ruleOf(item);
    if (!rule.day) return null;
    let from = today;
    if (item.startDate && item.startDate > from) from = item.startDate;
    const field = isSub ? 'subscriptionId' : 'recurringId';
    let last = null;
    for (const m of state.movements) if (m[field] === item.id && (!last || m.date > last)) last = m.date;
    if (last) {
      if (STEP[rule.period]) { if (last >= from) from = addDays(last, 1); }
      else if (rule.period === 'anual') { if (last.slice(0, 4) >= from.slice(0, 4)) from = (+last.slice(0, 4) + 1) + '-01-01'; }
      else if (monthKey(last) >= monthKey(from)) from = monthStart(addMonths(monthKey(last), 1));
    }
    return firstOccurrence(from, rule);
  }
  /** Lança o que já chegou ao dia: pagamentos de cartão (por confirmar, porque o banco pode juntar juros ou acertos), subscrições (confirmadas, a não ser que peças para confirmar; noutra moeda, por confirmar e sem valor em euros) e recorrentes (por confirmar, a não ser que digas que não).
      Os ids são fixos (s_<id>_<data>), por isso nunca há duplicados, mesmo com dois dispositivos. */
  function generateDue(state, today, now, deletedIds) {
    const changes = [];
    const exists = new Set(state.movements.map(m => m.id));
    const gone = deletedIds || new Set();
    for (const s of state.subscriptions) {
      if (s.status !== 'ativa' || !s.nextDate || (s.amount <= 0 && !s.confirm)) continue;
      let next = s.nextDate, guard = 0, moved = false;
      while (next && next <= today && guard++ < 120) {
        const id = 's_' + s.id + '_' + next;
        if (!exists.has(id) && !gone.has(id)) {
          changes.push({ coll: 'movements', id, value: normMovement({ id, type: 'despesa', status: s.fxCurrency || s.confirm ? 'pendente' : 'ok', date: next, accountId: s.accountId, amount: s.fxCurrency ? null : s.amount || null, fxCurrency: s.fxCurrency, fxAmount: s.fxAmount, categoryId: s.categoryId, subId: s.subId, place: s.name, note: 'Subscrição', subscriptionId: s.id, createdAt: now, updatedAt: now }) });
          exists.add(id);
        }
        next = nextOccurrence(next, ruleOf(s));
        moved = true;
      }
      if (moved) changes.push({ coll: 'subscriptions', id: s.id, value: Object.assign({}, s, { nextDate: next, updatedAt: now }) });
    }
    for (const r of state.recurring) {
      if (!r.active || !r.day || !r.nextDate) continue;
      let next = r.nextDate, guard = 0, moved = false;
      while (next && next <= today && guard++ < 120) {
        const id = 'r_' + r.id + '_' + next;
        if (!exists.has(id) && !gone.has(id)) {
          changes.push({ coll: 'movements', id, value: normMovement({ id, type: r.kind, status: r.auto && r.amount ? 'ok' : 'pendente', date: next, accountId: r.accountId, toAccountId: r.toAccountId, amount: r.amount, categoryId: r.categoryId, subId: r.subId, place: r.name, recurringId: r.id, createdAt: now, updatedAt: now }) });
          exists.add(id);
        }
        next = nextOccurrence(next, ruleOf(r));
        moved = true;
      }
      if (moved) changes.push({ coll: 'recurring', id: r.id, value: Object.assign({}, r, { nextDate: next, updatedAt: now }) });
    }
    // no fim, para o extrato já contar com as subscrições que acabaram de ser lançadas no cartão
    for (const c of state.cards) {
      if (!c.nextDate || c.nextDate > today || !cardOf(state, c.id)) continue;
      let next = c.nextDate, guard = 0;
      while (next <= today && guard++ < 120) {
        const id = 'c_' + c.id + '_' + next;
        const amount = exists.has(id) || gone.has(id) ? 0 : cardPayment(state, c, next, changes.filter(x => x.coll === 'movements').map(x => x.value));
        if (amount) changes.push({ coll: 'movements', id, value: normMovement({ id, type: 'transferencia', status: 'pendente', date: next, accountId: c.payFrom, toAccountId: c.id, amount, createdAt: now, updatedAt: now }) });
        next = nextOccurrence(next, cardRule(c));
      }
      changes.push({ coll: 'cards', id: c.id, value: Object.assign({}, c, { nextDate: next, updatedAt: now }) });
    }
    return changes;
  }

  // ---------------------------------------------------------------- previsão
  /** A conta que abre a app: a escolhida nas Definições ou, se já não existir, a primeira do dia a dia. Nunca um cartão de crédito, a não ser que não haja mais nada. */
  function mainAccount(state) {
    const all = state.accounts.filter(a => !a.archived), own = all.filter(a => !cardOf(state, a.id)), live = own.length ? own : all;
    return live.find(a => a.id === state.settings.fallbackAccount) || live.find(a => a.group === 'dia') || live[0] || null;
  }
  /** O que está marcado até `end`: por confirmar, movimentos com data futura, tudo o que se repete e os pagamentos dos cartões.
      Cada linha traz o movimento que vai nascer (`m`), já a contar para o saldo; sem valor definido, m.amount é null. */
  function upcoming(state, today, end) {
    const out = [];
    const add = (m, x) => out.push(Object.assign({ date: m.date, m: normMovement(Object.assign({}, m, { status: m.amount == null ? 'pendente' : 'ok' })) }, x));
    for (const m of state.movements) if (m.date <= end && (m.status === 'pendente' || m.date > today)) add(m, { movementId: m.id });
    const repeat = (item, isSub) => {
      for (let d = item.nextDate; d && d <= end; d = nextOccurrence(d, ruleOf(item))) {
        if (d <= today) continue;
        add({ id: item.id + '_' + d, type: isSub ? 'despesa' : item.kind, date: d, amount: item.amount || null, accountId: item.accountId, toAccountId: item.toAccountId, categoryId: item.categoryId, subId: item.subId, place: item.name },
          { period: item.period, [isSub ? 'subscriptionId' : 'recurringId']: item.id });
      }
    };
    for (const s of state.subscriptions) if (s.status === 'ativa') repeat(s, true);
    for (const r of state.recurring) if (r.active && r.day) repeat(r, false);
    for (const c of state.cards) {
      if (!cardOf(state, c.id)) continue;
      for (let d = c.nextDate; d && d <= end; d = nextOccurrence(d, cardRule(c))) {
        const amount = d > today && cardPayment(state, c, d, out.filter(x => !x.movementId).map(x => x.m));
        if (amount) add({ id: c.id + '_' + d, type: 'transferencia', date: d, amount, accountId: c.payFrom, toAccountId: c.id }, { period: 'mensal', cardId: c.id });
      }
    }
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  const deltaIn = (m, accId) => accountDeltas(m).reduce((n, [id, d]) => n + (id === accId ? d : 0), 0);
  /** Saldo de uma conta no fim de cada dia, de `back` dias atrás a `ahead` dias à frente. O que está por confirmar só conta a partir de amanhã. */
  function balanceLine(state, accId, today, back, ahead) {
    const from = addDays(today, -back), end = addDays(today, ahead);
    const acc = state.accounts.find(a => a.id === accId), since = accountSince(state, acc);
    const next = upcoming(state, today, end).filter(x => deltaIn(x.m, accId) || (!x.m.amount && (x.m.accountId === accId || x.m.toAccountId === accId)));
    const step = {};
    const put = (date, v) => { step[date] = (step[date] || 0) + v; };
    for (const m of state.movements) if (m.date > from && m.date <= today && m.date >= since) put(m.date, deltaIn(m, accId));
    for (const x of next) put(x.date > today ? x.date : addDays(today, 1), deltaIn(x.m, accId));
    const days = [];
    let bal = balances(state, from)[accId];
    for (let i = 0, d = from; i <= back + ahead; i++, d = addDays(d, 1)) { bal += step[d] || 0; days.push({ date: d, balance: bal }); }
    let low = back;
    for (let i = back + 1; i < days.length; i++) if (days[i].balance < days[low].balance) low = i;
    return { days, today: back, low, next };
  }

  // ---------------------------------------------------------------- registo por escrito
  const LINE_WORDS = [
    ['c_alimentacao', /\b(supermercado|mercearia|mercado|padaria|talho|fruta)\b/], ['c_restauracao', /\b(almoco|jantar|cafe|restaurante|pizza|lanche|gelado)\b/],
    ['c_transporte', /\b(gasolina|gasoleo|combustivel|comboio|metro|taxi|autocarro|passe|portagem|estacionamento)\b/], ['c_vida-social', /\b(cinema|concerto|teatro|museu|bar)\b/],
    ['c_saude', /\b(farmacia|medico|consulta|dentista)\b/], ['c_desporto', /\b(ginasio|piscina)\b/], ['c_cuidados', /\b(barbeiro|cabeleireiro)\b/], ['c_compras', /\b(roupa|sapatos|livro|livraria)\b/],
    ['c_presentes', /\b(prendas?|presentes?)\b/], ['c_ordenado', /\bordenado\b/],
  ];
  /** A conta de que a linha fala. Aceita o nome sem as palavras pequenas («conta ordem») e, se só servir a uma conta, uma palavra dele: a seguir a «conta» ou no fim da linha. */
  function lineAccount(state, cut) {
    const small = ['a', 'as', 'o', 'os', 'e', 'de', 'da', 'do', 'das', 'dos'], kind = ['conta', 'cartao', 'banco'];
    const live = state.accounts.filter(a => !a.archived).map(a => {
      const all = placeKey(a.name).split(' ').filter(Boolean), main = all.filter(w => !small.includes(w));
      return { id: a.id, meal: a.meal, words: main.length ? main : all };
    }).filter(a => a.words.length);
    const lead = '\\b(?:(?:da|do|na|no|em|com) )?(?:[ao] )?', gap = `(?:[^a-z0-9]+(?:${small.join('|')}))*[^a-z0-9]+`;
    const forms = live.map(a => [a.id, a.words.join(gap)]).sort((a, b) => b[1].length - a[1].length);
    const meal = live.find(a => a.meal);
    if (meal) forms.push([meal.id, '(?:cartao )?refeicao']);
    const own = live.flatMap(a => a.words.filter(w => w.length > 2 && !kind.includes(w) && live.every(b => b === a || !b.words.includes(w))).map(w => [a.id, w]));
    for (const [id, w] of own) forms.push([id, `(?:${kind.join('|')})${gap}${w}`]);
    for (const [id, w] of own) forms.push([id, w + '(?= *(?:[+]? ?[\\d.,]+ ?(?:€|euros?)?)? *$)']);
    const hit = forms.find(([, w]) => cut(new RegExp(lead + w + (w.endsWith('$)') ? '' : '\\b'))));
    return hit ? hit[0] : null;
  }
  /** Lê «ontem 34 mercearia conta da casa». Só usa o que reconhece; o resto fica no nome. */
  function readLine(state, text, today) {
    let s = ' ' + str(text, 200).normalize('NFC').replace(/\s+/g, ' ') + ' ';
    // sem acentos mas com o mesmo comprimento, para cortar o mesmo pedaço no texto original
    const plain = () => [...s].map(ch => { const x = stripAccents(ch).toLowerCase(); return x.length === ch.length ? x : ch; }).join('');
    const cut = re => { const m = re.exec(plain()); if (m) s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); return m; };
    const word = n => placeKey(n).replace(/ /g, '[^a-z0-9]+');
    const o = {};
    if (cut(/\banteontem\b/)) o.date = addDays(today, -2);
    else if (cut(/\bontem\b/)) o.date = addDays(today, -1);
    else if (cut(/\bhoje\b/)) o.date = today;
    else {
      const m = cut(/\b(?:no )?dia ([12]\d|3[01]|0?[1-9])\b(?![.,]\d)/);
      if (m) { const k = monthKey(today), d = occurrenceInMonth(k, +m[1]); o.date = d <= today ? d : occurrenceInMonth(addMonths(k, -1), +m[1]); }
    }
    for (const f of state.friends) if (word(f.name) && cut(new RegExp('\\b(?:a meias|dividid[oa]|dividir) com (?:[ao] )?' + word(f.name) + '\\b'))) { o.friendId = f.id; break; }
    const inc = cut(/\b(?:recebi|recebido)\b/);
    o.accountId = lineAccount(state, cut);
    if (!o.accountId) delete o.accountId;
    const a = cut(/(\+ ?)?(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d{1,2}))?(?![\d.,]*\d) ?(?:€|euros?\b)?/);
    if (a) o.amount = +a[2].replace(/\./g, '') * 100 + +(a[3] || '').padEnd(2, '0');
    if (inc || (a && a[1])) o.type = 'receita';
    o.place = s.replace(/\s+/g, ' ').trim().replace(/^(de|da|do|em|no|na) /i, '');
    if (o.place) o.place = o.place[0].toUpperCase() + o.place.slice(1);
    const key = placeKey(o.place), kind = o.type || 'despesa';
    if (key) {
      const known = suggestCategory(state, o.place, kind);
      const w = LINE_WORDS.find(([id, re]) => re.test(key) && state.categories.some(c => c.id === id));
      const named = state.categories.filter(c => c.kind === kind).find(c => (' ' + key + ' ').includes(' ' + placeKey(c.name) + ' '));
      const c = known || (named && { categoryId: named.id }) || (w && { categoryId: w[0] });
      if (c) { o.categoryId = c.categoryId; o.subId = c.subId || null; if (state.categories.find(x => x.id === c.categoryId).kind === 'receita') o.type = 'receita'; }
    }
    return o;
  }

  // ---------------------------------------------------------------- registo rápido
  function recentCounts(state, today, days, pick) {
    const since = addDays(today, -(days || 90));
    const counts = {};
    for (const m of state.movements) {
      if (m.date < since) continue;
      const k = pick(m);
      if (k) counts[k] = (counts[k] || 0) + 1;
    }
    return counts;
  }
  /** Categorias de um tipo, as mais usadas nos últimos 90 dias primeiro. */
  function sortedCategories(state, kind, today) {
    const types = kind === 'receita' ? ['receita'] : ['despesa', 'reembolso'];
    const counts = recentCounts(state, today, 90, m => (types.includes(m.type) ? m.categoryId : null));
    return state.categories.filter(c => c.kind === kind).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || a.order - b.order);
  }
  function sortedSubs(state, cat, today) {
    const counts = recentCounts(state, today, 120, m => (m.categoryId === cat.id ? m.subId : null));
    return cat.subs.map((s, i) => ({ s, i })).sort((a, b) => (counts[b.s.id] || 0) - (counts[a.s.id] || 0) || a.i - b.i).map(x => x.s);
  }
  function mostUsedAccount(state, type, today, exclude) {
    const live = new Set(state.accounts.filter(a => !a.archived && !(exclude && exclude.has(a.id))).map(a => a.id));
    const counts = recentCounts(state, today, 90, m => (m.type === type && m.status === 'ok' && live.has(m.accountId) ? m.accountId : null));
    let best = null;
    for (const id of Object.keys(counts)) if (!best || counts[id] > counts[best]) best = id;
    return best;
  }
  /** Conta pré-escolhida: a fixa (se definida), senão a mais usada nos últimos 90 dias, senão a conta à ordem.
      opts.excludeMeal deixa de fora o cartão refeição (só faz sentido em comida). */
  function defaultAccountFor(state, type, today, opts) {
    const card = !['despesa', 'reembolso'].includes(type);   // num cartão de crédito não entra o ordenado nem sai uma transferência
    const exclude = new Set(state.accounts.filter(a => (opts && opts.excludeMeal && a.meal) || (card && cardOf(state, a.id))).map(a => a.id));
    const live = state.accounts.filter(a => !a.archived && !exclude.has(a.id));
    const ok = id => live.some(a => a.id === id);
    const st = state.settings;
    if (st.defaultAccount !== 'auto' && ok(st.defaultAccount)) return st.defaultAccount;
    const used = mostUsedAccount(state, type, today, exclude) || (type !== 'despesa' ? mostUsedAccount(state, 'despesa', today, exclude) : null);
    if (used) return used;
    if (ok(st.fallbackAccount)) return st.fallbackAccount;
    const dia = live.find(a => a.group === 'dia');
    return dia ? dia.id : (live[0] ? live[0].id : null);
  }
  /** Sugere categoria pelo sítio: primeiro o que usaste da última vez nesse sítio, depois as regras (a mais específica ganha). */
  function suggestCategory(state, place, type) {
    const k = placeKey(place);
    if (!k) return null;
    const kind = type === 'receita' ? 'receita' : 'despesa';
    const valid = (cid, sid) => {
      const c = state.categories.find(x => x.id === cid);
      return c && c.kind === kind ? { categoryId: c.id, subId: sid && c.subs.some(s => s.id === sid) ? sid : null } : null;
    };
    let best = null;
    for (const m of state.movements) {
      if (m.type !== type || !m.categoryId || placeKey(m.place) !== k) continue;
      if (!best || m.date > best.date || (m.date === best.date && m.updatedAt >= best.updatedAt)) best = m;
    }
    if (best) { const v = valid(best.categoryId, best.subId); if (v) return Object.assign(v, { source: 'historico' }); }
    if (kind !== 'despesa') return null;
    const words = ' ' + k + ' ';
    let rule = null, len = 0;
    for (const r of state.rules) {
      const p = placeKey(r.pattern);
      if (p && words.includes(' ' + p + ' ') && p.length > len) { rule = r; len = p.length; }
    }
    if (rule) { const v = valid(rule.categoryId, rule.subId); if (v) return Object.assign(v, { source: 'regra', rule: rule.pattern }); }
    return null;
  }
  function knownPlaces(state, limit) {
    const map = new Map();
    for (const m of state.movements) {
      const k = placeKey(m.place);
      if (!k) continue;
      const e = map.get(k) || { place: m.place, count: 0, last: '' };
      e.count++;
      if (m.date >= e.last) { e.last = m.date; e.place = m.place; }
      map.set(k, e);
    }
    return [...map.values()].sort((a, b) => b.count - a.count || (a.last < b.last ? 1 : -1)).slice(0, limit || 300).map(e => e.place);
  }

  // ---------------------------------------------------------------- atalhos de registo
  /** Os movimentos que repetes (mesmo tipo, sítio, categoria e conta, 2+ vezes nos últimos 120 dias), com o último valor. */
  function frequentEntries(state, today, limit) {
    const since = addDays(today, -120);
    const map = new Map();
    for (const m of state.movements) {
      if (m.status !== 'ok' || m.date < since || (m.type !== 'despesa' && m.type !== 'receita')) continue;
      if (m.paidByFriendId || m.splits.length || m.subscriptionId || m.recurringId || m.fxCurrency || !m.accountId || !m.categoryId) continue;
      const k = [m.type, placeKey(m.place), m.categoryId, m.subId || '', m.accountId].join('|');
      const e = map.get(k) || { key: k, type: m.type, place: m.place, categoryId: m.categoryId, subId: m.subId, accountId: m.accountId, amount: m.amount, tags: m.tags, count: 0, last: '', lastAt: 0 };
      e.count++;
      if (m.date > e.last || (m.date === e.last && m.createdAt >= e.lastAt)) { e.last = m.date; e.lastAt = m.createdAt; e.amount = m.amount; e.place = m.place; e.tags = m.tags; }
      map.set(k, e);
    }
    const ok = e => state.accounts.some(a => a.id === e.accountId && !a.archived) && state.categories.some(c => c.id === e.categoryId);
    return [...map.values()].filter(e => e.count >= 2 && ok(e)).sort((a, b) => b.count - a.count || (a.last < b.last ? 1 : -1)).slice(0, limit || 6);
  }

  // ---------------------------------------------------------------- etiquetas
  /** Totais por etiqueta (num período, ou em todo o histórico). */
  function tagSummaries(state, start, end) {
    const out = {};
    for (const t of state.tags) out[t.id] = { tag: t, spent: 0, income: 0, count: 0, first: null, last: null, byCat: {} };
    for (const m of state.movements) {
      if (m.status === 'pendente' || !m.tags.length || (start && m.date < start) || (end && m.date > end)) continue;
      for (const id of m.tags) {
        const r = out[id];
        if (!r) continue;
        r.count++;
        if (!r.first || m.date < r.first) r.first = m.date;
        if (!r.last || m.date > r.last) r.last = m.date;
        if (m.type === 'despesa' || m.type === 'reembolso') {
          const v = m.type === 'despesa' ? myShare(m) : -(m.amount || 0);
          r.spent += v;
          const ck = m.categoryId || '_';
          r.byCat[ck] = (r.byCat[ck] || 0) + v;
        } else if (m.type === 'receita') r.income += m.amount || 0;
      }
    }
    return Object.keys(out).map(k => out[k]);
  }
  function deleteTagChanges(state, tagId, now) {
    const changes = [];
    for (const m of state.movements) if (m.tags.includes(tagId)) changes.push({ coll: 'movements', id: m.id, value: Object.assign({}, m, { tags: m.tags.filter(x => x !== tagId), updatedAt: now }) });
    changes.push({ coll: 'tags', id: tagId, value: null });
    return changes;
  }

  // ---------------------------------------------------------------- outra moeda
  /** fxAmount em centésimas da moeda; rate = unidades da moeda por 1 €. Devolve cêntimos de euro. */
  function fxToEur(fxAmount, rate) { return fxAmount != null && rate > 0 ? Math.round(fxAmount / rate) : null; }
  function fxRate(fxAmount, eurCents) { return fxAmount > 0 && eurCents > 0 ? Math.round((fxAmount / eurCents) * 1e6) / 1e6 : null; }
  function formatFx(fxAmount, cur) {
    if (fxAmount == null) return '';
    const abs = Math.abs(fxAmount);
    const int = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const dec = abs % 100;
    return (fxAmount < 0 ? '\u2212' : '') + int + (dec ? ',' + pad2(dec) : '') + '\u00a0' + cur;
  }

  // ---------------------------------------------------------------- investimentos
  /** Por conta de investimento: capital (o que lá puseste), valor (saldo atual) e ganho. */
  function investmentSummary(state, asOf) {
    const b = balances(state, asOf);
    const rows = [];
    let capital = 0, value = 0;
    for (const a of state.accounts) {
      if (a.group !== 'invest') continue;
      let cap = a.costBasis != null ? a.costBasis : a.initial;
      const since = accountSince(state, a);
      for (const m of state.movements) {
        if (m.status === 'pendente' || (asOf && m.date > asOf) || m.type !== 'transferencia' || m.date < since) continue;
        if (m.toAccountId === a.id) cap += m.amount || 0;
        if (m.accountId === a.id) cap -= m.amount || 0;
      }
      const val = b[a.id];
      rows.push({ account: a, capital: cap, value: val, gain: val - cap, pct: cap > 0 ? (val - cap) / cap : null });
      if (!a.archived || val) { capital += cap; value += val; }
    }
    return { rows, capital, value, gain: value - capital, pct: capital > 0 ? (value - capital) / capital : null };
  }
  /** "Atualizar valores": um acerto por conta cujo valor real é diferente do da app. targets = {contaId: cêntimos} */
  function investUpdateChanges(state, targets, date, now) {
    const b = balances(state, date);
    const changes = [];
    for (const id of Object.keys(targets)) {
      const target = targets[id];
      if (target == null || !(id in b) || target === b[id]) continue;
      const m = normMovement({ id: uid('mv'), type: 'acerto', date, accountId: id, amount: target - b[id], target, note: 'Atualização de valor', createdAt: now, updatedAt: now });
      changes.push({ coll: 'movements', id: m.id, value: m });
    }
    return changes;
  }

  /** Números de uma posição: unidades, custo (preço médio), valor estimado e ganho.
      O valor é o da última atualização, mais as compras e menos as vendas feitas depois dela. */
  function positionStats(p, asOf) {
    const lots = p.lots.filter(l => !asOf || l.date <= asOf);
    let units = 0, hasUnits = lots.length > 0, cost = 0, bought = 0, sold = 0, realized = 0;
    // quanto valia a posição imediatamente antes de uma venda (última atualização, mais compras e menos vendas desde então)
    const worthBefore = sale => {
      let h = null, v = 0;
      for (const x of p.history) if (x.date < sale.date || (x.date === sale.date && x.at < sale.at)) h = x;
      if (h) v = h.value;
      for (const l of lots) {
        if (l === sale) break;
        if (!h || l.date > h.date || (l.date === h.date && l.at > h.at)) v += l.kind === 'compra' ? l.amount : -l.amount;
      }
      return v;
    };
    for (const l of lots) {
      if (l.kind === 'compra') {
        bought += l.amount; cost += l.amount;
        if (l.units != null) units += l.units; else hasUnits = false;
      } else {
        sold += l.amount;
        // sem unidades (robo-advisor, PPR), a parte vendida é o montante a dividir pelo que a posição valia
        const byUnits = hasUnits && l.units != null && units > 0;
        const frac = l.all ? 1 : Math.min(1, byUnits ? l.units / units : l.amount / Math.max(1, worthBefore(l)));
        const out = Math.round(cost * frac);
        realized += l.amount - out;
        cost -= out;
        units = frac >= 1 ? 0 : +(units * (1 - frac)).toFixed(8);
      }
    }
    const open = cost > 0 || (hasUnits && units > 1e-9);
    const hist = p.history.filter(h => !asOf || h.date <= asOf);
    const last = hist.length ? hist[hist.length - 1] : null;
    let value = cost, estimated = true;
    if (!open) { value = 0; estimated = false; }
    else if (last) {
      value = last.value;
      estimated = false;
      // compras/vendas registadas depois da última atualização (no mesmo dia, conta a hora a que foram registadas)
      for (const l of lots) if (l.date > last.date || (l.date === last.date && l.at > last.at)) { value += l.kind === 'compra' ? l.amount : -l.amount; estimated = true; }
      value = Math.max(0, value);
    }
    return {
      position: p, open, units: hasUnits ? units : null, cost, bought, sold, realized, avgPrice: hasUnits && units > 0 ? cost / 100 / units : null,
      value, valueDate: last ? last.date : null, estimated, gain: open ? value - cost : 0, pct: open && cost > 0 ? (value - cost) / cost : null,
      openDate: lots.length ? lots[0].date : null, closeDate: !open && lots.length ? lots[lots.length - 1].date : null,
    };
  }
  /** Carteira: valor e capital por conta, posições, dinheiro por investir e distribuição por tipo. */
  function portfolio(state, asOf) {
    const inv = investmentSummary(state, asOf);
    const stats = (state.positions || []).map(p => positionStats(p, asOf));
    const accounts = inv.rows.filter(r => !r.account.archived || r.value || stats.some(x => x.open && x.position.accountId === r.account.id)).map(r => {
      const ps = stats.filter(x => x.open && x.position.accountId === r.account.id).sort((a, b) => b.value - a.value);
      const pv = ps.reduce((n, x) => n + x.value, 0);
      return Object.assign({}, r, { positions: ps, positionsValue: pv, cash: r.value - pv });
    });
    const ids = new Set(accounts.map(a => a.account.id));
    const open = stats.filter(x => x.open).sort((a, b) => b.value - a.value);
    const closed = stats.filter(x => !x.open && x.position.lots.length).sort((a, b) => ((b.closeDate || '') < (a.closeDate || '') ? -1 : 1));
    const byType = {};
    const add = (k, v) => { if (v > 0) byType[k] = (byType[k] || 0) + v; };
    for (const x of open) add(x.position.assetType, x.value);
    for (const a of accounts) add('liquidez', a.cash);
    const allocTotal = Object.values(byType).reduce((n, v) => n + v, 0);
    const types = Object.keys(byType).map(k => ({ key: k, value: byType[k], pct: allocTotal ? byType[k] / allocTotal : 0 })).sort((a, b) => b.value - a.value);
    const investIds = new Set(state.accounts.filter(a => a.group === 'invest').map(a => a.id));
    let lastUpdate = null;
    for (const m of state.movements) if (m.type === 'acerto' && investIds.has(m.accountId) && (!asOf || m.date <= asOf) && (!lastUpdate || m.date > lastUpdate)) lastUpdate = m.date;
    for (const x of stats) if (x.valueDate && (!lastUpdate || x.valueDate > lastUpdate)) lastUpdate = x.valueDate;
    return {
      value: inv.value, capital: inv.capital, gain: inv.gain, pct: inv.pct, accounts, open, closed, loose: open.filter(x => !ids.has(x.position.accountId)),
      types, allocTotal, invested: open.reduce((n, x) => n + x.cost, 0), realized: stats.reduce((n, x) => n + x.realized, 0), lastUpdate,
    };
  }
  /** Evolução do que tens investido: valor e capital em cada dia em que algo mudou (saldo inicial, transferências, atualizações). */
  function investSeries(state, asOf) {
    const accs = state.accounts.filter(a => a.group === 'invest');
    if (!accs.length) return [];
    const ids = new Set(accs.map(a => a.id));
    const end = asOf || todayISO();
    const dates = new Set(accs.map(a => accountSince(state, a)));
    for (const m of state.movements) {
      if (m.status === 'pendente' || m.date > end) continue;
      if ((m.type === 'acerto' && ids.has(m.accountId)) || (m.type === 'transferencia' && (ids.has(m.accountId) || ids.has(m.toAccountId)))) dates.add(m.date);
    }
    const first = [...dates].sort()[0];
    return [...dates].filter(d => d >= first && d <= end).sort().map(d => { const x = investmentSummary(state, d); return { date: d, value: x.value, capital: x.capital, gain: x.gain }; });
  }
  /** Guarda o valor atual de cada posição numa data (values = {posiçãoId: cêntimos}). */
  function positionValueChanges(state, values, date, now) {
    const ch = [];
    for (const id of Object.keys(values)) {
      const p = state.positions.find(x => x.id === id);
      const v = values[id];
      if (!p || v == null || !Number.isFinite(v) || v < 0) continue;
      ch.push({ coll: 'positions', id, value: normPosition(Object.assign({}, p, { history: p.history.filter(h => h.date !== date).concat({ date, value: Math.round(v), at: now }), updatedAt: now })) });
    }
    return ch;
  }
  /** Lê um preço ou uma quantidade com vírgula ou ponto (até 8 casas): «112,35», «0,0123». */
  function parseDecimal(text) {
    let t = String(text == null ? '' : text).trim().replace(/\s/g, '');
    if (!t) return null;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    t = t.replace(',', '.');
    if (!/^\d*\.?\d+$/.test(t)) return null;
    const n = parseFloat(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  /** Preço, montante e unidades: com dois deles calcula o terceiro. Montante em cêntimos. */
  function solveLot(price, amount, units) {
    if (amount && price) return { amount, price, units: +(amount / 100 / price).toFixed(8) };
    if (amount && units) return { amount, units, price: +(amount / 100 / units).toFixed(6) };
    if (price && units) return { price, units, amount: Math.round(price * units * 100) };
    return { amount: amount || null, price: price || null, units: units || null };
  }

  // ---------------------------------------------------------------- categorias
  const REF_COLLS = ['movements', 'recurring', 'subscriptions', 'rules', 'budgets'];
  function refsTo(state, catId, subId) {
    const match = x => x.categoryId === catId && (subId === undefined || x.subId === subId);
    const r = {};
    for (const c of REF_COLLS) r[c] = state[c].filter(match).length;
    r.total = REF_COLLS.reduce((n, c) => n + r[c], 0);
    return r;
  }
  function dedupeBudgetChanges(state, changes, remapped) {
    // remapped: [{budget, value}] — evita dois orçamentos para a mesma categoria/subcategoria
    const key = b => b.categoryId + '|' + (b.subId || '') + '|' + (b.period || 'mensal');
    const movedIds = new Set(remapped.map(x => x.budget.id));
    const taken = new Set(state.budgets.filter(b => !movedIds.has(b.id)).map(key));
    for (const { budget, value } of remapped) {
      if (taken.has(key(value))) changes.push({ coll: 'budgets', id: budget.id, value: null });
      else { taken.add(key(value)); changes.push({ coll: 'budgets', id: budget.id, value }); }
    }
  }
  /** Junta `fromId` em `toId`: movimentos, orçamentos, regras, subscrições e recorrentes passam para o destino. */
  function mergeCategoryChanges(state, fromId, toId, now) {
    const from = state.categories.find(c => c.id === fromId), to = state.categories.find(c => c.id === toId);
    if (!from || !to || from.id === to.id) throw new Error('Escolhe duas categorias diferentes.');
    if (from.kind !== to.kind) throw new Error('Só podes juntar categorias do mesmo tipo.');
    const newTo = clone(to);
    const map = {};
    for (const s of from.subs) {
      const same = newTo.subs.find(t => placeKey(t.name) === placeKey(s.name));
      if (same) { map[s.id] = same.id; continue; }
      let id = s.id, n = 2;
      while (newTo.subs.some(t => t.id === id)) id = s.id + '-' + n++;
      newTo.subs.push({ id, name: s.name });
      map[s.id] = id;
    }
    newTo.updatedAt = now;
    const changes = [{ coll: 'categories', id: to.id, value: newTo }];
    const remap = x => Object.assign({}, x, { categoryId: to.id, subId: x.subId ? (map[x.subId] || null) : null, updatedAt: now });
    for (const c of ['movements', 'recurring', 'subscriptions', 'rules']) for (const x of state[c]) if (x.categoryId === from.id) changes.push({ coll: c, id: x.id, value: remap(x) });
    dedupeBudgetChanges(state, changes, state.budgets.filter(b => b.categoryId === from.id).map(b => ({ budget: b, value: remap(b) })));
    changes.push({ coll: 'categories', id: from.id, value: null });
    return changes;
  }
  /** Junta (ou apaga) uma subcategoria; toSubId null = passa a "sem subcategoria". */
  function mergeSubChanges(state, catId, fromSubId, toSubId, now) {
    const cat = state.categories.find(c => c.id === catId);
    if (!cat || !cat.subs.some(s => s.id === fromSubId)) throw new Error('Subcategoria não encontrada.');
    if (toSubId && (toSubId === fromSubId || !cat.subs.some(s => s.id === toSubId))) throw new Error('Escolhe outra subcategoria.');
    const newCat = clone(cat);
    newCat.subs = newCat.subs.filter(s => s.id !== fromSubId);
    newCat.updatedAt = now;
    const changes = [{ coll: 'categories', id: cat.id, value: newCat }];
    for (const c of ['movements', 'recurring', 'subscriptions', 'rules']) for (const x of state[c]) if (x.categoryId === catId && x.subId === fromSubId) changes.push({ coll: c, id: x.id, value: Object.assign({}, x, { subId: toSubId || null, updatedAt: now }) });
    dedupeBudgetChanges(state, changes, state.budgets.filter(b => b.categoryId === catId && b.subId === fromSubId).map(b => ({ budget: b, value: Object.assign({}, b, { subId: toSubId || null, updatedAt: now }) })));
    return changes;
  }
  function deleteCategoryChanges(state, catId, targetId, now) {
    if (refsTo(state, catId).total === 0) return [{ coll: 'categories', id: catId, value: null }];
    if (!targetId) throw new Error('Esta categoria está a ser usada. Escolhe para onde passam os movimentos.');
    return mergeCategoryChanges(state, catId, targetId, now);
  }
  function accountRefs(state, id) {
    return {
      movements: state.movements.filter(m => m.accountId === id || m.toAccountId === id).length,
      recurring: state.recurring.filter(r => r.accountId === id || r.toAccountId === id).length,
      subscriptions: state.subscriptions.filter(s => s.accountId === id).length,
      cards: state.cards.filter(c => c.payFrom === id && c.id !== id && cardOf(state, c.id)).length,
      positions: (state.positions || []).filter(p => p.accountId === id).length,
    };
  }
  function friendRefs(state, id) {
    return state.movements.filter(m => m.friendId === id || m.paidByFriendId === id || m.splits.some(s => s.friendId === id)).length;
  }

  // ---------------------------------------------------------------- validação
  function validateMovement(state, m) {
    if (!m || !TYPES.includes(m.type)) return ['Escolhe o tipo de movimento.'];
    const e = [];
    const acc = id => state.accounts.find(a => a.id === id);
    const pend = m.status === 'pendente';
    if (!isISODate(m.date)) e.push('Escolhe uma data válida.');
    if (m.type === 'acerto') {
      if (m.target == null) e.push('Indica o saldo real da conta.');
      else if (!isInt(m.amount) || m.amount === 0) e.push('O saldo indicado é igual ao da app — não há nada a acertar.');
    } else if (!pend && (!isInt(m.amount) || m.amount <= 0)) e.push('Indica um valor maior que zero.');
    const kind = { despesa: 'despesa', receita: 'receita', reembolso: 'despesa' }[m.type];
    if (kind) {
      const c = state.categories.find(x => x.id === m.categoryId);
      if (!c || c.kind !== kind) e.push('Escolhe uma categoria.');
      else if (m.subId && !c.subs.some(s => s.id === m.subId)) e.push('A subcategoria não pertence a esta categoria.');
    }
    if (m.type === 'despesa') {
      if (m.paidByFriendId) {
        if (!state.friends.some(f => f.id === m.paidByFriendId)) e.push('Escolhe o amigo que pagou.');
        if (m.accountId) e.push('Uma despesa paga por um amigo não sai de nenhuma conta tua.');
        if (m.splits.length) e.push('Uma despesa paga por um amigo não pode ser dividida.');
      } else if (!acc(m.accountId)) e.push('Escolhe a conta.');
      let sum = 0;
      const seen = new Set();
      for (const s of m.splits) {
        if (!state.friends.some(f => f.id === s.friendId)) e.push('Há um amigo na divisão que já não existe.');
        if (seen.has(s.friendId)) e.push('Um amigo aparece duas vezes na divisão.');
        seen.add(s.friendId);
        if (!isInt(s.amount) || s.amount <= 0) e.push('Cada parte de amigo tem de ser maior que zero.');
        sum += s.amount || 0;
      }
      if (isInt(m.amount) && sum > m.amount) e.push('As partes dos amigos somam mais do que o total da despesa.');
    } else if (m.type === 'receita' || m.type === 'reembolso' || m.type === 'acerto') {
      if (!acc(m.accountId)) e.push('Escolhe a conta.');
    } else if (m.type === 'transferencia') {
      if (!acc(m.accountId)) e.push('Escolhe a conta de origem.');
      if (!acc(m.toAccountId)) e.push('Escolhe a conta de destino.');
      if (m.accountId && m.accountId === m.toAccountId) e.push('A conta de origem e a de destino têm de ser diferentes.');
    } else if (m.type === 'divida') {
      if (!DEBT_TYPES.includes(m.debtType)) e.push('Escolhe o tipo de dívida.');
      if (!state.friends.some(f => f.id === m.friendId)) e.push('Escolhe o amigo.');
      if (!OLD_DEBTS.includes(m.debtType) && !acc(m.accountId)) e.push('Escolhe a conta.');
    }
    return [...new Set(e)];
  }

  // ---------------------------------------------------------------- cópia de segurança
  const BACKUP_APP = 'caderno-de-despesas';
  function exportBackup(state, now) {
    const data = normalizeState(state);
    return JSON.stringify({
      app: BACKUP_APP, format: data.cards.length ? 3 : Object.keys(DRAWERS).some(c => data[c].some(DRAWERS[c].holds)) ? 2 : 1,   // 2 e 3: uma versão antiga da app recusa a cópia em vez de a ler mal
      exportedAt: new Date(now || Date.now()).toISOString(),
      counts: { movements: data.movements.length, accounts: data.accounts.length, categories: data.categories.length },
      data,
    }, null, 1);
  }
  function parseBackup(text) {
    let o;
    try { o = JSON.parse(String(text || '').replace(/^﻿/, '')); } catch (e) { throw new Error('O ficheiro não é um JSON válido.'); }
    if (!o || typeof o !== 'object' || o.app !== BACKUP_APP || !o.data) throw new Error('Este ficheiro não é uma cópia de segurança do Caderno de Despesas.');
    if (toInt(o.format, 0) > 3) throw new Error('Esta cópia foi criada por uma versão mais recente da app.');
    const state = normalizeState(o.data);
    if (!state.accounts.length || !state.categories.length) throw new Error('A cópia não tem contas ou categorias — não a vou importar.');
    return { state, exportedAt: o.exportedAt || null };
  }
  /** Alterações que transformam `state` em `next` (para importar uma cópia). */
  function replaceAllChanges(state, next) {
    const changes = [];
    if (JSON.stringify(state.settings) !== JSON.stringify(next.settings)) changes.push({ coll: 'settings', value: next.settings });
    for (const c of COLLS) {
      const want = new Map(next[c].map(e => [e.id, e]));
      for (const e of state[c]) if (!want.has(e.id)) changes.push({ coll: c, id: e.id, value: null });
      const have = new Map(state[c].map(e => [e.id, e]));
      for (const e of next[c]) if (!have.has(e.id) || JSON.stringify(have.get(e.id)) !== JSON.stringify(e)) changes.push({ coll: c, id: e.id, value: e });
    }
    return changes;
  }

  const Core = {
    VERSION, COLLS, META_COLLS, TYPES, DEBT_TYPES, OLD_DEBTS, DEBT_SIGN, TYPE_LABEL, DEBT_LABEL, FOOD_CATEGORIES, MESES,
    accountSince, beforeStart, uncoveredRepayments, fixOldDebtChanges,
    ASSET_TYPES, ASSET_LABEL, ASSET_ONE, normPosition, normLot, positionStats, portfolio, investSeries, positionValueChanges, parseDecimal, solveLot,
    uid, slug, placeKey, clone, pad2,
    parseMoney, amountMatcher, formatMoney, moneyInput, formatCompact, formatPct,
    todayISO, isISODate, addDays, daysBetween, monthKey, monthStart, monthEnd, addMonths, daysInMonth,
    formatDate, formatDateShort, formatMonth, monthName, monthShort, weekday, formatDayHeader,
    firstOccurrence, nextOccurrence, computeNextDate, generateDue, subscriptionTotals, PERIOD_LABEL, PER_YEAR, DRAWERS, mainAccount, upcoming, deltaIn, balanceLine, readLine, cardOf, cardPayment, cardNext,
    normSettings, normMovement, NORM, normalizeState, defaultState,
    applyChanges, inverseChanges,
    myShare, equalSplit, accountDeltas, balances, balanceSummary, periodTotals, monthTotals, comparisonRange, categoryBreakdown, monthlySeries,
    yearComparisonRange, yearBreakdown, activeMonths, frequentEntries, tagSummaries, deleteTagChanges, fxToEur, fxRate, formatFx, investmentSummary, investUpdateChanges, normFx,
    findMovement, friendBalances, friendItems, markSplitPaidChanges, freeRepayment, coverSplitChanges, unmarkSplitPaidChanges, settleFriendChanges, payFriendChanges, linkedPayments, deleteMovementChanges,
    budgetStatus, budgetAlerts,
    sortedCategories, sortedSubs, mostUsedAccount, defaultAccountFor, suggestCategory, knownPlaces,
    refsTo, mergeCategoryChanges, mergeSubChanges, deleteCategoryChanges, accountRefs, friendRefs,
    validateMovement, exportBackup, parseBackup, replaceAllChanges,
  };
  root.Core = Core;
  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
})(typeof window !== 'undefined' ? window : globalThis);

