// Hand-calculated expected values for tools-filters-opamp.js
var PI2 = 2 * Math.PI;

// fl-rc: R = 1 k, C = 100 nF -> fc = 1/(2π·1e3·1e-7) = 1591.549 Hz
check('rc fc', val('fl-rc', {}, 'Cutoff frequency'), 1591.549);
check('rc gain at fc', val('fl-rc', { f: 1591.549431 }, 'Gain in decibels'), -3.0103);
check('rc phase at fc', val('fl-rc', { f: 1591.549431 }, 'Phase'), -45);
check('rc hp gain a decade below', val('fl-rc', { type: 'rchp', f: 159.1549431 }, 'Gain in decibels'), -20.0432);
check('rc solve R', val('fl-rc', { solve: 'R', fc: 1000, C: 1e-7 }, 'Resistance'), 1591.549);
check('rl fc', val('fl-rc', { type: 'rllp', R: 1000, L: 0.1 }, 'Cutoff frequency'), 1591.549);
check('rl solve L', val('fl-rc', { type: 'rlhp', solve: 'X', fc: 1000, R: 628.3185 }, 'Inductance'), 0.1);

// fl-resonance: R = 10, L = 1 mH, C = 100 nF -> f0 = 15915.49, sqrt(L/C) = 100, Q = 10, BW = 1591.55
check('res f0', val('fl-resonance', {}, 'Resonant frequency'), 15915.494);
check('res Q series', val('fl-resonance', {}, 'Quality factor'), 10);
check('res BW', val('fl-resonance', {}, 'Bandwidth'), 1591.549);
check('res f1', val('fl-resonance', {}, 'Lower half-power'), 15915.494 * (Math.sqrt(1.0025) - 0.05));
check('res Q parallel', val('fl-resonance', { kind: 'p', R: 1000 }, 'Quality factor'), 10);

// fl-lc: f = 1 MHz, C = 100 pF -> L = 1/((2πe6)²·1e-10) = 253.30 µH
check('lc solve L', val('fl-lc', { solve: 'L', f: 1e6, C: 1e-10 }, 'Inductance'), 2.53303e-4);
check('lc solve f', val('fl-lc', { L: 2.53303e-4, C: 1e-10 }, 'Resonant frequency'), 1e6);

// fl-rlc-response: R = 100, L = 10 mH, C = 100 nF -> f0 = 5032.92 Hz, Q = 316.23/100 = 3.1623
check('rlc bp f0', val('fl-rlc-response', {}, 'Center frequency'), 5032.921);
check('rlc bp Q', val('fl-rlc-response', {}, 'Quality factor'), 3.16228);
check('rlc bp gain at f0', val('fl-rlc-response', { f: 5032.9212 }, 'Gain at the frequency'), 1);
// at f = 2 f0: X = sqrt(L/C)(2 − 0.5) = 474.34; |H| = 100/sqrt(100² + 474.34²) = 0.20628
check('rlc bp gain at 2f0', val('fl-rlc-response', { f: 10065.8424 }, 'Gain at the frequency'), 0.20628);
check('rlc bs gain at 2f0', val('fl-rlc-response', { type: 'bs', f: 10065.8424 }, 'Gain at the frequency'), 0.97849);

// fl-sallen-key: Butterworth, 1 kHz, R = 10 k -> C1 = 1.41421/(2π·1e3·1e4) = 22.508 nF, C2 = 11.254 nF
check('sk C1', val('fl-sallen-key', {}, 'C₁'), 2.25079e-8);
check('sk C2', val('fl-sallen-key', {}, 'C₂'), 1.12540e-8);
// high-pass, C = 10 nF: R1 = 1/(1.41421·2π·1e3·1e-8) = 11254 Ω, R2 = 22508 Ω
check('sk hp R1', val('fl-sallen-key', { type: 'hp' }, 'R₁'), 11253.95);
check('sk equal K', val('fl-sallen-key', { topo: 'equal' }, 'Passband gain'), 3 - Math.SQRT2);
check('sk equal R', val('fl-sallen-key', { topo: 'equal' }, 'R₁ = R₂'), 15915.494);
check('sk cheby 1 dB Q', val('fl-sallen-key', { resp: 'c1' }, 'Q'), 0.9565, 0.1);
check('sk cheby 1 dB f0', val('fl-sallen-key', { resp: 'c1' }, 'Pole frequency'), 1050.0, 0.1);
check('sk bessel f0', val('fl-sallen-key', { resp: 'bessel' }, 'Pole frequency'), 1272.0, 0.1);

// fl-mfb-bp: f0 = 1 kHz, Q = 5, A = 2, C = 10 nF; 2πf0C = 6.28319e-5
check('mfb R1', val('fl-mfb-bp', {}, 'R₁'), 5 / (2 * 6.283185e-5));
check('mfb R2', val('fl-mfb-bp', {}, 'R₂'), 5 / (48 * 6.283185e-5));
check('mfb R3', val('fl-mfb-bp', {}, 'R₃'), 159154.94);

