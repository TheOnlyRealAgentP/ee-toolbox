// RF and transmission lines, and communications.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt, cx = EE.cx, cadd = EE.cadd, csub = EE.csub, cmul = EE.cmul, cdiv = EE.cdiv, cabs = EE.cabs, carg = EE.carg;
  const RF = 'RF and transmission lines', CM = 'Communications';
  const C0 = 299792458, KB = 1.380649e-23, MU0 = 4e-7 * Math.PI, EPS0 = 8.8541878128e-12, ETA0 = 376.730313668;
  const dB = function (x) { return 10 * Math.log10(x); };
  const dB20 = function (x) { return 20 * Math.log10(x); };
  const lin = function (d) { return Math.pow(10, d / 10); };
  const N = function (l, v, unit, hi) { return { l: l, v: v, unit: unit || '', hi: hi }; };
  const Qn = function (l, v, q, hi) { return { l: l, v: v, q: q, hi: hi }; };
  const T = function (l, t, hi) { return { l: l, t: t, hi: hi }; };
  const dBmOf = function (w) { return dB(w) + 30; };
  const wOf = function (dbm) { return lin(dbm - 30); };
  function csqrt(z) {
    const r = cabs(z);
    return cx(Math.sqrt((r + z.re) / 2), (z.im < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - z.re) / 2)));
  }
  const cconj = function (z) { return cx(z.re, -z.im); };
  const polar = function (z) { return fmt(cabs(z)) + ' ∠ ' + fmt(carg(z)) + '°'; };
  const rect = function (z, sym) { return fmt(z.re) + (z.im < 0 ? ' − j' : ' + j') + fmt(Math.abs(z.im)) + (sym ? ' ' + sym : ''); };
  // Reactance or susceptance to a part value at angular frequency w.
  function partX(X, w) { return X >= 0 ? 'L = ' + EE.q(X / w, 'L') : 'C = ' + EE.q(-1 / (w * X), 'C'); }
  function partB(B, w) { return B >= 0 ? 'C = ' + EE.q(B / w, 'C') : 'L = ' + EE.q(-1 / (w * B), 'L'); }

  // ---------------------------------------------------------------- transmission line geometry

  // Hammerstad (1975) closed-form microstrip, zero strip thickness. u = W/h.
  function msAnalyze(u, er) {
    const ee = (er + 1) / 2 + (er - 1) / 2 * (1 / Math.sqrt(1 + 12 / u) + (u < 1 ? 0.04 * (1 - u) * (1 - u) : 0));
    const Z = u <= 1 ? 60 / Math.sqrt(ee) * Math.log(8 / u + u / 4) : ETA0 / (Math.sqrt(ee) * (u + 1.393 + 0.667 * Math.log(u + 1.444)));
    return { Z: Z, ee: ee };
  }

  add({
    id: 'rf-microstrip', cat: RF,
    title: 'Microstrip line',
    desc: 'Characteristic impedance and effective permittivity of a microstrip from its geometry, or the trace width for a target impedance.',
    keys: 'pcb trace impedance 50 ohm width effective dielectric constant FR4 hammerstad',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['z', 'Impedance from width'], ['w', 'Width from impedance']] },
      { k: 'W', label: 'Trace width W', q: 'len', d: 0.003, show: function (v) { return v.mode === 'z'; } },
      { k: 'Zt', label: 'Target impedance Z<sub>0</sub>', q: 'R', d: 50, show: function (v) { return v.mode === 'w'; } },
      { k: 'h', label: 'Substrate height h', q: 'len', d: 0.0016 },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 4.4, unit: '' },
      { k: 'f', label: 'Frequency (for wavelength)', q: 'f', d: 1e9 }
    ],
    compute: function (v) {
      if (!(v.h > 0 && v.er >= 1 && v.f > 0)) return { warn: 'Height and frequency must be positive and ε<sub>r</sub> at least 1.' };
      let u;
      if (v.mode === 'z') { if (!(v.W > 0)) return { warn: 'Width must be greater than zero.' }; u = v.W / v.h; }
      else {
        if (!(v.Zt > 0)) return { warn: 'Target impedance must be greater than zero.' };
        u = EE.bisect(function (x) { return msAnalyze(x, v.er).Z - v.Zt; }, 0.01, 100);
        if (!isFinite(u)) return { warn: 'That impedance is outside the range this model covers (W/h from 0.01 to 100).' };
      }
      const r = msAnalyze(u, v.er), vp = C0 / Math.sqrt(r.ee);
      const res = { out: [
        v.mode === 'z' ? Qn('Characteristic impedance Z<sub>0</sub>', r.Z, 'R', 1) : Qn('Trace width W', u * v.h, 'len', 1),
        N('Width to height ratio W/h', u), N('Effective permittivity ε<sub>eff</sub>', r.ee, '', 1),
        N('Velocity factor', 1 / Math.sqrt(r.ee)), Qn('Guided wavelength', vp / v.f, 'len'), Qn('Quarter wavelength', vp / v.f / 4, 'len'),
        N('Delay', 1e9 / vp, 'ns/m'), N('Capacitance per length', 1e12 / (r.Z * vp), 'pF/m'), N('Inductance per length', 1e9 * r.Z / vp, 'nH/m')
      ] };
      if (u < 0.05 || u > 20) res.warn = 'W/h is outside 0.05 to 20, where this closed form is less accurate.';
      return res;
    },
    formula:
      '<p>Hammerstad closed-form equations (1975), as given in most microwave textbooks:</p>' +
      '<div class="eq">ε<sub>eff</sub> = (ε<sub>r</sub> + 1)/2 + (ε<sub>r</sub> − 1)/2 · [ (1 + 12h/W)<sup>−1/2</sup> + 0.04(1 − W/h)² ] (last term only for W/h &lt; 1)</div>' +
      '<div class="eq">W/h ≤ 1: Z<sub>0</sub> = (60/√ε<sub>eff</sub>)·ln(8h/W + W/4h)</div>' +
      '<div class="eq">W/h ≥ 1: Z<sub>0</sub> = 120π / { √ε<sub>eff</sub>·[W/h + 1.393 + 0.667·ln(W/h + 1.444)] }</div>' +
      '<p>Quasi-static, zero strip thickness, no dispersion. Accuracy is about 1 to 2% for W/h between 0.05 and 20 and ε<sub>r</sub> up to 16. Real copper thickness lowers the impedance by a few percent, so confirm with your board house or a field solver. Width for a target impedance is found by bisection on these equations.</p>'
  });

  function slAnalyze(wb, er) {
    const we = wb >= 0.35 ? wb : wb - (0.35 - wb) * (0.35 - wb);
    return 30 * Math.PI / Math.sqrt(er) / (we + 0.441);
  }
  add({
    id: 'rf-stripline', cat: RF,
    title: 'Stripline (symmetric)',
    desc: 'Impedance of a centered stripline between two ground planes, or the width for a target impedance.',
    keys: 'pcb inner layer trace impedance ground planes',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['z', 'Impedance from width'], ['w', 'Width from impedance']] },
      { k: 'W', label: 'Strip width W', q: 'len', d: 0.00266, show: function (v) { return v.mode === 'z'; } },
      { k: 'Zt', label: 'Target impedance Z<sub>0</sub>', q: 'R', d: 50, show: function (v) { return v.mode === 'w'; } },
      { k: 'b', label: 'Ground plane spacing b', q: 'len', d: 0.0032 },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 2.2, unit: '' },
      { k: 'f', label: 'Frequency (for wavelength)', q: 'f', d: 1e9 }
    ],
    compute: function (v) {
      if (!(v.b > 0 && v.er >= 1 && v.f > 0)) return { warn: 'Spacing and frequency must be positive and ε<sub>r</sub> at least 1.' };
      let wb;
      if (v.mode === 'z') { if (!(v.W > 0)) return { warn: 'Width must be greater than zero.' }; wb = v.W / v.b; }
      else {
        if (!(v.Zt > 0)) return { warn: 'Target impedance must be greater than zero.' };
        wb = EE.bisect(function (x) { return slAnalyze(x, v.er) - v.Zt; }, 0.02, 50);
        if (!isFinite(wb)) return { warn: 'That impedance is outside the range this model covers.' };
      }
      const Z = slAnalyze(wb, v.er), vp = C0 / Math.sqrt(v.er);
      return { out: [
        v.mode === 'z' ? Qn('Characteristic impedance Z<sub>0</sub>', Z, 'R', 1) : Qn('Strip width W', wb * v.b, 'len', 1),
        N('Width to spacing ratio W/b', wb), N('Velocity factor', 1 / Math.sqrt(v.er)), Qn('Guided wavelength', vp / v.f, 'len'),
        N('Delay', 1e9 / vp, 'ns/m'), N('Capacitance per length', 1e12 / (Z * vp), 'pF/m'), N('Inductance per length', 1e9 * Z / vp, 'nH/m')
      ] };
    },
    formula:
      '<div class="eq">Z<sub>0</sub> = (30π/√ε<sub>r</sub>) · b / (W<sub>e</sub> + 0.441b)</div>' +
      '<div class="eq">W<sub>e</sub>/b = W/b for W/b ≥ 0.35, otherwise W/b − (0.35 − W/b)²</div>' +
      '<p>Curve-fit formula from Pozar, Microwave Engineering. Strip centered between the planes, zero strip thickness, about 1% accuracy. The wave travels entirely in the dielectric, so ε<sub>eff</sub> = ε<sub>r</sub>.</p>'
  });

  add({
    id: 'rf-coax', cat: RF,
    title: 'Coaxial line',
    desc: 'Impedance, capacitance and inductance per length, velocity factor, and the frequency where the first higher-order mode appears.',
    keys: 'coax cable RG58 characteristic impedance velocity factor TE11 cutoff',
    inputs: [
      { k: 'd', label: 'Inner conductor diameter d', q: 'len', d: 0.0009 },
      { k: 'D', label: 'Shield inside diameter D', q: 'len', d: 0.00295 },
      { k: 'er', label: 'Dielectric ε<sub>r</sub>', d: 2.25, unit: '' }
    ],
    compute: function (v) {
      if (!(v.d > 0 && v.D > v.d && v.er >= 1)) return { warn: 'Need D greater than d, both positive, and ε<sub>r</sub> at least 1.' };
      const ln = Math.log(v.D / v.d), Z = ETA0 / (2 * Math.PI * Math.sqrt(v.er)) * ln;
      return { out: [
        Qn('Characteristic impedance Z<sub>0</sub>', Z, 'R', 1), N('Capacitance per length', 1e12 * 2 * Math.PI * EPS0 * v.er / ln, 'pF/m'),
        N('Inductance per length', 1e9 * MU0 / (2 * Math.PI) * ln, 'nH/m'), N('Velocity factor', 1 / Math.sqrt(v.er)),
        N('Delay', 1e9 * Math.sqrt(v.er) / C0, 'ns/m'),
        Qn('TE₁₁ cutoff (approximate upper frequency limit)', C0 / (Math.PI * (v.D + v.d) / 2 * Math.sqrt(v.er)), 'f')
      ] };
    },
    formula:
      '<div class="eq">Z<sub>0</sub> = (η₀ / 2π√ε<sub>r</sub>)·ln(D/d) ≈ (60/√ε<sub>r</sub>)·ln(D/d)</div>' +
      '<div class="eq">C′ = 2πε₀ε<sub>r</sub> / ln(D/d), L′ = (μ₀/2π)·ln(D/d), velocity factor = 1/√ε<sub>r</sub></div>' +
      '<div class="eq">f<sub>c</sub>(TE₁₁) ≈ c / [π·(D + d)/2·√ε<sub>r</sub>]</div>' +
      '<p>Lossless, non-magnetic dielectric. The TE₁₁ cutoff is the usual approximation (one wavelength around the mean circumference). Use the cable below that frequency.</p>'
  });

  add({
    id: 'rf-twowire', cat: RF,
    title: 'Two-wire (parallel) line',
    desc: 'Impedance of a balanced two-wire line such as ladder line or a twin lead.',
    keys: 'twin lead ladder line balanced parallel wire twisted pair',
    inputs: [
      { k: 'd', label: 'Wire diameter d', q: 'len', d: 0.001 },
      { k: 'D', label: 'Center-to-center spacing D', q: 'len', d: 0.01 },
      { k: 'er', label: 'Effective ε<sub>r</sub> of the surrounding medium', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!(v.d > 0 && v.D > v.d && v.er >= 1)) return { warn: 'The spacing must be larger than the wire diameter.' };
      const a = Math.acosh(v.D / v.d), Z = ETA0 / (Math.PI * Math.sqrt(v.er)) * a;
      return { out: [Qn('Characteristic impedance Z<sub>0</sub>', Z, 'R', 1), N('Capacitance per length', 1e12 * Math.PI * EPS0 * v.er / a, 'pF/m'),
        N('Inductance per length', 1e9 * MU0 / Math.PI * a, 'nH/m'), N('Velocity factor', 1 / Math.sqrt(v.er))] };
    },
    formula:
      '<div class="eq">Z<sub>0</sub> = (η₀ / π√ε<sub>r</sub>)·cosh⁻¹(D/d) ≈ (120/√ε<sub>r</sub>)·cosh⁻¹(D/d)</div>' +
      '<p>For D much larger than d this becomes (120/√ε<sub>r</sub>)·ln(2D/d). For a line with partial insulation (twin lead, twisted pair) the effective ε<sub>r</sub> lies between 1 and the insulation value and has to be estimated or measured, so treat the result as approximate.</p>'
  });

  add({
    id: 'rf-rlgc', cat: RF,
    title: 'Line parameters from R, L, G, C',
    desc: 'Characteristic impedance, propagation constant, attenuation, and phase velocity from the per-length circuit parameters.',
    keys: 'telegrapher equations propagation constant attenuation phase constant gamma alpha beta distributed',
    inputs: [
      { k: 'R', label: 'Series resistance R′', d: 0.5, unit: 'Ω/m' },
      { k: 'L', label: 'Series inductance L′', d: 250, unit: 'nH/m' },
      { k: 'G', label: 'Shunt conductance G′', d: 10, unit: 'µS/m' },
      { k: 'C', label: 'Shunt capacitance C′', d: 100, unit: 'pF/m' },
      { k: 'f', label: 'Frequency', q: 'f', d: 1e8 }
    ],
    compute: function (v) {
      if (!(v.L > 0 && v.C > 0 && v.f > 0) || v.R < 0 || v.G < 0) return { warn: 'L′, C′, and frequency must be positive; R′ and G′ cannot be negative.' };
      const w = 2 * Math.PI * v.f, z = cx(v.R, w * v.L * 1e-9), y = cx(v.G * 1e-6, w * v.C * 1e-12);
      const Z0 = csqrt(cdiv(z, y)), g = csqrt(cmul(z, y));
      return { out: [
        T('Characteristic impedance Z<sub>0</sub>', rect(Z0, 'Ω') + ' &nbsp;(' + polar(Z0) + ')', 1), N('|Z<sub>0</sub>|', cabs(Z0), 'Ω'),
        N('Attenuation constant α', g.re, 'Np/m', 1), N('Attenuation', 8.685889638 * g.re, 'dB/m'),
        N('Phase constant β', g.im, 'rad/m', 1), Qn('Wavelength 2π/β', 2 * Math.PI / g.im, 'len'),
        N('Phase velocity ω/β', w / g.im, 'm/s'), N('Velocity factor', w / g.im / C0),
        Qn('Lossless approximation √(L′/C′)', Math.sqrt(v.L * 1e-9 / (v.C * 1e-12)), 'R'),
        N('Low-loss attenuation R′/(2Z<sub>0</sub>) + G′Z<sub>0</sub>/2', v.R / (2 * Math.sqrt(v.L * 1e3 / v.C)) + v.G * 1e-6 * Math.sqrt(v.L * 1e3 / v.C) / 2, 'Np/m')
      ] };
    },
    formula:
      '<div class="eq">Z<sub>0</sub> = √[ (R′ + jωL′) / (G′ + jωC′) ], γ = α + jβ = √[ (R′ + jωL′)(G′ + jωC′) ]</div>' +
      '<div class="eq">Lossless: Z<sub>0</sub> = √(L′/C′), β = ω√(L′C′), v<sub>p</sub> = 1/√(L′C′)</div>' +
      '<div class="eq">Low loss: α ≈ R′/(2Z<sub>0</sub>) + G′Z<sub>0</sub>/2. 1 Np = 8.686 dB</div>'
  });

  add({
    id: 'rf-zin', cat: RF,
    title: 'Input impedance of a terminated line',
    desc: 'Impedance seen looking into a line of any length with a complex load, with or without loss.',
    keys: 'transmission line impedance transformation electrical length load reflection',
    inputs: [
      { k: 'RL', label: 'Load resistance R<sub>L</sub>', q: 'R', d: 100 },
      { k: 'XL', label: 'Load reactance X<sub>L</sub> (negative for capacitive)', q: 'R', d: 50 },
      { k: 'Z0', label: 'Line impedance Z<sub>0</sub>', q: 'R', d: 50 },
      { k: 'f', label: 'Frequency', q: 'f', d: 1e8 },
      { k: 'len', label: 'Line length', q: 'len', d: 0.5 },
      { k: 'vf', label: 'Velocity factor', d: 0.66, unit: '' },
      { k: 'a', label: 'Line loss', d: 0, unit: 'dB/m' }
    ],
    compute: function (v) {
      if (!(v.Z0 > 0 && v.f > 0 && v.vf > 0 && v.vf <= 1) || v.len < 0 || v.a < 0 || v.RL < 0) return { warn: 'Check the inputs: Z<sub>0</sub> and frequency must be positive, the velocity factor between 0 and 1, and R<sub>L</sub> not negative.' };
      const lam = v.vf * C0 / v.f, bl = 2 * Math.PI * v.len / lam, al = v.a / 8.685889638 * v.len;
      const ch = cx(Math.cosh(al) * Math.cos(bl), Math.sinh(al) * Math.sin(bl)), sh = cx(Math.sinh(al) * Math.cos(bl), Math.cosh(al) * Math.sin(bl));
      const ZL = cx(v.RL, v.XL), Z0 = cx(v.Z0, 0);
      const Zin = cmul(Z0, cdiv(cadd(cmul(ZL, ch), cmul(Z0, sh)), cadd(cmul(Z0, ch), cmul(ZL, sh))));
      const gL = cdiv(csub(ZL, Z0), cadd(ZL, Z0)), gi = cdiv(csub(Zin, Z0), cadd(Zin, Z0)), m = cabs(gL);
      return { out: [
        T('Input impedance Z<sub>in</sub>', rect(Zin, 'Ω') + ' &nbsp;(' + polar(Zin) + ')', 1), N('Input resistance', Zin.re, 'Ω'), N('Input reactance', Zin.im, 'Ω'),
        Qn('Wavelength in the line', lam, 'len'), N('Electrical length', bl * 180 / Math.PI, '°'), N('Length in wavelengths', v.len / lam, 'λ'),
        T('Reflection coefficient at the load', polar(gL)), T('Reflection coefficient at the input', polar(gi)),
        m < 1 ? N('VSWR at the load', (1 + m) / (1 - m)) : T('VSWR at the load', 'Infinite (total reflection)'),
        N('Total line loss when matched', v.a * v.len, 'dB')
      ] };
    },
    formula:
      '<div class="eq">Z<sub>in</sub> = Z<sub>0</sub>·(Z<sub>L</sub> + Z<sub>0</sub>·tanh γl) / (Z<sub>0</sub> + Z<sub>L</sub>·tanh γl), γ = α + jβ</div>' +
      '<div class="eq">Lossless: Z<sub>in</sub> = Z<sub>0</sub>·(Z<sub>L</sub> + jZ<sub>0</sub>·tan βl) / (Z<sub>0</sub> + jZ<sub>L</sub>·tan βl), βl = 2πl/λ</div>' +
      '<p>λ = velocity factor × c / f. A half-wave line repeats the load. A quarter-wave line gives Z<sub>0</sub>²/Z<sub>L</sub>. Z<sub>0</sub> is taken as real.</p>'
  });

  add({
    id: 'rf-vswr', cat: RF,
    title: 'VSWR, return loss, and reflection coefficient',
    desc: 'Convert between VSWR, reflection coefficient, return loss, and mismatch loss, or get them all from a load impedance.',
    keys: 'standing wave ratio SWR gamma mismatch reflected power',
    inputs: [
      { k: 'kind', label: 'Known value', options: [['vswr', 'VSWR'], ['gam', 'Reflection coefficient magnitude'], ['rl', 'Return loss'], ['ml', 'Mismatch loss'], ['z', 'Load impedance']] },
      { k: 'vswr', label: 'VSWR', d: 2, unit: ': 1', show: function (v) { return v.kind === 'vswr'; } },
      { k: 'gam', label: '|Γ|', d: 0.3333, unit: '', show: function (v) { return v.kind === 'gam'; } },
      { k: 'rl', label: 'Return loss', d: 9.542, unit: 'dB', show: function (v) { return v.kind === 'rl'; } },
      { k: 'ml', label: 'Mismatch loss', d: 0.5115, unit: 'dB', show: function (v) { return v.kind === 'ml'; } },
      { k: 'R', label: 'Load resistance', q: 'R', d: 75, show: function (v) { return v.kind === 'z'; } },
      { k: 'X', label: 'Load reactance', q: 'R', d: 25, show: function (v) { return v.kind === 'z'; } },
      { k: 'Z0', label: 'System impedance Z<sub>0</sub>', q: 'R', d: 50, show: function (v) { return v.kind === 'z'; } }
    ],
    compute: function (v) {
      let g, extra = [];
      if (v.kind === 'vswr') { if (!(v.vswr >= 1)) return { warn: 'VSWR must be 1 or more.' }; g = (v.vswr - 1) / (v.vswr + 1); }
      else if (v.kind === 'gam') g = v.gam;
      else if (v.kind === 'rl') { if (v.rl < 0) return { warn: 'Return loss is entered as a positive number of dB.' }; g = Math.pow(10, -v.rl / 20); }
      else if (v.kind === 'ml') { if (v.ml < 0) return { warn: 'Mismatch loss is entered as a positive number of dB.' }; g = Math.sqrt(1 - Math.pow(10, -v.ml / 10)); }
      else {
        if (!(v.Z0 > 0) || v.R < 0) return { warn: 'Z<sub>0</sub> must be positive and the load resistance not negative.' };
        const G = cdiv(csub(cx(v.R, v.X), cx(v.Z0, 0)), cadd(cx(v.R, v.X), cx(v.Z0, 0)));
        g = cabs(G); extra = [T('Complex reflection coefficient Γ', polar(G) + ' &nbsp;(' + rect(G) + ')')];
      }
      if (!(g >= 0 && g <= 1)) return { warn: 'The reflection coefficient magnitude must be between 0 and 1.' };
      return { out: extra.concat([
        N('Reflection coefficient |Γ|', g, '', 1),
        g < 1 ? N('VSWR', (1 + g) / (1 - g), ': 1', 1) : T('VSWR', 'Infinite', 1),
        g > 0 ? N('Return loss', -dB20(g), 'dB', 1) : T('Return loss', 'Infinite (perfect match)', 1),
        g < 1 ? N('Mismatch loss', -dB(1 - g * g), 'dB') : T('Mismatch loss', 'Infinite (nothing delivered)'),
        N('Reflected power', 100 * g * g, '%'), N('Power delivered to the load', 100 * (1 - g * g), '%')
      ]) };
    },
    formula:
      '<div class="eq">Γ = (Z<sub>L</sub> − Z<sub>0</sub>) / (Z<sub>L</sub> + Z<sub>0</sub>), VSWR = (1 + |Γ|) / (1 − |Γ|)</div>' +
      '<div class="eq">Return loss = −20·log₁₀|Γ| dB, mismatch loss = −10·log₁₀(1 − |Γ|²) dB</div>'
  });

  add({
    id: 'rf-smith', cat: RF,
    title: 'Smith chart numbers',
    desc: 'Normalized impedance and admittance, reflection coefficient, and the impedance after moving along the line toward the generator.',
    keys: 'smith chart normalized impedance admittance rotate wavelengths toward generator',
    inputs: [
      { k: 'R', label: 'Load resistance', q: 'R', d: 100 },
      { k: 'X', label: 'Load reactance', q: 'R', d: 50 },
      { k: 'Z0', label: 'Line impedance Z<sub>0</sub>', q: 'R', d: 50 },
      { k: 'd', label: 'Distance toward the generator', d: 0.125, unit: 'λ' }
    ],
    compute: function (v) {
      if (!(v.Z0 > 0) || v.R < 0) return { warn: 'Z<sub>0</sub> must be positive and the resistance not negative.' };
      const one = cx(1, 0), z = cx(v.R / v.Z0, v.X / v.Z0);
      const G = cdiv(csub(z, one), cadd(z, one)), m = cabs(G);
      const Gd = cmul(G, EE.cpolar(1, -720 * v.d));
      const out = [T('Normalized impedance z', rect(z), 1), T('Reflection coefficient Γ', polar(G), 1), N('|Γ|', m), N('Angle of Γ', carg(G), '°')];
      if (cabs(z) > 0) { const y = cdiv(one, z); out.push(T('Normalized admittance y', rect(y)), T('Admittance Y', rect(cx(1e3 * y.re / v.Z0, 1e3 * y.im / v.Z0), 'mS'))); }
      out.push(m < 1 ? N('VSWR (radius of the circle)', (1 + m) / (1 - m)) : T('VSWR (radius of the circle)', 'Infinite'));
      if (cabs(csub(one, Gd)) > 1e-12) {
        const zd = cdiv(cadd(one, Gd), csub(one, Gd));
        out.push(T('Γ after moving d', polar(Gd)), T('Normalized impedance after moving d', rect(zd), 1), T('Impedance after moving d', rect(cx(zd.re * v.Z0, zd.im * v.Z0), 'Ω'), 1),
          N('Resistance after moving d', zd.re * v.Z0, 'Ω'), N('Reactance after moving d', zd.im * v.Z0, 'Ω'));
      } else out.push(T('Impedance after moving d', 'Open circuit (infinite)'));
      return { out: out };
    },
    formula:
      '<div class="eq">z = Z/Z<sub>0</sub>, Γ = (z − 1)/(z + 1), y = 1/z</div>' +
      '<div class="eq">Moving a distance d toward the generator: Γ(d) = Γ·e<sup>−j4πd/λ</sup>, z(d) = [1 + Γ(d)] / [1 − Γ(d)]</div>' +
      '<p>Lossless line. Toward the generator is clockwise on the chart; one full turn is half a wavelength. Enter a negative distance to move toward the load.</p>'
  });

  add({
    id: 'rf-quarterwave', cat: RF,
    title: 'Quarter-wave transformer',
    desc: 'Line impedance and length that match a resistive load to a line, with the bandwidth for a chosen VSWR limit.',
    keys: 'quarter wavelength matching section impedance transformer bandwidth',
    inputs: [
      { k: 'Z0', label: 'Feed line impedance Z<sub>0</sub>', q: 'R', d: 50 },
      { k: 'RL', label: 'Load resistance R<sub>L</sub>', q: 'R', d: 100 },
      { k: 'f', label: 'Center frequency', q: 'f', d: 1e9 },
      { k: 'vf', label: 'Velocity factor of the matching section', d: 0.66, unit: '' },
      { k: 's', label: 'Largest acceptable VSWR', d: 1.5, unit: ': 1' }
    ],
    compute: function (v) {
      if (!(v.Z0 > 0 && v.RL > 0 && v.f > 0 && v.vf > 0 && v.vf <= 1 && v.s > 1)) return { warn: 'Impedances and frequency must be positive, the velocity factor between 0 and 1, and the VSWR limit above 1.' };
      const Zt = Math.sqrt(v.Z0 * v.RL), lam = v.vf * C0 / v.f, gm = (v.s - 1) / (v.s + 1);
      const out = [Qn('Transformer impedance Z<sub>T</sub>', Zt, 'R', 1), Qn('Section length (λ/4)', lam / 4, 'len', 1), Qn('Wavelength in the section', lam, 'len')];
      if (v.RL === v.Z0) out.push(T('Fractional bandwidth', 'Already matched at all frequencies'));
      else {
        const arg = gm / Math.sqrt(1 - gm * gm) * 2 * Zt / Math.abs(v.RL - v.Z0);
        if (arg >= 1) out.push(T('Fractional bandwidth', 'The VSWR never exceeds the limit'));
        else { const bw = 2 - 4 / Math.PI * Math.acos(arg); out.push(N('Fractional bandwidth Δf/f₀', 100 * bw, '%'), Qn('Bandwidth', bw * v.f, 'f')); }
      }
      return { out: out };
    },
    formula:
      '<div class="eq">Z<sub>T</sub> = √(Z<sub>0</sub>·R<sub>L</sub>), length = λ/4 = (velocity factor × c) / (4f)</div>' +
      '<div class="eq">Δf/f₀ = 2 − (4/π)·cos⁻¹[ Γ<sub>m</sub>/√(1 − Γ<sub>m</sub>²) · 2√(Z<sub>0</sub>R<sub>L</sub>) / |R<sub>L</sub> − Z<sub>0</sub>| ]</div>' +
      '<p>Γ<sub>m</sub> = (VSWR − 1)/(VSWR + 1) is the largest acceptable reflection. Single section, real load, TEM line (bandwidth formula from Pozar). A reactive load needs a length of line or a stub first to make it real.</p>'
  });

  add({
    id: 'rf-stub', cat: RF,
    title: 'Single-stub matching (shunt stub)',
    desc: 'Both solutions for the distance from the load and the length of a short-circuited or open-circuited shunt stub.',
    keys: 'stub tuner shunt stub matching short open distance length',
    inputs: [
      { k: 'RL', label: 'Load resistance', q: 'R', d: 60 },
      { k: 'XL', label: 'Load reactance', q: 'R', d: -80 },
      { k: 'Z0', label: 'Line and stub impedance Z<sub>0</sub>', q: 'R', d: 50 },
      { k: 'f', label: 'Frequency', q: 'f', d: 2e9 },
      { k: 'vf', label: 'Velocity factor', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!(v.RL > 0 && v.Z0 > 0 && v.f > 0 && v.vf > 0 && v.vf <= 1)) return { warn: 'The load resistance, Z<sub>0</sub>, and frequency must be positive, and the velocity factor between 0 and 1.' };
      const R = v.RL, X = v.XL, Z0 = v.Z0, lam = v.vf * C0 / v.f, tp = 2 * Math.PI;
      if (R === Z0 && X === 0) return { out: [T('Result', 'The load is already matched. No stub is needed.')] };
      let ts;
      if (R === Z0) ts = [-X / (2 * Z0)];
      else { const s = Math.sqrt(R * ((Z0 - R) * (Z0 - R) + X * X) / Z0); ts = [(X + s) / (R - Z0), (X - s) / (R - Z0)]; }
      ts.sort(function (a, b) { return (a >= 0 ? Math.atan(a) : Math.PI + Math.atan(a)) - (b >= 0 ? Math.atan(b) : Math.PI + Math.atan(b)); });
      const out = [];
      ts.forEach(function (t, i) {
        const d = (t >= 0 ? Math.atan(t) : Math.PI + Math.atan(t)) / tp;
        const B = (R * R * t - (Z0 - X * t) * (X + Z0 * t)) / (Z0 * (R * R + (X + Z0 * t) * (X + Z0 * t)));
        let ls, lo;
        if (Math.abs(B) < 1e-15) { ls = 0.25; lo = 0; }
        else { ls = Math.atan(1 / (Z0 * B)) / tp; if (ls < 0) ls += 0.5; lo = -Math.atan(B * Z0) / tp; if (lo < 0) lo += 0.5; }
        const n = 'Solution ' + (i + 1) + ': ';
        out.push(N(n + 'stub distance from the load', d, 'λ', 1), Qn(n + 'distance in length units', d * lam, 'len'),
          N(n + 'line susceptance to cancel', 1e3 * B, 'mS'),
          N(n + 'short-circuited stub length', ls, 'λ', 1), Qn(n + 'shorted stub in length units', ls * lam, 'len'),
          N(n + 'open-circuited stub length', lo, 'λ', 1), Qn(n + 'open stub in length units', lo * lam, 'len'));
      });
      return { out: out, note: 'The solution with the shorter lengths usually gives the wider bandwidth.' };
    },
    formula:
      '<div class="eq">t = tan βd = [ X<sub>L</sub> ± √( R<sub>L</sub>[(Z<sub>0</sub> − R<sub>L</sub>)² + X<sub>L</sub>²] / Z<sub>0</sub> ) ] / (R<sub>L</sub> − Z<sub>0</sub>)</div>' +
      '<div class="eq">B = [ R<sub>L</sub>²t − (Z<sub>0</sub> − X<sub>L</sub>t)(X<sub>L</sub> + Z<sub>0</sub>t) ] / { Z<sub>0</sub>[R<sub>L</sub>² + (X<sub>L</sub> + Z<sub>0</sub>t)²] }</div>' +
      '<div class="eq">Short stub: l/λ = (1/2π)·tan⁻¹(Y<sub>0</sub>/B). Open stub: l/λ = −(1/2π)·tan⁻¹(B/Y<sub>0</sub>). Add λ/2 to a negative length.</div>' +
      '<p>At distance d the line admittance is Y<sub>0</sub> + jB, and the stub supplies −jB. When R<sub>L</sub> = Z<sub>0</sub>, t = −X<sub>L</sub>/(2Z<sub>0</sub>). Lossless line; the stub has the same Z<sub>0</sub> as the main line. Method as in Pozar, Microwave Engineering.</p>'
  });

  add({
    id: 'rf-lmatch', cat: RF,
    title: 'L-network impedance matching',
    desc: 'Every two-element L network that matches a complex load to a resistive source, with inductor and capacitor values.',
    keys: 'L match matching network lumped inductor capacitor impedance match',
    inputs: [
      { k: 'RS', label: 'Source (or line) resistance', q: 'R', d: 100 },
      { k: 'RL', label: 'Load resistance', q: 'R', d: 200 },
      { k: 'XL', label: 'Load reactance', q: 'R', d: -100 },
      { k: 'f', label: 'Frequency', q: 'f', d: 5e8 }
    ],
    compute: function (v) {
      if (!(v.RS > 0 && v.RL > 0 && v.f > 0)) return { warn: 'The resistances and frequency must be greater than zero.' };
      const Z0 = v.RS, R = v.RL, X = v.XL, w = 2 * Math.PI * v.f, sols = [];
      const disc = R * R + X * X - Z0 * R;
      if (disc >= 0 && !(R === Z0 && X === 0)) {
        [1, -1].forEach(function (s) {
          const B = (X + s * Math.sqrt(R / Z0) * Math.sqrt(disc)) / (R * R + X * X);
          if (Math.abs(B) < 1e-15) return;
          sols.push({ kind: 'Shunt element across the load, then series element toward the source', B: B, X: 1 / B + X * Z0 / R - Z0 / (B * R) });
        });
      }
      if (R < Z0) {
        [1, -1].forEach(function (s) {
          sols.push({ kind: 'Series element next to the load, then shunt element across the source', X: s * Math.sqrt(R * (Z0 - R)) - X, B: s * Math.sqrt((Z0 - R) / R) / Z0 });
        });
      }
      if (!sols.length) return { out: [T('Result', 'The load already equals the source resistance. No network is needed.')] };
      const out = [];
      sols.forEach(function (s, i) {
        const n = 'Solution ' + (i + 1);
        out.push(T(n, s.kind, 1), T(n + ' shunt part', partB(s.B, w)), T(n + ' series part', partX(s.X, w)),
          N(n + ' shunt susceptance B', 1e3 * s.B, 'mS'), N(n + ' series reactance X', s.X, 'Ω'));
      });
      return { out: out, note: 'A series reactance of zero means that element can be left out. Lossless parts assumed.' };
    },
    formula:
      '<p>Load inside the 1 + jx circle (R<sub>L</sub> &gt; R<sub>S</sub>), shunt element at the load:</p>' +
      '<div class="eq">B = [ X<sub>L</sub> ± √(R<sub>L</sub>/R<sub>S</sub>)·√(R<sub>L</sub>² + X<sub>L</sub>² − R<sub>S</sub>R<sub>L</sub>) ] / (R<sub>L</sub>² + X<sub>L</sub>²), X = 1/B + X<sub>L</sub>R<sub>S</sub>/R<sub>L</sub> − R<sub>S</sub>/(B·R<sub>L</sub>)</div>' +
      '<p>Load outside that circle (R<sub>L</sub> &lt; R<sub>S</sub>), series element at the load:</p>' +
      '<div class="eq">X = ±√[R<sub>L</sub>(R<sub>S</sub> − R<sub>L</sub>)] − X<sub>L</sub>, B = ±√[(R<sub>S</sub> − R<sub>L</sub>)/R<sub>L</sub>] / R<sub>S</sub></div>' +
      '<p>Positive X is an inductor (L = X/ω), negative X a capacitor (C = −1/ωX). Positive B is a capacitor (C = B/ω), negative B an inductor (L = −1/ωB). When R<sub>L</sub> &lt; R<sub>S</sub> and the load is reactive enough, the first form also works, so up to four networks are listed. Equations from Pozar, Microwave Engineering.</p>'
  });

  add({
    id: 'rf-pi-t', cat: RF,
    title: 'Pi and T matching networks',
    desc: 'Three-element low-pass matching network between two resistances for a chosen loaded Q.',
    keys: 'pi network T network matching loaded Q narrowband amplifier output',
    inputs: [
      { k: 'type', label: 'Network', options: [['pi', 'Pi (shunt C, series L, shunt C)'], ['t', 'T (series L, shunt C, series L)']] },
      { k: 'RS', label: 'Source resistance', q: 'R', d: 100 },
      { k: 'RL', label: 'Load resistance', q: 'R', d: 1000 },
      { k: 'Q', label: 'Loaded Q', d: 15, unit: '' },
      { k: 'f', label: 'Frequency', q: 'f', d: 1e8 }
    ],
    compute: function (v) {
      if (!(v.RS > 0 && v.RL > 0 && v.Q > 0 && v.f > 0)) return { warn: 'All inputs must be greater than zero.' };
      const w = 2 * Math.PI * v.f, hi = Math.max(v.RS, v.RL), lo = Math.min(v.RS, v.RL), qmin = Math.sqrt(hi / lo - 1);
      if (v.Q <= qmin) return { warn: 'Q must be greater than ' + fmt(qmin) + ' for these resistances. At or below that value a two-element L network does the job.' };
      if (v.type === 'pi') {
        const Rv = hi / (v.Q * v.Q + 1), Q1 = Math.sqrt(v.RS / Rv - 1), Q2 = Math.sqrt(v.RL / Rv - 1);
        const X1 = v.RS / Q1, X2 = v.RL / Q2, XL = Rv * (Q1 + Q2);
        return { out: [Qn('Virtual resistance R<sub>v</sub>', Rv, 'R'),
          N('Reactance of source-side shunt capacitor', X1, 'Ω'), Qn('Source-side shunt capacitor', 1 / (w * X1), 'C', 1),
          N('Reactance of series inductor', XL, 'Ω'), Qn('Series inductor', XL / w, 'L', 1),
          N('Reactance of load-side shunt capacitor', X2, 'Ω'), Qn('Load-side shunt capacitor', 1 / (w * X2), 'C', 1),
          Qn('Approximate 3 dB bandwidth f/Q', v.f / v.Q, 'f')] };
      }
      const Rv = lo * (v.Q * v.Q + 1), Q1 = Math.sqrt(Rv / v.RS - 1), Q2 = Math.sqrt(Rv / v.RL - 1);
      const X1 = Q1 * v.RS, X2 = Q2 * v.RL, XC = Rv / (Q1 + Q2);
      return { out: [Qn('Virtual resistance R<sub>v</sub>', Rv, 'R'),
        N('Reactance of source-side series inductor', X1, 'Ω'), Qn('Source-side series inductor', X1 / w, 'L', 1),
        N('Reactance of shunt capacitor', XC, 'Ω'), Qn('Shunt capacitor', 1 / (w * XC), 'C', 1),
        N('Reactance of load-side series inductor', X2, 'Ω'), Qn('Load-side series inductor', X2 / w, 'L', 1),
        Qn('Approximate 3 dB bandwidth f/Q', v.f / v.Q, 'f')] };
    },
    formula:
      '<p>Each network is two L sections back to back, meeting at a virtual resistance R<sub>v</sub>.</p>' +
      '<div class="eq">Pi: R<sub>v</sub> = R<sub>larger</sub> / (Q² + 1), Q<sub>1</sub> = √(R<sub>S</sub>/R<sub>v</sub> − 1), Q<sub>2</sub> = √(R<sub>L</sub>/R<sub>v</sub> − 1)</div>' +
      '<div class="eq">X<sub>C1</sub> = R<sub>S</sub>/Q<sub>1</sub>, X<sub>C2</sub> = R<sub>L</sub>/Q<sub>2</sub>, X<sub>L</sub> = R<sub>v</sub>(Q<sub>1</sub> + Q<sub>2</sub>)</div>' +
      '<div class="eq">T: R<sub>v</sub> = R<sub>smaller</sub>·(Q² + 1), Q<sub>1</sub> = √(R<sub>v</sub>/R<sub>S</sub> − 1), Q<sub>2</sub> = √(R<sub>v</sub>/R<sub>L</sub> − 1)</div>' +
      '<div class="eq">X<sub>L1</sub> = Q<sub>1</sub>R<sub>S</sub>, X<sub>L2</sub> = Q<sub>2</sub>R<sub>L</sub>, X<sub>C</sub> = R<sub>v</sub>/(Q<sub>1</sub> + Q<sub>2</sub>)</div>' +
      '<p>Q is the Q of the section on the side that sets R<sub>v</sub> (the larger resistance for a Pi, the smaller for a T). Resistive source and load, lossless parts. For the high-pass form swap each inductor and capacitor, keeping the same reactance values.</p>'
  });

  add({
    id: 'rf-attenuator', cat: RF,
    title: 'Attenuator pad design',
    desc: 'Resistor values for Pi, T, and bridged-T attenuators, and the minimum-loss pad between two different impedances.',
    keys: 'attenuator pad pi T bridged-T L-pad minimum loss balanced H O resistor dB',
    inputs: [
      { k: 'type', label: 'Pad type', options: [['pi', 'Pi'], ['t', 'T'], ['bt', 'Bridged-T'], ['l', 'Minimum-loss L pad (unequal impedances)']] },
      { k: 'A', label: 'Attenuation', d: 10, unit: 'dB', show: function (v) { return v.type !== 'l'; } },
      { k: 'Z0', label: 'System impedance Z<sub>0</sub>', q: 'R', d: 50, show: function (v) { return v.type !== 'l'; } },
      { k: 'Z1', label: 'Higher impedance Z<sub>1</sub>', q: 'R', d: 75, show: function (v) { return v.type === 'l'; } },
      { k: 'Z2', label: 'Lower impedance Z<sub>2</sub>', q: 'R', d: 50, show: function (v) { return v.type === 'l'; } }
    ],
    compute: function (v) {
      if (v.type === 'l') {
        if (!(v.Z2 > 0 && v.Z1 > v.Z2)) return { warn: 'Z<sub>1</sub> must be larger than Z<sub>2</sub>, and both positive.' };
        const s = Math.sqrt(1 - v.Z2 / v.Z1);
        return { out: [Qn('Series resistor (on the Z<sub>1</sub> side)', v.Z1 * s, 'R', 1), Qn('Shunt resistor (across the Z<sub>2</sub> side)', v.Z2 / s, 'R', 1),
          N('Loss of the pad', dB20(Math.sqrt(v.Z1 / v.Z2) + Math.sqrt(v.Z1 / v.Z2 - 1)), 'dB', 1)] };
      }
      if (!(v.A > 0 && v.Z0 > 0)) return { warn: 'Attenuation and impedance must be greater than zero.' };
      const K = Math.pow(10, v.A / 20), out = [N('Voltage ratio K', K), N('Power ratio', K * K)];
      if (v.type === 'pi') out.push(Qn('Each shunt resistor', v.Z0 * (K + 1) / (K - 1), 'R', 1), Qn('Series resistor', v.Z0 * (K * K - 1) / (2 * K), 'R', 1),
        Qn('Balanced (O pad): each of the two series resistors', v.Z0 * (K * K - 1) / (4 * K), 'R'));
      else if (v.type === 't') out.push(Qn('Each series resistor', v.Z0 * (K - 1) / (K + 1), 'R', 1), Qn('Shunt resistor', 2 * v.Z0 * K / (K * K - 1), 'R', 1),
        Qn('Balanced (H pad): each of the four series resistors', v.Z0 * (K - 1) / (K + 1) / 2, 'R'));
      else out.push(Qn('Two fixed series arms (each)', v.Z0, 'R'), Qn('Bridging resistor', v.Z0 * (K - 1), 'R', 1), Qn('Shunt resistor', v.Z0 / (K - 1), 'R', 1));
      return { out: out };
    },
    formula:
      '<div class="eq">K = 10<sup>dB/20</sup></div>' +
      '<div class="eq">Pi: R<sub>shunt</sub> = Z<sub>0</sub>(K + 1)/(K − 1), R<sub>series</sub> = Z<sub>0</sub>(K² − 1)/(2K)</div>' +
      '<div class="eq">T: R<sub>series</sub> = Z<sub>0</sub>(K − 1)/(K + 1), R<sub>shunt</sub> = 2Z<sub>0</sub>K/(K² − 1)</div>' +
      '<div class="eq">Bridged-T: R<sub>bridge</sub> = Z<sub>0</sub>(K − 1), R<sub>shunt</sub> = Z<sub>0</sub>/(K − 1), two arms of Z<sub>0</sub></div>' +
      '<div class="eq">Minimum-loss pad: R<sub>series</sub> = Z<sub>1</sub>√(1 − Z<sub>2</sub>/Z<sub>1</sub>), R<sub>shunt</sub> = Z<sub>2</sub>/√(1 − Z<sub>2</sub>/Z<sub>1</sub>), loss = 20·log₁₀[√(Z<sub>1</sub>/Z<sub>2</sub>) + √(Z<sub>1</sub>/Z<sub>2</sub> − 1)]</div>' +
      '<p>Pi, T, and bridged-T pads here are symmetric, with the same impedance on both sides. For a balanced line, split each series resistor in half and put one half in each leg.</p>'
  });

  add({
    id: 'rf-atten-check', cat: RF,
    title: 'Attenuator pad analysis',
    desc: 'Attenuation and matched impedance of a symmetric Pi or T pad from its resistor values.',
    keys: 'attenuator reverse resistor values to dB pad impedance',
    inputs: [
      { k: 'type', label: 'Pad type', options: [['pi', 'Pi (two equal shunt, one series)'], ['t', 'T (two equal series, one shunt)']] },
      { k: 'Rs', label: 'Series resistor (each, for a T)', q: 'R', d: 71.15 },
      { k: 'Rp', label: 'Shunt resistor (each, for a Pi)', q: 'R', d: 96.25 }
    ],
    compute: function (v) {
      if (!(v.Rs > 0 && v.Rp > 0)) return { warn: 'Both resistors must be greater than zero.' };
      let Z0, K;
      if (v.type === 'pi') { Z0 = v.Rp * Math.sqrt(v.Rs / (v.Rs + 2 * v.Rp)); K = (v.Rp + Z0) / (v.Rp - Z0); }
      else { Z0 = Math.sqrt(v.Rs * v.Rs + 2 * v.Rs * v.Rp); K = (Z0 + v.Rs) / (Z0 - v.Rs); }
      return { out: [Qn('Matched (image) impedance Z<sub>0</sub>', Z0, 'R', 1), N('Attenuation when terminated in Z<sub>0</sub>', dB20(K), 'dB', 1), N('Voltage ratio K', K)] };
    },
    formula:
      '<div class="eq">Pi: Z<sub>0</sub> = R<sub>p</sub>·√[R<sub>s</sub>/(R<sub>s</sub> + 2R<sub>p</sub>)], K = (R<sub>p</sub> + Z<sub>0</sub>)/(R<sub>p</sub> − Z<sub>0</sub>)</div>' +
      '<div class="eq">T: Z<sub>0</sub> = √(R<sub>s</sub>² + 2R<sub>s</sub>R<sub>p</sub>), K = (Z<sub>0</sub> + R<sub>s</sub>)/(Z<sub>0</sub> − R<sub>s</sub>)</div>' +
      '<p>Attenuation = 20·log₁₀K. These are the design equations solved backwards, so the result holds when both ports see Z<sub>0</sub>.</p>'
  });

  add({
    id: 'rf-divider', cat: RF,
    title: 'Power dividers',
    desc: 'Wilkinson divider line impedance and isolation resistor, and the resistor values and loss of a resistive star divider.',
    keys: 'wilkinson splitter combiner resistive divider N-way power split',
    inputs: [
      { k: 'type', label: 'Divider', options: [['w', 'Wilkinson (equal split)'], ['r', 'Resistive star']] },
      { k: 'Z0', label: 'System impedance Z<sub>0</sub>', q: 'R', d: 50 },
      { k: 'n', label: 'Number of outputs N', d: 2, unit: '' },
      { k: 'f', label: 'Center frequency', q: 'f', d: 1e9, show: function (v) { return v.type === 'w'; } },
      { k: 'ee', label: 'Effective permittivity of the line', d: 3.3, unit: '', show: function (v) { return v.type === 'w'; } }
    ],
    compute: function (v) {
      const n = Math.round(v.n);
      if (!(v.Z0 > 0 && n >= 2)) return { warn: 'Z<sub>0</sub> must be positive and there must be at least two outputs.' };
      if (v.type === 'w') {
        if (!(v.f > 0 && v.ee >= 1)) return { warn: 'Frequency must be positive and the effective permittivity at least 1.' };
        return { out: [Qn('Quarter-wave arm impedance √N·Z<sub>0</sub>', Math.sqrt(n) * v.Z0, 'R', 1),
          n === 2 ? Qn('Isolation resistor between outputs (2Z<sub>0</sub>)', 2 * v.Z0, 'R', 1) : Qn('Isolation resistors, each output to a common node', v.Z0, 'R', 1),
          Qn('Arm length (λ/4)', C0 / (4 * v.f * Math.sqrt(v.ee)), 'len'), N('Split loss to each output', dB(n), 'dB')],
        note: 'Ideal Wilkinson dividers are matched at every port, isolate the outputs from each other, and lose no power beyond the split.' };
      }
      return { out: [Qn('Resistor in each arm', v.Z0 * (n - 1) / (n + 1), 'R', 1), N('Loss from input to each output', dB20(n), 'dB', 1),
        N('Share of input power reaching each output', 100 / (n * n), '%'), N('Isolation between outputs', dB20(n), 'dB')],
      note: 'A resistive divider is matched at every port and works from DC up, but it wastes power and gives no extra isolation.' };
    },
    formula:
      '<div class="eq">Wilkinson: Z<sub>arm</sub> = √N·Z<sub>0</sub>, each arm λ/4 long; for N = 2 the isolation resistor is 2Z<sub>0</sub>. Split loss = 10·log₁₀N dB</div>' +
      '<div class="eq">Resistive star: R = Z<sub>0</sub>(N − 1)/(N + 1) in every arm (Z<sub>0</sub>/3 for two outputs), loss = 20·log₁₀N dB</div>' +
      '<p>N is the number of outputs. The star divider has N + 1 arms meeting at one node. The N-way Wilkinson uses N resistors of Z<sub>0</sub> from each output to a common floating node.</p>'
  });

  add({
    id: 'rf-power', cat: RF,
    title: 'dBm, watts, and volts',
    desc: 'Convert RF power between dBm, dBW, watts, RMS and peak-to-peak volts, and dBµV in a given impedance.',
    keys: 'dBm to watts dBuV dBW Vrms Vpp 50 ohm power conversion',
    inputs: [
      { k: 'kind', label: 'Known value', options: [['dbm', 'dBm'], ['w', 'Watts'], ['vrms', 'Volts RMS'], ['vpp', 'Volts peak-to-peak (sine)'], ['dbuv', 'dBµV'], ['dbw', 'dBW']] },
      { k: 'dbm', label: 'Power', d: 0, unit: 'dBm', show: function (v) { return v.kind === 'dbm'; } },
      { k: 'w', label: 'Power', q: 'P', d: 0.001, show: function (v) { return v.kind === 'w'; } },
      { k: 'vrms', label: 'Voltage (RMS)', q: 'V', d: 0.2236, show: function (v) { return v.kind === 'vrms'; } },
      { k: 'vpp', label: 'Voltage (peak-to-peak)', q: 'V', d: 0.6325, show: function (v) { return v.kind === 'vpp'; } },
      { k: 'dbuv', label: 'Level', d: 107, unit: 'dBµV', show: function (v) { return v.kind === 'dbuv'; } },
      { k: 'dbw', label: 'Power', d: -30, unit: 'dBW', show: function (v) { return v.kind === 'dbw'; } },
      { k: 'Z', label: 'Impedance', q: 'R', d: 50 }
    ],
    compute: function (v) {
      if (!(v.Z > 0)) return { warn: 'Impedance must be greater than zero.' };
      let P;
      if (v.kind === 'dbm') P = wOf(v.dbm);
      else if (v.kind === 'w') P = v.w;
      else if (v.kind === 'vrms') P = v.vrms * v.vrms / v.Z;
      else if (v.kind === 'vpp') P = Math.pow(v.vpp / (2 * Math.SQRT2), 2) / v.Z;
      else if (v.kind === 'dbuv') P = Math.pow(1e-6 * Math.pow(10, v.dbuv / 20), 2) / v.Z;
      else P = lin(v.dbw);
      if (!(P > 0)) return { warn: 'The power must be greater than zero to express it in dB.' };
      const V = Math.sqrt(P * v.Z);
      return { out: [N('Power', dBmOf(P), 'dBm', 1), N('Power', dB(P), 'dBW'), Qn('Power in watts', P, 'P', 1), Qn('RMS voltage', V, 'V', 1),
        Qn('Peak voltage', V * Math.SQRT2, 'V'), Qn('Peak-to-peak voltage', 2 * V * Math.SQRT2, 'V'), N('Level', dB20(V / 1e-6), 'dBµV'), Qn('RMS current', V / v.Z, 'I')] };
    },
    formula:
      '<div class="eq">P(dBm) = 10·log₁₀(P / 1 mW), P = V<sub>rms</sub>²/Z, V<sub>pp</sub> = 2√2·V<sub>rms</sub> for a sine wave</div>' +
      '<div class="eq">dBµV = 20·log₁₀(V<sub>rms</sub> / 1 µV). In 50 Ω, dBµV = dBm + 107. In 75 Ω, dBµV = dBm + 108.75</div>'
  });

  add({
    id: 'rf-waveguide', cat: RF,
    title: 'Waveguide cutoff and guide wavelength',
    desc: 'Cutoff frequencies of the first modes of a rectangular or circular waveguide, with guide wavelength and wave impedance at your frequency.',
    keys: 'rectangular circular waveguide TE10 TE11 cutoff frequency guide wavelength WR-90',
    inputs: [
      { k: 'type', label: 'Guide', options: [['r', 'Rectangular'], ['c', 'Circular']] },
      { k: 'a', label: 'Broad wall width a', q: 'len', d: 0.02286, show: function (v) { return v.type === 'r'; } },
      { k: 'b', label: 'Narrow wall height b', q: 'len', d: 0.01016, show: function (v) { return v.type === 'r'; } },
      { k: 'r', label: 'Inside radius', q: 'len', d: 0.01, show: function (v) { return v.type === 'c'; } },
      { k: 'er', label: 'ε<sub>r</sub> of the filling', d: 1, unit: '' },
      { k: 'f', label: 'Operating frequency', q: 'f', d: 1e10 }
    ],
    compute: function (v) {
      if (!(v.er >= 1 && v.f > 0)) return { warn: 'Frequency must be positive and ε<sub>r</sub> at least 1.' };
      const cm = C0 / Math.sqrt(v.er);
      let modes;
      if (v.type === 'r') {
        if (!(v.a > 0 && v.b > 0)) return { warn: 'The guide dimensions must be greater than zero.' };
        const a = Math.max(v.a, v.b), b = Math.min(v.a, v.b);
        const fc = function (m, n) { return cm / 2 * Math.hypot(m / a, n / b); };
        modes = [['TE₁₀', fc(1, 0)], ['TE₂₀', fc(2, 0)], ['TE₀₁', fc(0, 1)], ['TE₁₁ and TM₁₁', fc(1, 1)], ['TE₂₁ and TM₂₁', fc(2, 1)], ['TE₃₀', fc(3, 0)]];
      } else {
        if (!(v.r > 0)) return { warn: 'The radius must be greater than zero.' };
        const fc = function (x) { return x * cm / (2 * Math.PI * v.r); };
        modes = [['TE₁₁', fc(1.8412)], ['TM₀₁', fc(2.4048)], ['TE₂₁', fc(3.0542)], ['TE₀₁ and TM₁₁', fc(3.8317)]];
      }
      modes.sort(function (p, q) { return p[1] - q[1]; });
      const f1 = modes[0][1], f2 = modes[1][1];
      const out = [Qn('Dominant mode cutoff (' + modes[0][0] + ')', f1, 'f', 1), Qn('Next mode cutoff (' + modes[1][0] + ')', f2, 'f'),
        T('Single-mode range', EE.q(f1, 'f') + ' to ' + EE.q(f2, 'f')), Qn('Wavelength in the unbounded filling', cm / v.f, 'len')];
      if (v.f > f1) {
        const k = Math.sqrt(1 - Math.pow(f1 / v.f, 2));
        out.push(Qn('Guide wavelength λ<sub>g</sub>', cm / v.f / k, 'len', 1), N('Phase velocity', cm / k, 'm/s'), N('Group velocity', cm * k, 'm/s'),
          Qn('Wave impedance of the dominant TE mode', ETA0 / Math.sqrt(v.er) / k, 'R'));
      } else out.push(T('Guide wavelength λ<sub>g</sub>', 'Below cutoff: the dominant mode does not propagate', 1));
      const res = { out: out, html: EE.tbl(['Mode', 'Cutoff frequency'], modes.map(function (m) { return [m[0], EE.q(m[1], 'f')]; }), 1) };
      if (v.f > f2) res.warn = 'The operating frequency is above the next mode cutoff, so more than one mode can propagate.';
      return res;
    },
    formula:
      '<div class="eq">Rectangular: f<sub>c,mn</sub> = (c / 2√ε<sub>r</sub>)·√[(m/a)² + (n/b)²], dominant mode TE₁₀ with f<sub>c</sub> = c/(2a√ε<sub>r</sub>)</div>' +
      '<div class="eq">Circular: f<sub>c</sub> = x·c / (2πr√ε<sub>r</sub>), with x = 1.8412 (TE₁₁), 2.4048 (TM₀₁), 3.0542 (TE₂₁), 3.8317 (TE₀₁, TM₁₁)</div>' +
      '<div class="eq">λ<sub>g</sub> = λ / √[1 − (f<sub>c</sub>/f)²], v<sub>p</sub> = c/√ε<sub>r</sub> / √[1 − (f<sub>c</sub>/f)²], Z<sub>TE</sub> = η / √[1 − (f<sub>c</sub>/f)²]</div>' +
      '<p>Lossless guide with perfectly conducting walls. The x values are the roots of the Bessel function derivatives (TE) and Bessel functions (TM).</p>'
  });

  add({
    id: 'rf-cascade', cat: RF,
    title: 'Cascaded gain, noise figure, and IP3',
    desc: 'Total gain, noise figure, and third-order intercept of a chain of stages, with running totals after each stage.',
    keys: 'friis noise figure cascade receiver chain LNA mixer IP3 intercept system budget',
    inputs: [
      { k: 'st', label: 'Stages in order from the input, one per line: gain in dB, noise figure in dB, and optionally output IP3 in dBm. For a passive lossy part enter a negative gain and a noise figure equal to the loss.', text: true, rows: 6,
        d: '-1 1\n15 1.5 25\n-6 6 15\n20 4 30' }
    ],
    compute: function (v) {
      const rows = EE.parseTable(v.st);
      if (!rows.length) return { warn: 'Enter at least one stage.' };
      if (rows.some(function (r) { return r.length < 2 || r.some(function (x) { return !isFinite(x); }); })) return { warn: 'Each line needs a gain and a noise figure in dB.' };
      if (rows.some(function (r) { return r[1] < 0; })) return { warn: 'A noise figure cannot be negative.' };
      const haveIP = rows.every(function (r) { return r.length >= 3; });
      let G = 1, F = 0, inv = 0;
      const tab = [];
      rows.forEach(function (r, i) {
        const g = lin(r[0]), f = lin(r[1]);
        F = i === 0 ? f : F + (f - 1) / G;
        G *= g;
        if (haveIP) inv = inv / g + 1 / wOf(r[2]);
        tab.push([i + 1, fmt(r[0]), fmt(r[1]), haveIP ? fmt(r[2]) : 'n/a', fmt(dB(G)), fmt(dB(F)), haveIP ? fmt(dBmOf(1 / inv)) : 'n/a']);
      });
      const out = [N('Total gain', dB(G), 'dB', 1), N('Total noise figure', dB(F), 'dB', 1), N('Noise factor F', F), N('Equivalent input noise temperature', 290 * (F - 1), 'K')];
      if (haveIP) out.push(N('Cascaded output IP3', dBmOf(1 / inv), 'dBm', 1), N('Cascaded input IP3', dBmOf(1 / inv) - dB(G), 'dBm'));
      return { out: out, html: EE.tbl(['Stage', 'Gain (dB)', 'NF (dB)', 'OIP3 (dBm)', 'Running gain (dB)', 'Running NF (dB)', 'Running OIP3 (dBm)'], tab, 1),
        note: haveIP ? '' : 'Add a third number on every line (output IP3 in dBm) to get the cascaded intercept point.' };
    },
    formula:
      '<div class="eq">Friis: F = F₁ + (F₂ − 1)/G₁ + (F₃ − 1)/(G₁G₂) + ...</div>' +
      '<div class="eq">1/OIP3<sub>total</sub> = Σ 1 / (OIP3<sub>i</sub> × gain of all later stages), IIP3 = OIP3 − total gain (dB)</div>' +
      '<p>All quantities are linear (not dB) inside the equations. Stages are assumed matched. The IP3 sum assumes the distortion products of the stages add in phase, which is the usual worst-case estimate. T<sub>e</sub> = 290·(F − 1) K.</p>'
  });

  add({
    id: 'rf-noise-temp', cat: RF,
    title: 'Noise figure and noise temperature',
    desc: 'Convert between noise figure, noise factor, and equivalent noise temperature.',
    keys: 'noise factor NF Te equivalent noise temperature 290 K LNA',
    inputs: [
      { k: 'dir', label: 'Convert from', options: [['nf', 'Noise figure'], ['te', 'Noise temperature']] },
      { k: 'nf', label: 'Noise figure', d: 3, unit: 'dB', show: function (v) { return v.dir === 'nf'; } },
      { k: 'te', label: 'Noise temperature T<sub>e</sub>', d: 290, unit: 'K', show: function (v) { return v.dir === 'te'; } },
      { k: 't0', label: 'Reference temperature T₀', d: 290, unit: 'K' }
    ],
    compute: function (v) {
      if (!(v.t0 > 0)) return { warn: 'The reference temperature must be greater than zero.' };
      let F;
      if (v.dir === 'nf') { if (v.nf < 0) return { warn: 'A noise figure cannot be negative.' }; F = lin(v.nf); }
      else { if (v.te < 0) return { warn: 'A noise temperature cannot be negative.' }; F = 1 + v.te / v.t0; }
      return { out: [N('Noise figure', dB(F), 'dB', 1), N('Noise factor F', F), N('Equivalent noise temperature T<sub>e</sub>', v.t0 * (F - 1), 'K', 1)] };
    },
    formula: '<div class="eq">F = 10<sup>NF/10</sup>, T<sub>e</sub> = T₀(F − 1), F = 1 + T<sub>e</sub>/T₀</div><p>T₀ = 290 K by convention.</p>'
  });

  add({
    id: 'rf-tank', cat: RF,
    title: 'LC tank: resonance, Q, and bandwidth',
    desc: 'Resonant frequency, unloaded and loaded Q, equivalent parallel resistance, and bandwidth of a parallel LC tank with a lossy inductor.',
    keys: 'resonant circuit tank Q factor bandwidth loaded Q parallel resonance coil resistance',
    inputs: [
      { k: 'L', label: 'Inductance', q: 'L', d: 1e-6 },
      { k: 'C', label: 'Capacitance', q: 'C', d: 1e-10 },
      { k: 'Rs', label: 'Series resistance of the inductor', q: 'R', d: 1 },
      { k: 'RL', label: 'Parallel load across the tank (0 for none)', q: 'R', d: 0 }
    ],
    compute: function (v) {
      if (!(v.L > 0 && v.C > 0 && v.Rs > 0) || v.RL < 0) return { warn: 'L, C, and the series resistance must be greater than zero.' };
      const w = 1 / Math.sqrt(v.L * v.C), f0 = w / (2 * Math.PI), X = w * v.L, Qu = X / v.Rs, Rp = v.Rs * (1 + Qu * Qu);
      const Rt = v.RL > 0 ? Rp * v.RL / (Rp + v.RL) : Rp, QL = Rt / X;
      const res = { out: [Qn('Resonant frequency f₀', f0, 'f', 1), Qn('Reactance of L and C at f₀', X, 'R'), N('Unloaded Q (X/R<sub>s</sub>)', Qu, '', 1),
        Qn('Equivalent parallel resistance R<sub>s</sub>(1 + Q²)', Rp, 'R'), N('Loaded Q', QL, '', 1), Qn('3 dB bandwidth f₀/Q<sub>L</sub>', f0 / QL, 'f', 1)] };
      if (Qu < 10) res.warn = 'Q is below 10, so 1/(2π√LC) and the bandwidth formula are only rough for this tank.';
      return res;
    },
    formula:
      '<div class="eq">f₀ = 1 / (2π√(LC)), Q<sub>u</sub> = ω₀L / R<sub>s</sub>, R<sub>p</sub> = R<sub>s</sub>(1 + Q<sub>u</sub>²)</div>' +
      '<div class="eq">Q<sub>L</sub> = (R<sub>p</sub> ∥ R<sub>load</sub>) / (ω₀L), bandwidth = f₀ / Q<sub>L</sub></div>' +
      '<p>High-Q approximation: all loss is in the inductor, the capacitor is ideal.</p>'
  });

  add({
    id: 'rf-sparams', cat: RF,
    title: 'Two-port S-parameters: gain and stability',
    desc: 'Stability factors K, Δ, and μ, and maximum available or maximum stable gain from the four S-parameters.',
    keys: 'S-parameters rollett stability factor K delta mu maximum available gain MAG MSG transistor amplifier',
    inputs: [
      { k: 's', label: 'S-parameters as magnitude and angle in degrees, one per line in the order S11, S21, S12, S22', text: true, rows: 4,
        d: '0.894 -60.6\n3.122 123.6\n0.020 62.4\n0.781 -27.6' }
    ],
    compute: function (v) {
      const r = EE.parseTable(v.s);
      if (r.length < 4 || r.slice(0, 4).some(function (x) { return x.length < 2 || !isFinite(x[0]) || !isFinite(x[1]); })) return { warn: 'Enter four lines, each with a magnitude and an angle.' };
      const S = r.slice(0, 4).map(function (x) { return EE.cpolar(x[0], x[1]); }), s11 = S[0], s21 = S[1], s12 = S[2], s22 = S[3];
      const D = csub(cmul(s11, s22), cmul(s12, s21)), a11 = cabs(s11), a22 = cabs(s22), p = cabs(cmul(s12, s21)), aD = cabs(D);
      const out = [T('Δ = S11·S22 − S12·S21', polar(D)), N('|Δ|', aD, '', 1)];
      if (p === 0) {
        out.push(T('Stability factor K', 'Infinite (unilateral device, S12 = 0)'), T('Stability', a11 < 1 && a22 < 1 ? 'Unconditionally stable' : 'Potentially unstable'));
        if (a11 < 1 && a22 < 1) out.push(N('Maximum unilateral gain', dB(cabs(s21) * cabs(s21) / ((1 - a11 * a11) * (1 - a22 * a22))), 'dB', 1));
      } else {
        const K = (1 - a11 * a11 - a22 * a22 + aD * aD) / (2 * p);
        const mu = (1 - a11 * a11) / (cabs(csub(s22, cmul(D, cconj(s11)))) + p);
        const stable = K > 1 && aD < 1;
        out.push(N('Rollett stability factor K', K, '', 1), N('Stability measure μ', mu), T('Stability', stable ? 'Unconditionally stable (K > 1 and |Δ| < 1)' : 'Potentially unstable: check the stability circles', 1));
        out.push(N('Maximum stable gain |S21|/|S12|', dB(cabs(s21) / cabs(s12)), 'dB'));
        if (stable) out.push(N('Maximum available gain', dB(cabs(s21) / cabs(s12) * (K - Math.sqrt(K * K - 1))), 'dB', 1));
      }
      out.push(N('Gain in the reference impedance |S21|²', dB20(cabs(s21)), 'dB'), N('Input return loss', -dB20(a11), 'dB'), N('Output return loss', -dB20(a22), 'dB'),
        N('Reverse isolation', p === 0 ? Infinity : -dB20(cabs(s12)), 'dB'));
      if (p === 0) out.pop();
      return { out: out };
    },
    formula:
      '<div class="eq">Δ = S₁₁S₂₂ − S₁₂S₂₁, K = (1 − |S₁₁|² − |S₂₂|² + |Δ|²) / (2|S₁₂S₂₁|)</div>' +
      '<div class="eq">μ = (1 − |S₁₁|²) / (|S₂₂ − Δ·S₁₁*| + |S₁₂S₂₁|)</div>' +
      '<div class="eq">MSG = |S₂₁|/|S₁₂|, MAG = (|S₂₁|/|S₁₂|)·(K − √(K² − 1)) when K &gt; 1</div>' +
      '<p>The device is unconditionally stable when K &gt; 1 and |Δ| &lt; 1, or equivalently when μ &gt; 1. Otherwise some source or load impedances cause oscillation and the gain is limited to MSG. The default values are a textbook GaAs FET example at 2 GHz.</p>'
  });

  add({
    id: 'rf-length', cat: RF,
    title: 'Electrical length, wavelength, and delay',
    desc: 'Wavelength in a line, electrical length of a physical length, the delay, and the physical length for a target phase.',
    keys: 'wavelength velocity factor electrical degrees phase delay cable length frequency',
    inputs: [
      { k: 'f', label: 'Frequency', q: 'f', d: 1e9 },
      { k: 'vf', label: 'Velocity factor (1/√ε<sub>eff</sub>)', d: 0.66, unit: '' },
      { k: 'len', label: 'Physical length', q: 'len', d: 0.1 },
      { k: 'deg', label: 'Target electrical length', d: 90, unit: '°' }
    ],
    compute: function (v) {
      if (!(v.f > 0 && v.vf > 0 && v.vf <= 1) || v.len < 0) return { warn: 'Frequency must be positive and the velocity factor between 0 and 1.' };
      const vp = v.vf * C0, lam = vp / v.f;
      return { out: [Qn('Free-space wavelength', C0 / v.f, 'len'), Qn('Wavelength in the line', lam, 'len', 1), N('Effective permittivity 1/vf²', 1 / (v.vf * v.vf)),
        N('Electrical length of the physical length', 360 * v.len / lam, '°', 1), N('The same in wavelengths', v.len / lam, 'λ'), Qn('Delay of the physical length', v.len / vp, 't'),
        Qn('Physical length for the target electrical length', v.deg / 360 * lam, 'len', 1), Qn('Period', 1 / v.f, 't')] };
    },
    formula: '<div class="eq">λ = v<sub>f</sub>·c / f, θ = 360°·l/λ, delay = l / (v<sub>f</sub>·c)</div><p>Typical velocity factors: solid polyethylene coax 0.66, foam coax 0.80 to 0.88, PTFE coax 0.70, FR-4 microstrip about 0.55.</p>'
  });

  add({
    id: 'rf-coax-loss', cat: RF,
    title: 'Coaxial line loss',
    desc: 'Conductor (skin effect) and dielectric attenuation of a coaxial line at a given frequency.',
    keys: 'cable loss attenuation dB per metre skin effect loss tangent coax',
    inputs: [
      { k: 'd', label: 'Inner conductor diameter d', q: 'len', d: 0.0009 },
      { k: 'D', label: 'Shield inside diameter D', q: 'len', d: 0.00295 },
      { k: 'er', label: 'Dielectric ε<sub>r</sub>', d: 2.25, unit: '' },
      { k: 'tan', label: 'Dielectric loss tangent tan δ', d: 0.0004, unit: '' },
      { k: 'rho', label: 'Conductor resistivity', q: 'rho', d: 1.724e-8, du: 'µΩ·cm' },
      { k: 'f', label: 'Frequency', q: 'f', d: 1e9 },
      { k: 'len', label: 'Cable length', q: 'len', d: 10 }
    ],
    compute: function (v) {
      if (!(v.d > 0 && v.D > v.d && v.er >= 1 && v.rho > 0 && v.f > 0) || v.tan < 0 || v.len < 0) return { warn: 'Need D greater than d, positive resistivity and frequency, and ε<sub>r</sub> at least 1.' };
      const Z = ETA0 / (2 * Math.PI * Math.sqrt(v.er)) * Math.log(v.D / v.d);
      const delta = Math.sqrt(v.rho / (Math.PI * v.f * MU0)), Rs = v.rho / delta;
      const ac = Rs / (2 * Z) * (1 / (Math.PI * v.d) + 1 / (Math.PI * v.D)), ad = Math.PI * v.f * Math.sqrt(v.er) * v.tan / C0, k = 8.685889638;
      const res = { out: [Qn('Characteristic impedance', Z, 'R'), Qn('Skin depth', delta, 'len'), N('Surface resistance R<sub>s</sub>', 1e3 * Rs, 'mΩ per square'),
        N('Conductor loss', k * ac, 'dB/m', 1), N('Dielectric loss', k * ad, 'dB/m', 1), N('Total loss', k * (ac + ad), 'dB/m', 1),
        N('Total loss per 100 m', 100 * k * (ac + ad), 'dB'), N('Loss of this cable length', k * (ac + ad) * v.len, 'dB', 1)] };
      if (delta > v.d / 6) res.warn = 'The skin depth is not small compared with the inner conductor, so the skin-effect formula overstates the loss at this frequency.';
      return res;
    },
    formula:
      '<div class="eq">δ = √(ρ / (π f μ₀)), R<sub>s</sub> = ρ/δ</div>' +
      '<div class="eq">α<sub>c</sub> = (R<sub>s</sub> / 2Z<sub>0</sub>)·[1/(πd) + 1/(πD)] Np/m, α<sub>d</sub> = π f √ε<sub>r</sub>·tan δ / c Np/m</div>' +
      '<p>1 Np = 8.686 dB. Smooth, solid, non-magnetic conductors of the same metal. Real cables with stranded centers and braided shields lose roughly 10 to 50% more than this, so use the datasheet figure when you have one.</p>'
  });

  // ---------------------------------------------------------------- communications

  const fspl = function (f, d) { return dB20(4 * Math.PI * d * f / C0); };

  add({
    id: 'cm-fspl', cat: CM,
    title: 'Free-space path loss',
    desc: 'Path loss between isotropic antennas in free space at a given frequency and distance.',
    keys: 'FSPL path loss propagation distance frequency dB',
    inputs: [
      { k: 'f', label: 'Frequency', q: 'f', d: 2.4e9 },
      { k: 'd', label: 'Distance', q: 'len', d: 1000 }
    ],
    compute: function (v) {
      if (!(v.f > 0 && v.d > 0)) return { warn: 'Frequency and distance must be greater than zero.' };
      return { out: [N('Free-space path loss', fspl(v.f, v.d), 'dB', 1), Qn('Wavelength', C0 / v.f, 'len'),
        N('Loss at twice the distance', fspl(v.f, 2 * v.d), 'dB'), N('Loss at ten times the distance', fspl(v.f, 10 * v.d), 'dB')] };
    },
    formula:
      '<div class="eq">FSPL = (4πd/λ)² = 20·log₁₀(4πdf/c) dB</div>' +
      '<div class="eq">FSPL(dB) = 32.45 + 20·log₁₀(f in MHz) + 20·log₁₀(d in km)</div>' +
      '<p>Far field, clear line of sight, no ground reflection or atmospheric loss. Loss rises 6 dB each time the distance or the frequency doubles.</p>'
  });

  add({
    id: 'cm-friis', cat: CM,
    title: 'Friis transmission equation',
    desc: 'Received power from transmit power, antenna gains, frequency, and distance.',
    keys: 'received power friis antenna gain link free space',
    inputs: [
      { k: 'Pt', label: 'Transmit power', q: 'P', d: 1 },
      { k: 'Gt', label: 'Transmit antenna gain', d: 0, unit: 'dBi' },
      { k: 'Gr', label: 'Receive antenna gain', d: 0, unit: 'dBi' },
      { k: 'f', label: 'Frequency', q: 'f', d: 2.4e9 },
      { k: 'd', label: 'Distance', q: 'len', d: 1000 },
      { k: 'L', label: 'Other losses', d: 0, unit: 'dB' }
    ],
    compute: function (v) {
      if (!(v.Pt > 0 && v.f > 0 && v.d > 0)) return { warn: 'Power, frequency, and distance must be greater than zero.' };
      const pl = fspl(v.f, v.d), pr = dBmOf(v.Pt) + v.Gt + v.Gr - pl - v.L;
      return { out: [N('Transmit power', dBmOf(v.Pt), 'dBm'), N('Free-space path loss', pl, 'dB'), N('Received power', pr, 'dBm', 1), Qn('Received power in watts', wOf(pr), 'P', 1),
        Qn('Received voltage across 50 Ω', Math.sqrt(wOf(pr) * 50), 'V')] };
    },
    formula:
      '<div class="eq">P<sub>r</sub> = P<sub>t</sub>·G<sub>t</sub>·G<sub>r</sub>·(λ / 4πd)²</div>' +
      '<div class="eq">P<sub>r</sub>(dBm) = P<sub>t</sub>(dBm) + G<sub>t</sub> + G<sub>r</sub> − FSPL − losses</div>' +
      '<p>Far field, matched antennas aligned in polarization, free space.</p>'
  });

  add({
    id: 'cm-link', cat: CM,
    title: 'Link budget',
    desc: 'Full radio link budget: EIRP, path loss, received power, noise floor, SNR, link margin, and the range where the margin runs out.',
    keys: 'link budget margin EIRP sensitivity range receiver noise SNR',
    inputs: [
      { k: 'Pt', label: 'Transmitter power', d: 20, unit: 'dBm' },
      { k: 'Lt', label: 'Transmit cable and connector loss', d: 1, unit: 'dB' },
      { k: 'Gt', label: 'Transmit antenna gain', d: 10, unit: 'dBi' },
      { k: 'f', label: 'Frequency', q: 'f', d: 2.4e9 },
      { k: 'd', label: 'Distance', q: 'len', d: 1000 },
      { k: 'Lm', label: 'Other path losses (fading allowance, rain, obstructions)', d: 0, unit: 'dB' },
      { k: 'Gr', label: 'Receive antenna gain', d: 10, unit: 'dBi' },
      { k: 'Lr', label: 'Receive cable and connector loss', d: 1, unit: 'dB' },
      { k: 'B', label: 'Receiver noise bandwidth', q: 'f', d: 1e6 },
      { k: 'NF', label: 'Receiver noise figure', d: 5, unit: 'dB' },
      { k: 'snr', label: 'Required SNR', d: 10, unit: 'dB' },
      { k: 'T', label: 'Noise temperature at the receiver input', d: 290, unit: 'K' }
    ],
    compute: function (v) {
      if (!(v.f > 0 && v.d > 0 && v.B > 0 && v.T > 0)) return { warn: 'Frequency, distance, bandwidth, and temperature must be greater than zero.' };
      const eirp = v.Pt - v.Lt + v.Gt, pl = fspl(v.f, v.d), pr = eirp - pl - v.Lm + v.Gr - v.Lr;
      const nf = dBmOf(KB * v.T * v.B) + v.NF, snr = pr - nf, margin = snr - v.snr;
      const res = { out: [N('EIRP', eirp, 'dBm'), N('Free-space path loss', pl, 'dB'), N('Received signal power', pr, 'dBm', 1),
        N('Thermal noise kTB', dBmOf(KB * v.T * v.B), 'dBm'), N('Receiver noise floor', nf, 'dBm'), N('Receiver sensitivity', nf + v.snr, 'dBm'),
        N('Signal-to-noise ratio', snr, 'dB', 1), N('Link margin', margin, 'dB', 1), Qn('Free-space range with zero margin', v.d * Math.pow(10, margin / 20), 'len')] };
      if (margin < 0) res.warn = 'The link margin is negative. The link does not close with these numbers.';
      return res;
    },
    formula:
      '<div class="eq">EIRP = P<sub>t</sub> − L<sub>tx</sub> + G<sub>t</sub></div>' +
      '<div class="eq">P<sub>r</sub> = EIRP − FSPL − L<sub>other</sub> + G<sub>r</sub> − L<sub>rx</sub></div>' +
      '<div class="eq">Noise floor = 10·log₁₀(kTB / 1 mW) + NF, margin = P<sub>r</sub> − noise floor − required SNR</div>' +
      '<p>All terms in dB. The zero-margin range scales the distance by 10<sup>margin/20</sup>, which holds for free-space loss only. Designers commonly keep 10 to 20 dB of margin for fading.</p>'
  });

  add({
    id: 'cm-noise', cat: CM,
    title: 'Thermal noise floor and receiver sensitivity',
    desc: 'Thermal noise power in a bandwidth, the receiver noise floor, and the minimum detectable signal.',
    keys: 'kTB noise power -174 dBm/Hz sensitivity minimum detectable signal MDS johnson',
    inputs: [
      { k: 'B', label: 'Bandwidth', q: 'f', d: 1e6 },
      { k: 'NF', label: 'Noise figure', d: 5, unit: 'dB' },
      { k: 'snr', label: 'Required SNR', d: 10, unit: 'dB' },
      { k: 'T', label: 'Temperature', d: 290, unit: 'K' },
      { k: 'R', label: 'Resistance (for the open-circuit noise voltage)', q: 'R', d: 50 }
    ],
    compute: function (v) {
      if (!(v.B > 0 && v.T > 0 && v.R > 0)) return { warn: 'Bandwidth, temperature, and resistance must be greater than zero.' };
      const n = dBmOf(KB * v.T * v.B);
      return { out: [N('Noise density kT', dBmOf(KB * v.T), 'dBm/Hz'), N('Thermal noise power kTB', n, 'dBm', 1), Qn('Thermal noise power in watts', KB * v.T * v.B, 'P'),
        N('Receiver noise floor (kTB + NF)', n + v.NF, 'dBm', 1), N('Sensitivity (noise floor + required SNR)', n + v.NF + v.snr, 'dBm', 1),
        Qn('Open-circuit noise voltage of the resistance √(4kTRB)', Math.sqrt(4 * KB * v.T * v.R * v.B), 'V')] };
    },
    formula:
      '<div class="eq">N = kTB, k = 1.380649 × 10⁻²³ J/K. At 290 K, kT = −174 dBm/Hz</div>' +
      '<div class="eq">Sensitivity = −174 + 10·log₁₀B + NF + required SNR (dBm)</div>' +
      '<div class="eq">v<sub>n</sub> = √(4kTRB) (RMS, open circuit)</div>'
  });

  add({
    id: 'cm-shannon', cat: CM,
    title: 'Shannon channel capacity',
    desc: 'Capacity of a band-limited channel with white Gaussian noise, and the SNR needed for a target bit rate.',
    keys: 'shannon hartley capacity bits per second spectral efficiency SNR bandwidth',
    inputs: [
      { k: 'B', label: 'Bandwidth', q: 'f', d: 1e6 },
      { k: 'snr', label: 'Signal-to-noise ratio', d: 20, unit: 'dB' },
      { k: 'R', label: 'Target bit rate', q: 'bps', d: 2e6 }
    ],
    compute: function (v) {
      if (!(v.B > 0 && v.R > 0)) return { warn: 'Bandwidth and bit rate must be greater than zero.' };
      const s = lin(v.snr), cap = v.B * Math.log2(1 + s), need = Math.pow(2, v.R / v.B) - 1;
      return { out: [Qn('Channel capacity C', cap, 'bps', 1), N('Spectral efficiency C/B', cap / v.B, 'bit/s/Hz'), N('SNR as a ratio', s),
        N('SNR needed for the target bit rate', dB(need), 'dB', 1), N('E<sub>b</sub>/N₀ needed at that rate', dB(need * v.B / v.R), 'dB'),
        N('Shannon limit on E<sub>b</sub>/N₀', dB(Math.LN2), 'dB')] };
    },
    formula:
      '<div class="eq">C = B·log₂(1 + S/N)</div>' +
      '<div class="eq">Required S/N = 2<sup>R/B</sup> − 1, E<sub>b</sub>/N₀ = (S/N)·(B/R)</div>' +
      '<p>S/N is a power ratio, not dB, in the equation. This is an upper bound for error-free transmission; real modems fall short of it. As bandwidth grows without limit, E<sub>b</sub>/N₀ cannot go below ln 2 = −1.59 dB.</p>'
  });

  add({
    id: 'cm-nyquist', cat: CM,
    title: 'Nyquist rate and multilevel signalling',
    desc: 'Maximum symbol rate and bit rate of a noiseless band-limited channel, and the minimum sampling rate for a signal.',
    keys: 'nyquist sampling theorem baud M-ary levels bit rate 2B log2 M',
    inputs: [
      { k: 'B', label: 'Channel bandwidth (baseband)', q: 'f', d: 3100 },
      { k: 'M', label: 'Signal levels M', d: 4, unit: '' },
      { k: 'fm', label: 'Highest signal frequency to sample', q: 'f', d: 4000 }
    ],
    compute: function (v) {
      if (!(v.B > 0 && v.M >= 2 && v.fm > 0)) return { warn: 'Bandwidth and frequency must be positive, and M at least 2.' };
      return { out: [Qn('Maximum symbol rate 2B', 2 * v.B, 'f', 1), N('Bits per symbol log₂M', Math.log2(v.M)), Qn('Maximum bit rate 2B·log₂M', 2 * v.B * Math.log2(v.M), 'bps', 1),
        Qn('Minimum sampling rate 2f<sub>max</sub>', 2 * v.fm, 'f', 1), Qn('Largest sample interval', 1 / (2 * v.fm), 't')] };
    },
    formula:
      '<div class="eq">Symbol rate ≤ 2B, bit rate = 2B·log₂M (noiseless channel)</div>' +
      '<div class="eq">Sampling rate f<sub>s</sub> ≥ 2f<sub>max</sub></div>' +
      '<p>B is the baseband bandwidth. A bandpass channel of width W carries W symbols per second at most. Noise limits how large M can be; see the Shannon capacity tool.</p>'
  });

  add({
    id: 'cm-ebn0', cat: CM,
    title: 'Eb/N0, SNR, and C/N0',
    desc: 'Convert between energy per bit over noise density, signal-to-noise ratio, and carrier-to-noise density.',
    keys: 'Eb/No energy per bit SNR carrier to noise density conversion bit rate bandwidth',
    inputs: [
      { k: 'dir', label: 'Convert from', options: [['eb', 'E<sub>b</sub>/N₀'], ['snr', 'SNR']] },
      { k: 'eb', label: 'E<sub>b</sub>/N₀', d: 10, unit: 'dB', show: function (v) { return v.dir === 'eb'; } },
      { k: 'snr', label: 'SNR', d: 7, unit: 'dB', show: function (v) { return v.dir === 'snr'; } },
      { k: 'R', label: 'Bit rate', q: 'bps', d: 1e6 },
      { k: 'B', label: 'Noise bandwidth', q: 'f', d: 2e6 }
    ],
    compute: function (v) {
      if (!(v.R > 0 && v.B > 0)) return { warn: 'Bit rate and bandwidth must be greater than zero.' };
      const eb = v.dir === 'eb' ? v.eb : v.snr + dB(v.B / v.R);
      return { out: [N('E<sub>b</sub>/N₀', eb, 'dB', 1), N('SNR in the noise bandwidth', eb + dB(v.R / v.B), 'dB', 1), N('C/N₀', eb + dB(v.R), 'dB·Hz', 1),
        N('Spectral efficiency R/B', v.R / v.B, 'bit/s/Hz')] };
    },
    formula:
      '<div class="eq">S/N = (E<sub>b</sub>/N₀)·(R<sub>b</sub>/B), C/N₀ = (E<sub>b</sub>/N₀)·R<sub>b</sub></div>' +
      '<div class="eq">In dB: SNR = E<sub>b</sub>/N₀ + 10·log₁₀(R<sub>b</sub>/B)</div>'
  });

  // Complementary error function, Numerical Recipes "erfcc" Chebyshev fit, fractional error below 1.2e-7.
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 +
      t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  const Qf = function (x) { return 0.5 * erfc(x / Math.SQRT2); };
  function ber(mod, ebn0, M) {
    const k = Math.log2(M);
    if (mod === 'bpsk' || mod === 'qpsk') return Qf(Math.sqrt(2 * ebn0));
    if (mod === 'mpsk') return Math.min(0.5, 2 * Qf(Math.sqrt(2 * k * ebn0) * Math.sin(Math.PI / M)) / k);
    if (mod === 'mqam') return Math.min(0.5, 4 / k * (1 - 1 / Math.sqrt(M)) * Qf(Math.sqrt(3 * k / (M - 1) * ebn0)));
    if (mod === 'dpsk') return 0.5 * Math.exp(-ebn0);
    if (mod === 'cfsk') return Qf(Math.sqrt(ebn0));
    return 0.5 * Math.exp(-ebn0 / 2);
  }

  add({
    id: 'cm-ber', cat: CM,
    title: 'Bit error rate in white Gaussian noise',
    desc: 'Theoretical bit error rate of common digital modulations against Eb/N0, with the BER curve.',
    keys: 'BER bit error probability BPSK QPSK QAM PSK FSK DPSK Eb/No Q function erfc AWGN waterfall',
    inputs: [
      { k: 'mod', label: 'Modulation', options: [['bpsk', 'BPSK'], ['qpsk', 'QPSK (Gray coded)'], ['mpsk', 'M-PSK (Gray coded, approximate)'], ['mqam', 'Square M-QAM (Gray coded, approximate)'],
        ['dpsk', 'DPSK (binary, differential)'], ['cfsk', 'BFSK, coherent'], ['nfsk', 'BFSK, noncoherent']] },
      { k: 'eb', label: 'E<sub>b</sub>/N₀', d: 10, unit: 'dB' },
      { k: 'M', label: 'Constellation size M', d: 16, unit: '', show: function (v) { return v.mod === 'mpsk' || v.mod === 'mqam'; } },
      { k: 'tb', label: 'Target BER (to find the E<sub>b</sub>/N₀ needed)', d: 1e-6, unit: '' }
    ],
    compute: function (v) {
      let M = 2;
      if (v.mod === 'qpsk') M = 4;
      if (v.mod === 'mpsk' || v.mod === 'mqam') {
        M = Math.round(v.M);
        const k = Math.log2(M);
        if (!(M >= 4) || Math.abs(k - Math.round(k)) > 1e-9) return { warn: 'M must be a power of two, 4 or larger.' };
        if (v.mod === 'mqam' && Math.round(k) % 2) return { warn: 'This formula is for square QAM, so M must be 4, 16, 64, 256, and so on.' };
      }
      if (!(v.tb > 0 && v.tb < 0.5)) return { warn: 'The target BER must be between 0 and 0.5.' };
      const k = Math.log2(M), p = ber(v.mod, lin(v.eb), M);
      const need = EE.bisect(function (x) { return Math.log(ber(v.mod, lin(x), M)) - Math.log(v.tb); }, -10, 60);
      const xs = EE.linspace(0, Math.max(16, Math.ceil(isFinite(need) ? need + 2 : 16)), 81);
      return { out: [N('Bit error rate', p, '', 1), N('Bits per symbol', k), N('E<sub>s</sub>/N₀', v.eb + dB(k), 'dB'),
        N('Errors expected per million bits', p * 1e6), isFinite(need) ? N('E<sub>b</sub>/N₀ needed for the target BER', need, 'dB', 1) : T('E<sub>b</sub>/N₀ needed for the target BER', 'Outside −10 to 60 dB')],
      diagram: { xs: xs, line: 1, xlabel: 'Eb/N0 in dB', series: [{ name: 'log₁₀(BER)', unit: '', ys: xs.map(function (x) { return Math.max(-15, Math.log10(ber(v.mod, lin(x), M))); }) }] } };
    },
    formula:
      '<div class="eq">BPSK, QPSK: P<sub>b</sub> = Q(√(2E<sub>b</sub>/N₀))</div>' +
      '<div class="eq">M-PSK: P<sub>b</sub> ≈ (2/k)·Q(√(2kE<sub>b</sub>/N₀)·sin(π/M))</div>' +
      '<div class="eq">Square M-QAM: P<sub>b</sub> ≈ (4/k)(1 − 1/√M)·Q(√(3k/(M − 1)·E<sub>b</sub>/N₀))</div>' +
      '<div class="eq">DPSK: P<sub>b</sub> = ½e<sup>−E<sub>b</sub>/N₀</sup>. Coherent BFSK: Q(√(E<sub>b</sub>/N₀)). Noncoherent BFSK: ½e<sup>−E<sub>b</sub>/2N₀</sup></div>' +
      '<p>k = log₂M, Q(x) = ½·erfc(x/√2). The M-PSK and M-QAM forms are the standard nearest-neighbor approximations with Gray coding; they are accurate at low error rates and too high when the BER is above about 0.01. Additive white Gaussian noise only, ideal synchronization, no coding or fading. erfc is computed with a Chebyshev fit good to about one part in 10⁷. The plot is cut off at 10⁻¹⁵.</p>'
  });
  EE.erfc = EE.erfc || erfc;

  add({
    id: 'cm-am', cat: CM,
    title: 'Amplitude modulation',
    desc: 'Modulation index, sideband and total power, efficiency, and bandwidth of a full-carrier AM signal with a single tone.',
    keys: 'AM modulation index depth sideband power DSB efficiency envelope',
    inputs: [
      { k: 'src', label: 'Modulation index from', options: [['m', 'Entered directly'], ['env', 'Envelope maximum and minimum']] },
      { k: 'm', label: 'Modulation index m', d: 0.5, unit: '', show: function (v) { return v.src === 'm'; } },
      { k: 'vmax', label: 'Envelope maximum', q: 'V', d: 15, show: function (v) { return v.src === 'env'; } },
      { k: 'vmin', label: 'Envelope minimum', q: 'V', d: 5, show: function (v) { return v.src === 'env'; } },
      { k: 'Pc', label: 'Carrier power', q: 'P', d: 100 },
      { k: 'fm', label: 'Modulating frequency', q: 'f', d: 5000 }
    ],
    compute: function (v) {
      let m = v.m;
      if (v.src === 'env') { if (!(v.vmax > 0 && v.vmin >= 0 && v.vmax >= v.vmin)) return { warn: 'Need a positive maximum that is at least the minimum.' }; m = (v.vmax - v.vmin) / (v.vmax + v.vmin); }
      if (!(m >= 0) || !(v.Pc > 0 && v.fm > 0)) return { warn: 'The modulation index cannot be negative, and power and frequency must be positive.' };
      const res = { out: [N('Modulation index m', m, '', 1), N('Percent modulation', 100 * m, '%'), Qn('Power in each sideband', v.Pc * m * m / 4, 'P'),
        Qn('Total sideband power', v.Pc * m * m / 2, 'P'), Qn('Total transmitted power', v.Pc * (1 + m * m / 2), 'P', 1),
        N('Efficiency (sideband share of total power)', 100 * m * m / (2 + m * m), '%', 1), Qn('Bandwidth 2f<sub>m</sub>', 2 * v.fm, 'f', 1)] };
      if (v.src === 'env') res.out.push(Qn('Unmodulated carrier amplitude', (v.vmax + v.vmin) / 2, 'V'));
      if (m > 1) res.warn = 'm is above 1, so the signal is overmodulated and an envelope detector will distort it.';
      return res;
    },
    formula:
      '<div class="eq">m = (V<sub>max</sub> − V<sub>min</sub>) / (V<sub>max</sub> + V<sub>min</sub>)</div>' +
      '<div class="eq">P<sub>total</sub> = P<sub>c</sub>(1 + m²/2), each sideband = P<sub>c</sub>m²/4, efficiency = m² / (2 + m²)</div>' +
      '<p>Double-sideband full-carrier AM with a single sine tone. At 100% modulation only one third of the power is in the sidebands.</p>'
  });

  // Bessel function of the first kind, integer order, by its power series (fine for x up to about 25).
  function besselJ(n, x) {
    let term = 1;
    for (let i = 1; i <= n; i++) term *= (x / 2) / i;
    let sum = term;
    for (let k = 1; k < 200; k++) {
      term *= -(x / 2) * (x / 2) / (k * (k + n));
      sum += term;
      if (Math.abs(term) < 1e-17 * Math.abs(sum) && k > x) break;
    }
    return sum;
  }

  add({
    id: 'cm-fm', cat: CM,
    title: 'Frequency modulation',
    desc: "Modulation index, Carson's rule bandwidth, and the Bessel sideband amplitudes for a single modulating tone.",
    keys: 'FM deviation modulation index beta carson rule bandwidth bessel sidebands',
    inputs: [
      { k: 'df', label: 'Peak frequency deviation Δf', q: 'f', d: 75000 },
      { k: 'fm', label: 'Modulating frequency f<sub>m</sub>', q: 'f', d: 15000 }
    ],
    compute: function (v) {
      if (!(v.df > 0 && v.fm > 0)) return { warn: 'Deviation and modulating frequency must be greater than zero.' };
      const b = v.df / v.fm;
      const res = { out: [N('Modulation index β = Δf/f<sub>m</sub>', b, '', 1), Qn("Carson's rule bandwidth 2(Δf + f<sub>m</sub>)", 2 * (v.df + v.fm), 'f', 1),
        T('Type', b < 0.3 ? 'Narrowband FM' : 'Wideband FM')] };
      if (b <= 25) {
        const rows = [];
        let last = 0, pw = 0;
        for (let n = 0; n <= Math.ceil(b) + 12; n++) {
          const j = besselJ(n, b);
          pw += (n === 0 ? 1 : 2) * j * j;
          if (Math.abs(j) >= 0.01) last = n;
          rows.push([n, j]);
        }
        res.out.push(N('Carrier amplitude J₀(β), relative to unmodulated', besselJ(0, b)), N('Share of power left in the carrier', 100 * Math.pow(besselJ(0, b), 2), '%'),
          N('Sideband pairs with amplitude of at least 1%', last), Qn('Bandwidth holding those sidebands', 2 * last * v.fm, 'f'), N('Power check, sum of all components', 100 * pw, '%'));
        res.html = EE.tbl(['Sideband n (at f<sub>c</sub> ± n·f<sub>m</sub>)', 'Amplitude J<sub>n</sub>(β)', 'Level (dBc)'],
          rows.slice(0, last + 1).map(function (r) { return [r[0] === 0 ? '0 (carrier)' : r[0], r[1].toFixed(4), Math.abs(r[1]) > 1e-12 ? dB20(Math.abs(r[1])).toFixed(1) : '−∞']; }), 1);
      } else res.note = 'The sideband table is shown for β up to 25.';
      return res;
    },
    formula:
      '<div class="eq">β = Δf / f<sub>m</sub>, Carson bandwidth B ≈ 2(Δf + f<sub>m</sub>) = 2f<sub>m</sub>(β + 1)</div>' +
      '<div class="eq">s(t) = A·Σ J<sub>n</sub>(β)·cos[2π(f<sub>c</sub> + n·f<sub>m</sub>)t], summed over all integers n</div>' +
      "<p>Single sine tone. Carson's rule holds about 98% of the power. The Bessel functions are computed from their power series. Total power does not change with modulation, so the squared amplitudes sum to 1.</p>"
  });

  add({
    id: 'cm-pcm', cat: CM,
    title: 'PCM bit rate and quantization noise',
    desc: 'Sampling rate, bit rate, quantization levels, and signal-to-quantization-noise ratio of a pulse-code-modulated signal.',
    keys: 'pulse code modulation quantization SQNR bits per sample 6.02n+1.76 sampling ADC',
    inputs: [
      { k: 'fm', label: 'Highest signal frequency', q: 'f', d: 4000 },
      { k: 'os', label: 'Sampling rate as a multiple of the Nyquist rate', d: 1, unit: '×' },
      { k: 'n', label: 'Bits per sample', d: 8, unit: '' },
      { k: 'ch', label: 'Channels multiplexed', d: 1, unit: '' },
      { k: 'vfs', label: 'Full-scale range (peak to peak)', q: 'V', d: 2 }
    ],
    compute: function (v) {
      if (!(v.fm > 0 && v.os >= 1 && v.n >= 1 && v.ch >= 1 && v.vfs > 0)) return { warn: 'Check the inputs: the sampling multiple must be 1 or more, with at least 1 bit and 1 channel.' };
      const fs = 2 * v.fm * v.os, rb = fs * v.n * v.ch, L = Math.pow(2, v.n), step = v.vfs / L;
      return { out: [Qn('Sampling rate', fs, 'f', 1), N('Quantization levels 2ⁿ', L), Qn('Bit rate', rb, 'bps', 1), Qn('Minimum baseband bandwidth (half the bit rate)', rb / 2, 'f'),
        Qn('Step size', step, 'V'), Qn('RMS quantization noise Δ/√12', step / Math.sqrt(12), 'V'), N('SQNR for a full-scale sine wave', 6.0206 * v.n + 1.7609, 'dB', 1)] };
    },
    formula:
      '<div class="eq">f<sub>s</sub> ≥ 2f<sub>max</sub>, bit rate = f<sub>s</sub> × bits × channels, L = 2ⁿ</div>' +
      '<div class="eq">Δ = V<sub>FS</sub>/2ⁿ, noise = Δ/√12, SQNR = 6.02n + 1.76 dB (full-scale sine)</div>' +
      '<p>Uniform quantization with the error spread evenly over one step. Telephone PCM: 4 kHz, 8 kHz sampling, 8 bits, 64 kbit/s.</p>'
  });

  add({
    id: 'cm-dipole', cat: CM,
    title: 'Dipole and monopole length',
    desc: 'Lengths of a half-wave dipole and a quarter-wave monopole at a given frequency, with the end-effect shortening factor.',
    keys: 'antenna length half wave dipole quarter wave ground plane whip 468/f',
    inputs: [
      { k: 'f', label: 'Frequency', q: 'f', d: 1e8 },
      { k: 'k', label: 'Shortening factor (end effect)', d: 0.95, unit: '' }
    ],
    compute: function (v) {
      if (!(v.f > 0 && v.k > 0 && v.k <= 1)) return { warn: 'Frequency must be positive and the shortening factor between 0 and 1.' };
      const lam = C0 / v.f;
      return { out: [Qn('Free-space wavelength', lam, 'len'), Qn('Half-wave dipole, total length', v.k * lam / 2, 'len', 1), Qn('Each dipole leg', v.k * lam / 4, 'len'),
        Qn('Quarter-wave monopole', v.k * lam / 4, 'len', 1), Qn('Full-wave loop circumference (about 1.02λ)', 1.02 * lam, 'len'),
        T('Typical gain', 'Half-wave dipole 2.15 dBi; quarter-wave monopole on a large ground plane 5.15 dBi'),
        T('Typical feed impedance', 'Dipole about 73 Ω; monopole about 36 Ω')] };
    },
    formula:
      '<div class="eq">λ = c/f, dipole length ≈ k·λ/2, monopole ≈ k·λ/4</div>' +
      '<p>k is about 0.95 for thin wire, which gives the rule of thumb 468/f(MHz) feet or 142.5/f(MHz) metres for a half-wave dipole. Thicker elements need a smaller k. Trim to resonance on the bench.</p>'
  });

  add({
    id: 'cm-aperture', cat: CM,
    title: 'Antenna gain, aperture, and beamwidth',
    desc: 'Effective aperture from gain, and a directivity estimate from the two half-power beamwidths.',
    keys: 'effective area aperture gain directivity beamwidth antenna dBi dBd',
    inputs: [
      { k: 'G', label: 'Gain', d: 10, unit: 'dBi' },
      { k: 'f', label: 'Frequency', q: 'f', d: 1e9 },
      { k: 'b1', label: 'Half-power beamwidth, first plane', d: 30, unit: '°' },
      { k: 'b2', label: 'Half-power beamwidth, second plane', d: 30, unit: '°' }
    ],
    compute: function (v) {
      if (!(v.f > 0 && v.b1 > 0 && v.b2 > 0)) return { warn: 'Frequency and beamwidths must be greater than zero.' };
      const lam = C0 / v.f, g = lin(v.G);
      return { out: [N('Gain as a ratio', g), N('Gain relative to a dipole', v.G - 2.15, 'dBd'), N('Effective aperture A<sub>e</sub> = Gλ²/4π', g * lam * lam / (4 * Math.PI), 'm²', 1),
        N('Directivity estimate from beamwidths, 41,253/(θ₁θ₂)', dB(41253 / (v.b1 * v.b2)), 'dBi', 1),
        N('Practical gain estimate, 26,000/(θ₁θ₂)', dB(26000 / (v.b1 * v.b2)), 'dBi')] };
    },
    formula:
      '<div class="eq">A<sub>e</sub> = G·λ² / (4π), G = 4πA<sub>e</sub>/λ²</div>' +
      '<div class="eq">D ≈ 41,253 / (θ₁·θ₂) with beamwidths in degrees</div>' +
      '<p>41,253 is the number of square degrees in a sphere, so that estimate assumes all the power is in one beam with no sidelobes. Antenna texts use a smaller constant, commonly 26,000 to 32,400, for real antennas with sidelobes and loss. dBd = dBi − 2.15.</p>'
  });

  add({
    id: 'cm-dish', cat: CM,
    title: 'Parabolic dish gain and beamwidth',
    desc: 'Gain and half-power beamwidth of a parabolic reflector from its diameter, frequency, and aperture efficiency.',
    keys: 'parabolic reflector dish antenna gain beamwidth satellite aperture efficiency',
    inputs: [
      { k: 'D', label: 'Dish diameter', q: 'len', d: 1 },
      { k: 'f', label: 'Frequency', q: 'f', d: 1e10 },
      { k: 'eta', label: 'Aperture efficiency', d: 60, unit: '%' }
    ],
    compute: function (v) {
      if (!(v.D > 0 && v.f > 0 && v.eta > 0 && v.eta <= 100)) return { warn: 'Diameter and frequency must be positive and efficiency between 0 and 100%.' };
      const lam = C0 / v.f, g = v.eta / 100 * Math.pow(Math.PI * v.D / lam, 2);
      return { out: [N('Gain', dB(g), 'dBi', 1), N('Gain as a ratio', g), N('Half-power beamwidth (about 70λ/D)', 70 * lam / v.D, '°', 1),
        N('Effective aperture', v.eta / 100 * Math.PI * v.D * v.D / 4, 'm²'), Qn('Far-field distance 2D²/λ', 2 * v.D * v.D / lam, 'len')] };
    },
    formula:
      '<div class="eq">G = η·(πD/λ)², HPBW ≈ 70·λ/D degrees</div>' +
      '<p>Efficiency is typically 50 to 70%. The factor 70 suits a typical feed taper; it ranges from about 58 (uniform illumination) to 75.</p>'
  });

  add({
    id: 'cm-patch', cat: CM,
    title: 'Rectangular patch antenna dimensions',
    desc: 'Width and length of a rectangular microstrip patch for a target resonant frequency.',
    keys: 'microstrip patch antenna design width length fringing transmission line model',
    inputs: [
      { k: 'f', label: 'Resonant frequency', q: 'f', d: 1e10 },
      { k: 'er', label: 'Substrate ε<sub>r</sub>', d: 2.2, unit: '' },
      { k: 'h', label: 'Substrate height h', q: 'len', d: 0.001588 }
    ],
    compute: function (v) {
      if (!(v.f > 0 && v.er >= 1 && v.h > 0)) return { warn: 'Frequency and height must be positive and ε<sub>r</sub> at least 1.' };
      const W = C0 / (2 * v.f) * Math.sqrt(2 / (v.er + 1));
      const ee = (v.er + 1) / 2 + (v.er - 1) / 2 / Math.sqrt(1 + 12 * v.h / W);
      const dL = 0.412 * v.h * (ee + 0.3) * (W / v.h + 0.264) / ((ee - 0.258) * (W / v.h + 0.8));
      const L = C0 / (2 * v.f * Math.sqrt(ee)) - 2 * dL;
      const res = { out: [Qn('Patch width W', W, 'len', 1), N('Effective permittivity', ee), Qn('Length extension ΔL at each end', dL, 'len'),
        Qn('Patch length L', L, 'len', 1), Qn('Effective length L + 2ΔL', L + 2 * dL, 'len'), Qn('Free-space wavelength', C0 / v.f, 'len')] };
      if (v.h * Math.sqrt(v.er) > 0.1 * C0 / v.f) res.warn = 'The substrate is thicker than about a tenth of a wavelength in the dielectric, where this model loses accuracy.';
      return res;
    },
    formula:
      '<div class="eq">W = (c / 2f)·√(2 / (ε<sub>r</sub> + 1))</div>' +
      '<div class="eq">ε<sub>eff</sub> = (ε<sub>r</sub> + 1)/2 + (ε<sub>r</sub> − 1)/2 · (1 + 12h/W)<sup>−1/2</sup></div>' +
      '<div class="eq">ΔL = 0.412h·(ε<sub>eff</sub> + 0.3)(W/h + 0.264) / [(ε<sub>eff</sub> − 0.258)(W/h + 0.8)]</div>' +
      '<div class="eq">L = c / (2f√ε<sub>eff</sub>) − 2ΔL</div>' +
      '<p>Transmission-line model with the Hammerstad length extension, as presented in Balanis, Antenna Theory. Dominant TM₀₁₀ mode, thin substrate. A first-cut design: expect to tune the length by a percent or two.</p>'
  });

  add({
    id: 'cm-farfield', cat: CM,
    title: 'Antenna far-field distance',
    desc: 'Where the far field (Fraunhofer region) of an antenna begins, and the edge of the reactive near field.',
    keys: 'fraunhofer distance far field near field 2D^2/lambda antenna measurement range',
    inputs: [
      { k: 'D', label: 'Largest antenna dimension D', q: 'len', d: 1 },
      { k: 'f', label: 'Frequency', q: 'f', d: 3e9 }
    ],
    compute: function (v) {
      if (!(v.D > 0 && v.f > 0)) return { warn: 'Dimension and frequency must be greater than zero.' };
      const lam = C0 / v.f;
      return { out: [Qn('Wavelength', lam, 'len'), Qn('Far field begins at 2D²/λ', 2 * v.D * v.D / lam, 'len', 1), Qn('Reactive near field ends at 0.62√(D³/λ)', 0.62 * Math.sqrt(Math.pow(v.D, 3) / lam), 'len'),
        Qn('Small antenna rule λ/2π', lam / (2 * Math.PI), 'len')],
      note: 'The 2D²/λ rule applies when D is larger than the wavelength. For electrically small antennas use a few wavelengths, and at least λ/2π.' };
    },
    formula: '<div class="eq">R<sub>far</sub> = 2D²/λ, R<sub>reactive</sub> = 0.62·√(D³/λ)</div><p>At 2D²/λ the phase error across the aperture is 22.5°.</p>'
  });

  add({
    id: 'cm-eirp', cat: CM,
    title: 'EIRP, power density, and field strength',
    desc: 'Effective isotropic radiated power and the power density and electric field at a distance.',
    keys: 'EIRP ERP power density field strength V/m exposure antenna',
    inputs: [
      { k: 'Pt', label: 'Transmitter power', q: 'P', d: 10 },
      { k: 'L', label: 'Feed line loss', d: 0, unit: 'dB' },
      { k: 'G', label: 'Antenna gain', d: 10, unit: 'dBi' },
      { k: 'd', label: 'Distance', q: 'len', d: 10 }
    ],
    compute: function (v) {
      if (!(v.Pt > 0 && v.d > 0)) return { warn: 'Power and distance must be greater than zero.' };
      const e = dBmOf(v.Pt) - v.L + v.G, ew = wOf(e), S = ew / (4 * Math.PI * v.d * v.d), E = Math.sqrt(S * ETA0);
      return { out: [N('EIRP', e, 'dBm', 1), Qn('EIRP in watts', ew, 'P', 1), N('ERP (relative to a dipole)', e - 2.15, 'dBm'),
        N('Power density', S, 'W/m²', 1), N('Power density', S / 10, 'mW/cm²'), N('Electric field (RMS)', E, 'V/m', 1), N('Electric field', dB20(E / 1e-6), 'dBµV/m'), N('Magnetic field (RMS)', E / ETA0, 'A/m')] };
    },
    formula:
      '<div class="eq">EIRP = P<sub>t</sub>·G / L, S = EIRP / (4πd²)</div>' +
      '<div class="eq">E = √(S·η₀) = √(30·EIRP) / d, H = E/η₀, η₀ = 377 Ω</div>' +
      '<p>Far field, free space, main beam. 1 W/m² = 0.1 mW/cm².</p>'
  });

  add({
    id: 'cm-fresnel', cat: CM,
    title: 'Fresnel zone clearance',
    desc: 'Radius of a Fresnel zone at any point along a radio path, and the 60% clearance usually required.',
    keys: 'fresnel zone radius clearance line of sight obstruction microwave link',
    inputs: [
      { k: 'f', label: 'Frequency', q: 'f', d: 2.4e9 },
      { k: 'd1', label: 'Distance from one end to the point', q: 'len', d: 500 },
      { k: 'd2', label: 'Distance from the point to the other end', q: 'len', d: 500 },
      { k: 'n', label: 'Zone number', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!(v.f > 0 && v.d1 > 0 && v.d2 > 0 && v.n >= 1)) return { warn: 'Frequency and distances must be positive and the zone number at least 1.' };
      const lam = C0 / v.f, r = Math.sqrt(v.n * lam * v.d1 * v.d2 / (v.d1 + v.d2)), D = v.d1 + v.d2;
      return { out: [Qn('Zone radius at this point', r, 'len', 1), Qn('60% of the radius (usual minimum clearance)', 0.6 * r, 'len', 1),
        Qn('Largest radius of this zone (at mid-path)', Math.sqrt(v.n * lam * D) / 2, 'len'), Qn('Path length', D, 'len')] };
    },
    formula:
      '<div class="eq">r<sub>n</sub> = √[ n·λ·d₁·d₂ / (d₁ + d₂) ]</div>' +
      '<div class="eq">First zone at mid-path: r = 8.66·√(D in km / f in GHz) metres</div>' +
      '<p>Keeping at least 60% of the first zone clear of obstacles gives close to free-space loss. On long paths add the earth bulge.</p>'
  });

  add({
    id: 'cm-horizon', cat: CM,
    title: 'Radio horizon and line-of-sight range',
    desc: 'Distance to the radio horizon from each antenna height and the maximum line-of-sight path between two antennas.',
    keys: 'line of sight distance horizon antenna height earth curvature 4/3 earth k factor',
    inputs: [
      { k: 'h1', label: 'Height of antenna 1', q: 'len', d: 100 },
      { k: 'h2', label: 'Height of antenna 2', q: 'len', d: 10 },
      { k: 'k', label: 'Effective earth radius factor k', d: 1.3333, unit: '' }
    ],
    compute: function (v) {
      if (v.h1 < 0 || v.h2 < 0 || !(v.k > 0)) return { warn: 'Heights cannot be negative and k must be positive.' };
      const Re = 6371000, d = function (h, k) { return Math.sqrt(2 * k * Re * h); };
      return { out: [Qn('Radio horizon of antenna 1', d(v.h1, v.k), 'len'), Qn('Radio horizon of antenna 2', d(v.h2, v.k), 'len'),
        Qn('Maximum line-of-sight path', d(v.h1, v.k) + d(v.h2, v.k), 'len', 1), Qn('Geometric (optical) path with k = 1', d(v.h1, 1) + d(v.h2, 1), 'len')] };
    },
    formula:
      '<div class="eq">d = √(2·k·R<sub>e</sub>·h), R<sub>e</sub> = 6371 km</div>' +
      '<div class="eq">With k = 4/3: d(km) ≈ 4.12·√(h in m), or d(miles) ≈ 1.41·√(h in ft)</div>' +
      '<p>Smooth earth. k = 4/3 models normal atmospheric refraction, which bends radio waves slightly around the curve. Heights are above the surrounding terrain.</p>'
  });

  add({
    id: 'cm-radar', cat: CM,
    title: 'Radar range equation',
    desc: 'Maximum detection range and received echo power of a monostatic radar, plus unambiguous range, Doppler limit, and range resolution.',
    keys: 'radar range equation RCS cross section PRF unambiguous range resolution pulse width',
    inputs: [
      { k: 'Pt', label: 'Peak transmit power', q: 'P', d: 1e6 },
      { k: 'G', label: 'Antenna gain', d: 30, unit: 'dBi' },
      { k: 'f', label: 'Frequency', q: 'f', d: 3e9 },
      { k: 's', label: 'Target radar cross section σ', d: 1, unit: 'm²' },
      { k: 'Smin', label: 'Minimum detectable signal', d: -100, unit: 'dBm' },
      { k: 'R', label: 'Target range (for the echo power)', q: 'len', d: 50000 },
      { k: 'prf', label: 'Pulse repetition frequency', q: 'f', d: 1000 },
      { k: 'tau', label: 'Pulse width', q: 't', d: 1e-6 }
    ],
    compute: function (v) {
      if (!(v.Pt > 0 && v.f > 0 && v.s > 0 && v.R > 0 && v.prf > 0 && v.tau > 0)) return { warn: 'Power, frequency, cross section, range, PRF, and pulse width must be greater than zero.' };
      const lam = C0 / v.f, g = lin(v.G), k = v.Pt * g * g * lam * lam * v.s / Math.pow(4 * Math.PI, 3);
      return { out: [Qn('Maximum range', Math.pow(k / wOf(v.Smin), 0.25), 'len', 1), N('Echo power at the target range', dBmOf(k / Math.pow(v.R, 4)), 'dBm', 1),
        Qn('Maximum unambiguous range c/(2·PRF)', C0 / (2 * v.prf), 'len'), N('Maximum unambiguous radial speed ±λ·PRF/4', lam * v.prf / 4, 'm/s'),
        Qn('Range resolution cτ/2', C0 * v.tau / 2, 'len'), N('Duty cycle', 100 * v.tau * v.prf, '%'), Qn('Average power', v.Pt * v.tau * v.prf, 'P'), Qn('Round-trip time to the target', 2 * v.R / C0, 't')] };
    },
    formula:
      '<div class="eq">P<sub>r</sub> = P<sub>t</sub>G²λ²σ / [(4π)³R⁴], R<sub>max</sub> = { P<sub>t</sub>G²λ²σ / [(4π)³S<sub>min</sub>] }<sup>1/4</sup></div>' +
      '<div class="eq">R<sub>unamb</sub> = c / (2·PRF), v<sub>unamb</sub> = ±λ·PRF/4, ΔR = cτ/2</div>' +
      '<p>Same antenna for transmit and receive, free space, no system or atmospheric losses, single pulse. Doubling the range takes sixteen times the power.</p>'
  });

  add({
    id: 'cm-doppler', cat: CM,
    title: 'Doppler shift',
    desc: 'Frequency shift from relative motion for a one-way radio link or a two-way radar echo.',
    keys: 'doppler frequency shift radial velocity radar speed',
    inputs: [
      { k: 'mode', label: 'Path', options: [['1', 'One way (moving transmitter or receiver)'], ['2', 'Two way (radar echo)']] },
      { k: 'f', label: 'Carrier frequency', q: 'f', d: 1e10 },
      { k: 'vr', label: 'Closing speed along the line of sight', d: 30, unit: 'm/s' }
    ],
    compute: function (v) {
      if (!(v.f > 0)) return { warn: 'Frequency must be greater than zero.' };
      const fd = (v.mode === '2' ? 2 : 1) * v.vr * v.f / C0;
      return { out: [N('Doppler shift', fd, 'Hz', 1), Qn('Received frequency', v.f + fd, 'f'), N('Shift in parts per million', 1e6 * fd / v.f, 'ppm'), N('Speed in km/h', v.vr * 3.6, 'km/h'), N('Speed in mph', v.vr / 0.44704, 'mph')] };
    },
    formula:
      '<div class="eq">One way: f<sub>d</sub> = v·f/c. Radar: f<sub>d</sub> = 2·v·f/c = 2v/λ</div>' +
      '<p>v is the speed along the line of sight, positive when closing (the frequency rises). For motion at an angle θ to the line of sight use v·cos θ. Valid for speeds far below the speed of light.</p>'
  });

  function erlangB(A, n) { let b = 1; for (let i = 1; i <= n; i++) b = A * b / (i + A * b); return b; }
  add({
    id: 'cm-erlang', cat: CM,
    title: 'Erlang B blocking probability',
    desc: 'Probability that a call is blocked for a given offered traffic and number of channels, and the channels needed for a target grade of service.',
    keys: 'erlang B trunking grade of service blocking channels traffic telephony cellular',
    inputs: [
      { k: 'A', label: 'Offered traffic', d: 10, unit: 'erlangs' },
      { k: 'n', label: 'Number of channels', d: 15, unit: '' },
      { k: 'gos', label: 'Target blocking probability', d: 2, unit: '%' }
    ],
    compute: function (v) {
      const n = Math.round(v.n);
      if (!(v.A > 0 && n >= 1 && v.gos > 0 && v.gos < 100)) return { warn: 'Traffic must be positive, with at least one channel and a target between 0 and 100%.' };
      const b = erlangB(v.A, n);
      let need = 1;
      while (erlangB(v.A, need) > v.gos / 100 && need < 100000) need++;
      return { out: [N('Blocking probability', 100 * b, '%', 1), N('Carried traffic', v.A * (1 - b), 'erlangs'), N('Channel occupancy', 100 * v.A * (1 - b) / n, '%'),
        N('Channels needed for the target', need, '', 1), N('Blocking with that many channels', 100 * erlangB(v.A, need), '%')] };
    },
    formula:
      '<div class="eq">B(A, N) = (A<sup>N</sup>/N!) / Σ<sub>k=0..N</sub> (A<sup>k</sup>/k!)</div>' +
      '<div class="eq">Recursion: B(A, 0) = 1, B(A, n) = A·B(A, n−1) / [n + A·B(A, n−1)]</div>' +
      '<p>Offered traffic A = call arrival rate × mean call length. Random (Poisson) arrivals from many users, and blocked calls are dropped, not queued.</p>'
  });

  add({
    id: 'cm-fade', cat: CM,
    title: 'Rayleigh fade margin and availability',
    desc: 'Link availability for a given fade margin in Rayleigh fading, or the margin needed for a target availability.',
    keys: 'fade margin rayleigh fading outage probability availability reliability multipath',
    inputs: [
      { k: 'dir', label: 'Solve for', options: [['a', 'Availability from fade margin'], ['m', 'Fade margin from availability']] },
      { k: 'F', label: 'Fade margin below the mean power', d: 20, unit: 'dB', show: function (v) { return v.dir === 'a'; } },
      { k: 'av', label: 'Target availability', d: 99.9, unit: '%', show: function (v) { return v.dir === 'm'; } }
    ],
    compute: function (v) {
      let F, p;
      if (v.dir === 'a') { F = v.F; p = 1 - Math.exp(-Math.pow(10, -F / 10)); }
      else {
        if (!(v.av > 0 && v.av < 100)) return { warn: 'Availability must be between 0 and 100%.' };
        p = 1 - v.av / 100; F = -dB(-Math.log(1 - p));
      }
      return { out: [N('Fade margin', F, 'dB', 1), N('Outage probability', 100 * p, '%', 1), N('Availability', 100 * (1 - p), '%', 1),
        N('Outage time per day', p * 86400, 's'), N('Outage time per year', p * 8760, 'hours')] };
    },
    formula:
      '<div class="eq">P(outage) = 1 − exp(−10<sup>−F/10</sup>) ≈ 10<sup>−F/10</sup> for deep fades</div>' +
      '<p>F is how far the receiver threshold sits below the mean received power. Rayleigh fading (many scattered paths, no dominant one), so the received power is exponentially distributed. Each extra 10 dB of margin cuts the outage by ten. This is not a rain-fade or terrestrial microwave (multipath occurrence) model.</p>'
  });

  add({
    id: 'cm-fiber-na', cat: CM,
    title: 'Optical fiber: numerical aperture and modes',
    desc: 'Numerical aperture, acceptance angle, V number, and single-mode cutoff of a step-index fiber.',
    keys: 'optical fiber numerical aperture acceptance angle V number single mode cutoff wavelength step index',
    inputs: [
      { k: 'n1', label: 'Core index n₁', d: 1.48, unit: '' },
      { k: 'n2', label: 'Cladding index n₂', d: 1.46, unit: '' },
      { k: 'a', label: 'Core radius', q: 'len', d: 2.5e-5 },
      { k: 'lam', label: 'Wavelength', q: 'len', d: 1.3e-6 }
    ],
    compute: function (v) {
      if (!(v.n2 >= 1 && v.n1 > v.n2 && v.a > 0 && v.lam > 0)) return { warn: 'Need n₁ greater than n₂, both at least 1, and a positive radius and wavelength.' };
      const NA = Math.sqrt(v.n1 * v.n1 - v.n2 * v.n2), V = 2 * Math.PI * v.a * NA / v.lam;
      return { out: [N('Numerical aperture NA', NA, '', 1), NA <= 1 ? N('Acceptance half-angle in air', Math.asin(NA) * 180 / Math.PI, '°', 1) : T('Acceptance half-angle in air', '90° (NA above 1)'),
        N('Critical angle at the core-cladding boundary', Math.asin(v.n2 / v.n1) * 180 / Math.PI, '°'), N('Relative index difference Δ', 100 * (v.n1 * v.n1 - v.n2 * v.n2) / (2 * v.n1 * v.n1), '%'),
        N('V number', V, '', 1), T('Operation', V < 2.405 ? 'Single mode' : 'Multimode'), V >= 2.405 ? N('Approximate number of modes V²/2', V * V / 2) : T('Approximate number of modes', '1 (two polarizations)'),
        Qn('Single-mode cutoff wavelength', 2 * Math.PI * v.a * NA / 2.405, 'len'), Qn('Largest core radius for single mode', 2.405 * v.lam / (2 * Math.PI * NA), 'len')] };
    },
    formula:
      '<div class="eq">NA = √(n₁² − n₂²) = sin θ<sub>a</sub>, θ<sub>c</sub> = sin⁻¹(n₂/n₁)</div>' +
      '<div class="eq">V = 2π·a·NA / λ. Single mode when V &lt; 2.405. Modes ≈ V²/2 for large V</div>' +
      '<p>Step-index fiber. A graded-index (parabolic) fiber carries about V²/4 modes.</p>'
  });

  add({
    id: 'cm-fiber-budget', cat: CM,
    title: 'Optical fiber link power budget',
    desc: 'Loss, received power, and margin of a fiber link, and the longest span the budget allows.',
    keys: 'fiber optic power budget loss dB/km splice connector margin receiver sensitivity',
    inputs: [
      { k: 'Pt', label: 'Transmitter output', d: 0, unit: 'dBm' },
      { k: 'Pr', label: 'Receiver sensitivity', d: -28, unit: 'dBm' },
      { k: 'a', label: 'Fiber attenuation', d: 0.35, unit: 'dB/km' },
      { k: 'len', label: 'Link length', q: 'len', d: 40000, du: 'km' },
      { k: 'nc', label: 'Number of connectors', d: 2, unit: '' },
      { k: 'lc', label: 'Loss per connector', d: 0.5, unit: 'dB' },
      { k: 'ns', label: 'Number of splices', d: 8, unit: '' },
      { k: 'ls', label: 'Loss per splice', d: 0.1, unit: 'dB' },
      { k: 'm', label: 'Safety margin to hold back', d: 3, unit: 'dB' }
    ],
    compute: function (v) {
      if (!(v.a > 0) || v.len < 0 || v.nc < 0 || v.ns < 0 || v.lc < 0 || v.ls < 0) return { warn: 'Attenuation must be positive and the other values cannot be negative.' };
      const km = v.len / 1000, fixed = v.nc * v.lc + v.ns * v.ls, loss = v.a * km + fixed, budget = v.Pt - v.Pr, margin = budget - loss - v.m;
      const res = { out: [N('Available budget (transmitter − sensitivity)', budget, 'dB'), N('Fiber loss', v.a * km, 'dB'), N('Connector and splice loss', fixed, 'dB'),
        N('Total link loss', loss, 'dB', 1), N('Received power', v.Pt - loss, 'dBm', 1), N('Margin left after the safety margin', margin, 'dB', 1),
        Qn('Longest link with the same connectors and splices', Math.max(0, (budget - fixed - v.m) / v.a) * 1000, 'len')] };
      if (margin < 0) res.warn = 'The link loss uses up the whole budget. Shorten the span, cut losses, or use a stronger transmitter or more sensitive receiver.';
      return res;
    },
    formula:
      '<div class="eq">Loss = α·L + N<sub>c</sub>·L<sub>c</sub> + N<sub>s</sub>·L<sub>s</sub></div>' +
      '<div class="eq">Margin = P<sub>t</sub> − P<sub>r,min</sub> − loss − safety margin</div>' +
      '<p>Power budget only. Long or fast links are also limited by dispersion, which this does not check. Typical single-mode fiber loss: about 0.35 dB/km at 1310 nm and 0.2 dB/km at 1550 nm.</p>'
  });

  add({
    id: 'cm-symbol', cat: CM,
    title: 'Symbol rate and occupied bandwidth',
    desc: 'Symbol rate, bit and symbol times, and bandwidth with raised-cosine filtering for a given bit rate and modulation order.',
    keys: 'baud symbol rate raised cosine roll-off bandwidth bit time spectral efficiency M-ary',
    inputs: [
      { k: 'R', label: 'Bit rate', q: 'bps', d: 1e6 },
      { k: 'M', label: 'Constellation size M', d: 4, unit: '' },
      { k: 'a', label: 'Raised-cosine roll-off α', d: 0.35, unit: '' }
    ],
    compute: function (v) {
      if (!(v.R > 0 && v.M >= 2 && v.a >= 0 && v.a <= 1)) return { warn: 'Bit rate must be positive, M at least 2, and the roll-off between 0 and 1.' };
      const k = Math.log2(v.M), rs = v.R / k;
      return { out: [N('Bits per symbol', k), Qn('Symbol rate', rs, 'f', 1), Qn('Bit time', 1 / v.R, 't'), Qn('Symbol time', 1 / rs, 't'),
        Qn('Passband (RF) bandwidth R<sub>s</sub>(1 + α)', rs * (1 + v.a), 'f', 1), Qn('Baseband bandwidth R<sub>s</sub>(1 + α)/2', rs * (1 + v.a) / 2, 'f'),
        N('Spectral efficiency at passband', v.R / (rs * (1 + v.a)), 'bit/s/Hz')] };
    },
    formula:
      '<div class="eq">R<sub>s</sub> = R<sub>b</sub> / log₂M, T<sub>s</sub> = 1/R<sub>s</sub></div>' +
      '<div class="eq">Baseband: B = R<sub>s</sub>(1 + α)/2. Passband (PSK, QAM): B = R<sub>s</sub>(1 + α)</div>' +
      '<p>Raised-cosine (or root-raised-cosine pair) pulse shaping. α = 0 is the Nyquist minimum; practical systems use 0.2 to 0.5.</p>'
  });
})();
