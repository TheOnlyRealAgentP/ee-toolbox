// EE Toolbox core: unit prefixes, complex numbers, routing, and rendering.
// Every calculator computes in base SI units (Ω, F, H, V, A, W, Hz, s, m).
// Each numeric input has a unit menu (for example Ω, kΩ, MΩ); the core converts
// to base units on the way in and picks a readable prefix on the way out.
(function () {
  'use strict';

  const TWO_PI = 2 * Math.PI;
  // quantity: { sym, units: [[label, factor to base, skipWhenAutoPicking]], plain (no auto prefix on output) }
  const QN = {
    R: { sym: 'Ω', units: [['mΩ', 1e-3], ['Ω', 1], ['kΩ', 1e3], ['MΩ', 1e6]] },
    G: { sym: 'S', units: [['µS', 1e-6], ['mS', 1e-3], ['S', 1]] },
    C: { sym: 'F', units: [['pF', 1e-12], ['nF', 1e-9], ['µF', 1e-6], ['mF', 1e-3], ['F', 1]] },
    L: { sym: 'H', units: [['nH', 1e-9], ['µH', 1e-6], ['mH', 1e-3], ['H', 1]] },
    V: { sym: 'V', units: [['µV', 1e-6], ['mV', 1e-3], ['V', 1], ['kV', 1e3]] },
    I: { sym: 'A', units: [['pA', 1e-12], ['nA', 1e-9], ['µA', 1e-6], ['mA', 1e-3], ['A', 1], ['kA', 1e3]] },
    P: { sym: 'W', units: [['µW', 1e-6], ['mW', 1e-3], ['W', 1], ['kW', 1e3], ['MW', 1e6], ['hp', 745.69987, 1]] },
    S: { sym: 'VA', units: [['VA', 1], ['kVA', 1e3], ['MVA', 1e6]] },
    Qr: { sym: 'var', units: [['var', 1], ['kvar', 1e3], ['Mvar', 1e6]] },
    f: { sym: 'Hz', units: [['Hz', 1], ['kHz', 1e3], ['MHz', 1e6], ['GHz', 1e9]] },
    w: { sym: 'rad/s', plain: 1, units: [['rad/s', 1], ['krad/s', 1e3, 1], ['rpm', TWO_PI / 60, 1]] },
    t: { sym: 's', max: 0, units: [['ps', 1e-12], ['ns', 1e-9], ['µs', 1e-6], ['ms', 1e-3], ['s', 1], ['min', 60, 1], ['hr', 3600, 1]] },
    len: { sym: 'm', max: 3, units: [['µm', 1e-6], ['mm', 1e-3], ['cm', 1e-2, 1], ['m', 1], ['km', 1e3], ['mil', 2.54e-5, 1], ['in', 0.0254, 1], ['ft', 0.3048, 1]] },
    area: { sym: 'm²', plain: 1, units: [['mm²', 1e-6], ['cm²', 1e-4, 1], ['m²', 1], ['in²', 6.4516e-4, 1], ['kcmil', 5.067075e-7, 1]] },
    E: { sym: 'J', units: [['µJ', 1e-6], ['mJ', 1e-3], ['J', 1], ['kJ', 1e3], ['Wh', 3600, 1], ['kWh', 3.6e6, 1]] },
    Qc: { sym: 'C', units: [['pC', 1e-12], ['nC', 1e-9], ['µC', 1e-6], ['mC', 1e-3], ['C', 1], ['mAh', 3.6, 1], ['Ah', 3600, 1]] },
    B: { sym: 'T', units: [['µT', 1e-6], ['mT', 1e-3], ['T', 1], ['gauss', 1e-4, 1]] },
    Wb: { sym: 'Wb', units: [['µWb', 1e-6], ['mWb', 1e-3], ['Wb', 1]] },
    N: { sym: 'N', units: [['mN', 1e-3], ['N', 1], ['kN', 1e3], ['lbf', 4.4482216, 1]] },
    Tq: { sym: 'N·m', plain: 1, units: [['N·m', 1], ['lb·ft', 1.3558179, 1], ['oz·in', 0.0070615518, 1]] },
    rho: { sym: 'Ω·m', plain: 1, units: [['Ω·m', 1], ['µΩ·cm', 1e-8, 1]] },
    bps: { sym: 'bit/s', units: [['bit/s', 1], ['kbit/s', 1e3], ['Mbit/s', 1e6], ['Gbit/s', 1e9]] }
  };
  const CATS = ['Degree maps', 'Circuit analysis', 'AC circuits and power', 'Passive components', 'Filters and resonance', 'Op-amps',
    'Diodes and transistors', 'Power electronics', 'Digital and embedded', 'Signals and DSP', 'Control systems',
    'Electromagnetics', 'RF and transmission lines', 'Communications', 'Power systems', 'Machines and transformers',
    'Wiring and PCB', 'Batteries and energy', 'General', 'Reference'];

  const EE = (window.EE = { tools: [], QN: QN, CATS: CATS });
  EE.add = function (t) { EE.tools.push(t); };

  // ---- lessons ----
  // EE.learn(id, { what, how: [steps], why, watch: [mistakes], vids: [[channelKey, 'search words'], ...] })
  // Text fields are HTML. EE.channels[key] = { n: name, h: YouTube handle, f: what the channel covers }.
  EE.lessons = {};
  EE.channels = {};
  EE.videos = {};
  EE.learn = function (id, L) { EE.lessons[id] = L; };
  function vidTile(v) {
    const c = EE.channels[v[0]], q = v[1].replace(/’/g, '');
    const hit = EE.videos && EE.videos[v[0] + '|' + v[1]];
    const name = c ? c.n : 'YouTube';
    const search = c && c.h ? 'https://www.youtube.com/@' + c.h + '/search?query=' + encodeURIComponent(q)
      : 'https://www.youtube.com/results?search_query=' + encodeURIComponent((c ? c.n + ' ' : '') + q);
    const ext = ' target="_blank" rel="noopener"';
    if (hit) {
      const url = 'https://www.youtube.com/watch?v=' + hit[0];
      return '<div class="vid"><a class="thumb" href="' + url + '"' + ext + ' aria-label="' + esc(hit[1]) + '">' +
        '<img loading="lazy" width="320" height="180" src="https://i.ytimg.com/vi/' + hit[0] + '/mqdefault.jpg" alt=""><span class="play"></span></a>' +
        '<a class="vt" href="' + url + '"' + ext + '>' + esc(hit[1]) + '</a>' +
        '<span class="vc">' + esc(name) + ' · <a href="' + search + '"' + ext + '>more on “' + esc(v[1]) + '”</a></span></div>';
    }
    return '<div class="vid"><a class="thumb none" href="' + search + '"' + ext + '><span>Search this channel</span></a>' +
      '<a class="vt" href="' + search + '"' + ext + '>“' + esc(v[1]) + '”</a><span class="vc">' + esc(name) + '</span></div>';
  }
  function lessonHtml(t) {
    const L = EE.lessons[t.id];
    if (!L) return '';
    const list = function (a, tag) { return '<' + tag + '>' + a.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</' + tag + '>'; };
    return '<section class="panel learn"><h2>Learn it</h2>' +
      (L.what ? '<h3>What it is</h3><p>' + L.what + '</p>' : '') +
      (L.how && L.how.length ? '<h3>How to work it by hand</h3>' + list(L.how, 'ol') : '') +
      (L.why ? '<h3>Why it works</h3><p>' + L.why + '</p>' : '') +
      (L.watch && L.watch.length ? '<h3>Common mistakes</h3>' + list(L.watch, 'ul') : '') +
      (L.vids && L.vids.length ? '<h3>Videos</h3><div class="vids">' + L.vids.map(vidTile).join('') + '</div>' +
        '<p class="note">Each tile is the closest title match from a search of that channel, so check it fits your class. The “more” link opens the full search.</p>' : '') +
      '</section>';
  }

  // ---- numbers ----
  function fmt(x) {
    if (typeof x !== 'number' || !isFinite(x)) return '—';
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a >= 1e9 || a < 1e-4) return x.toExponential(3);
    if (a >= 100) return x.toLocaleString('en-US', { maximumFractionDigits: 2 });
    return Number(x.toPrecision(4)).toLocaleString('en-US', { maximumFractionDigits: 6 });
  }
  EE.fmt = fmt;
  const PFX = [[-15, 'f'], [-12, 'p'], [-9, 'n'], [-6, 'µ'], [-3, 'm'], [0, ''], [3, 'k'], [6, 'M'], [9, 'G'], [12, 'T']];
  // Engineering notation as [number text, unit text]: engParts(4700, 'Ω') gives ['4.7', 'kΩ'].
  function engParts(x, sym, maxExp) {
    if (typeof x !== 'number' || !isFinite(x)) return ['—', sym];
    if (x === 0) return ['0', sym];
    let e = Math.floor(Math.log10(Math.abs(x)) / 3) * 3;
    if (Math.abs(x) / Math.pow(10, e) >= 999.95) e += 3;
    e = Math.max(-15, Math.min(maxExp === undefined ? 12 : maxExp, e));
    const p = PFX.find(function (q) { return q[0] === e; });
    const m = x / Math.pow(10, e);
    return [Math.abs(m) >= 1e4 || Math.abs(m) < 1e-3 ? m.toExponential(3) : String(Number(m.toPrecision(4))), p[1] + sym];
  }
  EE.eng = function (x, sym, maxExp) { const p = engParts(x, sym, maxExp); return p[0] + ' ' + p[1]; };
  function qParts(x, q) {
    const d = QN[q];
    return d.plain ? [fmt(x), d.sym] : engParts(x, d.sym, d.max);
  }
  EE.q = function (x, q) { const p = qParts(x, q); return p[0] + ' ' + p[1]; };

  // ---- complex numbers: {re, im} ----
  const cx = function (re, im) { return { re: re, im: im || 0 }; };
  EE.cx = cx;
  EE.cadd = function (a, b) { return cx(a.re + b.re, a.im + b.im); };
  EE.csub = function (a, b) { return cx(a.re - b.re, a.im - b.im); };
  EE.cmul = function (a, b) { return cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); };
  EE.cdiv = function (a, b) {
    const d = b.re * b.re + b.im * b.im;
    return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  };
  EE.cinv = function (a) { return EE.cdiv(cx(1, 0), a); };
  EE.cabs = function (a) { return Math.hypot(a.re, a.im); };
  EE.carg = function (a) { return Math.atan2(a.im, a.re) * 180 / Math.PI; }; // degrees
  EE.cpolar = function (mag, deg) { return cx(mag * Math.cos(deg * Math.PI / 180), mag * Math.sin(deg * Math.PI / 180)); };
  EE.cpar = function (a, b) { return EE.cdiv(EE.cmul(a, b), EE.cadd(a, b)); }; // parallel impedances
  // "3 + j4 Ω  (5 ∠ 53.13°)"
  EE.cfmt = function (z, sym) {
    const s = sym ? ' ' + sym : '';
    return fmt(z.re) + (z.im < 0 ? ' − j' : ' + j') + fmt(Math.abs(z.im)) + s + ' &nbsp;(' + fmt(EE.cabs(z)) + ' ∠ ' + fmt(EE.carg(z)) + '°)';
  };

  // ---- text helpers ----
  EE.parseNums = function (str) {
    return String(str).split(/[\s,;]+/).filter(function (t) { return t !== ''; }).map(Number);
  };
  EE.parseTable = function (str) {
    return String(str).split(/\n+/).map(function (ln) { return EE.parseNums(ln); }).filter(function (r) { return r.length; });
  };
  EE.tbl = function (head, rows, numFrom) {
    const nf = numFrom === undefined ? 1 : numFrom;
    return '<div class="scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i >= nf ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.map(function (r) {
        return '<tr>' + r.map(function (c, i) { return '<td' + (i >= nf ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  };
  EE.bisect = function (f, lo, hi) {
    let flo = f(lo);
    const fhi = f(hi);
    if (!(flo * fhi <= 0)) return NaN;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2, fm = f(mid);
      if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
    }
    return (lo + hi) / 2;
  };
  // n points from a to b, linear or logarithmic.
  EE.linspace = function (a, b, n) { const o = []; for (let i = 0; i < n; i++) o.push(a + (b - a) * i / (n - 1)); return o; };
  EE.logspace = function (a, b, n) { return EE.linspace(Math.log10(a), Math.log10(b), n).map(function (e) { return Math.pow(10, e); }); };

  // ---- state ----
  function load(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage unavailable */ } }
  const favs = new Set(load('ee.favs', []));
  const store = {};
  let app, searchEl;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  // Index of the unit that shows base value x most readably. `du` forces a unit label.
  function pickUnit(i, x) {
    const us = QN[i.q].units;
    if (i.du) { const j = us.findIndex(function (u) { return u[0] === i.du; }); if (j >= 0) return j; }
    const a = Math.abs(x);
    let best = us.findIndex(function (u) { return u[1] === 1; });
    if (best < 0) best = 0;
    if (!(a > 0)) return best;
    us.forEach(function (u, j) { if (!u[2] && a / u[1] >= 1 && a / u[1] < 1000) best = j; });
    const autos = us.map(function (u, j) { return u[2] ? -1 : j; }).filter(function (j) { return j >= 0; });
    if (a / us[autos[0]][1] < 1) best = autos[0];
    if (a / us[autos[autos.length - 1]][1] >= 1000) best = autos[autos.length - 1];
    return best;
  }
  EE.pickUnit = pickUnit;

  function starBtn(id) {
    const on = favs.has(id);
    return '<button type="button" class="star' + (on ? ' on' : '') + '" data-fav="' + id + '" aria-pressed="' + on +
      '" title="' + (on ? 'Remove from favorites' : 'Add to favorites') + '">★</button>';
  }
  function card(t) {
    return '<div class="card"><a href="#/' + t.id + '">' + esc(t.title) + '</a><p>' + esc(t.desc) + '</p>' + starBtn(t.id) + '</div>';
  }

  function renderHome() {
    document.title = 'EE Toolbox';
    const q = searchEl.value.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    const list = EE.tools.filter(function (t) {
      const hay = (t.title + ' ' + t.desc + ' ' + (t.keys || '') + ' ' + t.cat).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
    let h = '', navH = '';
    if (!q) {
      h += '<h1>Electrical engineering calculators and tables</h1>' +
        '<p class="intro">' + EE.tools.length + ' tools for coursework and bench work. Each calculator shows the formula it uses, ' +
        'so you can check it against your notes. Pick the unit prefix next to each input. Star the ones you use most.</p>' +
        '<p class="intro">Under each tool is a <b>Learn it</b> section: what the calculation is, how to work it by hand, ' +
        'why the method works, the mistakes people make, and videos from engineering teachers on YouTube.</p>';
      h += '<p class="hint">Press <kbd>/</kbd> to search, <kbd>Enter</kbd> to open the first result, <kbd>Esc</kbd> to clear.</p>';
      const rl = recent.map(function (id) { return EE.tools.find(function (t) { return t.id === id; }); }).filter(Boolean);
      if (rl.length) h += '<h2 class="cat">Recently used</h2><div class="grid">' + rl.map(card).join('') + '</div>';
      const fl = EE.tools.filter(function (t) { return favs.has(t.id); });
      if (fl.length) h += '<h2 class="cat">Favorites</h2><div class="grid">' + fl.map(card).join('') + '</div>';
      navH = '<nav class="jump" aria-label="Categories">' + CATS.filter(function (c) { return EE.tools.some(function (t) { return t.cat === c; }); })
        .map(function (c) { return '<a href="#" data-jump="' + c + '">' + c + ' <span class="count">' + EE.tools.filter(function (t) { return t.cat === c; }).length + '</span></a>'; }).join('') + '</nav>';
    } else {
      h += '<h1>' + list.length + ' result' + (list.length === 1 ? '' : 's') + ' for "' + esc(q) + '"</h1>';
    }
    CATS.forEach(function (c) {
      const sub = list.filter(function (t) { return t.cat === c; });
      if (sub.length) h += '<h2 class="cat" data-cat="' + esc(c) + '">' + c + ' <span class="count">' + sub.length + '</span></h2><div class="grid">' + sub.map(card).join('') + '</div>';
    });
    if (!list.length) h += '<p class="muted">No tools match. Try a shorter search.</p>';
    app.innerHTML = navH ? '<div class="home">' + navH + '<div class="hm">' + h + '</div></div>' : h;
  }

  // diagram: { xs, logx, xlabel, xq, line, series: [{ name, q or unit, ys }] }
  function plot(d) {
    const W = 560, H = 130, pad = 8;
    const fx = d.logx ? Math.log10 : function (x) { return x; };
    const x0 = fx(d.xs[0]), x1 = fx(d.xs[d.xs.length - 1]);
    const xr = function (x) { return d.xq ? EE.q(x, d.xq) : fmt(x); };
    return d.series.map(function (s) {
      const ys = s.ys.filter(isFinite);
      const mx = Math.max.apply(null, ys), mn = Math.min.apply(null, ys);
      const X = function (x) { return (pad + (W - 2 * pad) * (fx(x) - x0) / ((x1 - x0) || 1)).toFixed(1); };
      const val = function (y) { return s.q ? EE.q(y, s.q) : fmt(y) + (s.unit ? ' ' + s.unit : ''); };
      let Y, zero, body;
      const pts = function () { return d.xs.map(function (x, i) { return isFinite(s.ys[i]) ? X(x) + ',' + Y(s.ys[i]) : ''; }).join(' '); };
      if (d.line) {
        const span = (mx - mn) || 1;
        Y = function (y) { return (H - pad - (H - 2 * pad) * (y - mn) / span).toFixed(1); };
        body = '<polyline class="line" points="' + pts() + '"/>';
        if (mn < 0 && mx > 0) body += '<line class="axis" x1="' + pad + '" x2="' + (W - pad) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>';
      } else {
        const m = Math.max(Math.abs(mx), Math.abs(mn)) || 1;
        Y = function (y) { return (H / 2 - (H / 2 - pad) * y / m).toFixed(1); };
        zero = H / 2;
        body = '<polygon class="fill" points="' + X(d.xs[0]) + ',' + zero + ' ' + pts() + ' ' + X(d.xs[d.xs.length - 1]) + ',' + zero + '"/>' +
          '<line class="axis" x1="' + pad + '" x2="' + (W - pad) + '" y1="' + zero + '" y2="' + zero + '"/>';
      }
      return '<figure class="plot"><figcaption>' + s.name + ': max ' + val(mx) + ', min ' + val(mn) +
        '<br>' + (d.xlabel || 'x') + ' from ' + xr(d.xs[0]) + ' to ' + xr(d.xs[d.xs.length - 1]) + (d.logx ? ' (log scale)' : '') +
        '</figcaption><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(s.name) + ' plot">' + body + '</svg></figure>';
    }).join('');
  }

  function readInputs(t, form) {
    const st = store[t.id], v = {};
    t.inputs.forEach(function (i) {
      const el = form.querySelector('[data-k="' + i.k + '"]');
      st.vals[i.k] = el.value;
      if (i.options || i.text) v[i.k] = el.value;
      else if (i.q) {
        const us = form.querySelector('[data-u="' + i.k + '"]');
        st.units[i.k] = Number(us.value);
        v[i.k] = parseFloat(el.value) * QN[i.q].units[st.units[i.k]][1];
      } else v[i.k] = parseFloat(el.value);
    });
    return v;
  }

  function recompute(t, form, outEl) {
    const v = readInputs(t, form);
    let ok = true;
    t.inputs.forEach(function (i) {
      const row = form.querySelector('[data-row="' + i.k + '"]');
      const vis = !i.show || i.show(v);
      row.hidden = !vis;
      if (vis && !i.options && !i.text && !isFinite(v[i.k])) ok = false;
    });
    if (!ok) { outEl.innerHTML = '<h2>Results</h2><p class="muted">Enter a number in every field.</p>'; return; }
    let r;
    try { r = t.compute(v) || {}; } catch (e) { r = { warn: 'Could not compute: ' + e.message }; }
    let h = '<h2>Results</h2>';
    if (r.warn) h += '<p class="warn">' + r.warn + '</p>';
    if (r.out && r.out.length) {
      let prevL = null;
      h += '<table class="res"><tbody>' + r.out.map(function (o) {
        // A row that repeats the label above it (or has none) is the same result in another unit.
        const lbl = (o.l === '' || o.l === prevL) ? '<span class="muted alt">or</span>' : o.l;
        if (o.l !== '') prevL = o.l;
        let val, un = '';
        if (o.t !== undefined) val = o.t;
        else if (o.q) { const p = qParts(o.v, o.q); val = p[0]; un = p[1]; }
        else { val = fmt(o.v); un = o.unit || ''; }
        return '<tr' + (o.hi ? ' class="hi"' : '') + '><td>' + lbl + '</td><td>' + val + '</td><td>' + un + '</td></tr>';
      }).join('') + '</tbody></table>';
    }
    if (r.diagram) h += plot(r.diagram);
    if (r.html) h += r.html;
    if (r.note) h += '<p class="note">' + r.note + '</p>';
    outEl.innerHTML = h;
  }

  // Previous and next tool in the same category.
  function pager(t) {
    const same = EE.tools.filter(function (x) { return x.cat === t.cat; }), i = same.indexOf(t);
    const link = function (x, cls, word) { return x ? '<a class="' + cls + '" href="#/' + x.id + '"><span>' + word + ' in ' + t.cat + '</span>' + esc(x.title) + '</a>' : ''; };
    return '<nav class="pager" aria-label="More tools in this category">' + link(same[i - 1], 'prev', '← Previous') + link(same[i + 1], 'next', 'Next →') + '</nav>';
  }
  let recent = load('ee.recent', []);
  function noteRecent(id) {
    recent = [id].concat(recent.filter(function (x) { return x !== id; })).slice(0, 6);
    save('ee.recent', recent);
  }

  function renderTool(t) {
    document.title = t.title + ' | EE Toolbox';
    app.innerHTML = '<p class="crumb"><a href="#">All tools</a> / ' + t.cat + '</p>' +
      '<div class="thead"><h1>' + esc(t.title) + '</h1>' + starBtn(t.id) + '</div>' +
      '<p class="desc">' + esc(t.desc) + '</p><div class="tool' + (t.inputs ? ' calc' : '') + '"><div id="body"></div>' + lessonHtml(t) + '</div>' + pager(t);
    const body = document.getElementById('body');
    if (t.html) { body.innerHTML = '<div class="panel ref">' + t.html() + '</div>'; return; }
    if (t.custom) { t.custom(body); return; }

    let st = store[t.id];
    if (!st) {
      st = store[t.id] = { vals: {}, units: {} };
      t.inputs.forEach(function (i) {
        if (i.options) st.vals[i.k] = String(i.d !== undefined ? i.d : i.options[0][0]);
        else if (i.q) {
          const j = pickUnit(i, i.d);
          st.units[i.k] = j;
          st.vals[i.k] = String(Number((i.d / QN[i.q].units[j][1]).toPrecision(10)));
        } else st.vals[i.k] = String(i.d);
      });
    }
    const rows = t.inputs.map(function (i) {
      if (i.options) {
        return '<label class="row sel" data-row="' + i.k + '"><span class="lab">' + i.label + '</span><select data-k="' + i.k + '">' +
          i.options.map(function (o) {
            return '<option value="' + o[0] + '"' + (st.vals[i.k] === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>';
          }).join('') + '</select></label>';
      }
      if (i.text) {
        return '<label class="row txt" data-row="' + i.k + '"><span class="lab">' + i.label + '</span>' +
          '<textarea data-k="' + i.k + '" rows="' + (i.rows || 4) + '" spellcheck="false">' + esc(st.vals[i.k]) + '</textarea></label>';
      }
      const unit = i.q
        ? '<select class="usel" data-u="' + i.k + '" aria-label="Unit for ' + esc(String(i.label).replace(/<[^>]+>/g, '')) + '">' +
          QN[i.q].units.map(function (u, j) { return '<option value="' + j + '"' + (st.units[i.k] === j ? ' selected' : '') + '>' + u[0] + '</option>'; }).join('') + '</select>'
        : '<span class="unit">' + (i.unit || '') + '</span>';
      return '<label class="row" data-row="' + i.k + '"><span class="lab">' + i.label + '</span>' +
        '<input type="number" step="any" data-k="' + i.k + '" value="' + esc(st.vals[i.k]) + '">' + unit + '</label>';
    }).join('');
    body.innerHTML = '<div class="cols"><form class="panel" id="form" onsubmit="return false"><h2>Inputs</h2>' + rows +
      '<button type="button" class="btn" id="reset">Reset to example values</button></form>' +
      '<div class="panel" id="out" aria-live="polite"></div></div>' +
      (t.formula ? '<details class="panel" open><summary>Formulas and assumptions</summary><div class="f">' + t.formula + '</div></details>' : '');
    const form = document.getElementById('form'), outEl = document.getElementById('out');
    form.addEventListener('input', function () { recompute(t, form, outEl); });
    form.addEventListener('change', function () { recompute(t, form, outEl); });
    document.getElementById('reset').addEventListener('click', function () { delete store[t.id]; renderTool(t); });
    recompute(t, form, outEl);
  }

  // Render one tool by id without touching the URL (used by the page-render test).
  EE.show = function (id) { renderTool(EE.tools.find(function (x) { return x.id === id; })); };

  function route() {
    const m = location.hash.match(/^#\/(.+)$/);
    const t = m && EE.tools.find(function (x) { return x.id === m[1]; });
    if (t) { noteRecent(t.id); renderTool(t); } else renderHome();
    window.scrollTo(0, 0);
  }

  EE.start = function () {
    app = document.getElementById('app');
    searchEl = document.getElementById('search');
    document.getElementById('theme').addEventListener('click', function () {
      const root = document.documentElement;
      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      save('ee.theme', root.dataset.theme);
    });
    document.addEventListener('keydown', function (e) {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); searchEl.focus(); searchEl.select(); }
      else if (document.activeElement === searchEl && e.key === 'Escape') { searchEl.value = ''; searchEl.blur(); if (!(location.hash.length > 2)) renderHome(); }
      else if (document.activeElement === searchEl && e.key === 'Enter') {
        const first = searchEl.value.trim() && app.querySelector('.card a');
        if (first) { searchEl.value = ''; searchEl.blur(); location.hash = first.getAttribute('href'); }
      }
    });
    searchEl.addEventListener('input', function () {
      if (location.hash && location.hash !== '#') { history.pushState(null, '', location.pathname + location.search); }
      renderHome();
    });
    document.addEventListener('click', function (e) {
      const j = e.target.closest('[data-jump]');
      if (j) {
        e.preventDefault();
        const h = Array.from(document.querySelectorAll('h2.cat')).find(function (x) { return x.dataset.cat === j.dataset.jump; });
        if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const b = e.target.closest('[data-fav]');
      if (!b) return;
      e.preventDefault();
      const id = b.dataset.fav;
      if (favs.has(id)) favs.delete(id); else favs.add(id);
      save('ee.favs', Array.from(favs));
      const y = window.scrollY;
      if (location.hash.length > 2) {
        b.classList.toggle('on', favs.has(id));
        b.setAttribute('aria-pressed', favs.has(id));
      } else { renderHome(); window.scrollTo(0, y); }
    });
    window.addEventListener('hashchange', function () {
      if (location.hash.length > 2) searchEl.value = '';
      route();
    });
    window.addEventListener('popstate', route);
    route();
  };
})();
