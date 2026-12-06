// Hand-calculated expected values for tools-semi-power.js.
// Expected numbers are worked from the textbook formulas, independently of the tool code.
var VT27 = 8.617333e-5 * 300.15; // kT/q at 27 C = 25.865 mV

// ---- Diodes and transistors ----
check('shockley VT', val('sd-shockley', {}, 'Thermal voltage'), 0.025865, 0.1);
check('shockley V from I', val('sd-shockley', { mode: 'V', I: 1e-3 }, 'Diode voltage'), VT27 * Math.log(1e9 + 1));
check('shockley V from I value', val('sd-shockley', { mode: 'V', I: 1e-3 }, 'Diode voltage'), 0.5360, 0.2);
check('shockley rd at 1 mA', val('sd-shockley', { mode: 'V', I: 1e-3 }, 'Dynamic resistance'), 25.865, 0.2);
check('shockley I from V', val('sd-shockley', { mode: 'I', V: 0.6 }, 'Diode current'), 1e-12 * (Math.exp(0.6 / VT27) - 1));
// 5 V, 1 k: guess VD = 0.577 -> I = 4.423 mA -> VD = VT ln(4.423e9) = 0.5744 -> I = 4.4256 mA
check('diode circuit current', val('sd-diode-circuit', {}, 'Diode current (diode equation)'), 4.4256e-3, 0.2);
check('diode circuit const drop', val('sd-diode-circuit', {}, 'constant-drop model'), 4.3e-3);
check('zener Rmax', val('sd-zener', {}, 'Largest series resistor'), 4.9 / 0.025);        // 196
check('zener Rmin', val('sd-zener', {}, 'Smallest series resistor'), 8.9 / (1 / 5.1));   // 45.39
check('zener worst power at Rmax', val('sd-zener', {}, 'Worst-case Zener power'), 5.1 * 8.9 / 196, 0.2);
check('zener line reg R=193', val('sd-zener', { R: 193 }, 'Line regulation'), 35, 0.1);  // 7/200 = 35 mV/V
check('rect bridge peak', val('sd-rectifier', {}, 'Peak output voltage'), 16.971 - 1.4, 0.1);
check('rect bridge ripple', val('sd-rectifier', {}, 'Ripple with the capacitor'), (15.571 / 100) / (120 * 0.0022), 0.2); // 0.590 V
check('rect half-wave avg', val('sd-rectifier', { type: 'hw', Vd: 0 }, 'Average output with no capacitor'), 16.971 / Math.PI, 0.1);
check('rect ct PIV', val('sd-rectifier', { type: 'ct' }, 'peak inverse'), 2 * 16.971 - 0.7, 0.1);
check('rect C for target', val('sd-rectifier', {}, 'Capacitor for the ripple target'), 0.15571 / (120 * 0.5), 0.2);
// Vth = 2.1053, Rth = 8245.6, IB = 1.4053/109245.6 = 12.864 uA
check('bjt divider IC', val('sd-bjt-divider', {}, 'Collector current'), 1.2864e-3, 0.1);
check('bjt divider VCE', val('sd-bjt-divider', {}, 'Collector-emitter voltage'), 12 - 1.2864e-3 * 2200 - 1.2993e-3 * 1000, 0.1); // 7.871
// Saturated case RC = 22k: loops 8245.6 IB + 0.7 + 1000(IB+IC) = 2.1053 ; 22000 IC + 0.2 + 1000(IB+IC) = 12
(function () {
  var a = 9245.6, b = 1000, c = 1000, d = 23000, e = 1.4053, f = 11.8, det = a * d - b * c;
  check('bjt divider saturated IC', val('sd-bjt-divider', { RC: 22000 }, 'Collector current'), (a * f - c * e) / det, 0.2);
})();
check('bjt fixed IC', val('sd-bjt-base', {}, 'Collector current'), 100 * 11.3 / 470000);          // 2.404 mA
check('bjt fixed VCE', val('sd-bjt-base', {}, 'Collector-emitter voltage'), 12 - 2.4043e-3 * 2200, 0.1);
check('bjt feedback IC', val('sd-bjt-base', { type: 'fb' }, 'Collector current'), 100 * 11.3 / (470000 + 101 * 2200)); // 1.632 mA
check('bjt switch RB', val('sd-bjt-switch', {}, 'Base resistor R'), 250);
check('bjt CE gain', val('sd-bjt-amp', {}, 'Voltage gain'), -(4700 * 10000 / 14700) / VT27 * 1e-3, 0.2);  // -gm*(RC||RL) = -123.6
check('bjt CE gain degenerated', val('sd-bjt-amp', { RE: 100, RL: 0 }, 'Voltage gain'), -100 * 4700 / (100 * VT27 / 1e-3 + 101 * 100), 0.2);
check('bjt CE Rin', val('sd-bjt-amp', {}, 'Input resistance'), 1 / (1 / 8200 + 1 / (100 * VT27 / 1e-3)), 0.2);
check('bjt CC gain', val('sd-bjt-amp', { cfg: 'cc', RE: 1000, RL: 0 }, 'Voltage gain'), 101000 / (2586.5 + 101000), 0.2);
check('bjt CB Rin = re', val('sd-bjt-amp', { cfg: 'cb' }, 'Input resistance'), VT27 / (1e-3 * 1.01), 0.2);
check('mosfet sat ID', val('sd-mosfet-id', {}, 'Drain current'), 4e-3);
check('mosfet triode ID', val('sd-mosfet-id', { Vds: 1 }, 'Drain current'), 2e-3 * (2 * 1 - 0.5));
check('mosfet lambda', val('sd-mosfet-id', { lam: 0.02 }, 'Drain current'), 4e-3 * 1.1);
check('mosfet gm', val('sd-mosfet-id', {}, 'Transconductance'), 4);
// x = (2.8367 - x)^2 in mA -> x = 1.5799 mA
check('mosfet bias ID', val('sd-mosfet-bias', {}, 'Drain current'), 1.5799e-3, 0.2);
check('mosfet bias VDS', val('sd-mosfet-bias', {}, 'Drain-source voltage'), 12 - 1.5799e-3 * 3200, 0.2);
check('mosfet bias no RS', val('sd-mosfet-bias', { RS: 0 }, 'Drain current'), 1e-3 * 2.8367 * 2.8367, 0.1);
check('mosfet CS gain', val('sd-mosfet-amp', {}, 'Voltage gain'), -4e-3 * 3197.28, 0.1);
check('mosfet follower gain', val('sd-mosfet-amp', { cfg: 'cd', RS: 1000, RL: 0 }, 'Voltage gain'), 0.8);
check('mosfet CG Rin', val('sd-mosfet-amp', { cfg: 'cg' }, 'Input resistance'), 250);
check('mosfet sw conduction', val('sd-mosfet-switch', {}, 'Conduction loss'), 0.625);
check('mosfet sw switching', val('sd-mosfet-switch', {}, 'Switching loss'), 0.24);
check('mosfet sw gate', val('sd-mosfet-switch', {}, 'Gate-drive power'), 0.03);
check('mirror Io', val('sd-mirror', {}, 'Output current IO'), 1e-3 / 1.02 * 1.026, 0.1);
check('mirror no Early', val('sd-mirror', { VA: 0 }, 'Output current IO'), 1e-3 / 1.02, 0.1);
check('diffpair Ad', val('sd-diffpair', {}, 'between the collectors'), 0.5e-3 / VT27 * 1e4, 0.2);  // 193.3
check('diffpair CMRR dB', val('sd-diffpair', {}, 'CMRR in decibels'), 20 * Math.log10(0.5e-3 / VT27 * 1e5), 0.2); // 65.7 dB
check('darlington beta', val('sd-darlington', {}, 'Overall current gain'), 10200);
check('thermal Tj free air', val('sd-thermal', {}, 'Junction temperature'), 87);
check('thermal Tj heatsink', val('sd-thermal', { mount: 'hs', P: 2 }, 'Junction temperature'), 49);
check('thermal Pmax heatsink', val('sd-thermal', { mount: 'hs' }, 'Maximum power'), 125 / 12);
check('pn Vbi', val('sd-pn', {}, 'Built-in potential'), 0.7533, 0.2);
check('pn W', val('sd-pn', {}, 'Depletion width'), 3.274e-7, 0.3);
check('conductivity', val('sd-conductivity', {}, 'Conductivity'), 1.602e-19 * 1e16 * 1350, 0.1);  // 2.163 S/cm
check('resistivity', val('sd-conductivity', {}, 'Resistivity'), 0.4624, 0.2);

