// Course and transfer planner: course list, GPA, Lone Star EE AS progress, and BYU / U of U transfer checks.
// What the student enters is kept in this browser only (localStorage key ee.planner). Nothing is sent anywhere.
//
// Requirement sources (retrieved 2026-12-16):
//   Lone Star College 2026-2027 Credit Catalog: Electrical Engineering AS (AS_EENG), Core Curriculum, GPA and repeat policies
//   BYU 2026-2027 catalog program 34594 and the ECE department flowchart; BYU transfer credit policy; BYU religion credit calculator
//   University of Utah ECE "Electrical Engineering Degree Requirements" checklist and 2026-2027 sample four-year plans
//   BYU course equivalencies come from js/planner-data.js (BYU Transfer Equivalency Search). U of U matches are this page's
//   own estimates by course content, because the U's equivalency guide could not be read automatically.
(function () {
  'use strict';
  const D = window.PLAN_DATA;
  const KEY = 'ee.planner';
  const LSC = new Map(D.lsc.map(function (c) { return [c[0], c[1]]; }));
  const LCR = new Map(D.lsc.map(function (c) { return [c[0], c[2]]; }));
  const WECM = new Set(D.lsc.filter(function (c) { return c[3] === 'w'; }).map(function (c) { return c[0]; })); // workforce courses
  const app = document.getElementById('view');
  const sumEl = document.getElementById('sum');
  const tabsEl = document.getElementById('tabs');

  const esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  const fmt = function (x, d) { return x == null || isNaN(x) ? '–' : (+x).toFixed(d == null ? 2 : d); };
  const crs = function (x) { return (Math.round(x * 10) / 10).toString(); };

  // ---------- grades ----------
  const PTS = { 'A': 4, 'A-': 3.7, 'B+': 3.3, 'B': 3, 'B-': 2.7, 'C+': 2.3, 'C': 2, 'C-': 1.7, 'D+': 1.3, 'D': 1, 'D-': 0.7, 'F': 0 };
  const GRADES = [['A', 'A'], ['A-', 'A−'], ['B+', 'B+'], ['B', 'B'], ['B-', 'B−'], ['C+', 'C+'], ['C', 'C'], ['C-', 'C−'],
    ['D+', 'D+'], ['D', 'D'], ['D-', 'D−'], ['F', 'F'], ['P', 'Pass (P)'], ['CR', 'Credit (CR)'], ['W', 'Withdrew (W)'],
    ['I', 'Incomplete (I)'], ['IP', 'In progress'], ['PL', 'Planned']];
  const GLABEL = {}; GRADES.forEach(function (g) { GLABEL[g[0]] = g[1]; });
  const SOURCES = [['LSC', 'Lone Star'], ['DC', 'Lone Star dual credit (in high school)'], ['OT', 'Another college'], ['EX', 'AP or exam credit']];
  const SLABEL = {}; SOURCES.forEach(function (s) { SLABEL[s[0]] = s[1]; });
  const isGpa = function (g) { return Object.prototype.hasOwnProperty.call(PTS, g); };
  const passed = function (g) { return (isGpa(g) && g !== 'F') || g === 'P' || g === 'CR'; };
  function meets(g, min) {
    if (!passed(g)) return false;
    if (!min || !isGpa(g)) return true;
    return PTS[g] >= PTS[min] - 1e-9;
  }
  const college = function (code) { return !/ 0\d{3}/.test(code); }; // 0xxx courses are developmental

  // ---------- state ----------
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.courses)) { s.schools = s.schools || []; return s; }
    } catch (e) { /* ignore */ }
    return null;
  }
  let S = load() || { v: 1, courses: [], schools: [] };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('This browser would not save the list (storage is full or blocked).'); } }
  const uid = function () { return Math.random().toString(36).slice(2, 10); };

  function normCode(s) {
    const m = String(s || '').toUpperCase().match(/\b([A-Z]{2,5})\s*-?\s*(\d{4})[A-Z]?\b/);
    return m ? m[1] + ' ' + m[2] : String(s || '').toUpperCase().replace(/\s+/g, ' ').trim();
  }
  function crGuess(code) { // catalog credits, else Texas numbering (2nd digit = credit hours)
    if (LCR.get(code) != null) return LCR.get(code);
    const m = / \d(\d)\d\d$/.exec(code); return m ? +m[1] : 3;
  }

  const SEAS = { Spring: 1, Summer: 2, Fall: 3 };
  function termKey(t) { const m = /^(Spring|Summer|Fall) (\d{4})$/.exec(t || ''); return m ? +m[2] * 10 + SEAS[m[1]] : (t ? 99990 : 0); }
  function nowTerm() { const d = new Date(), mo = d.getMonth() + 1; return (mo <= 5 ? 'Spring ' : mo <= 7 ? 'Summer ' : 'Fall ') + d.getFullYear(); }
  function termOptions(sel) {
    const y = new Date().getFullYear(), out = ['<option value=""' + (sel ? '' : ' selected') + '>No term</option>'];
    const set = new Set();
    for (let yr = y - 5; yr <= y + 4; yr++) ['Spring', 'Summer', 'Fall'].forEach(function (s) { set.add(s + ' ' + yr); });
    S.courses.forEach(function (c) { if (c.term) set.add(c.term); });
    if (sel) set.add(sel);
    Array.from(set).sort(function (a, b) { return termKey(a) - termKey(b); }).forEach(function (t) {
      out.push('<option' + (t === sel ? ' selected' : '') + '>' + esc(t) + '</option>');
    });
    return out.join('');
  }
  function opts(list, sel) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }

  // ---------- course lookups ----------
  function attempts(code) { return S.courses.filter(function (c) { return c.code === code; }); }
  function score(c) { return passed(c.grade) ? 10 + (isGpa(c.grade) ? PTS[c.grade] : 2) : c.grade === 'IP' ? 5 : c.grade === 'PL' ? 4 : 0; }
  function bestOf(list) { let b = null; list.forEach(function (c) { if (!b || score(c) > score(b)) b = c; }); return b; }
  function best(code) { return bestOf(attempts(code)); }
  function uniqueBest() {
    const m = new Map();
    S.courses.forEach(function (c) { const o = m.get(c.code); if (!o || score(c) > score(o)) m.set(c.code, c); });
    return Array.from(m.values());
  }
  function donePassed() { return uniqueBest().filter(function (c) { return passed(c.grade) && college(c.code); }); }

  // A requirement alternative is 'A' or 'A+B' (all parts needed). Rank: done 4, ip 3, pl 2, low 1, none 0.
  const RANK = { done: 4, ip: 3, pl: 2, low: 1, none: 0 };
  function partState(code, min) {
    const b = best(code);
    if (!b) return { st: 'none' };
    if (passed(b.grade)) return meets(b.grade, min) ? { st: 'done', c: b } : { st: 'low', c: b };
    if (b.grade === 'IP') return { st: 'ip', c: b };
    if (b.grade === 'PL') return { st: 'pl', c: b };
    return { st: 'none', c: b };
  }
  function altState(alt, min) {
    const parts = alt.split('+').map(function (p) { return p.trim(); });
    let worst = 'done'; const cs = [];
    parts.forEach(function (p) { const s = partState(p, min); if (s.c) cs.push(s.c); if (RANK[s.st] < RANK[worst]) worst = s.st; });
    return { st: worst, parts: parts, cs: cs };
  }
  function bestAlt(alts, min) {
    let b = null;
    (alts || []).forEach(function (a) { const s = altState(a, min); if (!b || RANK[s.st] > RANK[b.st]) b = s; });
    return b || { st: 'none', parts: [], cs: [] };
  }

  // ---------- Texas Core and Lone Star EE AS ----------
  const CORE_ORDER = ['10', '20', '30', '40', '50', '60', '70', '80'];
  const coreSets = {}; Object.keys(D.core).forEach(function (k) { coreSets[k] = new Set(D.core[k][2]); });
  function coreCats(code) { return CORE_ORDER.filter(function (k) { return coreSets[k].has(code); }); }
  function coreAlloc() {
    const done = donePassed();
    const used = new Map(), res = {};
    Object.keys(D.core).forEach(function (k) { res[k] = { need: D.core[k][1], have: 0, list: [] }; });
    CORE_ORDER.forEach(function (k) {
      done.forEach(function (c) {
        if (res[k].have >= res[k].need || used.has(c.code) || !coreSets[k].has(c.code)) return;
        used.set(c.code, k); res[k].list.push(c); res[k].have += c.cr;
      });
    });
    const over = Math.max(0, res['30'].have - 6); // extra science hours go to the Component Area Option
    res['90'].have += over; res['90'].from30 = over;
    done.forEach(function (c) {
      if (res['90'].have >= res['90'].need || used.has(c.code) || !coreSets['90'].has(c.code)) return;
      used.set(c.code, '90'); res['90'].list.push(c); res['90'].have += c.cr;
    });
    let tot = 0; Object.keys(res).forEach(function (k) { tot += Math.min(res[k].have, res[k].need); });
    return { res: res, used: used, tot: tot };
  }

  const AS_NAMED = [
    { a: ['MATH 2413'], t: 'Calculus I', cr: 4 }, { a: ['MATH 2414'], t: 'Calculus II', cr: 4 },
    { a: ['MATH 2415'], t: 'Calculus III', cr: 4 }, { a: ['MATH 2320'], t: 'Differential Equations', cr: 3 },
    { a: ['MATH 2318'], t: 'Linear Algebra', cr: 3 }, { a: ['PHYS 2425'], t: 'University Physics I', cr: 4 },
    { a: ['PHYS 2426'], t: 'University Physics II', cr: 4 }, { a: ['CHEM 1411'], t: 'General Chemistry I', cr: 4 },
    { a: ['ENGL 1301'], t: 'Composition I', cr: 3 }, { a: ['ENGR 1201'], t: 'Introduction to Engineering', cr: 2 },
    { a: ['ENGR 2304'], t: 'Programming for Engineers', cr: 3 }, { a: ['ENGR 2406'], t: 'Introduction to Digital Systems', cr: 4 },
    { a: ['ENGR 2305+ENGR 2105', 'ENGR 2405'], t: 'Electric Circuits I, lecture and lab', cr: 4 }
  ];
  const ENGR_ELECT = ['ENGR 1201', 'ENGR 1304', 'ENGR 2105', 'ENGR 2301', 'ENGR 2302', 'ENGR 2304', 'ENGR 2305', 'ENGR 2308', 'ENGR 2332', 'ENGR 2334', 'ENGR 2405', 'ENGR 2406'];
  function asProgress() {
    const used = new Set(); let hrs = 0;
    const rows = AS_NAMED.map(function (r) {
      const s = bestAlt(r.a);
      if (s.st === 'done') { s.parts.forEach(function (p) { used.add(p); }); hrs += r.cr; }
      return { r: r, s: s };
    });
    const named = new Set();
    AS_NAMED.forEach(function (r) { r.a.forEach(function (a) { a.split('+').forEach(function (p) { named.add(p); }); }); });
    const pool = donePassed().filter(function (c) { return !used.has(c.code) && !named.has(c.code); });
    const pend = uniqueBest().filter(function (c) { return (c.grade === 'IP' || c.grade === 'PL') && !named.has(c.code); });
    const isCore = function (c) { return coreCats(c.code).length || coreSets['90'].has(c.code); };
    function fill(need, test) {
      const got = []; let h = 0;
      pool.forEach(function (c) { if (h >= need || used.has(c.code) || !test(c)) return; used.add(c.code); got.push(c); h += c.cr; });
      return { got: got, h: Math.min(h, need), need: need, pend: pend.filter(test) };
    }
    const educ = Object.assign({ t: 'EDUC 1300 Learning Framework, or 3 hours of any academic transfer course', n: 'First-time-in-college students take EDUC 1300.' },
      fill(3, function (c) { return c.code === 'EDUC 1300'; }));
    const slots = [
      Object.assign({ t: 'Remaining Texas Core courses', n: 'Any courses from the Core lists not counted above.' }, fill(6, isCore)),
      Object.assign({ t: 'Engineering elective or remaining Core', n: 'From ' + ENGR_ELECT.join(', ') + ', or Core courses.' }, fill(5, function (c) { return ENGR_ELECT.indexOf(c.code) >= 0 || isCore(c); })),
      educ
    ];
    if (educ.h < 3) { const extra = fill(3 - educ.h, function (c) { return !WECM.has(c.code); }); educ.got = educ.got.concat(extra.got); educ.h += extra.h; }
    slots.forEach(function (s) { hrs += s.h; });
    return { rows: rows, slots: slots, hrs: Math.min(hrs, 60) };
  }

  // ---------- BYU ----------
  const BYU_REQ = [
    { g: 'Math and science', rows: [
      { c: 'MATH 112', t: 'Calculus 1', cr: 4, byu: ['MATH 112'], lsc: ['MATH 2413'] },
      { c: 'MATH 113', t: 'Calculus 2', cr: 4, byu: ['MATH 113'], lsc: ['MATH 2414'] },
      { c: 'MATH 213 and 215', t: 'Elementary and Computational Linear Algebra', cr: 3, byu: ['MATH 213', 'MATH 215'], all: true, lsc: ['MATH 2318'] },
      { c: 'MATH 314', t: 'Calculus of Several Variables', cr: 3, byu: ['MATH 314'], lsc: ['MATH 2415'] },
      { c: 'MATH 334', t: 'Ordinary Differential Equations', cr: 3, byu: ['MATH 334'], lsc: ['MATH 2320'] },
      { c: 'PHSCS 121', t: 'Introduction to Newtonian Mechanics', cr: 3, byu: ['PHSCS 121'], lsc: ['PHYS 2425'] },
      { c: 'PHSCS 220', t: 'Introduction to Electricity and Magnetism', cr: 3, byu: ['PHSCS 220'], lsc: ['PHYS 2426'] },
      { c: 'CHEM 105 or 111', t: 'General College Chemistry 1 or Principles of Chemistry 1', cr: 4, byu: ['CHEM 105', 'CHEM 111'], lsc: ['CHEM 1411'] },
      { c: 'STAT 201', t: 'Statistics for Engineers and Scientists', cr: 3, byu: ['STAT 201'], lsc: [], n: 'MATH 1342 transfers as STAT 105, which is a different course.' }
    ] },
    { g: 'Computing', rows: [
      { c: 'C S 111', t: 'Introduction to Computer Science', cr: 3, byu: ['C S 111'], lsc: ['COSC 1436', 'ENGR 2304'] },
      { c: 'C S 235', t: 'Data Structures and Algorithms', cr: 3, byu: ['C S 235'], lsc: ['COSC 2436'] }
    ] },
    { g: 'Electrical and computer engineering', rows: [
      { c: 'EC EN 191', t: 'New Student Seminar', cr: 0.5, lsc: [] },
      { c: 'EC EN 192', t: 'Freshman Project', cr: 1, lsc: [] },
      { c: 'EC EN 240', t: 'Circuit Analysis and Laboratory', cr: 4, byu: ['EC EN 240'], lsc: ['ENGR 2305+ENGR 2105', 'ENGR 2405'], n: 'BYU needs a B average in MATH 113, PHSCS 121 and C S 111 before this course.' },
      { c: 'EC EN 224 and 225', t: 'Introduction to Computer Systems and lab', cr: 4, lsc: [] },
      { c: 'EC EN 330', t: 'Introduction to Embedded System Programming', cr: 4, lsc: [] },
      { c: 'EC EN 340', t: 'Electronic Circuit Design 1', cr: 4, lsc: [] },
      { c: 'EC EN 380', t: 'Signals and Systems', cr: 4, lsc: [] },
      { c: 'EC EN 391', t: 'Junior Seminar', cr: 0.5, lsc: [] },
      { c: 'EC EN 390', t: 'Junior Team Design Project', cr: 3, lsc: [] },
      { c: 'EC EN 360', t: 'Electromagnetic Fields and Waves', cr: 4, lsc: [] },
      { c: 'EC EN 475 and 476', t: 'Capstone Design 1 and 2', cr: 6, lsc: [] }
    ] },
    { g: 'Writing and electives', rows: [
      { c: 'WRTG 312 or 316', t: 'Persuasive Writing or Technical Communication', cr: 3, lsc: [] },
      { c: '', t: 'EE advanced core electives (from microelectronics, signals and systems, electromagnetics)', cr: 8, lsc: [] },
      { c: '', t: 'Technical electives', cr: 8, lsc: ['ENGR 2406'], review: true, n: 'ENGR 2406 covers material close to EC EN 320 Fundamentals of Digital Systems, a technical elective. Ask the department.' }
    ] }
  ];
  const BYU_GE = ['First-Year Writing', 'American Heritage', 'Global and Cultural Awareness', 'Quantitative Reasoning', 'Languages of Learning',
    'Civilization 1', 'Civilization 2', 'Arts', 'Letters', 'Biological Science', 'Physical Science', 'Social Science'];
  function byuOf(code) { return D.byu[code] || null; }
  function byuText(code) {
    if (!college(code)) return 'Developmental course; does not transfer';
    const b = byuOf(code);
    if (!b) return WECM.has(code) ? 'Workforce course; usually does not transfer' : 'Not evaluated by BYU yet';
    if (!b[3]) return 'Not accepted';
    const ge = Array.from(new Set(b[4].map(function (g) { return g[0]; })));
    if (b[2] && !/^G E /.test(b[2])) return b[2] + (ge.length ? ' · GE: ' + ge.join(', ') : '');
    return ge.length ? 'GE credit: ' + ge.join(', ') : 'Elective credit';
  }
  function byuMaps() { // BYU course -> record, for C- or better (have) and for in-progress or planned (soon)
    const have = {}, soon = {};
    uniqueBest().forEach(function (c) {
      const b = byuOf(c.code);
      if (!b || !b[2] || !b[3] || !college(c.code)) return;
      if (meets(c.grade, 'C-')) have[b[2]] = c;
      else if (c.grade === 'IP' || c.grade === 'PL') soon[b[2]] = c;
    });
    return { have: have, soon: soon };
  }
  function byuRow(r, M) {
    const list = r.byu || [];
    const test = function (m) { return list.length && (r.all ? list.every(function (b) { return m[b]; }) : list.some(function (b) { return m[b]; })); };
    if (test(M.have)) {
      const cs = list.map(function (b) { return M.have[b]; }).filter(Boolean);
      return { st: 'done', msg: 'Transfers as ' + list.filter(function (b) { return M.have[b]; }).join(' and ') + ' (' + cs.map(function (c) { return c.code + ', ' + GLABEL[c.grade]; }).join('; ') + ')' };
    }
    const merged = Object.assign({}, M.have, M.soon);
    if (test(merged)) {
      const c = list.map(function (b) { return M.soon[b]; }).filter(Boolean)[0];
      return { st: c && c.grade === 'PL' ? 'pl' : 'ip', msg: (c ? c.code : '') + ' will transfer as ' + list.join(' and ') + ' with a C− or better' };
    }
    if (!r.lsc.length) return { st: 'byu', msg: 'Take at BYU' };
    const s = bestAlt(r.lsc, 'C-');
    const why = function (codes) {
      return codes.map(function (p) {
        const b = byuOf(p);
        return p + (!b ? ' has not been evaluated by BYU' : b[2] ? ' transfers as ' + b[2] : ' transfers as elective credit only');
      }).join('; ');
    };
    if (s.st === 'done') return { st: 'review', msg: 'Taken. ' + why(s.parts) + '. Ask the department to review it' + (byuOf(s.parts[0]) ? '' : ' (send the syllabus to transfer@byu.edu)') + '.' };
    if (s.st === 'low') return { st: 'low', msg: 'Grade below C−: BYU gives elective credit only.' };
    if (s.st === 'ip' || s.st === 'pl') return { st: s.st, msg: s.parts.join(' + ') + (s.st === 'ip' ? ' in progress. ' : ' planned. ') + why(s.parts) + '.' };
    const off = r.lsc.find(function (a) { return a.split('+').every(function (p) { const b = byuOf(p); return b && list.indexOf(b[2]) >= 0; }); });
    if (off) return { st: 'none', msg: 'Take ' + off.replace('+', ' and ') + ' at Lone Star (official BYU match)' };
    if (r.review) return { st: 'none', msg: 'Can take ' + r.lsc[0] + ' at Lone Star; counts only if the department approves' };
    return { st: 'none', msg: 'Lone Star option: ' + r.lsc.map(function (a) { return a.replace('+', ' and '); }).join(' or ') + '. ' + why(r.lsc[0].split('+')) + ', so the department decides.' };
  }
  function byuGe() {
    const rows = {};
    BYU_GE.forEach(function (a) { rows[a] = { have: [], soon: [] }; });
    const ah = []; // American Heritage group ids per course
    uniqueBest().forEach(function (c) {
      const b = byuOf(c.code);
      if (!b || !b[3] || !college(c.code)) return;
      const ok = meets(c.grade, 'C-'), pend = c.grade === 'IP' || c.grade === 'PL';
      if (!ok && !pend) return;
      const seen = new Set();
      b[4].forEach(function (g) {
        if (g[0] === 'American Heritage') { ah.push({ c: c, id: g[1], ok: ok }); return; }
        if (seen.has(g[0])) return; seen.add(g[0]);
        rows[g[0]][ok ? 'have' : 'soon'].push(c);
      });
    });
    // BYU's two-course American Heritage options: any two of groups 10 (economics), 62 (HIST 220), 63 (POLI 110);
    // or two courses in the same pair group (13, 82, 85, 90).
    function ahMet(useAll) {
      const L = ah.filter(function (x) { return useAll || x.ok; });
      const PAIR = [13, 82, 85, 90];
      for (let i = 0; i < PAIR.length; i++) {
        const cs = new Set(L.filter(function (x) { return x.id === PAIR[i]; }).map(function (x) { return x.c.code; }));
        if (cs.size >= 2) return Array.from(cs);
      }
      const byG = {};
      L.forEach(function (x) { if ([10, 62, 63].indexOf(x.id) >= 0 && !byG[x.id]) byG[x.id] = x.c.code; });
      const ks = Object.keys(byG);
      if (ks.length >= 2) { const a = byG[ks[0]], b = byG[ks[1]]; if (a !== b) return [a, b]; }
      return null;
    }
    const m1 = ahMet(false), m2 = ahMet(true);
    rows['American Heritage'] = {
      have: m1 ? m1.map(best) : [], soon: !m1 && m2 ? m2.map(best) : [],
      part: Array.from(new Set(ah.map(function (x) { return x.c.code; }))),
      n: 'Lone Star pairs that work: HIST 1301 with GOVT 2305, ECON 2301 or ECON 2302; HIST 1302 with GOVT 2305; or GOVT 2305 with ECON 2301 or 2302.'
    };
    return rows;
  }
  function religionNeed() {
    const h = donePassed().filter(function (c) { return c.src !== 'DC' && c.src !== 'EX'; }).reduce(function (a, c) { return a + c.cr; }, 0);
    return { h: h, need: h >= 60 ? 8 : h >= 30 ? 12 : 14 };
  }

  // ---------- University of Utah ----------
  // Likely U of U matches by course content. These are estimates, not the U's official equivalencies.
  const UU = {
    'MATH 2413': ['MATH 1210', 'QL'], 'MATH 2414': ['MATH 1220', 'QL'], 'MATH 2415': ['MATH 2210', 'QL'],
    'MATH 2318': ['MATH 2270'], 'MATH 2320': ['MATH 2280'], 'MATH 1314': ['MATH 1050', 'QL'], 'MATH 1316': ['MATH 1060', 'QL'],
    'MATH 2412': ['MATH 1050 and 1060', 'QL'], 'MATH 1342': ['MATH 1040', 'QL'],
    'PHYS 2425': ['PHYS 2210', 'PS'], 'PHYS 2426': ['PHYS 2220', 'PS'], 'CHEM 1411': ['CHEM 1210', 'PS'], 'CHEM 1412': ['CHEM 1220', 'PS'],
    'BIOL 1406': ['BIOL 1610', 'LS'], 'BIOL 1407': ['BIOL 1620', 'LS'],
    'ENGL 1301': ['WRTG 1010', 'WR1'], 'ENGL 1302': ['WRTG 2010', 'WR2'], 'SPCH 1315': ['COMM 1020'],
    'COSC 1436': ['CS 1400'], 'COSC 1437': ['CS 1410'],
    'HIST 1301': ['HIST 1700', 'AI'], 'HIST 1302': ['HIST 1700', 'AI'], 'GOVT 2305': ['POLS 1100', 'AI'],
    'ECON 2301': ['ECON 2020', 'BF'], 'ECON 2302': ['ECON 2010', 'BF'], 'PSYC 2301': ['PSYC 1010', 'BF'], 'SOCI 1301': ['SOC 1010', 'BF']
  };
  const UU_ASK = { 'ENGR 2305': 'ECE 1220 or 1230 (ask ECE)', 'ENGR 2105': 'ECE 1235 (ask ECE)', 'ENGR 2405': 'ECE 1220 or 1230/1235 (ask ECE)', 'ENGR 2304': 'CS 1400 (ask CS)', 'ENGR 2406': 'Elective (ask ECE)', 'PHIL 2306': 'Ethics requirement (ask ECE)' };
  function uuTag(code) {
    if (UU[code] && UU[code][1]) return UU[code][1];
    const k = coreCats(code);
    if (k.indexOf('40') >= 0) return 'HF';
    if (k.indexOf('50') >= 0) return 'FF';
    if (k.indexOf('80') >= 0) return 'BF';
    if (k.indexOf('30') >= 0) return /^BIOL/.test(code) ? 'LS' : 'PS';
    return '';
  }
  function uuText(code) {
    if (!college(code)) return 'Developmental course; does not transfer';
    if (UU[code]) return UU[code][0] + (UU[code][1] ? ' · ' + UU[code][1] : '');
    if (UU_ASK[code]) return UU_ASK[code];
    if (WECM.has(code)) return 'Workforce course; usually does not transfer';
    const t = uuTag(code);
    return t ? 'General education ' + t + ' (likely)' : 'Elective credit (likely)';
  }
  const UU_REQ = [
    { g: 'Math (C or better)', rows: [
      { c: 'MATH 1210', t: 'Calculus I', cr: 4, lsc: ['MATH 2413'], min: 'C' },
      { c: 'MATH 1220', t: 'Calculus II', cr: 4, lsc: ['MATH 2414'], min: 'C' },
      { c: 'MATH 2210', t: 'Calculus III', cr: 3, lsc: ['MATH 2415'], min: 'C' },
      { c: 'MATH 2270 and 2280', t: 'Linear Algebra and Differential Equations (or MATH 2250)', cr: 8, lsc: ['MATH 2318+MATH 2320'], min: 'C', n: 'The Lone Star courses are 3 credits each and the U courses are 4, so ask the math department how they count.' }
    ] },
    { g: 'Physics, statistics and math/science (C− or better)', rows: [
      { c: 'PHYS 2210', t: 'Physics for Scientists and Engineers I', cr: 4, lsc: ['PHYS 2425'], min: 'C-' },
      { c: 'PHYS 2220', t: 'Physics for Scientists and Engineers II', cr: 4, lsc: ['PHYS 2426'], min: 'C-' },
      { c: 'ECE 3530 or CS 3130', t: 'Engineering Probability and Statistics', cr: 3, lsc: [] },
      { c: '', t: 'More math or science to reach 30 math/science credits', cr: '0–7', lsc: ['CHEM 1411', 'CHEM 1412', 'BIOL 1406'], n: 'BIOL, CHEM, MATH or PHYS courses at the MATH 1210 level or higher, or a life science course.' }
    ] },
    { g: 'Programming (C− or better)', rows: [
      { c: 'CS 1400', t: 'Introduction to Programming', cr: 4, lsc: ['COSC 1436', 'ENGR 2304'], askAlt: ['ENGR 2304'], min: 'C-', n: 'COSC 1436 is the usual match; ask CS whether ENGR 2304 counts.' },
      { c: 'CS 1410', t: 'Object-Oriented Programming', cr: 4, lsc: ['COSC 1437'], min: 'C-', n: 'CS 1420 (accelerated) can replace both.' }
    ] },
    { g: 'ECE core (C− or better)', rows: [
      { c: 'ECE 1220', t: 'Introduction to Circuits', cr: 3, lsc: ['ENGR 2305', 'ENGR 2405'], min: 'C-', ask: true },
      { c: 'ECE 1230 and 1235', t: 'Circuits and Systems I, lecture and lab', cr: 3, lsc: ['ENGR 2305+ENGR 2105', 'ENGR 2405'], min: 'C-', ask: true, n: 'Ask ECE advising whether Lone Star circuits covers ECE 1220, ECE 1230/1235, or both.' },
      { c: 'ECE 2280 and 2285', t: 'Circuits and Systems II, lecture and lab', cr: 4, lsc: [] },
      { c: 'ECE 3500 and 3505', t: 'Signals and Systems, lecture and lab', cr: 4, lsc: [] },
      { c: '', t: 'Ethics', cr: 3, lsc: ['PHIL 2306'], ask: true, n: 'The U lists QUEST 1120 or 1130, ECE 1030, PHIL 3500-level courses, or CS 3090/3390. Ask whether PHIL 2306 Introduction to Ethics counts.' }
    ] },
    { g: 'Writing and capstone', rows: [
      { c: 'ECE 3030', t: 'Technical Communication and Writing for Engineers (or WRTG 3015 and COMM 1020)', cr: '3–6', lsc: [], n: 'SPCH 1315 Public Speaking likely matches COMM 1020, but WRTG 3015 is upper division.' },
      { c: 'ECE 3900', t: 'Junior Seminar', cr: 1, lsc: [] },
      { c: 'ECE 4900 and 4910', t: 'Senior Clinic I and II', cr: 8, lsc: [] }
    ] },
    { g: 'Electives', rows: [
      { c: '', t: 'Breadth electives: 2 courses from different areas (ECE 3110 or 3200; 3300/3305; 3600, 3610 or 5615; 3700 or 3810)', cr: '6–8', lsc: [] },
      { c: '', t: 'Technical electives: 1 depth course at the 5000 level, 3 restricted and 1 unrestricted ECE course at the 3000 level or above', cr: 15, lsc: [] },
      { c: '', t: 'Remaining technical electives (D− or better)', cr: 6, lsc: ['ENGR 2406', 'ENGR 2301', 'COSC 2436'], ask: true, n: 'The checklist allows engineering, computer science, math or science classes taken toward a minor or certificate. Ask whether Lone Star engineering courses count here.' }
    ] }
  ];
  const UU_GE = [
    ['WR1', 'Writing 1 (WRTG 1010)'], ['WR2', 'Writing 2 (WRTG 2010)'], ['AI', 'American Institutions'],
    ['QL', 'Quantitative Literacy', 'Met by the required calculus.'], ['HF', 'Humanities'], ['FF', 'Fine Arts'], ['BF', 'Social Science'],
    ['LS', 'Life Science', 'Also counts toward the extra math/science credits.'], ['PS', 'Physical Science', 'Met by the required physics.'],
    ['DV', 'Diversity', 'Usually taken at the U. QUEST 1120 or 1130 also covers ethics.'], ['IR', 'International', 'The department recommends ECE 1030 at the U.'],
    ['FE', 'First Experience', 'Taken in the first two semesters at the U; ask whether it applies to transfer students.'],
    ['CW', 'Upper-division writing', 'Met by ECE 3030 or WRTG 3015 at the U.'], ['QI', 'Quantitative Intensive', 'Met by ECE 3530 or ECE 3700 at the U.']
  ];
  function uuRow(r) {
    if (!r.lsc.length) return { st: 'byu', msg: 'Take at the U' };
    const s = bestAlt(r.lsc, r.min);
    const nm = function (a) { return a.replace(/\+/g, ' and '); };
    const ask = r.ask || (r.askAlt && s.parts.some(function (p) { return r.askAlt.indexOf(p) >= 0; }));
    if (s.st === 'done') return { st: ask ? 'review' : 'likely', msg: (ask ? 'Taken: ' : 'Likely covered by ') + s.cs.map(function (c) { return c.code + ' (' + GLABEL[c.grade] + ')'; }).join(' and ') + (ask ? '. The department decides.' : '') };
    if (s.st === 'low') return { st: 'low', msg: 'Grade below ' + (r.min === 'C' ? 'C' : 'C−') + ' in ' + s.parts.join(' and ') };
    if (s.st === 'ip') return { st: 'ip', msg: nm(s.parts.join('+')) + ' in progress' };
    if (s.st === 'pl') return { st: 'pl', msg: nm(s.parts.join('+')) + ' planned' };
    const started = s.cs.map(function (c) { return c.code; });
    if (started.length) return { st: 'none', msg: 'Still need ' + s.parts.filter(function (p) { return started.indexOf(p) < 0; }).join(' and ') + ' (' + started.join(', ') + ' started or done)' };
    return { st: 'none', msg: (r.ask ? 'Possible Lone Star option: ' : 'Take at Lone Star: ') + r.lsc.map(nm).join(' or ') };
  }
  function uuGe() {
    const out = {};
    UU_GE.forEach(function (g) { out[g[0]] = { have: [], soon: [] }; });
    uniqueBest().forEach(function (c) {
      if (!college(c.code)) return;
      const t = uuTag(c.code);
      if (!t || !out[t]) return;
      if (passed(c.grade)) out[t].have.push(c); else if (c.grade === 'IP' || c.grade === 'PL') out[t].soon.push(c);
    });
    return out;
  }

  // ---------- GPA ----------
  function gpaOf(list) { let h = 0, p = 0; list.forEach(function (c) { if (isGpa(c.grade)) { h += +c.cr; p += c.cr * PTS[c.grade]; } }); return { h: h, p: p, g: h ? p / h : null }; }
  function lscGpaList() {
    const by = new Map();
    S.courses.forEach(function (c) {
      if ((c.src !== 'LSC' && c.src !== 'DC') || !isGpa(c.grade)) return;
      const o = by.get(c.code); if (!o || PTS[c.grade] > PTS[o.grade]) by.set(c.code, c);
    });
    return Array.from(by.values());
  }
  const MS = /^(MATH|PHYS|CHEM|BIOL|ENGR|COSC|GEOL|ENVR|ASTR|ITSE)\b/;
  function allGpa() { return S.courses.filter(function (c) { return c.src !== 'EX' && isGpa(c.grade); }); }

  // ---------- transcript parsing ----------
  const GRADE_TOK = /^(A|B|C|D|F)[+-]?$|^(W|I|P|CR|TCR|T|NR|IP|NP|AU|S|N|WX|FN|FX)$/;
  const MAPG = { TCR: 'CR', T: 'CR', NR: 'IP', S: 'P', N: 'F', NP: 'W', AU: 'W', WX: 'W', FN: 'F', FX: 'F' };
  const TERM_RE = /\b(Fall|Spring|Summer)(?:\s+(?:I{1,2}|1|2|Session\s+\w+))?\s*,?\s+(20\d\d|19\d\d)\b|\b(20\d\d|19\d\d)\s+(Fall|Spring|Summer)\b/i;
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); }
  function parseTranscript(txt) {
    if (looksJson(txt)) { try { return parseJson(JSON.parse(txt.replace(/^\uFEFF/, ''))); } catch (e) { /* not valid JSON: read it as text */ } }
    const out = []; let term = '';
    txt.split(/\r?\n/).forEach(function (raw) {
      let line = raw.replace(/ /g, ' ');
      const tm = TERM_RE.exec(line);
      if (tm) { term = tm[1] ? cap(tm[1]) + ' ' + tm[2] : cap(tm[4]) + ' ' + tm[3]; line = line.replace(TERM_RE, ' '); }
      const re = /\b([A-Z]{4})\s?-?(\d{4})[A-Z]?\b/g; const hits = []; let m;
      while ((m = re.exec(line))) hits.push({ code: m[1] + ' ' + m[2], s: m.index, e: re.lastIndex });
      hits.forEach(function (h, i) {
        const seg = line.slice(h.e, i + 1 < hits.length ? hits[i + 1].s : line.length).replace(/[,;|\t]/g, ' ');
        const toks = seg.trim().split(/\s+/).filter(Boolean);
        const isNum = function (t) { return /^\d+(\.\d+)?$/.test(t); };
        const fi = toks.findIndex(isNum);
        let grade = '', cr = null;
        const titleToks = fi >= 0 ? toks.slice(0, fi) : toks.slice();
        if (fi >= 0) {
          const n = parseFloat(toks[fi]); if (n > 0 && n <= 9) cr = n;
          for (let k = fi; k < toks.length; k++) if (GRADE_TOK.test(toks[k].toUpperCase())) { grade = toks[k].toUpperCase(); break; }
          const nums = toks.filter(isNum).map(parseFloat);
          if (!grade && nums.length >= 2 && nums[1] === 0) grade = 'IP';
        } else if (toks.length) {
          const last = toks[toks.length - 1].toUpperCase();
          if (GRADE_TOK.test(last) && !(last === 'I' && toks.length > 1 && /^[A-Za-z]+$/.test(toks[toks.length - 2]))) { grade = last; titleToks.pop(); }
        }
        grade = MAPG[grade] || grade || 'IP';
        let title = titleToks.join(' ').replace(/^[-–:]+|[-–:]+$/g, '').trim();
        if (title.length < 3 || /^[A-Z\s]+$/.test(title) && LSC.has(h.code)) title = LSC.get(h.code) || title;
        out.push({ code: h.code, title: title || LSC.get(h.code) || '', cr: cr || crGuess(h.code), term: term, grade: grade, on: true });
      });
    });
    return dedupeRows(out);
  }
  // Overlapping screenshots or pages repeat rows: keep one of each course, term and grade.
  function dedupeRows(rows) {
    const seen = new Set();
    return rows.filter(function (r) { const k = r.code + '|' + r.term + '|' + r.grade; if (seen.has(k)) return false; seen.add(k); return true; });
  }

  // JSON transcripts. There is no single standard, so this walks the whole file and takes any object that
  // looks like a course: a course code (or a subject plus a number), with a title, credits, grade and term
  // when present. Field names are matched loosely (case, spaces, _ and - ignored) and include the PESC
  // names used by electronic transcripts (CourseSubjectAbbreviation, CourseNumber, CourseAcademicGrade...).
  const nk = function (k) { return String(k).toLowerCase().replace(/[^a-z]/g, ''); };
  const JK = {
    code: ['code', 'coursecode', 'courseid', 'course', 'coursedesignator', 'catalogcourseid', 'coursename', 'class'],
    subj: ['subject', 'subjectcode', 'subj', 'dept', 'department', 'prefix', 'rubric', 'discipline', 'coursesubjectabbreviation', 'subjectabbreviation'],
    num: ['number', 'num', 'coursenumber', 'catalognumber', 'catalognbr', 'catnbr', 'courseno', 'coursenum'],
    title: ['title', 'coursetitle', 'longtitle', 'name', 'description', 'coursedescription', 'descr'],
    cr: ['credits', 'credit', 'credithours', 'cr', 'hours', 'units', 'sch', 'semesterhours', 'coursecreditvalue', 'attempted', 'attemptedhours', 'unitsattempted', 'unitstaken', 'coursecreditearned', 'earned', 'earnedhours'],
    grade: ['grade', 'finalgrade', 'lettergrade', 'officialgrade', 'gradeearned', 'courseacademicgrade', 'mark'],
    term: ['term', 'termname', 'termdescription', 'semester', 'session', 'sessionname', 'sessiondesignator', 'academicterm', 'period', 'termcode'],
    year: ['year', 'termyear', 'academicyear', 'sessionyear'],
    season: ['season']
  };
  function jget(o, keys) {
    const m = {}; Object.keys(o).forEach(function (k) { m[nk(k)] = k; });
    for (let i = 0; i < keys.length; i++) {
      const k = m[keys[i]];
      if (k === undefined || o[k] == null || o[k] === '') continue;
      let v = o[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const inner = ['value', '#text', 'text', 'name', 'code', 'description'].map(function (x) { return v[x]; }).find(function (x) { return x != null && typeof x !== 'object'; });
        if (inner === undefined) continue;
        v = inner;
      }
      if (typeof v !== 'object') return { k: k, v: v };
    }
    return null;
  }
  const SEASON = { FA: 'Fall', FALL: 'Fall', SP: 'Spring', SPR: 'Spring', SPRING: 'Spring', SU: 'Summer', SUM: 'Summer', SUMMER: 'Summer' };
  function jterm(t, y, se) {
    const yr = y ? String(y.v).match(/(19|20)\d\d/) : null;
    if (t) {
      const v = String(t.v).trim(), m = TERM_RE.exec(v);
      if (m) return m[1] ? cap(m[1]) + ' ' + m[2] : cap(m[4]) + ' ' + m[3];
      let x = /^(FALL|FA|SPRING|SPR|SP|SUMMER|SUM|SU)\s*'?-?\s*(\d{2}|\d{4})$/i.exec(v) || null;
      if (x) return SEASON[x[1].toUpperCase()] + ' ' + (x[2].length === 2 ? '20' + x[2] : x[2]);
      x = /^(\d{4})\s*-?\s*(FALL|FA|SPRING|SPR|SP|SUMMER|SUM|SU)$/i.exec(v);
      if (x) return SEASON[x[2].toUpperCase()] + ' ' + x[1];
      x = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(v); // PESC session start like 2025-08 or 2025-08-25
      if (x) { const mo = +x[2]; return (mo <= 5 ? 'Spring ' : mo <= 7 ? 'Summer ' : 'Fall ') + x[1]; }
      if (/^(fall|spring|summer)$/i.test(v) && yr) return cap(v) + ' ' + yr[0];
      if (v.length <= 40 && /[a-z]/i.test(v) && /\d{4}/.test(v)) return v;
    }
    if (se && yr && /^(fall|spring|summer)$/i.test(String(se.v).trim())) return cap(String(se.v).trim()) + ' ' + yr[0];
    return '';
  }
  function jgrade(g) {
    const v = g == null ? '' : String(g).trim().toUpperCase();
    if (!v || /^IN ?PROGRESS|^ENROLLED|^CURRENT/.test(v)) return 'IP';
    if (/^PLANNED/.test(v)) return 'PL';
    if (/^WITHDR/.test(v)) return 'W';
    if (v === 'A+') return 'A';
    if (GLABEL[v]) return v;
    if (GRADE_TOK.test(v)) return MAPG[v] || v;
    return 'IP';
  }
  function jcourse(o) {
    let code = '', title = '';
    const c = jget(o, JK.code);
    if (c) { const m = String(c.v).toUpperCase().match(/\b([A-Z]{2,5})\s*[-_ ]?\s*(\d{4})[A-Z]?\b/); if (m) code = m[1] + ' ' + m[2]; }
    if (!code) {
      const sj = jget(o, JK.subj), n = jget(o, JK.num);
      if (sj && n && /^[A-Za-z]{2,5}$/.test(String(sj.v).trim()) && /^\d{4}[A-Za-z]?$/.test(String(n.v).trim())) code = String(sj.v).trim().toUpperCase() + ' ' + String(n.v).trim().slice(0, 4);
    }
    const t = jget(o, JK.title);
    if (!code && t) { const m = /^\s*([A-Za-z]{2,5})\s*-?\s*(\d{4})[A-Za-z]?\b\s*[-:–]?\s*(.*)$/.exec(String(t.v)); if (m) { code = m[1].toUpperCase() + ' ' + m[2]; title = m[3]; } }
    if (!code) return null;
    if (!title && t && !/^\s*[A-Za-z]{2,5}\s*-?\s*\d{4}\s*$/.test(String(t.v))) title = String(t.v).trim();
    if (!title && c) { const m = /^\s*[A-Za-z]{2,5}\s*[-_ ]?\s*\d{4}[A-Za-z]?\s*[-:–]?\s*(.+)$/.exec(String(c.v)); if (m) title = m[1].trim(); }
    const cr = jget(o, JK.cr), g = jget(o, JK.grade);
    const crn = cr ? parseFloat(String(cr.v)) : NaN;
    return { code: code, title: (title.length > 2 ? title : '') || LSC.get(code) || title, cr: crn > 0 && crn <= 12 ? crn : crGuess(code), grade: jgrade(g && g.v), on: true };
  }
  function parseJson(root) {
    const out = [];
    (function walk(node, term) {
      if (Array.isArray(node)) { node.forEach(function (n) { walk(n, term); }); return; }
      if (!node || typeof node !== 'object') return;
      const tOf = function (o) { return jterm(jget(o, JK.term), jget(o, JK.year), jget(o, JK.season)); };
      let tt = tOf(node);
      if (!tt) { // PESC keeps the term in a child object (AcademicSessionDetail) beside the course list
        Object.keys(node).some(function (k) { const v = node[k]; if (v && typeof v === 'object' && !Array.isArray(v) && !jcourse(v)) tt = tOf(v); return !!tt; });
      }
      if (tt) term = tt;
      let o = node;
      const ck = Object.keys(node).find(function (k) { return JK.code.indexOf(nk(k)) >= 0 && node[k] && typeof node[k] === 'object' && !Array.isArray(node[k]); });
      if (ck) { o = Object.assign({}, node); delete o[ck]; Object.keys(node[ck]).forEach(function (k) { if (!(k in o)) o[k] = node[ck][k]; }); }
      const c = jcourse(o);
      if (c) { c.term = term; out.push(c); return; }
      Object.keys(node).forEach(function (k) { if (node[k] && typeof node[k] === 'object') walk(node[k], term); });
    })(root, '');
    return dedupeRows(out);
  }
  function looksJson(txt) { return /^\s*[[{]/.test(txt.replace(/^\uFEFF/, '')); }
  let pdfjsP = null;
  async function pdfLines(file) {
    if (!pdfjsP) pdfjsP = import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs').then(function (lib) {
      lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs'; return lib;
    });
    const lib = await pdfjsP;
    const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
    const lines = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i);
      const w = pg.getViewport({ scale: 1 }).width;
      const items = (await pg.getTextContent()).items.filter(function (it) { return it.str && it.str.trim(); })
        .map(function (it) { return { x: it.transform[4], y: it.transform[5], s: it.str }; });
      // Two-column transcripts: read the left column, then the right.
      const right = items.filter(function (it) { return it.x > w * 0.48 && /\b[A-Z]{4}\s?\d{4}\b/.test(it.s); }).length;
      const left = items.filter(function (it) { return it.x <= w * 0.48 && /\b[A-Z]{4}\s?\d{4}\b/.test(it.s); }).length;
      const cols = right >= 3 && left >= 3 ? [items.filter(function (it) { return it.x <= w * 0.48; }), items.filter(function (it) { return it.x > w * 0.48; })] : [items];
      cols.forEach(function (col) {
        col.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
        const rows = [];
        col.forEach(function (it) { const r = rows[rows.length - 1]; if (r && Math.abs(r.y - it.y) <= 3) r.p.push(it); else rows.push({ y: it.y, p: [it] }); });
        rows.forEach(function (r) { r.p.sort(function (a, b) { return a.x - b.x; }); lines.push(r.p.map(function (p) { return p.s; }).join(' ')); });
      });
    }
    return lines;
  }

  // Screenshots: text recognition with Tesseract.js, which runs in this browser (the image is not uploaded).
  let tessP = null;
  function loadTess() {
    if (!tessP) tessP = new Promise(function (res, rej) {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';
      sc.onload = function () { res(window.Tesseract); };
      sc.onerror = function () { tessP = null; rej(new Error('load')); };
      document.head.appendChild(sc);
    });
    return tessP;
  }
  async function prepImage(file) {
    // Enlarge small screenshots, make them grayscale, and flip dark-mode screenshots to dark text on white.
    const bmp = await createImageBitmap(file);
    const k = bmp.width < 1400 ? Math.min(3, 2000 / bmp.width) : 1;
    const cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
    const img = ctx.getImageData(0, 0, cv.width, cv.height), d = img.data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = y; sum += y; }
    if (sum / (d.length / 4) < 110) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  async function ocrImages(files, status) {
    const T = await loadTess();
    let cur = 0;
    const worker = await T.createWorker('eng', 1, { logger: function (m) {
      if (m.status === 'recognizing text') status('Reading screenshot ' + (cur + 1) + ' of ' + files.length + ' (' + Math.round(m.progress * 100) + '%)');
      else if (/load|initializ/.test(m.status)) status('Getting the text reader ready (first time takes a few seconds)');
    } });
    await worker.setParameters({ preserve_interword_spaces: '1' });
    const out = [];
    for (cur = 0; cur < files.length; cur++) out.push((await worker.recognize(await prepImage(files[cur]))).data.text);
    await worker.terminate();
    return ocrFix(out.join('\n'));
  }
  function ocrFix(txt) {
    // Common misreads: letters inside course numbers, commas in 4,000, a stray space in M ATH.
    return txt
      .replace(/\b([A-Z]{4})\s?[-–]?\s?([0-9OoIlSsB|]{4})\b/g, function (m, a, b) {
        return a + ' ' + b.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8');
      })
      .replace(/(\d)[,](\d{2,3})\b/g, '$1.$2')
      .replace(/([A-Za-z]) [|!](?=\s)/g, '$1 I')                // "Composition |" is "Composition I"
      .replace(/(\s)(?:lI|Il|ll|1I|I1|\|I|I\||\|\|)(?=\s)/g, '$1II') // misread II
      .replace(/(\s)([A-Za-z])([A-Za-z])(?=\s+\d)/g, function (m, sp, x, y) { // doubled grade letter "Cc 8.000"
        return x.toLowerCase() === y.toLowerCase() && /[abcdfw]/i.test(x) ? sp + x.toUpperCase() : m;
      });
  }

  // ---------- small UI helpers ----------
  const PILL = { done: ['ok', '✓ Done'], likely: ['ok', '✓ Likely'], review: ['rev', 'Needs review'], ip: ['ip', 'In progress'], pl: ['pl', 'Planned'], low: ['low', 'Grade too low'], none: ['no', 'Not yet'], byu: ['at', 'At the university'] };
  function pill(st, label) { const p = PILL[st] || PILL.none; return '<span class="pill ' + p[0] + '">' + (label || p[1]) + '</span>'; }
  function bar(have, need) { const f = need ? Math.max(0, Math.min(1, have / need)) : 0; return '<span class="bar"><i style="width:' + (f * 100).toFixed(1) + '%"></i></span>'; }
  function cl(list) { return list.map(function (c) { return '<b>' + esc(c.code) + '</b>' + (c.grade ? ' ' + esc(GLABEL[c.grade] || c.grade) : ''); }).join(', '); }
  let toastT = null;
  function toast(msg, undo) {
    const t = document.getElementById('toast');
    t.innerHTML = esc(msg) + (undo ? ' <button type="button" class="btn" id="undo">Undo</button>' : '');
    t.hidden = false;
    if (undo) document.getElementById('undo').onclick = function () { undo(); t.hidden = true; };
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 7000);
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- summary ----------
  function renderSummary() {
    const done = donePassed();
    const earned = done.reduce(function (a, c) { return a + +c.cr; }, 0);
    const now = uniqueBest().filter(function (c) { return c.grade === 'IP'; }).reduce(function (a, c) { return a + +c.cr; }, 0);
    const g = gpaOf(lscGpaList());
    const as = asProgress(), core = coreAlloc();
    const M = byuMaps(); let bn = 0, bt = 0;
    BYU_REQ.forEach(function (G) { G.rows.forEach(function (r) { if (!r.lsc.length || r.review) return; bt++; if (byuRow(r, M).st === 'done') bn++; }); });
    let un = 0, ut = 0;
    UU_REQ.forEach(function (G) { G.rows.forEach(function (r) { if (!r.lsc.length || r.ask) return; ut++; if (uuRow(r).st === 'likely') un++; }); });
    const tile = function (k, v, sub, tab, h, n) {
      return '<a class="tile" href="#' + tab + '"><span class="k">' + k + '</span><span class="v">' + v + '</span>' + (n ? bar(h, n) : '') + '<span class="s">' + sub + '</span></a>';
    };
    sumEl.innerHTML =
      tile('Credits earned', crs(earned), now ? crs(now) + ' in progress' : 'college-level, passed', 'courses') +
      tile('Lone Star GPA', fmt(g.g), g.h ? crs(g.h) + ' graded hours' : 'no graded courses yet', 'gpa') +
      tile('EE Associate of Science', crs(as.hrs) + ' / 60', 'hours toward the degree', 'lsc', as.hrs, 60) +
      tile('Texas Core', crs(core.tot) + ' / 42', core.tot >= 42 ? 'complete' : 'hours toward core complete', 'lsc', core.tot, 42) +
      tile('BYU EE', bn + ' / ' + bt, 'lower-division courses with an official BYU match', 'byu', bn, bt) +
      tile('U of U EE', un + ' / ' + ut, 'lower-division courses likely covered', 'utah', un, ut);
  }

  // ---------- views ----------
  const TABS = [['courses', 'My courses'], ['gpa', 'GPA'], ['lsc', 'Lone Star progress'], ['byu', 'BYU'], ['utah', 'U of U'], ['other', 'Other schools'], ['catalog', 'Course catalog']];
  let tab = 'courses', preview = null, catQ = '', catSub = '', catN = 150;
  function renderTabs() {
    tabsEl.innerHTML = TABS.map(function (t) { return '<a href="#' + t[0] + '" role="tab" aria-selected="' + (t[0] === tab) + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</a>'; }).join('');
  }

  function vCourses() {
    const list = S.courses.slice().sort(function (a, b) { return termKey(a.term) - termKey(b.term) || a.code.localeCompare(b.code); });
    let h = '<div class="pcols"><section class="panel"><h2>Add a course</h2>' +
      '<div class="addf"><label>Course<input id="a-code" list="lsc-codes" placeholder="MATH 2413" autocomplete="off" spellcheck="false"></label>' +
      '<label class="wide">Title<input id="a-title" placeholder="Fills in from the Lone Star catalog"></label>' +
      '<label>Credits<input id="a-cr" type="number" min="0" max="12" step="0.5"></label>' +
      '<label>Term<select id="a-term">' + termOptions(lastTerm) + '</select></label>' +
      '<label>Grade<select id="a-grade">' + opts(GRADES, lastGrade) + '</select></label>' +
      '<label>Where<select id="a-src">' + opts(SOURCES, lastSrc) + '</select></label>' +
      '<button type="button" class="btn pri" data-act="add">Add course</button></div>' +
      '<p class="note">Start typing a code or a title word. Use <b>In progress</b> for this term and <b>Planned</b> for later terms, so the progress pages can show what is coming.</p></section>' +
      '<section class="panel" id="txpanel"><h2>Fill from a transcript</h2>' +
      '<p class="note" style="margin-top:0">In myLoneStar, open your unofficial transcript and either select all the text and paste it here, choose the PDF or a JSON transcript, or use screenshots: choose them, drag them here, or press Ctrl+V (⌘V on a Mac) after copying one. JSON can also be pasted into the box. Files and screenshots are read in this browser and are not uploaded.</p>' +
      '<textarea id="tx" rows="6" placeholder="Paste transcript text, or one course per line, like: MATH 2413 A Fall 2025"></textarea>' +
      '<div class="btns"><button type="button" class="btn pri" data-act="parse">Read the text</button>' +
      '<label class="btn file">Choose a PDF, screenshot, JSON or text file<input type="file" id="txfile" multiple accept=".pdf,.json,.txt,.csv,text/plain,application/json,application/pdf,image/*"></label>' +
      '<button type="button" class="btn" data-act="sample">Show an example</button></div><div id="pv">' + previewHtml() + '</div></section></div>';
    h += '<section class="panel"><div class="phead"><h2>My courses <span class="muted">(' + list.length + ')</span></h2><div class="btns">' +
      '<button type="button" class="btn" data-act="export">Export backup</button>' +
      '<label class="btn file">Import backup<input type="file" id="imp" accept=".json,application/json"></label>' +
      '<button type="button" class="btn" data-act="csv">Download CSV</button>' +
      '<button type="button" class="btn danger" data-act="clear">' + (clearArm ? 'Click again to delete everything' : 'Clear all') + '</button></div></div>';
    if (!list.length) h += '<p class="muted">No courses yet. Add them above, or paste a transcript.</p>';
    else {
      let lastT = null;
      h += '<div class="scroll"><table class="ct"><thead><tr><th>Course</th><th>Title</th><th class="num">Credits</th><th>Grade</th><th>Term</th><th>Where</th><th>BYU</th><th>U of U (likely)</th><th></th></tr></thead><tbody>';
      list.forEach(function (c) {
        if (c.term !== lastT) { lastT = c.term; h += '<tr class="tg"><td colspan="9">' + esc(c.term || 'No term') + '</td></tr>'; }
        const rep = attempts(c.code).length > 1;
        h += '<tr data-id="' + c.id + '"><td><b>' + esc(c.code) + '</b>' + (rep ? ' <span class="tag" title="Taken more than once. Lone Star counts the higher grade.">repeat</span>' : '') + '</td>' +
          '<td><input data-f="title" value="' + esc(c.title) + '" aria-label="Title"></td>' +
          '<td class="num"><input data-f="cr" type="number" min="0" max="12" step="0.5" value="' + c.cr + '" aria-label="Credits"></td>' +
          '<td><select data-f="grade" aria-label="Grade">' + opts(GRADES, c.grade) + '</select></td>' +
          '<td><select data-f="term" aria-label="Term">' + termOptions(c.term) + '</select></td>' +
          '<td><select data-f="src" aria-label="Where">' + opts(SOURCES, c.src) + '</select></td>' +
          '<td class="sm">' + esc(c.src === 'EX' ? 'Send scores to BYU' : byuText(c.code)) + '</td>' +
          '<td class="sm">' + esc(c.src === 'EX' ? 'Send scores to the U' : uuText(c.code)) + '</td>' +
          '<td><button type="button" class="x" data-act="del" title="Remove" aria-label="Remove ' + esc(c.code) + '">×</button></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    return h + '</section>';
  }
  function previewHtml() {
    if (!preview) return '';
    if (!preview.length) return '<p class="warn" style="margin-top:12px">No course codes found. Course codes look like MATH 2413. If the PDF is a scan, it has no text to read; type the courses instead.</p>';
    let h = '<h3>Found ' + preview.length + ' course' + (preview.length === 1 ? '' : 's') + '. Check them, then add.</h3><div class="scroll"><table class="ct"><thead><tr><th><input type="checkbox" id="pv-all" checked aria-label="Select all"></th><th>Course</th><th>Title</th><th class="num">Cr</th><th>Grade</th><th>Term</th></tr></thead><tbody>';
    preview.forEach(function (p, i) {
      const dup = S.courses.some(function (c) { return c.code === p.code && c.term === p.term; });
      h += '<tr data-pv="' + i + '"><td><input type="checkbox" data-pf="on"' + (p.on && !dup ? ' checked' : '') + ' aria-label="Include ' + esc(p.code) + '"></td><td><b>' + esc(p.code) + '</b>' + (dup ? ' <span class="tag">already listed</span>' : '') + '</td><td>' + esc(p.title) + '</td>' +
        '<td class="num"><input data-pf="cr" type="number" min="0" max="12" step="0.5" value="' + p.cr + '"></td><td><select data-pf="grade">' + opts(GRADES, p.grade) + '</select></td><td><select data-pf="term">' + termOptions(p.term) + '</select></td></tr>';
    });
    return h + '</tbody></table></div><div class="btns"><button type="button" class="btn pri" data-act="pv-add">Add checked courses</button><button type="button" class="btn" data-act="pv-cancel">Cancel</button></div>';
  }

  function vGpa() {
    const L = gpaOf(lscGpaList()), A = gpaOf(allGpa());
    const C = gpaOf(allGpa().filter(function (c) { return college(c.code); }));
    const MSg = gpaOf(allGpa().filter(function (c) { return MS.test(c.code) && college(c.code); }));
    const box = function (k, g, sub) { return '<div class="tile st"><span class="k">' + k + '</span><span class="v">' + fmt(g.g) + '</span><span class="s">' + sub + ' · ' + crs(g.h) + ' hours, ' + fmt(g.p, 1) + ' points</span></div>'; };
    let h = '<div class="tiles">' +
      box('Lone Star GPA', L, 'Lone Star courses; a repeated course counts its higher grade') +
      box('Every attempt', A, 'all colleges, every graded attempt') +
      box('College-level only', C, 'leaves out developmental (0xxx) courses') +
      box('Math, science and engineering', MSg, 'MATH, PHYS, CHEM, BIOL, ENGR, COSC and similar') + '</div>' +
      '<p class="note">Lone Star grades are A = 4, B = 3, C = 2, D = 1, F = 0. W, I, P, CR and in-progress courses are not counted. Plus and minus values (A− = 3.7, B+ = 3.3, and so on) are for courses from schools that use them. ' +
      'Universities compute their own transfer GPA: many count every attempt, and some leave out developmental courses, so the middle two numbers are the ones to compare when applying.</p>';
    // by term
    const terms = {};
    allGpa().forEach(function (c) { (terms[c.term || ''] = terms[c.term || ''] || []).push(c); });
    const tk = Object.keys(terms).sort(function (a, b) { return termKey(a) - termKey(b); });
    if (tk.length) {
      let run = [];
      h += '<section class="panel"><h2>By term</h2><div class="scroll"><table class="ct"><thead><tr><th>Term</th><th class="num">Graded hours</th><th class="num">Term GPA</th><th class="num">Running GPA (every attempt)</th></tr></thead><tbody>';
      tk.forEach(function (t) { run = run.concat(terms[t]); const g = gpaOf(terms[t]), r = gpaOf(run); h += '<tr><td>' + esc(t || 'No term') + '</td><td class="num">' + crs(g.h) + '</td><td class="num">' + fmt(g.g) + '</td><td class="num">' + fmt(r.g) + '</td></tr>'; });
      h += '</tbody></table></div></section>';
    }
    // what-if
    const pend = S.courses.filter(function (c) { return (c.grade === 'IP' || c.grade === 'PL') && c.src !== 'EX'; });
    h += '<div class="pcols"><section class="panel"><h2>What if</h2>';
    if (!pend.length) h += '<p class="muted">Mark courses as In progress or Planned on the My courses tab to project your GPA here.</p>';
    else {
      h += '<p class="note" style="margin-top:0">Pick the grade you expect in each course.</p><table class="ct"><tbody>';
      pend.forEach(function (c) { h += '<tr data-id="' + c.id + '"><td><b>' + esc(c.code) + '</b> ' + esc(c.title) + ' <span class="muted">' + esc(GLABEL[c.grade]) + '</span></td><td class="num">' + c.cr + ' cr</td><td><select data-f="exp">' + opts([['', 'Skip']].concat(GRADES.slice(0, 12)), c.exp || '') + '</select></td></tr>'; });
      h += '</tbody></table>';
      const proj = S.courses.map(function (c) { return (c.grade === 'IP' || c.grade === 'PL') && c.exp ? Object.assign({}, c, { grade: c.exp }) : c; });
      const keep = S.courses; S.courses = proj; const PL = gpaOf(lscGpaList()), PA = gpaOf(allGpa()); S.courses = keep;
      h += '<p class="big">Projected Lone Star GPA <b>' + fmt(PL.g) + '</b> · every attempt <b>' + fmt(PA.g) + '</b></p>';
    }
    h += '</section><section class="panel"><h2>Grade needed for a target</h2>' +
      '<div class="addf"><label>Target GPA<input id="g-t" type="number" min="0" max="4" step="0.01" value="' + (tgt.t || '3.50') + '"></label>' +
      '<label>Credits still to take<input id="g-n" type="number" min="1" max="200" step="1" value="' + (tgt.n || '30') + '"></label></div><div id="g-out" class="big">' + targetText(A) + '</div>' +
      '<p class="note">Uses the every-attempt GPA above as the starting point. BYU EE wants a B average in Calculus 2, Physics 1 and Intro to Computer Science before EC EN 240; the U of U needs a 2.5 GPA in its own courses and a C or better in math.</p></section></div>';
    // quick calculator
    h += '<section class="panel"><h2>Quick GPA calculator</h2><p class="note" style="margin-top:0">Works on its own and saves nothing. Start from a GPA you already have, or leave those blank.</p>' +
      '<div class="addf"><label>Current GPA<input id="q-g" type="number" min="0" max="4" step="0.01"></label><label>Hours behind it<input id="q-h" type="number" min="0" step="1"></label></div>' +
      '<table class="ct" id="q-t"><tbody>' + Array.from({ length: qRows }, function (_, i) { return '<tr><td><input class="q-c" type="number" min="0" max="12" step="0.5" placeholder="Credits" aria-label="Credits ' + (i + 1) + '"></td><td><select class="q-gr" aria-label="Grade ' + (i + 1) + '">' + opts([['', 'Grade']].concat(GRADES.slice(0, 12)), '') + '</select></td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="btns"><button type="button" class="btn" data-act="q-more">Add a row</button></div><p class="big" id="q-out">GPA: –</p></section>';
    return h;
  }
  let tgt = {}, qRows = 6;
  function targetText(A) {
    const t = parseFloat(tgt.t || 3.5), n = parseFloat(tgt.n || 30);
    if (!(n > 0) || isNaN(t)) return '';
    const need = (t * (A.h + n) - A.p) / n;
    if (!A.h) return 'Average a <b>' + fmt(t) + '</b> to finish at ' + fmt(t) + '.';
    if (need > 4) return 'Not reachable in ' + crs(n) + ' credits: you would need a ' + fmt(need) + ' average. More credits would make it possible.';
    if (need <= 0) return 'You are above ' + fmt(t) + ' even with all F grades in ' + crs(n) + ' credits.';
    return 'Average <b>' + fmt(need) + '</b> (about ' + letter(need) + ') over the next ' + crs(n) + ' credits to reach ' + fmt(t) + '.';
  }
  function letter(x) { const L = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F']; for (let i = 0; i < L.length; i++) if (x >= PTS[L[i]] - 0.15) return GLABEL[L[i]]; return 'F'; }

  function vLsc() {
    const as = asProgress(), core = coreAlloc();
    let h = '<div class="pcols"><section class="panel"><div class="phead"><h2>Electrical Engineering AS (60 hours)</h2><span class="big">' + crs(as.hrs) + ' / 60 ' + bar(as.hrs, 60) + '</span></div>' +
      '<table class="ct req"><tbody>';
    as.rows.forEach(function (x) {
      const st = x.s.st === 'low' ? 'done' : x.s.st;
      h += '<tr><td><b>' + x.r.a.map(function (a) { return a.replace('+', ' + '); }).join(' or ') + '</b><div class="sm">' + x.r.t + '</div></td><td class="num">' + x.r.cr + '</td><td>' + pill(st) + (x.s.cs.length ? ' <span class="sm">' + cl(x.s.cs) + '</span>' : '') + '</td></tr>';
    });
    as.slots.forEach(function (s) {
      const st = s.h >= s.need ? 'done' : s.pend.length ? 'ip' : 'none';
      h += '<tr><td><b>' + s.t + '</b><div class="sm">' + s.n + '</div></td><td class="num">' + s.need + '</td><td>' + pill(st, s.h >= s.need ? '✓ Done' : crs(s.h) + ' of ' + s.need + ' hours') + (s.got.length ? ' <span class="sm">' + cl(s.got) + '</span>' : '') + (s.h < s.need && s.pend.length ? ' <span class="sm">coming: ' + cl(s.pend) + '</span>' : '') + '</td></tr>';
    });
    h += '</tbody></table><p class="note">From the 2026–2027 Lone Star catalog (award code AS_EENG, offered at CyFair, Kingwood, Montgomery, North Harris, Online, Tomball and University Park). ' +
      'Lone Star says this AS does not by itself complete the Texas Core, so finishing the Core takes more courses. A course counts once, and a repeated course counts once toward graduation.</p></section>';
    h += '<section class="panel"><div class="phead"><h2>Texas Core Curriculum (42 hours)</h2><span class="big">' + crs(core.tot) + ' / 42 ' + bar(core.tot, 42) + '</span></div><table class="ct req"><tbody>';
    Object.keys(D.core).forEach(function (k) {
      const r = core.res[k], name = D.core[k][0];
      const pend = uniqueBest().filter(function (c) { return (c.grade === 'IP' || c.grade === 'PL') && coreSets[k].has(c.code) && !core.used.has(c.code); });
      const st = r.have >= r.need ? 'done' : pend.length ? 'ip' : 'none';
      h += '<tr><td><b>' + esc(name) + '</b> <span class="muted">[' + k + ']</span><details class="sm"><summary>Approved courses (' + D.core[k][2].length + ')</summary>' + D.core[k][2].map(function (c) { return '<span class="cc' + (best(c) && passed(best(c).grade) ? ' have' : '') + '" title="' + esc(LSC.get(c) || '') + '">' + c + '</span>'; }).join(' ') + '</details></td>' +
        '<td class="num">' + r.need + '</td><td>' + pill(st, st === 'done' ? '✓ Done' : crs(Math.min(r.have, r.need)) + ' of ' + r.need) +
        (r.list.length ? ' <span class="sm">' + cl(r.list) + '</span>' : '') + (r.from30 ? ' <span class="sm">+' + crs(r.from30) + ' extra science hours</span>' : '') + (st !== 'done' && pend.length ? ' <span class="sm">coming: ' + cl(pend) + '</span>' : '') + '</td></tr>';
    });
    h += '</tbody></table><p class="note">A course counts in one category only. Science hours past 6 move to the Component Area Option, as Lone Star’s catalog says. Only the first 3 hours of a 4-hour math course count toward Mathematics [20]. ' +
      'When you finish all 42 hours, ask Lone Star to mark you <b>core complete</b>: Texas public universities then accept the whole block, and BYU waives most of its general education (see the BYU tab).</p></section></div>';
    const left = as.rows.filter(function (x) { return x.s.st !== 'done' && x.s.st !== 'low'; });
    h += '<section class="panel"><h2>Still to take for the AS</h2>' + (left.length ? '<p>' + left.map(function (x) { return '<span class="cc">' + x.r.a[0].replace('+', ' + ') + ' · ' + x.r.t + (x.s.st === 'ip' ? ' (in progress)' : x.s.st === 'pl' ? ' (planned)' : '') + '</span>'; }).join(' ') + '</p>' : '<p>All named courses are done.</p>') +
      as.slots.filter(function (s) { return s.h < s.need; }).map(function (s) { return '<p class="sm">' + crs(s.need - s.h) + ' more hours: ' + s.t + '</p>'; }).join('') + '</section>';
    return h;
  }

  function reqTable(groups, rowFn, label) {
    let h = '';
    groups.forEach(function (G) {
      h += '<h3>' + G.g + '</h3><table class="ct req"><thead><tr><th>' + label + '</th><th class="num">Cr</th><th>Lone Star</th><th>Status</th></tr></thead><tbody>';
      G.rows.forEach(function (r) {
        const s = rowFn(r);
        h += '<tr><td>' + (r.c ? '<b>' + r.c + '</b> ' : '') + '<span class="sm">' + r.t + '</span>' + (r.n ? '<div class="sm muted">' + r.n + '</div>' : '') + '</td><td class="num">' + r.cr + '</td><td class="sm">' + (r.lsc.length ? r.lsc.map(function (a) { return '<span class="nw">' + a.replace('+', ' + ') + '</span>'; }).join(' or ') : '–') + '</td><td>' + pill(s.st) + ' <span class="sm">' + esc(s.msg) + '</span></td></tr>';
      });
      h += '</tbody></table>';
    });
    return h;
  }

  function vByu() {
    const M = byuMaps(), core = coreAlloc(), rel = religionNeed(), ge = byuGe();
    let h = '<p class="intro">BYU’s own equivalency list for Lone Star College (' + Object.keys(D.byu).length + ' courses, read ' + D.asOf + ') decides the matches marked ✓. A course must earn a <b>C− or better</b> to count as a BYU course; lower passing grades come in as elective credit. ' +
      'A course BYU has not evaluated needs its syllabus sent to <b>transfer@byu.edu</b>, and the department’s decision is final.</p>';
    // EC EN 240 B-average check
    const trio = [best('MATH 2414'), best('PHYS 2425'), bestOf(attempts('COSC 1436').concat(attempts('ENGR 2304')))].filter(function (c) { return c && isGpa(c.grade); });
    if (trio.length) {
      const g = gpaOf(trio);
      h += '<p class="' + (g.g >= 3 ? 'okbox' : 'warn') + '">EC EN 240 needs a B average in Calculus 2, Physics 1 and Intro to Computer Science. Your matching Lone Star grades (' + cl(trio) + ') average <b>' + fmt(g.g) + '</b>' + (trio.length < 3 ? ' so far' : '') + '.</p>';
    }
    h += '<div class="pcols"><section class="panel"><h2>BYU Electrical Engineering (BS, 2026–2027)</h2>' + reqTable(BYU_REQ, function (r) { return byuRow(r, M); }, 'BYU course') +
      '<p class="note">From the BYU catalog and the department flowchart. The <a href="./#/deg-byu-ee">BYU EE degree map</a> shows prerequisites and the electives in each area.</p></section>';
    h += '<section class="panel"><h2>BYU University Core (general education)</h2>';
    h += core.tot >= 42 ? '<p class="okbox">Texas Core complete (42 hours). BYU waives most of the University Core for a completed general education program of 30 or more hours. Still required: American Heritage, Advanced Written and Oral Communication, Languages of Learning, and religion.</p>'
      : '<p class="note" style="margin-top:0">If you finish the whole Texas Core (' + crs(core.tot) + ' of 42 hours now) and Lone Star certifies it, BYU waives most of this list. Otherwise BYU checks each course. The EE AS by itself does not complete the Core.</p>';
    h += '<table class="ct req"><tbody>';
    BYU_GE.forEach(function (a) {
      const r = ge[a];
      const st = r.have.length ? 'done' : r.soon.length ? 'ip' : 'none';
      const waived = core.tot >= 42 && ['American Heritage', 'Languages of Learning'].indexOf(a) < 0;
      h += '<tr><td><b>' + a + '</b>' + (r.n ? '<div class="sm muted">' + r.n + '</div>' : '') + '</td><td>' + (waived && st !== 'done' ? pill('done', 'Waived') : pill(st)) + ' <span class="sm">' + (r.have.length ? cl(r.have) : r.soon.length ? 'coming: ' + cl(r.soon) : a === 'American Heritage' && r.part && r.part.length ? 'has ' + r.part.join(', ') + '; needs the other half' : '') + '</span></td></tr>';
    });
    h += '<tr><td><b>Advanced Written and Oral Communication</b><div class="sm muted">WRTG 312 or 316 at BYU, already in the major.</div></td><td>' + pill('byu') + '</td></tr>';
    h += '<tr><td><b>Religion</b><div class="sm muted">Fall 2026 policy: transfer credit lowers the requirement (0–29 credits: 14 hours, 30–59: 12, 60 or more: 8). Dual credit from high school and exam credit do not count toward that.</div></td><td>' + pill('byu', rel.need + ' religion hours') + ' <span class="sm">' + crs(rel.h) + ' eligible transfer credits so far</span></td></tr>';
    h += '</tbody></table><p class="note">GE areas come from BYU’s equivalency list. BYU only accepts its own AP and IB equivalencies and does not accept CLEP.</p></section></div>';
    h += sources([['BYU Transfer Equivalency Search', 'https://commtech.byu.edu/noauth/transferEquivalency'], ['BYU transfer credit policy', 'https://enrollment.byu.edu/registrar/transfer-credit-policy'], ['BYU EE program (catalog)', 'https://catalog.byu.edu/programs/34594/program-information-aoYks'], ['Department flowchart 2026–27', 'https://ece.byu.edu/0000019e-2348-dcaa-a5ff-637967ba0001/ee-flowchart-26-27'], ['Religion credit calculator', 'https://religion.byu.edu/religion-credit-calculator']]);
    return h;
  }

  function vUtah() {
    const ge = uuGe();
    let h = '<p class="warn"><b>U of U matches here are estimates.</b> The University of Utah’s equivalency guide is behind a security check, so this page could not read the official Lone Star list. Matches are by course content and marked “likely”. Before counting on one, look the course up in the ' +
      '<a href="https://registrar.utah.edu/transfer-credit-equivalency-guide.php" target="_blank" rel="noopener">U of U Transfer Credit Equivalency Guide</a> and write the official result on the Other schools tab.</p>' +
      '<p class="intro">The U accepts non-remedial courses from accredited colleges with a D− or better, but the EE degree needs a <b>C or better in the calculus courses</b> and a <b>C− or better</b> in the other major courses, and all major courses must be letter graded. ' +
      'It also needs a 2.5 cumulative GPA and a 2.5 technical GPA in U courses, 120 total hours, and 40 upper-division hours. Out-of-state courses the U has not reviewed come in as elective credit at first.</p>';
    h += '<div class="pcols"><section class="panel"><h2>U of U Electrical Engineering (BS, 2026–2027)</h2>' + reqTable(UU_REQ, uuRow, 'U of U course') +
      '<p class="note">From the ECE department’s degree checklist and the 2026–2027 four-year plans (traditional calculus path). The engineering calculus path (MATH 1310 and 1320) is the other option.</p></section>';
    h += '<section class="panel"><h2>U of U general education</h2><p class="note" style="margin-top:0">The U says an AS or AA from an accredited out-of-state college clears the writing and intellectual exploration areas, but pre-engineering and applied degrees do not. Ask whether the Lone Star EE AS counts. American institutions and math must be done either way.</p><table class="ct req"><tbody>';
    UU_GE.forEach(function (g) {
      const r = ge[g[0]];
      const st = r.have.length ? 'likely' : r.soon.length ? 'ip' : g[2] && /^Met by/.test(g[2]) ? 'byu' : 'none';
      h += '<tr><td><b>' + g[1] + '</b> <span class="muted">' + g[0] + '</span>' + (g[2] ? '<div class="sm muted">' + g[2] + '</div>' : '') + '</td><td>' + pill(st, st === 'byu' ? 'In the major' : null) + ' <span class="sm">' + (r.have.length ? cl(r.have) : r.soon.length ? 'coming: ' + cl(r.soon) : '') + '</span></td></tr>';
    });
    h += '</tbody></table></section></div>';
    h += sources([['U of U EE degree requirements', 'https://www.ece.utah.edu/ee-requirements/'], ['EE checklist (PDF)', 'https://www.ece.utah.edu/wp-content/uploads/2026/02/EE-Checklist-Feb-4-2026.pdf'], ['Sample 4-year plan 2026–27 (PDF)', 'https://www.ece.utah.edu/wp-content/uploads/2026/09/EE-Trad.-Math-Flowchart-Sep.-15-1.pdf'], ['Transfer credit rules', 'https://transfer.utah.edu/transfer-credit.php'], ['Catalog: ELENBS', 'https://catalog.utah.edu/programs/ELENBS']]);
    return h;
  }

  function vOther() {
    let h = '<div class="pcols"><section class="panel"><h2>Texas public universities</h2>' +
      '<p>Lone Star courses use the Texas Common Course Numbering System, so a course like MATH 2413 has the same number at every Texas public college, and Texas public universities must accept those lower-division courses.</p>' +
      '<p>Two things help most: finishing the whole <b>42-hour Texas Core</b> (the university then accepts the Core as a block), and following Lone Star’s engineering plan, which Lone Star aligned with the state’s Field of Study curriculum for engineering.</p>' +
      '<p>Engineering programs still set their own grade minimums and admission GPAs. For Texas A&amp;M, see the <a href="./#/deg-tamu-ee">Texas A&amp;M EE degree map</a> on this site.</p></section>' +
      '<section class="panel"><h2>Any other university</h2><p><a href="https://www.transferology.com/" target="_blank" rel="noopener">Transferology</a> checks how courses transfer to many schools. Most universities also publish an equivalency search; search for the school’s name with “transfer equivalency”.</p>' +
      '<p>Track a school here: add it, then type each course’s equivalent as you find it. It saves in this browser with your courses.</p>' +
      '<div class="addf"><label class="wide">School name<input id="s-name" placeholder="University of Houston"></label><button type="button" class="btn pri" data-act="s-add">Add school</button></div></section></div>';
    const list = uniqueBest().sort(function (a, b) { return a.code.localeCompare(b.code); });
    S.schools.forEach(function (sc) {
      h += '<section class="panel" data-sid="' + sc.id + '"><div class="phead"><h2>' + esc(sc.name) + '</h2><button type="button" class="btn danger" data-act="s-del">' + (sDel === sc.id ? 'Click again to remove' : 'Remove school') + '</button></div>';
      if (!list.length) h += '<p class="muted">Add courses first.</p>';
      else {
        h += '<div class="scroll"><table class="ct"><thead><tr><th>Lone Star course</th><th>Grade</th><th>Equivalent at ' + esc(sc.name) + '</th></tr></thead><tbody>';
        list.forEach(function (c) { h += '<tr><td><b>' + esc(c.code) + '</b> <span class="sm">' + esc(c.title) + '</span></td><td>' + esc(GLABEL[c.grade] || c.grade) + '</td><td><input data-eq="' + esc(c.code) + '" value="' + esc((sc.map || {})[c.code] || '') + '" placeholder="e.g. MATH 1431, elective, does not transfer"></td></tr>'; });
        h += '</tbody></table></div>';
      }
      h += '</section>';
    });
    return h;
  }
  let sDel = null, clearArm = false;

  function vCatalog() {
    const subs = Array.from(new Set(D.lsc.map(function (c) { return c[0].slice(0, 4); }))).sort();
    return '<p class="intro">Every course in the ' + esc(D.lscCatalog.replace(/^\s*/, 'Lone Star ').replace(' - ', '–')) + ' (' + D.lsc.length + ' courses), with its Texas Core category and how it transfers. Courses marked <span class="tag">workforce</span> belong to career and technical (AAS) programs; Lone Star notes these often do not transfer to universities.</p>' +
      '<div class="addf"><label class="wide">Search<input id="c-q" type="search" value="' + esc(catQ) + '" placeholder="calculus, ENGR, 2305..."></label>' +
      '<label>Subject<select id="c-sub"><option value="">All subjects</option>' + subs.map(function (s) { return '<option' + (s === catSub ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
      '<label class="chk"><input type="checkbox" id="c-ee"' + (catEE ? ' checked' : '') + '> EE plan and Core only</label>' +
      '<label class="chk"><input type="checkbox" id="c-ac"' + (catAc ? ' checked' : '') + '> Hide workforce courses</label></div><div id="c-out">' + catRows() + '</div>';
  }
  let catEE = false, catAc = false;
  const EE_SET = new Set([].concat.apply([], AS_NAMED.map(function (r) { return r.a.join('+').split('+'); })).concat(ENGR_ELECT, ['COSC 1436', 'COSC 1437', 'COSC 2436', 'CHEM 1412', 'PHIL 2306', 'SPCH 1315', 'EDUC 1300']));
  function catRows() {
    const q = catQ.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const rows = D.lsc.filter(function (c) {
      if (catSub && c[0].slice(0, 4) !== catSub) return false;
      if (catEE && !EE_SET.has(c[0]) && !coreCats(c[0]).length) return false;
      if (catAc && c[3] === 'w') return false;
      const hay = (c[0] + ' ' + c[0].replace(' ', '') + ' ' + c[1]).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
    let h = '<p class="sm muted">' + rows.length + ' course' + (rows.length === 1 ? '' : 's') + '</p><div class="scroll"><table class="ct"><thead><tr><th>Course</th><th>Title</th><th class="num">Cr</th><th>Texas Core</th><th>BYU</th><th>U of U (likely)</th><th></th></tr></thead><tbody>';
    rows.slice(0, catN).forEach(function (c) {
      const b = best(c[0]);
      h += '<tr><td><b>' + c[0] + '</b></td><td>' + esc(c[1]) + (c[3] === 'w' ? ' <span class="tag">workforce</span>' : '') + '</td><td class="num">' + crGuess(c[0]) + '</td><td class="sm">' + coreCats(c[0]).concat(coreSets['90'].has(c[0]) && !coreCats(c[0]).length ? ['90'] : []).map(function (k) { return D.core[k][0]; }).join(', ') + '</td>' +
        '<td class="sm">' + esc(byuText(c[0])) + '</td><td class="sm">' + esc(uuText(c[0])) + '</td><td>' + (b ? '<span class="tag">' + esc(GLABEL[b.grade]) + '</span>' : '<button type="button" class="btn sm" data-act="c-add" data-code="' + c[0] + '">Add</button>') + '</td></tr>';
    });
    h += '</tbody></table></div>';
    if (rows.length > catN) h += '<div class="btns"><button type="button" class="btn" data-act="c-more">Show more (' + (rows.length - catN) + ' left)</button></div>';
    return h;
  }

  function sources(list) { return '<p class="dsrc"><b>Sources:</b> ' + list.map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a>'; }).join(' · ') + '</p>'; }

  const VIEWS = { courses: vCourses, gpa: vGpa, lsc: vLsc, byu: vByu, utah: vUtah, other: vOther, catalog: vCatalog };
  function render() {
    renderSummary(); renderTabs();
    app.innerHTML = VIEWS[tab]();
    if (tab === 'gpa') quick();
  }
  function route() {
    const h = location.hash.replace('#', '');
    tab = VIEWS[h] ? h : (S.courses.length ? 'lsc' : 'courses');
    render();
  }
  window.addEventListener('hashchange', route);

  // ---------- events ----------
  let lastTerm = nowTerm(), lastGrade = 'A', lastSrc = 'LSC';
  function addCourse(c) {
    c.id = uid(); c.code = normCode(c.code);
    if (!c.title) c.title = LSC.get(c.code) || '';
    if (!(c.cr >= 0)) c.cr = crGuess(c.code);
    S.courses.push(c);
  }
  function commit() { save(); render(); }
  app.addEventListener('input', function (e) {
    const t = e.target;
    if (t.id === 'a-code') {
      const code = normCode(t.value);
      if (LSC.has(code)) {
        const ti = document.getElementById('a-title'), cr = document.getElementById('a-cr');
        if (!ti.value || ti.dataset.auto) { ti.value = LSC.get(code); ti.dataset.auto = '1'; }
        if (!cr.value || cr.dataset.auto) { cr.value = crGuess(code); cr.dataset.auto = '1'; }
      }
    } else if (t.id === 'a-title' || t.id === 'a-cr') delete t.dataset.auto;
    else if (t.id === 'c-q') { catQ = t.value; catN = 150; document.getElementById('c-out').innerHTML = catRows(); }
    else if (t.id === 'g-t' || t.id === 'g-n') { tgt[t.id === 'g-t' ? 't' : 'n'] = t.value; document.getElementById('g-out').innerHTML = targetText(gpaOf(allGpa())); }
    else if (t.id === 'q-g' || t.id === 'q-h' || t.classList.contains('q-c')) quick();
    else if (t.dataset.eq !== undefined) {
      const sc = S.schools.find(function (x) { return x.id === t.closest('[data-sid]').dataset.sid; });
      sc.map = sc.map || {}; sc.map[t.dataset.eq] = t.value; save();
    }
  });
  app.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.closest && e.target.closest('.addf') && e.target.tagName === 'INPUT') {
      const b = e.target.closest('.addf').querySelector('[data-act]'); if (b) { e.preventDefault(); b.click(); }
    }
  });
  app.addEventListener('change', function (e) {
    const t = e.target;
    const row = t.closest('tr[data-id]');
    if (row && t.dataset.f) {
      const c = S.courses.find(function (x) { return x.id === row.dataset.id; });
      if (!c) return;
      const f = t.dataset.f;
      c[f] = f === 'cr' ? Math.max(0, parseFloat(t.value) || 0) : t.value;
      if (f === 'title') { save(); return; }
      commit(); return;
    }
    const pr = t.closest('tr[data-pv]');
    if (pr && t.dataset.pf) { const p = preview[+pr.dataset.pv]; p[t.dataset.pf] = t.type === 'checkbox' ? t.checked : t.dataset.pf === 'cr' ? parseFloat(t.value) || 0 : t.value; return; }
    if (t.id === 'pv-all') { preview.forEach(function (p) { p.on = t.checked; }); document.getElementById('pv').innerHTML = previewHtml(); return; }
    if (t.id === 'c-sub') { catSub = t.value; catN = 150; document.getElementById('c-out').innerHTML = catRows(); return; }
    if (t.id === 'c-ee') { catEE = t.checked; catN = 150; document.getElementById('c-out').innerHTML = catRows(); return; }
    if (t.id === 'c-ac') { catAc = t.checked; catN = 150; document.getElementById('c-out').innerHTML = catRows(); return; }
    if (t.classList.contains('q-gr')) { quick(); return; }
    if (t.id === 'txfile' && t.files.length) { readFiles(t.files); t.value = ''; return; }
    if (t.id === 'imp' && t.files[0]) { importFile(t.files[0]); t.value = ''; }
  });
  app.addEventListener('click', function (e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act !== 'clear') clearArm = false;
    if (act !== 's-del') sDel = null;
    if (act === 'add') {
      const code = normCode(document.getElementById('a-code').value);
      if (!/^[A-Z]{2,5} \d{4}$/.test(code)) { toast('Enter a course code like MATH 2413.'); document.getElementById('a-code').focus(); return; }
      lastTerm = document.getElementById('a-term').value; lastGrade = document.getElementById('a-grade').value; lastSrc = document.getElementById('a-src').value;
      const crv = document.getElementById('a-cr').value;
      addCourse({ code: code, title: document.getElementById('a-title').value.trim(), cr: crv === '' ? NaN : parseFloat(crv), term: lastTerm, grade: lastGrade, src: lastSrc });
      commit(); toast('Added ' + code + '.'); const f = document.getElementById('a-code'); if (f) f.focus();
    } else if (act === 'del') {
      const id = b.closest('tr').dataset.id, i = S.courses.findIndex(function (x) { return x.id === id; });
      const gone = S.courses.splice(i, 1)[0]; commit();
      toast('Removed ' + gone.code + '.', function () { S.courses.splice(i, 0, gone); commit(); });
    } else if (act === 'parse') {
      preview = parseTranscript(document.getElementById('tx').value); document.getElementById('pv').innerHTML = previewHtml();
    } else if (act === 'sample') {
      document.getElementById('tx').value = 'Example only (not a real transcript):\n2025 Fall\nENGL 1301   Composition I            3.000  3.000  A   12.000\nMATH 2413   Calculus I               4.000  4.000  B   12.000\nENGR 1201   Introduction to Engineering 2.000 2.000 A  8.000\n2026 Spring\nMATH 2414   Calculus II              4.000  0.000      0.000\nPHYS 2425   University Physics I     4.000  0.000      0.000';
    } else if (act === 'pv-add') {
      let n = 0;
      preview.forEach(function (p) { if (!p.on) return; addCourse({ code: p.code, title: p.title, cr: p.cr, term: p.term, grade: p.grade, src: 'LSC' }); n++; });
      preview = null; commit(); toast('Added ' + n + ' course' + (n === 1 ? '' : 's') + '.');
    } else if (act === 'pv-cancel') { preview = null; document.getElementById('pv').innerHTML = ''; }
    else if (act === 'export') download('course-planner-backup.json', JSON.stringify(S, null, 1), 'application/json');
    else if (act === 'csv') {
      const q = function (s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      download('courses.csv', ['Course,Title,Credits,Term,Grade,Where,BYU,U of U (likely)'].concat(S.courses.map(function (c) { return [c.code, c.title, c.cr, c.term, GLABEL[c.grade], SLABEL[c.src], byuText(c.code), uuText(c.code)].map(q).join(','); })).join('\n'), 'text/csv');
    } else if (act === 'clear') {
      if (!clearArm) { clearArm = true; render(); return; }
      const keep = S; S = { v: 1, courses: [], schools: [] }; clearArm = false; commit();
      toast('Deleted everything.', function () { S = keep; commit(); });
    } else if (act === 'c-add') { const code = b.dataset.code; addCourse({ code: code, cr: NaN, term: lastTerm, grade: 'PL', src: 'LSC' }); save(); renderSummary(); document.getElementById('c-out').innerHTML = catRows(); toast('Added ' + code + ' as planned. Change the grade on My courses.'); }
    else if (act === 'c-more') { catN += 300; document.getElementById('c-out').innerHTML = catRows(); }
    else if (act === 'q-more') { qRows++; const tb = document.querySelector('#q-t tbody'); tb.insertAdjacentHTML('beforeend', '<tr><td><input class="q-c" type="number" min="0" max="12" step="0.5" placeholder="Credits"></td><td><select class="q-gr">' + opts([['', 'Grade']].concat(GRADES.slice(0, 12)), '') + '</select></td></tr>'); }
    else if (act === 's-add') { const n = document.getElementById('s-name').value.trim(); if (!n) return; S.schools.push({ id: uid(), name: n, map: {} }); commit(); }
    else if (act === 's-del') {
      const id = b.closest('[data-sid]').dataset.sid;
      if (sDel !== id) { sDel = id; render(); return; }
      S.schools = S.schools.filter(function (x) { return x.id !== id; }); sDel = null; commit();
    }
  });
  function quick() {
    let h = parseFloat((document.getElementById('q-h') || {}).value) || 0, g = parseFloat((document.getElementById('q-g') || {}).value);
    let p = h && !isNaN(g) ? g * h : 0; if (isNaN(g)) h = 0;
    document.querySelectorAll('#q-t tr').forEach(function (r) {
      const c = parseFloat(r.querySelector('.q-c').value), gr = r.querySelector('.q-gr').value;
      if (c > 0 && isGpa(gr)) { h += c; p += c * PTS[gr]; }
    });
    const o = document.getElementById('q-out'); if (o) o.innerHTML = 'GPA: <b>' + (h ? fmt(p / h) : '–') + '</b>' + (h ? ' over ' + crs(h) + ' hours' : '');
  }
  const isImg = function (f) { return /^image\//.test(f.type) || /\.(png|jpe?g|webp|bmp|gif)$/i.test(f.name || ''); };
  let reading = false;
  async function readFiles(list) {
    const files = Array.from(list || []);
    if (!files.length || reading) return;
    reading = true;
    const pv = document.getElementById('pv');
    const status = function (m) { const el = document.getElementById('pv'); if (el) el.innerHTML = '<p class="busy">' + esc(m) + '…</p>'; };
    try {
      const parts = [], jsonRows = [], jsonText = [];
      const imgs = files.filter(isImg);
      for (const f of files) {
        if (isImg(f)) continue;
        if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { status('Reading ' + f.name); parts.push((await pdfLines(f)).join('\n')); continue; }
        const body = await f.text();
        if (looksJson(body)) {
          let j = null; try { j = JSON.parse(body.replace(/^\uFEFF/, '')); } catch (e) { j = null; }
          if (j) { jsonRows.push.apply(jsonRows, parseJson(j)); jsonText.push(body); continue; }
        }
        parts.push(body);
      }
      if (imgs.length) parts.push(await ocrImages(imgs, status));
      const txt = parts.join('\n');
      const tx = document.getElementById('tx'); if (tx) tx.value = txt || jsonText.join('\n');
      preview = dedupeRows(jsonRows.concat(txt ? parseTranscript(txt) : []));
      if (document.getElementById('pv')) document.getElementById('pv').innerHTML = previewHtml();
      if (imgs.length && preview.length) toast('Read ' + imgs.length + ' screenshot' + (imgs.length === 1 ? '' : 's') + '. Text reading can slip on a letter or digit, so check each row.');
      else toast('Read ' + files.length + ' file' + (files.length === 1 ? '' : 's') + '.');
    } catch (err) {
      if (pv) pv.innerHTML = '';
      toast(imgs_msg(err));
    }
    reading = false;
  }
  function imgs_msg(err) { return err && err.message === 'load' ? 'Could not load the text reader (it needs an internet connection the first time). Paste the text instead.' : 'Could not read that file. Paste the text instead.'; }
  async function importFile(f) {
    try {
      const s = JSON.parse(await f.text());
      if (!s || !Array.isArray(s.courses)) throw new Error('bad');
      const keep = S;
      S = { v: 1, courses: s.courses.filter(function (c) { return c && c.code; }).map(function (c) { return { id: c.id || uid(), code: normCode(c.code), title: String(c.title || ''), cr: +c.cr || 0, term: String(c.term || ''), grade: GLABEL[c.grade] ? c.grade : 'IP', src: SLABEL[c.src] ? c.src : 'LSC', exp: c.exp || '' }; }), schools: Array.isArray(s.schools) ? s.schools : [] };
      commit(); toast('Loaded ' + S.courses.length + ' courses from the backup.', function () { S = keep; commit(); });
    } catch (err) { toast('That file is not a planner backup.'); }
  }

  document.addEventListener('paste', function (e) {
    if (tab !== 'courses' || !e.clipboardData) return;
    const files = Array.from(e.clipboardData.items || []).filter(function (it) { return it.kind === 'file' && /^image\//.test(it.type); }).map(function (it) { return it.getAsFile(); });
    if (!files.length) return;
    e.preventDefault(); readFiles(files);
  });
  app.addEventListener('dragover', function (e) { const p = e.target.closest && e.target.closest('#txpanel'); if (p) { e.preventDefault(); p.classList.add('drop'); } });
  app.addEventListener('dragleave', function (e) { const p = e.target.closest && e.target.closest('#txpanel'); if (p && !p.contains(e.relatedTarget)) p.classList.remove('drop'); });
  app.addEventListener('drop', function (e) {
    const p = e.target.closest && e.target.closest('#txpanel'); if (!p) return;
    e.preventDefault(); p.classList.remove('drop'); readFiles(e.dataTransfer.files);
  });

  // theme toggle shared with the rest of the site
  document.getElementById('theme').addEventListener('click', function () {
    const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const nx = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = nx;
    try { localStorage.setItem('ee.theme', JSON.stringify(nx)); } catch (e) { /* ignore */ }
  });
  const dl = document.getElementById('lsc-codes');
  dl.innerHTML = D.lsc.map(function (c) { return '<option value="' + c[0] + '">' + esc(c[1]) + '</option>'; }).join('');
  window.PLANNER = { parseTranscript: parseTranscript, parseJson: parseJson, pdfLines: pdfLines, ocrImages: ocrImages, ocrFix: ocrFix, state: function () { return S; }, set: function (s) { S = s; save(); route(); }, coreAlloc: coreAlloc, asProgress: asProgress, byuGe: byuGe, byuRow: byuRow, byuMaps: byuMaps, BYU_REQ: BYU_REQ, UU_REQ: UU_REQ, uuRow: uuRow, gpaOf: gpaOf, lscGpaList: lscGpaList, allGpa: allGpa, religionNeed: religionNeed };
  route();
})();
