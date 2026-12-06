// Hand-calculated expected values for tools-control-em.js

// ---- Control systems ----
// zeta = 0.5, wn = 10: OS = exp(-pi*0.5/sqrt(0.75)), Tp = pi/(10*sqrt(0.75)), Ts = 4/(0.5*10)
check('2nd order OS', val('ct-second-order', {}, 'Percent overshoot'), 16.303);
check('2nd order Tp', val('ct-second-order', {}, 'Peak time'), 0.36276);
check('2nd order Ts', val('ct-second-order', {}, 'Settling time, 2%'), 0.8);
// OS = 10 %, Ts = 2 s: zeta = 2.302585/sqrt(pi^2 + 2.302585^2) = 0.59116, wn = 4/(zeta*2)
check('2nd order spec zeta', val('ct-second-order', { mode: 'spec' }, 'Damping ratio'), 0.59116);
check('2nd order spec wn', val('ct-second-order', { mode: 'spec' }, 'Natural frequency'), 3.3832);
check('2nd order overdamped OS', val('ct-second-order', { z: 2, wn: 1 }, 'Percent overshoot'), 0);
check('2nd order resonant peak', val('ct-second-order', {}, 'Resonant peak'), 1.1547);
// K = 2, tau = 0.5, t = 0.5: 2(1 - e^-1); 95 %: -0.5 ln 0.05
check('1st order value', val('ct-first-order', {}, 'Output at time'), 1.26424);
check('1st order time', val('ct-first-order', {}, 'Time to reach'), 1.49787);
// (s + 3)/(s^2 + 3s + 2): G(0) = 1.5, poles -1 and -2
check('tf dc gain', val('ct-tf', {}, 'DC gain'), 1.5);
check('tf dominant pole', val('ct-tf', {}, 'Largest real part'), -1);
check('tf stable', val('ct-tf', {}, 'Stability'), 'Stable');
check('tf unstable', val('ct-tf', { den: '1 -1 -2' }, 'Stability'), 'Unstable');
// 4/(s^2 + 2s + 4): zeta 0.5, wn 2 -> OS 16.30 %, Tp = pi/sqrt(3)
check('step OS', val('ct-step', {}, 'Percent overshoot'), 16.303, 1);
check('step Tp', val('ct-step', {}, 'Peak time'), 1.8138, 1);
check('step final', val('ct-step', {}, 'Final value'), 1);
// 1/(s + 1): rise time ln 9, settling ln 50; impulse response e^-t peaks at 1
check('step first-order rise', val('ct-step', { num: '1', den: '1 1' }, 'Rise time'), 2.1972, 1);
check('step first-order settle', val('ct-step', { num: '1', den: '1 1' }, 'Settling time'), 3.912, 1);
check('impulse peak', val('ct-step', { num: '1', den: '1 1', kind: 'impulse' }, 'Largest value'), 1);
// G = 1/(s(s+2)), K = 8: T = 8/(s^2 + 2s + 8), poles -1 +/- j sqrt(7)
check('closed loop dc', val('ct-closed-loop', {}, 'DC gain'), 1);
check('closed loop poles', val('ct-closed-loop', {}, 'Closed-loop poles'), 'j2.646');
check('closed loop stable', val('ct-closed-loop', {}, 'Stability'), 'Stable');
// L = 1/(s(s+1)(s+2)): phase crossover sqrt(2), |L| = 1/6 -> GM 15.56 dB; gain crossover 0.4457, PM 53.4 deg
check('bode GM', val('ct-bode', {}, 'Gain margin'), 15.563, 1);
check('bode wpc', val('ct-bode', {}, 'Phase crossover frequency'), 1.41421, 1);
check('bode PM', val('ct-bode', {}, 'Phase margin'), 53.4, 1);
check('bode wgc', val('ct-bode', {}, 'Gain crossover frequency'), 0.4457, 1);
// e^-s/(s+1): atan(w) + w = pi at w = 2.0288, GM = 20 log sqrt(1 + w^2) = 7.09 dB
check('bode delay GM', val('ct-bode', { num: '1', den: '1 1', Td: 1 }, 'Gain margin'), 7.09, 1);
// Routh: (s+3)(s^2-2s+8) has 2 RHP roots; Nise zero-first-column example has 2; (s+2)(s^2+25)(s^2-1) has 1
check('routh basic', val('ct-routh', {}, 'Sign changes'), 2);
check('routh epsilon', val('ct-routh', { p: '1 2 2 4 11 10' }, 'Sign changes'), 2);
check('routh zero row', val('ct-routh', { p: '1 2 24 48 -25 -50' }, 'Sign changes'), 1);
check('routh stable', val('ct-routh', { p: '1 3 3 1' }, 'Sign changes'), 0);
check('routh numeric cross-check', val('ct-routh', { p: '1 2 24 48 -25 -50' }, 'from the computed roots'), 1);
// s^3 + 3s^2 + 2s + K: stable for 0 < K < 6, oscillates at sqrt(2) rad/s
check('k range upper', val('ct-k-range', {}, 'Upper stability limit'), 6);
check('k range freq', val('ct-k-range', {}, 'Oscillation frequency'), 1.41421);
// 10(s+2)/(s(s+5)): type 1, Kv = 4, ramp error 0.25
check('sse type', val('ct-sse', {}, 'System type'), 1);
check('sse Kv', val('ct-sse', {}, 'Velocity constant'), 4);
check('sse ramp', val('ct-sse', {}, 'error to a ramp'), 0.25);
check('sse step', val('ct-sse', {}, 'error to a step'), 0);
// Type 0: 20/(s+4)... K = 10, G = 2/(s+4): Kp = 5, step error 1/6
check('sse type 0', val('ct-sse', { num: '2', den: '1 4' }, 'error to a step'), 1 / 6);
// 1/(s(s+1)(s+2)): centroid -1, breakaway at -1 + 1/sqrt(3), K = 0.3849, crossing K = 6 at sqrt(2)
check('rl centroid', val('ct-root-locus', {}, 'Asymptote centroid'), -1);
check('rl breakaway', val('ct-root-locus', {}, 'Breakaway or break-in point'), -0.42265);
check('rl breakaway K', val('ct-root-locus', {}, 'Gain K at that point'), 0.3849);
check('rl crossing K', val('ct-root-locus', {}, 'Gain K at the j'), 6);
check('rl crossing w', val('ct-root-locus', {}, 'Frequency at the j'), 1.41421);
check('rl angles', val('ct-root-locus', {}, 'Asymptote angles'), '60°, 180°, 300°');
// Ziegler-Nichols, Ku = 10, Tu = 2
check('zn PID Kp', val('ct-pid-tune', {}, 'PID Kp'), 6);
check('zn PID Ti', val('ct-pid-tune', {}, 'PID Ti'), 1);
check('zn PID Td', val('ct-pid-tune', {}, 'PID Td'), 0.25);
check('zn PID Ki', val('ct-pid-tune', {}, 'PID Ki'), 6);
check('zn PID Kd', val('ct-pid-tune', {}, 'PID Kd'), 1.5);
check('zn PI Kp', val('ct-pid-tune', {}, 'PI Kp'), 4.5);
// Reaction curve, K = 1, L = 1, T = 10
check('zn reaction Kp', val('ct-pid-tune', { method: 'zr' }, 'PID Kp'), 12);
check('zn reaction Ti', val('ct-pid-tune', { method: 'zr' }, 'PID Ti'), 2);
check('zn reaction Td', val('ct-pid-tune', { method: 'zr' }, 'PID Td'), 0.5);
// Cohen-Coon, r = 0.1: Kc = 10(4/3 + 0.025), Ti = 32.6/13.8, Td = 4/11.2
check('cc Kp', val('ct-pid-tune', { method: 'cc' }, 'PID Kp'), 13.5833);
check('cc Ti', val('ct-pid-tune', { method: 'cc' }, 'PID Ti'), 2.36232);
check('cc Td', val('ct-pid-tune', { method: 'cc' }, 'PID Td'), 0.357143);
// Lead: 45 deg at 10 rad/s: alpha = (1 - sin45)/(1 + sin45) = 0.171573, zero = 10*sqrt(alpha), pole = 10/sqrt(alpha)
check('lead alpha', val('ct-lead-lag', {}, 'α'), 0.171573);
check('lead zero', val('ct-lead-lag', {}, 'Zero at'), 4.14214);
check('lead pole', val('ct-lead-lag', {}, 'Pole at'), 24.1421);
check('lag pole', val('ct-lead-lag', { mode: 'lag' }, 'Pole at'), 0.1);
check('analyze phase', val('ct-lead-lag', { mode: 'an' }, 'Maximum phase shift'), 54.903);
// Discrete PID, Kp 2, Ki 1, Kd 0.5, Ts 0.1
check('pid be q0', val('ct-pid-discrete', {}, 'q₀'), 7.1);
check('pid be q1', val('ct-pid-discrete', {}, 'q₁'), -12);
check('pid be q2', val('ct-pid-discrete', {}, 'q₂'), 5);
check('pid mix q1', val('ct-pid-discrete', { method: 'mix' }, 'q₁'), -11.95);
check('pid tustin q0', val('ct-pid-discrete', { method: 'tu' }, 'q₀'), 12.05);
check('pid tustin q2', val('ct-pid-discrete', { method: 'tu' }, 'q₂'), 8.05);
// 1/(s+1), T = 0.1: Tustin b0 = 1/21, a1 = -19/21; ZOH b1 = 1 - e^-0.1, a1 = -e^-0.1
check('c2d tustin b0', val('ct-c2d', {}, 'Numerator b0'), 1 / 21);
check('c2d tustin a1', val('ct-c2d', {}, 'Denominator a1'), -19 / 21);
check('c2d zoh b1', val('ct-c2d', { method: 'zoh' }, 'Numerator b1'), 0.0951626);
check('c2d zoh a1', val('ct-c2d', { method: 'zoh' }, 'Denominator a1'), -0.904837);
// 1/(s+1)^2, T = 1: [1 2 1]/[9 -6 1]
check('c2d 2nd b0', val('ct-c2d', { den: '1 2 1', Ts: 1 }, 'Numerator b0'), 1 / 9);
check('c2d 2nd a1', val('ct-c2d', { den: '1 2 1', Ts: 1 }, 'Denominator a1'), -2 / 3);
check('c2d 2nd dc', val('ct-c2d', { den: '1 2 1', Ts: 1 }, 'DC gain'), 1);
// A = [0 1; -2 -3], B = [0 1], C = [1 0]: G = 1/(s^2 + 3s + 2)
check('ss ctrb rank', val('ct-ss', {}, 'Controllability rank'), 2);
check('ss obsv rank', val('ct-ss', {}, 'Observability rank'), 2);
check('ss det', val('ct-ss', {}, 'Determinant'), 2);
check('ss trace', val('ct-ss', {}, 'Trace'), -3);
check('ss tf', val('ct-ss', {}, 'Transfer function'), '(1) / (s2 + 3s + 2)');
check('ss uncontrollable', val('ct-ss', { A: '1 0\n0 2', B: '1 0', C: '1 1' }, 'Controllability rank'), 1);
check('ss 3x3 det', val('ct-ss', { A: '0 1 0\n0 0 1\n-6 -11 -6', B: '0 0 1', C: '1 0 0' }, 'Determinant'), -6);
check('ss 3x3 tf', val('ct-ss', { A: '0 1 0\n0 0 1\n-6 -11 -6', B: '0 0 1', C: '1 0 0' }, 'Transfer function'), 's3 + 6s2 + 11s + 6');
// Pade, L = 1, w = 1: first order -2 atan(0.5), second order -2 atan(0.5/(1 - 1/12))
check('pade exact', val('ct-pade', {}, 'Exact phase'), -57.2958);
check('pade 1', val('ct-pade', {}, 'Phase of the approximation'), -53.1301);
check('pade 2', val('ct-pade', { order: '2' }, 'Phase of the approximation'), -57.221);

