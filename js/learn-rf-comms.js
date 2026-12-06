// Lessons for the tools in tools-rf-comms.js.
(function () {
  'use strict';
  const L = EE.learn;

  // ---------------- RF and transmission lines ----------------

  L('rf-microstrip', {
    what: 'Microstrip is a trace on top of a board with a ground plane underneath. Its width, the board thickness, and the board’s permittivity set the characteristic impedance Z<sub>0</sub>. You need this whenever a trace is long enough to act as a transmission line, which is most RF and fast digital routing.',
    how: [
      'Find the ratio W/h. Example: W = 3 mm on h = 1.6 mm gives W/h = 1.875.',
      'Compute the effective permittivity ε<sub>eff</sub>. It falls between 1 and ε<sub>r</sub> because part of the field is in air. Here ε<sub>r</sub> = 4.4 gives ε<sub>eff</sub> = 3.32.',
      'Pick the Z<sub>0</sub> formula for your W/h range (narrow or wide) and evaluate it. The example gives 50.8 Ω.',
      'Get the wavelength on the board: λ<sub>g</sub> = c/(f·√ε<sub>eff</sub>). At 1 GHz that is 164 mm, so a quarter wave is 41 mm.',
      'To design for a target impedance, guess a width, compute Z<sub>0</sub>, and adjust. Wider means lower impedance.'
    ],
    why: 'Z<sub>0</sub> is √(L′/C′). A wider trace has more capacitance to ground and less inductance per length, so the impedance drops. The field lives partly in the board and partly in air, so the wave moves at a speed between the two, and ε<sub>eff</sub> captures that. The formulas are curve fits to field solutions, not exact results.',
    watch: [
      'Using ε<sub>r</sub> instead of ε<sub>eff</sub> for the wavelength. The line comes out too short.',
      'Trusting the number to the last ohm. Copper thickness, solder mask, and FR-4 tolerance each move it a few percent.',
      'Measuring h to the wrong layer. It is the distance to the nearest ground plane, not the full board thickness on a multilayer board.'
    ],
    vids: [['empossible', 'microstrip transmission line'], ['feranec', 'microstrip impedance'], ['w2aew', 'characteristic impedance']]
  });

  L('rf-stripline', {
    what: 'Stripline is a trace buried between two ground planes. It is shielded on both sides, so it radiates little and has no dispersion from mixed air and board fields. You use it for inner-layer RF and high-speed routing.',
    how: [
      'Find W/b, the strip width over the plane-to-plane spacing. Example: 2.66 mm in 3.2 mm gives 0.831.',
      'If W/b is below 0.35, apply the small correction to get the effective width. Above 0.35, use W as is.',
      'Evaluate Z<sub>0</sub> = (30π/√ε<sub>r</sub>)·b/(W<sub>e</sub> + 0.441b). With ε<sub>r</sub> = 2.2: 63.5/(0.831 + 0.441) = 49.9 Ω.',
      'Velocity factor is 1/√ε<sub>r</sub> = 0.674, because the whole field is in the dielectric.'
    ],
    why: 'The strip forms a capacitor to each plane, and the 0.441b term accounts for fringing at the strip edges. Because the dielectric surrounds the strip completely, the wave is pure TEM and travels at c/√ε<sub>r</sub>. That is why stripline needs no effective permittivity.',
    watch: [
      'Using the microstrip formula for a buried trace. Stripline of the same width has a much lower impedance.',
      'Forgetting that b is the spacing between the two planes, not the distance to one of them.',
      'Assuming the strip is centered when the stack-up puts it off-center. This formula is for the symmetric case only.'
    ],
    vids: [['empossible', 'stripline'], ['feranec', 'stripline vs microstrip']]
  });

  L('rf-coax', {
    what: 'A coaxial line has a center conductor inside a tubular shield. The ratio of the two diameters and the dielectric between them fix the impedance. You need this to understand why cables are 50 or 75 Ω and to design connectors and transitions.',
    how: [
      'Take the ratio D/d of shield inside diameter to center conductor diameter. Example: 2.95/0.9 = 3.28.',
      'Z<sub>0</sub> = (60/√ε<sub>r</sub>)·ln(D/d). With ε<sub>r</sub> = 2.25: 40 × 1.187 = 47.5 Ω.',
      'Velocity factor = 1/√ε<sub>r</sub> = 0.667.',
      'C′ and L′ follow from the same ratio. Check them: √(L′/C′) = √(237 nH / 105 pF) = 47.5 Ω.'
    ],
    why: 'The fields are confined between the conductors. Gauss’s law gives the capacitance per length and Ampère’s law gives the inductance, and both depend on ln(D/d). Their ratio sets Z<sub>0</sub>, and their product sets the speed. Above the TE<sub>11</sub> cutoff a second field pattern can travel, so the cable stops behaving as a simple line.',
    watch: [
      'Using the outside diameter of the shield or jacket. D is the inside diameter of the shield.',
      'Using log base 10 where the formula needs the natural log.',
      'Thinking physical size sets the impedance. Only the ratio matters; size sets power handling, loss, and the cutoff frequency.'
    ],
    vids: [['furse', 'coaxial transmission line'], ['w2aew', 'coax characteristic impedance'], ['edmunds', 'coaxial cable capacitance inductance']]
  });

  L('rf-twowire', {
    what: 'A two-wire line is a pair of parallel conductors, such as ladder line or twin lead. Its impedance depends on the spacing over the wire diameter. It is the textbook balanced line and the starting point for twisted pair.',
    how: [
      'Take D/d, the center-to-center spacing over the wire diameter. Example: 10 mm / 1 mm = 10.',
      'Z<sub>0</sub> = (120/√ε<sub>r</sub>)·cosh⁻¹(D/d). In air: 120 × 2.993 = 359 Ω.',
      'When the wires are far apart you can use 120·ln(2D/d) instead. Here that gives 120 × 2.996 = 359.5 Ω, nearly the same.',
      'For insulated pairs, estimate an effective ε<sub>r</sub> between 1 and the insulation value.'
    ],
    why: 'Each wire carries equal and opposite current, so the pair has an inductance and capacitance per length set by geometry. The cosh⁻¹ form comes from the exact field of two cylinders, where charge crowds toward the facing sides. When the spacing is large that crowding is negligible and the logarithm is enough.',
    watch: [
      'Using the gap between the wires instead of the center-to-center spacing.',
      'Using the log approximation when the wires nearly touch. It overstates the impedance there.',
      'Treating the result for insulated wire as exact. The effective permittivity is an estimate.'
    ],
    vids: [['furse', 'two wire transmission line'], ['empossible', 'transmission line parameters']]
  });

  L('rf-rlgc', {
    what: 'Any transmission line can be described by four per-length values: series resistance R′, series inductance L′, shunt conductance G′, and shunt capacitance C′. From them you get the characteristic impedance, the loss, and the speed of the wave. This is the general model that the lossless formulas are a special case of.',
    how: [
      'Form the series impedance R′ + jωL′ and the shunt admittance G′ + jωC′ at your frequency.',
      'Z<sub>0</sub> = √(series/shunt). Example: 250 nH/m and 100 pF/m give √(L′/C′) = 50 Ω, and the small losses add only −j0.08 Ω.',
      'γ = √(series × shunt) = α + jβ. The real part is attenuation and the imaginary part is phase per metre.',
      'Low-loss check: α ≈ R′/(2Z<sub>0</sub>) + G′Z<sub>0</sub>/2 = 0.005 + 0.00025 = 0.00525 Np/m. Multiply by 8.686 for 0.0456 dB/m.',
      'Phase velocity = ω/β. Here it is 2 × 10⁸ m/s, a velocity factor of 0.667.'
    ],
    why: 'Cut the line into very short pieces. Each piece is a small series R and L with a small shunt G and C. Writing Kirchhoff’s laws for one piece and letting its length shrink gives the telegrapher’s equations, whose solutions are travelling waves with these Z<sub>0</sub> and γ. Loss enters through R′ (conductors) and G′ (dielectric).',
    watch: [
      'Mixing units: nH/m, pF/m, and µS/m must all become base units before you multiply by ω.',
      'Forgetting that α from the formula is in nepers per metre, not dB.',
      'Using √(L′/C′) at low frequency where R′ is comparable to ωL′. Z<sub>0</sub> becomes complex and frequency dependent there.'
    ],
    vids: [['furse', 'telegrapher equations'], ['empossible', 'transmission line equations RLGC'], ['mitocw', 'transmission line telegrapher equations']]
  });

  L('rf-zin', {
    what: 'A load seen through a length of line does not look like the load. The line transforms it, and the result depends on the length in wavelengths. You need this to know what a transmitter or amplifier actually sees.',
    how: [
      'Find the wavelength in the line: λ = v<sub>f</sub>·c/f. Example: 0.66 × 3 × 10⁸ / 100 MHz = 1.98 m.',
      'Convert the length to electrical degrees: βl = 360° × l/λ. A 0.5 m line is 0.253λ, or 91°.',
      'Apply Z<sub>in</sub> = Z<sub>0</sub>(Z<sub>L</sub> + jZ<sub>0</sub>tan βl)/(Z<sub>0</sub> + jZ<sub>L</sub>tan βl) with complex arithmetic.',
      'Check with a special case. This line is almost a quarter wave, so Z<sub>in</sub> ≈ Z<sub>0</sub>²/Z<sub>L</sub> = 2500/(100 + j50) = 20 − j10 Ω. The tool gives 19.9 − j9.3 Ω.',
      'On a lossless line |Γ| stays the same along the line (0.447 here); only its angle changes.'
    ],
    why: 'The line carries a forward wave and a wave reflected from the load. Their ratio changes phase as you move away from the load, by twice the electrical distance, because the reflected wave travels there and back. Voltage and current are the sum and difference of the two waves, so their ratio, the impedance, changes with position.',
    watch: [
      'Using the free-space wavelength. The wave is slower in the cable, so multiply by the velocity factor.',
      'Calculator in radians when βl is in degrees, or the reverse.',
      'Forgetting that tan βl blows up at a quarter wave. Use Z<sub>0</sub>²/Z<sub>L</sub> there.'
    ],
    vids: [['furse', 'input impedance transmission line'], ['empossible', 'transmission line input impedance'], ['w2aew', 'transmission line reflections']]
  });

  L('rf-vswr', {
    what: 'VSWR, reflection coefficient, return loss, and mismatch loss are four ways to say how well a load is matched to a line. Datasheets and instruments use all of them. This tool converts between them.',
    how: [
      'From a load: Γ = (Z<sub>L</sub> − Z<sub>0</sub>)/(Z<sub>L</sub> + Z<sub>0</sub>). Take its magnitude.',
      'From VSWR: |Γ| = (VSWR − 1)/(VSWR + 1). Example: VSWR 2 gives |Γ| = 1/3.',
      'Return loss = −20·log|Γ| = 9.54 dB.',
      'Reflected power fraction = |Γ|² = 11.1%, so 88.9% reaches the load.',
      'Mismatch loss = −10·log(1 − |Γ|²) = 0.51 dB.'
    ],
    why: 'The forward and reflected waves add in some places and cancel in others, making a standing wave. VSWR is the ratio of the largest to the smallest voltage along the line, which is (1 + |Γ|)/(1 − |Γ|). Power goes as voltage squared, so the reflected power is |Γ|².',
    watch: [
      'Using 10·log for return loss. Γ is a voltage ratio, so it is 20·log.',
      'Confusing return loss with mismatch loss. A 9.5 dB return loss costs only 0.5 dB of delivered power.',
      'Sign of return loss. It is a positive number for a passive load; larger means a better match.'
    ],
    vids: [['w2aew', 'VSWR return loss'], ['rohde', 'understanding VSWR and return loss'], ['furse', 'reflection coefficient VSWR']]
  });

  L('rf-smith', {
    what: 'The Smith chart is a plot of the reflection coefficient with impedance circles drawn on it. It lets you read impedance, admittance, VSWR, and the effect of a length of line without complex arithmetic. This tool gives the numbers you would read off the chart.',
    how: [
      'Normalize the load: z = Z/Z<sub>0</sub>. Example: (100 + j50)/50 = 2 + j1.',
      'Plot z where the r = 2 circle meets the x = +1 arc. Its distance from the center is |Γ| = 0.447 and its angle is 26.6°.',
      'Draw a circle through the point centered on the chart. Where it crosses the right-hand real axis, read the VSWR: 2.62.',
      'The point diametrically opposite is the admittance: y = 0.4 − j0.2.',
      'To move along the line toward the generator, rotate clockwise. 0.125λ is a quarter turn (90°), which lands on z = 1 − j1, or 50 − j50 Ω.'
    ],
    why: 'The mapping Γ = (z − 1)/(z + 1) turns lines of constant resistance and reactance into circles inside the unit circle. Moving along a lossless line only changes the phase of Γ, so it is a rotation about the center. The phase changes by twice the electrical distance, which is why a full turn is half a wavelength.',
    watch: [
      'Forgetting to normalize, or forgetting to multiply by Z<sub>0</sub> at the end.',
      'Rotating the wrong way. Toward the generator is clockwise.',
      'Reading a full circle as one wavelength. It is half a wavelength.',
      'Adding shunt elements on the impedance chart. Flip to admittance first.'
    ],
    vids: [['w2aew', 'Smith chart basics'], ['rohde', 'understanding the Smith chart'], ['furse', 'Smith chart']]
  });

  L('rf-quarterwave', {
    what: 'A quarter-wave section of line with the right impedance matches a resistive load to a feed line. It is the simplest matching network and appears in antennas, power dividers, and filters.',
    how: [
      'Make sure the load is real. If it is not, add line or a stub first to cancel the reactance.',
      'Z<sub>T</sub> = √(Z<sub>0</sub>·R<sub>L</sub>). Example: √(50 × 100) = 70.7 Ω.',
      'Length = λ/4 in the matching section. At 1 GHz with velocity factor 0.66: 198 mm / 4 = 49.5 mm.',
      'Check: Z<sub>in</sub> = Z<sub>T</sub>²/R<sub>L</sub> = 5000/100 = 50 Ω.',
      'The match is exact only at the center frequency. The tool estimates the band over which VSWR stays under your limit (78% for VSWR 1.5 here).'
    ],
    why: 'A quarter-wave line inverts impedance: Z<sub>in</sub> = Z<sub>T</sub>²/Z<sub>L</sub>. Another way to see it is that the reflections from the two ends of the section are equal in size and travel half a wavelength apart, so they cancel. Away from the design frequency the section is no longer a quarter wave and the cancellation is partial.',
    watch: [
      'Using the wavelength of the feed line or free space. The quarter wave is measured in the matching section itself.',
      'Trying it on a complex load without first removing the reactance.',
      'Expecting wide bandwidth with a large impedance ratio. The bigger the ratio, the narrower the match.'
    ],
    vids: [['furse', 'quarter wave transformer'], ['empossible', 'quarter wave transformer'], ['labcast', 'quarter wave transformer matching']]
  });

  L('rf-stub', {
    what: 'Single-stub matching uses a short piece of open or shorted line connected across the main line at a chosen distance from the load. Two lengths, the distance and the stub, are enough to match any load with some resistance. It is common on circuit boards because it needs no lumped parts.',
    how: [
      'Work in admittance, because the stub is in parallel.',
      'Move from the load toward the generator until the line admittance has a real part equal to Y<sub>0</sub>. Example: load 60 − j80 Ω on 50 Ω reaches that point at d = 0.110λ.',
      'Read the leftover susceptance there. Here it is +29.4 mS.',
      'Choose a stub that supplies the opposite susceptance. A shorted stub 0.095λ long does it, or an open stub 0.345λ long.',
      'There is always a second solution farther along the line (0.259λ here). Pick the one with the shorter lengths for better bandwidth.'
    ],
    why: 'Moving along a lossless line traces a constant-VSWR circle on the Smith chart, and that circle always crosses the circle where the conductance equals Y<sub>0</sub>. At the crossing only a susceptance is wrong. A lossless stub is a pure susceptance whose value depends on its length, so it can cancel what is left.',
    watch: [
      'Working in impedance for a shunt stub. Convert to admittance.',
      'Mixing up open and shorted stub lengths. They differ by a quarter wavelength.',
      'Leaving a negative stub length. Add half a wavelength.',
      'Forgetting that lengths in λ refer to the wavelength in the line, with its velocity factor.'
    ],
    vids: [['labcast', 'single stub matching'], ['furse', 'single stub matching Smith chart'], ['empossible', 'stub tuning']]
  });

  L('rf-lmatch', {
    what: 'An L-network matches two impedances with just two reactive parts, one in series and one in shunt. It is the basic lumped matching circuit for amplifiers and antennas. There is no free choice of Q: the impedance ratio fixes it.',
    how: [
      'Decide where the shunt part goes. It goes across the larger resistance. Example: load 200 − j100 Ω, source 100 Ω, so the shunt part sits at the load.',
      'Solve for the shunt susceptance B that makes the real part of the combination equal the source resistance. The first solution is B = +2.90 mS.',
      'Solve for the series reactance X that cancels what is left: X = +122.5 Ω.',
      'Convert to parts at the frequency. At 500 MHz, B = 2.90 mS is C = B/ω = 0.92 pF and X = 122.5 Ω is L = X/ω = 39 nH.',
      'The other sign of the square root gives a second network with an inductor in shunt and a capacitor in series.'
    ],
    why: 'A reactance in parallel with a resistance lowers the equivalent series resistance, and a reactance in series does not change resistance at all. So the shunt part is sized to pull the real part down to the target, and the series part then removes the leftover reactance. With two unknowns and two conditions (real and imaginary parts) the solution is fixed up to a sign.',
    watch: [
      'Putting the shunt part on the low-resistance side. That cannot work for resistive terminations.',
      'Sign errors: positive X is an inductor, positive B is a capacitor.',
      'Forgetting the load’s own reactance. It becomes part of the network.',
      'Ignoring which solution passes or blocks DC when bias matters.'
    ],
    vids: [['w2aew', 'L network impedance matching'], ['labcast', 'L section matching'], ['rohde', 'impedance matching']]
  });

  L('rf-pi-t', {
    what: 'Pi and T networks are three-element matching circuits. The third element lets you choose the loaded Q, and so the bandwidth and harmonic filtering, which an L-network does not allow. Transmitter output stages often use a Pi.',
    how: [
      'Treat the network as two L sections back to back, meeting at a virtual resistance R<sub>v</sub>.',
      'Pi: R<sub>v</sub> = R<sub>larger</sub>/(Q² + 1). Example: 1000/(15² + 1) = 4.42 Ω.',
      'Find the Q of each side: Q<sub>1</sub> = √(R<sub>S</sub>/R<sub>v</sub> − 1) = √(100/4.42 − 1) = 4.65, and Q<sub>2</sub> = 15.',
      'Shunt reactances: X<sub>C1</sub> = R<sub>S</sub>/Q<sub>1</sub> = 21.5 Ω, X<sub>C2</sub> = R<sub>L</sub>/Q<sub>2</sub> = 66.7 Ω.',
      'Series reactance: X<sub>L</sub> = R<sub>v</sub>(Q<sub>1</sub> + Q<sub>2</sub>) = 86.9 Ω. Convert each reactance to L or C at 100 MHz.'
    ],
    why: 'Each L section transforms its termination to R<sub>v</sub> with a Q fixed by the resistance ratio. Making R<sub>v</sub> much lower than both terminations (Pi) or much higher (T) forces a higher Q than a single L section would have. The two series parts in the middle then merge into one component.',
    watch: [
      'Choosing a Q lower than the L-network Q for the same resistances. R<sub>v</sub> would not be below both terminations and the square root goes negative.',
      'Applying Q to the wrong side. It belongs to the larger resistance for a Pi and the smaller for a T.',
      'Expecting bandwidth exactly f/Q. That is an estimate.'
    ],
    vids: [['w2aew', 'pi network matching'], ['labcast', 'pi and T matching network']]
  });

  L('rf-attenuator', {
    what: 'An attenuator pad is a small resistor network that lowers signal level by a set number of dB while keeping the line matched on both sides. You use pads to set levels, protect instruments, and improve the match between stages.',
    how: [
      'Convert dB to a voltage ratio: K = 10^(dB/20). Example: 10 dB gives K = 3.162.',
      'Pi pad shunt resistors: Z<sub>0</sub>(K + 1)/(K − 1) = 50 × 4.162/2.162 = 96.2 Ω each.',
      'Pi pad series resistor: Z<sub>0</sub>(K² − 1)/(2K) = 50 × 9/6.325 = 71.2 Ω.',
      'Pick the nearest standard values, then check the pad with the analysis tool.',
      'For unequal impedances use the minimum-loss L pad. It has a fixed loss set by the impedance ratio.'
    ],
    why: 'Two conditions define the pad: the input must look like Z<sub>0</sub> when the output is terminated in Z<sub>0</sub>, and the output voltage must be 1/K of the input. A symmetric three-resistor network has two independent values, so the two conditions fix them. Because the pad is purely resistive it works at all frequencies where the resistors behave.',
    watch: [
      'Using 10^(dB/10). K is a voltage ratio, so divide by 20.',
      'Swapping the Pi and T formulas. A Pi has two shunt resistors; a T has two series resistors.',
      'Ignoring power. On a large pad most of the input power heats the first resistors.'
    ],
    vids: [['w2aew', 'attenuator pad'], ['eevblog', 'attenuator pi pad'], ['aae', 'attenuator pi T network']]
  });

  L('rf-atten-check', {
    what: 'This works the pad problem backwards. Given the resistors actually fitted, it finds the impedance the pad is matched to and the attenuation it gives. Use it after rounding to standard values or when you find an unlabeled pad.',
    how: [
      'Identify the layout: Pi (two shunt, one series) or T (two series, one shunt).',
      'Pi: Z<sub>0</sub> = R<sub>p</sub>·√(R<sub>s</sub>/(R<sub>s</sub> + 2R<sub>p</sub>)). Example: 96.25 × √(71.15/263.65) = 50.0 Ω.',
      'K = (R<sub>p</sub> + Z<sub>0</sub>)/(R<sub>p</sub> − Z<sub>0</sub>) = 146.25/46.25 = 3.162.',
      'Attenuation = 20·log K = 10.0 dB.'
    ],
    why: 'The matched (image) impedance is the termination that makes the pad look like that same impedance from the other side. Setting input impedance equal to the load and solving gives the Z<sub>0</sub> formula. With that termination in place, a voltage divider calculation gives K.',
    watch: [
      'Reading the result as the loss in a system of a different impedance. It holds only when both ports see the computed Z<sub>0</sub>.',
      'Entering the total series resistance for a T. The formula wants each of the two.'
    ],
    vids: [['w2aew', 'attenuator pad'], ['aae', 'attenuator pi T network']]
  });

  L('rf-divider', {
    what: 'A power divider splits one signal into several equal outputs, or combines them. The Wilkinson type is matched and isolates its outputs from each other with very little excess loss. The resistive star is broadband and simple but wastes power.',
    how: [
      'Wilkinson, two outputs: each arm is a quarter-wave line of impedance √2·Z<sub>0</sub>. Example: 70.7 Ω in a 50 Ω system.',
      'Put a resistor of 2Z<sub>0</sub> = 100 Ω between the two outputs.',
      'Arm length is a quarter wave on the board: at 1 GHz with ε<sub>eff</sub> = 3.3, 41.3 mm.',
      'Each output gets half the power, so it is 3.01 dB below the input.',
      'Resistive star: a resistor of Z<sub>0</sub>(N − 1)/(N + 1) in every arm. For two outputs that is Z<sub>0</sub>/3, and each output is 6 dB down.'
    ],
    why: 'Each quarter-wave arm transforms its 50 Ω output up to 100 Ω, and two of those in parallel give 50 Ω at the input. When the outputs are driven equally there is no voltage across the isolation resistor, so it dissipates nothing. A signal entering one output reaches the other by two paths that cancel, which gives the isolation.',
    watch: [
      'Using the free-space quarter wave for the arm length.',
      'Leaving out the isolation resistor. The split still works but the outputs are no longer isolated or matched.',
      'Expecting a Wilkinson to work far from its center frequency. It is a quarter-wave device.'
    ],
    vids: [['labcast', 'Wilkinson power divider'], ['w2aew', 'power splitter combiner'], ['empossible', 'power divider']]
  });

  L('rf-power', {
    what: 'RF work states power in dBm (decibels relative to one milliwatt) because gains and losses then add. This tool converts between dBm, watts, and the voltage that power produces in a given impedance.',
    how: [
      'dBm = 10·log(P / 1 mW). Example: 1 mW is 0 dBm, 1 W is +30 dBm.',
      'Back to watts: P = 1 mW × 10^(dBm/10).',
      'Voltage: V<sub>rms</sub> = √(P·Z). For 0 dBm in 50 Ω: √(0.001 × 50) = 0.224 V.',
      'Peak-to-peak for a sine is 2√2 × V<sub>rms</sub> = 0.632 V. That is what a scope shows.',
      'In 50 Ω, dBµV = dBm + 107.'
    ],
    why: 'A decibel is ten times the log of a power ratio, so multiplying by a gain becomes adding dB. Fixing the reference at 1 mW turns the ratio into an absolute level. Voltage needs the impedance because P = V²/Z; the same power is a different voltage in 75 Ω than in 50 Ω.',
    watch: [
      'Adding two dBm values. You add dB to dBm; you never add dBm to dBm.',
      'Converting dBm to volts without stating the impedance.',
      'Comparing a scope’s peak-to-peak reading with an RMS figure.',
      'Mixing dBm and dBW. They differ by 30 dB.'
    ],
    vids: [['w2aew', 'dBm decibels'], ['rohde', 'understanding dBm'], ['oct', 'decibels power ratio']]
  });

  L('rf-waveguide', {
    what: 'A waveguide is a hollow metal pipe that carries microwaves. It passes only frequencies above a cutoff set by its width, and the wavelength inside is longer than in free space. You need the cutoff to choose a guide and the guide wavelength to size anything built in it.',
    how: [
      'Rectangular guide, dominant TE<sub>10</sub> mode: f<sub>c</sub> = c/(2a). Example: a = 22.86 mm gives 6.56 GHz.',
      'The next mode, TE<sub>20</sub>, starts at twice that (13.1 GHz). Operate between the two.',
      'Free-space wavelength at 10 GHz is 30.0 mm.',
      'Guide wavelength: λ<sub>g</sub> = λ/√(1 − (f<sub>c</sub>/f)²) = 30.0/√(1 − 0.43) = 39.7 mm.',
      'Phase velocity is above c and group velocity is below it by the same factor.'
    ],
    why: 'The electric field must be zero at the metal walls, so the field across the broad wall has to fit at least half a wavelength. Below cutoff it cannot fit and the wave dies off instead of travelling. Above cutoff the wave can be pictured as plane waves bouncing between the walls, which is why the pattern along the guide is stretched and energy moves slower than c.',
    watch: [
      'Using the free-space wavelength to space parts along the guide. Use λ<sub>g</sub>.',
      'Using the narrow wall b for the TE<sub>10</sub> cutoff. It depends on a only.',
      'Thinking phase velocity above c breaks anything. Signals travel at the group velocity.'
    ],
    vids: [['empossible', 'rectangular waveguide'], ['furse', 'waveguide cutoff frequency'], ['edmunds', 'rectangular waveguide modes']]
  });

  L('rf-cascade', {
    what: 'A receiver is a chain of amplifiers, filters, cables, and mixers. This tool combines the stages into one overall gain, noise figure, and intercept point. It shows which stage limits sensitivity and which limits large-signal handling.',
    how: [
      'Add the gains in dB. Example chain: −1 + 15 − 6 + 20 = 28 dB.',
      'Convert each gain and noise figure to linear ratios. A passive loss has a noise figure equal to its loss.',
      'Apply Friis: F = F<sub>1</sub> + (F<sub>2</sub> − 1)/G<sub>1</sub> + (F<sub>3</sub> − 1)/(G<sub>1</sub>G<sub>2</sub>) + ...',
      'Example: 1.259 + 0.413/0.794 + 2.98/25.1 + 1.512/6.30 = 2.137.',
      'Convert back: NF = 10·log 2.137 = 3.30 dB.'
    ],
    why: 'Each stage adds its own noise, but noise added late is small compared with a signal that has already been amplified. Dividing each stage’s excess noise by the gain ahead of it refers everything to the input. That is why the first stages dominate noise, and why loss before the first amplifier adds directly to the noise figure. Linearity works the other way: the last stages see the largest signals.',
    watch: [
      'Plugging dB values into Friis. The formula needs linear ratios.',
      'Giving a lossy cable or filter a noise figure of zero. Its noise figure equals its loss.',
      'Putting the stages in the wrong order. Order changes the answer.'
    ],
    vids: [['w2aew', 'noise figure cascade'], ['rohde', 'understanding noise figure'], ['iain', 'noise figure Friis formula']]
  });

  L('rf-noise-temp', {
    what: 'Noise figure and noise temperature are two ways to state how much noise a device adds. Noise figure is common for receivers. Noise temperature is preferred for very low-noise systems such as satellite front ends, where small differences matter.',
    how: [
      'Convert noise figure to a ratio: F = 10^(NF/10). Example: 3 dB gives 1.995.',
      'T<sub>e</sub> = T<sub>0</sub>(F − 1) = 290 × 0.995 = 289 K.',
      'Going the other way: F = 1 + T<sub>e</sub>/T<sub>0</sub>, then NF = 10·log F.'
    ],
    why: 'A resistor at temperature T produces noise power kTB. A device’s added noise can be described as an extra source temperature T<sub>e</sub> at its input that would produce the same output noise from a noiseless device. Noise figure compares the total with what a 290 K source alone would give, so the two are tied by F = 1 + T<sub>e</sub>/290.',
    watch: [
      'Forgetting the minus one. A 3 dB noise figure is about 290 K, not 580 K.',
      'Assuming noise figure applies when the source is not at 290 K. An antenna looking at cold sky is one such case; work in temperatures there.'
    ],
    vids: [['iain', 'noise temperature noise figure'], ['rohde', 'understanding noise figure']]
  });

  L('rf-tank', {
    what: 'An inductor and capacitor in parallel form a tank circuit that resonates at one frequency. Its Q tells you how sharp the resonance is. Tanks set the frequency of oscillators and the selectivity of tuned amplifiers and filters.',
    how: [
      'f<sub>0</sub> = 1/(2π√(LC)). Example: 1 µH and 100 pF give 15.9 MHz.',
      'Reactance at resonance: X = 2πf<sub>0</sub>L = 100 Ω.',
      'Unloaded Q = X/R<sub>s</sub> = 100/1 = 100.',
      'Convert the coil’s series resistance to an equivalent parallel one: R<sub>p</sub> = R<sub>s</sub>(1 + Q²) ≈ 10 kΩ.',
      'Any load across the tank is in parallel with R<sub>p</sub>. Loaded Q = R<sub>total</sub>/X, and bandwidth = f<sub>0</sub>/Q<sub>L</sub> = 159 kHz with no load.'
    ],
    why: 'At resonance the inductor and capacitor reactances are equal and opposite, and energy swings between the magnetic and electric fields. Q is the ratio of energy stored to energy lost per cycle, so less resistance means a narrower response. A small series resistance behaves like a large parallel resistance near resonance, which makes it easy to combine with an external load.',
    watch: [
      'Forgetting the 2π and getting radians per second instead of hertz.',
      'Using the unloaded Q to predict bandwidth in circuit. The load lowers it.',
      'Applying the series-to-parallel conversion when Q is low. It assumes Q well above 1.'
    ],
    vids: [['w2aew', 'LC tank resonant circuit Q'], ['oct', 'resonant frequency LC circuit'], ['aae', 'parallel resonance Q factor']]
  });

  L('rf-sparams', {
    what: 'S-parameters describe a two-port device, such as a transistor, by how it reflects and passes waves in a 50 Ω system. From the four numbers you can tell whether an amplifier may oscillate and how much gain is available. This is the first check in any RF amplifier design.',
    how: [
      'Enter S<sub>11</sub>, S<sub>21</sub>, S<sub>12</sub>, S<sub>22</sub> as magnitude and angle from the datasheet at one frequency.',
      'Compute Δ = S<sub>11</sub>S<sub>22</sub> − S<sub>12</sub>S<sub>21</sub> with complex arithmetic. Example: |Δ| = 0.696.',
      'K = (1 − |S<sub>11</sub>|² − |S<sub>22</sub>|² + |Δ|²)/(2|S<sub>12</sub>S<sub>21</sub>|). Example: K = 0.607.',
      'If K &gt; 1 and |Δ| &lt; 1 the device is stable for any passive source and load. Here K &lt; 1, so it is potentially unstable.',
      'With K &lt; 1 the usable gain is capped at the maximum stable gain |S<sub>21</sub>|/|S<sub>12</sub>| = 3.122/0.020 = 156, or 21.9 dB.'
    ],
    why: 'A device oscillates if a passive termination on one port makes the other port look like a negative resistance, meaning a reflection larger than 1. Feedback through S<sub>12</sub> is what makes that possible. K and μ are tests, derived from the reflection formulas, for whether any passive termination can do it.',
    watch: [
      'Multiplying magnitudes only. Δ needs the angles.',
      'Checking stability at the operating frequency only. An amplifier can oscillate far out of band.',
      'Quoting maximum available gain when K &lt; 1. It does not exist there.',
      'Reading |S<sub>21</sub>|² as the gain you will get with matching. It is the gain between 50 Ω terminations.'
    ],
    vids: [['w2aew', 'S parameters'], ['rohde', 'understanding S parameters'], ['labcast', 'amplifier stability K factor']]
  });

  L('rf-length', {
    what: 'RF designs specify line lengths in degrees or wavelengths, but you cut cable and draw traces in millimetres. This tool converts between physical length, electrical length, and delay for a given frequency and velocity factor.',
    how: [
      'Free-space wavelength: λ<sub>0</sub> = c/f. At 1 GHz that is 300 mm.',
      'Wavelength in the line: multiply by the velocity factor. 0.66 gives 198 mm.',
      'Electrical length: θ = 360° × l/λ. A 100 mm line is 182°.',
      'Reverse: for 90°, l = λ/4 = 49.5 mm.',
      'Delay = l/(v<sub>f</sub>·c) = 0.1/(1.98 × 10⁸) = 0.505 ns.'
    ],
    why: 'A wave in a dielectric travels at c/√ε<sub>eff</sub>, so one cycle takes up less distance than in air. Electrical length counts how many cycles fit on the line, which is what sets impedance transformation and phase. Delay is the same information in time.',
    watch: [
      'Using the free-space wavelength for a cable or board trace.',
      'Forgetting that electrical length changes with frequency. A quarter-wave line at 1 GHz is a half wave at 2 GHz.',
      'Confusing velocity factor with permittivity. v<sub>f</sub> = 1/√ε<sub>eff</sub>.'
    ],
    vids: [['w2aew', 'velocity factor coax'], ['furse', 'wavelength transmission line phase velocity']]
  });

  L('rf-coax-loss', {
    what: 'Coaxial cable loses signal in its conductors and in its dielectric. This tool estimates both from the cable’s dimensions and materials. It explains why loss rises with frequency and why fatter cable loses less.',
    how: [
      'Skin depth: δ = √(ρ/(πfμ<sub>0</sub>)). For copper at 1 GHz it is 2.09 µm.',
      'Surface resistance: R<sub>s</sub> = ρ/δ = 8.25 mΩ per square.',
      'Conductor loss: α<sub>c</sub> = (R<sub>s</sub>/2Z<sub>0</sub>)(1/πd + 1/πD), in Np/m. Multiply by 8.686 to get 0.35 dB/m for the example.',
      'Dielectric loss: α<sub>d</sub> = πf√ε<sub>r</sub>·tan δ/c, which gives 0.055 dB/m.',
      'Add them: 0.40 dB/m, so 4.0 dB for 10 m.'
    ],
    why: 'At high frequency current flows only in a thin skin on each conductor, so resistance rises as √f. The thin center conductor has the least surface and contributes most of the loss. Dielectric loss comes from the insulation absorbing a fixed fraction of the field energy each cycle, so it rises in proportion to f and takes over at high frequency.',
    watch: [
      'Expecting this to match a datasheet. Stranded centers and braided shields lose 10 to 50% more.',
      'Forgetting to convert nepers to dB.',
      'Assuming loss in dB doubles when frequency doubles. Conductor loss goes as √f.',
      'Confusing the loss tangent tan δ with the skin depth δ.'
    ],
    vids: [['w2aew', 'coax cable loss'], ['furse', 'skin depth'], ['edmunds', 'skin effect']]
  });

  // ---------------- Communications ----------------

  L('cm-fspl', {
    what: 'Free-space path loss is how much a radio signal weakens just from spreading out as it travels. It is the largest term in almost every link budget. It assumes a clear path with nothing in the way.',
    how: [
      'Find the wavelength: λ = c/f. At 2.4 GHz it is 0.125 m.',
      'FSPL = (4πd/λ)². For 1 km: (4π × 1000/0.125)² ≈ 1.01 × 10¹⁰.',
      'In dB: 10·log of that is 100.05 dB.',
      'Shortcut: 32.45 + 20·log(f in MHz) + 20·log(d in km) = 32.45 + 67.6 + 0 = 100.05 dB.',
      'Every doubling of distance adds 6 dB; every factor of ten adds 20 dB.'
    ],
    why: 'A transmitter’s power spreads over a sphere of area 4πd², so the power density falls as 1/d². The frequency term is not the air absorbing more. It appears because an antenna of fixed gain has a capture area proportional to λ², so it collects less at higher frequency.',
    watch: [
      'Using 10·log(d) instead of 20·log(d).',
      'Unit mix-ups in the shortcut formula. The constant 32.45 is for MHz and km only.',
      'Applying it near the ground or indoors, where reflections and obstructions make loss much higher.'
    ],
    vids: [['iain', 'free space path loss'], ['rohde', 'understanding free space path loss'], ['patwari', 'path loss']]
  });

  L('cm-friis', {
    what: 'The Friis equation gives the power arriving at a receive antenna from the transmit power, the two antenna gains, the wavelength, and the distance. It is the basic radio link calculation.',
    how: [
      'Convert transmit power to dBm. Example: 1 W is +30 dBm.',
      'Compute free-space path loss: 100.05 dB at 2.4 GHz and 1 km.',
      'P<sub>r</sub> = P<sub>t</sub> + G<sub>t</sub> + G<sub>r</sub> − FSPL − losses.',
      'With 0 dBi antennas: 30 + 0 + 0 − 100.05 = −70.05 dBm.',
      'Convert back if needed: −70.05 dBm is about 99 pW.'
    ],
    why: 'The transmit antenna concentrates power in one direction by its gain. That power spreads over a sphere, and the receive antenna collects what falls on its effective aperture, G<sub>r</sub>λ²/4π. Multiplying the three gives P<sub>r</sub> = P<sub>t</sub>G<sub>t</sub>G<sub>r</sub>(λ/4πd)².',
    watch: [
      'Mixing dB and linear quantities in one equation.',
      'Using gains in dBd without adding 2.15 dB to get dBi.',
      'Applying it in the near field. The antennas must be farther apart than 2D²/λ.',
      'Forgetting polarization and pointing losses. Friis assumes both are perfect.'
    ],
    vids: [['iain', 'Friis transmission equation'], ['mojabi', 'Friis transmission equation'], ['furse', 'Friis transmission formula']]
  });

  L('cm-link', {
    what: 'A link budget adds up every gain and loss from the transmitter to the receiver and compares the result with what the receiver needs. The difference is the margin. It tells you whether a radio link will work and how much room there is for fading.',
    how: [
      'EIRP = transmit power − cable loss + antenna gain. Example: 20 − 1 + 10 = 29 dBm.',
      'Received power = EIRP − path loss − other losses + receive gain − receive cable loss = 29 − 100.05 + 10 − 1 = −62.05 dBm.',
      'Thermal noise in the bandwidth: −174 dBm/Hz + 10·log(10⁶) = −114 dBm.',
      'Add the noise figure for the noise floor: −109 dBm. Add the required SNR for sensitivity: −99 dBm.',
      'Margin = received power − sensitivity = −62 − (−99) = 36.9 dB.'
    ],
    why: 'In decibels every stage is an addition or subtraction, so the whole chain becomes a column of numbers. The receiver needs the signal to exceed its own noise by enough for the demodulator to work. Whatever is left over is the margin that absorbs fading and other effects the simple model leaves out.',
    watch: [
      'Counting antenna gain twice, once in EIRP and again in the antenna line.',
      'Using the channel spacing where the noise bandwidth belongs.',
      'Treating zero margin as a working link. Real paths fade.',
      'Trusting the zero-margin range outdoors. It assumes free-space loss the whole way.'
    ],
    vids: [['iain', 'link budget'], ['patwari', 'link budget'], ['rohde', 'link budget']]
  });

  L('cm-noise', {
    what: 'Every receiver has a noise floor set by thermal noise, its bandwidth, and its own added noise. The weakest signal it can use sits a required SNR above that floor. This tool finds both.',
    how: [
      'Start from kT at 290 K: −174 dBm per hertz.',
      'Add 10·log(B) for the bandwidth. 1 MHz adds 60 dB: −114 dBm.',
      'Add the noise figure: −114 + 5 = −109 dBm noise floor.',
      'Add the SNR the demodulator needs: −109 + 10 = −99 dBm sensitivity.',
      'The same physics gives a resistor’s noise voltage, √(4kTRB): 0.89 µV for 50 Ω in 1 MHz.'
    ],
    why: 'Electrons in any conductor move randomly with heat, and the available noise power is kTB, the same for any resistance. It is proportional to bandwidth because the noise is spread evenly over frequency. The noise figure accounts for the extra noise the receiver’s own electronics add.',
    watch: [
      'Forgetting that a wider bandwidth raises the floor. Ten times the bandwidth is 10 dB more noise.',
      'Using Celsius. T is in kelvin.',
      'Mixing dBm and dBW. −174 dBm/Hz is −204 dBW/Hz.'
    ],
    vids: [['iain', 'thermal noise kTB'], ['w2aew', 'receiver sensitivity noise floor'], ['rohde', 'understanding noise']]
  });

  L('cm-shannon', {
    what: 'Shannon’s formula gives the highest bit rate a channel can carry without errors, given its bandwidth and signal-to-noise ratio. No modulation or coding scheme can beat it. Engineers use it as the yardstick for how good a real system is.',
    how: [
      'Convert SNR from dB to a ratio: 20 dB is 100.',
      'C = B·log<sub>2</sub>(1 + S/N). Example: 10⁶ × log<sub>2</sub>(101) = 6.66 Mbit/s.',
      'On a calculator, log<sub>2</sub>(x) = log(x)/log(2).',
      'Reverse problem: for 2 Mbit/s in 1 MHz, S/N = 2^(R/B) − 1 = 2² − 1 = 3, or 4.77 dB.'
    ],
    why: 'Noise limits how many signal levels a receiver can tell apart, and bandwidth limits how fast the signal can change. Shannon showed that with long enough codes the error rate can be made as small as you like for any rate below C, and not for any rate above it. Capacity grows linearly with bandwidth but only with the log of power.',
    watch: [
      'Putting the SNR in dB into the formula.',
      'Using log base 10 or the natural log without converting to base 2.',
      'Treating capacity as an achievable rate. Real modems fall short.',
      'Confusing this with the Nyquist limit, which ignores noise.'
    ],
    vids: [['iain', 'Shannon capacity'], ['patwari', 'channel capacity'], ['neso', 'Shannon capacity']]
  });

  L('cm-nyquist', {
    what: 'Nyquist gives two related limits. A channel of bandwidth B can carry at most 2B symbols per second without them smearing into each other. A signal must be sampled at least twice as fast as its highest frequency to be recovered.',
    how: [
      'Maximum symbol rate = 2B. Example: a 3100 Hz channel carries 6200 symbols per second.',
      'Bits per symbol = log<sub>2</sub>M. Four levels carry 2 bits.',
      'Maximum bit rate = 2B·log<sub>2</sub>M = 12,400 bit/s.',
      'Sampling: f<sub>s</sub> ≥ 2f<sub>max</sub>. A 4 kHz signal needs 8000 samples per second, one every 125 µs.'
    ],
    why: 'A band-limited channel smooths every pulse. Nyquist showed that pulses can still be sent every 1/(2B) seconds if each is zero at the sampling instants of the others. The sampling theorem is the same idea in reverse: samples taken at 2f<sub>max</sub> hold all the information in the signal, and slower sampling folds high frequencies onto low ones (aliasing).',
    watch: [
      'Confusing baud (symbols per second) with bits per second.',
      'Assuming you can raise M without limit. Noise sets the ceiling; see Shannon capacity.',
      'Using baseband bandwidth for a passband channel. A bandpass channel of width W carries W symbols per second.',
      'Sampling at exactly 2f<sub>max</sub> with a real filter. Leave a guard band.'
    ],
    vids: [['iain', 'Nyquist rate'], ['neso', 'Nyquist bit rate'], ['vanveen', 'sampling theorem']]
  });

  L('cm-ebn0', {
    what: 'E<sub>b</sub>/N<sub>0</sub> is the energy per bit divided by the noise density. It lets you compare modulation schemes fairly, regardless of bit rate or bandwidth. This tool converts it to and from SNR and C/N<sub>0</sub>.',
    how: [
      'In dB: SNR = E<sub>b</sub>/N<sub>0</sub> + 10·log(R<sub>b</sub>/B).',
      'Example: 10 dB at 1 Mbit/s in a 2 MHz noise bandwidth gives 10 + 10·log(0.5) = 6.99 dB.',
      'C/N<sub>0</sub> = E<sub>b</sub>/N<sub>0</sub> + 10·log(R<sub>b</sub>) = 10 + 60 = 70 dB-Hz.',
      'Spectral efficiency is R<sub>b</sub>/B = 0.5 bit/s per Hz.'
    ],
    why: 'Signal power is energy per bit times bits per second, and noise power is N<sub>0</sub> times bandwidth. Dividing gives S/N = (E<sub>b</sub>/N<sub>0</sub>)(R<sub>b</sub>/B). SNR depends on which bandwidth you measure in, while E<sub>b</sub>/N<sub>0</sub> does not, which is why error-rate curves are plotted against it.',
    watch: [
      'Treating E<sub>b</sub>/N<sub>0</sub> and SNR as the same number. They are equal only when R<sub>b</sub> = B.',
      'Using the symbol rate where the bit rate belongs.',
      'Forgetting that C/N<sub>0</sub> has units of dB-Hz.'
    ],
    vids: [['iain', 'Eb/N0 and SNR'], ['patwari', 'Eb/N0']]
  });

  L('cm-ber', {
    what: 'Bit error rate is the fraction of bits a receiver gets wrong. In plain white noise it depends on the modulation and on E<sub>b</sub>/N<sub>0</sub>. You use these curves to pick a modulation and to find the signal level a link needs.',
    how: [
      'Convert E<sub>b</sub>/N<sub>0</sub> from dB to a ratio: 10 dB is 10.',
      'BPSK: P<sub>b</sub> = Q(√(2E<sub>b</sub>/N<sub>0</sub>)) = Q(√20) = Q(4.47).',
      'Look up Q or use Q(x) = ½·erfc(x/√2). The result is 3.87 × 10⁻⁶.',
      'For a target error rate, read the curve the other way. BPSK needs 10.53 dB for 10⁻⁶.',
      'Higher-order schemes need more E<sub>b</sub>/N<sub>0</sub> for the same error rate but use less bandwidth.'
    ],
    why: 'The receiver decides which constellation point was sent by picking the nearest one. Gaussian noise pushes the received point around, and an error happens when it crosses the midpoint to a neighbor. The chance of that is the tail area of a Gaussian, the Q function, evaluated at half the distance between points measured in noise standard deviations.',
    watch: [
      'Putting dB into the Q function.',
      'Confusing symbol error rate with bit error rate.',
      'Using the M-PSK and M-QAM approximations at high error rates, above about 0.01. They overestimate there.',
      'Applying these curves to a fading channel. They are for white Gaussian noise only.'
    ],
    vids: [['iain', 'bit error rate BPSK'], ['patwari', 'probability of bit error'], ['neso', 'probability of error BPSK']]
  });

  L('cm-am', {
    what: 'In amplitude modulation the message changes the height of the carrier. The modulation index m says how deep the changes go. This tool finds m, the power in the carrier and sidebands, and the bandwidth.',
    how: [
      'From a scope trace: m = (V<sub>max</sub> − V<sub>min</sub>)/(V<sub>max</sub> + V<sub>min</sub>). An envelope from 15 V down to 5 V gives m = 0.5.',
      'Total power = P<sub>c</sub>(1 + m²/2). With a 100 W carrier: 100 × 1.125 = 112.5 W.',
      'Each sideband = P<sub>c</sub>m²/4 = 6.25 W.',
      'Efficiency = sideband power / total = 12.5/112.5 = 11.1%.',
      'Bandwidth = 2f<sub>m</sub>. A 5 kHz tone needs 10 kHz.'
    ],
    why: 'Multiplying a carrier by (1 + m·cos ω<sub>m</sub>t) and expanding with a trig identity gives three terms: the carrier and two sidebands at f<sub>c</sub> ± f<sub>m</sub>, each with amplitude m/2 of the carrier. Power goes as amplitude squared, so each sideband holds m²/4 of the carrier power. The carrier itself holds no information, which is why plain AM is inefficient.',
    watch: [
      'Letting m exceed 1. The envelope then clips and the signal distorts.',
      'Using peak-to-peak values in one place and peak values in another when finding m.',
      'Forgetting there are two sidebands when working out bandwidth or power.'
    ],
    vids: [['iain', 'amplitude modulation'], ['neso', 'amplitude modulation index power'], ['w2aew', 'amplitude modulation']]
  });

  L('cm-fm', {
    what: 'In frequency modulation the message shifts the carrier’s frequency. The modulation index β and Carson’s rule tell you how much spectrum the signal takes up. FM trades bandwidth for better resistance to noise.',
    how: [
      'β = Δf/f<sub>m</sub>. Example: 75 kHz deviation with a 15 kHz tone gives β = 5.',
      'Carson’s rule: B ≈ 2(Δf + f<sub>m</sub>) = 2(75 + 15) = 180 kHz.',
      'For the exact spectrum, the sideband at f<sub>c</sub> ± n·f<sub>m</sub> has amplitude J<sub>n</sub>(β), a Bessel function.',
      'For β = 5 the carrier term is J<sub>0</sub>(5) = −0.178, so only about 3% of the power stays in the carrier.',
      'Counting sidebands down to 1% amplitude gives 8 pairs, or 240 kHz, wider than Carson’s estimate.'
    ],
    why: 'A sine wave whose phase itself varies as a sine is not a single frequency. Expanding it gives an infinite set of sidebands spaced f<sub>m</sub> apart with Bessel-function weights. The amplitude never changes, so the total power is constant and modulation only moves power from the carrier into sidebands. Carson’s rule counts the sidebands that hold about 98% of the power.',
    watch: [
      'Thinking the bandwidth is just 2Δf. That misses the 2f<sub>m</sub> term.',
      'Confusing deviation Δf with the modulating frequency f<sub>m</sub>.',
      'Treating Carson’s rule as a hard edge. Sidebands exist beyond it.'
    ],
    vids: [['iain', 'frequency modulation Carson rule'], ['neso', 'frequency modulation index'], ['w2aew', 'FM Bessel null']]
  });

  L('cm-pcm', {
    what: 'Pulse code modulation turns an analog signal into bits by sampling it and rounding each sample to one of 2ⁿ levels. This tool finds the bit rate and the noise the rounding adds. It is the basis of digital telephony and audio.',
    how: [
      'Sample at twice the highest frequency or more. Example: 4 kHz voice at 8000 samples per second.',
      'Levels = 2ⁿ. Eight bits give 256.',
      'Bit rate = sampling rate × bits × channels = 8000 × 8 = 64 kbit/s.',
      'Step size Δ = full-scale range / 2ⁿ = 2 V/256 = 7.8 mV.',
      'SQNR for a full-scale sine = 6.02n + 1.76 = 49.9 dB.'
    ],
    why: 'Rounding to the nearest level leaves an error spread evenly between −Δ/2 and +Δ/2. A uniform error of that width has an RMS value of Δ/√12. Each extra bit halves Δ, which lowers the noise by 6 dB. That is where the 6 dB per bit rule comes from.',
    watch: [
      'Using the SQNR formula for a signal well below full scale. A quieter signal has a lower SQNR.',
      'Forgetting the anti-alias filter needs room, so real systems sample above 2f<sub>max</sub>.',
      'Confusing levels with bits: 256 levels is 8 bits.'
    ],
    vids: [['neso', 'pulse code modulation'], ['iain', 'quantization noise'], ['vanveen', 'quantization']]
  });

  L('cm-dipole', {
    what: 'A half-wave dipole is the reference antenna: two wires fed in the middle, about half a wavelength long in total. A quarter-wave monopole is half of it standing over a ground plane. This tool gives the lengths to cut.',
    how: [
      'λ = c/f. At 100 MHz that is 3.00 m.',
      'Half-wave dipole length ≈ k·λ/2. With k = 0.95: 0.95 × 1.5 = 1.42 m.',
      'Each leg is half of that, 0.71 m. A quarter-wave monopole is the same 0.71 m.',
      'Cut a little long and trim while measuring the match.'
    ],
    why: 'A wire resonates when a standing wave of current fits on it, with zero current at the open ends and a maximum at the feed. That happens at about half a wavelength. The wire acts slightly longer than it is because of capacitance at the ends, so the physical length is cut about 5% short.',
    watch: [
      'Cutting to exactly λ/2 without the shortening factor.',
      'Taking the dipole length as the length of each leg.',
      'Expecting a monopole to work without a ground plane or radials.',
      'Forgetting that nearby objects and insulation shift the resonant length.'
    ],
    vids: [['mojabi', 'half wave dipole antenna'], ['w2aew', 'dipole antenna'], ['furse', 'dipole antenna']]
  });

  L('cm-aperture', {
    what: 'Antenna gain, effective aperture, and beamwidth are linked. Gain says how much the antenna concentrates power. Aperture is the area it effectively collects from. A narrow beam means high gain.',
    how: [
      'Convert gain to a ratio: 10 dBi is 10.',
      'A<sub>e</sub> = G·λ²/(4π). At 1 GHz, λ = 0.3 m: 10 × 0.09/12.57 = 0.0715 m².',
      'Gain relative to a dipole: dBd = dBi − 2.15 = 7.85 dBd.',
      'Estimate directivity from beamwidths: 41,253/(θ<sub>1</sub>θ<sub>2</sub>) = 41,253/900 = 45.8, or 16.6 dBi.',
      'For a real antenna with sidelobes use a smaller constant such as 26,000: 14.6 dBi.'
    ],
    why: 'An antenna that sends all its power into a small patch of sky is stronger there than one that radiates evenly, in proportion to how small the patch is. A sphere has 41,253 square degrees, so dividing by the beam’s area in square degrees gives the concentration. Reciprocity ties transmitting gain to receiving area through G = 4πA<sub>e</sub>/λ².',
    watch: [
      'Using dB in the aperture formula.',
      'Confusing effective aperture with physical size. A wire antenna has an aperture but almost no physical area.',
      'Taking the beamwidth estimate as gain. It ignores loss and sidelobes.',
      'Mixing dBi and dBd.'
    ],
    vids: [['mojabi', 'antenna effective aperture gain'], ['iain', 'antenna gain'], ['rohde', 'understanding antenna gain']]
  });

  L('cm-dish', {
    what: 'A parabolic dish focuses radio waves the way a mirror focuses light. Its gain depends on its diameter measured in wavelengths. This tool gives gain, beamwidth, and how far away the far field starts.',
    how: [
      'λ = c/f. At 10 GHz it is 30 mm.',
      'G = η(πD/λ)². For a 1 m dish at 60% efficiency: 0.6 × (104.7)² = 6590.',
      'In dB: 10·log 6590 = 38.2 dBi.',
      'Beamwidth ≈ 70λ/D = 70 × 0.03/1 = 2.1°.',
      'Far field starts at 2D²/λ = 66.7 m.'
    ],
    why: 'Gain is 4πA<sub>e</sub>/λ², and for a dish the effective area is the physical area πD²/4 times an efficiency. The efficiency is below 1 because the feed does not light the dish evenly, some power spills past the edge, and the feed blocks part of the opening. A larger aperture in wavelengths gives a narrower beam, just as a larger lens gives a sharper focus.',
    watch: [
      'Using the radius where the formula needs the diameter.',
      'Leaving efficiency at 100%.',
      'Forgetting that the narrow beam needs accurate pointing. At 2° beamwidth, a 1° error costs about 3 dB.'
    ],
    vids: [['mojabi', 'parabolic reflector antenna'], ['iain', 'antenna gain']]
  });

  L('cm-patch', {
    what: 'A rectangular patch is a flat antenna etched on a circuit board over a ground plane. Its length sets the resonant frequency. This tool gives starting dimensions from the frequency and the substrate.',
    how: [
      'Width: W = (c/2f)·√(2/(ε<sub>r</sub> + 1)). At 10 GHz on ε<sub>r</sub> = 2.2: 11.9 mm.',
      'Effective permittivity from W/h: 1.97.',
      'Fringing makes the patch act longer by ΔL at each end: 0.81 mm.',
      'Length: L = c/(2f√ε<sub>eff</sub>) − 2ΔL = 10.68 − 1.62 = 9.05 mm.',
      'Build it, measure the resonance, and trim. Expect to adjust by a percent or two.'
    ],
    why: 'The patch is a half-wavelength resonator, like a wide piece of open-ended microstrip. The fields fringe past the two open ends, and those fringing fields are what radiate. Because the fringing extends the electrical length, the metal has to be cut shorter than a half wave in the dielectric.',
    watch: [
      'Using ε<sub>r</sub> instead of ε<sub>eff</sub> for the length.',
      'Forgetting to subtract ΔL twice, once for each end.',
      'Treating the result as final. It is a transmission-line model, good for a first cut.',
      'Ignoring the feed position, which sets the input impedance and is not covered here.'
    ],
    vids: [['mojabi', 'microstrip patch antenna'], ['empossible', 'patch antenna']]
  });

  L('cm-farfield', {
    what: 'Close to an antenna the field pattern changes with distance. Far away it settles into a fixed pattern and power falls as 1/d². This tool finds where the far field begins, which matters for antenna measurements and for using the Friis equation.',
    how: [
      'λ = c/f. At 3 GHz it is 0.1 m.',
      'Far field begins at 2D²/λ, where D is the largest dimension of the antenna. For D = 1 m: 2 × 1/0.1 = 20 m.',
      'The reactive near field ends at about 0.62√(D³/λ) = 1.96 m.',
      'For antennas much smaller than a wavelength, use λ/2π instead.'
    ],
    why: 'Waves from different parts of the antenna travel slightly different distances to an observation point. Far away those path differences become negligible and the wavefront looks flat. The 2D²/λ rule is the distance where the phase difference between the center and the edge of the antenna drops to 22.5°.',
    watch: [
      'Using 2D²/λ for a small antenna. It gives a distance that is too short.',
      'Using the dish radius for D.',
      'Measuring gain or pattern inside this distance.'
    ],
    vids: [['mojabi', 'antenna far field region'], ['rohde', 'near field far field']]
  });

  L('cm-eirp', {
    what: 'EIRP is the power an ideal isotropic antenna would need to produce the same signal in the main beam direction. From it you get power density and field strength at a distance. It is used for regulatory limits and RF exposure checks.',
    how: [
      'EIRP = transmitter power × antenna gain ÷ feed loss. Example: 10 W with 10 dBi gain is 100 W, or 50 dBm.',
      'ERP is referenced to a dipole: 50 − 2.15 = 47.85 dBm.',
      'Power density: S = EIRP/(4πd²). At 10 m: 100/1257 = 0.0796 W/m².',
      'Electric field: E = √(30·EIRP)/d = √3000/10 = 5.48 V/m.',
      'Magnetic field: H = E/377 = 14.5 mA/m.'
    ],
    why: 'Gain does not create power. It redirects power toward the main beam, so in that direction the antenna looks like a stronger isotropic source. That power spreads over a sphere of area 4πd². In the far field E and H are tied by the impedance of free space, 377 Ω, so S = E²/377.',
    watch: [
      'Confusing EIRP with ERP. They differ by 2.15 dB.',
      'Applying the result off the main beam or in the near field.',
      'Unit errors between W/m² and mW/cm². 1 W/m² is 0.1 mW/cm².'
    ],
    vids: [['iain', 'EIRP'], ['mojabi', 'power density antenna'], ['rohde', 'EIRP']]
  });

  L('cm-fresnel', {
    what: 'A radio path needs more than a clear line of sight. The signal fills a football-shaped volume around that line called the first Fresnel zone, and obstacles inside it cause loss. This tool gives the zone’s radius so you can set antenna heights.',
    how: [
      'λ = c/f. At 2.4 GHz it is 0.125 m.',
      'r = √(n·λ·d<sub>1</sub>·d<sub>2</sub>/(d<sub>1</sub> + d<sub>2</sub>)). At the middle of a 1 km path: √(0.125 × 500 × 500/1000) = 5.59 m.',
      'Keep at least 60% of that clear: 3.35 m.',
      'The zone is widest at mid-path and shrinks to nothing at each antenna. Check each obstacle at its own d<sub>1</sub> and d<sub>2</sub>.'
    ],
    why: 'A wave that reaches the receiver by a slightly longer path arrives with a phase delay. The first Fresnel zone is the region where the extra path is less than half a wavelength, so everything passing through it adds usefully at the receiver. Blocking part of it removes some of that contribution, and experience shows that 60% clearance gives close to free-space loss.',
    watch: [
      'Assuming a visual line of sight is enough.',
      'Using the mid-path radius for an obstacle near one end. The zone is narrower there.',
      'Forgetting earth curvature on long paths.',
      'Mixing km and m inside the square root.'
    ],
    vids: [['iain', 'Fresnel zone'], ['rohde', 'Fresnel zone']]
  });

  L('cm-horizon', {
    what: 'The earth’s curve limits how far a line-of-sight radio link can reach. The distance to the radio horizon depends on antenna height. Radio waves bend slightly in the atmosphere, so they reach a bit beyond the optical horizon.',
    how: [
      'Horizon of one antenna: d = √(2·k·R<sub>e</sub>·h), with R<sub>e</sub> = 6371 km and k = 4/3.',
      'Shortcut: d(km) ≈ 4.12√(h in m). A 100 m tower sees 41.2 km.',
      'Do the same for the other end. A 10 m mast sees 13.0 km.',
      'Add them for the longest clear path: 54.3 km.',
      'With k = 1 (no refraction) the same heights give 47.0 km.'
    ],
    why: 'Draw a right triangle from the earth’s center to the antenna and to the point where the sight line just touches the surface. Pythagoras gives d² ≈ 2R<sub>e</sub>h when h is small compared with the radius. Air gets thinner with height, which bends radio waves gently downward. Using an earth radius 4/3 as large accounts for that with straight-line geometry.',
    watch: [
      'Adding the heights before taking the square root. Find each horizon separately, then add distances.',
      'Mixing metres and kilometres in the exact formula.',
      'Treating the result as guaranteed coverage. Terrain, Fresnel clearance, and changes in k all matter.'
    ],
    vids: [['iain', 'line of sight radio horizon'], ['rohde', 'radio horizon']]
  });

  L('cm-radar', {
    what: 'The radar equation gives the echo power returned from a target and the longest range at which the echo can still be detected. Pulse timing sets two more limits: the farthest range that can be measured without ambiguity and the range resolution.',
    how: [
      'Echo power: P<sub>r</sub> = P<sub>t</sub>G²λ²σ/((4π)³R⁴). The example target at 50 km returns −90.9 dBm.',
      'Maximum range: set P<sub>r</sub> equal to the minimum detectable signal and solve for R. Here R<sub>max</sub> = 84.2 km.',
      'Unambiguous range = c/(2·PRF) = 3 × 10⁸/2000 = 150 km.',
      'Range resolution = cτ/2 = 3 × 10⁸ × 10⁻⁶/2 = 150 m.',
      'Average power = peak power × duty cycle = 1 MW × 0.001 = 1 kW.'
    ],
    why: 'The signal spreads over a sphere on the way out, giving a 1/R² loss. The target scatters a share set by its cross section σ, and that spreads again on the way back for another 1/R². The product is 1/R⁴, which is why doubling the range takes sixteen times the power. The factors of 2 in the timing formulas are there because the pulse travels out and back.',
    watch: [
      'Using gain in dB inside the equation.',
      'Using R² as in a one-way link. Radar is R⁴.',
      'Forgetting the factor of 2 for the round trip in range and resolution.',
      'Using average power where the equation needs peak power.'
    ],
    vids: [['iain', 'radar range equation'], ['mitocw', 'introduction to radar systems radar equation'], ['rohde', 'understanding radar']]
  });

  L('cm-doppler', {
    what: 'When a transmitter, receiver, or radar target moves along the line of sight, the received frequency shifts. Radars measure speed this way, and mobile and satellite links must tolerate the shift.',
    how: [
      'Find the speed along the line of sight. For motion at an angle θ, use v·cos θ.',
      'One way: f<sub>d</sub> = v·f/c. Example: 30 m/s at 10 GHz gives 30 × 10¹⁰/(3 × 10⁸) = 1000 Hz.',
      'Radar echo: the shift is doubled, 2v·f/c = 2v/λ.',
      'Closing motion raises the frequency. Opening motion lowers it.'
    ],
    why: 'A source moving toward you sends each wave crest from a little closer than the last, so the crests arrive closer together and the frequency is higher. For a radar the effect happens twice, once as the wave reaches the moving target and again as the echo returns. The simple formula holds when the speed is far below c.',
    watch: [
      'Forgetting the factor of 2 for radar.',
      'Using the full speed when the motion is not along the line of sight.',
      'Unit slips: km/h must become m/s. 108 km/h is 30 m/s.'
    ],
    vids: [['oct', 'Doppler effect'], ['iain', 'Doppler shift'], ['rohde', 'Doppler radar']]
  });

  L('cm-erlang', {
    what: 'Erlang B tells you the chance that a call finds every channel busy, given how much traffic is offered and how many channels there are. Telephone and cellular engineers use it to decide how many trunks or channels to provide.',
    how: [
      'Offered traffic A in erlangs = call arrival rate × average call length. Ten erlangs is ten calls in progress on average if none were blocked.',
      'Start the recursion with B(A, 0) = 1.',
      'Step up one channel at a time: B(A, n) = A·B(A, n−1)/(n + A·B(A, n−1)).',
      'Example: A = 10 with 15 channels gives 3.65% blocking.',
      'To meet a 2% target, keep adding channels until B drops below it. That takes 17.'
    ],
    why: 'Calls arrive at random and last for random times, so the number in progress fluctuates around the average. Erlang B is the fraction of time all N channels are busy in that random process when blocked calls are simply lost. Large groups are more efficient than small ones because random peaks average out.',
    watch: [
      'Providing channels equal to the offered traffic. That gives heavy blocking.',
      'Confusing offered traffic with carried traffic.',
      'Using Erlang B for a system that queues callers. That needs Erlang C.',
      'Evaluating factorials directly for large N. Use the recursion.'
    ],
    vids: [['iain', 'Erlang B'], ['neso', 'Erlang B traffic']]
  });

  L('cm-fade', {
    what: 'In mobile and indoor links the signal arrives by many reflected paths that add and cancel, so its strength swings widely. This is Rayleigh fading. The fade margin is the extra signal you design in so the link stays up most of the time.',
    how: [
      'Convert the fade margin to a ratio: 20 dB is a factor of 100.',
      'Outage probability = 1 − exp(−1/ratio) = 1 − exp(−0.01) = 0.995%.',
      'For deep fades this is close to 1/ratio, here 1%.',
      'Availability = 100% − outage = 99.0%.',
      'Each extra 10 dB of margin cuts the outage by ten. For 99.9% you need about 30 dB.'
    ],
    why: 'When many scattered waves with random phases add, the received power follows an exponential distribution. The chance the power falls below a fraction x of its mean is 1 − e<sup>−x</sup>, and for small x that is just x. That is why the outage tracks the margin so simply.',
    watch: [
      'Using this for rain fade or a fixed microwave link. It is a Rayleigh model only.',
      'Measuring the margin from the peak signal. It is measured from the mean power.',
      'Expecting a few dB of margin to help. Rayleigh fades of 20 to 30 dB are routine.'
    ],
    vids: [['iain', 'Rayleigh fading'], ['patwari', 'fading outage probability']]
  });

  L('cm-fiber-na', {
    what: 'An optical fiber guides light in a glass core surrounded by cladding of slightly lower refractive index. The numerical aperture says how wide a cone of light the fiber accepts. The V number says how many modes it carries, which decides whether it is single-mode or multimode.',
    how: [
      'NA = √(n<sub>1</sub>² − n<sub>2</sub>²). Example: √(1.48² − 1.46²) = √0.0588 = 0.242.',
      'Acceptance half-angle = sin⁻¹(NA) = 14.0°.',
      'V = 2π·a·NA/λ. With a 25 µm core radius at 1.3 µm: 2π × 25 × 0.242/1.3 = 29.3.',
      'V is above 2.405, so the fiber is multimode. Mode count ≈ V²/2 = 429.',
      'For single mode at this wavelength the core radius would have to be about 2.05 µm or less.'
    ],
    why: 'Light stays in the core by total internal reflection, which needs the ray to hit the boundary beyond the critical angle. Tracing that limit back to the fiber end with Snell’s law gives the acceptance cone and the NA. Light is a wave, so only certain field patterns fit in the core. V measures the core size in wavelengths, and below 2.405 only one pattern fits.',
    watch: [
      'Using the core diameter where the V formula needs the radius.',
      'Mixing µm and nm for the wavelength and core size.',
      'Using V²/2 for a graded-index fiber. It carries about half as many modes.',
      'Taking the acceptance angle as the full cone angle. It is the half-angle.'
    ],
    vids: [['edmunds', 'optical fiber numerical aperture'], ['oct', 'total internal reflection critical angle'], ['neso', 'numerical aperture optical fiber']]
  });

  L('cm-fiber-budget', {
    what: 'A fiber link works if the light reaching the receiver is stronger than the receiver’s sensitivity, with some margin. The power budget adds up fiber, connector, and splice losses to check that.',
    how: [
      'Available budget = transmitter power − receiver sensitivity. Example: 0 − (−28) = 28 dB.',
      'Fiber loss = attenuation × length = 0.35 × 40 = 14 dB.',
      'Connectors and splices: 2 × 0.5 + 8 × 0.1 = 1.8 dB.',
      'Total loss = 15.8 dB, so received power is −15.8 dBm.',
      'Margin = 28 − 15.8 − 3 dB safety = 9.2 dB left over.'
    ],
    why: 'Fiber attenuation is a fixed fraction of the light lost per kilometre, so in decibels it is proportional to length. Every joint loses a little more from misalignment and reflection. Because everything is in dB the losses add. The safety margin covers ageing of the laser, repairs that add splices, and temperature.',
    watch: [
      'Entering the attenuation for the wrong wavelength. 1310 nm and 1550 nm differ.',
      'Forgetting the connectors at both ends and at patch panels.',
      'Assuming a positive power margin means the link works. Fast or long links can be limited by dispersion.',
      'Mixing dBm (a level) with dB (a loss).'
    ],
    vids: [['iain', 'optical fiber link budget'], ['neso', 'optical fiber attenuation']]
  });

  L('cm-symbol', {
    what: 'A digital radio sends symbols, each carrying one or more bits. The symbol rate and the pulse shaping set how much bandwidth the signal occupies. You need this to fit a data rate into a channel.',
    how: [
      'Bits per symbol = log<sub>2</sub>M. QPSK (M = 4) carries 2.',
      'Symbol rate = bit rate / bits per symbol. Example: 1 Mbit/s ÷ 2 = 500 kbaud.',
      'Passband bandwidth = R<sub>s</sub>(1 + α). With roll-off 0.35: 500 × 1.35 = 675 kHz.',
      'The equivalent baseband bandwidth is half that, 337.5 kHz.',
      'Spectral efficiency = bit rate / bandwidth = 1.48 bit/s per Hz.'
    ],
    why: 'The narrowest band that can carry R<sub>s</sub> symbols per second without them interfering is R<sub>s</sub> at passband, but that needs an ideal brick-wall filter. Raised-cosine shaping eases the filter by using a fraction α of extra bandwidth while keeping each pulse zero at the other symbols’ sampling instants. Packing more bits into each symbol cuts the symbol rate, and so the bandwidth, at the cost of needing a better SNR.',
    watch: [
      'Using the bit rate where the symbol rate belongs.',
      'Mixing up the baseband and passband bandwidths. They differ by a factor of 2.',
      'Leaving α at zero. No real filter achieves it.'
    ],
    vids: [['iain', 'symbol rate bandwidth raised cosine'], ['patwari', 'pulse shaping'], ['neso', 'baud rate bit rate']]
  });
})();
