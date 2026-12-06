// Lessons for the tools in tools-ac-passive.js.
(function () {
  'use strict';
  const L = EE.learn;

  // ---- AC circuits and power ----

  L('ac-reactance', {
    what: 'Reactance is the opposition an inductor or capacitor gives to a sine-wave current, in ohms. Unlike resistance it depends on frequency and it stores energy instead of turning it into heat. You need it any time a circuit runs on AC: filters, power supplies, coupling and bypass capacitors.',
    how: [
      'Convert frequency to angular frequency: ω = 2πf. At 1 kHz, ω = 6283 rad/s.',
      'Inductor: X<sub>L</sub> = ωL. For 10 mH, X<sub>L</sub> = 6283 × 0.01 = 62.8 Ω.',
      'Capacitor: X<sub>C</sub> = 1/(ωC). For 100 nF, X<sub>C</sub> = 1/(6283 × 100 × 10⁻⁹) = 1592 Ω.',
      'Write them as impedances: Z<sub>L</sub> = +jX<sub>L</sub> and Z<sub>C</sub> = −jX<sub>C</sub>.',
      'The two reactances are equal at f = 1/(2π√(LC)), here 5.03 kHz. That is the resonant frequency of the pair.'
    ],
    why: 'An inductor obeys v = L·di/dt and a capacitor obeys i = C·dv/dt. Put a sine wave through either one and the derivative brings out a factor of ω and shifts the wave by 90°. So inductor voltage grows with frequency and leads the current, while capacitor voltage shrinks with frequency and lags the current. The j in the impedance records that 90° shift.',
    watch: [
      'Using f where the formula wants ω. Leaving out the 2π makes the answer wrong by a factor of 6.28.',
      'Dropping prefixes. 100 nF is 100 × 10⁻⁹ F, and 10 mH is 0.01 H.',
      'Forgetting the minus sign on capacitor impedance, which then adds to inductive reactance instead of cancelling it.'
    ],
    vids: [['oct', 'inductive reactance capacitive reactance'], ['pytel', 'reactance'], ['aae', 'reactance impedance']]
  });

  L('ac-rlc', {
    what: 'This finds the impedance of a resistor, inductor, and capacitor at one frequency, then the current, the voltage across each part, and the power. It is the basic AC circuit problem, and it shows how a circuit behaves away from and near resonance.',
    how: [
      'Find the reactances at the working frequency: X<sub>L</sub> = 2πfL and X<sub>C</sub> = 1/(2πfC).',
      'Series circuit: Z = R + j(X<sub>L</sub> − X<sub>C</sub>). With the defaults (100 Ω, 10 mH, 100 nF, 10 kHz), Z = 100 + j469 Ω.',
      'Convert to polar: |Z| = √(100² + 469²) = 480 Ω and the angle is tan⁻¹(469/100) = 78°.',
      'Current: I = V/|Z| = 10/480 = 20.8 mA. The current lags the voltage by 78° because the net reactance is inductive.',
      'Each part’s voltage is I times its own resistance or reactance: 2.08 V on R, 13.1 V on L, 3.32 V on C.',
      'Real power is I²R = 43 mW. Power factor is cos 78° = 0.21 lagging.'
    ],
    why: 'In sinusoidal steady state every voltage and current is a sine wave at the same frequency, so each one can be written as a phasor (a magnitude and an angle). With phasors, L and C act like resistors with imaginary values, and Ohm’s law and Kirchhoff’s laws work as they do in DC. The inductor and capacitor voltages are 180° apart, so they subtract. At resonance they cancel and only R limits the current.',
    watch: [
      'Adding the voltage magnitudes across R, L, and C and expecting the source voltage. They add as phasors: here 13.1 V on the inductor is larger than the 10 V source.',
      'Adding R and X directly for |Z| instead of taking the square root of the sum of squares.',
      'Calling the power factor leading or lagging the wrong way round. Inductive circuits lag.',
      'Using V·I for real power. Only the resistor dissipates power, so P = V·I·cos θ = I²R.'
    ],
    vids: [['oct', 'series RLC circuit impedance'], ['pytel', 'series RLC circuit'], ['vanbiezen', 'RLC circuit impedance']]
  });

  L('ac-phasor', {
    what: 'A phasor is a complex number that stands for a sine wave: its length is the amplitude and its angle is the phase. This tool converts between rectangular (a + jb) and polar (r∠θ) forms and does the arithmetic. AC circuit analysis is mostly this arithmetic.',
    how: [
      'Rectangular to polar: r = √(a² + b²), θ = atan2(b, a). For A = 3 + j4, r = 5 and θ = 53.13°.',
      'Polar to rectangular: a = r·cos θ, b = r·sin θ.',
      'Add and subtract in rectangular form, part by part: (3 + j4) + (1 − j2) = 4 + j2.',
      'Multiply and divide in polar form: multiply the magnitudes and add the angles, or divide the magnitudes and subtract the angles. A × B = 5 × 2.236 ∠ (53.13° − 63.43°) = 11.18∠−10.3°.',
      'For two impedances in parallel use product over sum: AB/(A + B) = 2 − j1.5 for the default values.'
    ],
    why: 'Euler’s formula says e<sup>jθ</sup> = cos θ + j·sin θ, so a sine wave is the projection of a rotating vector. When every signal rotates at the same frequency, you can freeze the rotation and keep only each vector’s length and angle. Adding sine waves then becomes adding vectors, and the 90° shifts of inductors and capacitors become multiplication by j.',
    watch: [
      'Using tan⁻¹(b/a) when the real part is negative. The plain inverse tangent gives the wrong quadrant; add or subtract 180°.',
      'Adding two phasors in polar form by adding magnitudes and angles. Convert to rectangular first.',
      'A calculator set to radians when the angles are in degrees.',
      'Mixing peak and RMS magnitudes in one problem.'
    ],
    vids: [['oct', 'complex numbers polar rectangular form'], ['pytel', 'phasors complex numbers'], ['aae', 'phasors']]
  });

  L('ac-solver', {
    what: 'This solves any linear AC circuit you describe as a netlist: sources, resistors, capacitors, and inductors between numbered nodes. It returns the magnitude and phase of every node voltage at one frequency. Use it to check a nodal analysis problem that is too large to trust by hand.',
    how: [
      'Number the nodes and choose a reference (node 0).',
      'Turn each part into an admittance at ω = 2πf: 1/R for a resistor, jωC for a capacitor, 1/(jωL) for an inductor.',
      'Write KCL at each unknown node: the sum of currents leaving through every connected branch is zero. A voltage source fixes its node voltage or adds one extra equation.',
      'Collect the equations into a complex matrix equation and solve it for the node phasors.',
      'In the default circuit the 10 V source drives node 1, and the solution is V(2) = 3.22∠−6.4° V and V(3) = 3.19∠−14.1° V.',
      'Get any branch current from the two node voltages: I = (V<sub>a</sub> − V<sub>b</sub>)·Y.'
    ],
    why: 'Nodal analysis is Kirchhoff’s current law applied at every node, with each branch current written from Ohm’s law. Phasors turn the differential equations of L and C into algebra, so the same method that works for DC resistor networks works for AC with complex numbers. Modified nodal analysis adds one unknown current per voltage source so that sources fit the same matrix.',
    watch: [
      'Leaving a node with no DC or AC path to the reference, which makes the matrix singular.',
      'Sign errors in KCL. Pick “currents leaving the node are positive” and hold to it.',
      'Reading the phase without a reference. Angles are relative to the source you gave 0°.',
      'Typing 100n as 100 or 10m as 10. Check each value’s prefix.'
    ],
    vids: [['oct', 'node voltage method'], ['pytel', 'AC nodal analysis phasors'], ['aae', 'nodal analysis AC circuit']]
  });

  L('ac-rms', {
    what: 'RMS (root mean square) is the DC value that would heat a resistor as much as the waveform does. Meters, mains voltages, and power formulas use RMS. This tool converts between peak, peak-to-peak, RMS, and average for common wave shapes.',
    how: [
      'Identify the wave shape and which value you know.',
      'Sine wave: RMS = peak/√2. A 10 V peak sine is 7.07 V RMS and 20 V peak-to-peak.',
      'The average of the rectified sine is 2/π times the peak, 6.37 V here.',
      'Crest factor is peak/RMS (1.414 for a sine) and form factor is RMS/average (1.11 for a sine).',
      'For other shapes use the ratios in the table below the calculator. A square wave has RMS equal to its peak, and a triangle wave has RMS = peak/√3.'
    ],
    why: 'Power in a resistor is v²/R at every instant, so the average power depends on the average of v². RMS is the square root of that average: square the wave, take the mean over one period, take the root. For a sine the mean of sin² is one half, which gives the 1/√2. Other shapes have different mean squares, so the factor changes with shape.',
    watch: [
      'Using 0.707 for a wave that is not a sine.',
      'Trusting an average-responding meter on a distorted wave. It assumes the sine form factor of 1.11.',
      'Confusing peak with peak-to-peak when reading an oscilloscope.',
      'Using the average value in a power calculation. Power needs RMS.'
    ],
    vids: [['oct', 'RMS voltage peak voltage'], ['aae', 'RMS value average value'], ['pytel', 'RMS peak average']]
  });

  L('ac-power-triangle', {
    what: 'AC power has three parts: real power P (watts) that does work, reactive power Q (var) that sloshes between source and load, and apparent power S (VA) that sets the current. They form a right triangle. You need it to size wiring, transformers, and generators, which are rated in VA.',
    how: [
      'List the two quantities you know out of P, Q, S, and power factor.',
      'Use the right triangle: S² = P² + Q². With P = 8 kW and S = 10 kVA, Q = √(10² − 8²) = 6 kvar.',
      'Power factor is P/S = 0.8, and the angle is cos⁻¹(0.8) = 36.87°.',
      'Line current is S/V = 10,000/240 = 41.7 A.',
      'Say whether the power factor is lagging (inductive load, Q positive) or leading (capacitive load).'
    ],
    why: 'When current is out of phase with voltage, only the in-phase part of the current delivers net energy. The quadrature part carries energy into the load’s magnetic or electric field and back out each half cycle. Writing complex power as S = V·I* = P + jQ puts the two parts on perpendicular axes, which is why they combine by the Pythagorean theorem.',
    watch: [
      'Adding kW and kvar directly to get kVA.',
      'Computing current from P/V. The wires carry the current set by S, not P.',
      'Using the angle of the impedance with the wrong sign. For a lagging load, θ is positive and Q is positive.'
    ],
    vids: [['oct', 'power factor real reactive apparent power'], ['pytel', 'power triangle'], ['mindset', 'power factor explained']]
  });

  L('ac-pfc', {
    what: 'Most industrial loads are inductive and draw lagging reactive power, which raises line current without doing work. A capacitor across the load supplies that reactive power locally. This tool sizes the capacitor that raises the power factor to a target.',
    how: [
      'Find the angles: θ₁ = cos⁻¹(PF₁) and θ₂ = cos⁻¹(PF₂).',
      'Reactive power before and after: Q = P·tan θ. For 10 kW at 0.70, Q₁ = 10.2 kvar. At 0.95, Q₂ = 3.29 kvar.',
      'The capacitor must supply the difference: Q<sub>C</sub> = 10.20 − 3.29 = 6.92 kvar.',
      'Size it from Q<sub>C</sub> = V²·2πfC, so C = Q<sub>C</sub>/(2πf·V²) = 318 µF at 240 V and 60 Hz.',
      'Check the gain: line current drops from 59.5 A to 43.9 A, about 26%.'
    ],
    why: 'Real power P stays the same because the capacitor dissipates nothing. Capacitor current leads the voltage by 90° and inductor current lags by 90°, so the capacitor’s reactive current cancels part of the load’s. The source then supplies less Q, which shrinks S and the line current, and with it the I²R loss in the feeders.',
    watch: [
      'Subtracting power factors or angles instead of the tangents times P.',
      'Using line-to-neutral voltage for a capacitor connected line-to-line, or the reverse.',
      'Correcting past unity. Too much capacitance makes the power factor leading and the current rises again.',
      'Expecting the load’s own current or power to change. Only the supply side improves.'
    ],
    vids: [['oct', 'power factor correction'], ['pytel', 'power factor correction capacitor'], ['studyforfe', 'power factor correction']]
  });

  L('ac-maxpower', {
    what: 'A source with internal impedance delivers the most power when the load is the complex conjugate of that impedance. This matters in RF, audio, and sensor circuits where the signal is small and the source impedance is fixed. The tool gives the load power, the best load, and how much you lose with the load you have.',
    how: [
      'Write the source as a Thevenin voltage V in series with Z<sub>s</sub> = R<sub>s</sub> + jX<sub>s</sub>.',
      'Load current magnitude: I = V/√[(R<sub>s</sub> + R<sub>L</sub>)² + (X<sub>s</sub> + X<sub>L</sub>)²].',
      'Load power: P<sub>L</sub> = I²·R<sub>L</sub>.',
      'The best load is Z<sub>L</sub> = R<sub>s</sub> − jX<sub>s</sub>. With Z<sub>s</sub> = 50 + j30 Ω that is 50 − j30 Ω.',
      'With the match, the reactances cancel, I = 10/100 = 0.1 A, and P<sub>L</sub> = 0.1² × 50 = 0.5 W, which equals V²/(4R<sub>s</sub>).',
      'If the load can only be a resistor, the best value is |Z<sub>s</sub>| = 58.3 Ω, which gets 0.46 W here.'
    ],
    why: 'Reactance in the loop only limits the current, so the first step is to cancel it with an equal and opposite load reactance. With only resistances left, load power is V²R<sub>L</sub>/(R<sub>s</sub> + R<sub>L</sub>)². Setting the derivative with respect to R<sub>L</sub> to zero gives R<sub>L</sub> = R<sub>s</sub>. A smaller load gets too little voltage and a larger one gets too little current.',
    watch: [
      'Matching to Z<sub>s</sub> itself instead of its conjugate. The reactances must cancel, not add.',
      'Thinking a matched load is efficient. At the match half the power is lost in the source resistance.',
      'Changing the source resistance to “match” a fixed load. If you can choose R<sub>s</sub>, make it as small as possible.',
      'Mixing peak and RMS voltage. The formulas here use RMS.'
    ],
    vids: [['oct', 'maximum power transfer theorem'], ['aae', 'maximum power transfer theorem AC'], ['pytel', 'maximum power transfer']]
  });

  L('ac-ser-par', {
    what: 'Any series R and X can be replaced at one frequency by a parallel R and X that looks the same from the terminals. This conversion is the core of L-network matching and of modelling a lossy inductor or capacitor.',
    how: [
      'Find Q of the series pair: Q = |X<sub>s</sub>|/R<sub>s</sub>. For 10 Ω and 20 Ω, Q = 2.',
      'Parallel resistance: R<sub>p</sub> = R<sub>s</sub>(1 + Q²) = 10 × 5 = 50 Ω.',
      'Parallel reactance: X<sub>p</sub> = X<sub>s</sub>(1 + 1/Q²) = 20 × 1.25 = 25 Ω. It keeps the same sign (inductive stays inductive).',
      'Turn each reactance into a part at the given frequency: L = X/(2πf) or C = 1/(2πf|X|). At 1 MHz the series 3.18 µH becomes 3.98 µH in parallel.',
      'To go the other way, use Q = R<sub>p</sub>/|X<sub>p</sub>| and divide by the same factors.'
    ],
    why: 'Two networks are equivalent at a frequency if they have the same impedance there. Take the series impedance R<sub>s</sub> + jX<sub>s</sub>, invert it to get an admittance, and read off the conductance and susceptance. Those are 1/R<sub>p</sub> and 1/X<sub>p</sub>. The algebra reduces to the (1 + Q²) factors. Because X changes with frequency, the equivalence holds only at the frequency you chose.',
    watch: [
      'Using the equivalent at another frequency. It is exact at one frequency only.',
      'Defining Q the same way for both forms. Series Q is X/R, parallel Q is R/X.',
      'Assuming X<sub>p</sub> ≈ X<sub>s</sub> at low Q. That shortcut needs Q of roughly 10 or more.'
    ],
    vids: [['w2aew', 'series parallel equivalent impedance Q'], ['aae', 'series to parallel conversion quality factor'], ['pytel', 'series parallel equivalent circuits']]
  });

  L('ac-coupled', {
    what: 'Two coils that share magnetic flux are coupled: a changing current in one induces a voltage in the other. Mutual inductance M measures that link and the coupling coefficient k says what fraction of the flux is shared. You need this for transformers, wireless power, and for coils wired in series or parallel.',
    how: [
      'Mutual inductance from k: M = k·√(L₁L₂). With 4 mH, 9 mH, and k = 0.5, M = 0.5 × 6 mH = 3 mH.',
      'Series aiding (fluxes add): L = L₁ + L₂ + 2M = 19 mH.',
      'Series opposing (fluxes subtract): L = L₁ + L₂ − 2M = 7 mH.',
      'Parallel: L = (L₁L₂ − M²)/(L₁ + L₂ ∓ 2M), minus for aiding and plus for opposing. That gives 3.86 mH and 1.42 mH.',
      'For windings on one core the turns ratio is roughly √(L₁/L₂) = 0.667.'
    ],
    why: 'Each coil’s voltage has a term from its own changing current (L·di/dt) and a term from the other coil’s (M·di/dt). In a series connection the same current flows in both, so the mutual terms add twice when the fluxes aid and subtract twice when they oppose. M cannot exceed √(L₁L₂) because a coil cannot link more flux than the other one produces, which is why k stays between 0 and 1.',
    watch: [
      'Ignoring the dot convention. The dots decide whether M adds or subtracts.',
      'Measuring M: connect the coils in series both ways and use M = (L<sub>aiding</sub> − L<sub>opposing</sub>)/4. Students often divide by 2.',
      'Using the turns ratio from √(L₁/L₂) for loosely coupled coils. It holds only for a shared core with tight coupling.'
    ],
    vids: [['oct', 'mutual inductance'], ['aae', 'mutual inductance dot convention'], ['vanbiezen', 'mutual inductance']]
  });

  // ---- Passive components ----

  L('pc-color-decode', {
    what: 'Through-hole resistors show their value as colored bands. Each color is a digit, a multiplier, or a tolerance. This tool reads 3, 4, 5, and 6 band resistors.',
    how: [
      'Hold the resistor so the bands grouped closest to one end are on the left. The tolerance band (often gold or silver) sits apart on the right.',
      'Read the digit bands: black 0, brown 1, red 2, orange 3, yellow 4, green 5, blue 6, violet 7, gray 8, white 9.',
      'The next band is the multiplier, a power of ten. Red means × 100.',
      'Example: yellow, violet, red is 4, 7, × 100 = 4,700 Ω.',
      'The last band is tolerance. Gold is ±5%, so the part may be anywhere from 4,465 to 4,935 Ω.',
      'Five-band parts have three digit bands. A sixth band is the temperature coefficient.'
    ],
    why: 'Printed numbers on a small cylinder are hard to read and can end up face down on the board. Bands go all the way round, so they can be read from any side. The value is stored as significant digits times a power of ten, the same idea as scientific notation, which covers milliohms to megohms with a few bands.',
    watch: [
      'Reading from the wrong end. Start at the end where the bands are closer together, or opposite the gold or silver band.',
      'Confusing red, orange, and brown on old or heated parts. Measure when in doubt.',
      'Treating the multiplier band as a digit.',
      'Gold and silver as multipliers mean × 0.1 and × 0.01, for values under 10 Ω.'
    ],
    vids: [['oct', 'resistor color code'], ['circuitbread', 'resistor color code'], ['mindset', 'resistor color code']]
  });

  L('pc-color-encode', {
    what: 'This is the color code in reverse: give a resistance and tolerance and get the bands to look for. It helps when you are pulling a part from a drawer or checking a board against a parts list.',
    how: [
      'Write the value with two significant digits (three for 5-band parts) times a power of ten. 4,700 Ω = 47 × 10².',
      'Turn each digit into its color: 4 is yellow, 7 is violet.',
      'Turn the power of ten into the multiplier color: 10² is red.',
      'Add the tolerance band: gold for ±5%.',
      'Result: yellow, violet, red, gold.'
    ],
    why: 'The code can only show a fixed number of significant digits, so only values that fit can be marked exactly. That is fine because resistors are made in standard E-series values that have two or three significant digits. If your number needs more digits than the band count allows, it is not a standard part.',
    watch: [
      'Miscounting the power of ten. 4.7 kΩ is 47 × 10², not 47 × 10³.',
      'Asking for a value like 4,750 Ω on a 4-band part. It needs three digits, so it is a 5-band (1%) value.',
      'For values under 10 Ω the multiplier is gold or silver, not black.'
    ],
    vids: [['oct', 'resistor color code'], ['circuitbread', 'resistor color code']]
  });

  L('pc-estd', {
    what: 'Resistors and capacitors are sold only in standard values called the E-series (E6, E12, E24, E48, E96, E192). A calculation rarely lands on one. This tool finds the nearest standard value and the best two-part series or parallel combination.',
    how: [
      'Pick the series that matches your tolerance: E12 for 10%, E24 for 5%, E96 for 1%.',
      'Scale the target into one decade (1 to 10). 5,000 Ω becomes 5.0.',
      'Find the neighbors in the series. In E24 they are 4.7 and 5.1.',
      'Choose the closer one and scale back: 5.1 kΩ, an error of 2%.',
      'If that error is too large, combine two values. 3 kΩ + 2 kΩ in series, or 7.5 kΩ in parallel with 15 kΩ, both give 5 kΩ exactly.'
    ],
    why: 'The values in a series are spaced by a constant ratio, about the Nth root of 10 for N values per decade. That spacing matches the tolerance: each value’s tolerance band just meets its neighbor’s, so any resistance a factory makes falls into some bin. Finer tolerance needs more values per decade, which is why E96 goes with 1% parts.',
    watch: [
      'Rounding to the nearest value by difference when the spacing is by ratio. Compare percent errors.',
      'Designing with E96 values and then buying 5% parts.',
      'Forgetting that part tolerance may be larger than the rounding error you are trying to remove.',
      'E24 values are not all contained in E96. 4.7 is E24, and the nearby E96 values are 4.64 and 4.75.'
    ],
    vids: [['eevblog', 'resistor E series values'], ['circuitbread', 'standard resistor values'], ['aae', 'standard resistor values E series']]
  });

  L('pc-divider-pair', {
    what: 'A voltage divider needs a ratio, and you have to build it from standard resistor values. This tool searches a series for the pair that comes closest to the target output near the total resistance you ask for.',
    how: [
      'Find the ratio you need: V<sub>out</sub>/V<sub>in</sub> = R₂/(R₁ + R₂). For 3.3 V from 5 V the ratio is 0.66.',
      'That means R₁/R₂ = V<sub>in</sub>/V<sub>out</sub> − 1 = 0.515.',
      'Choose the total resistance from the current you can afford. About 10 kΩ draws roughly 0.36 mA from 5 V.',
      'Try standard pairs near that total and compute the output for each. In E24, R₁ = 4.7 kΩ and R₂ = 9.1 kΩ give 3.297 V, an error of −0.09%.',
      'Check that the load is much larger than R₂, or include it in parallel with R₂.'
    ],
    why: 'The same current flows through both resistors, so the voltage splits in proportion to resistance. Only the ratio sets the unloaded output, which leaves the total resistance free. Lower total resistance makes the output stiffer against loading but wastes more current, so the choice is a trade between accuracy under load and power.',
    watch: [
      'Swapping R₁ and R₂. The output is taken across the bottom resistor R₂.',
      'Ignoring the load. A load equal to R₂ drops the output far below the calculated value.',
      'Chasing a 0.1% ratio match with 5% resistors. Tolerance sets the real accuracy.',
      'Using a divider as a power supply. It is for reference and signal levels, not for load current.'
    ],
    vids: [['oct', 'voltage divider circuit'], ['eevblog', 'voltage divider'], ['circuitbread', 'voltage divider']]
  });

  L('pc-smd', {
    what: 'Surface-mount resistors and capacitors are too small for color bands, so they carry short number codes. This tool decodes three-digit, four-digit, R-notation, and EIA-96 resistor marks and three-digit capacitor codes.',
    how: [
      'Three digits: the first two are significant digits and the third is the number of zeros. 472 = 47 × 10² = 4.7 kΩ.',
      'Four digits: three significant digits and the number of zeros. 4702 = 470 × 10² = 47 kΩ.',
      'A letter R marks the decimal point: 4R7 = 4.7 Ω.',
      'EIA-96 (two digits and a letter): the digits are an index into the E96 table and the letter is the multiplier.',
      'Capacitors use the same three-digit idea in picofarads: 104 = 10 × 10⁴ pF = 100 nF. A trailing letter is the tolerance.'
    ],
    why: 'The codes follow the same plan as the color bands: significant digits and a power of ten. Three digits suit 5% parts with two-digit values and four digits suit 1% parts with three-digit values. EIA-96 exists because small 1% parts have no room for four characters, so an index number replaces the three digits.',
    watch: [
      'Reading 100 as 100 Ω. It means 10 × 10⁰ = 10 Ω.',
      'Reading a capacitor code in the wrong unit. The base unit is picofarads.',
      'Mistaking an EIA-96 code such as 01C for a three-digit code.',
      'Many small ceramic capacitors have no marking at all. Measure them or keep them in labelled tape.'
    ],
    vids: [['eevblog', 'SMD resistor codes'], ['circuitbread', 'SMD resistor code'], ['greatscott', 'SMD components']]
  });

  L('pc-cap-geom', {
    what: 'Capacitance comes from geometry and the insulating material between two conductors. This tool handles parallel plates and coaxial cylinders and also gives the field, charge, and stored energy. Use it for sensor design, PCB parasitics, and cable capacitance.',
    how: [
      'Parallel plates: C = ε₀ε<sub>r</sub>A/d, with A in m² and d in m.',
      'Example: 1 cm² (10⁻⁴ m²) plates 0.1 mm apart in air give C = 8.854 × 10⁻¹² × 10⁻⁴ / 10⁻⁴ = 8.85 pF.',
      'Field between the plates: E = V/d = 10 V / 0.1 mm = 100 kV/m. Compare it with the dielectric strength of the material.',
      'Charge and energy: Q = CV = 88.5 pC and W = ½CV² = 0.44 nJ.',
      'Coaxial: C = 2πε₀ε<sub>r</sub>·length / ln(b/a), with b and a the outer and inner conductor diameters.'
    ],
    why: 'Capacitance is charge stored per volt. Gauss’s law gives the field from the charge on the conductors, and integrating the field across the gap gives the voltage. For plates the field is uniform, so V = E·d and C grows with area and shrinks with spacing. A dielectric polarizes and cancels part of the field, so the same charge produces less voltage and C rises by ε<sub>r</sub>.',
    watch: [
      'Area in cm² or mm² put straight into the formula. Convert to m².',
      'Expecting the plate formula to hold when the gap is not small compared with the plate size. Fringing fields add capacitance.',
      'Using radius for one conductor and diameter for the other in the coax formula. Only the ratio matters, so use the same kind for both.'
    ],
    vids: [['oct', 'parallel plate capacitor capacitance'], ['vanbiezen', 'capacitance parallel plate'], ['zakslab', 'coaxial capacitor capacitance']]
  });

  L('pc-coil', {
    what: 'This estimates inductance from a coil’s dimensions: single-layer and multilayer air coils, long solenoids, toroids, and a straight wire. Use it to wind an inductor for a filter or tuned circuit, or to estimate the stray inductance of a lead.',
    how: [
      'Choose the shape that matches your coil and measure it. Coil diameter is to the middle of the winding.',
      'Single-layer air coil (Wheeler): L[µH] = r²N²/(9r + 10ℓ), with radius r and length ℓ in inches.',
      'Example: 20 turns, 1 inch diameter (r = 0.5 in), 1 inch long gives L = 0.25 × 400 / (4.5 + 10) = 6.9 µH.',
      'Inductance per turn squared is A<sub>L</sub> = L/N² = 17.2 nH. To change the inductance, use N = √(L/A<sub>L</sub>).',
      'For cored solenoids and toroids the inductance scales with μ<sub>r</sub> and N² and with the core’s area over its magnetic path length.'
    ],
    why: 'Inductance is flux linkage per ampere. Each turn makes flux in proportion to N, and that flux links all N turns, which is why L goes as N². The long-solenoid and toroid formulas come straight from Ampère’s law. Short air coils leak flux out the ends, so Wheeler’s formula is an empirical fit to measured coils. Treat every result here as an estimate and measure the finished part.',
    watch: [
      'Putting millimetres into Wheeler’s formula, which is written for inches.',
      'Doubling the turns and expecting double the inductance. It goes up four times.',
      'Trusting μ<sub>r</sub> from a datasheet at high current or high frequency. Cores saturate and permeability falls.',
      'Using the long-solenoid formula for a short, fat coil. It reads high.'
    ],
    vids: [['oct', 'inductance of a solenoid'], ['w2aew', 'inductor basics'], ['vanbiezen', 'inductance solenoid toroid']]
  });

  L('pc-wire-res', {
    what: 'A wire’s resistance depends on its material, length, cross-section, and temperature. You need it to find voltage drop and heating in cables, PCB traces, and windings.',
    how: [
      'Area of round wire: A = πd²/4. A 1 mm wire has A = 0.785 mm².',
      'Resistance at 20°C: R = ρL/A. For 100 m of copper, R = 1.724 × 10⁻⁸ × 100 / 0.785 × 10⁻⁶ = 2.2 Ω.',
      'Correct for temperature: R<sub>T</sub> = R₂₀[1 + α(T − 20)], with α = 0.00393 per °C for copper.',
      'Voltage drop is I·R and loss is I²R: 2.2 V and 2.2 W at 1 A.',
      'For a two-wire circuit the current goes out and back, so use twice the one-way length.'
    ],
    why: 'Resistance is like friction along a pipe: a longer path gives more of it and a wider path gives more parallel routes for charge. Resistivity ρ is the material’s own property. In metals, heat makes the atoms vibrate more and scatter electrons more often, so resistance rises almost linearly with temperature over normal ranges.',
    watch: [
      'Using the one-way length for a circuit with a return conductor.',
      'Leaving area in mm² with ρ in Ω·m. Convert mm² to m² (× 10⁻⁶).',
      'Using diameter where the formula needs radius, or forgetting to square it.',
      'Ignoring temperature. Copper at 75°C has about 22% more resistance than at 20°C.'
    ],
    vids: [['oct', 'resistivity and resistance of a wire'], ['vanbiezen', 'resistivity temperature coefficient'], ['mindset', 'voltage drop cable']]
  });

  L('pc-thermistor', {
    what: 'An NTC thermistor is a resistor whose resistance falls steeply as it warms. It is the cheapest common temperature sensor. This tool converts between resistance and temperature with the Beta model or the Steinhart-Hart equation.',
    how: [
      'Get R₀, T₀, and Beta from the datasheet. A typical part is 10 kΩ at 25°C with B = 3950 K.',
      'Convert T₀ to kelvin: 25°C = 298.15 K.',
      'Apply 1/T = 1/T₀ + (1/B)·ln(R/R₀). For a reading of 5 kΩ: 1/T = 1/298.15 + ln(0.5)/3950, so T = 314.6 K.',
      'Convert back: 314.6 − 273.15 = 41.5°C.',
      'For better accuracy over a wide range use Steinhart-Hart: 1/T = A + B·ln R + C·(ln R)³ with the maker’s coefficients.'
    ],
    why: 'A thermistor is a semiconductor. Heat frees more charge carriers, and their number grows roughly exponentially with −1/T, so resistance follows R ∝ exp(B/T). Taking the log gives the Beta equation. Real parts drift from a single exponential, so Beta is exact only near the two temperatures used to define it. Steinhart-Hart adds a cubic term to fit the curve better.',
    watch: [
      'Using °C in the formula. Temperatures must be in kelvin.',
      'Self-heating. The measuring current warms the thermistor and reads high, so keep the current small.',
      'Using a Beta value quoted for 25/85°C to measure near 0°C and expecting tight accuracy.',
      'Treating the response as linear. Resistance changes several percent per degree and the slope itself changes.'
    ],
    vids: [['eevblog', 'thermistor'], ['greatscott', 'temperature sensor thermistor'], ['circuitbread', 'thermistor']]
  });

  L('pc-bleed', {
    what: 'A large capacitor can hold a dangerous charge long after power is removed. A bleeder resistor across it drains the charge. This tool sizes the resistor for a discharge time, or gives the time for a resistor you have, and its power.',
    how: [
      'The voltage decays as V(t) = V₀·e<sup>−t/RC</sup>.',
      'Solve for R to reach the safe voltage in time t: R = t/[C·ln(V₀/V<sub>safe</sub>)].',
      'Example: 100 µF from 400 V to 50 V in 10 s. ln(400/50) = 2.08, so R = 10/(10⁻⁴ × 2.08) = 48 kΩ at most.',
      'Check the power while the supply is on: P = V₀²/R = 400²/48,090 = 3.3 W. Choose a resistor rated well above that.',
      'Stored energy is ½CV₀² = 8 J.'
    ],
    why: 'The capacitor’s current is C·dv/dt and it all flows through the resistor, so C·dv/dt = −v/R. The solution is an exponential with time constant RC. Each time constant removes 63% of the remaining voltage, so the time to fall by a given ratio is RC times the natural log of that ratio. A smaller resistor discharges faster but burns more power whenever the circuit is on.',
    watch: [
      'Sizing the resistor power from the average during discharge. It sees full voltage continuously in normal operation.',
      'Ignoring the resistor’s voltage rating. Use two in series for high voltages.',
      'Assuming five time constants means safe. Work out the actual voltage.',
      'Rounding the resistor up to the next standard value. Round down so the discharge is not slower than required.'
    ],
    vids: [['oct', 'RC circuit discharging capacitor'], ['electroboom', 'capacitor discharge'], ['eevblog', 'bleeder resistor']]
  });

  L('pc-esr', {
    what: 'A real capacitor has a small series resistance (ESR) that turns ripple current into heat. Dissipation factor (tan δ) and Q describe the same loss as ratios. You need these to choose capacitors for power supplies and to predict ripple voltage and temperature rise.',
    how: [
      'Find the reactance: X<sub>C</sub> = 1/(2πfC). For 100 µF at 120 Hz, X<sub>C</sub> = 13.3 Ω.',
      'Dissipation factor: tan δ = ESR/X<sub>C</sub> = 0.1/13.3 = 0.0075, or 0.75%.',
      'Q is the inverse: 1/0.0075 = 133.',
      'Heat from ripple: P = I²·ESR = 2² × 0.1 = 0.4 W.',
      'Ripple voltage is the current times the impedance magnitude: 2 × 13.3 = 26.5 V RMS in this example.',
      'If you know the thermal resistance, temperature rise is P times °C/W.'
    ],
    why: 'In an ideal capacitor the current leads the voltage by exactly 90° and no power is lost. Lead resistance, plate resistance, and dielectric losses pull the angle back by a small angle δ. Modelling all of that as one series resistor gives tan δ = ESR/X<sub>C</sub>. Because X<sub>C</sub> falls with frequency, the same ESR is a larger share of the impedance at higher frequency.',
    watch: [
      'Using an ESR quoted at 100 kHz for a 120 Hz calculation, or the reverse. ESR changes with frequency and temperature.',
      'Mixing tan δ as a fraction and as a percent.',
      'Using peak ripple current in I²·ESR. Heating needs RMS.',
      'Ignoring ripple current ratings. Overheated electrolytics dry out and fail early.'
    ],
    vids: [['eevblog', 'capacitor ESR'], ['w2aew', 'capacitor ESR dissipation factor'], ['greatscott', 'capacitor ESR']]
  });

  L('pc-derate', {
    what: 'A resistor’s power rating holds only up to a stated ambient temperature. Above that the allowed power falls in a straight line to zero at the maximum temperature. This tool finds the allowed power at your ambient and how hard the part is working.',
    how: [
      'Read three numbers from the datasheet: rated power, the temperature where derating starts, and the zero-power temperature.',
      'Below the start temperature the full rating applies.',
      'Above it, the factor is (T<sub>max</sub> − T<sub>a</sub>)/(T<sub>max</sub> − T<sub>d</sub>). At 100°C with 70°C and 155°C limits: (155 − 100)/(155 − 70) = 64.7%.',
      'Allowed power: 0.25 W × 0.647 = 0.162 W.',
      'Compare with the actual dissipation: 0.1 W is 62% of the allowed power, so it passes.'
    ],
    why: 'A resistor fails when its body gets too hot, not at a certain wattage. Its temperature is the ambient plus a rise in proportion to the power. In hotter surroundings there is less room for that rise before the limit, so the allowed power drops linearly and reaches zero when the ambient alone equals the maximum body temperature.',
    watch: [
      'Using room temperature for the ambient. Use the air temperature inside the enclosure, next to the part.',
      'Running at 100% of the derated value. Many design rules keep parts at half or less.',
      'Forgetting pulse loads and voltage limits, which the curve does not cover.',
      'Assuming every resistor starts derating at 70°C. Check the datasheet.'
    ],
    vids: [['eevblog', 'resistor power rating derating'], ['circuitbread', 'resistor power rating'], ['aae', 'resistor power rating']]
  });

  // ---- General ----

  L('gn-convert', {
    what: 'A converter for the units that turn up in electrical work: energy, power, length, area, magnetic quantities, and others. Use it to move between SI and the older or trade units found on datasheets and nameplates.',
    how: [
      'Pick the kind of quantity and the unit you have.',
      'Convert to the SI base unit by multiplying by that unit’s factor.',
      'Divide by the factor of the unit you want.',
      'Example: 1 J = 1/3,600 Wh = 0.000278 Wh, and 1 J = 0.239 cal = 0.738 ft·lbf.',
      'Carry the units through the arithmetic and cancel them. If they do not cancel, the factor is upside down.'
    ],
    why: 'Every unit of a quantity is a fixed multiple of the SI unit, so any conversion is a multiplication by a ratio equal to one. Several factors are exact by definition, such as 1 in = 25.4 mm and 1 Wh = 3,600 J. Going through the SI unit means each unit needs only one factor.',
    watch: [
      'Confusing power and energy. kW is a rate, kWh is an amount.',
      'Squaring errors on area: 1 in² is 25.4² = 645 mm², not 25.4 mm².',
      'Mixing gauss and tesla, or oersted and A/m, in magnetics formulas written for SI.',
      'Circular mils are not square mils. A circular mil is the area of a circle one mil across.'
    ],
    vids: [['oct', 'unit conversion dimensional analysis'], ['khan', 'unit conversion']]
  });

  L('gn-db', {
    what: 'The decibel expresses a ratio on a log scale. Gains and losses in a signal chain then add instead of multiply, and huge ranges fit in small numbers. It is used everywhere in audio, RF, filters, and control.',
    how: [
      'For a power ratio: dB = 10·log₁₀(P₂/P₁). A ratio of 2 is 3.01 dB.',
      'For a voltage or current ratio across the same impedance: dB = 20·log₁₀(V₂/V₁). A power ratio of 2 is a voltage ratio of 1.414.',
      'To go back: power ratio = 10<sup>dB/10</sup>, voltage ratio = 10<sup>dB/20</sup>.',
      'Learn the anchors: 3 dB doubles power, 10 dB is ten times power, 20 dB is ten times voltage.',
      'Add the dB of each stage to get the total. A +20 dB amplifier and a −6 dB attenuator give +14 dB.'
    ],
    why: 'Logs turn multiplication into addition, which is the whole point. The factor is 10 for power because the unit is a tenth of a bel. Power goes as voltage squared, and log of a square is twice the log, so voltage ratios get a factor of 20. That keeps one dB figure correct for both power and voltage as long as the impedance is the same.',
    watch: [
      'Using 20·log for power or 10·log for voltage.',
      'Comparing voltages across different impedances with 20·log. Convert to power first.',
      'Treating dBm, dBV, or dBu as plain ratios. They are absolute levels against a fixed reference.',
      'Adding two absolute dBm powers. Convert to milliwatts, add, and convert back.'
    ],
    vids: [['oct', 'decibels'], ['w2aew', 'decibels dB dBm'], ['iain', 'what is a decibel']]
  });

  L('gn-linsolve', {
    what: 'Mesh and nodal analysis end in a set of linear equations. This tool solves them and reports the determinant. Use it to check your algebra after you have written the equations yourself.',
    how: [
      'Put each equation in the form a₁x₁ + a₂x₂ + … = b, with the unknowns in the same order every time.',
      'Enter one line per equation: the coefficients, then the right-hand side.',
      'By hand, eliminate: scale one equation and subtract it from another to remove an unknown, until one equation has one unknown.',
      'Example: 2x₁ + x₂ = 5 and x₁ + 3x₂ = 10. Subtract half the first from the second: 2.5x₂ = 7.5, so x₂ = 3. Then x₁ = (5 − 3)/2 = 1.',
      'Check by putting the answers into every original equation.'
    ],
    why: 'Adding a multiple of one equation to another does not change the solution, so you can keep doing it until the system is triangular and solve from the bottom up. That is Gaussian elimination. Swapping rows to put the largest coefficient on the diagonal (partial pivoting) limits round-off error. A zero determinant means the equations are not independent, so there is no single solution.',
    watch: [
      'Listing unknowns in a different order from one equation to the next.',
      'Leaving a term on the wrong side of the equals sign, which flips its sign.',
      'Skipping a zero. A missing unknown still needs a 0 in its column.',
      'A determinant near zero usually means you wrote the same KVL or KCL equation twice.'
    ],
    vids: [['oct', 'gaussian elimination'], ['leonard', 'solving systems of equations elimination'], ['3b1b', 'linear systems inverse matrices']]
  });

  L('gn-polyroots', {
    what: 'The roots of a polynomial in s are the poles or zeros of a transfer function. Their positions tell you whether a circuit or control loop is stable and how it rings. This tool finds all real and complex roots.',
    how: [
      'Write the polynomial in descending powers and list every coefficient, with zeros for missing powers.',
      'For a quadratic use the formula s = [−b ± √(b² − 4ac)]/(2a).',
      'Example: s² + 2s + 5 gives s = [−2 ± √(4 − 20)]/2 = −1 ± j2.',
      'For higher orders, factor out any root you can spot and reduce the order, or solve numerically as the tool does.',
      'Read the result: the real part sets the decay rate and the imaginary part sets the ringing frequency in rad/s. All real parts negative means stable.'
    ],
    why: 'A linear circuit’s natural response is a sum of terms e<sup>st</sup>, one for each root of the characteristic polynomial. A root with a negative real part decays and one with a positive real part grows without limit, which is why the left half-plane means stability. Complex roots come in conjugate pairs because the coefficients are real, and each pair is a damped sine. There is no general formula above fourth order, so the tool iterates (Durand-Kerner) until all roots settle.',
    watch: [
      'Leaving out a zero coefficient. s³ + 2s + 1 is entered as 1 0 2 1.',
      'Entering coefficients lowest power first.',
      'Sign errors under the square root in the quadratic formula.',
      'Reading the imaginary part as hertz. It is in rad/s; divide by 2π.'
    ],
    vids: [['oct', 'quadratic formula complex roots'], ['douglas', 'poles and zeros stability'], ['brunton', 'stability eigenvalues poles']]
  });

  L('gn-tolerance', {
    what: 'When parts with tolerances combine, the total can be off by the sum of their errors. A tolerance stack-up finds how far. Worst case assumes every part is at its limit at once. RSS (root sum square) gives a statistical estimate that is closer to what you will see in practice.',
    how: [
      'For each part compute its deviation: nominal times tolerance. A 10 kΩ 1% part can be off by 100 Ω and a 4.7 kΩ 1% part by 47 Ω.',
      'Nominal total: 10,000 + 4,700 = 14,700 Ω.',
      'Worst case: add the deviations. 100 + 47 = 147 Ω, so the total lies between 14,553 and 14,847 Ω (±1%).',
      'RSS: take the square root of the sum of squares. √(100² + 47²) = 110 Ω, about ±0.75%.',
      'Use worst case when failure is not acceptable and RSS when you are estimating yield across many units.'
    ],
    why: 'The worst case is a plain sum because all errors could point the same way. That is unlikely with several independent parts. For independent random errors the variances add, so the standard deviations combine as the root of the sum of squares. RSS is therefore always at or below the worst-case figure, and the gap grows with the number of parts.',
    watch: [
      'Adding percent tolerances of parts with different values. Convert to absolute deviations first.',
      'Using RSS when the errors are not independent, such as parts from one reel that drift together with temperature.',
      'Applying this simple sum to a ratio or product. A divider’s error needs sensitivities, not a straight sum.',
      'Reading RSS as a guarantee. Some units will fall outside it.'
    ],
    vids: [['eevblog', 'resistor tolerance worst case analysis'], ['oct', 'propagation of uncertainty'], ['khan', 'variance of sum of independent random variables']]
  });

  // ---- Reference ----

  L('ref-si', {
    what: 'A table of SI prefixes, the electrical units and how they relate, and the physical constants used across the site. Keep it handy when a formula mixes micro, nano, and kilo, or when you need ε₀, μ₀, or the electron charge.',
    how: [
      'Before you calculate, rewrite every value in base units using the prefix’s power of ten: 47 nF = 47 × 10⁻⁹ F, 2.2 kΩ = 2.2 × 10³ Ω.',
      'Do the arithmetic, then move the answer to the prefix that leaves a number between 1 and 1000.',
      'Use the unit relations to check a formula: a volt is a joule per coulomb, an ohm is a volt per ampere, a farad is a coulomb per volt.',
      'Check that the units on both sides of an equation match. RC, for example, comes out in seconds.'
    ],
    why: 'SI is coherent: every derived unit is a product of base units with no stray numeric factors, so formulas work without conversion constants as long as everything is in base units. Prefixes step by factors of 1000, which matches engineering notation. The constants are fixed by definition or by measurement and tie the electrical units to mechanical ones.',
    watch: [
      'Mixing up m (milli, 10⁻³) and M (mega, 10⁶), or µ and m.',
      'Putting prefixed values straight into a formula. One missed prefix gives an error of a thousand or a million.',
      'Writing uF as mF. A millifarad is a thousand microfarads.'
    ],
    vids: [['oct', 'metric prefixes unit conversion'], ['khan', 'SI prefixes scientific notation'], ['circuitbread', 'engineering notation metric prefixes']]
  });

  L('ref-conductors', {
    what: 'A table of resistivity and temperature coefficient for common conductors. Use it to compute the resistance of a wire, trace, or busbar and to compare materials.',
    how: [
      'Read ρ at 20°C for your material.',
      'Compute resistance with R = ρL/A, with L in metres and A in m².',
      'Adjust for temperature with R<sub>T</sub> = R₂₀[1 + α(T − 20)] using the α in the table.',
      'To compare materials for the same job, compare ρ. A material with twice the resistivity needs twice the area for the same resistance.'
    ],
    why: 'Resistivity depends on how many free electrons a material has and how often they scatter. Silver and copper have many free electrons and an orderly lattice, so they conduct best. Alloys scatter electrons on the mixed atoms, which raises resistivity but often makes it steadier with temperature. That is why alloys are used for precision resistors and heating elements.',
    watch: [
      'Treating table values as exact. Purity, alloy, and work hardening change ρ by several percent.',
      'Using the 20°C value for a hot winding without the temperature correction.',
      'Comparing aluminium and copper by ρ alone. Aluminium is lighter and cheaper per ampere but needs a larger cross-section and special terminations.'
    ],
    vids: [['oct', 'resistivity and resistance'], ['vanbiezen', 'resistivity'], ['mindset', 'copper vs aluminium cable']]
  });

  L('ref-dielectrics', {
    what: 'A table of relative permittivity (dielectric constant) and dielectric strength for common insulators. Permittivity sets how much capacitance a geometry gives. Strength sets how much field the material stands before it breaks down.',
    how: [
      'Read ε<sub>r</sub> and multiply the air (vacuum) capacitance of your geometry by it.',
      'Find the field in the insulation: for flat layers, E = V/d.',
      'Compare E with the dielectric strength in the table and keep a wide margin.',
      'For signals on a cable or PCB, velocity goes as 1/√ε<sub>r</sub>, so a higher ε<sub>r</sub> means slower signals and shorter wavelengths.'
    ],
    why: 'An insulator’s molecules stretch or rotate in an electric field and form small dipoles that oppose it. The stronger that polarization, the higher ε<sub>r</sub>, and the more charge the plates hold per volt. Above a critical field, electrons are torn free and the material conducts suddenly, which is breakdown. Both properties depend on the molecular structure, so they vary widely between materials.',
    watch: [
      'Treating dielectric strength as a design value. It falls with thickness, temperature, moisture, age, and frequency.',
      'Assuming ε<sub>r</sub> is constant. It changes with frequency and temperature, strongly for some ceramics.',
      'Unit slips between kV/mm, MV/m, and V/mil.'
    ],
    vids: [['oct', 'dielectrics capacitors dielectric constant'], ['vanbiezen', 'dielectric constant capacitor'], ['zakslab', 'capacitor with dielectric']]
  });

  L('ref-eseries', {
    what: 'The full lists of standard values for resistors, capacitors, and inductors: E6 through E96. Design calculations should end at a value from these lists, because those are the parts you can buy.',
    how: [
      'Pick the series for your tolerance: E6 (20%), E12 (10%), E24 (5%), E96 (1%).',
      'Scale your calculated value to between 1 and 10 and find the closest entry.',
      'Multiply back by the power of ten.',
      'Recalculate the circuit with the standard value to see the effect of rounding.'
    ],
    why: 'Each series divides a decade into N steps of equal ratio, so the percent gap between neighbors is constant. The gap is chosen so that the tolerance bands of adjacent values just touch. Finer tolerances need more values, which is why each series has about twice as many entries as the one before.',
    watch: [
      'Specifying a value that is not in the series you are buying from.',
      'Assuming all capacitor values exist in E24. Many capacitor ranges come only in E6 or E12.',
      'Expecting E24 values to be rounded E96 values. The two lists were set separately.'
    ],
    vids: [['eevblog', 'resistor E series values'], ['circuitbread', 'standard resistor values']]
  });

  L('ref-colors', {
    what: 'Two color tables: the resistor band colors, and the insulation colors used to identify conductors in power wiring. The first is for reading parts. The second is for knowing which wire is which before you touch it.',
    how: [
      'Resistors: match each band to its digit, multiplier, or tolerance, reading from the end where the bands are grouped.',
      'Wiring: find the row for the region and system on the installation in front of you.',
      'Identify the grounding (earth) conductor first, then the neutral, then the phases.',
      'Confirm with a meter. Color tells you what the installer meant, not what is live.'
    ],
    why: 'Color codes let a person identify a part or conductor at a glance without reading small print. Resistor colors follow the spectrum order so the sequence is easy to memorize. Wiring colors are set by national codes, and they differ between regions and have changed over time, which is why the table lists more than one scheme.',
    watch: [
      'Assuming a wire’s color proves its function. Old, repaired, or foreign equipment may not follow the current code.',
      'Carrying one country’s convention to another. Black is a phase conductor in North American AC wiring and can be neutral in older schemes elsewhere.',
      'Mixing up AC building colors with DC or automotive conventions.',
      'Treating this table as the code. Check the edition adopted where you work.'
    ],
    vids: [['oct', 'resistor color code'], ['electricianu', 'wire color code'], ['mindset', 'electrical wire colours']]
  });

  L('ref-formulas', {
    what: 'A one-page sheet of the circuit formulas used most: Ohm’s law, power, series and parallel combinations, time constants, reactance, resonance, and related results. Use it for review and for a quick lookup while solving problems.',
    how: [
      'Name what you are solving for and list what you know.',
      'Find a formula that links them with nothing else unknown.',
      'Check its condition: DC or AC, series or parallel, RMS or peak, steady state or transient.',
      'Convert every value to base units, substitute, and check the units of the answer.'
    ],
    why: 'Nearly everything on the sheet follows from a few laws: Ohm’s law, Kirchhoff’s voltage and current laws, and the element equations v = L·di/dt and i = C·dv/dt. The combination rules, dividers, time constants, and resonance formulas are those laws applied to common layouts. If you can derive a formula from them, you also know when it stops applying.',
    watch: [
      'Using a formula outside its condition, such as the voltage divider rule with a load attached.',
      'Applying series rules to parallel parts. Capacitors combine the opposite way from resistors.',
      'Memorizing formulas without the laws behind them, which leaves you stuck when the circuit changes slightly.'
    ],
    vids: [['oct', 'basic electricity ohms law circuits review'], ['aae', 'network analysis basics'], ['studyforfe', 'circuits review']]
  });
})();
