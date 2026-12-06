// YouTube channels the lessons link to. Every handle was checked against the live channel page on 2026-12-06.
// Each row: key, name, handle (without @), what it covers.
(function () {
  'use strict';
  const C = EE.channels;
  const GROUPS = [];
  function grp(title, list) { GROUPS.push([title, list.map(function (r) { C[r[0]] = { n: r[1], h: r[2], f: r[3] }; return r[0]; })]); }
  grp("Electrical engineering", [
    ["aae", "ALL ABOUT ELECTRONICS", "ALLABOUTELECTRONICS", "Diodes, BJT, MOSFET, op-amps, digital electronics, network analysis"],
    ["neso", "Neso Academy", "nesoacademy", "Digital logic, signals and systems, network theory, computer organization"],
    ["pytel", "Jim Pytel", "bigbadtech", "AC and DC circuits, electric machines, motor control, power"],
    ["fiore", "Electronics with Professor Fiore", "ElectronicswithProfessorFiore", "AC and DC circuits, semiconductor devices, op-amps"],
    ["danner", "Aaron Danner", "adanner", "Circuits, semiconductor materials, amplifiers, op-amps"],
    ["morrell", "Darryl Morrell", "DarrylMorrell", "Signals and systems, circuit analysis"],
    ["circuitbread", "CircuitBread", "CircuitBread", "Circuits, electronics, microcontroller tutorials"],
    ["eevblog", "EEVblog", "EEVblog", "Practical electronics, op-amps, test equipment"],
    ["w2aew", "w2aew", "w2aew", "Analog circuits, RF, Smith chart, oscilloscope technique"],
    ["electroboom", "ElectroBOOM", "ElectroBOOM", "Circuit theory explained through experiments that go wrong on purpose"],
    ["greatscott", "GreatScott!", "greatscottlab", "Hobby electronics projects and component tutorials"],
    ["hajimiri", "Ali Hajimiri", "AliHajimiriChannel", "Caltech circuits and analog circuit design courses"],
    ["edmunds", "Jordan Edmunds", "JordanEdmundsEECS", "Semiconductor devices, electromagnetics, optics, circuits"],
    ["benyaakov", "Sam Ben-Yaakov", "sambenyaakov", "Power electronics and analog: converters, magnetics, control loops"],
    ["profkim", "Engineering with Prof. Kim", "engineeringprofkim", "Power electronics, electric circuits, control, photovoltaics"],
    ["ubcpe", "Power Electronics (UBC)", "PowerElectronicsUBC", "Buck, boost, converter analysis and control"],
    ["drk", "Power Electronics with Dr. K", "powerelectronicswithdr.k1017", "Power electronics course lectures"],
    ["beneater", "Ben Eater", "BenEater", "Digital logic, 8-bit breadboard computer, computer architecture"],
    ["intermation", "Intermation", "Intermation", "Computer organization, digital logic, binary arithmetic"],
    ["mutlu", "Onur Mutlu Lectures", "OnurMutluLectures", "Digital design and computer architecture"],
    ["mitchdavis", "Mitch Davis", "MitchDavis2", "Bare-metal microcontroller programming"],
    ["hymel", "Shawn Hymel", "ShawnHymel", "Embedded systems, RTOS, FPGA, microcontrollers"],
    ["embedded", "Learn Embedded Systems", "LearnEmbeddedSystems", "Microcontroller coding and prototyping"],
    ["iain", "Iain Explains Signals, Systems, and Digital Comms", "iain_explains", "Signals and systems, modulation, digital communications, information theory"],
    ["vanveen", "Barry Van Veen", "allsignalprocessing", "DSP short lectures: DTFT, FFT, filters, z-transform"],
    ["radke", "Rich Radke", "RichRadke", "DSP and signals lecture courses"],
    ["wage", "Prof. Kathleen Wage", "ProfKathleenWage", "Signals and systems, z-transform examples"],
    ["panagos", "Adam Panagos", "AdamPanagos", "Signals and systems, z-transform, Fourier, random processes"],
    ["newman", "Mark Newman", "MarkNewmanEducation", "Fourier transform and signals intuition"],
    ["porr", "Digital Signal Processing (Bernd Porr)", "DSPcourse", "FIR and IIR filters, FFT"],
    ["douglas", "Brian Douglas", "BrianBDouglas", "Classical control: Bode, root locus, PID, stability"],
    ["brunton", "Steve Brunton", "Eigensteve", "Control theory, Fourier analysis, linear algebra, dynamical systems"],
    ["matlab", "MATLAB", "MATLAB", "Tech Talks on control, signal processing, power electronics"],
    ["philslab", "Phil's Lab", "PhilsLab", "PCB design, DSP implementation, control, embedded hardware"],
    ["feranec", "Robert Feranec", "RobertFeranec", "PCB layout and high-speed design"],
    ["furse", "Cynthia Furse", "cfurse", "Introductory electromagnetics course, transmission lines, Smith chart"],
    ["empossible", "EMPossible", "empossible1577", "Electromagnetics, transmission lines, Smith chart matching"],
    ["labcast", "Microwave Labcast", "microwavelabcast2174", "Microwave engineering lectures, impedance matching"],
    ["mojabi", "Puyan Mojabi", "PuyanMojabi", "Antennas and electromagnetics course lectures"],
    ["rohde", "Rohde & Schwarz", "Rohde-Schwarz", "Understanding series: Smith chart, RF measurements, modulation"],
    ["patwari", "Neal Patwari", "NealPatwari", "Digital communications, link budgets, probability"],
    ["mindset", "The Engineering Mindset", "EngineeringMindset", "Motors, transformers, three-phase power, electrical basics"],
    ["sabin", "Sabin Civil Engineering (formerly Lesics)", "SabinCivil", "Animated explainers of motors, generators, and machines"],
    ["kanumuri", "Lectures in Electrical Engineering", "lecturesinelectricaleng", "Electric machines, power systems, power electronics lectures"],
    ["generalpac", "GeneralPAC", "Generalpac", "Per unit, symmetrical components, fault analysis, protection"],
    ["romero", "Romero Engineering Company", "romeroengineering", "Power system fault analysis by hand, symmetrical components"],
    ["elecpe", "Electrical PE Review", "electricalpereview", "Per unit, faults, symmetrical components, transformers, machines"],
    ["electricianu", "Electrician U", "electricianu", "NEC code, wiring practice, electrical theory for electricians"],
    ["davegordon", "Dave Gordon", "davegordon6819", "Transformers, single and three-phase, code calculations"],
    ["studyforfe", "Study for FE", "studyforfe", "FE Electrical and PE Power worked problems"],
    ["elecfe", "Electrical FE Review", "electricalfereview", "FE Electrical and Computer exam problems"],
    ["zachstar", "Zach Star", "zachstar", "Applied math and electrical engineering overviews"]
  ]);
  grp("Math, physics, and general", [
    ["leonard", "Professor Leonard", "ProfessorLeonard", "Full-length calculus 1 to 3, differential equations, and statistics lectures"],
    ["3b1b", "3Blue1Brown", "3blue1brown", "Visual intuition for calculus, linear algebra, Fourier, differential equations"],
    ["oct", "The Organic Chemistry Tutor", "TheOrganicChemistryTutor", "Math, physics, chemistry, and basic circuits worked examples"],
    ["crow", "Steve Crow", "crowsmathclass", "Calculus lectures and worked examples"],
    ["khan", "Khan Academy", "khanacademy", "Math, physics, statistics, some circuits"],
    ["vanbiezen", "Michel van Biezen", "MichelvanBiezen", "Physics, math, mechanics, fluids, circuits in short worked examples"],
    ["e4f", "Engineer4Free", "Engineer4Free", "Statics, mechanics, structural analysis, circuits, engineering economics, CPM scheduling"],
    ["zakslab", "Zak's Lab", "ZaksLab", "Physics and math worked problems, including electricity and magnetism"],
    ["lessboring", "Less Boring Lectures", "LessBoringLectures", "Condensed statics, mechanics of materials, dynamics, fluids"],
    ["emmanuel", "Joshua Emmanuel", "joshemman", "CPM and PERT scheduling, time value of money, statistics"],
    ["mitocw", "MIT OpenCourseWare", "mitocw", "Full MIT courses: circuits, signals, electromagnetics, math, mechanics"]
  ]);
  EE.add({
    id: 'channels', cat: 'Reference', title: 'YouTube channels by subject',
    desc: 'Engineering teachers on YouTube that the lessons link to, with what each one covers.',
    keys: 'video youtube lecture tutorial channel',
    html: function () {
      return '<p>Each lesson links to a search of one or more of these channels. Handles were checked against the live channel pages in December 2026.</p>' +
        GROUPS.map(function (g) {
          return '<h2>' + g[0] + '</h2><div class="scroll"><table><tr><th>Channel</th><th>Covers</th></tr>' + g[1].map(function (k) {
            return '<tr><td><a href="https://www.youtube.com/@' + C[k].h + '" target="_blank" rel="noopener">' + C[k].n + '</a></td><td>' + C[k].f + '</td></tr>';
          }).join('') + '</table></div>';
        }).join('');
    }
  });
})();
