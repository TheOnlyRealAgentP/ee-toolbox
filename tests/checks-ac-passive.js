// Hand-calculated expected values for tools-ac-passive.js
var PI = Math.PI;
// --- AC ---
check('reactance XL', val('ac-reactance', { f: 1000, L: 0.01, C: 1e-7 }, 'Inductive reactance'), 62.832, 0.05);
check('reactance XC', val('ac-reactance', { f: 1000, L: 0.01, C: 1e-7 }, 'Capacitive reactance'), 1591.55, 0.05);
check('reactance f0', val('ac-reactance', {}, 'Frequency where'), 5032.9, 0.05);
// series R=100, XL=628.32, XC=159.155 at 10 kHz: X=469.16, |Z|=479.70, angle 77.97 deg
check('rlc series |Z|', val('ac-rlc', {}, 'Impedance magnitude'), 479.70, 0.05);
check('rlc series phase', val('ac-rlc', {}, 'Phase angle'), 77.97, 0.05);
check('rlc series current', val('ac-rlc', {}, 'Current'), 10 / 479.70, 0.05);
check('rlc series Q', val('ac-rlc', {}, 'Q at resonance'), 3.1623, 0.05);
// parallel R=100, L=10mH, C=100nF at f0: Z = R
check('rlc parallel at resonance', val('ac-rlc', { kind: 'p', f: 5032.92 }, 'Impedance magnitude'), 100, 0.05);
// (3+j4)(1-j2) = 11 - j2 ; (3+j4)/(1-j2) = -1 + j2 ; sum 4 + j2
check('phasor product', val('ac-phasor', {}, 'A × B'), '11 − j2');
check('phasor quotient', val('ac-phasor', {}, 'A ÷ B'), '-1 + j2');
check('phasor sum', val('ac-phasor', {}, 'A + B'), '4 + j2');
check('phasor polar in', val('ac-phasor', { fa: 'p', a1: 5, a2: 53.130102 }, 'A'), '3 + j4');
// RC divider with Xc = R: |Vc| = 10/sqrt2 at -45 deg
check('ac-solver |V(2)|', val('ac-solver', { f: 159.1549431, net: 'V1 1 0 10\nR1 1 2 1000\nC1 2 0 1u' }, '|V(2)|'), 7.0711, 0.05);
check('ac-solver angle', val('ac-solver', { f: 159.1549431, net: 'V1 1 0 10\nR1 1 2 1000\nC1 2 0 1u' }, 'Angle of V(2)'), -45, 0.05);
// RL divider with XL = R: |VL| = 7.0711 at +45 deg
check('ac-solver RL', val('ac-solver', { f: 1000 / (2 * PI), net: 'V1 1 0 10\nR1 1 2 100\nL1 2 0 100m' }, 'Angle of V(2)'), 45, 0.05);
// current source 2 mA into node 1 with 1k to ground: 2 V
check('ac-solver I source', val('ac-solver', { net: 'I1 0 1 2m\nR1 1 0 1k' }, '|V(1)|'), 2, 0.01);
check('rms sine', val('ac-rms', { wave: 'sine', known: 'pk', x: 10 }, 'RMS'), 7.0711, 0.01);
check('rms triangle', val('ac-rms', { wave: 'tri', known: 'pk', x: 10 }, 'RMS'), 5.7735, 0.01);
check('rms from Vrms 120', val('ac-rms', { wave: 'sine', known: 'rms', x: 120 }, 'Peak-to-peak'), 339.41, 0.01);
check('rms half wave avg', val('ac-rms', { wave: 'half', known: 'pk', x: 10 }, 'Average'), 3.1831, 0.01);
check('rms pulse 25%', val('ac-rms', { wave: 'pulse', known: 'pk', x: 10, D: 25 }, 'RMS'), 5, 0.01);
check('triangle S', val('ac-power-triangle', { known: 'PPF', P: 8000, pf: 0.8 }, 'Apparent power'), 10000, 0.01);
check('triangle Q', val('ac-power-triangle', { known: 'PPF', P: 8000, pf: 0.8 }, 'Reactive power'), 6000, 0.01);
check('triangle I', val('ac-power-triangle', { known: 'PPF', P: 8000, pf: 0.8, V: 240 }, 'Line current'), 41.667, 0.01);
check('triangle PQ pf', val('ac-power-triangle', { known: 'PQ', P: 3000, Q: 4000 }, 'Power factor P/S'), 0.6, 0.01);
// Q1 = 10000*tan(acos .7) = 10202.0 ; Q2 = 10000*tan(acos .95) = 3286.8 ; Qc = 6915.2 ; C = Qc/(377*240^2) = 318.5 uF
check('pfc Qc', val('ac-pfc', {}, 'Capacitor reactive power'), 6915.2, 0.05);
check('pfc C', val('ac-pfc', {}, 'Capacitance'), 318.46e-6, 0.1);
check('maxpower conj', val('ac-maxpower', {}, 'Power in the load'), 0.5, 0.01);
check('maxpower resistive', val('ac-maxpower', {}, 'Best purely resistive'), 58.310, 0.01);
// 50 ohm source, 100 ohm load, 10 V: P = 100*100/150^2 = 0.4444
check('maxpower mismatch', val('ac-maxpower', { Xs: 0, RL: 100, XL: 0 }, 'Power in the load'), 0.44444, 0.01);
check('ser-par Rp', val('ac-ser-par', { R: 10, X: 20 }, 'parallel resistance'), 50, 0.01);
check('ser-par Xp', val('ac-ser-par', { R: 10, X: 20 }, 'parallel reactance'), 25, 0.01);
check('par-ser Rs', val('ac-ser-par', { dir: 'p2s', R: 50, X: 25 }, 'series resistance'), 10, 0.01);
check('coupled M', val('ac-coupled', {}, 'Mutual inductance'), 0.003, 0.01);
check('coupled aiding', val('ac-coupled', {}, 'Series aiding'), 0.019, 0.01);
check('coupled opposing', val('ac-coupled', {}, 'Series opposing'), 0.007, 0.01);
check('coupled k from M', val('ac-coupled', { mode: 'M', M: 0.003 }, 'Coupling coefficient'), 0.5, 0.01);
// --- Passive ---
check('color 4-band 4.7k', val('pc-color-decode', {}, 'Resistance'), 4700, 0.001);
check('color 5-band 47k', val('pc-color-decode', { n: '5' }, 'Resistance'), 47000, 0.001);
check('color brown black gold = 1 ohm', val('pc-color-decode', { d1: 'brown', d2: 'black', m: 'gold' }, 'Resistance'), 1, 0.001);
check('color max', val('pc-color-decode', {}, 'Maximum'), 4935, 0.001);
check('encode 4.7k', val('pc-color-encode', {}, 'Bands'), 'yellow,  violet,  red,  gold');
check('encode 10 ohm', val('pc-color-encode', { R: 10 }, 'Bands'), 'brown,  black,  black,  gold');
check('encode 5-band 1k', val('pc-color-encode', { R: 1000, n: '5', tol: 'brown' }, 'Bands'), 'brown,  black,  black,  brown,  brown');
check('encode 0.47', val('pc-color-encode', { R: 0.47 }, 'Bands'), 'yellow,  violet,  silver');
check('estd E12 5k', val('pc-estd', { R: 5000, n: '12' }, 'Nearest standard'), 4700, 0.001);
check('estd E24 5k', val('pc-estd', { R: 5000, n: '24' }, 'Nearest standard'), 5100, 0.001);
check('estd E96 5k', val('pc-estd', { R: 5000, n: '96' }, 'Nearest standard'), 4990, 0.001);
check('estd E24 below', val('pc-estd', { R: 5000, n: '24' }, 'at or below'), 4700, 0.001);
check('estd exact', Math.abs(val('pc-estd', { R: 4700, n: '12' }, 'Error of')) < 1e-9 ? 1 : 0, 1);
// E24, 5 V to 3.3 V: best ratio is 4.7k over 9.1k -> 3.2971 V
check('divider pair R1', val('pc-divider-pair', {}, 'Top resistor'), 4700, 0.001);
check('divider pair R2', val('pc-divider-pair', {}, 'Bottom resistor'), 9100, 0.001);
check('divider pair Vout', val('pc-divider-pair', {}, 'Actual output'), 3.2971, 0.01);
check('smd 472', val('pc-smd', { code: '472' }, 'Resistance'), 4700, 0.001);
check('smd 4702', val('pc-smd', { code: '4702' }, 'Resistance'), 47000, 0.001);
check('smd 4R7', val('pc-smd', { code: '4R7' }, 'Resistance'), 4.7, 0.001);
check('smd R47', val('pc-smd', { code: 'R47' }, 'Resistance'), 0.47, 0.001);
check('smd EIA96 01C = 10k', val('pc-smd', { code: '01C' }, 'Resistance'), 10000, 0.001);
check('smd EIA96 68X = 49.9', val('pc-smd', { code: '68X' }, 'Resistance'), 49.9, 0.001);
check('cap 104', val('pc-smd', { kind: 'C', code: '104' }, 'Capacitance'), 1e-7, 0.001);
check('cap 222J', val('pc-smd', { kind: 'C', code: '222J' }, 'In picofarads'), 2200, 0.001);
check('cap 222J tol', val('pc-smd', { kind: 'C', code: '222J' }, 'Tolerance'), '±5%');
check('parallel plate', val('pc-cap-geom', { A: 1e-4, d: 1e-4, er: 1 }, 'Capacitance'), 8.854e-12, 0.01);
// coax b/a = 3.5, er = 2.25: 2*pi*8.854e-12*2.25/ln(3.5) = 99.9 pF/m
check('coax', val('pc-cap-geom', { kind: 'coax', a: 0.001, b: 0.0035, len: 1, er: 2.25 }, 'Capacitance'), 99.92e-12, 0.1);
// Wheeler: r = 0.5 in, l = 1 in, N = 20: 0.25*400/(4.5+10) = 6.897 uH
check('wheeler single', val('pc-coil', {}, 'Inductance'), 6.8966e-6, 0.01);
// multi-layer: a=0.5, b=1, c=0.19685 in, N=20: 0.8*0.25*400/(3+9+1.9685) = 5.727 uH
check('wheeler multi', val('pc-coil', { kind: 'multi' }, 'Inductance'), 5.7272e-6, 0.02);
// toroid: 2e-7*N^2*h*ln(2) = 2e-7*1e4*0.01*0.693147 = 13.863 uH with N = 100
check('toroid', val('pc-coil', { kind: 'tor', N: 100 }, 'Inductance'), 1.3863e-5, 0.01);
// solenoid: mu0*N^2*A/l = 1.2566e-6*400*5.0671e-4/0.0254 = 10.027 uH
check('solenoid', val('pc-coil', { kind: 'sol' }, 'Inductance'), 1.0027e-5, 0.02);
// wire: 2e-7*0.1*(ln(400) - 0.75) = 104.83 nH
check('straight wire', val('pc-coil', { kind: 'wire' }, 'Inductance'), 1.0483e-7, 0.01);
// copper 100 m of 1 mm wire: 1.724e-8*100/7.854e-7 = 2.195 ohm
check('wire R', val('pc-wire-res', {}, 'Resistance at 20'), 2.1951, 0.02);
check('wire R hot', val('pc-wire-res', { T: 70 }, 'Resistance at temperature'), 2.1951 * (1 + 0.00393 * 50), 0.02);
check('thermistor at R0', val('pc-thermistor', { R: 10000 }, 'Temperature'), 25, 0.01);
check('thermistor r2t', val('pc-thermistor', {}, 'Temperature'), 1 / (1 / 298.15 + Math.log(0.5) / 3950) - 273.15, 0.01);
check('thermistor t2r', val('pc-thermistor', { mode: 't2r' }, 'Resistance'), 3588, 0.1);
// Steinhart-Hart at 10k with the example coefficients gives about 25 C
check('thermistor SH', val('pc-thermistor', { mode: 'sh', R: 10000 }, 'Temperature'), 25.0, 0.5);
// R = 10 / (1e-4 * ln 8) = 48090 ohm
check('bleed R', val('pc-bleed', {}, 'Resistor'), 48090, 0.02);
check('bleed t', val('pc-bleed', { mode: 't', R: 48090 }, 'Time to reach'), 10, 0.02);
check('bleed power', val('pc-bleed', {}, 'Peak power'), 160000 / 48090, 0.02);
// Xc = 1/(2*pi*120*1e-4) = 13.263 ; DF = 0.1/13.263 = 0.00754 ; P = 4*0.1 = 0.4
check('esr Xc', val('pc-esr', {}, 'Capacitive reactance'), 13.263, 0.02);
check('esr DF', val('pc-esr', {}, 'Dissipation factor tan'), 0.0075398, 0.02);
check('esr power', val('pc-esr', {}, 'Power dissipated'), 0.4, 0.01);
check('esr from DF', val('pc-esr', { mode: 'df', df: 0.02 }, 'ESR'), 0.26526, 0.02);
check('derate', val('pc-derate', {}, 'Allowed power'), 0.25 * 55 / 85, 0.01);
check('derate cool', val('pc-derate', { Ta: 25 }, 'Allowed power'), 0.25, 0.01);
// --- General ---
function U(name) { var t = EE.tools.find(function (x) { return x.id === 'gn-convert'; }); return t.inputs[0].options.filter(function (o) { return o[1] === name; })[0][0]; }
// Exact row lookup for the converter (labels such as "J" are substrings of others).
function conv(from, x, to) { return run('gn-convert', { from: U(from), x: x })._list.filter(function (p) { return p[0] === to; })[0][1]; }
check('convert kWh to J', conv('Energy: kWh', 1, 'J'), '3600000');
check('convert 1 W to dBm', conv('Power: W', 1, 'dBm'), '30');
check('convert 0 dBm to mW', conv('Power: dBm', 0, 'mW'), '1');
check('convert 100 C to F', conv('Temperature: °C', 100, '°F'), '212');
check('convert in to mm', conv('Length: in', 1, 'mm'), '25.4');
check('convert 1 mAh to C', conv('Charge: mAh', 1, 'C'), '3.6');
check('convert 1 T to gauss', conv('Magnetic flux density: T', 1, 'gauss'), '10000');
check('convert 1 kHz period', conv('Frequency: kHz', 1, 'period in ms'), '1');
check('convert pi rad', conv('Angle: radian', PI, 'degree'), '180');
check('convert 1 eV', conv('Energy: eV', 1, 'J'), '1.602177e-19');
check('db power ratio 2', val('gn-db', { from: 'pr', x: 2 }, 'Decibels'), 3.0103, 0.01);
check('db voltage ratio 2', val('gn-db', { from: 'vr', x: 2 }, 'Decibels'), 6.0206, 0.01);
check('db 20 dB', val('gn-db', { from: 'db', x: 20 }, 'Voltage or current ratio'), 10, 0.01);
check('db 1 W', val('gn-db', { from: 'w', x: 1 }, 'dBm'), 30, 0.01);
// 0 dBm in 50 ohm: sqrt(0.001*50) = 0.22361 V
check('db 0 dBm volts', val('gn-db', { from: 'dbm', x: 0, Z: 50 }, 'Voltage (RMS)'), 0.22361, 0.01);
check('db 0.7746 V = 0 dBu', Math.abs(val('gn-db', { from: 'v', x: 0.7745966692, Z: 600 }, 'dBu')) < 1e-6 ? 1 : 0, 1);
check('linsolve x1', val('gn-linsolve', {}, 'x1'), 1, 0.001);
check('linsolve x2', val('gn-linsolve', {}, 'x2'), 3, 0.001);
check('linsolve det', val('gn-linsolve', {}, 'Determinant'), 5, 0.001);
check('linsolve 3x3', val('gn-linsolve', { m: '1 1 1 6\n0 2 5 -4\n2 5 -1 27' }, 'x1'), 5, 0.001);
// s^2 + 2s + 5 -> -1 +/- j2
check('roots complex', val('gn-polyroots', {}, 'Root 1'), '-1 − j2');
check('roots complex 2', val('gn-polyroots', {}, 'Root 2'), '-1 + j2');
// (s-1)(s-2)(s+3) = s^3 - 7s + 6
check('roots cubic 1', val('gn-polyroots', { c: '1 0 -7 6' }, 'Root 1'), '-3');
check('roots cubic 3', val('gn-polyroots', { c: '1 0 -7 6' }, 'Root 3'), '2');
check('roots s^2+1', val('gn-polyroots', { c: '1 0 1' }, 'Root 2'), 'j1');
check('tolerance nominal', val('gn-tolerance', { list: '100 5\n200 1' }, 'Nominal total'), 300, 0.001);
check('tolerance worst', val('gn-tolerance', { list: '100 5\n200 1' }, 'Worst-case deviation'), 7, 0.001);
check('tolerance rss', val('gn-tolerance', { list: '100 5\n200 1' }, 'RSS deviation'), 5.3852, 0.01);
// equal 1% resistors: max ratio = 1.01/(0.99+1.01) = 0.505
check('tolerance divider', val('gn-tolerance', { mode: 'div', list: '1000 1\n1000 1' }, 'Worst-case maximum ratio'), 0.505, 0.001);
