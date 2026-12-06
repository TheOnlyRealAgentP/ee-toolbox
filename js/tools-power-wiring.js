// Power systems, machines and transformers, wiring and PCB.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt, cx = EE.cx, cadd = EE.cadd, csub = EE.csub, cmul = EE.cmul, cdiv = EE.cdiv, cabs = EE.cabs, carg = EE.carg, cpolar = EE.cpolar;
  const PS = 'Power systems', MT = 'Machines and transformers', WP = 'Wiring and PCB';
  const S3 = Math.sqrt(3), D2R = Math.PI / 180, TWO_PI = 2 * Math.PI;
  const A1 = cpolar(1, 120), A2 = cpolar(1, -120); // the operator a and a²
  const scale = function (z, k) { return cx(z.re * k, z.im * k); };
  const pol = function (z, q) { return EE.q(cabs(z), q) + ' ∠ ' + fmt(cabs(z) < 1e-12 ? 0 : carg(z)) + '°'; };
  const ang = function (z, ref) { return cabs(z) < 1e-9 * (ref || 1) ? 0 : carg(z); };
  const LAG = [['lag', 'Lagging (inductive)'], ['lead', 'Leading (capacitive)']];
  const pfOk = function (pf) { return pf > 0 && pf <= 1; };

  // ============================ Power systems ============================

  add({
    id: 'ps-3ph', cat: PS,
    title: 'Three-phase balanced load',
    desc: 'Phase and line voltages and currents, power factor, and real, reactive, and apparent power for a balanced wye or delta load.',
    keys: 'wye delta star line phase voltage current kW kVA kvar balanced impedance',
    inputs: [
      { k: 'conn', label: 'Load connection', options: [['Y', 'Wye (star)'], ['D', 'Delta']] },
      { k: 'VL', label: 'Line-to-line voltage', q: 'V', d: 480 },
      { k: 'R', label: 'Resistance per phase', q: 'R', d: 8 },
      { k: 'X', label: 'Reactance per phase (negative if capacitive)', q: 'R', d: 6 }
    ],
    compute: function (v) {
      const Z = Math.hypot(v.R, v.X);
      if (!(v.VL > 0) || !(Z > 0) || v.R < 0) return { warn: 'Voltage must be positive, resistance cannot be negative, and the impedance cannot be zero.' };
      const Vph = v.conn === 'Y' ? v.VL / S3 : v.VL, Iph = Vph / Z, IL = v.conn === 'Y' ? Iph : S3 * Iph;
      const P = 3 * Iph * Iph * v.R, Q = 3 * Iph * Iph * v.X, S = S3 * v.VL * IL;
      return { out: [
        { l: 'Phase voltage', v: Vph, q: 'V' }, { l: 'Phase current', v: Iph, q: 'I' }, { l: 'Line current', v: IL, q: 'I', hi: 1 },
        { l: 'Impedance magnitude per phase', v: Z, q: 'R' }, { l: 'Impedance angle', v: Math.atan2(v.X, v.R) / D2R, unit: '°' },
        { l: 'Power factor', t: fmt(v.R / Z) + (v.X > 0 ? ' lagging' : (v.X < 0 ? ' leading' : ' (unity)')) },
        { l: 'Real power P', v: P, q: 'P', hi: 1 }, { l: 'Reactive power Q', v: Q, q: 'Qr' }, { l: 'Apparent power S', v: S, q: 'S' }
      ] };
    },
    formula:
      '<div class="eq">Wye: V<sub>ph</sub> = V<sub>L</sub>/√3, I<sub>L</sub> = I<sub>ph</sub>. Delta: V<sub>ph</sub> = V<sub>L</sub>, I<sub>L</sub> = √3·I<sub>ph</sub></div>' +
      '<div class="eq">I<sub>ph</sub> = V<sub>ph</sub>/|Z|, P = 3I<sub>ph</sub>²R = √3·V<sub>L</sub>I<sub>L</sub>cos θ, Q = 3I<sub>ph</sub>²X, S = √3·V<sub>L</sub>I<sub>L</sub></div>' +
      '<p>Balanced source and load, RMS values. A delta load draws three times the power of the same impedances in wye.</p>'
  });

  add({
    id: 'ps-unbal', cat: PS,
    title: 'Unbalanced wye load',
    desc: 'Line currents, neutral current or neutral shift, and total power for three different phase impedances on a balanced supply.',
    keys: 'four wire three wire neutral current displacement unbalanced star load millman',
    inputs: [
      { k: 'n', label: 'Neutral', options: [['solid', 'Connected (four-wire)'], ['float', 'Not connected (three-wire)']] },
      { k: 'VL', label: 'Line-to-line voltage', q: 'V', d: 208 },
      { k: 'z', label: 'Phase impedances in ohms, one phase per line as "R X" (a, b, c). X is negative if capacitive.', text: true, rows: 3, d: '10 0\n10 0\n20 0' }
    ],
    compute: function (v) {
      const rows = EE.parseTable(v.z);
      if (rows.length !== 3 || rows.some(function (r) { return r.length < 1 || r.some(isNaN); })) return { warn: 'Enter three lines, one per phase, each as "R X".' };
      const Z = rows.map(function (r) { return cx(r[0], r[1] || 0); });
      if (Z.some(function (z) { return cabs(z) === 0; }) || !(v.VL > 0)) return { warn: 'Every phase impedance must be non-zero and the voltage positive.' };
      const Vp = v.VL / S3, E = [cpolar(Vp, 0), cpolar(Vp, -120), cpolar(Vp, 120)];
      let Vn = cx(0, 0);
      if (v.n === 'float') {
        let num = cx(0, 0), den = cx(0, 0);
        Z.forEach(function (z, i) { const y = EE.cinv(z); num = cadd(num, cmul(E[i], y)); den = cadd(den, y); });
        Vn = cdiv(num, den);
      }
      const I = Z.map(function (z, i) { return cdiv(csub(E[i], Vn), z); });
      const In = cadd(cadd(I[0], I[1]), I[2]);
      let P = 0, Q = 0;
      I.forEach(function (c, i) { P += Math.pow(cabs(c), 2) * Z[i].re; Q += Math.pow(cabs(c), 2) * Z[i].im; });
      const out = [];
      ['a', 'b', 'c'].forEach(function (n, i) {
        out.push({ l: 'Line current ' + n + ' magnitude', v: cabs(I[i]), q: 'I', hi: 1 }, { l: 'Line current ' + n + ' angle', v: ang(I[i]), unit: '°' });
      });
      if (v.n === 'solid') out.push({ l: 'Neutral current magnitude', v: cabs(In), q: 'I', hi: 1 }, { l: 'Neutral current angle', v: ang(In, Vp), unit: '°' });
      else {
        out.push({ l: 'Neutral shift voltage magnitude', v: cabs(Vn), q: 'V', hi: 1 }, { l: 'Neutral shift voltage angle', v: ang(Vn, Vp), unit: '°' });
        ['a', 'b', 'c'].forEach(function (n, i) { out.push({ l: 'Voltage across load ' + n, v: cabs(csub(E[i], Vn)), q: 'V' }); });
      }
      out.push({ l: 'Total real power', v: P, q: 'P' }, { l: 'Total reactive power', v: Q, q: 'Qr' }, { l: 'Total apparent power', v: Math.hypot(P, Q), q: 'S' });
      return { out: out };
    },
    formula:
      '<div class="eq">Four-wire: I<sub>k</sub> = V<sub>kn</sub>/Z<sub>k</sub>, I<sub>n</sub> = I<sub>a</sub> + I<sub>b</sub> + I<sub>c</sub></div>' +
      '<div class="eq">Three-wire (Millman): V<sub>nN</sub> = Σ(V<sub>k</sub>/Z<sub>k</sub>) / Σ(1/Z<sub>k</sub>), I<sub>k</sub> = (V<sub>k</sub> − V<sub>nN</sub>)/Z<sub>k</sub></div>' +
      '<p>Positive (abc) phase sequence with V<sub>an</sub> at 0°, V<sub>bn</sub> at −120°, V<sub>cn</sub> at +120°. The neutral wire and the lines are taken as ideal.</p>'
  });

  add({
    id: 'ps-convert', cat: PS,
    title: 'kW, kVA, amps, and horsepower conversions',
    desc: 'Convert between volts, amps, kW, kVA, kvar, and horsepower for DC, single-phase, and three-phase circuits.',
    keys: 'watts to amps kva to amps kw to kva hp to amps single phase three phase conversion',
    inputs: [
      { k: 'ph', label: 'System', options: [['3', 'Three-phase (line-to-line voltage)'], ['1', 'Single-phase'], ['dc', 'DC']] },
      { k: 'mode', label: 'Known', options: [['VI', 'Volts and amps'], ['P', 'Volts and real power (kW)'], ['S', 'Volts and apparent power (kVA)']] },
      { k: 'V', label: 'Voltage', q: 'V', d: 480 },
      { k: 'I', label: 'Current', q: 'I', d: 100, show: function (v) { return v.mode === 'VI'; } },
      { k: 'P', label: 'Real power', q: 'P', d: 50000, show: function (v) { return v.mode === 'P'; } },
      { k: 'S', label: 'Apparent power', q: 'S', d: 75000, show: function (v) { return v.mode === 'S'; } },
      { k: 'pf', label: 'Power factor', d: 0.85, unit: '', show: function (v) { return v.ph !== 'dc'; } },
      { k: 'eff', label: 'Efficiency (for shaft horsepower)', d: 90, unit: '%' }
    ],
    compute: function (v) {
      const k = v.ph === '3' ? S3 : 1, pf = v.ph === 'dc' ? 1 : v.pf;
      if (!(v.V > 0) || !pfOk(pf)) return { warn: 'Voltage must be positive and the power factor between 0 and 1.' };
      let S;
      if (v.mode === 'VI') S = k * v.V * v.I; else if (v.mode === 'P') S = v.P / pf; else S = v.S;
      if (!(S >= 0)) return { warn: 'Enter a positive current or power.' };
      const P = S * pf, I = S / (k * v.V);
      return { out: [
        { l: 'Current', v: I, q: 'I', hi: 1 }, { l: 'Apparent power S', v: S, q: 'S', hi: 1 }, { l: 'Real power P', v: P, q: 'P', hi: 1 },
        { l: 'Reactive power Q', v: S * Math.sqrt(1 - pf * pf), q: 'Qr' },
        { l: 'Shaft output at this efficiency', v: P * v.eff / 100 / 745.69987, unit: 'hp' }
      ] };
    },
    formula:
      '<div class="eq">Three-phase: S = √3·V<sub>L</sub>·I, single-phase and DC: S = V·I</div>' +
      '<div class="eq">P = S·PF, Q = S·√(1 − PF²), hp = P·η / 745.7</div>' +
      '<p>For DC the power factor is 1 and S = P. The horsepower row treats P as the electrical input of a motor.</p>'
  });

  add({
    id: 'ps-pfc3', cat: PS,
    title: 'Three-phase power factor correction',
    desc: 'Capacitor bank kvar and capacitance per phase to raise a three-phase load to a target power factor.',
    keys: 'capacitor bank kvar correction wye delta power factor improvement',
    inputs: [
      { k: 'P', label: 'Load real power (three-phase)', q: 'P', d: 100000 },
      { k: 'pf1', label: 'Existing power factor (lagging)', d: 0.7, unit: '' },
      { k: 'pf2', label: 'Target power factor (lagging)', d: 0.95, unit: '' },
      { k: 'VL', label: 'Line-to-line voltage', q: 'V', d: 480 },
      { k: 'f', label: 'Frequency', q: 'f', d: 60 },
      { k: 'conn', label: 'Capacitor bank connection', options: [['D', 'Delta'], ['Y', 'Wye']] }
    ],
    compute: function (v) {
      if (!(v.P > 0 && v.VL > 0 && v.f > 0) || !pfOk(v.pf1) || !pfOk(v.pf2)) return { warn: 'Power, voltage, and frequency must be positive and both power factors between 0 and 1.' };
      if (v.pf2 < v.pf1) return { warn: 'The target power factor is lower than the existing one, so no capacitors are needed.' };
      const t1 = Math.tan(Math.acos(v.pf1)), t2 = Math.tan(Math.acos(v.pf2)), Qc = v.P * (t1 - t2), w = TWO_PI * v.f;
      const Cph = v.conn === 'D' ? Qc / (3 * v.VL * v.VL * w) : Qc / (v.VL * v.VL * w);
      return { out: [
        { l: 'Reactive power before', v: v.P * t1, q: 'Qr' }, { l: 'Reactive power after', v: v.P * t2, q: 'Qr' },
        { l: 'Capacitor bank rating (total)', v: Qc, q: 'Qr', hi: 1 }, { l: 'Capacitance per phase', v: Cph, q: 'C', hi: 1 },
        { l: 'Line current before', v: v.P / (S3 * v.VL * v.pf1), q: 'I' }, { l: 'Line current after', v: v.P / (S3 * v.VL * v.pf2), q: 'I' },
        { l: 'Apparent power before', v: v.P / v.pf1, q: 'S' }, { l: 'Apparent power after', v: v.P / v.pf2, q: 'S' }
      ] };
    },
    formula:
      '<div class="eq">Q<sub>c</sub> = P·(tan θ₁ − tan θ₂), θ = cos⁻¹(PF)</div>' +
      '<div class="eq">Delta bank: C = Q<sub>c</sub> / (3·ω·V<sub>L</sub>²). Wye bank: C = Q<sub>c</sub> / (ω·V<sub>L</sub>²)</div>' +
      '<p>ω = 2πf. A delta bank needs one third of the capacitance of a wye bank but each capacitor sees the full line voltage.</p>'
  });

  add({
    id: 'ps-pu', cat: PS,
    title: 'Per-unit system',
    desc: 'Base impedance and base current, an impedance in per unit, and conversion of a per-unit impedance to a new base.',
    keys: 'per unit base impedance change of base MVA base kV base pu',
    inputs: [
      { k: 'Sb', label: 'Base power (three-phase)', q: 'S', d: 100e6 },
      { k: 'Vb', label: 'Base voltage (line-to-line)', q: 'V', d: 138000 },
      { k: 'Z', label: 'Actual impedance to convert', q: 'R', d: 19.044 },
      { k: 'Zold', label: 'Per-unit impedance on its own (old) base', d: 0.1, unit: 'pu' },
      { k: 'Sold', label: 'Old base power', q: 'S', d: 50e6 },
      { k: 'Vold', label: 'Old base voltage', q: 'V', d: 138000 }
    ],
    compute: function (v) {
      if (!(v.Sb > 0 && v.Vb > 0 && v.Sold > 0 && v.Vold > 0)) return { warn: 'Base power and voltage values must be positive.' };
      const Zb = v.Vb * v.Vb / v.Sb;
      return { out: [
        { l: 'Base impedance', v: Zb, q: 'R', hi: 1 }, { l: 'Base current', v: v.Sb / (S3 * v.Vb), q: 'I', hi: 1 },
        { l: 'Actual impedance in per unit', v: v.Z / Zb, unit: 'pu', hi: 1 },
        { l: 'Old per-unit impedance on the new base', v: v.Zold * (v.Sb / v.Sold) * Math.pow(v.Vold / v.Vb, 2), unit: 'pu', hi: 1 },
        { l: 'Old per-unit impedance in ohms', v: v.Zold * v.Vold * v.Vold / v.Sold, q: 'R' }
      ] };
    },
    formula:
      '<div class="eq">Z<sub>base</sub> = V<sub>base</sub>² / S<sub>base</sub>, I<sub>base</sub> = S<sub>base</sub> / (√3·V<sub>base</sub>)</div>' +
      '<div class="eq">Z<sub>pu,new</sub> = Z<sub>pu,old</sub>·(S<sub>new</sub>/S<sub>old</sub>)·(V<sub>old</sub>/V<sub>new</sub>)²</div>' +
      '<p>Three-phase base power with line-to-line base voltage. The same formulas hold for single-phase power with line-to-neutral voltage, without the √3.</p>'
  });

  add({
    id: 'ps-fault-xfmr', cat: PS,
    title: 'Short-circuit current at a transformer secondary',
    desc: 'Full-load current, bolted three-phase fault current, and fault MVA from the transformer rating and percent impedance, with an optional source limit.',
    keys: 'available fault current infinite bus percent impedance short circuit kVA interrupting rating',
    inputs: [
      { k: 'ph', label: 'Transformer', options: [['3', 'Three-phase'], ['1', 'Single-phase']] },
      { k: 'S', label: 'Transformer rating', q: 'S', d: 1e6 },
      { k: 'V', label: 'Secondary voltage (line-to-line)', q: 'V', d: 480 },
      { k: 'Z', label: 'Impedance', d: 5.75, unit: '%' },
      { k: 'Ssc', label: 'Source short-circuit power at the primary (0 for an infinite bus)', q: 'S', d: 0 }
    ],
    compute: function (v) {
      if (!(v.S > 0 && v.V > 0 && v.Z > 0) || v.Ssc < 0) return { warn: 'Rating, voltage, and percent impedance must be greater than zero.' };
      const k = v.ph === '3' ? S3 : 1, Ifl = v.S / (k * v.V), zt = v.Z / 100, zs = v.Ssc > 0 ? v.S / v.Ssc : 0;
      const Isc = Ifl / (zt + zs);
      return { out: [
        { l: 'Full-load secondary current', v: Ifl, q: 'I' },
        { l: 'Fault current, transformer impedance only', v: Ifl / zt, q: 'I', hi: v.Ssc > 0 ? 0 : 1 },
        { l: 'Source impedance on the transformer base', v: zs, unit: 'pu' },
        { l: 'Symmetrical fault current at the secondary', v: Isc, q: 'I', hi: 1 },
        { l: 'Fault power', v: k * v.V * Isc, q: 'S' },
        { l: 'Multiple of full-load current', v: Isc / Ifl, unit: '×' }
      ], note: 'Symmetrical RMS current for a bolted fault at the terminals. Motor contribution, cable impedance, and DC offset are not included.' };
    },
    formula:
      '<div class="eq">I<sub>FL</sub> = S / (√3·V), I<sub>sc</sub> = I<sub>FL</sub> / (Z<sub>pu</sub> + S/S<sub>sc</sub>)</div>' +
      '<p>Z<sub>pu</sub> = %Z/100. With an infinite bus the source term is zero and I<sub>sc</sub> = I<sub>FL</sub>·100/%Z. Impedances are added as magnitudes, which is slightly conservative.</p>'
  });

  add({
    id: 'ps-symcomp', cat: PS,
    title: 'Symmetrical components',
    desc: 'Convert three unbalanced phasors into zero, positive, and negative sequence components, or back again.',
    keys: 'sequence components fortescue zero positive negative unbalance factor',
    inputs: [
      { k: 'dir', label: 'Convert', options: [['p2s', 'Phase values (a, b, c) to sequence components'], ['s2p', 'Sequence components (0, 1, 2) to phase values']] },
      { k: 'm1', label: 'Magnitude: phase a, or zero sequence', d: 100, unit: 'V or A' }, { k: 'a1', label: 'Angle: phase a, or zero sequence', d: 0, unit: '°' },
      { k: 'm2', label: 'Magnitude: phase b, or positive sequence', d: 80, unit: 'V or A' }, { k: 'a2', label: 'Angle: phase b, or positive sequence', d: -110, unit: '°' },
      { k: 'm3', label: 'Magnitude: phase c, or negative sequence', d: 90, unit: 'V or A' }, { k: 'a3', label: 'Angle: phase c, or negative sequence', d: 130, unit: '°' }
    ],
    compute: function (v) {
      const x = [cpolar(v.m1, v.a1), cpolar(v.m2, v.a2), cpolar(v.m3, v.a3)];
      const ref = Math.max(Math.abs(v.m1), Math.abs(v.m2), Math.abs(v.m3)) || 1;
      let y, names;
      if (v.dir === 'p2s') {
        y = [scale(cadd(cadd(x[0], x[1]), x[2]), 1 / 3),
          scale(cadd(cadd(x[0], cmul(A1, x[1])), cmul(A2, x[2])), 1 / 3),
          scale(cadd(cadd(x[0], cmul(A2, x[1])), cmul(A1, x[2])), 1 / 3)];
        names = ['Zero sequence', 'Positive sequence', 'Negative sequence'];
      } else {
        y = [cadd(cadd(x[0], x[1]), x[2]),
          cadd(cadd(x[0], cmul(A2, x[1])), cmul(A1, x[2])),
          cadd(cadd(x[0], cmul(A1, x[1])), cmul(A2, x[2]))];
        names = ['Phase a', 'Phase b', 'Phase c'];
      }
      const out = [];
      y.forEach(function (z, i) {
        out.push({ l: names[i] + ' magnitude', v: cabs(z) < 1e-12 * ref ? 0 : cabs(z), unit: '', hi: 1 }, { l: names[i] + ' angle', v: ang(z, ref), unit: '°' });
      });
      if (v.dir === 'p2s' && cabs(y[1]) > 0) out.push({ l: 'Unbalance factor (negative / positive)', v: 100 * cabs(y[2]) / cabs(y[1]), unit: '%' });
      return { out: out };
    },
    formula:
      '<div class="eq">V₀ = (V<sub>a</sub> + V<sub>b</sub> + V<sub>c</sub>)/3, V₁ = (V<sub>a</sub> + aV<sub>b</sub> + a²V<sub>c</sub>)/3, V₂ = (V<sub>a</sub> + a²V<sub>b</sub> + aV<sub>c</sub>)/3</div>' +
      '<div class="eq">V<sub>a</sub> = V₀ + V₁ + V₂, V<sub>b</sub> = V₀ + a²V₁ + aV₂, V<sub>c</sub> = V₀ + aV₁ + a²V₂</div>' +
      '<p>a = 1∠120°. Sequence components are those of phase a. Results are in the same unit as the inputs.</p>'
  });

  add({
    id: 'ps-faults', cat: PS,
    title: 'Fault currents from sequence impedances',
    desc: 'Three-phase, single line-to-ground, line-to-line, and double line-to-ground fault currents from the Thevenin sequence reactances at the fault.',
    keys: 'unsymmetrical fault SLG LL DLG LLG sequence network short circuit per unit',
    inputs: [
      { k: 'E', label: 'Prefault voltage', d: 1, unit: 'pu' },
      { k: 'X1', label: 'Positive sequence reactance X₁', d: 0.2, unit: 'pu' },
      { k: 'X2', label: 'Negative sequence reactance X₂', d: 0.2, unit: 'pu' },
      { k: 'X0', label: 'Zero sequence reactance X₀', d: 0.1, unit: 'pu' },
      { k: 'Rf', label: 'Fault resistance', d: 0, unit: 'pu' },
      { k: 'Ib', label: 'Base current (0 to skip amps)', q: 'I', d: 0 }
    ],
    compute: function (v) {
      if (!(v.E > 0 && v.X1 > 0 && v.X2 > 0 && v.X0 >= 0) || v.Rf < 0) return { warn: 'Voltage, X₁, and X₂ must be positive. X₀ and the fault resistance cannot be negative.' };
      const E = cx(v.E, 0), Z1 = cx(0, v.X1), Z2 = cx(0, v.X2), Z0 = cx(0, v.X0), Zf = cx(v.Rf, 0), Z3f = cx(3 * v.Rf, 0);
      const i3 = cabs(cdiv(E, cadd(Z1, Zf)));
      const islg = 3 * cabs(cdiv(E, cadd(cadd(cadd(Z1, Z2), Z0), Z3f)));
      const ill = S3 * cabs(cdiv(E, cadd(cadd(Z1, Z2), Zf)));
      const Z0g = cadd(Z0, Z3f), par = cdiv(cmul(Z2, Z0g), cadd(Z2, Z0g));
      const Ia1 = cdiv(E, cadd(Z1, par));
      const Ia2 = scale(cmul(Ia1, cdiv(Z0g, cadd(Z2, Z0g))), -1), Ia0 = scale(cmul(Ia1, cdiv(Z2, cadd(Z2, Z0g))), -1);
      const Ib = cadd(cadd(Ia0, cmul(A2, Ia1)), cmul(A1, Ia2));
      const list = [['Three-phase fault current', i3], ['Single line-to-ground fault current', islg], ['Line-to-line fault current', ill],
        ['Double line-to-ground fault: line current', cabs(Ib)], ['Double line-to-ground fault: ground current', 3 * cabs(Ia0)]];
      const out = list.map(function (r, i) { return { l: r[0], v: r[1], unit: 'pu', hi: i < 3 ? 1 : 0 }; });
      const res = { out: out };
      if (v.Ib > 0) res.html = EE.tbl(['Fault', 'Current'], list.map(function (r) { return [r[0], EE.q(r[1] * v.Ib, 'I')]; }), 1);
      return res;
    },
    formula:
      '<div class="eq">Three-phase: I = E / (Z₁ + Z<sub>f</sub>)</div>' +
      '<div class="eq">Single line-to-ground: I<sub>a</sub> = 3E / (Z₁ + Z₂ + Z₀ + 3Z<sub>f</sub>)</div>' +
      '<div class="eq">Line-to-line: |I<sub>b</sub>| = √3·E / |Z₁ + Z₂ + Z<sub>f</sub>|</div>' +
      '<div class="eq">Double line-to-ground: I<sub>a1</sub> = E / [Z₁ + Z₂(Z₀ + 3Z<sub>f</sub>) / (Z₂ + Z₀ + 3Z<sub>f</sub>)], I<sub>ground</sub> = 3I<sub>a0</sub></div>' +
      '<p>Z₁, Z₂, Z₀ are the Thevenin sequence impedances seen from the fault, taken here as pure reactances jX. Prefault load current is neglected. For the double line-to-ground case the fault resistance is in the common ground path.</p>'
  });

  add({
    id: 'ps-line', cat: PS,
    title: 'Transmission line: short and nominal-π models',
    desc: 'ABCD constants, sending-end voltage and current, voltage regulation, losses, and efficiency for a three-phase line.',
    keys: 'ABCD parameters medium line short line sending end receiving end regulation efficiency pi model',
    inputs: [
      { k: 'VR', label: 'Receiving-end voltage (line-to-line)', q: 'V', d: 220000 },
      { k: 'PR', label: 'Receiving-end real power (three-phase)', q: 'P', d: 100e6 },
      { k: 'pf', label: 'Load power factor', d: 0.9, unit: '' },
      { k: 'sense', label: 'Power factor sense', options: LAG },
      { k: 'R', label: 'Total series resistance per phase', q: 'R', d: 10 },
      { k: 'X', label: 'Total series reactance per phase', q: 'R', d: 50 },
      { k: 'Y', label: 'Total shunt susceptance per phase (0 for a short line)', q: 'G', d: 0.0006 }
    ],
    compute: function (v) {
      if (!(v.VR > 0 && v.PR > 0) || !pfOk(v.pf) || v.R < 0 || v.Y < 0) return { warn: 'Voltage and power must be positive, the power factor between 0 and 1, and R and Y not negative.' };
      const Vr = cx(v.VR / S3, 0), Im = v.PR / (S3 * v.VR * v.pf), th = Math.acos(v.pf) / D2R * (v.sense === 'lag' ? -1 : 1);
      const Ir = cpolar(Im, th), Z = cx(v.R, v.X), Y = cx(0, v.Y), ZY = cmul(Z, Y);
      const A = cadd(cx(1, 0), scale(ZY, 0.5)), B = Z, C = cmul(Y, cadd(cx(1, 0), scale(ZY, 0.25)));
      const Vs = cadd(cmul(A, Vr), cmul(B, Ir)), Is = cadd(cmul(C, Vr), cmul(A, Ir));
      const Ps = 3 * (Vs.re * Is.re + Vs.im * Is.im), Qs = 3 * (Vs.im * Is.re - Vs.re * Is.im);
      const reg = (cabs(Vs) / cabs(A) - cabs(Vr)) / cabs(Vr);
      return { out: [
        { l: 'A = D', t: fmt(cabs(A)) + ' ∠ ' + fmt(carg(A)) + '°' }, { l: 'B', t: pol(B, 'R') }, { l: 'C', t: pol(C, 'G') },
        { l: 'Receiving-end current', v: Im, q: 'I' },
        { l: 'Sending-end voltage (line-to-line)', v: cabs(Vs) * S3, q: 'V', hi: 1 }, { l: 'Sending-end voltage angle', v: carg(Vs), unit: '°' },
        { l: 'Sending-end current', v: cabs(Is), q: 'I', hi: 1 }, { l: 'Sending-end current angle', v: carg(Is), unit: '°' },
        { l: 'Sending-end real power', v: Ps, q: 'P' }, { l: 'Sending-end reactive power', v: Qs, q: 'Qr' },
        { l: 'Sending-end power factor', v: Ps / Math.hypot(Ps, Qs), unit: '' },
        { l: 'Line loss', v: Ps - v.PR, q: 'P' }, { l: 'Efficiency', v: 100 * v.PR / Ps, unit: '%', hi: 1 },
        { l: 'Voltage regulation', v: 100 * reg, unit: '%', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">V<sub>S</sub> = A·V<sub>R</sub> + B·I<sub>R</sub>, I<sub>S</sub> = C·V<sub>R</sub> + D·I<sub>R</sub></div>' +
      '<div class="eq">Nominal π: A = D = 1 + ZY/2, B = Z, C = Y(1 + ZY/4). Short line (Y = 0): A = D = 1, B = Z, C = 0</div>' +
      '<div class="eq">Regulation = (|V<sub>S</sub>|/|A| − |V<sub>R</sub>|) / |V<sub>R</sub>|</div>' +
      '<p>Per-phase analysis with line-to-neutral voltages. Z = R + jX and Y = jB are totals for the line. The short model suits lines under about 80 km (50 mi), the nominal-π model up to about 250 km (150 mi). Longer lines need the distributed (hyperbolic) model.</p>'
  });

  add({
    id: 'ps-line-lc', cat: PS,
    title: 'Line inductance and capacitance from geometry',
    desc: 'Per-phase inductance, capacitance, and reactances of a three-phase overhead line from conductor spacing and size.',
    keys: 'GMD GMR geometric mean distance radius transposed overhead line inductive reactance',
    inputs: [
      { k: 'D12', label: 'Spacing between conductors 1 and 2', q: 'len', d: 4 },
      { k: 'D23', label: 'Spacing between conductors 2 and 3', q: 'len', d: 4 },
      { k: 'D31', label: 'Spacing between conductors 3 and 1', q: 'len', d: 8 },
      { k: 'r', label: 'Conductor radius', q: 'len', d: 0.0125, du: 'mm' },
      { k: 'gmr', label: 'Conductor GMR (0 to use 0.7788 × radius)', q: 'len', d: 0, du: 'mm' },
      { k: 'f', label: 'Frequency', q: 'f', d: 60 },
      { k: 'len', label: 'Line length', q: 'len', d: 100000 }
    ],
    compute: function (v) {
      if (!(v.D12 > 0 && v.D23 > 0 && v.D31 > 0 && v.r > 0 && v.f > 0 && v.len > 0) || v.gmr < 0) return { warn: 'Spacings, radius, frequency, and length must be greater than zero.' };
      const gmd = Math.cbrt(v.D12 * v.D23 * v.D31), gmr = v.gmr > 0 ? v.gmr : 0.7788 * v.r;
      if (gmd <= v.r) return { warn: 'The spacing must be much larger than the conductor radius.' };
      const L = 2e-7 * Math.log(gmd / gmr), Cn = TWO_PI * 8.8541878e-12 / Math.log(gmd / v.r), w = TWO_PI * v.f;
      return { out: [
        { l: 'Geometric mean distance GMD', v: gmd, q: 'len' }, { l: 'GMR used', v: gmr, q: 'len' },
        { l: 'Inductance per km', v: L * 1000, q: 'L', hi: 1 }, { l: 'Inductive reactance per km', v: w * L * 1000, q: 'R' },
        { l: 'Capacitance to neutral per km', v: Cn * 1000, q: 'C', hi: 1 }, { l: 'Capacitive reactance for 1 km', v: 1 / (w * Cn * 1000), q: 'R' },
        { l: 'Total inductive reactance', v: w * L * v.len, q: 'R' }, { l: 'Total shunt susceptance', v: w * Cn * v.len, q: 'G' },
        { l: 'Surge impedance √(L/C)', v: Math.sqrt(L / Cn), q: 'R' }
      ] };
    },
    formula:
      '<div class="eq">L = 2×10⁻⁷·ln(GMD/GMR) H/m, C<sub>n</sub> = 2πε₀ / ln(GMD/r) F/m</div>' +
      '<div class="eq">GMD = (D₁₂·D₂₃·D₃₁)<sup>1/3</sup>, GMR = 0.7788·r for a solid round conductor</div>' +
      '<p>One conductor per phase, fully transposed, ground effect neglected. For stranded and ACSR conductors take the GMR from the manufacturer table. Shunt capacitive reactance falls as the line gets longer, so the 1 km value is divided by the length in km.</p>'
  });

  add({
    id: 'ps-sil', cat: PS,
    title: 'Surge impedance loading',
    desc: 'Surge (characteristic) impedance and surge impedance loading of a lossless line.',
    keys: 'SIL characteristic impedance natural loading propagation velocity',
    inputs: [
      { k: 'L', label: 'Series inductance per km', q: 'L', d: 0.001 },
      { k: 'C', label: 'Shunt capacitance per km', q: 'C', d: 1.1e-8 },
      { k: 'VL', label: 'Line-to-line voltage', q: 'V', d: 345000 }
    ],
    compute: function (v) {
      if (!(v.L > 0 && v.C > 0 && v.VL > 0)) return { warn: 'All inputs must be greater than zero.' };
      const Zc = Math.sqrt(v.L / v.C);
      return { out: [
        { l: 'Surge impedance Z<sub>c</sub>', v: Zc, q: 'R', hi: 1 }, { l: 'Surge impedance loading', v: v.VL * v.VL / Zc, q: 'P', hi: 1 },
        { l: 'Line current at SIL', v: v.VL / (S3 * Zc), q: 'I' }, { l: 'Propagation velocity', v: 1 / Math.sqrt(v.L * v.C), unit: 'km/s' }
      ] };
    },
    formula: '<div class="eq">Z<sub>c</sub> = √(L/C), SIL = V<sub>L</sub>² / Z<sub>c</sub>, velocity = 1/√(LC)</div><p>Lossless line. At SIL the line generates as much reactive power as it absorbs and the voltage profile is flat.</p>'
  });

  add({
    id: 'ps-transfer', cat: PS,
    title: 'Power transfer between two buses',
    desc: 'Real and reactive power through a reactance from the bus voltages and power angle, the maximum transfer, and the angle for a given power.',
    keys: 'power angle equation steady state stability limit delta synchronizing',
    inputs: [
      { k: 'V1', label: 'Sending bus voltage (line-to-line)', q: 'V', d: 230000 },
      { k: 'V2', label: 'Receiving bus voltage (line-to-line)', q: 'V', d: 230000 },
      { k: 'X', label: 'Reactance between the buses (per phase)', q: 'R', d: 50 },
      { k: 'd', label: 'Power angle δ', d: 30, unit: '°' },
      { k: 'Pq', label: 'Power to find the angle for', q: 'P', d: 400e6 }
    ],
    compute: function (v) {
      if (!(v.V1 > 0 && v.V2 > 0 && v.X > 0)) return { warn: 'Voltages and reactance must be greater than zero.' };
      const Pm = v.V1 * v.V2 / v.X, d = v.d * D2R;
      const out = [
        { l: 'Real power transferred', v: Pm * Math.sin(d), q: 'P', hi: 1 }, { l: 'Maximum power (δ = 90°)', v: Pm, q: 'P', hi: 1 },
        { l: 'Reactive power leaving the sending bus', v: (v.V1 * v.V1 - v.V1 * v.V2 * Math.cos(d)) / v.X, q: 'Qr' },
        { l: 'Reactive power arriving at the receiving bus', v: (v.V1 * v.V2 * Math.cos(d) - v.V2 * v.V2) / v.X, q: 'Qr' },
        { l: 'Synchronizing power coefficient', v: Pm * Math.cos(d) * D2R, q: 'P' }
      ];
      if (Math.abs(v.Pq) <= Pm) out.push({ l: 'Angle for the given power', v: Math.asin(v.Pq / Pm) / D2R, unit: '°', hi: 1 });
      else out.push({ l: 'Angle for the given power', t: 'Not possible: above the maximum' });
      return { out: out, note: 'The synchronizing power coefficient is per degree of angle.' };
    },
    formula:
      '<div class="eq">P = V₁V₂·sin δ / X, P<sub>max</sub> = V₁V₂ / X</div>' +
      '<div class="eq">Q<sub>S</sub> = (V₁² − V₁V₂cos δ)/X, Q<sub>R</sub> = (V₁V₂cos δ − V₂²)/X</div>' +
      '<p>Lossless link (resistance and shunt capacitance neglected). Line-to-line voltages give three-phase power directly.</p>'
  });

  add({
    id: 'ps-factors', cat: PS,
    title: 'Load, demand, and diversity factors',
    desc: 'Average demand and the standard utility load factors from energy, peak demand, and connected load.',
    keys: 'load factor demand factor diversity factor coincidence utilization average demand',
    inputs: [
      { k: 'E', label: 'Energy used in the period', q: 'E', d: 3.6e6 * 36000, du: 'kWh' },
      { k: 'T', label: 'Length of the period', q: 't', d: 3600 * 720, du: 'hr' },
      { k: 'Pk', label: 'Peak (maximum) demand', q: 'P', d: 100000 },
      { k: 'Pc', label: 'Total connected load', q: 'P', d: 160000 },
      { k: 'Ps', label: 'Sum of the individual maximum demands', q: 'P', d: 130000 },
      { k: 'Pr', label: 'Rated capacity of the supply', q: 'P', d: 150000 }
    ],
    compute: function (v) {
      if (!(v.E >= 0 && v.T > 0 && v.Pk > 0 && v.Pc > 0 && v.Ps > 0 && v.Pr > 0)) return { warn: 'All inputs must be greater than zero.' };
      const avg = v.E / v.T;
      return { out: [
        { l: 'Average demand', v: avg, q: 'P' }, { l: 'Load factor (average / peak)', v: avg / v.Pk, unit: '', hi: 1 },
        { l: 'Demand factor (peak / connected load)', v: v.Pk / v.Pc, unit: '', hi: 1 },
        { l: 'Diversity factor (sum of individual peaks / system peak)', v: v.Ps / v.Pk, unit: '', hi: 1 },
        { l: 'Coincidence factor (1 / diversity factor)', v: v.Pk / v.Ps, unit: '' },
        { l: 'Utilization factor (peak / rated capacity)', v: v.Pk / v.Pr, unit: '' }
      ], warn: avg > v.Pk * 1.0001 ? 'The average demand is above the peak demand. Check the energy and period.' : undefined };
    },
    formula:
      '<div class="eq">Load factor = average demand / peak demand, average demand = energy / time</div>' +
      '<div class="eq">Demand factor = peak demand / connected load, diversity factor = Σ individual peaks / system peak</div>'
  });

  add({
    id: 'ps-cost', cat: PS,
    title: 'Energy use and electricity cost',
    desc: 'Energy used by a load and what it costs, with an optional demand charge.',
    keys: 'kWh electricity bill cost of running appliance demand charge tariff',
    inputs: [
      { k: 'P', label: 'Load power', q: 'P', d: 1500 },
      { k: 'h', label: 'Hours of use per day', d: 8, unit: 'h/day' },
      { k: 'days', label: 'Days', d: 30, unit: 'days' },
      { k: 'rate', label: 'Energy rate', d: 0.12, unit: '$/kWh' },
      { k: 'dc', label: 'Demand charge (0 if none)', d: 0, unit: '$/kW' }
    ],
    compute: function (v) {
      if (!(v.P >= 0 && v.h >= 0 && v.h <= 24 && v.days >= 0 && v.rate >= 0 && v.dc >= 0)) return { warn: 'Values cannot be negative and hours per day cannot exceed 24.' };
      const kwh = v.P / 1000 * v.h * v.days, ec = kwh * v.rate, dcost = v.P / 1000 * v.dc;
      const money = function (x) { return '$' + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
      return { out: [
        { l: 'Energy per day', v: v.P / 1000 * v.h, unit: 'kWh' }, { l: 'Energy for the period', v: kwh, unit: 'kWh', hi: 1 },
        { l: 'Energy cost', v: ec, unit: '$' }, { l: 'Demand charge', v: dcost, unit: '$' },
        { l: 'Total cost for the period', v: ec + dcost, unit: '$', hi: 1 }, { l: 'Total, formatted', t: money(ec + dcost) },
        { l: 'Energy cost per year at this usage', v: v.P / 1000 * v.h * 365 * v.rate, unit: '$' }
      ] };
    },
    formula: '<div class="eq">Energy (kWh) = P (kW) × hours, cost = energy × rate + peak kW × demand charge</div><p>The demand charge is applied once to the load power, as for one billing period.</p>'
  });

  add({
    id: 'ps-dispatch', cat: PS,
    title: 'Economic dispatch of two generators',
    desc: 'Split a load between two units so the total fuel cost is lowest, using equal incremental cost.',
    keys: 'economic load dispatch incremental cost lambda quadratic cost curve optimal',
    inputs: [
      { k: 'PD', label: 'Total load', d: 500, unit: 'MW' },
      { k: 'a1', label: 'Unit 1 cost: a (fixed)', d: 400, unit: '$/h' }, { k: 'b1', label: 'Unit 1 cost: b', d: 7, unit: '$/MWh' }, { k: 'c1', label: 'Unit 1 cost: c', d: 0.004, unit: '$/MW²h' },
      { k: 'a2', label: 'Unit 2 cost: a (fixed)', d: 500, unit: '$/h' }, { k: 'b2', label: 'Unit 2 cost: b', d: 6.3, unit: '$/MWh' }, { k: 'c2', label: 'Unit 2 cost: c', d: 0.006, unit: '$/MW²h' },
      { k: 'mn', label: 'Minimum output of each unit', d: 50, unit: 'MW' }, { k: 'mx', label: 'Maximum output of each unit', d: 400, unit: 'MW' }
    ],
    compute: function (v) {
      if (!(v.c1 > 0 && v.c2 > 0 && v.PD > 0)) return { warn: 'The load and both c coefficients must be greater than zero.' };
      if (!(v.mx > v.mn && v.mn >= 0)) return { warn: 'The maximum output must be above the minimum.' };
      if (v.PD < 2 * v.mn || v.PD > 2 * v.mx) return { warn: 'The load is outside what the two units can supply within their limits.' };
      let P1 = (v.b2 - v.b1 + 2 * v.c2 * v.PD) / (2 * (v.c1 + v.c2)), lim = '';
      const lo = Math.max(v.mn, v.PD - v.mx), hi = Math.min(v.mx, v.PD - v.mn);
      if (P1 < lo) { P1 = lo; lim = 'A unit limit is binding, so the incremental costs are not equal.'; }
      if (P1 > hi) { P1 = hi; lim = 'A unit limit is binding, so the incremental costs are not equal.'; }
      const P2 = v.PD - P1, cost = function (a, b, c, p) { return a + b * p + c * p * p; };
      return { out: [
        { l: 'Unit 1 output', v: P1, unit: 'MW', hi: 1 }, { l: 'Unit 2 output', v: P2, unit: 'MW', hi: 1 },
        { l: 'Unit 1 incremental cost', v: v.b1 + 2 * v.c1 * P1, unit: '$/MWh' }, { l: 'Unit 2 incremental cost', v: v.b2 + 2 * v.c2 * P2, unit: '$/MWh' },
        { l: 'Total cost', v: cost(v.a1, v.b1, v.c1, P1) + cost(v.a2, v.b2, v.c2, P2), unit: '$/h', hi: 1 }
      ], note: lim || undefined };
    },
    formula:
      '<div class="eq">C<sub>i</sub> = a<sub>i</sub> + b<sub>i</sub>P<sub>i</sub> + c<sub>i</sub>P<sub>i</sub>², dC<sub>i</sub>/dP<sub>i</sub> = b<sub>i</sub> + 2c<sub>i</sub>P<sub>i</sub> = λ</div>' +
      '<div class="eq">P₁ = (b₂ − b₁ + 2c₂P<sub>D</sub>) / [2(c₁ + c₂)], P₂ = P<sub>D</sub> − P₁</div>' +
      '<p>Transmission losses are neglected. If the result falls outside a unit limit, that unit is held at the limit and the other takes the rest.</p>'
  });

  // ============================ Machines and transformers ============================

  add({
    id: 'mt-ideal', cat: MT,
    title: 'Ideal transformer',
    desc: 'Secondary voltage, currents, and the load impedance referred to the primary, from the turns ratio.',
    keys: 'turns ratio step up step down reflected impedance referred primary secondary',
    inputs: [
      { k: 'N1', label: 'Primary turns N₁', d: 1000, unit: 'turns' }, { k: 'N2', label: 'Secondary turns N₂', d: 100, unit: 'turns' },
      { k: 'V1', label: 'Primary voltage', q: 'V', d: 2400 },
      { k: 'ZL', label: 'Load impedance on the secondary', q: 'R', d: 2.4 }
    ],
    compute: function (v) {
      if (!(v.N1 > 0 && v.N2 > 0 && v.ZL > 0)) return { warn: 'Turns and load impedance must be greater than zero.' };
      const a = v.N1 / v.N2, V2 = v.V1 / a, I2 = V2 / v.ZL;
      return { out: [
        { l: 'Turns ratio a = N₁/N₂', v: a, unit: '' }, { l: 'Secondary voltage', v: V2, q: 'V', hi: 1 },
        { l: 'Secondary current', v: I2, q: 'I', hi: 1 }, { l: 'Primary current', v: I2 / a, q: 'I', hi: 1 },
        { l: 'Load impedance referred to the primary (a²Z<sub>L</sub>)', v: a * a * v.ZL, q: 'R', hi: 1 }, { l: 'Apparent power', v: V2 * I2, q: 'S' }
      ] };
    },
    formula: '<div class="eq">V₁/V₂ = N₁/N₂ = a, I₁/I₂ = 1/a, Z′<sub>L</sub> = a²·Z<sub>L</sub></div><p>No losses, no leakage flux, and no magnetizing current.</p>'
  });

  add({
    id: 'mt-tests', cat: MT,
    title: 'Transformer open-circuit and short-circuit tests',
    desc: 'Core loss resistance, magnetizing reactance, and equivalent series resistance and reactance from the two standard tests.',
    keys: 'equivalent circuit parameters no load test impedance test Rc Xm Req Xeq',
    inputs: [
      { k: 'Voc', label: 'Open-circuit test voltage', q: 'V', d: 240 }, { k: 'Ioc', label: 'Open-circuit test current', q: 'I', d: 2 }, { k: 'Poc', label: 'Open-circuit test power', q: 'P', d: 120 },
      { k: 'Vsc', label: 'Short-circuit test voltage', q: 'V', d: 48 }, { k: 'Isc', label: 'Short-circuit test current', q: 'I', d: 20 }, { k: 'Psc', label: 'Short-circuit test power', q: 'P', d: 600 }
    ],
    compute: function (v) {
      if (!(v.Voc > 0 && v.Ioc > 0 && v.Poc > 0 && v.Vsc > 0 && v.Isc > 0 && v.Psc > 0)) return { warn: 'All six readings must be greater than zero.' };
      if (v.Poc > v.Voc * v.Ioc || v.Psc > v.Vsc * v.Isc) return { warn: 'A test power is larger than V × I, which is not possible. Check the readings.' };
      const Rc = v.Voc * v.Voc / v.Poc, Ic = v.Voc / Rc, Im = Math.sqrt(v.Ioc * v.Ioc - Ic * Ic);
      const Req = v.Psc / (v.Isc * v.Isc), Zeq = v.Vsc / v.Isc;
      return { out: [
        { l: 'Core loss resistance R<sub>c</sub>', v: Rc, q: 'R', hi: 1 }, { l: 'Magnetizing reactance X<sub>m</sub>', v: v.Voc / Im, q: 'R', hi: 1 },
        { l: 'Core loss current', v: Ic, q: 'I' }, { l: 'Magnetizing current', v: Im, q: 'I' }, { l: 'No-load power factor', v: v.Poc / (v.Voc * v.Ioc), unit: '' },
        { l: 'Equivalent resistance R<sub>eq</sub>', v: Req, q: 'R', hi: 1 }, { l: 'Equivalent reactance X<sub>eq</sub>', v: Math.sqrt(Zeq * Zeq - Req * Req), q: 'R', hi: 1 },
        { l: 'Equivalent impedance Z<sub>eq</sub>', v: Zeq, q: 'R' }
      ], note: 'Each result is referred to the side where that test was measured: usually the low-voltage side for the open-circuit test and the high-voltage side for the short-circuit test. Multiply or divide by a² to move a value to the other side.' };
    },
    formula:
      '<div class="eq">Open circuit: R<sub>c</sub> = V<sub>oc</sub>²/P<sub>oc</sub>, I<sub>m</sub> = √(I<sub>oc</sub>² − (V<sub>oc</sub>/R<sub>c</sub>)²), X<sub>m</sub> = V<sub>oc</sub>/I<sub>m</sub></div>' +
      '<div class="eq">Short circuit: R<sub>eq</sub> = P<sub>sc</sub>/I<sub>sc</sub>², Z<sub>eq</sub> = V<sub>sc</sub>/I<sub>sc</sub>, X<sub>eq</sub> = √(Z<sub>eq</sub>² − R<sub>eq</sub>²)</div>' +
      '<p>Single-phase readings. The series drop is neglected in the open-circuit test and the shunt branch in the short-circuit test.</p>'
  });

  add({
    id: 'mt-regeff', cat: MT,
    title: 'Transformer regulation and efficiency',
    desc: 'Voltage regulation, losses, and efficiency at any load and power factor, and the load at which efficiency peaks.',
    keys: 'voltage regulation copper loss core loss all day efficiency maximum efficiency',
    inputs: [
      { k: 'S', label: 'Rated apparent power', q: 'S', d: 10000 }, { k: 'V2', label: 'Rated secondary voltage', q: 'V', d: 240 },
      { k: 'Req', label: 'Equivalent resistance referred to the secondary', q: 'R', d: 0.1 },
      { k: 'Xeq', label: 'Equivalent reactance referred to the secondary', q: 'R', d: 0.2 },
      { k: 'Pc', label: 'Core loss', q: 'P', d: 100 },
      { k: 'x', label: 'Load as a share of rated', d: 100, unit: '%' },
      { k: 'pf', label: 'Load power factor', d: 0.8, unit: '' }, { k: 'sense', label: 'Power factor sense', options: LAG }
    ],
    compute: function (v) {
      if (!(v.S > 0 && v.V2 > 0 && v.x > 0) || v.Req < 0 || v.Xeq < 0 || v.Pc < 0 || !pfOk(v.pf)) return { warn: 'Check the inputs: rating, voltage, and load must be positive and the power factor between 0 and 1.' };
      const I = v.x / 100 * v.S / v.V2, th = Math.acos(v.pf) / D2R * (v.sense === 'lag' ? -1 : 1);
      const V1 = cadd(cx(v.V2, 0), cmul(cpolar(I, th), cx(v.Req, v.Xeq)));
      const Pout = v.x / 100 * v.S * v.pf, Pcu = I * I * v.Req, Pfl = Math.pow(v.S / v.V2, 2) * v.Req;
      const out = [
        { l: 'Load current', v: I, q: 'I' }, { l: 'No-load secondary voltage (source referred)', v: cabs(V1), q: 'V' },
        { l: 'Voltage regulation', v: 100 * (cabs(V1) - v.V2) / v.V2, unit: '%', hi: 1 },
        { l: 'Output power', v: Pout, q: 'P' }, { l: 'Copper loss', v: Pcu, q: 'P' }, { l: 'Core loss', v: v.Pc, q: 'P' },
        { l: 'Efficiency', v: 100 * Pout / (Pout + Pcu + v.Pc), unit: '%', hi: 1 }
      ];
      if (Pfl > 0 && v.Pc > 0) {
        const xm = Math.sqrt(v.Pc / Pfl);
        out.push({ l: 'Load for maximum efficiency', v: 100 * xm, unit: '% of rated' },
          { l: 'Maximum efficiency at this power factor', v: 100 * xm * v.S * v.pf / (xm * v.S * v.pf + 2 * v.Pc), unit: '%' });
      }
      return { out: out };
    },
    formula:
      '<div class="eq">V₁′ = V₂ + I·(R<sub>eq</sub> + jX<sub>eq</sub>), regulation = (|V₁′| − V₂) / V₂</div>' +
      '<div class="eq">η = P<sub>out</sub> / (P<sub>out</sub> + I²R<sub>eq</sub> + P<sub>core</sub>)</div>' +
      '<div class="eq">Maximum efficiency when copper loss = core loss: load fraction = √(P<sub>core</sub> / P<sub>cu,rated</sub>)</div>' +
      '<p>Simplified equivalent circuit referred to the secondary, with rated voltage held at the load. A leading load can give negative regulation.</p>'
  });

  add({
    id: 'mt-auto', cat: MT,
    title: 'Autotransformer rating',
    desc: 'Voltages and the increased apparent power rating when a two-winding transformer is reconnected as an autotransformer.',
    keys: 'autotransformer power rating advantage series common winding conducted transformed',
    inputs: [
      { k: 'S', label: 'Two-winding rating', q: 'S', d: 10000 },
      { k: 'Vc', label: 'Common winding rated voltage', q: 'V', d: 2400 },
      { k: 'Vse', label: 'Series winding rated voltage', q: 'V', d: 240 }
    ],
    compute: function (v) {
      if (!(v.S > 0 && v.Vc > 0 && v.Vse > 0)) return { warn: 'All inputs must be greater than zero.' };
      const VH = v.Vc + v.Vse, Sa = v.S * VH / v.Vse;
      return { out: [
        { l: 'Low-side voltage', v: v.Vc, q: 'V' }, { l: 'High-side voltage', v: VH, q: 'V', hi: 1 },
        { l: 'Autotransformer rating', v: Sa, q: 'S', hi: 1 }, { l: 'Rating advantage', v: Sa / v.S, unit: '×' },
        { l: 'Power transferred by induction', v: v.S, q: 'S' }, { l: 'Power transferred by conduction', v: Sa - v.S, q: 'S' },
        { l: 'Series winding current at rating', v: v.S / v.Vse, q: 'I' }, { l: 'Common winding current at rating', v: v.S / v.Vc, q: 'I' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>H</sub> = V<sub>common</sub> + V<sub>series</sub>, S<sub>auto</sub> = S·(V<sub>common</sub> + V<sub>series</sub>) / V<sub>series</sub></div>' +
      '<p>Additive connection with both windings at their rated voltage and current. The windings are no longer isolated from each other.</p>'
  });

  add({
    id: 'mt-3ph-conn', cat: MT,
    title: 'Three-phase transformer connections',
    desc: 'Secondary line voltage, line-voltage ratio, and phase shift for Y-Y, Y-Δ, Δ-Y, and Δ-Δ banks.',
    keys: 'wye delta transformer bank line voltage ratio 30 degree phase shift',
    inputs: [
      { k: 'c', label: 'Connection (primary-secondary)', options: [['YY', 'Y-Y'], ['YD', 'Y-Δ'], ['DY', 'Δ-Y'], ['DD', 'Δ-Δ']] },
      { k: 'VL', label: 'Primary line-to-line voltage', q: 'V', d: 13800 },
      { k: 'a', label: 'Turns ratio of each phase a = N<sub>p</sub>/N<sub>s</sub>', d: 28.75, unit: '' }
    ],
    compute: function (v) {
      if (!(v.VL > 0 && v.a > 0)) return { warn: 'Voltage and turns ratio must be greater than zero.' };
      const k = { YY: v.a, YD: S3 * v.a, DY: v.a / S3, DD: v.a }[v.c];
      const Vpp = v.c[0] === 'Y' ? v.VL / S3 : v.VL, Vps = Vpp / v.a;
      return { out: [
        { l: 'Primary winding (phase) voltage', v: Vpp, q: 'V' }, { l: 'Secondary winding (phase) voltage', v: Vps, q: 'V' },
        { l: 'Secondary line-to-line voltage', v: v.VL / k, q: 'V', hi: 1 }, { l: 'Line voltage ratio V<sub>LP</sub>/V<sub>LS</sub>', v: k, unit: '', hi: 1 },
        { l: 'Phase shift', t: v.c === 'YY' || v.c === 'DD' ? 'None' : '30° between primary and secondary line voltages' }
      ], note: v.c === 'YD' || v.c === 'DY' ? 'Under the ANSI/IEEE standard connection the high-voltage side leads the low-voltage side by 30°.' : undefined };
    },
    formula:
      '<div class="eq">Y-Y and Δ-Δ: V<sub>LP</sub>/V<sub>LS</sub> = a. Y-Δ: V<sub>LP</sub>/V<sub>LS</sub> = √3·a. Δ-Y: V<sub>LP</sub>/V<sub>LS</sub> = a/√3</div>' +
      '<p>a is the turns ratio of one phase (primary winding voltage over secondary winding voltage). Ideal transformers.</p>'
  });

  add({
    id: 'mt-sync-speed', cat: MT,
    title: 'Synchronous speed and slip',
    desc: 'Synchronous speed from frequency and poles, and the slip and rotor frequency of an induction motor.',
    keys: 'rpm poles 120f/P slip rotor frequency induction motor speed',
    inputs: [
      { k: 'f', label: 'Supply frequency', q: 'f', d: 60 }, { k: 'p', label: 'Number of poles', d: 4, unit: 'poles' },
      { k: 'n', label: 'Rotor speed', d: 1750, unit: 'rpm' }
    ],
    compute: function (v) {
      if (!(v.f > 0 && v.p >= 2) || v.p % 2 !== 0) return { warn: 'Frequency must be positive and the pole count an even number of 2 or more.' };
      const ns = 120 * v.f / v.p, s = (ns - v.n) / ns;
      return { out: [
        { l: 'Synchronous speed', v: ns, unit: 'rpm', hi: 1 }, { l: 'Synchronous speed', v: ns * TWO_PI / 60, unit: 'rad/s' },
        { l: 'Slip', v: 100 * s, unit: '%', hi: 1 }, { l: 'Slip speed', v: ns - v.n, unit: 'rpm' }, { l: 'Rotor frequency', v: Math.abs(s) * v.f, q: 'f' }
      ], note: s < 0 ? 'Negative slip: the machine runs above synchronous speed, as a generator.' : undefined };
    },
    formula: '<div class="eq">n<sub>s</sub> = 120·f / P (rpm), s = (n<sub>s</sub> − n) / n<sub>s</sub>, f<sub>rotor</sub> = s·f</div>'
  });

  add({
    id: 'mt-induction', cat: MT,
    title: 'Induction motor equivalent circuit',
    desc: 'Input current, power factor, air-gap power, torque, efficiency, and starting and breakdown torque from the per-phase equivalent circuit, with the torque-speed curve.',
    keys: 'three phase induction motor per phase model air gap power pullout torque breakdown starting torque slip curve',
    inputs: [
      { k: 'VL', label: 'Line-to-line voltage', q: 'V', d: 460 }, { k: 'f', label: 'Frequency', q: 'f', d: 60 }, { k: 'p', label: 'Number of poles', d: 4, unit: 'poles' },
      { k: 'R1', label: 'Stator resistance R₁', q: 'R', d: 0.641 }, { k: 'X1', label: 'Stator leakage reactance X₁', q: 'R', d: 1.106 },
      { k: 'R2', label: 'Rotor resistance R₂ (referred)', q: 'R', d: 0.332 }, { k: 'X2', label: 'Rotor leakage reactance X₂ (referred)', q: 'R', d: 0.464 },
      { k: 'Xm', label: 'Magnetizing reactance X<sub>M</sub>', q: 'R', d: 26.3 },
      { k: 's', label: 'Slip', d: 2.2, unit: '%' }, { k: 'Prot', label: 'Rotational losses (friction, windage, core, stray)', q: 'P', d: 1100 }
    ],
    compute: function (v) {
      if (!(v.VL > 0 && v.f > 0 && v.p >= 2 && v.R2 > 0 && v.Xm > 0) || v.R1 < 0 || v.X1 < 0 || v.X2 < 0 || v.Prot < 0) return { warn: 'Voltage, frequency, R₂, and X<sub>M</sub> must be positive and the other values not negative.' };
      const s = v.s / 100;
      if (!(s > 0 && s <= 1)) return { warn: 'Slip must be above 0% and no more than 100% for motor operation.' };
      const Vp = v.VL / S3, ws = 4 * Math.PI * v.f / v.p, ns = 120 * v.f / v.p;
      const Z1 = cx(v.R1, v.X1), Zm = cx(0, v.Xm), Z2 = cx(v.R2 / s, v.X2);
      const Zin = cadd(Z1, EE.cpar(Zm, Z2)), I1 = cdiv(cx(Vp, 0), Zin);
      const I2 = cmul(I1, cdiv(Zm, cadd(Zm, Z2)));
      const Pin = 3 * Vp * I1.re, Pscl = 3 * Math.pow(cabs(I1), 2) * v.R1, Pag = 3 * Math.pow(cabs(I2), 2) * v.R2 / s;
      const Pconv = Pag * (1 - s), Pout = Pconv - v.Prot, wm = ws * (1 - s);
      const Vth = cabs(cdiv(cmul(cx(Vp, 0), Zm), cadd(Z1, Zm))), Zth = EE.cpar(Z1, Zm), Xs = Zth.im + v.X2;
      const T = function (sl) { return 3 * Vth * Vth * (v.R2 / sl) / (ws * (Math.pow(Zth.re + v.R2 / sl, 2) + Xs * Xs)); };
      const rt = Math.hypot(Zth.re, Xs), smax = v.R2 / rt, Tmax = 3 * Vth * Vth / (2 * ws * (Zth.re + rt));
      const xs = EE.linspace(0, ns * 0.999, 120);
      return { out: [
        { l: 'Synchronous speed', v: ns, unit: 'rpm' }, { l: 'Rotor speed', v: ns * (1 - s), unit: 'rpm' },
        { l: 'Stator current', v: cabs(I1), q: 'I', hi: 1 }, { l: 'Power factor', t: fmt(Math.cos(carg(I1) * D2R)) + (I1.im < 0 ? ' lagging' : ' leading') },
        { l: 'Input power', v: Pin, q: 'P' }, { l: 'Stator copper loss', v: Pscl, q: 'P' }, { l: 'Air-gap power', v: Pag, q: 'P' },
        { l: 'Rotor copper loss', v: s * Pag, q: 'P' }, { l: 'Converted (mechanical) power', v: Pconv, q: 'P' },
        { l: 'Induced torque', v: Pag / ws, q: 'Tq', hi: 1 }, { l: 'Output power', v: Pout, q: 'P', hi: 1 },
        { l: 'Output in horsepower', v: Pout / 745.69987, unit: 'hp' }, { l: 'Load torque', v: Pout / wm, q: 'Tq' },
        { l: 'Efficiency', v: 100 * Pout / Pin, unit: '%', hi: 1 },
        { l: 'Starting torque (s = 1)', v: T(1), q: 'Tq' }, { l: 'Breakdown (maximum) torque', v: Tmax, q: 'Tq' }, { l: 'Slip at breakdown torque', v: 100 * smax, unit: '%' },
        { l: 'Starting current (s = 1)', v: Vp / cabs(cadd(Z1, EE.cpar(Zm, cx(v.R2, v.X2)))), q: 'I' }
      ], warn: Pout <= 0 ? 'The rotational losses exceed the converted power at this slip.' : undefined,
      diagram: { xs: xs, line: 1, xlabel: 'Rotor speed (rpm)', series: [{ name: 'Induced torque', q: 'Tq', ys: xs.map(function (n) { return T(1 - n / ns); }) }] } };
    },
    formula:
      '<div class="eq">Z<sub>in</sub> = R₁ + jX₁ + jX<sub>M</sub> ∥ (R₂/s + jX₂), I₁ = V<sub>φ</sub>/Z<sub>in</sub></div>' +
      '<div class="eq">P<sub>AG</sub> = 3I₂²R₂/s, P<sub>conv</sub> = (1 − s)P<sub>AG</sub>, τ<sub>ind</sub> = P<sub>AG</sub>/ω<sub>sync</sub></div>' +
      '<div class="eq">τ = 3V<sub>TH</sub>²(R₂/s) / {ω<sub>sync</sub>[(R<sub>TH</sub> + R₂/s)² + (X<sub>TH</sub> + X₂)²]}</div>' +
      '<div class="eq">s<sub>max</sub> = R₂ / √(R<sub>TH</sub>² + (X<sub>TH</sub> + X₂)²), τ<sub>max</sub> = 3V<sub>TH</sub>² / {2ω<sub>sync</sub>[R<sub>TH</sub> + √(R<sub>TH</sub>² + (X<sub>TH</sub> + X₂)²)]}</div>' +
      '<p>Wye-equivalent per-phase circuit with the core loss lumped into the rotational losses. Parameters are constant with slip, so deep-bar and saturation effects at starting are not modelled.</p>'
  });

  add({
    id: 'mt-torque', cat: MT,
    title: 'Motor torque, power, and speed',
    desc: 'Find torque from power and speed, or power from torque and speed.',
    keys: 'torque horsepower rpm 5252 shaft power',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['T', 'Torque'], ['P', 'Power'], ['n', 'Speed']] },
      { k: 'P', label: 'Shaft power', q: 'P', d: 7456.9987, du: 'hp', show: function (v) { return v.mode !== 'P'; } },
      { k: 'T', label: 'Torque', q: 'Tq', d: 40, show: function (v) { return v.mode !== 'T'; } },
      { k: 'n', label: 'Speed', q: 'w', d: 1750 * TWO_PI / 60, du: 'rpm', show: function (v) { return v.mode !== 'n'; } }
    ],
    compute: function (v) {
      let P = v.P, T = v.T, w = v.n;
      if (v.mode === 'T') { if (!(w > 0)) return { warn: 'Speed must be greater than zero.' }; T = P / w; }
      else if (v.mode === 'P') P = T * w;
      else { if (!(T > 0)) return { warn: 'Torque must be greater than zero.' }; w = P / T; }
      return { out: [
        { l: 'Torque', v: T, q: 'Tq', hi: v.mode === 'T' ? 1 : 0 }, { l: 'Torque', v: T / 1.3558179, unit: 'lb·ft' },
        { l: 'Power', v: P, q: 'P', hi: v.mode === 'P' ? 1 : 0 }, { l: 'Power', v: P / 745.69987, unit: 'hp' },
        { l: 'Speed', v: w * 60 / TWO_PI, unit: 'rpm', hi: v.mode === 'n' ? 1 : 0 }, { l: 'Speed', v: w, unit: 'rad/s' }
      ] };
    },
    formula: '<div class="eq">P = τ·ω, ω = 2π·n/60</div><div class="eq">US units: hp = τ (lb·ft) × n (rpm) / 5252</div>'
  });

  add({
    id: 'mt-fla', cat: MT,
    title: 'Motor full-load current',
    desc: 'Line current of a motor from its output power, voltage, efficiency, and power factor.',
    keys: 'FLA full load amps hp to amps motor current three phase single phase',
    inputs: [
      { k: 'ph', label: 'Supply', options: [['3', 'Three-phase'], ['1', 'Single-phase'], ['dc', 'DC']] },
      { k: 'P', label: 'Rated output power', q: 'P', d: 7456.9987, du: 'hp' },
      { k: 'V', label: 'Voltage (line-to-line)', q: 'V', d: 460 },
      { k: 'eff', label: 'Efficiency', d: 90, unit: '%' },
      { k: 'pf', label: 'Power factor', d: 0.85, unit: '', show: function (v) { return v.ph !== 'dc'; } }
    ],
    compute: function (v) {
      const pf = v.ph === 'dc' ? 1 : v.pf, k = v.ph === '3' ? S3 : 1;
      if (!(v.P > 0 && v.V > 0 && v.eff > 0 && v.eff <= 100) || !pfOk(pf)) return { warn: 'Power and voltage must be positive, efficiency between 0 and 100%, and power factor between 0 and 1.' };
      const Pin = v.P / (v.eff / 100), I = Pin / (k * v.V * pf);
      return { out: [
        { l: 'Full-load current', v: I, q: 'I', hi: 1 }, { l: 'Electrical input power', v: Pin, q: 'P' },
        { l: 'Apparent power', v: Pin / pf, q: 'S' }, { l: 'Losses', v: Pin - v.P, q: 'P' }
      ], note: 'This is the current from nameplate-style data. For sizing conductors and protection, the NEC requires the full-load current tables in Article 430, which are not reproduced here.' };
    },
    formula: '<div class="eq">Three-phase: I = P<sub>out</sub> / (√3·V·η·PF). Single-phase: I = P<sub>out</sub> / (V·η·PF). DC: I = P<sub>out</sub> / (V·η)</div>'
  });

  add({
    id: 'mt-dc-motor', cat: MT,
    title: 'DC motor',
    desc: 'Back EMF, speed, torque, and efficiency of a shunt (or separately excited) or series DC motor from its constants.',
    keys: 'shunt series separately excited back emf armature K phi speed torque',
    inputs: [
      { k: 'type', label: 'Motor type', options: [['shunt', 'Shunt or separately excited'], ['series', 'Series']] },
      { k: 'Vt', label: 'Terminal voltage', q: 'V', d: 250 }, { k: 'Ia', label: 'Armature current', q: 'I', d: 50 },
      { k: 'Ra', label: 'Armature resistance', q: 'R', d: 0.2 },
      { k: 'Rs', label: 'Series field resistance', q: 'R', d: 0.1, show: function (v) { return v.type === 'series'; } },
      { k: 'Rf', label: 'Shunt field resistance (0 if separately excited)', q: 'R', d: 125, show: function (v) { return v.type === 'shunt'; } },
      { k: 'K', label: 'Machine constant Kφ', d: 1.5, unit: 'V·s/rad', show: function (v) { return v.type === 'shunt'; } },
      { k: 'Kf', label: 'Series constant K<sub>f</sub> (Kφ = K<sub>f</sub>·I<sub>a</sub>)', d: 0.03, unit: 'V·s/(rad·A)', show: function (v) { return v.type === 'series'; } },
      { k: 'Prot', label: 'Rotational losses', q: 'P', d: 500 }
    ],
    compute: function (v) {
      if (!(v.Vt > 0 && v.Ia > 0) || v.Ra < 0 || v.Prot < 0) return { warn: 'Voltage and armature current must be positive.' };
      const ser = v.type === 'series', Rt = v.Ra + (ser ? v.Rs : 0), Ea = v.Vt - v.Ia * Rt, Kp = ser ? v.Kf * v.Ia : v.K;
      if (!(Kp > 0)) return { warn: 'The machine constant must be greater than zero.' };
      if (Ea <= 0) return { warn: 'The armature drop is larger than the terminal voltage. Reduce the current or resistance.' };
      const w = Ea / Kp, If = !ser && v.Rf > 0 ? v.Vt / v.Rf : 0, Pin = v.Vt * (v.Ia + If), Pout = Ea * v.Ia - v.Prot;
      return { out: [
        { l: 'Back EMF E<sub>a</sub>', v: Ea, q: 'V', hi: 1 }, { l: 'Speed', v: w * 60 / TWO_PI, unit: 'rpm', hi: 1 }, { l: 'Speed', v: w, unit: 'rad/s' },
        { l: 'Developed torque', v: Kp * v.Ia, q: 'Tq', hi: 1 }, { l: 'Developed power E<sub>a</sub>I<sub>a</sub>', v: Ea * v.Ia, q: 'P' },
        { l: 'Field current', v: ser ? v.Ia : If, q: 'I' }, { l: 'Line current', v: v.Ia + If, q: 'I' }, { l: 'Input power', v: Pin, q: 'P' },
        { l: 'Shaft output power', v: Pout, q: 'P' }, { l: 'Shaft torque', v: Pout / w, q: 'Tq' }, { l: 'Efficiency', v: 100 * Pout / Pin, unit: '%', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">E<sub>a</sub> = V<sub>t</sub> − I<sub>a</sub>R<sub>a</sub> (shunt), E<sub>a</sub> = V<sub>t</sub> − I<sub>a</sub>(R<sub>a</sub> + R<sub>s</sub>) (series)</div>' +
      '<div class="eq">E<sub>a</sub> = Kφ·ω, τ = Kφ·I<sub>a</sub>. Series motor on the linear part of the curve: Kφ = K<sub>f</sub>I<sub>a</sub>, so τ = K<sub>f</sub>I<sub>a</sub>²</div>' +
      '<p>Armature reaction and brush drop are neglected. Kφ in V·s/rad equals N·m/A.</p>'
  });

  add({
    id: 'mt-dc-gen', cat: MT,
    title: 'DC machine generated EMF',
    desc: 'Generated voltage of a DC machine from conductors, poles, flux, and speed, and the terminal voltage under load.',
    keys: 'dc generator emf equation lap wave winding armature conductors flux per pole',
    inputs: [
      { k: 'w', label: 'Winding', options: [['lap', 'Lap (parallel paths = poles)'], ['wave', 'Wave (2 parallel paths)']] },
      { k: 'Z', label: 'Armature conductors Z', d: 500, unit: '' }, { k: 'p', label: 'Poles', d: 4, unit: 'poles' },
      { k: 'phi', label: 'Flux per pole', q: 'Wb', d: 0.02 }, { k: 'n', label: 'Speed', d: 1200, unit: 'rpm' },
      { k: 'Ia', label: 'Armature current', q: 'I', d: 40 }, { k: 'Ra', label: 'Armature resistance', q: 'R', d: 0.25 }
    ],
    compute: function (v) {
      if (!(v.Z > 0 && v.p >= 2 && v.phi > 0 && v.n > 0) || v.Ra < 0) return { warn: 'Conductors, poles, flux, and speed must be greater than zero.' };
      const a = v.w === 'lap' ? v.p : 2, Ea = v.Z * v.p * v.phi * v.n / (60 * a), K = v.Z * v.p / (TWO_PI * a);
      return { out: [
        { l: 'Parallel paths', v: a, unit: '' }, { l: 'Generated EMF E<sub>a</sub>', v: Ea, q: 'V', hi: 1 },
        { l: 'Terminal voltage as a generator (E<sub>a</sub> − I<sub>a</sub>R<sub>a</sub>)', v: Ea - v.Ia * v.Ra, q: 'V', hi: 1 },
        { l: 'Machine constant K = ZP/(2πa)', v: K, unit: '' }, { l: 'Developed torque KφI<sub>a</sub>', v: K * v.phi * v.Ia, q: 'Tq' },
        { l: 'Developed power', v: Ea * v.Ia, q: 'P' }
      ] };
    },
    formula: '<div class="eq">E<sub>a</sub> = Z·P·φ·n / (60·a) = K·φ·ω, K = Z·P / (2π·a)</div><p>a = P for a simplex lap winding and a = 2 for a simplex wave winding. n in rpm, φ in webers.</p>'
  });

  add({
    id: 'mt-syncgen', cat: MT,
    title: 'Synchronous generator',
    desc: 'Internal generated voltage, power angle, and voltage regulation of a cylindrical-rotor generator at a given load.',
    keys: 'alternator internal voltage EA torque angle synchronous reactance regulation round rotor',
    inputs: [
      { k: 'VL', label: 'Terminal voltage (line-to-line)', q: 'V', d: 480 },
      { k: 'S', label: 'Load apparent power (three-phase)', q: 'S', d: 49883 },
      { k: 'pf', label: 'Load power factor', d: 0.8, unit: '' }, { k: 'sense', label: 'Power factor sense', options: LAG },
      { k: 'Ra', label: 'Armature resistance per phase', q: 'R', d: 0 }, { k: 'Xs', label: 'Synchronous reactance per phase', q: 'R', d: 1 }
    ],
    compute: function (v) {
      if (!(v.VL > 0 && v.S >= 0 && v.Xs > 0) || v.Ra < 0 || !pfOk(v.pf)) return { warn: 'Voltage and synchronous reactance must be positive and the power factor between 0 and 1.' };
      const Vp = v.VL / S3, I = v.S / (S3 * v.VL), th = Math.acos(v.pf) / D2R * (v.sense === 'lag' ? -1 : 1);
      const Ea = cadd(cx(Vp, 0), cmul(cpolar(I, th), cx(v.Ra, v.Xs)));
      return { out: [
        { l: 'Phase voltage', v: Vp, q: 'V' }, { l: 'Armature current', v: I, q: 'I' },
        { l: 'Internal generated voltage E<sub>A</sub> (per phase)', v: cabs(Ea), q: 'V', hi: 1 }, { l: 'Power (torque) angle δ', v: carg(Ea), unit: '°', hi: 1 },
        { l: 'Voltage regulation', v: 100 * (cabs(Ea) - Vp) / Vp, unit: '%', hi: 1 },
        { l: 'Real power output', v: v.S * v.pf, q: 'P' }, { l: 'Maximum power at this excitation (R<sub>A</sub> neglected)', v: 3 * Vp * cabs(Ea) / v.Xs, q: 'P' }
      ] };
    },
    formula:
      '<div class="eq">E<sub>A</sub> = V<sub>φ</sub> + I<sub>A</sub>(R<sub>A</sub> + jX<sub>S</sub>), regulation = (|E<sub>A</sub>| − V<sub>φ</sub>) / V<sub>φ</sub></div>' +
      '<div class="eq">P = 3V<sub>φ</sub>E<sub>A</sub>·sin δ / X<sub>S</sub></div>' +
      '<p>Wye-connected cylindrical-rotor machine, unsaturated. For a synchronous motor the sign of the I<sub>A</sub> term reverses.</p>'
  });

  add({
    id: 'mt-stepper', cat: MT,
    title: 'Stepper motor',
    desc: 'Steps per revolution, shaft speed from the pulse rate, and a rough maximum speed from winding inductance and supply voltage.',
    keys: 'step angle microstepping pulse rate rpm steps per revolution max speed',
    inputs: [
      { k: 'ang', label: 'Full step angle', d: 1.8, unit: '°' }, { k: 'micro', label: 'Microsteps per full step', d: 1, unit: '' },
      { k: 'fp', label: 'Pulse (step) rate', q: 'f', d: 1000 },
      { k: 'V', label: 'Driver supply voltage', q: 'V', d: 24 }, { k: 'L', label: 'Winding inductance', q: 'L', d: 0.004 }, { k: 'I', label: 'Rated phase current', q: 'I', d: 2 }
    ],
    compute: function (v) {
      if (!(v.ang > 0 && v.ang <= 90 && v.micro >= 1 && v.fp >= 0 && v.V > 0 && v.L > 0 && v.I > 0)) return { warn: 'Check the inputs: all must be positive and the step angle no more than 90°.' };
      const spr = 360 / v.ang, rps = v.fp / (spr * v.micro), tstep = 2 * v.L * v.I / v.V, rmax = 1 / (tstep * spr);
      return { out: [
        { l: 'Full steps per revolution', v: spr, unit: '' }, { l: 'Pulses per revolution', v: spr * v.micro, unit: '' },
        { l: 'Shaft speed', v: rps * 60, unit: 'rpm', hi: 1 }, { l: 'Shaft speed', v: rps, unit: 'rev/s' },
        { l: 'Angle per pulse', v: v.ang / v.micro, unit: '°' },
        { l: 'Minimum time per full step (estimate)', v: tstep, q: 't' }, { l: 'Maximum speed (estimate)', v: rmax * 60, unit: 'rpm', hi: 1 },
        { l: 'Maximum power (estimate)', v: v.I * v.V, q: 'P' }
      ], note: 'The maximum speed is a rule of thumb: the time for the winding current to swing from −I to +I at the supply voltage. Real limits depend on load, resonance, and the driver.' };
    },
    formula:
      '<div class="eq">Steps per revolution = 360° / step angle, speed (rev/s) = pulse rate / (steps per revolution × microsteps)</div>' +
      '<div class="eq">Estimate: t<sub>step</sub> = 2·L·I / V, maximum speed = 1 / (t<sub>step</sub> × steps per revolution), P<sub>max</sub> = I·V</div>'
  });

  add({
    id: 'mt-gear', cat: MT,
    title: 'Gear ratio and reflected inertia',
    desc: 'Load speed, torque at the motor, and load inertia reflected to the motor shaft through a gear reduction.',
    keys: 'gearbox reduction reflected inertia inertia matching motor sizing acceleration torque',
    inputs: [
      { k: 'N', label: 'Gear ratio (motor speed / load speed)', d: 5, unit: ':1' },
      { k: 'nm', label: 'Motor speed', d: 1500, unit: 'rpm' },
      { k: 'TL', label: 'Load torque', q: 'Tq', d: 10 },
      { k: 'JL', label: 'Load inertia', d: 0.05, unit: 'kg·m²' }, { k: 'Jm', label: 'Motor rotor inertia', d: 0.002, unit: 'kg·m²' },
      { k: 'eff', label: 'Gear efficiency', d: 90, unit: '%' },
      { k: 'acc', label: 'Motor acceleration', d: 100, unit: 'rad/s²' }
    ],
    compute: function (v) {
      if (!(v.N > 0 && v.eff > 0 && v.eff <= 100) || v.JL < 0 || v.Jm < 0) return { warn: 'The gear ratio must be positive and efficiency between 0 and 100%.' };
      const Jr = v.JL / (v.N * v.N), Tm = v.TL / (v.N * v.eff / 100), Jt = v.Jm + Jr;
      return { out: [
        { l: 'Load speed', v: v.nm / v.N, unit: 'rpm' }, { l: 'Load torque at the motor shaft', v: Tm, q: 'Tq', hi: 1 },
        { l: 'Load inertia reflected to the motor', v: Jr, unit: 'kg·m²', hi: 1 }, { l: 'Total inertia at the motor', v: Jt, unit: 'kg·m²' },
        { l: 'Inertia ratio (reflected load / motor)', v: v.Jm > 0 ? Jr / v.Jm : NaN, unit: ':1' },
        { l: 'Torque to accelerate', v: Jt * v.acc, q: 'Tq' }, { l: 'Total motor torque while accelerating', v: Tm + Jt * v.acc, q: 'Tq', hi: 1 }
      ].filter(function (o) { return o.t !== undefined || isFinite(o.v); }) };
    },
    formula:
      '<div class="eq">n<sub>load</sub> = n<sub>motor</sub>/N, τ<sub>motor</sub> = τ<sub>load</sub> / (N·η), J<sub>reflected</sub> = J<sub>load</sub> / N²</div>' +
      '<div class="eq">τ<sub>accel</sub> = (J<sub>motor</sub> + J<sub>reflected</sub>)·α</div>' +
      '<p>Gear inertia is neglected. Efficiency is applied to the load torque only.</p>'
  });

  add({
    id: 'mt-start', cat: MT,
    title: 'Motor starting current and voltage dip',
    desc: 'Starting kVA of a motor and a first estimate of the voltage dip it causes on a supply of known short-circuit strength.',
    keys: 'locked rotor current inrush voltage sag flicker starting kVA across the line',
    inputs: [
      { k: 'V', label: 'Line-to-line voltage', q: 'V', d: 480 },
      { k: 'Ifl', label: 'Motor full-load current', q: 'I', d: 65 },
      { k: 'm', label: 'Locked-rotor current as a multiple of full-load', d: 6, unit: '×' },
      { k: 'red', label: 'Starter current reduction (100 for across the line)', d: 100, unit: '%' },
      { k: 'Ssc', label: 'Supply short-circuit power at the motor bus', q: 'S', d: 10e6 }
    ],
    compute: function (v) {
      if (!(v.V > 0 && v.Ifl > 0 && v.m > 0 && v.red > 0 && v.red <= 100 && v.Ssc > 0)) return { warn: 'All inputs must be greater than zero and the reduction no more than 100%.' };
      const Ist = v.Ifl * v.m * v.red / 100, Sst = S3 * v.V * Ist;
      return { out: [
        { l: 'Starting current', v: Ist, q: 'I', hi: 1 }, { l: 'Starting apparent power', v: Sst, q: 'S' },
        { l: 'Estimated voltage dip at the bus', v: 100 * Sst / (Sst + v.Ssc), unit: '%', hi: 1 },
        { l: 'Bus voltage during the start', v: v.V * v.Ssc / (Sst + v.Ssc), q: 'V' }
      ], note: 'Approximate: the motor is treated as a constant impedance and the source and motor impedance angles are taken as equal.' };
    },
    formula: '<div class="eq">S<sub>start</sub> = √3·V·I<sub>LR</sub>, dip ≈ S<sub>start</sub> / (S<sub>start</sub> + S<sub>sc</sub>)</div><p>Three-phase motor. S<sub>start</sub> is the starting kVA at rated voltage.</p>'
  });

  // ============================ Wiring and PCB ============================

  const MAT = { cu: { name: 'Copper', rho: 1.724e-8, a: 0.00393 }, al: { name: 'Aluminum', rho: 2.826e-8, a: 0.00403 } };
  const MATOPT = [['cu', 'Copper'], ['al', 'Aluminum']];
  const rhoAt = function (m, T) { return MAT[m].rho * (1 + MAT[m].a * (T - 20)); };
  const awgName = function (n) { return n <= 0 ? (1 - n) + '/0' : String(n); };
  const awgD = function (n) { return 0.005 * Math.pow(92, (36 - n) / 39) * 0.0254; }; // metres
  const awgA = function (n) { const d = awgD(n); return Math.PI * d * d / 4; };
  const AWG_ALL = []; for (let n = -3; n <= 40; n++) AWG_ALL.push(n);
  const AWG_OPT = AWG_ALL.map(function (n) { return [String(n), awgName(n) + ' AWG']; });
  const AWG_STD = [-3, -2, -1, 0, 1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30];
  EE.awg = { d: awgD, area: awgA, name: awgName };

  add({
    id: 'wp-awg', cat: WP,
    title: 'AWG wire properties',
    desc: 'Diameter, cross-section, and resistance of any American Wire Gauge size in copper or aluminum at a chosen temperature.',
    keys: 'american wire gauge diameter area circular mils resistance per 1000 ft ohms per km',
    inputs: [
      { k: 'n', label: 'Wire size', options: AWG_OPT, d: '12' }, { k: 'mat', label: 'Material', options: MATOPT },
      { k: 'T', label: 'Conductor temperature', d: 20, unit: '°C' }, { k: 'len', label: 'Length', q: 'len', d: 30 }
    ],
    compute: function (v) {
      const n = Number(v.n), d = awgD(n), A = awgA(n), r = rhoAt(v.mat, v.T) / A;
      if (!(v.len >= 0)) return { warn: 'Length cannot be negative.' };
      return { out: [
        { l: 'Diameter', v: d * 1000, unit: 'mm', hi: 1 }, { l: 'Diameter', v: d / 0.0254, unit: 'in' },
        { l: 'Cross-section area', v: A * 1e6, unit: 'mm²', hi: 1 }, { l: 'Cross-section area', v: Math.pow(d / 2.54e-5, 2), unit: 'circular mils' },
        { l: 'Resistance per km', v: r * 1000, unit: 'Ω/km', hi: 1 }, { l: 'Resistance per 1000 ft', v: r * 304.8, unit: 'Ω/1000 ft' },
        { l: 'Resistance of this length', v: r * v.len, q: 'R' }
      ] };
    },
    formula:
      '<div class="eq">d = 0.005 in × 92<sup>(36 − n)/39</sup>, with n = 0, −1, −2, −3 for 1/0, 2/0, 3/0, 4/0</div>' +
      '<div class="eq">R = ρ·L/A, ρ(T) = ρ₂₀[1 + α(T − 20)]</div>' +
      '<p>Solid round wire, DC resistance. Copper: ρ₂₀ = 1.724×10⁻⁸ Ω·m, α = 0.00393 per °C. Aluminum: ρ₂₀ = 2.826×10⁻⁸ Ω·m, α = 0.00403 per °C. Stranded wire has about the same area and slightly higher resistance.</p>'
  });

  add({
    id: 'wp-awg-table', cat: 'Reference',
    title: 'AWG wire table',
    desc: 'Diameter, area, and copper and aluminum resistance for 4/0 through 40 AWG, generated from the gauge formula.',
    keys: 'american wire gauge chart table diameter area resistance',
    html: function () {
      const rows = AWG_ALL.map(function (n) {
        const d = awgD(n), A = awgA(n), f = function (x, p) { return Number(x.toPrecision(p || 4)).toLocaleString('en-US', { maximumFractionDigits: 5 }); };
        return [awgName(n), f(d * 1000), f(d / 0.0254), f(A * 1e6), f(Math.pow(d / 2.54e-5, 2)), f(MAT.cu.rho / A * 1000), f(MAT.cu.rho / A * 304.8), f(MAT.al.rho / A * 1000)];
      });
      return EE.tbl(['AWG', 'Diameter (mm)', 'Diameter (in)', 'Area (mm²)', 'Area (cmil)', 'Copper Ω/km', 'Copper Ω/1000 ft', 'Aluminum Ω/km'], rows, 1) +
        '<p class="note">Solid wire at 20°C, computed from d = 0.005 in × 92<sup>(36 − n)/39</sup> with copper at 1.724×10⁻⁸ Ω·m and aluminum at 2.826×10⁻⁸ Ω·m. Published tables may differ in the last digit.</p>';
    }
  });

  add({
    id: 'wp-vdrop', cat: WP,
    title: 'Voltage drop',
    desc: 'Voltage drop in volts and percent, and the power lost in the wire, for DC, single-phase, and three-phase runs.',
    keys: 'voltage drop calculator wire run feeder branch circuit percent drop cable loss',
    inputs: [
      { k: 'sys', label: 'System', options: [['dc', 'DC (two wires)'], ['1', 'AC single-phase (two wires)'], ['3', 'AC three-phase']] },
      { k: 'V', label: 'Source voltage (line-to-line for three-phase)', q: 'V', d: 120 },
      { k: 'I', label: 'Load current', q: 'I', d: 15 },
      { k: 'len', label: 'One-way length', q: 'len', d: 15 },
      { k: 'n', label: 'Wire size', options: AWG_OPT.concat([['x', 'Custom area']]), d: '12' },
      { k: 'A', label: 'Conductor area', q: 'area', d: 2.5e-6, show: function (v) { return v.n === 'x'; } },
      { k: 'mat', label: 'Material', options: MATOPT }, { k: 'T', label: 'Conductor temperature', d: 75, unit: '°C' },
      { k: 'X', label: 'Reactance (0 to ignore)', d: 0, unit: 'Ω/km', show: function (v) { return v.sys !== 'dc'; } },
      { k: 'pf', label: 'Load power factor (lagging)', d: 1, unit: '', show: function (v) { return v.sys !== 'dc'; } }
    ],
    compute: function (v) {
      const A = v.n === 'x' ? v.A : awgA(Number(v.n));
      if (!(v.V > 0 && v.I >= 0 && v.len >= 0 && A > 0)) return { warn: 'Voltage and conductor area must be positive.' };
      const dc = v.sys === 'dc', pf = dc ? 1 : v.pf;
      if (!pfOk(pf)) return { warn: 'The power factor must be between 0 and 1.' };
      const R = rhoAt(v.mat, v.T) * v.len / A, X = dc ? 0 : v.X * v.len / 1000, k = v.sys === '3' ? S3 : 2;
      const drop = k * v.I * (R * pf + X * Math.sqrt(1 - pf * pf)), loss = (v.sys === '3' ? 3 : 2) * v.I * v.I * R;
      const res = { out: [
        { l: 'Resistance of one conductor', v: R, q: 'R' },
        { l: 'Voltage drop', v: drop, q: 'V', hi: 1 }, { l: 'Voltage drop', v: 100 * drop / v.V, unit: '%', hi: 1 },
        { l: 'Voltage at the load', v: v.V - drop, q: 'V' }, { l: 'Power lost in the wire', v: loss, q: 'P' }
      ] };
      if (100 * drop / v.V > 5) res.warn = 'The drop is above 5%. A common design target is 3% for a branch circuit or feeder and 5% combined.';
      return res;
    },
    formula:
      '<div class="eq">DC and single-phase: V<sub>drop</sub> = 2·I·L·(R·cos θ + X·sin θ)</div>' +
      '<div class="eq">Three-phase (line-to-line): V<sub>drop</sub> = √3·I·L·(R·cos θ + X·sin θ)</div>' +
      '<p>R and X are per unit length of one conductor and L is the one-way length. R = ρ(T)/A with the same resistivity values as the AWG tool. The R·cos θ + X·sin θ form is the usual approximation and is accurate for small drops. Skin effect is not included, which matters for large conductors on AC.</p>'
  });

  add({
    id: 'wp-minsize', cat: WP,
    title: 'Minimum wire size for a voltage drop',
    desc: 'Smallest conductor area and standard AWG size that keeps the voltage drop within a limit.',
    keys: 'wire size calculator wire gauge for distance 12 volt wire size allowable drop',
    inputs: [
      { k: 'sys', label: 'System', options: [['dc', 'DC or AC single-phase (two wires)'], ['3', 'AC three-phase']] },
      { k: 'V', label: 'Source voltage', q: 'V', d: 12 }, { k: 'I', label: 'Load current', q: 'I', d: 10 },
      { k: 'len', label: 'One-way length', q: 'len', d: 5 }, { k: 'pct', label: 'Allowed voltage drop', d: 3, unit: '%' },
      { k: 'mat', label: 'Material', options: MATOPT }, { k: 'T', label: 'Conductor temperature', d: 20, unit: '°C' }
    ],
    compute: function (v) {
      if (!(v.V > 0 && v.I > 0 && v.len > 0 && v.pct > 0)) return { warn: 'All inputs must be greater than zero.' };
      const k = v.sys === '3' ? S3 : 2, rho = rhoAt(v.mat, v.T), dV = v.V * v.pct / 100, A = k * rho * v.len * v.I / dV;
      const fit = AWG_STD.filter(function (n) { return awgA(n) >= A; });
      const out = [{ l: 'Allowed drop', v: dV, q: 'V' }, { l: 'Minimum conductor area', v: A * 1e6, unit: 'mm²', hi: 1 },
        { l: 'Minimum area', v: A / 5.067075e-10, unit: 'circular mils' }];
      if (!fit.length) return { out: out, warn: 'This needs more than 4/0 AWG. Use parallel conductors, kcmil sizes, or a higher voltage.' };
      const n = fit[fit.length - 1], drop = k * rho * v.len * v.I / awgA(n);
      out.push({ l: 'Smallest standard size', t: awgName(n) + ' AWG', hi: 1 }, { l: 'Area of that size', v: awgA(n) * 1e6, unit: 'mm²' },
        { l: 'Actual drop with that size', v: drop, q: 'V' }, { l: 'Actual drop', v: 100 * drop / v.V, unit: '%' });
      return { out: out, note: 'This checks voltage drop only. The wire must also carry the current safely: check its ampacity.' };
    },
    formula:
      '<div class="eq">A = k·ρ·L·I / V<sub>drop</sub>, with k = 2 for two-wire circuits and √3 for three-phase</div>' +
      '<p>Resistance only (power factor 1, no reactance). Standard sizes considered: 30 AWG up to 4/0, even sizes plus 1 and 3.</p>'
  });

  const AMP_SIZES = ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0'];
  const AMP = {
    cu: { 60: [15, 20, 30, 40, 55, 70, 85, 95, 110, 125, 145, 165, 195], 75: [20, 25, 35, 50, 65, 85, 100, 115, 130, 150, 175, 200, 230], 90: [25, 30, 40, 55, 75, 95, 115, 130, 145, 170, 195, 225, 260] },
    al: { 60: [null, 15, 25, 35, 40, 55, 65, 75, 85, 100, 115, 130, 150], 75: [null, 20, 30, 40, 50, 65, 75, 90, 100, 120, 135, 155, 180], 90: [null, 25, 35, 45, 55, 75, 85, 100, 115, 135, 150, 175, 205] }
  };

  add({
    id: 'wp-ampacity', cat: WP,
    title: 'Conductor ampacity (NEC Table 310.16)',
    desc: 'Allowable ampacity of insulated copper and aluminum conductors, 14 AWG to 4/0, for 60, 75, and 90°C ratings.',
    keys: 'ampacity chart wire amps rating NEC 310.16 310.15(B)(16) THHN THWN conductor current capacity',
    inputs: [
      { k: 'size', label: 'Conductor size (AWG)', options: AMP_SIZES.map(function (s) { return [s, s]; }), d: '12' },
      { k: 'mat', label: 'Material', options: MATOPT },
      { k: 'rate', label: 'Temperature rating', options: [['75', '75°C (THW, THWN, XHHW, RHW)'], ['60', '60°C (TW, UF)'], ['90', '90°C (THHN, THWN-2, XHHW-2)']] },
      { k: 'I', label: 'Load current to check', q: 'I', d: 18 }
    ],
    compute: function (v) {
      const i = AMP_SIZES.indexOf(v.size), amp = AMP[v.mat][v.rate][i];
      const row = function (m) { return AMP_SIZES.map(function (s, j) { return [s, AMP[m][60][j] || 'n/a', AMP[m][75][j] || 'n/a', AMP[m][90][j] || 'n/a']; }); };
      const html = '<h2>Copper</h2>' + EE.tbl(['AWG', '60°C', '75°C', '90°C'], row('cu'), 1) + '<h2>Aluminum or copper-clad aluminum</h2>' + EE.tbl(['AWG', '60°C', '75°C', '90°C'], row('al'), 1);
      if (!amp) return { warn: 'The table has no value for 14 AWG aluminum.', html: html };
      const out = [{ l: 'Allowable ampacity', v: amp, unit: 'A', hi: 1 }, { l: 'Load as a share of ampacity', v: 100 * v.I / amp, unit: '%' },
        { l: 'Check', t: v.I <= amp ? 'The load is within the table ampacity' : 'The load exceeds the table ampacity' }];
      const small = { '14': 15, '12': 20, '10': 30 }, smallAl = { '12': 15, '10': 25 };
      const lim = v.mat === 'cu' ? small[v.size] : smallAl[v.size];
      if (lim) out.push({ l: 'Maximum overcurrent device, small conductor rule 240.4(D)', v: lim, unit: 'A' });
      return { out: out, html: html, warn: v.I > amp ? 'The load current is above the table ampacity for this conductor.' : undefined,
        note: 'Values are from NEC Table 310.16 (2020 and 2023 editions; numbered 310.15(B)(16) in 2011 to 2017): not more than three current-carrying conductors in a raceway, cable, or earth, 30°C ambient. Correction factors for ambient temperature and for more than three conductors, and the terminal temperature limits of 110.14(C), are not applied here. The current adopted code and local amendments govern. Confirm every value against the code book before using it for an installation.' };
    },
    formula:
      '<p>Lookup of NEC Table 310.16, with no calculation. The 90°C column is normally used only for applying correction factors, because most terminations are rated 60°C or 75°C (110.14(C)).</p>' +
      '<p>Section 240.4(D) limits overcurrent protection to 15 A for 14 AWG, 20 A for 12 AWG, and 30 A for 10 AWG copper (15 A and 25 A for 12 and 10 AWG aluminum) unless another rule specifically permits more.</p>'
  });

  const OCPD = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000, 1200, 1600, 2000, 2500, 3000, 4000, 5000, 6000];

  add({
    id: 'wp-breaker', cat: WP,
    title: 'Continuous load and breaker sizing',
    desc: 'Apply the 125% continuous-load rule and pick the next standard fuse or breaker rating.',
    keys: '125 percent rule continuous load overcurrent protection standard breaker sizes fuse size 80%',
    inputs: [
      { k: 'Ic', label: 'Continuous load current (3 hours or more)', q: 'I', d: 32 },
      { k: 'In', label: 'Non-continuous load current', q: 'I', d: 10 }
    ],
    compute: function (v) {
      if (v.Ic < 0 || v.In < 0 || !(v.Ic + v.In > 0)) return { warn: 'Enter load currents that are not negative and not both zero.' };
      const req = 1.25 * v.Ic + v.In, std = OCPD.filter(function (a) { return a >= req - 1e-9; })[0];
      const out = [{ l: 'Total load current', v: v.Ic + v.In, q: 'I' }, { l: 'Minimum rating (125% continuous + 100% non-continuous)', v: req, q: 'I', hi: 1 }];
      if (!std) return { out: out, warn: 'Above the largest standard rating of 6000 A.' };
      out.push({ l: 'Next standard rating', v: std, unit: 'A', hi: 1 }, { l: 'Continuous load as a share of that rating', v: 100 * v.Ic / std, unit: '%' },
        { l: 'Minimum conductor ampacity before adjustment', v: req, q: 'I' });
      return { out: out, note: 'Standard ampere ratings are from NEC 240.6(A). Devices listed for 100% continuous operation do not need the 125% factor. Motor, transformer, and other special circuits have their own rules.' };
    },
    formula:
      '<div class="eq">Minimum rating = 1.25 × continuous load + 1.00 × non-continuous load</div>' +
      '<p>NEC 210.20(A) for branch circuits and 215.3 for feeders. This is the same as loading a standard breaker to no more than 80% with continuous load. The conductor must have at least this ampacity before correction factors (210.19, 215.2). The current adopted code governs.</p>'
  });

  add({
    id: 'wp-wire-r', cat: WP,
    title: 'Wire resistance and power loss',
    desc: 'Resistance of a round wire of any material and size, with the voltage drop and heat at a given current.',
    keys: 'resistivity conductor resistance rho L over A power dissipated wire heating',
    inputs: [
      { k: 'mat', label: 'Material', options: MATOPT.concat([['x', 'Custom resistivity']]) },
      { k: 'rho', label: 'Resistivity at 20°C', q: 'rho', d: 1.0e-6, show: function (v) { return v.mat === 'x'; } },
      { k: 'alpha', label: 'Temperature coefficient', d: 0.0004, unit: 'per °C', show: function (v) { return v.mat === 'x'; } },
      { k: 'd', label: 'Wire diameter', q: 'len', d: 0.001 }, { k: 'len', label: 'Length', q: 'len', d: 10 },
      { k: 'T', label: 'Temperature', d: 20, unit: '°C' }, { k: 'I', label: 'Current', q: 'I', d: 5 }
    ],
    compute: function (v) {
      if (!(v.d > 0 && v.len >= 0)) return { warn: 'Diameter must be greater than zero.' };
      const rho = v.mat === 'x' ? v.rho * (1 + v.alpha * (v.T - 20)) : rhoAt(v.mat, v.T);
      if (!(rho > 0)) return { warn: 'The resistivity must be greater than zero.' };
      const A = Math.PI * v.d * v.d / 4, R = rho * v.len / A;
      return { out: [
        { l: 'Cross-section area', v: A * 1e6, unit: 'mm²' }, { l: 'Resistivity at this temperature', v: rho, q: 'rho' },
        { l: 'Resistance', v: R, q: 'R', hi: 1 }, { l: 'Voltage drop', v: v.I * R, q: 'V' }, { l: 'Power dissipated', v: v.I * v.I * R, q: 'P', hi: 1 },
        { l: 'Current density', v: v.I / (A * 1e6), unit: 'A/mm²' }
      ] };
    },
    formula: '<div class="eq">R = ρ·L/A, A = πd²/4, ρ(T) = ρ₂₀[1 + α(T − 20)], P = I²R</div><p>DC resistance of a solid round wire. Nichrome is about 1.1×10⁻⁶ Ω·m with α near 0.0004 per °C.</p>'
  });

  add({
    id: 'wp-fusing', cat: WP,
    title: 'Wire fusing current',
    desc: 'Current that melts a copper wire: Preece for steady current in free air and Onderdonk for short pulses.',
    keys: 'fuse wire melting current onderdonk preece short time fusing',
    inputs: [
      { k: 'n', label: 'Wire size', options: AWG_OPT, d: '24' },
      { k: 't', label: 'Pulse duration (Onderdonk)', q: 't', d: 1 },
      { k: 'Ta', label: 'Ambient temperature', d: 25, unit: '°C' }
    ],
    compute: function (v) {
      const d = awgD(Number(v.n)), din = d / 0.0254, cm = Math.pow(din * 1000, 2);
      if (!(v.t > 0) || !(v.Ta < 1083 && v.Ta > -234)) return { warn: 'The duration must be positive and the ambient temperature below the melting point.' };
      const on = cm * Math.sqrt(Math.log10((1083 - v.Ta) / (234 + v.Ta) + 1) / (33 * v.t));
      const res = { out: [
        { l: 'Diameter', v: d * 1000, unit: 'mm' }, { l: 'Area', v: cm, unit: 'circular mils' },
        { l: 'Preece fusing current (steady, free air)', v: 10244 * Math.pow(din, 1.5), q: 'I', hi: 1 },
        { l: 'Onderdonk fusing current for this duration', v: on, q: 'I', hi: 1 }
      ] };
      if (v.t > 10) res.warn = 'Onderdonk assumes no heat escapes, which holds only for short pulses (under about 10 seconds). Use the Preece value for steady current.';
      return res;
    },
    formula:
      '<div class="eq">Preece: I = 10,244·d<sup>3/2</sup>, d in inches (I = 80·d<sup>3/2</sup> with d in mm)</div>' +
      '<div class="eq">Onderdonk: I = A·√{ log₁₀[(T<sub>m</sub> − T<sub>a</sub>)/(234 + T<sub>a</sub>) + 1] / (33·t) }, A in circular mils, t in seconds</div>' +
      '<p>Copper, melting point T<sub>m</sub> = 1083°C. Both are estimates of the current that destroys the wire and are not safe working currents.</p>'
  });

  const OZ = 3.5e-5; // nominal thickness of 1 oz/ft² copper, metres (1.378 mil)
  const MIL = 2.54e-5;

  add({
    id: 'wp-trace', cat: WP,
    title: 'PCB trace width for current (IPC-2221)',
    desc: 'Trace width needed to carry a current at a given temperature rise, or the current a trace can carry.',
    keys: 'trace width calculator current capacity temperature rise copper weight internal external layer',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['w', 'Width from current'], ['i', 'Current from width']] },
      { k: 'layer', label: 'Layer', options: [['ext', 'External (in air)'], ['int', 'Internal']] },
      { k: 'I', label: 'Current', q: 'I', d: 1, show: function (v) { return v.mode === 'w'; } },
      { k: 'W', label: 'Trace width', q: 'len', d: 0.000254, du: 'mm', show: function (v) { return v.mode === 'i'; } },
      { k: 'dT', label: 'Allowed temperature rise', d: 10, unit: '°C' },
      { k: 'oz', label: 'Copper weight', d: 1, unit: 'oz/ft²' },
      { k: 'len', label: 'Trace length (for resistance)', q: 'len', d: 0.05, du: 'mm' },
      { k: 'Ta', label: 'Ambient temperature', d: 25, unit: '°C' }
    ],
    compute: function (v) {
      if (!(v.dT > 0 && v.oz > 0 && v.len >= 0)) return { warn: 'Temperature rise and copper weight must be greater than zero.' };
      const k = v.layer === 'ext' ? 0.048 : 0.024, tm = v.oz * OZ / MIL;
      let Amil, I, Wm;
      if (v.mode === 'w') {
        if (!(v.I > 0)) return { warn: 'Current must be greater than zero.' };
        I = v.I; Amil = Math.pow(I / (k * Math.pow(v.dT, 0.44)), 1 / 0.725); Wm = Amil / tm * MIL;
      } else {
        if (!(v.W > 0)) return { warn: 'Width must be greater than zero.' };
        Wm = v.W; Amil = Wm / MIL * tm; I = k * Math.pow(v.dT, 0.44) * Math.pow(Amil, 0.725);
      }
      const R = MAT.cu.rho * (1 + MAT.cu.a * (v.Ta + v.dT - 20)) * v.len / (Wm * v.oz * OZ);
      return { out: [
        v.mode === 'w' ? { l: 'Required trace width', v: Wm * 1000, unit: 'mm', hi: 1 } : { l: 'Maximum current', v: I, q: 'I', hi: 1 },
        { l: 'Trace width', v: Wm / MIL, unit: 'mil', hi: v.mode === 'w' ? 1 : 0 },
        { l: 'Cross-section area', v: Amil, unit: 'mil²' }, { l: 'Copper thickness', v: v.oz * OZ * 1e6, unit: 'µm' },
        { l: 'Trace resistance at operating temperature', v: R, q: 'R' }, { l: 'Voltage drop', v: I * R, q: 'V' }, { l: 'Power dissipated', v: I * I * R, q: 'P' }
      ], note: 'The IPC-2221 curves cover up to about 35 A, 400 mil width, and 10 to 100°C rise. IPC-2152 is the newer standard and often allows narrower traces.' };
    },
    formula:
      '<div class="eq">I = k·ΔT<sup>0.44</sup>·A<sup>0.725</sup>, so A = [I / (k·ΔT<sup>0.44</sup>)]<sup>1/0.725</sup> and width = A / thickness</div>' +
      '<p>A in square mils, ΔT in °C, k = 0.048 for external layers and 0.024 for internal layers (curve fit to the IPC-2221 charts). Copper thickness is taken as 35 µm (1.378 mil) per oz/ft².</p>'
  });

  add({
    id: 'wp-trace-r', cat: WP,
    title: 'PCB trace resistance',
    desc: 'Resistance, voltage drop, and heating of a copper trace from its width, length, copper weight, and temperature.',
    keys: 'trace resistance copper sheet resistance milliohms per square pcb voltage drop',
    inputs: [
      { k: 'W', label: 'Trace width', q: 'len', d: 0.000254, du: 'mm' }, { k: 'len', label: 'Trace length', q: 'len', d: 0.1, du: 'mm' },
      { k: 'oz', label: 'Copper weight', d: 1, unit: 'oz/ft²' }, { k: 'T', label: 'Trace temperature', d: 20, unit: '°C' },
      { k: 'I', label: 'Current', q: 'I', d: 1 }
    ],
    compute: function (v) {
      if (!(v.W > 0 && v.len >= 0 && v.oz > 0)) return { warn: 'Width and copper weight must be greater than zero.' };
      const t = v.oz * OZ, rho = rhoAt('cu', v.T), R = rho * v.len / (v.W * t);
      return { out: [
        { l: 'Copper thickness', v: t * 1e6, unit: 'µm' }, { l: 'Copper thickness', v: t / MIL, unit: 'mil' },
        { l: 'Sheet resistance', v: rho / t * 1000, unit: 'mΩ per square' }, { l: 'Number of squares (length / width)', v: v.len / v.W, unit: '' },
        { l: 'Trace resistance', v: R, q: 'R', hi: 1 }, { l: 'Voltage drop', v: v.I * R, q: 'V', hi: 1 }, { l: 'Power dissipated', v: v.I * v.I * R, q: 'P' }
      ] };
    },
    formula:
      '<div class="eq">R = ρ·L / (W·t) = R<sub>sheet</sub> × (L/W), R<sub>sheet</sub> = ρ/t</div>' +
      '<div class="eq">ρ(T) = 1.724×10⁻⁸·[1 + 0.00393(T − 20)] Ω·m, t = 35 µm per oz/ft²</div>' +
      '<p>Nominal finished thickness. Plated outer layers are usually thicker than the base copper weight, and etching narrows fine traces.</p>'
  });

  add({
    id: 'wp-via', cat: WP,
    title: 'PCB via resistance and current',
    desc: 'Resistance of a plated through-hole via and a rough current rating from the IPC-2221 relation.',
    keys: 'via current capacity plating thickness barrel resistance thermal vias',
    inputs: [
      { k: 'd', label: 'Finished hole diameter', q: 'len', d: 0.0003, du: 'mm' },
      { k: 'tp', label: 'Plating thickness', q: 'len', d: 25e-6, du: 'µm' },
      { k: 'h', label: 'Via length (board thickness)', q: 'len', d: 0.0016, du: 'mm' },
      { k: 'dT', label: 'Allowed temperature rise', d: 10, unit: '°C' },
      { k: 'Ta', label: 'Ambient temperature', d: 25, unit: '°C' },
      { k: 'I', label: 'Total current to carry', q: 'I', d: 3 }
    ],
    compute: function (v) {
      if (!(v.d > 0 && v.tp > 0 && v.h > 0 && v.dT > 0)) return { warn: 'Diameter, plating, length, and temperature rise must be greater than zero.' };
      const A = Math.PI * (v.d + v.tp) * v.tp, Amil = A / (MIL * MIL);
      const R = MAT.cu.rho * (1 + MAT.cu.a * (v.Ta + v.dT - 20)) * v.h / A, Imax = 0.048 * Math.pow(v.dT, 0.44) * Math.pow(Amil, 0.725);
      return { out: [
        { l: 'Barrel cross-section', v: Amil, unit: 'mil²' }, { l: 'Barrel cross-section', v: A * 1e6, unit: 'mm²' },
        { l: 'Via resistance (at ambient plus the allowed rise)', v: R, q: 'R', hi: 1 }, { l: 'Estimated current rating per via', v: Imax, q: 'I', hi: 1 },
        { l: 'Vias needed for the total current', v: v.I > 0 ? Math.ceil(v.I / Imax - 1e-9) : 0, unit: '' },
        { l: 'Voltage drop per via at its rating', v: Imax * R, q: 'V' },
        { l: 'Thermal resistance of the barrel (copper only)', v: v.h / (385 * A), unit: '°C/W' }
      ], note: 'Approximate. IPC-2221 was derived for flat traces, and applying it to a via barrel with the external-layer constant is a common rule of thumb, not a standard rating.' };
    },
    formula:
      '<div class="eq">A = π·(d + t)·t, R = ρ·h / A, I ≈ 0.048·ΔT<sup>0.44</sup>·A<sup>0.725</sup> (A in mil²)</div>' +
      '<p>d is the finished hole diameter, t the plating thickness, h the barrel length. Thermal resistance uses a copper conductivity of 385 W/(m·K).</p>'
  });

  add({
    id: 'wp-copper', cat: WP,
    title: 'Copper weight and thickness',
    desc: 'Convert PCB copper weight in oz/ft² to thickness, or thickness back to weight, with the sheet resistance.',
    keys: 'ounce copper thickness mils microns 1 oz 2 oz half ounce sheet resistance',
    inputs: [
      { k: 'mode', label: 'Convert', options: [['oz', 'Weight to thickness'], ['t', 'Thickness to weight']] },
      { k: 'oz', label: 'Copper weight', d: 1, unit: 'oz/ft²', show: function (v) { return v.mode === 'oz'; } },
      { k: 't', label: 'Copper thickness', q: 'len', d: 35e-6, du: 'µm', show: function (v) { return v.mode === 't'; } }
    ],
    compute: function (v) {
      const t = v.mode === 'oz' ? v.oz * OZ : v.t;
      if (!(t > 0)) return { warn: 'Enter a value greater than zero.' };
      return { out: [
        { l: 'Copper weight', v: t / OZ, unit: 'oz/ft²', hi: v.mode === 't' ? 1 : 0 },
        { l: 'Thickness', v: t * 1e6, unit: 'µm', hi: v.mode === 'oz' ? 1 : 0 }, { l: 'Thickness', v: t / MIL, unit: 'mil' },
        { l: 'Sheet resistance at 20°C', v: MAT.cu.rho / t * 1000, unit: 'mΩ per square' }
      ] };
    },
    formula: '<div class="eq">Thickness ≈ 35 µm (1.378 mil) per oz/ft², R<sub>sheet</sub> = ρ/t</div><p>Nominal value used by most calculators. The exact figure depends on the copper density assumed, and the finished thickness varies with plating and processing.</p>'
  });
})();
