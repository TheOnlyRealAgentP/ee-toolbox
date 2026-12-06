// Hand-calculated expected values for tools-power-wiring.js
var S3 = Math.sqrt(3);

// ---- Power systems ----
// 480 V wye, Z = 8 + j6 (|Z| = 10): Vph = 277.13, I = 27.713, P = 3 I² 8
check('3ph wye line current', val('ps-3ph', {}, 'Line current'), 27.713);
check('3ph wye P', val('ps-3ph', {}, 'Real power'), 18432);
check('3ph wye Q', val('ps-3ph', {}, 'Reactive power'), 13824);
check('3ph delta line current', val('ps-3ph', { conn: 'D' }, 'Line current'), 83.138);
check('3ph delta P = 3x wye', val('ps-3ph', { conn: 'D' }, 'Real power'), 55296);
// Vph = 120, Za = Zb = 10, Zc = 20: In = 12 + 12∠-120 + 6∠120 = 3 - j5.196 -> 6 A
check('unbal neutral current', val('ps-unbal', { VL: 120 * S3 }, 'Neutral current magnitude'), 6);
check('unbal P', val('ps-unbal', { VL: 120 * S3 }, 'Total real power'), 3600);
check('unbal neutral shift', val('ps-unbal', { VL: 120 * S3, n: 'float' }, 'Neutral shift voltage magnitude'), 24);
// 3-phase 480 V 100 A pf 0.85
check('convert S', val('ps-convert', {}, 'Apparent power'), 83138.4);
check('convert P', val('ps-convert', {}, 'Real power'), 70667.7);
check('convert amps from kW 1ph', val('ps-convert', { ph: '1', mode: 'P', V: 240, P: 4800, pf: 0.8 }, 'Current'), 25);
// 100 kW 0.7 -> 0.95: Qc = 100k (1.0202 - 0.32868) = 69152 var; C delta = Qc / (3 w V²)
check('pfc kvar', val('ps-pfc3', {}, 'Capacitor bank rating'), 69152, 0.1);
check('pfc C delta', val('ps-pfc3', {}, 'Capacitance per phase'), 69152 / (3 * 2 * Math.PI * 60 * 480 * 480), 0.1);
check('pfc C wye = 3x', val('ps-pfc3', { conn: 'Y' }, 'Capacitance per phase'), 69152 / (2 * Math.PI * 60 * 480 * 480), 0.1);
check('pu Zbase', val('ps-pu', {}, 'Base impedance'), 190.44);
check('pu Ibase', val('ps-pu', {}, 'Base current'), 418.37);
check('pu Z', val('ps-pu', {}, 'Actual impedance in per unit'), 0.1);
check('pu change of base', val('ps-pu', {}, 'on the new base'), 0.2);
// 1000 kVA 480 V 5.75%: IFL = 1202.8 A, Isc = 20918 A
check('fault IFL', val('ps-fault-xfmr', {}, 'Full-load'), 1202.8);
check('fault Isc infinite bus', val('ps-fault-xfmr', {}, 'Symmetrical fault current'), 20918, 0.1);
check('fault with source 100 MVA', val('ps-fault-xfmr', { Ssc: 100e6 }, 'Symmetrical fault current'), 1202.81 / 0.0675, 0.1);
check('symcomp balanced V1', val('ps-symcomp', { m1: 1, a1: 0, m2: 1, a2: -120, m3: 1, a3: 120 }, 'Positive sequence magnitude'), 1);
check('symcomp balanced V2', val('ps-symcomp', { m1: 1, a1: 0, m2: 1, a2: -120, m3: 1, a3: 120 }, 'Negative sequence magnitude'), 0);
check('symcomp single phase V0', val('ps-symcomp', { m1: 3, a1: 0, m2: 0, a2: 0, m3: 0, a3: 0 }, 'Zero sequence magnitude'), 1);
check('symcomp reverse phase b', val('ps-symcomp', { dir: 's2p', m1: 1, a1: 0, m2: 1, a2: 0, m3: 1, a3: 0 }, 'Phase b magnitude'), 0);
check('symcomp reverse phase a', val('ps-symcomp', { dir: 's2p', m1: 1, a1: 0, m2: 1, a2: 0, m3: 1, a3: 0 }, 'Phase a magnitude'), 3);
// X1 = X2 = 0.2, X0 = 0.1
check('fault 3ph', val('ps-faults', {}, 'Three-phase'), 5);
check('fault SLG', val('ps-faults', {}, 'Single line-to-ground'), 6);
check('fault LL', val('ps-faults', {}, 'Line-to-line fault'), S3 / 0.4);
check('fault DLG line', val('ps-faults', {}, 'Double line-to-ground fault: line'), 5.728, 0.1);
check('fault DLG ground', val('ps-faults', {}, 'Double line-to-ground fault: ground'), 7.5);
// short line: VR = 1000 V/phase, I = 100 A pf 1, R = 1, X = 0 -> VS = 1100, eff = 300/330, reg = 10%
check('line VS', val('ps-line', { VR: 1000 * S3, PR: 300000, pf: 1, R: 1, X: 0, Y: 0 }, 'Sending-end voltage (line'), 1100 * S3);
check('line eff', val('ps-line', { VR: 1000 * S3, PR: 300000, pf: 1, R: 1, X: 0, Y: 0 }, 'Efficiency'), 90.909);
check('line reg', val('ps-line', { VR: 1000 * S3, PR: 300000, pf: 1, R: 1, X: 0, Y: 0 }, 'Voltage regulation'), 10);
// pure reactance, pf 1: VS = sqrt(1000² + (100·5)²) = 1118.03
check('line VS reactive', val('ps-line', { VR: 1000 * S3, PR: 300000, pf: 1, R: 0, X: 5, Y: 0 }, 'Sending-end voltage (line'), 1118.034 * S3);
// D = 1 m equilateral, r = 10 mm: L = 2e-7 ln(1/0.007788) = 9.7104e-7 H/m, C = 2 pi e0 / ln(100) = 1.2080e-11 F/m
check('line L', val('ps-line-lc', { D12: 1, D23: 1, D31: 1, r: 0.01, gmr: 0 }, 'Inductance per km'), 9.7104e-4, 0.1);
check('line C', val('ps-line-lc', { D12: 1, D23: 1, D31: 1, r: 0.01, gmr: 0 }, 'Capacitance to neutral per km'), 1.2080e-8, 0.1);
check('sil Zc', val('ps-sil', { L: 0.001, C: 1e-8 }, 'Surge impedance Z'), 316.228);
check('sil', val('ps-sil', { L: 0.001, C: 1e-8 }, 'Surge impedance loading'), 345000 * 345000 / 316.228);
check('transfer P', val('ps-transfer', {}, 'Real power transferred'), 529e6);
check('transfer Pmax', val('ps-transfer', {}, 'Maximum power'), 1058e6);
check('transfer angle', val('ps-transfer', { Pq: 529e6 }, 'Angle for the given power'), 30);
check('load factor', val('ps-factors', {}, 'Load factor'), 0.5);
check('demand factor', val('ps-factors', {}, 'Demand factor'), 0.625);
check('diversity factor', val('ps-factors', {}, 'Diversity factor'), 1.3);
check('cost energy', val('ps-cost', {}, 'Energy for the period'), 360);
check('cost total', val('ps-cost', {}, 'Total cost for the period'), 43.2);
check('dispatch P1', val('ps-dispatch', {}, 'Unit 1 output'), 265);
check('dispatch lambda', val('ps-dispatch', {}, 'Unit 2 incremental'), 9.12);