// ---- Electromagnetics ----
check('coulomb F', val('em-coulomb', {}, 'Force magnitude'), 8.98755e-3);
check('coulomb E', val('em-coulomb', {}, 'Electric field'), 8987.55);
check('line E', val('em-charge-fields', {}, 'Electric field at r'), 17.9751);
check('sheet E', val('em-charge-fields', { g: 'sheet' }, 'on each side'), 56.4705);
check('ring V at center', val('em-charge-fields', { g: 'ring', r: 0 }, 'Potential'), 89.8755);
check('sphere E outside', val('em-charge-fields', { g: 'sphere' }, 'Electric field'), 8.98755);
check('plate C', val('em-capacitance', {}, 'Capacitance'), 8.85419e-11);
check('coax C per m', val('em-capacitance', { g: 'coax', a: 1e-3, b: Math.E * 1e-3 }, 'per metre'), 55.6325);
check('isolated sphere C', val('em-capacitance', { g: 'iso', a: 1 }, 'Capacitance'), 1.11265e-10);
check('we', val('em-energy-density', {}, 'Electric energy density'), 4.42709e-6);
check('wm', val('em-energy-density', {}, 'Magnetic energy density'), 397887);
check('B wire', val('em-bfield', {}, 'Flux density B'), 2e-4);
check('B solenoid', val('em-bfield', { g: 'sol' }, 'Flux density B'), 6.28319e-3);
check('B loop', val('em-bfield', { g: 'loop' }, 'Flux density B'), 0.0314159);
check('B toroid', val('em-bfield', { g: 'tor' }, 'Flux density B'), 0.02);
check('wire force', val('em-wire-force', {}, 'Force per metre'), 0.02);
check('lorentz F', val('em-lorentz', {}, 'Magnetic force'), 1.60218e-16);
check('lorentz r', val('em-lorentz', {}, 'Radius'), 5.68563e-3);
check('lorentz f', val('em-lorentz', {}, 'Cyclotron frequency'), 2.79925e7);
check('faraday flux', val('em-faraday', {}, 'Average EMF'), 10);
check('faraday rotating', val('em-faraday', { g: 'rot' }, 'Peak EMF'), 188.496);
check('faraday motional', val('em-faraday', { g: 'mot' }, 'EMF'), 2.5);
check('L solenoid', val('em-inductance', {}, 'Inductance'), 1.25664e-5);
check('L toroid', val('em-inductance', { g: 'tor' }, 'Inductance'), 1.38629e-5);
check('L coax per m', val('em-inductance', { g: 'coax' }, 'per metre'), 138.629);
check('mag circuit B', val('em-magnetic-circuit', {}, 'Flux density'), 0.10472);
check('mag circuit L', val('em-magnetic-circuit', {}, 'Inductance'), 1.0472e-3);
check('mag circuit flux', val('em-magnetic-circuit', {}, 'Flux'), 1.0472e-5);
check('skin depth', val('em-skin', {}, 'Skin depth'), 6.5234e-5);
check('wave lambda', val('em-plane-wave', {}, 'Wavelength'), 0.499654);
check('wave eta', val('em-plane-wave', {}, 'magnitude'), 188.365);
check('wave conductor alpha', val('em-plane-wave', { f: 1e6, er: 1, sig: 5.8e7 }, 'Attenuation constant'), 15131.9);
check('wave conductor angle', val('em-plane-wave', { f: 1e6, er: 1, sig: 5.8e7 }, 'impedance angle'), 45);
check('poynting S', val('em-poynting', {}, 'Power density S'), 0.0795775);
check('poynting E', val('em-poynting', {}, 'RMS electric field'), 5.47534);
check('reflection gamma', val('em-reflection', {}, 'Reflection coefficient'), -1 / 3);
check('reflection power', val('em-reflection', {}, 'Reflected power'), 11.1111);
check('reflection swr', val('em-reflection', {}, 'Standing-wave'), 2);
check('snell angle', val('em-snell', {}, 'Refraction angle'), 19.4712);
check('snell brewster', val('em-snell', {}, 'Brewster'), 56.3099);
check('snell critical', val('em-snell', { n1: 1.5, n2: 1 }, 'Critical angle'), 41.8103);
check('snell normal reflectance', val('em-snell', { th: 0 }, 'perpendicular'), 4);
check('loss tangent', val('em-loss-tangent', {}, 'Loss tangent'), 0.88766);
check('hall V', val('em-hall', {}, 'Hall voltage'), 6.24151e-4);
check('hall n', val('em-hall', { mode: 'n' }, 'Carrier density'), 1e25);
check('drift J', val('em-drift', {}, 'Current density J'), 1e7);
check('drift v', val('em-drift', {}, 'Drift velocity'), 7.3429e-4);
check('breakdown', val('em-breakdown', {}, 'Breakdown voltage'), 3000);