// fl-ladder: Butterworth n = 3 (g = 1, 2, 1), 1 MHz, 50 Ω -> C = 3.1831 nF, L = 15.915 µH
check('ladder C1', val('fl-ladder', {}, 'Element 1'), 3.18310e-9);
check('ladder L2', val('fl-ladder', {}, 'Element 2'), 1.59155e-5);
check('ladder atten at 2fc', val('fl-ladder', {}, 'Attenuation'), 10 * Math.log10(65));
// Chebyshev 0.5 dB n = 3: published g1 = 1.5963, g2 = 1.0967
check('ladder cheby C1', val('fl-ladder', { resp: 'cheby' }, 'Element 1'), 1.5963 / (50 * PI2 * 1e6), 0.1);
check('ladder cheby L2', val('fl-ladder', { resp: 'cheby' }, 'Element 2'), 1.0967 * 50 / (PI2 * 1e6), 0.1);
// Chebyshev 0.5 dB n = 2: published g = 1.4029, 0.7071, load 1.9841
check('ladder cheby n2 load', val('fl-ladder', { resp: 'cheby', n: 2 }, 'Load resistance'), 50 / 1.9841, 0.1);
// high-pass Butterworth n = 3, series first: series C = 1/(1·50·ω) = 3.1831 nF, shunt L = 50/(2ω) = 3.9789 µH
check('ladder hp C1', val('fl-ladder', { type: 'hp', first: 'series' }, 'Element 1'), 3.18310e-9);
check('ladder hp L2', val('fl-ladder', { type: 'hp', first: 'series' }, 'Element 2'), 3.97887e-6);

// fl-order: Ap 1 dB, As 40 dB, k = 2 -> Butterworth 7.62 -> 8; Chebyshev 4.54 -> 5
check('order butter', val('fl-order', {}, 'Butterworth order to use'), 8);
check('order butter exact', val('fl-order', {}, 'Butterworth order (exact)'), 7.618, 0.2);
check('order cheby', val('fl-order', {}, 'Chebyshev order to use'), 5);

// fl-twin-t and oscillators: R = 10 k, C = 10 nF -> 1591.55 Hz
check('twin-t f', val('fl-twin-t', {}, 'Notch frequency'), 1591.549);
check('twin-t R for 60 Hz', val('fl-twin-t', { solve: 'R' }, 'Two series resistors'), 1 / (PI2 * 60 * 1e-8));
check('wien f', val('fl-oscillator', {}, 'Oscillation frequency'), 1591.549);
check('phase-shift f', val('fl-oscillator', { type: 'ps' }, 'Oscillation frequency'), 649.747);
// Colpitts: L = 100 µH, C1 = C2 = 1 nF -> Ce = 0.5 nF, f = 1/(2π·sqrt(5e-14)) = 711.76 kHz
check('colpitts f', val('fl-oscillator', { type: 'col' }, 'Oscillation frequency'), 711762.6);
// Hartley: L = 100 µH total, C = 10 nF -> 159.155 kHz
check('hartley f', val('fl-oscillator', { type: 'har' }, 'Oscillation frequency'), 159154.94);

// fl-crossover: 2 kHz, 8 Ω. Textbook constants: Butterworth L = 0.2251·Z/f, C = 0.1125/(Z·f)
check('xover b2 L', val('fl-crossover', { type: 'b2', f: 2000 }, 'Woofer: series inductor'), 0.2251 * 8 / 2000, 0.1);
check('xover b2 C', val('fl-crossover', { type: 'b2', f: 2000 }, 'Tweeter: series capacitor'), 0.1125 / (8 * 2000), 0.1);
check('xover lr2 L', val('fl-crossover', { type: 'lr2', f: 2000 }, 'Woofer: series inductor'), 0.3183 * 8 / 2000, 0.1);
check('xover b1 C', val('fl-crossover', { type: 'b1', f: 2000 }, 'Tweeter: series capacitor'), 1 / (PI2 * 2000 * 8));