// ---- Machines and transformers ----
check('ideal V2', val('mt-ideal', {}, 'Secondary voltage'), 240);
check('ideal I1', val('mt-ideal', {}, 'Primary current'), 10);
check('ideal Z referred', val('mt-ideal', {}, 'referred to the primary'), 240);
check('tests Rc', val('mt-tests', {}, 'Core loss resistance'), 480);
check('tests Xm', val('mt-tests', {}, 'Magnetizing reactance'), 240 / Math.sqrt(4 - 0.25));
check('tests Req', val('mt-tests', {}, 'Equivalent resistance'), 1.5);
check('tests Xeq', val('mt-tests', {}, 'Equivalent reactance'), Math.sqrt(2.4 * 2.4 - 1.5 * 1.5));
// 10 kVA 240 V, 0.1 + j0.2, 0.8 lag: V1 = |248.333 + j4.1667| = 248.368
check('xfmr regulation', val('mt-regeff', {}, 'Voltage regulation'), 3.4868, 0.2);
check('xfmr efficiency', val('mt-regeff', {}, 'Efficiency'), 100 * 8000 / (8000 + 100 + 173.611));
check('xfmr max eff load', val('mt-regeff', {}, 'Load for maximum efficiency'), 100 * Math.sqrt(100 / 173.611));
check('auto rating', val('mt-auto', {}, 'Autotransformer rating'), 110000);
check('auto VH', val('mt-auto', {}, 'High-side voltage'), 2640);
check('3ph conn DY', val('mt-3ph-conn', { c: 'DY', VL: 13800, a: 13800 / 277.128 }, 'Secondary line-to-line'), 480, 0.1);
check('3ph conn YD', val('mt-3ph-conn', { c: 'YD', VL: 13800, a: 10 }, 'Secondary line-to-line'), 13800 / (S3 * 10));
check('sync speed', val('mt-sync-speed', {}, 'Synchronous speed'), 1800);
check('slip', val('mt-sync-speed', {}, 'Slip'), 2.7778);
check('rotor freq', val('mt-sync-speed', {}, 'Rotor frequency'), 1.6667);
// Chapman, Electric Machinery Fundamentals, examples on a 460 V 25 hp 4-pole motor at s = 2.2%
check('induction I1', val('mt-induction', {}, 'Stator current'), 18.88, 1.5);
check('induction Pag', val('mt-induction', {}, 'Air-gap power'), 11845, 1.5);
check('induction torque', val('mt-induction', {}, 'Induced torque'), 62.8, 1.5);
check('induction Pout', val('mt-induction', {}, 'Output power'), 10485, 1.5);
check('induction efficiency', val('mt-induction', {}, 'Efficiency'), 83.7, 1.5);
check('induction Tmax', val('mt-induction', {}, 'Breakdown'), 229, 1.5);
// The textbook rounds XTH to X1 (giving 19.8% and 104 N·m). With the exact Thevenin impedance
// ZTH = jXM(R1 + jX1)/(R1 + j(X1 + XM)) = 0.590 + j1.075: smax = 0.332/sqrt(0.590² + 1.539²) = 0.2014,
// Tstart = 3 x 255.2² x 0.332 / (188.5 x (0.922² + 1.539²)) = 106.9
check('induction s at Tmax', val('mt-induction', {}, 'Slip at breakdown'), 20.14, 0.5);
check('induction Tstart', val('mt-induction', {}, 'Starting torque'), 106.9, 1);
check('torque from hp', val('mt-torque', {}, 'Torque'), 7456.9987 / (1750 * 2 * Math.PI / 60));
check('power from torque', val('mt-torque', { mode: 'P', T: 10, n: 100 }, 'Power'), 1000);
check('FLA 3ph', val('mt-fla', {}, 'Full-load current'), 7456.9987 / (S3 * 460 * 0.9 * 0.85));
check('FLA dc', val('mt-fla', { ph: 'dc', P: 1000, V: 100, eff: 80 }, 'Full-load current'), 12.5);
check('dc shunt Ea', val('mt-dc-motor', {}, 'Back EMF'), 240);
check('dc shunt speed', val('mt-dc-motor', {}, 'Speed'), 160 * 60 / (2 * Math.PI));
check('dc shunt torque', val('mt-dc-motor', {}, 'Developed torque'), 75);
check('dc shunt efficiency', val('mt-dc-motor', {}, 'Efficiency'), 100 * 11500 / 13000);
check('dc series Ea', val('mt-dc-motor', { type: 'series', Ra: 0.1 }, 'Back EMF'), 240);
check('dc series torque', val('mt-dc-motor', { type: 'series', Ra: 0.1 }, 'Developed torque'), 75);
check('dc gen lap', val('mt-dc-gen', {}, 'Generated EMF'), 200);
check('dc gen wave', val('mt-dc-gen', { w: 'wave' }, 'Generated EMF'), 400);
check('dc gen terminal', val('mt-dc-gen', {}, 'Terminal voltage'), 190);
// Vph = 277.128, I = 60 A at 0.8 lag, Xs = 1: EA = 313.128 + j48
check('syncgen EA', val('mt-syncgen', { S: S3 * 480 * 60 }, 'Internal generated voltage'), Math.hypot(313.128, 48));
check('syncgen delta', val('mt-syncgen', { S: S3 * 480 * 60 }, 'angle'), Math.atan2(48, 313.128) * 180 / Math.PI);
check('stepper rpm', val('mt-stepper', {}, 'Shaft speed'), 300);
check('stepper max', val('mt-stepper', {}, 'Maximum speed'), 450);
check('gear reflected J', val('mt-gear', {}, 'reflected to the motor'), 0.002);
check('gear torque', val('mt-gear', {}, 'Load torque at the motor'), 10 / 4.5);
check('start current', val('mt-start', {}, 'Starting current'), 390);
check('start dip', val('mt-start', {}, 'voltage dip'), 100 * (S3 * 480 * 390) / (S3 * 480 * 390 + 10e6));

