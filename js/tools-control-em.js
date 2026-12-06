// Control systems and electromagnetics.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt, cx = EE.cx;
  const CT = 'Control systems';
  const DEG = 180 / Math.PI;

  // ---- polynomial helpers: coefficient arrays, highest power first ----
  function parsePoly(str) {
    const a = EE.parseNums(str);
    if (!a.length || a.some(function (x) { return !isFinite(x); })) return null;
    let i = 0;
    while (i < a.length - 1 && a[i] === 0) i++;
    return a.slice(i);
  }
  function isZero(p) { return p.every(function (c) { return c === 0; }); }
  function trim(p) { let i = 0; while (i < p.length - 1 && p[i] === 0) i++; return p.slice(i); }
  function pmul(a, b) {
    const r = new Array(a.length + b.length - 1).fill(0);
    a.forEach(function (x, i) { b.forEach(function (y, j) { r[i + j] += x * y; }); });
    return r;
  }
  function padd(a, b) {
    const n = Math.max(a.length, b.length), r = new Array(n).fill(0);
    a.forEach(function (x, i) { r[n - a.length + i] += x; });
    b.forEach(function (x, i) { r[n - b.length + i] += x; });
    return trim(r);
  }
  function pscale(a, k) { return a.map(function (x) { return x * k; }); }
  function pder(a) {
    const n = a.length - 1;
    if (n < 1) return [0];
    return a.slice(0, n).map(function (c, i) { return c * (n - i); });
  }
  function pevalR(p, x) { return p.reduce(function (acc, c) { return acc * x + c; }, 0); }
  function pevalC(p, s) {
    let r = cx(0, 0);
    for (let i = 0; i < p.length; i++) { r = EE.cmul(r, s); r = cx(r.re + p[i], r.im); }
    return r;
  }
  // All roots by the Durand-Kerner iteration (closed form up to degree 2). Roots at zero are taken out first.
  function roots(pIn) {
    const p = trim(pIn.slice()), out = [];
    while (p.length > 1 && p[p.length - 1] === 0) { out.push(cx(0, 0)); p.pop(); }
    const n = p.length - 1;
    if (n < 1) return out;
    const a = p.map(function (c) { return c / p[0]; });
    if (n === 1) { out.push(cx(-a[1], 0)); return out; }
    if (n === 2) {
      const d = a[1] * a[1] - 4 * a[2];
      if (d >= 0) {
        const q = -0.5 * (a[1] + (a[1] >= 0 ? 1 : -1) * Math.sqrt(d));
        out.push(cx(q, 0), cx(a[2] / q, 0));
      } else out.push(cx(-a[1] / 2, Math.sqrt(-d) / 2), cx(-a[1] / 2, -Math.sqrt(-d) / 2));
      return sortRoots(out);
    }
    let r0 = 0;
    for (let k = 1; k <= n; k++) r0 = Math.max(r0, Math.pow(Math.abs(a[k]), 1 / k));
    r0 *= 2;
    const z = [];
    for (let k = 0; k < n; k++) z.push(EE.cpolar(r0, 360 * k / n + 23));
    for (let it = 0; it < 3000; it++) {
      let md = 0;
      for (let i = 0; i < n; i++) {
        let den = cx(1, 0);
        for (let j = 0; j < n; j++) if (j !== i) den = EE.cmul(den, EE.csub(z[i], z[j]));
        const d = EE.cdiv(pevalC(a, z[i]), den);
        z[i] = EE.csub(z[i], d);
        md = Math.max(md, EE.cabs(d));
      }
      if (md < 1e-14 * r0) break;
    }
    z.forEach(function (r) {
      const m = Math.max(1, EE.cabs(r));
      out.push(cx(Math.abs(r.re) < 1e-9 * m ? 0 : r.re, Math.abs(r.im) < 1e-6 * m ? 0 : r.im));
    });
    return sortRoots(out);
  }
  function sortRoots(rs) { return rs.sort(function (p, q) { return (q.re - p.re) || (q.im - p.im); }); }
  function maxRe(p) { return Math.max.apply(null, roots(p).map(function (r) { return r.re; })); }

  function num5(a) { return String(Number(a.toPrecision(5))); }
  function polyStr(p, x) {
    x = x || 's';
    const n = p.length - 1;
    let s = '';
    p.forEach(function (c, i) {
      if (c === 0 && n > 0) return;
      const pw = n - i, a = Math.abs(c);
      const coef = (a === 1 && pw > 0) ? '' : num5(a);
      const vv = pw === 0 ? '' : (pw === 1 ? x : x + '<sup>' + pw + '</sup>');
      s += (s ? (c < 0 ? ' − ' : ' + ') : (c < 0 ? '−' : '')) + coef + vv;
    });
    return s || '0';
  }
  function rootStr(r) {
    if (r.im === 0) return fmt(r.re);
    return fmt(r.re) + (r.im < 0 ? ' − j' : ' + j') + fmt(Math.abs(r.im));
  }
  function rootsList(rs) { return rs.length ? rs.map(rootStr).join(', ') : 'none'; }
  function verdict(rs) {
    let rhp = 0, axis = 0;
    rs.forEach(function (r) {
      const tol = 1e-6 * Math.max(1, EE.cabs(r));
      if (r.re > tol) rhp++; else if (r.re >= -tol) axis++;
    });
    return {
      rhp: rhp, axis: axis, stable: rhp === 0 && axis === 0,
      text: rhp ? 'Unstable (' + rhp + ' pole' + (rhp > 1 ? 's' : '') + ' in the right half-plane)'
        : (axis ? 'Marginal (' + axis + ' pole' + (axis > 1 ? 's' : '') + ' on the jω axis; unstable if any is repeated)' : 'Stable (all poles in the left half-plane)')
    };
  }
  function getTF(v, nk, dk) {
    const num = parsePoly(v[nk || 'num']), den = parsePoly(v[dk || 'den']);
    if (!num || !den) return { err: 'Enter the coefficients as numbers separated by spaces, highest power of s first.' };
    if (isZero(den)) return { err: 'The denominator cannot be zero.' };
    return { num: num, den: den };
  }
  function row(l, x, unit, hi) {
    if (typeof x === 'number' && isFinite(x)) return { l: l, v: x, unit: unit || '', hi: hi };
    return { l: l, t: x === Infinity ? '∞' : (x === -Infinity ? '−∞' : 'not defined'), hi: hi };
  }
  function rowq(l, x, q, hi) {
    if (typeof x === 'number' && isFinite(x)) return { l: l, v: x, q: q, hi: hi };
    return { l: l, t: x === Infinity ? '∞' : (x === -Infinity ? '−∞' : 'not defined'), hi: hi };
  }
  const POLY_HELP = 'Coefficients, highest power of s first. "1 3 2" means s² + 3s + 2.';

  // Time response of num/den (deg num <= deg den, deg den >= 1) by RK4 in controllable canonical form.
  function simulate(num, den, impulse, tEnd, N) {
    const n = den.length - 1, a = den.map(function (c) { return c / den[0]; });
    const b = new Array(n + 1).fill(0);
    num.forEach(function (c, i) { b[n - (num.length - 1) + i] = c / den[0]; });
    const D = b[0], beta = [];
    for (let i = 1; i <= n; i++) beta.push(b[i] - a[i] * D);
    const u = impulse ? 0 : 1;
    let x = new Array(n).fill(0);
    if (impulse) x[n - 1] = 1;
    const f = function (s) {
      const d = new Array(n);
      for (let k = 0; k < n - 1; k++) d[k] = s[k + 1];
      let acc = u;
      for (let i = 1; i <= n; i++) acc -= a[i] * s[n - i];
      d[n - 1] = acc;
      return d;
    };
    const yOf = function (s) { let y = D * u; for (let i = 1; i <= n; i++) y += beta[i - 1] * s[n - i]; return y; };
    const ax = function (s, d, h) { return s.map(function (q, i) { return q + h * d[i]; }); };
    const dt = tEnd / N, t = [0], y = [yOf(x)];
    for (let k = 1; k <= N; k++) {
      const k1 = f(x), k2 = f(ax(x, k1, dt / 2)), k3 = f(ax(x, k2, dt / 2)), k4 = f(ax(x, k3, dt));
      x = x.map(function (q, i) { return q + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); });
      t.push(k * dt); y.push(yOf(x));
    }
    return { t: t, y: y };
  }
  // Pick a simulation window and step count from the poles.
  function autoTime(poles, stable, tUser) {
    const mags = poles.map(EE.cabs).filter(function (m) { return m > 1e-9; });
    let tEnd = 10;
    if (mags.length) {
      const fastest = Math.max.apply(null, mags);
      if (stable) tEnd = 8 / Math.min.apply(null, poles.map(function (p) { return Math.abs(p.re); }));
      else tEnd = 20 / Math.min.apply(null, mags);
      if (tUser > 0) tEnd = tUser;
      const N = Math.min(40000, Math.max(600, Math.ceil(tEnd * fastest * 40)));
      return { tEnd: tEnd, N: N, stiff: tEnd / N * fastest > 2 };
    }
    if (tUser > 0) tEnd = tUser;
    return { tEnd: tEnd, N: 600, stiff: false };
  }
  function thin(t, y, max) {
    const step = Math.max(1, Math.ceil(t.length / max)), xs = [], ys = [];
    for (let i = 0; i < t.length; i += step) { xs.push(t[i]); ys.push(y[i]); }
    if (xs[xs.length - 1] !== t[t.length - 1]) { xs.push(t[t.length - 1]); ys.push(y[y.length - 1]); }
    return { xs: xs, ys: ys };
  }
  // Step metrics from samples, for a response that settles at `fin`.
  function stepMetrics(t, y, fin) {
    const s = fin >= 0 ? 1 : -1, m = { os: 0 };
    let pk = -Infinity, ipk = 0;
    y.forEach(function (q, i) { if (s * q > pk) { pk = s * q; ipk = i; } });
    m.peak = s * pk; m.tp = t[ipk];
    m.os = Math.abs(fin) > 0 ? Math.max(0, (pk - Math.abs(fin)) / Math.abs(fin) * 100) : 0;
    const cross = function (level) {
      for (let i = 1; i < y.length; i++) {
        if (s * y[i] >= level && s * y[i - 1] < level) return t[i - 1] + (t[i] - t[i - 1]) * (level - s * y[i - 1]) / (s * y[i] - s * y[i - 1]);
      }
      return NaN;
    };
    m.tr = cross(0.9 * Math.abs(fin)) - cross(0.1 * Math.abs(fin));
    let last = -1;
    for (let i = 0; i < y.length; i++) if (Math.abs(y[i] - fin) > 0.02 * Math.abs(fin)) last = i;
    m.ts = last === y.length - 1 ? NaN : (last < 0 ? 0 : t[last + 1]);
    return m;
  }

  add({
    id: 'ct-second-order', cat: CT,
    title: 'Second-order system response',
    desc: 'Overshoot, peak time, rise time, settling time, poles, and bandwidth from ζ and ωn, or ζ and ωn from an overshoot and settling-time spec.',
    keys: 'damping ratio natural frequency percent overshoot settling time peak time rise time underdamped poles resonant peak bandwidth',
    inputs: [
      { k: 'mode', label: 'Start from', options: [['zw', 'Damping ratio and natural frequency'], ['spec', 'Overshoot and settling time']] },
      { k: 'z', label: 'Damping ratio ζ', d: 0.5, unit: '', show: function (v) { return v.mode === 'zw'; } },
      { k: 'wn', label: 'Natural frequency ω<sub>n</sub>', d: 10, unit: 'rad/s', show: function (v) { return v.mode === 'zw'; } },
      { k: 'os', label: 'Percent overshoot', d: 10, unit: '%', show: function (v) { return v.mode === 'spec'; } },
      { k: 'ts', label: '2% settling time', q: 't', d: 2, show: function (v) { return v.mode === 'spec'; } }
    ],
    compute: function (v) {
      let z = v.z, wn = v.wn;
      if (v.mode === 'spec') {
        if (!(v.os > 0 && v.os < 100)) return { warn: 'Overshoot must be between 0 and 100%.' };
        if (!(v.ts > 0)) return { warn: 'Settling time must be greater than zero.' };
        const L = Math.log(v.os / 100);
        z = -L / Math.sqrt(Math.PI * Math.PI + L * L);
        wn = 4 / (z * v.ts);
      }
      if (!(z >= 0) || !(wn > 0)) return { warn: 'ζ cannot be negative and ω<sub>n</sub> must be greater than zero.' };
      let y, type, tPlot;
      const out = [row('Damping ratio ζ', z, '', 1), row('Natural frequency ω<sub>n</sub>', wn, 'rad/s', 1)];
      if (z < 1) {
        const wd = wn * Math.sqrt(1 - z * z), tp = Math.PI / wd;
        type = z === 0 ? 'Undamped (sustained oscillation)' : 'Underdamped';
        y = function (t) { return 1 - Math.exp(-z * wn * t) * (Math.cos(wd * t) + z / Math.sqrt(1 - z * z) * Math.sin(wd * t)); };
        out.push({ l: 'Response type', t: type }, row('Damped frequency ω<sub>d</sub>', wd, 'rad/s'),
          row('Percent overshoot', 100 * Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)), '%', 1),
          rowq('Peak time T<sub>p</sub>', tp, 't', 1),
          rowq('Rise time, 10% to 90%', EE.bisect(function (t) { return y(t) - 0.9; }, 0, tp) - EE.bisect(function (t) { return y(t) - 0.1; }, 0, tp), 't'),
          rowq('Settling time, 2% (4 / ζω<sub>n</sub>)', z > 0 ? 4 / (z * wn) : Infinity, 't', 1),
          rowq('Settling time, 5% (3 / ζω<sub>n</sub>)', z > 0 ? 3 / (z * wn) : Infinity, 't'),
          { l: 'Poles', t: fmt(-z * wn) + ' ± j' + fmt(wd) });
        if (z > 0 && z < Math.SQRT1_2) out.push(row('Resonant peak M<sub>r</sub>', 1 / (2 * z * Math.sqrt(1 - z * z)), ''), row('Resonant frequency ω<sub>r</sub>', wn * Math.sqrt(1 - 2 * z * z), 'rad/s'));
        tPlot = z > 0.05 ? 8 / (z * wn) : 40 / wn;
      } else {
        const s1 = z === 1 ? -wn : -wn * (z - Math.sqrt(z * z - 1)), s2 = z === 1 ? -wn : -wn * (z + Math.sqrt(z * z - 1));
        type = z === 1 ? 'Critically damped' : 'Overdamped';
        y = z === 1 ? function (t) { return 1 - Math.exp(-wn * t) * (1 + wn * t); }
          : function (t) { return 1 - (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1); };
        const hi = 40 / Math.abs(s1);
        out.push({ l: 'Response type', t: type }, row('Percent overshoot', 0, '%', 1),
          rowq('Rise time, 10% to 90%', EE.bisect(function (t) { return y(t) - 0.9; }, 0, hi) - EE.bisect(function (t) { return y(t) - 0.1; }, 0, hi), 't'),
          rowq('Settling time, 2% (found numerically)', EE.bisect(function (t) { return y(t) - 0.98; }, 0, hi), 't', 1),
          { l: 'Poles', t: fmt(s1) + ', ' + fmt(s2) });
        tPlot = 8 / Math.abs(s1);
      }
      out.push(row('−3 dB bandwidth', wn * Math.sqrt(1 - 2 * z * z + Math.sqrt(4 * Math.pow(z, 4) - 4 * z * z + 2)), 'rad/s'));
      const xs = EE.linspace(0, tPlot, 241);
      return { out: out, diagram: { xs: xs, line: 1, xlabel: 'Time', xq: 't', series: [{ name: 'Unit step response', unit: '', ys: xs.map(y) }] } };
    },
    formula:
      '<div class="eq">G(s) = ω<sub>n</sub>² / (s² + 2ζω<sub>n</sub>s + ω<sub>n</sub>²), poles s = −ζω<sub>n</sub> ± jω<sub>n</sub>√(1 − ζ²)</div>' +
      '<div class="eq">%OS = 100·e<sup>−πζ/√(1 − ζ²)</sup>, T<sub>p</sub> = π / ω<sub>d</sub>, T<sub>s</sub> ≈ 4 / (ζω<sub>n</sub>)</div>' +
      '<div class="eq">ζ = −ln(%OS/100) / √(π² + ln²(%OS/100))</div>' +
      '<div class="eq">M<sub>r</sub> = 1 / (2ζ√(1 − ζ²)), ω<sub>BW</sub> = ω<sub>n</sub>√(1 − 2ζ² + √(4ζ⁴ − 4ζ² + 2))</div>' +
      '<p>Standard second-order system with no zeros and unity DC gain. The 4/(ζω<sub>n</sub>) and 3/(ζω<sub>n</sub>) settling times are the usual envelope approximations. Rise time is solved numerically from the exact step response. For ζ ≥ 1 the settling time is also solved numerically.</p>'
  });

  add({
    id: 'ct-first-order', cat: CT,
    title: 'First-order system response',
    desc: 'Step response of K/(τs + 1): value at a time, time to reach a level, rise time, settling time, pole, and bandwidth.',
    keys: 'time constant step response lag pole bandwidth',
    inputs: [
      { k: 'K', label: 'DC gain K', d: 2, unit: '' },
      { k: 'tau', label: 'Time constant τ', q: 't', d: 0.5 },
      { k: 'A', label: 'Step size', d: 1, unit: '' },
      { k: 't', label: 'Time t', q: 't', d: 0.5 },
      { k: 'pct', label: 'Level to reach, as a share of the final value', d: 95, unit: '%' }
    ],
    compute: function (v) {
      if (!(v.tau > 0)) return { warn: 'The time constant must be greater than zero.' };
      const fin = v.K * v.A, y = function (t) { return fin * (1 - Math.exp(-t / v.tau)); };
      const out = [row('Final value K·A', fin, '', 1), row('Output at time t', y(v.t), '', 1)];
      if (v.pct > 0 && v.pct < 100) out.push(rowq('Time to reach that level', -v.tau * Math.log(1 - v.pct / 100), 't', 1));
      else out.push({ l: 'Time to reach that level', t: 'Enter a level between 0 and 100%' });
      out.push(rowq('Rise time, 10% to 90% (2.2τ)', Math.log(9) * v.tau, 't'), rowq('Settling time, 2% (about 4τ)', -Math.log(0.02) * v.tau, 't'),
        row('Pole', -1 / v.tau, '1/s'), row('−3 dB bandwidth 1/τ', 1 / v.tau, 'rad/s'), rowq('−3 dB bandwidth', 1 / (2 * Math.PI * v.tau), 'f'));
      const xs = EE.linspace(0, 6 * v.tau, 121);
      return { out: out, diagram: { xs: xs, line: 1, xlabel: 'Time', xq: 't', series: [{ name: 'Step response', unit: '', ys: xs.map(y) }] } };
    },
    formula:
      '<div class="eq">G(s) = K / (τs + 1), y(t) = K·A·(1 − e<sup>−t/τ</sup>)</div>' +
      '<div class="eq">t = −τ·ln(1 − level), T<sub>r</sub> = τ·ln 9 ≈ 2.2τ, T<sub>s</sub> (2%) = τ·ln 50 ≈ 3.9τ</div>' +
      '<p>The output reaches 63.2% of its final value after one time constant.</p>'
  });

  add({
    id: 'ct-tf', cat: CT,
    title: 'Transfer function poles, zeros, and stability',
    desc: 'Poles, zeros, DC gain, and a stability verdict from numerator and denominator coefficients, with damping and natural frequency for each pole.',
    keys: 'poles zeros roots polynomial stability dc gain characteristic equation',
    inputs: [
      { k: 'num', label: 'Numerator. ' + POLY_HELP, text: true, rows: 1, d: '1 3' },
      { k: 'den', label: 'Denominator, same format', text: true, rows: 1, d: '1 3 2' }
    ],
    compute: function (v) {
      const tf = getTF(v);
      if (tf.err) return { warn: tf.err };
      const poles = roots(tf.den), zeros = isZero(tf.num) ? [] : roots(tf.num), vd = verdict(poles);
      const d0 = tf.den[tf.den.length - 1], n0 = tf.num[tf.num.length - 1];
      const out = [
        { l: 'G(s)', t: '(' + polyStr(tf.num) + ') / (' + polyStr(tf.den) + ')' },
        row('Order (number of poles)', tf.den.length - 1, ''), row('Number of finite zeros', isZero(tf.num) ? 0 : tf.num.length - 1, ''),
        { l: 'Poles', t: rootsList(poles), hi: 1 }, { l: 'Zeros', t: rootsList(zeros), hi: 1 },
        row('DC gain G(0)', d0 !== 0 ? n0 / d0 : (n0 !== 0 ? Infinity : NaN), '', 1),
        { l: 'Stability', t: vd.text, hi: 1 }
      ];
      if (poles.length) out.push(row('Largest real part of the poles', Math.max.apply(null, poles.map(function (p) { return p.re; })), '1/s'));
      const rows = poles.map(function (p) {
        const m = EE.cabs(p);
        return [rootStr(p), m > 0 ? fmt(m) : '0', m > 0 ? fmt(-p.re / m) : 'n/a', p.re < 0 ? fmt(-1 / p.re) : 'n/a'];
      });
      return { out: out, html: poles.length ? EE.tbl(['Pole', 'ω<sub>n</sub> = |p| (rad/s)', 'ζ = −Re(p)/|p|', 'Time constant −1/Re(p) (s)'], rows, 1) : '',
        note: 'Roots are found numerically. Repeated roots are accurate to about six digits.' };
    },
    formula:
      '<div class="eq">G(s) = N(s) / D(s); poles are the roots of D(s), zeros are the roots of N(s)</div>' +
      '<p>The system is stable when every pole has a negative real part. Poles on the jω axis give a marginal system if they are not repeated. Roots are found with the Durand-Kerner iteration (closed form for first and second order).</p>'
  });

  add({
    id: 'ct-step', cat: CT,
    title: 'Step and impulse response of a transfer function',
    desc: 'Simulates the step or impulse response of any proper transfer function and measures overshoot, rise time, peak time, and settling time.',
    keys: 'time response simulation overshoot settling time rise time impulse step plot',
    inputs: [
      { k: 'num', label: 'Numerator. ' + POLY_HELP, text: true, rows: 1, d: '4' },
      { k: 'den', label: 'Denominator, same format', text: true, rows: 1, d: '1 2 4' },
      { k: 'kind', label: 'Input', options: [['step', 'Unit step'], ['impulse', 'Unit impulse']] },
      { k: 'tEnd', label: 'Simulation time (0 for automatic)', q: 't', d: 0 }
    ],
    compute: function (v) {
      const tf = getTF(v);
      if (tf.err) return { warn: tf.err };
      const n = tf.den.length - 1, m = tf.num.length - 1, impulse = v.kind === 'impulse';
      if (isZero(tf.num)) return { warn: 'The numerator is zero, so the output is zero.' };
      if (m > n) return { warn: 'The numerator order is higher than the denominator order. This tool needs a proper transfer function.' };
      if (n === 0) return { out: [row('Static gain', tf.num[0] / tf.den[0], '')], note: 'There are no dynamics. The output is the input times the gain.' };
      if (impulse && m === n) return { warn: 'The impulse response of a transfer function with equal numerator and denominator order contains an impulse. Use a strictly proper transfer function.' };
      const poles = roots(tf.den), vd = verdict(poles), tm = autoTime(poles, vd.stable, v.tEnd);
      const sim = simulate(tf.num, tf.den, impulse, tm.tEnd, tm.N);
      const out = [{ l: 'Stability', t: vd.text }, { l: 'Poles', t: rootsList(poles) }];
      const res = {};
      if (impulse) {
        let ipk = 0;
        sim.y.forEach(function (q, i) { if (Math.abs(q) > Math.abs(sim.y[ipk])) ipk = i; });
        out.push(row('Largest value', sim.y[ipk], '', 1), rowq('Time of the largest value', sim.t[ipk], 't'), row('Value at the end of the run', sim.y[sim.y.length - 1], ''));
      } else if (vd.stable) {
        const fin = tf.num[m] / tf.den[n], mt = stepMetrics(sim.t, sim.y, fin);
        out.push(row('Final value (DC gain)', fin, '', 1));
        if (fin !== 0) {
          out.push(row('Peak value', mt.peak, ''), row('Percent overshoot', mt.os, '%', 1));
          if (mt.os > 0) out.push(rowq('Peak time', mt.tp, 't'));
          out.push(isFinite(mt.tr) ? rowq('Rise time, 10% to 90%', mt.tr, 't', 1) : { l: 'Rise time, 10% to 90%', t: 'not reached in this run' });
          out.push(isFinite(mt.ts) ? rowq('Settling time, 2%', mt.ts, 't', 1) : { l: 'Settling time, 2%', t: 'not settled in this run; use a longer simulation time' });
        }
      } else {
        out.push(row('Value at the end of the run', sim.y[sim.y.length - 1], ''));
        res.note = 'The system is not stable, so there is no final value, overshoot, or settling time.';
      }
      out.push(rowq('Simulated time', tm.tEnd, 't'));
      if (tm.stiff) res.warn = 'The poles are very far apart for this simulation time, so the plot may be inaccurate. Try a shorter simulation time.';
      const th = thin(sim.t, sim.y, 400);
      res.out = out;
      res.diagram = { xs: th.xs, line: 1, xlabel: 'Time', xq: 't', series: [{ name: impulse ? 'Impulse response' : 'Step response', unit: '', ys: th.ys }] };
      return res;
    },
    formula:
      '<p>The transfer function is written in controllable canonical state-space form and integrated with the fourth-order Runge-Kutta method:</p>' +
      '<div class="eq">ẋ = A·x + B·u, y = C·x + D·u</div>' +
      '<p>The impulse response is computed as the response to the initial state x(0) = B with zero input. Overshoot, rise time (10% to 90%), and 2% settling time are measured from the simulated samples, so they carry a small numerical error. The final value is G(0).</p>'
  });

  add({
    id: 'ct-closed-loop', cat: CT,
    title: 'Closed-loop transfer function',
    desc: 'Closes a feedback loop around K·G(s) with feedback H(s) and gives the closed-loop transfer function, poles, and DC gain.',
    keys: 'feedback unity negative feedback loop gain characteristic equation',
    inputs: [
      { k: 'num', label: 'G(s) numerator. ' + POLY_HELP, text: true, rows: 1, d: '1' },
      { k: 'den', label: 'G(s) denominator', text: true, rows: 1, d: '1 2 0' },
      { k: 'K', label: 'Forward gain K', d: 8, unit: '' },
      { k: 'hn', label: 'H(s) numerator (1 for unity feedback)', text: true, rows: 1, d: '1' },
      { k: 'hd', label: 'H(s) denominator', text: true, rows: 1, d: '1' },
      { k: 'sign', label: 'Feedback', options: [['neg', 'Negative'], ['pos', 'Positive']] }
    ],
    compute: function (v) {
      const g = getTF(v), h = getTF(v, 'hn', 'hd');
      if (g.err || h.err) return { warn: g.err || h.err };
      const s = v.sign === 'pos' ? -1 : 1;
      const num = trim(pscale(pmul(g.num, h.den), v.K));
      const den = padd(pmul(g.den, h.den), pscale(pmul(g.num, h.num), s * v.K));
      if (isZero(den)) return { warn: 'The characteristic polynomial is zero for these values.' };
      const poles = roots(den), vd = verdict(poles), d0 = den[den.length - 1], n0 = num[num.length - 1];
      return { out: [
        { l: 'Closed-loop numerator', t: polyStr(num) }, { l: 'Characteristic polynomial', t: polyStr(den), hi: 1 },
        { l: 'Closed-loop poles', t: rootsList(poles), hi: 1 }, { l: 'Closed-loop zeros', t: isZero(num) ? 'none' : rootsList(roots(num)) },
        { l: 'Stability', t: vd.text, hi: 1 }, row('Closed-loop DC gain T(0)', d0 !== 0 ? n0 / d0 : Infinity, '')
      ] };
    },
    formula:
      '<div class="eq">T(s) = K·G / (1 ± K·G·H) = K·N<sub>G</sub>·D<sub>H</sub> / (D<sub>G</sub>·D<sub>H</sub> ± K·N<sub>G</sub>·N<sub>H</sub>)</div>' +
      '<p>Plus in the denominator for negative feedback, minus for positive feedback. Common factors are not cancelled.</p>'
  });

  // Open-loop frequency response on a log grid with unwrapped phase.
  function freqResp(num, den, K, Td, w) {
    const zs = roots(num), ps = roots(den);
    const base = (K * num[0] / den[0]) < 0 ? -180 : 0;
    const mag = [], ph = [];
    let off = 0, prev = null;
    w.forEach(function (x) {
      const jw = cx(0, x);
      mag.push(Math.abs(K) * EE.cabs(pevalC(num, jw)) / EE.cabs(pevalC(den, jw)));
      let p = base - x * Td * DEG;
      zs.forEach(function (r) { p += Math.atan2(x - r.im, -r.re) * DEG; });
      ps.forEach(function (r) { p -= Math.atan2(x - r.im, -r.re) * DEG; });
      p += off;
      if (prev !== null) {
        while (p - prev > 180) { p -= 360; off -= 360; }
        while (p - prev < -180) { p += 360; off += 360; }
      }
      prev = p; ph.push(p);
    });
    return { mag: mag, ph: ph };
  }

  add({
    id: 'ct-bode', cat: CT,
    title: 'Bode plot with gain and phase margins',
    desc: 'Magnitude and phase of an open-loop transfer function against frequency, with gain margin, phase margin, and the crossover frequencies.',
    keys: 'frequency response gain margin phase margin crossover open loop stability nyquist delay',
    inputs: [
      { k: 'num', label: 'Open-loop numerator. ' + POLY_HELP, text: true, rows: 1, d: '1' },
      { k: 'den', label: 'Open-loop denominator', text: true, rows: 1, d: '1 3 2 0' },
      { k: 'K', label: 'Gain K', d: 1, unit: '' },
      { k: 'Td', label: 'Time delay (0 for none)', q: 't', d: 0 },
      { k: 'w1', label: 'Lowest frequency (0 for automatic)', d: 0, unit: 'rad/s' },
      { k: 'w2', label: 'Highest frequency (0 for automatic)', d: 0, unit: 'rad/s' }
    ],
    compute: function (v) {
      const tf = getTF(v);
      if (tf.err) return { warn: tf.err };
      if (isZero(tf.num) || v.K === 0) return { warn: 'The numerator and the gain must not be zero.' };
      if (v.Td < 0) return { warn: 'The delay cannot be negative.' };
      const brk = roots(tf.num).concat(roots(tf.den)).map(EE.cabs).filter(function (m) { return m > 1e-9; });
      if (v.Td > 0) brk.push(1 / v.Td);
      let w1 = brk.length ? Math.min.apply(null, brk) / 100 : 0.01, w2 = brk.length ? Math.max.apply(null, brk) * 100 : 100;
      if (v.w1 > 0) w1 = v.w1;
      if (v.w2 > 0) w2 = v.w2;
      if (!(w2 > w1)) return { warn: 'The highest frequency must be above the lowest frequency.' };
      const w = EE.logspace(w1, w2, 2401), fr = freqResp(tf.num, tf.den, v.K, v.Td, w);
      const db = fr.mag.map(function (m) { return 20 * Math.log10(m); });
      const lw = w.map(Math.log10);
      const gcs = [], pcs = [];
      for (let i = 0; i < w.length - 1; i++) {
        if ((db[i] > 0) !== (db[i + 1] > 0)) {
          const f = db[i] / (db[i] - db[i + 1]);
          gcs.push({ w: Math.pow(10, lw[i] + f * (lw[i + 1] - lw[i])), ph: fr.ph[i] + f * (fr.ph[i + 1] - fr.ph[i]) });
        }
        const lo = Math.min(fr.ph[i], fr.ph[i + 1]), hi = Math.max(fr.ph[i], fr.ph[i + 1]);
        for (let k = Math.ceil((lo - 180) / 360); k <= Math.floor((hi - 180) / 360); k++) {
          const level = 180 + 360 * k;
          if (hi === lo || level === lo) continue;
          const f = (level - fr.ph[i]) / (fr.ph[i + 1] - fr.ph[i]);
          pcs.push({ w: Math.pow(10, lw[i] + f * (lw[i + 1] - lw[i])), db: db[i] + f * (db[i + 1] - db[i]) });
        }
      }
      const out = [];
      const d0 = tf.den[tf.den.length - 1], n0 = tf.num[tf.num.length - 1];
      out.push(d0 !== 0 ? row('DC gain', 20 * Math.log10(Math.abs(v.K * n0 / d0)), 'dB') : { l: 'DC gain', t: 'Infinite (pole at the origin)' });
      if (gcs.length) {
        let pm = 180 + gcs[0].ph;
        while (pm > 180) pm -= 360;
        while (pm <= -180) pm += 360;
        out.push(row('Gain crossover frequency', gcs[0].w, 'rad/s'), row('Phase margin', pm, '°', 1));
        if (gcs.length > 1) out.push({ l: 'Other gain crossovers', t: gcs.slice(1).map(function (g) { return fmt(g.w) + ' rad/s'; }).join(', ') });
      } else out.push({ l: 'Phase margin', t: db[0] < 0 ? 'Infinite (gain is below 0 dB at every frequency in range)' : 'Not defined (gain stays above 0 dB in this range)', hi: 1 });
      if (pcs.length) {
        const best = pcs.slice().sort(function (p, q) { return Math.abs(p.db) - Math.abs(q.db); })[0];
        out.push(row('Phase crossover frequency', best.w, 'rad/s'), row('Gain margin', -best.db, 'dB', 1), row('Gain margin as a factor', Math.pow(10, -best.db / 20), ''));
        if (pcs.length > 1) out.push({ l: 'All phase crossovers', t: pcs.map(function (p) { return fmt(p.w) + ' rad/s (' + fmt(-p.db) + ' dB)'; }).join(', ') });
      } else out.push({ l: 'Gain margin', t: 'Infinite (phase does not cross −180° in this range)', hi: 1 });
      const res = { out: out };
      if (v.Td === 0) {
        const cl = verdict(roots(padd(tf.den, pscale(tf.num, v.K))));
        out.push({ l: 'Closed loop with unity negative feedback', t: cl.text });
      } else res.note = 'With a time delay the closed-loop poles are not computed. Judge stability from the margins.';
      const th = [], thDb = [], thPh = [];
      for (let i = 0; i < w.length; i += 6) { th.push(w[i]); thDb.push(db[i]); thPh.push(fr.ph[i]); }
      res.diagram = { xs: th, logx: 1, line: 1, xlabel: 'Frequency (rad/s)', series: [{ name: 'Magnitude', unit: 'dB', ys: thDb }, { name: 'Phase', unit: '°', ys: thPh }] };
      return res;
    },
    formula:
      '<div class="eq">L(jω) = K·N(jω) / D(jω)·e<sup>−jωT<sub>d</sub></sup>, magnitude in dB = 20·log₁₀|L(jω)|</div>' +
      '<div class="eq">Phase margin = 180° + ∠L(jω<sub>gc</sub>) where |L| = 1</div>' +
      '<div class="eq">Gain margin = −20·log₁₀|L(jω<sub>pc</sub>)| where ∠L = −180°</div>' +
      '<p>The response is sampled at 2,401 log-spaced frequencies and the crossovers are interpolated, so the margins are numerical. The phase is built from each pole and zero and unwrapped so it does not jump by 360°. The reported gain margin is the one closest to 0 dB. Margins predict closed-loop stability reliably only for open-loop stable, minimum-phase systems. With no delay, the closed-loop poles are also checked directly.</p>'
  });

  // Routh array. Returns { rows, notes, changes }.
  function routh(p) {
    const n = p.length - 1, wdt = Math.floor(n / 2) + 1, R = [], notes = [];
    const r0 = [], r1 = [];
    for (let i = 0; i <= n; i += 2) r0.push(p[i]);
    for (let i = 1; i <= n; i += 2) r1.push(p[i]);
    while (r0.length < wdt) r0.push(0);
    while (r1.length < wdt) r1.push(0);
    R.push(r0);
    if (n >= 1) R.push(r1);
    const scale = Math.max.apply(null, p.map(Math.abs));
    const fix = function (i) {
      const rw = R[i], pw = n - i;
      if (rw.every(function (x) { return x === 0; })) {
        const prev = R[i - 1], pp = n - (i - 1);
        R[i] = prev.map(function (c, j) { return c * Math.max(pp - 2 * j, 0); });
        notes.push('Row s<sup>' + pw + '</sup> was all zeros. It was replaced by the derivative of the auxiliary polynomial from row s<sup>' + pp + '</sup>. The polynomial has roots placed symmetrically about the origin.');
        return true;
      }
      if (rw[0] === 0) {
        rw[0] = 1e-9 * scale;
        notes.push('Row s<sup>' + pw + '</sup> had a zero in the first column. It was replaced by a small positive number ε.');
      }
      return false;
    };
    let zeroRow = false;
    if (n >= 1 && fix(1)) zeroRow = true;
    for (let i = 2; i <= n; i++) {
      const a = R[i - 2], b = R[i - 1], rw = [];
      for (let j = 0; j < wdt; j++) {
        const t1 = b[0] * (a[j + 1] || 0), t2 = a[0] * (b[j + 1] || 0);
        rw.push(Math.abs(t1 - t2) <= 1e-10 * (Math.abs(t1) + Math.abs(t2)) ? 0 : (t1 - t2) / b[0]);
      }
      R.push(rw);
      if (fix(i)) zeroRow = true;
    }
    let changes = 0;
    for (let i = 1; i < R.length; i++) if ((R[i][0] > 0) !== (R[i - 1][0] > 0)) changes++;
    return { rows: R, notes: notes, changes: changes, zeroRow: zeroRow };
  }

  add({
    id: 'ct-routh', cat: CT,
    title: 'Routh-Hurwitz stability test',
    desc: 'Builds the Routh array for a characteristic polynomial and counts the right-half-plane roots, including the zero-row and zero-in-first-column cases.',
    keys: 'routh array hurwitz criterion characteristic polynomial sign changes stability',
    inputs: [
      { k: 'p', label: 'Characteristic polynomial. ' + POLY_HELP, text: true, rows: 1, d: '1 1 2 24' }
    ],
    compute: function (v) {
      const p = parsePoly(v.p);
      if (!p) return { warn: 'Enter the coefficients as numbers separated by spaces, highest power of s first.' };
      if (p.length < 2) return { warn: 'Enter a polynomial of at least first order.' };
      const n = p.length - 1, rt = routh(p[0] < 0 ? pscale(p, -1) : p), rs = roots(p), vd = verdict(rs);
      const head = ['Row'];
      for (let j = 0; j < rt.rows[0].length; j++) head.push('Column ' + (j + 1));
      const cell = function (x) { return Math.abs(x) >= 1e7 || (x !== 0 && Math.abs(x) < 1e-5) ? x.toExponential(3) : num5(x); };
      const body = rt.rows.map(function (rw, i) { return ['s<sup>' + (n - i) + '</sup>'].concat(rw.map(cell)); });
      const text = rt.changes ? 'Unstable' : (rt.zeroRow ? 'Not asymptotically stable (roots on the jω axis)' : (p.some(function (c) { return c === 0; }) && vd.axis ? 'Not asymptotically stable' : 'Stable'));
      const res = { out: [
        { l: 'Polynomial', t: polyStr(p) },
        row('Sign changes in the first column', rt.changes, ''),
        row('Right-half-plane roots (from the array)', rt.changes, '', 1),
        { l: 'Verdict', t: text, hi: 1 },
        row('Right-half-plane roots (from the computed roots)', vd.rhp, ''),
        row('Roots on the jω axis (from the computed roots)', vd.axis, ''),
        { l: 'Roots', t: rootsList(rs) }
      ], html: EE.tbl(head, body, 1) };
      if (rt.notes.length) res.note = rt.notes.join(' ');
      if (rt.changes !== vd.rhp) res.warn = 'The array and the numerically computed roots disagree on the number of right-half-plane roots. This can happen with repeated roots on the jω axis. Check the array by hand.';
      return res;
    },
    formula:
      '<p>The first two rows hold the coefficients in alternating order. Each later element is</p>' +
      '<div class="eq">b = (b₁·a<sub>j+1</sub> − a₁·b<sub>j+1</sub>) / b₁</div>' +
      '<p>where a is the row two above and b is the row directly above, and the subscript 1 marks the first column. The number of sign changes in the first column equals the number of roots in the right half-plane.</p>' +
      '<p>Special cases: a zero in the first column is replaced by a small positive ε (here 10⁻⁹ times the largest coefficient). An all-zero row is replaced by the derivative of the auxiliary polynomial from the row above, and signals roots symmetric about the origin. The roots are also computed numerically as a cross-check.</p>'
  });

  // Stable K intervals of D(s) + K·N(s) by scanning. Returns { ints: [[lo, hi, wLo, wHi]], ... }.
  function scanK(D, N, k1, k2, pts) {
    const f = function (K) { return maxRe(padd(D, pscale(N, K))); };
    const stable = function (K) { return f(K) < -1e-9; };
    const cross = function (a, b) {
      const sa = stable(a);
      for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (stable(m) === sa) a = m; else b = m; }
      const K = (a + b) / 2, rs = roots(padd(D, pscale(N, K)));
      const top = rs.slice().sort(function (p, q) { return q.re - p.re; })[0];
      return { K: K, w: Math.abs(top.im) };
    };
    const ks = EE.linspace(k1, k2, pts), ints = [];
    let cur = null, prev = stable(ks[0]);
    if (prev) cur = { lo: null, wLo: null };
    for (let i = 1; i < ks.length; i++) {
      const s = stable(ks[i]);
      if (s !== prev) {
        const c = cross(ks[i - 1], ks[i]);
        if (s) cur = { lo: c.K, wLo: c.w };
        else { ints.push({ lo: cur.lo, wLo: cur.wLo, hi: c.K, wHi: c.w }); cur = null; }
      }
      prev = s;
    }
    if (cur) ints.push({ lo: cur.lo, wLo: cur.wLo, hi: null, wHi: null });
    return ints;
  }

  add({
    id: 'ct-k-range', cat: CT,
    title: 'Range of gain K for stability',
    desc: 'Finds the values of K that keep every root of D(s) + K·N(s) in the left half-plane, with the oscillation frequency at each stability limit.',
    keys: 'gain range stability limit ultimate gain critical gain marginal routh characteristic equation',
    inputs: [
      { k: 'D', label: 'D(s), the part without K. ' + POLY_HELP, text: true, rows: 1, d: '1 3 2 0' },
      { k: 'N', label: 'N(s), the part multiplied by K', text: true, rows: 1, d: '1' },
      { k: 'k1', label: 'Scan from K =', d: 0, unit: '' },
      { k: 'k2', label: 'Scan to K =', d: 100, unit: '' }
    ],
    compute: function (v) {
      const D = parsePoly(v.D), N = parsePoly(v.N);
      if (!D || !N) return { warn: 'Enter the coefficients as numbers separated by spaces, highest power of s first.' };
      if (D.length < 2 && N.length < 2) return { warn: 'Enter at least a first-order polynomial.' };
      if (!(v.k2 > v.k1)) return { warn: 'The end of the scan must be above the start.' };
      const ints = scanK(D, N, v.k1, v.k2, 601);
      // A limit within rounding of zero is K = 0.
      ints.forEach(function (it) { if (it.lo !== null && Math.abs(it.lo) < 1e-6 * (v.k2 - v.k1)) it.lo = 0; });
      const out = [{ l: 'Characteristic equation', t: polyStr(D) + ' + K·(' + polyStr(N) + ') = 0' }];
      if (!ints.length) { out.push({ l: 'Stable range', t: 'No stable K found between ' + fmt(v.k1) + ' and ' + fmt(v.k2), hi: 1 }); return { out: out }; }
      out.push({ l: 'Stable range', hi: 1, t: ints.map(function (it) {
        if (it.lo === null && it.hi === null) return 'Every K scanned (' + fmt(v.k1) + ' to ' + fmt(v.k2) + ')';
        if (it.lo === null) return 'K < ' + fmt(it.hi) + ' (stable from the start of the scan)';
        if (it.hi === null) return 'K > ' + fmt(it.lo) + ' (stable to the end of the scan)';
        return fmt(it.lo) + ' < K < ' + fmt(it.hi);
      }).join('; ') });
      const a = ints[0];
      if (a.lo !== null) out.push(row('Lower stability limit', a.lo, ''), row('Frequency at the lower limit', a.wLo, 'rad/s'));
      if (a.hi !== null) out.push(row('Upper stability limit', a.hi, '', 1), row('Oscillation frequency at the upper limit', a.wHi, 'rad/s', 1),
        rowq('Oscillation period at the upper limit', a.wHi > 0 ? 2 * Math.PI / a.wHi : Infinity, 't'));
      return { out: out, note: 'A frequency of zero at a limit means a real root crosses through the origin there.' };
    },
    formula:
      '<div class="eq">D(s) + K·N(s) = 0</div>' +
      '<p>For a unity-feedback loop with open-loop transfer function K·N(s)/D(s), this is the closed-loop characteristic equation. The tool computes the roots at 601 evenly spaced values of K across the scan range and then refines each change of stability by bisection. It is a numerical scan, so a stable band narrower than the scan spacing can be missed. Narrow the range to look closer. The upper limit and its frequency are the ultimate gain and ultimate frequency used in Ziegler-Nichols tuning.</p>'
  });

  add({
    id: 'ct-sse', cat: CT,
    title: 'Steady-state error and error constants',
    desc: 'System type, the position, velocity, and acceleration error constants, and the steady-state error to step, ramp, and parabolic inputs for a unity-feedback loop.',
    keys: 'steady state error Kp Kv Ka system type step ramp parabola final value theorem',
    inputs: [
      { k: 'num', label: 'Open-loop numerator. ' + POLY_HELP, text: true, rows: 1, d: '1 2' },
      { k: 'den', label: 'Open-loop denominator', text: true, rows: 1, d: '1 5 0' },
      { k: 'K', label: 'Gain K', d: 10, unit: '' },
      { k: 'A', label: 'Input size (step height, ramp slope, or parabola coefficient)', d: 1, unit: '' }
    ],
    compute: function (v) {
      const tf = getTF(v);
      if (tf.err) return { warn: tf.err };
      if (isZero(tf.num)) return { warn: 'The numerator is zero.' };
      const tz = function (p) { let c = 0; for (let i = p.length - 1; i > 0 && p[i] === 0; i--) c++; return c; };
      const zn = tz(tf.num), zd = tz(tf.den), type = zd - zn;
      const Kb = v.K * tf.num[tf.num.length - 1 - zn] / tf.den[tf.den.length - 1 - zd];
      const kc = function (order) { return type > order ? Infinity : (type === order ? Kb : 0); };
      const Kp = kc(0), Kv = kc(1), Ka = kc(2);
      const cl = verdict(roots(padd(tf.den, pscale(tf.num, v.K))));
      const res = { out: [
        row('System type (open-loop poles at the origin)', Math.max(type, 0), '', 1),
        row('Position constant K<sub>p</sub>', Kp, ''), row('Velocity constant K<sub>v</sub>', Kv, '1/s'), row('Acceleration constant K<sub>a</sub>', Ka, '1/s²'),
        row('Steady-state error to a step', Kp === Infinity ? 0 : v.A / (1 + Kp), '', 1),
        row('Steady-state error to a ramp', Kv === Infinity ? 0 : (Kv === 0 ? Infinity : v.A / Kv), '', 1),
        row('Steady-state error to a parabola', Ka === Infinity ? 0 : (Ka === 0 ? Infinity : v.A / Ka), '', 1),
        { l: 'Closed loop', t: cl.text }
      ] };
      if (!cl.stable) res.warn = 'The closed loop is not stable, so these steady-state errors do not apply.';
      return res;
    },
    formula:
      '<div class="eq">K<sub>p</sub> = lim G(s), K<sub>v</sub> = lim s·G(s), K<sub>a</sub> = lim s²·G(s), as s → 0</div>' +
      '<div class="eq">e<sub>step</sub> = A / (1 + K<sub>p</sub>), e<sub>ramp</sub> = A / K<sub>v</sub>, e<sub>parabola</sub> = A / K<sub>a</sub></div>' +
      '<p>Unity negative feedback, with G(s) = K·N(s)/D(s) the whole open-loop transfer function. The inputs are A·u(t), A·t, and A·t²/2. The results hold only when the closed loop is stable, which the tool checks.</p>'
  });

  add({
    id: 'ct-root-locus', cat: CT,
    title: 'Root locus facts',
    desc: 'Asymptote angles and centroid, breakaway and break-in points, jω-axis crossings, and a table of closed-loop poles as K increases.',
    keys: 'root locus asymptotes centroid breakaway break-in imaginary axis crossing closed loop poles gain',
    inputs: [
      { k: 'num', label: 'Open-loop numerator. ' + POLY_HELP, text: true, rows: 1, d: '1' },
      { k: 'den', label: 'Open-loop denominator', text: true, rows: 1, d: '1 3 2 0' },
      { k: 'kmax', label: 'Largest K for the scan and the table', d: 100, unit: '' }
    ],
    compute: function (v) {
      const tf = getTF(v);
      if (tf.err) return { warn: tf.err };
      if (isZero(tf.num)) return { warn: 'The numerator is zero.' };
      if (!(v.kmax > 0)) return { warn: 'The largest K must be greater than zero.' };
      const N = tf.num, D = tf.den, ps = roots(D), zs = roots(N), n = ps.length, m = zs.length;
      if (n < 1) return { warn: 'The denominator needs at least one pole.' };
      if (m > n) return { warn: 'This tool needs at least as many poles as zeros.' };
      const out = [{ l: 'Open-loop poles', t: rootsList(ps) }, { l: 'Open-loop zeros', t: rootsList(zs) }, row('Branches', n, ''), row('Asymptotes (poles minus zeros)', n - m, '')];
      const pos = N[0] / D[0] > 0;
      if (n > m) {
        const sum = function (rs) { return rs.reduce(function (a, r) { return a + r.re; }, 0); };
        const angs = [];
        for (let k = 0; k < n - m; k++) angs.push(fmt(((2 * k + (pos ? 1 : 0)) * 180 / (n - m)) % 360) + '°');
        out.push(row('Asymptote centroid', (sum(ps) - sum(zs)) / (n - m), '', 1), { l: 'Asymptote angles', t: angs.join(', '), hi: 1 });
      }
      // Breakaway candidates: real roots of N'D − N D' on the real-axis locus with K > 0.
      const Q = padd(pmul(pder(N), D), pscale(pmul(N, pder(D)), -1));
      const brk = [];
      if (!isZero(Q)) roots(Q).forEach(function (r) {
        if (r.im !== 0) return;
        const nv = pevalR(N, r.re), dv = pevalR(D, r.re);
        if (Math.abs(nv) < 1e-12) return;
        const K = -dv / nv;
        if (K > 1e-12 && isFinite(K)) brk.push({ s: r.re, K: K });
      });
      if (brk.length) {
        out.push(row('Breakaway or break-in point', brk[0].s, '', 1), row('Gain K at that point', brk[0].K, ''));
        if (brk.length > 1) out.push({ l: 'Other breakaway or break-in points', t: brk.slice(1).map(function (b) { return 's = ' + fmt(b.s) + ' at K = ' + fmt(b.K); }).join('; ') });
      } else out.push({ l: 'Breakaway or break-in points', t: 'none for K > 0' });
      const ints = scanK(D, N, 0, v.kmax, 401), xs = [];
      ints.forEach(function (it) {
        if (it.lo !== null && it.wLo > 1e-6) xs.push({ K: it.lo, w: it.wLo });
        if (it.hi !== null && it.wHi > 1e-6) xs.push({ K: it.hi, w: it.wHi });
      });
      if (xs.length) {
        out.push(row('Gain K at the jω-axis crossing', xs[0].K, '', 1), row('Frequency at the jω-axis crossing', xs[0].w, 'rad/s', 1));
        if (xs.length > 1) out.push({ l: 'Other jω-axis crossings', t: xs.slice(1).map(function (c) { return 'K = ' + fmt(c.K) + ' at ' + fmt(c.w) + ' rad/s'; }).join('; ') });
      } else out.push({ l: 'jω-axis crossings', t: 'none found for 0 < K < ' + fmt(v.kmax) });
      const ks = [0].concat(EE.logspace(v.kmax / 1000, v.kmax, 10));
      const body = ks.map(function (K) { return [fmt(K), rootsList(roots(padd(D, pscale(N, K))))]; });
      return { out: out, html: EE.tbl(['K', 'Closed-loop poles'], body, 9) };
    },
    formula:
      '<div class="eq">1 + K·N(s)/D(s) = 0</div>' +
      '<div class="eq">Centroid σ = (Σ poles − Σ zeros) / (n − m), angles θ = (2k + 1)·180° / (n − m)</div>' +
      '<div class="eq">Breakaway and break-in points: real roots of N′(s)·D(s) − N(s)·D′(s) = 0 with K = −D/N &gt; 0</div>' +
      '<p>Negative feedback with K &gt; 0. The locus has n branches that start at the open-loop poles and end at the zeros or along the asymptotes. The jω-axis crossings come from a numerical scan of K from 0 to the largest K entered, refined by bisection. If the leading coefficients of N and D have opposite signs, the asymptote angles use the 2k·180° rule instead.</p>'
  });

  add({
    id: 'ct-pid-tune', cat: CT,
    title: 'PID tuning rules (Ziegler-Nichols, Cohen-Coon)',
    desc: 'Starting P, PI, and PID settings from the ultimate gain and period, or from a first-order-plus-dead-time process model.',
    keys: 'ziegler nichols cohen coon tuning ultimate gain reaction curve dead time process control Kp Ki Kd',
    inputs: [
      { k: 'method', label: 'Method', options: [['zu', 'Ziegler-Nichols, ultimate gain'], ['zr', 'Ziegler-Nichols, reaction curve'], ['cc', 'Cohen-Coon, reaction curve']] },
      { k: 'Ku', label: 'Ultimate gain K<sub>u</sub>', d: 10, unit: '', show: function (v) { return v.method === 'zu'; } },
      { k: 'Tu', label: 'Ultimate period T<sub>u</sub>', q: 't', d: 2, show: function (v) { return v.method === 'zu'; } },
      { k: 'Kp', label: 'Process gain K', d: 1, unit: '', show: function (v) { return v.method !== 'zu'; } },
      { k: 'L', label: 'Dead time L', q: 't', d: 1, show: function (v) { return v.method !== 'zu'; } },
      { k: 'T', label: 'Time constant T', q: 't', d: 10, show: function (v) { return v.method !== 'zu'; } }
    ],
    compute: function (v) {
      let P, PI, PID;
      if (v.method === 'zu') {
        if (!(v.Ku > 0 && v.Tu > 0)) return { warn: 'K<sub>u</sub> and T<sub>u</sub> must be greater than zero.' };
        P = [0.5 * v.Ku]; PI = [0.45 * v.Ku, v.Tu / 1.2]; PID = [0.6 * v.Ku, v.Tu / 2, v.Tu / 8];
      } else {
        if (!(v.L > 0 && v.T > 0) || v.Kp === 0) return { warn: 'L and T must be greater than zero and the process gain cannot be zero.' };
        const a = v.T / (v.Kp * v.L), r = v.L / v.T;
        if (v.method === 'zr') { P = [a]; PI = [0.9 * a, v.L / 0.3]; PID = [1.2 * a, 2 * v.L, 0.5 * v.L]; }
        else {
          P = [a * (1 + r / 3)];
          PI = [a * (0.9 + r / 12), v.L * (30 + 3 * r) / (9 + 20 * r)];
          PID = [a * (4 / 3 + r / 4), v.L * (32 + 6 * r) / (13 + 8 * r), v.L * 4 / (11 + 2 * r)];
        }
      }
      const s = function (x) { return x === undefined ? 'n/a' : fmt(x); };
      const line = function (name, c) { return [name, s(c[0]), s(c[1]), s(c[2]), c[1] ? fmt(c[0] / c[1]) : 'n/a', c[2] ? fmt(c[0] * c[2]) : 'n/a']; };
      return { out: [
        row('PID K<sub>p</sub>', PID[0], '', 1), rowq('PID T<sub>i</sub>', PID[1], 't', 1), rowq('PID T<sub>d</sub>', PID[2], 't', 1),
        row('PID K<sub>i</sub> = K<sub>p</sub>/T<sub>i</sub>', PID[0] / PID[1], '1/s'), row('PID K<sub>d</sub> = K<sub>p</sub>·T<sub>d</sub>', PID[0] * PID[2], 's'),
        row('PI K<sub>p</sub>', PI[0], ''), rowq('PI T<sub>i</sub>', PI[1], 't'), row('P-only K<sub>p</sub>', P[0], '')
      ], html: EE.tbl(['Controller', 'K<sub>p</sub>', 'T<sub>i</sub> (s)', 'T<sub>d</sub> (s)', 'K<sub>i</sub> (1/s)', 'K<sub>d</sub> (s)'], [line('P', P), line('PI', PI), line('PID', PID)], 1),
        note: 'These rules aim for roughly quarter-amplitude decay, which is aggressive. Treat the numbers as a starting point and detune if the loop rings.' };
    },
    formula:
      '<div class="eq">C(s) = K<sub>p</sub>·[1 + 1/(T<sub>i</sub>s) + T<sub>d</sub>s]</div>' +
      '<p>Ziegler-Nichols, ultimate gain (K<sub>u</sub> is the proportional gain that gives sustained oscillation of period T<sub>u</sub>):</p>' +
      '<div class="eq">P: 0.5K<sub>u</sub>. PI: 0.45K<sub>u</sub>, T<sub>u</sub>/1.2. PID: 0.6K<sub>u</sub>, T<sub>u</sub>/2, T<sub>u</sub>/8</div>' +
      '<p>Ziegler-Nichols, reaction curve, for the process K·e<sup>−Ls</sup>/(Ts + 1):</p>' +
      '<div class="eq">P: T/(KL). PI: 0.9T/(KL), L/0.3. PID: 1.2T/(KL), 2L, 0.5L</div>' +
      '<p>Cohen-Coon, same process model, with r = L/T:</p>' +
      '<div class="eq">P: (T/KL)(1 + r/3). PI: (T/KL)(0.9 + r/12), L(30 + 3r)/(9 + 20r)</div>' +
      '<div class="eq">PID: (T/KL)(4/3 + r/4), L(32 + 6r)/(13 + 8r), 4L/(11 + 2r)</div>' +
      '<p>Use the stability range tool to find K<sub>u</sub> and T<sub>u</sub> for a known plant.</p>'
  });

  add({
    id: 'ct-lead-lag', cat: CT,
    title: 'Lead and lag compensator design',
    desc: 'Designs a lead compensator for a required phase boost, a lag compensator for a required low-frequency gain, or analyzes a given zero and pole.',
    keys: 'lead compensator lag compensator phase lead alpha corner frequency zero pole phase margin',
    inputs: [
      { k: 'mode', label: 'Task', options: [['lead', 'Design a lead for a phase boost'], ['lag', 'Design a lag for a gain boost'], ['an', 'Analyze a zero and pole']] },
      { k: 'phi', label: 'Phase lead needed φ<sub>max</sub>', d: 45, unit: '°', show: function (v) { return v.mode === 'lead'; } },
      { k: 'wm', label: 'Frequency of maximum lead ω<sub>m</sub> (new gain crossover)', d: 10, unit: 'rad/s', show: function (v) { return v.mode === 'lead'; } },
      { k: 'beta', label: 'Low-frequency gain boost β', d: 10, unit: '', show: function (v) { return v.mode === 'lag'; } },
      { k: 'wc', label: 'Gain crossover frequency ω<sub>c</sub>', d: 10, unit: 'rad/s', show: function (v) { return v.mode === 'lag'; } },
      { k: 'z', label: 'Zero frequency', d: 2, unit: 'rad/s', show: function (v) { return v.mode === 'an'; } },
      { k: 'p', label: 'Pole frequency', d: 20, unit: 'rad/s', show: function (v) { return v.mode === 'an'; } }
    ],
    compute: function (v) {
      if (v.mode === 'lead') {
        if (!(v.phi > 0 && v.phi < 90) || !(v.wm > 0)) return { warn: 'The phase lead must be between 0° and 90° and the frequency must be positive.' };
        const s = Math.sin(v.phi / DEG), al = (1 - s) / (1 + s), T = 1 / (v.wm * Math.sqrt(al));
        const res = { out: [row('α', al, '', 1), row('T', T, 's'), row('Zero at 1/T', 1 / T, 'rad/s', 1), row('Pole at 1/(αT)', 1 / (al * T), 'rad/s', 1),
          row('Gain added at ω<sub>m</sub> (1/√α)', 10 * Math.log10(1 / al), 'dB'), row('High-frequency gain (1/α)', 20 * Math.log10(1 / al), 'dB'),
          { l: 'Compensator', t: '(' + num5(T) + 's + 1) / (' + num5(al * T) + 's + 1)' }] };
        if (v.phi > 65) res.warn = 'A single lead stage is rarely used for more than about 60° to 65°. Consider two stages.';
        return res;
      }
      if (v.mode === 'lag') {
        if (!(v.beta > 1) || !(v.wc > 0)) return { warn: 'β must be greater than 1 and the crossover frequency must be positive.' };
        const z = v.wc / 10, p = z / v.beta;
        return { out: [row('Zero at ω<sub>c</sub>/10', z, 'rad/s', 1), row('Pole at zero/β', p, 'rad/s', 1),
          row('Low-frequency gain boost', 20 * Math.log10(v.beta), 'dB'),
          row('Phase lag added at ω<sub>c</sub>', (Math.atan(v.wc / z) - Math.atan(v.wc / p)) * DEG, '°'),
          { l: 'Compensator', t: '(s + ' + num5(z) + ') / (s + ' + num5(p) + ')' }] };
      }
      if (!(v.z > 0 && v.p > 0) || v.z === v.p) return { warn: 'The zero and pole frequencies must be positive and different.' };
      const ph = Math.asin((v.p - v.z) / (v.p + v.z)) * DEG;
      return { out: [{ l: 'Type', t: v.p > v.z ? 'Lead (zero below pole)' : 'Lag (pole below zero)', hi: 1 },
        row('Maximum phase shift', ph, '°', 1), row('Frequency of maximum phase √(z·p)', Math.sqrt(v.z * v.p), 'rad/s', 1),
        row('α = z/p', v.z / v.p, ''), row('Gain change from low to high frequency', 20 * Math.log10(v.p / v.z), 'dB')] };
    },
    formula:
      '<div class="eq">Lead: C(s) = (Ts + 1) / (αTs + 1), α &lt; 1</div>' +
      '<div class="eq">sin φ<sub>max</sub> = (1 − α) / (1 + α), ω<sub>m</sub> = 1 / (T√α), |C(jω<sub>m</sub>)| = 1/√α</div>' +
      '<div class="eq">Lag: C(s) = (s + z) / (s + p), p = z/β, with z one decade below the crossover</div>' +
      '<p>Lead design: pick φ<sub>max</sub> as the phase margin shortfall plus 5° to 12° of allowance, and place ω<sub>m</sub> at the new gain crossover, where the uncompensated gain is −10·log₁₀(1/α) dB. The lag form shown has a DC gain of β and unity high-frequency gain, and costs about 5° of phase at the crossover.</p>'
  });

  add({
    id: 'ct-pid-discrete', cat: CT,
    title: 'Discrete PID coefficients',
    desc: 'Turns K<sub>p</sub>, K<sub>i</sub>, K<sub>d</sub> and a sample time into the difference-equation coefficients for a digital PID controller.'.replace(/<[^>]+>/g, ''),
    keys: 'digital pid difference equation velocity form tustin backward euler sample time microcontroller',
    inputs: [
      { k: 'Kp', label: 'Proportional gain K<sub>p</sub>', d: 2, unit: '' },
      { k: 'Ki', label: 'Integral gain K<sub>i</sub>', d: 1, unit: '1/s' },
      { k: 'Kd', label: 'Derivative gain K<sub>d</sub>', d: 0.5, unit: 's' },
      { k: 'Ts', label: 'Sample time T<sub>s</sub>', q: 't', d: 0.1 },
      { k: 'method', label: 'Method', options: [['be', 'Backward Euler'], ['mix', 'Trapezoid integral, backward derivative'], ['tu', 'Tustin (bilinear) for both']] }
    ],
    compute: function (v) {
      if (!(v.Ts > 0)) return { warn: 'The sample time must be greater than zero.' };
      const T = v.Ts;
      let q0, q1, q2, eq;
      if (v.method === 'be') { q0 = v.Kp + v.Ki * T + v.Kd / T; q1 = -v.Kp - 2 * v.Kd / T; q2 = v.Kd / T; eq = 'u[k] = u[k−1] + q₀·e[k] + q₁·e[k−1] + q₂·e[k−2]'; }
      else if (v.method === 'mix') { q0 = v.Kp + v.Ki * T / 2 + v.Kd / T; q1 = -v.Kp + v.Ki * T / 2 - 2 * v.Kd / T; q2 = v.Kd / T; eq = 'u[k] = u[k−1] + q₀·e[k] + q₁·e[k−1] + q₂·e[k−2]'; }
      else { q0 = v.Kp + v.Ki * T / 2 + 2 * v.Kd / T; q1 = v.Ki * T - 4 * v.Kd / T; q2 = -v.Kp + v.Ki * T / 2 + 2 * v.Kd / T; eq = 'u[k] = u[k−2] + q₀·e[k] + q₁·e[k−1] + q₂·e[k−2]'; }
      const res = { out: [{ l: 'Difference equation', t: eq, hi: 1 }, row('q₀', q0, '', 1), row('q₁', q1, '', 1), row('q₂', q2, '', 1),
        rowq('Integral time T<sub>i</sub> = K<sub>p</sub>/K<sub>i</sub>', v.Ki !== 0 ? v.Kp / v.Ki : Infinity, 't'), rowq('Derivative time T<sub>d</sub> = K<sub>d</sub>/K<sub>p</sub>', v.Kp !== 0 ? v.Kd / v.Kp : Infinity, 't')] };
      if (v.method === 'tu' && v.Kd !== 0) res.note = 'The Tustin derivative has a pole at z = −1, so the derivative term can ring at half the sample rate. Most implementations use a backward derivative or add a derivative filter.';
      return res;
    },
    formula:
      '<div class="eq">C(s) = K<sub>p</sub> + K<sub>i</sub>/s + K<sub>d</sub>·s</div>' +
      '<div class="eq">Backward Euler (s → (z − 1)/(T<sub>s</sub>z)): q₀ = K<sub>p</sub> + K<sub>i</sub>T<sub>s</sub> + K<sub>d</sub>/T<sub>s</sub>, q₁ = −K<sub>p</sub> − 2K<sub>d</sub>/T<sub>s</sub>, q₂ = K<sub>d</sub>/T<sub>s</sub></div>' +
      '<div class="eq">Trapezoid integral, backward derivative: q₀ = K<sub>p</sub> + K<sub>i</sub>T<sub>s</sub>/2 + K<sub>d</sub>/T<sub>s</sub>, q₁ = −K<sub>p</sub> + K<sub>i</sub>T<sub>s</sub>/2 − 2K<sub>d</sub>/T<sub>s</sub>, q₂ = K<sub>d</sub>/T<sub>s</sub></div>' +
      '<div class="eq">Tustin (s → (2/T<sub>s</sub>)(z − 1)/(z + 1)): q₀ = K<sub>p</sub> + K<sub>i</sub>T<sub>s</sub>/2 + 2K<sub>d</sub>/T<sub>s</sub>, q₁ = K<sub>i</sub>T<sub>s</sub> − 4K<sub>d</sub>/T<sub>s</sub>, q₂ = −K<sub>p</sub> + K<sub>i</sub>T<sub>s</sub>/2 + 2K<sub>d</sub>/T<sub>s</sub></div>' +
      '<p>Parallel (independent gains) form with no derivative filter and no anti-windup. Add output limits and anti-windup in real code.</p>'
  });

  add({
    id: 'ct-c2d', cat: CT,
    title: 'Continuous to discrete conversion',
    desc: 'Converts a first- or second-order transfer function to a discrete difference equation by the Tustin method, or a first-order lag by zero-order hold.',
    keys: 'c2d tustin bilinear zero order hold ZOH z transform difference equation digital filter sample time',
    inputs: [
      { k: 'num', label: 'Numerator, order 2 or less. ' + POLY_HELP, text: true, rows: 1, d: '1' },
      { k: 'den', label: 'Denominator, order 1 or 2', text: true, rows: 1, d: '1 1' },
      { k: 'Ts', label: 'Sample time T', q: 't', d: 0.1 },
      { k: 'method', label: 'Method', options: [['tustin', 'Tustin (bilinear)'], ['zoh', 'Zero-order hold (first-order lag only)']] }
    ],
    compute: function (v) {
      const tf = getTF(v);
      if (tf.err) return { warn: tf.err };
      const n = tf.den.length - 1, m = tf.num.length - 1, T = v.Ts;
      if (!(T > 0)) return { warn: 'The sample time must be greater than zero.' };
      if (n < 1 || n > 2 || m > n) return { warn: 'This tool handles a denominator of order 1 or 2 and a numerator of no higher order.' };
      let b, a;
      if (v.method === 'zoh') {
        if (n !== 1 || m !== 0) return { warn: 'The zero-order-hold option needs the form b / (a₁s + a₀), a constant over a first-order denominator.' };
        if (tf.den[1] === 0) return { warn: 'A pure integrator has no finite DC gain. Use the Tustin option.' };
        const K = tf.num[0] / tf.den[1], tau = tf.den[0] / tf.den[1], e = Math.exp(-T / tau);
        b = [0, K * (1 - e), 0]; a = [1, -e, 0];
      } else {
        const pad = function (p) { const q = p.slice(); while (q.length < 3) q.unshift(0); return q; };
        const B = pad(tf.num), A = pad(tf.den), c = 2 / T;
        const map = function (p) { return [p[0] * c * c + p[1] * c + p[2], -2 * p[0] * c * c + 2 * p[2], p[0] * c * c - p[1] * c + p[2]]; };
        const bn = map(B), an = map(A);
        if (an[0] === 0) return { warn: 'The conversion is singular for this sample time.' };
        b = bn.map(function (x) { return x / an[0]; }); a = an.map(function (x) { return x / an[0]; });
        if (n === 1) {
          // (z + 1) is a common factor of the padded forms; divide it out.
          const B1 = [tf.num.length === 2 ? tf.num[0] * c + tf.num[1] : tf.num[0], tf.num.length === 2 ? -tf.num[0] * c + tf.num[1] : tf.num[0]];
          const A1 = [tf.den[0] * c + tf.den[1], -tf.den[0] * c + tf.den[1]];
          b = [B1[0] / A1[0], B1[1] / A1[0], 0]; a = [1, A1[1] / A1[0], 0];
        }
      }
      const zp = roots(n === 1 ? [1, a[1]] : [1, a[1], a[2]]);
      const stable = zp.every(function (r) { return EE.cabs(r) < 1 - 1e-9; });
      const term = function (c, s) { return c === 0 ? '' : (c < 0 ? ' − ' : ' + ') + num5(Math.abs(c)) + '·' + s; };
      const eq = ('y[k] =' + term(-a[1], 'y[k−1]') + term(-a[2], 'y[k−2]') + term(b[0], 'u[k]') + term(b[1], 'u[k−1]') + term(b[2], 'u[k−2]')).replace('= + ', '= ').replace('= − ', '= −');
      const sa = 1 + a[1] + a[2];
      return { out: [
        { l: 'Difference equation', t: eq, hi: 1 },
        row('Numerator b0', b[0], '', 1), row('Numerator b1', b[1], '', 1), row('Numerator b2', b[2], ''),
        row('Denominator a1', a[1], '', 1), row('Denominator a2', a[2], ''),
        { l: 'Discrete poles', t: rootsList(zp) }, { l: 'Stability', t: stable ? 'Stable (all poles inside the unit circle)' : 'Not stable (a pole on or outside the unit circle)' },
        row('DC gain', Math.abs(sa) > 1e-12 ? (b[0] + b[1] + b[2]) / sa : Infinity, '')
      ] };
    },
    formula:
      '<div class="eq">G(z) = (b₀ + b₁z⁻¹ + b₂z⁻²) / (1 + a₁z⁻¹ + a₂z⁻²)</div>' +
      '<div class="eq">y[k] = −a₁y[k−1] − a₂y[k−2] + b₀u[k] + b₁u[k−1] + b₂u[k−2]</div>' +
      '<div class="eq">Tustin: s → (2/T)·(z − 1)/(z + 1)</div>' +
      '<div class="eq">Zero-order hold of K/(τs + 1): G(z) = K(1 − e<sup>−T/τ</sup>)·z⁻¹ / (1 − e<sup>−T/τ</sup>·z⁻¹)</div>' +
      '<p>Tustin keeps a stable system stable and matches the DC gain, but it warps frequencies near half the sample rate. No frequency prewarping is applied. Zero-order hold matches the step response exactly at the sample instants.</p>'
  });

  // ---- small matrix helpers ----
  function mmul(A, B) { return A.map(function (r) { return B[0].map(function (_, j) { return r.reduce(function (s, x, k) { return s + x * B[k][j]; }, 0); }); }); }
  function rank(M) {
    const A = M.map(function (r) { return r.slice(); }), rows = A.length, cols = A[0].length;
    const tol = 1e-9 * Math.max(1e-300, Math.max.apply(null, A.map(function (r) { return Math.max.apply(null, r.map(Math.abs)); })));
    let rk = 0;
    for (let c = 0; c < cols && rk < rows; c++) {
      let p = rk;
      for (let r = rk + 1; r < rows; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (Math.abs(A[p][c]) <= tol) continue;
      const t = A[rk]; A[rk] = A[p]; A[p] = t;
      for (let r = rk + 1; r < rows; r++) { const f = A[r][c] / A[rk][c]; for (let k = c; k < cols; k++) A[r][k] -= f * A[rk][k]; }
      rk++;
    }
    return rk;
  }

  add({
    id: 'ct-ss', cat: CT,
    title: 'State-space analysis',
    desc: 'Eigenvalues, stability, controllability and observability ranks, and the transfer function of a single-input single-output state-space model up to fourth order.',
    keys: 'state space eigenvalues controllability observability rank transfer function A B C D matrix characteristic polynomial',
    inputs: [
      { k: 'A', label: 'A matrix, one row per line', text: true, rows: 3, d: '0 1\n-2 -3' },
      { k: 'B', label: 'B column, values separated by spaces', text: true, rows: 1, d: '0 1' },
      { k: 'C', label: 'C row, values separated by spaces', text: true, rows: 1, d: '1 0' },
      { k: 'D', label: 'D', d: 0, unit: '' }
    ],
    compute: function (v) {
      const A = EE.parseTable(v.A), n = A.length, B = EE.parseNums(v.B), C = EE.parseNums(v.C);
      if (n < 1 || n > 4) return { warn: 'Enter a square A matrix with 1 to 4 rows.' };
      if (A.some(function (r) { return r.length !== n || r.some(function (x) { return !isFinite(x); }); })) return { warn: 'A must be square: ' + n + ' rows of ' + n + ' numbers.' };
      if (B.length !== n || C.length !== n || B.concat(C).some(function (x) { return !isFinite(x); })) return { warn: 'B and C must each have ' + n + ' numbers.' };
      // Faddeev-LeVerrier: characteristic polynomial and adj(sI − A) = Σ M_k s^(n−k).
      const I = A.map(function (_, i) { return A.map(function (_, j) { return i === j ? 1 : 0; }); });
      let M = I;
      const Ms = [M], c = [1];
      for (let k = 1; k <= n; k++) {
        const AM = mmul(A, M);
        const ck = -AM.reduce(function (s, r, i) { return s + r[i]; }, 0) / k;
        c.push(ck);
        M = AM.map(function (r, i) { return r.map(function (x, j) { return x + (i === j ? ck : 0); }); });
        if (k < n) Ms.push(M);
      }
      const numS = Ms.map(function (Mk) { return C.reduce(function (s, ci, i) { return s + ci * Mk[i].reduce(function (q, x, j) { return q + x * B[j]; }, 0); }, 0); });
      const num = padd(numS, pscale(c, v.D)), eig = roots(c), vd = verdict(eig);
      const cols = [B.slice()], rws = [C.slice()];
      for (let k = 1; k < n; k++) {
        const pb = cols[k - 1], pc = rws[k - 1];
        cols.push(A.map(function (r) { return r.reduce(function (s, x, j) { return s + x * pb[j]; }, 0); }));
        rws.push(pc.map(function (_, j) { return pc.reduce(function (s, x, i) { return s + x * A[i][j]; }, 0); }));
      }
      const Co = A.map(function (_, i) { return cols.map(function (col) { return col[i]; }); });
      const rc = rank(Co), ro = rank(rws);
      return { out: [
        { l: 'Characteristic polynomial', t: polyStr(c) }, { l: 'Eigenvalues (poles)', t: rootsList(eig), hi: 1 }, { l: 'Stability', t: vd.text, hi: 1 },
        row('Trace of A', A.reduce(function (s, r, i) { return s + r[i]; }, 0), ''), row('Determinant of A', (n % 2 ? -1 : 1) * c[n], ''),
        row('Controllability rank', rc, '', 1), { l: 'Controllable', t: rc === n ? 'Yes' : 'No (rank is less than ' + n + ')' },
        row('Observability rank', ro, '', 1), { l: 'Observable', t: ro === n ? 'Yes' : 'No (rank is less than ' + n + ')' },
        { l: 'Transfer function', t: '(' + polyStr(num) + ') / (' + polyStr(c) + ')', hi: 1 }
      ], note: rc === n && ro === n ? '' : 'The model is not minimal, so the transfer function has pole-zero cancellations that are not removed here.' };
    },
    formula:
      '<div class="eq">ẋ = A·x + B·u, y = C·x + D·u</div>' +
      '<div class="eq">Poles: det(sI − A) = 0. G(s) = C·(sI − A)⁻¹·B + D</div>' +
      '<div class="eq">Controllability matrix [B  AB  …  A<sup>n−1</sup>B], observability matrix [C; CA; …; CA<sup>n−1</sup>]</div>' +
      '<p>The system is controllable (observable) when the matrix has rank n. The characteristic polynomial and (sI − A)⁻¹ come from the Faddeev-LeVerrier recursion. Rank is found by Gaussian elimination with a relative tolerance of 10⁻⁹.</p>'
  });

  add({
    id: 'ct-pade', cat: CT,
    title: 'Padé approximation of a time delay',
    desc: 'First- and second-order Padé approximations of e^(−Ls), with their poles and zeros and the phase error at a chosen frequency.',
    keys: 'dead time delay pade approximation transport lag phase',
    inputs: [
      { k: 'L', label: 'Time delay L', q: 't', d: 1 },
      { k: 'order', label: 'Order', options: [['1', 'First order'], ['2', 'Second order']] },
      { k: 'w', label: 'Frequency to check', d: 1, unit: 'rad/s' }
    ],
    compute: function (v) {
      if (!(v.L > 0)) return { warn: 'The delay must be greater than zero.' };
      const L = v.L;
      const num = v.order === '1' ? [-L / 2, 1] : [L * L / 12, -L / 2, 1];
      const den = v.order === '1' ? [L / 2, 1] : [L * L / 12, L / 2, 1];
      const jw = cx(0, v.w);
      const ap = EE.carg(EE.cdiv(pevalC(num, jw), pevalC(den, jw)));
      let approx = ap;
      const exact = -v.w * L * DEG;
      while (approx - exact > 180) approx -= 360;
      return { out: [
        { l: 'Approximation', t: '(' + polyStr(num) + ') / (' + polyStr(den) + ')', hi: 1 },
        { l: 'Poles', t: rootsList(roots(den)) }, { l: 'Zeros', t: rootsList(roots(num)) },
        row('Exact phase of the delay at this frequency', exact, '°'), row('Phase of the approximation', approx, '°', 1), row('Phase error', approx - exact, '°'),
        row('Frequency × delay', v.w * L, 'rad')
      ], note: 'The magnitude is exactly 1 at every frequency for both the delay and the approximation. Only the phase differs.' };
    },
    formula:
      '<div class="eq">First order: e<sup>−Ls</sup> ≈ (1 − Ls/2) / (1 + Ls/2)</div>' +
      '<div class="eq">Second order: e<sup>−Ls</sup> ≈ (1 − Ls/2 + L²s²/12) / (1 + Ls/2 + L²s²/12)</div>' +
      '<p>The exact phase of a delay is −ωL radians. The first-order form is good to a few degrees up to about ωL = 1 and the second-order form up to about ωL = 2. The right-half-plane zeros give the step response a small wrong-way start.</p>'
  });

  add({
    id: 'ct-blocks', cat: CT,
    title: 'Block diagram reduction rules',
    desc: "Series, parallel, and feedback reductions, rules for moving summing and pickoff points, and Mason's gain formula.",
    keys: "block diagram algebra reduction series cascade parallel feedback summing junction pickoff mason gain formula signal flow graph",
    html: function () {
      return '<h2>Basic reductions</h2>' + EE.tbl(['Connection', 'Equivalent transfer function'], [
        ['Series (cascade) G₁ then G₂', 'G₁·G₂'],
        ['Parallel, outputs added', 'G₁ + G₂'],
        ['Parallel, outputs subtracted', 'G₁ − G₂'],
        ['Negative feedback, forward G, feedback H', 'G / (1 + G·H)'],
        ['Positive feedback, forward G, feedback H', 'G / (1 − G·H)'],
        ['Unity negative feedback', 'G / (1 + G)']], 9) +
        '<h2>Moving summing and pickoff points</h2>' + EE.tbl(['Move', 'What to add so the signals stay the same'], [
          ['Summing point from before a block G to after it', 'Put G in the path of the other summed signal'],
          ['Summing point from after a block G to before it', 'Put 1/G in the path of the other summed signal'],
          ['Pickoff point from before a block G to after it', 'Put 1/G in the picked-off branch'],
          ['Pickoff point from after a block G to before it', 'Put G in the picked-off branch'],
          ['Two adjacent summing points', 'They can be swapped or merged'],
          ['Non-unity feedback H into unity feedback', 'Replace the loop by 1/H in series with a unity-feedback loop around G·H']], 9) +
        "<h2>Mason's gain formula</h2>" +
        '<div class="eq">T = (Σ P<sub>k</sub>·Δ<sub>k</sub>) / Δ</div>' +
        '<div class="eq">Δ = 1 − (sum of all loop gains) + (sum of products of gains of every pair of non-touching loops) − (triples of non-touching loops) + …</div>' +
        '<p>P<sub>k</sub> is the gain of the k-th forward path. Δ<sub>k</sub> is Δ with every loop that touches the k-th forward path removed. Two loops are non-touching when they share no node.</p>' +
        '<h2>Loop quantities</h2>' + EE.tbl(['Name', 'Expression (negative feedback)'], [
          ['Loop gain', 'L = G·H'], ['Closed-loop transfer function', 'T = G / (1 + L)'], ['Sensitivity', 'S = 1 / (1 + L)'],
          ['Complementary sensitivity (unity feedback)', 'T = L / (1 + L), with S + T = 1'], ['Characteristic equation', '1 + L(s) = 0'],
          ['Error with unity feedback', 'E = R / (1 + G)'], ['Output due to a disturbance at the plant input', 'Y/D = G<sub>plant</sub> / (1 + L)']], 9);
    }
  });

  // ================= Electromagnetics =================
  const EM = 'Electromagnetics';
  const E0 = 8.8541878128e-12, MU0 = 1.25663706212e-6, C0 = 299792458, QE = 1.602176634e-19, ETA0 = Math.sqrt(MU0 / E0);
  const KC = 1 / (4 * Math.PI * E0);
  const pos = function () { for (let i = 0; i < arguments.length; i++) if (!(arguments[i] > 0)) return false; return true; };
  const CONST_NOTE = '<p>ε₀ = 8.854×10⁻¹² F/m, μ₀ = 4π×10⁻⁷ H/m.</p>';

  add({
    id: 'em-coulomb', cat: EM,
    title: "Coulomb's law and point-charge field",
    desc: 'Force between two point charges, and the electric field and potential of a point charge at a distance.',
    keys: 'electrostatic force charge electric field potential point charge',
    inputs: [
      { k: 'q1', label: 'Charge q₁', q: 'Qc', d: 1e-6 },
      { k: 'q2', label: 'Charge q₂', q: 'Qc', d: 1e-6 },
      { k: 'r', label: 'Distance r', q: 'len', d: 1 },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!pos(v.r, v.er)) return { warn: 'Distance and ε<sub>r</sub> must be greater than zero.' };
      const k = KC / v.er, F = k * v.q1 * v.q2 / (v.r * v.r);
      return { out: [
        rowq('Force magnitude', Math.abs(F), 'N', 1), { l: 'Direction', t: F > 0 ? 'Repulsive (like charges)' : (F < 0 ? 'Attractive (opposite charges)' : 'No force') },
        row('Electric field of q₁ at distance r', k * v.q1 / (v.r * v.r), 'V/m', 1), rowq('Potential of q₁ at distance r', k * v.q1 / v.r, 'V'),
        rowq('Potential energy of the pair', k * v.q1 * v.q2 / v.r, 'E')
      ] };
    },
    formula:
      '<div class="eq">F = q₁q₂ / (4πε·r²), E = q / (4πε·r²), V = q / (4πε·r), U = q₁q₂ / (4πε·r)</div>' +
      '<p>ε = ε<sub>r</sub>ε₀, and 1/(4πε₀) = 8.988×10⁹ N·m²/C². Potential is taken as zero at infinity. A positive field points away from the charge.</p>'
  });

  add({
    id: 'em-charge-fields', cat: EM,
    title: 'Electric field of line, sheet, ring, and sphere charges',
    desc: 'Field and potential for an infinite line charge, an infinite sheet, a charged ring on its axis, and a uniformly charged sphere.',
    keys: 'gauss law line charge surface charge density ring sphere electric field potential',
    inputs: [
      { k: 'g', label: 'Charge distribution', options: [['line', 'Infinite line charge'], ['sheet', 'Infinite sheet'], ['ring', 'Ring, point on the axis'], ['sphere', 'Uniformly charged solid sphere']] },
      { k: 'rl', label: 'Line charge density ρ<sub>l</sub>', d: 1e-9, unit: 'C/m', show: function (v) { return v.g === 'line'; } },
      { k: 'rs', label: 'Surface charge density ρ<sub>s</sub>', d: 1e-9, unit: 'C/m²', show: function (v) { return v.g === 'sheet'; } },
      { k: 'Q', label: 'Total charge Q', q: 'Qc', d: 1e-9, show: function (v) { return v.g === 'ring' || v.g === 'sphere'; } },
      { k: 'a', label: 'Radius a', q: 'len', d: 0.1, show: function (v) { return v.g === 'ring' || v.g === 'sphere'; } },
      { k: 'r', label: 'Distance r (from the line or sphere center, or along the ring axis)', q: 'len', d: 1, show: function (v) { return v.g !== 'sheet'; } },
      { k: 'r0', label: 'Reference distance r₀ for the potential', q: 'len', d: 10, show: function (v) { return v.g === 'line'; } },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!pos(v.er)) return { warn: 'ε<sub>r</sub> must be greater than zero.' };
      const e = E0 * v.er;
      if (v.g === 'line') {
        if (!pos(v.r, v.r0)) return { warn: 'Distances must be greater than zero.' };
        return { out: [row('Electric field at r', v.rl / (2 * Math.PI * e * v.r), 'V/m', 1), rowq('Potential at r relative to r₀', v.rl / (2 * Math.PI * e) * Math.log(v.r0 / v.r), 'V')] };
      }
      if (v.g === 'sheet') return { out: [row('Electric field on each side', v.rs / (2 * e), 'V/m', 1), row('Field between two sheets of opposite charge', v.rs / e, 'V/m')],
        note: 'The field of an infinite sheet does not depend on distance.' };
      if (!pos(v.a) || v.r < 0) return { warn: 'The radius must be greater than zero and the distance cannot be negative.' };
      if (v.g === 'ring') {
        const d2 = v.r * v.r + v.a * v.a;
        return { out: [row('Axial electric field', v.Q * v.r / (4 * Math.PI * e * Math.pow(d2, 1.5)), 'V/m', 1), rowq('Potential', v.Q / (4 * Math.PI * e * Math.sqrt(d2)), 'V'),
          rowq('Distance of the strongest field (a/√2)', v.a / Math.SQRT2, 'len')] };
      }
      const inside = v.r < v.a;
      const E = inside ? v.Q * v.r / (4 * Math.PI * e * Math.pow(v.a, 3)) : v.Q / (4 * Math.PI * e * v.r * v.r);
      const V = inside ? v.Q * (3 * v.a * v.a - v.r * v.r) / (8 * Math.PI * e * Math.pow(v.a, 3)) : v.Q / (4 * Math.PI * e * v.r);
      return { out: [{ l: 'Point location', t: inside ? 'Inside the sphere' : 'Outside the sphere' }, row('Electric field', E, 'V/m', 1), rowq('Potential', V, 'V'),
        row('Field at the surface', v.Q / (4 * Math.PI * e * v.a * v.a), 'V/m')] };
    },
    formula:
      '<div class="eq">Line: E = ρ<sub>l</sub> / (2πε·r), V(r) − V(r₀) = (ρ<sub>l</sub> / 2πε)·ln(r₀/r)</div>' +
      '<div class="eq">Sheet: E = ρ<sub>s</sub> / (2ε)</div>' +
      '<div class="eq">Ring, on the axis at z: E = Q·z / [4πε(z² + a²)<sup>3/2</sup>], V = Q / [4πε√(z² + a²)]</div>' +
      '<div class="eq">Sphere: E = Q / (4πε·r²) outside, E = Q·r / (4πε·a³) inside</div>' +
      '<p>All four follow from Gauss\'s law or direct integration. The sphere has uniform volume charge and the same permittivity inside and out.</p>'
  });

  add({
    id: 'em-capacitance', cat: EM,
    title: 'Capacitance from geometry',
    desc: 'Capacitance of parallel plates, a coaxial cable, concentric spheres, an isolated sphere, and a two-wire line, with charge and energy at a given voltage.',
    keys: 'parallel plate capacitor coaxial spherical two wire line permittivity dielectric',
    inputs: [
      { k: 'g', label: 'Geometry', options: [['plate', 'Parallel plates'], ['coax', 'Coaxial cylinders'], ['sph', 'Concentric spheres'], ['iso', 'Isolated sphere'], ['wire', 'Two parallel wires']] },
      { k: 'A', label: 'Plate area', q: 'area', d: 0.01, show: function (v) { return v.g === 'plate'; } },
      { k: 'd', label: 'Plate spacing', q: 'len', d: 0.001, show: function (v) { return v.g === 'plate'; } },
      { k: 'a', label: 'Inner radius, sphere radius, or wire radius a', q: 'len', d: 0.001, show: function (v) { return v.g !== 'plate'; } },
      { k: 'b', label: 'Outer radius b', q: 'len', d: 0.004, show: function (v) { return v.g === 'coax' || v.g === 'sph'; } },
      { k: 'D', label: 'Center-to-center spacing D', q: 'len', d: 0.01, show: function (v) { return v.g === 'wire'; } },
      { k: 'len', label: 'Length', q: 'len', d: 1, show: function (v) { return v.g === 'coax' || v.g === 'wire'; } },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 1, unit: '' },
      { k: 'V', label: 'Voltage', q: 'V', d: 100 }
    ],
    compute: function (v) {
      if (!pos(v.er)) return { warn: 'ε<sub>r</sub> must be greater than zero.' };
      const e = E0 * v.er, out = [];
      let Cap;
      if (v.g === 'plate') {
        if (!pos(v.A, v.d)) return { warn: 'Area and spacing must be greater than zero.' };
        Cap = e * v.A / v.d;
        out.push(row('Electric field V/d', v.V / v.d, 'V/m'));
      } else if (v.g === 'coax') {
        if (!pos(v.a, v.len) || !(v.b > v.a)) return { warn: 'Need 0 < a < b and a positive length.' };
        const cl = 2 * Math.PI * e / Math.log(v.b / v.a);
        Cap = cl * v.len;
        out.push(row('Capacitance per metre', cl * 1e12, 'pF/m'), row('Peak field at the inner conductor', v.V / (v.a * Math.log(v.b / v.a)), 'V/m'));
      } else if (v.g === 'sph') {
        if (!pos(v.a) || !(v.b > v.a)) return { warn: 'Need 0 < a < b.' };
        Cap = 4 * Math.PI * e * v.a * v.b / (v.b - v.a);
      } else if (v.g === 'iso') {
        if (!pos(v.a)) return { warn: 'The radius must be greater than zero.' };
        Cap = 4 * Math.PI * e * v.a;
      } else {
        if (!pos(v.a, v.len) || !(v.D > 2 * v.a)) return { warn: 'The spacing D must be more than twice the wire radius.' };
        const cl = Math.PI * e / Math.acosh(v.D / (2 * v.a));
        Cap = cl * v.len;
        out.push(row('Capacitance per metre', cl * 1e12, 'pF/m'));
      }
      out.unshift(rowq('Capacitance', Cap, 'C', 1));
      out.push(rowq('Charge at this voltage', Cap * v.V, 'Qc'), rowq('Stored energy', 0.5 * Cap * v.V * v.V, 'E'));
      return { out: out };
    },
    formula:
      '<div class="eq">Parallel plates: C = εA/d</div>' +
      '<div class="eq">Coaxial: C = 2πε·l / ln(b/a)</div>' +
      '<div class="eq">Concentric spheres: C = 4πε·ab / (b − a). Isolated sphere: C = 4πε·a</div>' +
      '<div class="eq">Two wires: C = πε·l / cosh⁻¹(D / 2a)</div>' +
      '<p>ε = ε<sub>r</sub>ε₀. Fringing at the edges of the plates and the ends of the cables is neglected, so the plate formula needs a spacing much smaller than the plate size.</p>'
  });

  add({
    id: 'em-energy-density', cat: EM,
    title: 'Energy density of electric and magnetic fields',
    desc: 'Energy stored per unit volume in an electric field and a magnetic field, and the total in a given volume.',
    keys: 'field energy density joules per cubic metre',
    inputs: [
      { k: 'E', label: 'Electric field E', d: 1000, unit: 'V/m' },
      { k: 'B', label: 'Magnetic flux density B', q: 'B', d: 1 },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 1, unit: '' },
      { k: 'mr', label: 'Relative permeability μ<sub>r</sub>', d: 1, unit: '' },
      { k: 'vol', label: 'Volume', d: 0.001, unit: 'm³' }
    ],
    compute: function (v) {
      if (!pos(v.er, v.mr) || v.vol < 0) return { warn: 'ε<sub>r</sub> and μ<sub>r</sub> must be greater than zero.' };
      const we = 0.5 * E0 * v.er * v.E * v.E, wm = v.B * v.B / (2 * MU0 * v.mr);
      return { out: [row('Electric energy density', we, 'J/m³', 1), row('Magnetic energy density', wm, 'J/m³', 1),
        rowq('Electric energy in the volume', we * v.vol, 'E'), rowq('Magnetic energy in the volume', wm * v.vol, 'E'),
        row('Magnetic field intensity H = B/μ', v.B / (MU0 * v.mr), 'A/m')] };
    },
    formula: '<div class="eq">w<sub>e</sub> = ½εE², w<sub>m</sub> = B² / (2μ) = ½μH²</div><p>Linear materials with uniform fields over the volume.</p>'
  });

  add({
    id: 'em-bfield', cat: EM,
    title: 'Magnetic field of wires, loops, solenoids, and toroids',
    desc: 'Flux density B and field intensity H for a long straight wire, a circular loop on its axis, a solenoid, and a toroid.',
    keys: 'biot savart ampere law magnetic flux density solenoid toroid coil loop wire',
    inputs: [
      { k: 'g', label: 'Source', options: [['wire', 'Long straight wire'], ['loop', 'Circular loop, on the axis'], ['sol', 'Solenoid'], ['tor', 'Toroid']] },
      { k: 'I', label: 'Current', q: 'I', d: 10 },
      { k: 'N', label: 'Number of turns', d: 100, unit: '', show: function (v) { return v.g !== 'wire'; } },
      { k: 'r', label: 'Distance from the wire, or mean radius of the toroid', q: 'len', d: 0.01, show: function (v) { return v.g === 'wire' || v.g === 'tor'; } },
      { k: 'a', label: 'Loop or solenoid radius', q: 'len', d: 0.02, show: function (v) { return v.g === 'loop' || v.g === 'sol'; } },
      { k: 'z', label: 'Distance along the axis from the loop center', q: 'len', d: 0, show: function (v) { return v.g === 'loop'; } },
      { k: 'len', label: 'Solenoid length', q: 'len', d: 0.2, show: function (v) { return v.g === 'sol'; } },
      { k: 'mr', label: 'Relative permeability of the core μ<sub>r</sub>', d: 1, unit: '', show: function (v) { return v.g === 'sol' || v.g === 'tor'; } }
    ],
    compute: function (v) {
      let B, mu = MU0;
      const out = [];
      if (v.g === 'wire') {
        if (!pos(v.r)) return { warn: 'Distance must be greater than zero.' };
        B = MU0 * v.I / (2 * Math.PI * v.r);
      } else if (v.g === 'loop') {
        if (!pos(v.a, v.N)) return { warn: 'Radius and turns must be greater than zero.' };
        B = MU0 * v.N * v.I * v.a * v.a / (2 * Math.pow(v.a * v.a + v.z * v.z, 1.5));
        out.push(rowq('Field at the center of the loop', MU0 * v.N * v.I / (2 * v.a), 'B'));
      } else if (v.g === 'sol') {
        if (!pos(v.a, v.N, v.len, v.mr)) return { warn: 'Radius, turns, length, and μ<sub>r</sub> must be greater than zero.' };
        mu = MU0 * v.mr; B = mu * v.N * v.I / v.len;
        out.push(rowq('Field at the center, finite length (air core)', MU0 * v.N * v.I / Math.sqrt(v.len * v.len + 4 * v.a * v.a), 'B'),
          rowq('Field at the end of a long air-core solenoid', MU0 * v.N * v.I / (2 * v.len), 'B'));
      } else {
        if (!pos(v.r, v.N, v.mr)) return { warn: 'Radius, turns, and μ<sub>r</sub> must be greater than zero.' };
        mu = MU0 * v.mr; B = mu * v.N * v.I / (2 * Math.PI * v.r);
      }
      out.unshift(rowq(v.g === 'sol' ? 'Flux density B inside (long-solenoid formula)' : 'Flux density B', B, 'B', 1), row('Field intensity H = B/μ', B / mu, 'A/m'));
      return { out: out };
    },
    formula:
      '<div class="eq">Long wire: B = μ₀I / (2πr)</div>' +
      '<div class="eq">Loop on its axis: B = μ₀NI·a² / [2(a² + z²)<sup>3/2</sup>]</div>' +
      '<div class="eq">Long solenoid: B = μNI / l. Finite air-core solenoid at its center: B = μ₀NI / √(l² + 4a²)</div>' +
      '<div class="eq">Toroid: B = μNI / (2πr)</div>' +
      '<p>μ = μ<sub>r</sub>μ₀. The core is assumed linear (no saturation). The toroid value is at the mean radius.</p>'
  });

  add({
    id: 'em-wire-force', cat: EM,
    title: 'Force between parallel wires',
    desc: 'Force per unit length and total force between two long parallel current-carrying conductors.',
    keys: 'ampere force law parallel conductors busbar short circuit force',
    inputs: [
      { k: 'I1', label: 'Current in wire 1', q: 'I', d: 100 },
      { k: 'I2', label: 'Current in wire 2', q: 'I', d: 100 },
      { k: 'd', label: 'Spacing between centers', q: 'len', d: 0.1 },
      { k: 'len', label: 'Length', q: 'len', d: 1 },
      { k: 'dir', label: 'Current directions', options: [['same', 'Same direction'], ['opp', 'Opposite directions']] }
    ],
    compute: function (v) {
      if (!pos(v.d, v.len)) return { warn: 'Spacing and length must be greater than zero.' };
      const f = MU0 * Math.abs(v.I1 * v.I2) / (2 * Math.PI * v.d);
      return { out: [row('Force per metre', f, 'N/m', 1), rowq('Total force', f * v.len, 'N', 1),
        { l: 'Direction', t: v.dir === 'same' ? 'The wires attract' : 'The wires repel' }, rowq('Field of wire 1 at wire 2', MU0 * Math.abs(v.I1) / (2 * Math.PI * v.d), 'B')] };
    },
    formula: '<div class="eq">F/l = μ₀·I₁·I₂ / (2πd)</div><p>Long, thin, parallel wires in air, with a spacing much larger than the wire radius. Currents in the same direction attract.</p>'
  });

  add({
    id: 'em-lorentz', cat: EM,
    title: 'Lorentz force and cyclotron motion',
    desc: 'Magnetic and electric force on a moving charge, and the radius, frequency, and period of its circular path in a magnetic field.',
    keys: 'lorentz force charged particle cyclotron radius gyroradius frequency electron proton',
    inputs: [
      { k: 'p', label: 'Particle', options: [['e', 'Electron'], ['p', 'Proton'], ['a', 'Alpha particle'], ['c', 'Custom']] },
      { k: 'q', label: 'Charge', q: 'Qc', d: 1.602176634e-19, show: function (v) { return v.p === 'c'; } },
      { k: 'm', label: 'Mass', d: 9.1093837e-31, unit: 'kg', show: function (v) { return v.p === 'c'; } },
      { k: 'vel', label: 'Speed', d: 1e6, unit: 'm/s' },
      { k: 'B', label: 'Magnetic flux density B', q: 'B', d: 0.001 },
      { k: 'ang', label: 'Angle between velocity and B', d: 90, unit: '°' },
      { k: 'E', label: 'Electric field E', d: 0, unit: 'V/m' }
    ],
    compute: function (v) {
      const P = { e: [QE, 9.1093837e-31], p: [QE, 1.67262192e-27], a: [2 * QE, 6.6446573e-27], c: [Math.abs(v.q), v.m] }[v.p];
      const q = P[0], m = P[1];
      if (!pos(q, m) || v.vel < 0) return { warn: 'Charge and mass must be greater than zero.' };
      if (v.vel >= C0) return { warn: 'The speed must be below the speed of light.' };
      const s = Math.sin(v.ang / DEG), vp = v.vel * Math.abs(s);
      const out = [rowq('Magnetic force q·v·B·sin θ', q * v.vel * Math.abs(v.B) * Math.abs(s), 'N', 1), rowq('Electric force q·E', q * Math.abs(v.E), 'N')];
      if (v.B !== 0) out.push(rowq('Radius of the circular path', vp > 0 ? m * vp / (q * Math.abs(v.B)) : 0, 'len', 1), rowq('Cyclotron frequency', q * Math.abs(v.B) / (2 * Math.PI * m), 'f', 1),
        rowq('Period of one orbit', 2 * Math.PI * m / (q * Math.abs(v.B)), 't'));
      out.push(rowq('Kinetic energy ½mv²', 0.5 * m * v.vel * v.vel, 'E'), row('Kinetic energy', 0.5 * m * v.vel * v.vel / QE, 'eV'));
      if (v.B !== 0 && v.E !== 0) out.push(row('Speed that passes straight through crossed fields (E/B)', Math.abs(v.E / v.B), 'm/s'));
      const res = { out: out };
      if (v.vel > 0.1 * C0) res.warn = 'The speed is above 10% of the speed of light. These non-relativistic formulas lose accuracy there.';
      return res;
    },
    formula:
      '<div class="eq">F = q(E + v × B), |F<sub>m</sub>| = q·v·B·sin θ</div>' +
      '<div class="eq">r = m·v<sub>⊥</sub> / (|q|B), f = |q|B / (2πm), T = 1/f</div>' +
      '<p>Non-relativistic. Electron mass 9.109×10⁻³¹ kg, proton mass 1.673×10⁻²⁷ kg, alpha mass 6.645×10⁻²⁷ kg, elementary charge 1.602×10⁻¹⁹ C. The magnetic force does no work, so the speed stays constant.</p>'
  });

  add({
    id: 'em-faraday', cat: EM,
    title: "Faraday's law and induced EMF",
    desc: 'EMF from a changing flux, from a coil rotating in a magnetic field, or from a conductor moving through a field.',
    keys: 'induction induced voltage flux linkage generator motional emf lenz',
    inputs: [
      { k: 'g', label: 'Case', options: [['flux', 'Changing flux through a coil'], ['rot', 'Coil rotating in a uniform field'], ['mot', 'Straight conductor moving through a field']] },
      { k: 'N', label: 'Number of turns', d: 100, unit: '', show: function (v) { return v.g !== 'mot'; } },
      { k: 'dphi', label: 'Change in flux ΔΦ', q: 'Wb', d: 0.01, show: function (v) { return v.g === 'flux'; } },
      { k: 'dt', label: 'Time taken Δt', q: 't', d: 0.1, show: function (v) { return v.g === 'flux'; } },
      { k: 'A', label: 'Coil area', q: 'area', d: 0.01, show: function (v) { return v.g === 'rot'; } },
      { k: 'B', label: 'Flux density B', q: 'B', d: 0.5, show: function (v) { return v.g !== 'flux'; } },
      { k: 'f', label: 'Rotation frequency', q: 'f', d: 60, show: function (v) { return v.g === 'rot'; } },
      { k: 'l', label: 'Conductor length', q: 'len', d: 0.5, show: function (v) { return v.g === 'mot'; } },
      { k: 'vel', label: 'Speed, at right angles to B and to the conductor', d: 10, unit: 'm/s', show: function (v) { return v.g === 'mot'; } },
      { k: 'R', label: 'Circuit resistance (0 to skip)', q: 'R', d: 0 }
    ],
    compute: function (v) {
      const out = [];
      let emf;
      if (v.g === 'flux') {
        if (!pos(v.dt, v.N)) return { warn: 'Time and turns must be greater than zero.' };
        emf = v.N * Math.abs(v.dphi) / v.dt;
        out.push(rowq('Average EMF magnitude', emf, 'V', 1), rowq('Change in flux linkage N·ΔΦ', v.N * Math.abs(v.dphi), 'Wb'));
      } else if (v.g === 'rot') {
        if (!pos(v.N, v.A, v.f)) return { warn: 'Turns, area, and frequency must be greater than zero.' };
        const w = 2 * Math.PI * v.f, pk = v.N * Math.abs(v.B) * v.A * w;
        emf = pk / Math.SQRT2;
        out.push(rowq('Peak EMF', pk, 'V', 1), rowq('RMS EMF', emf, 'V', 1), row('Rotation speed', v.f * 60, 'rpm'), rowq('Peak flux per turn B·A', Math.abs(v.B) * v.A, 'Wb'));
      } else {
        if (!pos(v.l)) return { warn: 'The conductor length must be greater than zero.' };
        emf = Math.abs(v.B * v.l * v.vel);
        out.push(rowq('EMF', emf, 'V', 1));
      }
      if (v.R > 0) {
        const I = emf / v.R;
        out.push(rowq(v.g === 'rot' ? 'RMS current' : 'Current', I, 'I'), rowq(v.g === 'rot' ? 'Average power' : 'Power', emf * I, 'P'));
        if (v.g === 'mot') out.push(rowq('Retarding force on the conductor B·I·l', Math.abs(v.B) * I * v.l, 'N'));
      }
      return { out: out };
    },
    formula:
      '<div class="eq">EMF = −N·dΦ/dt</div>' +
      '<div class="eq">Rotating coil: e(t) = N·B·A·ω·sin(ωt), peak = N·B·A·ω, ω = 2πf</div>' +
      '<div class="eq">Moving conductor: EMF = B·l·v</div>' +
      '<p>The minus sign is Lenz\'s law: the induced current opposes the change in flux. The tool reports magnitudes.</p>'
  });

  add({
    id: 'em-inductance', cat: EM,
    title: 'Inductance from geometry',
    desc: 'Inductance of a solenoid, a toroid, a coaxial line, and a two-wire line from their dimensions.',
    keys: 'inductor coil solenoid toroid coaxial two wire line permeability turns',
    inputs: [
      { k: 'g', label: 'Geometry', options: [['sol', 'Long solenoid'], ['tor', 'Toroid, rectangular cross-section'], ['coax', 'Coaxial line'], ['wire', 'Two-wire line']] },
      { k: 'N', label: 'Number of turns', d: 100, unit: '', show: function (v) { return v.g === 'sol' || v.g === 'tor'; } },
      { k: 'A', label: 'Cross-section area', q: 'area', d: 1e-4, show: function (v) { return v.g === 'sol'; } },
      { k: 'a', label: 'Inner radius a (or wire radius)', q: 'len', d: 0.01, show: function (v) { return v.g !== 'sol'; } },
      { k: 'b', label: 'Outer radius b', q: 'len', d: 0.02, show: function (v) { return v.g === 'tor' || v.g === 'coax'; } },
      { k: 'h', label: 'Core height', q: 'len', d: 0.01, show: function (v) { return v.g === 'tor'; } },
      { k: 'D', label: 'Center-to-center spacing D', q: 'len', d: 0.1, show: function (v) { return v.g === 'wire'; } },
      { k: 'len', label: 'Length', q: 'len', d: 0.1, show: function (v) { return v.g !== 'tor'; } },
      { k: 'mr', label: 'Relative permeability μ<sub>r</sub>', d: 1, unit: '', show: function (v) { return v.g === 'sol' || v.g === 'tor'; } }
    ],
    compute: function (v) {
      let L;
      const out = [];
      if (v.g === 'sol') {
        if (!pos(v.N, v.A, v.len, v.mr)) return { warn: 'Turns, area, length, and μ<sub>r</sub> must be greater than zero.' };
        L = MU0 * v.mr * v.N * v.N * v.A / v.len;
      } else if (v.g === 'tor') {
        if (!pos(v.N, v.a, v.h, v.mr) || !(v.b > v.a)) return { warn: 'Need 0 < a < b, and positive turns, height, and μ<sub>r</sub>.' };
        L = MU0 * v.mr * v.N * v.N * v.h * Math.log(v.b / v.a) / (2 * Math.PI);
        out.push(row('Inductance factor A<sub>L</sub> (L / N²)', L / (v.N * v.N) * 1e9, 'nH/turn²'));
      } else if (v.g === 'coax') {
        if (!pos(v.a, v.len) || !(v.b > v.a)) return { warn: 'Need 0 < a < b and a positive length.' };
        const ll = MU0 / (2 * Math.PI) * Math.log(v.b / v.a);
        L = ll * v.len;
        out.push(row('Inductance per metre', ll * 1e9, 'nH/m'));
      } else {
        if (!pos(v.a, v.len) || !(v.D > 2 * v.a)) return { warn: 'The spacing D must be more than twice the wire radius.' };
        const ll = MU0 / Math.PI * Math.acosh(v.D / (2 * v.a));
        L = ll * v.len;
        out.push(row('Inductance per metre', ll * 1e9, 'nH/m'));
      }
      out.unshift(rowq('Inductance', L, 'L', 1));
      return { out: out };
    },
    formula:
      '<div class="eq">Long solenoid: L = μN²A / l</div>' +
      '<div class="eq">Toroid, rectangular section: L = μN²h·ln(b/a) / (2π)</div>' +
      '<div class="eq">Coaxial line: L = (μ₀l / 2π)·ln(b/a)</div>' +
      '<div class="eq">Two-wire line: L = (μ₀l / π)·cosh⁻¹(D / 2a)</div>' +
      '<p>μ = μ<sub>r</sub>μ₀. The solenoid formula ignores end effects, so it reads high for short coils. The coaxial and two-wire values are the external (high-frequency) inductance and leave out the flux inside the conductors.</p>'
  });

  add({
    id: 'em-magnetic-circuit', cat: EM,
    title: 'Magnetic circuit with an air gap',
    desc: 'Reluctance, flux, flux density, and inductance of a wound core with an optional air gap.',
    keys: 'reluctance mmf core air gap flux inductor design ampere turns',
    inputs: [
      { k: 'N', label: 'Number of turns', d: 100, unit: '' },
      { k: 'I', label: 'Current', q: 'I', d: 1 },
      { k: 'lc', label: 'Mean core path length', q: 'len', d: 0.2 },
      { k: 'A', label: 'Core cross-section area', q: 'area', d: 1e-4 },
      { k: 'mr', label: 'Relative permeability of the core μ<sub>r</sub>', d: 1000, unit: '' },
      { k: 'lg', label: 'Air gap length (0 for none)', q: 'len', d: 0.001 }
    ],
    compute: function (v) {
      if (!pos(v.N, v.lc, v.A, v.mr) || v.lg < 0) return { warn: 'Turns, path length, area, and μ<sub>r</sub> must be greater than zero.' };
      const Rc = v.lc / (MU0 * v.mr * v.A), Rg = v.lg / (MU0 * v.A), Rt = Rc + Rg, phi = v.N * v.I / Rt, B = phi / v.A, L = v.N * v.N / Rt;
      return { out: [
        row('Magnetomotive force N·I', v.N * v.I, 'A·turns'), row('Core reluctance', Rc, 'A·turns/Wb'), row('Gap reluctance', Rg, 'A·turns/Wb'),
        rowq('Flux', phi, 'Wb', 1), rowq('Flux density B', B, 'B', 1), row('H in the core', B / (MU0 * v.mr), 'A/m'), row('H in the gap', v.lg > 0 ? B / MU0 : 0, 'A/m'),
        rowq('Inductance N² / reluctance', L, 'L', 1), rowq('Stored energy ½LI²', 0.5 * L * v.I * v.I, 'E'),
        row('Share of the energy stored in the gap', 100 * Rg / Rt, '%')
      ], note: 'Compare B with the saturation flux density of the core material. Past saturation the permeability drops and these results no longer hold.' };
    },
    formula:
      '<div class="eq">ℛ = l / (μA), Φ = N·I / (ℛ<sub>core</sub> + ℛ<sub>gap</sub>), B = Φ/A, L = N² / ℛ<sub>total</sub></div>' +
      '<p>Linear core, uniform flux over the cross-section, and no leakage flux. Fringing at the gap is neglected, so the gap area is taken equal to the core area. That is reasonable when the gap is short compared with the core width.</p>'
  });

  add({
    id: 'em-skin', cat: EM,
    title: 'Skin depth and AC resistance',
    desc: 'Skin depth in a conductor at a given frequency, and the DC and approximate AC resistance of a round wire.',
    keys: 'skin effect skin depth ac resistance high frequency copper wire',
    inputs: [
      { k: 'f', label: 'Frequency', q: 'f', d: 1e6 },
      { k: 'rho', label: 'Resistivity', q: 'rho', d: 1.68e-8 },
      { k: 'mr', label: 'Relative permeability μ<sub>r</sub>', d: 1, unit: '' },
      { k: 'dia', label: 'Wire diameter', q: 'len', d: 0.001 },
      { k: 'len', label: 'Wire length', q: 'len', d: 1 }
    ],
    compute: function (v) {
      if (!pos(v.f, v.rho, v.mr, v.dia, v.len)) return { warn: 'All inputs must be greater than zero.' };
      const d = Math.sqrt(v.rho / (Math.PI * v.f * MU0 * v.mr)), r = v.dia / 2;
      const Rdc = v.rho * v.len / (Math.PI * r * r);
      const Rac = d < r ? v.rho * v.len / (Math.PI * d * (2 * r - d)) : Rdc;
      return { out: [rowq('Skin depth δ', d, 'len', 1), row('Wire radius over skin depth', r / d, ''), rowq('DC resistance', Rdc, 'R'),
        rowq('AC resistance (approximate)', Rac, 'R', 1), row('AC to DC resistance ratio', Rac / Rdc, ''),
        row('Surface resistance ρ/δ', v.rho / d, 'Ω per square')],
      note: d < r ? 'The AC value assumes the current flows in a ring one skin depth thick. It is accurate when the radius is several skin depths and rough when the two are close.' : 'The skin depth is larger than the wire radius, so the current fills the wire and the AC resistance equals the DC resistance.' };
    },
    formula:
      '<div class="eq">δ = √(ρ / (π·f·μ)) = √(2 / (ωμσ))</div>' +
      '<div class="eq">R<sub>dc</sub> = ρl / (πr²), R<sub>ac</sub> ≈ ρl / [π·δ·(2r − δ)] for δ &lt; r</div>' +
      '<p>The default resistivity is copper at 20°C (1.68×10⁻⁸ Ω·m). The exact AC resistance of a round wire uses Bessel functions. The ring approximation used here is the common engineering estimate.</p>'
  });

  add({
    id: 'em-plane-wave', cat: EM,
    title: 'Plane wave in a material',
    desc: 'Wavelength, phase velocity, intrinsic impedance, attenuation and phase constants, and skin depth for a uniform plane wave in a lossless or lossy medium.',
    keys: 'propagation constant attenuation constant phase constant intrinsic impedance wavelength lossy dielectric good conductor',
    inputs: [
      { k: 'f', label: 'Frequency', q: 'f', d: 3e8 },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 4, unit: '' },
      { k: 'mr', label: 'Relative permeability μ<sub>r</sub>', d: 1, unit: '' },
      { k: 'sig', label: 'Conductivity σ', d: 0, unit: 'S/m' }
    ],
    compute: function (v) {
      if (!pos(v.f, v.er, v.mr) || v.sig < 0) return { warn: 'Frequency, ε<sub>r</sub>, and μ<sub>r</sub> must be greater than zero, and σ cannot be negative.' };
      const w = 2 * Math.PI * v.f, e = E0 * v.er, mu = MU0 * v.mr, tan = v.sig / (w * e), rt = Math.sqrt(1 + tan * tan);
      const k0 = w * Math.sqrt(mu * e / 2);
      // For very small loss tangents, use the series form to avoid cancellation in rt − 1.
      const al = tan < 1e-4 ? v.sig / 2 * Math.sqrt(mu / e) : k0 * Math.sqrt(rt - 1), be = k0 * Math.sqrt(rt + 1);
      const eta = EE.cdiv(cx(0, w * mu), cx(v.sig, w * e));
      const etaR = { re: 0, im: 0 }, mg = Math.sqrt(EE.cabs(eta)), ag = EE.carg(eta) / 2;
      etaR.re = mg * Math.cos(ag / DEG); etaR.im = mg * Math.sin(ag / DEG);
      const type = v.sig === 0 ? 'Lossless' : (tan < 0.01 ? 'Low-loss dielectric' : (tan > 100 ? 'Good conductor' : 'General lossy medium'));
      return { out: [
        { l: 'Medium type', t: type, hi: 1 }, row('Loss tangent σ/(ωε)', tan, ''),
        row('Attenuation constant α', al, 'Np/m', 1), row('Attenuation', 8.685889638 * al, 'dB/m'), row('Phase constant β', be, 'rad/m', 1),
        rowq('Wavelength', 2 * Math.PI / be, 'len', 1), row('Phase velocity', w / be, 'm/s'), row('Phase velocity as a share of c', 100 * w / be / C0, '%'),
        rowq('Intrinsic impedance magnitude |η|', mg, 'R', 1), row('Intrinsic impedance angle', ag, '°'), { l: 'Intrinsic impedance η', t: EE.cfmt(etaR, 'Ω') },
        al > 0 ? rowq('Skin depth 1/α', 1 / al, 'len') : { l: 'Skin depth 1/α', t: '∞ (no attenuation)' }
      ] };
    },
    formula:
      '<div class="eq">γ = α + jβ = √[jωμ(σ + jωε)], η = √[jωμ / (σ + jωε)]</div>' +
      '<div class="eq">α = ω√(με/2)·√[√(1 + tan²δ) − 1], β = ω√(με/2)·√[√(1 + tan²δ) + 1], tan δ = σ/(ωε)</div>' +
      '<div class="eq">λ = 2π/β, v<sub>p</sub> = ω/β, skin depth = 1/α</div>' +
      '<p>Lossless: α = 0, β = ω√(με), η = √(μ/ε) (377 Ω in free space). Good conductor (tan δ ≫ 1): α ≈ β ≈ √(πfμσ) and η has a 45° angle. The labels use tan δ below 0.01 for low loss and above 100 for a good conductor.</p>'
  });

  add({
    id: 'em-poynting', cat: EM,
    title: 'Power density and field strength',
    desc: 'Power density, electric field, and magnetic field at a distance from a transmitter, or power density from a known field strength.',
    keys: 'poynting vector power density field strength EIRP far field antenna V/m W/m2',
    inputs: [
      { k: 'mode', label: 'Start from', options: [['P', 'Transmit power and distance'], ['E', 'RMS electric field strength']] },
      { k: 'P', label: 'Transmit power', q: 'P', d: 100, show: function (v) { return v.mode === 'P'; } },
      { k: 'G', label: 'Antenna gain', d: 0, unit: 'dBi', show: function (v) { return v.mode === 'P'; } },
      { k: 'r', label: 'Distance', q: 'len', d: 10, show: function (v) { return v.mode === 'P'; } },
      { k: 'E', label: 'RMS electric field', d: 10, unit: 'V/m', show: function (v) { return v.mode === 'E'; } }
    ],
    compute: function (v) {
      let S, out = [];
      if (v.mode === 'P') {
        if (!pos(v.P, v.r)) return { warn: 'Power and distance must be greater than zero.' };
        const eirp = v.P * Math.pow(10, v.G / 10);
        S = eirp / (4 * Math.PI * v.r * v.r);
        out.push(rowq('EIRP', eirp, 'P'));
      } else { S = v.E * v.E / ETA0; }
      const E = Math.sqrt(S * ETA0);
      out.push(row('Power density S', S, 'W/m²', 1), row('Power density', S * 0.1, 'mW/cm²'), row('RMS electric field', E, 'V/m', 1), row('Peak electric field', E * Math.SQRT2, 'V/m'),
        row('RMS magnetic field H', E / ETA0, 'A/m'), rowq('RMS flux density B', MU0 * E / ETA0, 'B'));
      return { out: out };
    },
    formula:
      '<div class="eq">S = P·G / (4πr²) = E<sub>rms</sub>² / η₀ = E<sub>rms</sub>·H<sub>rms</sub></div>' +
      '<div class="eq">E<sub>rms</sub> = √(30·P·G) / r, η₀ = 377 Ω</div>' +
      '<p>Free space, in the far field of the antenna (roughly beyond 2D²/λ for an antenna of size D). G is the linear gain, 10^(dBi/10). The time-average Poynting vector is S = ½·Re(E × H*) with peak phasors.</p>'
  });

  add({
    id: 'em-reflection', cat: EM,
    title: 'Reflection and transmission at normal incidence',
    desc: 'Reflection and transmission coefficients, reflected and transmitted power, and standing-wave ratio for a plane wave hitting a boundary between two lossless media head on.',
    keys: 'reflection coefficient transmission coefficient interface boundary standing wave ratio return loss intrinsic impedance',
    inputs: [
      { k: 'e1', label: 'Medium 1 relative permittivity', d: 1, unit: '' },
      { k: 'm1', label: 'Medium 1 relative permeability', d: 1, unit: '' },
      { k: 'e2', label: 'Medium 2 relative permittivity', d: 4, unit: '' },
      { k: 'm2', label: 'Medium 2 relative permeability', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!pos(v.e1, v.m1, v.e2, v.m2)) return { warn: 'All four values must be greater than zero.' };
      const n1 = ETA0 * Math.sqrt(v.m1 / v.e1), n2 = ETA0 * Math.sqrt(v.m2 / v.e2), G = (n2 - n1) / (n2 + n1), T = 2 * n2 / (n2 + n1), a = Math.abs(G);
      return { out: [
        rowq('Intrinsic impedance of medium 1', n1, 'R'), rowq('Intrinsic impedance of medium 2', n2, 'R'),
        row('Reflection coefficient Γ', G, '', 1), row('Transmission coefficient τ', T, '', 1),
        row('Reflected power', 100 * G * G, '%', 1), row('Transmitted power', 100 * (1 - G * G), '%', 1),
        row('Standing-wave ratio in medium 1', (1 + a) / (1 - a), ''), row('Return loss', a > 0 ? -20 * Math.log10(a) : Infinity, 'dB')
      ] };
    },
    formula:
      '<div class="eq">η = η₀√(μ<sub>r</sub>/ε<sub>r</sub>), Γ = (η₂ − η₁) / (η₂ + η₁), τ = 2η₂ / (η₂ + η₁) = 1 + Γ</div>' +
      '<div class="eq">Reflected power = |Γ|², transmitted power = 1 − |Γ|², SWR = (1 + |Γ|) / (1 − |Γ|)</div>' +
      '<p>Both media lossless, wave arriving from medium 1 at right angles to the boundary. Γ and τ are ratios of electric field. A negative Γ means the reflected electric field is inverted.</p>'
  });

  add({
    id: 'em-snell', cat: EM,
    title: "Snell's law, critical angle, and Brewster angle",
    desc: 'Refraction angle, critical angle for total internal reflection, Brewster angle, and the reflected power for both polarizations.',
    keys: 'refraction refractive index total internal reflection fresnel polarization oblique incidence optics',
    inputs: [
      { k: 'n1', label: 'Refractive index n₁ (incident side)', d: 1, unit: '' },
      { k: 'n2', label: 'Refractive index n₂', d: 1.5, unit: '' },
      { k: 'th', label: 'Angle of incidence, from the normal', d: 30, unit: '°' }
    ],
    compute: function (v) {
      if (!pos(v.n1, v.n2)) return { warn: 'Both refractive indices must be greater than zero.' };
      if (!(v.th >= 0 && v.th < 90)) return { warn: 'The angle of incidence must be at least 0° and below 90°.' };
      const ti = v.th / DEG, s = v.n1 * Math.sin(ti) / v.n2, out = [];
      if (s > 1) out.push({ l: 'Refraction angle', t: 'None: total internal reflection', hi: 1 }, row('Reflected power, both polarizations', 100, '%'));
      else {
        const tt = Math.asin(s), ci = Math.cos(ti), ct = Math.cos(tt);
        const rs = (v.n1 * ci - v.n2 * ct) / (v.n1 * ci + v.n2 * ct), rp = (v.n2 * ci - v.n1 * ct) / (v.n2 * ci + v.n1 * ct);
        out.push(row('Refraction angle', tt * DEG, '°', 1), row('Reflected power, perpendicular (s) polarization', 100 * rs * rs, '%'), row('Reflected power, parallel (p) polarization', 100 * rp * rp, '%'));
      }
      out.push(v.n1 > v.n2 ? row('Critical angle', Math.asin(v.n2 / v.n1) * DEG, '°', 1) : { l: 'Critical angle', t: 'None (needs n₁ > n₂)' });
      out.push(row('Brewster angle', Math.atan(v.n2 / v.n1) * DEG, '°', 1), row('Speed of light in medium 2', C0 / v.n2, 'm/s'));
      return { out: out };
    },
    formula:
      '<div class="eq">n₁·sin θ<sub>i</sub> = n₂·sin θ<sub>t</sub>, θ<sub>c</sub> = sin⁻¹(n₂/n₁), θ<sub>B</sub> = tan⁻¹(n₂/n₁)</div>' +
      '<div class="eq">r<sub>s</sub> = (n₁cos θ<sub>i</sub> − n₂cos θ<sub>t</sub>) / (n₁cos θ<sub>i</sub> + n₂cos θ<sub>t</sub>)</div>' +
      '<div class="eq">r<sub>p</sub> = (n₂cos θ<sub>i</sub> − n₁cos θ<sub>t</sub>) / (n₂cos θ<sub>i</sub> + n₁cos θ<sub>t</sub>)</div>' +
      '<p>Lossless, non-magnetic media, so n = √ε<sub>r</sub>. Reflected power is r². At the Brewster angle the parallel-polarized reflection is zero.</p>'
  });

  add({
    id: 'em-loss-tangent', cat: EM,
    title: 'Conduction and displacement current (loss tangent)',
    desc: 'Compares conduction current with displacement current in a material and finds the frequency where they are equal.',
    keys: 'loss tangent displacement current conduction current dielectric conductor crossover frequency relaxation time',
    inputs: [
      { k: 'f', label: 'Frequency', q: 'f', d: 1e9 },
      { k: 'sig', label: 'Conductivity σ', d: 4, unit: 'S/m' },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 81, unit: '' },
      { k: 'E', label: 'Electric field amplitude', d: 1, unit: 'V/m' }
    ],
    compute: function (v) {
      if (!pos(v.f, v.er) || v.sig < 0) return { warn: 'Frequency and ε<sub>r</sub> must be greater than zero, and σ cannot be negative.' };
      const e = E0 * v.er, w = 2 * Math.PI * v.f, tan = v.sig / (w * e);
      return { out: [
        row('Loss tangent σ/(ωε)', tan, '', 1), row('Loss angle δ', Math.atan(tan) * DEG, '°'),
        row('Conduction current density σE', v.sig * v.E, 'A/m²'), row('Displacement current density ωεE', w * e * v.E, 'A/m²'),
        { l: 'Behaviour at this frequency', t: tan > 100 ? 'Good conductor' : (tan < 0.01 ? 'Good (low-loss) dielectric' : 'Lossy medium, between the two'), hi: 1 },
        v.sig > 0 ? rowq('Frequency where the two currents are equal', v.sig / (2 * Math.PI * e), 'f', 1) : { l: 'Frequency where the two currents are equal', t: 'None (σ = 0)' },
        v.sig > 0 ? rowq('Charge relaxation time ε/σ', e / v.sig, 't') : { l: 'Charge relaxation time ε/σ', t: '∞' }
      ] };
    },
    formula:
      '<div class="eq">J<sub>c</sub> = σE, J<sub>d</sub> = ∂D/∂t → ωεE, tan δ = J<sub>c</sub>/J<sub>d</sub> = σ/(ωε)</div>' +
      '<div class="eq">Crossover frequency f = σ / (2πε), relaxation time = ε/σ</div>' +
      '<p>Sinusoidal fields. The defaults are typical textbook values for seawater. Real materials also have frequency-dependent ε and σ, which this ignores.</p>'
  });

  add({
    id: 'em-hall', cat: EM,
    title: 'Hall voltage',
    desc: 'Hall voltage and Hall coefficient of a conducting slab, or carrier density from a measured Hall voltage.',
    keys: 'hall effect sensor carrier density hall coefficient semiconductor',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['V', 'Hall voltage'], ['n', 'Carrier density']] },
      { k: 'I', label: 'Current', q: 'I', d: 1 },
      { k: 'B', label: 'Flux density B', q: 'B', d: 1 },
      { k: 't', label: 'Slab thickness, along B', q: 'len', d: 0.001 },
      { k: 'n', label: 'Carrier density', d: 1e25, unit: '1/m³', show: function (v) { return v.mode === 'V'; } },
      { k: 'VH', label: 'Measured Hall voltage', q: 'V', d: 6.2415e-4, show: function (v) { return v.mode === 'n'; } }
    ],
    compute: function (v) {
      if (!pos(v.t)) return { warn: 'Thickness must be greater than zero.' };
      if (v.mode === 'V') {
        if (!pos(v.n)) return { warn: 'Carrier density must be greater than zero.' };
        return { out: [rowq('Hall voltage', v.I * v.B / (v.n * QE * v.t), 'V', 1), row('Hall coefficient 1/(nq)', 1 / (v.n * QE), 'm³/C')] };
      }
      if (v.VH === 0 || v.I === 0 || v.B === 0) return { warn: 'Current, field, and Hall voltage must not be zero.' };
      const n = Math.abs(v.I * v.B / (v.VH * QE * v.t));
      return { out: [row('Carrier density', n, '1/m³', 1), row('Carrier density', n * 1e-6, '1/cm³'), row('Hall coefficient 1/(nq)', 1 / (n * QE), 'm³/C')] };
    },
    formula:
      '<div class="eq">V<sub>H</sub> = I·B / (n·q·t), R<sub>H</sub> = 1 / (n·q)</div>' +
      '<p>One carrier type with charge q = 1.602×10⁻¹⁹ C, and B at right angles to the current. t is the slab dimension along B. The sign of the voltage tells the carrier type (electrons or holes). The tool reports magnitudes.</p>'
  });

  add({
    id: 'em-drift', cat: EM,
    title: 'Current density and drift velocity',
    desc: 'Current density, electron drift velocity, electric field, and mobility in a conductor.',
    keys: 'drift velocity current density mobility conductivity electrons copper',
    inputs: [
      { k: 'I', label: 'Current', q: 'I', d: 10 },
      { k: 'A', label: 'Cross-section area', q: 'area', d: 1e-6 },
      { k: 'n', label: 'Free electron density', d: 8.5e28, unit: '1/m³' },
      { k: 'rho', label: 'Resistivity', q: 'rho', d: 1.68e-8 }
    ],
    compute: function (v) {
      if (!pos(v.A, v.n, v.rho)) return { warn: 'Area, electron density, and resistivity must be greater than zero.' };
      const J = v.I / v.A;
      return { out: [row('Current density J', J, 'A/m²', 1), row('Current density', J * 1e-6, 'A/mm²'), row('Drift velocity', J / (v.n * QE), 'm/s', 1),
        row('Electric field in the conductor ρJ', v.rho * J, 'V/m'), row('Conductivity 1/ρ', 1 / v.rho, 'S/m'),
        row('Electron mobility 1/(ρ·n·q)', 1 / (v.rho * v.n * QE), 'm²/(V·s)'), row('Power dissipated per unit volume ρJ²', v.rho * J * J, 'W/m³')] };
    },
    formula:
      '<div class="eq">J = I/A = n·q·v<sub>d</sub>, E = ρJ, μ = σ / (n·q)</div>' +
      '<p>The defaults are for copper: 8.5×10²⁸ free electrons per cubic metre and 1.68×10⁻⁸ Ω·m. Drift velocity is tiny even at large currents because the electron density is so high.</p>'
  });

  add({
    id: 'em-breakdown', cat: EM,
    title: 'Dielectric breakdown voltage',
    desc: 'Breakdown voltage of a uniform-field gap from the dielectric strength, and the working voltage after a safety factor.',
    keys: 'dielectric strength breakdown voltage insulation air gap arc safety factor',
    inputs: [
      { k: 'Eb', label: 'Dielectric strength', d: 3, unit: 'MV/m (= kV/mm)' },
      { k: 'd', label: 'Gap or insulation thickness', q: 'len', d: 0.001 },
      { k: 'sf', label: 'Safety factor', d: 2, unit: '' },
      { k: 'V', label: 'Applied voltage to check (0 to skip)', q: 'V', d: 0 }
    ],
    compute: function (v) {
      if (!pos(v.Eb, v.d, v.sf)) return { warn: 'Dielectric strength, thickness, and safety factor must be greater than zero.' };
      const Vb = v.Eb * 1e6 * v.d, out = [rowq('Breakdown voltage', Vb, 'V', 1), rowq('Working voltage with the safety factor', Vb / v.sf, 'V', 1)];
      if (v.V > 0) out.push(row('Field at the applied voltage', v.V / v.d / 1e6, 'MV/m'), row('Applied field as a share of the dielectric strength', 100 * v.V / Vb, '%'),
        rowq('Thickness needed for the applied voltage with the safety factor', v.V * v.sf / (v.Eb * 1e6), 'len'));
      return { out: out, note: 'Dielectric strength depends on thickness, temperature, humidity, frequency, and electrode shape. Take the value for your material from its datasheet.' };
    },
    formula:
      '<div class="eq">V<sub>breakdown</sub> = E<sub>strength</sub>·d</div>' +
      '<p>Uniform field between flat parallel electrodes. The default of 3 MV/m is the usual textbook value for dry air at sea level. Sharp edges and points concentrate the field and lower the breakdown voltage well below this estimate. Very small air gaps follow Paschen\'s law instead.</p>'
  });

  add({
    id: 'em-maxwell', cat: EM,
    title: "Maxwell's equations and vector identities",
    desc: "Maxwell's equations in differential, integral, and phasor form, with constitutive relations, boundary conditions, vector identities, and constants.",
    keys: 'maxwell gauss faraday ampere boundary conditions vector calculus identities divergence curl gradient constants reference',
    html: function () {
      return "<h2>Maxwell's equations</h2>" + EE.tbl(['Law', 'Differential form', 'Integral form', 'Phasor form'], [
        ["Gauss's law", '∇·D = ρ<sub>v</sub>', '∮ D·dS = Q<sub>enclosed</sub>', '∇·D = ρ<sub>v</sub>'],
        ["Gauss's law for magnetism", '∇·B = 0', '∮ B·dS = 0', '∇·B = 0'],
        ["Faraday's law", '∇×E = −∂B/∂t', '∮ E·dl = −d/dt ∫ B·dS', '∇×E = −jωB'],
        ['Ampere-Maxwell law', '∇×H = J + ∂D/∂t', '∮ H·dl = I<sub>enclosed</sub> + d/dt ∫ D·dS', '∇×H = J + jωD'],
        ['Continuity of charge', '∇·J = −∂ρ<sub>v</sub>/∂t', '∮ J·dS = −dQ/dt', '∇·J = −jωρ<sub>v</sub>']], 9) +
        '<h2>Constitutive relations (linear, isotropic media)</h2>' +
        '<div class="eq">D = εE, B = μH, J = σE, with ε = ε<sub>r</sub>ε₀ and μ = μ<sub>r</sub>μ₀</div>' +
        '<h2>Boundary conditions</h2>' + EE.tbl(['Field', 'Condition across a boundary (n̂ points from medium 2 into medium 1)'], [
          ['Tangential E', 'E<sub>1t</sub> = E<sub>2t</sub>'],
          ['Normal D', 'D<sub>1n</sub> − D<sub>2n</sub> = ρ<sub>s</sub> (surface charge density)'],
          ['Tangential H', 'n̂ × (H₁ − H₂) = J<sub>s</sub> (surface current density)'],
          ['Normal B', 'B<sub>1n</sub> = B<sub>2n</sub>'],
          ['At a perfect conductor', 'E<sub>t</sub> = 0, B<sub>n</sub> = 0, D<sub>n</sub> = ρ<sub>s</sub>, n̂ × H = J<sub>s</sub>']], 9) +
        '<h2>Potentials, force, and power</h2>' +
        '<div class="eq">E = −∇V − ∂A/∂t, B = ∇×A, ∇²V = −ρ<sub>v</sub>/ε (Poisson)</div>' +
        '<div class="eq">F = q(E + v × B), S = E × H, time-average S = ½·Re(E × H*)</div>' +
        '<div class="eq">Wave equation: ∇²E − με·∂²E/∂t² = 0, with v = 1/√(με)</div>' +
        '<h2>Vector identities</h2>' + EE.tbl(['Identity', ''], [
          ['∇×(∇V) = 0', 'The curl of a gradient is zero'],
          ['∇·(∇×A) = 0', 'The divergence of a curl is zero'],
          ['∇×(∇×A) = ∇(∇·A) − ∇²A', ''],
          ['∇·(VA) = V(∇·A) + A·∇V', ''],
          ['∇×(VA) = V(∇×A) + ∇V × A', ''],
          ['∇·(A×B) = B·(∇×A) − A·(∇×B)', ''],
          ['A·(B×C) = B·(C×A) = C·(A×B)', 'Scalar triple product'],
          ['A×(B×C) = B(A·C) − C(A·B)', 'Vector triple product'],
          ['∫ (∇·A) dv = ∮ A·dS', 'Divergence theorem'],
          ['∫ (∇×A)·dS = ∮ A·dl', "Stokes's theorem"]], 9) +
        '<h2>Constants</h2>' + EE.tbl(['Quantity', 'Value'], [
          ['Permittivity of free space ε₀', '8.854×10⁻¹² F/m'], ['Permeability of free space μ₀', '4π×10⁻⁷ H/m = 1.257×10⁻⁶ H/m'],
          ['Speed of light c = 1/√(μ₀ε₀)', '2.998×10⁸ m/s'], ['Impedance of free space η₀ = √(μ₀/ε₀)', '376.7 Ω ≈ 120π Ω'],
          ['Coulomb constant 1/(4πε₀)', '8.988×10⁹ N·m²/C²'], ['Elementary charge', '1.602×10⁻¹⁹ C'],
          ['Electron mass', '9.109×10⁻³¹ kg'], ['Proton mass', '1.673×10⁻²⁷ kg'], ['Boltzmann constant', '1.381×10⁻²³ J/K']], 9);
    }
  });
})();