// fl-bode: H = 1e6/(s² + 1000 s + 1e6). At ω = 1000: H = 1/j -> gain 1, phase −90°.
check('bode gain at w0', val('fl-bode', { f: 159.1549431 }, 'Gain at the frequency'), 1);
check('bode phase at w0', val('fl-bode', { f: 159.1549431 }, 'Phase at'), -90);
check('bode dc gain', val('fl-bode', {}, 'DC gain'), 1);
// Q = 1: peak = Q/sqrt(1 − 1/(4Q²)) = 1.1547 (1.2494 dB) at ω0·sqrt(1 − 1/(2Q²)) = 707.1 rad/s = 112.54 Hz
check('bode peak', val('fl-bode', {}, 'Peak gain'), 1.2494, 0.2);
check('bode peak f', val('fl-bode', {}, 'Frequency of the peak'), 112.54, 0.3);
// first-order 1/(s + 1000): −3 dB at 1000 rad/s = 159.15 Hz
check('bode first-order corner', val('fl-bode', { num: '1000', den: '1 1000' }, 'Upper −3 dB'), 159.155, 0.2);
// high-pass s/(s + 1000): −3 dB at 159.15 Hz, measured from the high-frequency gain of 1
check('bode high-pass corner', val('fl-bode', { num: '1 0', den: '1 1000' }, 'Lower −3 dB'), 159.155, 0.2);

// op-gain
check('inv gain', val('op-gain', {}, 'Voltage gain'), -10);
check('inv out', val('op-gain', {}, 'Output voltage'), -1);
check('non gain', val('op-gain', { cfg: 'non' }, 'Voltage gain'), 11);
check('non Rf for gain 10', val('op-gain', { cfg: 'non', solve: 'Rf' }, 'Feedback resistor'), 9000);
check('follower', val('op-gain', { cfg: 'fol' }, 'Output voltage'), 0.1);
check('clip', val('op-gain', { Vin: 5 }, 'Output voltage'), -13.5);

// op-summing: −10k·(1/10k + 2/20k − 0.5/5k) = −1 V
check('summing', val('op-summing', {}, 'Output voltage'), -1);

// op-diff: gain 10, V2 − V1 = 0.05 -> 0.5 V; CMRR at 1%: 20·log(11/0.04) = 48.79 dB
check('diff out', val('op-diff', {}, 'Output voltage'), 0.5);
check('diff gain', val('op-diff', {}, 'Differential gain'), 10);
check('diff cmrr tol', val('op-diff', {}, 'Worst-case CMRR'), 48.787);
// mismatch: R4 = 99k -> gp = (99/109)·11 = 9.99083; Acm = −0.009174; Ad = 9.99541; CMRR = 60.74 dB
check('diff cmrr mismatch', val('op-diff', { R4: 99000 }, 'CMRR with these'), 20 * Math.log10(9.995413 / 0.00917431), 0.1);

// op-inamp: (1 + 50k/1k)·1 = 51; output 51·0.01 = 0.51 V; Rg for 100: 50k/99 = 505.05
check('inamp gain', val('op-inamp', {}, 'Gain'), 51);
check('inamp out', val('op-inamp', {}, 'Output voltage'), 0.51);
check('inamp Rg', val('op-inamp', { solve: 'Rg' }, 'Gain resistor'), 505.0505);

// op-integrator: R = 10 k, C = 100 nF -> fu = 159.155 Hz; at 1 kHz gain 0.159155; ramp −1000 V/s
check('int fu', val('op-integrator', {}, 'Unity-gain frequency'), 159.1549);
check('int gain', val('op-integrator', {}, 'Gain magnitude'), 0.1591549);
check('int ramp', val('op-integrator', {}, 'ramp rate'), -1000);
check('dif gain', val('op-integrator', { type: 'dif' }, 'Gain magnitude'), 6.283185);

// op-schmitt
check('schmitt non VTH', val('op-schmitt', {}, 'Upper threshold'), 2.75);
check('schmitt non VTL', val('op-schmitt', {}, 'Lower threshold'), 2.25);
check('schmitt inv VTH', val('op-schmitt', { cfg: 'inv' }, 'Upper threshold'), 300 / 110);
check('schmitt inv VTL', val('op-schmitt', { cfg: 'inv' }, 'Lower threshold'), 250 / 110);
check('schmitt design non R1', val('op-schmitt', { mode: 'des' }, 'R₁'), 10000);
check('schmitt design non Vref', val('op-schmitt', { mode: 'des' }, 'Reference voltage'), 2.5);
check('schmitt design inv R1', val('op-schmitt', { cfg: 'inv', mode: 'des' }, 'R₁'), 100000 / 9);
check('schmitt design inv Vref', val('op-schmitt', { cfg: 'inv', mode: 'des' }, 'Reference voltage'), 2.5);

// op-bandwidth: 1 MHz / 10 = 100 kHz; 0.35/100k = 3.5 µs; 0.5e6/(2π·10) = 7957.7 Hz
check('bw', val('op-bandwidth', {}, 'Closed-loop'), 100000);
check('rise', val('op-bandwidth', {}, 'rise time'), 3.5e-6);
check('fpbw', val('op-bandwidth', {}, 'Full-power bandwidth'), 7957.747);
// 2π·5 kHz·10 V = 0.31416 V/µs
check('sr needed', val('op-bandwidth', {}, 'Slew rate needed'), 0.3141593);
check('max swing at 5 kHz', val('op-bandwidth', {}, 'Largest peak output'), 15.9155);