// ---- Power electronics ----
check('buck duty', val('pe-buck', {}, 'Duty cycle'), 41.667, 0.1);
check('buck L', val('pe-buck', {}, 'Inductance'), 9.722e-6, 0.1);
check('buck C', val('pe-buck', {}, 'Output capacitance'), 3e-6, 0.1);
check('buck Ipk', val('pe-buck', {}, 'Inductor peak current'), 2.3);
check('boost duty', val('pe-boost', {}, 'Duty cycle'), 58.333, 0.1);
check('boost L', val('pe-boost', {}, 'Inductance'), 16.204e-6, 0.1);
check('boost C', val('pe-boost', {}, 'Output capacitance'), 11.667e-6, 0.1);
check('boost IL', val('pe-boost', {}, 'Average inductor'), 1.2);
check('buckboost duty', val('pe-buckboost', {}, 'Duty cycle'), 29.412, 0.1);
check('buckboost L', val('pe-buckboost', {}, 'Inductance'), 16.609e-6, 0.1);
check('buckboost stress', val('pe-buckboost', {}, 'voltage stress'), 17);
check('flyback n', val('pe-flyback', {}, 'Turns ratio'), 3.5702, 0.1);
check('flyback Lp', val('pe-flyback', {}, 'inductance'), 165.24e-6, 0.2);
check('flyback Ipk', val('pe-flyback', {}, 'Primary peak current'), 1.4161, 0.2);
check('flyback switch stress', val('pe-flyback', {}, 'Switch voltage stress'), 55.64, 0.1);
check('forward ns', val('pe-forward', {}, 'Turns ratio Ns/Np'), 0.33951, 0.1);
check('forward Dmin', val('pe-forward', {}, 'Duty cycle at maximum input'), 22.5, 0.1);
check('forward L', val('pe-forward', {}, 'Output inductance'), 14.208e-6, 0.1);
check('linear P', val('pe-linear', {}, 'Power dissipated'), 3.56);
check('linear eff', val('pe-linear', {}, 'Efficiency'), 41.254, 0.1);
check('lm317 Vout', val('pe-lm317', {}, 'Output voltage'), 5.036, 0.05);
check('lm317 R2', val('pe-lm317', { mode: 'R' }, 'R₂'), 713.2, 0.1);
check('heatsink', val('pe-heatsink', {}, 'Required heat sink'), 6.5);
check('snubber R', val('pe-snubber', {}, 'Snubber resistor'), 31.83, 0.1);
check('snubber P', val('pe-snubber', {}, 'Power dissipated'), 0.03456, 0.1);
check('pwm avg', val('pe-pwm', {}, 'Average value'), 1.25);
check('pwm rms', val('pe-pwm', {}, 'RMS value'), 2.5);
check('pwm duty for target', val('pe-pwm', {}, 'Duty cycle for the target'), 66);
check('inductor turns', val('pe-inductor', {}, 'Turns √'), 31.623, 0.1);
check('inductor B', val('pe-inductor', {}, 'Peak flux density'), 1e-4 * 2 / (32 * 5e-5), 0.1);  // 0.125 T with 32 turns
check('cap holdup', val('pe-cap', {}, 'Hold-up time'), 0.0252);
check('cap for holdup', val('pe-cap', {}, 'Capacitance for'), 7.9365e-3, 0.1);
check('cap esr heat', val('pe-cap', {}, 'ESR heating'), 0.2);
check('transformer Np', val('pe-transformer', {}, 'Primary turns'), 375.4, 0.1);
check('transformer Is', val('pe-transformer', {}, 'Secondary current'), 8.3333, 0.1);
check('six pulse Vd', val('pe-rect3', {}, 'Average DC voltage at'), 648.2, 0.1);
check('six pulse alpha 60', run('pe-rect3', { a: 60 })['Average DC voltage'], 324.1, 0.1);
check('three pulse Vd', val('pe-rect3', { type: 'three' }, 'Average DC voltage at'), 324.1, 0.1);
check('efficiency', val('pe-efficiency', {}, 'Efficiency from'), 100 * 50 / 52.5, 0.01);
check('loss at 90%', val('pe-efficiency', {}, 'Loss at the stated'), 5.5556, 0.1);
check('thyristor fw avg', val('pe-thyristor', {}, 'Average load voltage'), 54.02, 0.1);
check('thyristor fw rms', val('pe-thyristor', {}, 'RMS load voltage'), 84.853, 0.1);
check('thyristor hw rms', val('pe-thyristor', { type: 'hw' }, 'RMS load voltage'), 60, 0.1);
check('thyristor power', val('pe-thyristor', { type: 'ac' }, 'Load power'), 720, 0.1);

