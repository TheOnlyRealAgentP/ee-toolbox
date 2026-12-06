// AC circuits and power, passive components, general tools, and reference tables.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt, cx = EE.cx, tbl = EE.tbl;
  const AC = 'AC circuits and power', PC = 'Passive components', GN = 'General', RF = 'Reference';
  const PI2 = 2 * Math.PI, EPS0 = 8.8541878128e-12, MU0 = 1.25663706212e-6;
  const deg = function (r) { return r * 180 / Math.PI; };
  const finite = function (out) { return out.filter(function (o) { return o.t !== undefined || isFinite(o.v); }); };
  // "mag ∠ angle°" text for a phasor.
  const pol = function (z, q) { return (q ? EE.q(EE.cabs(z), q) : fmt(EE.cabs(z))) + ' ∠ ' + fmt(EE.carg(z)) + '°'; };
  // Numbers with SPICE-style suffixes: 1k, 2.2meg, 100n, 4u7 is not supported.
  const SUF = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
  function num(s) {
    const m = /^([-+]?[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?)(meg|[pnuµmkKMG])?/.exec(String(s));
    if (!m) return NaN;
    return parseFloat(m[1]) * (m[2] === 'meg' ? 1e6 : (m[2] ? SUF[m[2]] : 1));
  }

  // =====================================================================
  // AC circuits and power
  // =====================================================================

  add({
    id: 'ac-reactance', cat: AC,
    title: 'Reactance of inductors and capacitors',
    desc: 'Inductive and capacitive reactance at a frequency, plus the frequency where the two are equal.',
    keys: 'XL XC reactance susceptance impedance inductor capacitor omega',
    inputs: [
      { k: 'f', label: 'Frequency f', q: 'f', d: 1000 },
      { k: 'L', label: 'Inductance L', q: 'L', d: 0.01 },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-7 }
    ],
    compute: function (v) {
      if (!(v.f > 0)) return { warn: 'Frequency must be greater than zero.' };
      if (v.L < 0 || v.C < 0) return { warn: 'L and C cannot be negative.' };
      const w = PI2 * v.f, out = [{ l: 'Angular frequency ω', v: w, q: 'w' }];
      if (v.L > 0) out.push({ l: 'Inductive reactance X<sub>L</sub>', v: w * v.L, q: 'R', hi: 1 }, { l: 'Inductor impedance', t: '+j' + EE.q(w * v.L, 'R') });
      if (v.C > 0) out.push({ l: 'Capacitive reactance X<sub>C</sub>', v: 1 / (w * v.C), q: 'R', hi: 1 }, { l: 'Capacitor impedance', t: '−j' + EE.q(1 / (w * v.C), 'R') });
      if (v.L > 0 && v.C > 0) out.push({ l: 'Frequency where X<sub>L</sub> = X<sub>C</sub>', v: 1 / (PI2 * Math.sqrt(v.L * v.C)), q: 'f' });
      return { out: out };
    },
    formula: '<div class="eq">X<sub>L</sub> = ωL = 2πfL, X<sub>C</sub> = 1/(ωC) = 1/(2πfC)</div>' +
      '<div class="eq">Z<sub>L</sub> = +jX<sub>L</sub>, Z<sub>C</sub> = −jX<sub>C</sub>, f₀ = 1/(2π√(LC))</div>' +
      '<p>Ideal parts with no resistance. Set L or C to zero to leave it out.</p>'
  });

  add({
    id: 'ac-rlc', cat: AC,
    title: 'RLC impedance at a frequency',
    desc: 'Impedance, phase, current, component voltages or branch currents, resonance, and Q of a series or parallel RLC circuit.',
    keys: 'series parallel impedance phase angle resonance quality factor bandwidth phasor',
    inputs: [
      { k: 'kind', label: 'Circuit', options: [['s', 'Series RLC'], ['p', 'Parallel RLC']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 100 },
      { k: 'L', label: 'Inductance L (0 to leave out)', q: 'L', d: 0.01 },
      { k: 'C', label: 'Capacitance C (0 to leave out)', q: 'C', d: 1e-7 },
      { k: 'f', label: 'Frequency f', q: 'f', d: 10000 },
      { k: 'V', label: 'Source voltage (RMS)', q: 'V', d: 10 }
    ],
    compute: function (v) {
      if (!(v.f > 0)) return { warn: 'Frequency must be greater than zero.' };
      if (v.R < 0 || v.L < 0 || v.C < 0) return { warn: 'R, L, and C cannot be negative.' };
      const w = PI2 * v.f, XL = w * v.L, XC = v.C > 0 ? 1 / (w * v.C) : 0;
      let Z, out;
      if (v.kind === 's') {
        Z = cx(v.R, XL - XC);
        if (EE.cabs(Z) === 0) return { warn: 'The impedance is zero, so the current is unlimited.' };
        const I = v.V / EE.cabs(Z);
        out = [{ l: 'Impedance Z', t: EE.cfmt(Z, 'Ω') }, { l: 'Impedance magnitude |Z|', v: EE.cabs(Z), q: 'R', hi: 1 },
          { l: 'Phase angle of Z', v: EE.carg(Z), unit: '°', hi: 1 }, { l: 'Current', v: I, q: 'I', hi: 1 },
          { l: 'Voltage across R', v: I * v.R, q: 'V' }];
        if (v.L > 0) out.push({ l: 'Voltage across L', v: I * XL, q: 'V' });
        if (v.C > 0) out.push({ l: 'Voltage across C', v: I * XC, q: 'V' });
        out.push({ l: 'Real power', v: I * I * v.R, q: 'P' });
        if (v.L > 0 && v.C > 0) {
          const f0 = 1 / (PI2 * Math.sqrt(v.L * v.C)), Q = Math.sqrt(v.L / v.C) / v.R;
          out.push({ l: 'Resonant frequency f₀', v: f0, q: 'f' }, { l: 'Q at resonance', v: Q, unit: '' }, { l: 'Bandwidth f₀/Q', v: f0 / Q, q: 'f' });
        }
      } else {
        if (!(v.R > 0)) return { warn: 'A parallel circuit needs R greater than zero. Enter a very large R to leave it out.' };
        const Y = cx(1 / v.R, (v.C > 0 ? w * v.C : 0) - (v.L > 0 ? 1 / XL : 0));
        Z = EE.cinv(Y);
        out = [{ l: 'Impedance Z', t: EE.cfmt(Z, 'Ω') }, { l: 'Impedance magnitude |Z|', v: EE.cabs(Z), q: 'R', hi: 1 },
          { l: 'Phase angle of Z', v: EE.carg(Z), unit: '°', hi: 1 }, { l: 'Total current', v: v.V / EE.cabs(Z), q: 'I', hi: 1 },
          { l: 'Current in R', v: v.V / v.R, q: 'I' }];
        if (v.L > 0) out.push({ l: 'Current in L', v: v.V / XL, q: 'I' });
        if (v.C > 0) out.push({ l: 'Current in C', v: v.V * w * v.C, q: 'I' });
        out.push({ l: 'Real power', v: v.V * v.V / v.R, q: 'P' });
        if (v.L > 0 && v.C > 0) {
          const f0 = 1 / (PI2 * Math.sqrt(v.L * v.C)), Q = v.R * Math.sqrt(v.C / v.L);
          out.push({ l: 'Resonant frequency f₀', v: f0, q: 'f' }, { l: 'Q at resonance', v: Q, unit: '' }, { l: 'Bandwidth f₀/Q', v: f0 / Q, q: 'f' });
        }
      }
      const ph = EE.carg(Z);
      out.splice(4, 0, { l: 'Power factor', t: fmt(Math.cos(ph * Math.PI / 180)) + (Math.abs(ph) < 1e-9 ? ' (unity)' : (ph > 0 ? ' lagging (inductive)' : ' leading (capacitive)')) });
      return { out: finite(out) };
    },
    formula: '<div class="eq">Series: Z = R + j(ωL − 1/(ωC)), I = V/|Z|</div>' +
      '<div class="eq">Parallel: Y = 1/R + j(ωC − 1/(ωL)), Z = 1/Y</div>' +
      '<div class="eq">f₀ = 1/(2π√(LC)), Q<sub>series</sub> = (1/R)√(L/C), Q<sub>parallel</sub> = R√(C/L), BW = f₀/Q</div>' +
      '<p>Ideal parts, sinusoidal steady state, RMS values. A positive phase angle means the current lags the voltage.</p>'
  });

  add({
    id: 'ac-phasor', cat: AC,
    title: 'Phasor and complex number calculator',
    desc: 'Convert between rectangular and polar form and add, subtract, multiply, and divide two complex numbers.',
    keys: 'complex rectangular polar conversion phasor arithmetic j imaginary magnitude angle',
    inputs: [
      { k: 'fa', label: 'Form of A', options: [['r', 'Rectangular (real, imaginary)'], ['p', 'Polar (magnitude, angle in degrees)']] },
      { k: 'a1', label: 'A: real part or magnitude', d: 3, unit: '' },
      { k: 'a2', label: 'A: imaginary part or angle', d: 4, unit: '' },
      { k: 'fb', label: 'Form of B', options: [['r', 'Rectangular (real, imaginary)'], ['p', 'Polar (magnitude, angle in degrees)']] },
      { k: 'b1', label: 'B: real part or magnitude', d: 1, unit: '' },
      { k: 'b2', label: 'B: imaginary part or angle', d: -2, unit: '' }
    ],
    compute: function (v) {
      const A = v.fa === 'r' ? cx(v.a1, v.a2) : EE.cpolar(v.a1, v.a2), B = v.fb === 'r' ? cx(v.b1, v.b2) : EE.cpolar(v.b1, v.b2);
      const out = [{ l: 'A', t: EE.cfmt(A), hi: 1 }, { l: 'B', t: EE.cfmt(B), hi: 1 },
        { l: 'A + B', t: EE.cfmt(EE.cadd(A, B)) }, { l: 'A − B', t: EE.cfmt(EE.csub(A, B)) }, { l: 'A × B', t: EE.cfmt(EE.cmul(A, B)) }];
      const zb = EE.cabs(B) === 0, za = EE.cabs(A) === 0, zs = EE.cabs(EE.cadd(A, B)) === 0;
      out.push({ l: 'A ÷ B', t: zb ? 'Undefined (B is zero)' : EE.cfmt(EE.cdiv(A, B)) });
      out.push({ l: '1 / A', t: za ? 'Undefined (A is zero)' : EE.cfmt(EE.cinv(A)) });
      out.push({ l: 'Conjugate of A', t: EE.cfmt(cx(A.re, -A.im)) });
      out.push({ l: 'A in parallel with B, AB/(A + B)', t: zs ? 'Undefined (A + B is zero)' : EE.cfmt(EE.cpar(A, B)) });
      return { out: out };
    },
    formula: '<div class="eq">a + jb = r∠θ, with r = √(a² + b²), θ = atan2(b, a), a = r·cos θ, b = r·sin θ</div>' +
      '<div class="eq">Multiply: magnitudes multiply and angles add. Divide: magnitudes divide and angles subtract.</div>' +
      '<p>Each answer shows rectangular form first, then polar form with the angle in degrees between −180° and 180°.</p>'
  });

  // Solve a complex linear system by Gaussian elimination with partial pivoting. Null when singular.
  function csolve(A, b) {
    const n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (EE.cabs(M[r][c]) > EE.cabs(M[p][c])) p = r;
      if (EE.cabs(M[p][c]) < 1e-14) return null;
      const tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (let r = c + 1; r < n; r++) {
        const f = EE.cdiv(M[r][c], M[c][c]);
        for (let k = c; k <= n; k++) M[r][k] = EE.csub(M[r][k], EE.cmul(f, M[c][k]));
      }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) {
      let s = M[r][n];
      for (let k = r + 1; k < n; k++) s = EE.csub(s, EE.cmul(M[r][k], x[k]));
      x[r] = EE.cdiv(s, M[r][r]);
    }
    return x;
  }

  add({
    id: 'ac-solver', cat: AC,
    title: 'AC circuit solver (phasor nodal analysis)',
    desc: 'Type in a netlist of resistors, inductors, capacitors, and sources at one frequency. Get every node voltage as a phasor, plus branch currents and power.',
    keys: 'netlist phasor node voltage complex impedance kirchhoff SPICE sinusoidal steady state',
    inputs: [
      { k: 'f', label: 'Frequency f', q: 'f', d: 1000 },
      { k: 'net', label: 'Netlist: one element per line as "name node+ node− value [phase°]". Names start with R, L, C, V, or I. Node 0 is ground. Values take p, n, u, m, k, M suffixes.', text: true, rows: 7,
        d: 'V1 1 0 10 0\nR1 1 2 1k\nC1 2 0 100n\nL1 2 3 10m\nR2 3 0 470' }
    ],
    compute: function (v) {
      if (!(v.f > 0)) return { warn: 'Frequency must be greater than zero. For DC use the DC circuit solver.' };
      const w = PI2 * v.f, els = [], nodes = [];
      const lines = String(v.net).split(/\n+/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s[0] !== '*' && s[0] !== '#'; });
      for (let i = 0; i < lines.length; i++) {
        const p = lines[i].split(/\s+/);
        if (p.length < 4) return { warn: 'Line "' + lines[i] + '" needs four parts: name, node+, node−, value.' };
        const type = p[0][0].toUpperCase(), val = num(p[3]), ph = p.length > 4 ? parseFloat(p[4]) : 0;
        if ('RLCVI'.indexOf(type) < 0) return { warn: 'Element "' + p[0] + '" must start with R, L, C, V, or I.' };
        if (!isFinite(val) || !isFinite(ph)) return { warn: 'Could not read the value on line "' + lines[i] + '".' };
        if ('RLC'.indexOf(type) >= 0 && !(val > 0)) return { warn: p[0] + ' must be greater than zero.' };
        const e = { name: p[0], type: type, a: p[1], b: p[2], val: val };
        if (type === 'R') e.z = cx(val, 0);
        else if (type === 'L') e.z = cx(0, w * val);
        else if (type === 'C') e.z = cx(0, -1 / (w * val));
        else e.ph = EE.cpolar(val, ph);
        els.push(e);
        [p[1], p[2]].forEach(function (nd) { if (nd !== '0' && nodes.indexOf(nd) < 0) nodes.push(nd); });
      }
      if (!els.length) return { warn: 'Enter at least one element.' };
      if (!els.some(function (e) { return e.a === '0' || e.b === '0'; })) return { warn: 'Connect at least one element to node 0 (ground).' };
      const vs = els.filter(function (e) { return e.type === 'V'; });
      const n = nodes.length, N = n + vs.length, A = [], z = [];
      for (let i = 0; i < N; i++) { const row = []; for (let j = 0; j < N; j++) row.push(cx(0, 0)); A.push(row); z.push(cx(0, 0)); }
      const ix = function (nd) { return nd === '0' ? -1 : nodes.indexOf(nd); };
      const one = cx(1, 0);
      els.forEach(function (e) {
        const a = ix(e.a), b = ix(e.b);
        if (e.z) {
          const y = EE.cinv(e.z);
          if (a >= 0) A[a][a] = EE.cadd(A[a][a], y);
          if (b >= 0) A[b][b] = EE.cadd(A[b][b], y);
          if (a >= 0 && b >= 0) { A[a][b] = EE.csub(A[a][b], y); A[b][a] = EE.csub(A[b][a], y); }
        } else if (e.type === 'I') {
          if (a >= 0) z[a] = EE.csub(z[a], e.ph);
          if (b >= 0) z[b] = EE.cadd(z[b], e.ph);
        } else {
          const k = n + vs.indexOf(e);
          if (a >= 0) { A[a][k] = EE.cadd(A[a][k], one); A[k][a] = EE.cadd(A[k][a], one); }
          if (b >= 0) { A[b][k] = EE.csub(A[b][k], one); A[k][b] = EE.csub(A[k][b], one); }
          z[k] = e.ph;
        }
      });
      const x = csolve(A, z);
      if (!x) return { warn: 'The circuit has no unique solution. Look for a floating node, a loop of voltage sources, or current sources in series.' };
      const V = function (nd) { return nd === '0' ? cx(0, 0) : x[nodes.indexOf(nd)]; };
      const out = [];
      nodes.forEach(function (nd) {
        out.push({ l: '|V(' + nd + ')|', v: EE.cabs(V(nd)), q: 'V', hi: 1 }, { l: 'Angle of V(' + nd + ')', v: EE.carg(V(nd)), unit: '°' });
      });
      const rows = els.map(function (e) {
        const vd = EE.csub(V(e.a), V(e.b));
        const i = e.z ? EE.cdiv(vd, e.z) : (e.type === 'I' ? e.ph : x[n + vs.indexOf(e)]);
        const S = EE.cmul(vd, cx(i.re, -i.im)); // V·I*, with RMS phasors
        const src = !e.z;
        return [e.name, pol(vd, 'V'), pol(i, 'I'), EE.q(Math.abs(S.re), 'P') + (src ? (S.re < 0 ? ' delivered' : ' absorbed') : ''),
          EE.q(Math.abs(S.im), 'Qr') + (src ? (S.im < 0 ? ' delivered' : ' absorbed') : (e.type === 'C' ? ' supplied' : ''))];
      });
      return { out: out, html: tbl(['Element', 'Voltage (node+ to node−)', 'Current (into node+)', 'Real power P', 'Reactive power Q'], rows, 1),
        note: 'Source values are RMS phasors, so P and Q come out in watts and vars. If you enter peak values, divide the powers by two.' };
    },
    formula: '<p>Modified nodal analysis with complex admittances at ω = 2πf:</p>' +
      '<div class="eq">Y<sub>R</sub> = 1/R, Y<sub>L</sub> = 1/(jωL), Y<sub>C</sub> = jωC</div>' +
      '<div class="eq">Complex power of an element: S = V·I* = P + jQ</div>' +
      '<p>"V1 a b 10 30" is a 10 V source at +30° with its positive terminal on node a. "I1 a b 2m 0" drives 2 mA from node a through the source into node b. The phase is optional and defaults to 0°. All sources share the one frequency. Linear steady state only: no coupled inductors or dependent sources. Lines starting with * or # are ignored.</p>'
  });

  const WAVES = {
    sine: ['Sine', Math.SQRT1_2, 2 / Math.PI, 2],
    square: ['Square (bipolar)', 1, 1, 2],
    tri: ['Triangle (bipolar)', 1 / Math.sqrt(3), 0.5, 2],
    saw: ['Sawtooth (bipolar)', 1 / Math.sqrt(3), 0.5, 2],
    half: ['Half-wave rectified sine', 0.5, 1 / Math.PI, 1],
    full: ['Full-wave rectified sine', Math.SQRT1_2, 2 / Math.PI, 1],
    pulse: ['Pulse train (0 to peak)', null, null, 1]
  };
  add({
    id: 'ac-rms', cat: AC,
    title: 'RMS, peak, and average of waveforms',
    desc: 'Convert between peak, peak-to-peak, RMS, and average values for sine, square, triangle, sawtooth, rectified sine, and pulse waveforms.',
    keys: 'root mean square crest factor form factor Vpp Vrms Vp average rectified duty cycle',
    inputs: [
      { k: 'wave', label: 'Waveform', options: Object.keys(WAVES).map(function (k) { return [k, WAVES[k][0]]; }) },
      { k: 'known', label: 'Known value', options: [['pk', 'Peak'], ['pp', 'Peak-to-peak'], ['rms', 'RMS'], ['avg', 'Average']] },
      { k: 'x', label: 'Value', q: 'V', d: 10 },
      { k: 'D', label: 'Duty cycle', d: 25, unit: '%', show: function (v) { return v.wave === 'pulse'; } }
    ],
    compute: function (v) {
      const wv = WAVES[v.wave];
      let rms = wv[1], avg = wv[2];
      const pp = wv[3];
      if (v.wave === 'pulse') {
        if (!(v.D > 0 && v.D <= 100)) return { warn: 'Duty cycle must be above 0% and no more than 100%.' };
        rms = Math.sqrt(v.D / 100); avg = v.D / 100;
      }
      const k = { pk: 1, pp: pp, rms: rms, avg: avg }[v.known], pk = v.x / k;
      const sym = pp === 2;
      return { out: [{ l: 'Peak', v: pk, q: 'V', hi: 1 }, { l: 'Peak-to-peak', v: pk * pp, q: 'V', hi: 1 }, { l: 'RMS', v: pk * rms, q: 'V', hi: 1 },
        { l: sym ? 'Average of the rectified wave' : 'Average (DC value)', v: pk * avg, q: 'V', hi: 1 },
        { l: 'Crest factor (peak / RMS)', v: 1 / rms, unit: '' }, { l: 'Form factor (RMS / average)', v: rms / avg, unit: '' }],
      note: sym ? 'This waveform is symmetric about zero, so its true average is zero. The average shown is of its absolute value, which is what an average-responding meter measures.' : undefined };
    },
    formula: tbl(['Waveform', 'RMS / peak', 'Average / peak', 'Peak-to-peak / peak'], [
      ['Sine', '1/√2 = 0.7071', '2/π = 0.6366 (rectified)', '2'], ['Square', '1', '1 (rectified)', '2'],
      ['Triangle or sawtooth', '1/√3 = 0.5774', '0.5 (rectified)', '2'], ['Half-wave rectified sine', '0.5', '1/π = 0.3183', '1'],
      ['Full-wave rectified sine', '1/√2 = 0.7071', '2/π = 0.6366', '1'], ['Pulse train, duty D', '√D', 'D', '1']], 1) +
      '<p>No DC offset on the bipolar waveforms. With an offset, RMS<sub>total</sub> = √(V<sub>DC</sub>² + V<sub>AC,rms</sub>²).</p>'
  });

  add({
    id: 'ac-power-triangle', cat: AC,
    title: 'Power triangle',
    desc: 'Real, reactive, and apparent power, power factor, and current from any pair of known values.',
    keys: 'real reactive apparent power kW kVA kVAR power factor angle single phase',
    inputs: [
      { k: 'known', label: 'Known values', options: [['PPF', 'Real power and power factor'], ['SPF', 'Apparent power and power factor'], ['QPF', 'Reactive power and power factor'],
        ['PQ', 'Real and reactive power'], ['PS', 'Real and apparent power'], ['VIPF', 'Voltage, current, and power factor']] },
      { k: 'P', label: 'Real power P', q: 'P', d: 8000, show: function (v) { return v.known[0] === 'P'; } },
      { k: 'S', label: 'Apparent power S', q: 'S', d: 10000, show: function (v) { return v.known.indexOf('S') >= 0; } },
      { k: 'Q', label: 'Reactive power Q', q: 'Qr', d: 6000, show: function (v) { return v.known.indexOf('Q') >= 0; } },
      { k: 'pf', label: 'Power factor', d: 0.8, unit: '', show: function (v) { return v.known.indexOf('PF') >= 0; } },
      { k: 'V', label: 'Voltage (RMS)', q: 'V', d: 240 },
      { k: 'I', label: 'Current (RMS)', q: 'I', d: 41.6666666667, show: function (v) { return v.known === 'VIPF'; } }
    ],
    compute: function (v) {
      const k = v.known;
      let P, Q, S;
      if (k.indexOf('PF') >= 0 && !(v.pf > 0 && v.pf <= 1)) return { warn: 'Power factor must be above 0 and no more than 1.' };
      const sn = Math.sqrt(Math.max(0, 1 - v.pf * v.pf));
      if (k === 'PPF') { P = v.P; S = P / v.pf; Q = S * sn; }
      else if (k === 'SPF') { S = v.S; P = S * v.pf; Q = S * sn; }
      else if (k === 'QPF') { if (sn === 0) return { warn: 'At unity power factor there is no reactive power, so Q and PF alone cannot fix the triangle.' }; Q = Math.abs(v.Q); S = Q / sn; P = S * v.pf; }
      else if (k === 'PQ') { P = v.P; Q = Math.abs(v.Q); S = Math.hypot(P, Q); }
      else if (k === 'PS') { if (Math.abs(v.S) < Math.abs(v.P)) return { warn: 'Apparent power cannot be smaller than real power.' }; P = v.P; S = v.S; Q = Math.sqrt(S * S - P * P); }
      else { S = v.V * v.I; P = S * v.pf; Q = S * sn; }
      if (!(S > 0)) return { warn: 'Apparent power must be greater than zero.' };
      const out = [{ l: 'Real power P', v: P, q: 'P', hi: 1 }, { l: 'Reactive power Q', v: Q, q: 'Qr', hi: 1 }, { l: 'Apparent power S', v: S, q: 'S', hi: 1 },
        { l: 'Power factor P/S', v: P / S, unit: '', hi: 1 }, { l: 'Power factor angle', v: deg(Math.acos(Math.min(1, P / S))), unit: '°' }];
      if (v.V > 0) out.push({ l: 'Line current S/V', v: S / v.V, q: 'I' }, { l: 'Load impedance magnitude V²/S', v: v.V * v.V / S, q: 'R' });
      return { out: out };
    },
    formula: '<div class="eq">S² = P² + Q², P = S·cos θ = V·I·cos θ, Q = S·sin θ, PF = cos θ = P/S</div>' +
      '<p>Single phase, RMS values, sinusoidal. Q is shown as a magnitude: it is positive (absorbed) for a lagging, inductive load and negative for a leading, capacitive one.</p>'
  });

  add({
    id: 'ac-pfc', cat: AC,
    title: 'Power factor correction capacitor',
    desc: 'Capacitor size and reactive power needed to raise a single-phase lagging load to a target power factor.',
    keys: 'power factor correction kvar capacitor bank lagging improve',
    inputs: [
      { k: 'P', label: 'Load real power P', q: 'P', d: 10000 },
      { k: 'V', label: 'Line voltage (RMS)', q: 'V', d: 240 },
      { k: 'f', label: 'Frequency', q: 'f', d: 60 },
      { k: 'pf1', label: 'Present power factor (lagging)', d: 0.7, unit: '' },
      { k: 'pf2', label: 'Target power factor', d: 0.95, unit: '' }
    ],
    compute: function (v) {
      if (!(v.P > 0 && v.V > 0 && v.f > 0)) return { warn: 'Power, voltage, and frequency must be greater than zero.' };
      if (!(v.pf1 > 0 && v.pf1 <= 1 && v.pf2 > 0 && v.pf2 <= 1)) return { warn: 'Power factors must be above 0 and no more than 1.' };
      if (v.pf2 < v.pf1) return { warn: 'The target power factor is below the present one. A capacitor only raises a lagging power factor.' };
      const Q1 = v.P * Math.tan(Math.acos(v.pf1)), Q2 = v.P * Math.tan(Math.acos(v.pf2)), Qc = Q1 - Q2;
      return { out: [{ l: 'Capacitor reactive power Q<sub>C</sub>', v: Qc, q: 'Qr', hi: 1 }, { l: 'Capacitance', v: Qc / (PI2 * v.f * v.V * v.V), q: 'C', hi: 1 },
        { l: 'Reactive power before', v: Q1, q: 'Qr' }, { l: 'Reactive power after', v: Q2, q: 'Qr' },
        { l: 'Apparent power before', v: v.P / v.pf1, q: 'S' }, { l: 'Apparent power after', v: v.P / v.pf2, q: 'S' },
        { l: 'Line current before', v: v.P / v.pf1 / v.V, q: 'I' }, { l: 'Line current after', v: v.P / v.pf2 / v.V, q: 'I' },
        { l: 'Current reduction', v: 100 * (1 - v.pf1 / v.pf2), unit: '%' }] };
    },
    formula: '<div class="eq">Q<sub>C</sub> = P·(tan θ₁ − tan θ₂), with θ = cos⁻¹(PF)</div>' +
      '<div class="eq">C = Q<sub>C</sub> / (2πf·V²)</div>' +
      '<p>Single phase, with the capacitor across the load. The real power does not change. For a three-phase bank, use the per-phase voltage and one third of the total Q<sub>C</sub> for each capacitor.</p>'
  });

  add({
    id: 'ac-maxpower', cat: AC,
    title: 'Maximum power transfer (AC)',
    desc: 'Power delivered to a complex load from a source with complex impedance, and the load that draws the most power.',
    keys: 'conjugate match impedance matching load power mismatch loss reflection',
    inputs: [
      { k: 'V', label: 'Source (Thevenin) voltage, RMS', q: 'V', d: 10 },
      { k: 'Rs', label: 'Source resistance R<sub>s</sub>', q: 'R', d: 50 },
      { k: 'Xs', label: 'Source reactance X<sub>s</sub> (negative if capacitive)', q: 'R', d: 30 },
      { k: 'RL', label: 'Load resistance R<sub>L</sub>', q: 'R', d: 50 },
      { k: 'XL', label: 'Load reactance X<sub>L</sub> (negative if capacitive)', q: 'R', d: -30 }
    ],
    compute: function (v) {
      if (!(v.Rs > 0) || v.RL < 0) return { warn: 'The source resistance must be greater than zero and the load resistance cannot be negative.' };
      const den = Math.pow(v.Rs + v.RL, 2) + Math.pow(v.Xs + v.XL, 2);
      const P = v.V * v.V * v.RL / den, Pmax = v.V * v.V / (4 * v.Rs), Rbest = Math.hypot(v.Rs, v.Xs);
      const g = EE.cabs(EE.cdiv(cx(v.RL - v.Rs, v.XL + v.Xs), cx(v.RL + v.Rs, v.XL + v.Xs)));
      const out = [{ l: 'Power in the load', v: P, q: 'P', hi: 1 }, { l: 'Load current', v: v.V / Math.sqrt(den), q: 'I' },
        { l: 'Maximum available power (conjugate match)', v: Pmax, q: 'P', hi: 1 },
        { l: 'Conjugate-matched load', t: EE.cfmt(cx(v.Rs, -v.Xs), 'Ω') },
        { l: 'Share of available power delivered', v: 100 * P / Pmax, unit: '%' }];
      if (P > 0) out.push({ l: 'Mismatch loss', v: 10 * Math.log10(Pmax / P), unit: 'dB' });
      out.push({ l: 'Power-wave reflection coefficient |Γ|', v: g, unit: '' },
        { l: 'Best purely resistive load |Z<sub>s</sub>|', v: Rbest, q: 'R' },
        { l: 'Power into that resistive load', v: v.V * v.V * Rbest / (Math.pow(v.Rs + Rbest, 2) + v.Xs * v.Xs), q: 'P' });
      return { out: out };
    },
    formula: '<div class="eq">P<sub>L</sub> = V²·R<sub>L</sub> / [(R<sub>s</sub> + R<sub>L</sub>)² + (X<sub>s</sub> + X<sub>L</sub>)²]</div>' +
      '<div class="eq">Maximum when Z<sub>L</sub> = Z<sub>s</sub>*: P<sub>max</sub> = V² / (4R<sub>s</sub>)</div>' +
      '<div class="eq">If the load must be a pure resistance: R<sub>L</sub> = |Z<sub>s</sub>| = √(R<sub>s</sub>² + X<sub>s</sub>²)</div>' +
      '<p>V is RMS. Γ = (Z<sub>L</sub> − Z<sub>s</sub>*) / (Z<sub>L</sub> + Z<sub>s</sub>) and the delivered share of power is 1 − |Γ|².</p>'
  });

  add({
    id: 'ac-ser-par', cat: AC,
    title: 'Series-parallel impedance conversion',
    desc: 'Convert a series R + jX into the equivalent parallel R and X at one frequency, or the reverse.',
    keys: 'equivalent circuit Rs Xs Rp Xp Q factor matching network L-match',
    inputs: [
      { k: 'dir', label: 'Convert', options: [['s2p', 'Series to parallel'], ['p2s', 'Parallel to series']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 10 },
      { k: 'X', label: 'Reactance X (negative if capacitive)', q: 'R', d: 20 },
      { k: 'f', label: 'Frequency (to size the L or C)', q: 'f', d: 1e6 }
    ],
    compute: function (v) {
      if (!(v.R > 0) || v.X === 0) return { warn: 'R must be greater than zero and X cannot be zero.' };
      let Q, R2, X2;
      if (v.dir === 's2p') { Q = Math.abs(v.X) / v.R; R2 = v.R * (1 + Q * Q); X2 = v.X * (1 + 1 / (Q * Q)); }
      else { Q = v.R / Math.abs(v.X); R2 = v.R / (1 + Q * Q); X2 = v.X * Q * Q / (1 + Q * Q); }
      const to = v.dir === 's2p' ? 'parallel' : 'series', from = v.dir === 's2p' ? 'series' : 'parallel';
      const out = [{ l: 'Q', v: Q, unit: '' }, { l: 'Equivalent ' + to + ' resistance', v: R2, q: 'R', hi: 1 }, { l: 'Equivalent ' + to + ' reactance', v: X2, q: 'R', hi: 1 }];
      if (v.f > 0) {
        const w = PI2 * v.f, part = function (X) { return X > 0 ? { n: 'inductance', v: X / w, q: 'L' } : { n: 'capacitance', v: 1 / (w * -X), q: 'C' }; };
        const a = part(v.X), b = part(X2);
        out.push({ l: 'Original ' + from + ' ' + a.n, v: a.v, q: a.q }, { l: 'Equivalent ' + to + ' ' + b.n, v: b.v, q: b.q });
      }
      return { out: out };
    },
    formula: '<div class="eq">Q = |X<sub>s</sub>| / R<sub>s</sub> = R<sub>p</sub> / |X<sub>p</sub>|</div>' +
      '<div class="eq">R<sub>p</sub> = R<sub>s</sub>(1 + Q²), X<sub>p</sub> = X<sub>s</sub>(1 + 1/Q²)</div>' +
      '<div class="eq">R<sub>s</sub> = R<sub>p</sub> / (1 + Q²), X<sub>s</sub> = X<sub>p</sub>·Q² / (1 + Q²)</div>' +
      '<p>The two forms have the same impedance only at the one frequency. The reactance keeps its sign.</p>'
  });

  add({
    id: 'ac-coupled', cat: AC,
    title: 'Mutual inductance and coupled coils',
    desc: 'Mutual inductance from the coupling coefficient (or the reverse) and the total inductance of two coupled coils in series or parallel.',
    keys: 'coupling coefficient k M series aiding opposing transformer dot convention',
    inputs: [
      { k: 'mode', label: 'Known', options: [['k', 'Coupling coefficient k'], ['M', 'Mutual inductance M']] },
      { k: 'L1', label: 'Inductance L₁', q: 'L', d: 0.004 },
      { k: 'L2', label: 'Inductance L₂', q: 'L', d: 0.009 },
      { k: 'k', label: 'Coupling coefficient k', d: 0.5, unit: '', show: function (v) { return v.mode === 'k'; } },
      { k: 'M', label: 'Mutual inductance M', q: 'L', d: 0.003, show: function (v) { return v.mode === 'M'; } }
    ],
    compute: function (v) {
      if (!(v.L1 > 0 && v.L2 > 0)) return { warn: 'L₁ and L₂ must be greater than zero.' };
      const g = Math.sqrt(v.L1 * v.L2), M = v.mode === 'k' ? v.k * g : v.M, k = M / g;
      if (!(k >= 0 && k <= 1 + 1e-12)) return { warn: 'The coupling coefficient must be between 0 and 1, so M cannot exceed √(L₁L₂) = ' + EE.q(g, 'L') + '.' };
      const num2 = v.L1 * v.L2 - M * M;
      return { out: finite([{ l: 'Mutual inductance M', v: M, q: 'L', hi: 1 }, { l: 'Coupling coefficient k', v: k, unit: '', hi: 1 },
        { l: 'Series aiding, L₁ + L₂ + 2M', v: v.L1 + v.L2 + 2 * M, q: 'L' }, { l: 'Series opposing, L₁ + L₂ − 2M', v: v.L1 + v.L2 - 2 * M, q: 'L' },
        { l: 'Parallel aiding', v: num2 / (v.L1 + v.L2 - 2 * M), q: 'L' }, { l: 'Parallel opposing', v: num2 / (v.L1 + v.L2 + 2 * M), q: 'L' },
        { l: 'Turns ratio N₁/N₂ (same core, approximate)', v: Math.sqrt(v.L1 / v.L2), unit: '' }]) };
    },
    formula: '<div class="eq">M = k·√(L₁L₂), 0 ≤ k ≤ 1</div>' +
      '<div class="eq">Series: L = L₁ + L₂ ± 2M</div>' +
      '<div class="eq">Parallel: L = (L₁L₂ − M²) / (L₁ + L₂ ∓ 2M)</div>' +
      '<p>Aiding means the fluxes add (current enters both dotted terminals). To measure M, connect the coils in series both ways: M = (L<sub>aiding</sub> − L<sub>opposing</sub>) / 4.</p>'
  });

  // =====================================================================
  // Passive components
  // =====================================================================

  const COL = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
  const HEX = { black: '#111', brown: '#7b4a12', red: '#d22', orange: '#f80', yellow: '#fd0', green: '#2a2', blue: '#24c', violet: '#82c', grey: '#888', white: '#fff', gold: '#c9a227', silver: '#c0c0c0' };
  const TOL = { brown: 1, red: 2, green: 0.5, blue: 0.25, violet: 0.1, gold: 5, silver: 10 };
  const TCR = { brown: 100, red: 50, orange: 15, yellow: 25, blue: 10, violet: 5 };
  const cap1 = function (s) { return s[0].toUpperCase() + s.slice(1); };
  const sw = function (c) { return '<span style="display:inline-block;width:0.9em;height:0.9em;border:1px solid #888;border-radius:2px;vertical-align:-0.1em;background:' + HEX[c] + '"></span> ' + c; };
  const digitOpts = COL.map(function (c, i) { return [c, cap1(c) + ' (' + i + ')']; });
  const multOpts = COL.map(function (c, i) { return [c, cap1(c) + ' (×10' + (i ? '^' + i : '⁰') + ')']; }).concat([['gold', 'Gold (×0.1)'], ['silver', 'Silver (×0.01)']]);
  const tolOpts = [['gold', 'Gold (±5%)'], ['silver', 'Silver (±10%)'], ['brown', 'Brown (±1%)'], ['red', 'Red (±2%)'], ['green', 'Green (±0.5%)'], ['blue', 'Blue (±0.25%)'], ['violet', 'Violet (±0.1%)']];

  add({
    id: 'pc-color-decode', cat: PC,
    title: 'Resistor color code decoder',
    desc: 'Read a 3, 4, 5, or 6 band resistor: value, tolerance, range, and temperature coefficient.',
    keys: 'colour bands resistor stripes tolerance tempco 4-band 5-band 6-band',
    inputs: [
      { k: 'n', label: 'Number of bands', options: [['4', '4 bands'], ['3', '3 bands (no tolerance band, ±20%)'], ['5', '5 bands'], ['6', '6 bands']] },
      { k: 'd1', label: '1st digit', options: digitOpts, d: 'yellow' },
      { k: 'd2', label: '2nd digit', options: digitOpts, d: 'violet' },
      { k: 'd3', label: '3rd digit', options: digitOpts, d: 'black', show: function (v) { return v.n === '5' || v.n === '6'; } },
      { k: 'm', label: 'Multiplier', options: multOpts, d: 'red' },
      { k: 'tol', label: 'Tolerance', options: tolOpts, d: 'gold', show: function (v) { return v.n !== '3'; } },
      { k: 'tc', label: 'Temperature coefficient', options: Object.keys(TCR).map(function (c) { return [c, cap1(c) + ' (' + TCR[c] + ' ppm/K)']; }), d: 'brown', show: function (v) { return v.n === '6'; } }
    ],
    compute: function (v) {
      const three = v.n === '5' || v.n === '6';
      let dig = COL.indexOf(v.d1) * 10 + COL.indexOf(v.d2);
      if (three) dig = dig * 10 + COL.indexOf(v.d3);
      const exp = v.m === 'gold' ? -1 : (v.m === 'silver' ? -2 : COL.indexOf(v.m));
      const R = dig * Math.pow(10, exp), tol = v.n === '3' ? 20 : TOL[v.tol];
      const bands = [v.d1, v.d2].concat(three ? [v.d3] : []).concat([v.m]).concat(v.n === '3' ? [] : [v.tol]).concat(v.n === '6' ? [v.tc] : []);
      const out = [{ l: 'Bands', t: bands.map(sw).join(', ') }, { l: 'Resistance', v: R, q: 'R', hi: 1 }, { l: 'Tolerance', v: tol, unit: '± %' },
        { l: 'Minimum', v: R * (1 - tol / 100), q: 'R' }, { l: 'Maximum', v: R * (1 + tol / 100), q: 'R' }];
      if (v.n === '6') out.push({ l: 'Temperature coefficient', v: TCR[v.tc], unit: 'ppm/K' });
      const res = { out: out };
      if (v.d1 === 'black' && R > 0) res.note = 'A black first band is unusual. Check that you are reading from the correct end: the tolerance band is usually set apart or wider.';
      if (R === 0) res.note = 'All-zero digits read as 0 Ω. A single black band marks a zero-ohm jumper.';
      return res;
    },
    formula: '<div class="eq">R = (digits) × 10<sup>multiplier</sup></div>' +
      '<p>Digits: black 0, brown 1, red 2, orange 3, yellow 4, green 5, blue 6, violet 7, grey 8, white 9. Gold and silver multipliers are ×0.1 and ×0.01. ' +
      'Four-band parts have two digits; five- and six-band parts have three. The tolerance list here covers the common colors. See the color code reference page for the full table.</p>'
  });

  add({
    id: 'pc-color-encode', cat: PC,
    title: 'Resistor color code encoder',
    desc: 'Find the color bands for a resistance value on a 4 or 5 band resistor.',
    keys: 'colour bands from value resistor stripes lookup',
    inputs: [
      { k: 'R', label: 'Resistance', q: 'R', d: 4700 },
      { k: 'n', label: 'Number of bands', options: [['4', '4 bands (2 digits)'], ['5', '5 bands (3 digits)']] },
      { k: 'tol', label: 'Tolerance', options: tolOpts.map(function (o) { return [o[0], o[1].replace(/^\w+ \(/, '').replace(')', '') + ' (' + o[0] + ')']; }), d: 'gold' }
    ],
    compute: function (v) {
      if (!(v.R > 0)) return { warn: 'Resistance must be greater than zero. A zero-ohm jumper has a single black band.' };
      const nd = v.n === '4' ? 2 : 3;
      let m = Math.floor(Math.log10(v.R) + 1e-12) - (nd - 1), d = Math.round(v.R / Math.pow(10, m));
      if (d >= Math.pow(10, nd)) { d /= 10; m += 1; }
      if (m < -2 || m > 9) return { warn: 'This value is outside the range the color code can show with ' + nd + ' digits.' };
      const ds = String(d).split('').map(function (c) { return COL[Number(c)]; });
      const bands = ds.concat([m === -1 ? 'gold' : (m === -2 ? 'silver' : COL[m])]).concat([v.tol]);
      const enc = d * Math.pow(10, m);
      const res = { out: [{ l: 'Bands', t: bands.map(sw).join(', '), hi: 1 }, { l: 'Value encoded', v: enc, q: 'R' }, { l: 'Tolerance', v: TOL[v.tol], unit: '± %' }] };
      if (Math.abs(enc - v.R) > 1e-9 * v.R) res.note = 'The value was rounded to ' + nd + ' significant digits, which is all this code can show.';
      return res;
    },
    formula: '<p>The value is written as ' + 'two or three significant digits times a power of ten. Each digit and the power of ten get one band, followed by the tolerance band. ' +
      'Not every value is made: use the standard value tool to find the nearest E-series part.</p>'
  });

  // E-series mantissas from 1.00 up to (not including) 10.
  function eseries(n) {
    if (n === 6) return [1.0, 1.5, 2.2, 3.3, 4.7, 6.8];
    if (n === 12) return [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
    if (n === 24) return [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
    const o = [];
    for (let i = 0; i < n; i++) {
      let x = Math.round(100 * Math.pow(10, i / n));
      if (n === 192 && x === 919) x = 920; // the one published E192 value that differs from the formula
      o.push(x / 100);
    }
    return o;
  }
  EE.eseries = eseries;
  const SERIES_OPTS = [['24', 'E24 (5%)'], ['6', 'E6 (20%)'], ['12', 'E12 (10%)'], ['48', 'E48 (2%)'], ['96', 'E96 (1%)'], ['192', 'E192 (0.5% and tighter)']];
  // Sorted standard values from decade 10^lo up to 10^hi.
  function stdValues(n, lo, hi) {
    const m = eseries(n), o = [];
    for (let e = lo; e <= hi; e++) m.forEach(function (x) { o.push(Number((x * Math.pow(10, e)).toPrecision(4))); });
    return o;
  }
  function nearestIn(list, x) {
    let best = list[0];
    for (let i = 1; i < list.length; i++) if (Math.abs(list[i] - x) < Math.abs(best - x)) best = list[i];
    return best;
  }

  add({
    id: 'pc-estd', cat: PC,
    title: 'Nearest standard value (E-series)',
    desc: 'Nearest standard resistor or capacitor value in E6 to E192, plus the best two-part series and parallel combinations for a target.',
    keys: 'preferred values E6 E12 E24 E48 E96 E192 standard resistor closest combination',
    inputs: [
      { k: 'R', label: 'Target value', q: 'R', d: 5000 },
      { k: 'n', label: 'Series', options: SERIES_OPTS }
    ],
    compute: function (v) {
      if (!(v.R > 0)) return { warn: 'The target must be greater than zero.' };
      const n = Number(v.n), e = Math.floor(Math.log10(v.R)), tolr = 1e-9 * v.R;
      const all = stdValues(n, e - 3, e + 3);
      const lower = all.filter(function (x) { return x <= v.R + tolr; }).pop(), higher = all.filter(function (x) { return x >= v.R - tolr; })[0];
      const near = Math.abs(lower - v.R) / lower <= Math.abs(higher - v.R) / higher ? lower : higher;
      const err = function (x) { return 100 * (x - v.R) / v.R; };
      // Series pair: the larger part a is between R/2 and R.
      let bs = null, bp = null;
      all.forEach(function (a) {
        if (a > v.R + tolr) return;
        if (a >= v.R / 2 - tolr) {
          const want = v.R - a;
          const b = want <= tolr ? 0 : nearestIn(all, want);
          const tot = a + b;
          if (!bs || Math.abs(tot - v.R) < Math.abs(bs[2] - v.R) - tolr) bs = [a, b, tot];
        }
      });
      // Parallel pair: the smaller part a is between R and 2R.
      all.forEach(function (a) {
        if (a < v.R - tolr || a > 2 * v.R + tolr) return;
        const inv = 1 / v.R - 1 / a;
        const b = inv <= 1e-12 / v.R ? Infinity : nearestIn(all, 1 / inv);
        const tot = b === Infinity ? a : a * b / (a + b);
        if (!bp || Math.abs(tot - v.R) < Math.abs(bp[2] - v.R) - tolr) bp = [a, b, tot];
      });
      const q = function (x) { return EE.q(x, 'R'); };
      const pe = function (x) { return ' (error ' + fmt(Number(err(x).toFixed(4))) + '%)'; };
      return { out: [{ l: 'Nearest standard value', v: near, q: 'R', hi: 1 }, { l: 'Error of the nearest value', v: err(near), unit: '%' },
        { l: 'Next value at or below', v: lower, q: 'R' }, { l: 'Next value at or above', v: higher, q: 'R' },
        { l: 'Best two in series', t: bs[1] === 0 ? q(bs[0]) + ' alone' : q(bs[0]) + ' + ' + q(bs[1]) + ' = ' + q(bs[2]) + pe(bs[2]) },
        { l: 'Best two in parallel', t: bp[1] === Infinity ? q(bp[0]) + ' alone' : q(bp[0]) + ' ∥ ' + q(bp[1]) + ' = ' + q(bp[2]) + pe(bp[2]) }],
      note: 'The same number series applies to capacitors and inductors: read the answer in your unit. For capacitors the series and parallel roles swap.' };
    },
    formula: '<div class="eq">E48, E96, E192: value<sub>i</sub> = round(10<sup>i/N</sup>, 3 significant digits), i = 0 … N − 1</div>' +
      '<p>E6, E12, and E24 use the historical two-digit values, which differ from the formula in a few places. E192 has one published exception (9.20 instead of 9.19). ' +
      'The pair search tries every standard value within three decades of the target. Combined tolerance is no better than the parts used.</p>'
  });

  add({
    id: 'pc-divider-pair', cat: PC,
    title: 'Standard-value pair for a divider ratio',
    desc: 'The two standard resistors whose divider output comes closest to a target voltage.',
    keys: 'voltage divider E24 E96 standard resistor ratio feedback regulator best pair',
    inputs: [
      { k: 'Vin', label: 'Input voltage V<sub>in</sub>', q: 'V', d: 5 },
      { k: 'Vout', label: 'Target output V<sub>out</sub>', q: 'V', d: 3.3 },
      { k: 'n', label: 'Series', options: SERIES_OPTS },
      { k: 'scale', label: 'Approximate total resistance R₁ + R₂', q: 'R', d: 10000 }
    ],
    compute: function (v) {
      if (!(v.Vin > 0 && v.Vout > 0 && v.Vout < v.Vin)) return { warn: 'Need 0 < V<sub>out</sub> < V<sub>in</sub>.' };
      if (!(v.scale > 0)) return { warn: 'The total resistance must be greater than zero.' };
      const n = Number(v.n), r = v.Vout / v.Vin, m = eseries(n), wide = stdValues(n, -3, 3);
      let best = null;
      m.forEach(function (R2) {
        wide.forEach(function (R1) {
          const e = Math.abs(R2 / (R1 + R2) - r);
          if (!best || e < best[2] - 1e-12) best = [R1, R2, e];
        });
      });
      const sum = best[0] + best[1], k = Math.pow(10, Math.round(Math.log10(v.scale / sum)));
      const R1 = Number((best[0] * k).toPrecision(4)), R2 = Number((best[1] * k).toPrecision(4)), Vo = v.Vin * R2 / (R1 + R2);
      return { out: [{ l: 'Top resistor R₁', v: R1, q: 'R', hi: 1 }, { l: 'Bottom resistor R₂', v: R2, q: 'R', hi: 1 },
        { l: 'Actual output with these values', v: Vo, q: 'V', hi: 1 }, { l: 'Error', v: 100 * (Vo - v.Vout) / v.Vout, unit: '%' },
        { l: 'Divider current', v: v.Vin / (R1 + R2), q: 'I' }],
      note: 'Resistor tolerance adds to this error. With two parts of tolerance t, the worst-case ratio error is about 2t·(1 − V<sub>out</sub>/V<sub>in</sub>).' };
    },
    formula: '<div class="eq">V<sub>out</sub> = V<sub>in</sub>·R₂ / (R₁ + R₂)</div>' +
      '<p>Every pair of standard values across seven decades is tried and the closest ratio wins. Both values are then scaled by a power of ten to land near the total resistance you asked for. No load on the output.</p>'
  });

  const CTOL = { B: '±0.1 pF', C: '±0.25 pF', D: '±0.5 pF', F: '±1%', G: '±2%', J: '±5%', K: '±10%', M: '±20%', Z: '+80% / −20%' };
  const EIA96M = { Z: 0.001, Y: 0.01, R: 0.01, X: 0.1, S: 0.1, A: 1, B: 10, H: 10, C: 100, D: 1000, E: 10000, F: 100000 };
  add({
    id: 'pc-smd', cat: PC,
    title: 'SMD resistor and capacitor code decoder',
    desc: 'Decode the markings on surface-mount resistors (3-digit, 4-digit, R notation, EIA-96) and the 3-digit codes on capacitors.',
    keys: 'surface mount chip resistor marking 103 472 4R7 EIA-96 capacitor code 104 tolerance letter',
    inputs: [
      { k: 'kind', label: 'Component', options: [['R', 'Resistor'], ['C', 'Capacitor']] },
      { k: 'code', label: 'Marking (for example 472, 4702, 4R7, 01C, 104K)', text: true, rows: 1, d: '472' }
    ],
    compute: function (v) {
      const s = String(v.code).trim().toUpperCase().replace(/\s+/g, '');
      if (!s) return { warn: 'Enter the marking printed on the part.' };
      if (v.kind === 'R') {
        let R, how;
        if (/^0+$/.test(s)) { R = 0; how = 'Zero-ohm jumper'; }
        else if (/^\d*R\d*$/.test(s) && s.length > 1) { R = parseFloat(s.replace('R', '.')); how = 'R marks the decimal point'; }
        else if (/^\d{3}$/.test(s)) { R = Number(s.slice(0, 2)) * Math.pow(10, Number(s[2])); how = 'Two digits and a power of ten'; }
        else if (/^\d{4}$/.test(s)) { R = Number(s.slice(0, 3)) * Math.pow(10, Number(s[3])); how = 'Three digits and a power of ten'; }
        else if (/^\d{2}[A-Z]$/.test(s)) {
          const i = Number(s.slice(0, 2)), mult = EIA96M[s[2]];
          if (i < 1 || i > 96 || mult === undefined) return { warn: 'Not a valid EIA-96 code. The number runs from 01 to 96 and the letter is one of Z, Y, R, X, S, A, B, H, C, D, E, F.' };
          R = Number((eseries(96)[i - 1] * 100 * mult).toPrecision(3)); how = 'EIA-96 (1% parts): value number ' + s.slice(0, 2) + ' = ' + Math.round(eseries(96)[i - 1] * 100) + ', letter ' + s[2] + ' = ×' + mult;
        } else return { warn: 'Could not read "' + s + '" as a resistor marking.' };
        if (!isFinite(R)) return { warn: 'Could not read "' + s + '" as a resistor marking.' };
        return { out: [{ l: 'Resistance', v: R, q: 'R', hi: 1 }, { l: 'Code type', t: how }] };
      }
      const m = /^(\d*R?\d*?)([BCDFGJKMZ])?$/.exec(s);
      if (!m || !m[1]) return { warn: 'Could not read "' + s + '" as a capacitor marking.' };
      const body = m[1];
      let pF, how;
      if (body.indexOf('R') >= 0) { pF = parseFloat(body.replace('R', '.')); how = 'R marks the decimal point, in pF'; }
      else if (body.length === 3) {
        const e = Number(body[2]), mult = e === 8 ? 0.01 : (e === 9 ? 0.1 : Math.pow(10, e));
        pF = Number(body.slice(0, 2)) * mult; how = 'Two digits and a multiplier, in pF';
      } else if (body.length <= 2) { pF = Number(body); how = 'Plain value in pF'; }
      else return { warn: 'Capacitor codes have up to three digits. Could not read "' + s + '".' };
      if (!isFinite(pF)) return { warn: 'Could not read "' + s + '" as a capacitor marking.' };
      const out = [{ l: 'Capacitance', v: pF * 1e-12, q: 'C', hi: 1 }, { l: 'In picofarads', v: pF, unit: 'pF' }, { l: 'Code type', t: how }];
      if (m[2]) out.push({ l: 'Tolerance (' + m[2] + ')', t: CTOL[m[2]] });
      return { out: out };
    },
    formula: '<p><strong>Resistors.</strong> Three digits: two significant digits and the number of zeros (472 = 47 × 10² = 4.7 kΩ). Four digits: three significant digits and the number of zeros (4702 = 47 kΩ). ' +
      'An R stands for the decimal point (4R7 = 4.7 Ω, R47 = 0.47 Ω). EIA-96, used on 1% parts in small packages, is a two-digit index into the E96 series (01 = 100, 02 = 102, … 96 = 976) followed by a multiplier letter: ' +
      'Z ×0.001, Y or R ×0.01, X or S ×0.1, A ×1, B or H ×10, C ×100, D ×1,000, E ×10,000, F ×100,000.</p>' +
      '<p><strong>Capacitors.</strong> Three digits give picofarads: two significant digits and the number of zeros (104 = 10 × 10⁴ pF = 100 nF). A third digit of 9 means ×0.1 and 8 means ×0.01. ' +
      'Tolerance letters: B ±0.1 pF, C ±0.25 pF, D ±0.5 pF, F ±1%, G ±2%, J ±5%, K ±10%, M ±20%, Z +80/−20%.</p>' +
      '<p>Most small ceramic chip capacitors carry no marking at all. Manufacturers sometimes use their own codes, so check the datasheet when a marking does not fit.</p>'
  });

  add({
    id: 'pc-cap-geom', cat: PC,
    title: 'Capacitance from geometry',
    desc: 'Capacitance of parallel plates or a coaxial cable from dimensions and the dielectric constant.',
    keys: 'parallel plate capacitor coaxial permittivity dielectric constant area gap epsilon',
    inputs: [
      { k: 'kind', label: 'Geometry', options: [['pp', 'Parallel plates'], ['coax', 'Coaxial cylinders']] },
      { k: 'A', label: 'Plate area A', q: 'area', d: 1e-4, du: 'cm²', show: function (v) { return v.kind === 'pp'; } },
      { k: 'd', label: 'Plate separation d', q: 'len', d: 1e-4, show: function (v) { return v.kind === 'pp'; } },
      { k: 'a', label: 'Inner conductor diameter', q: 'len', d: 0.001, show: function (v) { return v.kind === 'coax'; } },
      { k: 'b', label: 'Outer conductor inside diameter', q: 'len', d: 0.0035, show: function (v) { return v.kind === 'coax'; } },
      { k: 'len', label: 'Length', q: 'len', d: 1, show: function (v) { return v.kind === 'coax'; } },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 1, unit: '' },
      { k: 'V', label: 'Applied voltage (for field and charge)', q: 'V', d: 10 }
    ],
    compute: function (v) {
      if (!(v.er >= 1)) return { warn: 'Relative permittivity must be 1 or more.' };
      if (v.kind === 'pp') {
        if (!(v.A > 0 && v.d > 0)) return { warn: 'Area and separation must be greater than zero.' };
        const C = EPS0 * v.er * v.A / v.d;
        return { out: [{ l: 'Capacitance', v: C, q: 'C', hi: 1 }, { l: 'Electric field V/d', v: v.V / v.d, unit: 'V/m' }, { l: 'Charge Q = CV', v: C * v.V, q: 'Qc' }, { l: 'Stored energy ½CV²', v: 0.5 * C * v.V * v.V, q: 'E' }] };
      }
      if (!(v.a > 0 && v.b > v.a && v.len > 0)) return { warn: 'The outer diameter must be larger than the inner diameter, and the length must be positive.' };
      const C = PI2 * EPS0 * v.er * v.len / Math.log(v.b / v.a);
      return { out: [{ l: 'Capacitance', v: C, q: 'C', hi: 1 }, { l: 'Capacitance per metre', v: C / v.len, unit: 'F/m' },
        { l: 'Peak field at the inner conductor', v: v.V / (v.a / 2 * Math.log(v.b / v.a)), unit: 'V/m' }, { l: 'Charge Q = CV', v: C * v.V, q: 'Qc' }] };
    },
    formula: '<div class="eq">Parallel plates: C = ε₀ε<sub>r</sub>A / d</div>' +
      '<div class="eq">Coaxial: C = 2πε₀ε<sub>r</sub>ℓ / ln(b/a)</div>' +
      '<p>ε₀ = 8.854 × 10⁻¹² F/m. Fringing at the edges is ignored, so the plate formula reads low unless the gap is much smaller than the plate dimensions. See the dielectric reference page for ε<sub>r</sub> values.</p>'
  });

  add({
    id: 'pc-coil', cat: PC,
    title: 'Coil and wire inductance',
    desc: "Inductance of single-layer and multi-layer air-core coils (Wheeler's formulas), an ideal long solenoid, a toroid, or a straight wire.",
    keys: 'air core inductor solenoid wheeler toroid turns winding straight wire inductance coil design',
    inputs: [
      { k: 'kind', label: 'Type', options: [['single', 'Single-layer air-core coil (Wheeler)'], ['multi', 'Multi-layer air-core coil (Wheeler)'], ['sol', 'Long solenoid with a core (ideal)'], ['tor', 'Toroid, rectangular cross-section'], ['wire', 'Straight round wire']] },
      { k: 'N', label: 'Number of turns N', d: 20, unit: '', show: function (v) { return v.kind !== 'wire'; } },
      { k: 'D', label: 'Coil diameter (to the middle of the winding)', q: 'len', d: 0.0254, show: function (v) { return v.kind === 'single' || v.kind === 'multi' || v.kind === 'sol'; } },
      { k: 'len', label: 'Coil length', q: 'len', d: 0.0254, show: function (v) { return v.kind === 'single' || v.kind === 'multi' || v.kind === 'sol'; } },
      { k: 'c', label: 'Winding depth (radial build)', q: 'len', d: 0.005, show: function (v) { return v.kind === 'multi'; } },
      { k: 'od', label: 'Core outside diameter', q: 'len', d: 0.04, show: function (v) { return v.kind === 'tor'; } },
      { k: 'id', label: 'Core inside diameter', q: 'len', d: 0.02, show: function (v) { return v.kind === 'tor'; } },
      { k: 'h', label: 'Core height', q: 'len', d: 0.01, show: function (v) { return v.kind === 'tor'; } },
      { k: 'mur', label: 'Relative permeability of the core μ<sub>r</sub>', d: 1, unit: '', show: function (v) { return v.kind === 'sol' || v.kind === 'tor'; } },
      { k: 'wl', label: 'Wire length', q: 'len', d: 0.1, show: function (v) { return v.kind === 'wire'; } },
      { k: 'wd', label: 'Wire diameter', q: 'len', d: 0.001, show: function (v) { return v.kind === 'wire'; } }
    ],
    compute: function (v) {
      const IN = 0.0254;
      let L, note;
      if (v.kind !== 'wire' && !(v.N > 0)) return { warn: 'The number of turns must be greater than zero.' };
      if (v.kind === 'single') {
        if (!(v.D > 0 && v.len > 0)) return { warn: 'Diameter and length must be greater than zero.' };
        const r = v.D / 2 / IN, l = v.len / IN;
        L = 1e-6 * r * r * v.N * v.N / (9 * r + 10 * l);
        if (v.len < 0.4 * v.D) note = 'This coil is shorter than 0.4 times its diameter, where Wheeler\'s formula loses accuracy.';
      } else if (v.kind === 'multi') {
        if (!(v.D > 0 && v.len > 0 && v.c > 0)) return { warn: 'Diameter, length, and winding depth must be greater than zero.' };
        const a = v.D / 2 / IN, b = v.len / IN, c = v.c / IN;
        L = 1e-6 * 0.8 * a * a * v.N * v.N / (6 * a + 9 * b + 10 * c);
      } else if (v.kind === 'sol') {
        if (!(v.D > 0 && v.len > 0 && v.mur > 0)) return { warn: 'Diameter, length, and permeability must be greater than zero.' };
        L = MU0 * v.mur * v.N * v.N * Math.PI * v.D * v.D / 4 / v.len;
        if (v.len < 5 * v.D) note = 'The ideal formula assumes a coil much longer than its diameter. For a short air-core coil use the Wheeler option, which gives a lower and more realistic value.';
      } else if (v.kind === 'tor') {
        if (!(v.id > 0 && v.od > v.id && v.h > 0 && v.mur > 0)) return { warn: 'The outside diameter must be larger than the inside diameter, and height and permeability must be positive.' };
        L = MU0 * v.mur * v.N * v.N * v.h * Math.log(v.od / v.id) / PI2;
      } else {
        if (!(v.wl > 0 && v.wd > 0)) return { warn: 'Wire length and diameter must be greater than zero.' };
        if (v.wl < 5 * v.wd) return { warn: 'The straight-wire formula needs a wire much longer than its diameter.' };
        L = 2e-7 * v.wl * (Math.log(4 * v.wl / v.wd) - 0.75);
      }
      const out = [{ l: 'Inductance', v: L, q: 'L', hi: 1 }];
      if (v.kind !== 'wire') out.push({ l: 'Inductance per turn squared (A<sub>L</sub>)', v: L / (v.N * v.N) * 1e9, unit: 'nH/turn²' });
      else out.push({ l: 'Inductance per unit length', v: L / v.wl * 1e9, unit: 'nH/m' });
      return { out: out, note: note };
    },
    formula: '<div class="eq">Single layer (Wheeler): L[µH] = r²N² / (9r + 10ℓ), r and ℓ in inches</div>' +
      '<div class="eq">Multi-layer (Wheeler): L[µH] = 0.8a²N² / (6a + 9b + 10c), a = mean radius, b = length, c = winding depth, in inches</div>' +
      '<div class="eq">Long solenoid: L = μ₀μ<sub>r</sub>N²A / ℓ</div>' +
      '<div class="eq">Toroid: L = μ₀μ<sub>r</sub>N²h·ln(OD/ID) / (2π)</div>' +
      '<div class="eq">Straight wire: L = (μ₀ℓ / 2π)·[ln(2ℓ/r) − 3/4]</div>' +
      '<p>Wheeler\'s formulas are approximations, good to about 1% when the coil length is more than 0.4 times its diameter (single layer) and when the three terms in the multi-layer denominator are about equal. ' +
      'The straight-wire formula is the low-frequency value for a wire much longer than its radius. Dimensions are entered in any unit and converted. Real cores saturate and their μ<sub>r</sub> varies with frequency and current.</p>'
  });

  const MATS = {
    cu: ['Copper (annealed)', 1.724e-8, 0.00393], al: ['Aluminum (conductor grade)', 2.82e-8, 0.00403], ag: ['Silver', 1.59e-8, 0.0038],
    au: ['Gold', 2.44e-8, 0.0034], w: ['Tungsten', 5.6e-8, 0.0045], ni: ['Nichrome (typical)', 1.1e-6, 0.0004], x: ['Custom', null, null]
  };
  add({
    id: 'pc-wire-res', cat: PC,
    title: 'Wire resistance',
    desc: 'Resistance of a round wire from material, length, diameter, and temperature, with voltage drop and heating at a given current.',
    keys: 'resistivity conductor copper aluminum temperature coefficient length diameter voltage drop',
    inputs: [
      { k: 'mat', label: 'Material', options: Object.keys(MATS).map(function (k) { return [k, MATS[k][0]]; }) },
      { k: 'rho', label: 'Resistivity at 20°C', q: 'rho', d: 1.724e-8, show: function (v) { return v.mat === 'x'; } },
      { k: 'alpha', label: 'Temperature coefficient α at 20°C', d: 0.00393, unit: '1/°C', show: function (v) { return v.mat === 'x'; } },
      { k: 'L', label: 'Length (one way)', q: 'len', d: 100 },
      { k: 'dia', label: 'Wire diameter', q: 'len', d: 0.001 },
      { k: 'T', label: 'Conductor temperature', d: 20, unit: '°C' },
      { k: 'I', label: 'Current', q: 'I', d: 1 }
    ],
    compute: function (v) {
      const m = MATS[v.mat], rho = v.mat === 'x' ? v.rho : m[1], al = v.mat === 'x' ? v.alpha : m[2];
      if (!(rho > 0 && v.L > 0 && v.dia > 0)) return { warn: 'Resistivity, length, and diameter must be greater than zero.' };
      const A = Math.PI * v.dia * v.dia / 4, R20 = rho * v.L / A, k = 1 + al * (v.T - 20);
      if (!(k > 0)) return { warn: 'The linear temperature model gives a negative resistance at this temperature. It only holds near room temperature.' };
      const R = R20 * k;
      return { out: [{ l: 'Cross-section area', v: A * 1e6, unit: 'mm²' }, { l: 'Resistance at 20°C', v: R20, q: 'R' }, { l: 'Resistance at temperature', v: R, q: 'R', hi: 1 },
        { l: 'Resistance per metre', v: R / v.L, unit: 'Ω/m' }, { l: 'Voltage drop at this current', v: R * v.I, q: 'V' }, { l: 'Power lost in the wire', v: R * v.I * v.I, q: 'P' }],
      note: 'For a two-wire circuit, enter the out-and-back length (twice the run).' };
    },
    formula: '<div class="eq">R = ρL / A, A = πd²/4</div>' +
      '<div class="eq">R(T) = R₂₀·[1 + α(T − 20°C)]</div>' +
      '<p>Solid round wire at DC. Stranded wire of the same nominal size has slightly less metal. At high frequency the skin effect raises the resistance. Resistivities are typical handbook values at 20°C.</p>'
  });

  add({
    id: 'pc-thermistor', cat: PC,
    title: 'NTC thermistor',
    desc: 'Temperature from resistance or resistance from temperature using the Beta model, or temperature from the Steinhart-Hart equation.',
    keys: 'NTC beta B25 steinhart hart temperature sensor 10k thermistor',
    inputs: [
      { k: 'mode', label: 'Calculate', options: [['r2t', 'Temperature from resistance (Beta)'], ['t2r', 'Resistance from temperature (Beta)'], ['sh', 'Temperature from resistance (Steinhart-Hart)']] },
      { k: 'R0', label: 'Resistance R₀ at T₀', q: 'R', d: 10000, show: function (v) { return v.mode !== 'sh'; } },
      { k: 'T0', label: 'Reference temperature T₀', d: 25, unit: '°C', show: function (v) { return v.mode !== 'sh'; } },
      { k: 'B', label: 'Beta', d: 3950, unit: 'K', show: function (v) { return v.mode !== 'sh'; } },
      { k: 'R', label: 'Measured resistance', q: 'R', d: 5000, show: function (v) { return v.mode !== 't2r'; } },
      { k: 'T', label: 'Temperature', d: 50, unit: '°C', show: function (v) { return v.mode === 't2r'; } },
      { k: 'a', label: 'Steinhart-Hart A', d: 1.129148e-3, unit: '', show: function (v) { return v.mode === 'sh'; } },
      { k: 'b', label: 'Steinhart-Hart B', d: 2.34125e-4, unit: '', show: function (v) { return v.mode === 'sh'; } },
      { k: 'c', label: 'Steinhart-Hart C', d: 8.76741e-8, unit: '', show: function (v) { return v.mode === 'sh'; } }
    ],
    compute: function (v) {
      const K0 = 273.15, tout = function (Tk) {
        return [{ l: 'Temperature', v: Tk - K0, unit: '°C', hi: 1 }, { l: 'Temperature in kelvin', v: Tk, unit: 'K' }, { l: 'Temperature in Fahrenheit', v: (Tk - K0) * 1.8 + 32, unit: '°F' }];
      };
      if (v.mode === 'sh') {
        if (!(v.R > 0)) return { warn: 'Resistance must be greater than zero.' };
        const ln = Math.log(v.R), inv = v.a + v.b * ln + v.c * ln * ln * ln;
        if (!(inv > 0)) return { warn: 'These coefficients give a non-physical temperature at this resistance.' };
        return { out: tout(1 / inv) };
      }
      if (!(v.R0 > 0 && v.B > 0 && v.T0 > -K0)) return { warn: 'R₀ and Beta must be greater than zero.' };
      if (v.mode === 'r2t') {
        if (!(v.R > 0)) return { warn: 'Resistance must be greater than zero.' };
        const inv = 1 / (v.T0 + K0) + Math.log(v.R / v.R0) / v.B;
        if (!(inv > 0)) return { warn: 'This resistance is outside the range the Beta model can represent.' };
        return { out: tout(1 / inv) };
      }
      if (!(v.T > -K0)) return { warn: 'Temperature must be above absolute zero.' };
      const R = v.R0 * Math.exp(v.B * (1 / (v.T + K0) - 1 / (v.T0 + K0)));
      return { out: [{ l: 'Resistance', v: R, q: 'R', hi: 1 }, { l: 'Sensitivity dR/dT', v: -R * v.B / Math.pow(v.T + K0, 2), unit: 'Ω/°C' }, { l: 'Temperature coefficient', v: -100 * v.B / Math.pow(v.T + K0, 2), unit: '%/°C' }] };
    },
    formula: '<div class="eq">Beta model: 1/T = 1/T₀ + (1/B)·ln(R/R₀), R = R₀·exp[B(1/T − 1/T₀)]</div>' +
      '<div class="eq">Steinhart-Hart: 1/T = A + B·ln R + C·(ln R)³</div>' +
      '<p>T is in kelvin and R in ohms inside the equations. The Beta model is accurate to about 1°C over a span of 50°C or so around T₀. Steinhart-Hart is better over wide ranges. ' +
      'The default Steinhart-Hart coefficients are example values often quoted for a 10 kΩ NTC. Use the coefficients from your part\'s datasheet.</p>'
  });

  add({
    id: 'pc-bleed', cat: PC,
    title: 'Capacitor discharge (bleeder) resistor',
    desc: 'Resistor needed to discharge a capacitor to a safe voltage in a given time, or the time a given resistor takes.',
    keys: 'bleeder resistor safety discharge time capacitor bank safe voltage',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['R', 'Resistor for a target time'], ['t', 'Time for a given resistor']] },
      { k: 'C', label: 'Capacitance', q: 'C', d: 1e-4 },
      { k: 'V0', label: 'Initial voltage', q: 'V', d: 400 },
      { k: 'Vs', label: 'Safe voltage to reach', q: 'V', d: 50 },
      { k: 't', label: 'Discharge time', q: 't', d: 10, show: function (v) { return v.mode === 'R'; } },
      { k: 'R', label: 'Resistor', q: 'R', d: 47000, show: function (v) { return v.mode === 't'; } }
    ],
    compute: function (v) {
      if (!(v.C > 0)) return { warn: 'Capacitance must be greater than zero.' };
      if (!(v.Vs > 0 && v.V0 > v.Vs)) return { warn: 'The initial voltage must be above the safe voltage, and the safe voltage must be above zero.' };
      const ln = Math.log(v.V0 / v.Vs);
      let R, t;
      if (v.mode === 'R') { if (!(v.t > 0)) return { warn: 'Time must be greater than zero.' }; t = v.t; R = t / (v.C * ln); }
      else { if (!(v.R > 0)) return { warn: 'The resistor must be greater than zero.' }; R = v.R; t = R * v.C * ln; }
      return { out: [v.mode === 'R' ? { l: 'Resistor (maximum value)', v: R, q: 'R', hi: 1 } : { l: 'Time to reach the safe voltage', v: t, q: 't', hi: 1 },
        { l: 'Time constant RC', v: R * v.C, q: 't' }, { l: 'Peak power in the resistor', v: v.V0 * v.V0 / R, q: 'P', hi: 1 },
        { l: 'Peak current', v: v.V0 / R, q: 'I' }, { l: 'Energy stored at the start', v: 0.5 * v.C * v.V0 * v.V0, q: 'E' }],
      note: 'A bleeder that stays connected dissipates the peak power all the time the supply is on, so rate it for that. Check the resistor\'s voltage rating as well as its power rating.' };
    },
    formula: '<div class="eq">V(t) = V₀·e<sup>−t/RC</sup>, t = RC·ln(V₀/V<sub>safe</sub>), R = t / [C·ln(V₀/V<sub>safe</sub>)]</div>' +
      '<div class="eq">P<sub>peak</sub> = V₀² / R, W = ½CV₀²</div>' +
      '<p>Always confirm a capacitor is discharged with a meter before touching it. This is a calculation aid, not a safety procedure.</p>'
  });

  add({
    id: 'pc-esr', cat: PC,
    title: 'Capacitor ESR, dissipation factor, and ripple heating',
    desc: 'Relate ESR, dissipation factor (tan δ), and Q at a frequency, and find the power a ripple current dissipates in the capacitor.',
    keys: 'equivalent series resistance tan delta loss tangent Q ripple current electrolytic heating',
    inputs: [
      { k: 'mode', label: 'Known', options: [['esr', 'ESR'], ['df', 'Dissipation factor (tan δ)']] },
      { k: 'C', label: 'Capacitance', q: 'C', d: 1e-4 },
      { k: 'f', label: 'Frequency', q: 'f', d: 120 },
      { k: 'esr', label: 'ESR', q: 'R', d: 0.1, show: function (v) { return v.mode === 'esr'; } },
      { k: 'df', label: 'Dissipation factor tan δ', d: 0.02, unit: '', show: function (v) { return v.mode === 'df'; } },
      { k: 'I', label: 'Ripple current (RMS)', q: 'I', d: 2 },
      { k: 'rth', label: 'Thermal resistance to ambient (0 to skip)', d: 0, unit: '°C/W' }
    ],
    compute: function (v) {
      if (!(v.C > 0 && v.f > 0)) return { warn: 'Capacitance and frequency must be greater than zero.' };
      const Xc = 1 / (PI2 * v.f * v.C);
      const esr = v.mode === 'esr' ? v.esr : v.df * Xc;
      if (!(esr >= 0)) return { warn: 'ESR and dissipation factor cannot be negative.' };
      const df = esr / Xc, P = v.I * v.I * esr;
      const out = [{ l: 'Capacitive reactance X<sub>C</sub>', v: Xc, q: 'R' }, { l: 'ESR', v: esr, q: 'R', hi: 1 }, { l: 'Dissipation factor tan δ', v: df, unit: '', hi: 1 },
        { l: 'Dissipation factor', v: df * 100, unit: '%' }, { l: 'Loss angle δ', v: deg(Math.atan(df)), unit: '°' }];
      if (df > 0) out.push({ l: 'Quality factor Q = 1/tan δ', v: 1 / df, unit: '' });
      out.push({ l: 'Impedance magnitude', v: Math.hypot(esr, Xc), q: 'R' }, { l: 'Power dissipated by the ripple current', v: P, q: 'P', hi: 1 },
        { l: 'Ripple voltage across the capacitor (RMS)', v: v.I * Math.hypot(esr, Xc), q: 'V' });
      if (v.rth > 0) out.push({ l: 'Temperature rise', v: P * v.rth, unit: '°C' });
      return { out: out };
    },
    formula: '<div class="eq">tan δ = ESR / X<sub>C</sub> = ESR·2πfC, Q = 1 / tan δ</div>' +
      '<div class="eq">P = I<sub>rms</sub>²·ESR, ΔT = P·R<sub>th</sub></div>' +
      '<p>Series model of a capacitor: ideal C in series with ESR. ESR changes with frequency and temperature, so use the datasheet value at your ripple frequency. Series inductance (ESL) is ignored.</p>'
  });

  add({
    id: 'pc-derate', cat: PC,
    title: 'Resistor power derating',
    desc: 'Allowed power for a resistor at an elevated ambient temperature using a linear derating curve, with a check against the actual dissipation.',
    keys: 'derating curve ambient temperature rated power resistor wattage margin',
    inputs: [
      { k: 'Pr', label: 'Rated power', q: 'P', d: 0.25 },
      { k: 'Ta', label: 'Ambient temperature', d: 100, unit: '°C' },
      { k: 'Td', label: 'Derating starts at', d: 70, unit: '°C' },
      { k: 'Tm', label: 'Zero-power temperature', d: 155, unit: '°C' },
      { k: 'P', label: 'Actual dissipation', q: 'P', d: 0.1 }
    ],
    compute: function (v) {
      if (!(v.Pr > 0) || !(v.Tm > v.Td)) return { warn: 'Rated power must be positive and the zero-power temperature must be above the derating start.' };
      const frac = v.Ta <= v.Td ? 1 : Math.max(0, (v.Tm - v.Ta) / (v.Tm - v.Td)), Pa = v.Pr * frac;
      const res = { out: [{ l: 'Derating factor', v: frac * 100, unit: '%' }, { l: 'Allowed power at this temperature', v: Pa, q: 'P', hi: 1 },
        { l: 'Actual dissipation as a share of the allowed power', v: Pa > 0 ? 100 * v.P / Pa : Infinity, unit: '%' }] };
      if (Pa === 0) { res.out.pop(); res.warn = 'The ambient temperature is at or above the zero-power temperature. The resistor cannot dissipate any power here.'; }
      else if (v.P > Pa) res.warn = 'The actual dissipation is above the derated limit. Use a larger resistor or lower the temperature.';
      else if (v.P > 0.5 * Pa) res.note = 'Within the limit. Many designers keep dissipation at or below half of the derated power for long life.';
      return res;
    },
    formula: '<div class="eq">P<sub>allowed</sub> = P<sub>rated</sub> for T<sub>a</sub> ≤ T<sub>d</sub></div>' +
      '<div class="eq">P<sub>allowed</sub> = P<sub>rated</sub>·(T<sub>max</sub> − T<sub>a</sub>) / (T<sub>max</sub> − T<sub>d</sub>) above T<sub>d</sub></div>' +
      '<p>The defaults (full power to 70°C, zero at 155°C) are typical of thick-film chip and metal-film resistors, not a rule. Read both temperatures from the derating curve in your part\'s datasheet.</p>'
  });

  // =====================================================================
  // General
  // =====================================================================

  function cf(x) {
    if (typeof x !== 'number' || !isFinite(x)) return '—';
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a >= 1e9 || a < 1e-4) return Number(x.toPrecision(7)).toExponential().replace('e+', 'e');
    return String(Number(x.toPrecision(7)));
  }
  const lin = function (cat, name, f) { return { cat: cat, name: name, to: function (x) { return x * f; }, from: function (b) { return b / f; } }; };
  const C0 = 299792458, QE = 1.602176634e-19;
  const UC = [
    lin('Energy', 'J', 1), lin('Energy', 'kJ', 1e3), lin('Energy', 'Wh', 3600), lin('Energy', 'kWh', 3.6e6), lin('Energy', 'eV', QE),
    lin('Energy', 'cal (thermochemical)', 4.184), lin('Energy', 'BTU', 1055.056), lin('Energy', 'ft·lbf', 1.3558179483),
    lin('Power', 'W', 1), lin('Power', 'mW', 1e-3), lin('Power', 'kW', 1e3), lin('Power', 'hp (mechanical)', 745.69987158), lin('Power', 'BTU/hr', 0.29307107),
    { cat: 'Power', name: 'dBm', to: function (x) { return Math.pow(10, x / 10) / 1000; }, from: function (b) { return 10 * Math.log10(b * 1000); } },
    { cat: 'Power', name: 'dBW', to: function (x) { return Math.pow(10, x / 10); }, from: function (b) { return 10 * Math.log10(b); } },
    lin('Charge', 'C', 1), lin('Charge', 'mC', 1e-3), lin('Charge', 'µC', 1e-6), lin('Charge', 'mAh', 3.6), lin('Charge', 'Ah', 3600), lin('Charge', 'elementary charges', QE),
    lin('Magnetic flux density', 'T', 1), lin('Magnetic flux density', 'mT', 1e-3), lin('Magnetic flux density', 'µT', 1e-6), lin('Magnetic flux density', 'gauss', 1e-4),
    lin('Magnetic field strength', 'A/m', 1), lin('Magnetic field strength', 'oersted', 1000 / (4 * Math.PI)),
    lin('Magnetic flux', 'Wb', 1), lin('Magnetic flux', 'mWb', 1e-3), lin('Magnetic flux', 'maxwell', 1e-8),
    { cat: 'Temperature', name: '°C', to: function (x) { return x + 273.15; }, from: function (k) { return k - 273.15; } },
    { cat: 'Temperature', name: '°F', to: function (x) { return (x - 32) / 1.8 + 273.15; }, from: function (k) { return (k - 273.15) * 1.8 + 32; } },
    { cat: 'Temperature', name: 'K', to: function (x) { return x; }, from: function (k) { return k; } },
    lin('Length', 'm', 1), lin('Length', 'mm', 1e-3), lin('Length', 'µm', 1e-6), lin('Length', 'cm', 1e-2), lin('Length', 'km', 1e3),
    lin('Length', 'mil (0.001 in)', 2.54e-5), lin('Length', 'in', 0.0254), lin('Length', 'ft', 0.3048), lin('Length', 'mile', 1609.344),
    lin('Area', 'mm²', 1e-6), lin('Area', 'cm²', 1e-4), lin('Area', 'm²', 1), lin('Area', 'in²', 6.4516e-4), lin('Area', 'circular mil', 5.067075e-10), lin('Area', 'kcmil', 5.067075e-7),
    lin('Angle', 'degree', 1), lin('Angle', 'radian', 180 / Math.PI), lin('Angle', 'grad', 0.9), lin('Angle', 'turn', 360),
    lin('Frequency', 'Hz', 1), lin('Frequency', 'kHz', 1e3), lin('Frequency', 'MHz', 1e6), lin('Frequency', 'GHz', 1e9), lin('Frequency', 'rad/s', 1 / PI2), lin('Frequency', 'rpm', 1 / 60),
    { cat: 'Frequency', name: 'period in s', to: function (x) { return 1 / x; }, from: function (b) { return 1 / b; } },
    { cat: 'Frequency', name: 'period in ms', to: function (x) { return 1000 / x; }, from: function (b) { return 1000 / b; } },
    { cat: 'Frequency', name: 'period in µs', to: function (x) { return 1e6 / x; }, from: function (b) { return 1e6 / b; } },
    { cat: 'Frequency', name: 'free-space wavelength in m', to: function (x) { return C0 / x; }, from: function (b) { return C0 / b; } }
  ];
  add({
    id: 'gn-convert', cat: GN,
    title: 'Unit converter',
    desc: 'Convert energy, power (including dBm and dBW), charge, magnetic units, temperature, length, area, angle, and frequency or period.',
    keys: 'conversion joule watt-hour eV dBm mAh gauss tesla oersted mil circular mil kcmil celsius fahrenheit period wavelength rad/s rpm',
    inputs: [
      { k: 'from', label: 'Convert from', options: UC.map(function (u, i) { return [String(i), u.cat + ': ' + u.name]; }) },
      { k: 'x', label: 'Value', d: 1, unit: '' }
    ],
    compute: function (v) {
      const u = UC[Number(v.from)], base = u.to(v.x);
      if (!isFinite(base)) return { warn: 'This value cannot be converted (check for a zero frequency or period).' };
      if (u.cat === 'Temperature' && base < 0) return { warn: 'That is below absolute zero.' };
      const out = UC.filter(function (w) { return w.cat === u.cat; }).map(function (w) {
        const y = w.from(base);
        return { l: w.name, t: cf(y), hi: w === u ? 1 : 0 };
      });
      return { out: out, note: u.cat + ' units. The highlighted row is the value you entered.' };
    },
    formula: '<p>Exact definitions are used where they exist: 1 Wh = 3,600 J, 1 eV = 1.602176634 × 10⁻¹⁹ J, 1 in = 25.4 mm, 1 mil = 0.001 in, 1 circular mil = area of a circle 1 mil in diameter = 5.067 × 10⁻⁴ mm², 1 gauss = 10⁻⁴ T, 1 oersted = 1000/(4π) A/m, 1 maxwell = 10⁻⁸ Wb.</p>' +
      '<div class="eq">dBm = 10·log₁₀(P / 1 mW), dBW = 10·log₁₀(P / 1 W)</div>' +
      '<div class="eq">T = 1/f, ω = 2πf, λ = c/f with c = 299,792,458 m/s</div>' +
      '<p>Results are shown to seven significant digits.</p>'
  });

  add({
    id: 'gn-db', cat: GN,
    title: 'Decibel calculator',
    desc: 'Convert between ratios and decibels, and between watts, volts, dBm, dBW, dBV, and dBu.',
    keys: 'dB gain loss power ratio voltage ratio dBm dBW dBV dBu neper',
    inputs: [
      { k: 'from', label: 'Value entered', options: [['pr', 'Power ratio'], ['vr', 'Voltage or current ratio'], ['db', 'Decibels (dB)'], ['w', 'Power in watts'], ['dbm', 'Power in dBm'], ['v', 'Voltage in volts RMS']] },
      { k: 'x', label: 'Value', d: 2, unit: '' },
      { k: 'Z', label: 'Impedance (to relate power and voltage)', q: 'R', d: 50 }
    ],
    compute: function (v) {
      const L = Math.log10;
      if (v.from === 'pr' || v.from === 'vr' || v.from === 'db') {
        let dB;
        if (v.from === 'db') dB = v.x;
        else { if (!(v.x > 0)) return { warn: 'A ratio must be greater than zero.' }; dB = (v.from === 'pr' ? 10 : 20) * L(v.x); }
        return { out: [{ l: 'Decibels', v: dB, unit: 'dB', hi: 1 }, { l: 'Power ratio', v: Math.pow(10, dB / 10), unit: '', hi: 1 },
          { l: 'Voltage or current ratio', v: Math.pow(10, dB / 20), unit: '', hi: 1 }, { l: 'Nepers', v: dB / 8.685889638, unit: 'Np' }] };
      }
      if (!(v.Z > 0)) return { warn: 'Impedance must be greater than zero.' };
      let P;
      if (v.from === 'w') P = v.x; else if (v.from === 'dbm') P = Math.pow(10, v.x / 10) / 1000; else P = v.x * v.x / v.Z;
      if (!(P > 0)) return { warn: 'Power and voltage must be greater than zero to express them in decibels.' };
      const V = Math.sqrt(P * v.Z);
      return { out: [{ l: 'Power', v: P, q: 'P', hi: 1 }, { l: 'Power level in dBm', v: 10 * L(P * 1000), unit: 'dBm', hi: 1 }, { l: 'Power level in dBW', v: 10 * L(P), unit: 'dBW' },
        { l: 'Voltage (RMS) across the impedance', v: V, q: 'V', hi: 1 }, { l: 'Voltage level in dBV', v: 20 * L(V), unit: 'dBV' }, { l: 'Voltage level in dBu', v: 20 * L(V / 0.7745966692), unit: 'dBu' },
        { l: 'Voltage level in dBµV', v: 20 * L(V * 1e6), unit: 'dBµV' }, { l: 'Peak-to-peak voltage of a sine', v: V * 2 * Math.SQRT2, q: 'V' }] };
    },
    formula: '<div class="eq">dB = 10·log₁₀(P₂/P₁) = 20·log₁₀(V₂/V₁)</div>' +
      '<div class="eq">dBm = 10·log₁₀(P / 1 mW), dBW = dBm − 30, dBV = 20·log₁₀(V / 1 V), dBu = 20·log₁₀(V / 0.7746 V)</div>' +
      '<div class="eq">P = V² / Z</div>' +
      '<p>The 20·log form for voltage assumes both voltages are across the same impedance. 0 dBu is the voltage that gives 1 mW in 600 Ω. Handy values: 3 dB is about ×2 in power, 6 dB about ×2 in voltage, 10 dB is ×10 in power, 20 dB is ×10 in voltage.</p>'
  });

  // Gaussian elimination with partial pivoting. Returns { x, det }; x is null when singular.
  function gauss(A, b) {
    const n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    let det = 1;
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-13) return { x: null, det: 0 };
      if (p !== c) { const tmp = M[c]; M[c] = M[p]; M[p] = tmp; det = -det; }
      det *= M[c][c];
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
    return { x: x, det: det };
  }

  add({
    id: 'gn-linsolve', cat: GN,
    title: 'Linear equation solver',
    desc: 'Solve a system of linear equations, such as a set of mesh or node equations, from its augmented matrix.',
    keys: 'simultaneous equations matrix gaussian elimination mesh node determinant',
    inputs: [
      { k: 'm', label: 'Augmented matrix: one equation per line, coefficients then the right-hand side', text: true, rows: 5, d: '2 1 5\n1 3 10' }
    ],
    compute: function (v) {
      const rows = EE.parseTable(v.m), n = rows.length;
      if (!n) return { warn: 'Enter one equation per line.' };
      if (rows.some(function (r) { return r.length !== n + 1 || r.some(function (x) { return !isFinite(x); }); })) {
        return { warn: 'With ' + n + ' equation' + (n === 1 ? '' : 's') + ', each line needs ' + (n + 1) + ' numbers: ' + n + ' coefficient' + (n === 1 ? '' : 's') + ' and the right-hand side.' };
      }
      const g = gauss(rows.map(function (r) { return r.slice(0, n); }), rows.map(function (r) { return r[n]; }));
      if (!g.x) return { warn: 'The equations have no unique solution (the determinant is zero). Two of them may be the same equation or contradict each other.' };
      const out = g.x.map(function (x, i) { return { l: 'x' + (i + 1), v: Math.abs(x) < 1e-13 ? 0 : x, unit: '', hi: 1 }; });
      out.push({ l: 'Determinant of the coefficient matrix', v: g.det, unit: '' });
      return { out: out };
    },
    formula: '<p>Each line is one equation a₁x₁ + a₂x₂ + … + aₙxₙ = b, entered as "a₁ a₂ … aₙ b". The system is solved by Gaussian elimination with partial pivoting.</p>' +
      '<p>Example: 2x₁ + x₂ = 5 and x₁ + 3x₂ = 10 is entered as two lines, "2 1 5" and "1 3 10", and gives x₁ = 1, x₂ = 3. Real numbers only. For phasor circuits use the AC circuit solver.</p>'
  });

  function cplx(z) {
    const s = Math.max(1, Math.abs(z.re), Math.abs(z.im));
    const re = Math.abs(z.re) < 1e-7 * s ? 0 : z.re, im = Math.abs(z.im) < 1e-7 * s ? 0 : z.im;
    if (im === 0) return fmt(re);
    return (re === 0 ? '' : fmt(re) + ' ') + (im < 0 ? '− j' : (re === 0 ? 'j' : '+ j')) + fmt(Math.abs(im));
  }
  add({
    id: 'gn-polyroots', cat: GN,
    title: 'Polynomial roots',
    desc: 'All real and complex roots of a polynomial, for characteristic equations, transfer function poles and zeros, and the like.',
    keys: 'roots characteristic equation poles zeros quadratic cubic quartic complex durand kerner',
    inputs: [
      { k: 'c', label: 'Coefficients, highest power first (for s² + 2s + 5 enter 1 2 5)', text: true, rows: 2, d: '1 2 5' }
    ],
    compute: function (v) {
      let c = EE.parseNums(v.c);
      if (!c.length || c.some(function (x) { return !isFinite(x); })) return { warn: 'Enter the coefficients as numbers separated by spaces or commas.' };
      while (c.length && c[0] === 0) c = c.slice(1);
      const n = c.length - 1;
      if (n < 1) return { warn: 'The polynomial needs degree 1 or higher: enter at least two coefficients with a nonzero leading one.' };
      if (n > 20) return { warn: 'Degree is limited to 20.' };
      const a = c.map(function (x) { return x / c[0]; });
      const P = function (z) { let r = cx(1, 0); for (let i = 1; i <= n; i++) r = EE.cadd(EE.cmul(r, z), cx(a[i], 0)); return r; };
      const rad = 1 + Math.max.apply(null, a.slice(1).map(Math.abs));
      let z = [];
      for (let i = 0; i < n; i++) z.push(EE.cpolar(rad * 0.7, 360 * i / n + 23));
      for (let it = 0; it < 2000; it++) {
        let move = 0;
        z = z.map(function (zi, i) {
          let den = cx(1, 0);
          z.forEach(function (zj, j) { if (j !== i) den = EE.cmul(den, EE.csub(zi, zj)); });
          if (EE.cabs(den) === 0) return EE.cadd(zi, cx(1e-6, 1e-6));
          const d = EE.cdiv(P(zi), den);
          move = Math.max(move, EE.cabs(d));
          return EE.csub(zi, d);
        });
        if (move < 1e-14 * rad) break;
      }
      const tidy = z.map(function (r) {
        const s = Math.max(1, EE.cabs(r));
        return cx(Math.abs(r.re) < 1e-7 * s ? 0 : r.re, Math.abs(r.im) < 1e-7 * s ? 0 : r.im);
      }).sort(function (p, q) { return (p.re - q.re) || (p.im - q.im); });
      const out = tidy.map(function (r, i) { return { l: 'Root ' + (i + 1), t: cplx(r), hi: 1 }; });
      const stable = tidy.every(function (r) { return r.re < 0; });
      out.push({ l: 'All roots in the left half-plane', t: stable ? 'Yes (stable if these are poles)' : 'No' });
      return { out: out, html: tbl(['Root', 'Real part', 'Imaginary part', 'Magnitude', 'Angle (°)'], tidy.map(function (r, i) {
        return [String(i + 1), fmt(r.re), fmt(r.im), fmt(EE.cabs(r)), fmt(EE.carg(r))];
      }), 1) };
    },
    formula: '<p>Roots are found with the Durand-Kerner (Weierstrass) iteration, which refines all n roots at once:</p>' +
      '<div class="eq">z<sub>i</sub> ← z<sub>i</sub> − p(z<sub>i</sub>) / ∏<sub>j≠i</sub>(z<sub>i</sub> − z<sub>j</sub>)</div>' +
      '<p>Roots with real coefficients come as real values or conjugate pairs. Repeated roots converge slowly, so they may be accurate to only four or five digits. Roots are listed in order of real part.</p>'
  });

  add({
    id: 'gn-tolerance', cat: GN,
    title: 'Tolerance stack-up',
    desc: 'Worst-case and statistical (RSS) tolerance of a sum of parts, or of a two-resistor divider ratio.',
    keys: 'worst case root sum square RSS tolerance analysis resistor divider error budget',
    inputs: [
      { k: 'mode', label: 'Analyze', options: [['sum', 'Sum of the values (series resistors, error budget)'], ['div', 'Divider ratio R₂/(R₁ + R₂) from the first two lines']] },
      { k: 'list', label: 'One part per line: nominal value, then tolerance in percent', text: true, rows: 4, d: '10000 1\n4700 1' }
    ],
    compute: function (v) {
      const rows = EE.parseTable(v.list);
      if (!rows.length || rows.some(function (r) { return r.length < 2 || !isFinite(r[0]) || !(r[1] >= 0); })) return { warn: 'Each line needs a nominal value and a tolerance in percent.' };
      if (v.mode === 'sum') {
        const nom = rows.reduce(function (a, r) { return a + r[0]; }, 0);
        const wc = rows.reduce(function (a, r) { return a + Math.abs(r[0]) * r[1] / 100; }, 0);
        const rss = Math.sqrt(rows.reduce(function (a, r) { return a + Math.pow(r[0] * r[1] / 100, 2); }, 0));
        const out = [{ l: 'Nominal total', v: nom, unit: '', hi: 1 }, { l: 'Worst-case deviation', v: wc, unit: '±', hi: 1 }, { l: 'Worst-case minimum', v: nom - wc, unit: '' }, { l: 'Worst-case maximum', v: nom + wc, unit: '' },
          { l: 'RSS deviation', v: rss, unit: '±', hi: 1 }];
        if (nom !== 0) out.push({ l: 'Worst-case tolerance of the total', v: 100 * wc / Math.abs(nom), unit: '± %' }, { l: 'RSS tolerance of the total', v: 100 * rss / Math.abs(nom), unit: '± %' });
        return { out: out };
      }
      if (rows.length < 2 || !(rows[0][0] > 0 && rows[1][0] > 0)) return { warn: 'The divider needs two lines with positive values: R₁ first, then R₂.' };
      const R1 = rows[0][0], R2 = rows[1][0], t1 = rows[0][1] / 100, t2 = rows[1][1] / 100;
      const k = R2 / (R1 + R2), hi = R2 * (1 + t2) / (R1 * (1 - t1) + R2 * (1 + t2)), lo = R2 * (1 - t2) / (R1 * (1 + t1) + R2 * (1 - t2));
      const sens = R1 / (R1 + R2);
      return { out: [{ l: 'Nominal ratio', v: k, unit: '', hi: 1 }, { l: 'Worst-case minimum ratio', v: lo, unit: '' }, { l: 'Worst-case maximum ratio', v: hi, unit: '' },
        { l: 'Worst-case error, low side', v: 100 * (lo - k) / k, unit: '%' }, { l: 'Worst-case error, high side', v: 100 * (hi - k) / k, unit: '%', hi: 1 },
        { l: 'RSS error of the ratio', v: 100 * sens * Math.hypot(t1, t2), unit: '± %', hi: 1 }] };
    },
    formula: '<div class="eq">Worst case: Δ = Σ|x<sub>i</sub>·t<sub>i</sub>|. RSS: Δ = √Σ(x<sub>i</sub>·t<sub>i</sub>)²</div>' +
      '<div class="eq">Divider: k = R₂/(R₁ + R₂), relative sensitivity to either resistor = R₁/(R₁ + R₂)</div>' +
      '<p>Worst case assumes every part sits at its limit in the worst direction. RSS assumes independent random errors and gives the typical spread: if the part tolerances are 3σ limits, so is the RSS result. ' +
      'The divider worst case is computed exactly from the four corner values.</p>'
  });

  // =====================================================================
  // Reference
  // =====================================================================

  add({
    id: 'ref-si', cat: RF,
    title: 'SI prefixes, units, and physical constants',
    desc: 'Metric prefixes, the electrical SI units and how they relate, and the physical constants used in electrical engineering.',
    keys: 'prefix kilo mega micro nano pico constants permittivity permeability electron charge boltzmann planck speed of light',
    html: function () {
      return '<h2>SI prefixes</h2>' + tbl(['Prefix', 'Symbol', 'Factor'], [
        ['tera', 'T', '10¹²'], ['giga', 'G', '10⁹'], ['mega', 'M', '10⁶'], ['kilo', 'k', '10³'], ['(none)', '', '10⁰'],
        ['milli', 'm', '10⁻³'], ['micro', 'µ', '10⁻⁶'], ['nano', 'n', '10⁻⁹'], ['pico', 'p', '10⁻¹²'], ['femto', 'f', '10⁻¹⁵'], ['atto', 'a', '10⁻¹⁸']], 2) +
        '<p class="note">Capacitor shorthand: 1 µF = 1,000 nF = 1,000,000 pF. In netlists "m" is milli and "meg" is mega.</p>' +
        '<h2>Electrical units</h2>' + tbl(['Quantity', 'Unit', 'Symbol', 'In other units'], [
          ['Current', 'ampere', 'A', 'C/s (base unit)'], ['Charge', 'coulomb', 'C', 'A·s'], ['Potential', 'volt', 'V', 'W/A = J/C'],
          ['Resistance', 'ohm', 'Ω', 'V/A'], ['Conductance', 'siemens', 'S', 'A/V = 1/Ω'], ['Capacitance', 'farad', 'F', 'C/V = s/Ω'],
          ['Inductance', 'henry', 'H', 'Wb/A = Ω·s'], ['Power', 'watt', 'W', 'J/s = V·A'], ['Energy', 'joule', 'J', 'W·s = N·m'],
          ['Magnetic flux', 'weber', 'Wb', 'V·s'], ['Magnetic flux density', 'tesla', 'T', 'Wb/m²'], ['Magnetic field strength', 'ampere per metre', 'A/m', ''],
          ['Electric field', 'volt per metre', 'V/m', 'N/C'], ['Frequency', 'hertz', 'Hz', '1/s'], ['Apparent power', 'volt-ampere', 'VA', ''], ['Reactive power', 'volt-ampere reactive', 'var', '']], 4) +
        '<h2>Physical constants</h2>' + tbl(['Constant', 'Symbol', 'Value'], [
          ['Speed of light in vacuum', 'c', '299,792,458 m/s (exact)'], ['Permittivity of free space', 'ε₀', '8.8542 × 10⁻¹² F/m'],
          ['Permeability of free space', 'μ₀', '1.25664 × 10⁻⁶ H/m (4π × 10⁻⁷ to nine digits)'], ['Impedance of free space', 'Z₀ = √(μ₀/ε₀)', '376.73 Ω'],
          ['Elementary charge', 'q or e', '1.602176634 × 10⁻¹⁹ C (exact)'], ['Boltzmann constant', 'k', '1.380649 × 10⁻²³ J/K (exact)'],
          ['Planck constant', 'h', '6.62607015 × 10⁻³⁴ J·s (exact)'], ['Avogadro constant', 'N<sub>A</sub>', '6.02214076 × 10²³ 1/mol (exact)'],
          ['Faraday constant', 'F = N<sub>A</sub>q', '96,485.3 C/mol'], ['Electron mass', 'm<sub>e</sub>', '9.1094 × 10⁻³¹ kg'], ['Proton mass', 'm<sub>p</sub>', '1.6726 × 10⁻²⁷ kg'],
          ['Electron volt', 'eV', '1.602176634 × 10⁻¹⁹ J'], ['Thermal voltage kT/q at 300 K', 'V<sub>T</sub>', '25.85 mV'],
          ['Thermal noise density kT at 290 K', '', '4.00 × 10⁻²¹ W/Hz = −174 dBm/Hz']], 3);
    }
  });

  add({
    id: 'ref-conductors', cat: RF,
    title: 'Resistivity of conductors',
    desc: 'Resistivity, conductivity, and temperature coefficient of common conductor and resistance materials at 20°C.',
    keys: 'resistivity conductivity IACS temperature coefficient copper aluminum silver gold nichrome constantan table',
    html: function () {
      const rows = [['Silver', 1.59e-8, '0.0038'], ['Copper (annealed, 100% IACS)', 1.724e-8, '0.00393'], ['Gold', 2.44e-8, '0.0034'],
        ['Aluminum (pure)', 2.65e-8, '0.0039'], ['Aluminum (conductor grade, about 61% IACS)', 2.82e-8, '0.00403'], ['Tungsten', 5.6e-8, '0.0045'],
        ['Nickel', 6.99e-8, '0.006'], ['Iron', 9.71e-8, '0.005'], ['Platinum', 1.06e-7, '0.0039'], ['Tin', 1.09e-7, '0.0045'], ['Lead', 2.2e-7, '0.0039'],
        ['Manganin', 4.82e-7, 'about 0.00001'], ['Constantan', 4.9e-7, 'about 0.00001'], ['Stainless steel (304, typical)', 7.2e-7, 'about 0.001'], ['Nichrome (typical)', 1.1e-6, '0.0004']];
      return tbl(['Material', 'Resistivity ρ (Ω·m)', 'Resistivity (µΩ·cm)', 'Conductivity σ (S/m)', '% IACS', 'α at 20°C (1/°C)'], rows.map(function (r) {
        return [r[0], r[1].toExponential(2).replace('e-', ' × 10^−'), fmt(r[1] * 1e8), (1 / r[1]).toExponential(2).replace('e+', ' × 10^'), fmt(100 * 1.724e-8 / r[1]), r[2]];
      }), 1) +
        '<p class="note">Typical handbook values at 20°C. Conductivity and % IACS are computed from the resistivity shown. Alloys vary with composition and treatment, so use the supplier\'s figure when it matters. ' +
        'R(T) = R₂₀[1 + α(T − 20)] holds near room temperature.</p>';
    }
  });

  add({
    id: 'ref-dielectrics', cat: RF,
    title: 'Dielectric constants and dielectric strength',
    desc: 'Relative permittivity and approximate breakdown field of common insulating materials.',
    keys: 'relative permittivity dielectric constant breakdown strength insulator FR-4 teflon PTFE mica air table',
    html: function () {
      return tbl(['Material', 'Relative permittivity ε<sub>r</sub>', 'Dielectric strength (MV/m)'], [
        ['Vacuum', '1 (exact)', 'n/a'], ['Air (dry, 1 atm)', '1.0006', '3'], ['PTFE (Teflon)', '2.1', '60'], ['Polypropylene', '2.2', 'varies'],
        ['Polyethylene', '2.25', 'varies'], ['Silicone oil', '2.5', '15'], ['Polystyrene', '2.56', '24'], ['Mylar (PET film)', '3.2', '7'],
        ['Nylon', '3.4', '14'], ['PVC', '3.4', '40'], ['Paper', '3.7', '16'], ['Fused quartz', '3.78', '8'], ['Silicon dioxide (thin film)', '3.9', 'varies'],
        ['FR-4 circuit board (typical, near 1 MHz)', '4.2 to 4.8', 'about 20'], ['Bakelite', '4.9', '24'], ['Mica', '5 to 7', '100 to 200'],
        ['Pyrex glass', '5.6', '14'], ['Neoprene rubber', '6.7', '12'], ['Alumina (ceramic)', '9 to 10', 'varies'], ['Silicon', '11.7', 'n/a (semiconductor)'],
        ['Water (20°C)', '80', 'n/a'], ['Strontium titanate', '233', '8']], 1) +
        '<p class="note">Room-temperature, low-frequency textbook values. Permittivity falls with frequency for many materials, and FR-4 varies with resin content and supplier. ' +
        'Dielectric strength depends heavily on thickness, purity, humidity, and how long the voltage is applied, so treat those figures as rough guides and design with a wide margin. Air at 3 MV/m is 3 kV per millimetre.</p>';
    }
  });

  add({
    id: 'ref-eseries', cat: RF,
    title: 'Standard values (E-series)',
    desc: 'The preferred number series for resistors, capacitors, and inductors: E6, E12, E24, E48, E96, and E192.',
    keys: 'preferred values E6 E12 E24 E48 E96 E192 standard resistor values table IEC 60063',
    html: function () {
      const block = function (n, tol, digits) {
        const m = eseries(n).map(function (x) { return digits === 2 ? x.toFixed(1) : x.toFixed(2); });
        return '<h2>E' + n + ' (' + tol + ')</h2><p class="mono">' + m.join(' &nbsp;') + '</p>';
      };
      return block(6, '±20%', 2) + block(12, '±10%', 2) + block(24, '±5%', 2) + block(48, '±2%', 3) + block(96, '±1%', 3) + block(192, '±0.5% and tighter', 3) +
        '<p class="note">Multiply by any power of ten: 4.7 gives 4.7 Ω, 47 Ω, 470 Ω, 4.7 kΩ, and so on. Each series has N values per decade, spaced by a factor of about 10^(1/N). ' +
        'E48, E96, and E192 here come from that formula rounded to three digits, with the one published E192 exception (9.20). E6, E12, and E24 are the historical two-digit values. E96 contains every E48 value, and E192 contains every E96 value.</p>';
    }
  });

  add({
    id: 'ref-colors', cat: RF,
    title: 'Color codes: resistors and power wiring',
    desc: 'The resistor color code table and the usual conductor colors for AC power wiring in the United States and under IEC rules.',
    keys: 'colour code resistor bands wire color hot neutral ground phase NEC IEC black red blue white green brown grey',
    html: function () {
      const all = COL.concat(['gold', 'silver']);
      const rows = all.map(function (c) {
        const i = COL.indexOf(c);
        return [sw(c), i >= 0 ? String(i) : '', i >= 0 ? '×10' + (i === 0 ? '⁰' : '^' + i) : (c === 'gold' ? '×0.1' : '×0.01'), TOL[c] !== undefined ? '±' + TOL[c] + '%' : '', TCR[c] !== undefined ? String(TCR[c]) : ''];
      });
      return '<h2>Resistor color code</h2>' + tbl(['Color', 'Digit', 'Multiplier', 'Tolerance', 'Tempco (ppm/K)'], rows, 1) +
        '<p class="note">No tolerance band means ±20%. Blank cells are either unused or rare enough that you should confirm them in the part\'s datasheet. A memory aid for the digit order is the rainbow from red to violet, with black and brown before it and grey and white after.</p>' +
        '<h2>AC power wiring, United States</h2>' + tbl(['Conductor', '120/208/240 V systems', '277/480 V systems'], [
          ['Phase A (or the single hot)', 'Black', 'Brown'], ['Phase B (or second hot)', 'Red', 'Orange'], ['Phase C', 'Blue', 'Yellow'],
          ['Neutral (grounded conductor)', 'White', 'Gray'], ['Equipment ground', 'Green, green with yellow stripe, or bare', 'Green, green with yellow stripe, or bare']], 1) +
        '<p class="note">The NEC fixes only some of these: white or gray for the grounded (neutral) conductor, green or bare for equipment ground, and orange for the high leg of a 4-wire delta system. ' +
        'The phase colors shown are common trade practice, not a code rule, and local rules or an existing building may differ.</p>' +
        '<h2>AC power wiring, IEC (Europe and many other regions)</h2>' + tbl(['Conductor', 'Color'], [
          ['Line L1', 'Brown'], ['Line L2', 'Black'], ['Line L3', 'Grey'], ['Neutral N', 'Blue'], ['Protective earth PE', 'Green and yellow']], 1) +
        '<p class="note">Older installations use other schemes (for example red, yellow, and blue phases with a black neutral in older UK wiring). Never rely on color alone: test before you touch.</p>';
    }
  });

  add({
    id: 'ref-formulas', cat: RF,
    title: 'Circuit formula sheet',
    desc: 'The core equations for DC circuits, transients, AC circuits, power, and resonance on one page.',
    keys: 'cheat sheet equations summary ohm kirchhoff time constant impedance resonance power',
    html: function () {
      const eq = function (s) { return '<div class="eq">' + s + '</div>'; };
      return '<h2>DC circuits</h2>' +
        eq('V = IR, P = VI = I²R = V²/R') +
        eq('Series: R = R₁ + R₂ + … &nbsp; Parallel: 1/R = 1/R₁ + 1/R₂ + … &nbsp; Two in parallel: R₁R₂/(R₁ + R₂)') +
        eq('Voltage divider: V<sub>out</sub> = V<sub>in</sub>·R₂/(R₁ + R₂) &nbsp; Current divider: I₁ = I·R₂/(R₁ + R₂)') +
        eq('KCL: currents into a node sum to zero. KVL: voltages around a loop sum to zero.') +
        eq('Thevenin: V<sub>th</sub> = V<sub>oc</sub>, R<sub>th</sub> = V<sub>oc</sub>/I<sub>sc</sub>. Maximum power: R<sub>L</sub> = R<sub>th</sub>, P<sub>max</sub> = V<sub>th</sub>²/(4R<sub>th</sub>)') +
        '<h2>Capacitors and inductors</h2>' +
        eq('i = C·dv/dt, Q = CV, W = ½CV² &nbsp; v = L·di/dt, W = ½LI²') +
        eq('Capacitors: parallel adds, series is reciprocal. Inductors: series adds, parallel is reciprocal.') +
        eq('First order: x(t) = x<sub>∞</sub> + (x₀ − x<sub>∞</sub>)e<sup>−t/τ</sup>, τ = RC or L/R') +
        eq('Second order: ω₀ = 1/√(LC), α = R/(2L) series or 1/(2RC) parallel, ζ = α/ω₀, ω<sub>d</sub> = √(ω₀² − α²)') +
        '<h2>AC circuits</h2>' +
        eq('v(t) = V<sub>p</sub>·cos(ωt + φ), ω = 2πf, T = 1/f, V<sub>rms</sub> = V<sub>p</sub>/√2 for a sine') +
        eq('Z<sub>R</sub> = R, Z<sub>L</sub> = jωL, Z<sub>C</sub> = 1/(jωC) = −j/(ωC)') +
        eq('Series RLC: Z = R + j(ωL − 1/(ωC)), |Z| = √(R² + X²), θ = tan⁻¹(X/R)') +
        eq('Resonance: f₀ = 1/(2π√(LC)), Q = ω₀L/R (series) = R/(ω₀L) (parallel), BW = f₀/Q') +
        '<h2>AC power</h2>' +
        eq('S = V·I* = P + jQ, P = VI·cos θ, Q = VI·sin θ, |S| = VI, PF = cos θ = P/|S|') +
        eq('Balanced three phase: P = √3·V<sub>L</sub>I<sub>L</sub>·cos θ, V<sub>L</sub> = √3·V<sub>φ</sub> (wye), I<sub>L</sub> = √3·I<sub>φ</sub> (delta)') +
        eq('Ideal transformer: V₁/V₂ = N₁/N₂, I₁/I₂ = N₂/N₁, Z<sub>reflected</sub> = (N₁/N₂)²·Z<sub>L</sub>') +
        '<h2>Decibels and filters</h2>' +
        eq('dB = 10·log₁₀(P₂/P₁) = 20·log₁₀(V₂/V₁)') +
        eq('RC or RL first-order cutoff: f<sub>c</sub> = 1/(2πRC) = R/(2πL), where the gain is −3 dB and the phase is ±45°') +
        '<p class="note">RMS values in the power equations. θ is the angle of the voltage minus the angle of the current, positive for an inductive (lagging) load.</p>';
    }
  });
})();