// ---- Wiring and PCB ----
// 12 AWG: d = 0.005 x 92^(24/39) in = 0.0808 in = 2.053 mm, A = 3.31 mm², copper 5.21 ohm/km
check('awg 12 diameter', val('wp-awg', {}, 'Diameter'), 2.053, 0.1);
check('awg 12 area', val('wp-awg', {}, 'Cross-section area'), 3.309, 0.1);
check('awg 12 R/km', val('wp-awg', {}, 'Resistance per km'), 5.211, 0.2);
check('awg 4/0 diameter', val('wp-awg', { n: '-3' }, 'Diameter'), 11.684, 0.1);
check('awg 36 diameter in', val('wp-awg', { n: '36' }, 'Diameter'), 0.127, 0.1);
// 12 V DC, 10 A, 5 m one way, 12 AWG at 20 C: drop = 2 x 10 x 5 x 5.211e-3 = 0.5211 V
check('vdrop dc', val('wp-vdrop', { sys: 'dc', V: 12, I: 10, len: 5, T: 20 }, 'Voltage drop'), 0.5211, 0.2);
check('vdrop 3ph ratio', val('wp-vdrop', { sys: '3', V: 12, I: 10, len: 5, T: 20 }, 'Voltage drop'), 0.5211 * S3 / 2, 0.2);
check('vdrop custom area', val('wp-vdrop', { sys: 'dc', n: 'x', A: 1e-6, V: 100, I: 1, len: 100, T: 20 }, 'Voltage drop'), 3.448);
// A = 2 x 1.724e-8 x 5 x 10 / 0.36 = 4.789 mm² -> 10 AWG (5.26 mm²)
check('minsize area', val('wp-minsize', {}, 'Minimum conductor area'), 4.789, 0.1);
check('minsize awg', val('wp-minsize', {}, 'Smallest standard size'), '10 AWG');
check('ampacity 12 cu 75', val('wp-ampacity', {}, 'Allowable ampacity'), 25);
check('ampacity 4/0 al 90', val('wp-ampacity', { size: '4/0', mat: 'al', rate: '90' }, 'Allowable ampacity'), 205);
check('ampacity 6 cu 60', val('wp-ampacity', { size: '6', rate: '60' }, 'Allowable ampacity'), 55);
check('breaker min', val('wp-breaker', {}, 'Minimum rating'), 50);
check('breaker std', val('wp-breaker', {}, 'Next standard rating'), 50);
check('breaker std up', val('wp-breaker', { Ic: 33, In: 10 }, 'Next standard rating'), 60);
// copper, 1 mm diameter, 10 m: R = 1.724e-8 x 10 / 7.854e-7 = 0.2195
check('wire R', val('wp-wire-r', {}, 'Resistance'), 0.2195, 0.1);
check('wire P', val('wp-wire-r', {}, 'Power dissipated'), 25 * 0.2195, 0.1);
// 24 AWG: d = 0.0201 in, 404 cmil
check('preece', val('wp-fusing', {}, 'Preece'), 29.2, 0.5);
check('onderdonk', val('wp-fusing', {}, 'Onderdonk'), 59.1, 0.5);
// 1 A, 10 C, 1 oz external: A = (1 / (0.048 x 10^0.44))^(1/0.725) = 16.30 mil², width = 11.83 mil = 0.3004 mm
check('trace width mil', val('wp-trace', {}, 'Trace width'), 11.83, 0.3);
check('trace width mm', val('wp-trace', {}, 'Required trace width'), 0.3004, 0.3);
check('trace current round trip', val('wp-trace', { mode: 'i', W: 11.826 * 2.54e-5 }, 'Maximum current'), 1, 0.3);
check('trace internal needs more area', val('wp-trace', { layer: 'int' }, 'Cross-section area'), 16.296 * Math.pow(2, 1 / 0.725), 0.3);
// 0.254 mm x 35 um x 100 mm at 20 C: R = 1.724e-8 x 0.1 / (2.54e-4 x 3.5e-5) = 0.1939
check('trace R', val('wp-trace-r', {}, 'Trace resistance'), 0.1939, 0.1);
check('sheet R', val('wp-trace-r', {}, 'Sheet resistance'), 0.4926, 0.1);
// via 0.3 mm hole, 25 um plating, 1.6 mm long: A = pi x 0.325 x 0.025 = 0.025525 mm²
check('via area', val('wp-via', {}, 'Barrel cross-section'), 39.56, 0.2);
check('via R at 20 C', val('wp-via', { Ta: 10 }, 'Via resistance'), 1.0806e-3, 0.2);
check('via current', val('wp-via', {}, 'Estimated current rating'), 1.902, 0.5);
check('copper thickness', val('wp-copper', { oz: 2 }, 'Thickness'), 70);
check('copper weight', val('wp-copper', { mode: 't', t: 17.5e-6 }, 'Copper weight'), 0.5);
