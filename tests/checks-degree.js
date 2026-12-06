// Hand-derived expected values for tools-degree.js
// ---- gn-stats: 8 readings, sum 96.4, Σ(x − 12.05)² = 0.42 ----
check('stats mean', val('gn-stats', {}, 'Mean'), 12.05);
check('stats median', val('gn-stats', {}, 'Median'), 12.05);
check('stats sample var', val('gn-stats', {}, 'Sample variance'), 0.06);
check('stats sample sd', val('gn-stats', {}, 'Sample standard deviation'), 0.244949);
check('stats pop sd', val('gn-stats', {}, 'Population standard deviation'), 0.229129);
check('stats se', val('gn-stats', {}, 'Standard error'), 0.0866025);
check('stats t 7 dof', val('gn-stats', {}, 'Student t'), 2.3646, 0.05);            // t table, 0.975, 7 dof
check('stats ci half', val('gn-stats', {}, 'Half-width'), 0.20478, 0.1);
check('stats t 1 dof', val('gn-stats', { data: '1 3' }, 'Student t'), 12.706, 0.05);  // t table, 1 dof
check('stats t 30 dof', val('gn-stats', { data: Array(32).join('1 2 ').trim() + ' 3' }, 'Student t'), 1.9990, 0.1); // 63 values, 62 dof ≈ 1.999
check('stats odd median', val('gn-stats', { data: '5 1 9' }, 'Median'), 5);
// regression: Sxx = 10, Sxy = 19.7, Syy = 38.9
var REG = { data: '1 2\n2 4.1\n3 5.9\n4 8.2\n5 9.8' };
check('reg slope', val('gn-stats', REG, 'Slope'), 1.97);
check('reg intercept', val('gn-stats', REG, 'Intercept'), 0.09);
check('reg r', val('gn-stats', REG, 'Correlation'), 0.99883, 0.05);
check('reg r2', val('gn-stats', REG, 'determination'), 0.99766, 0.05);
check('reg exact line', val('gn-stats', { data: '0 1\n1 3\n2 5' }, 'determination'), 1);

// ---- gn-prob ----
check('normal P(X<1.96)', val('gn-prob', {}, 'P(X < b)'), 0.975002, 0.01);
check('normal Q(1.96)', val('gn-prob', {}, 'Q('), 0.0249979, 0.05);
check('normal P(X<-1)', val('gn-prob', {}, 'P(X < a)'), 0.158655, 0.05);
check('normal between', val('gn-prob', {}, 'P(a < X < b)'), 0.816347, 0.05);
check('normal Q(3)', val('gn-prob', { b: 3 }, 'Q('), 1.3499e-3, 0.1);
check('normal Q(6)', val('gn-prob', { b: 6 }, 'Q('), 9.866e-10, 0.2);
check('normal scaled', val('gn-prob', { mu: 100, sigma: 15, a: 85, b: 115 }, 'P(a < X < b)'), 0.682689, 0.05);
check('binom pmf', val('gn-prob', { dist: 'binom' }, 'P(X = k)'), 120 / 1024);
check('binom cdf', val('gn-prob', { dist: 'binom' }, 'P(X ≤ k)'), 176 / 1024);
check('binom upper', val('gn-prob', { dist: 'binom' }, 'P(X ≥ k)'), 1 - 56 / 1024);
check('binom mean', val('gn-prob', { dist: 'binom' }, 'Mean'), 5);
check('binom var', val('gn-prob', { dist: 'binom' }, 'Variance'), 2.5);
check('poisson pmf', val('gn-prob', { dist: 'poisson' }, 'P(X = k)'), 0.180447, 0.05);   // e⁻²·8/6
check('poisson cdf', val('gn-prob', { dist: 'poisson' }, 'P(X ≤ k)'), 0.857123, 0.05);   // e⁻²·(19/3)
check('poisson zero', val('gn-prob', { dist: 'poisson', kk: 0 }, 'P(X = k)'), 0.135335, 0.05);
check('expo cdf', val('gn-prob', { dist: 'expo' }, 'P(X < b)'), 0.950213, 0.05);         // 1 − e⁻³
check('expo between', val('gn-prob', { dist: 'expo' }, 'P(a < X < b)'), 0.318092, 0.05); // e⁻¹ − e⁻³
check('expo mean', val('gn-prob', { dist: 'expo' }, 'Mean'), 0.5);
check('uniform between', val('gn-prob', { dist: 'uniform' }, 'P(a < X < b)'), 0.5);
check('uniform var', val('gn-prob', { dist: 'uniform' }, 'Variance'), 1 / 3);
check('uniform clipped', val('gn-prob', { dist: 'uniform', x1: -5, x2: 0.5 }, 'P(a < X < b)'), 0.25);

