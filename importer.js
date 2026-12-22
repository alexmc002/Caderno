/* Importação de extratos bancários em PDF — Trade Republic, Revolut, ActivoBank e outros com saldo em cada linha.
   Recebe o texto do PDF com posições ({p, x, y, s}), reconhece o banco, separa os movimentos,
   confere-os com os saldos do extrato e propõe como registar cada um: categoria, transferência
   entre as tuas contas, reembolso de amigos, repetidos. Não grava nada: a interface mostra a
   proposta e só importa o que confirmares. Corre igual no Node (testes) e no navegador. */
(function (root) {
  'use strict';
  const C = root.Core || (typeof require === 'function' ? require('./core.js') : null);

  // ---------------------------------------------------------------- texto
  const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '');
  const up = s => fold(s).toUpperCase().replace(/[\s  ]+/g, ' ').trim();
  const words = s => up(s).replace(/[^A-Z0-9+]+/g, ' ').trim();
  const compact = s => up(s).replace(/[^A-Z0-9]/g, '');
  const ibanTail = s => { const c = compact(s); return c.length >= 12 ? c.slice(-8) : null; };
  function findIban(text) { const m = up(text).replace(/ (?=\d{4}\b)/g, '').match(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/); return m ? m[0] : null; }
  const err = msg => Object.assign(new Error(msg), { user: true });
  const pad = n => String(n).padStart(2, '0');
  function ymd(y, m, d) { const s = y + '-' + pad(+m) + '-' + pad(+d); return C.isISODate(s) ? s : null; }

  const SMALL = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para', 'por', 'of', 'the', 'and']);
  /** «POSTO BP CARNAXIDE» → «Posto BP Carnaxide». Texto que já tem minúsculas fica como está. */
  function titleCase(s) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    if (!t || /[a-zà-ÿ]/.test(t)) return t;
    return t.toLowerCase().replace(/[\p{L}\p{N}][\p{L}\p{N}']*/gu, (w, off) => {
      if (off > 0 && SMALL.has(w)) return w;
      if (w.length <= 3 && !/[aeiouyáéíóúâêôãõà0-9]/.test(w)) return w.toUpperCase();
      return w[0].toUpperCase() + w.slice(1);
    });
  }

  // ---------------------------------------------------------------- valores e datas
  const CUR = { '€': 'EUR', EUR: 'EUR', '¥': 'JPY', JPY: 'JPY', US$: 'USD', '$': 'USD', USD: 'USD', '£': 'GBP', GBP: 'GBP', HUF: 'HUF', Ft: 'HUF', CHF: 'CHF', CZK: 'CZK', 'Kč': 'CZK', PLN: 'PLN', 'zł': 'PLN', SEK: 'SEK', NOK: 'NOK', DKK: 'DKK', BRL: 'BRL', R$: 'BRL', CAD: 'CAD', AUD: 'AUD', MAD: 'MAD', TRY: 'TRY', RON: 'RON', BGN: 'BGN', ISK: 'ISK' };
  const CUR_RE = /^(.*?)\s*(€|EUR|¥|JPY|US\$|\$|USD|£|GBP|HUF|Ft|CHF|CZK|Kč|PLN|zł|SEK|NOK|DKK|BRL|R\$|CAD|AUD|MAD|TRY|RON|BGN|ISK)$/;
  /** «1 234,56 €», «5 674,07€», «-22,01€», «2 400¥», «15.00», «2.70 -» → {cents, cur}.
      Sem símbolo de moeda exige casas decimais, para não confundir com anos ou números de cartão. */
  function parseAmount(raw) {
    let s = String(raw == null ? '' : raw).replace(/[  ]/g, ' ').trim();
    if (!s || s.length > 24) return null;
    let neg = false;
    if (/^[-−–]/.test(s)) { neg = true; s = s.replace(/^[-−–]\s*/, ''); }
    if (/\s?[-−–]$/.test(s)) { neg = !neg; s = s.replace(/\s?[-−–]$/, ''); }
    let cur = null, m = s.match(CUR_RE);
    if (m && m[1]) { s = m[1].trim(); cur = CUR[m[2]]; }
    else if ((m = s.match(/^(€|US\$|R\$|\$|£)\s*(.+)$/))) { s = m[2].trim(); cur = CUR[m[1]]; }
    if (/^[-−–]/.test(s)) { neg = !neg; s = s.replace(/^[-−–]\s*/, ''); }
    if (!/^\d[\d ,.']*$/.test(s)) return null;
    let int = s, dec = '';
    const d = s.match(/^(.*\d)[,.](\d{1,2})$/);
    if (d) { int = d[1]; dec = d[2]; }
    if (!cur && !dec) return null;
    if (!/^\d{1,3}(?:[ .,']\d{3})*$/.test(int) && !/^\d+$/.test(int)) return null;
    const cents = parseInt(int.replace(/[ .,']/g, ''), 10) * 100 + (dec ? parseInt(dec.padEnd(2, '0'), 10) : 0);
    if (!Number.isFinite(cents)) return null;
    return { cents: neg ? -cents : cents, cur };
  }
  const MON = { JAN: 1, FEV: 2, FEB: 2, MAR: 3, ABR: 4, APR: 4, MAI: 5, MAY: 5, JUN: 6, JUL: 7, AGO: 8, AUG: 8, SET: 9, SEP: 9, OUT: 10, OCT: 10, NOV: 11, DEZ: 12, DEC: 12 };
  const MON_LONG = { JANEIRO: 1, FEVEREIRO: 2, MARCO: 3, ABRIL: 4, MAIO: 5, JUNHO: 6, JULHO: 7, AGOSTO: 8, SETEMBRO: 9, OUTUBRO: 10, NOVEMBRO: 11, DEZEMBRO: 12, JANUARY: 1, FEBRUARY: 2, MARCH: 3, APRIL: 4, JUNE: 6, JULY: 7, AUGUST: 8, SEPTEMBER: 9, OCTOBER: 10, NOVEMBER: 11, DECEMBER: 12 };
  /** «1 de novembro de 2026» / «1 November 2026» → ISO */
  function longDate(s) {
    const m = up(s).match(/(\d{1,2})(?: DE)? ([A-Z]+)(?: DE)? (\d{4})/);
    if (!m) return null;
    const mon = MON_LONG[m[2]] || MON[m[2].slice(0, 3)];
    return mon ? ymd(m[3], mon, m[1]) : null;
  }
  function dmy(s) { const m = String(s).match(/^(\d{2})[/.-](\d{2})[/.-](\d{4})$/); return m ? ymd(m[3], m[2], m[1]) : null; }

  // ---------------------------------------------------------------- linhas
  /** Junta os pedaços de texto em linhas, por página e de cima para baixo. */
  function toLines(items) {
    const pages = new Map();
    for (const it of items || []) {
      if (!it || it.s == null) continue;
      const s = String(it.s).replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!s) continue;
      const p = +it.p || 1;
      if (!pages.has(p)) pages.set(p, []);
      for (const part of splitMoney({ x: +it.x || 0, y: +it.y || 0, w: +it.w || 0, s, p, ph: +it.h || 842 })) pages.get(p).push(part);
    }
    const out = [];
    for (const p of [...pages.keys()].sort((a, b) => a - b)) {
      const list = pages.get(p).sort((a, b) => a.y - b.y || a.x - b.x);
      const lines = [];
      for (const it of list) {
        const l = lines.length ? lines[lines.length - 1] : null;
        if (l && Math.abs(it.y - l.y) <= 2.2) l.items.push(it);
        else lines.push({ page: p, y: it.y, ph: it.ph, items: [it] });
      }
      for (const l of lines) { l.items.sort((a, b) => a.x - b.x); l.text = l.items.map(i => i.s).join(' '); }
      out.push(...lines);
    }
    return out;
  }
  /** Alguns PDFs juntam dois valores num só pedaço («1,50 € 1 001,50 €»): separa-os, estimando a posição de cada um. */
  function splitMoney(it) {
    const s = it.s;
    let parts = null;
    if (/€.*\d.*€$/.test(s)) { const a = s.split(/€\s+/); parts = a.map((x, i) => (i < a.length - 1 ? x + '€' : x)); }
    else if (/^-?\d[\d,]*\.\d{2}(?: -)?(?: -?\d[\d,]*\.\d{2}(?: -)?)+$/.test(s)) parts = s.match(/-?\d[\d,]*\.\d{2}(?: -)?/g);
    if (!parts || parts.length < 2 || !parts.every(x => parseAmount(x))) return [it];
    let off = 0;
    return parts.map(x => { const i = s.indexOf(x, off); off = i + x.length; return Object.assign({}, it, { s: x.trim(), x: it.x + (it.w ? it.w * i / s.length : 0), w: it.w ? it.w * x.length / s.length : 0 }); });
  }
  /** Posição de uma palavra numa linha, mesmo que o PDF a tenha colado a outras («ENTRADA DE SAÍDA DE»). */
  function wordX(items, re) {
    for (const it of items) {
      const u = up(it.s), m = u.match(re);
      if (m) return it.x + (it.w && u.length ? it.w * (m.index / u.length) : 0);
    }
    return null;
  }
  const textIn = (items, x0, x1) => items.filter(i => i.x >= x0 && i.x < x1).map(i => i.s).join(' ').replace(/\s+/g, ' ').trim();
  function moneyIn(items, minX, cur) {
    return items.filter(i => i.x >= minX).map(i => ({ i, a: parseAmount(i.s) })).filter(o => o.a && (!cur || o.a.cur === cur || (cur === 'EUR' && o.a.cur == null)));
  }
  /** Do lado direito da linha: o último valor é o saldo, o anterior é o movimento; a coluna diz se entrou ou saiu. */
  function pickAmounts(ms, xIn, xOut) {
    if (!ms.length) return null;
    const byX = ms.slice().sort((a, b) => a.i.x - b.i.x);
    const bal = byX.length >= 2 ? byX[byX.length - 1] : null;
    const amt = byX.length >= 2 ? byX[byX.length - 2] : byX[0];
    const credit = Math.abs(amt.i.x - xIn) < Math.abs(amt.i.x - xOut);
    return { amount: (credit ? 1 : -1) * Math.abs(amt.a.cents), balance: bal ? bal.a.cents : null };
  }
  function newSection(label, currency) {
    return { id: null, label, currency: currency || 'EUR', iban: null, number: null, isMain: true, from: null, to: null, opening: null, closing: null, rows: [], checked: 0, mismatch: 0, endBalance: null };
  }
  function footerY(pl, re) {
    const ys = pl.filter(l => l.y > l.ph * 0.5 && re.test(up(l.text))).map(l => l.y);
    return Math.min(pl.length ? pl[0].ph * 0.93 : 1e9, ...ys);
  }

  // ---------------------------------------------------------------- Trade Republic
  function parseTR(lines) {
    const st = { bank: 'tr', bankName: 'Trade Republic', holder: null, sections: [], warnings: [] };
    const sec = newSection('Conta corrente', 'EUR');
    st.sections.push(sec);
    for (const l of lines.filter(x => x.page === 1)) {
      const u = up(l.text);
      const per = u.match(/(\d{1,2}) ([A-Z]{3,4})\.? (\d{4}) - (\d{1,2}) ([A-Z]{3,4})\.? (\d{4})/);
      if (per && !sec.from) {
        sec.from = ymd(per[3], MON[per[2].slice(0, 3)], per[1]);
        sec.to = ymd(per[6], MON[per[5].slice(0, 3)], per[4]);
        const di = l.items.findIndex(i => /^(DATA|DATE)$/.test(up(i.s)));
        if (di > 0) st.holder = l.items.slice(0, di).map(i => i.s).join(' ').trim() || null;
      }
      const ii = l.items.findIndex(i => up(i.s) === 'IBAN');
      if (ii >= 0 && l.items[ii + 1] && !sec.iban) sec.iban = compact(l.items[ii + 1].s);
      if (sec.opening == null && /^(CONTA CORRENTE|CASH ACCOUNT|CONTA A ORDEM)\b/.test(up(l.items[0].s))) {
        const ms = l.items.map(i => parseAmount(i.s)).filter(a => a && a.cur === 'EUR');
        if (ms.length >= 2) { sec.opening = ms[0].cents; sec.closing = ms[ms.length - 1].cents; }
      }
    }
    // cabeçalhos da tabela (repetem-se em cada página) e colunas
    let col = null;
    const hdr = new Set(), lastHdr = {};
    lines.forEach(l => {
      const u = up(l.text);
      if (!(/\bDATA\b/.test(u) && /\bTIPO\b/.test(u) && /DESCRI/.test(u) && /\bSALDO\b/.test(u))) return;
      const near = lines.filter(m => m.page === l.page && Math.abs(m.y - l.y) <= 9);
      near.forEach(m => hdr.add(m));
      lastHdr[l.page] = Math.max(lastHdr[l.page] || 0, ...near.map(m => m.y));
      if (!col) {
        const all = near.flatMap(m => m.items);
        col = { date: wordX(l.items, /\bDATA\b/), type: wordX(l.items, /\bTIPO\b/), desc: wordX(l.items, /DESCRI/), in: wordX(all, /ENTRADA/), out: wordX(all, /SAIDA/) };
      }
    });
    if (!col || col.in == null || col.out == null || col.desc == null) { st.warnings.push('Não encontrei a tabela de transações.'); return st; }
    if (col.type == null) col.type = col.date + 30;
    const foot = {};
    let blk = null, stop = false;
    const flush = () => {
      if (!blk) return;
      const its = blk.items;
      const kind = textIn(its, col.type - 4, col.desc - 4);
      const title = textIn(its, col.desc - 4, col.in - 8);
      const am = pickAmounts(moneyIn(its, col.in - 15, 'EUR').filter(o => o.a.cur === 'EUR'), col.in, col.out);
      const dm = blk.dm.match(/^(\d{1,2}) ([A-Za-zÇç]{3,4})\.?(?: (\d{4}))?$/);
      const year = blk.year || (dm && dm[3]) || (sec.from || C.todayISO()).slice(0, 4);
      const date = dm ? ymd(year, MON[up(dm[2]).slice(0, 3)], dm[1]) : null;
      if (date && am && am.amount) sec.rows.push({ date, kind, title, details: [], amount: am.amount, balance: am.balance });
      blk = null;
    };
    for (const l of lines) {
      if (stop) break;
      if (hdr.has(l) || l.y <= (lastHdr[l.page] || (l.page === 1 ? 1e9 : l.ph * 0.12))) continue;
      if (foot[l.page] == null) foot[l.page] = footerY(lines.filter(m => m.page === l.page), /^(TRADE REPUBLIC BANK GMBH, SUCURSAL|GERADO NO DIA|CREATED ON)/);
      if (l.y >= foot[l.page] - 1) continue;
      if (/^(SINTESE DO BALANCO|BALANCE OVERVIEW|NOTAS SOBRE)/.test(up(l.text))) { flush(); stop = true; break; }
      const dTok = l.items.find(i => Math.abs(i.x - col.date) < 10 && /^\d{1,2} [A-Za-zÇç]{3,4}\.?( \d{4})?$/.test(i.s));
      const yTok = l.items.find(i => Math.abs(i.x - col.date) < 10 && /^\d{4}$/.test(i.s));
      if (dTok) { flush(); blk = { dm: dTok.s, year: null, items: [] }; }
      if (!blk) continue;
      for (const it of l.items) if (it !== dTok && it !== yTok) blk.items.push(it);
      if (yTok) { blk.year = yTok.s; flush(); }
    }
    flush();
    return st;
  }

  // ---------------------------------------------------------------- Revolut
  const REV_DETAIL = /^(PARA|DE|CARTAO|REFERENCIA|TO|FROM|CARD|REFERENCE|COMISSAO|FEE|IS|MERCHANT|COMERCIANTE):|^(TAXA REVOLUT|REVOLUT RATE)/;
  function parseRevolut(lines) {
    const st = { bank: 'revolut', bankName: 'Revolut', holder: null, sections: [], warnings: [] };
    const byCur = {};
    const secFor = cur => {
      if (!byCur[cur]) { byCur[cur] = newSection(cur === 'EUR' ? 'Conta (EUR)' : 'Conta em ' + cur, cur); st.sections.push(byCur[cur]); }
      return byCur[cur];
    };
    let lastCur = 'EUR', iban = null;
    const pages = [...new Set(lines.map(l => l.page))];
    for (const p of pages) {
      const pl = lines.filter(l => l.page === p);
      let cur = null;
      for (const l of pl.slice(0, 6)) { const m = up(l.text).match(/(?:EXTRATO DE|STATEMENT(?: OF)?)\s+([A-Z]{3})\b/); if (m && CUR[m[1]]) { cur = m[1]; break; } }
      cur = cur || lastCur;
      lastCur = cur;
      const sec = secFor(cur);
      pl.forEach((l, k) => {
        const ii = l.items.findIndex(i => up(i.s) === 'IBAN');
        if (ii >= 0 && l.items[ii + 1]) {
          const ib = compact(l.items[ii + 1].s);
          if (/^[A-Z]{2}\d{2}/.test(ib)) { sec.iban = sec.iban || ib; iban = iban || ib; }
          if (!st.holder && k > 0) {
            const nm = pl[k - 1].items.filter(i => i.x < l.items[ii].x - 20).map(i => i.s).join(' ').trim();
            if (nm && !/\d/.test(nm)) st.holder = nm;
          }
        }
        const per = l.text.match(/(?:Operações da conta de|Account transactions from)\s+(.+?)\s+(?:a|to)\s+(\d.+)$/i);
        if (per && !sec.from) { sec.from = longDate(per[1]); sec.to = longDate(per[2]); }
        if (sec.opening == null && /^(CONTA \(|ACCOUNT \(|TOTAL$)/.test(up(l.items[0].s))) {
          const ms = l.items.map(i => parseAmount(i.s)).filter(a => a && a.cur === cur);
          if (ms.length >= 2) { sec.opening = ms[0].cents; sec.closing = ms[ms.length - 1].cents; }
        }
      });
      let col = null, hy = null;
      for (const l of pl) {
        const d = wordX(l.items, /DESCRICAO|DESCRIPTION/), o = wordX(l.items, /DINHEIRO RETIRADO|MONEY OUT/), n = wordX(l.items, /DINHEIRO RECEBIDO|MONEY IN/);
        if (d != null && o != null && n != null) { col = { desc: d, out: o, in: n }; hy = l.y; break; }
      }
      if (!col) continue;
      const fy = footerY(pl, /^(COMUNICAR PERDA|REPORT LOST|OBTER AJUDA|GET HELP|© ?\d{4})/);
      let row = null;
      const flush = () => { if (row) { finishRevolut(row, sec); row = null; } };
      for (const l of pl) {
        if (l.y <= hy + 9 || l.y >= fy - 1) continue;
        const dates = l.items.filter(i => i.x < col.desc - 8 && /^\d{2}\/\d{2}\/\d{4}$/.test(i.s));
        if (dates.length) {
          flush();
          row = { dates: dates.map(i => i.s), title: [textIn(l.items, col.desc - 4, col.out - 8)], details: [], am: pickAmounts(moneyIn(l.items, col.out - 15, cur).filter(o => o.a.cur === cur), col.in, col.out), fx: null };
          continue;
        }
        if (!row) continue;
        const txt = textIn(l.items, col.desc - 4, col.out - 8);
        const fx = moneyIn(l.items, col.out - 15).find(o => o.a.cur && o.a.cur !== cur);
        if (fx && !row.fx) row.fx = { cur: fx.a.cur, amount: Math.abs(fx.a.cents) };
        if (txt) (row.details.length || REV_DETAIL.test(up(txt)) ? row.details : row.title).push(txt);
      }
      flush();
    }
    if (iban) for (const s of st.sections) s.iban = s.iban || iban;
    return st;
  }
  function finishRevolut(row, sec) {
    const dates = row.dates.map(dmy).filter(Boolean).sort();
    if (!dates.length || !row.am || !row.am.amount) return;
    const d = { para: '', de: '', ref: '', card: false };
    let key = null;
    for (const t of row.details) {
      const u = up(t);
      const m = u.match(/^(PARA|TO|DE|FROM|REFERENCIA|REFERENCE|CARTAO|CARD):\s*/);
      if (m) {
        key = { PARA: 'para', TO: 'para', DE: 'de', FROM: 'de', REFERENCIA: 'ref', REFERENCE: 'ref', CARTAO: 'card', CARD: 'card' }[m[1]];
        if (key === 'card') { d.card = true; key = null; continue; }
        d[key] = t.slice(t.indexOf(':') + 1).trim();
      } else if (/^(TAXA REVOLUT|REVOLUT RATE|COMISSAO|FEE|IS):?/.test(u)) key = null;
      else if (key) d[key] = (d[key] + ' ' + t).trim();
    }
    sec.rows.push({ date: dates[0], kind: '', title: row.title.join(' ').replace(/\s+/g, ' ').trim(), details: row.details, para: d.para, de: d.de, ref: d.ref, card: d.card, fx: row.fx, amount: row.am.amount, balance: row.am.balance });
  }

  // ---------------------------------------------------------------- ActivoBank
  function parseActivo(lines) {
    const st = { bank: 'activo', bankName: 'ActivoBank', holder: null, sections: [], warnings: [] };
    const p1 = lines.filter(l => l.page === 1);
    const marks = i => /^#[SE]#/.test(i.s);
    for (const l of p1) {
      const its = l.items.filter(i => !marks(i));
      const t = its.map(i => i.s).join(' ');
      if (l.items.some(marks) && its.length && its[0].x > 200 && /^[A-ZÀ-Ý' .-]+$/.test(t) && t.split(' ').length >= 2) { st.holder = t; break; }
    }
    let mainIban = null, year0 = null;
    for (const l of p1) {
      const k = l.items.findIndex(i => /^IBAN:?$/.test(up(i.s)));
      if (k >= 0 && !mainIban) mainIban = compact(l.items.slice(k + 1).filter(i => !marks(i)).map(i => i.s).join('')) || null;
      const y = l.text.match(/^(\d{2})\/(\d{2})\/(\d{2})\b/);
      if (y && !year0) year0 = 2000 + +y[1];
    }
    let sec = null, col = null, open = false, last = null;
    const toDate = md => {
      const [mm, dd] = md.split('.').map(Number);
      let y = sec.from ? +sec.from.slice(0, 4) : (year0 || +C.todayISO().slice(0, 4));
      const m0 = sec.from ? +sec.from.slice(5, 7) : mm;
      if (mm < m0 - 6) y++; else if (mm > m0 + 6) y--;
      return ymd(y, mm, dd);
    };
    for (const l of lines) {
      const its = l.items.filter(i => i.x >= 40 && !marks(i));
      if (!its.length) continue;
      const u = up(its.map(i => i.s).join(' '));
      const sh = u.match(/^CONTA ([A-Z0-9 .-]+?) N\. ?(\d{6,}) MOEDA: ?([A-Z]{3})/);
      if (sh) {
        sec = newSection('Conta ' + titleCase(sh[1]).replace(/Poupeup/i, 'PoupeUp'), sh[3]);
        sec.number = sh[2];
        sec.isMain = !/POUP/.test(sh[1]);
        if (sec.isMain && !st.sections.some(s => s.isMain)) sec.iban = mainIban;
        st.sections.push(sec); col = null; open = true; last = null;
        continue;
      }
      if (!sec) continue;
      const per = u.match(/EXTRATO DE (\d{4})\/(\d{2})\/(\d{2}) A (\d{4})\/(\d{2})\/(\d{2})/);
      if (per) { sec.from = ymd(per[1], per[2], per[3]); sec.to = ymd(per[4], per[5], per[6]); continue; }
      if (/DESCRITIVO/.test(u) && /\bSALDO\b/.test(u) && /DEBITO/.test(u)) {
        col = { desc: wordX(its, /DESCRITIVO/), deb: wordX(its, /DEBITO/), cred: wordX(its, /CREDITO/), bal: wordX(its, /\bSALDO\b/) };
        continue;
      }
      if (!col || !open || col.deb == null || col.cred == null) continue;
      if (/^SALDO INICIAL/.test(u)) { const a = moneyIn(its, col.deb - 15).pop(); if (a) sec.opening = a.a.cents; continue; }
      if (/^SALDO FINAL/.test(u)) { const a = moneyIn(its, col.deb - 15).pop(); if (a) sec.closing = a.a.cents; open = false; last = null; continue; }
      if (/^(SALDO DISPONIVEL|SALDO CONTABILISTICO|A TRANSPORTAR|TRANSPORTE)\b/.test(u)) continue;
      const dItems = its.filter(i => i.x < col.desc - 15 && /^\d{2}\.\d{2}( \d{2}\.\d{2})?$/.test(i.s));
      if (dItems.length) {
        const mds = dItems.flatMap(i => i.s.split(' '));
        const dates = mds.map(toDate).filter(Boolean).sort();
        const am = pickAmounts(moneyIn(its, col.deb - 15), col.cred, col.deb);
        const title = textIn(its, col.desc - 5, col.deb - 12);
        if (dates.length && am && am.amount) { last = { date: dates[0], kind: '', title, details: [], amount: am.amount, balance: am.balance }; sec.rows.push(last); }
        continue;
      }
      if (last && its.every(i => i.x >= col.desc - 5 && i.x < col.deb - 12)) last.title = (last.title + ' ' + its.map(i => i.s).join(' ')).trim();
    }
    return st;
  }

  // ---------------------------------------------------------------- outros bancos
  /* Sem formato conhecido: procura linhas com data, descrição, valor e saldo, e só aceita o extrato se cada valor explicar
     a passagem de um saldo para o seguinte. Uma linha perdida ou mal lida quebra a conta, e aí não se importa nada.
     shortcut: extratos sem saldo em cada linha (cartões de crédito, N26) não passam; precisam de um leitor próprio. */
  const BANKS = [[/CAIXA GERAL DE DEPOSITOS|CAIXADIRECTA/, 'Caixa Geral de Depósitos'], [/ACTIVO ?BANK/, 'ActivoBank'], [/MILLENNIUM/, 'Millennium bcp'], [/SANTANDER/, 'Santander'], [/NOVO ?BANCO|SALDO CONTROLO/, 'novobanco'], [/\bBPI\b/, 'BPI'], [/MONTEPIO/, 'Montepio'], [/CREDITO AGRICOLA/, 'Crédito Agrícola'], [/BANKINTER/, 'Bankinter'], [/\bABANCA\b/, 'ABANCA'], [/BANCO CTT/, 'Banco CTT'], [/\bMOEY\b/, 'moey!'], [/\bWISE\b/, 'Wise'], [/REVOLUT/, 'Revolut'], [/TRADE REPUBLIC/, 'Trade Republic']];
  const GLUED = /^(.*\S)\s+([-−+]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}|[-−+]?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})$/;
  /** Valores no fim de uma linha, da esquerda para a direita, e o que sobra dela. «100,00 D» é negativo. */
  function moneyTail(items) {
    const rest = [], ms = [];
    for (const i of items) {
      if (/^(€|EUR)$/i.test(i.s)) continue;
      const p = rest[rest.length - 1];
      if (/^[DC]$/.test(i.s) && p && parseAmount(p.s)) rest[rest.length - 1] = Object.assign({}, p, { s: p.s + ' ' + i.s });
      else rest.push(i);
    }
    while (rest.length) {
      const it = rest[rest.length - 1], dc = it.s.match(/^(.*\d)\s?([DC])$/), a = parseAmount((dc ? dc[1] : it.s).replace(/^\+\s?/, ''));
      if (a) { ms.unshift({ cents: dc && dc[2] === 'D' ? -Math.abs(a.cents) : a.cents, x: it.x + it.w, cur: a.cur }); rest.pop(); continue; }
      const t = it.s.replace(/\s?(€|EUR)$/, '').match(GLUED);
      if (!t) break;
      const w = it.w * t[1].length / it.s.length;
      rest[rest.length - 1] = Object.assign({}, it, { s: t[1], w });
      ms.unshift({ cents: parseAmount(t[2].replace(/^\+/, '')).cents, x: it.x + it.w - (it.s.length - t[0].length), cur: null });
    }
    return { ms, rest };
  }
  /** Data no início de um texto: números por interpretar, ou dia e mês por extenso. */
  function dateHead(s) {
    let m = s.match(/^(\d{1,4})([./-])(\d{1,2})(?:\2(\d{2,4}))?(?=\s|$)/);
    if (m) return { n: [m[1], m[3], m[4]], len: m[0].length };
    m = up(s).match(/^(\d{1,2})[ /-]?(?:DE )?([A-Z]{3,9})\.?(?:[ /-](?:DE )?(\d{4}))?(?=\s|$)/);
    const mon = m && (MON_LONG[m[2]] || (m[2].length === 3 && MON[m[2]]));
    return mon ? { ymd: [m[3], mon, m[1]], len: m[0].length } : null;
  }
  /** Lê todas as datas da mesma maneira: a que dá datas válidas, mais juntas e mais perto da data do extrato. */
  function readDates(heads, ref) {
    const year = ([y, m, d]) => {
      if (y) return ymd(y.length === 2 ? '20' + y : y, m, d);
      return [-1, 0, 1].map(k => ymd(+ref.slice(0, 4) + k, m, d)).filter(Boolean).sort((a, b) => Math.abs(C.daysBetween(a, ref)) - Math.abs(C.daysBetween(b, ref)))[0] || null;
    };
    let best = null;
    for (const read of [n => [n[2], n[1], n[0]], n => (n[2] ? n : [null, n[0], n[1]])]) {
      const ds = heads.map(h => year(h.ymd || read(h.n)));
      if (ds.some(d => !d)) continue;
      const s = ds.slice().sort(), score = C.daysBetween(s[0], s[s.length - 1]) + Math.abs(C.daysBetween(s[s.length - 1], ref));
      if (!best || score < best.score) best = { ds, score };
    }
    return best && best.ds;
  }
  /** Confirma a sequência de saldos e tira dela o sinal de cada valor. `k`: posição do saldo a contar da direita. */
  function followBalances(rows, opening, k) {
    const out = [], xs = { 1: [], '-1': [] };
    let bal = opening, first = null, signed = false;
    for (const r of rows) {
      const b = r.ms[r.ms.length - k], vals = r.ms.slice(0, -k);
      if (!b || !vals.length) return null;
      if (vals.some(v => v.cents < 0)) signed = true;
      if (bal == null) { first = { r, b, vals: vals.filter(v => v.cents) }; if (first.vals.length !== 1) return null; out.push(null); } else {
        const diff = b.cents - bal, hit = vals.find(v => v.cents === diff) || vals.find(v => v.cents > 0 && v.cents === -diff);
        if (!hit) return null;
        if (diff) { xs[Math.sign(diff)].push(hit.x); out.push(Object.assign({}, r, { amount: diff, balance: b.cents })); }
      }
      bal = b.cents;
    }
    if (out.length < (first ? 2 : 1)) return null;
    if (first) {
      // Sem saldo inicial, o sinal do primeiro valor vem da coluna em que está.
      const v = first.vals[0], far = s => (xs[s].length ? Math.min(...xs[s].map(x => Math.abs(x - v.x))) : null), i = far(1), o = far(-1);
      const sign = signed ? Math.sign(v.cents) : i != null && o != null ? (i === o ? 0 : i < o ? 1 : -1) : i != null ? (i < 8 ? 1 : -1) : (o < 8 ? -1 : 1);
      if (!sign) return null;
      out[0] = Object.assign({}, first.r, { amount: sign * Math.abs(v.cents), balance: first.b.cents });
    }
    return out;
  }
  function parseOther(lines) {
    // Há PDFs que usam hífenes e parênteses tipográficos, que não são os do teclado («22‐12‐2026», «‐ 40,00 €», «﴾ATM﴿»).
    const plain = s => s.replace(/[\u2010\u2011]/g, '-').replace(/[\ufd3e\ufd3f]/g, ' ').replace(/\s+/g, ' ').trim();
    lines = lines.map(l => Object.assign({}, l, { text: plain(l.text), items: l.items.map(i => Object.assign({}, i, { s: plain(i.s) })).filter(i => i.s) })).filter(l => l.items.length);
    const raw = [];
    let sec = { rows: [], opening: null, closing: null }, last = null, above = null, firstRow = null;
    raw.push(sec);
    for (const l of lines) {
      const { ms, rest } = moneyTail(l.items);
      let t = rest.map(i => i.s).join(' ');
      const h = dateHead(t);
      if (h) { t = t.slice(h.len).trim(); const h2 = dateHead(t); if (h2) t = t.slice(h2.len).trim(); }
      const u = up(t);
      if (ms.length && /^(SALDO (INICIAL|ANTERIOR)|(OPENING|STARTING|PREVIOUS) BALANCE)/.test(u)) {
        const v = ms[ms.length - 1].cents;
        if (sec.rows.length) { sec = { rows: [], opening: null, closing: null }; raw.push(sec); }
        sec.opening = v; last = null;
      } else if (ms.length && /^(SALDO (FINAL|ATUAL|ACTUAL)|(CLOSING|ENDING) BALANCE)/.test(u)) { if (sec.rows.length) sec.closing = ms[ms.length - 1].cents; last = null; }
      else if (/^(SALDO|TOTAL|A TRANSPORTAR|TRANSPORTE)\b/.test(u)) last = null;
      else if (h && ms.length > (t ? 0 : 1)) {
        const x = (rest.find(i => !dateHead(i.s)) || rest[0]).x, text = t ? [{ t, y: l.y }] : [];
        // Data a meio de uma descrição de duas linhas: a primeira linha dela ficou logo acima.
        if (!t && above && above.page === l.page && l.y - above.y < 9) { if (last && last.text[last.text.length - 1] === above) last.text.pop(); text.push(above); }
        last = { h, ms, text, page: l.page, y: l.y, x: t ? x : 0 };
        sec.rows.push(last);
        firstRow = firstRow || l;
      } else if (!h && !ms.length) {
        above = { t, y: l.y, page: l.page };
        if (last && last.text.length < 3 && l.page === last.page && l.y - last.y < 14 && l.items[0].x >= last.x - 3) { last.text.push(above); last.y = l.y; } else last = null;
      } else last = null;
    }
    const found = raw.filter(s => s.rows.length);
    if (!found.length) return null;
    const p1 = lines.filter(l => l.page === 1), k1 = firstRow.page === 1 ? p1.indexOf(firstRow) : p1.length;
    const head = up(p1.slice(0, k1).map(l => l.text).join(' ')), foot = up(p1.filter(l => l.y > l.ph * 0.85).map(l => l.text).join(' '));
    const full = [...(head + ' ' + foot).matchAll(/\b(\d{2})[/.-](\d{2})[/.-](\d{4})\b|\b(\d{4})[/.-](\d{2})[/.-](\d{2})\b/g)].map(m => (m[1] ? ymd(m[3], m[2], m[1]) : ymd(m[4], m[5], m[6]))).concat(longDate(head)).filter(d => d && d <= C.todayISO()).sort();
    const all = found.flatMap(s => s.rows), ds = readDates(all.map(r => r.h), full[full.length - 1] || C.todayISO());
    if (!ds) return null;
    all.forEach((r, i) => { r.date = ds[i]; });
    const name = BANKS.find(([re]) => re.test(head)) || BANKS.find(([re]) => re.test(foot));
    const pt = head.match(/\bPT ?50(?: ?\d){21}\b/), cur = all.map(r => r.ms[r.ms.length - 1].cur).find(Boolean) || (head.match(/\bMOEDA:? ([A-Z]{3})\b/) || [])[1];
    const st = { bank: 'outro', bankName: name ? name[1] : 'Outro banco', holder: null, sections: [], warnings: [] };
    // novobanco: o titular vem logo antes do resumo, e o número da conta no topo da tabela.
    const ri = p1.findIndex(l => /^RESUMO DE CONTA$/.test(up(l.text))), who = ri > 0 ? p1[ri - 1].text : '', num = head.match(/\bCONTA (\d{4} \d{4} \d{4})\b/);
    if (/^[^\d]+$/.test(who) && nameTokens(who).length >= 2) st.holder = who;
    // Nomes cortados pelo banco («P/ ANA MARIA SIL»): completa-os quando só podem ser o titular.
    const complete = t => { const x = st.holder && t.match(/^(.* (?:P\/|DE) )(\S+ \S.*)$/i); return x && up(st.holder).startsWith(up(x[2])) ? x[1] + st.holder : t; };
    for (const s of found) {
      const down = s.rows[0].date > s.rows[s.rows.length - 1].date;   // do mais recente para o mais antigo
      const rows = down ? s.rows.slice().reverse() : s.rows, open = down ? null : s.opening;
      const ok = followBalances(rows, open, 1) || followBalances(rows, open, 2);
      if (!ok) return null;
      const n = newSection(found.length > 1 ? 'Conta ' + (st.sections.length + 1) : 'Conta', cur);
      n.iban = st.sections.length ? null : pt ? compact(pt[0]) : findIban(head);
      n.number = !st.sections.length && num ? compact(num[1]) : null;
      n.opening = ok[0].balance - ok[0].amount;
      n.closing = down ? null : s.closing;
      n.rows = ok.map(r => ({ date: r.date, kind: '', title: complete(r.text.map(x => x.t).join(' ')), details: [], amount: r.amount, balance: r.balance }));
      st.sections.push(n);
    }
    return st;
  }

  // ---------------------------------------------------------------- leitura
  const PARSERS = { tr: parseTR, revolut: parseRevolut, activo: parseActivo };
  function detect(lines) {
    const p1 = lines.filter(l => l.page === 1);
    const head = p1.slice(0, 12).map(l => up(l.text)).join(' | ');
    const all = p1.map(l => up(l.text)).join(' | ');
    if (/TRADE REPUBLIC/.test(head)) return 'tr';
    if (/REVOLUT/.test(head)) return 'revolut';
    if (/ACTIVOBANK|ACTIVO BANK|ACTVPTPL/.test(all)) return 'activo';
    return null;
  }
  /** Confere cada movimento com o saldo do extrato. Se o sinal estiver trocado e o saldo provar o contrário, corrige. */
  function reconcile(sec) {
    let bal = sec.opening;
    sec.checked = 0; sec.mismatch = 0;
    for (const r of sec.rows) {
      if (r.balance != null && bal != null) {
        const diff = r.balance - bal;
        if (diff === r.amount) sec.checked++;
        else if (diff === -r.amount) { r.amount = -r.amount; sec.checked++; }
        else { sec.mismatch++; r.warn = true; }
      }
      bal = r.balance != null ? r.balance : (bal != null ? bal + r.amount : null);
    }
    sec.endBalance = bal;
    if (sec.closing != null && bal != null && bal !== sec.closing) sec.mismatch++;
  }
  function finalize(st, sec) {
    reconcile(sec);
    if (!sec.from && sec.rows.length) sec.from = sec.rows.map(r => r.date).sort()[0];
    if (!sec.to && sec.rows.length) sec.to = sec.rows.map(r => r.date).sort().slice(-1)[0];
    const tail = sec.number ? sec.number.slice(-8) : (sec.iban ? ibanTail(sec.iban) : null);
    sec.id = [st.bank, st.bank === 'revolut' ? sec.currency : null, tail || C.slug((st.bank === 'outro' ? st.bankName + ' ' : '') + sec.label)].filter(Boolean).join(':');
    const seen = {};
    for (const r of sec.rows) {
      const base = sec.id + '|' + r.date + '|' + r.amount + '|';
      if (r.balance != null) r.key = base + 'b' + r.balance;
      else { const k = base + words(r.title).slice(0, 24); seen[k] = (seen[k] || 0) + 1; r.key = base + 'n' + seen[k] + ':' + words(r.title).slice(0, 24); }
    }
  }
  /** Lê um extrato a partir dos pedaços de texto do PDF. Lança um erro com mensagem para a pessoa se não der. */
  function parse(items, fileName) {
    const lines = toLines(items);
    if (!lines.length) throw err('Este PDF não tem texto que eu consiga ler (pode ser uma imagem digitalizada).');
    const bank = detect(lines);
    let st = bank && PARSERS[bank](lines);
    const empty = x => !x || !x.sections.some(s => s.rows.length);
    if (empty(st)) {
      const other = parseOther(lines);
      if (other) st = other;
      else if (!st) throw err('Não consegui ler este extrato com segurança. Fora da Trade Republic, da Revolut e do ActivoBank, preciso de data, valor e saldo em cada linha. Usa «Colar movimentos».');
    }
    st.file = fileName || null;
    for (const sec of st.sections) finalize(st, sec);
    if (empty(st)) throw err(`É um extrato de ${st.bankName}, mas não encontrei movimentos. Se os tem, o formato é diferente dos que conheço: usa «Colar movimentos».`);
    return st;
  }

  // ---------------------------------------------------------------- análise de cada movimento
  const base = r => ({ flow: r.amount < 0 ? 'out' : 'in', merchant: null, party: null, partyIban: null, ref: null, detail: '', card: false, atm: false, interest: false, fee: false, topup: false, exchange: false, savings: false, p2p: false, raw: '' });
  function analyzeTR(r) {
    const a = base(r), t = up(r.kind), d = r.title;
    if (/JUROS|INTEREST/.test(t)) a.interest = true;
    else if (/CARTAO|CARD/.test(t)) { a.card = true; a.merchant = d; }
    else if (/TRANSFER/.test(t)) {
      const m = d.match(/^(?:Outgoing transfer for|Incoming transfer from|Transfer(?:ência)? (?:para|de|for|from))\s+(.+?)\s*(?:\(([A-Z]{2}\d{2}[A-Z0-9 ]{11,40})\))?\s*$/i);
      if (m) { a.party = m[1].trim(); a.partyIban = m[2] ? compact(m[2]) : null; } else { a.party = d.replace(/\(.*?\)/g, '').trim() || null; a.partyIban = findIban(d); }
    } else a.merchant = d || r.kind;
    a.raw = [r.kind, d].filter(Boolean).join(' · ');
    return a;
  }
  function analyzeRevolut(r) {
    const a = base(r), t = r.title, u = up(t);
    a.ref = r.ref || null; a.card = !!r.card; a.detail = r.para || '';
    const partyText = (a.flow === 'out' ? r.para : r.de) || r.para || r.de || '';
    a.partyIban = findIban(partyText);
    const partyName = partyText.replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/, '').split(',')[0].trim();
    let m;
    if (/^CARREGAMENTO COM |^TOP-?UP (BY|WITH) |^(APPLE|GOOGLE) PAY TOP-?UP/.test(u)) a.topup = true;
    else if ((m = t.match(/^Carregamento de (.+)$/i)) || (m = t.match(/^(?:Top-?up|Payment) from (.+)$/i))) a.party = m[1];
    else if (/^TRANSFER/.test(u)) {
      m = t.match(/\b(?:para|to)\s+(.+)$/i) || t.match(/\b(?:de|from)\s+(.+)$/i);
      a.party = m ? m[1] : (partyName || null);
      if (!a.party) a.merchant = 'Transferência';
    } else if (/^(CAMBIO|EXCHANGED? )/.test(u)) a.exchange = true;
    else if (/^(PAYMENT|PAGAMENTO)$/.test(u)) { a.p2p = true; a.party = partyName || null; }
    else if (!a.card && /\bFEE\b|COMISSAO|^TAXA /.test(u)) a.fee = true;
    else a.merchant = t;
    if (a.party && partyName && !a.card && words(partyName).split(' ').length > words(a.party).split(' ').length && words(partyName).includes(words(a.party).split(' ')[0])) a.party = partyName;
    a.raw = t + (r.ref ? ' · ' + r.ref : '');
    return a;
  }
  function analyzeActivo(r) {
    const a = base(r), t = r.title.replace(/\s+/g, ' ').trim(), u = up(t);
    let m;
    if (/^COMPRA\b/.test(u)) { a.card = true; a.merchant = t.replace(/^COMPRA\s+(?:\d{4}\s+)?/i, ''); }
    else if (/^LEV(\.|ANTAMENTO)?\b/.test(u)) a.atm = true;
    else if ((m = t.match(/^TRF\.?\s+MB\s*WAY\s+(?:P\/O?|DE|PARA)\s+(.+)$/i))) { a.party = m[1]; a.p2p = true; }
    else if ((m = t.match(/^TRF\.?\s+P\/O\s+(.+)$/i))) a.party = m[1];
    else if ((m = t.match(/^TRF\.?\s+(?:P\/|PARA\s)\s*(.+)$/i))) a.party = m[1];
    else if ((m = t.match(/^TRF\.?\s+DE\s+(.+)$/i))) a.party = m[1];
    else if (/^(COM\.|COMISS|IMP\.? ?SELO|IMPOSTO|MANUT)/.test(u)) a.fee = true;
    else if (/^JUROS/.test(u)) a.interest = true;
    else if ((m = t.match(/^(?:PAG\.?|PAGAMENTO)\s+(?:\d{4}\s+)?(.+)$/i))) a.merchant = m[1];
    else if ((m = t.match(/^(?:DD|DEB\.? ?DIR(?:ECTO)?\.?)\s+(.+)$/i))) a.merchant = m[1];
    else a.merchant = t;
    if (/POUPEUP|POUPANCA/.test(u)) a.savings = true;
    a.raw = t;
    return a;
  }
  /** Descrições do novobanco. O que não reconhece segue as regras do ActivoBank, que servem à maioria dos bancos portugueses. */
  function analyzeOther(r) {
    const a = base(r), t = r.title;
    a.raw = t;
    let m;
    if (/^DEPOSITO NUMERARIO\b/i.test(t)) a.atm = true;
    else if (/^PAGAMENTO BAIXO VALOR\b/i.test(t)) { a.card = true; a.merchant = 'Pagamento de baixo valor'; }
    else if (/^PAGAMENTO PRESTACAO CH\b/i.test(t)) a.merchant = 'Prestação do crédito habitação';
    else if (/^PAG ESTADO\b/i.test(t)) a.merchant = 'Pagamento ao Estado';
    else if (/^TRANSFERENCIA CONTA SERVICO\b/i.test(t)) a.savings = true;
    else if ((m = t.match(/^COMPRA\b.*?\bCARTAO [* ]*\d{3,4}\*? (.+)$/i)) || (m = t.match(/^(?!LEV)(.+?) [\d.,]+ [A-Z]{3} CARTAO [* ]*\d{3,4}\*?$/i))) { a.card = true; a.merchant = m[1]; }
    else if ((m = t.match(/^COBRANCA SDD (.+?)(?: ADC \S+)?$/i)) || (m = t.match(/^PAG SERV (.+?)(?: (?:App|Online|ATM|MB) [\d ]+)?$/i))) a.merchant = m[1];
    else if ((m = t.match(/^TRF\b.+? (?:P\/|DE ) ?(.+)$/i))) { a.party = m[1]; a.p2p = /MB ?WAY/i.test(t); }
    else return analyzeActivo(r);
    return a;
  }
  const ANALYZE = { tr: analyzeTR, revolut: analyzeRevolut, activo: analyzeActivo, outro: analyzeOther };

  // ---------------------------------------------------------------- comerciantes conhecidos
  // [padrão, nome a mostrar (ou null para manter o do extrato), categoria, subcategoria]
  const KNOWN = [
    [/PADARIA PORTUGUESA|PAD PORT /, 'A Padaria Portuguesa', 'restauracao', 'Cafés e snacks'],
    [/UBER ?EATS/, 'Uber Eats', 'restauracao', 'Take-away/Entregas'], [/BOLT ?FOOD/, 'Bolt Food', 'restauracao', 'Take-away/Entregas'], [/GLOVO/, 'Glovo', 'restauracao', 'Take-away/Entregas'],
    [/MCDONALD/, "McDonald's", 'restauracao', 'Refeições fora'], [/BURGER KING/, 'Burger King', 'restauracao', 'Refeições fora'], [/\bKFC\b/, 'KFC', 'restauracao', 'Refeições fora'],
    [/TELEPIZZA/, 'Telepizza', 'restauracao', 'Take-away/Entregas'], [/DOMINO ?'?S|DOMINOS/, "Domino's", 'restauracao', 'Take-away/Entregas'], [/STARBUCKS/, 'Starbucks', 'restauracao', 'Cafés e snacks'],
    [/SOGENAVE/, 'Sogenave', 'restauracao', 'Cafés e snacks'], [/VENDING|VENDIG/, null, 'restauracao', 'Cafés e snacks'], [/PASTELARIA|\bCAFE\b|CAFETARIA|\bSNACK|CONFEITARIA|GELATARIA|\bQUIOSQUE\b/, null, 'restauracao', 'Cafés e snacks'],
    [/RESTAURANTE|\bTASCA\b|SUSHI|PIZZ|BURGER|TABERNA|CHURRASQ|MARISQUEIRA|CERVEJARIA|\bGRILL\b/, null, 'restauracao', 'Refeições fora'],
    [/\bCONTINENTE\b/, null, 'alimentacao', 'Supermercado'], [/PINGO DOCE/, null, 'alimentacao', 'Supermercado'], [/\bLIDL\b/, null, 'alimentacao', 'Supermercado'], [/\bALDI\b/, null, 'alimentacao', 'Supermercado'],
    [/MERCADONA|AUCHAN|INTERMARCHE|MINIPRECO|\bSPAR\b|AMANHECER|E\.LECLERC|LECLERC/, null, 'alimentacao', 'Supermercado'], [/MERCEARIA|PADARIA|PANIFICADORA|TALHO|FRUTARIA/, null, 'alimentacao', 'Mercearia/Padaria'],
    [/\bUBER\b|\bUBR\b|PENDING\.UBER/, 'Uber', 'transporte', 'TVDE'], [/\bBOLT\b/, 'Bolt', 'transporte', 'TVDE'], [/FREE ?NOW|\bCABIFY\b/, null, 'transporte', 'TVDE'],
    [/\bGALP\b|\bBP\b|REPSOL|\bPRIO\b|CEPSA|\bSHELL\b/, null, 'transporte', 'Combustível'], [/VIA ?VERDE|\bBRISA\b|ASCENDI/, null, 'transporte', 'Portagens/Via Verde'],
    [/\bEMEL\b|\bSABA\b|EMPARK|TELPARK|ESTACIONAMENTO|PARKING/, null, 'transporte', 'Estacionamento'],
    [/CARREG\.? ?TIT/, 'Carregamento de passe', 'transporte', 'Transportes públicos'],
    [/CARRIS METROPOLITANA/, 'Carris Metropolitana', 'transporte', 'Transportes públicos'], [/CARRIS|METROPOLITANO|\bMETRO\b|COMBOIOS|\bCP\b|FERTAGUS|TRANSTEJO|SOFLUSA|NAVEGANTE|VIVA ?VIAGEM|SCOTTURB|VIMECA|JEGYMESTER|\bBKK\b/, null, 'transporte', 'Transportes públicos'],
    [/BOOKING\.COM|\bBOOKING\b/, 'Booking.com', 'viagens', 'Alojamento'], [/AIRBNB/, 'Airbnb', 'viagens', 'Alojamento'], [/\bHOTEL|HOSTEL/, null, 'viagens', 'Alojamento'],
    [/\bOMIO\b/, 'Omio', 'viagens', 'Voos/Transportes'], [/FLIXBUS/, 'FlixBus', 'viagens', 'Voos/Transportes'], [/RYANAIR|EASYJET|\bTAP\b|WIZZ|VUELING|LUFTHANSA|TRANSAVIA|IBERIA/, null, 'viagens', 'Voos/Transportes'],
    [/BLUETICKET|TICKETLINE|TICKETMASTER|\bFEVER\b|EVENTBRITE/, null, 'vida-social', 'Eventos/Concertos'], [/CINEMA|LUSOMUNDO|\bUCI\b/, null, 'vida-social', 'Cinema/Cultura'],
    [/MUSEU|MUSEUM|TEATRO|MUSIKVEREIN|OPERA\b/, null, 'vida-social', 'Cinema/Cultura'], [/\bBAR\b|\bPUB\b|DISCOTECA/, null, 'vida-social', 'Saídas/Bares'],
    [/NETFLIX/, 'Netflix', 'subscricoes', 'Streaming'], [/SPOTIFY/, 'Spotify', 'subscricoes', 'Streaming'], [/\bHBO\b|HBOMAX|MAX\.COM/, 'HBO Max', 'subscricoes', 'Streaming'],
    [/DISNEY/, 'Disney+', 'subscricoes', 'Streaming'], [/PRIME VIDEO|AMAZON PRIME/, 'Prime Video', 'subscricoes', 'Streaming'], [/YOUTUBE/, 'YouTube', 'subscricoes', 'Streaming'],
    [/APPLE\.COM|ITUNES|^APPLE$/, 'Apple', 'subscricoes', 'Apps/Software'], [/ZWIFT/, 'Zwift', 'subscricoes', 'Plataformas de treino'], [/TRAININGPEAKS/, 'TrainingPeaks', 'subscricoes', 'Plataformas de treino'],
    [/STRAVA/, 'Strava', 'subscricoes', 'Plataformas de treino'], [/OPENAI|CHATGPT|ANTHROPIC|CLAUDE\.AI|MICROSOFT|ADOBE|NOTION|DROPBOX|ICLOUD|GOOGLE ONE/, null, 'subscricoes', 'Apps/Software'],
    [/\bMEO\b|\bNOS\b|VODAFONE|\bDIGI\b|\bNOWO\b/, null, 'subscricoes', 'Telemóvel'],
    [/DECATHLON/, 'Decathlon', 'desporto', 'Equipamento e vestuário'], [/DEPORVILLAGE/, 'Deporvillage', 'desporto', 'Equipamento e vestuário'],
    [/4ENDURANCE/, '4Endurance', 'desporto', 'Nutrição e suplementos'], [/MYPROTEIN|PROZIS|MAURTEN|PRECISION FUEL/, null, 'desporto', 'Nutrição e suplementos'],
    [/SOLINCA/, 'Solinca', 'desporto', 'Piscina/Ginásio'], [/HOLMES PLACE|FITNESS|GINASIO|PISCINA|\bGYM\b/, null, 'desporto', 'Piscina/Ginásio'], [/WIGGLE|CHAIN ?REACTION|BICICLET|\bBIKE\b|CICLISMO/, null, 'desporto', 'Bicicleta'],
    [/MARATONA|TRIATLO|IRONMAN|XISTARCA|HMS ?SPORTS|INSCRI/, null, 'desporto', 'Inscrições em provas'], [/ESTADIO NACIONAL|\bJAMOR\b/, 'Estádio Nacional', 'desporto', null], [/\bFOTOP\b/, 'Fotop', 'desporto', null],
    [/AMAZON|AMZN/, 'Amazon', 'compras', null], [/WORTEN|\bFNAC\b|MEDIA ?MARKT|PCDIGA|GLOBALDATA/, null, 'compras', 'Tecnologia'], [/\bIKEA\b|LEROY|\bAKI\b/, null, 'compras', 'Quarto/Casa'],
    [/\bZARA\b|\bH ?& ?M\b|PRIMARK|PULL ?& ?BEAR|BERSHKA|\bMANGO\b|\bGANT\b|SACOOR|MASSIMO DUTTI|LEVI'?S|\bNIKE\b|ADIDAS|OUTLET|SPRINGFIELD|LEFTIES|UNIQLO/, null, 'compras', 'Roupa'],
    [/ALIEXPRESS|SHEIN|\bTEMU\b/, null, 'compras', null],
    [/FARMACIA|PHARMA/, null, 'saude', 'Farmácia'], [/CLINICA|HOSPITAL|\bCUF\b|LUSIADAS|MEDIC|DENTIST|OPTICA|OCULISTA/, null, 'saude', 'Consultas'],
    [/BARBEARIA|BARBER|CABELEIREIRO/, null, 'cuidados', 'Barbeiro'], [/\bWELLS\b|PERFUMARIA|DOUGLAS|SEPHORA/, null, 'cuidados', 'Higiene/Cosmética'],
    [/UDEMY|COURSERA|DATACAMP|LINKEDIN LEARNING/, null, 'formacao', 'Cursos'], [/LIVRARIA|BERTRAND|\bWOOK\b|KINDLE/, null, 'formacao', 'Livros'],
    [/BETANO/, 'Betano', 'outros', null], [/BETCLIC/, 'Betclic', 'outros', null], [/PLACARD/, 'Placard', 'outros', null], [/SOLVERDE|\bBWIN\b|LEBULL|POKERSTARS/, null, 'outros', null],
    [/COMISS|\bFEE\b|IMPOSTO DO SELO|IMP\.? ?SELO/, null, 'taxas', 'Comissões'],
  ];
  const KNOWN_IN = [
    [/ORDENADO|VENCIMENTO|SALARIO|SALARY|PAYROLL|REMUNERA/, 'ordenado'], [/SUBSIDIO (DE )?(REFEICAO|ALIMENTACAO)/, 'subsidio'], [/JUROS|INTEREST/, 'juros'],
    [/AUTORIDADE TRIBUTARIA|REEMBOLSO (DE )?IRS|\bIRS\b/, 'irs'], [/VINTED|\bOLX\b|CUSTOJUSTO|WALLAPOP/, 'vendas'],
    [/PREMIO|BONUS|CASHBACK|SAVEBACK|BETANO|BETCLIC|PLACARD|TRUSTLY|SOLVERDE/, 'premios'],
  ];
  /** Categoria válida no estado atual (o utilizador pode ter apagado ou juntado categorias). */
  function catRef(state, key, subName, kind) {
    const c = state.categories.find(x => x.id === 'c_' + key && x.kind === kind);
    if (!c) return null;
    const sub = subName ? c.subs.find(s => s.id === key + '_' + C.slug(subName) || C.slug(s.name) === C.slug(subName)) : null;
    return { categoryId: c.id, subId: sub ? sub.id : null };
  }
  function fallbackCat(state, kind) {
    return catRef(state, kind === 'receita' ? 'outras-receitas' : 'outros', null, kind) || (() => { const c = state.categories.filter(x => x.kind === kind).slice(-1)[0]; return c ? { categoryId: c.id, subId: null } : { categoryId: null, subId: null }; })();
  }
  function knownFor(text) { const u = up(text); for (const k of KNOWN) if (k[0].test(u)) return k; return null; }
  function cleanMerchant(s) {
    const raw = String(s || '').replace(/\s+/g, ' ').trim();
    const k = knownFor(raw);
    if (k && k[1]) return k[1];
    let t = raw.replace(/\bCONTACTLESS\b/gi, ' ').replace(/\b\d{4}-\d{3}\b/g, ' ').replace(/\.EUO\d+/gi, '').replace(/\b\d{6,}\b/g, ' ')
      .replace(/\*/g, ' ').replace(/\s(?:PT|IE|NL|LU|DE|FR|ES|GB|US|SE|EE|LT|IT|BE|CH|AT|DK|PL)$/i, '').replace(/[,;-]+\s*$/, '').replace(/\s{2,}/g, ' ').trim();
    return titleCase(t || raw).slice(0, 60);
  }

  // ---------------------------------------------------------------- pessoas, empresas e as tuas contas
  const PARTICLES = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E', 'DEL', 'VAN', 'VON']);
  const nameTokens = n => words(n).split(' ').filter(t => t.length >= 2 && !PARTICLES.has(t) && !/\d/.test(t));
  function ownName(ctx, text) {
    if (!text) return false;
    const toks = new Set(words(text).split(' '));
    return ctx.names.some(ns => ns.length >= 2 && toks.has(ns[0]) && toks.has(ns[ns.length - 1]));
  }
  const COMPANY = /\b(S ?A|LDA|LTDA?|LIMITED|GMBH|AG|AB|B ?V|INC|LLC|PLC|S ?L|SAS|SARL|SPA|UNIPESSOAL|BANCO|BANK|SEGUROS|INSURANCE|GROUP|GRUPO|HOLDING|CONSULTING|SERVICOS|SERVICES|PAGAMENTOS|PAYMENTS|TRUSTLY|STRIPE|PAYPAL|ADYEN|KLARNA|COMPANY|CIA|ASSOCIACAO|CLUBE|FUNDACAO|INSTITUTO|UNIVERSIDADE|ESCOLA|AUTORIDADE|TRIBUTARIA|SEGURANCA SOCIAL|MUNICIPIO|CAMARA|FREGUESIA|EMPRESA|SOCIEDADE|COOPERATIVA)\b/;
  function personLike(name) {
    if (!name) return false;
    if (/^\+?\d[\d ]{7,}$/.test(String(name).trim())) return true;
    const u = words(name);
    if (/\bSIBS\b|MB ?WAY/.test(u)) return true;
    if (COMPANY.test(u)) return false;
    const t = u.split(' ').filter(Boolean);
    return t.length >= 2 && t.length <= 6 && t.every(x => /^[A-Z']+$/.test(x));
  }
  const GENERIC_ACC = new Set(['CONTA', 'CORRENTE', 'BANK', 'BANCO', 'INVEST', 'INVESTIMENTO', 'INVESTIMENTOS', 'CARTAO', 'CARD', 'POUPANCA', 'ORDEM', 'PRINCIPAL', 'EUR', 'NOVA']);
  /** Uma das tuas contas pelo nome no texto (ex.: «Xtb.com» → XTB). Entre várias, prefere a do dia a dia. */
  function accountByHint(accounts, text, exceptId) {
    if (!text) return null;
    const u = ' ' + words(text) + ' ', c = compact(text);
    const hits = accounts.filter(a => {
      if (a.archived || a.id === exceptId) return false;
      const toks = words(a.name).split(' ').filter(t => t.length >= 3 && !GENERIC_ACC.has(t));
      if (!toks.length) return false;
      const joined = toks.join('');
      return toks.every(t => u.includes(' ' + t + ' ')) || (joined.length >= 5 && c.includes(joined));
    });
    if (!hits.length) return null;
    const inv = /INVEST|STOCK|TRADING|ACOES|\bETF\b|CRYPTO|CRIPTO/.test(u);
    return (hits.find(a => (a.group === 'invest') === inv) || hits[0]).id;
  }
  const IBAN_BANK = [[/^PT\d{2}0023/, 'ActivoBank'], [/^PT\d{2}0286/, 'Trade Republic'], [/^DE\d{2}10012345/, 'Trade Republic'], [/^PT\d{2}3560/, 'Revolut'], [/^LT\d{2}3250/, 'Revolut']];
  function accountByIban(ctx, iban, exceptId) {
    if (!iban) return null;
    const t = ibanTail(iban);
    if (t && ctx.ibans.has(t) && ctx.ibans.get(t) !== exceptId) return ctx.ibans.get(t);
    const b = IBAN_BANK.find(([re]) => re.test(compact(iban)));
    return b ? accountByHint(ctx.accounts, b[1], exceptId) : null;
  }
  const isAcc = id => id && id !== 'skip';

  // ---------------------------------------------------------------- proposta
  function suggestFor(state, place, kind, a, extra) {
    const type = kind === 'receita' ? 'receita' : 'despesa';
    const ck = type;
    const s = place ? C.suggestCategory(state, place, type) : null;
    if (s) return { categoryId: s.categoryId, subId: s.subId, why: s.source === 'historico' ? 'Categoria igual à da última vez neste sítio' : 'Categoria pela tua regra «' + s.rule + '»' };
    const person = a.p2p || personLike(a.party);
    const hay = (person ? [a.ref, extra] : [place, a.merchant, a.party, a.detail, extra]).filter(Boolean).join(' ');
    if (type === 'receita') {
      const u = up(hay);
      const k = KNOWN_IN.find(([re]) => re.test(u));
      const r = k && catRef(state, k[1], null, 'receita');
      if (r) return Object.assign(r, { why: 'Categoria sugerida pela descrição' });
    } else {
      const k = knownFor(hay);
      const r = k && catRef(state, k[2], k[3], ck);
      if (r) return Object.assign(r, { why: 'Categoria sugerida pelo nome do comerciante' });
    }
    return Object.assign(fallbackCat(state, ck), { why: null });
  }
  function placeFor(a) {
    if (a.merchant) return cleanMerchant(a.merchant);
    if (a.p2p && a.party && /^\+?\d/.test(a.party)) return 'Pagamento a ' + a.party.replace(/\s+/g, '');
    if (a.party) return titleCase(a.party.replace(/,\s*$/, '')).slice(0, 60);
    return titleCase(a.raw).slice(0, 60);
  }
  function cashAccount(accounts, exceptId) {
    return (accounts.find(a => !a.archived && a.id === 'acc_cash' && a.id !== exceptId) || accounts.find(a => !a.archived && a.id !== exceptId && /^(CASH|DINHEIRO|NUMERARIO|CARTEIRA)\b/.test(up(a.name)))) || null;
  }
  /** Proposta automática para um movimento do extrato. */
  function classify(row, ctx) {
    const { a, sp } = row;
    const st = ctx.state, accId = row.acc, out = a.flow === 'out';
    const T = (counterId, why) => ({ kind: 'transferencia', counterId: counterId || null, place: '', categoryId: null, subId: null, why: why || 'Transferência entre as tuas contas' });
    const I = why => ({ kind: 'ignorar', counterId: null, place: placeFor(a), categoryId: null, subId: null, why });
    const K = (kind, place, cat, why) => ({ kind, counterId: null, place, categoryId: cat.categoryId, subId: cat.subId, why: why || cat.why || null });
    if (a.atm) {
      const cash = cashAccount(ctx.accounts, accId);
      if (cash) return T(cash.id, (out ? 'Levantamento para a conta ' : 'Depósito a partir da conta ') + cash.name);
      return out ? K('despesa', 'Levantamento', fallbackCat(st, 'despesa')) : K('receita', 'Depósito em numerário', fallbackCat(st, 'receita'));
    }
    const other = otherSection(ctx, sp);
    let own = a.topup || a.savings || (a.party && ownName(ctx, a.party)) || (sp.st.bank === 'activo' && !sp.sec.isMain && !!a.party);
    if (own) {
      let cid = accountByIban(ctx, a.partyIban, accId);
      if (!cid && sp.st.bank === 'activo' && (a.savings || !sp.sec.isMain) && other) cid = other.acc;
      if (!cid && a.party && !ownName(ctx, a.party)) cid = accountByHint(ctx.accounts, a.party, accId);
      if (cid === 'skip') return I('Movimento interno com a ' + (other ? other.sec.label : 'outra conta') + ' (que não estás a importar)');
      if (cid && cid === accId) return I('Movimento entre contas que juntaste na mesma conta da app');
      return T(cid, a.topup ? 'Carregamento a partir de outra conta tua' : 'Transferência entre as tuas contas');
    }
    const hinted = accountByHint(ctx.accounts, [a.merchant, a.party, a.detail].filter(Boolean).join(' '), accId);
    if (hinted) { const h = ctx.accounts.find(x => x.id === hinted); return T(hinted, 'Parece dinheiro para a tua conta ' + (h ? h.name : '')); }
    if (a.exchange) return I('Câmbio para outra moeda: os gastos nessa moeda não estão neste extrato');
    if (a.interest) return out ? K('despesa', 'Juros', catRef(st, 'taxas', 'Comissões', 'despesa') || fallbackCat(st, 'despesa')) : K('receita', 'Juros', catRef(st, 'juros', null, 'receita') || fallbackCat(st, 'receita'), 'Juros');
    if (a.fee) return K(out ? 'despesa' : 'reembolso', placeFor(a), catRef(st, 'taxas', 'Comissões', 'despesa') || fallbackCat(st, 'despesa'), 'Comissão do banco');
    const place = placeFor(a);
    if (out) return K('despesa', place, suggestFor(st, place, 'despesa', a));
    if (a.card || (a.merchant && ['tr', 'revolut'].includes(sp.st.bank))) return K('reembolso', place, suggestFor(st, place, 'despesa', a), 'Devolução de uma compra');
    if (a.p2p || personLike(a.party)) {
      const c = suggestFor(st, null, 'despesa', a, null);
      return K('reembolso', place, c, 'Dinheiro de outra pessoa: abate às despesas, não conta como receita');
    }
    const c = suggestFor(st, place, 'receita', a, a.ref);
    if (c.categoryId && /outras/.test(c.categoryId) && !c.why) {
      const day = +row.date.slice(8, 10);
      const ord = catRef(st, 'ordenado', null, 'receita');
      if (ord && row.amount >= 50000 && (day >= 20 || day <= 3) && COMPANY.test(words(a.party || ''))) return K('receita', place, Object.assign(ord, { why: 'Parece o ordenado — confirma' }));
    }
    return K('receita', place, c);
  }
  function otherSection(ctx, sp) {
    if (sp.st.bank !== 'activo') return null;
    const mates = ctx.sections.filter(x => x.st === sp.st && x !== sp);
    const o = sp.sec.isMain ? mates.find(x => !x.sec.isMain) : mates.find(x => x.sec.isMain);
    return o ? { sec: o.sec, acc: accOf(o) } : null;
  }
  const accOf = sp => (sp.sec.currency !== 'EUR' ? 'skip' : (sp.accountId === 'new' ? (sp.newAccount && sp.newAccount.id) : sp.accountId) || 'skip');
  /** Referências que ajudam a lembrar o que foi (descarta as automáticas, como «Sent from Revolut»). */
  function usefulRef(ref) {
    const t = String(ref || '').trim();
    if (!t || /^(SENT FROM REVOLUT|ENVIADO D[AO] |TRANSFER(ENCIA)?$)/i.test(t) || /^[\d\s/.-]+$/.test(t) || t.length < 3) return '';
    return t.slice(0, 120);
  }

  /** Junta as duas pontas da mesma transferência quando importas os extratos das duas contas. */
  function pairTransfers(rows) {
    const live = r => r.eff.kind === 'transferencia' && isAcc(r.acc);
    const outs = rows.filter(r => live(r) && r.amount < 0), ins = rows.filter(r => live(r) && r.amount > 0);
    const cands = [];
    for (const o of outs) for (const i of ins) {
      if (o.acc === i.acc || -o.amount !== i.amount) continue;
      if (o.eff.counterId && o.eff.counterId !== i.acc) continue;
      if (i.eff.counterId && i.eff.counterId !== o.acc) continue;
      const dd = Math.abs(C.daysBetween(o.date, i.date));
      if (dd <= 3) cands.push({ o, i, dd });
    }
    cands.sort((x, y) => x.dd - y.dd || (x.o.date < y.o.date ? -1 : 1));
    const used = new Set();
    for (const c of cands) {
      if (used.has(c.o.uid) || used.has(c.i.uid)) continue;
      used.add(c.o.uid); used.add(c.i.uid);
      c.o.eff.counterId = c.i.acc;
      c.o.pair = c.i.uid;
      c.i.eff = Object.assign({}, c.i.eff, { kind: 'par', counterId: c.o.acc });
      c.i.pairOf = c.o.uid;
    }
  }
  /** Para transferências tuas sem a outra conta identificada, propõe a conta com que essa conta mais troca dinheiro
      (nas transferências já conhecidas deste extrato e da app). Transferências entre contas do dia a dia não mexem no Resumo. */
  function guessCounters(state, rows) {
    const flows = new Map();
    const bump = (acc, dir, cid) => { if (!isAcc(acc) || !isAcc(cid) || acc === cid) return; const k = acc + '|' + dir; if (!flows.has(k)) flows.set(k, new Map()); const m = flows.get(k); m.set(cid, (m.get(cid) || 0) + 1); };
    for (const r of rows) {
      if ((r.eff.kind !== 'transferencia' && r.eff.kind !== 'par') || !r.eff.counterId || r.eff.guess || r.a.atm) continue;
      const out = r.amount < 0;
      bump(r.acc, out ? 'out' : 'in', r.eff.counterId);
      bump(r.eff.counterId, out ? 'in' : 'out', r.acc);
    }
    for (const m of state.movements) if (m.type === 'transferencia') { bump(m.toAccountId, 'in', m.accountId); bump(m.accountId, 'out', m.toAccountId); }
    for (const r of rows) {
      if (r.eff.kind !== 'transferencia' || r.eff.counterId || !isAcc(r.acc) || r.user.counterId !== undefined) continue;
      const m = flows.get(r.acc + '|' + (r.amount < 0 ? 'out' : 'in'));
      const best = m ? [...m.entries()].sort((a, b) => b[1] - a[1])[0] : null;
      if (best) Object.assign(r.eff, { counterId: best[0], guess: true, why: 'Conta provável, pelas tuas outras transferências — confirma' });
    }
  }
  /** O que já está na app: o mesmo movimento importado antes, ou um registo teu com o mesmo valor na mesma conta (±3 dias). */
  function dedupe(state, rows) {
    const byKey = new Map();
    const idx = new Map();
    for (const m of state.movements) {
      if (m.importKey) byKey.set(m.importKey, m);
      if (m.type === 'acerto') continue;
      for (const [id, d] of C.accountDeltas(Object.assign({}, m, { status: 'ok' }))) {
        const k = id + '|' + d;
        if (!idx.has(k)) idx.set(k, []);
        idx.get(k).push(m);
      }
    }
    const used = new Set();
    const skip = r => ['ignorar', 'par'].includes(r.eff.kind) || !isAcc(r.acc);
    for (const r of rows) {
      r.dup = null;
      if (skip(r)) continue;
      const ex = byKey.get(r.key);
      if (ex) { r.dup = { id: ex.id, how: 'importado' }; used.add(ex.id); }
    }
    for (const r of rows) {
      if (r.dup || skip(r)) continue;
      let best = null, bs = 1e9;
      for (const m of idx.get(r.acc + '|' + r.amount) || []) {
        if (used.has(m.id)) continue;
        if (m.importKey && m.importKey.split('|')[0] === r.secId) continue;
        const dd = Math.abs(C.daysBetween(m.date, r.date));
        if (dd > 3) continue;
        const sc = dd - (C.placeKey(m.place) && C.placeKey(m.place) === C.placeKey(r.eff.place) ? 0.5 : 0);
        if (sc < bs) { bs = sc; best = m; }
      }
      if (best) { used.add(best.id); r.dup = { id: best.id, how: best.status === 'pendente' ? 'pendente' : 'manual' }; }
    }
  }
  function context(state, plan) {
    const accounts = state.accounts.concat(plan.sections.filter(s => s.accountId === 'new' && s.newAccount).map(s => s.newAccount));
    const holders = plan.statements.map(s => s.holder).concat((state.settings && state.settings.importHolders) || []).filter(Boolean);
    const ibans = new Map();
    for (const a of accounts) for (const t of a.ibans || []) ibans.set(t, a.id);
    for (const s of plan.sections) { const id = accOf(s); if (s.sec.iban && isAcc(id)) ibans.set(ibanTail(s.sec.iban), id); }
    return { state: Object.assign({}, state, { accounts }), accounts, names: holders.map(nameTokens).filter(t => t.length >= 2), ibans, sections: plan.sections };
  }
  function defaultMapping(state, st, sec) {
    const map = (state.settings && state.settings.importMap) || {};
    const live = id => state.accounts.some(a => a.id === id && !a.archived);
    if (map[sec.id] === 'skip') return 'skip';
    if (map[sec.id] && live(map[sec.id])) return map[sec.id];
    const t = sec.iban && ibanTail(sec.iban);
    if (t) { const a = state.accounts.find(x => !x.archived && (x.ibans || []).includes(t)); if (a && (st.bank !== 'activo' || sec.isMain)) return a.id; }
    if (sec.currency !== 'EUR' || (st.bank === 'activo' && !sec.isMain)) return 'skip';
    return accountByHint(state.accounts, st.bankName, null) || 'skip';
  }
  /** Proposta de importação para um ou mais extratos já lidos. */
  function plan(state, statements) {
    const p = { statements, sections: [], rows: [] };
    statements.forEach((st, si) => st.sections.forEach((sec, k) => {
      if (!sec.rows.length) return;
      p.sections.push({ uid: si + ':' + k, st, sec, accountId: defaultMapping(state, st, sec), newAccount: null, bulkCounter: null });
    }));
    for (const sp of p.sections) sp.sec.rows.forEach((r, j) => p.rows.push({ uid: sp.uid + ':' + j, sp, r, date: r.date, amount: r.amount, key: r.key, secId: sp.sec.id, a: ANALYZE[sp.st.bank](r), user: {} }));
    refresh(state, p);
    const saved = (state.settings && state.settings.importMap) || {}, novas = {};
    const semConta = p.sections.filter(x => x.accountId === 'skip' && saved[x.sec.id] !== 'skip' && x.sec.currency === 'EUR' && (x.st.bank !== 'activo' || x.sec.isMain));
    for (const sp of semConta.sort((a, b) => (String(a.sec.from) < String(b.sec.from) ? -1 : 1))) {
      if (novas[sp.sec.id]) sp.newAccount = novas[sp.sec.id];   // dois extratos da mesma conta: uma só conta nova
      setMapping(state, p, sp.uid, 'new');
      novas[sp.sec.id] = sp.newAccount;
    }
    return p;
  }
  /** Volta a calcular a proposta (depois de mudares a conta de um extrato ou um movimento), mantendo o que escolheste. */
  function refresh(state, p) {
    const ctx = context(state, p);
    for (const r of p.rows) {
      r.acc = accOf(r.sp);
      r.pair = null; r.pairOf = null;
      r.auto = classify(r, ctx);
      r.eff = Object.assign({}, r.auto);
      for (const k of ['kind', 'place', 'categoryId', 'subId', 'counterId']) if (r.user[k] !== undefined) r.eff[k] = r.user[k];
      if (r.user.kind && r.user.kind !== r.auto.kind && r.user.categoryId === undefined && ['despesa', 'receita', 'reembolso'].includes(r.user.kind)) {
        const c = suggestFor(ctx.state, r.eff.place || placeFor(r.a), r.user.kind === 'receita' ? 'receita' : 'despesa', r.a, r.a.ref);
        r.eff.categoryId = c.categoryId; r.eff.subId = c.subId;
        if (!r.eff.place) r.eff.place = placeFor(r.a);
      }
      if (r.eff.kind === 'transferencia' && !r.eff.counterId && isAcc(r.sp.bulkCounter) && r.sp.bulkCounter !== r.acc) r.eff.counterId = r.sp.bulkCounter;
      if (r.eff.counterId === r.acc) r.eff.counterId = null;
    }
    pairTransfers(p.rows);
    guessCounters(state, p.rows);
    dedupe(ctx.state, p.rows);
    for (const r of p.rows) {
      r.needs = r.eff.kind === 'transferencia' && !r.eff.counterId ? 'conta' : null;
      const auto = isAcc(r.acc) && !['ignorar', 'par'].includes(r.eff.kind) && !r.needs && (!r.dup || r.dup.how === 'pendente');
      r.include = isAcc(r.acc) && r.user.include !== undefined ? r.user.include && !['ignorar', 'par'].includes(r.eff.kind) && !r.needs : auto;
    }
    p.totals = totals(p);
    return p;
  }
  function totals(p) {
    const t = { n: 0, spent: 0, refunds: 0, income: 0, transfers: 0, dups: 0, ignored: 0, needs: 0, pairs: 0 };
    for (const r of p.rows) {
      if (!isAcc(r.acc)) continue;
      if (r.dup && r.dup.how !== 'pendente') t.dups++;
      if (r.eff.kind === 'par') t.pairs++;
      else if (r.eff.kind === 'ignorar') t.ignored++;
      if (r.needs) t.needs++;
      if (!r.include) continue;
      t.n++;
      const v = Math.abs(r.amount);
      if (r.eff.kind === 'despesa') t.spent += v; else if (r.eff.kind === 'reembolso') t.refunds += v; else if (r.eff.kind === 'receita') t.income += v; else if (r.eff.kind === 'transferencia') t.transfers++;
    }
    return t;
  }
  /** Muda a conta de destino de um extrato: «skip», id de conta, ou «new» (cria uma conta nova com o saldo inicial do extrato). */
  function setMapping(state, p, uid, value, now) {
    const sp = p.sections.find(s => s.uid === uid);
    if (!sp) return p;
    sp.accountId = value;
    if (value === 'new' && !sp.newAccount) {
      const name = (sp.st.bank === 'activo' ? 'Activo ' + sp.sec.label.replace(/^Conta /, '') : sp.st.bankName + (sp.sec.currency !== 'EUR' ? ' ' + sp.sec.currency : '')).slice(0, 60);
      sp.newAccount = C.NORM.accounts({ id: C.uid('acc'), name, emoji: '🏦', group: 'dia', initial: sp.sec.opening || 0, since: sp.sec.from || (sp.sec.rows[0] && sp.sec.rows[0].date) || null, order: Math.max(0, ...state.accounts.map(a => a.order)) + 1, ibans: sp.sec.iban ? [ibanTail(sp.sec.iban)] : [], updatedAt: now || Date.now() });
    }
    return refresh(state, p);
  }
  /** Muda um movimento da proposta. Com `same`, aplica a mesma escolha aos movimentos do mesmo sítio que ainda não mexeste. */
  function setRow(state, p, uid, patch, same) {
    const r = p.rows.find(x => x.uid === uid);
    if (!r) return { plan: p, also: 0 };
    Object.assign(r.user, patch);
    if (Object.keys(patch).some(k => k !== 'include')) r.user.edited = true;
    let also = 0;
    if (same) {
      const k = C.placeKey(r.auto.place);
      for (const o of p.rows) {
        if (o === r || o.user.edited || !k || C.placeKey(o.auto.place) !== k || o.auto.kind !== r.auto.kind || Math.sign(o.amount) !== Math.sign(r.amount)) continue;
        const cp = Object.assign({}, patch);
        delete cp.include;
        Object.assign(o.user, cp);
        also++;
      }
    }
    return { plan: refresh(state, p), also };
  }
  /** Alterações a gravar: contas novas, IBANs e escolhas aprendidas, e os movimentos marcados. */
  function changes(state, p, now) {
    now = now || Date.now();
    const ch = [], newAcc = [];
    for (const sp of p.sections) if (sp.accountId === 'new' && sp.newAccount && !newAcc.some(a => a.id === sp.newAccount.id)) newAcc.push(sp.newAccount);
    for (const a of newAcc) ch.push({ coll: 'accounts', id: a.id, value: a });
    const all = state.accounts.concat(newAcc);
    const upd = {};
    for (const sp of p.sections) {
      const id = accOf(sp);
      if (!isAcc(id) || !sp.sec.iban || (sp.st.bank === 'activo' && !sp.sec.isMain)) continue;
      const t = ibanTail(sp.sec.iban);
      const a = upd[id] || all.find(x => x.id === id);
      if (a && t && !(a.ibans || []).includes(t)) upd[id] = Object.assign({}, a, { ibans: (a.ibans || []).concat(t).slice(-6), updatedAt: now });
    }
    for (const id of Object.keys(upd)) {
      const i = ch.findIndex(c => c.coll === 'accounts' && c.id === id);
      if (i >= 0) ch[i].value = upd[id]; else ch.push({ coll: 'accounts', id, value: upd[id] });
    }
    const map = Object.assign({}, (state.settings && state.settings.importMap) || {});
    for (const sp of p.sections) map[sp.sec.id] = accOf(sp);
    const holders = [...new Set(p.statements.map(s => s.holder).filter(Boolean).concat((state.settings && state.settings.importHolders) || []))].slice(0, 4);
    ch.push({ coll: 'settings', value: Object.assign({}, state.settings, { importMap: map, importHolders: holders, updatedAt: now }) });
    const st2 = Object.assign({}, state, { accounts: all });
    let n = 0, skipped = 0, made = 0, confirmed = 0;
    for (const r of p.rows) {
      if (!r.include) continue;
      if (r.dup && r.dup.how === 'pendente') {
        const m = state.movements.find(x => x.id === r.dup.id);
        if (m) { ch.push({ coll: 'movements', id: m.id, value: Object.assign({}, m, { status: 'ok', date: r.date, amount: Math.abs(r.amount), importKey: r.key, updatedAt: now }) }); confirmed++; }
        continue;
      }
      const m = toMovement(r, now, n++);
      if (!m) { skipped++; continue; }
      const errs = C.validateMovement(st2, m);
      if (errs.length) { skipped++; continue; }
      ch.push({ coll: 'movements', id: m.id, value: m });
      made++;
    }
    return { changes: ch, made, confirmed, skipped };
  }
  function toMovement(r, now, n) {
    const e = r.eff, amt = Math.abs(r.amount);
    const m = { id: C.uid('mv'), status: 'ok', date: r.date, amount: amt, place: (e.place || '').slice(0, 80), note: usefulRef(r.a.ref), importKey: r.key, tags: [], splits: [], createdAt: now + n, updatedAt: now };
    if (e.kind === 'transferencia') return C.normMovement(Object.assign(m, { type: 'transferencia', accountId: r.amount < 0 ? r.acc : e.counterId, toAccountId: r.amount < 0 ? e.counterId : r.acc, place: '', note: '' }));
    if (!['despesa', 'receita', 'reembolso'].includes(e.kind)) return null;
    Object.assign(m, { type: e.kind, accountId: r.acc, categoryId: e.categoryId, subId: e.subId || null });
    if (r.r.fx && e.kind !== 'receita') { m.fxCurrency = r.r.fx.cur; m.fxAmount = r.r.fx.amount; }
    return C.normMovement(m);
  }

  // ---------------------------------------------------------------- movimentos colados
  /* Uma linha por movimento: data | tipo | valor | conta | sítio | categoria | extras (ver textGuide).
     O texto costuma vir de uma IA, por isso nada é adivinhado: um nome que não existe na app dá erro nessa linha. */
  const DEBT_WORDS = ['emprestei', 'devolveram', 'pedi', 'devolvi'];
  const named = (list, name) => list.find(x => !x.archived && C.placeKey(x.name) === C.placeKey(name));
  function parseLine(state, line, now) {
    const cols = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim());
    if (cols.length < 4) return { m: null, errs: ['Não percebi esta linha.'] };
    const errs = [], extra = {};
    const pick = (list, name, what) => { const x = named(list, name || ''); if (!x) errs.push(name ? `Não tens ${what} «${name}».` : `Falta ${what}.`); return x ? x.id : null; };
    const rest = cols.slice(4).filter(c => { const x = c.match(/^(dividir|pago por|nota)\s*:\s*(.+)$/i); if (x) extra[x[1].toLowerCase()] = x[2]; return !x; });
    const word = words(cols[1]).toLowerCase(), debt = DEBT_WORDS.includes(word);
    const m = { id: C.uid('mv'), type: debt ? 'divida' : word, status: 'ok', date: C.isISODate(cols[0]) ? cols[0] : dmy(cols[0]), amount: C.parseMoney(cols[2]), note: extra.nota, createdAt: now, updatedAt: now };
    if (!m.date) errs.push('A data tem de ser como 2026-12-22 ou 22/12/2026.');
    if (!(m.amount > 0)) errs.push('O valor tem de ser em euros e maior que zero, por exemplo 12,50.');
    if (word !== 'despesa' && (extra.dividir || extra['pago por'])) errs.push('Só uma despesa pode ser dividida ou paga por um amigo.');
    if (rest.length > (debt ? 1 : word === 'transferencia' ? 0 : 2) && rest.some(Boolean)) errs.push('Esta linha tem colunas a mais.');
    if (debt) {
      m.debtType = word;
      m.accountId = pick(state.accounts, cols[3], 'a conta');
      m.friendId = pick(state.friends, rest[0], 'o amigo');
    } else if (word === 'transferencia') {
      const [from, to] = cols[3].split('>').map(s => s.trim());
      m.accountId = pick(state.accounts, from, 'a conta');
      m.toAccountId = pick(state.accounts, to, 'a conta de destino');
    } else if (['despesa', 'receita', 'reembolso'].includes(word)) {
      m.place = rest[0] || '';
      if (extra['pago por']) m.paidByFriendId = pick(state.friends, extra['pago por'], 'o amigo');
      else m.accountId = pick(state.accounts, cols[3], 'a conta');
      const [cn, sn] = (rest[1] || '').split(/[>›]/).map(s => s.trim());
      if (cn) {
        const c = named(state.categories.filter(x => x.kind === (word === 'receita' ? 'receita' : 'despesa')), cn);
        if (!c) errs.push(`Não tens a categoria «${cn}».`);
        else { m.categoryId = c.id; if (sn) m.subId = pick(c.subs, sn, 'a subcategoria'); }
      } else Object.assign(m, suggestFor(state, m.place, word, {}));
      m.splits = (extra.dividir || '').split('+').filter(s => s.trim()).map(s => {
        const x = s.trim().match(/^(.+?)\s+([\d.,]+)\s*€?$/);
        if (!x) { errs.push('A divisão tem de ser como «dividir: Ana 5,00 + Rui 3,00».'); return null; }
        return { friendId: pick(state.friends, x[1], 'o amigo'), amount: C.parseMoney(x[2]) };
      });
    } else errs.push(`Não conheço o tipo «${cols[1]}».`);
    const n = errs.length ? null : C.normMovement(m);
    if (n) errs.push(...C.validateMovement(state, n));
    return { m: errs.length ? null : n, errs };
  }
  /** Lê os movimentos colados e assinala os que já estão na app. Não grava nada. */
  function parseText(state, text, now) {
    const rows = [];
    String(text || '').split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line || /^(```|[|\s:-]+$|\|?\s*data\s*\|)/i.test(line)) return;   // linhas vazias, cercas de código e cabeçalhos de tabela
      rows.push(Object.assign({ uid: String(i), n: i + 1, line, dup: null }, parseLine(state, line, now + i)));
    });
    const ok = rows.filter(r => r.m);
    for (const r of ok) { const [d] = C.accountDeltas(r.m); Object.assign(r, { date: r.m.date, acc: d && d[0], amount: d && d[1], eff: { kind: r.m.type, place: r.m.place } }); }
    dedupe(state, ok);
    // Uma despesa paga por um amigo não mexe em contas: compara-se diretamente.
    for (const r of ok) if (r.m.paidByFriendId) { const x = state.movements.find(o => o.paidByFriendId === r.m.paidByFriendId && o.date === r.date && o.amount === r.m.amount); if (x) r.dup = { id: x.id, how: 'manual' }; }
    for (const r of rows) r.include = !!r.m && !r.dup;
    return rows;
  }
  /** Alterações a gravar. Um «devolveram» igual à parte de um amigo numa despesa colada fica ligado a ela. */
  function textChanges(rows) {
    const ms = rows.filter(r => r.include).map(r => C.normMovement(r.m));
    for (const p of ms) for (const e of p.debtType === 'devolveram' ? ms : []) {
      const s = !p.linkedId && e.date <= p.date && e.splits.find(x => x.friendId === p.friendId && x.amount === p.amount && !x.paid);
      if (s) { s.paid = true; s.paymentId = p.id; p.linkedId = e.id; }
    }
    return ms.map(m => ({ coll: 'movements', id: m.id, value: m }));
  }
  /** Instruções para uma IA preparar o texto. Leva nomes de contas, categorias e amigos, mas nenhum valor. */
  function textGuide(state) {
    const list = a => a.filter(x => !x.archived).map(x => '- ' + x.name).join('\n') || '(nenhum)';
    const cats = kind => state.categories.filter(c => c.kind === kind).map(c => '- ' + c.name + (c.subs.length ? ' > ' + c.subs.map(s => s.name).join('; ') : '')).join('\n');
    return `Converte os movimentos que te enviar para o formato da minha app de despesas, um por linha:

data | tipo | valor | conta | sítio | categoria > subcategoria | extras

Tipos:
- despesa, receita ou reembolso (devolução de uma compra)
- transferência, entre contas minhas: data | transferência | valor | conta de origem > conta de destino
- emprestei, devolveram, pedi ou devolvi, dinheiro com amigos: data | tipo | valor | conta | nome do amigo

Extras, só quando fizerem falta:
- dividir: Nome 5,00 + Nome 3,00 (a parte de cada amigo; o valor da linha é o total)
- pago por: Nome (um amigo pagou; deixa a conta vazia)
- nota: texto

Exemplo:
2026-12-22 | despesa | 24,00 | conta | Restaurante | categoria > subcategoria | dividir: Nome 12,00

Regras:
- Data AAAA-MM-DD. Valor em euros, sempre positivo, com vírgula.
- Usa só os nomes abaixo, escritos tal e qual. Se tiveres dúvidas, pergunta-me antes de responder.
- Não inventes nem juntes movimentos. No fim, diz-me quantos são e o total, para eu conferir.
- Põe as linhas num bloco de código, sem mais nada lá dentro.

Contas:
${list(state.accounts)}

Categorias de despesa e reembolso (subcategorias separadas por ponto e vírgula):
${cats('despesa')}

Categorias de receita:
${cats('receita')}

Amigos:
${list(state.friends)}
`;
  }

  const Importer = { parseText, textChanges, textGuide, parse, plan, refresh, setMapping, setRow, changes, toLines, parseAmount, titleCase, cleanMerchant, personLike, detect, ibanTail, accountByHint };
  root.Importer = Importer;
  if (typeof module !== 'undefined' && module.exports) module.exports = Importer;
})(typeof window !== 'undefined' ? window : globalThis);

