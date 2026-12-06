// Hand-calculated expected values for tools-circuits.js
check('ohm VR current', val('ohm', { known: 'VR', V: 12, R: 600 }, 'Current'), 0.02);
check('ohm RP voltage', val('ohm', { known: 'RP', R: 100, P: 4 }, 'Voltage'), 20);
check('combo parallel', val('res-combo', { list: '100 100' }, 'Parallel'), 50);
check('combo cap series', val('res-combo', { kind: 'C', list: '10 10' }, 'Series'), 5);
check('divider', val('divider', { Vin: 12, R1: 10000, R2: 4700, RL: 0 }, 'Output voltage'), 12 * 4700 / 14700);
check('divider loaded', val('divider', { Vin: 10, R1: 1000, R2: 1000, RL: 1000 }, 'Output voltage'), 10 / 3);
check('divider design R1', val('divider-design', {}, 'Top resistor'), 1700);
check('current divider', val('current-divider', { I: 3, list: '10 20' }, 'branch 1'), 2);
check('d2y', val('wye-delta', { a: 30, b: 60, c: 90 }, 'Ra'), 15);
check('y2d equal', val('wye-delta', { dir: 'y2d', a: 10, b: 10, c: 10 }, 'Rab'), 30);
check('thevenin pmax', val('thevenin', { V: 10, R: 100 }, 'Maximum available'), 0.25);
// V1=12 at node 1; node 2: (v2-12)/1k + v2/2.2k + (v2-v3)/470 = 0 ; node 3: (v3-v2)/470 + v3/1k = 2m
(function () {
  var a11 = 1 / 1000 + 1 / 2200 + 1 / 470, a12 = -1 / 470, a22 = 1 / 470 + 1 / 1000, b1 = 12 / 1000, b2 = 0.002;
  var det = a11 * a22 - a12 * a12, v2 = (b1 * a22 - a12 * b2) / det, v3 = (a11 * b2 - a12 * b1) / det;
  check('dc-solver V(2)', val('dc-solver', {}, 'V(2)'), v2);
  check('dc-solver V(3)', val('dc-solver', {}, 'V(3)'), v3);
})();
check('rc tau', val('rc-rl', {}, 'Time constant'), 0.01);
check('rc value at tau', val('rc-rl', {}, 'Value at time'), 5 * (1 - Math.exp(-1)));
check('rc time to 3.3', val('rc-rl', {}, 'Time to reach'), -0.01 * Math.log(1.7 / 5));
check('rlc f0', val('rlc-step', {}, 'Natural frequency f'), 1 / (2 * Math.PI * Math.sqrt(0.01 * 1e-7)));
check('rlc zeta', val('rlc-step', {}, 'Damping ratio'), (100 / 0.02) / (1 / Math.sqrt(1e-9)));
check('led', val('led', {}, 'Resistor value'), 150);
check('wheatstone', val('wheatstone', {}, 'Bridge output'), 10 * (1010 / 2010 - 0.5));
check('cap energy', val('energy-store', {}, 'Energy'), 0.0072);