// ---- dg-cpu: 2e9 × 1.5 / 2e9 = 1.5 s ----
check('cpu time', val('dg-cpu', {}, 'Execution time'), 1.5);
check('cpu mips', val('dg-cpu', {}, 'MIPS'), 1333.333);
check('cpu period', val('dg-cpu', {}, 'Clock period'), 0.5e-9);
check('cpu amdahl', val('dg-cpu', {}, 'Overall speedup'), 1 / 0.55);
check('cpu after', val('dg-cpu', {}, 'after the improvement'), 0.825);
check('cpu limit', val('dg-cpu', {}, 'Speedup limit'), 2.5);
check('cpu pipeline', val('dg-cpu', {}, 'Pipeline speedup'), 5 / 1.2);
check('cpu amdahl 90% x10', val('dg-cpu', { frac: 90, s: 10 }, 'Overall speedup'), 1 / 0.19);
check('cpu pipeline no stall', val('dg-cpu', { st: 0 }, 'Pipeline speedup'), 5);
check('cpu limit 100%', val('dg-cpu', { frac: 100 }, 'Speedup limit'), 'No limit');

// ---- dg-cache: 32 KiB, 64-byte blocks, 4-way, 32-bit addresses ----
check('cache blocks', val('dg-cache', {}, 'Blocks'), 512);
check('cache sets', val('dg-cache', {}, 'Sets'), 128);
check('cache offset', val('dg-cache', {}, 'offset bits'), 6);
check('cache index', val('dg-cache', {}, 'Index bits'), 7);
check('cache tag', val('dg-cache', {}, 'Tag bits'), 19);
check('cache total bits', val('dg-cache', {}, 'Total storage'), 512 * 532);
check('cache amat', val('dg-cache', {}, 'Average memory access time'), 6e-9);
check('cache direct mapped index', val('dg-cache', { ways: 1 }, 'Index bits'), 9);
check('cache direct mapped tag', val('dg-cache', { ways: 1 }, 'Tag bits'), 17);
check('cache fully assoc tag', val('dg-cache', { ways: 512 }, 'Tag bits'), 26);
check('cache 16-bit, 1 KiB, 16 B, DM tag', val('dg-cache', { ab: 16, size: 1024, blk: 16, ways: 1 }, 'Tag bits'), 6); // 4 offset, 6 index
check('cache bad size', run('dg-cache', { size: 3000 })._warn, 'powers of two');

// ---- dg-subnet ----
check('subnet mask', val('dg-subnet', {}, 'Subnet mask'), '255.255.255.192');
check('subnet network', val('dg-subnet', {}, 'Network address'), '192.168.10.0');
check('subnet broadcast', val('dg-subnet', {}, 'Broadcast address'), '192.168.10.63');
check('subnet first', val('dg-subnet', {}, 'First host'), '192.168.10.1');
check('subnet last', val('dg-subnet', {}, 'Last host'), '192.168.10.62');
check('subnet hosts', val('dg-subnet', {}, 'Usable hosts'), 62);
check('subnet wildcard', val('dg-subnet', {}, 'Wildcard'), '0.0.0.63');
check('subnet class', val('dg-subnet', {}, 'class'), 'C');
check('subnet scope', val('dg-subnet', {}, 'Scope'), 'Private');
check('subnet binary', val('dg-subnet', {}, 'Address in binary'), '11000000.10101000.00001010.00100101');
check('subnet /20 network', val('dg-subnet', { ip: '172.20.200.9/20' }, 'Network address'), '172.20.192.0');
check('subnet /20 broadcast', val('dg-subnet', { ip: '172.20.200.9/20' }, 'Broadcast address'), '172.20.207.255');
check('subnet /20 hosts', val('dg-subnet', { ip: '172.20.200.9/20' }, 'Usable hosts'), 4094);
check('subnet dotted mask', val('dg-subnet', { ip: '10.1.2.3 255.255.0.0' }, 'Broadcast address'), '10.1.255.255');
check('subnet public class A', val('dg-subnet', { ip: '8.8.8.8/24' }, 'Scope'), 'Public');
check('subnet /30 hosts', val('dg-subnet', { ip: '203.0.113.5/30' }, 'Usable hosts'), 2);
check('subnet /30 network', val('dg-subnet', { ip: '203.0.113.5/30' }, 'Network address'), '203.0.113.4');
check('subnet high address', val('dg-subnet', { ip: '223.255.255.250/29' }, 'Broadcast address'), '223.255.255.255');
check('subnet bad mask', run('dg-subnet', { ip: '10.0.0.1 255.0.255.0' })._warn, 'contiguous');

