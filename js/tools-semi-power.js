// Diodes and transistors, power electronics, batteries and energy.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt;
  const SD = 'Diodes and transistors', PE = 'Power electronics', BE = 'Batteries and energy';
  const KB = 1.380649e-23, QE = 1.602176634e-19, EPS0 = 8.8541878128e-12;
  const vt = function (Tc) { return KB * (Tc + 273.15) / QE; };
  const par = function (a, b) { return a * b / (a + b); };
  // "0 means not fitted" helper: parallel of the resistors that are greater than zero.
  const parAny = function () {
    let g = 0;
    for (let i = 0; i < arguments.length; i++) if (arguments[i] > 0 && isFinite(arguments[i])) g += 1 / arguments[i];
    return g > 0 ? 1 / g : Infinity;
  };
  const dB = function (x) { return 20 * Math.log10(Math.abs(x)); };

  // =====================================================================
  // Diodes and transistors
  // =====================================================================

  add({
    id: 'sd-shockley', cat: SD,
    title: 'Diode equation (Shockley)',
    desc: 'Diode current from voltage or voltage from current, with thermal voltage, dynamic resistance, and an I-V plot.',
    keys: 'ideal diode saturation current thermal voltage ideality factor small signal resistance pn junction',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['I', 'Current from voltage'], ['V', 'Voltage from current']] },
      { k: 'V', label: 'Diode voltage V<sub>D</sub>', q: 'V', d: 0.65, show: function (v) { return v.mode === 'I'; } },
      { k: 'I', label: 'Diode current I<sub>D</sub>', q: 'I', d: 0.001, show: function (v) { return v.mode === 'V'; } },
      { k: 'Is', label: 'Saturation current I<sub>S</sub>', q: 'I', d: 1e-12 },
      { k: 'n', label: 'Ideality factor n', d: 1, unit: '' },
      { k: 'T', label: 'Temperature', d: 27, unit: '°C' }
    ],
    compute: function (v) {
      if (!(v.Is > 0 && v.n > 0) || v.T <= -273.15) return { warn: 'I<sub>S</sub> and n must be greater than zero.' };
      const VT = vt(v.T), nVT = v.n * VT;
      let V, I;
      if (v.mode === 'I') { V = v.V; I = v.Is * (Math.exp(V / nVT) - 1); }
      else {
        I = v.I;
        if (!(I > -v.Is)) return { warn: 'The current cannot be more negative than −I<sub>S</sub>.' };
        V = nVT * Math.log(I / v.Is + 1);
      }
      if (!isFinite(I)) return { warn: 'That voltage gives a current too large to represent. Real diodes are limited by series resistance well before this.' };
      const out = [
        { l: 'Thermal voltage V<sub>T</sub> = kT/q', v: VT, q: 'V' },
        v.mode === 'I' ? { l: 'Diode current I<sub>D</sub>', v: I, q: 'I', hi: 1 } : { l: 'Diode voltage V<sub>D</sub>', v: V, q: 'V', hi: 1 },
        { l: 'Dynamic resistance r<sub>d</sub> = nV<sub>T</sub> / (I<sub>D</sub> + I<sub>S</sub>)', v: nVT / (I + v.Is), q: 'R' },
        { l: 'Power V<sub>D</sub>·I<sub>D</sub>', v: V * I, q: 'P' }
      ];
      const res = { out: out };
      if (V > 0) {
        const xs = EE.linspace(0, V * 1.05, 101);
        res.diagram = { xs: xs, line: 1, xlabel: 'Diode voltage', xq: 'V', series: [{ name: 'Diode current', q: 'I', ys: xs.map(function (x) { return v.Is * (Math.exp(x / nVT) - 1); }) }] };
      }
      return res;
    },
    formula:
      '<div class="eq">I<sub>D</sub> = I<sub>S</sub>·(e<sup>V<sub>D</sub> / (nV<sub>T</sub>)</sup> − 1), V<sub>T</sub> = kT/q</div>' +
      '<div class="eq">V<sub>D</sub> = nV<sub>T</sub>·ln(I<sub>D</sub>/I<sub>S</sub> + 1), r<sub>d</sub> = nV<sub>T</sub> / (I<sub>D</sub> + I<sub>S</sub>)</div>' +
      '<p>V<sub>T</sub> is about 25.9 mV at 27°C. The model ignores series resistance and breakdown. I<sub>S</sub> itself rises quickly with temperature, so enter the value for the temperature you set.</p>'
  });

  add({
    id: 'sd-diode-circuit', cat: SD,
    title: 'Diode circuit operating point',
    desc: 'Solves a source, resistor, and diode in series with the diode equation and compares the result with the constant-voltage-drop model.',
    keys: 'load line q point iterative constant drop 0.7 V model',
    inputs: [
      { k: 'Vs', label: 'Source voltage', q: 'V', d: 5 },
      { k: 'R', label: 'Series resistance', q: 'R', d: 1000 },
      { k: 'Is', label: 'Saturation current I<sub>S</sub>', q: 'I', d: 1e-12 },
      { k: 'n', label: 'Ideality factor n', d: 1, unit: '' },
      { k: 'T', label: 'Temperature', d: 27, unit: '°C' },
      { k: 'Von', label: 'Drop for the constant-drop model', q: 'V', d: 0.7 }
    ],
    compute: function (v) {
      if (!(v.Vs > 0 && v.R > 0 && v.Is > 0 && v.n > 0)) return { warn: 'The source voltage, resistance, I<sub>S</sub>, and n must be greater than zero (forward bias).' };
      const nVT = v.n * vt(v.T);
      const I = EE.bisect(function (i) { return v.Vs - i * v.R - nVT * Math.log(i / v.Is + 1); }, 0, v.Vs / v.R);
      const VD = nVT * Math.log(I / v.Is + 1);
      const Icd = Math.max(0, (v.Vs - v.Von) / v.R);
      return { out: [
        { l: 'Diode current (diode equation)', v: I, q: 'I', hi: 1 },
        { l: 'Diode voltage (diode equation)', v: VD, q: 'V', hi: 1 },
        { l: 'Diode current (constant-drop model)', v: Icd, q: 'I' },
        { l: 'Difference of the constant-drop current', v: I > 0 ? 100 * (Icd - I) / I : 0, unit: '%' },
        { l: 'Resistor power', v: I * I * v.R, q: 'P' },
        { l: 'Diode power', v: VD * I, q: 'P' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>s</sub> = I·R + nV<sub>T</sub>·ln(I/I<sub>S</sub> + 1)</div>' +
      '<div class="eq">Constant-drop model: I = (V<sub>s</sub> − V<sub>on</sub>) / R</div>' +
      '<p>The first equation has no closed form, so it is solved by bisection. This is the intersection of the load line with the diode curve.</p>'
  });

  add({
    id: 'sd-zener', cat: SD,
    title: 'Zener shunt regulator',
    desc: 'Allowed range for the series resistor, worst-case Zener and resistor power, and line and load regulation.',
    keys: 'zener diode voltage regulator series resistor knee current regulation',
    inputs: [
      { k: 'Vmin', label: 'Minimum input voltage', q: 'V', d: 10 },
      { k: 'Vmax', label: 'Maximum input voltage', q: 'V', d: 14 },
      { k: 'Vz', label: 'Zener voltage V<sub>Z</sub>', q: 'V', d: 5.1 },
      { k: 'ILmin', label: 'Minimum load current', q: 'I', d: 0 },
      { k: 'ILmax', label: 'Maximum load current', q: 'I', d: 0.02 },
      { k: 'Izk', label: 'Minimum Zener current (knee)', q: 'I', d: 0.005 },
      { k: 'Pz', label: 'Zener power rating', q: 'P', d: 1 },
      { k: 'rz', label: 'Zener dynamic resistance r<sub>z</sub>', q: 'R', d: 7 },
      { k: 'R', label: 'Series resistor chosen (0 = use the largest allowed)', q: 'R', d: 0 }
    ],
    compute: function (v) {
      if (!(v.Vz > 0 && v.Pz > 0 && v.Izk >= 0 && v.ILmax >= v.ILmin && v.ILmin >= 0 && v.rz >= 0)) return { warn: 'Check the inputs: currents cannot be negative and the maximum load must be at least the minimum.' };
      if (!(v.Vmin > v.Vz) || v.Vmax < v.Vmin) return { warn: 'The minimum input must be above the Zener voltage and no more than the maximum input.' };
      const Rmax = (v.Vmin - v.Vz) / (v.ILmax + v.Izk), Izmax = v.Pz / v.Vz;
      const Rmin = (v.Vmax - v.Vz) / (Izmax + v.ILmin);
      const R = v.R > 0 ? v.R : Rmax;
      const IzW = (v.Vmax - v.Vz) / R - v.ILmin, IzL = (v.Vmin - v.Vz) / R - v.ILmax;
      const res = { out: [
        { l: 'Largest series resistor (keeps the Zener above its knee)', v: Rmax, q: 'R', hi: 1 },
        { l: 'Smallest series resistor (keeps the Zener within its rating)', v: Rmin, q: 'R', hi: 1 },
        { l: 'Series resistor used below', v: R, q: 'R' },
        { l: 'Highest Zener current (max input, min load)', v: IzW, q: 'I' },
        { l: 'Lowest Zener current (min input, max load)', v: IzL, q: 'I' },
        { l: 'Worst-case Zener power', v: v.Vz * IzW, q: 'P' },
        { l: 'Worst-case resistor power', v: Math.pow(v.Vmax - v.Vz, 2) / R, q: 'P' },
        { l: 'Line regulation ΔV<sub>out</sub>/ΔV<sub>in</sub> = r<sub>z</sub>/(R + r<sub>z</sub>)', v: 1000 * v.rz / (R + v.rz), unit: 'mV/V' },
        { l: 'Load regulation ΔV<sub>out</sub>/ΔI<sub>L</sub> = −(r<sub>z</sub> ∥ R)', v: -(v.rz > 0 ? par(v.rz, R) : 0), unit: 'mV/mA' }
      ] };
      if (Rmin > Rmax) res.warn = 'No resistor satisfies both limits. Use a Zener with a higher power rating, narrow the input range, or reduce the load range.';
      else if (R > Rmax * 1.0001) res.warn = 'The chosen resistor is too large: the Zener drops out of regulation at minimum input and maximum load.';
      else if (R < Rmin * 0.9999) res.warn = 'The chosen resistor is too small: the Zener exceeds its power rating at maximum input and minimum load.';
      return res;
    },
    formula:
      '<div class="eq">R<sub>max</sub> = (V<sub>in,min</sub> − V<sub>Z</sub>) / (I<sub>L,max</sub> + I<sub>Z,knee</sub>)</div>' +
      '<div class="eq">R<sub>min</sub> = (V<sub>in,max</sub> − V<sub>Z</sub>) / (P<sub>Z</sub>/V<sub>Z</sub> + I<sub>L,min</sub>)</div>' +
      '<div class="eq">I<sub>Z</sub> = (V<sub>in</sub> − V<sub>Z</sub>)/R − I<sub>L</sub></div>' +
      '<p>The Zener is treated as a fixed V<sub>Z</sub> when sizing the resistor. r<sub>z</sub> is used only for the regulation figures. Pick a standard value between the two limits and derate the Zener power for temperature.</p>'
  });

  add({
    id: 'sd-rectifier', cat: SD,
    title: 'Rectifier and filter capacitor',
    desc: 'Peak and average output, ripple with a filter capacitor, capacitor size for a ripple target, and diode PIV for half-wave, center-tap, and bridge rectifiers.',
    keys: 'half wave full wave bridge center tap ripple smoothing capacitor peak inverse voltage power supply',
    inputs: [
      { k: 'type', label: 'Rectifier', options: [['hw', 'Half-wave'], ['ct', 'Full-wave, center-tapped'], ['br', 'Full-wave bridge']], d: 'br' },
      { k: 'Vrms', label: 'AC input, RMS (each half for center-tapped)', q: 'V', d: 12 },
      { k: 'f', label: 'Line frequency', q: 'f', d: 60 },
      { k: 'Vd', label: 'Forward drop per diode', q: 'V', d: 0.7 },
      { k: 'RL', label: 'Load resistance', q: 'R', d: 100 },
      { k: 'C', label: 'Filter capacitor', q: 'C', d: 0.0022 },
      { k: 'Vr', label: 'Ripple target, peak to peak', q: 'V', d: 0.5 }
    ],
    compute: function (v) {
      if (!(v.Vrms > 0 && v.f > 0 && v.RL > 0 && v.C > 0 && v.Vr > 0) || v.Vd < 0) return { warn: 'Voltage, frequency, load, capacitor, and ripple target must be greater than zero.' };
      const Vm = Math.SQRT2 * v.Vrms, nd = v.type === 'br' ? 2 : 1, Vp = Vm - nd * v.Vd;
      if (!(Vp > 0)) return { warn: 'The diode drops exceed the peak input voltage.' };
      const fr = v.type === 'hw' ? v.f : 2 * v.f;
      const IL = Vp / v.RL, Vrip = IL / (fr * v.C);
      const piv = v.type === 'hw' ? 2 * Vm : (v.type === 'ct' ? 2 * Vm - v.Vd : Vm - v.Vd);
      const res = { out: [
        { l: 'Peak input voltage V<sub>m</sub>', v: Vm, q: 'V' },
        { l: 'Peak output voltage', v: Vp, q: 'V' },
        { l: 'Average output with no capacitor', v: (v.type === 'hw' ? 1 : 2) * Vp / Math.PI, q: 'V' },
        { l: 'Ripple frequency', v: fr, q: 'f' },
        { l: 'Load current (approximate)', v: IL, q: 'I' },
        { l: 'Ripple with the capacitor, peak to peak', v: Vrip, q: 'V', hi: 1 },
        { l: 'DC output with the capacitor', v: Vp - Vrip / 2, q: 'V', hi: 1 },
        { l: 'Capacitor for the ripple target', v: IL / (fr * v.Vr), q: 'C', hi: 1 },
        { l: 'Diode peak inverse voltage (with capacitor)', v: piv, q: 'V' }
      ] };
      if (Vrip > 0.3 * Vp) res.warn = 'The ripple is more than about 30% of the peak, so the light-ripple approximation is poor. Use a larger capacitor.';
      return res;
    },
    formula:
      '<div class="eq">V<sub>m</sub> = √2·V<sub>rms</sub>, V<sub>peak</sub> = V<sub>m</sub> − (diode drops in the path)</div>' +
      '<div class="eq">No capacitor: V<sub>avg</sub> = V<sub>peak</sub>/π (half-wave) or 2V<sub>peak</sub>/π (full-wave)</div>' +
      '<div class="eq">With capacitor: V<sub>ripple</sub> ≈ I<sub>L</sub> / (f<sub>ripple</sub>·C), V<sub>dc</sub> ≈ V<sub>peak</sub> − V<sub>ripple</sub>/2</div>' +
      '<p>The ripple frequency is the line frequency for half-wave and twice that for full-wave. A bridge has two diode drops in the path, the others one. PIV with a capacitor: 2V<sub>m</sub> for half-wave, 2V<sub>m</sub> − V<sub>D</sub> for center-tapped, V<sub>m</sub> − V<sub>D</sub> for a bridge. The ripple formula assumes the capacitor discharges for the whole period at a constant load current, which is slightly conservative, and the unfiltered average ignores the short dead time around the zero crossings.</p>'
  });

  add({
    id: 'sd-bjt-divider', cat: SD,
    title: 'BJT voltage-divider bias',
    desc: 'Q-point of a four-resistor biased BJT using the exact Thevenin analysis, with a saturation check and small-signal parameters.',
    keys: 'transistor bias q point operating point emitter resistor npn thevenin',
    inputs: [
      { k: 'Vcc', label: 'Supply V<sub>CC</sub>', q: 'V', d: 12 },
      { k: 'R1', label: 'R₁ (base to supply)', q: 'R', d: 47000 },
      { k: 'R2', label: 'R₂ (base to ground)', q: 'R', d: 10000 },
      { k: 'RC', label: 'Collector resistor R<sub>C</sub>', q: 'R', d: 2200 },
      { k: 'RE', label: 'Emitter resistor R<sub>E</sub>', q: 'R', d: 1000 },
      { k: 'beta', label: 'Current gain β', d: 100, unit: '' },
      { k: 'Vbe', label: 'V<sub>BE</sub> when on', q: 'V', d: 0.7 },
      { k: 'Vsat', label: 'V<sub>CE(sat)</sub>', q: 'V', d: 0.2 }
    ],
    compute: function (v) {
      if (!(v.Vcc > 0 && v.R1 > 0 && v.R2 > 0 && v.beta > 0) || v.RC < 0 || v.RE < 0) return { warn: 'Supply, R₁, R₂, and β must be greater than zero.' };
      const Vth = v.Vcc * v.R2 / (v.R1 + v.R2), Rth = par(v.R1, v.R2);
      if (Vth <= v.Vbe) return { out: [{ l: 'Thevenin base voltage', v: Vth, q: 'V' }, { l: 'Region', t: 'Cutoff' }], warn: 'The divider voltage is below V<sub>BE</sub>, so the transistor is off.' };
      let IB = (Vth - v.Vbe) / (Rth + (v.beta + 1) * v.RE), IC = v.beta * IB, region = 'Forward active';
      let VCE = v.Vcc - IC * v.RC - (IC + IB) * v.RE;
      let warn;
      if (VCE < v.Vsat) {
        // Saturated: V_CE is pinned, so solve the base and collector loops for I_B and I_C.
        const x = EE.solve([[Rth + v.RE, v.RE], [v.RE, v.RC + v.RE]], [Vth - v.Vbe, v.Vcc - v.Vsat]);
        if (x) { IB = x[0]; IC = x[1]; }
        VCE = v.Vsat; region = 'Saturation';
        warn = 'The transistor is saturated, so I<sub>C</sub> is less than β·I<sub>B</sub>. Raise R₁, lower R₂, or reduce R<sub>C</sub> to move it into the active region.';
      }
      const IE = IC + IB, VE = IE * v.RE, VT = vt(27);
      return { warn: warn, out: [
        { l: 'Thevenin base voltage V<sub>TH</sub>', v: Vth, q: 'V' },
        { l: 'Thevenin base resistance R₁ ∥ R₂', v: Rth, q: 'R' },
        { l: 'Region', t: region },
        { l: 'Base current I<sub>B</sub>', v: IB, q: 'I' },
        { l: 'Collector current I<sub>C</sub>', v: IC, q: 'I', hi: 1 },
        { l: 'Emitter current I<sub>E</sub>', v: IE, q: 'I' },
        { l: 'Base voltage V<sub>B</sub>', v: VE + v.Vbe, q: 'V' },
        { l: 'Emitter voltage V<sub>E</sub>', v: VE, q: 'V' },
        { l: 'Collector voltage V<sub>C</sub>', v: VE + VCE, q: 'V' },
        { l: 'Collector-emitter voltage V<sub>CE</sub>', v: VCE, q: 'V', hi: 1 },
        { l: 'Transistor power V<sub>CE</sub>·I<sub>C</sub>', v: VCE * IC, q: 'P' },
        { l: 'Transconductance g<sub>m</sub> at 27°C', v: 1000 * IC / VT, unit: 'mA/V' },
        { l: 'Emitter resistance r<sub>e</sub> = V<sub>T</sub>/I<sub>E</sub>', v: VT / IE, q: 'R' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>TH</sub> = V<sub>CC</sub>·R₂/(R₁ + R₂), R<sub>TH</sub> = R₁ ∥ R₂</div>' +
      '<div class="eq">I<sub>B</sub> = (V<sub>TH</sub> − V<sub>BE</sub>) / [R<sub>TH</sub> + (β + 1)R<sub>E</sub>], I<sub>C</sub> = βI<sub>B</sub>, I<sub>E</sub> = (β + 1)I<sub>B</sub></div>' +
      '<div class="eq">V<sub>CE</sub> = V<sub>CC</sub> − I<sub>C</sub>R<sub>C</sub> − I<sub>E</sub>R<sub>E</sub></div>' +
      '<p>NPN with constant V<sub>BE</sub>; for a PNP use magnitudes. If V<sub>CE</sub> comes out below V<sub>CE(sat)</sub>, the tool pins V<sub>CE</sub> at that value and solves the two loops again. Early effect is ignored.</p>'
  });

  add({
    id: 'sd-bjt-base', cat: SD,
    title: 'BJT base-resistor and collector-feedback bias',
    desc: 'Q-point for fixed (base-resistor) bias or collector-feedback bias, with an optional emitter resistor.',
    keys: 'fixed bias base bias collector feedback self bias q point transistor',
    inputs: [
      { k: 'type', label: 'Bias circuit', options: [['fixed', 'Base resistor to the supply (fixed bias)'], ['fb', 'Base resistor to the collector (collector feedback)']] },
      { k: 'Vcc', label: 'Supply V<sub>CC</sub>', q: 'V', d: 12 },
      { k: 'RB', label: 'Base resistor R<sub>B</sub>', q: 'R', d: 470000 },
      { k: 'RC', label: 'Collector resistor R<sub>C</sub>', q: 'R', d: 2200 },
      { k: 'RE', label: 'Emitter resistor R<sub>E</sub> (0 if none)', q: 'R', d: 0 },
      { k: 'beta', label: 'Current gain β', d: 100, unit: '' },
      { k: 'Vbe', label: 'V<sub>BE</sub> when on', q: 'V', d: 0.7 },
      { k: 'Vsat', label: 'V<sub>CE(sat)</sub>', q: 'V', d: 0.2 }
    ],
    compute: function (v) {
      if (!(v.Vcc > v.Vbe && v.RB > 0 && v.beta > 0) || v.RC < 0 || v.RE < 0) return { warn: 'The supply must exceed V<sub>BE</sub>, and R<sub>B</sub> and β must be greater than zero.' };
      const b1 = v.beta + 1;
      const IB = v.type === 'fixed' ? (v.Vcc - v.Vbe) / (v.RB + b1 * v.RE) : (v.Vcc - v.Vbe) / (v.RB + b1 * (v.RC + v.RE));
      const IC = v.beta * IB, IE = b1 * IB;
      const VCE = v.type === 'fixed' ? v.Vcc - IC * v.RC - IE * v.RE : v.Vcc - IE * (v.RC + v.RE);
      const res = { out: [
        { l: 'Base current I<sub>B</sub>', v: IB, q: 'I' },
        { l: 'Collector current I<sub>C</sub>', v: IC, q: 'I', hi: 1 },
        { l: 'Collector-emitter voltage V<sub>CE</sub>', v: VCE, q: 'V', hi: 1 },
        { l: 'Collector voltage to ground', v: VCE + IE * v.RE, q: 'V' },
        { l: 'Saturation collector current (approximate)', v: (v.Vcc - v.Vsat) / (v.RC + v.RE || Infinity), q: 'I' },
        { l: 'Transistor power', v: VCE * IC, q: 'P' }
      ] };
      if (VCE < v.Vsat) res.warn = 'V<sub>CE</sub> is below V<sub>CE(sat)</sub>: the transistor is saturated and these active-region numbers do not hold. Increase R<sub>B</sub> or reduce R<sub>C</sub>.';
      return res;
    },
    formula:
      '<div class="eq">Fixed bias: I<sub>B</sub> = (V<sub>CC</sub> − V<sub>BE</sub>) / [R<sub>B</sub> + (β + 1)R<sub>E</sub>]</div>' +
      '<div class="eq">Collector feedback: I<sub>B</sub> = (V<sub>CC</sub> − V<sub>BE</sub>) / [R<sub>B</sub> + (β + 1)(R<sub>C</sub> + R<sub>E</sub>)]</div>' +
      '<div class="eq">I<sub>C</sub> = βI<sub>B</sub>. In the feedback circuit R<sub>C</sub> carries I<sub>C</sub> + I<sub>B</sub>.</div>' +
      '<p>Fixed bias depends directly on β, so the Q-point moves a lot from part to part. Collector feedback cannot saturate hard because the base drive falls as the collector voltage falls.</p>'
  });

  add({
    id: 'sd-bjt-switch', cat: SD,
    title: 'BJT as a switch',
    desc: 'Base resistor that saturates a BJT for a given load current, with base drive and power dissipation.',
    keys: 'transistor switch saturation base resistor forced beta overdrive relay driver low side',
    inputs: [
      { k: 'IC', label: 'Load (collector) current', q: 'I', d: 0.1 },
      { k: 'Vin', label: 'Drive voltage (logic high)', q: 'V', d: 3.3 },
      { k: 'bmin', label: 'Minimum β from the datasheet', d: 100, unit: '' },
      { k: 'bf', label: 'Forced β (I<sub>C</sub>/I<sub>B</sub> in saturation)', d: 10, unit: '' },
      { k: 'Vbe', label: 'V<sub>BE(sat)</sub>', q: 'V', d: 0.8 },
      { k: 'Vsat', label: 'V<sub>CE(sat)</sub>', q: 'V', d: 0.2 }
    ],
    compute: function (v) {
      if (!(v.IC > 0 && v.bf > 0 && v.bmin > 0)) return { warn: 'Load current and both β values must be greater than zero.' };
      if (!(v.Vin > v.Vbe)) return { warn: 'The drive voltage must be higher than V<sub>BE(sat)</sub>.' };
      const IB = v.IC / v.bf, RB = (v.Vin - v.Vbe) / IB;
      const res = { out: [
        { l: 'Base current I<sub>B</sub>', v: IB, q: 'I' },
        { l: 'Base resistor R<sub>B</sub>', v: RB, q: 'R', hi: 1 },
        { l: 'Overdrive factor β<sub>min</sub> / β<sub>forced</sub>', v: v.bmin / v.bf, unit: '×' },
        { l: 'Transistor power when on', v: v.Vsat * v.IC + v.Vbe * IB, q: 'P' },
        { l: 'Base resistor power', v: IB * IB * RB, q: 'P' }
      ], note: 'Round the base resistor down to a standard value. Check that the driving pin can source the base current.' };
      if (v.bf > v.bmin) res.warn = 'The forced β is above the minimum β, so the transistor may not saturate. Use a smaller forced β.';
      return res;
    },
    formula:
      '<div class="eq">I<sub>B</sub> = I<sub>C</sub> / β<sub>forced</sub>, R<sub>B</sub> = (V<sub>in</sub> − V<sub>BE(sat)</sub>) / I<sub>B</sub></div>' +
      '<div class="eq">P ≈ V<sub>CE(sat)</sub>·I<sub>C</sub> + V<sub>BE(sat)</sub>·I<sub>B</sub></div>' +
      '<p>A forced β of 10 to 20 is the usual rule of thumb for small-signal transistors, because datasheets specify V<sub>CE(sat)</sub> at I<sub>C</sub>/I<sub>B</sub> = 10 or 20. Add a flyback diode across inductive loads.</p>'
  });

  add({
    id: 'sd-bjt-amp', cat: SD,
    title: 'BJT amplifier small-signal analysis',
    desc: 'Voltage gain, input resistance, and output resistance of common-emitter, common-collector, and common-base stages.',
    keys: 'common emitter emitter follower common base hybrid pi gm r pi re gain input impedance output impedance',
    inputs: [
      { k: 'cfg', label: 'Configuration', options: [['ce', 'Common emitter'], ['cc', 'Common collector (emitter follower)'], ['cb', 'Common base']] },
      { k: 'IC', label: 'Collector bias current I<sub>C</sub>', q: 'I', d: 0.001 },
      { k: 'beta', label: 'Current gain β', d: 100, unit: '' },
      { k: 'VA', label: 'Early voltage V<sub>A</sub> (0 to ignore)', q: 'V', d: 0 },
      { k: 'RC', label: 'Collector resistor R<sub>C</sub>', q: 'R', d: 4700, show: function (v) { return v.cfg !== 'cc'; } },
      { k: 'RE', label: 'Emitter resistor seen by the signal (0 if bypassed or absent)', q: 'R', d: 0 },
      { k: 'RB', label: 'Bias resistance at the base, R₁ ∥ R₂ (0 if none)', q: 'R', d: 8200, show: function (v) { return v.cfg !== 'cb'; } },
      { k: 'RS', label: 'Source resistance', q: 'R', d: 50 },
      { k: 'RL', label: 'Load resistance (0 if none)', q: 'R', d: 10000 },
      { k: 'T', label: 'Temperature', d: 27, unit: '°C' }
    ],
    compute: function (v) {
      if (!(v.IC > 0 && v.beta > 0) || v.RS < 0 || v.RE < 0 || v.RL < 0 || v.VA < 0) return { warn: 'I<sub>C</sub> and β must be greater than zero and resistances cannot be negative.' };
      const VT = vt(v.T), gm = v.IC / VT, rpi = v.beta / gm, re = VT / (v.IC * (v.beta + 1) / v.beta), b1 = v.beta + 1;
      const ro = v.VA > 0 ? v.VA / v.IC : Infinity;
      const out = [
        { l: 'Transconductance g<sub>m</sub> = I<sub>C</sub>/V<sub>T</sub>', v: gm * 1000, unit: 'mA/V' },
        { l: 'r<sub>π</sub> = β/g<sub>m</sub>', v: rpi, q: 'R' },
        { l: 'r<sub>e</sub> = V<sub>T</sub>/I<sub>E</sub>', v: re, q: 'R' }
      ];
      if (isFinite(ro)) out.push({ l: 'r<sub>o</sub> = V<sub>A</sub>/I<sub>C</sub>', v: ro, q: 'R' });
      let Av, Rin, Rout;
      if (v.cfg === 'ce') {
        if (!(v.RC > 0)) return { warn: 'R<sub>C</sub> must be greater than zero.' };
        const Rc = v.RE > 0 ? parAny(v.RC, v.RL) : parAny(v.RC, v.RL, ro);
        const rib = rpi + b1 * v.RE;
        Av = -v.beta * Rc / rib; Rin = parAny(v.RB, rib); Rout = v.RE > 0 ? v.RC : parAny(v.RC, ro);
      } else if (v.cfg === 'cc') {
        const Rl = parAny(v.RE, v.RL, ro);
        if (!isFinite(Rl)) return { warn: 'A follower needs an emitter resistor or a load.' };
        const rib = rpi + b1 * Rl;
        Av = b1 * Rl / rib; Rin = parAny(v.RB, rib);
        const rsb = parAny(v.RS, v.RB);
        Rout = parAny(v.RE, (rpi + (isFinite(rsb) ? rsb : v.RS)) / b1, ro);
      } else {
        if (!(v.RC > 0)) return { warn: 'R<sub>C</sub> must be greater than zero.' };
        Av = gm * parAny(v.RC, v.RL); Rin = parAny(v.RE, re); Rout = v.RC;
      }
      const Avs = Av * Rin / (Rin + v.RS);
      out.push(
        { l: 'Voltage gain A<sub>v</sub> (input terminal to output)', v: Av, unit: 'V/V', hi: 1 },
        { l: 'Gain in decibels', v: dB(Av), unit: 'dB' },
        { l: 'Input resistance R<sub>in</sub>', v: Rin, q: 'R', hi: 1 },
        { l: 'Output resistance R<sub>out</sub>', v: Rout, q: 'R', hi: 1 },
        { l: 'Overall gain from the source, including R<sub>S</sub>', v: Avs, unit: 'V/V' }
      );
      return { out: out, note: v.cfg === 'ce' ? 'A negative gain means the output is inverted.' : undefined };
    },
    formula:
      '<div class="eq">g<sub>m</sub> = I<sub>C</sub>/V<sub>T</sub>, r<sub>π</sub> = β/g<sub>m</sub>, r<sub>e</sub> = V<sub>T</sub>/I<sub>E</sub>, r<sub>o</sub> = V<sub>A</sub>/I<sub>C</sub></div>' +
      '<div class="eq">Common emitter: A<sub>v</sub> = −β(R<sub>C</sub> ∥ R<sub>L</sub>) / [r<sub>π</sub> + (β + 1)R<sub>E</sub>], R<sub>in</sub> = R<sub>B</sub> ∥ [r<sub>π</sub> + (β + 1)R<sub>E</sub>], R<sub>out</sub> ≈ R<sub>C</sub></div>' +
      '<div class="eq">Common collector: A<sub>v</sub> = (β + 1)R<sub>L</sub>′ / [r<sub>π</sub> + (β + 1)R<sub>L</sub>′], R<sub>out</sub> = R<sub>E</sub> ∥ [(r<sub>π</sub> + R<sub>S</sub> ∥ R<sub>B</sub>) / (β + 1)], with R<sub>L</sub>′ = R<sub>E</sub> ∥ R<sub>L</sub></div>' +
      '<div class="eq">Common base: A<sub>v</sub> = g<sub>m</sub>(R<sub>C</sub> ∥ R<sub>L</sub>), R<sub>in</sub> = R<sub>E</sub> ∥ r<sub>e</sub>, R<sub>out</sub> ≈ R<sub>C</sub></div>' +
      '<p>Mid-band hybrid-π model: coupling and bypass capacitors are shorts and transistor capacitances are ignored. r<sub>o</sub> is included for the common emitter only when the emitter is bypassed, and for the follower; it is neglected in the common-emitter stage with emitter degeneration and in the common-base stage. Enter 0 for a resistor that is not fitted.</p>'
  });

  add({
    id: 'sd-mosfet-id', cat: SD,
    title: 'MOSFET drain current',
    desc: 'Operating region and drain current of an enhancement MOSFET from the square-law model, with transconductance and output resistance.',
    keys: 'nmos square law triode linear saturation cutoff overdrive transconductance channel length modulation',
    inputs: [
      { k: 'kn', label: 'k<sub>n</sub> = µ<sub>n</sub>C<sub>ox</sub>(W/L)', d: 2, unit: 'mA/V²' },
      { k: 'Vt', label: 'Threshold voltage V<sub>t</sub>', q: 'V', d: 1 },
      { k: 'Vgs', label: 'Gate-source voltage V<sub>GS</sub>', q: 'V', d: 3 },
      { k: 'Vds', label: 'Drain-source voltage V<sub>DS</sub>', q: 'V', d: 5 },
      { k: 'lam', label: 'Channel-length modulation λ (0 to ignore)', d: 0, unit: '1/V' }
    ],
    compute: function (v) {
      const k = v.kn * 1e-3;
      if (!(k > 0) || v.Vds < 0 || v.lam < 0) return { warn: 'k<sub>n</sub> must be greater than zero, and V<sub>DS</sub> and λ cannot be negative.' };
      const Vov = v.Vgs - v.Vt;
      if (Vov <= 0) return { out: [{ l: 'Region', t: 'Cutoff' }, { l: 'Drain current I<sub>D</sub>', v: 0, q: 'I', hi: 1 }, { l: 'Overdrive V<sub>OV</sub> = V<sub>GS</sub> − V<sub>t</sub>', v: Vov, q: 'V' }] };
      const out = [{ l: 'Overdrive V<sub>OV</sub> = V<sub>GS</sub> − V<sub>t</sub>', v: Vov, q: 'V' }];
      if (v.Vds < Vov) {
        const ID = k * (Vov * v.Vds - v.Vds * v.Vds / 2);
        out.unshift({ l: 'Region', t: 'Triode (linear)' }, { l: 'Drain current I<sub>D</sub>', v: ID, q: 'I', hi: 1 });
        out.push({ l: 'Channel resistance for small V<sub>DS</sub>, 1/(k<sub>n</sub>V<sub>OV</sub>)', v: 1 / (k * Vov), q: 'R' },
          { l: 'V<sub>DS</sub> needed for saturation', v: Vov, q: 'V' });
      } else {
        const ID = 0.5 * k * Vov * Vov * (1 + v.lam * v.Vds);
        out.unshift({ l: 'Region', t: 'Saturation' }, { l: 'Drain current I<sub>D</sub>', v: ID, q: 'I', hi: 1 });
        out.push({ l: 'Transconductance g<sub>m</sub> = 2I<sub>D</sub>/V<sub>OV</sub>', v: 1000 * 2 * ID / Vov, unit: 'mA/V' });
        if (v.lam > 0) out.push({ l: 'Output resistance r<sub>o</sub> = 1/(λ·½k<sub>n</sub>V<sub>OV</sub>²)', v: 1 / (v.lam * 0.5 * k * Vov * Vov), q: 'R' });
      }
      return { out: out };
    },
    formula:
      '<div class="eq">Cutoff (V<sub>GS</sub> ≤ V<sub>t</sub>): I<sub>D</sub> = 0</div>' +
      '<div class="eq">Triode (V<sub>DS</sub> &lt; V<sub>OV</sub>): I<sub>D</sub> = k<sub>n</sub>[V<sub>OV</sub>V<sub>DS</sub> − V<sub>DS</sub>²/2]</div>' +
      '<div class="eq">Saturation (V<sub>DS</sub> ≥ V<sub>OV</sub>): I<sub>D</sub> = ½k<sub>n</sub>V<sub>OV</sub>²(1 + λV<sub>DS</sub>)</div>' +
      '<p>Long-channel square-law model for an n-channel device. For a p-channel device use magnitudes (V<sub>SG</sub>, V<sub>SD</sub>, |V<sub>t</sub>|). Here k<sub>n</sub> includes W/L; some books write K = ½k<sub>n</sub>, so check which form your course uses.</p>'
  });

  add({
    id: 'sd-mosfet-bias', cat: SD,
    title: 'MOSFET voltage-divider bias',
    desc: 'Q-point of an NMOS biased by a gate divider with a source resistor, solved from the square-law quadratic.',
    keys: 'nmos bias q point source resistor gate divider quadratic saturation',
    inputs: [
      { k: 'Vdd', label: 'Supply V<sub>DD</sub>', q: 'V', d: 12 },
      { k: 'R1', label: 'R₁ (gate to supply)', q: 'R', d: 1e6 },
      { k: 'R2', label: 'R₂ (gate to ground)', q: 'R', d: 470000 },
      { k: 'RD', label: 'Drain resistor R<sub>D</sub>', q: 'R', d: 2200 },
      { k: 'RS', label: 'Source resistor R<sub>S</sub> (0 if none)', q: 'R', d: 1000 },
      { k: 'kn', label: 'k<sub>n</sub> = µ<sub>n</sub>C<sub>ox</sub>(W/L)', d: 2, unit: 'mA/V²' },
      { k: 'Vt', label: 'Threshold voltage V<sub>t</sub>', q: 'V', d: 1 }
    ],
    compute: function (v) {
      const k = v.kn * 1e-3;
      if (!(v.Vdd > 0 && v.R1 > 0 && v.R2 > 0 && k > 0) || v.RD < 0 || v.RS < 0) return { warn: 'Supply, R₁, R₂, and k<sub>n</sub> must be greater than zero.' };
      const VG = v.Vdd * v.R2 / (v.R1 + v.R2), a = VG - v.Vt;
      if (a <= 0) return { out: [{ l: 'Gate voltage V<sub>G</sub>', v: VG, q: 'V' }, { l: 'Region', t: 'Cutoff' }], warn: 'The gate voltage is below the threshold, so the transistor is off.' };
      let ID;
      if (v.RS === 0) ID = 0.5 * k * a * a;
      else {
        const A = 0.5 * k * v.RS * v.RS, B = -(k * a * v.RS + 1), Cc = 0.5 * k * a * a;
        ID = (-B - Math.sqrt(B * B - 4 * A * Cc)) / (2 * A);
      }
      const VS = ID * v.RS, VGS = VG - VS, Vov = VGS - v.Vt, VD = v.Vdd - ID * v.RD, VDS = VD - VS;
      const res = { out: [
        { l: 'Gate voltage V<sub>G</sub>', v: VG, q: 'V' },
        { l: 'Drain current I<sub>D</sub>', v: ID, q: 'I', hi: 1 },
        { l: 'Gate-source voltage V<sub>GS</sub>', v: VGS, q: 'V' },
        { l: 'Overdrive V<sub>OV</sub>', v: Vov, q: 'V' },
        { l: 'Source voltage V<sub>S</sub>', v: VS, q: 'V' },
        { l: 'Drain voltage V<sub>D</sub>', v: VD, q: 'V' },
        { l: 'Drain-source voltage V<sub>DS</sub>', v: VDS, q: 'V', hi: 1 },
        { l: 'Region', t: VDS >= Vov ? 'Saturation' : 'Triode' },
        { l: 'Transconductance g<sub>m</sub> = k<sub>n</sub>V<sub>OV</sub>', v: 1000 * k * Vov, unit: 'mA/V' }
      ] };
      if (VDS < Vov) res.warn = 'V<sub>DS</sub> is below V<sub>OV</sub>, so the transistor is in the triode region and the saturation equation used here does not hold. Reduce R<sub>D</sub> or the gate voltage.';
      return res;
    },
    formula:
      '<div class="eq">V<sub>G</sub> = V<sub>DD</sub>·R₂/(R₁ + R₂), V<sub>GS</sub> = V<sub>G</sub> − I<sub>D</sub>R<sub>S</sub></div>' +
      '<div class="eq">I<sub>D</sub> = ½k<sub>n</sub>(V<sub>G</sub> − I<sub>D</sub>R<sub>S</sub> − V<sub>t</sub>)²</div>' +
      '<p>This is a quadratic in I<sub>D</sub>. The smaller root is the physical one (the larger root gives V<sub>GS</sub> &lt; V<sub>t</sub>). The gate draws no current. Channel-length modulation is ignored.</p>'
  });

  add({
    id: 'sd-mosfet-amp', cat: SD,
    title: 'MOSFET amplifier small-signal analysis',
    desc: 'Voltage gain, input resistance, and output resistance of common-source, source-follower, and common-gate stages.',
    keys: 'common source common drain source follower common gate gm ro gain small signal',
    inputs: [
      { k: 'cfg', label: 'Configuration', options: [['cs', 'Common source'], ['cd', 'Common drain (source follower)'], ['cg', 'Common gate']] },
      { k: 'ID', label: 'Drain bias current I<sub>D</sub>', q: 'I', d: 0.001 },
      { k: 'Vov', label: 'Overdrive voltage V<sub>OV</sub>', q: 'V', d: 0.5 },
      { k: 'lam', label: 'Channel-length modulation λ (0 to ignore)', d: 0, unit: '1/V' },
      { k: 'RD', label: 'Drain resistor R<sub>D</sub>', q: 'R', d: 4700, show: function (v) { return v.cfg !== 'cd'; } },
      { k: 'RS', label: 'Source resistor seen by the signal (0 if bypassed or absent)', q: 'R', d: 0 },
      { k: 'RG', label: 'Gate bias resistance R₁ ∥ R₂', q: 'R', d: 1e6, show: function (v) { return v.cfg !== 'cg'; } },
      { k: 'Rsig', label: 'Signal source resistance', q: 'R', d: 1000 },
      { k: 'RL', label: 'Load resistance (0 if none)', q: 'R', d: 10000 }
    ],
    compute: function (v) {
      if (!(v.ID > 0 && v.Vov > 0) || v.lam < 0 || v.RS < 0 || v.RL < 0 || v.Rsig < 0) return { warn: 'I<sub>D</sub> and V<sub>OV</sub> must be greater than zero.' };
      const gm = 2 * v.ID / v.Vov, ro = v.lam > 0 ? 1 / (v.lam * v.ID) : Infinity;
      const out = [{ l: 'Transconductance g<sub>m</sub> = 2I<sub>D</sub>/V<sub>OV</sub>', v: gm * 1000, unit: 'mA/V' }];
      if (isFinite(ro)) out.push({ l: 'r<sub>o</sub> = 1/(λI<sub>D</sub>)', v: ro, q: 'R' });
      let Av, Rin, Rout;
      if (v.cfg === 'cs') {
        if (!(v.RD > 0 && v.RG > 0)) return { warn: 'R<sub>D</sub> and the gate bias resistance must be greater than zero.' };
        const Rd = v.RS > 0 ? parAny(v.RD, v.RL) : parAny(v.RD, v.RL, ro);
        Av = -gm * Rd / (1 + gm * v.RS); Rin = v.RG; Rout = v.RS > 0 ? v.RD : parAny(v.RD, ro);
      } else if (v.cfg === 'cd') {
        if (!(v.RG > 0)) return { warn: 'The gate bias resistance must be greater than zero.' };
        const Rl = parAny(v.RS, v.RL, ro);
        if (!isFinite(Rl)) return { warn: 'A follower needs a source resistor or a load.' };
        Av = gm * Rl / (1 + gm * Rl); Rin = v.RG; Rout = parAny(v.RS, 1 / gm, ro);
      } else {
        if (!(v.RD > 0)) return { warn: 'R<sub>D</sub> must be greater than zero.' };
        Av = gm * parAny(v.RD, v.RL); Rin = parAny(v.RS, 1 / gm); Rout = v.RD;
      }
      out.push(
        { l: 'Voltage gain A<sub>v</sub> (input terminal to output)', v: Av, unit: 'V/V', hi: 1 },
        { l: 'Gain in decibels', v: dB(Av), unit: 'dB' },
        { l: 'Input resistance R<sub>in</sub>', v: Rin, q: 'R', hi: 1 },
        { l: 'Output resistance R<sub>out</sub>', v: Rout, q: 'R', hi: 1 },
        { l: 'Overall gain from the source, including R<sub>sig</sub>', v: Av * Rin / (Rin + v.Rsig), unit: 'V/V' }
      );
      return { out: out };
    },
    formula:
      '<div class="eq">g<sub>m</sub> = 2I<sub>D</sub>/V<sub>OV</sub> = k<sub>n</sub>V<sub>OV</sub>, r<sub>o</sub> = 1/(λI<sub>D</sub>)</div>' +
      '<div class="eq">Common source: A<sub>v</sub> = −g<sub>m</sub>(R<sub>D</sub> ∥ R<sub>L</sub>) / (1 + g<sub>m</sub>R<sub>S</sub>), R<sub>in</sub> = R<sub>G</sub>, R<sub>out</sub> ≈ R<sub>D</sub></div>' +
      '<div class="eq">Source follower: A<sub>v</sub> = g<sub>m</sub>R<sub>L</sub>′ / (1 + g<sub>m</sub>R<sub>L</sub>′), R<sub>out</sub> = R<sub>S</sub> ∥ (1/g<sub>m</sub>), with R<sub>L</sub>′ = R<sub>S</sub> ∥ R<sub>L</sub></div>' +
      '<div class="eq">Common gate: A<sub>v</sub> = g<sub>m</sub>(R<sub>D</sub> ∥ R<sub>L</sub>), R<sub>in</sub> = R<sub>S</sub> ∥ (1/g<sub>m</sub>), R<sub>out</sub> ≈ R<sub>D</sub></div>' +
      '<p>Mid-band, body effect ignored. r<sub>o</sub> is included for the common source when R<sub>S</sub> is bypassed and for the follower; it is neglected otherwise. Enter 0 for a resistor that is not fitted.</p>'
  });

  add({
    id: 'sd-mosfet-switch', cat: SD,
    title: 'MOSFET switching losses',
    desc: 'Conduction, switching, and gate-drive losses of a power MOSFET, with gate current and a rough switching-time estimate.',
    keys: 'rds on conduction loss switching loss gate charge gate driver gate resistor power mosfet',
    inputs: [
      { k: 'V', label: 'Switched (bus) voltage', q: 'V', d: 24 },
      { k: 'I', label: 'Current while on', q: 'I', d: 5 },
      { k: 'Rds', label: 'R<sub>DS(on)</sub> at operating temperature', q: 'R', d: 0.05 },
      { k: 'D', label: 'Duty cycle (on time)', d: 50, unit: '%' },
      { k: 'f', label: 'Switching frequency', q: 'f', d: 100000 },
      { k: 'tr', label: 'Turn-on transition time', q: 't', d: 2e-8 },
      { k: 'tf', label: 'Turn-off transition time', q: 't', d: 2e-8 },
      { k: 'Qg', label: 'Total gate charge Q<sub>g</sub>', q: 'Qc', d: 3e-8 },
      { k: 'Vg', label: 'Gate drive voltage', q: 'V', d: 10 },
      { k: 'Rg', label: 'Total gate resistance', q: 'R', d: 10 }
    ],
    compute: function (v) {
      if (!(v.V > 0 && v.I > 0 && v.f > 0 && v.Vg > 0 && v.Rg > 0) || v.Rds < 0 || v.tr < 0 || v.tf < 0 || v.Qg < 0) return { warn: 'Voltage, current, frequency, gate voltage, and gate resistance must be greater than zero.' };
      if (!(v.D >= 0 && v.D <= 100)) return { warn: 'The duty cycle must be between 0 and 100%.' };
      const Pc = v.I * v.I * v.Rds * v.D / 100, Ps = 0.5 * v.V * v.I * (v.tr + v.tf) * v.f, Pg = v.Qg * v.Vg * v.f;
      return { out: [
        { l: 'Conduction loss I²R<sub>DS(on)</sub>D', v: Pc, q: 'P' },
        { l: 'Switching loss ½VI(t<sub>r</sub> + t<sub>f</sub>)f', v: Ps, q: 'P' },
        { l: 'Total loss in the MOSFET', v: Pc + Ps, q: 'P', hi: 1 },
        { l: 'Gate-drive power Q<sub>g</sub>V<sub>g</sub>f (lost in the driver and gate resistor)', v: Pg, q: 'P' },
        { l: 'Average gate-drive current Q<sub>g</sub>f', v: v.Qg * v.f, q: 'I' },
        { l: 'Peak gate current V<sub>g</sub>/R<sub>g</sub>', v: v.Vg / v.Rg, q: 'I' },
        { l: 'Rough gate charge time Q<sub>g</sub>R<sub>g</sub>/V<sub>g</sub>', v: v.Qg * v.Rg / v.Vg, q: 't' },
        { l: 'On-state voltage drop', v: v.I * v.Rds, q: 'V' }
      ] };
    },
    formula:
      '<div class="eq">P<sub>cond</sub> = I²·R<sub>DS(on)</sub>·D</div>' +
      '<div class="eq">P<sub>sw</sub> ≈ ½·V·I·(t<sub>r</sub> + t<sub>f</sub>)·f<sub>sw</sub></div>' +
      '<div class="eq">P<sub>gate</sub> = Q<sub>g</sub>·V<sub>g</sub>·f<sub>sw</sub></div>' +
      '<p>The switching-loss formula assumes linear voltage and current transitions with a clamped inductive load, and it leaves out output-capacitance and diode reverse-recovery losses. The gate charge time Q<sub>g</sub>R<sub>g</sub>/V<sub>g</sub> uses the peak gate current, so it is a rough lower bound; the real transition is set by the Miller plateau. R<sub>DS(on)</sub> rises with temperature, typically by 50% or more at 100°C, so use the hot value.</p>'
  });

  add({
    id: 'sd-mirror', cat: SD,
    title: 'BJT current mirror',
    desc: 'Output current of a basic two-transistor mirror, including the errors from finite β and the Early effect.',
    keys: 'current source reference current matched transistors early voltage output resistance',
    inputs: [
      { k: 'Vcc', label: 'Supply feeding the reference resistor', q: 'V', d: 5 },
      { k: 'R', label: 'Reference resistor', q: 'R', d: 4300 },
      { k: 'Vbe', label: 'V<sub>BE</sub>', q: 'V', d: 0.7 },
      { k: 'beta', label: 'Current gain β', d: 100, unit: '' },
      { k: 'VA', label: 'Early voltage V<sub>A</sub> (0 to ignore)', q: 'V', d: 50 },
      { k: 'Vo', label: 'Voltage at the output collector', q: 'V', d: 2 }
    ],
    compute: function (v) {
      if (!(v.R > 0 && v.beta > 0 && v.Vcc > v.Vbe) || v.VA < 0) return { warn: 'The supply must exceed V<sub>BE</sub>, and R and β must be greater than zero.' };
      const Iref = (v.Vcc - v.Vbe) / v.R, Ib = Iref / (1 + 2 / v.beta);
      const Io = Ib * (v.VA > 0 ? 1 + (v.Vo - v.Vbe) / v.VA : 1);
      const out = [
        { l: 'Reference current I<sub>REF</sub>', v: Iref, q: 'I' },
        { l: 'Output current with finite β only', v: Ib, q: 'I' },
        { l: 'Output current I<sub>O</sub>', v: Io, q: 'I', hi: 1 },
        { l: 'Error relative to I<sub>REF</sub>', v: 100 * (Io - Iref) / Iref, unit: '%' }
      ];
      if (v.VA > 0) out.push({ l: 'Output resistance r<sub>o</sub> = V<sub>A</sub>/I<sub>O</sub>', v: v.VA / Io, q: 'R' });
      const res = { out: out };
      if (v.Vo < 0.3) res.warn = 'The output transistor needs roughly 0.3 V or more across it to stay out of saturation.';
      return res;
    },
    formula:
      '<div class="eq">I<sub>REF</sub> = (V<sub>CC</sub> − V<sub>BE</sub>) / R</div>' +
      '<div class="eq">I<sub>O</sub> = I<sub>REF</sub> / (1 + 2/β) × [1 + (V<sub>O</sub> − V<sub>BE</sub>) / V<sub>A</sub>]</div>' +
      '<p>Two matched transistors at the same temperature. The Early-effect term is the usual first-order correction, taking the reference transistor at V<sub>CE</sub> = V<sub>BE</sub>.</p>'
  });

  add({
    id: 'sd-diffpair', cat: SD,
    title: 'BJT differential pair',
    desc: 'Differential gain, common-mode gain, CMRR, and input resistance of a resistively loaded differential pair.',
    keys: 'long tailed pair differential amplifier common mode rejection ratio tail current',
    inputs: [
      { k: 'I', label: 'Tail current I<sub>EE</sub>', q: 'I', d: 0.001 },
      { k: 'RC', label: 'Collector resistor R<sub>C</sub> (each side)', q: 'R', d: 10000 },
      { k: 'REE', label: 'Tail source output resistance R<sub>EE</sub>', q: 'R', d: 100000 },
      { k: 'beta', label: 'Current gain β', d: 100, unit: '' },
      { k: 'T', label: 'Temperature', d: 27, unit: '°C' }
    ],
    compute: function (v) {
      if (!(v.I > 0 && v.RC > 0 && v.REE > 0 && v.beta > 0)) return { warn: 'All inputs must be greater than zero.' };
      const VT = vt(v.T), gm = v.I / 2 / VT, rpi = v.beta / gm;
      const Ad = gm * v.RC, Ase = Ad / 2, Acm = -v.RC / (2 * v.REE), cmrr = Math.abs(Ase / Acm);
      return { out: [
        { l: 'g<sub>m</sub> of each transistor', v: gm * 1000, unit: 'mA/V' },
        { l: 'Differential gain, output taken between the collectors', v: Ad, unit: 'V/V', hi: 1 },
        { l: 'Differential gain, single-ended output', v: Ase, unit: 'V/V' },
        { l: 'Common-mode gain, single-ended output', v: Acm, unit: 'V/V' },
        { l: 'CMRR (single-ended output)', v: cmrr, unit: '' },
        { l: 'CMRR in decibels', v: dB(cmrr), unit: 'dB', hi: 1 },
        { l: 'Differential input resistance 2r<sub>π</sub>', v: 2 * rpi, q: 'R' },
        { l: 'Linear input range, about ±V<sub>T</sub>', v: VT, q: 'V' }
      ] };
    },
    formula:
      '<div class="eq">g<sub>m</sub> = (I<sub>EE</sub>/2) / V<sub>T</sub>, A<sub>d</sub> = g<sub>m</sub>R<sub>C</sub> (differential output), g<sub>m</sub>R<sub>C</sub>/2 (single-ended)</div>' +
      '<div class="eq">A<sub>cm</sub> ≈ −R<sub>C</sub> / (2R<sub>EE</sub>), CMRR = |A<sub>d,se</sub> / A<sub>cm</sub>| = g<sub>m</sub>R<sub>EE</sub></div>' +
      '<p>Matched transistors and resistors, r<sub>o</sub> ignored. With perfectly matched halves and a differential output the common-mode gain is zero; the figure here is for a single-ended output.</p>'
  });

  add({
    id: 'sd-darlington', cat: SD,
    title: 'Darlington pair',
    desc: 'Overall current gain, base current needed, and voltage drops of a Darlington pair.',
    keys: 'darlington compound transistor current gain beta',
    inputs: [
      { k: 'b1', label: 'β of the first transistor', d: 100, unit: '' },
      { k: 'b2', label: 'β of the second (output) transistor', d: 100, unit: '' },
      { k: 'IC', label: 'Load current', q: 'I', d: 1 },
      { k: 'Vbe', label: 'V<sub>BE</sub> of each transistor', q: 'V', d: 0.7 },
      { k: 'Vsat', label: 'V<sub>CE(sat)</sub> of the first transistor', q: 'V', d: 0.2 }
    ],
    compute: function (v) {
      if (!(v.b1 > 0 && v.b2 > 0 && v.IC > 0)) return { warn: 'Both β values and the load current must be greater than zero.' };
      const b = v.b1 * v.b2 + v.b1 + v.b2, von = v.Vbe + v.Vsat;
      return { out: [
        { l: 'Overall current gain β₁β₂ + β₁ + β₂', v: b, unit: '', hi: 1 },
        { l: 'Base current needed for the load', v: v.IC / b, q: 'I', hi: 1 },
        { l: 'Input voltage 2V<sub>BE</sub>', v: 2 * v.Vbe, q: 'V' },
        { l: 'Minimum on-state voltage V<sub>BE</sub> + V<sub>CE(sat)</sub>', v: von, q: 'V' },
        { l: 'On-state dissipation', v: von * v.IC, q: 'P' }
      ] };
    },
    formula:
      '<div class="eq">β = β₁β₂ + β₁ + β₂ ≈ β₁β₂</div>' +
      '<div class="eq">V<sub>BE,total</sub> = 2V<sub>BE</sub>, V<sub>CE(on)</sub> ≈ V<sub>BE</sub> + V<sub>CE(sat)1</sub></div>' +
      '<p>The output transistor cannot saturate, so the pair drops close to a volt when on. β falls at high current, so use the datasheet h<sub>FE</sub> at your load current.</p>'
  });

  add({
    id: 'sd-thermal', cat: SD,
    title: 'Junction temperature',
    desc: 'Junction temperature of a transistor, diode, or regulator from its power and thermal resistances, and the most power it can handle.',
    keys: 'thermal resistance theta ja jc heat sink junction temperature derating',
    inputs: [
      { k: 'mount', label: 'Mounting', options: [['ja', 'No heat sink (junction to ambient)'], ['hs', 'With a heat sink']] },
      { k: 'P', label: 'Power dissipated', q: 'P', d: 1 },
      { k: 'Ta', label: 'Ambient temperature', d: 25, unit: '°C' },
      { k: 'Tjm', label: 'Maximum junction temperature', d: 150, unit: '°C' },
      { k: 'tja', label: 'θ<sub>JA</sub> junction to ambient', d: 62, unit: '°C/W', show: function (v) { return v.mount === 'ja'; } },
      { k: 'tjc', label: 'θ<sub>JC</sub> junction to case', d: 1.5, unit: '°C/W', show: function (v) { return v.mount === 'hs'; } },
      { k: 'tcs', label: 'θ<sub>CS</sub> case to sink', d: 0.5, unit: '°C/W', show: function (v) { return v.mount === 'hs'; } },
      { k: 'tsa', label: 'θ<sub>SA</sub> sink to ambient', d: 10, unit: '°C/W', show: function (v) { return v.mount === 'hs'; } }
    ],
    compute: function (v) {
      const th = v.mount === 'ja' ? v.tja : v.tjc + v.tcs + v.tsa;
      if (!(th > 0) || v.P < 0) return { warn: 'Thermal resistance must be greater than zero and power cannot be negative.' };
      const Tj = v.Ta + v.P * th;
      const out = [
        { l: 'Total thermal resistance junction to ambient', v: th, unit: '°C/W' },
        { l: 'Junction temperature', v: Tj, unit: '°C', hi: 1 },
        { l: 'Margin to the maximum', v: v.Tjm - Tj, unit: '°C' },
        { l: 'Maximum power at this ambient', v: Math.max(0, (v.Tjm - v.Ta) / th), q: 'P', hi: 1 }
      ];
      if (v.mount === 'hs') out.push({ l: 'Case temperature', v: Tj - v.P * v.tjc, unit: '°C' }, { l: 'Heat sink temperature', v: v.Ta + v.P * v.tsa, unit: '°C' });
      const res = { out: out };
      if (Tj > v.Tjm) res.warn = 'The junction temperature is above the maximum. Reduce the power or the thermal resistance.';
      return res;
    },
    formula:
      '<div class="eq">T<sub>J</sub> = T<sub>A</sub> + P·θ<sub>JA</sub>, or with a heat sink θ<sub>JA</sub> = θ<sub>JC</sub> + θ<sub>CS</sub> + θ<sub>SA</sub></div>' +
      '<div class="eq">P<sub>max</sub> = (T<sub>J,max</sub> − T<sub>A</sub>) / θ<sub>JA</sub></div>' +
      '<p>Steady state. θ values come from the datasheet; the default θ<sub>JA</sub> of 62°C/W is typical of a TO-220 in free air. Leave margin below T<sub>J,max</sub> for reliability.</p>'
  });

  add({
    id: 'sd-pn', cat: SD,
    title: 'PN junction: built-in potential and depletion width',
    desc: 'Built-in potential, depletion width on each side, junction capacitance per unit area, and peak field of an abrupt PN junction.',
    keys: 'semiconductor depletion region doping contact potential junction capacitance space charge',
    inputs: [
      { k: 'NA', label: 'Acceptor doping N<sub>A</sub> (p side)', d: 1e17, unit: 'cm⁻³' },
      { k: 'ND', label: 'Donor doping N<sub>D</sub> (n side)', d: 1e16, unit: 'cm⁻³' },
      { k: 'ni', label: 'Intrinsic carrier concentration n<sub>i</sub>', d: 1.5e10, unit: 'cm⁻³' },
      { k: 'er', label: 'Relative permittivity ε<sub>r</sub>', d: 11.7, unit: '' },
      { k: 'VR', label: 'Reverse bias V<sub>R</sub>', q: 'V', d: 0 },
      { k: 'T', label: 'Temperature', d: 27, unit: '°C' }
    ],
    compute: function (v) {
      if (!(v.NA > 0 && v.ND > 0 && v.ni > 0 && v.er > 0)) return { warn: 'Doping levels, n<sub>i</sub>, and ε<sub>r</sub> must be greater than zero.' };
      const VT = vt(v.T), Vbi = VT * Math.log(v.NA * v.ND / (v.ni * v.ni));
      if (!(Vbi + v.VR > 0)) return { warn: 'The total barrier V<sub>bi</sub> + V<sub>R</sub> must be positive. Use a smaller forward bias (negative V<sub>R</sub>).' };
      const es = v.er * EPS0, NA = v.NA * 1e6, ND = v.ND * 1e6;
      const W = Math.sqrt(2 * es * (Vbi + v.VR) / QE * (1 / NA + 1 / ND));
      return { out: [
        { l: 'Thermal voltage V<sub>T</sub>', v: VT, q: 'V' },
        { l: 'Built-in potential V<sub>bi</sub>', v: Vbi, q: 'V', hi: 1 },
        { l: 'Depletion width W', v: W, q: 'len', hi: 1 },
        { l: 'Extent into the n side x<sub>n</sub>', v: W * NA / (NA + ND), q: 'len' },
        { l: 'Extent into the p side x<sub>p</sub>', v: W * ND / (NA + ND), q: 'len' },
        { l: 'Junction capacitance per area ε<sub>s</sub>/W', v: es / W * 1e9 * 1e-4, unit: 'nF/cm²' },
        { l: 'Peak electric field 2(V<sub>bi</sub> + V<sub>R</sub>)/W', v: 2 * (Vbi + v.VR) / W / 100, unit: 'V/cm' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>bi</sub> = V<sub>T</sub>·ln(N<sub>A</sub>N<sub>D</sub> / n<sub>i</sub>²)</div>' +
      '<div class="eq">W = √[ (2ε<sub>s</sub>/q)(V<sub>bi</sub> + V<sub>R</sub>)(1/N<sub>A</sub> + 1/N<sub>D</sub>) ], x<sub>n</sub> = W·N<sub>A</sub>/(N<sub>A</sub> + N<sub>D</sub>)</div>' +
      '<div class="eq">C<sub>j</sub>/A = ε<sub>s</sub>/W, E<sub>max</sub> = 2(V<sub>bi</sub> + V<sub>R</sub>)/W</div>' +
      '<p>Abrupt junction with the depletion approximation. n<sub>i</sub> changes strongly with temperature and textbooks quote 1.0 to 1.5 × 10¹⁰ cm⁻³ for silicon at 300 K, so enter the value your course uses for the temperature you set. ε<sub>r</sub> = 11.7 is silicon.</p>'
  });

  add({
    id: 'sd-conductivity', cat: SD,
    title: 'Semiconductor conductivity and resistivity',
    desc: 'Conductivity, resistivity, and sheet resistance from carrier concentrations and mobilities.',
    keys: 'resistivity mobility carrier concentration doping drift sheet resistance silicon',
    inputs: [
      { k: 'n', label: 'Electron concentration n', d: 1e16, unit: 'cm⁻³' },
      { k: 'p', label: 'Hole concentration p', d: 2.25e4, unit: 'cm⁻³' },
      { k: 'mun', label: 'Electron mobility µ<sub>n</sub>', d: 1350, unit: 'cm²/V·s' },
      { k: 'mup', label: 'Hole mobility µ<sub>p</sub>', d: 480, unit: 'cm²/V·s' },
      { k: 't', label: 'Layer thickness (for sheet resistance)', q: 'len', d: 1e-6 }
    ],
    compute: function (v) {
      if (v.n < 0 || v.p < 0 || !(v.mun > 0 && v.mup > 0) || !(v.t > 0)) return { warn: 'Concentrations cannot be negative, and mobilities and thickness must be greater than zero.' };
      const s = QE * (v.n * v.mun + v.p * v.mup);
      if (!(s > 0)) return { warn: 'Enter a carrier concentration greater than zero.' };
      return { out: [
        { l: 'Conductivity σ', v: s, unit: 'S/cm', hi: 1 },
        { l: 'Resistivity ρ = 1/σ', v: 1 / s, unit: 'Ω·cm', hi: 1 },
        { l: 'Sheet resistance ρ/t', v: 1 / s / (v.t * 100), unit: 'Ω per square' },
        { l: 'Product n·p (equals n<sub>i</sub>² at equilibrium)', v: v.n * v.p, unit: 'cm⁻⁶' }
      ] };
    },
    formula:
      '<div class="eq">σ = q(nµ<sub>n</sub> + pµ<sub>p</sub>), ρ = 1/σ, R<sub>sheet</sub> = ρ/t</div>' +
      '<p>At equilibrium n·p = n<sub>i</sub>², so for n-type material with N<sub>D</sub> ≫ n<sub>i</sub>, n ≈ N<sub>D</sub> and p ≈ n<sub>i</sub>²/N<sub>D</sub>. The default mobilities are the commonly quoted values for lightly doped silicon at 300 K. Mobility falls as doping rises, so use your textbook chart for heavily doped material.</p>'
  });

  // =====================================================================
  // Power electronics
  // =====================================================================

  const rippleInputs = [
    { k: 'f', label: 'Switching frequency', q: 'f', d: 500000 },
    { k: 'r', label: 'Inductor ripple current, peak to peak, as a share of its average', d: 30, unit: '%' },
    { k: 'dV', label: 'Output ripple voltage target, peak to peak', q: 'V', d: 0.05 },
    { k: 'esr', label: 'Output capacitor ESR', q: 'R', d: 0.02 }
  ];

  add({
    id: 'pe-buck', cat: PE,
    title: 'Buck converter',
    desc: 'Duty cycle, inductor and output capacitor sizing, and peak and RMS currents for a step-down converter in continuous conduction.',
    keys: 'step down dc-dc switching regulator inductor ripple duty cycle ccm dcm',
    inputs: [
      { k: 'Vin', label: 'Input voltage', q: 'V', d: 12 },
      { k: 'Vo', label: 'Output voltage', q: 'V', d: 5 },
      { k: 'Io', label: 'Output current', q: 'I', d: 2 }
    ].concat(rippleInputs),
    compute: function (v) {
      if (!(v.Vin > 0 && v.Vo > 0 && v.Io > 0 && v.f > 0 && v.r > 0 && v.dV > 0) || v.esr < 0) return { warn: 'Voltages, current, frequency, and ripple targets must be greater than zero.' };
      if (!(v.Vo < v.Vin)) return { warn: 'A buck converter needs the output voltage below the input voltage.' };
      const D = v.Vo / v.Vin, dI = v.r / 100 * v.Io, L = v.Vo * (1 - D) / (v.f * dI);
      const Irms = Math.sqrt(v.Io * v.Io + dI * dI / 12);
      const res = { out: [
        { l: 'Duty cycle D = V<sub>out</sub>/V<sub>in</sub>', v: D * 100, unit: '%', hi: 1 },
        { l: 'Inductor ripple current ΔI<sub>L</sub>', v: dI, q: 'I' },
        { l: 'Inductance', v: L, q: 'L', hi: 1 },
        { l: 'Inductor peak current', v: v.Io + dI / 2, q: 'I' },
        { l: 'Inductor RMS current', v: Irms, q: 'I' },
        { l: 'Output capacitance for the ripple target (ideal capacitor)', v: dI / (8 * v.f * v.dV), q: 'C', hi: 1 },
        { l: 'Ripple from ESR alone, ΔI<sub>L</sub>·ESR', v: dI * v.esr, q: 'V' },
        { l: 'Largest ESR that meets the target by itself', v: v.dV / dI, q: 'R' },
        { l: 'Switch RMS current', v: Irms * Math.sqrt(D), q: 'I' },
        { l: 'Diode (or low-side switch) average current', v: v.Io * (1 - D), q: 'I' },
        { l: 'Input capacitor RMS current (approximate)', v: v.Io * Math.sqrt(D * (1 - D)), q: 'I' },
        { l: 'Load current at the CCM/DCM boundary', v: dI / 2, q: 'I' }
      ] };
      if (dI * v.esr > v.dV) res.warn = 'The ESR ripple alone exceeds the target. Use a capacitor with lower ESR or reduce the inductor ripple.';
      return res;
    },
    formula:
      '<div class="eq">D = V<sub>out</sub>/V<sub>in</sub>, L = V<sub>out</sub>(1 − D) / (f<sub>sw</sub>·ΔI<sub>L</sub>)</div>' +
      '<div class="eq">C<sub>out</sub> = ΔI<sub>L</sub> / (8·f<sub>sw</sub>·ΔV<sub>out</sub>), ΔV<sub>ESR</sub> = ΔI<sub>L</sub>·ESR</div>' +
      '<div class="eq">I<sub>L,peak</sub> = I<sub>out</sub> + ΔI<sub>L</sub>/2, I<sub>L,rms</sub> = √(I<sub>out</sub>² + ΔI<sub>L</sub>²/12)</div>' +
      '<p>Ideal lossless converter in continuous conduction (CCM). The converter enters discontinuous conduction when the load falls below ΔI<sub>L</sub>/2. The capacitive and ESR ripple components are out of phase, so their sum is an upper bound. A ripple share of 20 to 40% is the usual starting point.</p>'
  });

  add({
    id: 'pe-boost', cat: PE,
    title: 'Boost converter',
    desc: 'Duty cycle, inductor and output capacitor sizing, and peak currents for a step-up converter in continuous conduction.',
    keys: 'step up dc-dc switching regulator inductor ripple duty cycle ccm dcm',
    inputs: [
      { k: 'Vin', label: 'Input voltage', q: 'V', d: 5 },
      { k: 'Vo', label: 'Output voltage', q: 'V', d: 12 },
      { k: 'Io', label: 'Output current', q: 'I', d: 0.5 }
    ].concat(rippleInputs),
    compute: function (v) {
      if (!(v.Vin > 0 && v.Vo > 0 && v.Io > 0 && v.f > 0 && v.r > 0 && v.dV > 0) || v.esr < 0) return { warn: 'Voltages, current, frequency, and ripple targets must be greater than zero.' };
      if (!(v.Vo > v.Vin)) return { warn: 'A boost converter needs the output voltage above the input voltage.' };
      const D = 1 - v.Vin / v.Vo, IL = v.Io / (1 - D), dI = v.r / 100 * IL, L = v.Vin * D / (v.f * dI);
      const Irms = Math.sqrt(IL * IL + dI * dI / 12), Ipk = IL + dI / 2;
      return { out: [
        { l: 'Duty cycle D = 1 − V<sub>in</sub>/V<sub>out</sub>', v: D * 100, unit: '%', hi: 1 },
        { l: 'Average inductor (input) current', v: IL, q: 'I' },
        { l: 'Inductor ripple current ΔI<sub>L</sub>', v: dI, q: 'I' },
        { l: 'Inductance', v: L, q: 'L', hi: 1 },
        { l: 'Inductor and switch peak current', v: Ipk, q: 'I' },
        { l: 'Inductor RMS current', v: Irms, q: 'I' },
        { l: 'Output capacitance for the ripple target (ideal capacitor)', v: v.Io * D / (v.f * v.dV), q: 'C', hi: 1 },
        { l: 'Ripple step from ESR, I<sub>peak</sub>·ESR', v: Ipk * v.esr, q: 'V' },
        { l: 'Switch RMS current', v: Irms * Math.sqrt(D), q: 'I' },
        { l: 'Diode average current', v: v.Io, q: 'I' },
        { l: 'Switch and diode voltage stress', v: v.Vo, q: 'V' },
        { l: 'Load current at the CCM/DCM boundary', v: dI * (1 - D) / 2, q: 'I' }
      ] };
    },
    formula:
      '<div class="eq">D = 1 − V<sub>in</sub>/V<sub>out</sub>, I<sub>L</sub> = I<sub>out</sub> / (1 − D)</div>' +
      '<div class="eq">L = V<sub>in</sub>·D / (f<sub>sw</sub>·ΔI<sub>L</sub>), C<sub>out</sub> = I<sub>out</sub>·D / (f<sub>sw</sub>·ΔV<sub>out</sub>)</div>' +
      '<p>Ideal lossless converter in continuous conduction. Real duty cycle is a little higher because of switch, diode, and inductor losses. The output capacitor supplies the whole load during the on time, and its ESR sees the full inductor peak current as a step.</p>'
  });

  add({
    id: 'pe-buckboost', cat: PE,
    title: 'Inverting buck-boost converter',
    desc: 'Duty cycle, inductor and capacitor sizing, and voltage stress for the inverting buck-boost topology in continuous conduction.',
    keys: 'inverting negative output dc-dc switching regulator duty cycle',
    inputs: [
      { k: 'Vin', label: 'Input voltage', q: 'V', d: 12 },
      { k: 'Vo', label: 'Output voltage magnitude |V<sub>out</sub>|', q: 'V', d: 5 },
      { k: 'Io', label: 'Output current', q: 'I', d: 1 }
    ].concat(rippleInputs),
    compute: function (v) {
      if (!(v.Vin > 0 && v.Vo > 0 && v.Io > 0 && v.f > 0 && v.r > 0 && v.dV > 0) || v.esr < 0) return { warn: 'Voltages, current, frequency, and ripple targets must be greater than zero.' };
      const D = v.Vo / (v.Vin + v.Vo), IL = v.Io / (1 - D), dI = v.r / 100 * IL, L = v.Vin * D / (v.f * dI), Ipk = IL + dI / 2;
      return { out: [
        { l: 'Duty cycle D = |V<sub>out</sub>| / (V<sub>in</sub> + |V<sub>out</sub>|)', v: D * 100, unit: '%', hi: 1 },
        { l: 'Average inductor current', v: IL, q: 'I' },
        { l: 'Inductor ripple current ΔI<sub>L</sub>', v: dI, q: 'I' },
        { l: 'Inductance', v: L, q: 'L', hi: 1 },
        { l: 'Inductor and switch peak current', v: Ipk, q: 'I' },
        { l: 'Output capacitance for the ripple target (ideal capacitor)', v: v.Io * D / (v.f * v.dV), q: 'C', hi: 1 },
        { l: 'Ripple step from ESR, I<sub>peak</sub>·ESR', v: Ipk * v.esr, q: 'V' },
        { l: 'Average input current', v: IL * D, q: 'I' },
        { l: 'Switch and diode voltage stress V<sub>in</sub> + |V<sub>out</sub>|', v: v.Vin + v.Vo, q: 'V' },
        { l: 'Load current at the CCM/DCM boundary', v: dI * (1 - D) / 2, q: 'I' }
      ], note: 'The output is negative with respect to the input ground.' };
    },
    formula:
      '<div class="eq">|V<sub>out</sub>| / V<sub>in</sub> = D / (1 − D), so D = |V<sub>out</sub>| / (V<sub>in</sub> + |V<sub>out</sub>|)</div>' +
      '<div class="eq">I<sub>L</sub> = I<sub>out</sub> / (1 − D), L = V<sub>in</sub>·D / (f<sub>sw</sub>·ΔI<sub>L</sub>), C<sub>out</sub> = I<sub>out</sub>·D / (f<sub>sw</sub>·ΔV<sub>out</sub>)</div>' +
      '<p>Ideal lossless converter in continuous conduction. The inductor carries the sum of the input and output currents, so it is larger than in a buck or boost at the same power.</p>'
  });

  add({
    id: 'pe-flyback', cat: PE,
    title: 'Flyback converter',
    desc: 'Turns ratio, primary inductance, peak currents, and switch and diode voltage stress for a flyback converter.',
    keys: 'isolated dc-dc transformer coupled inductor turns ratio magnetizing inductance smps',
    inputs: [
      { k: 'Vmin', label: 'Minimum input voltage', q: 'V', d: 24 },
      { k: 'Vmax', label: 'Maximum input voltage', q: 'V', d: 36 },
      { k: 'Vo', label: 'Output voltage', q: 'V', d: 5 },
      { k: 'Io', label: 'Output current', q: 'I', d: 2 },
      { k: 'Vd', label: 'Output diode drop', q: 'V', d: 0.5 },
      { k: 'f', label: 'Switching frequency', q: 'f', d: 100000 },
      { k: 'D', label: 'Maximum duty cycle (at minimum input)', d: 45, unit: '%' },
      { k: 'eff', label: 'Estimated efficiency', d: 85, unit: '%' },
      { k: 'r', label: 'Primary ripple current as a share of its on-time average (200% = DCM boundary)', d: 60, unit: '%' }
    ],
    compute: function (v) {
      if (!(v.Vmin > 0 && v.Vmax >= v.Vmin && v.Vo > 0 && v.Io > 0 && v.f > 0) || v.Vd < 0) return { warn: 'Voltages, current, and frequency must be greater than zero, and the maximum input must be at least the minimum.' };
      if (!(v.D > 0 && v.D < 100 && v.eff > 0 && v.eff <= 100 && v.r > 0 && v.r <= 200)) return { warn: 'Duty cycle must be between 0 and 100%, efficiency between 0 and 100%, and the ripple share between 0 and 200%.' };
      const D = v.D / 100, n = v.Vmin * D / ((v.Vo + v.Vd) * (1 - D));
      const Pin = v.Vo * v.Io / (v.eff / 100), Ion = Pin / (v.Vmin * D), dI = v.r / 100 * Ion;
      const Lp = v.Vmin * D / (v.f * dI), Ipk = Ion + dI / 2;
      return { out: [
        { l: 'Turns ratio N<sub>p</sub>/N<sub>s</sub>', v: n, unit: '', hi: 1 },
        { l: 'Input power', v: Pin, q: 'P' },
        { l: 'Primary current averaged over the on time', v: Ion, q: 'I' },
        { l: 'Primary ripple current ΔI', v: dI, q: 'I' },
        { l: 'Primary (magnetizing) inductance', v: Lp, q: 'L', hi: 1 },
        { l: 'Primary peak current', v: Ipk, q: 'I', hi: 1 },
        { l: 'Primary RMS current', v: Math.sqrt(D * (Ion * Ion + dI * dI / 12)), q: 'I' },
        { l: 'Secondary peak current', v: n * Ipk, q: 'I' },
        { l: 'Reflected output voltage n(V<sub>out</sub> + V<sub>D</sub>)', v: n * (v.Vo + v.Vd), q: 'V' },
        { l: 'Switch voltage stress, before the leakage spike', v: v.Vmax + n * (v.Vo + v.Vd), q: 'V' },
        { l: 'Output diode reverse voltage', v: v.Vo + v.Vmax / n, q: 'V' },
        { l: 'Mode at minimum input and full load', t: v.r < 200 ? 'Continuous conduction' : 'Boundary of discontinuous conduction' }
      ], note: 'Leakage inductance adds a spike on top of the switch stress shown. Allow 30% or more margin and fit a clamp or snubber.' };
    },
    formula:
      '<div class="eq">N<sub>p</sub>/N<sub>s</sub> = V<sub>in,min</sub>·D / [(V<sub>out</sub> + V<sub>D</sub>)(1 − D)]</div>' +
      '<div class="eq">I<sub>on,avg</sub> = P<sub>in</sub> / (V<sub>in,min</sub>·D), L<sub>p</sub> = V<sub>in,min</sub>·D / (f<sub>sw</sub>·ΔI), I<sub>peak</sub> = I<sub>on,avg</sub> + ΔI/2</div>' +
      '<div class="eq">V<sub>switch</sub> = V<sub>in,max</sub> + n(V<sub>out</sub> + V<sub>D</sub>), V<sub>diode</sub> = V<sub>out</sub> + V<sub>in,max</sub>/n</div>' +
      '<p>Designed at minimum input, where the duty cycle and currents are highest. A ripple share of 200% means the primary current just returns to zero each cycle. Single output, losses lumped into the efficiency figure.</p>'
  });

  add({
    id: 'pe-forward', cat: PE,
    title: 'Forward converter',
    desc: 'Turns ratio, duty cycle range, output inductor, and switch stress for a single-switch forward converter with a reset winding.',
    keys: 'isolated dc-dc transformer buck derived reset winding smps',
    inputs: [
      { k: 'Vmin', label: 'Minimum input voltage', q: 'V', d: 36 },
      { k: 'Vmax', label: 'Maximum input voltage', q: 'V', d: 72 },
      { k: 'Vo', label: 'Output voltage', q: 'V', d: 5 },
      { k: 'Io', label: 'Output current', q: 'I', d: 10 },
      { k: 'Vd', label: 'Rectifier diode drop', q: 'V', d: 0.5 },
      { k: 'f', label: 'Switching frequency', q: 'f', d: 100000 },
      { k: 'D', label: 'Maximum duty cycle (at minimum input)', d: 45, unit: '%' },
      { k: 'r', label: 'Inductor ripple current, peak to peak, as a share of the output current', d: 30, unit: '%' }
    ],
    compute: function (v) {
      if (!(v.Vmin > 0 && v.Vmax >= v.Vmin && v.Vo > 0 && v.Io > 0 && v.f > 0 && v.r > 0) || v.Vd < 0) return { warn: 'Voltages, current, frequency, and ripple must be greater than zero, and the maximum input must be at least the minimum.' };
      if (!(v.D > 0 && v.D <= 50)) return { warn: 'With a 1:1 reset winding the duty cycle must stay at or below 50% so the core can reset.' };
      const Dm = v.D / 100, Vx = v.Vo + v.Vd, ns = Vx / (v.Vmin * Dm), Dmin = Vx / (v.Vmax * ns), dI = v.r / 100 * v.Io;
      return { out: [
        { l: 'Turns ratio N<sub>s</sub>/N<sub>p</sub>', v: ns, unit: '', hi: 1 },
        { l: 'Turns ratio N<sub>p</sub>/N<sub>s</sub>', v: 1 / ns, unit: '' },
        { l: 'Duty cycle at minimum input', v: v.D, unit: '%' },
        { l: 'Duty cycle at maximum input', v: Dmin * 100, unit: '%' },
        { l: 'Output inductance (sized at maximum input)', v: Vx * (1 - Dmin) / (v.f * dI), q: 'L', hi: 1 },
        { l: 'Inductor peak current', v: v.Io + dI / 2, q: 'I' },
        { l: 'Primary peak current, reflected load only', v: ns * (v.Io + dI / 2), q: 'I' },
        { l: 'Switch voltage stress 2V<sub>in,max</sub>', v: 2 * v.Vmax, q: 'V' },
        { l: 'Peak secondary voltage', v: v.Vmax * ns, q: 'V' }
      ], note: 'The primary peak current shown leaves out the magnetizing current, which adds a small ramp.' };
    },
    formula:
      '<div class="eq">V<sub>out</sub> + V<sub>D</sub> = D·V<sub>in</sub>·N<sub>s</sub>/N<sub>p</sub></div>' +
      '<div class="eq">L = (V<sub>out</sub> + V<sub>D</sub>)(1 − D<sub>min</sub>) / (f<sub>sw</sub>·ΔI<sub>L</sub>)</div>' +
      '<p>Single-switch forward converter with a reset winding of the same turns as the primary, which limits the duty cycle to 50% and puts twice the input voltage across the switch. The output stage is a buck converter fed by the secondary, so the inductor ripple is largest at maximum input.</p>'
  });

  add({
    id: 'pe-linear', cat: PE,
    title: 'Linear regulator dissipation',
    desc: 'Power dissipated, efficiency, dropout headroom, and junction temperature of a linear regulator or LDO.',
    keys: 'ldo 7805 voltage regulator heat dissipation efficiency dropout',
    inputs: [
      { k: 'Vin', label: 'Input voltage', q: 'V', d: 12 },
      { k: 'Vo', label: 'Output voltage', q: 'V', d: 5 },
      { k: 'Io', label: 'Load current', q: 'I', d: 0.5 },
      { k: 'Iq', label: 'Quiescent (ground) current', q: 'I', d: 0.005 },
      { k: 'Vdo', label: 'Dropout voltage', q: 'V', d: 2 },
      { k: 'th', label: 'Thermal resistance junction to ambient', d: 50, unit: '°C/W' },
      { k: 'Ta', label: 'Ambient temperature', d: 25, unit: '°C' }
    ],
    compute: function (v) {
      if (!(v.Vin > 0 && v.Vo > 0 && v.Io >= 0 && v.Iq >= 0 && v.th >= 0)) return { warn: 'Voltages must be greater than zero and currents cannot be negative.' };
      const P = (v.Vin - v.Vo) * v.Io + v.Vin * v.Iq, head = v.Vin - v.Vo - v.Vdo;
      const res = { out: [
        { l: 'Power dissipated in the regulator', v: P, q: 'P', hi: 1 },
        { l: 'Efficiency', v: 100 * v.Vo * v.Io / (v.Vin * (v.Io + v.Iq)), unit: '%', hi: 1 },
        { l: 'Headroom above dropout', v: head, q: 'V' },
        { l: 'Minimum input voltage V<sub>out</sub> + V<sub>dropout</sub>', v: v.Vo + v.Vdo, q: 'V' },
        { l: 'Junction temperature', v: v.Ta + P * v.th, unit: '°C' }
      ] };
      const Tj = v.Ta + P * v.th;
      if (head < 0) res.warn = 'The input is below V<sub>out</sub> plus the dropout voltage, so the regulator cannot hold the output.';
      else if (Tj > 125) res.warn = 'The junction would reach ' + fmt(Tj) + ' °C, above the 125 °C limit of most regulators. Add a heat sink, lower the input voltage, or reduce the current.';
      return res;
    },
    formula:
      '<div class="eq">P = (V<sub>in</sub> − V<sub>out</sub>)·I<sub>out</sub> + V<sub>in</sub>·I<sub>Q</sub></div>' +
      '<div class="eq">η = V<sub>out</sub>·I<sub>out</sub> / [V<sub>in</sub>(I<sub>out</sub> + I<sub>Q</sub>)] ≈ V<sub>out</sub>/V<sub>in</sub></div>' +
      '<p>A classic 78xx regulator needs about 2 V of headroom; an LDO needs a few hundred millivolts or less. Take the dropout, quiescent current, and thermal resistance from the datasheet.</p>'
  });

  add({
    id: 'pe-lm317', cat: PE,
    title: 'Adjustable regulator resistors (LM317 type)',
    desc: 'Output voltage from the two programming resistors, or the resistor for a target voltage, for regulators with a 1.25 V reference.',
    keys: 'lm317 lm338 lt1086 adjustable voltage regulator feedback resistors current source',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['V', 'Output voltage from R₁ and R₂'], ['R', 'R₂ for a target output voltage']] },
      { k: 'R1', label: 'R₁ (output to adjust pin)', q: 'R', d: 240 },
      { k: 'R2', label: 'R₂ (adjust pin to ground)', q: 'R', d: 720, show: function (v) { return v.mode === 'V'; } },
      { k: 'Vt', label: 'Target output voltage', q: 'V', d: 5, show: function (v) { return v.mode === 'R'; } },
      { k: 'Vref', label: 'Reference voltage', q: 'V', d: 1.25 },
      { k: 'Iadj', label: 'Adjust pin current', q: 'I', d: 0.00005 }
    ],
    compute: function (v) {
      if (!(v.R1 > 0 && v.Vref > 0) || v.Iadj < 0) return { warn: 'R₁ and the reference voltage must be greater than zero.' };
      let R2, Vo;
      if (v.mode === 'V') { if (v.R2 < 0) return { warn: 'R₂ cannot be negative.' }; R2 = v.R2; Vo = v.Vref * (1 + R2 / v.R1) + v.Iadj * R2; }
      else {
        if (!(v.Vt >= v.Vref)) return { warn: 'The target voltage cannot be below the reference voltage.' };
        R2 = (v.Vt - v.Vref) / (v.Vref / v.R1 + v.Iadj); Vo = v.Vt;
      }
      return { out: [
        v.mode === 'V' ? { l: 'Output voltage', v: Vo, q: 'V', hi: 1 } : { l: 'R₂', v: R2, q: 'R', hi: 1 },
        { l: 'Output voltage ignoring the adjust current', v: v.Vref * (1 + R2 / v.R1), q: 'V' },
        { l: 'Current in R₁ (programming current)', v: v.Vref / v.R1, q: 'I' },
        { l: 'Power in R₂', v: Math.pow(Vo - v.Vref, 2) / (R2 || Infinity), q: 'P' },
        { l: 'As a current source with R₁ as the only resistor', v: v.Vref / v.R1, q: 'I' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>out</sub> = V<sub>ref</sub>(1 + R₂/R₁) + I<sub>adj</sub>·R₂</div>' +
      '<div class="eq">R₂ = (V<sub>out</sub> − V<sub>ref</sub>) / (V<sub>ref</sub>/R₁ + I<sub>adj</sub>)</div>' +
      '<p>V<sub>ref</sub> is nominally 1.25 V and the adjust current is typically about 50 µA for the LM317. Keep R₁ low enough (commonly 120 to 240 Ω) that the programming current meets the regulator minimum load. Constant-current use: connect a resistor R from output to adjust and take the load from the adjust node, giving I = V<sub>ref</sub>/R.</p>'
  });

  add({
    id: 'pe-heatsink', cat: PE,
    title: 'Heat sink sizing',
    desc: 'Required heat sink thermal resistance from the power dissipated and the junction, case, and ambient temperatures.',
    keys: 'thermal resistance theta sa junction case sink ambient cooling',
    inputs: [
      { k: 'P', label: 'Power dissipated', q: 'P', d: 10 },
      { k: 'Tj', label: 'Maximum junction temperature you allow', d: 125, unit: '°C' },
      { k: 'Ta', label: 'Maximum ambient temperature', d: 40, unit: '°C' },
      { k: 'tjc', label: 'θ<sub>JC</sub> junction to case', d: 1.5, unit: '°C/W' },
      { k: 'tcs', label: 'θ<sub>CS</sub> case to sink (pad or grease)', d: 0.5, unit: '°C/W' }
    ],
    compute: function (v) {
      if (!(v.P > 0) || v.tjc < 0 || v.tcs < 0) return { warn: 'Power must be greater than zero and thermal resistances cannot be negative.' };
      if (!(v.Tj > v.Ta)) return { warn: 'The junction limit must be above the ambient temperature.' };
      const tot = (v.Tj - v.Ta) / v.P, tsa = tot - v.tjc - v.tcs;
      const res = { out: [
        { l: 'Total thermal resistance allowed, junction to ambient', v: tot, unit: '°C/W' },
        { l: 'Required heat sink θ<sub>SA</sub> (this value or lower)', v: tsa, unit: '°C/W', hi: 1 },
        { l: 'Case temperature at the limit', v: v.Tj - v.P * v.tjc, unit: '°C' },
        { l: 'Heat sink temperature at the limit', v: v.Tj - v.P * (v.tjc + v.tcs), unit: '°C' }
      ] };
      if (tsa <= 0) res.warn = 'No heat sink can do this: the junction-to-case and case-to-sink resistances already use up the temperature budget. Reduce the power or split it across more devices.';
      return res;
    },
    formula:
      '<div class="eq">θ<sub>SA</sub> ≤ (T<sub>J,max</sub> − T<sub>A</sub>) / P − θ<sub>JC</sub> − θ<sub>CS</sub></div>' +
      '<p>Steady state with one device on the sink. Heat sink ratings assume a stated orientation and airflow, so check the conditions in the catalog. Designing to a junction temperature 20 to 30°C under the absolute maximum is common practice.</p>'
  });

  add({
    id: 'pe-snubber', cat: PE,
    title: 'RC snubber starting values',
    desc: 'First-pass resistor and capacitor for an RC snubber from the ringing frequency and the circuit capacitance, with snubber power loss.',
    keys: 'rc snubber ringing damping switch node parasitic inductance emi',
    inputs: [
      { k: 'fr', label: 'Ringing frequency measured without the snubber', q: 'f', d: 5e7 },
      { k: 'Cp', label: 'Circuit (parasitic) capacitance at the ringing node', q: 'C', d: 1e-10 },
      { k: 'V', label: 'Voltage step across the snubber', q: 'V', d: 24 },
      { k: 'f', label: 'Switching frequency', q: 'f', d: 200000 },
      { k: 'm', label: 'Snubber capacitor as a multiple of the circuit capacitance', d: 3, unit: '×' }
    ],
    compute: function (v) {
      if (!(v.fr > 0 && v.Cp > 0 && v.f > 0 && v.m > 0) || v.V < 0) return { warn: 'Frequencies, capacitance, and the multiple must be greater than zero.' };
      const L = 1 / (Math.pow(2 * Math.PI * v.fr, 2) * v.Cp), R = Math.sqrt(L / v.Cp), Cs = v.m * v.Cp;
      return { out: [
        { l: 'Parasitic inductance from the ringing', v: L, q: 'L' },
        { l: 'Snubber resistor ≈ √(L/C<sub>p</sub>)', v: R, q: 'R', hi: 1 },
        { l: 'Snubber capacitor', v: Cs, q: 'C', hi: 1 },
        { l: 'Power dissipated in the resistor, C<sub>s</sub>V²f', v: Cs * v.V * v.V * v.f, q: 'P' },
        { l: 'Snubber time constant RC<sub>s</sub>', v: R * Cs, q: 't' }
      ], note: 'If you do not know the circuit capacitance, add a known capacitor across the node until the ringing frequency halves. The circuit capacitance is then one third of the added value.' };
    },
    formula:
      '<div class="eq">L = 1 / [(2πf<sub>ring</sub>)²·C<sub>p</sub>], R<sub>s</sub> ≈ √(L/C<sub>p</sub>), C<sub>s</sub> ≈ 3 to 4 × C<sub>p</sub></div>' +
      '<div class="eq">P<sub>R</sub> = C<sub>s</sub>·V²·f<sub>sw</sub></div>' +
      '<p>This is the common rule of thumb, not an optimum: the resistor is set to the characteristic impedance of the parasitic LC and the capacitor to a few times the circuit capacitance. Treat the values as a starting point and tune on the bench. The loss assumes the capacitor charges and discharges fully once per cycle.</p>'
  });

  add({
    id: 'pe-pwm', cat: PE,
    title: 'PWM average and RMS',
    desc: 'Average, RMS, and AC ripple of a rectangular PWM waveform, on and off times, and the duty cycle for a target average.',
    keys: 'pulse width modulation duty cycle average rms rectangular wave dac',
    inputs: [
      { k: 'Vh', label: 'High level', q: 'V', d: 5 },
      { k: 'Vl', label: 'Low level', q: 'V', d: 0 },
      { k: 'D', label: 'Duty cycle', d: 25, unit: '%' },
      { k: 'f', label: 'PWM frequency', q: 'f', d: 1000 },
      { k: 'Vt', label: 'Target average', q: 'V', d: 3.3 }
    ],
    compute: function (v) {
      if (!(v.D >= 0 && v.D <= 100)) return { warn: 'The duty cycle must be between 0 and 100%.' };
      if (!(v.f > 0)) return { warn: 'Frequency must be greater than zero.' };
      if (v.Vh === v.Vl) return { warn: 'The high and low levels must be different.' };
      const D = v.D / 100, avg = v.Vl + D * (v.Vh - v.Vl), rms = Math.sqrt(D * v.Vh * v.Vh + (1 - D) * v.Vl * v.Vl);
      const Dt = (v.Vt - v.Vl) / (v.Vh - v.Vl);
      return { out: [
        { l: 'Average value', v: avg, q: 'V', hi: 1 },
        { l: 'RMS value', v: rms, q: 'V', hi: 1 },
        { l: 'RMS of the AC part (ripple)', v: Math.sqrt(Math.max(0, rms * rms - avg * avg)), q: 'V' },
        { l: 'Period', v: 1 / v.f, q: 't' },
        { l: 'On time', v: D / v.f, q: 't' },
        { l: 'Off time', v: (1 - D) / v.f, q: 't' },
        Dt >= 0 && Dt <= 1 ? { l: 'Duty cycle for the target average', v: Dt * 100, unit: '%', hi: 1 } : { l: 'Duty cycle for the target average', t: 'Not reachable (target is outside the two levels)' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>avg</sub> = V<sub>L</sub> + D(V<sub>H</sub> − V<sub>L</sub>), V<sub>rms</sub> = √[D·V<sub>H</sub>² + (1 − D)·V<sub>L</sub>²]</div>' +
      '<div class="eq">V<sub>ac,rms</sub> = √(V<sub>rms</sub>² − V<sub>avg</sub>²) = (V<sub>H</sub> − V<sub>L</sub>)·√[D(1 − D)]</div>' +
      '<p>Ideal rectangular wave with instant edges. For a resistive load the power follows the RMS value; for an averaging load such as a filtered DAC or a motor, the average is what matters.</p>'
  });

  add({
    id: 'pe-inductor', cat: PE,
    title: 'Inductor design basics',
    desc: 'Turns from the core AL value, peak flux density, stored energy, and the current at which the core saturates.',
    keys: 'core AL value turns ferrite saturation flux density choke magnetics',
    inputs: [
      { k: 'L', label: 'Inductance needed', q: 'L', d: 1e-4 },
      { k: 'I', label: 'Peak current', q: 'I', d: 2 },
      { k: 'AL', label: 'Core A<sub>L</sub> (with its gap)', d: 100, unit: 'nH/turn²' },
      { k: 'Ae', label: 'Core effective area A<sub>e</sub>', q: 'area', d: 5e-5 },
      { k: 'Bs', label: 'Flux density limit', q: 'B', d: 0.3 }
    ],
    compute: function (v) {
      if (!(v.L > 0 && v.AL > 0 && v.Ae > 0 && v.Bs > 0) || v.I < 0) return { warn: 'Inductance, A<sub>L</sub>, core area, and the flux limit must be greater than zero.' };
      const Nx = Math.sqrt(v.L / (v.AL * 1e-9)), N = Math.ceil(Nx - 1e-9), B = v.L * v.I / (N * v.Ae);
      const res = { out: [
        { l: 'Turns √(L/A<sub>L</sub>)', v: Nx, unit: 'turns' },
        { l: 'Turns, rounded up', v: N, unit: 'turns', hi: 1 },
        { l: 'Inductance with the rounded turns', v: N * N * v.AL * 1e-9, q: 'L' },
        { l: 'Peak flux density L·I/(N·A<sub>e</sub>)', v: B, q: 'B', hi: 1 },
        { l: 'Current at the flux density limit', v: v.Bs * N * v.Ae / v.L, q: 'I' },
        { l: 'Stored energy ½LI²', v: 0.5 * v.L * v.I * v.I, q: 'E' }
      ] };
      if (B > v.Bs) res.warn = 'The peak flux density is above the limit, so the core will saturate. Use a larger core or a larger gap (lower A<sub>L</sub>, more turns).';
      return res;
    },
    formula:
      '<div class="eq">N = √(L / A<sub>L</sub>), B<sub>peak</sub> = L·I<sub>peak</sub> / (N·A<sub>e</sub>), W = ½LI²</div>' +
      '<p>The flux density is computed with the inductance you asked for and the rounded turns. Power ferrites saturate at roughly 0.3 to 0.4 T at room temperature and less when hot, so 0.3 T is a common design limit. Take the limit, A<sub>L</sub>, and A<sub>e</sub> from the core datasheet.</p>'
  });

  add({
    id: 'pe-cap', cat: PE,
    title: 'Capacitor hold-up time and ripple heating',
    desc: 'Hold-up time of a bulk capacitor feeding a constant-power load, the capacitance for a target hold-up time, and ESR heating from ripple current.',
    keys: 'bulk capacitor holdup ride through ripple current esr heating energy storage',
    inputs: [
      { k: 'P', label: 'Load power drawn from the capacitor', q: 'P', d: 50 },
      { k: 'V1', label: 'Starting voltage', q: 'V', d: 24 },
      { k: 'V2', label: 'Minimum usable voltage', q: 'V', d: 18 },
      { k: 'C', label: 'Capacitance fitted', q: 'C', d: 0.01 },
      { k: 't', label: 'Hold-up time wanted', q: 't', d: 0.02 },
      { k: 'Ir', label: 'Ripple current, RMS', q: 'I', d: 2 },
      { k: 'esr', label: 'Capacitor ESR', q: 'R', d: 0.05 }
    ],
    compute: function (v) {
      if (!(v.P > 0 && v.C > 0 && v.t > 0) || v.Ir < 0 || v.esr < 0) return { warn: 'Power, capacitance, and time must be greater than zero.' };
      if (!(v.V1 > v.V2 && v.V2 >= 0)) return { warn: 'The starting voltage must be above the minimum usable voltage.' };
      const dE = v.V1 * v.V1 - v.V2 * v.V2;
      return { out: [
        { l: 'Hold-up time with the fitted capacitance', v: v.C * dE / (2 * v.P), q: 't', hi: 1 },
        { l: 'Capacitance for the hold-up time wanted', v: 2 * v.P * v.t / dE, q: 'C', hi: 1 },
        { l: 'Usable energy ½C(V₁² − V₂²)', v: 0.5 * v.C * dE, q: 'E' },
        { l: 'Total stored energy ½CV₁²', v: 0.5 * v.C * v.V1 * v.V1, q: 'E' },
        { l: 'ESR heating I<sub>ripple</sub>²·ESR', v: v.Ir * v.Ir * v.esr, q: 'P' }
      ] };
    },
    formula:
      '<div class="eq">t<sub>hold</sub> = C(V₁² − V₂²) / (2P), C = 2P·t / (V₁² − V₂²)</div>' +
      '<div class="eq">P<sub>ESR</sub> = I<sub>ripple,rms</sub>²·ESR</div>' +
      '<p>Constant-power load, such as a downstream switching converter. Divide the load power by the converter efficiency to get the power drawn from the capacitor. Electrolytic capacitance tolerance and ageing can remove 20% or more, so add margin. Keep the ripple current under the datasheet rating at your frequency and temperature.</p>'
  });

  add({
    id: 'pe-transformer', cat: PE,
    title: 'Transformer turns and VA',
    desc: 'Primary and secondary turns for a target peak flux density from the transformer EMF equation, with winding currents from the VA rating.',
    keys: '4.44 f N B A emf equation turns per volt core area flux density mains transformer',
    inputs: [
      { k: 'wave', label: 'Waveform', options: [['sin', 'Sine wave (factor 4.44)'], ['sq', 'Square wave (factor 4.0)']] },
      { k: 'Vp', label: 'Primary voltage, RMS', q: 'V', d: 120 },
      { k: 'Vs', label: 'Secondary voltage, RMS', q: 'V', d: 12 },
      { k: 'f', label: 'Frequency', q: 'f', d: 60 },
      { k: 'B', label: 'Peak flux density', q: 'B', d: 1.2 },
      { k: 'A', label: 'Core cross-section area', q: 'area', d: 0.001 },
      { k: 'S', label: 'Rating', q: 'S', d: 100 }
    ],
    compute: function (v) {
      if (!(v.Vp > 0 && v.Vs > 0 && v.f > 0 && v.B > 0 && v.A > 0 && v.S >= 0)) return { warn: 'Voltages, frequency, flux density, and core area must be greater than zero.' };
      const K = v.wave === 'sin' ? 4.44 : 4, vpt = K * v.f * v.B * v.A, Np = v.Vp / vpt;
      return { out: [
        { l: 'Volts per turn', v: vpt, q: 'V' },
        { l: 'Turns per volt', v: 1 / vpt, unit: 'turns/V' },
        { l: 'Primary turns', v: Np, unit: 'turns', hi: 1 },
        { l: 'Secondary turns (ideal)', v: v.Vs / vpt, unit: 'turns', hi: 1 },
        { l: 'Turns ratio N<sub>p</sub>/N<sub>s</sub>', v: v.Vp / v.Vs, unit: '' },
        { l: 'Primary current at rated VA', v: v.S / v.Vp, q: 'I' },
        { l: 'Secondary current at rated VA', v: v.S / v.Vs, q: 'I' }
      ], note: 'Add a few percent more secondary turns to make up for winding resistance under load.' };
    },
    formula:
      '<div class="eq">V<sub>rms</sub> = 4.44·f·N·B<sub>peak</sub>·A (sine), V = 4·f·N·B<sub>peak</sub>·A (square)</div>' +
      '<div class="eq">V<sub>p</sub>/V<sub>s</sub> = N<sub>p</sub>/N<sub>s</sub>, I<sub>p</sub> = S/V<sub>p</sub>, I<sub>s</sub> = S/V<sub>s</sub></div>' +
      '<p>Ideal transformer. A is the net iron area (gross area times the stacking factor). Silicon steel at 50 or 60 Hz is commonly run at about 1.0 to 1.5 T peak; ferrites at high frequency are run far lower and are usually limited by core loss, so take the limit from the material data.</p>'
  });

  add({
    id: 'pe-rect3', cat: PE,
    title: 'Three-phase rectifier averages',
    desc: 'Average DC voltage, ripple frequency, diode stress, and line current for three-pulse and six-pulse rectifiers, with an optional firing angle.',
    keys: 'six pulse bridge three phase rectifier thyristor firing angle dc link average voltage',
    inputs: [
      { k: 'type', label: 'Circuit', options: [['six', 'Six-pulse bridge'], ['three', 'Three-pulse (half-wave)']] },
      { k: 'VLL', label: 'Line-to-line voltage, RMS', q: 'V', d: 480 },
      { k: 'f', label: 'Line frequency', q: 'f', d: 60 },
      { k: 'a', label: 'Firing angle α (0 for diodes)', d: 0, unit: '°' },
      { k: 'Id', label: 'DC load current', q: 'I', d: 10 }
    ],
    compute: function (v) {
      if (!(v.VLL > 0 && v.f > 0) || v.Id < 0) return { warn: 'Voltage and frequency must be greater than zero.' };
      if (!(v.a >= 0 && v.a <= 90)) return { warn: 'Enter a firing angle from 0° to 90° (continuous current, rectifying).' };
      const six = v.type === 'six', ca = Math.cos(v.a * Math.PI / 180);
      const Vd0 = six ? 3 * Math.SQRT2 / Math.PI * v.VLL : 3 * Math.SQRT2 / (2 * Math.PI) * v.VLL, Vd = Vd0 * ca;
      return { out: [
        { l: 'Average DC voltage at α = 0', v: Vd0, q: 'V' },
        { l: 'Average DC voltage', v: Vd, q: 'V', hi: 1 },
        { l: 'Ripple frequency', v: (six ? 6 : 3) * v.f, q: 'f' },
        { l: 'Peak inverse voltage on each device, √2·V<sub>LL</sub>', v: Math.SQRT2 * v.VLL, q: 'V' },
        { l: 'DC power', v: Vd * v.Id, q: 'P' },
        { l: 'Average current in each device, I<sub>d</sub>/3', v: v.Id / 3, q: 'I' },
        { l: 'RMS current in each device, I<sub>d</sub>/√3', v: v.Id / Math.sqrt(3), q: 'I' },
        six ? { l: 'RMS line current, I<sub>d</sub>·√(2/3)', v: v.Id * Math.sqrt(2 / 3), q: 'I' } : { l: 'RMS secondary phase current, I<sub>d</sub>/√3', v: v.Id / Math.sqrt(3), q: 'I' }
      ] };
    },
    formula:
      '<div class="eq">Six-pulse bridge: V<sub>d</sub> = (3√2/π)·V<sub>LL</sub>·cos α = 1.35·V<sub>LL</sub>·cos α</div>' +
      '<div class="eq">Three-pulse: V<sub>d</sub> = (3√6/2π)·V<sub>phase</sub>·cos α = 0.675·V<sub>LL</sub>·cos α</div>' +
      '<p>Ideal devices, no source inductance (no commutation overlap), and a smooth, continuous DC current. With a resistive load and a large firing angle the current becomes discontinuous and the cos α form no longer holds.</p>'
  });

  add({
    id: 'pe-efficiency', cat: PE,
    title: 'Efficiency and loss budget',
    desc: 'Add up individual losses to get input power, efficiency, and heat, or find the total loss from an efficiency figure.',
    keys: 'converter efficiency losses input power heat dissipation budget',
    inputs: [
      { k: 'Po', label: 'Output power', q: 'P', d: 50 },
      { k: 'list', label: 'Individual losses in watts, separated by spaces or commas', text: true, rows: 3, d: '1.2 0.8 0.5' },
      { k: 'eff', label: 'Efficiency to convert to a loss figure', d: 90, unit: '%' }
    ],
    compute: function (v) {
      const xs = EE.parseNums(v.list);
      if (!(v.Po > 0)) return { warn: 'Output power must be greater than zero.' };
      if (xs.some(function (x) { return !(x >= 0); })) return { warn: 'Losses must be numbers that are zero or more.' };
      if (!(v.eff > 0 && v.eff <= 100)) return { warn: 'Efficiency must be between 0 and 100%.' };
      const loss = xs.reduce(function (a, b) { return a + b; }, 0), Pin = v.Po + loss;
      const out = [
        { l: 'Total of the listed losses', v: loss, q: 'P' },
        { l: 'Input power', v: Pin, q: 'P' },
        { l: 'Efficiency from the listed losses', v: 100 * v.Po / Pin, unit: '%', hi: 1 },
        { l: 'Loss at the stated efficiency, P<sub>out</sub>(1/η − 1)', v: v.Po * (100 / v.eff - 1), q: 'P', hi: 1 },
        { l: 'Input power at the stated efficiency', v: v.Po * 100 / v.eff, q: 'P' }
      ];
      xs.forEach(function (x, i) { if (loss > 0) out.push({ l: 'Loss ' + (i + 1) + ' share of the total', v: 100 * x / loss, unit: '%' }); });
      return { out: out };
    },
    formula:
      '<div class="eq">P<sub>in</sub> = P<sub>out</sub> + ΣP<sub>loss</sub>, η = P<sub>out</sub> / P<sub>in</sub></div>' +
      '<div class="eq">P<sub>loss</sub> = P<sub>out</sub>(1/η − 1)</div>' +
      '<p>All losses end up as heat. Efficiencies of stages in series multiply.</p>'
  });

  add({
    id: 'pe-thyristor', cat: PE,
    title: 'Phase control with a resistive load',
    desc: 'Average and RMS output voltage and load power against firing angle for an SCR half-wave rectifier, a full-wave controlled rectifier, or a triac AC controller.',
    keys: 'scr triac dimmer firing angle phase angle control controlled rectifier ac voltage controller',
    inputs: [
      { k: 'type', label: 'Circuit', options: [['hw', 'Half-wave controlled rectifier (one SCR)'], ['fw', 'Full-wave controlled rectifier'], ['ac', 'AC voltage controller (triac)']], d: 'fw' },
      { k: 'V', label: 'Supply voltage, RMS', q: 'V', d: 120 },
      { k: 'a', label: 'Firing angle α', d: 90, unit: '°' },
      { k: 'R', label: 'Load resistance', q: 'R', d: 10 }
    ],
    compute: function (v) {
      if (!(v.V > 0 && v.R > 0)) return { warn: 'Voltage and load resistance must be greater than zero.' };
      if (!(v.a >= 0 && v.a <= 180)) return { warn: 'The firing angle must be between 0° and 180°.' };
      const a = v.a * Math.PI / 180, Vm = Math.SQRT2 * v.V;
      const k = Math.sqrt(Math.max(0, 1 - a / Math.PI + Math.sin(2 * a) / (2 * Math.PI)));
      const Vrms = v.type === 'hw' ? Vm / 2 * k : v.V * k;
      const Vavg = v.type === 'hw' ? Vm * (1 + Math.cos(a)) / (2 * Math.PI) : (v.type === 'fw' ? Vm * (1 + Math.cos(a)) / Math.PI : 0);
      const P = Vrms * Vrms / v.R, Pfull = (v.type === 'hw' ? 0.5 : 1) * v.V * v.V / v.R;
      const xs = EE.linspace(0, 180, 91);
      return { out: [
        { l: 'Peak supply voltage', v: Vm, q: 'V' },
        { l: 'Average load voltage', v: Vavg, q: 'V', hi: 1 },
        { l: 'RMS load voltage', v: Vrms, q: 'V', hi: 1 },
        { l: 'RMS load current', v: Vrms / v.R, q: 'I' },
        { l: 'Load power', v: P, q: 'P', hi: 1 },
        { l: 'Power as a share of α = 0', v: 100 * P / Pfull, unit: '%' },
        { l: 'Input power factor (V<sub>rms,load</sub>/V<sub>supply</sub>)', v: Vrms / v.V, unit: '' }
      ], diagram: { xs: xs, line: 1, xlabel: 'Firing angle (degrees)', series: [{ name: 'RMS load voltage', q: 'V', ys: xs.map(function (d) {
        const x = d * Math.PI / 180, kk = Math.sqrt(Math.max(0, 1 - x / Math.PI + Math.sin(2 * x) / (2 * Math.PI)));
        return v.type === 'hw' ? Vm / 2 * kk : v.V * kk;
      }) }] } };
    },
    formula:
      '<div class="eq">Half-wave: V<sub>avg</sub> = V<sub>m</sub>(1 + cos α)/(2π), V<sub>rms</sub> = (V<sub>m</sub>/2)·√[1 − α/π + sin 2α/(2π)]</div>' +
      '<div class="eq">Full-wave: V<sub>avg</sub> = V<sub>m</sub>(1 + cos α)/π, V<sub>rms</sub> = V<sub>supply</sub>·√[1 − α/π + sin 2α/(2π)]</div>' +
      '<div class="eq">AC controller: V<sub>avg</sub> = 0, V<sub>rms</sub> as for full-wave. P = V<sub>rms</sub>²/R</div>' +
      '<p>α in radians in the equations. Ideal switches and a purely resistive load, so conduction stops at each zero crossing. An inductive load keeps the device conducting past the zero crossing and changes these results.</p>'
  });

  // =====================================================================
  // Batteries and energy
  // =====================================================================

  add({
    id: 'be-life', cat: BE,
    title: 'Battery life',
    desc: 'Run time from capacity and load current, for a constant load or a sleep/active duty cycle, with an optional Peukert correction.',
    keys: 'battery runtime hours mAh sleep current average current iot low power peukert',
    inputs: [
      { k: 'mode', label: 'Load', options: [['c', 'Constant current'], ['d', 'Duty-cycled (active and sleep)']] },
      { k: 'cap', label: 'Rated capacity', q: 'Qc', d: 7200, du: 'mAh' },
      { k: 'use', label: 'Usable share of the capacity', d: 80, unit: '%' },
      { k: 'I', label: 'Load current', q: 'I', d: 0.1, show: function (v) { return v.mode === 'c'; } },
      { k: 'Ia', label: 'Active current', q: 'I', d: 0.05, show: function (v) { return v.mode === 'd'; } },
      { k: 'ta', label: 'Active time per cycle', q: 't', d: 1, show: function (v) { return v.mode === 'd'; } },
      { k: 'Is', label: 'Sleep current', q: 'I', d: 0.00001, show: function (v) { return v.mode === 'd'; } },
      { k: 'ts', label: 'Sleep time per cycle', q: 't', d: 59, show: function (v) { return v.mode === 'd'; } },
      { k: 'pk', label: 'Peukert exponent (1 = no correction)', d: 1, unit: '' },
      { k: 'H', label: 'Hour rating of the capacity (for Peukert)', d: 20, unit: 'h' }
    ],
    compute: function (v) {
      if (!(v.cap > 0 && v.use > 0 && v.use <= 100 && v.pk >= 1 && v.H > 0)) return { warn: 'Capacity must be positive, the usable share between 0 and 100%, and the Peukert exponent 1 or more.' };
      let I;
      if (v.mode === 'c') I = v.I;
      else {
        if (!(v.ta >= 0 && v.ts >= 0 && v.ta + v.ts > 0) || v.Ia < 0 || v.Is < 0) return { warn: 'Times and currents cannot be negative, and the cycle must have some length.' };
        I = (v.Ia * v.ta + v.Is * v.ts) / (v.ta + v.ts);
      }
      if (!(I > 0)) return { warn: 'The load current must be greater than zero.' };
      const Ah = v.cap / 3600 * v.use / 100;
      const hrs = v.pk === 1 ? Ah / I : v.H * Math.pow(Ah / (I * v.H), v.pk);
      const out = [
        { l: 'Average current', v: I, q: 'I' },
        { l: 'Usable capacity', v: Ah * 1000, unit: 'mAh' },
        { l: 'Battery life', v: hrs, unit: 'hours', hi: 1 },
        { l: '', v: hrs / 24, unit: 'days', hi: 1 },
        { l: '', v: hrs / 8766, unit: 'years' }
      ];
      if (v.mode === 'd') out.push({ l: 'Share of charge used while active', v: 100 * v.Ia * v.ta / (v.Ia * v.ta + v.Is * v.ts), unit: '%' });
      return { out: out, note: 'Self-discharge is not included. It matters for lives of a year or more.' };
    },
    formula:
      '<div class="eq">t = C<sub>usable</sub> / I<sub>avg</sub>, I<sub>avg</sub> = (I<sub>active</sub>t<sub>active</sub> + I<sub>sleep</sub>t<sub>sleep</sub>) / (t<sub>active</sub> + t<sub>sleep</sub>)</div>' +
      '<div class="eq">Peukert: t = H·[C / (I·H)]<sup>k</sup></div>' +
      '<p>C in amp-hours and H the hour rating at which C was measured (often 20 h for lead-acid). The Peukert exponent is about 1.1 to 1.3 for lead-acid and close to 1 for lithium cells. The usable share allows for cutoff voltage, temperature, and ageing.</p>'
  });

  add({
    id: 'be-convert', cat: BE,
    title: 'Battery capacity conversions',
    desc: 'Convert between mAh, Ah, and Wh, and between current and C-rate.',
    keys: 'mAh to Wh amp hour watt hour C rate discharge rate',
    inputs: [
      { k: 'cap', label: 'Capacity', q: 'Qc', d: 9000, du: 'mAh' },
      { k: 'V', label: 'Nominal voltage', q: 'V', d: 3.7 },
      { k: 'I', label: 'Current', q: 'I', d: 1 },
      { k: 'Cr', label: 'C-rate to convert to a current', d: 0.5, unit: 'C' }
    ],
    compute: function (v) {
      if (!(v.cap > 0 && v.V > 0)) return { warn: 'Capacity and voltage must be greater than zero.' };
      const Ah = v.cap / 3600;
      return { out: [
        { l: 'Capacity', v: Ah * 1000, unit: 'mAh' },
        { l: 'Capacity', v: Ah, unit: 'Ah' },
        { l: 'Energy', v: Ah * v.V, unit: 'Wh', hi: 1 },
        { l: 'Energy', v: Ah * v.V * 3600, q: 'E' },
        { l: 'C-rate of the current entered', v: v.I / Ah, unit: 'C', hi: 1 },
        { l: 'Time to discharge at that current', v: v.I !== 0 ? Ah / Math.abs(v.I) : Infinity, unit: 'hours' },
        { l: 'Current at the C-rate entered', v: v.Cr * Ah, q: 'I', hi: 1 },
        { l: 'Current at 1C', v: Ah, q: 'I' }
      ] };
    },
    formula:
      '<div class="eq">Wh = Ah × V, mAh = Ah × 1000, 1 Ah = 3600 C</div>' +
      '<div class="eq">C-rate = I / (capacity in Ah), so 1C empties the battery in one hour</div>'
  });

  add({
    id: 'be-pack', cat: BE,
    title: 'Battery pack (series and parallel)',
    desc: 'Voltage, capacity, energy, and internal resistance of a pack built from identical cells.',
    keys: 'cells in series parallel pack voltage 4s2p lithium ion pack design',
    inputs: [
      { k: 'Vc', label: 'Cell nominal voltage', q: 'V', d: 3.7 },
      { k: 'Vf', label: 'Cell full voltage', q: 'V', d: 4.2 },
      { k: 'Ve', label: 'Cell empty (cutoff) voltage', q: 'V', d: 3.0 },
      { k: 'cap', label: 'Cell capacity', q: 'Qc', d: 10800, du: 'mAh' },
      { k: 'r', label: 'Cell internal resistance', q: 'R', d: 0.03 },
      { k: 's', label: 'Cells in series', d: 4, unit: 'S' },
      { k: 'p', label: 'Cells in parallel', d: 2, unit: 'P' },
      { k: 'I', label: 'Pack load current', q: 'I', d: 5 }
    ],
    compute: function (v) {
      if (!(v.Vc > 0 && v.cap > 0 && v.s >= 1 && v.p >= 1) || v.r < 0) return { warn: 'Cell voltage and capacity must be positive, with at least one cell in series and in parallel.' };
      const Ah = v.cap / 3600 * v.p, V = v.Vc * v.s, R = v.r * v.s / v.p;
      return { out: [
        { l: 'Number of cells', v: v.s * v.p, unit: '' },
        { l: 'Pack nominal voltage', v: V, q: 'V', hi: 1 },
        { l: 'Pack voltage when full', v: v.Vf * v.s, q: 'V' },
        { l: 'Pack voltage when empty', v: v.Ve * v.s, q: 'V' },
        { l: 'Pack capacity', v: Ah, unit: 'Ah', hi: 1 },
        { l: 'Pack energy', v: Ah * V, unit: 'Wh', hi: 1 },
        { l: 'Pack internal resistance', v: R, q: 'R' },
        { l: 'Current per cell at the load entered', v: v.I / v.p, q: 'I' },
        { l: 'Voltage sag at the load entered', v: v.I * R, q: 'V' },
        { l: 'Heat in the pack at the load entered', v: v.I * v.I * R, q: 'P' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>pack</sub> = S·V<sub>cell</sub>, C<sub>pack</sub> = P·C<sub>cell</sub>, E = V<sub>pack</sub>·C<sub>pack</sub></div>' +
      '<div class="eq">R<sub>pack</sub> = R<sub>cell</sub>·S/P</div>' +
      '<p>Identical, balanced cells. Interconnect resistance is not included. The default voltages are typical of lithium-ion cells.</p>'
  });

  add({
    id: 'be-charge', cat: BE,
    title: 'Battery charge time',
    desc: 'Approximate time to charge a battery from its capacity, the charge current, and a charge efficiency.',
    keys: 'charging time charger current C rate',
    inputs: [
      { k: 'cap', label: 'Capacity', q: 'Qc', d: 7200, du: 'mAh' },
      { k: 'I', label: 'Charge current', q: 'I', d: 0.5 },
      { k: 'soc', label: 'Starting state of charge', d: 0, unit: '%' },
      { k: 'eff', label: 'Charge efficiency', d: 85, unit: '%' }
    ],
    compute: function (v) {
      if (!(v.cap > 0 && v.I > 0)) return { warn: 'Capacity and charge current must be greater than zero.' };
      if (!(v.soc >= 0 && v.soc < 100 && v.eff > 0 && v.eff <= 100)) return { warn: 'State of charge must be from 0 to under 100%, and efficiency between 0 and 100%.' };
      const Ah = v.cap / 3600, need = Ah * (1 - v.soc / 100), hrs = need / (v.I * v.eff / 100);
      return { out: [
        { l: 'Charge to be replaced', v: need * 1000, unit: 'mAh' },
        { l: 'Charge time', v: hrs, unit: 'hours', hi: 1 },
        { l: '', v: hrs * 60, unit: 'minutes' },
        { l: 'Charge rate', v: v.I / Ah, unit: 'C' }
      ], note: 'Lithium cells charged by constant current then constant voltage taper off near the end, which typically adds 30 to 60 minutes beyond this estimate.' };
    },
    formula:
      '<div class="eq">t ≈ C·(1 − SOC) / (I<sub>charge</sub>·η)</div>' +
      '<p>An estimate. Charge efficiency is roughly 99% for lithium-ion, 85% for lead-acid, and 66 to 80% for NiMH at slow rates (hence the common "divide by the current and multiply by 1.2 to 1.5" rule). Never exceed the charge rate the cell maker allows.</p>'
  });

  add({
    id: 'be-supercap', cat: BE,
    title: 'Supercapacitor backup time',
    desc: 'Run time from a capacitor discharging between two voltages at constant current or constant power, with stored and usable energy.',
    keys: 'ultracapacitor supercapacitor backup hold up rtc energy storage',
    inputs: [
      { k: 'C', label: 'Capacitance', q: 'C', d: 10 },
      { k: 'V1', label: 'Charged voltage', q: 'V', d: 5 },
      { k: 'V2', label: 'Minimum working voltage', q: 'V', d: 3 },
      { k: 'I', label: 'Load current (constant-current case)', q: 'I', d: 0.1 },
      { k: 'P', label: 'Load power (constant-power case)', q: 'P', d: 0.5 },
      { k: 'esr', label: 'Capacitor ESR', q: 'R', d: 0.05 }
    ],
    compute: function (v) {
      if (!(v.C > 0 && v.I > 0 && v.P > 0) || v.esr < 0) return { warn: 'Capacitance, load current, and load power must be greater than zero.' };
      if (!(v.V1 > v.V2 && v.V2 >= 0)) return { warn: 'The charged voltage must be above the minimum working voltage.' };
      const dV = v.V1 - v.V2 - v.I * v.esr;
      const res = { out: [
        { l: 'Total stored energy ½CV₁²', v: 0.5 * v.C * v.V1 * v.V1, q: 'E' },
        { l: 'Usable energy ½C(V₁² − V₂²)', v: 0.5 * v.C * (v.V1 * v.V1 - v.V2 * v.V2), q: 'E', hi: 1 },
        { l: 'Backup time at constant current', v: Math.max(0, v.C * dV / v.I), unit: 's', hi: 1 },
        { l: 'Backup time at constant power (ESR ignored)', v: v.C * (v.V1 * v.V1 - v.V2 * v.V2) / (2 * v.P), unit: 's', hi: 1 },
        { l: 'Instant voltage drop from ESR, I·ESR', v: v.I * v.esr, q: 'V' },
        { l: 'Share of the stored energy that is usable', v: 100 * (1 - v.V2 * v.V2 / (v.V1 * v.V1)), unit: '%' }
      ] };
      if (dV <= 0) res.warn = 'The ESR drop alone takes the voltage below the minimum, so there is no backup time at this current.';
      return res;
    },
    formula:
      '<div class="eq">Constant current: t = C(V₁ − V₂ − I·ESR) / I</div>' +
      '<div class="eq">Constant power: t = C(V₁² − V₂²) / (2P)</div>' +
      '<p>Leakage current is not included; it matters for backup times of hours or more. The constant-power case suits a load fed through a switching regulator, with P taken as the load power divided by the regulator efficiency.</p>'
  });

  add({
    id: 'be-cost', cat: BE,
    title: 'Energy use and cost',
    desc: 'Energy consumed and what it costs to run an appliance, per day, per billing period, and per year.',
    keys: 'electricity bill kWh cost appliance power consumption watts to kilowatt hours',
    inputs: [
      { k: 'P', label: 'Power', q: 'P', d: 1500 },
      { k: 'h', label: 'Hours used per day', d: 3, unit: 'h/day' },
      { k: 'days', label: 'Days in the period', d: 30, unit: 'days' },
      { k: 'rate', label: 'Electricity price', d: 0.13, unit: 'per kWh' }
    ],
    compute: function (v) {
      if (!(v.P >= 0 && v.h >= 0 && v.h <= 24 && v.days >= 0 && v.rate >= 0)) return { warn: 'Values cannot be negative, and hours per day cannot exceed 24.' };
      const day = v.P / 1000 * v.h;
      const money = function (x) { return x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
      return { out: [
        { l: 'Energy per day', v: day, unit: 'kWh' },
        { l: 'Energy in the period', v: day * v.days, unit: 'kWh', hi: 1 },
        { l: 'Energy per year (365 days)', v: day * 365, unit: 'kWh' },
        { l: 'Cost per day', t: money(day * v.rate) },
        { l: 'Cost in the period', t: money(day * v.days * v.rate), hi: 1 },
        { l: 'Cost per year', t: money(day * 365 * v.rate) }
      ], note: 'Costs are in the same currency as the price you entered.' };
    },
    formula:
      '<div class="eq">Energy (kWh) = power (kW) × hours, cost = energy × price per kWh</div>' +
      '<p>Use the average power for appliances that cycle on and off, such as refrigerators and heaters with thermostats.</p>'
  });

  add({
    id: 'be-solar', cat: BE,
    title: 'Off-grid solar and battery sizing',
    desc: 'First-pass array power, panel count, battery bank size, and charge controller current for a daily energy load.',
    keys: 'solar panel photovoltaic pv battery bank peak sun hours autonomy depth of discharge charge controller',
    inputs: [
      { k: 'load', label: 'Daily energy use', d: 1200, unit: 'Wh/day' },
      { k: 'psh', label: 'Peak sun hours', d: 5, unit: 'h/day' },
      { k: 'eff', label: 'Overall system efficiency', d: 75, unit: '%' },
      { k: 'Pp', label: 'Rating of one panel', q: 'P', d: 300 },
      { k: 'days', label: 'Days of autonomy (no sun)', d: 2, unit: 'days' },
      { k: 'dod', label: 'Allowed depth of discharge', d: 50, unit: '%' },
      { k: 'Vb', label: 'Battery bank voltage', q: 'V', d: 12 }
    ],
    compute: function (v) {
      if (!(v.load > 0 && v.psh > 0 && v.Pp > 0 && v.days > 0 && v.Vb > 0)) return { warn: 'Load, sun hours, panel rating, autonomy, and battery voltage must be greater than zero.' };
      if (!(v.eff > 0 && v.eff <= 100 && v.dod > 0 && v.dod <= 100)) return { warn: 'Efficiency and depth of discharge must be between 0 and 100%.' };
      const Pa = v.load / (v.psh * v.eff / 100), n = Math.ceil(Pa / v.Pp - 1e-9), Wh = v.load * v.days / (v.dod / 100);
      return { out: [
        { l: 'Array power needed', v: Pa, q: 'P', hi: 1 },
        { l: 'Number of panels', v: n, unit: '', hi: 1 },
        { l: 'Installed array power', v: n * v.Pp, q: 'P' },
        { l: 'Battery bank energy', v: Wh, unit: 'Wh', hi: 1 },
        { l: 'Battery bank capacity', v: Wh / v.Vb, unit: 'Ah', hi: 1 },
        { l: 'Charge controller current (array power / battery voltage × 1.25)', v: 1.25 * n * v.Pp / v.Vb, q: 'I' },
        { l: 'Average load power', v: v.load / 24, q: 'P' }
      ] };
    },
    formula:
      '<div class="eq">P<sub>array</sub> = daily load / (peak sun hours × efficiency)</div>' +
      '<div class="eq">Battery Wh = daily load × days of autonomy / depth of discharge, Ah = Wh / V<sub>bank</sub></div>' +
      '<p>A rule-of-thumb sizing, not a design. Peak sun hours is the daily solar energy in kWh/m² for your site and tilt; use the worst month for year-round systems. The efficiency figure lumps together panel temperature, dirt, wiring, controller, battery, and inverter losses; 70 to 80% is a typical planning value. A 50% depth of discharge is usual for lead-acid and 80% or more for lithium. The 1.25 factor on controller current is a common safety margin.</p>'
  });

  add({
    id: 'be-runtime', cat: BE,
    title: 'Power bank and converter run time',
    desc: 'Run time and delivered capacity when a battery feeds a load through a DC-DC converter at a different voltage.',
    keys: 'power bank usb 5 V real capacity boost converter efficiency runtime',
    inputs: [
      { k: 'cap', label: 'Battery capacity (at the cell voltage)', q: 'Qc', d: 36000, du: 'mAh' },
      { k: 'Vc', label: 'Cell nominal voltage', q: 'V', d: 3.7 },
      { k: 'Vo', label: 'Output voltage', q: 'V', d: 5 },
      { k: 'Io', label: 'Output current', q: 'I', d: 1 },
      { k: 'eff', label: 'Converter efficiency', d: 85, unit: '%' }
    ],
    compute: function (v) {
      if (!(v.cap > 0 && v.Vc > 0 && v.Vo > 0 && v.Io > 0)) return { warn: 'Capacity, voltages, and current must be greater than zero.' };
      if (!(v.eff > 0 && v.eff <= 100)) return { warn: 'Efficiency must be between 0 and 100%.' };
      const Wh = v.cap / 3600 * v.Vc, WhOut = Wh * v.eff / 100, Po = v.Vo * v.Io;
      return { out: [
        { l: 'Energy stored', v: Wh, unit: 'Wh' },
        { l: 'Energy delivered at the output', v: WhOut, unit: 'Wh', hi: 1 },
        { l: 'Capacity delivered at the output voltage', v: 1000 * WhOut / v.Vo, unit: 'mAh', hi: 1 },
        { l: 'Output power', v: Po, q: 'P' },
        { l: 'Run time', v: WhOut / Po, unit: 'hours', hi: 1 },
        { l: 'Current drawn from the cells', v: Po / (v.eff / 100) / v.Vc, q: 'I' }
      ] };
    },
    formula:
      '<div class="eq">Wh = Ah × V<sub>cell</sub>, Wh<sub>out</sub> = Wh × η</div>' +
      '<div class="eq">mAh at the output = 1000·Wh<sub>out</sub> / V<sub>out</sub>, run time = Wh<sub>out</sub> / (V<sub>out</sub>·I<sub>out</sub>)</div>' +
      '<p>This is why a "10,000 mAh" power bank, rated at the 3.7 V cell voltage, delivers only about 6,300 mAh at 5 V. Cell voltage sag and cutoff reduce the real figure a little further.</p>'
  });

  add({
    id: 'be-rint', cat: BE,
    title: 'Battery internal resistance',
    desc: 'Internal resistance from the open-circuit and loaded terminal voltages, with the short-circuit current and maximum power it implies.',
    keys: 'internal resistance source resistance voltage sag loaded voltage',
    inputs: [
      { k: 'Voc', label: 'Open-circuit voltage', q: 'V', d: 12.6 },
      { k: 'VL', label: 'Terminal voltage under load', q: 'V', d: 12.1 },
      { k: 'I', label: 'Load current', q: 'I', d: 5 }
    ],
    compute: function (v) {
      if (!(v.I > 0 && v.Voc > 0)) return { warn: 'The open-circuit voltage and load current must be greater than zero.' };
      if (!(v.Voc > v.VL)) return { warn: 'The loaded voltage must be lower than the open-circuit voltage.' };
      const r = (v.Voc - v.VL) / v.I;
      return { out: [
        { l: 'Internal resistance', v: r, q: 'R', hi: 1 },
        { l: 'Power lost inside the battery at this load', v: v.I * v.I * r, q: 'P' },
        { l: 'Load resistance', v: v.VL / v.I, q: 'R' },
        { l: 'Estimated short-circuit current V<sub>oc</sub>/r', v: v.Voc / r, q: 'I' },
        { l: 'Maximum power into a matched load, V<sub>oc</sub>²/(4r)', v: v.Voc * v.Voc / (4 * r), q: 'P' }
      ] };
    },
    formula:
      '<div class="eq">r = (V<sub>oc</sub> − V<sub>load</sub>) / I<sub>load</sub></div>' +
      '<p>Treats the battery as an ideal source in series with one resistor. Real internal resistance changes with state of charge, temperature, age, and how long the load has been applied, so measure soon after applying the load and at the conditions you care about. The short-circuit and matched-load figures are extrapolations; do not test them.</p>'
  });
})();