// op-dc-error: NG = 11; Vos 1 mV -> 11 mV; Ib 80 nA·100k = 8 mV; Ios 10 nA·100k = 1 mV; total 20 mV
check('dc vos', val('op-dc-error', {}, 'from offset voltage'), 0.011);
check('dc ib', val('op-dc-error', {}, 'from bias current'), 0.008);
check('dc total', val('op-dc-error', {}, 'Worst-case total'), 0.020);
check('dc comp', val('op-dc-error', {}, 'Compensating resistance'), 9090.909);
// with Rp = 9090.9: bias term cancels; offset-current term = 10 nA·(100k + 100k) = 2 mV
check('dc ib compensated', val('op-dc-error', { Rp: 9090.90909 }, 'from offset current'), 0.002);

// op-thermal-noise: 1 k at 300.15 K: sqrt(4·1.380649e-23·300.15·1000) = 4.0714 nV/√Hz
check('thermal density', val('op-thermal-noise', {}, 'density'), 4.0714, 0.05);
// kTB at 290 K, 1 Hz = 4.0039e-21 W = −173.975 dBm
check('thermal dBm', val('op-thermal-noise', { T: 16.85 }, 'Available noise power', ), 4.00388e-21, 0.05);

// op-noise: en 10 nV, in 1 pA, Rs 1k, R1 1k, Rf 9k (Rp 900), 25°C (298.15 K), B 20 kHz
(function () {
  var kT4 = 4 * 1.380649e-23 * 298.15;
  var tot = Math.sqrt(1e-16 + kT4 * 1000 + 1e-18 + kT4 * 900 + Math.pow(1e-12 * 900, 2));
  check('noise density', val('op-noise', {}, 'Total input-referred'), tot * 1e9);
  check('noise out', val('op-noise', {}, 'Output noise (RMS)'), 10 * tot * Math.sqrt(20000));
  check('noise snr', val('op-noise', {}, 'Signal-to-noise'), 20 * Math.log10(0.01 / (tot * Math.sqrt(20000))));
})();
check('noise density rough', val('op-noise', {}, 'Total input-referred'), 11.5, 2);

// op-tia: Cf = sqrt(1e-11/(2π·1e6·1e7)) = 0.39894 pF; Vout = 1 V
check('tia Cf', val('op-tia', {}, 'Feedback capacitor'), 3.98942e-13);
check('tia out', val('op-tia', {}, 'Output voltage'), 1);

// op-555: R1 1k, R2 10k, C 100n: f = 1.4427/(21000·1e-7) = 687.0 Hz; duty 11/21; mono 1.0986·1k·100n
check('555 f', val('op-555', {}, 'Frequency'), 1 / (Math.LN2 * 21000 * 1e-7));
check('555 f textbook', val('op-555', {}, 'Frequency'), 1.44 / (21000 * 1e-7), 0.3);
check('555 duty', val('op-555', {}, 'Duty cycle'), 100 * 11 / 21);
check('555 mono', val('op-555', { mode: 'mono' }, 'pulse width'), 1.1 * 1000 * 1e-7, 0.2);
// design 1 kHz, 60%, 100 nF: tL = 0.4 ms -> R2 = 5770.8; tH = 0.6 ms -> R1 = 8656.2 − 5770.8 = 2885.4
check('555 design R2', val('op-555', { mode: 'des' }, 'R₂'), 0.0004 / (Math.LN2 * 1e-7));
check('555 design R1', val('op-555', { mode: 'des' }, 'R₁'), 0.0002 / (Math.LN2 * 1e-7));
check('555 design f', val('op-555', { mode: 'des' }, 'Frequency'), 1000);

// op-adc: 12 bit, 3.3 V: LSB = 0.80566 mV; 1.65 V -> code 2048 (0x800); SNR 74.0 dB; ENOB (68 − 1.76)/6.02 = 11.003
check('adc lsb', val('op-adc', {}, 'LSB size'), 3.3 / 4096);
check('adc code', val('op-adc', {}, 'Output code'), '2,048');
check('adc hex', val('op-adc', {}, 'hexadecimal'), '0x800');
check('adc snr', val('op-adc', {}, 'Ideal SNR'), 74.0);
check('adc enob', val('op-adc', {}, 'Effective number'), 11.0033);

// op-shunt: 10 A, 10 mΩ, gain 20: 0.1 V, 1 W, 2 V; per step 3.3/4096/0.2 = 4.0283 mA
check('shunt v', val('op-shunt', {}, 'Shunt voltage'), 0.1);
check('shunt p', val('op-shunt', {}, 'Power in the shunt'), 1);
check('shunt out', val('op-shunt', {}, 'Amplifier output'), 2);
check('shunt step', val('op-shunt', {}, 'Current per ADC step'), 3.3 / 4096 / 0.2);