// ---- sd-carriers: kT = 8.617333e-5 × 300 = 0.025852 eV ----
check('carriers Vt', val('sd-carriers', {}, 'Thermal voltage'), 0.025852, 0.05);
check('carriers ni Si', val('sd-carriers', {}, 'Intrinsic concentration'), 6.68e9, 2);   // 1.7065e19 × exp(−21.662)
check('carriers n', val('sd-carriers', {}, 'Electron concentration'), 1e16, 0.01);
check('carriers p', val('sd-carriers', {}, 'Hole concentration'), 4456, 4);                // ni² / 1e16
check('carriers EF-Ei', val('sd-carriers', {}, 'above the intrinsic level'), 0.3676, 0.5); // 0.025852 × ln(1e16/6.68e9)
check('carriers Ec-EF', val('sd-carriers', {}, 'above the Fermi level'), 0.2052, 0.5);     // 0.025852 × ln(2800)
check('carriers type', val('sd-carriers', {}, 'Type'), 'n-type');
check('carriers ni Ge', val('sd-carriers', { mat: 'ge' }, 'Intrinsic concentration'), 2.26e13, 2);
check('carriers ni GaAs', val('sd-carriers', { mat: 'gaas' }, 'Intrinsic concentration'), 1.98e6, 3);
check('carriers textbook ni p', val('sd-carriers', { ni0: 1.5e10 }, 'Hole concentration'), 2.25e4, 0.1);
check('carriers textbook ni EF', val('sd-carriers', { ni0: 1.5e10 }, 'above the intrinsic level'), 0.34667, 0.3);
check('carriers p-type', val('sd-carriers', { Nd: 0, Na: 1e17, ni0: 1.5e10 }, 'Electron concentration'), 2250, 0.1);
check('carriers p-type label', val('sd-carriers', { Nd: 0, Na: 1e17 }, 'Type'), 'p-type');
check('carriers compensated', val('sd-carriers', { Nd: 3e16, Na: 1e16 }, 'Electron concentration'), 2e16, 0.01);
check('carriers intrinsic', val('sd-carriers', { Nd: 0, ni0: 1.5e10 }, 'Hole concentration'), 1.5e10, 0.01);

// ---- em-photon: hc = 1239.842 eV·nm ----
check('photon eV 550 nm', val('em-photon', {}, 'Photon energy'), 2.25426, 0.05);
check('photon f 550 nm', val('em-photon', {}, 'Frequency'), 545.077, 0.05);
check('photon momentum', val('em-photon', {}, 'momentum'), 1.2047e-27, 0.1);
check('photon 1240 nm', val('em-photon', { lam: 1239.842 }, 'Photon energy'), 1, 0.01);
check('photon from f', val('em-photon', { mode: 'f', fr: 299.792458 }, 'Wavelength'), 1000, 0.01);
check('de Broglie 100 V', val('em-photon', { mode: 'db' }, 'de Broglie wavelength'), 0.12264, 0.1);
check('de Broglie 150.4 V', val('em-photon', { mode: 'db', V: 150.4 }, 'de Broglie wavelength'), 0.1, 0.1); // 1.2264/√150.4
check('de Broglie speed', val('em-photon', { mode: 'db' }, 'Electron speed'), 5.931e6, 0.1);
check('photoelectric cutoff', val('em-photon', { mode: 'pe' }, 'Cutoff wavelength'), 590.4, 0.05);  // 1239.842 / 2.1
check('photoelectric K', val('em-photon', { mode: 'pe' }, 'Maximum kinetic energy'), 0.15426, 0.2);
check('photoelectric stop V', val('em-photon', { mode: 'pe' }, 'Stopping voltage'), 0.15426, 0.2);
check('photoelectric none', val('em-photon', { mode: 'pe', phi: 4.5 }, 'Emission'), 'None');
check('de Broglie warn', run('em-photon', { mode: 'db', V: 100e3 })._warn, 'relativity');
