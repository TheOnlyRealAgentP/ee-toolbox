// Circuit analysis: DC fundamentals, network theorems, first- and second-order transients.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt;
  const C = 'Circuit analysis';

  add({
    id: 'ohm', cat: C,
    title: "Ohm's law and power",
    desc: 'Enter any two of voltage, current, resistance, and power to get the other two.',
    keys: 'V=IR P=VI watts volts amps ohms',
    inputs: [
      { k: 'known', label: 'Known values', options: [['VI', 'Voltage and current'], ['VR', 'Voltage and resistance'], ['IR', 'Current and resistance'],
        ['VP', 'Voltage and power'], ['IP', 'Current and power'], ['RP', 'Resistance and power']] },
      { k: 'V', label: 'Voltage V', q: 'V', d: 12, show: function (v) { return v.known.indexOf('V') >= 0; } },
      { k: 'I', label: 'Current I', q: 'I', d: 0.02, show: function (v) { return v.known.indexOf('I') >= 0; } },
      { k: 'R', label: 'Resistance R', q: 'R', d: 600, show: function (v) { return v.known.indexOf('R') >= 0; } },
      { k: 'P', label: 'Power P', q: 'P', d: 0.24, show: function (v) { return v.known.indexOf('P') >= 0; } }
    ],
    compute: function (v) {
      let V = v.V, I = v.I, R = v.R, P = v.P;
      const k = v.known;
      if (k === 'VI') { R = V / I; P = V * I; }
      else if (k === 'VR') { I = V / R; P = V * V / R; }
      else if (k === 'IR') { V = I * R; P = I * I * R; }
      else if (k === 'VP') { I = P / V; R = V * V / P; }
      else if (k === 'IP') { V = P / I; R = P / (I * I); }
      else { if (R < 0 || P < 0) return { warn: 'Resistance and power must not be negative.' }; V = Math.sqrt(P * R); I = Math.sqrt(P / R); }
      if (![V, I, R, P].every(isFinite)) return { warn: 'These values do not give a finite answer. Check for a zero in a divisor.' };
      return { out: [{ l: 'Voltage V', v: V, q: 'V', hi: 1 }, { l: 'Current I', v: I, q: 'I', hi: 1 }, { l: 'Resistance R', v: R, q: 'R', hi: 1 }, { l: 'Power P', v: P, q: 'P', hi: 1 }] };
    },
    formula: '<div class="eq">V = I·R, P = V·I = I²R = V²/R</div><p>DC, or AC with RMS values and a purely resistive load.</p>'
  });

  add({
    id: 'res-combo', cat: C,
    title: 'Series and parallel combinations',
    desc: 'Equivalent resistance, capacitance, or inductance of any number of parts in series or parallel.',
    keys: 'equivalent resistance parallel resistors series capacitors inductors',
    inputs: [
      { k: 'kind', label: 'Component', options: [['R', 'Resistors'], ['C', 'Capacitors'], ['L', 'Inductors (no coupling)']] },
      { k: 'list', label: 'Values, in one unit of your choice (Ω, µF, mH, ...), separated by spaces or commas', text: true, rows: 3, d: '100 220 470' }
    ],
    compute: function (v) {
      const xs = EE.parseNums(v.list);
      if (!xs.length || xs.some(function (x) { return !(x > 0); })) return { warn: 'Enter positive numbers separated by spaces or commas.' };
      const sum = xs.reduce(function (a, b) { return a + b; }, 0);
      const rec = 1 / xs.reduce(function (a, b) { return a + 1 / b; }, 0);
      const ser = v.kind === 'C' ? rec : sum, par = v.kind === 'C' ? sum : rec;
      return { out: [{ l: 'Count', v: xs.length, unit: '' }, { l: 'Series equivalent', v: ser, unit: 'same unit as entered', hi: 1 }, { l: 'Parallel equivalent', v: par, unit: 'same unit as entered', hi: 1 }] };
    },
    formula:
      '<div class="eq">Resistors and inductors: series = ΣX, parallel = 1 / Σ(1/X)</div>' +
      '<div class="eq">Capacitors: series = 1 / Σ(1/C), parallel = ΣC</div>' +
      '<p>Enter every value in the same unit. The answer is in that unit.</p>'
  });

  add({
    id: 'divider', cat: C,
    title: 'Voltage divider',
    desc: 'Output voltage of a two-resistor divider, with or without a load, plus current and power in each resistor.',
    keys: 'resistor divider loaded thevenin',
    inputs: [
      { k: 'Vin', label: 'Input voltage V<sub>in</sub>', q: 'V', d: 12 },
      { k: 'R1', label: 'Top resistor R₁', q: 'R', d: 10000 },
      { k: 'R2', label: 'Bottom resistor R₂', q: 'R', d: 4700 },
      { k: 'RL', label: 'Load resistance R<sub>L</sub> (0 for no load)', q: 'R', d: 0 }
    ],
    compute: function (v) {
      if (!(v.R1 > 0 && v.R2 > 0) || v.RL < 0) return { warn: 'R₁ and R₂ must be greater than zero.' };
      const Rb = v.RL > 0 ? v.R2 * v.RL / (v.R2 + v.RL) : v.R2;
      const Vo = v.Vin * Rb / (v.R1 + Rb), I1 = v.Vin / (v.R1 + Rb);
      const out = [
        { l: 'Output voltage V<sub>out</sub>', v: Vo, q: 'V', hi: 1 },
        { l: 'Unloaded output', v: v.Vin * v.R2 / (v.R1 + v.R2), q: 'V' },
        { l: 'Current from the source', v: I1, q: 'I' },
        { l: 'Power in R₁', v: I1 * I1 * v.R1, q: 'P' },
        { l: 'Power in R₂', v: Vo * Vo / v.R2, q: 'P' },
        { l: 'Thevenin resistance seen by the load (R₁ ∥ R₂)', v: v.R1 * v.R2 / (v.R1 + v.R2), q: 'R' }
      ];
      if (v.RL > 0) out.push({ l: 'Load current', v: Vo / v.RL, q: 'I' });
      return { out: out };
    },
    formula:
      '<div class="eq">V<sub>out</sub> = V<sub>in</sub>·R₂ / (R₁ + R₂)</div>' +
      '<div class="eq">With a load: replace R₂ by R₂ ∥ R<sub>L</sub> = R₂R<sub>L</sub> / (R₂ + R<sub>L</sub>)</div>' +
      '<p>A load pulls the output down. Keep R<sub>L</sub> at least ten times R₁ ∥ R₂ for an error under about 10%.</p>'
  });

  add({
    id: 'divider-design', cat: C,
    title: 'Voltage divider design',
    desc: 'Pick resistor values for a target output voltage and divider current.',
    keys: 'choose resistors divider bias',
    inputs: [
      { k: 'Vin', label: 'Input voltage V<sub>in</sub>', q: 'V', d: 5 },
      { k: 'Vout', label: 'Target output V<sub>out</sub>', q: 'V', d: 3.3 },
      { k: 'I', label: 'Divider current', q: 'I', d: 0.001 }
    ],
    compute: function (v) {
      if (!(v.I > 0) || !(v.Vout > 0) || !(v.Vin > v.Vout)) return { warn: 'Need 0 < V<sub>out</sub> < V<sub>in</sub> and a positive current.' };
      const R2 = v.Vout / v.I, R1 = (v.Vin - v.Vout) / v.I;
      return { out: [{ l: 'Top resistor R₁', v: R1, q: 'R', hi: 1 }, { l: 'Bottom resistor R₂', v: R2, q: 'R', hi: 1 },
        { l: 'Ratio R₁ / R₂', v: R1 / R2, unit: '' }, { l: 'Total power', v: v.Vin * v.I, q: 'P' }],
      note: 'Round to standard values with the standard resistor value tool, keeping the ratio R₁/R₂.' };
    },
    formula: '<div class="eq">R₂ = V<sub>out</sub> / I, R₁ = (V<sub>in</sub> − V<sub>out</sub>) / I</div><p>No load. Choose a divider current at least ten times the load current.</p>'
  });

  add({
    id: 'current-divider', cat: C,
    title: 'Current divider',
    desc: 'How a current splits between parallel resistors.',
    keys: 'parallel branch current split',
    inputs: [
      { k: 'I', label: 'Total current', q: 'I', d: 0.1 },
      { k: 'list', label: 'Branch resistances in ohms, separated by spaces or commas', text: true, rows: 3, d: '100 220 470' }
    ],
    compute: function (v) {
      const rs = EE.parseNums(v.list);
      if (!rs.length || rs.some(function (x) { return !(x > 0); })) return { warn: 'Enter positive resistances in ohms.' };
      const G = rs.reduce(function (a, r) { return a + 1 / r; }, 0), V = v.I / G;
      const out = [{ l: 'Equivalent resistance', v: 1 / G, q: 'R' }, { l: 'Voltage across the branches', v: V, q: 'V' }];
      rs.forEach(function (r, i) { out.push({ l: 'Current in branch ' + (i + 1) + ' (' + EE.q(r, 'R') + ')', v: V / r, q: 'I', hi: 1 }); });
      return { out: out };
    },
    formula: '<div class="eq">I<sub>k</sub> = I·G<sub>k</sub> / ΣG, with G = 1/R</div><div class="eq">Two branches: I₁ = I·R₂ / (R₁ + R₂)</div>'
  });

  add({
    id: 'wye-delta', cat: C,
    title: 'Wye-delta (star-delta) conversion',
    desc: 'Convert three resistors between the delta (π) and wye (T) forms.',
    keys: 'star delta Y pi T transformation',
    inputs: [
      { k: 'dir', label: 'Convert', options: [['d2y', 'Delta to wye'], ['y2d', 'Wye to delta']] },
      { k: 'a', label: 'R<sub>ab</sub> (delta) or R<sub>a</sub> (wye)', q: 'R', d: 30 },
      { k: 'b', label: 'R<sub>bc</sub> (delta) or R<sub>b</sub> (wye)', q: 'R', d: 60 },
      { k: 'c', label: 'R<sub>ca</sub> (delta) or R<sub>c</sub> (wye)', q: 'R', d: 90 }
    ],
    compute: function (v) {
      if (!(v.a > 0 && v.b > 0 && v.c > 0)) return { warn: 'All three resistances must be greater than zero.' };
      if (v.dir === 'd2y') {
        const s = v.a + v.b + v.c;
        return { out: [{ l: 'R<sub>a</sub> = R<sub>ab</sub>R<sub>ca</sub> / Σ', v: v.a * v.c / s, q: 'R', hi: 1 }, { l: 'R<sub>b</sub> = R<sub>ab</sub>R<sub>bc</sub> / Σ', v: v.a * v.b / s, q: 'R', hi: 1 },
          { l: 'R<sub>c</sub> = R<sub>bc</sub>R<sub>ca</sub> / Σ', v: v.b * v.c / s, q: 'R', hi: 1 }] };
      }
      const n = v.a * v.b + v.b * v.c + v.c * v.a;
      return { out: [{ l: 'R<sub>ab</sub> = N / R<sub>c</sub>', v: n / v.c, q: 'R', hi: 1 }, { l: 'R<sub>bc</sub> = N / R<sub>a</sub>', v: n / v.a, q: 'R', hi: 1 },
        { l: 'R<sub>ca</sub> = N / R<sub>b</sub>', v: n / v.b, q: 'R', hi: 1 }] };
    },
    formula:
      '<div class="eq">Delta to wye: R<sub>a</sub> = R<sub>ab</sub>R<sub>ca</sub> / (R<sub>ab</sub> + R<sub>bc</sub> + R<sub>ca</sub>), and likewise for b and c</div>' +
      '<div class="eq">Wye to delta: R<sub>ab</sub> = (R<sub>a</sub>R<sub>b</sub> + R<sub>b</sub>R<sub>c</sub> + R<sub>c</sub>R<sub>a</sub>) / R<sub>c</sub>, and likewise</div>' +
      '<p>Each wye resistor is the product of the two delta resistors touching its node over the sum of all three. For equal resistors, R<sub>Δ</sub> = 3R<sub>Y</sub>. The same formulas hold for impedances.</p>'
  });

  add({
    id: 'thevenin', cat: C,
    title: 'Thevenin and Norton equivalents',
    desc: 'Convert between Thevenin and Norton forms, find load voltage, current and power, and the maximum power the source can deliver.',
    keys: 'source transformation maximum power transfer open circuit short circuit',
    inputs: [
      { k: 'from', label: 'Start from', options: [['th', 'Thevenin (V<sub>th</sub>, R<sub>th</sub>)'], ['no', 'Norton (I<sub>N</sub>, R<sub>N</sub>)'], ['oc', 'Open-circuit voltage and short-circuit current']] },
      { k: 'V', label: 'Open-circuit / Thevenin voltage', q: 'V', d: 10, show: function (v) { return v.from !== 'no'; } },
      { k: 'I', label: 'Short-circuit / Norton current', q: 'I', d: 0.1, show: function (v) { return v.from !== 'th'; } },
      { k: 'R', label: 'Source resistance', q: 'R', d: 100, show: function (v) { return v.from !== 'oc'; } },
      { k: 'RL', label: 'Load resistance', q: 'R', d: 220 }
    ],
    compute: function (v) {
      let Vth, Rth;
      if (v.from === 'th') { Vth = v.V; Rth = v.R; }
      else if (v.from === 'no') { Rth = v.R; Vth = v.I * v.R; }
      else { Vth = v.V; Rth = v.V / v.I; }
      if (!(Rth > 0) || !isFinite(Rth) || v.RL < 0) return { warn: 'The source resistance must be positive and finite.' };
      const IL = Vth / (Rth + v.RL), VL = IL * v.RL;
      return { out: [
        { l: 'Thevenin voltage V<sub>th</sub>', v: Vth, q: 'V', hi: 1 }, { l: 'Thevenin / Norton resistance', v: Rth, q: 'R', hi: 1 },
        { l: 'Norton current I<sub>N</sub>', v: Vth / Rth, q: 'I', hi: 1 },
        { l: 'Load voltage', v: VL, q: 'V' }, { l: 'Load current', v: IL, q: 'I' }, { l: 'Load power', v: VL * IL, q: 'P' },
        { l: 'Maximum available power (R<sub>L</sub> = R<sub>th</sub>)', v: Vth * Vth / (4 * Rth), q: 'P' },
        { l: 'Efficiency at this load', v: 100 * v.RL / (Rth + v.RL), unit: '%' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>th</sub> = V<sub>oc</sub>, R<sub>th</sub> = V<sub>oc</sub> / I<sub>sc</sub>, I<sub>N</sub> = V<sub>th</sub> / R<sub>th</sub></div>' +
      '<div class="eq">P<sub>max</sub> = V<sub>th</sub>² / (4R<sub>th</sub>) when R<sub>L</sub> = R<sub>th</sub></div>'
  });

  // Solve A x = b by Gaussian elimination with partial pivoting. Returns null when singular.
  function solve(A, b) {
    const n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-14) return null;
      const tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) {
      let s = M[r][n];
      for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
      x[r] = s / M[r][r];
    }
    return x;
  }
  EE.solve = solve;

  add({
    id: 'dc-solver', cat: C,
    title: 'DC circuit solver (nodal analysis)',
    desc: 'Type in a netlist of resistors, voltage sources, and current sources. Get every node voltage, branch current, and power.',
    keys: 'netlist node voltage mesh kirchhoff KCL KVL SPICE superposition network',
    inputs: [
      { k: 'net', label: 'Netlist: one element per line as "name node+ node− value". Names start with R, V, or I. Node 0 is ground. Values take k, M, m, u suffixes.', text: true, rows: 7,
        d: 'V1 1 0 12\nR1 1 2 1k\nR2 2 0 2.2k\nR3 2 3 470\nR4 3 0 1k\nI1 0 3 2m' }
    ],
    compute: function (v) {
      const SUF = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
      const num = function (s) {
        const m = /^([-+]?[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?)(meg|[pnuµmkKMG])?/.exec(s);
        if (!m) return NaN;
        return parseFloat(m[1]) * (m[2] === 'meg' ? 1e6 : (m[2] ? SUF[m[2]] : 1));
      };
      const els = [], nodes = [];
      const lines = String(v.net).split(/\n+/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s[0] !== '*' && s[0] !== '#'; });
      for (let i = 0; i < lines.length; i++) {
        const p = lines[i].split(/\s+/);
        if (p.length < 4) return { warn: 'Line "' + lines[i] + '" needs four parts: name, node+, node−, value.' };
        const type = p[0][0].toUpperCase(), val = num(p[3]);
        if ('RVI'.indexOf(type) < 0) return { warn: 'Element "' + p[0] + '" must start with R, V, or I.' };
        if (!isFinite(val)) return { warn: 'Could not read the value on line "' + lines[i] + '".' };
        if (type === 'R' && !(val > 0)) return { warn: 'Resistor ' + p[0] + ' must be greater than zero.' };
        els.push({ name: p[0], type: type, a: p[1], b: p[2], val: val });
        [p[1], p[2]].forEach(function (n) { if (n !== '0' && nodes.indexOf(n) < 0) nodes.push(n); });
      }
      if (!els.length) return { warn: 'Enter at least one element.' };
      if (!els.some(function (e) { return e.a === '0' || e.b === '0'; })) return { warn: 'Connect at least one element to node 0 (ground).' };
      const vs = els.filter(function (e) { return e.type === 'V'; });
      const n = nodes.length, m = vs.length, N = n + m;
      const A = [], z = [];
      for (let i = 0; i < N; i++) { A.push(new Array(N).fill(0)); z.push(0); }
      const ix = function (nd) { return nd === '0' ? -1 : nodes.indexOf(nd); };
      els.forEach(function (e) {
        const a = ix(e.a), b = ix(e.b);
        if (e.type === 'R') {
          const g = 1 / e.val;
          if (a >= 0) A[a][a] += g;
          if (b >= 0) A[b][b] += g;
          if (a >= 0 && b >= 0) { A[a][b] -= g; A[b][a] -= g; }
        } else if (e.type === 'I') { // current flows from node+ through the source to node−
          if (a >= 0) z[a] -= e.val;
          if (b >= 0) z[b] += e.val;
        } else {
          const k = n + vs.indexOf(e);
          if (a >= 0) { A[a][k] += 1; A[k][a] += 1; }
          if (b >= 0) { A[b][k] -= 1; A[k][b] -= 1; }
          z[k] = e.val;
        }
      });
      const x = solve(A, z);
      if (!x) return { warn: 'The circuit has no unique solution. Look for a floating node, a loop of voltage sources, or current sources in series.' };
      const V = function (nd) { return nd === '0' ? 0 : x[nodes.indexOf(nd)]; };
      const out = nodes.map(function (nd) { return { l: 'V(' + nd + ')', v: V(nd), q: 'V', hi: 1 }; });
      const rows = els.map(function (e) {
        const vd = V(e.a) - V(e.b);
        let i, p;
        if (e.type === 'R') { i = vd / e.val; p = vd * i; }
        else if (e.type === 'I') { i = e.val; p = vd * i; }
        else { i = x[n + vs.indexOf(e)]; p = vd * i; }
        return [e.name, EE.q(vd, 'V'), EE.q(i, 'I'), EE.q(Math.abs(p), 'P') + (e.type === 'R' ? ' absorbed' : (p < 0 ? ' delivered' : ' absorbed'))];
      });
      return { out: out, html: EE.tbl(['Element', 'Voltage (node+ to node−)', 'Current (into node+)', 'Power'], rows, 1),
        note: 'Current is positive when it enters the element at node+. A source delivers power when that current is negative.' };
    },
    formula:
      '<p>Modified nodal analysis. KCL is written at every node except ground, with one extra unknown for the current in each voltage source:</p>' +
      '<div class="eq">[ G  B ; Bᵀ  0 ] · [ v ; i<sub>V</sub> ] = [ i ; e ]</div>' +
      '<p>A voltage source "V1 a b 12" makes V(a) − V(b) = 12 V. A current source "I1 a b 2m" drives 2 mA from node a, through the source, into node b (so it pushes current into b). Lines starting with * or # are ignored. Linear DC only: resistors and independent sources.</p>'
  });

  add({
    id: 'rc-rl', cat: C,
    title: 'RC and RL transients',
    desc: 'Time constant, value at a given time, and time to reach a level for first-order charging or discharging.',
    keys: 'time constant tau charging discharging capacitor inductor step response first order',
    inputs: [
      { k: 'kind', label: 'Circuit', options: [['RC', 'RC (capacitor voltage)'], ['RL', 'RL (inductor current)']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 10000 },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-6, show: function (v) { return v.kind === 'RC'; } },
      { k: 'L', label: 'Inductance L', q: 'L', d: 0.1, show: function (v) { return v.kind === 'RL'; } },
      { k: 'x0', label: 'Initial value (V for RC, A for RL)', d: 0, unit: 'V or A' },
      { k: 'xf', label: 'Final value (V for RC, A for RL)', d: 5, unit: 'V or A' },
      { k: 't', label: 'Time t', q: 't', d: 0.01 },
      { k: 'xt', label: 'Target level (same unit)', d: 3.3, unit: 'V or A' }
    ],
    compute: function (v) {
      if (!(v.R > 0)) return { warn: 'R must be greater than zero.' };
      const tau = v.kind === 'RC' ? v.R * v.C : v.L / v.R;
      if (!(tau > 0)) return { warn: 'C or L must be greater than zero.' };
      const f = function (t) { return v.xf + (v.x0 - v.xf) * Math.exp(-t / tau); };
      const u = v.kind === 'RC' ? 'V' : 'I';
      const out = [{ l: 'Time constant τ', v: tau, q: 't', hi: 1 }, { l: 'Value at time t', v: f(v.t), q: u, hi: 1 },
        { l: 'Share of the change completed at t', v: 100 * (1 - Math.exp(-v.t / tau)), unit: '%' }];
      const ratio = (v.xt - v.xf) / (v.x0 - v.xf);
      if (ratio > 0 && ratio <= 1) out.push({ l: 'Time to reach the target level', v: -tau * Math.log(ratio), q: 't', hi: 1 });
      else out.push({ l: 'Time to reach the target level', t: 'Never (the target is not between the initial and final values)' });
      out.push({ l: '10% to 90% rise time (2.2τ)', v: 2.197 * tau, q: 't' }, { l: 'Settled to 1% (4.6τ)', v: 4.605 * tau, q: 't' },
        { l: '−3 dB cutoff frequency 1/(2πτ)', v: 1 / (2 * Math.PI * tau), q: 'f' });
      const xs = EE.linspace(0, 5 * tau, 101);
      return { out: out, diagram: { xs: xs, line: 1, xlabel: 'Time', xq: 't', series: [{ name: v.kind === 'RC' ? 'Capacitor voltage' : 'Inductor current', q: u, ys: xs.map(f) }] } };
    },
    formula:
      '<div class="eq">x(t) = x<sub>final</sub> + (x<sub>initial</sub> − x<sub>final</sub>)·e<sup>−t/τ</sup></div>' +
      '<div class="eq">τ = RC or τ = L/R, t = −τ·ln[(x<sub>target</sub> − x<sub>final</sub>) / (x<sub>initial</sub> − x<sub>final</sub>)]</div>' +
      '<p>R is the Thevenin resistance seen by the capacitor or inductor. After 5τ the response is within 1% of its final value.</p>'
  });

  add({
    id: 'rlc-step', cat: C,
    title: 'RLC transient response',
    desc: 'Damping, natural frequency, and roots of a series or parallel RLC circuit, with the step response plotted.',
    keys: 'second order damping ratio overdamped underdamped critically damped natural frequency alpha neper',
    inputs: [
      { k: 'kind', label: 'Circuit', options: [['s', 'Series RLC'], ['p', 'Parallel RLC']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 100 },
      { k: 'L', label: 'Inductance L', q: 'L', d: 0.01 },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-7 }
    ],
    compute: function (v) {
      if (!(v.R > 0 && v.L > 0 && v.C > 0)) return { warn: 'R, L, and C must be greater than zero.' };
      const w0 = 1 / Math.sqrt(v.L * v.C), a = v.kind === 's' ? v.R / (2 * v.L) : 1 / (2 * v.R * v.C), z = a / w0;
      const out = [{ l: 'Natural frequency ω₀', v: w0, q: 'w' }, { l: 'Natural frequency f₀', v: w0 / (2 * Math.PI), q: 'f', hi: 1 },
        { l: 'Neper frequency α', v: a, unit: '1/s' }, { l: 'Damping ratio ζ = α/ω₀', v: z, unit: '', hi: 1 }, { l: 'Quality factor Q = 1/(2ζ)', v: 1 / (2 * z), unit: '' }];
      let type, y;
      if (Math.abs(z - 1) < 1e-9) {
        type = 'Critically damped'; out.push({ l: 'Repeated root s', v: -a, unit: '1/s' });
        y = function (t) { return 1 - Math.exp(-a * t) * (1 + a * t); };
      } else if (z > 1) {
        const d = Math.sqrt(a * a - w0 * w0), s1 = -a + d, s2 = -a - d;
        type = 'Overdamped'; out.push({ l: 'Root s₁', v: s1, unit: '1/s' }, { l: 'Root s₂', v: s2, unit: '1/s' });
        y = function (t) { return 1 - (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1); };
      } else {
        const wd = Math.sqrt(w0 * w0 - a * a);
        type = 'Underdamped';
        out.push({ l: 'Damped frequency ω<sub>d</sub>', v: wd, q: 'w' }, { l: 'Ringing frequency f<sub>d</sub>', v: wd / (2 * Math.PI), q: 'f' },
          { l: 'Roots', t: fmt(-a) + ' ± j' + fmt(wd) + ' 1/s' }, { l: 'Overshoot of the step response', v: 100 * Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)), unit: '%' });
        y = function (t) { return 1 - Math.exp(-a * t) * (Math.cos(wd * t) + a / wd * Math.sin(wd * t)); };
      }
      out.splice(5, 0, { l: 'Response type', t: type });
      const tEnd = Math.max(8 / a, z < 1 ? 0 : 0) || 1, tPlot = z < 1 ? Math.min(8 / a, 12 * 2 * Math.PI / w0 / Math.max(z, 0.05)) : tEnd;
      const xs = EE.linspace(0, tPlot, 201);
      return { out: out, diagram: { xs: xs, line: 1, xlabel: 'Time', xq: 't', series: [{ name: 'Normalized step response (final value 1)', unit: '', ys: xs.map(y) }] } };
    },
    formula:
      '<div class="eq">ω₀ = 1/√(LC), α = R/(2L) for series, α = 1/(2RC) for parallel</div>' +
      '<div class="eq">s₁,₂ = −α ± √(α² − ω₀²), ζ = α/ω₀, ω<sub>d</sub> = √(ω₀² − α²)</div>' +
      '<p>Overdamped when ζ &gt; 1, critically damped when ζ = 1, underdamped when ζ &lt; 1. The plot is the capacitor voltage of a series circuit (or inductor current of a parallel circuit) after a unit step, starting from rest.</p>'
  });

  add({
    id: 'led', cat: C,
    title: 'LED series resistor',
    desc: 'Current-limiting resistor for one or more LEDs in series, with power rating.',
    keys: 'current limiting resistor forward voltage diode',
    inputs: [
      { k: 'Vs', label: 'Supply voltage', q: 'V', d: 5 },
      { k: 'Vf', label: 'LED forward voltage (each)', q: 'V', d: 2 },
      { k: 'n', label: 'LEDs in series', d: 1, unit: '' },
      { k: 'I', label: 'LED current', q: 'I', d: 0.02 }
    ],
    compute: function (v) {
      const drop = v.Vf * v.n;
      if (!(v.I > 0 && v.n >= 1)) return { warn: 'Current must be positive and there must be at least one LED.' };
      if (drop >= v.Vs) return { warn: 'The LED string needs ' + fmt(drop) + ' V, which is at or above the supply. Use fewer LEDs in series or a higher supply.' };
      const R = (v.Vs - drop) / v.I, P = (v.Vs - drop) * v.I;
      return { out: [{ l: 'Resistor value', v: R, q: 'R', hi: 1 }, { l: 'Power in the resistor', v: P, q: 'P' },
        { l: 'Suggested resistor rating (2× margin)', t: [0.125, 0.25, 0.5, 1, 2, 5, 10].filter(function (w) { return w >= 2 * P; })[0] + ' W or larger' },
        { l: 'Power in the LEDs', v: drop * v.I, q: 'P' }, { l: 'Efficiency', v: 100 * drop / v.Vs, unit: '%' }],
      note: 'Round up to the next standard resistor value so the current stays at or under the target.' };
    },
    formula: '<div class="eq">R = (V<sub>s</sub> − n·V<sub>f</sub>) / I, P<sub>R</sub> = (V<sub>s</sub> − n·V<sub>f</sub>)·I</div><p>Typical forward voltages: red 1.8 to 2.2 V, green 2.0 to 3.2 V, blue and white 3.0 to 3.4 V. Check the datasheet.</p>'
  });

  add({
    id: 'wheatstone', cat: C,
    title: 'Wheatstone bridge',
    desc: 'Bridge output voltage, the balance condition, and the unknown resistance at balance.',
    keys: 'bridge strain gauge balance unknown resistance sensor',
    inputs: [
      { k: 'Vs', label: 'Excitation voltage', q: 'V', d: 10 },
      { k: 'R1', label: 'R₁ (top left)', q: 'R', d: 1000 },
      { k: 'R2', label: 'R₂ (bottom left)', q: 'R', d: 1000 },
      { k: 'R3', label: 'R₃ (top right)', q: 'R', d: 1000 },
      { k: 'R4', label: 'R₄ (bottom right)', q: 'R', d: 1010 }
    ],
    compute: function (v) {
      if (!(v.R1 > 0 && v.R2 > 0 && v.R3 > 0 && v.R4 > 0)) return { warn: 'All four resistors must be greater than zero.' };
      const Va = v.Vs * v.R2 / (v.R1 + v.R2), Vb = v.Vs * v.R4 / (v.R3 + v.R4);
      return { out: [{ l: 'Left midpoint voltage', v: Va, q: 'V' }, { l: 'Right midpoint voltage', v: Vb, q: 'V' },
        { l: 'Bridge output (right − left)', v: Vb - Va, q: 'V', hi: 1 },
        { l: 'R₄ that balances the bridge', v: v.R3 * v.R2 / v.R1, q: 'R' },
        { l: 'Thevenin resistance at the output', v: v.R1 * v.R2 / (v.R1 + v.R2) + v.R3 * v.R4 / (v.R3 + v.R4), q: 'R' }] };
    },
    formula:
      '<div class="eq">V<sub>out</sub> = V<sub>s</sub>·[R₄/(R₃ + R₄) − R₂/(R₁ + R₂)]</div>' +
      '<div class="eq">Balanced (V<sub>out</sub> = 0) when R₁/R₂ = R₃/R₄</div>' +
      '<p>Two dividers side by side, with the output measured between their midpoints by a high-impedance meter.</p>'
  });

  add({
    id: 'energy-store', cat: C,
    title: 'Energy stored in capacitors and inductors',
    desc: 'Stored energy and charge for a capacitor, or stored energy and flux linkage for an inductor.',
    keys: 'joules charge Q=CV half CV squared half LI squared',
    inputs: [
      { k: 'kind', label: 'Component', options: [['C', 'Capacitor'], ['L', 'Inductor']] },
      { k: 'C', label: 'Capacitance', q: 'C', d: 1e-4, show: function (v) { return v.kind === 'C'; } },
      { k: 'V', label: 'Voltage', q: 'V', d: 12, show: function (v) { return v.kind === 'C'; } },
      { k: 'L', label: 'Inductance', q: 'L', d: 0.01, show: function (v) { return v.kind === 'L'; } },
      { k: 'I', label: 'Current', q: 'I', d: 2, show: function (v) { return v.kind === 'L'; } }
    ],
    compute: function (v) {
      if (v.kind === 'C') return { out: [{ l: 'Energy ½CV²', v: 0.5 * v.C * v.V * v.V, q: 'E', hi: 1 }, { l: 'Charge Q = CV', v: v.C * v.V, q: 'Qc' }] };
      return { out: [{ l: 'Energy ½LI²', v: 0.5 * v.L * v.I * v.I, q: 'E', hi: 1 }, { l: 'Flux linkage λ = LI', v: v.L * v.I, q: 'Wb' }] };
    },
    formula: '<div class="eq">W<sub>C</sub> = ½CV², Q = CV, W<sub>L</sub> = ½LI², λ = LI</div>'
  });
})();
