// Degree maps: the courses of a degree in order, each linked to the tools and lessons on this site.
// Course codes, titles, credits, prerequisites, and order come from the official sources linked on each page
// (BYU and Texas A&M 2026-2027 catalogs and the BYU department flowchart, retrieved 2026-12-06).
// The layout and tool links are this site's own.
(function () {
  'use strict';
  // ---- renderer ----
  // A course is [code, title, credits, prerequisites 'A,B', tools 'id id @Category_name', note].
  const ML = 'Practice on <a href="https://theonlyrealagentp.github.io/math-ladder/" target="_blank" rel="noopener">Math Ladder</a>';
  function toolsFor(spec) {
    const out = [];
    (spec || '').split(' ').filter(Boolean).forEach(function (k) {
      if (k.charAt(0) === '@') {
        const cat = k.slice(1).replace(/_/g, ' ');
        EE.tools.forEach(function (t) { if (t.cat === cat && out.indexOf(t) < 0) out.push(t); });
      } else {
        const t = EE.tools.find(function (x) { return x.id === k; });
        if (t && out.indexOf(t) < 0) out.push(t);
      }
    });
    return out;
  }
  function course(c) {
    const tl = toolsFor(c[4]);
    return '<div class="dc' + (c[0] ? '' : ' ge') + '" data-code="' + c[0] + '" data-pre="' + (c[3] || '') + '" tabindex="0">' +
      '<div class="dh"><b>' + c[0] + '</b><span>' + (c[2] === '' ? '' : c[2] + ' cr') + '</span></div>' +
      '<div class="dt">' + c[1] + '</div>' +
      (c[3] ? '<div class="dp">After ' + c[3].split(',').join(', ') + '</div>' : '') +
      (c[5] ? '<div class="dn">' + c[5] + '</div>' : '') +
      (tl.length ? '<details><summary>' + tl.length + ' tool' + (tl.length === 1 ? '' : 's') + ' on this site</summary>' +
        tl.map(function (t) { return '<a href="#/' + t.id + '">' + t.title + '</a>'; }).join('') + '</details>' : '') +
      '</div>';
  }
  function page(P) {
    EE.add({
      id: P.id, cat: 'Degree maps', title: P.title, desc: P.desc, keys: P.keys,
      html: function () {
        let h = '<p>' + P.intro + '</p>' +
          '<p class="dsrc"><b>Official sources:</b> ' + P.src.map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a>'; }).join(' · ') + '</p>' +
          '<p class="note">Coming from Lone Star College? The <a href="planner.html">course and transfer planner</a> checks your courses against these requirements.</p>' +
          '<p class="note">Hover over or tap a course to see what it needs (amber) and what it leads to (green). Open “tools on this site” for the calculators and lessons that go with it. ' +
          'Requirements change, so confirm your plan with the catalog and your advisor.</p>' +
          '<div class="dmap">' + P.cols.map(function (col) {
            return '<section class="dcol"><h3>' + col.t + (col.s ? ' <span>' + col.s + '</span>' : '') + '</h3>' + col.c.map(course).join('') + '</section>';
          }).join('') + '</div>';
        (P.groups || []).forEach(function (g) {
          h += '<h2>' + g.t + '</h2>' + (g.p ? '<p>' + g.p + '</p>' : '') + (g.c ? '<div class="dgrid">' + g.c.map(course).join('') + '</div>' : '');
        });
        return h + (P.tail || '');
      }
    });
  }
  // Highlight prerequisites and follow-on courses.
  function mark(el) {
    const all = Array.from(document.querySelectorAll('.dc'));
    all.forEach(function (x) { x.classList.remove('sel', 'pre', 'post'); });
    if (!el || !el.dataset.code) return;
    const code = el.dataset.code, pre = el.dataset.pre.split(',');
    all.forEach(function (x) {
      if (!x.dataset.code) return;
      if (x.dataset.code === code) x.classList.add('sel');
      else if (pre.indexOf(x.dataset.code) >= 0) x.classList.add('pre');
      else if (x.dataset.pre.split(',').indexOf(code) >= 0) x.classList.add('post');
    });
  }
  ['mouseover', 'focusin', 'click'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      const el = e.target.closest && e.target.closest('.dc');
      if (el) mark(el); else if (ev === 'click' && document.querySelector('.dc.sel')) mark(null);
    });
  });
  const CIRC = '@Circuit_analysis @AC_circuits_and_power ref-formulas';
  const ELEC = '@Diodes_and_transistors @Op-amps fl-bode fl-rc';
  const SIG = 'sg-freq sg-fourier sg-conv sg-alias sg-dft sg-rms sg-energy ref-laplace ref-fourier ref-ztransform ct-tf ct-step ct-first-order ct-second-order fl-bode';
  const DSP = '@Signals_and_DSP ref-ztransform';
  const EM = '@Electromagnetics rf-coax rf-rlgc rf-zin rf-vswr rf-smith rf-quarterwave rf-stub rf-length';
  const LOGIC = 'dg-base dg-signed dg-arith dg-gray dg-bcd dg-bool dg-minterms dg-gates dg-flipflops dg-counter dg-timing dg-noise ref-boolean ref-logic-levels';
  const ARCH = 'dg-cpu dg-cache dg-memory dg-ieee dg-arith dg-signed';
  const EMBED = 'dg-uart dg-timer dg-i2c dg-debounce dg-bitwise dg-crc dg-memory op-adc';
  const COMM = 'cm-ber cm-ebn0 cm-shannon cm-nyquist cm-symbol cm-pcm cm-noise cm-am cm-fm gn-prob';
  const ANT = 'cm-dipole cm-aperture cm-dish cm-patch cm-farfield cm-friis cm-eirp';
  const SEMI = 'sd-carriers sd-conductivity sd-pn sd-shockley sd-mosfet-id em-hall em-drift';
  const PHYS2 = 'em-coulomb em-charge-fields em-capacitance em-bfield em-wire-force em-lorentz em-faraday em-inductance ohm res-combo rc-rl';

  page({
    id: 'deg-byu-ee',
    title: 'BYU Electrical Engineering degree map',
    desc: 'The BYU BS in Electrical Engineering (2026–2027) in prerequisite order, with the tools and lessons that go with each course.',
    keys: 'byu degree flowchart map courses plan prerequisites ec en ecen electrical curriculum major',
    intro: 'This follows the department flowchart for the <b>BS in Electrical Engineering, 2026–2027</b> (90 major credit hours). ' +
      'The official flowchart is a prerequisite diagram and only names the junior core and capstone terms, so the first three columns here are <b>stages in prerequisite order, not an official semester plan</b>. ' +
      'The department’s semester plan (the Major Academic Plan) is linked from the catalog page.',
    src: [
      ['Department flowchart 2026–27 (PDF)', 'https://ece.byu.edu/0000019e-2348-dcaa-a5ff-637967ba0001/ee-flowchart-26-27'],
      ['Department EE page', 'https://ece.byu.edu/electrical-engineering'],
      ['Catalog: Electrical Engineering (BS)', 'https://catalog.byu.edu/programs/34594/program-information-aoYks'],
      ['Department course list', 'https://ece.byu.edu/classes']
    ],
    cols: [
      { t: 'Start', s: 'before EC EN 240', c: [
        ['EC EN 191', 'New Student Seminar', 0.5, '', '', ''],
        ['EC EN 192', 'Freshman Project', 1, '', 'ohm led divider pc-color-decode', 'Taken with EC EN 191.'],
        ['C S 111', 'Introduction to Computer Science', 3, '', '', ''],
        ['MATH 112', 'Calculus 1', 4, '', '', ML],
        ['MATH 113', 'Calculus 2', 4, 'MATH 112', '', ML],
        ['PHSCS 121', 'Introduction to Newtonian Mechanics', 3, '', '', ''],
        ['CHEM 105/111', 'General College Chemistry 1 or Principles of Chemistry 1', 4, '', '', 'Choose one.']
      ] },
      { t: 'Foundation', s: 'math, physics, computing', c: [
        ['PHSCS 220', 'Introduction to Electricity and Magnetism', 3, 'MATH 113,PHSCS 121', PHYS2, ''],
        ['MATH 213', 'Elementary Linear Algebra', 2, 'MATH 112', 'gn-linsolve', ''],
        ['MATH 215', 'Computational Linear Algebra', 1, 'MATH 112', 'gn-linsolve', ''],
        ['MATH 314', 'Calculus of Several Variables', 3, 'MATH 113', 'em-maxwell', ML],
        ['MATH 334', 'Ordinary Differential Equations', 3, 'MATH 213,MATH 113', 'ref-laplace rc-rl rlc-step ct-first-order ct-second-order', ''],
        ['C S 235', 'Data Structures and Algorithms', 3, 'C S 111', '', '']
      ] },
      { t: 'Sophomore core', s: 'EC EN', c: [
        ['EC EN 240', 'Circuit Analysis and Laboratory', 4, 'MATH 113,PHSCS 121,C S 111', CIRC, 'Needs a B average in the three prerequisites.'],
        ['EC EN 224', 'Introduction to Computer Systems', 3, 'C S 111', 'dg-base dg-signed dg-arith dg-bitwise dg-ieee dg-ascii dg-memory', ''],
        ['EC EN 225', 'Computer Systems Laboratory', 1, '', 'dg-subnet dg-ascii', 'Taken with EC EN 224.']
      ] },
      { t: 'Junior core', s: 'Fall', c: [
        ['EC EN 391', 'Junior Seminar', 0.5, 'EC EN 240', '', ''],
        ['EC EN 330', 'Introduction to Embedded System Programming', 4, 'C S 235,EC EN 224', EMBED, ''],
        ['EC EN 340', 'Electronic Circuit Design 1', 4, 'EC EN 240,MATH 213,MATH 215,PHSCS 220', ELEC, ''],
        ['EC EN 380', 'Signals and Systems', 4, 'EC EN 240,MATH 334,MATH 213,MATH 215,PHSCS 220', SIG, '']
      ] },
      { t: 'Junior core', s: 'Winter', c: [
        ['EC EN 390', 'Junior Team Design Project', 3, 'EC EN 330,EC EN 340,EC EN 380', 'gn-tolerance pc-estd wp-trace be-life', ''],
        ['EC EN 360', 'Electromagnetic Fields and Waves', 4, 'EC EN 240,MATH 314,MATH 334,MATH 213,MATH 215,PHSCS 220', EM, ''],
        ['STAT 201', 'Statistics for Engineers and Scientists', 3, 'MATH 112', 'gn-stats gn-prob', '']
      ] },
      { t: 'Senior year', s: 'Fall', c: [
        ['EC EN 475', 'Capstone Design 1', 3, 'EC EN 390,STAT 201', 'gn-tolerance pe-efficiency ps-cost', 'Senior standing.'],
        ['WRTG 312/316', 'Persuasive Writing or Technical Communication', 3, '', '', 'Choose one.'],
        ['', 'EE advanced core electives', 8, '', '', 'At least 8 credits from the three areas below.'],
        ['', 'Technical electives', 8, '', '', '8 more credits; see below.']
      ] },
      { t: 'Senior year', s: 'Winter', c: [
        ['EC EN 476', 'Capstone Design 2', 3, 'EC EN 475', '', 'Must follow EC EN 475 in the next semester.']
      ] }
    ],
    groups: [
      { t: 'Advanced core electives: microelectronics', c: [
        ['EC EN 445', 'Introduction to Mixed-Signal VLSI', 4, 'EC EN 340', 'op-adc sg-quant sg-alias sd-mosfet-id sd-mosfet-amp sd-mirror', 'Fall.'],
        ['EC EN 446', 'Power Electronics', 4, 'EC EN 340', '@Power_electronics mt-dc-motor mt-induction be-solar', 'Winter.'],
        ['EC EN 450', 'Introduction to Semiconductor Devices', 3, 'CHEM 105/111,EC EN 240', SEMI + ' em-photon', 'Fall.'],
        ['EC EN 452', 'Experiments in Integrated Circuit Development', 1, 'EC EN 450', 'sd-conductivity em-hall', 'Fall.']
      ] },
      { t: 'Advanced core electives: signals and systems', c: [
        ['EC EN 487', 'Introduction to Discrete-Time Signal Processing', 4, 'EC EN 380,STAT 201', DSP, 'Winter.'],
        ['EC EN 483', 'Design of Control Systems', 4, 'EC EN 380', '@Control_systems', 'Fall and Winter.'],
        ['EC EN 485', 'Introduction to Digital Communication Theory', 4, 'EC EN 380,STAT 201', COMM, 'Fall.'],
        ['EC EN 471', 'Machine Learning: Foundations and Applications', 4, 'STAT 201,MATH 213,MATH 215,C S 111', 'gn-stats gn-prob', 'Winter. No machine learning tools on this site.']
      ] },
      { t: 'Advanced core electives: electromagnetics', c: [
        ['EC EN 462', 'Electromagnetic Radiation and Propagation', 2, 'EC EN 360', 'em-plane-wave em-poynting em-reflection rf-waveguide ' + ANT, 'Fall, first term.'],
        ['EC EN 464', 'Wireless Communication Circuits', 2, 'EC EN 462', 'rf-sparams rf-cascade rf-noise-temp rf-lmatch rf-pi-t rf-tank rf-microstrip fl-oscillator', 'Fall, second term.'],
        ['EC EN 466', 'Introduction to Optical Engineering', 2, 'EC EN 462', 'em-snell em-reflection cm-fiber-na cm-fiber-budget em-photon', 'Fall, second term.']
      ] },
      { t: 'Technical electives: computer engineering',
        p: 'The remaining 8 credits can come from more advanced core electives, these EC EN courses, or approved computer science, math, and physics courses listed on the flowchart.',
        c: [
          ['EC EN 320', 'Fundamentals of Digital Systems', 4, 'EC EN 224', LOGIC, 'Winter.'],
          ['EC EN 423', 'Computer Organization', 4, 'EC EN 320', ARCH, 'Winter.'],
          ['EC EN 426', 'Computer Networks', 4, 'EC EN 330', 'dg-subnet dg-crc dg-parity dg-hamming cm-erlang', ''],
          ['EC EN 427', 'Embedded Systems', 4, 'EC EN 330,EC EN 320', EMBED, 'Fall.'],
          ['EC EN 433', 'Introduction to Robotics and Autonomy', 4, 'MATH 213,MATH 215,MATH 113,STAT 201', 'ct-pid-tune ct-pid-discrete mt-stepper mt-gear mt-dc-motor', 'Fall.'],
          ['PHSCS 222', 'Modern Physics', 3, 'PHSCS 220', 'em-photon sd-carriers', '']
        ] },
      { t: 'What this site does not cover',
        p: 'There are no tools here for programming and data structures (C S 111, C S 235 and the computer science electives), machine learning (EC EN 471), VLSI layout, or phase-locked loops. Seminar, writing, and capstone courses have no calculators.' }
    ]
  });

  const UCC = function (n) { return ['', 'University Core Curriculum', n, '', '', '']; };
  page({
    id: 'deg-tamu-ee',
    title: 'Texas A&M Electrical Engineering degree map',
    desc: 'The Texas A&M BS in Electrical Engineering (2026–2027 catalog) semester by semester, with the tools and lessons that go with each course.',
    keys: 'tamu texas a&m aggie degree plan flowchart map courses semester ecen electrical curriculum major',
    intro: 'This is the eight-semester plan of study in the <b>2026–2027 Texas A&M Undergraduate Catalog for the BS in Electrical Engineering (128 hours)</b>. ' +
      'Every listed course needs a grade of C or better. The department’s own flowchart and elective lists are on the ECEN advising Canvas page, which needs a TAMU login, so this page is built from the public catalog.',
    src: [
      ['Catalog: program requirements', 'https://catalog.tamu.edu/undergraduate/engineering/electrical-computer/electrical-bs/#programrequirementstext'],
      ['Catalog page as PDF', 'https://catalog.tamu.edu/undergraduate/engineering/electrical-computer/electrical-bs/electrical-bs.pdf'],
      ['ECEN course descriptions', 'https://catalog.tamu.edu/undergraduate/course-descriptions/ecen/'],
      ['Department advising', 'https://engineering.tamu.edu/electrical/advising/undergraduate.html']
    ],
    cols: [
      { t: 'Semester 1', s: 'Year 1 Fall · 16 hr', c: [
        ['CHEM 107', 'General Chemistry for Engineering Students', 3, '', '', ''],
        ['CHEM 117', 'General Chemistry for Engineering Students Laboratory', 1, '', '', ''],
        ['ENGL 103/104', 'Rhetoric and Composition', 3, '', '', 'Choose one.'],
        ['ENGR 102', 'Engineering Lab I: Computation', 2, '', 'gn-convert gn-linsolve', ''],
        ['MATH 151', 'Engineering Mathematics I', 4, '', '', ML],
        UCC(3)
      ] },
      { t: 'Semester 2', s: 'Year 1 Spring · 15–16 hr', c: [
        ['ENGR 216', 'Experimental Physics and Engineering Lab II: Mechanics', 2, 'MATH 151,ENGR 102', 'gn-tolerance', 'Also listed as PHYS 216.'],
        ['MATH 152', 'Engineering Mathematics II', 4, 'MATH 151', '', ML],
        ['PHYS 206', 'Newtonian Mechanics for Engineering and Science', 3, 'MATH 151', '', ''],
        UCC(3),
        ['', 'CHEM 120 or University Core Curriculum', '3–4', '', '', '']
      ] },
      { t: 'Semester 3', s: 'Year 2 Fall · 15 hr', c: [
        ['CSCE 120', 'Program Design and Concepts', 3, 'ENGR 102', '', ''],
        ['ECEN 248', 'Introduction to Digital Systems Design', 4, 'MATH 152', LOGIC, ''],
        ['MATH 251', 'Engineering Mathematics III', 3, 'MATH 152', 'em-maxwell', ML + '. MATH 253 is an alternative.'],
        ['PHYS 207', 'Electricity and Magnetism for Engineering and Science', 3, 'PHYS 206,MATH 152', PHYS2, ''],
        ['ENGR 217', 'Experimental Physics and Engineering Lab III: Electricity and Magnetism', 2, 'MATH 152,PHYS 206,ENGR 216', 'ohm divider wheatstone rc-rl', 'Also listed as PHYS 217.']
      ] },
      { t: 'Semester 4', s: 'Year 2 Spring · 16 hr', c: [
        ['ECEN 214', 'Electrical Circuit Theory', 4, 'PHYS 207,ENGR 217,CHEM 107', CIRC + ' op-gain op-summing mt-ideal fl-resonance', 'MATH 308 at the same time.'],
        ['ECEN 250', 'Machine Learning for Electrical Engineering', 3, 'ENGR 102,MATH 251', 'gn-stats gn-prob', 'No machine learning tools on this site.'],
        ['MATH 308', 'Differential Equations', 3, 'MATH 251', 'ref-laplace rc-rl rlc-step ct-first-order ct-second-order', ''],
        ['MATH 311', 'Topics in Applied Mathematics I', 3, 'MATH 251', 'gn-linsolve em-maxwell', ''],
        ['PHYS 222', 'Modern Physics for Engineers', 3, 'PHYS 207', 'em-photon sd-carriers', '']
      ] },
      { t: 'Semester 5', s: 'Year 3 Fall · 16 hr', c: [
        ['ECEN 314', 'Signals and Systems', 3, 'ECEN 214,MATH 308', SIG, ''],
        ['ECEN 322', 'Electric and Magnetic Fields', 3, 'ECEN 214,PHYS 207,MATH 311', EM + ' rf-waveguide cm-dipole', ''],
        ['ECEN 325', 'Electronics', 4, 'MATH 311', ELEC, 'ECEN 314 at the same time.'],
        ['ECEN 340', 'Electric Energy Conversion', 3, 'ECEN 214', 'ac-phasor ps-3ph ps-unbal @Machines_and_transformers pe-buck pe-boost pe-rect3 pe-thyristor', ''],
        ['', 'ENGL 210, COMM 205, or COMM 243', 3, '', '', 'Technical writing or communication.']
      ] },
      { t: 'Semester 6', s: 'Year 3 Spring · 16 hr', c: [
        ['ECEN 303', 'Random Signals and Systems', 3, 'MATH 251,ECEN 248', 'gn-prob gn-stats cm-ber cm-noise op-thermal-noise', ''],
        ['ECEN 350', 'Computer Architecture and Design', 4, 'ECEN 248,CSCE 120', ARCH, 'Also listed as CSCE 350.'],
        ['ECEN 370', 'Electronic Properties of Materials', 3, 'PHYS 222', SEMI + ' em-photon ref-dielectrics ref-conductors', ''],
        UCC(3),
        ['', 'Technical elective', 3, '', '', 'From the catalog list (math, physics, computer science, and others).']
      ] },
      { t: 'Semester 7', s: 'Year 4 Fall · 18 hr', c: [
        ['ECEN 403', 'Electrical Design Laboratory I', 3, 'ECEN 314,ECEN 325,ECEN 350', 'gn-tolerance pe-efficiency wp-trace', 'ECEN 303, 322, and 370 by the same semester.'],
        ['ECEN 399', 'High Impact Professional Development', 0, '', '', ''],
        UCC(6),
        ['', 'ECEN electives', 9, '', '', 'See the list below.']
      ] },
      { t: 'Semester 8', s: 'Year 4 Spring · 16 hr', c: [
        ['ECEN 404', 'Electrical Design Laboratory II', 3, 'ECEN 403', '', ''],
        UCC(3),
        ['', 'ECEN electives', 10, '', '', '']
      ] }
    ],
    groups: [
      { t: 'ECEN electives with matching tools (19 hours)',
        p: 'The catalog allows ECEN 326, 333, 338, 360, 410 to 480, and 489. The catalog names areas of specialization but does not assign courses to tracks. These are the electives this site has tools for.',
        c: [
          ['ECEN 326', 'Electronic Circuits', 4, 'ECEN 314,ECEN 325', 'sd-diffpair sd-mirror sd-bjt-amp sd-mosfet-amp fl-bode fl-oscillator fl-sallen-key ct-bode', ''],
          ['ECEN 420', 'Linear Control Systems', 3, 'ECEN 314,MATH 308', '@Control_systems', ''],
          ['ECEN 423', 'Computer and Wireless Networks', 3, 'MATH 311', 'dg-subnet dg-crc cm-erlang', ''],
          ['ECEN 424', 'Fundamentals of Networking', 3, 'ECEN 303', 'dg-subnet dg-crc', ''],
          ['ECEN 425', 'Radio Frequency and Microwave Engineering', 3, 'ECEN 322', 'rf-sparams rf-vswr rf-smith rf-lmatch rf-stub rf-quarterwave rf-attenuator rf-divider rf-microstrip', ''],
          ['ECEN 431', 'RF Circuits for Wireless Communications', 4, 'ECEN 325', 'rf-cascade rf-noise-temp rf-tank cm-am cm-fm fl-oscillator', ''],
          ['ECEN 432', 'Data Conversion Systems and Circuits', 4, 'ECEN 314,ECEN 325', 'op-adc sg-quant sg-alias cm-pcm', ''],
          ['ECEN 438', 'Power Electronics', 4, 'ECEN 340', '@Power_electronics', ''],
          ['ECEN 441', 'Electronic Motor Drives', 4, 'ECEN 340', 'mt-dc-motor mt-induction mt-torque mt-sync-speed mt-stepper pe-pwm', ''],
          ['ECEN 444', 'Digital Signal Processing', 4, 'ECEN 314', DSP, ''],
          ['ECEN 445', 'Applied Electromagnetic Theory', 3, 'ECEN 322', 'em-plane-wave em-poynting rf-waveguide rf-microstrip rf-stripline ' + ANT, ''],
          ['ECEN 449', 'Microprocessor Systems Design', 3, 'ECEN 248', EMBED, ''],
          ['ECEN 451', 'Antenna Engineering', 3, 'ECEN 322', ANT, ''],
          ['ECEN 455', 'Digital Communications', 4, 'ECEN 314,ECEN 303', COMM + ' dg-hamming', ''],
          ['ECEN 457', 'Operational Amplifiers', 4, 'ECEN 325', '@Op-amps fl-sallen-key fl-mfb-bp', ''],
          ['ECEN 459', 'Power System Fault Analysis and Protection', 4, 'ECEN 340', 'ps-pu ps-symcomp ps-faults ps-fault-xfmr ps-line ps-line-lc', ''],
          ['ECEN 460', 'Power System Operation and Control', 4, 'ECEN 340', 'ps-pu ps-transfer ps-dispatch ps-sil ps-line ps-factors', ''],
          ['ECEN 461', 'Electronic Noise', 3, 'ECEN 325,ECEN 303', 'op-noise op-thermal-noise rf-noise-temp cm-noise', ''],
          ['ECEN 464', 'Optical Engineering', 3, 'ECEN 322,ECEN 370', 'em-snell em-reflection em-photon cm-fiber-na', ''],
          ['ECEN 471', 'Power Management Circuits and Systems', 4, 'ECEN 325', 'pe-linear pe-lm317 pe-buck pe-boost pe-efficiency be-charge', ''],
          ['ECEN 473', 'Microelectronic Device Design', 3, 'ECEN 325,ECEN 370', SEMI, ''],
          ['ECEN 477', 'Photonics: Fiber and Integrated Optics', 4, 'ECEN 322,ECEN 370', 'cm-fiber-na cm-fiber-budget em-snell em-photon', ''],
          ['ECEN 478', 'Wireless Communications', 3, 'ECEN 314', 'cm-fspl cm-link cm-fade cm-fresnel cm-shannon', ''],
          ['ECEN 480', 'RF and Microwave Wireless Systems', 3, 'ECEN 322', 'cm-radar cm-link cm-friis rf-cascade cm-doppler', '']
        ] },
      { t: 'What this site does not cover',
        p: 'There are no tools here for programming (CSCE 120), machine learning (ECEN 250, 427, 429), medical imaging (ECEN 410 to 412), VLSI and digital integrated circuit design (ECEN 454, 468, 474, 475), or device fabrication (ECEN 440, 472). Chemistry, core curriculum, and design laboratory courses have no calculators.' }
    ]
  });
  const GE = function (t, n) { return ['', t, n == null ? 3 : n, '', '', '']; };
  page({
    id: 'deg-uofu-ee',
    title: 'University of Utah Electrical Engineering degree map',
    desc: 'The University of Utah BS in Electrical Engineering (2026–2027) as the department’s sample four-year plan, with the tools and lessons that go with each course.',
    keys: 'utah u of u university of utah degree plan flowchart map courses semester ece electrical curriculum major',
    intro: 'This follows the ECE department’s <b>2026–2027 sample four-year plan for the BS in Electrical Engineering</b> (traditional calculus path) and its degree checklist. ' +
      'Math courses need a C or better and the other major courses a C− or better, all letter graded. The degree needs 120 hours, 40 of them upper division, and a 2.5 GPA overall and in U ECE and CS courses. ' +
      'The prerequisites shown follow the arrows on the department plan. Students coming from Lone Star can check their courses against this list in the <a href="planner.html#utah">transfer planner</a>.',
    src: [
      ['Department degree requirements', 'https://www.ece.utah.edu/ee-requirements/'],
      ['EE checklist (PDF)', 'https://www.ece.utah.edu/wp-content/uploads/2026/02/EE-Checklist-Feb-4-2026.pdf'],
      ['Sample plan 2026–27, traditional calculus (PDF)', 'https://www.ece.utah.edu/wp-content/uploads/2026/09/EE-Trad.-Math-Flowchart-Sep.-15-1.pdf'],
      ['Sample plan 2026–27, engineering calculus (PDF)', 'https://www.ece.utah.edu/wp-content/uploads/2026/09/EE-Engr.-Math-Flowchart-Sept-2026.pdf'],
      ['Catalog: ELENBS', 'https://catalog.utah.edu/programs/ELENBS']
    ],
    cols: [
      { t: 'Semester 1', s: 'Year 1 Fall · 14 hr', c: [
        ['ECE 1220', 'Introduction to ECE, Circuits and Systems', 3, '', 'ohm divider res-combo current-divider dc-solver led', ''],
        ['MATH 1210', 'Calculus I', 4, '', '', ML],
        ['CS 1400', 'Introduction to Programming', 4, '', '', ''],
        GE('General education, such as QUEST (social science or humanities, diversity, ethics)')
      ] },
      { t: 'Semester 2', s: 'Year 1 Spring · 14 hr', c: [
        ['ECE 1230', 'Circuits and Systems I, with lab ECE 1235', 3, 'ECE 1220', CIRC, 'Taken alongside MATH 1220.'],
        ['MATH 1220', 'Calculus II', 4, 'MATH 1210', '', ML],
        ['PHYS 2210', 'Physics for Scientists and Engineers I', 4, 'MATH 1210', '', ''],
        GE('General education, such as Writing 1')
      ] },
      { t: 'Semester 3', s: 'Year 2 Fall · 14 hr', c: [
        ['ECE 2280', 'Circuits and Systems II, with lab ECE 2285', 4, 'ECE 1230', ELEC + ' ' + CIRC, ''],
        ['MATH 2210', 'Calculus III', 3, 'MATH 1220', 'em-maxwell', ML],
        ['PHYS 2220', 'Physics for Scientists and Engineers II', 4, 'PHYS 2210', PHYS2, ''],
        GE('General education, such as American Institutions')
      ] },
      { t: 'Semester 4', s: 'Year 2 Spring · 14 hr', c: [
        ['', 'Breadth elective 1', 3, '', '', 'The department recommends ECE 3610. See the list below.'],
        ['MATH 2250', 'Differential Equations and Linear Algebra', 4, 'MATH 2210', 'ref-laplace rc-rl rlc-step ct-first-order ct-second-order gn-linsolve', 'Or MATH 2270 and MATH 2280.'],
        ['CS 1410', 'Object-Oriented Programming', 4, 'CS 1400', '', 'CS 1420 can replace CS 1400 and 1410.'],
        GE('General education, such as Writing 2')
      ] },
      { t: 'Semester 5', s: 'Year 3 Fall · 13–14 hr', c: [
        ['', 'Breadth elective 2', '3–4', '', '', 'From a different area than breadth elective 1.'],
        ['ECE 3500', 'Signals and Systems, with lab ECE 3505', 4, 'MATH 2250,ECE 2280', SIG, ''],
        GE('General education, such as life science'),
        GE('General education, such as ECE 1030 (international and ethics)')
      ] },
      { t: 'Semester 6', s: 'Year 3 Spring · 13–14 hr', c: [
        ['ECE 3900', 'Junior Seminar', 1, '', '', 'Taken with the upper-division writing course.'],
        ['ECE 3030', 'Technical Communication and Writing for Engineers', 3, '', '', 'Or WRTG 3015 with COMM 1020.'],
        ['ECE 3530', 'Engineering Probability and Statistics', 3, '', 'gn-stats gn-prob cm-ber cm-noise', 'Or CS 3130.'],
        ['', 'ECE technical elective (3000 level)', '3–4', '', '', ''],
        GE('General education, such as fine arts')
      ] },
      { t: 'Semester 7', s: 'Year 4 Fall · 13–16 hr', c: [
        ['ECE 4900', 'Senior Clinic I', 4, 'ECE 3900,ECE 3030', 'gn-tolerance pe-efficiency wp-trace', ''],
        ['', 'ECE technical elective (3000 level)', '3–4', '', '', ''],
        ['', 'ECE depth elective (5000 level)', '3–4', '', '', ''],
        ['', 'Unrestricted ECE technical elective', 3, '', '', 'Any ECE course at the 3000 level or above.']
      ] },
      { t: 'Semester 8', s: 'Year 4 Spring · 13–14 hr', c: [
        ['ECE 4910', 'Senior Clinic II', 4, 'ECE 4900', '', ''],
        ['', 'ECE technical elective (3000 level)', '3–4', '', '', ''],
        ['', 'More technical or math/science electives, if needed', 3, '', '', 'To reach 30 math/science credits and 120 hours.'],
        GE('Remaining general education, if needed')
      ] }
    ],
    groups: [
      { t: 'Breadth electives (2 courses from different areas, C− or better)',
        p: 'Two courses, 6 to 8 credits in all, from two different areas. Check each course’s credits and prerequisites in the U of U catalog.',
        c: [
        ['ECE 3110', 'Analog Circuit Design', '', '', '@Op-amps sd-bjt-amp sd-mosfet-amp sd-diffpair sd-mirror fl-bode', 'Circuits, solid state and MEMS. Spring only.'],
        ['ECE 3200', 'Semiconductor Device Physics', '', '', SEMI + ' em-photon', 'Circuits, solid state and MEMS.'],
        ['ECE 3300', 'Fundamentals of Electromagnetics, with lab ECE 3305', '', '', EM, 'Electromagnetics and optics.'],
        ['ECE 3600', 'Introduction to Electric Power Engineering', '', '', '@Power_systems @Machines_and_transformers', 'Power, controls and robotics.'],
        ['ECE 3610', 'Introduction to Robotics and AI', '', '', 'ct-pid-tune ct-pid-discrete mt-dc-motor mt-stepper mt-gear', 'Power, controls and robotics. The department recommends this one.'],
        ['ECE 5615', 'Classical Control Systems', '', '', '@Control_systems', 'Power, controls and robotics.'],
        ['ECE 3700', 'Digital System Design', '', '', LOGIC, 'Digital design and computer engineering. Also counts as quantitative intensive.'],
        ['ECE 3810', 'Computer Architecture', '', '', ARCH, 'Digital design and computer engineering.']
      ] },
      { t: 'Technical electives (21 credits)',
        p: '15 credits with a C− or better: one 5000-level depth course, three ECE courses at the 3000 level or above, and one unrestricted ECE course at the 3000 level or above (such as ECE 3970, 3980 or 3990). The other 6 credits (D− or better) can be engineering, computer science, math or science classes, including ones taken toward a minor or certificate. The department publishes the current elective list on its advising pages.' },
      { t: 'General education',
        p: 'First experience, American institutions, Writing 1 and 2, quantitative literacy, humanities, fine arts, life science, physical science, social science, upper-division writing, diversity, international, and quantitative intensive. The math, physics, ECE 3030 and ECE 3530 courses in the major cover quantitative literacy, physical science, upper-division writing and quantitative intensive.' },
      { t: 'What this site does not cover',
        p: 'There are no tools here for programming (CS 1400, CS 1410), robotics and AI beyond motor and PID basics (ECE 3610), or the senior clinic. Writing and general education courses have no calculators.' }
    ]
  });

  EE.add({
    id: 'deg-planner', cat: 'Degree maps', title: 'Course and transfer planner',
    desc: 'Track courses and grades, compute GPA, check Lone Star College EE AS progress, and see how each course transfers to BYU and the University of Utah.',
    keys: 'planner transfer gpa calculator grades transcript lone star lsc byu utah uofu progress tracker courses taken remaining',
    html: function () {
      return '<p>A separate page for students at Lone Star College heading to a university electrical engineering program. It keeps a list of the courses you have taken with their grades, and you can fill it in by hand or by pasting your unofficial transcript. It shows:</p>' +
        '<ul><li>Your GPA (Lone Star’s way and every attempt), a what-if projection, and the grades needed to reach a target</li>' +
        '<li>What is done and left for the Lone Star Electrical Engineering AS and the 42-hour Texas Core</li>' +
        '<li>How each course transfers to BYU, from BYU’s own equivalency list, and what is left for the BYU EE degree and University Core</li>' +
        '<li>Likely University of Utah matches and what is left for the U of U EE degree</li>' +
        '<li>The full Lone Star 2026–2027 course catalog with transfer notes, and a place to track any other school</li></ul>' +
        '<p>Everything stays in your browser. Nothing is uploaded.</p>' +
        '<p><a class="btn" href="planner.html">Open the planner</a></p>';
    }
  });
})();
