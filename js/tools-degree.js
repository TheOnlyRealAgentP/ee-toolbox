// Tools added to cover the BYU and Texas A&M electrical engineering course lists:
// statistics, probability, computer architecture, networking, semiconductor carriers, and photons.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt;
  const GN = 'General', DG = 'Digital and embedded', SD = 'Diodes and transistors', EM = 'Electromagnetics';
  const mono = function (s) { return '<code>' + s + '</code>'; };

  // ---------- special functions ----------
  // ln Γ(x), Lanczos approximation (g = 7, 9 terms).
  function lgamma(x) {
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
    x -= 1;
    let a = c[0];
    const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  // Regularized incomplete beta I_x(a, b) by the continued fraction (modified Lentz).
  function betaI(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const front = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x > (a + 1) / (a + b + 2)) return 1 - betaI(1 - x, b, a);
    const tiny = 1e-300;
    let f = 1, C = 1, D = 0;
    for (let i = 0; i <= 300; i++) {
      const m = Math.floor(i / 2);
      let num;
      if (i === 0) num = 1;
      else if (i % 2 === 0) num = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
      else num = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
      D = 1 + num * D; if (Math.abs(D) < tiny) D = tiny; D = 1 / D;
      C = 1 + num / C; if (Math.abs(C) < tiny) C = tiny;
      const cd = C * D;
      f *= cd;
      if (Math.abs(1 - cd) < 1e-14) break;
    }
    return front * (f - 1) / a;
  }
  // Student t cumulative probability P(T < t) with df degrees of freedom.
  function tCdf(t, df) {
    const p = 0.5 * betaI(df / (df + t * t), df / 2, 0.5);
    return t >= 0 ? 1 - p : p;
  }
  // t value with P(T < t) = p, by bisection.
  function tInv(p, df) {
    let lo = 0, hi = 1000;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (tCdf(mid, df) < p) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  // Complementary error function (W. J. Cody style rational fit is overkill here): series for small x, continued fraction for large x.
  function erfc(x) {
    if (x < 0) return 2 - erfc(-x);
    if (x < 2.5) {
      // erf by its Maclaurin series
      let sum = x, term = x;
      for (let n = 1; n < 200; n++) {
        term *= -x * x / n;
        const add1 = term / (2 * n + 1);
        sum += add1;
        if (Math.abs(add1) < 1e-17 * Math.abs(sum)) break;
      }
      return 1 - 2 / Math.sqrt(Math.PI) * sum;
    }
    // continued fraction erfc(x) = exp(-x²)/(x√π) · 1/(1 + 1/(2x²)/(1 + 2/(2x²)/(1 + ...)))
    let f = 0;
    for (let k = 60; k >= 1; k--) f = k / 2 / (x + f);
    return Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f);
  }
  const Phi = function (z) { return 0.5 * erfc(-z / Math.SQRT2); };
  const Qf = function (z) { return 0.5 * erfc(z / Math.SQRT2); };

  // ---------- statistics ----------
  add({
    id: 'gn-stats', cat: GN,
    title: 'Statistics and linear regression',
    desc: 'Mean, median, standard deviation, and a 95% confidence interval for a list of numbers, or a least-squares line for x-y pairs.',
    keys: 'mean median standard deviation variance standard error confidence interval student t regression slope intercept correlation r squared least squares data',
    inputs: [
      { k: 'data', label: 'Data. One value per line (or separated by spaces) for statistics. Two values per line, x then y, for a regression line.', text: true, rows: 8,
        d: '12.1\n11.8\n12.4\n12.0\n11.9\n12.3\n12.2\n11.7' }
    ],
    compute: function (v) {
      const rows = EE.parseTable(v.data);
      if (!rows.length) return { warn: 'Enter some numbers.' };
      if (rows.some(function (r) { return r.some(function (x) { return !isFinite(x); }); })) return { warn: 'Every entry must be a number.' };
      const paired = rows.length >= 2 && rows.every(function (r) { return r.length === 2; });
      const stats = function (a) {
        const n = a.length, s = a.slice().sort(function (p, q) { return p - q; });
        const mean = a.reduce(function (p, q) { return p + q; }, 0) / n;
        const ss = a.reduce(function (p, q) { return p + (q - mean) * (q - mean); }, 0);
        return { n: n, mean: mean, ss: ss, min: s[0], max: s[n - 1], med: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 };
      };
      if (paired) {
        const xs = rows.map(function (r) { return r[0]; }), ys = rows.map(function (r) { return r[1]; });
        const sx = stats(xs), sy = stats(ys), n = sx.n;
        let sxy = 0;
        for (let i = 0; i < n; i++) sxy += (xs[i] - sx.mean) * (ys[i] - sy.mean);
        if (!(sx.ss > 0)) return { warn: 'The x values are all the same, so no line can be fitted.' };
        const m = sxy / sx.ss, b = sy.mean - m * sx.mean;
        const r = sy.ss > 0 ? sxy / Math.sqrt(sx.ss * sy.ss) : NaN;
        const out = [
          { l: 'Number of pairs n', v: n, unit: '' },
          { l: 'Slope m', v: m, unit: '', hi: 1 },
          { l: 'Intercept b', v: b, unit: '', hi: 1 },
          { l: 'Fitted line', t: 'y = ' + fmt(m) + '·x ' + (b < 0 ? '− ' + fmt(-b) : '+ ' + fmt(b)) }
        ];
        if (isFinite(r)) out.push({ l: 'Correlation coefficient r', v: r, unit: '' }, { l: 'Coefficient of determination r²', v: r * r, unit: '', hi: 1 });
        if (n > 2) {
          const sse = sy.ss - m * sxy;
          out.push({ l: 'Standard error of the fit', v: Math.sqrt(Math.max(sse, 0) / (n - 2)), unit: '' });
        }
        out.push({ l: 'Mean of x', v: sx.mean, unit: '' }, { l: 'Mean of y', v: sy.mean, unit: '' });
        return { out: out };
      }
      const a = [].concat.apply([], rows), s = stats(a), n = s.n;
      const out = [
        { l: 'Count n', v: n, unit: '' },
        { l: 'Mean', v: s.mean, unit: '', hi: 1 },
        { l: 'Median', v: s.med, unit: '' },
        { l: 'Minimum', v: s.min, unit: '' },
        { l: 'Maximum', v: s.max, unit: '' },
        { l: 'Population variance (divide by n)', v: s.ss / n, unit: '' },
        { l: 'Population standard deviation σ', v: Math.sqrt(s.ss / n), unit: '' }
      ];
      if (n < 2) return { out: out, note: 'Enter at least two values for the sample standard deviation and a confidence interval.' };
      const sd = Math.sqrt(s.ss / (n - 1)), se = sd / Math.sqrt(n), t = tInv(0.975, n - 1);
      out.push(
        { l: 'Sample variance (divide by n − 1)', v: s.ss / (n - 1), unit: '' },
        { l: 'Sample standard deviation s', v: sd, unit: '', hi: 1 },
        { l: 'Standard error of the mean', v: se, unit: '' },
        { l: 'Student t for 95% (two-sided)', v: t, unit: 'with ' + (n - 1) + ' degrees of freedom' },
        { l: 'Half-width of the 95% confidence interval', v: t * se, unit: '' },
        { l: '95% confidence interval for the mean', t: fmt(s.mean - t * se) + ' to ' + fmt(s.mean + t * se), hi: 1 }
      );
      return { out: out };
    },
    formula:
      '<div class="eq">mean x̄ = Σx / n, s² = Σ(x − x̄)² / (n − 1), σ² = Σ(x − x̄)² / n</div>' +
      '<div class="eq">standard error = s / √n, 95% interval = x̄ ± t<sub>0.975, n−1</sub> · s / √n</div>' +
      '<div class="eq">slope m = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)², b = ȳ − m·x̄, r = Σ(x − x̄)(y − ȳ) / √[Σ(x − x̄)²·Σ(y − ȳ)²]</div>' +
      '<p>The confidence interval assumes the values are independent samples from a roughly normal population. ' +
      'The t value comes from the Student t distribution, computed here from the incomplete beta function. ' +
      'Two numbers on every line (and at least two lines) switch the tool to regression.</p>'
  });

  // ---------- probability ----------
  function lchoose(n, k) { return lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1); }
  add({
    id: 'gn-prob', cat: GN,
    title: 'Probability distributions',
    desc: 'Probabilities, mean, and variance for the normal, binomial, Poisson, exponential, and uniform distributions, with the Q-function.',
    keys: 'normal gaussian Q function z score binomial poisson exponential uniform random variable cdf pdf pmf mean variance probability',
    inputs: [
      { k: 'dist', label: 'Distribution', options: [['normal', 'Normal (Gaussian)'], ['binom', 'Binomial'], ['poisson', 'Poisson'], ['expo', 'Exponential'], ['uniform', 'Uniform (continuous)']] },
      { k: 'mu', label: 'Mean μ', d: 0, unit: '', show: function (v) { return v.dist === 'normal'; } },
      { k: 'sigma', label: 'Standard deviation σ', d: 1, unit: '', show: function (v) { return v.dist === 'normal'; } },
      { k: 'n', label: 'Number of trials n', d: 10, unit: '', show: function (v) { return v.dist === 'binom'; } },
      { k: 'p', label: 'Probability of success p', d: 0.5, unit: '', show: function (v) { return v.dist === 'binom'; } },
      { k: 'lam', label: 'Rate λ (mean count for Poisson, events per unit time for exponential)', d: 2, unit: '', show: function (v) { return v.dist === 'poisson' || v.dist === 'expo'; } },
      { k: 'lo', label: 'Lower end of the range', d: 0, unit: '', show: function (v) { return v.dist === 'uniform'; } },
      { k: 'hi', label: 'Upper end of the range', d: 2, unit: '', show: function (v) { return v.dist === 'uniform'; } },
      { k: 'kk', label: 'Count k', d: 3, unit: '', show: function (v) { return v.dist === 'binom' || v.dist === 'poisson'; } },
      { k: 'a', label: 'Lower value a', d: -1, unit: '', show: function (v) { return v.dist === 'normal'; } },
      { k: 'b', label: 'Upper value b', d: 1.96, unit: '', show: function (v) { return v.dist === 'normal'; } },
      { k: 'x1', label: 'Lower value a', d: 0.5, unit: '', show: function (v) { return v.dist === 'expo' || v.dist === 'uniform'; } },
      { k: 'x2', label: 'Upper value b', d: 1.5, unit: '', show: function (v) { return v.dist === 'expo' || v.dist === 'uniform'; } }
    ],
    compute: function (v) {
      const P = function (l, x, hi) { return { l: l, v: x, unit: '', hi: hi }; };
      if (v.dist === 'normal') {
        if (!(v.sigma > 0)) return { warn: 'The standard deviation must be greater than zero.' };
        if (!(v.b >= v.a)) return { warn: 'The upper value must not be below the lower value.' };
        const za = (v.a - v.mu) / v.sigma, zb = (v.b - v.mu) / v.sigma;
        return { out: [
          P('z-score of a', za), P('z-score of b', zb),
          P('P(X < b)', Phi(zb), 1),
          P('P(X > b) = Q(z<sub>b</sub>)', Qf(zb), 1),
          P('P(X < a)', Phi(za)),
          P('P(a < X < b)', Phi(zb) - Phi(za), 1),
          P('Mean', v.mu), P('Variance', v.sigma * v.sigma)
        ] };
      }
      if (v.dist === 'binom') {
        if (!Number.isInteger(v.n) || v.n < 1 || v.n > 100000) return { warn: 'The number of trials must be a whole number from 1 to 100,000.' };
        if (!(v.p >= 0 && v.p <= 1)) return { warn: 'The probability of success must be between 0 and 1.' };
        if (!Number.isInteger(v.kk) || v.kk < 0 || v.kk > v.n) return { warn: 'The count k must be a whole number from 0 to n.' };
        const pmf = function (k) {
          if (v.p === 0) return k === 0 ? 1 : 0;
          if (v.p === 1) return k === v.n ? 1 : 0;
          return Math.exp(lchoose(v.n, k) + k * Math.log(v.p) + (v.n - k) * Math.log(1 - v.p));
        };
        let cdf = 0;
        for (let k = 0; k <= v.kk; k++) cdf += pmf(k);
        cdf = Math.min(cdf, 1);
        const pk = pmf(v.kk);
        return { out: [
          P('P(X = k)', pk, 1), P('P(X ≤ k)', cdf, 1), P('P(X ≥ k)', Math.min(1, 1 - cdf + pk)), P('P(X > k)', Math.max(0, 1 - cdf)),
          P('Mean n·p', v.n * v.p), P('Variance n·p·(1 − p)', v.n * v.p * (1 - v.p)), P('Standard deviation', Math.sqrt(v.n * v.p * (1 - v.p)))
        ] };
      }
      if (v.dist === 'poisson') {
        if (!(v.lam > 0)) return { warn: 'The rate λ must be greater than zero.' };
        if (!Number.isInteger(v.kk) || v.kk < 0 || v.kk > 100000) return { warn: 'The count k must be a whole number, 0 or more.' };
        const pmf = function (k) { return Math.exp(-v.lam + k * Math.log(v.lam) - lgamma(k + 1)); };
        let cdf = 0;
        for (let k = 0; k <= v.kk; k++) cdf += pmf(k);
        cdf = Math.min(cdf, 1);
        const pk = pmf(v.kk);
        return { out: [
          P('P(X = k)', pk, 1), P('P(X ≤ k)', cdf, 1), P('P(X ≥ k)', Math.min(1, 1 - cdf + pk)), P('P(X > k)', Math.max(0, 1 - cdf)),
          P('Mean λ', v.lam), P('Variance λ', v.lam), P('Standard deviation', Math.sqrt(v.lam))
        ] };
      }
      if (!(v.x2 >= v.x1)) return { warn: 'The upper value must not be below the lower value.' };
      if (v.dist === 'expo') {
        if (!(v.lam > 0)) return { warn: 'The rate λ must be greater than zero.' };
        const F = function (x) { return x <= 0 ? 0 : 1 - Math.exp(-v.lam * x); };
        return { out: [
          P('P(X < b)', F(v.x2), 1), P('P(X > b)', 1 - F(v.x2)), P('P(X < a)', F(v.x1)),
          P('P(a < X < b)', F(v.x2) - F(v.x1), 1),
          P('Mean 1/λ', 1 / v.lam), P('Variance 1/λ²', 1 / (v.lam * v.lam)), P('Median ln 2 / λ', Math.LN2 / v.lam)
        ] };
      }
      if (!(v.hi > v.lo)) return { warn: 'The upper end of the range must be above the lower end.' };
      const F = function (x) { return Math.min(1, Math.max(0, (x - v.lo) / (v.hi - v.lo))); };
      return { out: [
        P('P(X < b)', F(v.x2), 1), P('P(X > b)', 1 - F(v.x2)), P('P(X < a)', F(v.x1)),
        P('P(a < X < b)', F(v.x2) - F(v.x1), 1),
        P('Probability density inside the range', 1 / (v.hi - v.lo)),
        P('Mean', (v.lo + v.hi) / 2), P('Variance (range)² / 12', Math.pow(v.hi - v.lo, 2) / 12)
      ] };
    },
    formula:
      '<div class="eq">Normal: z = (x − μ)/σ, P(X &lt; x) = Φ(z), Q(z) = 1 − Φ(z) = ½·erfc(z/√2)</div>' +
      '<div class="eq">Binomial: P(X = k) = C(n, k)·p<sup>k</sup>·(1 − p)<sup>n−k</sup>, mean n·p, variance n·p·(1 − p)</div>' +
      '<div class="eq">Poisson: P(X = k) = e<sup>−λ</sup>·λ<sup>k</sup>/k!, mean λ, variance λ</div>' +
      '<div class="eq">Exponential: P(X &lt; x) = 1 − e<sup>−λx</sup>, mean 1/λ, variance 1/λ²</div>' +
      '<div class="eq">Uniform on [lo, hi]: P(X &lt; x) = (x − lo)/(hi − lo), mean (lo + hi)/2, variance (hi − lo)²/12</div>' +
      '<p>For a continuous distribution P(X &lt; x) and P(X ≤ x) are the same. For a discrete one they differ by P(X = x), so the tool lists both.</p>'
  });

  // ---------- computer architecture ----------
  add({
    id: 'dg-cpu', cat: DG,
    title: 'CPU performance and Amdahl’s law',
    desc: 'Execution time and MIPS from instruction count, CPI, and clock rate, the overall speedup from improving part of a program, and pipeline speedup with stalls.',
    keys: 'CPU time CPI cycles per instruction clock rate MIPS performance equation Amdahl speedup pipeline stall hazard computer architecture',
    inputs: [
      { k: 'ic', label: 'Instruction count', d: 2e9, unit: 'instructions' },
      { k: 'cpi', label: 'Average cycles per instruction (CPI)', d: 1.5, unit: '' },
      { k: 'f', label: 'Clock rate', q: 'f', d: 2e9 },
      { k: 'frac', label: 'Amdahl: share of the time that is improved', d: 60, unit: '%' },
      { k: 's', label: 'Amdahl: speedup of that share', d: 4, unit: '×' },
      { k: 'k', label: 'Pipeline stages', d: 5, unit: '' },
      { k: 'st', label: 'Pipeline: share of instructions that stall', d: 20, unit: '%' },
      { k: 'pen', label: 'Pipeline: stall penalty', d: 1, unit: 'cycles' }
    ],
    compute: function (v) {
      if (!(v.ic > 0 && v.cpi > 0 && v.f > 0)) return { warn: 'Instruction count, CPI, and clock rate must be greater than zero.' };
      if (!(v.frac >= 0 && v.frac <= 100)) return { warn: 'The improved share must be between 0 and 100%.' };
      if (!(v.s > 0)) return { warn: 'The speedup of the improved share must be greater than zero.' };
      if (!(v.k >= 1) || !(v.st >= 0 && v.st <= 100) || !(v.pen >= 0)) return { warn: 'Check the pipeline inputs: at least 1 stage, a stall share from 0 to 100%, and a penalty of 0 or more.' };
      const T = v.ic * v.cpi / v.f, fr = v.frac / 100;
      const S = 1 / ((1 - fr) + fr / v.s), lim = fr < 1 ? 1 / (1 - fr) : Infinity;
      const stall = v.st / 100 * v.pen;
      const out = [
        { l: 'Clock period', v: 1 / v.f, q: 't' },
        { l: 'Execution time', v: T, q: 't', hi: 1 },
        { l: 'MIPS (millions of instructions per second)', v: v.f / (v.cpi * 1e6), unit: 'MIPS' },
        { l: 'Overall speedup (Amdahl)', v: S, unit: '×', hi: 1 },
        { l: 'Execution time after the improvement', v: T / S, q: 't' }
      ];
      if (isFinite(lim)) out.push({ l: 'Speedup limit if the improved share took no time', v: lim, unit: '×' });
      else out.push({ l: 'Speedup limit if the improved share took no time', t: 'No limit (the whole program is improved)' });
      out.push(
        { l: 'Average stall cycles per instruction', v: stall, unit: 'cycles' },
        { l: 'Pipeline speedup over an unpipelined design', v: v.k / (1 + stall), unit: '×', hi: 1 },
        { l: 'Ideal pipeline speedup (no stalls)', v: v.k, unit: '×' }
      );
      return { out: out };
    },
    formula:
      '<div class="eq">CPU time = instruction count × CPI × clock period = instruction count × CPI / clock rate</div>' +
      '<div class="eq">MIPS = clock rate / (CPI × 10⁶)</div>' +
      '<div class="eq">Amdahl: speedup = 1 / [(1 − f) + f/s], limit = 1 / (1 − f)</div>' +
      '<div class="eq">Pipeline speedup = stages / (1 + stall cycles per instruction)</div>' +
      '<p>The pipeline figure assumes balanced stages, no latch overhead, and an unpipelined CPI of 1. Stall cycles per instruction is the share of instructions that stall times the penalty.</p>'
  });

  const isPow2 = function (x) { return Number.isInteger(x) && x > 0 && Math.abs(Math.log2(x) - Math.round(Math.log2(x))) < 1e-9; };
  add({
    id: 'dg-cache', cat: DG,
    title: 'Cache address fields and access time',
    desc: 'Number of sets, the tag, index, and offset bits of an address, total storage including tag and valid bits, and average memory access time.',
    keys: 'cache direct mapped set associative tag index offset block size AMAT miss rate miss penalty hit time memory hierarchy computer architecture',
    inputs: [
      { k: 'ab', label: 'Address width', d: 32, unit: 'bits' },
      { k: 'size', label: 'Cache data capacity', d: 32768, unit: 'bytes' },
      { k: 'blk', label: 'Block size', d: 64, unit: 'bytes' },
      { k: 'ways', label: 'Associativity (1 for direct mapped)', d: 4, unit: 'ways' },
      { k: 'ht', label: 'Hit time', q: 't', d: 1e-9 },
      { k: 'mr', label: 'Miss rate', d: 5, unit: '%' },
      { k: 'mp', label: 'Miss penalty', q: 't', d: 100e-9 }
    ],
    compute: function (v) {
      if (!Number.isInteger(v.ab) || v.ab < 1 || v.ab > 64) return { warn: 'Address width must be a whole number from 1 to 64 bits.' };
      if (!isPow2(v.size) || !isPow2(v.blk) || !isPow2(v.ways)) return { warn: 'Cache capacity, block size, and associativity must be powers of two.' };
      if (v.blk * v.ways > v.size) return { warn: 'The cache must hold at least one set: capacity ≥ block size × associativity.' };
      if (!(v.ht >= 0 && v.mp >= 0 && v.mr >= 0 && v.mr <= 100)) return { warn: 'Times cannot be negative, and the miss rate must be between 0 and 100%.' };
      const blocks = v.size / v.blk, sets = blocks / v.ways;
      const off = Math.round(Math.log2(v.blk)), idx = Math.round(Math.log2(sets)), tag = v.ab - idx - off;
      if (tag < 0) return { warn: 'The address is too narrow for this cache: index plus offset bits exceed the address width.' };
      const over = blocks * (tag + 1), total = blocks * (8 * v.blk + tag + 1);
      return { out: [
        { l: 'Blocks (lines)', v: blocks, unit: '' },
        { l: 'Sets', v: sets, unit: '', hi: 1 },
        { l: 'Block offset bits', v: off, unit: 'bits', hi: 1 },
        { l: 'Index bits', v: idx, unit: 'bits', hi: 1 },
        { l: 'Tag bits', v: tag, unit: 'bits', hi: 1 },
        { l: 'Address layout', t: 'tag ' + tag + ' | index ' + idx + ' | offset ' + off },
        { l: 'Tag and valid bits (overhead)', v: over, unit: 'bits' },
        { l: 'Total storage', v: total, unit: 'bits' },
        { l: 'Total storage', v: total / 8192, unit: 'KiB' },
        { l: 'Average memory access time', v: v.ht + v.mr / 100 * v.mp, q: 't', hi: 1 }
      ], note: sets === 1 ? 'One set: this cache is fully associative.' : (v.ways === 1 ? 'One way per set: this cache is direct mapped.' : '') };
    },
    formula:
      '<div class="eq">blocks = capacity / block size, sets = blocks / associativity</div>' +
      '<div class="eq">offset bits = log₂(block size), index bits = log₂(sets), tag bits = address bits − index − offset</div>' +
      '<div class="eq">total bits = blocks × (8 × block size + tag bits + 1 valid bit)</div>' +
      '<div class="eq">AMAT = hit time + miss rate × miss penalty</div>' +
      '<p>Byte addressing is assumed. Dirty bits and replacement (LRU) bits are not counted. The access time is for a single cache level.</p>'
  });

  // ---------- networking ----------
  const dotted = function (x) { return [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join('.'); };
  const binDot = function (x) { return [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].map(function (o) { return ('00000000' + o.toString(2)).slice(-8); }).join('.'); };
  function parseIp(s) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
    if (!m) return null;
    const o = m.slice(1).map(Number);
    if (o.some(function (x) { return x > 255; })) return null;
    return ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
  }
  add({
    id: 'dg-subnet', cat: DG,
    title: 'IPv4 subnet calculator',
    desc: 'Network address, broadcast address, host range, and masks for an IPv4 address with a prefix length or a dotted mask.',
    keys: 'IP address subnet mask CIDR prefix network broadcast hosts wildcard class private networking internet',
    inputs: [
      { k: 'ip', label: 'Address and prefix, such as 192.168.10.37/26, or address and mask, such as 192.168.10.37 255.255.255.192', text: true, rows: 1, d: '192.168.10.37/26' }
    ],
    compute: function (v) {
      const s = String(v.ip).trim();
      let addr, len;
      const a = /^(\S+?)\s*\/\s*(\d{1,2})$/.exec(s), b = /^(\S+)\s+(\S+)$/.exec(s);
      if (a) { addr = parseIp(a[1]); len = Number(a[2]); }
      else if (b) {
        addr = parseIp(b[1]);
        const mk = parseIp(b[2]);
        if (mk === null) return { warn: 'The mask must be four numbers from 0 to 255 separated by dots.' };
        len = 0;
        while (len < 32 && (mk & (0x80000000 >>> len)) !== 0) len++;
        const want = len === 0 ? 0 : (0xFFFFFFFF << (32 - len)) >>> 0;
        if (mk !== want) return { warn: 'That mask is not contiguous: its ones must all come before its zeros.' };
      } else return { warn: 'Enter an address and a prefix length (192.168.10.37/26) or an address and a dotted mask.' };
      if (addr === null) return { warn: 'The address must be four numbers from 0 to 255 separated by dots.' };
      if (!(len >= 0 && len <= 32)) return { warn: 'The prefix length must be from 0 to 32.' };
      const mask = len === 0 ? 0 : (0xFFFFFFFF << (32 - len)) >>> 0, wild = (~mask) >>> 0;
      const net = (addr & mask) >>> 0, bc = (net | wild) >>> 0, size = Math.pow(2, 32 - len);
      const o1 = addr >>> 24, o2 = (addr >>> 16) & 255;
      const cls = o1 < 128 ? 'A' : o1 < 192 ? 'B' : o1 < 224 ? 'C' : o1 < 240 ? 'D (multicast)' : 'E (reserved)';
      let scope = 'Public';
      if (o1 === 10 || (o1 === 172 && o2 >= 16 && o2 <= 31) || (o1 === 192 && o2 === 168)) scope = 'Private (RFC 1918)';
      else if (o1 === 127) scope = 'Loopback';
      else if (o1 === 169 && o2 === 254) scope = 'Link-local';
      else if (o1 >= 224) scope = 'Not a unicast address';
      let first, last, hosts;
      if (len === 32) { first = last = net; hosts = 1; }
      else if (len === 31) { first = net; last = bc; hosts = 2; }
      else { first = net + 1; last = bc - 1; hosts = size - 2; }
      return { out: [
        { l: 'Prefix length', t: '/' + len },
        { l: 'Subnet mask', t: mono(dotted(mask)), hi: 1 },
        { l: 'Wildcard mask', t: mono(dotted(wild)) },
        { l: 'Network address', t: mono(dotted(net)), hi: 1 },
        { l: 'Broadcast address', t: mono(dotted(bc)), hi: 1 },
        { l: 'First host', t: mono(dotted(first)) },
        { l: 'Last host', t: mono(dotted(last)) },
        { l: 'Usable hosts', v: hosts, unit: '', hi: 1 },
        { l: 'Addresses in the subnet', v: size, unit: '' },
        { l: 'Address class (historical)', t: cls },
        { l: 'Scope', t: scope },
        { l: 'Address in binary', t: mono(binDot(addr)) },
        { l: 'Mask in binary', t: mono(binDot(mask)) }
      ], note: len === 31 ? 'A /31 has no network or broadcast address and is used for point-to-point links (RFC 3021).' : (len === 32 ? 'A /32 is a single host route.' : '') };
    },
    formula:
      '<div class="eq">mask = prefix-length ones followed by zeros, network = address AND mask</div>' +
      '<div class="eq">broadcast = network OR (NOT mask), usable hosts = 2<sup>32 − prefix</sup> − 2</div>' +
      '<p>The first address of a subnet names the network and the last is the broadcast address, so neither is given to a host. ' +
      'Address classes (A, B, C) were replaced by classless prefixes (CIDR) but still appear in coursework. ' +
      'Private ranges are 10.0.0.0/8, 172.16.0.0/12, and 192.168.0.0/16.</p>'
  });

  // ---------- semiconductors ----------
  const KB_EV = 8.617333e-5; // Boltzmann constant, eV/K
  // Room-temperature (300 K) textbook values: band gap in eV, effective densities of states in cm⁻³.
  const SEMI = {
    si: { n: 'Silicon', Eg: 1.12, Nc: 2.8e19, Nv: 1.04e19 },
    ge: { n: 'Germanium', Eg: 0.66, Nc: 1.04e19, Nv: 6.0e18 },
    gaas: { n: 'Gallium arsenide', Eg: 1.424, Nc: 4.7e17, Nv: 7.0e18 }
  };
  add({
    id: 'sd-carriers', cat: SD,
    title: 'Carrier concentrations and Fermi level',
    desc: 'Intrinsic concentration, electron and hole concentrations, and the Fermi level position for doped silicon, germanium, or gallium arsenide.',
    keys: 'intrinsic carrier concentration ni doping donor acceptor electrons holes mass action Fermi level n-type p-type band gap density of states semiconductor',
    inputs: [
      { k: 'mat', label: 'Material', options: [['si', 'Silicon'], ['ge', 'Germanium'], ['gaas', 'Gallium arsenide']] },
      { k: 'T', label: 'Temperature', d: 300, unit: 'K' },
      { k: 'Nd', label: 'Donor concentration N<sub>D</sub>', d: 1e16, unit: 'cm⁻³' },
      { k: 'Na', label: 'Acceptor concentration N<sub>A</sub>', d: 0, unit: 'cm⁻³' },
      { k: 'ni0', label: 'Your textbook’s n<sub>i</sub> at 300 K (0 to compute it)', d: 0, unit: 'cm⁻³' }
    ],
    compute: function (v) {
      const m = SEMI[v.mat];
      if (!m) return { warn: 'Pick a material.' };
      if (!(v.T > 0)) return { warn: 'Temperature must be above 0 K.' };
      if (!(v.Nd >= 0 && v.Na >= 0 && v.ni0 >= 0)) return { warn: 'Concentrations cannot be negative.' };
      const kT = KB_EV * v.T, sc = Math.pow(v.T / 300, 1.5);
      const Nc = m.Nc * sc, Nv = m.Nv * sc;
      const ni = v.ni0 > 0
        ? v.ni0 * sc * Math.exp(-m.Eg / (2 * KB_EV) * (1 / v.T - 1 / 300))
        : Math.sqrt(Nc * Nv) * Math.exp(-m.Eg / (2 * kT));
      if (!(ni > 0)) return { warn: 'The intrinsic concentration is effectively zero at this temperature, so the result is not meaningful.' };
      const d = v.Nd - v.Na, root = Math.sqrt(d * d / 4 + ni * ni);
      let n, p;
      if (d >= 0) { n = d / 2 + root; p = ni * ni / n; } else { p = -d / 2 + root; n = ni * ni / p; }
      const type = Math.abs(n - p) < 1e-6 * ni ? 'Intrinsic (n = p)' : (n > p ? 'n-type (electrons are the majority)' : 'p-type (holes are the majority)');
      const out = [
        { l: 'Thermal voltage kT/q', v: kT, q: 'V' },
        { l: 'Intrinsic concentration n<sub>i</sub>', v: ni, unit: 'cm⁻³', hi: 1 },
        { l: 'Electron concentration n', v: n, unit: 'cm⁻³', hi: 1 },
        { l: 'Hole concentration p', v: p, unit: 'cm⁻³', hi: 1 },
        { l: 'Type', t: type },
        { l: 'Fermi level above the intrinsic level, E<sub>F</sub> − E<sub>i</sub>', v: kT * Math.log(n / ni), unit: 'eV', hi: 1 },
        { l: 'Conduction band edge above the Fermi level, E<sub>C</sub> − E<sub>F</sub>', v: kT * Math.log(Nc / n), unit: 'eV' },
        { l: 'Fermi level above the valence band edge, E<sub>F</sub> − E<sub>V</sub>', v: kT * Math.log(Nv / p), unit: 'eV' },
        { l: 'Effective density of states N<sub>C</sub>', v: Nc, unit: 'cm⁻³' },
        { l: 'Effective density of states N<sub>V</sub>', v: Nv, unit: 'cm⁻³' }
      ];
      const res = { out: out };
      if (n > 0.1 * Nc || p > 0.1 * Nv) res.warn = 'The doping is close to the density of states, so the material is degenerate and these Boltzmann formulas lose accuracy.';
      else if (Math.abs(d) > 0 && ni > 0.1 * Math.abs(d)) res.note = 'n<sub>i</sub> is within a factor of ten of the net doping, so the material is becoming intrinsic at this temperature.';
      return res;
    },
    formula:
      '<div class="eq">n<sub>i</sub> = √(N<sub>C</sub>·N<sub>V</sub>) · exp(−E<sub>g</sub> / 2kT), with N<sub>C</sub> and N<sub>V</sub> scaling as T<sup>3/2</sup></div>' +
      '<div class="eq">n·p = n<sub>i</sub>², n + N<sub>A</sub> = p + N<sub>D</sub>, so n = (N<sub>D</sub> − N<sub>A</sub>)/2 + √[((N<sub>D</sub> − N<sub>A</sub>)/2)² + n<sub>i</sub>²]</div>' +
      '<div class="eq">E<sub>F</sub> − E<sub>i</sub> = kT·ln(n / n<sub>i</sub>), E<sub>C</sub> − E<sub>F</sub> = kT·ln(N<sub>C</sub> / n)</div>' +
      '<p>Constants at 300 K (textbook values, which vary by source): silicon E<sub>g</sub> = 1.12 eV, N<sub>C</sub> = 2.8×10¹⁹, N<sub>V</sub> = 1.04×10¹⁹ cm⁻³; ' +
      'germanium 0.66 eV, 1.04×10¹⁹, 6.0×10¹⁸; gallium arsenide 1.424 eV, 4.7×10¹⁷, 7.0×10¹⁸. ' +
      'With these numbers the formula gives about 6.7×10⁹ cm⁻³ for silicon, while many textbooks quote a measured 1.0×10¹⁰ or 1.5×10¹⁰. ' +
      'Enter your textbook’s value in the last field to match its answers; the tool then scales it with temperature. ' +
      'The band gap is held constant with temperature, all dopants are assumed ionized, and Boltzmann statistics are used (non-degenerate doping).</p>'
  });

  // ---------- photons ----------
  const H = 6.62607015e-34, C0 = 299792458, QE = 1.602176634e-19, ME = 9.1093837015e-31;
  add({
    id: 'em-photon', cat: EM,
    title: 'Photon energy and de Broglie wavelength',
    desc: 'Photon energy and momentum from wavelength or frequency, the wavelength of an accelerated electron, and the photoelectric effect.',
    keys: 'photon energy electron volt wavelength frequency Planck de Broglie matter wave photoelectric work function stopping voltage cutoff modern physics quantum optics',
    inputs: [
      { k: 'mode', label: 'Calculate', options: [['lam', 'Photon from its wavelength'], ['f', 'Photon from its frequency'], ['db', 'de Broglie wavelength of an electron'], ['pe', 'Photoelectric effect']] },
      { k: 'lam', label: 'Wavelength', d: 550, unit: 'nm', show: function (v) { return v.mode === 'lam' || v.mode === 'pe'; } },
      { k: 'fr', label: 'Frequency', d: 545, unit: 'THz', show: function (v) { return v.mode === 'f'; } },
      { k: 'V', label: 'Accelerating voltage', q: 'V', d: 100, show: function (v) { return v.mode === 'db'; } },
      { k: 'phi', label: 'Work function', d: 2.1, unit: 'eV', show: function (v) { return v.mode === 'pe'; } }
    ],
    compute: function (v) {
      const photon = function (lam) {
        const E = H * C0 / lam;
        return [
          { l: 'Wavelength', v: lam * 1e9, unit: 'nm' },
          { l: 'Frequency', v: C0 / lam / 1e12, unit: 'THz' },
          { l: 'Photon energy', v: E / QE, unit: 'eV', hi: 1 },
          { l: 'Photon energy', v: E, unit: 'J' },
          { l: 'Photon momentum h/λ', v: H / lam, unit: 'kg·m/s' }
        ];
      };
      if (v.mode === 'lam') {
        if (!(v.lam > 0)) return { warn: 'Wavelength must be greater than zero.' };
        return { out: photon(v.lam * 1e-9) };
      }
      if (v.mode === 'f') {
        if (!(v.fr > 0)) return { warn: 'Frequency must be greater than zero.' };
        return { out: photon(C0 / (v.fr * 1e12)) };
      }
      if (v.mode === 'db') {
        if (!(v.V > 0)) return { warn: 'The accelerating voltage must be greater than zero.' };
        const pm = Math.sqrt(2 * ME * QE * v.V), lam = H / pm;
        const res = { out: [
          { l: 'Kinetic energy', v: v.V, unit: 'eV' },
          { l: 'Electron speed', v: Math.sqrt(2 * QE * v.V / ME), unit: 'm/s' },
          { l: 'Momentum', v: pm, unit: 'kg·m/s' },
          { l: 'de Broglie wavelength', v: lam * 1e9, unit: 'nm', hi: 1 },
          { l: 'de Broglie wavelength', v: lam * 1e10, unit: 'Å' }
        ] };
        if (v.V > 50e3) res.warn = 'Above about 50 kV the electron is fast enough that relativity changes the answer by more than 2%. This tool uses the non-relativistic formula.';
        return res;
      }
      if (!(v.lam > 0 && v.phi > 0)) return { warn: 'Wavelength and work function must be greater than zero.' };
      const Eph = H * C0 / (v.lam * 1e-9) / QE, K = Eph - v.phi;
      const out = [
        { l: 'Photon energy', v: Eph, unit: 'eV' },
        { l: 'Cutoff wavelength', v: H * C0 / (v.phi * QE) * 1e9, unit: 'nm', hi: 1 },
        { l: 'Cutoff frequency', v: v.phi * QE / H / 1e12, unit: 'THz' }
      ];
      if (K > 0) {
        out.push(
          { l: 'Maximum kinetic energy of the electrons', v: K, unit: 'eV', hi: 1 },
          { l: 'Stopping voltage', v: K, q: 'V', hi: 1 },
          { l: 'Maximum electron speed', v: Math.sqrt(2 * K * QE / ME), unit: 'm/s' }
        );
        return { out: out };
      }
      out.push({ l: 'Emission', t: 'None: the photon energy is below the work function' });
      return { out: out, note: 'Making the light brighter does not help. Only a shorter wavelength can free electrons.' };
    },
    formula:
      '<div class="eq">E = h·f = h·c / λ, E in eV ≈ 1239.84 / λ in nm, momentum p = h / λ</div>' +
      '<div class="eq">de Broglie: λ = h / p = h / √(2·m·e·V), about 1.2264 nm / √V for an electron</div>' +
      '<div class="eq">Photoelectric: K<sub>max</sub> = h·f − φ, stopping voltage = K<sub>max</sub> / e, cutoff λ = h·c / φ</div>' +
      '<p>h = 6.62607015×10⁻³⁴ J·s, c = 299,792,458 m/s, e = 1.602176634×10⁻¹⁹ C, electron mass 9.1093837×10⁻³¹ kg. ' +
      'The de Broglie result is non-relativistic and applies to an electron that starts at rest.</p>'
  });
})();
