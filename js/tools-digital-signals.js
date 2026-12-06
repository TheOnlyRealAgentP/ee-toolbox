// Digital and embedded tools, signals and DSP tools, and transform and logic reference pages.
(function () {
  'use strict';
  const add = EE.add, fmt = EE.fmt, tbl = EE.tbl;
  const DG = 'Digital and embedded', SG = 'Signals and DSP', REF = 'Reference';
  const TWO_PI = 2 * Math.PI;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  // Integer text to BigInt. Accepts 0x, 0b, 0o prefixes, a sign, spaces and underscores. null when invalid.
  function bigParse(str, base) {
    let s = String(str).replace(/[\s_]/g, '').toUpperCase(), neg = false;
    if (s[0] === '-' || s[0] === '+') { neg = s[0] === '-'; s = s.slice(1); }
    if (/^0X/.test(s)) { base = 16; s = s.slice(2); }
    else if (/^0B/.test(s) && base !== 16) { base = 2; s = s.slice(2); }
    else if (/^0O/.test(s)) { base = 8; s = s.slice(2); }
    if (!s.length) return null;
    let x = 0n;
    const B = BigInt(base);
    for (let i = 0; i < s.length; i++) {
      const d = DIGITS.indexOf(s[i]);
      if (d < 0 || d >= base) return null;
      x = x * B + BigInt(d);
    }
    return neg ? -x : x;
  }
  function group4(s) { return s.replace(/\B(?=(.{4})+$)/g, ' '); }
  function binW(x, w) { return group4(x.toString(2).padStart(w, '0')); }
  function hexW(x, w) { return '0x' + x.toString(16).toUpperCase().padStart(Math.ceil(w / 4), '0'); }
  function widthOK(n) { return Number.isInteger(n) && n >= 1 && n <= 64; }
  function mono(s) { return '<span class="mono">' + s + '</span>'; }

  // ------------------------------------------------------------------ number systems
  add({
    id: 'dg-base', cat: DG,
    title: 'Number base converter',
    desc: 'Convert a number between binary, octal, decimal, hexadecimal, and any base from 2 to 36, including fractions.',
    keys: 'binary hex octal decimal radix base conversion fraction',
    inputs: [
      { k: 'x', label: 'Number (digits 0 to 9 and A to Z, optional point and sign)', text: true, rows: 1, d: '255.625' },
      { k: 'from', label: 'From base', d: 10, unit: '' },
      { k: 'to', label: 'To base', d: 16, unit: '' }
    ],
    compute: function (v) {
      const ok = function (b) { return Number.isInteger(b) && b >= 2 && b <= 36; };
      if (!ok(v.from) || !ok(v.to)) return { warn: 'Bases must be whole numbers from 2 to 36.' };
      let s = String(v.x).replace(/[\s_,]/g, '').toUpperCase(), neg = false;
      if (s[0] === '-' || s[0] === '+') { neg = s[0] === '-'; s = s.slice(1); }
      const parts = s.split('.');
      if (parts.length > 2 || !s.length || s === '.') return { warn: 'Enter a number such as 255.625 or FF.A.' };
      const B = BigInt(v.from);
      let ip = 0n, num = 0n, den = 1n;
      const all = (parts[0] || '0') + (parts[1] || '');
      for (let i = 0; i < all.length; i++) {
        const d = DIGITS.indexOf(all[i]);
        if (d < 0 || d >= v.from) return { warn: 'The digit "' + esc(all[i]) + '" is not valid in base ' + v.from + '.' };
      }
      (parts[0] || '0').split('').forEach(function (ch) { ip = ip * B + BigInt(DIGITS.indexOf(ch)); });
      (parts[1] || '').split('').forEach(function (ch) { num = num * B + BigInt(DIGITS.indexOf(ch)); den *= B; });
      const conv = function (b) {
        let o = ip.toString(b).toUpperCase(), n = num;
        if (n > 0n) {
          o += '.';
          const BB = BigInt(b);
          let k = 0;
          while (n > 0n && k < 40) { n *= BB; o += DIGITS[Number(n / den)]; n %= den; k++; }
          if (n > 0n) o += '...';
        }
        return (neg ? '-' : '') + o;
      };
      const out = [
        { l: 'Binary (base 2)', t: mono(conv(2)) }, { l: 'Octal (base 8)', t: mono(conv(8)) },
        { l: 'Decimal (base 10)', t: mono(conv(10)) }, { l: 'Hexadecimal (base 16)', t: mono(conv(16)) },
        { l: 'Base ' + v.to, t: mono(conv(v.to)), hi: 1 }
      ];
      return { out: out, note: 'Fractions that do not terminate in the target base are cut off after 40 digits and marked with three dots.' };
    },
    formula:
      '<div class="eq">value = Σ d<sub>k</sub>·b<sup>k</sup> (integer digits, k ≥ 0) + Σ d<sub>−k</sub>·b<sup>−k</sup> (fraction digits)</div>' +
      '<p>Integer part: divide by the new base again and again and read the remainders from last to first. Fraction part: multiply by the new base again and again and read off the integer parts. Arithmetic is exact, so long integers do not lose digits.</p>'
  });

  add({
    id: 'dg-signed', cat: DG,
    title: "Two's complement and signed number formats",
    desc: "Encode a decimal integer as two's complement, one's complement, and sign-magnitude, or decode a bit pattern, for any width up to 64 bits.",
    keys: "twos complement ones complement sign magnitude signed binary negative range",
    inputs: [
      { k: 'mode', label: 'Direction', options: [['enc', 'Decimal to bit patterns'], ['dec', 'Bit pattern to decimal']] },
      { k: 'x', label: 'Decimal integer', text: true, rows: 1, d: '-42', show: function (v) { return v.mode === 'enc'; } },
      { k: 'b', label: 'Bit pattern (binary, or hex with a 0x prefix)', text: true, rows: 1, d: '11010110', show: function (v) { return v.mode === 'dec'; } },
      { k: 'n', label: 'Width', d: 8, unit: 'bits' }
    ],
    compute: function (v) {
      if (!widthOK(v.n)) return { warn: 'Width must be a whole number from 1 to 64 bits.' };
      const n = BigInt(v.n), full = 1n << n, half = 1n << (n - 1n), mask = full - 1n;
      const ranges = [
        { l: "Two's complement range", t: (-half) + ' to ' + (half - 1n) },
        { l: "One's complement and sign-magnitude range", t: (-(half - 1n)) + ' to ' + (half - 1n) },
        { l: 'Unsigned range', t: '0 to ' + mask }
      ];
      if (v.mode === 'enc') {
        const x = bigParse(v.x, 10);
        if (x === null) return { warn: 'Enter a whole decimal number such as -42.' };
        const out = [];
        const mag = x < 0n ? -x : x;
        if (x >= -half && x < half) { const p = ((x % full) + full) % full; out.push({ l: "Two's complement", t: mono(binW(p, v.n) + ' (' + hexW(p, v.n) + ')'), hi: 1 }); }
        else out.push({ l: "Two's complement", t: 'Out of range for ' + v.n + ' bits' });
        if (mag < half) {
          const oc = x < 0n ? (~mag) & mask : mag;
          out.push({ l: "One's complement", t: mono(binW(oc, v.n) + ' (' + hexW(oc, v.n) + ')') });
          const sm = x < 0n ? half | mag : mag;
          out.push({ l: 'Sign-magnitude', t: mono(binW(sm, v.n) + ' (' + hexW(sm, v.n) + ')') });
        } else {
          out.push({ l: "One's complement", t: 'Out of range for ' + v.n + ' bits' }, { l: 'Sign-magnitude', t: 'Out of range for ' + v.n + ' bits' });
        }
        if (x >= 0n && x <= mask) out.push({ l: 'Unsigned binary', t: mono(binW(x, v.n)) });
        return { out: out.concat(ranges) };
      }
      const p = bigParse(v.b, 2);
      if (p === null || p < 0n) return { warn: 'Enter the pattern in binary (for example 11010110) or in hex with a 0x prefix.' };
      if (p > mask) return { warn: 'The pattern does not fit in ' + v.n + ' bits.' };
      const sign = (p & half) !== 0n;
      return { out: [
        { l: 'Pattern', t: mono(binW(p, v.n) + ' (' + hexW(p, v.n) + ')') },
        { l: 'Unsigned value', t: String(p) },
        { l: "Two's complement value", t: String(sign ? p - full : p), hi: 1 },
        { l: "One's complement value", t: sign ? (p === mask ? '-0' : String(-((~p) & mask))) : String(p) },
        { l: 'Sign-magnitude value', t: sign ? ((p & (half - 1n)) === 0n ? '-0' : String(-(p & (half - 1n)))) : String(p) }
      ].concat(ranges) };
    },
    formula:
      "<div class=\"eq\">Two's complement of a negative number −x in n bits: 2ⁿ − x (invert every bit of x, then add 1)</div>" +
      "<div class=\"eq\">Value of a two's complement pattern: −b<sub>n−1</sub>·2<sup>n−1</sup> + Σ b<sub>k</sub>·2<sup>k</sup></div>" +
      "<p>One's complement inverts every bit of the magnitude. Sign-magnitude sets the top bit and keeps the magnitude. Both of those have two patterns for zero.</p>"
  });

  add({
    id: 'dg-arith', cat: DG,
    title: 'Binary arithmetic with flags',
    desc: 'Add, subtract, or multiply two fixed-width numbers and see the result with carry, overflow, zero, and negative flags.',
    keys: 'binary addition subtraction multiplication carry overflow flags ALU hex',
    inputs: [
      { k: 'base', label: 'Input base', options: [['2', 'Binary'], ['16', 'Hexadecimal'], ['10', 'Decimal (unsigned or negative)']] },
      { k: 'a', label: 'A', text: true, rows: 1, d: '10110101' },
      { k: 'b', label: 'B', text: true, rows: 1, d: '01101110' },
      { k: 'op', label: 'Operation', options: [['add', 'A + B'], ['sub', 'A − B'], ['mul', 'A × B']] },
      { k: 'n', label: 'Width', d: 8, unit: 'bits' }
    ],
    compute: function (v) {
      if (!widthOK(v.n)) return { warn: 'Width must be a whole number from 1 to 64 bits.' };
      const n = BigInt(v.n), full = 1n << n, half = full >> 1n, mask = full - 1n;
      let a = bigParse(v.a, Number(v.base)), b = bigParse(v.b, Number(v.base));
      if (a === null || b === null) return { warn: 'A and B must be valid numbers in the chosen base.' };
      const fit = function (x) { return x >= -half && x <= mask; };
      if (!fit(a) || !fit(b)) return { warn: 'A and B must fit in ' + v.n + ' bits.' };
      a = ((a % full) + full) % full; b = ((b % full) + full) % full;
      const sgn = function (x) { return (x & half) !== 0n; }, toS = function (x) { return sgn(x) ? x - full : x; };
      let res, carry, ovf, cl;
      const out = [{ l: 'A', t: mono(binW(a, v.n)) + ' = ' + a + ' unsigned, ' + toS(a) + ' signed' },
        { l: 'B', t: mono(binW(b, v.n)) + ' = ' + b + ' unsigned, ' + toS(b) + ' signed' }];
      if (v.op === 'add') {
        const s = a + b; res = s & mask; carry = s > mask; ovf = sgn(a) === sgn(b) && sgn(res) !== sgn(a);
        cl = carry ? '1 (carry out, the unsigned sum does not fit)' : '0 (no carry out)';
      } else if (v.op === 'sub') {
        const s = a + ((~b) & mask) + 1n; res = s & mask; carry = s > mask; ovf = sgn(a) !== sgn(b) && sgn(res) !== sgn(a);
        cl = carry ? '1 (no borrow, A ≥ B unsigned)' : '0 (borrow, A < B unsigned)';
      } else {
        const p = a * b, sp = toS(a) * toS(b); res = p & mask; carry = p > mask; ovf = sp < -half || sp >= half;
        cl = carry ? '1 (the unsigned product does not fit)' : '0 (the unsigned product fits)';
        out.push({ l: 'Full unsigned product (' + (2 * v.n) + ' bits)', t: mono(binW(p, 2 * v.n)) + ' = ' + p });
        out.push({ l: 'Full signed product', t: String(sp) });
      }
      out.push({ l: 'Result (binary)', t: mono(binW(res, v.n)), hi: 1 }, { l: 'Result (hex)', t: mono(hexW(res, v.n)) },
        { l: 'Result as unsigned decimal', t: String(res) }, { l: 'Result as signed decimal', t: String(toS(res)) },
        { l: 'Carry flag C', t: cl }, { l: 'Overflow flag V', t: ovf ? '1 (the signed result does not fit)' : '0 (the signed result fits)' },
        { l: 'Zero flag Z', t: res === 0n ? '1' : '0' }, { l: 'Negative flag N', t: sgn(res) ? '1' : '0' });
      return { out: out };
    },
    formula:
      "<p>Subtraction is done as A + (NOT B) + 1, the way an adder does it. The carry flag after a subtraction then means \"no borrow\" (the ARM convention). Some processors, such as x86, store the opposite sense.</p>" +
      '<div class="eq">Add: V = 1 when A and B have the same sign and the result has the other sign</div>' +
      '<div class="eq">Subtract: V = 1 when A and B have different signs and the result sign differs from A</div>' +
      '<p>For multiplication the result shown is the low n bits. C and V report whether the full unsigned or signed product fits in n bits.</p>'
  });

  add({
    id: 'dg-bitwise', cat: DG,
    title: 'Bitwise operations and shifts',
    desc: 'AND, OR, XOR, NOT, shifts, and rotates on two values of a chosen width, shown in binary, hex, and decimal.',
    keys: 'and or xor not shift rotate mask bit manipulation popcount',
    inputs: [
      { k: 'a', label: 'A (decimal, 0x hex, or 0b binary)', text: true, rows: 1, d: '0xB5' },
      { k: 'b', label: 'B (decimal, 0x hex, or 0b binary)', text: true, rows: 1, d: '0x6E' },
      { k: 'n', label: 'Width', d: 8, unit: 'bits' },
      { k: 's', label: 'Shift or rotate amount', d: 2, unit: 'bits' }
    ],
    compute: function (v) {
      if (!widthOK(v.n)) return { warn: 'Width must be a whole number from 1 to 64 bits.' };
      if (!Number.isInteger(v.s) || v.s < 0 || v.s > v.n) return { warn: 'The shift amount must be a whole number from 0 to the width.' };
      const n = BigInt(v.n), full = 1n << n, mask = full - 1n, half = full >> 1n;
      let a = bigParse(v.a, 10), b = bigParse(v.b, 10);
      if (a === null || b === null) return { warn: 'Enter A and B in decimal, hex with 0x, or binary with 0b.' };
      if (a > mask || b > mask || a < -half || b < -half) return { warn: 'A and B must fit in ' + v.n + ' bits.' };
      a = ((a % full) + full) % full; b = ((b % full) + full) % full;
      const s = BigInt(v.s), r = s % n;
      const show = function (x) { return mono(binW(x, v.n) + ' &nbsp;' + hexW(x, v.n)) + ' &nbsp;(' + x + ')'; };
      const asr = (a & half) ? ((a >> s) | (mask & ~(mask >> s))) : (a >> s);
      let pc = 0, t = a;
      while (t > 0n) { pc += Number(t & 1n); t >>= 1n; }
      return { out: [
        { l: 'A', t: show(a) }, { l: 'B', t: show(b) },
        { l: 'A AND B', t: show(a & b), hi: 1 }, { l: 'A OR B', t: show(a | b), hi: 1 }, { l: 'A XOR B', t: show(a ^ b), hi: 1 },
        { l: 'NOT A', t: show((~a) & mask) }, { l: 'A NAND B', t: show((~(a & b)) & mask) }, { l: 'A NOR B', t: show((~(a | b)) & mask) },
        { l: 'A shifted left', t: show((a << s) & mask) }, { l: 'A shifted right (logical)', t: show(a >> s) },
        { l: 'A shifted right (arithmetic)', t: show(asr) },
        { l: 'A rotated left', t: show(((a << r) | (a >> (n - r))) & mask) }, { l: 'A rotated right', t: show(((a >> r) | (a << (n - r))) & mask) },
        { l: 'Bits set in A (population count)', v: pc, unit: '' }
      ] };
    },
    formula:
      '<p>Each operation works on one bit position at a time, and the result is kept to the chosen width.</p>' +
      '<div class="eq">Set bit k: x OR (1 &lt;&lt; k). Clear bit k: x AND NOT (1 &lt;&lt; k). Toggle bit k: x XOR (1 &lt;&lt; k). Test bit k: (x &gt;&gt; k) AND 1</div>' +
      '<p>A logical right shift fills with zeros. An arithmetic right shift copies the sign bit, which divides a two\'s complement number by 2 and rounds toward minus infinity.</p>'
  });

  function ieeeFields(bits, prec) {
    const eb = prec === 32 ? 8 : 11, fb = prec === 32 ? 23 : 52, bias = prec === 32 ? 127 : 1023;
    const sign = Number(bits >> BigInt(prec - 1)), ex = Number((bits >> BigInt(fb)) & ((1n << BigInt(eb)) - 1n)), fr = bits & ((1n << BigInt(fb)) - 1n);
    const emax = (1 << eb) - 1;
    let cls, unb;
    if (ex === 0) { cls = fr === 0n ? 'Zero' : 'Subnormal'; unb = 1 - bias; }
    else if (ex === emax) { cls = fr === 0n ? 'Infinity' : 'NaN'; unb = null; }
    else { cls = 'Normal'; unb = ex - bias; }
    return [
      { l: 'Sign bit', t: sign + (sign ? ' (negative)' : ' (positive)') },
      { l: 'Exponent field', t: mono(ex.toString(2).padStart(eb, '0')) + ' = ' + ex + (unb === null ? '' : ', true exponent ' + unb) },
      { l: 'Fraction field', t: mono('0x' + fr.toString(16).toUpperCase().padStart(Math.ceil(fb / 4), '0')) },
      { l: 'Class', t: cls }
    ];
  }
  add({
    id: 'dg-ieee', cat: DG,
    title: 'IEEE 754 floating point',
    desc: 'Encode a decimal number as a 32-bit or 64-bit float, or decode a hex pattern, with sign, exponent, and fraction fields.',
    keys: 'float double single precision mantissa exponent floating point hex',
    inputs: [
      { k: 'mode', label: 'Direction', options: [['enc', 'Decimal to bits'], ['dec', 'Hex pattern to value']] },
      { k: 'prec', label: 'Format', options: [['32', 'Single precision (32 bits)'], ['64', 'Double precision (64 bits)']] },
      { k: 'x', label: 'Decimal number (also inf, -inf, nan)', text: true, rows: 1, d: '-6.75', show: function (v) { return v.mode === 'enc'; } },
      { k: 'h', label: 'Hex pattern', text: true, rows: 1, d: 'C0D80000', show: function (v) { return v.mode === 'dec'; } }
    ],
    compute: function (v) {
      const prec = Number(v.prec), dv = new DataView(new ArrayBuffer(8));
      const getBits = function () { return prec === 32 ? BigInt(dv.getUint32(0)) : dv.getBigUint64(0); };
      const getVal = function () { return prec === 32 ? dv.getFloat32(0) : dv.getFloat64(0); };
      const str = function (x) { return Number.isFinite(x) ? String(Number(x.toPrecision(17))) : String(x); };
      if (v.mode === 'enc') {
        const s = String(v.x).trim().toLowerCase();
        let x;
        if (/^[+-]?inf(inity)?$/.test(s)) x = s[0] === '-' ? -Infinity : Infinity;
        else if (s === 'nan') x = NaN;
        else { x = Number(s); if (s === '' || isNaN(x)) return { warn: 'Enter a decimal number such as -6.75 or 1.5e-3.' }; }
        if (prec === 32) dv.setFloat32(0, x); else dv.setFloat64(0, x);
        const bits = getBits(), stored = getVal();
        const out = [{ l: 'Hex pattern', t: mono(bits.toString(16).toUpperCase().padStart(prec / 4, '0')), hi: 1 },
          { l: 'Binary', t: mono(binW(bits, prec)) }].concat(ieeeFields(bits, prec));
        out.push({ l: 'Value actually stored', t: str(stored) });
        if (Number.isFinite(x)) out.push({ l: 'Rounding error (stored − entered)', t: Number.isFinite(stored) ? str(stored - x) : 'Overflow to infinity' });
        return { out: out };
      }
      const hs = String(v.h).replace(/[\s_]/g, '').replace(/^0x/i, '');
      if (!/^[0-9a-fA-F]+$/.test(hs) || hs.length > prec / 4) return { warn: 'Enter up to ' + (prec / 4) + ' hex digits.' };
      const bits = BigInt('0x' + hs);
      if (prec === 32) dv.setUint32(0, Number(bits)); else dv.setBigUint64(0, bits);
      return { out: [{ l: 'Decoded value', t: str(getVal()), hi: 1 }, { l: 'Binary', t: mono(binW(bits, prec)) }].concat(ieeeFields(bits, prec)),
        note: hs.length < prec / 4 ? 'The pattern was padded with leading zeros to ' + (prec / 4) + ' hex digits.' : undefined };
    },
    formula:
      '<div class="eq">Normal numbers: value = (−1)<sup>s</sup> × 1.f × 2<sup>(e − bias)</sup></div>' +
      '<div class="eq">Subnormal numbers (e = 0): value = (−1)<sup>s</sup> × 0.f × 2<sup>(1 − bias)</sup></div>' +
      '<p>Single precision: 1 sign bit, 8 exponent bits, 23 fraction bits, bias 127. Double precision: 1, 11, 52, bias 1023. An exponent field of all ones means infinity (fraction zero) or NaN. Encoding rounds to nearest, ties to even.</p>'
  });

  add({
    id: 'dg-gray', cat: DG,
    title: 'Gray code converter',
    desc: 'Convert between binary and reflected Gray code, with the full code sequence for short words.',
    keys: 'gray code reflected binary encoder karnaugh',
    inputs: [
      { k: 'mode', label: 'Direction', options: [['b2g', 'Binary to Gray'], ['g2b', 'Gray to binary']] },
      { k: 'x', label: 'Bits', text: true, rows: 1, d: '1011' }
    ],
    compute: function (v) {
      const s = String(v.x).replace(/[\s_]/g, '');
      if (!/^[01]+$/.test(s) || s.length > 64) return { warn: 'Enter 1 to 64 binary digits.' };
      const w = s.length, x = BigInt('0b' + s);
      let y;
      if (v.mode === 'b2g') y = x ^ (x >> 1n);
      else { y = x; let t = x >> 1n; while (t > 0n) { y ^= t; t >>= 1n; } }
      const out = v.mode === 'b2g'
        ? [{ l: 'Gray code', t: mono(binW(y, w)), hi: 1 }, { l: 'Decimal value of the binary input', t: String(x) }]
        : [{ l: 'Binary', t: mono(binW(y, w)), hi: 1 }, { l: 'Decimal value', t: String(y) }];
      const res = { out: out };
      if (w <= 5) {
        const rows = [];
        for (let i = 0; i < (1 << w); i++) rows.push([i, mono(i.toString(2).padStart(w, '0')), mono((i ^ (i >> 1)).toString(2).padStart(w, '0'))]);
        res.html = tbl(['Decimal', 'Binary', 'Gray'], rows, 3);
      }
      return res;
    },
    formula:
      '<div class="eq">Binary to Gray: g = b XOR (b &gt;&gt; 1)</div>' +
      '<div class="eq">Gray to binary: b<sub>n−1</sub> = g<sub>n−1</sub>, then b<sub>k</sub> = b<sub>k+1</sub> XOR g<sub>k</sub></div>' +
      '<p>Neighboring Gray code words differ in exactly one bit, which is why the code is used on rotary encoders and Karnaugh map axes.</p>'
  });

  add({
    id: 'dg-bcd', cat: DG,
    title: 'BCD converter',
    desc: 'Convert a decimal number to 8421 BCD and excess-3, or decode BCD back to decimal.',
    keys: 'binary coded decimal 8421 excess-3 seven segment',
    inputs: [
      { k: 'mode', label: 'Direction', options: [['enc', 'Decimal to BCD'], ['dec', 'BCD to decimal']] },
      { k: 'x', label: 'Decimal digits', text: true, rows: 1, d: '1987', show: function (v) { return v.mode === 'enc'; } },
      { k: 'b', label: 'BCD bits (groups of four)', text: true, rows: 1, d: '0001 1001 1000 0111', show: function (v) { return v.mode === 'dec'; } }
    ],
    compute: function (v) {
      if (v.mode === 'enc') {
        const s = String(v.x).replace(/[\s_,]/g, '');
        if (!/^[0-9]+$/.test(s) || s.length > 40) return { warn: 'Enter up to 40 decimal digits.' };
        const nib = function (off) { return s.split('').map(function (c) { return (Number(c) + off).toString(2).padStart(4, '0'); }).join(' '); };
        const pure = BigInt(s).toString(2);
        return { out: [{ l: 'BCD (8421)', t: mono(nib(0)), hi: 1 }, { l: 'Excess-3', t: mono(nib(3)) }, { l: 'Plain binary', t: mono(group4(pure)) },
          { l: 'Bits used by BCD', v: 4 * s.length, unit: 'bits' }, { l: 'Bits used by plain binary', v: pure.length, unit: 'bits' }] };
      }
      const s = String(v.b).replace(/[\s_]/g, '');
      if (!/^[01]+$/.test(s) || s.length % 4 !== 0) return { warn: 'Enter binary digits in groups of four.' };
      let dec = '';
      for (let i = 0; i < s.length; i += 4) {
        const d = parseInt(s.substr(i, 4), 2);
        if (d > 9) return { warn: 'The group ' + s.substr(i, 4) + ' is not a valid BCD digit (it is above 1001).' };
        dec += d;
      }
      return { out: [{ l: 'Decimal', t: mono(dec), hi: 1 }, { l: 'Digits', v: dec.length, unit: '' }] };
    },
    formula: '<p>BCD stores each decimal digit in its own 4-bit group: 0000 for 0 up to 1001 for 9. The groups 1010 to 1111 are not used. Excess-3 adds 3 to each digit before encoding, which makes the nines complement a simple bit inversion.</p>'
  });

  add({
    id: 'dg-ascii', cat: DG,
    title: 'Text, ASCII, hex, and binary',
    desc: 'Turn text into its byte codes in hex, decimal, and binary, or turn hex or binary bytes back into text.',
    keys: 'ascii utf-8 character code hex dump string bytes',
    inputs: [
      { k: 'mode', label: 'Direction', options: [['t', 'Text to codes'], ['h', 'Hex bytes to text'], ['b', 'Binary bytes to text']] },
      { k: 't', label: 'Text', text: true, rows: 2, d: 'Hello', show: function (v) { return v.mode === 't'; } },
      { k: 'h', label: 'Hex bytes', text: true, rows: 2, d: '48 65 6C 6C 6F', show: function (v) { return v.mode === 'h'; } },
      { k: 'b', label: 'Binary bytes (8 bits each)', text: true, rows: 2, d: '01001000 01101001', show: function (v) { return v.mode === 'b'; } }
    ],
    compute: function (v) {
      let bytes;
      if (v.mode === 't') {
        if (!String(v.t).length) return { warn: 'Enter some text.' };
        bytes = Array.from(new TextEncoder().encode(String(v.t)));
      } else if (v.mode === 'h') {
        const s = String(v.h).replace(/0x/gi, '').replace(/[\s,_:]/g, '');
        if (!/^[0-9a-fA-F]+$/.test(s) || s.length % 2) return { warn: 'Enter hex bytes as pairs of digits, for example 48 65 6C.' };
        bytes = s.match(/../g).map(function (p) { return parseInt(p, 16); });
      } else {
        const s = String(v.b).replace(/[\s,_]/g, '');
        if (!/^[01]+$/.test(s) || s.length % 8) return { warn: 'Enter binary digits in groups of eight.' };
        bytes = s.match(/.{8}/g).map(function (p) { return parseInt(p, 2); });
      }
      const text = new TextDecoder('utf-8').decode(new Uint8Array(bytes)).replace(/[\x00-\x1f\x7f]/g, '.');
      const hex = bytes.map(function (x) { return x.toString(16).toUpperCase().padStart(2, '0'); }).join(' ');
      return { out: [
        { l: 'Text', t: mono(esc(text)), hi: v.mode !== 't' },
        { l: 'Hex', t: mono(hex), hi: v.mode === 't' },
        { l: 'Decimal', t: mono(bytes.join(' ')) },
        { l: 'Binary', t: mono(bytes.map(function (x) { return x.toString(2).padStart(8, '0'); }).join(' ')) },
        { l: 'Byte count', v: bytes.length, unit: 'bytes' }
      ], note: 'Text is encoded as UTF-8, which matches ASCII for codes 0 to 127. Control characters are shown as dots.' };
    },
    formula: '<p>ASCII landmarks: 0x30 to 0x39 are the digits 0 to 9, 0x41 to 0x5A are A to Z, 0x61 to 0x7A are a to z, 0x20 is a space, 0x0A is line feed, and 0x0D is carriage return. Upper and lower case letters differ only in bit 5 (0x20).</p>'
  });

  // ------------------------------------------------------------------ Boolean minimization
  function popc(x) { let c = 0; while (x) { c += x & 1; x >>>= 1; } return c; }
  function covers(p, m) { return (m & ~p.m) === p.v; }
  function primeImplicants(terms) {
    let cur = new Map();
    terms.forEach(function (t) { cur.set(t + '|0', { v: t, m: 0 }); });
    const primes = [];
    while (cur.size) {
      const arr = Array.from(cur.values()), used = new Set(), next = new Map();
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          if (arr[i].m !== arr[j].m) continue;
          const d = arr[i].v ^ arr[j].v;
          if (d && !(d & (d - 1))) {
            const nv = arr[i].v & ~d, nm = arr[i].m | d;
            next.set(nv + '|' + nm, { v: nv, m: nm });
            used.add(i); used.add(j);
          }
        }
      }
      arr.forEach(function (p, i) { if (!used.has(i)) primes.push(p); });
      cur = next;
    }
    return primes;
  }
  // Minimum cover of `ones` by prime implicants: essentials first, then a bounded exact search.
  function minCover(primes, ones, n) {
    let rem = ones.slice();
    const chosen = [];
    let changed = true;
    while (changed && rem.length) {
      changed = false;
      for (let i = 0; i < rem.length; i++) {
        const c = primes.filter(function (p) { return covers(p, rem[i]); });
        if (c.length === 1) {
          if (chosen.indexOf(c[0]) < 0) chosen.push(c[0]);
          rem = rem.filter(function (m) { return !covers(c[0], m); });
          changed = true;
          break;
        }
      }
    }
    const essentials = chosen.slice();
    if (rem.length) {
      const cand = primes.filter(function (p) { return chosen.indexOf(p) < 0 && rem.some(function (m) { return covers(p, m); }); });
      const lits = function (p) { return n - popc(p.m); };
      let best = null, nodes = 0;
      (function rec(r, sel, cost) {
        if (nodes++ > 200000) return;
        if (best && (sel.length > best.sel.length || (sel.length === best.sel.length && cost >= best.cost))) return;
        if (!r.length) { best = { sel: sel.slice(), cost: cost }; return; }
        if (best && sel.length + 1 > best.sel.length) return;
        let pc = null;
        r.forEach(function (m) { const c = cand.filter(function (p) { return covers(p, m); }); if (!pc || c.length < pc.length) pc = c; });
        pc.slice().sort(function (a, b) { return lits(a) - lits(b); }).forEach(function (p) {
          rec(r.filter(function (m) { return !covers(p, m); }), sel.concat([p]), cost + lits(p));
        });
      })(rem, [], 0);
      best.sel.forEach(function (p) { chosen.push(p); });
    }
    return { chosen: chosen, essentials: essentials };
  }
  function prodStr(p, vars) {
    const n = vars.length;
    let s = '';
    for (let i = 0; i < n; i++) {
      const bit = n - 1 - i;
      if ((p.m >> bit) & 1) continue;
      s += vars[i] + (((p.v >> bit) & 1) ? '' : "'");
    }
    return s || '1';
  }
  function sumStr(p, vars) {
    const n = vars.length, parts = [];
    for (let i = 0; i < n; i++) {
      const bit = n - 1 - i;
      if ((p.m >> bit) & 1) continue;
      parts.push(vars[i] + (((p.v >> bit) & 1) ? "'" : ''));
    }
    return parts.length > 1 ? '(' + parts.join(' + ') + ')' : (parts[0] || '0');
  }
  function sortImp(list) { return list.slice().sort(function (a, b) { return a.m - b.m || a.v - b.v; }); }
  // Minimize a function given by minterm and don't-care lists.
  function minimize(vars, ones, dcs) {
    const n = vars.length, N = 1 << n, zeros = [];
    for (let i = 0; i < N; i++) if (ones.indexOf(i) < 0 && dcs.indexOf(i) < 0) zeros.push(i);
    let sop, pos, primes = [], ess = [];
    if (!ones.length) sop = '0';
    else if (!zeros.length) sop = '1';
    else {
      primes = primeImplicants(ones.concat(dcs)).filter(function (p) { return ones.some(function (m) { return covers(p, m); }); });
      const c = minCover(primes, ones, n);
      ess = c.essentials;
      sop = sortImp(c.chosen).map(function (p) { return prodStr(p, vars); }).join(' + ');
    }
    if (!zeros.length) pos = '1';
    else if (!ones.length) pos = '0';
    else {
      const pz = primeImplicants(zeros.concat(dcs)).filter(function (p) { return zeros.some(function (m) { return covers(p, m); }); });
      pos = sortImp(minCover(pz, zeros, n).chosen).map(function (p) { return sumStr(p, vars); }).join('');
    }
    return { sop: sop, pos: pos, zeros: zeros,
      primes: sortImp(primes).map(function (p) { return prodStr(p, vars); }), essentials: sortImp(ess).map(function (p) { return prodStr(p, vars); }) };
  }
  function kmapHtml(vars, ones, dcs) {
    const n = vars.length;
    if (n < 2 || n > 4) return '';
    const gray = [0, 1, 3, 2];
    const rv = n === 4 ? 2 : 1, cv = n - rv;
    const rows = rv === 2 ? gray : [0, 1], cols = cv === 2 ? gray : [0, 1];
    const lab = function (x, w) { return x.toString(2).padStart(w, '0'); };
    const head = [vars.slice(0, rv).join('') + ' \\ ' + vars.slice(rv).join('')].concat(cols.map(function (c) { return lab(c, cv); }));
    const body = rows.map(function (r) {
      return [lab(r, rv)].concat(cols.map(function (c) {
        const m = (r << cv) | c;
        const val = ones.indexOf(m) >= 0 ? '<strong>1</strong>' : (dcs.indexOf(m) >= 0 ? 'X' : '0');
        return val + ' <span class="muted"><sub>' + m + '</sub></span>';
      }));
    });
    return '<h2>Karnaugh map</h2>' + tbl(head, body, 1);
  }
  // Parse a Boolean expression into { vars, fn(env) }. Throws Error with a readable message.
  function parseBool(src) {
    const s = String(src).replace(/\s+/g, '').replace(/[’`]/g, "'").toUpperCase();
    if (!s.length) throw new Error('Enter an expression.');
    let i = 0;
    const vars = [];
    const peek = function () { return s[i]; };
    const startsFactor = function (c) { return c !== undefined && (/[A-Z01(!~¬]/.test(c)); };
    function parseOr() {
      let l = parseXor();
      while (peek() === '+' || peek() === '|') { i++; const a = l, b = parseXor(); l = function (e) { return a(e) | b(e); }; }
      return l;
    }
    function parseXor() {
      let l = parseAnd();
      while (peek() === '^' || peek() === '⊕') { i++; const a = l, b = parseAnd(); l = function (e) { return a(e) ^ b(e); }; }
      return l;
    }
    function parseAnd() {
      let l = parseNot();
      for (;;) {
        const c = peek();
        if (c === '*' || c === '&' || c === '·' || c === '.') i++;
        else if (!startsFactor(c)) break;
        const a = l, b = parseNot();
        l = function (e) { return a(e) & b(e); };
      }
      return l;
    }
    function parseNot() {
      const c = peek();
      if (c === '!' || c === '~' || c === '¬') { i++; const a = parseNot(); return function (e) { return a(e) ^ 1; }; }
      let p = parsePrimary();
      while (peek() === "'") { i++; const a = p; p = function (e) { return a(e) ^ 1; }; }
      return p;
    }
    function parsePrimary() {
      const c = peek();
      if (c === '(') {
        i++;
        const a = parseOr();
        if (peek() !== ')') throw new Error('Missing a closing parenthesis.');
        i++;
        return a;
      }
      if (c === '0' || c === '1') { i++; const k = Number(c); return function () { return k; }; }
      if (c !== undefined && /[A-Z]/.test(c)) { i++; if (vars.indexOf(c) < 0) vars.push(c); return function (e) { return e[c]; }; }
      throw new Error(c === undefined ? 'The expression ends too soon.' : 'Unexpected character "' + c + '".');
    }
    const fn = parseOr();
    if (i < s.length) throw new Error('Unexpected character "' + s[i] + '".');
    vars.sort();
    return { vars: vars, fn: fn };
  }
  function listStr(a) { return a.length ? a.join(', ') : 'none'; }

  add({
    id: 'dg-bool', cat: DG,
    title: 'Boolean expression: truth table, simplifier, and K-map',
    desc: 'Type a Boolean expression to get its truth table, minterms, minimized sum of products and product of sums, and Karnaugh map.',
    keys: 'boolean algebra simplify karnaugh map kmap truth table quine mccluskey SOP POS minterm logic minimization',
    inputs: [
      { k: 'e', label: "Expression. Variables are single letters. AND: AB or A*B. OR: A+B. NOT: A' or !A. XOR: A^B. Parentheses allowed.", text: true, rows: 2, d: "A'B + AC + BC" }
    ],
    compute: function (v) {
      let p;
      try { p = parseBool(v.e); } catch (e) { return { warn: esc(e.message) }; }
      const vars = p.vars, n = vars.length;
      if (n > 6) return { warn: 'This tool handles up to 6 variables. The expression has ' + n + '.' };
      const N = 1 << n, ones = [], rows = [];
      for (let m = 0; m < N; m++) {
        const env = {};
        vars.forEach(function (name, i) { env[name] = (m >> (n - 1 - i)) & 1; });
        const y = p.fn(env) & 1;
        if (y) ones.push(m);
        rows.push([m].concat(vars.map(function (name) { return env[name]; })).concat([y ? '<strong>1</strong>' : '0']));
      }
      if (n === 0) return { out: [{ l: 'Value', t: ones.length ? '1 (constant)' : '0 (constant)', hi: 1 }] };
      const r = minimize(vars, ones, []);
      return { out: [
        { l: 'Variables (most significant first)', t: vars.join(', ') },
        { l: 'Minterms', t: 'Σm(' + listStr(ones) + ')' },
        { l: 'Maxterms', t: 'ΠM(' + listStr(r.zeros) + ')' },
        { l: 'Minimized sum of products', t: mono(esc(r.sop)), hi: 1 },
        { l: 'Minimized product of sums', t: mono(esc(r.pos)), hi: 1 },
        { l: 'Prime implicants', t: mono(esc(listStr(r.primes))) },
        { l: 'Essential prime implicants', t: mono(esc(listStr(r.essentials))) }
      ], html: kmapHtml(vars, ones, []) + '<h2>Truth table</h2>' + tbl(['Row'].concat(vars).concat(['F']), rows, 0),
        note: 'More than one minimum form can exist. The tool shows one of them.' };
    },
    formula:
      '<p>The expression is evaluated for every input combination to build the truth table. The minimum forms come from the Quine-McCluskey method: combine minterms that differ in one bit until only prime implicants are left, take the essential ones, then search for the smallest set that covers the rest.</p>' +
      '<p>The product of sums is found by minimizing the zeros of the function and applying De Morgan\'s theorem. Precedence from highest to lowest: NOT, AND, XOR, OR. Letters are not case sensitive.</p>'
  });

  add({
    id: 'dg-minterms', cat: DG,
    title: 'Minimize from minterms and don\'t-cares',
    desc: "Give the minterm numbers and optional don't-care terms to get the minimized logic expression and Karnaugh map.",
    keys: "karnaugh map kmap quine mccluskey minterm dont care simplify SOP POS logic minimization",
    inputs: [
      { k: 'n', label: 'Number of variables (A is the most significant)', d: 4, unit: '' },
      { k: 'm', label: 'Minterms', text: true, rows: 2, d: '0 2 5 7 8 10 13 15' },
      { k: 'd', label: "Don't-care terms (optional)", text: true, rows: 1, d: '' }
    ],
    compute: function (v) {
      if (!Number.isInteger(v.n) || v.n < 1 || v.n > 6) return { warn: 'The number of variables must be from 1 to 6.' };
      const N = 1 << v.n, uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }).sort(function (p, q) { return p - q; }); };
      const ones = uniq(EE.parseNums(v.m)), dcs = uniq(EE.parseNums(v.d));
      const bad = ones.concat(dcs).filter(function (x) { return !Number.isInteger(x) || x < 0 || x >= N; });
      if (bad.length) return { warn: 'Terms must be whole numbers from 0 to ' + (N - 1) + '.' };
      if (ones.some(function (x) { return dcs.indexOf(x) >= 0; })) return { warn: "A term cannot be both a minterm and a don't-care." };
      const vars = 'ABCDEF'.slice(0, v.n).split('');
      const r = minimize(vars, ones, dcs);
      return { out: [
        { l: 'Function', t: 'F(' + vars.join(', ') + ') = Σm(' + listStr(ones) + ')' + (dcs.length ? ' + d(' + dcs.join(', ') + ')' : '') },
        { l: 'Minimized sum of products', t: mono(esc(r.sop)), hi: 1 },
        { l: 'Minimized product of sums', t: mono(esc(r.pos)), hi: 1 },
        { l: 'Prime implicants', t: mono(esc(listStr(r.primes))) },
        { l: 'Essential prime implicants', t: mono(esc(listStr(r.essentials))) }
      ], html: kmapHtml(vars, ones, dcs), note: 'More than one minimum form can exist. The tool shows one of them. The map is drawn for 2 to 4 variables.' };
    },
    formula:
      "<p>Quine-McCluskey minimization. Don't-care terms may be used to make groups larger but do not have to be covered. Minterm m has the binary value of the input combination with A as the most significant bit, so for four variables minterm 5 is A'BC'D.</p>"
  });

  add({
    id: 'dg-gates', cat: DG,
    title: 'Logic gates and truth tables',
    desc: 'Truth tables and Boolean expressions for AND, OR, NOT, NAND, NOR, XOR, and XNOR.',
    keys: 'and or not nand nor xor xnor gate truth table universal',
    html: function () {
      const r = function (a, b) { return [a, b, a & b, a | b, (a & b) ^ 1, (a | b) ^ 1, a ^ b, (a ^ b) ^ 1]; };
      return '<h2>Two-input gates</h2>' + tbl(['A', 'B', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'], [r(0, 0), r(0, 1), r(1, 0), r(1, 1)], 0) +
        '<h2>Expressions</h2>' + tbl(['Gate', 'Expression', 'Output is 1 when'], [
          ['NOT (inverter)', "A'", 'the input is 0'], ['AND', 'AB', 'all inputs are 1'], ['OR', 'A + B', 'any input is 1'],
          ['NAND', "(AB)'", 'any input is 0'], ['NOR', "(A + B)'", 'all inputs are 0'],
          ['XOR', "A ⊕ B = A'B + AB'", 'the inputs differ (odd number of 1s)'], ['XNOR', "(A ⊕ B)' = AB + A'B'", 'the inputs match']], 3) +
        '<h2>Building everything from NAND or NOR</h2>' + tbl(['Function', 'NAND only', 'NOR only'], [
          ['NOT A', 'A NAND A', 'A NOR A'], ['A AND B', '(A NAND B) NAND (A NAND B)', '(A NOR A) NOR (B NOR B)'],
          ['A OR B', '(A NAND A) NAND (B NAND B)', '(A NOR B) NOR (A NOR B)']], 3) +
        '<p class="note">NAND and NOR are each functionally complete: any logic function can be built from either one alone.</p>';
    }
  });

  add({
    id: 'dg-flipflops', cat: DG,
    title: 'Flip-flop characteristic and excitation tables',
    desc: 'Characteristic equations, characteristic tables, and excitation tables for SR, JK, D, and T flip-flops.',
    keys: 'flip-flop latch SR JK D T excitation table characteristic equation sequential',
    html: function () {
      return '<h2>Characteristic equations</h2>' + tbl(['Flip-flop', 'Next state Q⁺'], [
        ['D', 'Q⁺ = D'], ['T', "Q⁺ = T ⊕ Q = TQ' + T'Q"], ['JK', "Q⁺ = JQ' + K'Q"], ['SR', "Q⁺ = S + R'Q, with SR = 0"]], 2) +
        '<h2>Characteristic tables</h2>' + tbl(['S', 'R', 'Q⁺ (SR)', '', 'J', 'K', 'Q⁺ (JK)'], [
          [0, 0, 'Q (hold)', '', 0, 0, 'Q (hold)'], [0, 1, '0 (reset)', '', 0, 1, '0 (reset)'],
          [1, 0, '1 (set)', '', 1, 0, '1 (set)'], [1, 1, 'not allowed', '', 1, 1, "Q' (toggle)"]], 7) +
        tbl(['D', 'Q⁺ (D)', '', 'T', 'Q⁺ (T)'], [[0, 0, '', 0, 'Q (hold)'], [1, 1, '', 1, "Q' (toggle)"]], 5) +
        '<h2>Excitation tables</h2><p>Inputs needed to move from present state Q to next state Q⁺. X is a don\'t-care.</p>' +
        tbl(['Q', 'Q⁺', 'S', 'R', 'J', 'K', 'D', 'T'], [
          [0, 0, 0, 'X', 0, 'X', 0, 0], [0, 1, 1, 0, 1, 'X', 1, 1], [1, 0, 0, 1, 'X', 1, 0, 1], [1, 1, 'X', 0, 'X', 0, 1, 0]], 0);
    }
  });

  // ------------------------------------------------------------------ timing and interfaces
  add({
    id: 'dg-timing', cat: DG,
    title: 'Clock frequency and setup and hold slack',
    desc: 'Maximum clock frequency of a register-to-register path, and setup and hold slack at a given clock period.',
    keys: 'setup time hold time propagation delay clock skew fmax static timing slack flip-flop',
    inputs: [
      { k: 'tcq', label: 'Clock-to-Q delay, maximum', q: 't', d: 0.5e-9 },
      { k: 'tpd', label: 'Logic delay, maximum', q: 't', d: 4e-9 },
      { k: 'tsu', label: 'Setup time', q: 't', d: 0.3e-9 },
      { k: 'th', label: 'Hold time', q: 't', d: 0.1e-9 },
      { k: 'tcqm', label: 'Clock-to-Q delay, minimum', q: 't', d: 0.2e-9 },
      { k: 'tcd', label: 'Logic delay, minimum', q: 't', d: 0.5e-9 },
      { k: 'sk', label: 'Clock skew (positive when the capturing clock arrives later)', q: 't', d: 0.1e-9 },
      { k: 'T', label: 'Clock period to check', q: 't', d: 10e-9 }
    ],
    compute: function (v) {
      if ([v.tcq, v.tpd, v.tsu, v.th, v.tcqm, v.tcd].some(function (x) { return x < 0; }) || !(v.T > 0)) return { warn: 'Delays cannot be negative and the clock period must be positive.' };
      const Tmin = v.tcq + v.tpd + v.tsu - v.sk, hs = v.tcqm + v.tcd - v.th - v.sk;
      if (!(Tmin > 0)) return { warn: 'The skew is larger than the whole path delay. Check the inputs.' };
      const res = { out: [
        { l: 'Minimum clock period', v: Tmin, q: 't', hi: 1 },
        { l: 'Maximum clock frequency', v: 1 / Tmin, q: 'f', hi: 1 },
        { l: 'Setup slack at the given period', v: v.T - Tmin, q: 't' },
        { l: 'Hold slack', v: hs, q: 't' },
        { l: 'Timing', t: (v.T - Tmin >= 0 && hs >= 0) ? 'Met' : (hs < 0 ? 'Hold violation' : 'Setup violation') }
      ] };
      if (hs < 0) res.warn = 'Hold slack is negative. A slower clock does not fix a hold violation. Add delay to the short path or reduce the skew.';
      else if (v.T - Tmin < 0) res.warn = 'Setup slack is negative at this clock period. Lengthen the period or shorten the logic path.';
      return res;
    },
    formula:
      '<div class="eq">T<sub>min</sub> = t<sub>cq,max</sub> + t<sub>logic,max</sub> + t<sub>setup</sub> − t<sub>skew</sub>, f<sub>max</sub> = 1 / T<sub>min</sub></div>' +
      '<div class="eq">Setup slack = T − T<sub>min</sub></div>' +
      '<div class="eq">Hold slack = t<sub>cq,min</sub> + t<sub>logic,min</sub> − t<sub>hold</sub> − t<sub>skew</sub></div>' +
      '<p>Skew is the capturing clock arrival time minus the launching clock arrival time. Positive skew helps setup and hurts hold. Clock jitter is not included; subtract it from the period if you have a figure for it.</p>'
  });

  add({
    id: 'dg-noise', cat: DG,
    title: 'Noise margins and fan-out',
    desc: 'High and low noise margins and DC fan-out from the logic levels and currents on a datasheet.',
    keys: 'VOH VOL VIH VIL noise margin fanout logic levels TTL CMOS interface',
    inputs: [
      { k: 'voh', label: 'V<sub>OH</sub> minimum (driver)', q: 'V', d: 2.4 },
      { k: 'vol', label: 'V<sub>OL</sub> maximum (driver)', q: 'V', d: 0.4 },
      { k: 'vih', label: 'V<sub>IH</sub> minimum (receiver)', q: 'V', d: 2.0 },
      { k: 'vil', label: 'V<sub>IL</sub> maximum (receiver)', q: 'V', d: 0.8 },
      { k: 'ioh', label: 'I<sub>OH</sub> maximum (driver, magnitude)', q: 'I', d: 400e-6 },
      { k: 'iol', label: 'I<sub>OL</sub> maximum (driver)', q: 'I', d: 16e-3 },
      { k: 'iih', label: 'I<sub>IH</sub> maximum (per input)', q: 'I', d: 40e-6 },
      { k: 'iil', label: 'I<sub>IL</sub> maximum (per input, magnitude)', q: 'I', d: 1.6e-3 }
    ],
    compute: function (v) {
      if (!(v.iih > 0 && v.iil > 0)) return { warn: 'Input currents must be greater than zero.' };
      const nmh = v.voh - v.vih, nml = v.vil - v.vol;
      const fh = Math.floor(Math.abs(v.ioh) / Math.abs(v.iih) + 1e-9), fl = Math.floor(Math.abs(v.iol) / Math.abs(v.iil) + 1e-9);
      const res = { out: [
        { l: 'High noise margin NM<sub>H</sub>', v: nmh, q: 'V', hi: 1 }, { l: 'Low noise margin NM<sub>L</sub>', v: nml, q: 'V', hi: 1 },
        { l: 'Fan-out in the high state', v: fh, unit: 'inputs' }, { l: 'Fan-out in the low state', v: fl, unit: 'inputs' },
        { l: 'DC fan-out (the smaller of the two)', v: Math.min(fh, fl), unit: 'inputs', hi: 1 }
      ] };
      if (nmh < 0 || nml < 0) res.warn = 'A noise margin is negative, so this driver cannot reliably drive this input without level shifting.';
      return res;
    },
    formula:
      '<div class="eq">NM<sub>H</sub> = V<sub>OH,min</sub> − V<sub>IH,min</sub>, NM<sub>L</sub> = V<sub>IL,max</sub> − V<sub>OL,max</sub></div>' +
      '<div class="eq">Fan-out = min( ⌊I<sub>OH</sub> / I<sub>IH</sub>⌋, ⌊I<sub>OL</sub> / I<sub>IL</sub>⌋ )</div>' +
      '<p>The example values are those of standard 5 V TTL, which gives the familiar fan-out of 10. For CMOS inputs the DC fan-out is very large, and the real limit is the capacitive load and the edge rate you need.</p>'
  });

  add({
    id: 'dg-uart', cat: DG,
    title: 'UART baud rate divisor and error',
    desc: 'Divisor for a target baud rate from the clock frequency, with the actual baud rate, error, and frame timing.',
    keys: 'serial baud rate UBRR divisor error RS-232 bit time 8N1 microcontroller',
    inputs: [
      { k: 'f', label: 'UART clock frequency', q: 'f', d: 16e6 },
      { k: 'baud', label: 'Target baud rate', d: 9600, unit: 'baud' },
      { k: 'os', label: 'Oversampling', options: [['16', '16 samples per bit'], ['8', '8 samples per bit'], ['1', 'None (divisor = clock / baud)']] },
      { k: 'bits', label: 'Bits per frame (start + data + parity + stop)', d: 10, unit: 'bits' }
    ],
    compute: function (v) {
      const os = Number(v.os);
      if (!(v.f > 0 && v.baud > 0 && v.bits > 0)) return { warn: 'Clock, baud rate, and frame length must be greater than zero.' };
      const exact = v.f / (os * v.baud), div = Math.max(1, Math.round(exact)), act = v.f / (os * div), err = 100 * (act - v.baud) / v.baud;
      const res = { out: [
        { l: 'Exact divisor', v: exact, unit: '' },
        { l: 'Integer divisor', v: div, unit: '', hi: 1 },
        { l: 'Register value when the register holds divisor − 1', v: div - 1, unit: '' },
        { l: 'Actual baud rate', v: act, unit: 'baud', hi: 1 },
        { l: 'Baud rate error', v: err, unit: '%', hi: 1 },
        { l: 'Bit time', v: 1 / act, q: 't' },
        { l: 'Frame time', v: v.bits / act, q: 't' },
        { l: 'Throughput', v: act / v.bits, unit: 'frames/s' }
      ] };
      if (Math.abs(err) > 2) res.warn = 'The error is above 2%. With a similar error at the other end the link may fail. Try a different clock, oversampling setting, or baud rate.';
      return res;
    },
    formula:
      '<div class="eq">divisor = f<sub>clk</sub> / (oversampling × baud), rounded to a whole number</div>' +
      '<div class="eq">actual baud = f<sub>clk</sub> / (oversampling × divisor), error = (actual − target) / target</div>' +
      '<p>Many microcontrollers store divisor − 1 in the baud rate register (for example the AVR UBRR). A common rule of thumb keeps the combined error of both ends under about 2% to 3% for a 10-bit frame. Fractional baud rate generators are not modeled.</p>'
  });

  add({
    id: 'dg-timer', cat: DG,
    title: 'Timer prescaler and PWM resolution',
    desc: 'Prescaler and period count for a target timer or PWM frequency, with the actual frequency and duty-cycle resolution.',
    keys: 'timer counter prescaler period reload PWM frequency resolution microcontroller compare',
    inputs: [
      { k: 'f', label: 'Timer clock frequency', q: 'f', d: 16e6 },
      { k: 'ft', label: 'Target frequency', q: 'f', d: 1000 },
      { k: 'bits', label: 'Counter width', options: [['16', '16 bits'], ['8', '8 bits'], ['32', '32 bits']] },
      { k: 'ps', label: 'Available prescalers', text: true, rows: 1, d: '1 8 64 256 1024' }
    ],
    compute: function (v) {
      const ps = EE.parseNums(v.ps).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; });
      if (!ps.length) return { warn: 'List at least one prescaler value.' };
      if (!(v.f > 0 && v.ft > 0)) return { warn: 'Frequencies must be greater than zero.' };
      const max = Math.pow(2, Number(v.bits));
      const rows = ps.map(function (p) {
        const cnt = Math.round(v.f / (p * v.ft)), ok = cnt >= 1 && cnt <= max;
        const act = cnt >= 1 ? v.f / (p * cnt) : NaN;
        return { p: p, cnt: cnt, ok: ok, act: act, err: 100 * (act - v.ft) / v.ft };
      });
      const best = rows.filter(function (r) { return r.ok; })[0];
      const html = tbl(['Prescaler', 'Counts per period', 'Fits', 'Actual frequency', 'Error'], rows.map(function (r) {
        return [r.p, r.cnt, r.ok ? 'yes' : 'no', r.cnt >= 1 ? EE.q(r.act, 'f') : '—', r.cnt >= 1 ? fmt(r.err) + ' %' : '—'];
      }), 1);
      if (!best) return { warn: 'No listed prescaler gives a period count that fits in the counter.', html: html };
      return { out: [
        { l: 'Smallest prescaler that fits', v: best.p, unit: '', hi: 1 },
        { l: 'Counts per period', v: best.cnt, unit: 'counts', hi: 1 },
        { l: 'Top or reload value (counts − 1)', v: best.cnt - 1, unit: '' },
        { l: 'Actual frequency', v: best.act, q: 'f' },
        { l: 'Frequency error', v: best.err, unit: '%' },
        { l: 'PWM duty-cycle resolution', v: Math.log2(best.cnt), unit: 'bits' },
        { l: 'Smallest duty-cycle step', v: 100 / best.cnt, unit: '%' },
        { l: 'Timer tick', v: best.p / v.f, q: 't' }
      ], html: html };
    },
    formula:
      '<div class="eq">counts per period = f<sub>clk</sub> / (prescaler × f<sub>target</sub>), f<sub>actual</sub> = f<sub>clk</sub> / (prescaler × counts)</div>' +
      '<div class="eq">PWM resolution = log₂(counts) bits</div>' +
      '<p>For an up-counting timer that resets at a top value (edge-aligned PWM). The smallest prescaler gives the finest resolution. Center-aligned (up-down) PWM runs at half this frequency for the same count.</p>'
  });

  add({
    id: 'dg-i2c', cat: DG,
    title: 'I²C pull-up resistor range',
    desc: 'Minimum and maximum pull-up resistance for an I²C bus from the supply voltage, bus capacitance, and speed mode.',
    keys: 'I2C IIC TWI pull-up resistor bus capacitance rise time SDA SCL',
    inputs: [
      { k: 'mode', label: 'Speed mode', options: [['std', 'Standard mode, 100 kHz'], ['fast', 'Fast mode, 400 kHz'], ['fmp', 'Fast-mode Plus, 1 MHz']] },
      { k: 'vdd', label: 'Bus supply voltage V<sub>DD</sub>', q: 'V', d: 3.3 },
      { k: 'cb', label: 'Bus capacitance C<sub>b</sub>', q: 'C', d: 100e-12 }
    ],
    compute: function (v) {
      const M = { std: { tr: 1000e-9, iol: 3e-3, cmax: 400e-12 }, fast: { tr: 300e-9, iol: 3e-3, cmax: 400e-12 }, fmp: { tr: 120e-9, iol: 20e-3, cmax: 550e-12 } }[v.mode];
      if (!(v.vdd > 0.4 && v.cb > 0)) return { warn: 'V<sub>DD</sub> must be above 0.4 V and the bus capacitance greater than zero.' };
      const rmin = (v.vdd - 0.4) / M.iol, rmax = M.tr / (0.8473 * v.cb);
      const res = { out: [
        { l: 'Minimum pull-up (sink current limit)', v: rmin, q: 'R', hi: 1 },
        { l: 'Maximum pull-up (rise time limit)', v: rmax, q: 'R', hi: 1 },
        { l: 'Rise time limit used', v: M.tr, q: 't' },
        { l: 'Sink current used', v: M.iol, q: 'I' },
        { l: 'Rise time with the minimum pull-up', v: 0.8473 * rmin * v.cb, q: 't' }
      ] };
      if (rmin > rmax) res.warn = 'No resistor satisfies both limits. Reduce the bus capacitance, slow the bus down, or use a bus buffer.';
      else if (v.cb > M.cmax) res.warn = 'The bus capacitance is above the ' + EE.q(M.cmax, 'C') + ' limit for this mode.';
      else res.note = 'Pick a standard value between the two limits. Lower values give faster edges and use more current.';
      return res;
    },
    formula:
      '<div class="eq">R<sub>min</sub> = (V<sub>DD</sub> − V<sub>OL,max</sub>) / I<sub>OL</sub>, with V<sub>OL,max</sub> = 0.4 V</div>' +
      '<div class="eq">R<sub>max</sub> = t<sub>r</sub> / (0.8473 × C<sub>b</sub>)</div>' +
      '<p>0.8473 is ln(0.7/0.3), the RC time to rise from 30% to 70% of V<sub>DD</sub>. Limits from the NXP I²C-bus specification (UM10204): rise time 1000 ns, 300 ns, and 120 ns; sink current 3 mA, 3 mA, and 20 mA; bus capacitance up to 400 pF, 400 pF, and 550 pF for Standard, Fast, and Fast-mode Plus. For V<sub>DD</sub> at or below 2 V the specification sets V<sub>OL,max</sub> to 0.2·V<sub>DD</sub> instead of 0.4 V, which this tool does not apply.</p>'
  });

  add({
    id: 'dg-debounce', cat: DG,
    title: 'Switch debounce RC',
    desc: 'Capacitor for a simple RC switch debounce from the bounce time, resistor, and input threshold.',
    keys: 'debounce switch button bounce RC filter schmitt trigger',
    inputs: [
      { k: 'tb', label: 'Bounce time to ride through', q: 't', d: 0.01 },
      { k: 'R', label: 'Resistor that charges the capacitor', q: 'R', d: 10000 },
      { k: 'vdd', label: 'Supply voltage', q: 'V', d: 5 },
      { k: 'vth', label: 'Input threshold voltage', q: 'V', d: 2.5 }
    ],
    compute: function (v) {
      if (!(v.tb > 0 && v.R > 0 && v.vdd > 0)) return { warn: 'Bounce time, R, and supply must be greater than zero.' };
      if (!(v.vth > 0 && v.vth < v.vdd)) return { warn: 'The threshold must be between 0 and the supply voltage.' };
      const k = Math.log(v.vdd / (v.vdd - v.vth)), C = v.tb / (v.R * k);
      return { out: [
        { l: 'Minimum capacitance', v: C, q: 'C', hi: 1 },
        { l: 'Time constant RC', v: v.R * C, q: 't' },
        { l: 'Time to cross the threshold', v: v.R * C * k, q: 't' },
        { l: 'Time to settle within 1% (4.6 RC)', v: 4.605 * v.R * C, q: 't' }
      ], note: 'Round the capacitor up to a standard value, and feed the result into a Schmitt-trigger input so the slow edge does not cause extra transitions.' };
    },
    formula:
      '<div class="eq">v(t) = V<sub>DD</sub>(1 − e<sup>−t/RC</sup>), so C = t<sub>bounce</sub> / [R · ln(V<sub>DD</sub> / (V<sub>DD</sub> − V<sub>th</sub>))]</div>' +
      '<p>Model: the switch discharges the capacitor quickly when it closes, and the capacitor recharges through R each time the contact opens. The capacitor is sized so the voltage cannot reach the threshold during one bounce interval.</p>'
  });

  // ------------------------------------------------------------------ error detection
  add({
    id: 'dg-parity', cat: DG,
    title: 'Parity bit',
    desc: 'Even and odd parity bits for a string of bits.',
    keys: 'parity even odd error detection xor',
    inputs: [{ k: 'x', label: 'Data bits', text: true, rows: 1, d: '1011001' }],
    compute: function (v) {
      const s = String(v.x).replace(/[\s_]/g, '');
      if (!/^[01]+$/.test(s)) return { warn: 'Enter binary digits only.' };
      const ones = s.split('').filter(function (c) { return c === '1'; }).length, ev = ones % 2;
      return { out: [
        { l: 'Number of 1 bits', v: ones, unit: '' },
        { l: 'Even parity bit', t: String(ev), hi: 1 }, { l: 'Odd parity bit', t: String(ev ^ 1), hi: 1 },
        { l: 'Data with even parity appended', t: mono(s + ' ' + ev) }, { l: 'Data with odd parity appended', t: mono(s + ' ' + (ev ^ 1)) }
      ] };
    },
    formula: '<p>The even parity bit is the XOR of all data bits, which makes the total number of 1s even. The odd parity bit is its inverse. A single parity bit detects any odd number of bit errors and cannot correct them.</p>'
  });

  add({
    id: 'dg-hamming', cat: DG,
    title: 'Hamming (7,4) code',
    desc: 'Encode 4 data bits into a 7-bit Hamming codeword, or decode a received word and correct a single-bit error.',
    keys: 'hamming code error correction syndrome parity ECC single error',
    inputs: [
      { k: 'mode', label: 'Direction', options: [['enc', 'Encode 4 data bits'], ['dec', 'Decode 7 received bits']] },
      { k: 'd', label: 'Data bits d₁ d₂ d₃ d₄', text: true, rows: 1, d: '1011', show: function (v) { return v.mode === 'enc'; } },
      { k: 'r', label: 'Received bits, positions 1 to 7', text: true, rows: 1, d: '0110111', show: function (v) { return v.mode === 'dec'; } }
    ],
    compute: function (v) {
      if (v.mode === 'enc') {
        const s = String(v.d).replace(/[\s_]/g, '');
        if (!/^[01]{4}$/.test(s)) return { warn: 'Enter exactly 4 data bits.' };
        const d = s.split('').map(Number), p1 = d[0] ^ d[1] ^ d[3], p2 = d[0] ^ d[2] ^ d[3], p3 = d[1] ^ d[2] ^ d[3];
        return { out: [
          { l: 'Parity bits p₁ p₂ p₃', t: mono('' + p1 + p2 + p3) },
          { l: 'Codeword (p₁ p₂ d₁ p₃ d₂ d₃ d₄)', t: mono('' + p1 + p2 + d[0] + p3 + d[1] + d[2] + d[3]), hi: 1 }
        ] };
      }
      const s = String(v.r).replace(/[\s_]/g, '');
      if (!/^[01]{7}$/.test(s)) return { warn: 'Enter exactly 7 received bits.' };
      const b = [0].concat(s.split('').map(Number));
      const s1 = b[1] ^ b[3] ^ b[5] ^ b[7], s2 = b[2] ^ b[3] ^ b[6] ^ b[7], s3 = b[4] ^ b[5] ^ b[6] ^ b[7], pos = s1 + 2 * s2 + 4 * s3;
      if (pos) b[pos] ^= 1;
      return { out: [
        { l: 'Syndrome (s₃ s₂ s₁)', t: mono('' + s3 + s2 + s1) },
        { l: 'Error position', t: pos ? 'Bit ' + pos + ' was flipped' : 'No error detected' },
        { l: 'Corrected codeword', t: mono(b.slice(1).join('')) },
        { l: 'Decoded data bits d₁ d₂ d₃ d₄', t: mono('' + b[3] + b[5] + b[6] + b[7]), hi: 1 }
      ], note: 'A (7,4) code corrects any single-bit error. Two errors are miscorrected into a wrong codeword.' };
    },
    formula:
      '<div class="eq">p₁ = d₁ ⊕ d₂ ⊕ d₄, p₂ = d₁ ⊕ d₃ ⊕ d₄, p₃ = d₂ ⊕ d₃ ⊕ d₄</div>' +
      '<div class="eq">s₁ = b₁ ⊕ b₃ ⊕ b₅ ⊕ b₇, s₂ = b₂ ⊕ b₃ ⊕ b₆ ⊕ b₇, s₃ = b₄ ⊕ b₅ ⊕ b₆ ⊕ b₇</div>' +
      '<p>Parity bits sit at positions 1, 2, and 4, and data bits at 3, 5, 6, and 7, with even parity. The syndrome read as the binary number s₃s₂s₁ is the position of the flipped bit, or zero when there is no error.</p>'
  });

  const CRCS = {
    crc8: { name: 'CRC-8', w: 8, poly: 0x07n, init: 0x00n, ref: false, xor: 0x00n },
    ccitt: { name: 'CRC-16/CCITT-FALSE', w: 16, poly: 0x1021n, init: 0xFFFFn, ref: false, xor: 0x0000n },
    xmodem: { name: 'CRC-16/XMODEM', w: 16, poly: 0x1021n, init: 0x0000n, ref: false, xor: 0x0000n },
    modbus: { name: 'CRC-16/MODBUS', w: 16, poly: 0x8005n, init: 0xFFFFn, ref: true, xor: 0x0000n },
    crc32: { name: 'CRC-32', w: 32, poly: 0x04C11DB7n, init: 0xFFFFFFFFn, ref: true, xor: 0xFFFFFFFFn }
  };
  function reflect(x, w) { let r = 0n; for (let i = 0; i < w; i++) { r = (r << 1n) | (x & 1n); x >>= 1n; } return r; }
  function crcCalc(bytes, c) {
    const W = BigInt(c.w), top = 1n << (W - 1n), mask = (1n << W) - 1n;
    let reg = c.init;
    bytes.forEach(function (byte) {
      let b = BigInt(byte);
      if (c.ref) b = reflect(b, 8);
      reg ^= b << (W - 8n);
      for (let i = 0; i < 8; i++) reg = (reg & top) ? ((reg << 1n) ^ c.poly) & mask : (reg << 1n) & mask;
    });
    if (c.ref) reg = reflect(reg, c.w);
    return (reg ^ c.xor) & mask;
  }
  add({
    id: 'dg-crc', cat: DG,
    title: 'CRC calculator',
    desc: 'CRC-8, CRC-16, and CRC-32 checksums of a text or hex message, with the parameters of each algorithm.',
    keys: 'cyclic redundancy check checksum CRC16 CRC32 CCITT MODBUS XMODEM polynomial',
    inputs: [
      { k: 'fmt', label: 'Message format', options: [['a', 'Text (ASCII or UTF-8)'], ['h', 'Hex bytes']] },
      { k: 'm', label: 'Message', text: true, rows: 2, d: '123456789' },
      { k: 'alg', label: 'Algorithm', options: [['crc32', 'CRC-32 (Ethernet, zip, PNG)'], ['ccitt', 'CRC-16/CCITT-FALSE'], ['xmodem', 'CRC-16/XMODEM'], ['modbus', 'CRC-16/MODBUS'], ['crc8', 'CRC-8']] }
    ],
    compute: function (v) {
      let bytes;
      if (v.fmt === 'a') bytes = Array.from(new TextEncoder().encode(String(v.m)));
      else {
        const s = String(v.m).replace(/0x/gi, '').replace(/[\s,_:]/g, '');
        if (s.length && (!/^[0-9a-fA-F]+$/.test(s) || s.length % 2)) return { warn: 'Enter hex bytes as pairs of digits, for example 31 32 33.' };
        bytes = s.length ? s.match(/../g).map(function (p) { return parseInt(p, 16); }) : [];
      }
      if (!bytes.length) return { warn: 'Enter a message.' };
      const c = CRCS[v.alg], crc = crcCalc(bytes, c), hx = function (x) { return '0x' + x.toString(16).toUpperCase().padStart(c.w / 4, '0'); };
      const rows = Object.keys(CRCS).map(function (k) {
        const a = CRCS[k], h = function (x) { return '0x' + x.toString(16).toUpperCase().padStart(a.w / 4, '0'); };
        return [a.name, h(a.poly), h(a.init), a.ref ? 'yes' : 'no', h(a.xor), mono(h(crcCalc(bytes, a)))];
      });
      return { out: [
        { l: c.name + ' of the message', t: mono(hx(crc)), hi: 1 },
        { l: 'Decimal', t: String(crc) },
        { l: 'Message length', v: bytes.length, unit: 'bytes' }
      ], html: '<h2>All algorithms for this message</h2>' + tbl(['Algorithm', 'Polynomial', 'Initial value', 'Reflected in and out', 'Final XOR', 'CRC'], rows, 1),
        note: 'Check values for the text 123456789: CRC-8 0xF4, CRC-16/CCITT-FALSE 0x29B1, CRC-16/XMODEM 0x31C3, CRC-16/MODBUS 0x4B37, CRC-32 0xCBF43926.' };
    },
    formula:
      '<p>The message is treated as a long binary polynomial and divided by the generator polynomial using XOR arithmetic. The remainder is the CRC. Each algorithm is defined by its width, polynomial, initial register value, whether the input bytes and the result are bit-reflected, and a final XOR value.</p>' +
      '<p>Polynomials are written in the normal (most significant bit first) form without the top bit: 0x1021 is x¹⁶ + x¹² + x⁵ + 1 and 0x04C11DB7 is the IEEE 802.3 polynomial. Many protocols share a polynomial and differ only in the other parameters, so match all of them to your device.</p>'
  });

  function sizeStr(bytes) {
    const u = ['bytes', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB'];
    let i = 0;
    while (bytes >= 1024 && i < u.length - 1) { bytes /= 1024; i++; }
    return fmt(bytes) + ' ' + u[i];
  }
  add({
    id: 'dg-memory', cat: DG,
    title: 'Memory size and address lines',
    desc: 'Memory capacity from address and data width, and the address lines needed for a given number of locations.',
    keys: 'address bus data bus memory capacity RAM ROM kilobyte address space decoder',
    inputs: [
      { k: 'a', label: 'Address lines', d: 16, unit: 'bits' },
      { k: 'w', label: 'Word size', d: 8, unit: 'bits' },
      { k: 'n', label: 'Locations you need to address', d: 1000, unit: '' }
    ],
    compute: function (v) {
      if (!Number.isInteger(v.a) || v.a < 1 || v.a > 64) return { warn: 'Address lines must be a whole number from 1 to 64.' };
      if (!(v.w > 0) || !(v.n >= 1)) return { warn: 'Word size and number of locations must be positive.' };
      const loc = Math.pow(2, v.a), need = Math.max(1, Math.ceil(Math.log2(v.n) - 1e-12));
      return { out: [
        { l: 'Addressable locations (2ⁿ)', v: loc, unit: 'words', hi: 1 },
        { l: 'Capacity', t: sizeStr(loc * v.w / 8) + ' (' + fmt(loc * v.w) + ' bits)', hi: 1 },
        { l: 'Highest address', t: mono('0x' + ((1n << BigInt(v.a)) - 1n).toString(16).toUpperCase()) },
        { l: 'Address lines needed for the requested locations', v: need, unit: 'bits', hi: 1 },
        { l: 'Locations those lines can address', v: Math.pow(2, need), unit: 'words' }
      ] };
    },
    formula:
      '<div class="eq">locations = 2<sup>address lines</sup>, capacity in bits = locations × word size</div>' +
      '<div class="eq">address lines needed = ⌈log₂(locations)⌉</div>' +
      '<p>Binary prefixes: 1 KiB = 1024 bytes, 1 MiB = 1024 KiB, 1 GiB = 1024 MiB. 10 address lines reach 1 K locations, 16 reach 64 K, 20 reach 1 M, and 32 reach 4 G.</p>'
  });

  add({
    id: 'dg-counter', cat: DG,
    title: 'Counters and shift registers',
    desc: 'Modulus, output frequency, and flip-flop count for binary, ring, Johnson, and LFSR counters.',
    keys: 'counter modulus divide by n ring johnson LFSR flip-flops frequency divider',
    inputs: [
      { k: 'n', label: 'Number of flip-flops', d: 4, unit: '' },
      { k: 'f', label: 'Clock frequency', q: 'f', d: 1e6 },
      { k: 'M', label: 'Modulus you want to build', d: 10, unit: 'states' }
    ],
    compute: function (v) {
      if (!Number.isInteger(v.n) || v.n < 1 || v.n > 64) return { warn: 'The number of flip-flops must be a whole number from 1 to 64.' };
      if (!(v.M >= 2) || !(v.f > 0)) return { warn: 'The modulus must be at least 2 and the clock frequency positive.' };
      const mod = Math.pow(2, v.n), need = Math.ceil(Math.log2(v.M) - 1e-12);
      return { out: [
        { l: 'Binary counter modulus (2ⁿ)', v: mod, unit: 'states', hi: 1 },
        { l: 'Largest count', v: mod - 1, unit: '' },
        { l: 'Frequency at the last stage', v: v.f / mod, q: 'f', hi: 1 },
        { l: 'Ring counter modulus (n)', v: v.n, unit: 'states' },
        { l: 'Johnson counter modulus (2n)', v: 2 * v.n, unit: 'states' },
        { l: 'Maximal-length LFSR period (2ⁿ − 1)', v: mod - 1, unit: 'states' },
        { l: 'Flip-flops for the wanted modulus (binary)', v: need, unit: '', hi: 1 },
        { l: 'Unused states in that counter', v: Math.pow(2, need) - v.M, unit: 'states' },
        { l: 'Output frequency of the wanted counter', v: v.f / v.M, q: 'f' }
      ] };
    },
    formula:
      '<div class="eq">Binary counter: modulus = 2ⁿ, f<sub>out</sub> = f<sub>clk</sub> / 2ⁿ at the last stage</div>' +
      '<div class="eq">Flip-flops for a mod-M binary counter: n = ⌈log₂ M⌉</div>' +
      '<p>A ring counter circulates a single 1 and has n states. A Johnson (twisted ring) counter feeds the inverted output back and has 2n states. An LFSR with a primitive feedback polynomial cycles through 2ⁿ − 1 states (every state except all zeros).</p>'
  });

  // ================================================================== SIGNALS AND DSP
  function dB(x) { return 20 * Math.log10(Math.max(Math.abs(x), 1e-12)); }
  // Frequency response of sum(b[k] z^-k) / sum(a[k] z^-k) at w radians per sample.
  function hAt(b, a, w) {
    const ev = function (c) {
      let re = 0, im = 0;
      for (let k = 0; k < c.length; k++) { re += c[k] * Math.cos(w * k); im -= c[k] * Math.sin(w * k); }
      return EE.cx(re, im);
    };
    return EE.cdiv(ev(b), ev(a));
  }
  function respPlot(b, a, fs, log, n) {
    const xs = log ? EE.logspace(Math.max(fs / 20000, 1e-9), fs / 2, n || 241) : EE.linspace(0, fs / 2, n || 241);
    return { xs: xs, line: 1, logx: !!log, xlabel: 'Frequency', xq: 'f',
      series: [{ name: 'Magnitude response', unit: 'dB', ys: xs.map(function (f) { return Math.max(dB(EE.cabs(hAt(b, a, TWO_PI * f / fs))), -120); }) }] };
  }

  add({
    id: 'sg-freq', cat: SG,
    title: 'Frequency, period, and wavelength',
    desc: 'Convert between frequency, period, angular frequency, and wavelength.',
    keys: 'hertz period omega radians per second wavelength lambda speed of light velocity factor',
    inputs: [
      { k: 'known', label: 'Known value', options: [['f', 'Frequency'], ['T', 'Period'], ['w', 'Angular frequency'], ['lam', 'Wavelength']] },
      { k: 'f', label: 'Frequency f', q: 'f', d: 100e6, show: function (v) { return v.known === 'f'; } },
      { k: 'T', label: 'Period T', q: 't', d: 1e-8, show: function (v) { return v.known === 'T'; } },
      { k: 'w', label: 'Angular frequency ω', q: 'w', d: 6.283185e8, show: function (v) { return v.known === 'w'; } },
      { k: 'lam', label: 'Wavelength λ', q: 'len', d: 3, show: function (v) { return v.known === 'lam'; } },
      { k: 'vf', label: 'Velocity factor (1 for free space)', d: 1, unit: '× c' }
    ],
    compute: function (v) {
      const c = 299792458;
      if (!(v.vf > 0 && v.vf <= 1)) return { warn: 'The velocity factor must be greater than 0 and no more than 1.' };
      const f = v.known === 'f' ? v.f : (v.known === 'T' ? 1 / v.T : (v.known === 'w' ? v.w / TWO_PI : c * v.vf / v.lam));
      if (!(f > 0) || !isFinite(f)) return { warn: 'The known value must be greater than zero.' };
      const lam = c * v.vf / f;
      return { out: [
        { l: 'Frequency f', v: f, q: 'f', hi: 1 }, { l: 'Period T', v: 1 / f, q: 't', hi: 1 },
        { l: 'Angular frequency ω', v: TWO_PI * f, q: 'w' },
        { l: 'Wavelength λ', v: lam, q: 'len', hi: 1 }, { l: 'Half wavelength', v: lam / 2, q: 'len' }, { l: 'Quarter wavelength', v: lam / 4, q: 'len' }
      ] };
    },
    formula:
      '<div class="eq">T = 1/f, ω = 2πf, λ = v/f, v = (velocity factor) × c</div>' +
      '<p>c = 299,792,458 m/s. The velocity factor is 1/√ε<sub>r</sub> for a transmission line filled with a dielectric of relative permittivity ε<sub>r</sub> (about 0.66 for solid polyethylene coax).</p>'
  });

  add({
    id: 'sg-alias', cat: SG,
    title: 'Sampling and aliasing',
    desc: 'Where a tone appears after sampling, the Nyquist frequency, and the minimum sample rate that avoids aliasing.',
    keys: 'nyquist sampling theorem alias folding sample rate undersampling ADC',
    inputs: [
      { k: 'f0', label: 'Signal frequency', q: 'f', d: 7000 },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 10000 }
    ],
    compute: function (v) {
      if (!(v.f0 >= 0 && v.fs > 0)) return { warn: 'The signal frequency cannot be negative and the sample rate must be positive.' };
      const k = Math.round(v.f0 / v.fs), fa = Math.abs(v.f0 - k * v.fs), aliased = v.f0 > v.fs / 2;
      const zone = Math.floor(v.f0 / (v.fs / 2)) + 1;
      return { out: [
        { l: 'Nyquist frequency (f<sub>s</sub>/2)', v: v.fs / 2, q: 'f' },
        { l: 'Apparent frequency after sampling', v: fa, q: 'f', hi: 1 },
        { l: 'Aliased', t: aliased ? 'Yes, the tone is above the Nyquist frequency' : 'No' },
        { l: 'Nyquist zone of the signal', v: zone, unit: '' },
        { l: 'Spectrum', t: zone % 2 === 0 ? 'Inverted (even zone)' : 'Not inverted (odd zone)' },
        { l: 'Minimum sample rate to avoid aliasing', v: 2 * v.f0, q: 'f', hi: 1 },
        { l: 'Normalized frequency f/f<sub>s</sub>', v: v.f0 / v.fs, unit: 'cycles/sample' },
        { l: 'Digital frequency of the sampled tone', v: TWO_PI * fa / v.fs, unit: 'rad/sample' },
        { l: 'Samples per cycle of the signal', v: v.f0 > 0 ? v.fs / v.f0 : Infinity, unit: '' }
      ].filter(function (o) { return o.t !== undefined || isFinite(o.v); }) };
    },
    formula:
      '<div class="eq">f<sub>alias</sub> = | f − k·f<sub>s</sub> |, with k = round(f / f<sub>s</sub>)</div>' +
      '<div class="eq">No aliasing when f<sub>s</sub> &gt; 2·f<sub>max</sub> (Nyquist rate)</div>' +
      '<p>Sampling makes copies of the spectrum at every multiple of f<sub>s</sub>, so a tone above f<sub>s</sub>/2 folds back into the range 0 to f<sub>s</sub>/2. Use an anti-aliasing filter ahead of the sampler, and leave margin above the Nyquist rate for its transition band.</p>'
  });

  add({
    id: 'sg-dft', cat: SG,
    title: 'Discrete Fourier transform of a sequence',
    desc: 'DFT of a list of samples: magnitude and phase of every bin, the frequency of each bin, and a magnitude plot.',
    keys: 'DFT FFT spectrum bins magnitude phase frequency domain',
    inputs: [
      { k: 'x', label: 'Samples x[0], x[1], ... separated by spaces or commas', text: true, rows: 3, d: '1 0 -1 0 1 0 -1 0' },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 8000 }
    ],
    compute: function (v) {
      const x = EE.parseNums(v.x), N = x.length;
      if (N < 2 || x.some(function (s) { return !isFinite(s); })) return { warn: 'Enter at least two numbers.' };
      if (N > 1024) return { warn: 'This tool handles up to 1024 samples.' };
      if (!(v.fs > 0)) return { warn: 'The sample rate must be positive.' };
      const X = [];
      for (let k = 0; k < N; k++) {
        let re = 0, im = 0;
        for (let n = 0; n < N; n++) { const a = TWO_PI * ((k * n) % N) / N; re += x[n] * Math.cos(a); im -= x[n] * Math.sin(a); }
        X.push(EE.cx(re, im));
      }
      const mag = X.map(EE.cabs), tiny = 1e-9 * Math.max.apply(null, mag.concat([1e-300]));
      let pk = 0;
      for (let k = 1; k <= Math.floor(N / 2); k++) if (mag[k] > mag[pk] + tiny) pk = k;
      const energy = x.reduce(function (a, s) { return a + s * s; }, 0);
      const rows = X.slice(0, Math.min(N, 256)).map(function (z, k) {
        const cl = function (t) { return Math.abs(t) < tiny ? 0 : t; };
        return [k, EE.q(k * v.fs / N, 'f'), fmt(cl(z.re)), fmt(cl(z.im)), fmt(cl(mag[k])), mag[k] < tiny ? '—' : fmt(EE.carg(z)) + '°'];
      });
      const ks = x.map(function (_, k) { return k; });
      return { out: [
        { l: 'Number of samples N', v: N, unit: '' },
        { l: 'Bin spacing f<sub>s</sub>/N', v: v.fs / N, q: 'f' },
        { l: 'Largest bin from 0 to N/2', v: pk, unit: '', hi: 1 },
        { l: 'Frequency of that bin', v: pk * v.fs / N, q: 'f', hi: 1 },
        { l: 'Magnitude of that bin', v: mag[pk], unit: '' },
        { l: 'Amplitude of that component (2|X|/N, or |X|/N at DC and N/2)', v: (pk === 0 || 2 * pk === N ? 1 : 2) * mag[pk] / N, unit: '' },
        { l: 'Mean of the samples (X[0]/N)', v: X[0].re / N, unit: '' },
        { l: 'Energy in time (Σx²)', v: energy, unit: '' },
        { l: 'Energy in frequency (Σ|X|²/N)', v: mag.reduce(function (a, m) { return a + m * m; }, 0) / N, unit: '' }
      ], diagram: { xs: ks, xlabel: 'Bin k', series: [{ name: 'Magnitude |X[k]|', unit: '', ys: mag }] },
        html: tbl(['k', 'Frequency', 'Re', 'Im', '|X[k]|', 'Phase'], rows, 1), note: N > 256 ? 'The table shows the first 256 bins.' : undefined };
    },
    formula:
      '<div class="eq">X[k] = Σ<sub>n=0</sub><sup>N−1</sup> x[n]·e<sup>−j2πkn/N</sup>, bin k is at frequency k·f<sub>s</sub>/N</div>' +
      '<div class="eq">Parseval: Σ|x[n]|² = (1/N)·Σ|X[k]|²</div>' +
      '<p>For real samples the bins above N/2 mirror those below it (complex conjugates), so only bins 0 to N/2 carry independent information. No window is applied. A tone that does not fall exactly on a bin leaks into its neighbors.</p>'
  });

  add({
    id: 'sg-fftres', cat: SG,
    title: 'FFT resolution and record length',
    desc: 'Bin spacing and capture time for an FFT size and sample rate, and the FFT size needed for a target resolution.',
    keys: 'FFT size bin width frequency resolution record length capture time spectrum analyzer',
    inputs: [
      { k: 'fs', label: 'Sample rate', q: 'f', d: 48000 },
      { k: 'N', label: 'FFT size (number of samples)', d: 1024, unit: 'samples' },
      { k: 'df', label: 'Resolution you want', q: 'f', d: 10 }
    ],
    compute: function (v) {
      if (!(v.fs > 0 && v.N >= 2 && v.df > 0)) return { warn: 'Sample rate and resolution must be positive, and the FFT size at least 2.' };
      const need = Math.ceil(v.fs / v.df - 1e-9), p2 = Math.pow(2, Math.ceil(Math.log2(need) - 1e-12));
      return { out: [
        { l: 'Bin spacing f<sub>s</sub>/N', v: v.fs / v.N, q: 'f', hi: 1 },
        { l: 'Record length N/f<sub>s</sub>', v: v.N / v.fs, q: 't', hi: 1 },
        { l: 'Highest frequency shown (Nyquist)', v: v.fs / 2, q: 'f' },
        { l: 'Independent bins for a real signal (N/2 + 1)', v: Math.floor(v.N / 2) + 1, unit: '' },
        { l: 'Samples needed for the wanted resolution', v: need, unit: 'samples', hi: 1 },
        { l: 'Next power of two', v: p2, unit: 'samples' },
        { l: 'Capture time for the wanted resolution', v: 1 / v.df, q: 't' }
      ] };
    },
    formula:
      '<div class="eq">Δf = f<sub>s</sub> / N = 1 / T<sub>record</sub></div>' +
      '<p>Frequency resolution depends only on how long you capture, not on the sample rate. Zero padding makes the plot smoother but does not separate tones that are closer than 1/T. A window widens each peak further; see the window comparison tool.</p>'
  });

  add({
    id: 'sg-conv', cat: SG,
    title: 'Discrete convolution and correlation',
    desc: 'Convolve or cross-correlate two finite sequences and plot the result.',
    keys: 'convolution correlation cross-correlation autocorrelation FIR impulse response polynomial multiplication',
    inputs: [
      { k: 'op', label: 'Operation', options: [['conv', 'Convolution x * h'], ['corr', 'Cross-correlation of x with h']] },
      { k: 'x', label: 'x[n], starting at n = 0', text: true, rows: 2, d: '1 2 3' },
      { k: 'h', label: 'h[n], starting at n = 0', text: true, rows: 2, d: '1 1 1' }
    ],
    compute: function (v) {
      const x = EE.parseNums(v.x), h0 = EE.parseNums(v.h);
      if (!x.length || !h0.length || x.concat(h0).some(function (s) { return !isFinite(s); })) return { warn: 'Enter numbers in both sequences.' };
      if (x.length + h0.length > 2000) return { warn: 'The sequences are too long for this tool (2000 samples in total).' };
      const h = v.op === 'corr' ? h0.slice().reverse() : h0, y = new Array(x.length + h.length - 1).fill(0);
      for (let i = 0; i < x.length; i++) for (let j = 0; j < h.length; j++) y[i + j] += x[i] * h[j];
      const start = v.op === 'corr' ? -(h0.length - 1) : 0;
      let pk = 0;
      y.forEach(function (s, i) { if (Math.abs(s) > Math.abs(y[pk])) pk = i; });
      const idx = y.map(function (_, i) { return i + start; });
      return { out: [
        { l: 'Result', t: mono(y.map(function (s) { return String(Number(s.toPrecision(10))); }).join(', ')), hi: 1 },
        { l: 'Length (N + M − 1)', v: y.length, unit: 'samples' },
        { l: v.op === 'corr' ? 'First lag' : 'First index', v: start, unit: '' },
        { l: 'Peak value', v: y[pk], unit: '' },
        { l: v.op === 'corr' ? 'Lag of the peak' : 'Index of the peak', v: pk + start, unit: '' },
        { l: 'Sum of the result', v: y.reduce(function (a, s) { return a + s; }, 0), unit: '' }
      ], diagram: y.length > 1 ? { xs: idx, xlabel: v.op === 'corr' ? 'Lag' : 'Index n', series: [{ name: 'Result', unit: '', ys: y }] } : undefined,
        html: y.length <= 200 ? tbl([v.op === 'corr' ? 'Lag' : 'n', 'Value'], y.map(function (s, i) { return [i + start, fmt(s)]; }), 0) : '' };
    },
    formula:
      '<div class="eq">Convolution: y[n] = Σ<sub>k</sub> x[k]·h[n − k]</div>' +
      '<div class="eq">Cross-correlation: r[l] = Σ<sub>n</sub> x[n + l]·h[n]</div>' +
      '<p>Convolving with an impulse response gives the output of a linear time-invariant system, and is the same as multiplying two polynomials. Correlation is convolution with the second sequence reversed in time. Enter the same sequence twice for autocorrelation. The sum of a convolution equals the product of the two sums.</p>'
  });

  const WIN = {
    rect: { name: 'Rectangular', f: function () { return 1; }, tw: 0.9, att: 21 },
    hann: { name: 'Hann', f: function (n, M) { return 0.5 - 0.5 * Math.cos(TWO_PI * n / M); }, tw: 3.1, att: 44 },
    hamming: { name: 'Hamming', f: function (n, M) { return 0.54 - 0.46 * Math.cos(TWO_PI * n / M); }, tw: 3.3, att: 53 },
    blackman: { name: 'Blackman', f: function (n, M) { return 0.42 - 0.5 * Math.cos(TWO_PI * n / M) + 0.08 * Math.cos(2 * TWO_PI * n / M); }, tw: 5.5, att: 74 }
  };
  add({
    id: 'sg-fir', cat: SG,
    title: 'FIR filter design (windowed sinc)',
    desc: 'Low-pass, high-pass, or band-pass FIR coefficients by the window method, with the magnitude response plotted.',
    keys: 'FIR filter design window method sinc coefficients taps hamming hann blackman lowpass highpass bandpass linear phase',
    inputs: [
      { k: 'type', label: 'Response', options: [['lp', 'Low-pass'], ['hp', 'High-pass'], ['bp', 'Band-pass']] },
      { k: 'win', label: 'Window', options: [['hamming', 'Hamming'], ['hann', 'Hann'], ['blackman', 'Blackman'], ['rect', 'Rectangular']] },
      { k: 'N', label: 'Number of taps', d: 31, unit: 'taps' },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 48000 },
      { k: 'fc', label: 'Cutoff frequency (lower edge for band-pass)', q: 'f', d: 6000 },
      { k: 'fc2', label: 'Upper cutoff frequency', q: 'f', d: 12000, show: function (v) { return v.type === 'bp'; } }
    ],
    compute: function (v) {
      const N = v.N, M = N - 1;
      if (!Number.isInteger(N) || N < 3 || N > 1001) return { warn: 'The number of taps must be a whole number from 3 to 1001.' };
      if (!(v.fs > 0 && v.fc > 0 && v.fc < v.fs / 2)) return { warn: 'The cutoff must be between 0 and half the sample rate.' };
      if (v.type === 'bp' && !(v.fc2 > v.fc && v.fc2 < v.fs / 2)) return { warn: 'The upper cutoff must be above the lower cutoff and below half the sample rate.' };
      if (v.type !== 'lp' && N % 2 === 0) return { warn: 'Use an odd number of taps for a high-pass or band-pass design. An even-length symmetric filter is forced to zero gain at the Nyquist frequency.' };
      const W = WIN[v.win];
      const lp = function (fn, m) { return m === 0 ? 2 * fn : Math.sin(TWO_PI * fn * m) / (Math.PI * m); };
      let h = [];
      for (let n = 0; n <= M; n++) {
        const m = n - M / 2;
        let x;
        if (v.type === 'lp') x = lp(v.fc / v.fs, m);
        else if (v.type === 'hp') x = (m === 0 ? 1 : 0) - lp(v.fc / v.fs, m);
        else x = lp(v.fc2 / v.fs, m) - lp(v.fc / v.fs, m);
        h.push(x * W.f(n, M));
      }
      const fref = v.type === 'lp' ? 0 : (v.type === 'hp' ? v.fs / 2 : (v.fc + v.fc2) / 2);
      const g = EE.cabs(hAt(h, [1], TWO_PI * fref / v.fs));
      h = h.map(function (x) { return x / g; });
      const gain = function (f) { return EE.cabs(hAt(h, [1], TWO_PI * f / v.fs)); };
      const out = [
        { l: 'Number of taps', v: N, unit: '' },
        { l: 'Filter order (taps − 1)', v: M, unit: '' },
        { l: 'Group delay', v: M / 2, unit: 'samples' },
        { l: 'Group delay in time', v: M / 2 / v.fs, q: 't' },
        { l: 'Center tap', v: h[Math.floor(M / 2)], unit: '' },
        { l: 'DC gain (linear)', v: gain(0), unit: '' },
        { l: 'Gain at the cutoff', v: dB(gain(v.fc)), unit: 'dB', hi: 1 }
      ];
      if (v.type === 'bp') out.push({ l: 'Gain at the upper cutoff', v: dB(gain(v.fc2)), unit: 'dB', hi: 1 });
      out.push({ l: 'Approximate transition width (' + W.tw + '·f<sub>s</sub>/N)', v: W.tw * v.fs / N, q: 'f' },
        { l: 'Approximate stopband attenuation for this window', v: W.att, unit: 'dB' });
      const list = h.map(function (x) { return x.toPrecision(8); });
      return { out: out, diagram: respPlot(h, [1], v.fs, false, 301),
        html: '<h2>Coefficients h[0] to h[' + M + ']</h2><pre class="mono" style="white-space:pre-wrap">' + list.join(', ') + '</pre>',
        note: 'The plot is clipped at −120 dB. The coefficients are symmetric, so the filter has exactly linear phase.' };
    },
    formula:
      '<div class="eq">Ideal low-pass: h<sub>d</sub>[m] = sin(2π·f<sub>c</sub>·m / f<sub>s</sub>) / (π·m), h<sub>d</sub>[0] = 2f<sub>c</sub>/f<sub>s</sub>, with m = n − (N − 1)/2</div>' +
      '<div class="eq">h[n] = h<sub>d</sub>[m] · w[n]</div>' +
      '<div class="eq">Hann: w = 0.5 − 0.5cos(2πn/M). Hamming: w = 0.54 − 0.46cos(2πn/M). Blackman: w = 0.42 − 0.5cos(2πn/M) + 0.08cos(4πn/M), M = N − 1</div>' +
      '<p>High-pass is a unit impulse minus the low-pass. Band-pass is the difference of two low-pass filters. The coefficients are scaled for unity gain at DC (low-pass), at the Nyquist frequency (high-pass), or at the band center (band-pass). The gain at the cutoff is close to −6 dB, because the window method puts the cutoff at the middle of the transition band. The transition width and stopband figures are the usual textbook approximations for each window.</p>'
  });

  add({
    id: 'sg-biquad', cat: SG,
    title: 'Biquad IIR filter coefficients',
    desc: 'Second-order IIR coefficients for low-pass, high-pass, band-pass, notch, peaking, and shelving filters, with the response plotted.',
    keys: 'biquad IIR second order section audio EQ cookbook lowpass highpass notch peaking shelf coefficients',
    inputs: [
      { k: 'type', label: 'Filter type', options: [['lp', 'Low-pass'], ['hp', 'High-pass'], ['bp', 'Band-pass (0 dB peak)'], ['notch', 'Notch'], ['peak', 'Peaking EQ'], ['ls', 'Low shelf'], ['hs', 'High shelf']] },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 48000 },
      { k: 'f0', label: 'Center or corner frequency', q: 'f', d: 1000 },
      { k: 'Q', label: 'Q', d: 0.7071, unit: '' },
      { k: 'g', label: 'Gain (peaking and shelf types)', d: 6, unit: 'dB', show: function (v) { return v.type === 'peak' || v.type === 'ls' || v.type === 'hs'; } }
    ],
    compute: function (v) {
      if (!(v.fs > 0 && v.f0 > 0 && v.f0 < v.fs / 2)) return { warn: 'The frequency must be between 0 and half the sample rate.' };
      if (!(v.Q > 0)) return { warn: 'Q must be greater than zero.' };
      const w0 = TWO_PI * v.f0 / v.fs, cs = Math.cos(w0), al = Math.sin(w0) / (2 * v.Q), A = Math.pow(10, v.g / 40), sq = 2 * Math.sqrt(A) * al;
      let b, a;
      if (v.type === 'lp') { b = [(1 - cs) / 2, 1 - cs, (1 - cs) / 2]; a = [1 + al, -2 * cs, 1 - al]; }
      else if (v.type === 'hp') { b = [(1 + cs) / 2, -(1 + cs), (1 + cs) / 2]; a = [1 + al, -2 * cs, 1 - al]; }
      else if (v.type === 'bp') { b = [al, 0, -al]; a = [1 + al, -2 * cs, 1 - al]; }
      else if (v.type === 'notch') { b = [1, -2 * cs, 1]; a = [1 + al, -2 * cs, 1 - al]; }
      else if (v.type === 'peak') { b = [1 + al * A, -2 * cs, 1 - al * A]; a = [1 + al / A, -2 * cs, 1 - al / A]; }
      else if (v.type === 'ls') {
        b = [A * ((A + 1) - (A - 1) * cs + sq), 2 * A * ((A - 1) - (A + 1) * cs), A * ((A + 1) - (A - 1) * cs - sq)];
        a = [(A + 1) + (A - 1) * cs + sq, -2 * ((A - 1) + (A + 1) * cs), (A + 1) + (A - 1) * cs - sq];
      } else {
        b = [A * ((A + 1) + (A - 1) * cs + sq), -2 * A * ((A - 1) + (A + 1) * cs), A * ((A + 1) + (A - 1) * cs - sq)];
        a = [(A + 1) - (A - 1) * cs + sq, 2 * ((A - 1) - (A + 1) * cs), (A + 1) - (A - 1) * cs - sq];
      }
      const a0 = a[0];
      b = b.map(function (x) { return x / a0; }); a = a.map(function (x) { return x / a0; });
      const gAt = function (f) { return dB(EE.cabs(hAt(b, a, TWO_PI * f / v.fs))); };
      const disc = a[1] * a[1] - 4 * a[2], pm = disc < 0 ? Math.sqrt(a[2]) : Math.max(Math.abs((-a[1] + Math.sqrt(disc)) / 2), Math.abs((-a[1] - Math.sqrt(disc)) / 2));
      return { out: [
        { l: 'b₀', v: b[0], unit: '', hi: 1 }, { l: 'b₁', v: b[1], unit: '', hi: 1 }, { l: 'b₂', v: b[2], unit: '', hi: 1 },
        { l: 'a₁', v: a[1], unit: '', hi: 1 }, { l: 'a₂', v: a[2], unit: '', hi: 1 },
        { l: 'Gain at the center or corner frequency', v: gAt(v.f0), unit: 'dB' },
        { l: 'Gain at DC', v: Math.max(gAt(0), -200), unit: 'dB' },
        { l: 'Gain at the Nyquist frequency', v: Math.max(gAt(v.fs / 2), -200), unit: 'dB' },
        { l: 'Largest pole radius', v: pm, unit: '' },
        { l: 'Stable', t: pm < 1 ? 'Yes (poles inside the unit circle)' : 'No' }
      ], diagram: respPlot(b, a, v.fs, true),
        html: '<pre class="mono" style="white-space:pre-wrap">b = [' + b.map(function (x) { return x.toPrecision(10); }).join(', ') + ']\na = [1, ' + a[1].toPrecision(10) + ', ' + a[2].toPrecision(10) + ']</pre>',
        note: 'Coefficients are normalized so a₀ = 1. The plot is clipped at −120 dB.' };
    },
    formula:
      '<div class="eq">y[n] = b₀x[n] + b₁x[n−1] + b₂x[n−2] − a₁y[n−1] − a₂y[n−2]</div>' +
      '<div class="eq">ω₀ = 2πf₀/f<sub>s</sub>, α = sin(ω₀) / (2Q), A = 10<sup>gain/40</sup></div>' +
      '<div class="eq">Low-pass: b = [(1 − cos ω₀)/2, 1 − cos ω₀, (1 − cos ω₀)/2], a = [1 + α, −2cos ω₀, 1 − α]</div>' +
      '<p>Formulas from the Audio EQ Cookbook by Robert Bristow-Johnson (bilinear transform with frequency prewarping). The band-pass form has 0 dB gain at its peak. Q = 0.7071 gives a Butterworth low-pass or high-pass. Watch the sign convention: some libraries store a₁ and a₂ with the opposite sign.</p>'
  });

  add({
    id: 'sg-ema', cat: SG,
    title: 'First-order IIR (exponential moving average)',
    desc: 'Smoothing factor from a cutoff frequency, or cutoff from a smoothing factor, for y[n] = αx[n] + (1 − α)y[n−1].',
    keys: 'exponential moving average EMA single pole low-pass smoothing alpha leaky integrator RC digital filter',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['a', 'α from the cutoff frequency'], ['f', 'Cutoff frequency from α']] },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 1000 },
      { k: 'fc', label: '−3 dB cutoff frequency', q: 'f', d: 10, show: function (v) { return v.mode === 'a'; } },
      { k: 'al', label: 'Smoothing factor α', d: 0.1, unit: '', show: function (v) { return v.mode === 'f'; } }
    ],
    compute: function (v) {
      if (!(v.fs > 0)) return { warn: 'The sample rate must be positive.' };
      let al, fc;
      if (v.mode === 'a') {
        if (!(v.fc > 0 && v.fc < v.fs / 2)) return { warn: 'The cutoff must be between 0 and half the sample rate.' };
        fc = v.fc;
        const y = 1 - Math.cos(TWO_PI * fc / v.fs);
        al = -y + Math.sqrt(y * y + 2 * y);
      } else {
        if (!(v.al > 0 && v.al < 1)) return { warn: 'α must be between 0 and 1.' };
        al = v.al;
        const c = 1 - al * al / (2 * (1 - al));
        if (c < -1) return { out: [{ l: 'Smoothing factor α', v: al, unit: '' }], warn: 'With α this large the response never falls to −3 dB below the Nyquist frequency.' };
        fc = Math.acos(c) * v.fs / TWO_PI;
      }
      const rc = 1 / (TWO_PI * fc), tau = -1 / (v.fs * Math.log(1 - al));
      return { out: [
        { l: 'Smoothing factor α', v: al, unit: '', hi: 1 },
        { l: '−3 dB cutoff frequency', v: fc, q: 'f', hi: 1 },
        { l: 'α from the RC approximation, Δt/(RC + Δt)', v: (1 / v.fs) / (rc + 1 / v.fs), unit: '' },
        { l: 'Time constant (63% step response)', v: tau, q: 't' },
        { l: 'Time constant in samples', v: tau * v.fs, unit: 'samples' },
        { l: 'Moving average length with similar smoothing (2/α − 1)', v: 2 / al - 1, unit: 'samples' },
        { l: 'Noise reduction for white noise, √((2 − α)/α)', v: Math.sqrt((2 - al) / al), unit: '× (rms)' }
      ], diagram: respPlot([al], [1, -(1 - al)], v.fs, true) };
    },
    formula:
      '<div class="eq">y[n] = α·x[n] + (1 − α)·y[n−1], H(z) = α / (1 − (1 − α)z⁻¹)</div>' +
      '<div class="eq">Exact −3 dB point: cos ω<sub>c</sub> = 1 − α² / (2(1 − α)), ω<sub>c</sub> = 2πf<sub>c</sub>/f<sub>s</sub></div>' +
      '<div class="eq">Step response time constant: τ = −1 / (f<sub>s</sub>·ln(1 − α))</div>' +
      '<p>The RC approximation α = Δt/(RC + Δt) is close when the cutoff is well below the sample rate. DC gain is exactly 1.</p>'
  });

  add({
    id: 'sg-movavg', cat: SG,
    title: 'Moving average filter',
    desc: 'Frequency response of an N-point moving average: gain at a frequency, nulls, −3 dB cutoff, delay, and noise reduction.',
    keys: 'moving average boxcar smoothing filter sinc response null averaging noise reduction',
    inputs: [
      { k: 'N', label: 'Number of points averaged', d: 8, unit: 'samples' },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 1000 },
      { k: 'f', label: 'Frequency to check', q: 'f', d: 50 }
    ],
    compute: function (v) {
      const N = v.N;
      if (!Number.isInteger(N) || N < 2 || N > 100000) return { warn: 'The number of points must be a whole number of at least 2.' };
      if (!(v.fs > 0) || !(v.f >= 0 && v.f <= v.fs / 2)) return { warn: 'The frequency to check must be between 0 and half the sample rate.' };
      const g = function (f) { const x = Math.PI * f / v.fs; return Math.abs(x) < 1e-12 ? 1 : Math.abs(Math.sin(N * x) / (N * Math.sin(x))); };
      const fc = EE.bisect(function (f) { return g(f) - Math.SQRT1_2; }, 1e-9 * v.fs, v.fs / N);
      const h = new Array(Math.min(N, 512)).fill(1 / Math.min(N, 512));
      return { out: [
        { l: 'Gain at the checked frequency', v: g(v.f), unit: '', hi: 1 },
        { l: 'Gain at the checked frequency in dB', v: Math.max(dB(g(v.f)), -300), unit: 'dB' },
        { l: 'First null (f<sub>s</sub>/N)', v: v.fs / N, q: 'f', hi: 1 },
        { l: '−3 dB cutoff frequency', v: fc, q: 'f', hi: 1 },
        { l: 'Group delay', v: (N - 1) / 2, unit: 'samples' },
        { l: 'Group delay in time', v: (N - 1) / 2 / v.fs, q: 't' },
        { l: 'White noise reduction (√N)', v: Math.sqrt(N), unit: '× (rms)' },
        { l: 'White noise reduction in dB', v: 10 * Math.log10(N), unit: 'dB' }
      ], diagram: N <= 512 ? respPlot(h, [1], v.fs, false, 301) : undefined };
    },
    formula:
      '<div class="eq">y[n] = (1/N)·Σ<sub>k=0</sub><sup>N−1</sup> x[n − k]</div>' +
      '<div class="eq">|H(f)| = | sin(πfN/f<sub>s</sub>) / (N·sin(πf/f<sub>s</sub>)) |</div>' +
      '<p>Nulls fall at every multiple of f<sub>s</sub>/N, so a moving average over a whole number of periods removes that tone and its harmonics. For large N the −3 dB cutoff is about 0.443·f<sub>s</sub>/N. The first side lobe is only about 13 dB down, so it is a good smoother but a poor frequency-selective filter.</p>'
  });

  add({
    id: 'sg-windows', cat: SG,
    title: 'Window function comparison',
    desc: 'Main-lobe width, side-lobe level, noise bandwidth, and coherent gain of common windows for a given FFT size.',
    keys: 'window hann hanning hamming blackman rectangular leakage side lobe main lobe ENBW spectral analysis',
    inputs: [
      { k: 'N', label: 'Window length', d: 1024, unit: 'samples' },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 48000 }
    ],
    compute: function (v) {
      if (!(v.N >= 4 && v.fs > 0)) return { warn: 'The window length must be at least 4 and the sample rate positive.' };
      const bin = v.fs / v.N;
      const W = [['Rectangular', 2, '−13 dB', 1.00, 1.00, '21 dB'], ['Hann', 4, '−31 dB', 1.50, 0.50, '44 dB'],
        ['Hamming', 4, '−41 dB', 1.36, 0.54, '53 dB'], ['Blackman', 6, '−57 dB', 1.73, 0.42, '74 dB']];
      return { out: [{ l: 'Bin spacing f<sub>s</sub>/N', v: bin, q: 'f', hi: 1 }, { l: 'Record length', v: v.N / v.fs, q: 't' }],
        html: tbl(['Window', 'Main-lobe width (bins)', 'Main-lobe width', 'Peak side lobe', 'Noise bandwidth (bins)', 'Noise bandwidth', 'Coherent gain', 'FIR stopband'],
          W.map(function (w) { return [w[0], w[1], EE.q(w[1] * bin, 'f'), w[2], w[3].toFixed(2), EE.q(w[3] * bin, 'f'), w[4].toFixed(2), w[5]]; }), 1),
        note: 'Main-lobe width is measured null to null. Divide a measured tone amplitude by the coherent gain to correct it. "FIR stopband" is the approximate stopband attenuation of a windowed-sinc filter built with that window.' };
    },
    formula:
      '<div class="eq">Hann: w[n] = 0.5 − 0.5cos(2πn/M). Hamming: w[n] = 0.54 − 0.46cos(2πn/M)</div>' +
      '<div class="eq">Blackman: w[n] = 0.42 − 0.5cos(2πn/M) + 0.08cos(4πn/M), with M = N − 1</div>' +
      '<p>A wider main lobe means poorer frequency resolution, and lower side lobes mean less leakage from strong tones into distant bins. The rectangular window resolves best and leaks most. Figures are the standard textbook values (Oppenheim and Schafer for lobe widths and side lobes, Harris for noise bandwidth).</p>'
  });

  add({
    id: 'sg-fourier', cat: SG,
    title: 'Fourier series of standard waveforms',
    desc: 'Harmonic amplitudes of square, triangle, sawtooth, and pulse waves, with the RMS value, THD, and a plot of the partial sum.',
    keys: 'fourier series harmonics square wave triangle sawtooth pulse train duty cycle spectrum gibbs',
    inputs: [
      { k: 'wave', label: 'Waveform', options: [['sq', 'Square wave (±A)'], ['tri', 'Triangle wave (±A)'], ['saw', 'Sawtooth wave (±A)'], ['pulse', 'Pulse train (0 to A)']] },
      { k: 'A', label: 'Amplitude A', d: 1, unit: '' },
      { k: 'f0', label: 'Fundamental frequency', q: 'f', d: 1000 },
      { k: 'D', label: 'Duty cycle', d: 25, unit: '%', show: function (v) { return v.wave === 'pulse'; } },
      { k: 'H', label: 'Harmonics to list and sum', d: 9, unit: '' }
    ],
    compute: function (v) {
      if (!(v.f0 > 0) || !Number.isInteger(v.H) || v.H < 1 || v.H > 200) return { warn: 'The frequency must be positive and the number of harmonics a whole number from 1 to 200.' };
      const D = v.D / 100, A = v.A;
      if (v.wave === 'pulse' && !(D > 0 && D < 1)) return { warn: 'The duty cycle must be between 0 and 100%.' };
      // coef(n) is the signed amplitude; sq, tri, saw use sine terms and the pulse train uses cosine terms.
      let coef, dc = 0, rms2, kind = 'sin';
      if (v.wave === 'sq') { coef = function (n) { return n % 2 ? 4 * A / (n * Math.PI) : 0; }; rms2 = A * A; }
      else if (v.wave === 'tri') { coef = function (n) { return n % 2 ? 8 * A / (n * n * Math.PI * Math.PI) * ((n - 1) / 2 % 2 ? -1 : 1) : 0; }; rms2 = A * A / 3; }
      else if (v.wave === 'saw') { coef = function (n) { return 2 * A / (n * Math.PI) * (n % 2 ? 1 : -1); }; rms2 = A * A / 3; }
      else { coef = function (n) { return 2 * A / (n * Math.PI) * Math.sin(n * Math.PI * D); }; dc = A * D; rms2 = A * A * D; kind = 'cos'; }
      const c1 = Math.abs(coef(1)), rows = [];
      for (let n = 1; n <= v.H; n++) {
        const c = coef(n), z = Math.abs(c) < 1e-12 * Math.abs(A || 1);
        rows.push([n, EE.q(n * v.f0, 'f'), z ? '0' : fmt(c), z || !c1 ? '—' : fmt(dB(c / c1)) + ' dB']);
      }
      const ac2 = rms2 - dc * dc, v1 = c1 * c1 / 2, thd = v1 > 0 ? Math.sqrt(Math.max(ac2 - v1, 0) / v1) : NaN;
      const xs = EE.linspace(0, 2 / v.f0, 401);
      const ys = xs.map(function (t) {
        let s = dc;
        for (let n = 1; n <= v.H; n++) s += coef(n) * (kind === 'sin' ? Math.sin(TWO_PI * n * v.f0 * t) : Math.cos(TWO_PI * n * v.f0 * t));
        return s;
      });
      const out = [
        { l: 'DC component', v: dc, unit: '' },
        { l: 'Fundamental amplitude (peak)', v: c1, unit: '', hi: 1 },
        { l: 'RMS of the full waveform', v: Math.sqrt(rms2), unit: '', hi: 1 },
        { l: 'RMS of the fundamental alone', v: c1 / Math.SQRT2, unit: '' }
      ];
      if (isFinite(thd)) out.push({ l: 'Total harmonic distortion of the ideal waveform', v: 100 * thd, unit: '%', hi: 1 });
      return { out: out, html: tbl(['Harmonic n', 'Frequency', 'Amplitude (peak)', 'Relative to the fundamental'], rows, 1),
        diagram: { xs: xs, line: 1, xlabel: 'Time', xq: 't', series: [{ name: 'Sum of the first ' + v.H + ' harmonics', unit: '', ys: ys }] } };
    },
    formula:
      '<div class="eq">Square: x(t) = (4A/π)·Σ<sub>n odd</sub> sin(nω₀t)/n</div>' +
      '<div class="eq">Triangle: x(t) = (8A/π²)·Σ<sub>n odd</sub> (−1)<sup>(n−1)/2</sup>·sin(nω₀t)/n²</div>' +
      '<div class="eq">Sawtooth: x(t) = (2A/π)·Σ<sub>n≥1</sub> (−1)<sup>n+1</sup>·sin(nω₀t)/n</div>' +
      '<div class="eq">Pulse train, duty D: x(t) = A·D + Σ<sub>n≥1</sub> (2A/(nπ))·sin(nπD)·cos(nω₀t)</div>' +
      '<p>RMS values: square A, triangle and sawtooth A/√3, pulse train A√D. THD here is the RMS of all harmonics above the first divided by the RMS of the fundamental. The overshoot near the jumps of the partial sum is the Gibbs phenomenon, about 9% of the jump however many terms are used.</p>'
  });

  add({
    id: 'sg-rms', cat: SG,
    title: 'RMS, average, and crest factor of waveforms',
    desc: 'Peak-to-peak, RMS, rectified average, crest factor, and form factor for common waveform shapes.',
    keys: 'rms root mean square average peak crest factor form factor sine square triangle rectified',
    inputs: [
      { k: 'wave', label: 'Waveform', options: [['sine', 'Sine'], ['full', 'Full-wave rectified sine'], ['half', 'Half-wave rectified sine'], ['sq', 'Square (±peak)'], ['tri', 'Triangle or sawtooth (±peak)'], ['pulse', 'Pulse train (0 to peak)']] },
      { k: 'vp', label: 'Peak value', q: 'V', d: 1 },
      { k: 'D', label: 'Duty cycle', d: 25, unit: '%', show: function (v) { return v.wave === 'pulse'; } }
    ],
    compute: function (v) {
      const p = Math.abs(v.vp), D = v.D / 100;
      if (!(p > 0)) return { warn: 'The peak value must not be zero.' };
      if (v.wave === 'pulse' && !(D > 0 && D <= 1)) return { warn: 'The duty cycle must be above 0 and no more than 100%.' };
      const T = { sine: [p / Math.SQRT2, 2 * p / Math.PI, 0, 2 * p], full: [p / Math.SQRT2, 2 * p / Math.PI, 2 * p / Math.PI, p],
        half: [p / 2, p / Math.PI, p / Math.PI, p], sq: [p, p, 0, 2 * p], tri: [p / Math.sqrt(3), p / 2, 0, 2 * p], pulse: [p * Math.sqrt(D), p * D, p * D, p] }[v.wave];
      return { out: [
        { l: 'Peak-to-peak', v: T[3], q: 'V' },
        { l: 'RMS', v: T[0], q: 'V', hi: 1 },
        { l: 'Average of the absolute value', v: T[1], q: 'V', hi: 1 },
        { l: 'DC (mean) value', v: T[2], q: 'V' },
        { l: 'AC-coupled RMS', v: Math.sqrt(Math.max(T[0] * T[0] - T[2] * T[2], 0)), q: 'V' },
        { l: 'Crest factor (peak / RMS)', v: p / T[0], unit: '', hi: 1 },
        { l: 'Form factor (RMS / average)', v: T[0] / T[1], unit: '' }
      ] };
    },
    formula:
      '<div class="eq">V<sub>rms</sub> = √[(1/T)·∫v²dt], V<sub>avg</sub> = (1/T)·∫|v|dt</div>' +
      '<div class="eq">Sine: V<sub>rms</sub> = V<sub>p</sub>/√2 = 0.7071V<sub>p</sub>, V<sub>avg</sub> = 2V<sub>p</sub>/π = 0.6366V<sub>p</sub></div>' +
      '<div class="eq">Half-wave rectified sine: V<sub>rms</sub> = V<sub>p</sub>/2, V<sub>avg</sub> = V<sub>p</sub>/π. Triangle: V<sub>rms</sub> = V<sub>p</sub>/√3. Pulse: V<sub>rms</sub> = V<sub>p</sub>√D</div>' +
      '<p>An average-responding meter scaled for sine waves multiplies the rectified average by 1.111 (the sine form factor), so it reads wrong on any other shape. The peak value entry works for current as well as voltage.</p>'
  });

  add({
    id: 'sg-thd', cat: SG,
    title: 'THD from harmonic amplitudes',
    desc: 'Total harmonic distortion and total RMS from a list of harmonic amplitudes.',
    keys: 'total harmonic distortion THD harmonics distortion power quality audio',
    inputs: [
      { k: 'h', label: 'Amplitudes of the fundamental, 2nd harmonic, 3rd harmonic, and so on (all in the same unit)', text: true, rows: 2, d: '1 0.1 0.05 0.02' }
    ],
    compute: function (v) {
      const h = EE.parseNums(v.h).map(Math.abs);
      if (h.length < 2 || h.some(function (x) { return !isFinite(x); })) return { warn: 'Enter the fundamental and at least one harmonic.' };
      if (!(h[0] > 0)) return { warn: 'The fundamental must be greater than zero.' };
      const hs = Math.sqrt(h.slice(1).reduce(function (a, x) { return a + x * x; }, 0)), tot = Math.hypot(h[0], hs);
      return { out: [
        { l: 'THD relative to the fundamental (THD-F)', v: 100 * hs / h[0], unit: '%', hi: 1 },
        { l: 'THD in dB', v: hs > 0 ? 20 * Math.log10(hs / h[0]) : -Infinity, unit: 'dB' },
        { l: 'THD relative to the total (THD-R)', v: 100 * hs / tot, unit: '%' },
        { l: 'Combined value of the harmonics', v: hs, unit: 'same unit' },
        { l: 'Total including the fundamental', v: tot, unit: 'same unit' },
        { l: 'Distortion factor (fundamental / total)', v: h[0] / tot, unit: '' }
      ].filter(function (o) { return isFinite(o.v); }) };
    },
    formula:
      '<div class="eq">THD<sub>F</sub> = √(V₂² + V₃² + V₄² + ...) / V₁, THD<sub>R</sub> = √(V₂² + V₃² + ...) / V<sub>total</sub></div>' +
      '<p>Enter all amplitudes as peak or all as RMS; the ratio is the same. Harmonics add as the root of the sum of squares because they are at different frequencies.</p>'
  });

  add({
    id: 'sg-quant', cat: SG,
    title: 'Quantization, SNR, and oversampling',
    desc: 'LSB size, quantization noise, ideal SNR and dynamic range for an N-bit converter, ENOB from a measured SINAD, and oversampling gain.',
    keys: 'ADC DAC resolution LSB quantization noise SNR ENOB SINAD dynamic range bits oversampling',
    inputs: [
      { k: 'N', label: 'Resolution', d: 12, unit: 'bits' },
      { k: 'vfs', label: 'Full-scale range', q: 'V', d: 3.3 },
      { k: 'osr', label: 'Oversampling ratio (1 for none)', d: 1, unit: '×' },
      { k: 'sinad', label: 'Measured SINAD (for ENOB)', d: 68, unit: 'dB' },
      { k: 'extra', label: 'Extra bits wanted from oversampling', d: 2, unit: 'bits' }
    ],
    compute: function (v) {
      if (!(v.N >= 1 && v.N <= 64 && v.vfs > 0 && v.osr >= 1)) return { warn: 'Resolution must be 1 to 64 bits, the range positive, and the oversampling ratio at least 1.' };
      const levels = Math.pow(2, v.N), lsb = v.vfs / levels, snr = 6.0206 * v.N + 1.7609, gain = 10 * Math.log10(v.osr);
      return { out: [
        { l: 'Number of levels (2ᴺ)', v: levels, unit: '' },
        { l: 'LSB size', v: lsb, q: 'V', hi: 1 },
        { l: 'Quantization noise (LSB/√12)', v: lsb / Math.sqrt(12), q: 'V' },
        { l: 'Largest quantization error (±LSB/2)', v: lsb / 2, q: 'V' },
        { l: 'Ideal SNR for a full-scale sine', v: snr, unit: 'dB', hi: 1 },
        { l: 'Dynamic range (20·log₁₀ 2ᴺ)', v: 6.0206 * v.N, unit: 'dB' },
        { l: 'SNR gain from oversampling', v: gain, unit: 'dB' },
        { l: 'Ideal SNR with oversampling', v: snr + gain, unit: 'dB' },
        { l: 'Bits gained by oversampling', v: 0.5 * Math.log2(v.osr), unit: 'bits' },
        { l: 'Effective number of bits from the measured SINAD', v: (v.sinad - 1.7609) / 6.0206, unit: 'bits', hi: 1 },
        { l: 'Oversampling ratio for the extra bits wanted (4ʷ)', v: Math.pow(4, v.extra), unit: '×' }
      ] };
    },
    formula:
      '<div class="eq">LSB = V<sub>FS</sub> / 2ᴺ, noise<sub>rms</sub> = LSB / √12</div>' +
      '<div class="eq">SNR = 6.02·N + 1.76 dB (full-scale sine, noise spread from 0 to f<sub>s</sub>/2)</div>' +
      '<div class="eq">ENOB = (SINAD − 1.76) / 6.02, oversampling gain = 10·log₁₀(OSR)</div>' +
      '<p>Oversampling and then filtering and decimating gains half a bit for each doubling of the sample rate, as long as the quantization noise is white (the input has at least an LSB or so of noise or dither). Noise shaping, as in a delta-sigma converter, gains more and is not modeled here.</p>'
  });

  add({
    id: 'sg-db', cat: SG,
    title: 'Decibel calculator',
    desc: 'Power and voltage ratios to dB, dBm to watts and volts, and the sum of several dB levels.',
    keys: 'decibel dB dBm dBV dBu power ratio voltage ratio gain attenuation log',
    inputs: [
      { k: 'pr', label: 'Power ratio P₂/P₁', d: 2, unit: '' },
      { k: 'vr', label: 'Voltage ratio V₂/V₁', d: 2, unit: '' },
      { k: 'db', label: 'A gain in dB to convert back to ratios', d: -3, unit: 'dB' },
      { k: 'dbm', label: 'Power level', d: 0, unit: 'dBm' },
      { k: 'z', label: 'System impedance', q: 'R', d: 50 },
      { k: 'lv', label: 'Levels in dB to add as uncorrelated powers', text: true, rows: 1, d: '90 90' }
    ],
    compute: function (v) {
      if (!(v.pr > 0 && v.vr > 0 && v.z > 0)) return { warn: 'Ratios and impedance must be greater than zero.' };
      const lv = EE.parseNums(v.lv).filter(isFinite), P = 1e-3 * Math.pow(10, v.dbm / 10), V = Math.sqrt(P * v.z);
      const out = [
        { l: 'Power ratio in dB (10·log₁₀)', v: 10 * Math.log10(v.pr), unit: 'dB', hi: 1 },
        { l: 'Voltage ratio in dB (20·log₁₀)', v: 20 * Math.log10(v.vr), unit: 'dB', hi: 1 },
        { l: 'Power ratio for the dB value', v: Math.pow(10, v.db / 10), unit: '' },
        { l: 'Voltage ratio for the dB value', v: Math.pow(10, v.db / 20), unit: '' },
        { l: 'Power for the dBm level', v: P, q: 'P', hi: 1 },
        { l: 'RMS voltage in the system impedance', v: V, q: 'V' },
        { l: 'Level in dBV', v: 20 * Math.log10(V), unit: 'dBV' },
        { l: 'Level in dBu (0 dBu = 0.7746 V)', v: 20 * Math.log10(V / 0.774597), unit: 'dBu' },
        { l: 'Level in dBW', v: v.dbm - 30, unit: 'dBW' }
      ];
      if (lv.length) out.push({ l: 'Sum of the listed levels', v: 10 * Math.log10(lv.reduce(function (a, x) { return a + Math.pow(10, x / 10); }, 0)), unit: 'dB', hi: 1 });
      return { out: out };
    },
    formula:
      '<div class="eq">dB = 10·log₁₀(P₂/P₁) = 20·log₁₀(V₂/V₁) for equal impedances</div>' +
      '<div class="eq">P = 1 mW × 10<sup>dBm/10</sup>, V<sub>rms</sub> = √(P·Z)</div>' +
      '<div class="eq">Sum of uncorrelated levels: L = 10·log₁₀(Σ 10<sup>Lᵢ/10</sup>)</div>' +
      '<p>Handy values: 3 dB is a power ratio of 2, 6 dB is a voltage ratio of 2, 10 dB is a power ratio of 10, and 20 dB is a voltage ratio of 10. Gains of cascaded stages add in dB. Two equal uncorrelated levels add to 3 dB more than either one.</p>'
  });

  // Roots of c[0]·x^d + c[1]·x^(d−1) + ... + c[d] by the Durand-Kerner method.
  function polyRoots(c) {
    c = c.slice();
    while (c.length && c[0] === 0) c.shift();
    const d = c.length - 1;
    if (d < 1) return [];
    const m = c.map(function (x) { return x / c[0]; });
    let r = [];
    for (let k = 0; k < d; k++) r.push(EE.cpolar(Math.pow(0.9, k) * (1 + Math.abs(m[d])), 23 + 360 * k / d + 7 * k));
    const pv = function (z) { let acc = EE.cx(1, 0); for (let k = 1; k <= d; k++) acc = EE.cadd(EE.cmul(acc, z), EE.cx(m[k], 0)); return acc; };
    for (let it = 0; it < 600; it++) {
      let delta = 0;
      r = r.map(function (z, i) {
        let den = EE.cx(1, 0);
        r.forEach(function (o, j) { if (j !== i) den = EE.cmul(den, EE.csub(z, o)); });
        if (EE.cabs(den) < 1e-300) return EE.cadd(z, EE.cx(1e-6, 1e-6));
        const step = EE.cdiv(pv(z), den);
        delta = Math.max(delta, EE.cabs(step));
        return EE.csub(z, step);
      });
      if (delta < 1e-14) break;
    }
    return r.map(function (z) { return EE.cx(Math.abs(z.re) < 1e-10 ? 0 : z.re, Math.abs(z.im) < 1e-10 ? 0 : z.im); });
  }
  EE.polyRoots = polyRoots;

  add({
    id: 'sg-zresp', cat: SG,
    title: 'Digital filter response from coefficients',
    desc: 'Frequency response, poles, zeros, and stability of a digital filter given its numerator and denominator coefficients.',
    keys: 'transfer function z-domain poles zeros frequency response stability difference equation IIR FIR',
    inputs: [
      { k: 'b', label: 'Numerator coefficients b₀ b₁ b₂ ... (powers of z⁻¹)', text: true, rows: 1, d: '0.5' },
      { k: 'a', label: 'Denominator coefficients a₀ a₁ a₂ ... (enter 1 for an FIR filter)', text: true, rows: 1, d: '1 -0.5' },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 1000 },
      { k: 'f', label: 'Frequency to evaluate', q: 'f', d: 100 }
    ],
    compute: function (v) {
      const b = EE.parseNums(v.b), a = EE.parseNums(v.a);
      if (!b.length || !a.length || b.concat(a).some(function (x) { return !isFinite(x); })) return { warn: 'Enter numbers for both coefficient lists.' };
      if (a[0] === 0) return { warn: 'a₀ must not be zero.' };
      if (b.every(function (x) { return x === 0; })) return { warn: 'At least one numerator coefficient must be nonzero.' };
      if (b.length > 41 || a.length > 41) return { warn: 'This tool handles up to 40th-order filters.' };
      if (!(v.fs > 0) || !(v.f >= 0 && v.f <= v.fs / 2)) return { warn: 'The frequency to evaluate must be between 0 and half the sample rate.' };
      const H = hAt(b, a, TWO_PI * v.f / v.fs);
      const trim = function (c) { c = c.slice(); while (c.length > 1 && c[c.length - 1] === 0) c.pop(); return c; };
      const poles = polyRoots(trim(a)), zeros = polyRoots(trim(b));
      const pm = poles.reduce(function (m, z) { return Math.max(m, EE.cabs(z)); }, 0);
      const fin = function (x) { return isFinite(x) ? x : NaN; };
      const dc = EE.cabs(hAt(b, a, 0)), ny = EE.cabs(hAt(b, a, Math.PI));
      const cz = function (z) { return fmt(z.re) + (z.im < 0 ? ' − j' : ' + j') + fmt(Math.abs(z.im)); };
      const rows = poles.map(function (z) { return ['Pole', cz(z), fmt(EE.cabs(z)), fmt(EE.carg(z)) + '°']; })
        .concat(zeros.map(function (z) { return ['Zero', cz(z), fmt(EE.cabs(z)), fmt(EE.carg(z)) + '°']; }));
      const out = [
        { l: 'Gain at the evaluated frequency', v: fin(EE.cabs(H)), unit: '', hi: 1 },
        { l: 'Gain at the evaluated frequency in dB', v: Math.max(dB(EE.cabs(H)), -240), unit: 'dB', hi: 1 },
        { l: 'Phase at the evaluated frequency', v: fin(EE.carg(H)), unit: '°' },
        { l: 'DC gain', v: fin(dc), unit: '' },
        { l: 'Gain at the Nyquist frequency', v: fin(ny), unit: '' },
        { l: 'Filter order', v: Math.max(trim(a).length, trim(b).length) - 1, unit: '' },
        { l: 'Largest pole radius', v: pm, unit: '' },
        { l: 'Stable', t: pm < 1 - 1e-9 ? 'Yes (all poles inside the unit circle)' : (poles.length ? 'No (a pole is on or outside the unit circle)' : 'Yes (FIR filter, no poles away from the origin)'), hi: 1 }
      ].filter(function (o) { return o.t !== undefined || isFinite(o.v); });
      return { out: out, diagram: respPlot(b, a, v.fs, false, 301), html: rows.length ? tbl(['Type', 'Location', 'Radius', 'Angle'], rows, 1) : '',
        note: 'Poles and zeros at the origin are not listed. The plot is clipped at −120 dB.' };
    },
    formula:
      '<div class="eq">H(z) = (b₀ + b₁z⁻¹ + b₂z⁻² + ...) / (a₀ + a₁z⁻¹ + a₂z⁻² + ...)</div>' +
      '<div class="eq">Frequency response: z = e<sup>jω</sup>, ω = 2πf/f<sub>s</sub></div>' +
      '<div class="eq">a₀y[n] = Σ b<sub>k</sub>x[n−k] − Σ<sub>k≥1</sub> a<sub>k</sub>y[n−k]</div>' +
      '<p>The filter is stable when every pole lies inside the unit circle. Poles and zeros are the roots of the denominator and numerator polynomials, found numerically (Durand-Kerner). Repeated roots are found less accurately than simple ones.</p>'
  });

  add({
    id: 'sg-energy', cat: SG,
    title: 'Energy, power, and statistics of a sequence',
    desc: 'Energy, average power, RMS, mean, variance, peak, and crest factor of a list of samples.',
    keys: 'signal energy power rms mean variance standard deviation crest factor samples',
    inputs: [
      { k: 'x', label: 'Samples separated by spaces or commas', text: true, rows: 3, d: '1 2 3 4' },
      { k: 'fs', label: 'Sample rate', q: 'f', d: 1 }
    ],
    compute: function (v) {
      const x = EE.parseNums(v.x), N = x.length;
      if (!N || x.some(function (s) { return !isFinite(s); })) return { warn: 'Enter at least one number.' };
      if (!(v.fs > 0)) return { warn: 'The sample rate must be positive.' };
      const E = x.reduce(function (a, s) { return a + s * s; }, 0), mean = x.reduce(function (a, s) { return a + s; }, 0) / N;
      const P = E / N, rms = Math.sqrt(P), pk = Math.max.apply(null, x.map(Math.abs)), varr = Math.max(P - mean * mean, 0);
      const out = [
        { l: 'Number of samples', v: N, unit: '' },
        { l: 'Energy (Σx²)', v: E, unit: '', hi: 1 },
        { l: 'Energy scaled by the sample period (Σx²/f<sub>s</sub>)', v: E / v.fs, unit: '' },
        { l: 'Average power (Σx²/N)', v: P, unit: '', hi: 1 },
        { l: 'RMS', v: rms, unit: '', hi: 1 },
        { l: 'Mean (DC value)', v: mean, unit: '' },
        { l: 'Variance (AC power)', v: varr, unit: '' },
        { l: 'Standard deviation (AC RMS)', v: Math.sqrt(varr), unit: '' },
        { l: 'Peak absolute value', v: pk, unit: '' },
        { l: 'Duration', v: N / v.fs, q: 't' }
      ];
      if (rms > 0) out.splice(9, 0, { l: 'Crest factor (peak / RMS)', v: pk / rms, unit: '' });
      return { out: out };
    },
    formula:
      '<div class="eq">E = Σ|x[n]|², P = E/N, x<sub>rms</sub> = √P</div>' +
      '<div class="eq">P = mean² + variance (DC power plus AC power)</div>' +
      '<p>The variance here is the population form (divide by N), which is the AC power of the sequence. Multiply Σx² by the sample period to approximate the continuous-time energy ∫x²dt.</p>'
  });

  // ================================================================== REFERENCE
  add({
    id: 'ref-laplace', cat: REF,
    title: 'Laplace transform pairs and properties',
    desc: 'Common one-sided Laplace transform pairs, properties, and the initial and final value theorems.',
    keys: 'laplace transform table s-domain pairs properties inverse partial fractions',
    html: function () {
      return '<h2>Transform pairs (t ≥ 0)</h2>' + tbl(['f(t)', 'F(s)'], [
        ['δ(t)', '1'], ['u(t)', '1/s'], ['t', '1/s²'], ['tⁿ', 'n!/s<sup>n+1</sup>'], ['e<sup>−at</sup>', '1/(s + a)'],
        ['t·e<sup>−at</sup>', '1/(s + a)²'], ['tⁿe<sup>−at</sup>', 'n!/(s + a)<sup>n+1</sup>'], ['1 − e<sup>−at</sup>', 'a/[s(s + a)]'],
        ['sin(ωt)', 'ω/(s² + ω²)'], ['cos(ωt)', 's/(s² + ω²)'],
        ['e<sup>−at</sup>sin(ωt)', 'ω/[(s + a)² + ω²]'], ['e<sup>−at</sup>cos(ωt)', '(s + a)/[(s + a)² + ω²]'],
        ['t·sin(ωt)', '2ωs/(s² + ω²)²'], ['t·cos(ωt)', '(s² − ω²)/(s² + ω²)²'],
        ['sinh(at)', 'a/(s² − a²)'], ['cosh(at)', 's/(s² − a²)'],
        ['(e<sup>−at</sup> − e<sup>−bt</sup>)/(b − a)', '1/[(s + a)(s + b)]']], 2) +
        '<h2>Properties</h2>' + tbl(['Property', 'Time domain', 's domain'], [
          ['Linearity', 'a·f(t) + b·g(t)', 'a·F(s) + b·G(s)'], ['Time shift', 'f(t − T)·u(t − T)', 'e<sup>−sT</sup>F(s)'],
          ['Frequency shift', 'e<sup>−at</sup>f(t)', 'F(s + a)'], ['Time scaling', 'f(at), a &gt; 0', '(1/a)·F(s/a)'],
          ['First derivative', "f'(t)", 's·F(s) − f(0⁻)'], ['Second derivative', "f''(t)", "s²F(s) − s·f(0⁻) − f'(0⁻)"],
          ['Integration', '∫₀ᵗ f(τ)dτ', 'F(s)/s'], ['Multiplication by t', 't·f(t)', '−dF(s)/ds'],
          ['Convolution', 'f(t) * g(t)', 'F(s)·G(s)'],
          ['Initial value', 'f(0⁺)', 'lim<sub>s→∞</sub> s·F(s)'], ['Final value', 'f(∞)', 'lim<sub>s→0</sub> s·F(s)']], 3) +
        '<h2>Circuit elements in the s domain</h2>' + tbl(['Element', 'Impedance', 'With an initial condition'], [
          ['Resistor', 'R', 'V = R·I'], ['Inductor', 'sL', 'V = sL·I − L·i(0⁻)'], ['Capacitor', '1/(sC)', 'V = I/(sC) + v(0⁻)/s']], 3) +
        '<p class="note">The final value theorem holds only when every pole of s·F(s) is in the left half plane.</p>';
    }
  });

  add({
    id: 'ref-fourier', cat: REF,
    title: 'Fourier transform pairs and properties',
    desc: 'Common continuous-time Fourier transform pairs and properties, in terms of angular frequency ω.',
    keys: 'fourier transform table pairs properties spectrum frequency domain sinc rect parseval',
    html: function () {
      return '<p>Convention: X(ω) = ∫x(t)e<sup>−jωt</sup>dt and x(t) = (1/2π)∫X(ω)e<sup>jωt</sup>dω. Here sinc(x) = sin(x)/x, and rect(t/τ) is 1 for |t| &lt; τ/2 and 0 elsewhere.</p>' +
        '<h2>Transform pairs</h2>' + tbl(['x(t)', 'X(ω)'], [
          ['δ(t)', '1'], ['1', '2πδ(ω)'], ['δ(t − t₀)', 'e<sup>−jωt₀</sup>'], ['e<sup>jω₀t</sup>', '2πδ(ω − ω₀)'],
          ['cos(ω₀t)', 'π[δ(ω − ω₀) + δ(ω + ω₀)]'], ['sin(ω₀t)', '(π/j)[δ(ω − ω₀) − δ(ω + ω₀)]'],
          ['u(t)', 'πδ(ω) + 1/(jω)'], ['sgn(t)', '2/(jω)'],
          ['e<sup>−at</sup>u(t), a &gt; 0', '1/(a + jω)'], ['t·e<sup>−at</sup>u(t), a &gt; 0', '1/(a + jω)²'], ['e<sup>−a|t|</sup>, a &gt; 0', '2a/(a² + ω²)'],
          ['rect(t/τ)', 'τ·sinc(ωτ/2)'], ['(W/π)·sinc(Wt)', 'rect(ω/2W)'],
          ['Triangle of height 1 and base 2τ', 'τ·sinc²(ωτ/2)'],
          ['e<sup>−t²/(2σ²)</sup>', 'σ√(2π)·e<sup>−σ²ω²/2</sup>'],
          ['Σδ(t − nT)', 'ω₀·Σδ(ω − kω₀), ω₀ = 2π/T']], 2) +
        '<h2>Properties</h2>' + tbl(['Property', 'Time domain', 'Frequency domain'], [
          ['Linearity', 'a·x(t) + b·y(t)', 'a·X(ω) + b·Y(ω)'], ['Time shift', 'x(t − t₀)', 'e<sup>−jωt₀</sup>X(ω)'],
          ['Frequency shift (modulation)', 'e<sup>jω₀t</sup>x(t)', 'X(ω − ω₀)'], ['Modulation by a cosine', 'x(t)cos(ω₀t)', '½[X(ω − ω₀) + X(ω + ω₀)]'],
          ['Time scaling', 'x(at)', '(1/|a|)·X(ω/a)'], ['Time reversal', 'x(−t)', 'X(−ω)'],
          ['Differentiation', 'dx/dt', 'jω·X(ω)'], ['Integration', '∫x(τ)dτ from −∞ to t', 'X(ω)/(jω) + πX(0)δ(ω)'],
          ['Convolution', 'x(t) * y(t)', 'X(ω)·Y(ω)'], ['Multiplication', 'x(t)·y(t)', '(1/2π)·X(ω) * Y(ω)'],
          ['Duality', 'X(t)', '2π·x(−ω)'], ['Parseval', '∫|x(t)|²dt', '(1/2π)∫|X(ω)|²dω']], 3) +
        '<p class="note">To use frequency in hertz, put ω = 2πf. In that form δ(ω) becomes δ(f)/(2π), so for example cos(2πf₀t) transforms to ½[δ(f − f₀) + δ(f + f₀)].</p>';
    }
  });

  add({
    id: 'ref-ztransform', cat: REF,
    title: 'z-transform pairs and properties',
    desc: 'Common z-transform pairs with regions of convergence, and the main properties.',
    keys: 'z transform table pairs properties region of convergence discrete time difference equation',
    html: function () {
      return '<p>Convention: X(z) = Σ x[n]z<sup>−n</sup>.</p><h2>Transform pairs</h2>' + tbl(['x[n]', 'X(z)', 'Region of convergence'], [
        ['δ[n]', '1', 'all z'], ['δ[n − k]', 'z<sup>−k</sup>', 'all z except 0 (k &gt; 0)'],
        ['u[n]', '1/(1 − z⁻¹)', '|z| &gt; 1'], ['n·u[n]', 'z⁻¹/(1 − z⁻¹)²', '|z| &gt; 1'],
        ['aⁿu[n]', '1/(1 − az⁻¹)', '|z| &gt; |a|'], ['−aⁿu[−n − 1]', '1/(1 − az⁻¹)', '|z| &lt; |a|'],
        ['n·aⁿu[n]', 'az⁻¹/(1 − az⁻¹)²', '|z| &gt; |a|'],
        ['cos(ω₀n)u[n]', '(1 − cos ω₀·z⁻¹)/(1 − 2cos ω₀·z⁻¹ + z⁻²)', '|z| &gt; 1'],
        ['sin(ω₀n)u[n]', 'sin ω₀·z⁻¹/(1 − 2cos ω₀·z⁻¹ + z⁻²)', '|z| &gt; 1'],
        ['rⁿcos(ω₀n)u[n]', '(1 − r·cos ω₀·z⁻¹)/(1 − 2r·cos ω₀·z⁻¹ + r²z⁻²)', '|z| &gt; r'],
        ['rⁿsin(ω₀n)u[n]', 'r·sin ω₀·z⁻¹/(1 − 2r·cos ω₀·z⁻¹ + r²z⁻²)', '|z| &gt; r']], 3) +
        '<h2>Properties</h2>' + tbl(['Property', 'Sequence', 'Transform'], [
          ['Linearity', 'a·x[n] + b·y[n]', 'a·X(z) + b·Y(z)'], ['Time shift', 'x[n − k]', 'z<sup>−k</sup>X(z)'],
          ['Scaling in z', 'aⁿx[n]', 'X(z/a)'], ['Time reversal', 'x[−n]', 'X(1/z)'],
          ['Multiplication by n', 'n·x[n]', '−z·dX(z)/dz'], ['Convolution', 'x[n] * y[n]', 'X(z)·Y(z)'],
          ['Initial value (causal x)', 'x[0]', 'lim<sub>z→∞</sub> X(z)'], ['Final value', 'x[∞]', 'lim<sub>z→1</sub> (1 − z⁻¹)X(z)']], 3) +
        '<p class="note">A causal system is stable when all its poles are inside the unit circle. The frequency response is X(z) on the unit circle, z = e<sup>jω</sup>. The final value theorem needs every pole of (1 − z⁻¹)X(z) to be inside the unit circle.</p>';
    }
  });

  add({
    id: 'ref-boolean', cat: REF,
    title: 'Boolean algebra laws',
    desc: "Identities, De Morgan's theorems, absorption, consensus, and the other laws used to simplify logic.",
    keys: 'boolean algebra identities de morgan absorption consensus distributive duality simplification',
    html: function () {
      return tbl(['Law', 'OR form', 'AND form'], [
        ['Identity', 'A + 0 = A', 'A·1 = A'], ['Null (domination)', 'A + 1 = 1', 'A·0 = 0'], ['Idempotent', 'A + A = A', 'A·A = A'],
        ['Complement', "A + A' = 1", "A·A' = 0"], ['Involution', "(A')' = A", ''],
        ['Commutative', 'A + B = B + A', 'AB = BA'], ['Associative', '(A + B) + C = A + (B + C)', '(AB)C = A(BC)'],
        ['Distributive', 'A + BC = (A + B)(A + C)', 'A(B + C) = AB + AC'],
        ["De Morgan", "(A + B)' = A'B'", "(AB)' = A' + B'"],
        ['Absorption', 'A + AB = A', 'A(A + B) = A'], ['Simplification', "A + A'B = A + B", "A(A' + B) = AB"],
        ['Combining (adjacency)', "AB + AB' = A", "(A + B)(A + B') = A"],
        ['Consensus', "AB + A'C + BC = AB + A'C", "(A + B)(A' + C)(B + C) = (A + B)(A' + C)"]], 3) +
        '<h2>XOR identities</h2>' + tbl(['Identity', ''], [
          ["A ⊕ B = A'B + AB'", ''], ["(A ⊕ B)' = AB + A'B' (XNOR)", ''], ['A ⊕ 0 = A', ''], ["A ⊕ 1 = A'", ''], ['A ⊕ A = 0', ''], ["A ⊕ A' = 1", ''],
          ['A ⊕ B = B ⊕ A, and (A ⊕ B) ⊕ C = A ⊕ (B ⊕ C)', '']], 2) +
        '<p class="note">Duality: swap AND with OR and 0 with 1 in any true identity and the result is also true. To complement an expression with De Morgan, swap AND with OR and complement every literal.</p>';
    }
  });

  add({
    id: 'ref-logic-levels', cat: REF,
    title: 'Logic family voltage levels',
    desc: 'Input and output voltage thresholds for 5 V TTL, 5 V CMOS, 3.3 V LVTTL, and 3.3 V LVCMOS.',
    keys: 'TTL CMOS LVTTL LVCMOS logic levels VIH VIL VOH VOL threshold 5V 3.3V interface level shift',
    html: function () {
      return tbl(['Family', 'Supply', 'V<sub>IL</sub> max', 'V<sub>IH</sub> min', 'V<sub>OL</sub> max', 'V<sub>OH</sub> min'], [
        ['TTL (standard 74 series)', '5 V', '0.8 V', '2.0 V', '0.4 V', '2.4 V'],
        ['CMOS (rule for 4000 and 74HC inputs)', '5 V', '1.5 V (0.3·V<sub>CC</sub>)', '3.5 V (0.7·V<sub>CC</sub>)', 'near 0 V at light load', 'near V<sub>CC</sub> at light load'],
        ['LVTTL', '3.3 V', '0.8 V', '2.0 V', '0.4 V', '2.4 V'],
        ['LVCMOS (3.3 V)', '3.3 V', '0.8 V', '2.0 V', '0.2 V at 100 µA', 'V<sub>CC</sub> − 0.2 V at 100 µA']], 1) +
        '<h2>What follows from the table</h2>' +
        '<p>A 3.3 V LVTTL or LVCMOS output (at least 2.4 V high) meets a 5 V TTL input threshold of 2.0 V, so 3.3 V logic can drive 5 V TTL-level inputs such as 74HCT parts directly.</p>' +
        '<p>A 3.3 V output does not reliably meet the 3.5 V high threshold of a 5 V CMOS (74HC) input. Use a 74HCT part or a level shifter.</p>' +
        '<p>A 5 V output must not drive a 3.3 V input unless that input is rated 5 V tolerant.</p>' +
        '<p class="note">Typical family values for study use. Real parts vary with supply voltage, load current, and temperature, so take design numbers from the datasheet. Families below 3.3 V are not listed here.</p>';
    }
  });
})();
