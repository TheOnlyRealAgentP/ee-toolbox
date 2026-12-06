// Filters, resonance, oscillators, and op-amp circuits.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt, cx = EE.cx;
  const FL = 'Filters and resonance', OP = 'Op-amps';
  const TP = 2 * Math.PI, KB = 1.380649e-23;
  const db = function (x) { return 20 * Math.log10(Math.max(Math.abs(x), 1e-15)); };
  const pos = function () { return Array.prototype.every.call(arguments, function (x) { return x > 0 && isFinite(x); }); };

  // Bode magnitude and phase plots of H(f) (complex) from f1 to f2.
  function bode(H, f1, f2) {
    const xs = EE.logspace(f1, f2, 241);
    let prev = null, off = 0;
    const mag = [], ph = [];
    xs.forEach(function (f) {
      const h = H(f);
      mag.push(Math.max(db(EE.cabs(h)), -160));
      let p = EE.carg(h);
      if (prev !== null) { while (p + off - prev > 180) off -= 360; while (p + off - prev < -180) off += 360; }
      p += off; prev = p; ph.push(p);
    });
    return { xs: xs, logx: 1, line: 1, xlabel: 'Frequency', xq: 'f', series: [{ name: 'Magnitude', unit: 'dB', ys: mag }, { name: 'Phase', unit: '°', ys: ph }] };
  }

  // ------------------------------------------------------------------ filters

  add({
    id: 'fl-rc', cat: FL,
    title: 'RC and RL filters (first order)',
    desc: 'Cutoff frequency of a low-pass or high-pass RC or RL filter, or the part needed for a target cutoff, with gain and phase at any frequency and a Bode plot.',
    keys: 'low pass high pass cutoff corner frequency -3 dB bode passive filter',
    inputs: [
      { k: 'type', label: 'Filter', options: [['rclp', 'RC low-pass (output across C)'], ['rchp', 'RC high-pass (output across R)'], ['rllp', 'RL low-pass (output across R)'], ['rlhp', 'RL high-pass (output across L)']] },
      { k: 'solve', label: 'Solve for', options: [['fc', 'Cutoff frequency from the parts'], ['R', 'Resistor for a target cutoff'], ['X', 'Capacitor or inductor for a target cutoff']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 1000, show: function (v) { return v.solve !== 'R'; } },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-7, show: function (v) { return v.type[1] === 'c' && v.solve !== 'X'; } },
      { k: 'L', label: 'Inductance L', q: 'L', d: 0.1, show: function (v) { return v.type[1] === 'l' && v.solve !== 'X'; } },
      { k: 'fc', label: 'Target cutoff frequency', q: 'f', d: 1000, show: function (v) { return v.solve !== 'fc'; } },
      { k: 'f', label: 'Frequency of interest', q: 'f', d: 5000 }
    ],
    compute: function (v) {
      const rc = v.type[1] === 'c', lp = v.type.slice(2) === 'lp';
      let R = v.R, X = rc ? v.C : v.L, fc;
      if (v.solve === 'fc') { if (!pos(R, X)) return { warn: 'The parts must be greater than zero.' }; fc = rc ? 1 / (TP * R * X) : R / (TP * X); }
      else if (v.solve === 'R') { fc = v.fc; if (!pos(fc, X)) return { warn: 'The cutoff and the reactive part must be greater than zero.' }; R = rc ? 1 / (TP * fc * X) : TP * fc * X; }
      else { fc = v.fc; if (!pos(fc, R)) return { warn: 'The cutoff and the resistor must be greater than zero.' }; X = rc ? 1 / (TP * fc * R) : R / (TP * fc); }
      if (!pos(v.f)) return { warn: 'The frequency of interest must be greater than zero.' };
      const H = function (f) { const x = f / fc; return lp ? EE.cinv(cx(1, x)) : EE.cdiv(cx(0, x), cx(1, x)); };
      const h = H(v.f);
      return { out: [
        { l: 'Cutoff frequency f<sub>c</sub> (−3 dB)', v: fc, q: 'f', hi: 1 },
        { l: 'Resistance R', v: R, q: 'R', hi: v.solve === 'R' ? 1 : 0 },
        rc ? { l: 'Capacitance C', v: X, q: 'C', hi: v.solve === 'X' ? 1 : 0 } : { l: 'Inductance L', v: X, q: 'L', hi: v.solve === 'X' ? 1 : 0 },
        { l: 'Time constant τ', v: 1 / (TP * fc), q: 't' },
        { l: 'Gain at the frequency of interest', v: EE.cabs(h), unit: 'V/V' },
        { l: 'Gain in decibels', v: db(EE.cabs(h)), unit: 'dB', hi: 1 },
        { l: 'Phase shift', v: EE.carg(h), unit: '°' }
      ], diagram: bode(H, fc / 100, fc * 100) };
    },
    formula:
      '<div class="eq">RC: f<sub>c</sub> = 1 / (2πRC). RL: f<sub>c</sub> = R / (2πL)</div>' +
      '<div class="eq">Low-pass: H = 1 / (1 + j·f/f<sub>c</sub>). High-pass: H = (j·f/f<sub>c</sub>) / (1 + j·f/f<sub>c</sub>)</div>' +
      '<p>At the cutoff the gain is 1/√2 (−3.01 dB) and the phase is −45° (low-pass) or +45° (high-pass). Far from the cutoff the slope is 20 dB per decade. The source is assumed ideal and the output unloaded; a load or source resistance shifts the cutoff.</p>'
  });

  add({
    id: 'fl-resonance', cat: FL,
    title: 'Series and parallel resonance',
    desc: 'Resonant frequency, Q, bandwidth, and half-power frequencies of a series or parallel RLC circuit.',
    keys: 'resonant frequency quality factor bandwidth half power tank circuit RLC',
    inputs: [
      { k: 'kind', label: 'Circuit', options: [['s', 'Series RLC'], ['p', 'Parallel RLC (R, L, C all in parallel)']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 10 },
      { k: 'L', label: 'Inductance L', q: 'L', d: 1e-3 },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-7 }
    ],
    compute: function (v) {
      if (!pos(v.R, v.L, v.C)) return { warn: 'R, L, and C must be greater than zero.' };
      const w0 = 1 / Math.sqrt(v.L * v.C), f0 = w0 / TP, Z0 = Math.sqrt(v.L / v.C);
      const Q = v.kind === 's' ? Z0 / v.R : v.R / Z0;
      const a = Math.sqrt(1 + 1 / (4 * Q * Q)), b = 1 / (2 * Q);
      return { out: [
        { l: 'Resonant frequency f₀', v: f0, q: 'f', hi: 1 },
        { l: 'Angular frequency ω₀', v: w0, q: 'w' },
        { l: 'Quality factor Q', v: Q, unit: '', hi: 1 },
        { l: 'Bandwidth f₀/Q', v: f0 / Q, q: 'f', hi: 1 },
        { l: 'Lower half-power frequency f₁', v: f0 * (a - b), q: 'f' },
        { l: 'Upper half-power frequency f₂', v: f0 * (a + b), q: 'f' },
        { l: 'Reactance of L and of C at resonance, √(L/C)', v: Z0, q: 'R' },
        { l: v.kind === 's' ? 'Impedance at resonance (minimum)' : 'Impedance at resonance (maximum)', v: v.R, q: 'R' }
      ], note: v.kind === 's' ? 'At resonance the voltage across L and across C is Q times the source voltage.' : 'At resonance the current circulating in L and C is Q times the source current.' };
    },
    formula:
      '<div class="eq">f₀ = 1 / (2π√(LC))</div>' +
      '<div class="eq">Series: Q = (1/R)·√(L/C) = ω₀L/R. Parallel: Q = R·√(C/L) = R/(ω₀L)</div>' +
      '<div class="eq">BW = f₀/Q, f₁,₂ = f₀·[√(1 + 1/(4Q²)) ∓ 1/(2Q)]</div>' +
      '<p>The parallel case is the ideal one with R, L, and C all across the same two nodes. A real coil has series resistance; convert it to an equivalent parallel resistance R<sub>p</sub> ≈ (ω₀L)²/R<sub>s</sub> first when Q is above about 10.</p>'
  });

  add({
    id: 'fl-lc', cat: FL,
    title: 'LC resonant frequency',
    desc: 'Solve f = 1/(2π√(LC)) for the frequency, the inductor, or the capacitor.',
    keys: 'tank tuned circuit resonance inductor capacitor',
    inputs: [
      { k: 'solve', label: 'Solve for', options: [['f', 'Frequency'], ['L', 'Inductance'], ['C', 'Capacitance']] },
      { k: 'L', label: 'Inductance L', q: 'L', d: 1e-5, show: function (v) { return v.solve !== 'L'; } },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-10, show: function (v) { return v.solve !== 'C'; } },
      { k: 'f', label: 'Frequency f', q: 'f', d: 5e6, show: function (v) { return v.solve !== 'f'; } }
    ],
    compute: function (v) {
      let L = v.L, C = v.C, f = v.f;
      if (v.solve === 'f') { if (!pos(L, C)) return { warn: 'L and C must be greater than zero.' }; f = 1 / (TP * Math.sqrt(L * C)); }
      else if (v.solve === 'L') { if (!pos(f, C)) return { warn: 'f and C must be greater than zero.' }; L = 1 / (Math.pow(TP * f, 2) * C); }
      else { if (!pos(f, L)) return { warn: 'f and L must be greater than zero.' }; C = 1 / (Math.pow(TP * f, 2) * L); }
      return { out: [
        { l: 'Resonant frequency f₀', v: f, q: 'f', hi: v.solve === 'f' ? 1 : 0 },
        { l: 'Inductance L', v: L, q: 'L', hi: v.solve === 'L' ? 1 : 0 },
        { l: 'Capacitance C', v: C, q: 'C', hi: v.solve === 'C' ? 1 : 0 },
        { l: 'Reactance of each part at f₀', v: TP * f * L, q: 'R' }
      ] };
    },
    formula: '<div class="eq">f₀ = 1 / (2π√(LC)), L = 1 / ((2πf₀)²C), C = 1 / ((2πf₀)²L)</div><p>Ideal, lossless parts. Stray capacitance lowers the real resonant frequency.</p>'
  });

  add({
    id: 'fl-rlc-response', cat: FL,
    title: 'RLC band-pass and band-stop response',
    desc: 'Gain and phase of a series RLC band-pass (output across R) or band-stop (output across L and C) filter, with a Bode plot.',
    keys: 'bandpass notch band reject frequency response series RLC',
    inputs: [
      { k: 'type', label: 'Filter', options: [['bp', 'Band-pass (output across R)'], ['bs', 'Band-stop (output across L + C)']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 100 },
      { k: 'L', label: 'Inductance L', q: 'L', d: 0.01 },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-7 },
      { k: 'f', label: 'Frequency of interest', q: 'f', d: 10000 }
    ],
    compute: function (v) {
      if (!pos(v.R, v.L, v.C, v.f)) return { warn: 'R, L, C, and the frequency must be greater than zero.' };
      const f0 = 1 / (TP * Math.sqrt(v.L * v.C)), Q = Math.sqrt(v.L / v.C) / v.R;
      const H = function (f) {
        const w = TP * f, x = cx(0, w * v.L - 1 / (w * v.C)), den = cx(v.R, x.im);
        return v.type === 'bp' ? EE.cdiv(cx(v.R, 0), den) : EE.cdiv(x, den);
      };
      const h = H(v.f);
      return { out: [
        { l: 'Center frequency f₀', v: f0, q: 'f', hi: 1 },
        { l: 'Quality factor Q', v: Q, unit: '' },
        { l: '−3 dB bandwidth R/(2πL)', v: f0 / Q, q: 'f', hi: 1 },
        { l: 'Gain at the frequency of interest', v: EE.cabs(h), unit: 'V/V' },
        { l: 'Gain in decibels', v: db(EE.cabs(h)), unit: 'dB', hi: 1 },
        { l: 'Phase shift', v: EE.carg(h), unit: '°' }
      ], diagram: bode(H, f0 / 30, f0 * 30) };
    },
    formula:
      '<div class="eq">Band-pass: H = R / [R + j(ωL − 1/(ωC))]</div>' +
      '<div class="eq">Band-stop: H = j(ωL − 1/(ωC)) / [R + j(ωL − 1/(ωC))]</div>' +
      '<div class="eq">f₀ = 1 / (2π√(LC)), Q = (1/R)·√(L/C), BW = f₀/Q</div>' +
      '<p>Ideal source and unloaded output. Coil resistance adds to R for the band-pass and keeps the band-stop notch from reaching zero.</p>'
  });

  // Second-order low-pass prototypes: pole frequency over cutoff (k) and Q.
  function proto2(resp, Qc) {
    if (resp === 'butter') return { k: 1, Q: Math.SQRT1_2, name: 'Butterworth' };
    if (resp === 'bessel') return { k: Math.sqrt(3) / Math.sqrt((-3 + Math.sqrt(45)) / 2), Q: 1 / Math.sqrt(3), name: 'Bessel' };
    if (resp === 'custom') return { k: 1, Q: Qc, name: 'Custom Q' };
    const r = { c05: 0.5, c1: 1, c2: 2, c3: 3 }[resp];
    const e = Math.sqrt(Math.pow(10, r / 10) - 1), a = Math.asinh(1 / e) / 2;
    const s = Math.sinh(a) * Math.SQRT1_2, w = Math.cosh(a) * Math.SQRT1_2, w0 = Math.hypot(s, w);
    return { k: w0, Q: w0 / (2 * s), name: 'Chebyshev ' + r + ' dB' };
  }
  const RESP2 = [['butter', 'Butterworth (maximally flat)'], ['bessel', 'Bessel (best step response)'], ['c05', 'Chebyshev, 0.5 dB ripple'], ['c1', 'Chebyshev, 1 dB ripple'],
    ['c2', 'Chebyshev, 2 dB ripple'], ['c3', 'Chebyshev, 3 dB ripple'], ['custom', 'Custom Q']];

  add({
    id: 'fl-sallen-key', cat: FL,
    title: 'Sallen-Key filter design',
    desc: 'Component values for a second-order Sallen-Key low-pass or high-pass stage: unity-gain or equal-component form, Butterworth, Bessel, or Chebyshev.',
    keys: 'active filter second order op-amp low pass high pass butterworth bessel chebyshev VCVS',
    inputs: [
      { k: 'type', label: 'Filter', options: [['lp', 'Low-pass'], ['hp', 'High-pass']] },
      { k: 'topo', label: 'Form', options: [['unity', 'Unity gain (follower)'], ['equal', 'Equal R and equal C, with gain']] },
      { k: 'resp', label: 'Response', options: RESP2 },
      { k: 'Q', label: 'Q', d: 1, unit: '', show: function (v) { return v.resp === 'custom'; } },
      { k: 'fc', label: 'Cutoff frequency', q: 'f', d: 1000 },
      { k: 'Rc', label: 'Chosen resistor R (both equal)', q: 'R', d: 10000, show: function (v) { return v.topo === 'unity' && v.type === 'lp'; } },
      { k: 'Cc', label: 'Chosen capacitor C (both equal)', q: 'C', d: 1e-8, show: function (v) { return !(v.topo === 'unity' && v.type === 'lp'); } },
      { k: 'Ra', label: 'Gain resistor to ground R<sub>a</sub>', q: 'R', d: 10000, show: function (v) { return v.topo === 'equal'; } }
    ],
    compute: function (v) {
      const p = proto2(v.resp, v.Q);
      if (!pos(v.fc, p.Q)) return { warn: 'The cutoff frequency and Q must be greater than zero.' };
      const f0 = v.type === 'lp' ? v.fc * p.k : v.fc / p.k, w0 = TP * f0, Q = p.Q;
      const out = [{ l: 'Response', t: p.name }, { l: 'Pole frequency f₀', v: f0, q: 'f' }, { l: 'Q', v: Q, unit: '' }];
      if (v.topo === 'unity') {
        if (v.type === 'lp') {
          if (!pos(v.Rc)) return { warn: 'The chosen resistor must be greater than zero.' };
          out.push({ l: 'R₁ = R₂', v: v.Rc, q: 'R' }, { l: 'C₁ (feedback, from the R₁-R₂ junction to the output)', v: 2 * Q / (w0 * v.Rc), q: 'C', hi: 1 },
            { l: 'C₂ (from the + input to ground)', v: 1 / (2 * Q * w0 * v.Rc), q: 'C', hi: 1 });
        } else {
          if (!pos(v.Cc)) return { warn: 'The chosen capacitor must be greater than zero.' };
          out.push({ l: 'C₁ = C₂', v: v.Cc, q: 'C' }, { l: 'R₁ (feedback, from the C₁-C₂ junction to the output)', v: 1 / (2 * Q * w0 * v.Cc), q: 'R', hi: 1 },
            { l: 'R₂ (from the + input to ground)', v: 2 * Q / (w0 * v.Cc), q: 'R', hi: 1 });
        }
        out.push({ l: 'Passband gain', v: 1, unit: 'V/V' });
        return { out: out };
      }
      if (!pos(v.Cc, v.Ra)) return { warn: 'The chosen capacitor and gain resistor must be greater than zero.' };
      const K = 3 - 1 / Q;
      if (K < 1) return { warn: 'The equal-component form needs Q of at least 0.5.' };
      out.push({ l: 'C₁ = C₂', v: v.Cc, q: 'C' }, { l: 'R₁ = R₂ = 1/(2πf₀C)', v: 1 / (w0 * v.Cc), q: 'R', hi: 1 },
        { l: 'Passband gain K = 3 − 1/Q', v: K, unit: 'V/V', hi: 1 }, { l: 'Gain in decibels', v: db(K), unit: 'dB' },
        { l: 'R<sub>a</sub> (− input to ground)', v: v.Ra, q: 'R' }, { l: 'R<sub>b</sub> (output to − input) = (K − 1)R<sub>a</sub>', v: (K - 1) * v.Ra, q: 'R', hi: 1 });
      return { out: out, note: K > 2.6 ? 'K is close to 3, where the stage oscillates. Use the unity-gain form or tight-tolerance parts.' : undefined };
    },
    formula:
      '<div class="eq">Unity-gain low-pass (R₁ = R₂ = R): C₁ = 2Q / (ω₀R), C₂ = 1 / (2Qω₀R)</div>' +
      '<div class="eq">Unity-gain high-pass (C₁ = C₂ = C): R₁ = 1 / (2Qω₀C), R₂ = 2Q / (ω₀C)</div>' +
      '<div class="eq">Equal components: R = 1 / (ω₀C), K = 3 − 1/Q = 1 + R<sub>b</sub>/R<sub>a</sub></div>' +
      '<p>ω₀ = 2πf₀. For Butterworth, f₀ equals the −3 dB cutoff and Q = 0.7071. For Bessel, Q = 0.5774 and f₀ = 1.272 times the −3 dB cutoff (low-pass). For Chebyshev the cutoff you enter is the edge of the ripple band, and f₀ and Q come from the pole positions for the chosen ripple. For a high-pass, f₀ is the cutoff divided by the same factor. Ideal op-amp: keep its gain-bandwidth product at least 100 times f₀·Q.</p>'
  });

  add({
    id: 'fl-mfb-bp', cat: FL,
    title: 'Multiple-feedback band-pass filter design',
    desc: 'Resistor values for a single op-amp multiple-feedback band-pass stage from the center frequency, Q, and gain.',
    keys: 'MFB active bandpass op-amp center frequency Deliyannis',
    inputs: [
      { k: 'f0', label: 'Center frequency f₀', q: 'f', d: 1000 },
      { k: 'Q', label: 'Q', d: 5, unit: '' },
      { k: 'A', label: 'Gain at f₀ (magnitude)', d: 2, unit: 'V/V' },
      { k: 'C', label: 'Chosen capacitor C (both equal)', q: 'C', d: 1e-8 }
    ],
    compute: function (v) {
      if (!pos(v.f0, v.Q, v.A, v.C)) return { warn: 'All inputs must be greater than zero.' };
      if (2 * v.Q * v.Q <= v.A) return { warn: 'The gain must be less than 2Q² for this circuit. Lower the gain or raise Q.' };
      const k = TP * v.f0 * v.C;
      return { out: [
        { l: 'R₁ (input resistor)', v: v.Q / (v.A * k), q: 'R', hi: 1 },
        { l: 'R₂ (input node to ground)', v: v.Q / ((2 * v.Q * v.Q - v.A) * k), q: 'R', hi: 1 },
        { l: 'R₃ (feedback resistor)', v: 2 * v.Q / k, q: 'R', hi: 1 },
        { l: '−3 dB bandwidth f₀/Q', v: v.f0 / v.Q, q: 'f' },
        { l: 'Gain in decibels', v: db(v.A), unit: 'dB' }
      ], note: 'The stage inverts. Keep Q under about 20 for a single op-amp, and use an op-amp whose gain-bandwidth product is far above 2Q²·f₀.' };
    },
    formula:
      '<div class="eq">R₁ = Q / (A·2πf₀C), R₂ = Q / [(2Q² − A)·2πf₀C], R₃ = 2Q / (2πf₀C)</div>' +
      '<div class="eq">Gain at f₀ = −R₃ / (2R₁), bandwidth = 1 / (πR₃C)</div>' +
      '<p>Both capacitors equal C. R₁ runs from the input to the summing node, R₂ from that node to ground, one capacitor from the node to the output, the other from the node to the inverting input, and R₃ from the output to the inverting input. Ideal op-amp.</p>'
  });

  // Low-pass prototype element values g1..gn and the load value g(n+1).
  function gvals(resp, n, ripple) {
    const g = [];
    if (resp === 'butter') { for (let k = 1; k <= n; k++) g.push(2 * Math.sin((2 * k - 1) * Math.PI / (2 * n))); return { g: g, gl: 1 }; }
    const beta = Math.log(1 / Math.tanh(ripple / 17.37)), gam = Math.sinh(beta / (2 * n));
    const a = function (k) { return Math.sin((2 * k - 1) * Math.PI / (2 * n)); };
    const b = function (k) { return gam * gam + Math.pow(Math.sin(k * Math.PI / n), 2); };
    g.push(2 * a(1) / gam);
    for (let k = 2; k <= n; k++) g.push(4 * a(k - 1) * a(k) / (b(k - 1) * g[k - 2]));
    return { g: g, gl: n % 2 ? 1 : Math.pow(1 / Math.tanh(beta / 4), 2) };
  }
  function cheb(n, x) { x = Math.abs(x); return x <= 1 ? Math.cos(n * Math.acos(x)) : Math.cosh(n * Math.acosh(x)); }
  // Attenuation in dB at normalized frequency x (x = f/fc for a low-pass).
  function atten(resp, n, ripple, x) {
    if (resp === 'butter') return 10 * Math.log10(1 + Math.pow(x, 2 * n));
    const e2 = Math.pow(10, ripple / 10) - 1, t = cheb(n, x);
    return 10 * Math.log10(1 + e2 * t * t);
  }

  add({
    id: 'fl-ladder', cat: FL,
    title: 'LC ladder filter design (Butterworth and Chebyshev)',
    desc: 'Inductor and capacitor values for a passive low-pass or high-pass LC ladder of order 1 to 9, with the attenuation curve.',
    keys: 'passive LC filter prototype g values RF low pass high pass butterworth chebyshev order',
    inputs: [
      { k: 'resp', label: 'Response', options: [['butter', 'Butterworth'], ['cheby', 'Chebyshev']] },
      { k: 'type', label: 'Filter', options: [['lp', 'Low-pass'], ['hp', 'High-pass']] },
      { k: 'n', label: 'Order (1 to 9)', d: 3, unit: '' },
      { k: 'rip', label: 'Passband ripple', d: 0.5, unit: 'dB', show: function (v) { return v.resp === 'cheby'; } },
      { k: 'fc', label: 'Cutoff frequency', q: 'f', d: 1e6 },
      { k: 'Z0', label: 'Source impedance Z₀', q: 'R', d: 50 },
      { k: 'first', label: 'First element', options: [['shunt', 'Shunt (capacitor for low-pass)'], ['series', 'Series (inductor for low-pass)']] },
      { k: 'f', label: 'Frequency of interest', q: 'f', d: 2e6 }
    ],
    compute: function (v) {
      const n = Math.round(v.n);
      if (!(n >= 1 && n <= 9)) return { warn: 'The order must be a whole number from 1 to 9.' };
      if (!pos(v.fc, v.Z0, v.f)) return { warn: 'Frequencies and impedance must be greater than zero.' };
      if (v.resp === 'cheby' && !(v.rip > 0 && v.rip <= 3)) return { warn: 'Ripple must be greater than 0 and no more than 3 dB.' };
      const G = gvals(v.resp, n, v.rip), wc = TP * v.fc, lp = v.type === 'lp';
      const out = [], rows = [];
      let lastShunt = false;
      G.g.forEach(function (g, i) {
        const shunt = (v.first === 'shunt') === (i % 2 === 0);
        lastShunt = shunt;
        let val, q, name;
        if (lp) { if (shunt) { val = g / (v.Z0 * wc); q = 'C'; name = 'shunt C'; } else { val = g * v.Z0 / wc; q = 'L'; name = 'series L'; } }
        else if (shunt) { val = v.Z0 / (g * wc); q = 'L'; name = 'shunt L'; } else { val = 1 / (g * v.Z0 * wc); q = 'C'; name = 'series C'; }
        out.push({ l: 'Element ' + (i + 1) + ': ' + name, v: val, q: q, hi: 1 });
        rows.push([i + 1, name, g.toFixed(4), EE.q(val, q)]);
      });
      const RL = lastShunt ? v.Z0 * G.gl : v.Z0 / G.gl;
      out.push({ l: 'Load resistance', v: RL, q: 'R' });
      const X = function (f) { return lp ? f / v.fc : v.fc / f; };
      out.push({ l: 'Attenuation at the frequency of interest', v: atten(v.resp, n, v.rip, X(v.f)), unit: 'dB' });
      const xs = EE.logspace(v.fc / 10, v.fc * 10, 241);
      return { out: out, html: EE.tbl(['#', 'Element', 'g value', 'Value'], rows, 2),
        diagram: { xs: xs, logx: 1, line: 1, xlabel: 'Frequency', xq: 'f', series: [{ name: 'Gain', unit: 'dB', ys: xs.map(function (f) { return Math.max(-atten(v.resp, n, v.rip, X(f)), -120); }) }] },
        note: G.gl !== 1 ? 'An even-order Chebyshev ladder needs a load different from the source impedance, as shown. Use an odd order for equal terminations.' : undefined };
    },
    formula:
      '<div class="eq">Butterworth: g<sub>k</sub> = 2·sin[(2k − 1)π / (2n)], load g<sub>n+1</sub> = 1</div>' +
      '<div class="eq">Chebyshev: β = ln[coth(ripple/17.37)], γ = sinh(β/2n), a<sub>k</sub> = sin[(2k − 1)π/(2n)], b<sub>k</sub> = γ² + sin²(kπ/n)</div>' +
      '<div class="eq">g₁ = 2a₁/γ, g<sub>k</sub> = 4a<sub>k−1</sub>a<sub>k</sub> / (b<sub>k−1</sub>g<sub>k−1</sub>), g<sub>n+1</sub> = 1 (n odd) or coth²(β/4) (n even)</div>' +
      '<div class="eq">Low-pass: C = g / (Z₀ω<sub>c</sub>), L = g·Z₀ / ω<sub>c</sub>. High-pass: series C = 1 / (g·Z₀ω<sub>c</sub>), shunt L = Z₀ / (g·ω<sub>c</sub>)</div>' +
      '<div class="eq">Attenuation: 10·log[1 + (f/f<sub>c</sub>)<sup>2n</sup>] (Butterworth), 10·log[1 + ε²T<sub>n</sub>²(f/f<sub>c</sub>)] (Chebyshev), ε² = 10<sup>ripple/10</sup> − 1</div>' +
      '<p>Doubly terminated ladder with ideal, lossless parts. The Butterworth cutoff is the −3 dB point. The Chebyshev cutoff is the edge of the ripple band, not the −3 dB point. For a high-pass, f/f<sub>c</sub> is replaced by f<sub>c</sub>/f.</p>'
  });

  add({
    id: 'fl-order', cat: FL,
    title: 'Filter order for a specification',
    desc: 'Minimum Butterworth and Chebyshev order that meets a passband and stopband attenuation specification.',
    keys: 'order selection passband stopband attenuation butterworth chebyshev specification',
    inputs: [
      { k: 'Ap', label: 'Maximum passband attenuation', d: 1, unit: 'dB' },
      { k: 'As', label: 'Minimum stopband attenuation', d: 40, unit: 'dB' },
      { k: 'fp', label: 'Passband edge frequency', q: 'f', d: 1000 },
      { k: 'fs', label: 'Stopband edge frequency', q: 'f', d: 2000 }
    ],
    compute: function (v) {
      if (!pos(v.Ap, v.As, v.fp, v.fs)) return { warn: 'All inputs must be greater than zero.' };
      if (v.As <= v.Ap) return { warn: 'The stopband attenuation must be larger than the passband attenuation.' };
      if (v.fp === v.fs) return { warn: 'The passband and stopband edges must be different.' };
      const k = Math.max(v.fs / v.fp, v.fp / v.fs), lp = v.fs > v.fp;
      const ratio = (Math.pow(10, v.As / 10) - 1) / (Math.pow(10, v.Ap / 10) - 1);
      const nb = Math.log10(ratio) / (2 * Math.log10(k)), nc = Math.acosh(Math.sqrt(ratio)) / Math.acosh(k);
      const N = Math.ceil(nb - 1e-9), e = Math.pow(Math.pow(10, v.Ap / 10) - 1, 1 / (2 * N));
      return { out: [
        { l: 'Filter type', t: lp ? 'Low-pass' : 'High-pass' },
        { l: 'Butterworth order (exact)', v: nb, unit: '' },
        { l: 'Butterworth order to use', v: N, unit: '', hi: 1 },
        { l: 'Butterworth −3 dB frequency that just meets the passband', v: lp ? v.fp / e : v.fp * e, q: 'f' },
        { l: 'Chebyshev order (exact)', v: nc, unit: '' },
        { l: 'Chebyshev order to use', v: Math.ceil(nc - 1e-9), unit: '', hi: 1 }
      ], note: 'The Chebyshev figure assumes passband ripple equal to the maximum passband attenuation.' };
    },
    formula:
      '<div class="eq">Butterworth: n ≥ log[(10<sup>As/10</sup> − 1) / (10<sup>Ap/10</sup> − 1)] / (2·log k)</div>' +
      '<div class="eq">Chebyshev: n ≥ cosh⁻¹√[(10<sup>As/10</sup> − 1) / (10<sup>Ap/10</sup> − 1)] / cosh⁻¹ k</div>' +
      '<p>k = f<sub>s</sub>/f<sub>p</sub> for a low-pass or f<sub>p</sub>/f<sub>s</sub> for a high-pass. Round the result up to a whole number.</p>'
  });

  add({
    id: 'fl-twin-t', cat: FL,
    title: 'Twin-T notch filter',
    desc: 'Notch frequency of a twin-T network, or the R or C needed for a target notch.',
    keys: 'notch band reject 60 Hz hum twin tee',
    inputs: [
      { k: 'solve', label: 'Solve for', options: [['f', 'Notch frequency'], ['R', 'Resistor'], ['C', 'Capacitor']] },
      { k: 'R', label: 'Series resistors R', q: 'R', d: 10000, show: function (v) { return v.solve !== 'R'; } },
      { k: 'C', label: 'Series capacitors C', q: 'C', d: 1e-8, show: function (v) { return v.solve !== 'C'; } },
      { k: 'f', label: 'Notch frequency', q: 'f', d: 60, show: function (v) { return v.solve !== 'f'; } }
    ],
    compute: function (v) {
      let R = v.R, C = v.C, f = v.f;
      if (v.solve === 'f') { if (!pos(R, C)) return { warn: 'R and C must be greater than zero.' }; f = 1 / (TP * R * C); }
      else if (v.solve === 'R') { if (!pos(f, C)) return { warn: 'f and C must be greater than zero.' }; R = 1 / (TP * f * C); }
      else { if (!pos(f, R)) return { warn: 'f and R must be greater than zero.' }; C = 1 / (TP * f * R); }
      return { out: [
        { l: 'Notch frequency', v: f, q: 'f', hi: 1 },
        { l: 'Two series resistors R', v: R, q: 'R' }, { l: 'Shunt resistor R/2', v: R / 2, q: 'R' },
        { l: 'Two series capacitors C', v: C, q: 'C' }, { l: 'Shunt capacitor 2C', v: 2 * C, q: 'C' }
      ], note: 'The passive twin-T has a Q of only 0.25. Notch depth depends on how well the parts match, so use 1% parts or trim.' };
    },
    formula: '<div class="eq">f<sub>notch</sub> = 1 / (2πRC)</div><p>One T has two resistors R in series with a capacitor 2C from their junction to ground. The other has two capacitors C in series with a resistor R/2 from their junction to ground. The two T networks are in parallel. Ideal source and unloaded output.</p>'
  });

  add({
    id: 'fl-oscillator', cat: FL,
    title: 'Oscillator frequency',
    desc: 'Oscillation frequency and required gain for Wien bridge, RC phase-shift, Colpitts, and Hartley oscillators.',
    keys: 'wien bridge phase shift colpitts hartley sine wave oscillator',
    inputs: [
      { k: 'type', label: 'Oscillator', options: [['wien', 'Wien bridge'], ['ps', 'RC phase-shift (three equal sections)'], ['col', 'Colpitts'], ['har', 'Hartley']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 10000, show: function (v) { return v.type === 'wien' || v.type === 'ps'; } },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-8, show: function (v) { return v.type !== 'col'; } },
      { k: 'L', label: 'Inductance L', q: 'L', d: 1e-4, show: function (v) { return v.type === 'col'; } },
      { k: 'C1', label: 'Capacitor C₁', q: 'C', d: 1e-9, show: function (v) { return v.type === 'col'; } },
      { k: 'C2', label: 'Capacitor C₂', q: 'C', d: 1e-9, show: function (v) { return v.type === 'col'; } },
      { k: 'L1', label: 'Inductor L₁', q: 'L', d: 5e-5, show: function (v) { return v.type === 'har'; } },
      { k: 'L2', label: 'Inductor L₂', q: 'L', d: 5e-5, show: function (v) { return v.type === 'har'; } }
    ],
    compute: function (v) {
      if (v.type === 'wien') {
        if (!pos(v.R, v.C)) return { warn: 'R and C must be greater than zero.' };
        return { out: [{ l: 'Oscillation frequency', v: 1 / (TP * v.R * v.C), q: 'f', hi: 1 }, { l: 'Amplifier gain needed', v: 3, unit: 'V/V' }], note: 'Set the non-inverting gain to 3 (feedback resistor twice the ground resistor) and add amplitude limiting, such as a lamp or diodes.' };
      }
      if (v.type === 'ps') {
        if (!pos(v.R, v.C)) return { warn: 'R and C must be greater than zero.' };
        return { out: [{ l: 'Oscillation frequency', v: 1 / (TP * v.R * v.C * Math.sqrt(6)), q: 'f', hi: 1 }, { l: 'Amplifier gain needed (magnitude)', v: 29, unit: 'V/V' }] };
      }
      if (v.type === 'col') {
        if (!pos(v.L, v.C1, v.C2)) return { warn: 'L, C₁, and C₂ must be greater than zero.' };
        const Ce = v.C1 * v.C2 / (v.C1 + v.C2);
        return { out: [{ l: 'Oscillation frequency', v: 1 / (TP * Math.sqrt(v.L * Ce)), q: 'f', hi: 1 }, { l: 'Series capacitance C₁C₂/(C₁ + C₂)', v: Ce, q: 'C' }] };
      }
      if (!pos(v.C, v.L1, v.L2)) return { warn: 'C, L₁, and L₂ must be greater than zero.' };
      return { out: [{ l: 'Oscillation frequency', v: 1 / (TP * Math.sqrt((v.L1 + v.L2) * v.C)), q: 'f', hi: 1 }, { l: 'Total inductance L₁ + L₂', v: v.L1 + v.L2, q: 'L' }] };
    },
    formula:
      '<div class="eq">Wien bridge: f = 1 / (2πRC), gain = 3</div>' +
      '<div class="eq">RC phase-shift: f = 1 / (2πRC√6), gain = 29</div>' +
      '<div class="eq">Colpitts: f = 1 / (2π√(L·C₁C₂/(C₁ + C₂)))</div>' +
      '<div class="eq">Hartley: f = 1 / (2π√((L₁ + L₂)·C))</div>' +
      '<p>The phase-shift result is for three identical RC sections driving an inverting amplifier whose input does not load the network. The Hartley formula ignores mutual coupling between L₁ and L₂; with coupling M the total is L₁ + L₂ + 2M. Loading by the amplifier shifts the real frequency a little.</p>'
  });

  add({
    id: 'fl-crossover', cat: FL,
    title: 'Speaker crossover (two-way)',
    desc: 'Capacitor and inductor values for a passive two-way loudspeaker crossover.',
    keys: 'audio woofer tweeter linkwitz riley butterworth passive crossover',
    inputs: [
      { k: 'type', label: 'Crossover', options: [['b1', 'First order (6 dB/octave)'], ['b2', 'Second order Butterworth (12 dB/octave)'], ['lr2', 'Second order Linkwitz-Riley (12 dB/octave)']] },
      { k: 'f', label: 'Crossover frequency', q: 'f', d: 2500 },
      { k: 'Zw', label: 'Woofer impedance', q: 'R', d: 8 },
      { k: 'Zt', label: 'Tweeter impedance', q: 'R', d: 8 }
    ],
    compute: function (v) {
      if (!pos(v.f, v.Zw, v.Zt)) return { warn: 'Frequency and impedances must be greater than zero.' };
      const w = TP * v.f;
      if (v.type === 'b1') return { out: [{ l: 'Woofer: series inductor', v: v.Zw / w, q: 'L', hi: 1 }, { l: 'Tweeter: series capacitor', v: 1 / (w * v.Zt), q: 'C', hi: 1 }] };
      const Q = v.type === 'b2' ? Math.SQRT1_2 : 0.5;
      return { out: [
        { l: 'Woofer: series inductor', v: v.Zw / (w * Q), q: 'L', hi: 1 }, { l: 'Woofer: capacitor across the driver', v: Q / (w * v.Zw), q: 'C', hi: 1 },
        { l: 'Tweeter: series capacitor', v: Q / (w * v.Zt), q: 'C', hi: 1 }, { l: 'Tweeter: inductor across the driver', v: v.Zt / (w * Q), q: 'L', hi: 1 }
      ], note: 'With a second-order crossover the two drivers are 180° apart at the crossover frequency, so the tweeter is normally wired with reversed polarity.' };
    },
    formula:
      '<div class="eq">First order: L = Z / (2πf), C = 1 / (2πfZ)</div>' +
      '<div class="eq">Second order: L = Z / (2πf·Q), C = Q / (2πf·Z), with Q = 0.707 (Butterworth) or 0.5 (Linkwitz-Riley)</div>' +
      '<p>Each driver is treated as a pure resistance equal to its nominal impedance. Real drivers have impedance that changes with frequency, so measured results differ unless the impedance is flattened first.</p>'
  });

  function polyval(c, s) { let r = cx(0, 0); c.forEach(function (a) { r = EE.cadd(EE.cmul(r, s), cx(a, 0)); }); return r; }

  add({
    id: 'fl-bode', cat: FL,
    title: 'Bode plot of a transfer function',
    desc: 'Enter numerator and denominator polynomial coefficients of H(s) to get gain and phase at any frequency, the peak, the −3 dB points, and Bode plots.',
    keys: 'frequency response transfer function laplace magnitude phase polynomial gain',
    inputs: [
      { k: 'num', label: 'Numerator coefficients, highest power of s first', text: true, rows: 2, d: '1e6' },
      { k: 'den', label: 'Denominator coefficients, highest power of s first', text: true, rows: 2, d: '1 1000 1e6' },
      { k: 'f1', label: 'Plot from', q: 'f', d: 10 },
      { k: 'f2', label: 'Plot to', q: 'f', d: 10000 },
      { k: 'f', label: 'Frequency of interest', q: 'f', d: 500 }
    ],
    compute: function (v) {
      const n = EE.parseNums(v.num), d = EE.parseNums(v.den);
      if (!n.length || !d.length || n.concat(d).some(function (x) { return !isFinite(x); })) return { warn: 'Enter the coefficients as numbers separated by spaces or commas.' };
      if (d.every(function (x) { return x === 0; }) || n.every(function (x) { return x === 0; })) return { warn: 'The numerator and denominator need at least one coefficient that is not zero.' };
      if (!pos(v.f1, v.f2, v.f) || v.f2 <= v.f1) return { warn: 'Frequencies must be positive, and the plot must end above where it starts.' };
      const H = function (f) { const s = cx(0, TP * f); return EE.cdiv(polyval(n, s), polyval(d, s)); };
      const h = H(v.f), G = function (f) { return db(EE.cabs(H(f))); };
      const out = [{ l: 'Gain at the frequency of interest', v: EE.cabs(h), unit: 'V/V' }, { l: 'Gain in decibels', v: db(EE.cabs(h)), unit: 'dB', hi: 1 }, { l: 'Phase at the frequency of interest', v: EE.carg(h), unit: '°', hi: 1 }];
      if (d[d.length - 1] !== 0) out.push({ l: 'DC gain', v: n[n.length - 1] / d[d.length - 1], unit: 'V/V' });
      const xs = EE.logspace(v.f1, v.f2, 481), gs = xs.map(G);
      let ip = 0;
      gs.forEach(function (g, i) { if (g > gs[ip]) ip = i; });
      // refine the peak by golden-section search between its neighbours
      let lo = Math.log(xs[Math.max(ip - 1, 0)]), hi = Math.log(xs[Math.min(ip + 1, xs.length - 1)]);
      for (let i = 0; i < 60; i++) { const a = lo + (hi - lo) * 0.382, b = lo + (hi - lo) * 0.618; if (G(Math.exp(a)) > G(Math.exp(b))) hi = b; else lo = a; }
      const fpk = Math.exp((lo + hi) / 2);
      let gpk = G(fpk);
      // When the response is still rising at an edge of the plot, measure from the true flat-band gain if there is one.
      if (ip === 0 && d[d.length - 1] !== 0 && n[n.length - 1] !== 0) gpk = Math.max(gpk, db(n[n.length - 1] / d[d.length - 1]));
      if (ip === xs.length - 1 && n.length === d.length && n[0] !== 0 && d[0] !== 0) gpk = Math.max(gpk, db(n[0] / d[0]));
      const target = gpk - 10 * Math.log10(2);
      out.push({ l: 'Peak gain in the plotted range (in decibels)', v: gpk, unit: 'dB' }, { l: 'Frequency of the peak', v: fpk, q: 'f' });
      const cross = function (dir) {
        for (let i = ip; i + dir >= 0 && i + dir < xs.length; i += dir) {
          if (gs[i + dir] < target) return Math.exp(EE.bisect(function (x) { return G(Math.exp(x)) - target; }, Math.log(xs[i]), Math.log(xs[i + dir])));
        }
        return NaN;
      };
      const fl = cross(-1), fh = cross(1);
      out.push(isFinite(fl) ? { l: 'Lower −3 dB frequency (from the peak)', v: fl, q: 'f' } : { l: 'Lower −3 dB frequency (from the peak)', t: 'None in the plotted range' });
      out.push(isFinite(fh) ? { l: 'Upper −3 dB frequency (from the peak)', v: fh, q: 'f' } : { l: 'Upper −3 dB frequency (from the peak)', t: 'None in the plotted range' });
      return { out: out, diagram: bode(H, v.f1, v.f2) };
    },
    formula:
      '<div class="eq">H(s) = (b<sub>m</sub>s<sup>m</sup> + ... + b₁s + b₀) / (a<sub>n</sub>s<sup>n</sup> + ... + a₁s + a₀), evaluated at s = j2πf</div>' +
      '<div class="eq">Gain in dB = 20·log|H|, phase = ∠H</div>' +
      '<p>Coefficients are in rad/s form, as they come from circuit analysis. Example: "1e6" over "1 1000 1e6" is H(s) = 10⁶ / (s² + 1000s + 10⁶), a second-order low-pass with ω₀ = 1000 rad/s and Q = 1. The phase reported at one frequency is between −180° and 180°; the plot is unwrapped. The −3 dB points are measured down from the peak inside the plotted range, or from the DC gain (or the high-frequency gain) when the response is flat at that edge of the plot.</p>'
  });

  // ------------------------------------------------------------------ op-amps

  add({
    id: 'op-gain', cat: OP,
    title: 'Inverting and non-inverting amplifier',
    desc: 'Gain and output voltage of an inverting amplifier, non-inverting amplifier, or voltage follower, or the feedback resistor for a target gain.',
    keys: 'op amp gain closed loop feedback resistor buffer follower',
    inputs: [
      { k: 'cfg', label: 'Configuration', options: [['inv', 'Inverting'], ['non', 'Non-inverting'], ['fol', 'Voltage follower']] },
      { k: 'solve', label: 'Solve for', options: [['G', 'Gain from the resistors'], ['Rf', 'Feedback resistor for a target gain']], show: function (v) { return v.cfg !== 'fol'; } },
      { k: 'R1', label: 'R₁ (input resistor, or resistor to ground)', q: 'R', d: 1000, show: function (v) { return v.cfg !== 'fol'; } },
      { k: 'Rf', label: 'Feedback resistor R<sub>f</sub>', q: 'R', d: 10000, show: function (v) { return v.cfg !== 'fol' && v.solve === 'G'; } },
      { k: 'Gt', label: 'Target gain (magnitude)', d: 10, unit: 'V/V', show: function (v) { return v.cfg !== 'fol' && v.solve === 'Rf'; } },
      { k: 'Vin', label: 'Input voltage', q: 'V', d: 0.1 },
      { k: 'Vs', label: 'Output swing limit (±)', q: 'V', d: 13.5 }
    ],
    compute: function (v) {
      let G = 1, Rf = v.Rf;
      const out = [];
      if (v.cfg !== 'fol') {
        if (!pos(v.R1)) return { warn: 'R₁ must be greater than zero.' };
        if (v.solve === 'Rf') {
          if (!pos(v.Gt)) return { warn: 'The target gain must be greater than zero.' };
          if (v.cfg === 'non' && v.Gt < 1) return { warn: 'A non-inverting amplifier cannot have a gain below 1.' };
          Rf = v.cfg === 'inv' ? v.Gt * v.R1 : (v.Gt - 1) * v.R1;
        } else if (!(Rf >= 0)) return { warn: 'R<sub>f</sub> cannot be negative.' };
        G = v.cfg === 'inv' ? -Rf / v.R1 : 1 + Rf / v.R1;
        out.push({ l: 'Feedback resistor R<sub>f</sub>', v: Rf, q: 'R', hi: v.solve === 'Rf' ? 1 : 0 });
      }
      const ideal = G * v.Vin, lim = Math.abs(v.Vs), clip = lim > 0 && Math.abs(ideal) > lim;
      out.unshift({ l: 'Voltage gain', v: G, unit: 'V/V', hi: 1 }, { l: 'Gain in decibels', v: db(G), unit: 'dB' });
      out.push({ l: 'Output voltage', v: clip ? Math.sign(ideal) * lim : ideal, q: 'V', hi: 1 });
      out.push(v.cfg === 'inv' ? { l: 'Input resistance', v: v.R1, q: 'R' } : { l: 'Input resistance', t: 'Very high (the op-amp input)' });
      if (v.cfg !== 'fol') out.push({ l: 'Noise gain 1 + R<sub>f</sub>/R₁', v: 1 + Rf / v.R1, unit: 'V/V' });
      return { out: out, warn: clip ? 'The ideal output (' + EE.q(ideal, 'V') + ') is beyond the swing limit, so the output clips.' : undefined };
    },
    formula:
      '<div class="eq">Inverting: G = −R<sub>f</sub>/R₁. Non-inverting: G = 1 + R<sub>f</sub>/R₁. Follower: G = 1</div>' +
      '<p>Ideal op-amp with negative feedback: no input current and no voltage between the inputs. For the non-inverting amplifier R₁ runs from the inverting input to ground. The swing limit is how close the output can get to the supply rails; check the datasheet.</p>'
  });

  add({
    id: 'op-summing', cat: OP,
    title: 'Summing amplifier',
    desc: 'Output of an inverting summing amplifier with any number of inputs.',
    keys: 'adder mixer inverting summer weighted sum op amp',
    inputs: [
      { k: 'list', label: 'Inputs: one per line as "volts ohms" (input voltage, then its input resistor)', text: true, rows: 4, d: '1 10000\n2 20000\n-0.5 5000' },
      { k: 'Rf', label: 'Feedback resistor R<sub>f</sub>', q: 'R', d: 10000 }
    ],
    compute: function (v) {
      const rows = EE.parseTable(v.list);
      if (!rows.length || rows.some(function (r) { return r.length !== 2 || !isFinite(r[0]) || !(r[1] > 0); })) return { warn: 'Each line needs a voltage and a positive resistance in ohms.' };
      if (!pos(v.Rf)) return { warn: 'R<sub>f</sub> must be greater than zero.' };
      let sum = 0, g = 0;
      const out = [];
      rows.forEach(function (r, i) { sum += r[0] / r[1]; g += 1 / r[1]; out.push({ l: 'Gain for input ' + (i + 1), v: -v.Rf / r[1], unit: 'V/V' }); });
      out.unshift({ l: 'Output voltage', v: -v.Rf * sum, q: 'V', hi: 1 });
      out.push({ l: 'Current in R<sub>f</sub>', v: sum, q: 'I' }, { l: 'Noise gain', v: 1 + v.Rf * g, unit: 'V/V' });
      return { out: out };
    },
    formula: '<div class="eq">V<sub>out</sub> = −R<sub>f</sub>·(V₁/R₁ + V₂/R₂ + ... + V<sub>n</sub>/R<sub>n</sub>)</div><p>Ideal op-amp. The inverting input is a virtual ground, so the inputs do not interact. With all resistors equal to R<sub>f</sub> the output is the negative of the sum.</p>'
  });

  add({
    id: 'op-diff', cat: OP,
    title: 'Difference amplifier',
    desc: 'Output of a four-resistor difference amplifier, its differential and common-mode gain, and the CMRR set by resistor mismatch.',
    keys: 'differential amplifier subtractor common mode rejection CMRR resistor tolerance',
    inputs: [
      { k: 'R1', label: 'R₁ (V₁ to the − input)', q: 'R', d: 10000 },
      { k: 'R2', label: 'R₂ (feedback, output to the − input)', q: 'R', d: 100000 },
      { k: 'R3', label: 'R₃ (V₂ to the + input)', q: 'R', d: 10000 },
      { k: 'R4', label: 'R₄ (+ input to ground)', q: 'R', d: 100000 },
      { k: 'V1', label: 'V₁ (inverting side)', q: 'V', d: 1 },
      { k: 'V2', label: 'V₂ (non-inverting side)', q: 'V', d: 1.05 },
      { k: 'tol', label: 'Resistor tolerance', d: 1, unit: '%' }
    ],
    compute: function (v) {
      if (!pos(v.R1, v.R2, v.R3, v.R4)) return { warn: 'All four resistors must be greater than zero.' };
      if (v.tol < 0) return { warn: 'Tolerance cannot be negative.' };
      const gm = -v.R2 / v.R1, gp = v.R4 / (v.R3 + v.R4) * (1 + v.R2 / v.R1);
      const Ad = (gp - gm) / 2, Acm = gp + gm;
      const out = [
        { l: 'Output voltage', v: gm * v.V1 + gp * v.V2, q: 'V', hi: 1 },
        { l: 'Differential gain', v: Ad, unit: 'V/V', hi: 1 },
        { l: 'Common-mode gain with these exact values', v: Acm, unit: 'V/V' },
        Math.abs(Acm) < 1e-12 * Math.abs(Ad) ? { l: 'CMRR with these exact values', t: 'Ideal (perfectly matched)' } : { l: 'CMRR with these exact values', v: db(Ad / Acm), unit: 'dB' }
      ];
      if (v.tol > 0) out.push({ l: 'Worst-case CMRR from resistor tolerance', v: db((1 + Math.abs(v.R2 / v.R1)) / (4 * v.tol / 100)), unit: 'dB', hi: 1 });
      out.push({ l: 'Input resistance at V₁ (with V₂ grounded)', v: v.R1, q: 'R' }, { l: 'Input resistance at V₂', v: v.R3 + v.R4, q: 'R' });
      return { out: out };
    },
    formula:
      '<div class="eq">V<sub>out</sub> = −(R₂/R₁)·V₁ + [R₄/(R₃ + R₄)]·(1 + R₂/R₁)·V₂</div>' +
      '<div class="eq">Matched (R₂/R₁ = R₄/R₃): V<sub>out</sub> = (R₂/R₁)·(V₂ − V₁)</div>' +
      '<div class="eq">Worst-case CMRR ≈ (1 + R₂/R₁) / (4t), with t the resistor tolerance as a fraction</div>' +
      '<p>Ideal op-amp. The tolerance formula is the standard approximation for four resistors of the same tolerance at their worst combination; the op-amp\'s own CMRR is not included.</p>'
  });

  add({
    id: 'op-inamp', cat: OP,
    title: 'Instrumentation amplifier (three op-amp)',
    desc: 'Gain and output of the classic three op-amp instrumentation amplifier, or the gain resistor for a target gain.',
    keys: 'in-amp INA gain resistor Rg differential sensor bridge amplifier',
    inputs: [
      { k: 'solve', label: 'Solve for', options: [['G', 'Gain from the resistors'], ['Rg', 'Gain resistor for a target gain']] },
      { k: 'R1', label: 'R₁ (each input-stage feedback resistor)', q: 'R', d: 25000 },
      { k: 'Rg', label: 'Gain resistor R<sub>g</sub>', q: 'R', d: 1000, show: function (v) { return v.solve === 'G'; } },
      { k: 'Gt', label: 'Target gain', d: 100, unit: 'V/V', show: function (v) { return v.solve === 'Rg'; } },
      { k: 'R2', label: 'R₂ (difference-stage input resistors)', q: 'R', d: 10000 },
      { k: 'R3', label: 'R₃ (difference-stage feedback and ground resistors)', q: 'R', d: 10000 },
      { k: 'Vp', label: 'V₊ input', q: 'V', d: 2.51 },
      { k: 'Vn', label: 'V₋ input', q: 'V', d: 2.5 }
    ],
    compute: function (v) {
      if (!pos(v.R1, v.R2, v.R3)) return { warn: 'R₁, R₂, and R₃ must be greater than zero.' };
      const g2 = v.R3 / v.R2;
      let Rg = v.Rg;
      if (v.solve === 'Rg') {
        if (!(v.Gt > g2)) return { warn: 'The target gain must be above the difference-stage gain R₃/R₂ (' + fmt(g2) + ').' };
        Rg = 2 * v.R1 / (v.Gt / g2 - 1);
      } else if (!pos(Rg)) return { warn: 'R<sub>g</sub> must be greater than zero.' };
      const G = (1 + 2 * v.R1 / Rg) * g2;
      return { out: [
        { l: 'Gain', v: G, unit: 'V/V', hi: 1 }, { l: 'Gain in decibels', v: db(G), unit: 'dB' },
        { l: 'Gain resistor R<sub>g</sub>', v: Rg, q: 'R', hi: v.solve === 'Rg' ? 1 : 0 },
        { l: 'First-stage gain 1 + 2R₁/R<sub>g</sub>', v: 1 + 2 * v.R1 / Rg, unit: 'V/V' },
        { l: 'Output voltage (reference pin at 0 V)', v: G * (v.Vp - v.Vn), q: 'V', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">G = (1 + 2R₁/R<sub>g</sub>)·(R₃/R₂), V<sub>out</sub> = G·(V₊ − V₋) + V<sub>ref</sub></div>' +
      '<p>Ideal op-amps and matched resistors. Integrated instrumentation amplifiers use the same structure with fixed internal resistors, so their datasheet gain equation has the form G = 1 + (a fixed resistance)/R<sub>g</sub>. Check that the first-stage outputs stay inside the supply rails for your common-mode voltage.</p>'
  });

  add({
    id: 'op-integrator', cat: OP,
    title: 'Integrator and differentiator',
    desc: 'Gain versus frequency, unity-gain frequency, and output amplitude or ramp rate for an op-amp integrator or differentiator.',
    keys: 'integrator differentiator RC op amp ramp unity gain frequency',
    inputs: [
      { k: 'type', label: 'Circuit', options: [['int', 'Integrator (R input, C feedback)'], ['dif', 'Differentiator (C input, R feedback)']] },
      { k: 'R', label: 'Resistance R', q: 'R', d: 10000 },
      { k: 'C', label: 'Capacitance C', q: 'C', d: 1e-7 },
      { k: 'f', label: 'Signal frequency', q: 'f', d: 1000 },
      { k: 'Vin', label: 'Input amplitude (sine peak, or DC level)', q: 'V', d: 1 }
    ],
    compute: function (v) {
      if (!pos(v.R, v.C, v.f)) return { warn: 'R, C, and the frequency must be greater than zero.' };
      const fu = 1 / (TP * v.R * v.C), isInt = v.type === 'int', g = isInt ? fu / v.f : v.f / fu;
      const out = [
        { l: 'Unity-gain frequency 1/(2πRC)', v: fu, q: 'f', hi: 1 },
        { l: 'Time constant RC', v: v.R * v.C, q: 't' },
        { l: 'Gain magnitude at the signal frequency', v: g, unit: 'V/V' }, { l: 'Gain in decibels', v: db(g), unit: 'dB' },
        { l: 'Phase shift', v: isInt ? 90 : -90, unit: '°' },
        { l: 'Output amplitude for the sine input', v: g * Math.abs(v.Vin), q: 'V', hi: 1 }
      ];
      if (isInt) out.push({ l: 'Output ramp rate for a DC input of that level', v: -v.Vin / (v.R * v.C), unit: 'V/s' });
      else out.push({ l: 'Output for an input ramp of 1 V/s', v: -v.R * v.C, q: 'V' });
      const H = function (f) { return isInt ? cx(0, fu / f) : cx(0, -f / fu); };
      return { out: out, diagram: bode(H, fu / 100, fu * 100),
        note: isInt ? 'A real integrator needs a large resistor across C (or a reset switch) so offset and bias current do not ramp the output into the rail.' : 'A real differentiator needs a small resistor in series with C to limit high-frequency gain and noise.' };
    },
    formula:
      '<div class="eq">Integrator: V<sub>out</sub> = −(1/RC)·∫V<sub>in</sub> dt, H = −1/(j2πfRC), |H| = 1/(2πfRC)</div>' +
      '<div class="eq">Differentiator: V<sub>out</sub> = −RC·dV<sub>in</sub>/dt, H = −j2πfRC, |H| = 2πfRC</div>' +
      '<p>Ideal op-amp. Both circuits invert, which is why the phase is +90° for the integrator and −90° for the differentiator.</p>'
  });

  add({
    id: 'op-schmitt', cat: OP,
    title: 'Comparator with hysteresis (Schmitt trigger)',
    desc: 'Switching thresholds from the resistors, or resistor and reference values for target thresholds, for inverting and non-inverting Schmitt triggers.',
    keys: 'hysteresis comparator threshold trip point positive feedback',
    inputs: [
      { k: 'cfg', label: 'Configuration', options: [['non', 'Non-inverting (signal through R₁ to the + input)'], ['inv', 'Inverting (signal on the − input)']] },
      { k: 'mode', label: 'Solve for', options: [['th', 'Thresholds from the resistors'], ['des', 'R₁ and reference for target thresholds']] },
      { k: 'R1', label: 'R₁', q: 'R', d: 10000, show: function (v) { return v.mode === 'th'; } },
      { k: 'R2', label: 'R₂ (feedback, output to the + input)', q: 'R', d: 100000 },
      { k: 'Vref', label: 'Reference voltage', q: 'V', d: 2.5, show: function (v) { return v.mode === 'th'; } },
      { k: 'VTH', label: 'Target upper threshold', q: 'V', d: 2.75, show: function (v) { return v.mode === 'des'; } },
      { k: 'VTL', label: 'Target lower threshold', q: 'V', d: 2.25, show: function (v) { return v.mode === 'des'; } },
      { k: 'VOH', label: 'Output high level', q: 'V', d: 5 },
      { k: 'VOL', label: 'Output low level', q: 'V', d: 0 }
    ],
    compute: function (v) {
      if (!pos(v.R2)) return { warn: 'R₂ must be greater than zero.' };
      if (!(v.VOH > v.VOL)) return { warn: 'The output high level must be above the output low level.' };
      let R1 = v.R1, Vref = v.Vref, VTH, VTL;
      const sw = v.VOH - v.VOL;
      if (v.mode === 'des') {
        if (!(v.VTH > v.VTL)) return { warn: 'The upper threshold must be above the lower threshold.' };
        const h = (v.VTH - v.VTL) / sw;
        if (v.cfg === 'non') { R1 = h * v.R2; Vref = (v.VTH + v.VOL * h) / (1 + h); }
        else {
          if (h >= 1) return { warn: 'The hysteresis must be smaller than the output swing.' };
          R1 = v.R2 * h / (1 - h); Vref = (v.VTH * (R1 + v.R2) - v.VOH * R1) / v.R2;
        }
      } else if (!pos(R1)) return { warn: 'R₁ must be greater than zero.' };
      if (v.cfg === 'non') { const k = R1 / v.R2; VTH = Vref * (1 + k) - v.VOL * k; VTL = Vref * (1 + k) - v.VOH * k; }
      else { VTH = (Vref * v.R2 + v.VOH * R1) / (R1 + v.R2); VTL = (Vref * v.R2 + v.VOL * R1) / (R1 + v.R2); }
      return { out: [
        { l: 'Upper threshold', v: VTH, q: 'V', hi: 1 }, { l: 'Lower threshold', v: VTL, q: 'V', hi: 1 },
        { l: 'Hysteresis', v: VTH - VTL, q: 'V', hi: 1 },
        { l: 'R₁', v: R1, q: 'R', hi: v.mode === 'des' ? 1 : 0 }, { l: 'Reference voltage', v: Vref, q: 'V', hi: v.mode === 'des' ? 1 : 0 }
      ], note: v.cfg === 'non' ? 'The output goes high when the input rises above the upper threshold and low when it falls below the lower threshold.' : 'The output goes low when the input rises above the upper threshold and high when it falls below the lower threshold.' };
    },
    formula:
      '<p>Non-inverting: the signal reaches the + input through R₁, R₂ feeds back from the output, and the − input sits at V<sub>ref</sub>.</p>' +
      '<div class="eq">V<sub>TH</sub> = V<sub>ref</sub>(1 + R₁/R₂) − V<sub>OL</sub>·R₁/R₂, V<sub>TL</sub> = V<sub>ref</sub>(1 + R₁/R₂) − V<sub>OH</sub>·R₁/R₂</div>' +
      '<p>Inverting: the signal is on the − input, and the + input is fed from V<sub>ref</sub> through R₁ and from the output through R₂.</p>' +
      '<div class="eq">V<sub>TH</sub> = (V<sub>ref</sub>R₂ + V<sub>OH</sub>R₁)/(R₁ + R₂), V<sub>TL</sub> = (V<sub>ref</sub>R₂ + V<sub>OL</sub>R₁)/(R₁ + R₂)</div>' +
      '<p>Ideal comparator with a stiff reference and a signal source of negligible resistance (add any source resistance to R₁ in the non-inverting form). For an open-collector output, the pull-up resistor adds to R₂ when the output is high. If V<sub>ref</sub> comes from a divider, R₁ in the inverting form is the divider\'s Thevenin resistance.</p>'
  });

  add({
    id: 'op-bandwidth', cat: OP,
    title: 'Op-amp bandwidth and slew rate',
    desc: 'Closed-loop bandwidth from the gain-bandwidth product, rise time, full-power bandwidth from slew rate, and the largest undistorted output at a frequency.',
    keys: 'GBW gain bandwidth product slew rate full power bandwidth rise time',
    inputs: [
      { k: 'GBW', label: 'Gain-bandwidth product', q: 'f', d: 1e6 },
      { k: 'G', label: 'Closed-loop noise gain (1 + R<sub>f</sub>/R₁)', d: 10, unit: 'V/V' },
      { k: 'SR', label: 'Slew rate', d: 0.5, unit: 'V/µs' },
      { k: 'Vp', label: 'Output amplitude (peak)', q: 'V', d: 10 },
      { k: 'f', label: 'Signal frequency', q: 'f', d: 5000 }
    ],
    compute: function (v) {
      if (!pos(v.GBW, v.G, v.SR, v.Vp, v.f)) return { warn: 'All inputs must be greater than zero.' };
      if (v.G < 1) return { warn: 'The noise gain cannot be below 1.' };
      const bw = v.GBW / v.G, sr = v.SR * 1e6, fpb = sr / (TP * v.Vp), need = TP * v.f * v.Vp;
      const res = { out: [
        { l: 'Closed-loop −3 dB bandwidth GBW/G', v: bw, q: 'f', hi: 1 },
        { l: 'Small-signal rise time 0.35/BW', v: 0.35 / bw, q: 't' },
        { l: 'Gain at the signal frequency, relative to the low-frequency gain', v: db(1 / Math.hypot(1, v.f / bw)), unit: 'dB' },
        { l: 'Full-power bandwidth SR/(2πV<sub>p</sub>)', v: fpb, q: 'f', hi: 1 },
        { l: 'Largest peak output at the signal frequency before slewing', v: sr / (TP * v.f), q: 'V' },
        { l: 'Slew rate needed for this amplitude and frequency', v: need / 1e6, unit: 'V/µs' }
      ] };
      if (need > sr) res.warn = 'This amplitude and frequency need a faster slew rate than the op-amp has, so the output will be distorted into a triangle.';
      return res;
    },
    formula:
      '<div class="eq">f<sub>−3dB</sub> = GBW / G<sub>noise</sub>, t<sub>r</sub> ≈ 0.35 / f<sub>−3dB</sub></div>' +
      '<div class="eq">Full-power bandwidth = SR / (2πV<sub>p</sub>), slew rate needed = 2πfV<sub>p</sub></div>' +
      '<p>Single-pole op-amp model. Use the noise gain 1 + R<sub>f</sub>/R₁ for both inverting and non-inverting circuits; an inverting amplifier with gain −1 has a noise gain of 2.</p>'
  });

  add({
    id: 'op-dc-error', cat: OP,
    title: 'Op-amp DC error budget',
    desc: 'Output error caused by input offset voltage, bias current, and offset current, with the bias-compensation resistor.',
    keys: 'offset voltage bias current offset current output error precision compensation',
    inputs: [
      { k: 'Vos', label: 'Input offset voltage V<sub>os</sub>', q: 'V', d: 1e-3 },
      { k: 'Ib', label: 'Input bias current I<sub>b</sub>', q: 'I', d: 8e-8 },
      { k: 'Ios', label: 'Input offset current I<sub>os</sub>', q: 'I', d: 2e-8 },
      { k: 'R1', label: 'R₁ (− input to ground or source)', q: 'R', d: 10000 },
      { k: 'Rf', label: 'Feedback resistor R<sub>f</sub>', q: 'R', d: 100000 },
      { k: 'Rp', label: 'Resistance at the + input', q: 'R', d: 0 }
    ],
    compute: function (v) {
      if (!pos(v.R1, v.Rf) || v.Rp < 0) return { warn: 'R₁ and R<sub>f</sub> must be greater than zero.' };
      const NG = 1 + v.Rf / v.R1, eV = NG * Math.abs(v.Vos);
      const eB = Math.abs(v.Ib) * Math.abs(v.Rf - v.Rp * NG), eO = Math.abs(v.Ios) / 2 * (v.Rf + v.Rp * NG);
      return { out: [
        { l: 'Noise gain', v: NG, unit: 'V/V' },
        { l: 'Output error from offset voltage', v: eV, q: 'V' },
        { l: 'Output error from bias current', v: eB, q: 'V' },
        { l: 'Output error from offset current', v: eO, q: 'V' },
        { l: 'Worst-case total output error', v: eV + eB + eO, q: 'V', hi: 1 },
        { l: 'Same error referred to the input', v: (eV + eB + eO) / NG, q: 'V' },
        { l: 'Compensating resistance R₁ ∥ R<sub>f</sub> for the + input', v: v.R1 * v.Rf / (v.R1 + v.Rf), q: 'R' }
      ], note: 'With the compensating resistance at the + input the bias-current term cancels, leaving only the offset-current term.' };
    },
    formula:
      '<div class="eq">Error from V<sub>os</sub> = (1 + R<sub>f</sub>/R₁)·V<sub>os</sub></div>' +
      '<div class="eq">Error from bias current = I<sub>b</sub>·|R<sub>f</sub> − R<sub>p</sub>(1 + R<sub>f</sub>/R₁)|</div>' +
      '<div class="eq">Error from offset current = (I<sub>os</sub>/2)·[R<sub>f</sub> + R<sub>p</sub>(1 + R<sub>f</sub>/R₁)]</div>' +
      '<p>The two input currents are taken as I<sub>b</sub> ± I<sub>os</sub>/2. The total adds the magnitudes, which is the worst case. Use datasheet maximums over temperature for a real budget. Drift, finite open-loop gain, and CMRR errors are not included.</p>'
  });

  add({
    id: 'op-noise', cat: OP,
    title: 'Op-amp noise',
    desc: 'Output noise and signal-to-noise ratio of a non-inverting amplifier from the op-amp voltage and current noise and the resistor thermal noise.',
    keys: 'noise density nV/rtHz en in thermal Johnson SNR input referred',
    inputs: [
      { k: 'en', label: 'Voltage noise density e<sub>n</sub>', d: 10, unit: 'nV/√Hz' },
      { k: 'in', label: 'Current noise density i<sub>n</sub>', d: 1, unit: 'pA/√Hz' },
      { k: 'Rs', label: 'Source resistance at the + input', q: 'R', d: 1000 },
      { k: 'R1', label: 'R₁ (− input to ground)', q: 'R', d: 1000 },
      { k: 'Rf', label: 'Feedback resistor R<sub>f</sub>', q: 'R', d: 9000 },
      { k: 'B', label: 'Noise bandwidth', q: 'f', d: 20000 },
      { k: 'T', label: 'Temperature', d: 25, unit: '°C' },
      { k: 'Vs', label: 'Input signal (RMS)', q: 'V', d: 0.01 }
    ],
    compute: function (v) {
      if (v.en < 0 || v.in < 0 || v.Rs < 0 || !pos(v.R1, v.B) || v.Rf < 0) return { warn: 'Check the inputs: R₁ and the bandwidth must be positive and nothing can be negative.' };
      const T = v.T + 273.15;
      if (!(T > 0)) return { warn: 'Temperature must be above absolute zero.' };
      const en = v.en * 1e-9, i = v.in * 1e-12, Rp = v.R1 * v.Rf / (v.R1 + v.Rf), NG = 1 + v.Rf / v.R1;
      const parts = [en * en, 4 * KB * T * v.Rs, Math.pow(i * v.Rs, 2), 4 * KB * T * Rp, Math.pow(i * Rp, 2)];
      const tot = Math.sqrt(parts.reduce(function (a, b) { return a + b; }, 0)), vout = NG * tot * Math.sqrt(v.B);
      const nv = function (x) { return Math.sqrt(x) * 1e9; };
      const out = [
        { l: 'Op-amp voltage noise', v: nv(parts[0]), unit: 'nV/√Hz' },
        { l: 'Source resistor thermal noise', v: nv(parts[1]), unit: 'nV/√Hz' },
        { l: 'Current noise in the source resistance', v: nv(parts[2]), unit: 'nV/√Hz' },
        { l: 'Feedback network thermal noise (R₁ ∥ R<sub>f</sub>)', v: nv(parts[3]), unit: 'nV/√Hz' },
        { l: 'Current noise in the feedback network', v: nv(parts[4]), unit: 'nV/√Hz' },
        { l: 'Total input-referred noise density', v: tot * 1e9, unit: 'nV/√Hz', hi: 1 },
        { l: 'Noise gain', v: NG, unit: 'V/V' },
        { l: 'Output noise (RMS)', v: vout, q: 'V', hi: 1 },
        { l: 'Output noise, peak to peak (about 6.6 × RMS)', v: 6.6 * vout, q: 'V' }
      ];
      if (v.Vs > 0 && vout > 0) out.push({ l: 'Signal-to-noise ratio', v: db(v.Vs * NG / vout), unit: 'dB', hi: 1 });
      return { out: out };
    },
    formula:
      '<div class="eq">e<sub>total</sub>² = e<sub>n</sub>² + 4kTR<sub>s</sub> + (i<sub>n</sub>R<sub>s</sub>)² + 4kT(R₁∥R<sub>f</sub>) + (i<sub>n</sub>·R₁∥R<sub>f</sub>)²</div>' +
      '<div class="eq">V<sub>n,out</sub> = (1 + R<sub>f</sub>/R₁)·e<sub>total</sub>·√B</div>' +
      '<p>All terms referred to the + input and added as uncorrelated sources. White noise only: 1/f noise is not included, so results are optimistic at low frequencies. For a single-pole roll-off the noise bandwidth is 1.57 times the −3 dB bandwidth. k = 1.380649×10⁻²³ J/K.</p>'
  });

  add({
    id: 'op-tia', cat: OP,
    title: 'Transimpedance amplifier',
    desc: 'Output voltage, feedback capacitor for stability, and bandwidth of a photodiode transimpedance amplifier.',
    keys: 'photodiode TIA current to voltage feedback capacitor stability bandwidth',
    inputs: [
      { k: 'I', label: 'Input (photodiode) current', q: 'I', d: 1e-6 },
      { k: 'Rf', label: 'Feedback resistor R<sub>f</sub>', q: 'R', d: 1e6 },
      { k: 'Cin', label: 'Total input capacitance (diode + op-amp + stray)', q: 'C', d: 1e-11 },
      { k: 'GBW', label: 'Op-amp gain-bandwidth product', q: 'f', d: 1e7 }
    ],
    compute: function (v) {
      if (!pos(v.Rf, v.Cin, v.GBW)) return { warn: 'R<sub>f</sub>, the input capacitance, and GBW must be greater than zero.' };
      const Cf = Math.sqrt(v.Cin / (TP * v.Rf * v.GBW));
      return { out: [
        { l: 'Transimpedance gain', v: v.Rf, unit: 'V/A' },
        { l: 'Output voltage magnitude I·R<sub>f</sub>', v: Math.abs(v.I) * v.Rf, q: 'V', hi: 1 },
        { l: 'Feedback capacitor for about 45° phase margin', v: Cf, q: 'C', hi: 1 },
        { l: 'Approximate closed-loop bandwidth', v: Math.sqrt(v.GBW / (TP * v.Rf * (v.Cin + Cf))), q: 'f', hi: 1 },
        { l: 'Bandwidth set by R<sub>f</sub> and that capacitor alone, 1/(2πR<sub>f</sub>C<sub>f</sub>)', v: 1 / (TP * v.Rf * Cf), q: 'f' },
        { l: 'Thermal noise of R<sub>f</sub> at 25°C', v: Math.sqrt(4 * KB * 298.15 * v.Rf) * 1e9, unit: 'nV/√Hz' }
      ], note: 'These are the usual first-pass estimates. Stray capacitance across R<sub>f</sub> is often 0.1 to 0.2 pF already, so check on the bench and trim.' };
    },
    formula:
      '<div class="eq">V<sub>out</sub> = −I·R<sub>f</sub> (current flowing out of the inverting node into the diode gives a positive output)</div>' +
      '<div class="eq">C<sub>f</sub> ≈ √[C<sub>in</sub> / (2π·R<sub>f</sub>·GBW)]</div>' +
      '<div class="eq">f<sub>−3dB</sub> ≈ √[GBW / (2π·R<sub>f</sub>·(C<sub>in</sub> + C<sub>f</sub>))]</div>' +
      '<p>Approximate design equations for a single-pole op-amp. A larger C<sub>f</sub> gives more phase margin and less bandwidth.</p>'
  });

  add({
    id: 'op-555', cat: OP,
    title: '555 timer',
    desc: 'Astable frequency and duty cycle, monostable pulse width, or resistor values for a target frequency and duty cycle.',
    keys: 'NE555 astable monostable oscillator pulse width duty cycle timer one shot',
    inputs: [
      { k: 'mode', label: 'Mode', options: [['ast', 'Astable: frequency from the parts'], ['des', 'Astable: resistors for a target frequency'], ['mono', 'Monostable: pulse width']] },
      { k: 'R1', label: 'R₁ (supply to discharge pin; the timing resistor in monostable mode)', q: 'R', d: 1000, show: function (v) { return v.mode !== 'des'; } },
      { k: 'R2', label: 'R₂ (discharge pin to threshold pin)', q: 'R', d: 10000, show: function (v) { return v.mode === 'ast'; } },
      { k: 'C', label: 'Timing capacitor C', q: 'C', d: 1e-7 },
      { k: 'f', label: 'Target frequency', q: 'f', d: 1000, show: function (v) { return v.mode === 'des'; } },
      { k: 'D', label: 'Target duty cycle (high time)', d: 60, unit: '%', show: function (v) { return v.mode === 'des'; } }
    ],
    compute: function (v) {
      const LN2 = Math.LN2;
      if (!pos(v.C)) return { warn: 'C must be greater than zero.' };
      if (v.mode === 'mono') {
        if (!pos(v.R1)) return { warn: 'The timing resistor must be greater than zero.' };
        return { out: [{ l: 'Output pulse width 1.1·R·C', v: Math.log(3) * v.R1 * v.C, q: 't', hi: 1 }] };
      }
      let R1 = v.R1, R2 = v.R2;
      if (v.mode === 'des') {
        if (!pos(v.f)) return { warn: 'The target frequency must be greater than zero.' };
        if (!(v.D > 50 && v.D < 100)) return { warn: 'The basic astable circuit only gives duty cycles above 50% and below 100%. Add a diode across R₂ for 50% or less.' };
        const tH = v.D / 100 / v.f, tL = (1 - v.D / 100) / v.f;
        R2 = tL / (LN2 * v.C); R1 = tH / (LN2 * v.C) - R2;
      } else if (!pos(R1, R2)) return { warn: 'R₁ and R₂ must be greater than zero.' };
      const tH = LN2 * (R1 + R2) * v.C, tL = LN2 * R2 * v.C;
      const res = { out: [
        { l: 'Frequency', v: 1 / (tH + tL), q: 'f', hi: 1 }, { l: 'Period', v: tH + tL, q: 't' },
        { l: 'High time', v: tH, q: 't' }, { l: 'Low time', v: tL, q: 't' },
        { l: 'Duty cycle (high)', v: 100 * tH / (tH + tL), unit: '%', hi: 1 },
        { l: 'R₁', v: R1, q: 'R', hi: v.mode === 'des' ? 1 : 0 }, { l: 'R₂', v: R2, q: 'R', hi: v.mode === 'des' ? 1 : 0 }
      ] };
      if (R1 < 1000) res.note = 'R₁ below about 1 kΩ puts a large current through the discharge transistor. Use a smaller capacitor and larger resistors.';
      return res;
    },
    formula:
      '<div class="eq">Astable: t<sub>high</sub> = 0.693(R₁ + R₂)C, t<sub>low</sub> = 0.693·R₂·C, f = 1 / [0.693(R₁ + 2R₂)C] ≈ 1.44 / [(R₁ + 2R₂)C]</div>' +
      '<div class="eq">Duty cycle = (R₁ + R₂) / (R₁ + 2R₂)</div>' +
      '<div class="eq">Monostable: t = 1.1·R·C (exactly ln 3 · RC)</div>' +
      '<p>0.693 is ln 2. The capacitor charges through R₁ + R₂ and discharges through R₂, between one third and two thirds of the supply. Capacitor leakage and tolerance usually dominate the real-world error. CMOS versions behave the same way.</p>'
  });

  add({
    id: 'op-adc', cat: OP,
    title: 'ADC and DAC resolution',
    desc: 'LSB size, the output code for an input voltage, ideal quantization SNR, and effective number of bits from SINAD.',
    keys: 'analog to digital converter resolution LSB quantization ENOB SINAD SNR bits code',
    inputs: [
      { k: 'N', label: 'Resolution', d: 12, unit: 'bits' },
      { k: 'Vref', label: 'Full-scale (reference) voltage', q: 'V', d: 3.3 },
      { k: 'Vin', label: 'Input voltage', q: 'V', d: 1.65 },
      { k: 'sinad', label: 'Measured SINAD', d: 68, unit: 'dB' }
    ],
    compute: function (v) {
      const N = Math.round(v.N);
      if (!(N >= 1 && N <= 32)) return { warn: 'Resolution must be a whole number of bits from 1 to 32.' };
      if (!pos(v.Vref)) return { warn: 'The full-scale voltage must be greater than zero.' };
      const levels = Math.pow(2, N), lsb = v.Vref / levels;
      const code = Math.min(levels - 1, Math.max(0, Math.floor(v.Vin / lsb)));
      const res = { out: [
        { l: 'Number of codes 2ᴺ', t: levels.toLocaleString('en-US') },
        { l: 'LSB size V<sub>ref</sub>/2ᴺ', v: lsb, q: 'V', hi: 1 },
        { l: 'Output code for the input voltage', t: code.toLocaleString('en-US'), hi: 1 },
        { l: 'Code in hexadecimal', t: '0x' + code.toString(16).toUpperCase() },
        { l: 'Code in binary', t: code.toString(2).padStart(N, '0') },
        { l: 'DAC output for that code', v: code * lsb, q: 'V' },
        { l: 'RMS quantization noise LSB/√12', v: lsb / Math.sqrt(12), q: 'V' },
        { l: 'Ideal SNR 6.02N + 1.76', v: 6.02 * N + 1.76, unit: 'dB', hi: 1 },
        { l: 'Effective number of bits from SINAD', v: (v.sinad - 1.76) / 6.02, unit: 'bits' }
      ] };
      if (v.Vin < 0 || v.Vin >= v.Vref) res.warn = 'The input is outside 0 to full scale, so the code is clamped.';
      return res;
    },
    formula:
      '<div class="eq">LSB = V<sub>ref</sub> / 2ᴺ, code = floor(V<sub>in</sub> / LSB), limited to 0 ... 2ᴺ − 1</div>' +
      '<div class="eq">Ideal SNR = 6.02N + 1.76 dB (full-scale sine), ENOB = (SINAD − 1.76) / 6.02</div>' +
      '<p>Unipolar converter with straight binary coding and a full-scale range equal to the reference. Some converters place code transitions half an LSB lower, which rounds instead of truncating. A DAC with the same coding outputs code × LSB, so its largest output is one LSB below the reference.</p>'
  });

  add({
    id: 'op-thermal-noise', cat: OP,
    title: 'Resistor thermal noise',
    desc: 'Johnson-Nyquist noise voltage and current of a resistor over a bandwidth, and the available noise power.',
    keys: 'Johnson Nyquist noise 4kTRB thermal noise floor kTB dBm',
    inputs: [
      { k: 'R', label: 'Resistance', q: 'R', d: 1000 },
      { k: 'T', label: 'Temperature', d: 27, unit: '°C' },
      { k: 'B', label: 'Bandwidth', q: 'f', d: 1 }
    ],
    compute: function (v) {
      const T = v.T + 273.15;
      if (!pos(v.R, v.B, T)) return { warn: 'Resistance and bandwidth must be positive and the temperature above absolute zero.' };
      const vd = Math.sqrt(4 * KB * T * v.R), p = KB * T * v.B;
      return { out: [
        { l: 'Noise voltage density √(4kTR)', v: vd * 1e9, unit: 'nV/√Hz' },
        { l: 'Noise voltage over the bandwidth (RMS)', v: vd * Math.sqrt(v.B), q: 'V', hi: 1 },
        { l: 'Noise current over the bandwidth (RMS)', v: vd * Math.sqrt(v.B) / v.R, q: 'I' },
        { l: 'Available noise power kTB', v: p, q: 'P' },
        { l: 'Available noise power', v: 10 * Math.log10(p / 1e-3), unit: 'dBm', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">v<sub>n</sub> = √(4kTRB), i<sub>n</sub> = √(4kTB/R), P<sub>available</sub> = kTB</div>' +
      '<p>k = 1.380649×10⁻²³ J/K and T is in kelvin. A 1 kΩ resistor at room temperature gives about 4 nV/√Hz. The available power (into a matched load) does not depend on R: about −174 dBm per hertz at 290 K.</p>'
  });

  add({
    id: 'op-shunt', cat: OP,
    title: 'Current sensing with a shunt resistor',
    desc: 'Shunt voltage and power, amplifier output, the gain that fills an ADC range, and current resolution per ADC step.',
    keys: 'current sense amplifier shunt resistor high side low side measurement',
    inputs: [
      { k: 'I', label: 'Maximum current', q: 'I', d: 10 },
      { k: 'Rs', label: 'Shunt resistance', q: 'R', d: 0.01 },
      { k: 'G', label: 'Amplifier gain', d: 20, unit: 'V/V' },
      { k: 'Vfs', label: 'ADC full-scale voltage', q: 'V', d: 3.3 },
      { k: 'N', label: 'ADC resolution', d: 12, unit: 'bits' }
    ],
    compute: function (v) {
      const N = Math.round(v.N);
      if (!pos(v.I, v.Rs, v.G, v.Vfs) || !(N >= 1 && N <= 32)) return { warn: 'All inputs must be greater than zero, with 1 to 32 bits.' };
      const vs = v.I * v.Rs, p = v.I * v.I * v.Rs, vo = vs * v.G;
      const res = { out: [
        { l: 'Shunt voltage at maximum current', v: vs, q: 'V', hi: 1 },
        { l: 'Power in the shunt at maximum current', v: p, q: 'P', hi: 1 },
        { l: 'Suggested shunt power rating (2× margin)', v: 2 * p, q: 'P' },
        { l: 'Amplifier output at maximum current', v: vo, q: 'V', hi: 1 },
        { l: 'Share of the ADC range used', v: 100 * vo / v.Vfs, unit: '%' },
        { l: 'Gain that would fill the ADC range', v: v.Vfs / vs, unit: 'V/V' },
        { l: 'Current per ADC step', v: v.Vfs / Math.pow(2, N) / (v.G * v.Rs), q: 'I' },
        { l: 'Largest current before the ADC saturates', v: v.Vfs / (v.G * v.Rs), q: 'I' }
      ] };
      if (vo > v.Vfs) res.warn = 'The amplifier output at maximum current is above the ADC full scale. Lower the gain or the shunt value.';
      return res;
    },
    formula:
      '<div class="eq">V<sub>shunt</sub> = I·R<sub>s</sub>, P = I²R<sub>s</sub>, V<sub>out</sub> = G·I·R<sub>s</sub></div>' +
      '<div class="eq">Current per step = V<sub>fs</sub> / (2ᴺ·G·R<sub>s</sub>)</div>' +
      '<p>A larger shunt gives more signal but wastes more power and drops more voltage. Amplifier offset voltage divided by R<sub>s</sub> is the current error near zero. Use a four-terminal (Kelvin) connection for shunts below about 10 mΩ.</p>'
  });
})();