// ---- Batteries and energy ----
check('battery life const', val('be-life', {}, 'Battery life'), 16);
check('battery life duty', val('be-life', { mode: 'd' }, 'Battery life'), 1.6 / ((0.05 + 59e-5) / 60), 0.1); // 1897.6 h
// 100 Ah at the 20 h rate, 10 A, k = 1.2: t = 20 (100/200)^1.2 = 8.71 h
check('battery life peukert', val('be-life', { cap: 360000, use: 100, I: 10, pk: 1.2 }, 'Battery life'), 20 * Math.pow(0.5, 1.2), 0.1);
check('convert Wh', val('be-convert', {}, 'Energy'), 9.25);
check('convert C-rate', val('be-convert', {}, 'C-rate of the current'), 0.4);
check('pack voltage', val('be-pack', {}, 'Pack nominal voltage'), 14.8);
check('pack energy', val('be-pack', {}, 'Pack energy'), 88.8);
check('pack R', val('be-pack', {}, 'Pack internal resistance'), 0.06);
check('charge time', val('be-charge', {}, 'Charge time'), 2 / (0.5 * 0.85), 0.1);
check('supercap CC', val('be-supercap', { esr: 0 }, 'constant current'), 200);
check('supercap CP', val('be-supercap', {}, 'constant power'), 160);
check('supercap usable', val('be-supercap', {}, 'Usable energy'), 80);
check('cost kWh', val('be-cost', {}, 'Energy in the period'), 135);
check('cost money', val('be-cost', {}, 'Cost in the period'), '17.55');
check('solar array', val('be-solar', {}, 'Array power needed'), 320);
check('solar battery Ah', val('be-solar', {}, 'Battery bank capacity'), 400);
check('runtime mAh', val('be-runtime', {}, 'Capacity delivered'), 6290);
check('runtime hours', val('be-runtime', {}, 'Run time'), 6.29);
check('rint', val('be-rint', {}, 'Internal resistance'), 0.1, 0.1);
check('rint pmax', val('be-rint', {}, 'Maximum power'), 396.9, 0.1);
