// Lessons for the tools in tools-filters-opamp.js.
(function () {
  'use strict';
  const L = EE.learn;

  // ---- Filters and resonance ----

  L('fl-rc', {
    what: 'One resistor and one capacitor (or inductor) make the simplest filter. A low-pass keeps slow signals and weakens fast ones. A high-pass does the reverse. The cutoff frequency marks where the output has dropped to 70.7% of the input. You use these for noise cleanup, AC coupling, and anti-aliasing.',
    how: [
      'Find the cutoff: fc = 1/(2πRC) for RC, fc = R/(2πL) for RL.',
      'Example (defaults): 1 kΩ and 0.1 µF give fc = 1/(2π × 1000 × 10⁻⁷) = 1592 Hz.',
      'For the gain at another frequency, form the ratio x = f/fc. Low-pass gain is 1/√(1 + x²).',
      'At 5 kHz, x = 3.14, so the gain is 1/√(1 + 9.87) = 0.303, or −10.4 dB. The phase is −arctan(x) = −72°.',
      'To design, pick one part, then solve the cutoff formula for the other.'
    ],
    why: 'The filter is a voltage divider in which one arm has an impedance that depends on frequency. A capacitor’s impedance 1/(jωC) falls as frequency rises, so the share of voltage across it falls too. At the cutoff the reactance equals R, the two voltages are equal in size and 90° apart, and each is 1/√2 of the input. Well past cutoff the gain drops by a factor of ten per decade, which is 20 dB per decade.',
    watch: [
      'Forgetting the 2π and computing 1/(RC), which is in rad/s.',
      'Thinking the filter does nothing below cutoff. The gain is already down 3 dB at fc and about 1 dB at half of fc.',
      'Ignoring the source and load. Source resistance adds to R, and a load across the output changes the cutoff.',
      'Taking the output across the wrong part, which turns a low-pass into a high-pass.'
    ],
    vids: [['oct', 'RC low pass filter'], ['aae', 'low pass filter high pass filter'], ['w2aew', 'RC filter']]
  });

  L('fl-resonance', {
    what: 'At one frequency the reactances of an inductor and a capacitor cancel. A series RLC circuit then has its lowest impedance and a parallel one its highest. Q tells you how sharp the peak is. Resonance is the basis of tuned circuits, oscillators, and band-pass filters.',
    how: [
      'Find the resonant frequency: ω₀ = 1/√(LC), and f₀ = ω₀/(2π).',
      'Example (series defaults): 1 mH and 0.1 µF give ω₀ = 100,000 rad/s, so f₀ = 15.9 kHz.',
      'Find the reactance at resonance: ω₀L = 100 Ω. It equals √(L/C).',
      'Series Q = ω₀L/R = 100/10 = 10. For the all-parallel circuit, Q = R/(ω₀L).',
      'Bandwidth is f₀/Q = 1592 Hz. The half-power frequencies sit near f₀ ± BW/2, here 15.14 and 16.73 kHz.'
    ],
    why: 'Inductive reactance rises with frequency and capacitive reactance falls, and they have opposite signs, so there is one frequency where they are equal and cancel. At that point energy passes back and forth between the two parts and the source only has to supply the loss in R. Q is the ratio of energy stored to energy lost per radian, which is why low loss means a narrow, tall peak.',
    watch: [
      'Using the series Q formula for a parallel circuit. They are reciprocals of each other.',
      'Assuming the half-power frequencies are exactly symmetric about f₀. They are symmetric on a log scale.',
      'Treating a real coil with series resistance as the ideal all-parallel circuit without converting the resistance first.',
      'Forgetting that at series resonance the voltage across L or C is Q times the source voltage.'
    ],
    vids: [['oct', 'series RLC resonance'], ['aae', 'resonance in RLC circuit quality factor'], ['w2aew', 'resonant circuit Q']]
  });

  L('fl-lc', {
    what: 'An inductor and capacitor together have a natural frequency set only by their values. This tool solves that one relation for whichever quantity you do not know. You use it to tune tanks, pick a capacitor for a coil you already have, or check a self-resonance.',
    how: [
      'Start from f₀ = 1/(2π√(LC)).',
      'Example (defaults): 10 µH and 100 pF give LC = 10⁻¹⁵, √(LC) = 3.16 × 10⁻⁸, and f₀ = 5.03 MHz.',
      'To find a part for a target frequency, rearrange: L = 1/((2πf₀)²C) or C = 1/((2πf₀)²L).',
      'Check the reactance at f₀, here 316 Ω for each part. It shows how the tank will load what it connects to.'
    ],
    why: 'Resonance is where the inductive reactance ωL equals the capacitive reactance 1/(ωC). Setting them equal and solving for ω gives 1/√(LC). Because frequency depends on the square root of the product, you must change L or C by a factor of four to move the frequency by a factor of two.',
    watch: [
      'Unit prefixes. Convert µH and pF to henries and farads before multiplying.',
      'Leaving out stray and device capacitance, which adds to C and lowers the real frequency.',
      'Expecting the frequency to halve when you double C. It drops by √2.'
    ],
    vids: [['oct', 'LC circuit resonant frequency'], ['w2aew', 'LC tank circuit'], ['vanbiezen', 'LC circuit']]
  });

  L('fl-rlc-response', {
    what: 'A series RLC circuit is a filter. Take the output across the resistor and you get a band-pass. Take it across the inductor and capacitor together and you get a band-stop. This tool gives the gain and phase at any frequency and plots the curve.',
    how: [
      'Find the center frequency f₀ = 1/(2π√(LC)) and Q = (1/R)·√(L/C).',
      'Example (defaults): 100 Ω, 10 mH, 0.1 µF give f₀ = 5033 Hz and Q = 316/100 = 3.16. The bandwidth is f₀/Q = 1592 Hz.',
      'At the frequency of interest, compute the net reactance X = ωL − 1/(ωC).',
      'Band-pass gain is R/√(R² + X²). At 10 kHz, X = 628 − 159 = 469 Ω, so the gain is 100/√(100² + 469²) = 0.208, or −13.6 dB.',
      'Band-stop gain is |X|/√(R² + X²).'
    ],
    why: 'The three parts form a voltage divider. At f₀ the reactances cancel, the full input appears across R, and nothing appears across the L and C pair. Away from f₀ the net reactance grows and takes more of the voltage. A smaller R makes the reactance dominate sooner, which narrows the band and raises Q.',
    watch: [
      'Confusing this bandwidth, R/(2πL), with the cutoff of a first-order filter.',
      'Forgetting coil resistance. It adds to R in the band-pass and stops the notch from reaching zero in the band-stop.',
      'Loading the output. The formulas assume an ideal source and no load.'
    ],
    vids: [['aae', 'band pass filter RLC'], ['oct', 'band pass filter'], ['pytel', 'RLC band pass filter']]
  });

  L('fl-sallen-key', {
    what: 'A Sallen-Key stage makes a second-order low-pass or high-pass filter from one op-amp, two resistors, and two capacitors. It is the most common active filter stage. You choose the cutoff and the response shape (Butterworth, Bessel, or Chebyshev), and the equations give the parts.',
    how: [
      'Choose the response. That fixes Q: 0.707 for Butterworth, 0.577 for Bessel.',
      'Find the pole frequency f₀. For Butterworth it equals the −3 dB cutoff. Set ω₀ = 2πf₀.',
      'Unity-gain low-pass with equal resistors: C₁ = 2Q/(ω₀R) and C₂ = 1/(2Qω₀R).',
      'Example (defaults): Butterworth, 1 kHz, R = 10 kΩ. C₁ = 1.414/(6283 × 10⁴) = 22.5 nF and C₂ = 11.25 nF.',
      'For the equal-component form, set R = 1/(ω₀C) and set the amplifier gain to K = 3 − 1/Q.',
      'Pick the nearest standard values and check the cutoff. Cascade stages for higher order.'
    ],
    why: 'Two RC sections alone can never reach a Q above 0.5. The op-amp feeds some of the output back through C₁, which lifts the response near the corner and lets you set any Q. In the unity-gain form the capacitor ratio sets Q (C₁/C₂ = 4Q²). In the equal-component form the amplifier gain sets Q, and the circuit oscillates as the gain reaches 3.',
    watch: [
      'Swapping C₁ and C₂. The larger one is the feedback capacitor in the low-pass.',
      'Using the −3 dB cutoff as f₀ for Bessel or Chebyshev. They differ by a factor the tool applies.',
      'Choosing a slow op-amp. Keep its gain-bandwidth product at least 100 times f₀·Q.',
      'Using loose-tolerance capacitors. The Q depends on their ratio.'
    ],
    vids: [['aae', 'sallen key filter design'], ['eevblog', 'active filter sallen key'], ['hajimiri', 'active filters']]
  });

  L('fl-mfb-bp', {
    what: 'The multiple-feedback band-pass passes a band around a center frequency and rejects the rest, using one op-amp with two feedback paths. It suits modest Q, up to roughly 10 to 20. You pick the center frequency, Q, gain, and a capacitor, and solve for three resistors.',
    how: [
      'Choose a convenient capacitor C for both positions and compute ω₀C = 2πf₀C.',
      'R₁ = Q/(A·ω₀C), R₂ = Q/[(2Q² − A)·ω₀C], R₃ = 2Q/(ω₀C).',
      'Example (defaults): 1 kHz, Q = 5, gain 2, C = 10 nF. ω₀C = 6.283 × 10⁻⁵ S.',
      'R₁ = 5/(2 × 6.283 × 10⁻⁵) = 39.8 kΩ, R₂ = 5/(48 × 6.283 × 10⁻⁵) = 1.66 kΩ, R₃ = 10/(6.283 × 10⁻⁵) = 159 kΩ.',
      'Check: gain = R₃/(2R₁) = 2 and bandwidth = f₀/Q = 200 Hz.'
    ],
    why: 'One capacitor and R₃ both feed the output back to the input side, which is where the name comes from. Writing node equations with an ideal op-amp gives a second-order band-pass transfer function. Matching its three coefficients to the target f₀, Q, and gain gives the three resistor equations. R₂ lets you set gain and Q independently.',
    watch: [
      'Asking for a gain above 2Q². The R₂ formula then goes negative and the design is not possible.',
      'Forgetting the stage inverts the signal at f₀.',
      'Pushing Q high. The op-amp needs far more gain-bandwidth than f₀ alone suggests, and part tolerances shift the center.'
    ],
    vids: [['aae', 'multiple feedback band pass filter'], ['fiore', 'band pass filter op amp'], ['eevblog', 'active band pass filter']]
  });

  L('fl-ladder', {
    what: 'An LC ladder is a passive filter built from alternating series inductors and shunt capacitors between a source and a load. It handles power and frequencies where op-amps cannot work, so it is the standard RF filter. You design it from a table of normalized values and scale to your impedance and cutoff.',
    how: [
      'Choose the response and order n, then get the normalized element values g₁ … gₙ. For Butterworth, gk = 2·sin[(2k − 1)π/(2n)].',
      'Example (defaults): order 3 Butterworth gives g = 1, 2, 1.',
      'Scale shunt capacitors: C = g/(Z₀ωc). Scale series inductors: L = g·Z₀/ωc.',
      'At 1 MHz and 50 Ω, ωc = 6.283 × 10⁶ rad/s. C = 1/(50 × 6.283 × 10⁶) = 3.18 nF and L = 2 × 50/(6.283 × 10⁶) = 15.9 µH.',
      'Check the stopband: Butterworth attenuation is 10·log[1 + (f/fc)²ⁿ]. At 2 MHz that is 10·log(65) = 18.1 dB.',
      'For a high-pass, swap each capacitor for an inductor and each inductor for a capacitor, using 1/g.'
    ],
    why: 'The g values describe a prototype with a 1 Ω source and a cutoff of 1 rad/s. Because the network is linear, multiplying every impedance by Z₀ and stretching the frequency axis by ωc moves it to your design without changing the shape. Butterworth is as flat as possible in the passband. Chebyshev accepts ripple in exchange for a steeper drop.',
    watch: [
      'Mixing up which elements are series and which are shunt for your chosen first element.',
      'Treating the Chebyshev cutoff as the −3 dB point. It is the edge of the ripple band.',
      'Using a load that differs from the source impedance. An even-order Chebyshev needs an unequal load.',
      'Ignoring inductor loss and self-resonance, which round off the real response.'
    ],
    vids: [['w2aew', 'LC low pass filter'], ['rohde', 'understanding filters'], ['labcast', 'filter design insertion loss method']]
  });

  L('fl-order', {
    what: 'Before you design a filter you need to know how many poles it takes. This tool turns a specification (how little loss in the passband, how much rejection in the stopband, and the two edge frequencies) into the minimum Butterworth and Chebyshev order.',
    how: [
      'Form the frequency ratio k = fs/fp for a low-pass (fp/fs for a high-pass).',
      'Form the attenuation ratio D = (10^(As/10) − 1) / (10^(Ap/10) − 1).',
      'Butterworth: n ≥ log(D) / (2·log k). Chebyshev: n ≥ acosh(√D) / acosh(k).',
      'Example (defaults): 1 dB at 1 kHz and 40 dB at 2 kHz. D = 9999/0.2589 = 38,620 and k = 2, so Butterworth n = 4.587/0.602 = 7.62.',
      'Round up: Butterworth needs order 8. The Chebyshev result is 4.54, so order 5.'
    ],
    why: 'A Butterworth response is 1/(1 + ε²(f/fp)²ⁿ). Requiring it to meet the passband limit at fp and the stopband limit at fs gives two equations, and dividing them isolates n. The Chebyshev polynomial grows faster than a plain power outside the passband, so the same specification needs fewer poles. The cost is passband ripple and worse step response.',
    watch: [
      'Rounding the order down. A filter of lower order misses the specification.',
      'Entering attenuation as a negative number or as a voltage ratio. Use positive dB.',
      'Forgetting that the Butterworth −3 dB frequency is not the passband edge when Ap is not 3 dB.'
    ],
    vids: [['aae', 'butterworth filter order'], ['neso', 'butterworth filter design order'], ['vanveen', 'butterworth filter']]
  });

  L('fl-twin-t', {
    what: 'A twin-T network is a passive notch filter that removes one frequency and passes the rest. It is built from two T-shaped RC networks in parallel. The classic use is removing 50 or 60 Hz hum from a measurement.',
    how: [
      'Build one T from two series resistors R with a capacitor 2C from their junction to ground.',
      'Build the other from two series capacitors C with a resistor R/2 from their junction to ground. Connect the two in parallel.',
      'The notch is at f = 1/(2πRC). Example (defaults): 10 kΩ and 10 nF give 1/(2π × 10⁴ × 10⁻⁸) = 1592 Hz.',
      'To design for a frequency, pick C and solve R = 1/(2πfC), or the reverse.',
      'Use matched parts. The shunt values are 5 kΩ and 20 nF for this example.'
    ],
    why: 'One T is a low-pass path and the other a high-pass path. At the notch frequency their outputs are equal in size and opposite in phase, so they cancel. The cancellation depends on the 2C and R/2 values being exact, which is why the depth of a real notch is set by part matching.',
    watch: [
      'Using ordinary 5% or 10% parts and expecting a deep notch.',
      'Loading the output. The network needs a high-impedance load, usually an op-amp buffer.',
      'Expecting a narrow notch. The passive twin-T has a low Q, so nearby frequencies are also reduced.'
    ],
    vids: [['aae', 'twin t notch filter'], ['w2aew', 'twin T notch filter'], ['eevblog', 'notch filter']]
  });

  L('fl-oscillator', {
    what: 'An oscillator is an amplifier with feedback that sustains its own output. A frequency-selective network sets the frequency and the amplifier makes up for the network’s loss. This tool covers two RC types for audio (Wien bridge, phase-shift) and two LC types for RF (Colpitts, Hartley).',
    how: [
      'Wien bridge: f = 1/(2πRC), and the amplifier needs a gain of 3. Example (defaults): 10 kΩ and 10 nF give 1592 Hz.',
      'RC phase-shift with three equal sections: f = 1/(2πRC√6), and the gain must be 29. The same parts give 650 Hz.',
      'Colpitts: the two capacitors act in series, Ceq = C₁C₂/(C₁ + C₂), and f = 1/(2π√(L·Ceq)).',
      'Hartley: the two inductors add, and f = 1/(2π√((L₁ + L₂)·C)).',
      'Set the gain slightly above the minimum so it starts, and add something that limits amplitude.'
    ],
    why: 'A loop oscillates at the frequency where the total phase shift around it is 0° (or 360°) and the loop gain is at least 1. This is the Barkhausen condition. The Wien network has zero phase shift and passes one third of its input at 1/(2πRC), hence the gain of 3. Three RC sections give 180° at one frequency with a loss of 29, and the inverting amplifier supplies the other 180°.',
    watch: [
      'Setting the gain exactly at the minimum. Tolerances will stop it from starting. Too much gain clips the wave.',
      'Leaving out the √6 for the phase-shift oscillator.',
      'Adding C₁ and C₂ in the Colpitts formula. They combine in series.',
      'Ignoring coupling between the Hartley inductors, which raises the total inductance.'
    ],
    vids: [['aae', 'wien bridge oscillator'], ['neso', 'RC phase shift oscillator'], ['w2aew', 'colpitts oscillator']]
  });

  L('fl-crossover', {
    what: 'A crossover splits an audio signal so the woofer gets the low frequencies and the tweeter gets the highs. A passive crossover is a low-pass and a high-pass filter built from inductors and capacitors, placed between the amplifier and the drivers.',
    how: [
      'Choose the crossover frequency and note each driver’s nominal impedance Z.',
      'First order: a series inductor on the woofer, L = Z/(2πf), and a series capacitor on the tweeter, C = 1/(2πfZ).',
      'Example (defaults): 2500 Hz with 8 Ω drivers gives L = 8/(2π × 2500) = 0.51 mH and C = 1/(2π × 2500 × 8) = 7.96 µF.',
      'Second order adds a part across each driver: L = Z/(2πf·Q) and C = Q/(2πf·Z), with Q = 0.707 for Butterworth or 0.5 for Linkwitz-Riley.',
      'With a second-order crossover, reverse the tweeter’s polarity.'
    ],
    why: 'Each section is a first-order or second-order filter with the driver as its load resistor, so the usual cutoff formulas apply with R replaced by the driver impedance. Second-order sections shift phase by 90° each at the crossover point, in opposite directions, so the two drivers end up 180° apart. Flipping one driver brings them back in phase.',
    watch: [
      'Treating the nominal impedance as exact. A real driver’s impedance changes with frequency, so measured results differ.',
      'Using polarized electrolytic capacitors. Crossovers need non-polar parts.',
      'Forgetting inductor resistance, which adds loss in series with the woofer.',
      'Crossing over too close to the tweeter’s resonance.'
    ],
    vids: [['eevblog', 'speaker crossover'], ['greatscott', 'speaker crossover'], ['oct', 'low pass high pass filter inductor capacitor']]
  });

  L('fl-bode', {
    what: 'A Bode plot shows how a system’s gain and phase change with frequency. This tool takes any transfer function H(s) written as a ratio of polynomials and evaluates it along the frequency axis. You use it to check a filter you derived or to read bandwidth and peaking.',
    how: [
      'Write H(s) with numerator and denominator in descending powers of s, in rad/s form.',
      'Example (defaults): H(s) = 10⁶/(s² + 1000s + 10⁶). Compare with ω₀²/(s² + (ω₀/Q)s + ω₀²): ω₀ = 1000 rad/s (159 Hz) and Q = 1.',
      'Substitute s = jω with ω = 2πf. At 500 Hz, ω = 3142 rad/s.',
      'The denominator becomes (10⁶ − 9.87 × 10⁶) + j3.14 × 10⁶, with magnitude 9.41 × 10⁶. The gain is 10⁶/9.41 × 10⁶ = 0.106, or −19.5 dB.',
      'Phase is the numerator angle minus the denominator angle: 0° − 160.5° = −160.5°.'
    ],
    why: 'For a sine-wave input, a linear circuit’s steady-state output is a sine of the same frequency, scaled by |H(jω)| and shifted by the angle of H(jω). That is why setting s = jω gives the frequency response. Log axes are used because each pole or zero then bends the gain curve by a fixed 20 dB per decade, which makes the plot easy to sketch and read.',
    watch: [
      'Entering coefficients for frequency in hertz. The polynomial is in s, which is in rad/s.',
      'Listing coefficients lowest power first, or leaving out a zero coefficient for a missing power.',
      'Reading −3 dB bandwidth off the DC gain when the response peaks. The tool measures down from the peak in that case.',
      'Mixing up 20·log (voltage ratios) and 10·log (power ratios).'
    ],
    vids: [['douglas', 'bode plots'], ['oct', 'bode plot'], ['matlab', 'bode plot']]
  });

  // ---- Op-amps ----

  L('op-gain', {
    what: 'With negative feedback, an op-amp’s gain is set by two resistors and almost nothing else. The inverting amplifier flips the signal and has gain −Rf/R₁. The non-inverting amplifier keeps the sign and has gain 1 + Rf/R₁. A follower has a gain of 1 and is used as a buffer.',
    how: [
      'Apply the two ideal op-amp rules: no current flows into the inputs, and feedback holds the two inputs at the same voltage.',
      'Inverting: the − input is held at 0 V, so the input current is Vin/R₁ and all of it flows through Rf. Vout = −Vin·Rf/R₁.',
      'Example (defaults): R₁ = 1 kΩ, Rf = 10 kΩ, Vin = 0.1 V. Gain = −10 and Vout = −1 V.',
      'Non-inverting: the − input follows Vin, and R₁ and Rf form a divider from the output. Vout = Vin·(1 + Rf/R₁).',
      'Check that the output stays inside the swing limit, and note the input resistance: R₁ for the inverting form, very high for the non-inverting form.'
    ],
    why: 'The op-amp’s own gain is huge, so any real difference between its inputs would drive the output to a rail. Negative feedback lets the output settle at the one value that makes the input difference almost zero. That value depends only on the feedback network, which is why resistor ratios, not the op-amp, set the gain.',
    watch: [
      'Using the inverting formula for a non-inverting circuit and losing the “1 +”.',
      'Forgetting the minus sign on the inverting amplifier.',
      'Asking for an output beyond the supply rails. It clips.',
      'Applying the rules to a circuit with positive feedback or no feedback, where the inputs are not held equal.'
    ],
    vids: [['oct', 'operational amplifiers inverting non inverting'], ['aae', 'inverting and non inverting op amp'], ['eevblog', 'opamps tutorial']]
  });

  L('op-summing', {
    what: 'A summing amplifier adds several voltages, each with its own weight, and inverts the result. Audio mixers, simple DACs, and offset-adding stages are built this way.',
    how: [
      'The − input is a virtual ground, so each input drives a current Vk/Rk into that node.',
      'The currents add and all flow through Rf, so Vout = −Rf·(V₁/R₁ + V₂/R₂ + …).',
      'Example (defaults): 1 V through 10 kΩ, 2 V through 20 kΩ, and −0.5 V through 5 kΩ, with Rf = 10 kΩ.',
      'The currents are 0.1 mA, 0.1 mA, and −0.1 mA, total 0.1 mA. Vout = −10 kΩ × 0.1 mA = −1 V.',
      'Each input’s gain is −Rf/Rk: here −1, −0.5, and −2.'
    ],
    why: 'Feedback holds the inverting input at 0 V, so no input can see what the others are doing and each current depends only on its own voltage and resistor. Kirchhoff’s current law at that node says the feedback current equals their sum. This is superposition in its plainest form.',
    watch: [
      'Dropping the overall sign. Add a second inverting stage if you need a positive sum.',
      'Forgetting each source sees its own input resistor as a load.',
      'Overlooking the noise gain, 1 + Rf/(all input resistors in parallel), which sets bandwidth and offset error. It is 4.5 in the example.'
    ],
    vids: [['aae', 'summing amplifier op amp'], ['oct', 'summing amplifier'], ['neso', 'summing amplifier']]
  });

  L('op-diff', {
    what: 'A difference amplifier amplifies the difference between two voltages and rejects whatever they have in common. It reads a sensor that does not share your ground, or a small signal riding on a large common voltage. How well it rejects the common part depends on resistor matching.',
    how: [
      'Use superposition. With V₂ grounded the circuit is an inverting amplifier: −(R₂/R₁)·V₁.',
      'With V₁ grounded, V₂ is divided by R₃ and R₄ and then amplified by 1 + R₂/R₁.',
      'With matched ratios (R₂/R₁ = R₄/R₃) the two parts combine to Vout = (R₂/R₁)·(V₂ − V₁).',
      'Example (defaults): 10 kΩ and 100 kΩ give a gain of 10. With V₁ = 1 V and V₂ = 1.05 V, Vout = 10 × 0.05 = 0.5 V.',
      'Estimate worst-case rejection from tolerance t: CMRR ≈ (1 + R₂/R₁)/(4t) = 11/0.04 = 275, or 48.8 dB for 1% resistors.'
    ],
    why: 'The circuit is linear, so the output is the sum of what each input would produce alone. When the two resistor ratios match, the gain seen by a voltage common to both inputs is exactly zero. Any mismatch leaves a small common-mode gain, and four resistors each off by their tolerance in the worst direction give the 4t in the estimate.',
    watch: [
      'Expecting high rejection from 1% resistors. You get about 49 dB at a gain of 10, worst case.',
      'Forgetting that the two inputs present different resistances, and that source resistance upsets the match.',
      'Leaving out the op-amp’s own CMRR, which this estimate does not include.',
      'Swapping which input is inverting.'
    ],
    vids: [['aae', 'differential amplifier op amp'], ['oct', 'differential amplifier op amp'], ['eevblog', 'differential amplifier CMRR']]
  });

  L('op-inamp', {
    what: 'An instrumentation amplifier is a difference amplifier with a buffer on each input and one resistor that sets the gain. It has very high input resistance and good common-mode rejection. Use it for bridges, strain gauges, thermocouples, and biomedical signals.',
    how: [
      'The two input op-amps hold the voltage across Rg equal to the input difference, so the current in Rg is (V₊ − V₋)/Rg.',
      'That current also flows through both R₁ resistors, so the first-stage gain is 1 + 2R₁/Rg.',
      'The third op-amp is a difference amplifier with gain R₃/R₂.',
      'Example (defaults): R₁ = 25 kΩ, Rg = 1 kΩ, R₂ = R₃ = 10 kΩ. Gain = (1 + 50,000/1000) × 1 = 51.',
      'With V₊ = 2.51 V and V₋ = 2.50 V, Vout = 51 × 0.01 = 0.51 V. To hit a target gain, solve Rg = 2R₁/(G/(R₃/R₂) − 1).'
    ],
    why: 'The first stage amplifies only the difference. A voltage common to both inputs puts no voltage across Rg, so no current flows and it passes through at a gain of 1. The difference stage then removes it. Because the common part is not amplified but the signal is, rejection improves as gain goes up, and a single resistor changes the gain without disturbing the match.',
    watch: [
      'Forgetting the factor of 2 in 1 + 2R₁/Rg.',
      'Letting the first-stage outputs hit the rails. They carry the common-mode voltage plus half the amplified difference each.',
      'Leaving the inputs floating with no DC path for bias current.',
      'Using an integrated part with this exact formula. Read its datasheet gain equation.'
    ],
    vids: [['aae', 'instrumentation amplifier'], ['eevblog', 'instrumentation amplifier'], ['neso', 'instrumentation amplifier']]
  });

  L('op-integrator', {
    what: 'An op-amp with a capacitor in the feedback path integrates its input: the output is the running total of the input over time. Swap the resistor and capacitor and it differentiates. Integrators appear in ramp generators, active filters, and PID controllers.',
    how: [
      'Integrator: the input current Vin/R charges the feedback capacitor, so Vout = −(1/RC)·∫Vin dt.',
      'For a DC input the output ramps at −Vin/(RC). Example (defaults): 1 V, 10 kΩ, 0.1 µF give −1/0.001 = −1000 V/s.',
      'For a sine input the gain magnitude is 1/(2πfRC). At 1 kHz it is 1/(2π × 1000 × 0.001) = 0.159, so a 1 V sine gives 0.159 V.',
      'The gain equals 1 at f = 1/(2πRC) = 159 Hz.',
      'Differentiator: Vout = −RC·dVin/dt, and the gain magnitude is 2πfRC.'
    ],
    why: 'The inverting input is a virtual ground, so the resistor turns the input voltage into a current and the capacitor turns that current into a voltage that grows with accumulated charge. A capacitor’s voltage is the integral of its current divided by C. In the frequency domain the gain is the ratio of the impedances, −(1/jωC)/R, which falls 20 dB per decade.',
    watch: [
      'Building an integrator with no DC feedback. Offset and bias current ramp the output to a rail. Add a large resistor across the capacitor or a reset switch.',
      'Forgetting the inversion, which is why the integrator phase is +90° and not −90°.',
      'Using a bare differentiator. Its gain rises with frequency, so it amplifies noise and can oscillate. Add a small resistor in series with the capacitor.'
    ],
    vids: [['aae', 'op amp integrator differentiator'], ['oct', 'op amp integrator'], ['neso', 'integrator op amp']]
  });

  L('op-schmitt', {
    what: 'A plain comparator chatters when a slow or noisy signal crosses its threshold. Positive feedback gives it two thresholds: a higher one for a rising input and a lower one for a falling input. The gap between them is the hysteresis. Use it to clean up sensor signals and switch inputs.',
    how: [
      'Identify the form. Non-inverting: the signal reaches the + input through R₁ and R₂ feeds back from the output. Inverting: the signal is on the − input.',
      'The output switches when the + and − inputs are equal. Write that condition once with the output high and once with it low.',
      'Non-inverting: VTH = Vref(1 + R₁/R₂) − VOL·R₁/R₂ and VTL = Vref(1 + R₁/R₂) − VOH·R₁/R₂.',
      'Example (defaults): Vref = 2.5 V, R₁ = 10 kΩ, R₂ = 100 kΩ, output 0 to 5 V. VTH = 2.5 × 1.1 − 0 = 2.75 V and VTL = 2.75 − 5 × 0.1 = 2.25 V.',
      'Hysteresis is (VOH − VOL)·R₁/R₂ = 0.5 V. Make it larger than the peak-to-peak noise.'
    ],
    why: 'Positive feedback moves the threshold away from the input the moment the output switches, so a small wobble cannot switch it back. The amount the threshold moves is the output swing scaled by the feedback divider. The op-amp rule that the inputs stay equal does not hold here. The output simply sits at one rail or the other.',
    watch: [
      'Using negative-feedback formulas. There is no virtual short in a comparator.',
      'Assuming the output reaches the supply rails. Use the real VOH and VOL.',
      'Forgetting source resistance, which adds to R₁ in the non-inverting form.',
      'Forgetting the pull-up resistor on an open-collector output. It adds to R₂ when the output is high.'
    ],
    vids: [['aae', 'schmitt trigger op amp'], ['w2aew', 'comparator hysteresis'], ['eevblog', 'comparator hysteresis']]
  });

  L('op-bandwidth', {
    what: 'A real op-amp has two speed limits. For small signals, bandwidth falls as you ask for more gain. For large signals, the output cannot change faster than the slew rate. This tool checks both so you know whether a part can pass your signal without losing amplitude or distorting.',
    how: [
      'Find the noise gain, 1 + Rf/R₁. Use it for inverting circuits too.',
      'Small-signal bandwidth = GBW / noise gain. Example (defaults): 1 MHz / 10 = 100 kHz.',
      'Rise time for a small step is about 0.35/BW = 3.5 µs.',
      'A sine of peak Vp at frequency f needs a slew rate of 2πf·Vp. For 10 V at 5 kHz that is 314,000 V/s = 0.314 V/µs.',
      'Full-power bandwidth = SR/(2πVp). With 0.5 V/µs and 10 V it is 7.96 kHz, so the 5 kHz signal passes.'
    ],
    why: 'Most op-amps are compensated so their open-loop gain falls 20 dB per decade, which makes gain times frequency a constant. Feedback trades that gain for bandwidth. Slew rate is a separate limit: the internal compensation capacitor is charged by a fixed current, so the output has a maximum rate of change. A sine’s steepest slope is 2πf·Vp at its zero crossing.',
    watch: [
      'Using the signal gain for an inverting amplifier. A gain of −1 has a noise gain of 2, so half the bandwidth you might expect.',
      'Thinking the signal is untouched below the −3 dB frequency. Gain error and phase shift start well before it.',
      'Checking only small-signal bandwidth for a large output swing.',
      'Entering slew rate in V/s when the datasheet gives V/µs.'
    ],
    vids: [['aae', 'op amp gain bandwidth product slew rate'], ['eevblog', 'opamp gain bandwidth'], ['w2aew', 'op amp slew rate']]
  });

  L('op-dc-error', {
    what: 'A real op-amp shows a small output voltage even with zero input. It comes from the input offset voltage and from the bias currents flowing through the circuit’s resistors. An error budget adds these up so you know if the circuit is accurate enough for DC work.',
    how: [
      'Find the noise gain, 1 + Rf/R₁. Example (defaults): 1 + 100k/10k = 11.',
      'Offset voltage error = noise gain × Vos = 11 × 1 mV = 11 mV.',
      'Bias current error with nothing at the + input = Ib·Rf = 80 nA × 100 kΩ = 8 mV.',
      'Offset current error = (Ios/2)·Rf = 10 nA × 100 kΩ = 1 mV.',
      'Add the magnitudes for the worst case: 20 mV at the output, or 1.8 mV referred to the input.',
      'To cancel the bias-current term, put R₁ ∥ Rf = 9.09 kΩ in series with the + input.'
    ],
    why: 'Offset voltage acts like a small battery in series with an input, so it is amplified by the non-inverting gain no matter how the signal is applied. Bias current into the − input can only come through Rf, which produces a voltage Ib·Rf. An equal resistance at the + input produces a matching drop that cancels it, leaving only the mismatch between the two currents.',
    watch: [
      'Using typical datasheet values. A budget needs the maximums over temperature.',
      'Adding a compensating resistor to a FET-input op-amp. Its bias currents are tiny and do not match, so the resistor only adds noise.',
      'Multiplying Vos by the signal gain of an inverting amplifier in place of the noise gain.',
      'Ignoring drift. Trimming the offset at one temperature does not hold at another.'
    ],
    vids: [['aae', 'op amp input offset voltage bias current'], ['eevblog', 'opamp input bias current'], ['w2aew', 'op amp offset voltage']]
  });

  L('op-noise', {
    what: 'Every amplifier adds random noise to the signal. The op-amp contributes voltage noise and current noise, and each resistor contributes thermal noise. This tool combines them for a non-inverting amplifier and gives the output noise and signal-to-noise ratio.',
    how: [
      'List the sources as densities at the + input, in nV/√Hz: op-amp eₙ, thermal noise √(4kTR) of Rs, iₙ·Rs, thermal noise of R₁ ∥ Rf, and iₙ·(R₁ ∥ Rf).',
      'Example (defaults): 10, 4.06, 1, 3.85, and 0.9 nV/√Hz.',
      'Add them as a root sum of squares: √(100 + 16.5 + 1 + 14.8 + 0.8) = 11.5 nV/√Hz.',
      'Multiply by the noise gain and by √bandwidth: 10 × 11.5 nV × √20,000 = 16.3 µV RMS at the output.',
      'SNR = 20·log(output signal / output noise) = 20·log(0.1 V / 16.3 µV) = 75.7 dB.'
    ],
    why: 'Independent noise sources have no fixed phase relation, so their powers add, not their voltages. That is the reason for the root sum of squares, and it means the largest source dominates. Density is per root hertz because noise power is spread evenly over frequency, so total voltage grows with the square root of bandwidth.',
    watch: [
      'Adding noise voltages directly. Square them, add, then take the root.',
      'Working on a small source when one term dominates. Here the op-amp’s 10 nV/√Hz is nearly the whole total.',
      'Using the −3 dB bandwidth as the noise bandwidth. For a single-pole roll-off multiply by 1.57.',
      'Forgetting 1/f noise at low frequencies, which this white-noise model leaves out.'
    ],
    vids: [['aae', 'noise in op amp'], ['eevblog', 'opamp noise'], ['w2aew', 'op amp noise']]
  });

  L('op-tia', {
    what: 'A transimpedance amplifier turns a small current into a voltage. It is the standard front end for a photodiode. The feedback resistor sets the gain in volts per amp, and a small feedback capacitor keeps the circuit from ringing or oscillating.',
    how: [
      'The gain is the feedback resistor: Vout magnitude = I·Rf. Example (defaults): 1 µA × 1 MΩ = 1 V.',
      'Add up the capacitance at the inverting input: diode plus op-amp input plus stray.',
      'Choose the feedback capacitor: Cf ≈ √[Cin/(2π·Rf·GBW)]. With 10 pF, 1 MΩ, and 10 MHz, Cf = √(1.59 × 10⁻²⁵) = 0.40 pF.',
      'Estimate the bandwidth: f ≈ √[GBW/(2π·Rf·(Cin + Cf))] = about 391 kHz.',
      'If you need more bandwidth, lower Rf, lower Cin, or pick a faster op-amp.'
    ],
    why: 'Feedback holds the diode at a fixed voltage, so all of its current flows through Rf. The input capacitance and Rf add a pole inside the feedback loop, which adds phase lag and causes peaking. Cf adds a zero that cancels the lag near the crossover frequency. The formula places that zero for about 45° of phase margin and is an approximation for a single-pole op-amp.',
    watch: [
      'Leaving out Cf. The circuit rings or oscillates.',
      'Forgetting that the stray capacitance across a 1 MΩ resistor can be as large as the Cf you need.',
      'Choosing an op-amp with high bias current. It flows through Rf and adds offset.',
      'Raising Rf for more gain and expecting the same bandwidth. Bandwidth falls roughly as 1/√Rf.'
    ],
    vids: [['aae', 'transimpedance amplifier'], ['w2aew', 'transimpedance amplifier photodiode'], ['philslab', 'transimpedance amplifier']]
  });

  L('op-555', {
    what: 'The 555 is a timer chip that makes a repeating square wave (astable mode) or a single timed pulse (monostable mode) from one or two resistors and a capacitor. It is used for blinkers, tone generators, simple PWM, and delays.',
    how: [
      'Astable: the capacitor charges through R₁ + R₂ and discharges through R₂.',
      'High time = 0.693·(R₁ + R₂)·C. Low time = 0.693·R₂·C.',
      'Example (defaults): 1 kΩ, 10 kΩ, 0.1 µF. High = 0.693 × 11,000 × 10⁻⁷ = 0.762 ms. Low = 0.693 ms.',
      'Frequency = 1/(high + low) = 1/1.456 ms = 687 Hz. Duty cycle = 11/21 = 52.4%.',
      'Monostable: the pulse width is 1.1·R·C.'
    ],
    why: 'Inside the chip, two comparators watch the capacitor and flip a latch at one third and two thirds of the supply. Charging from 1/3 to 2/3 of the way toward the supply takes ln 2 = 0.693 time constants, and so does discharging from 2/3 to 1/3 toward ground. In monostable mode the capacitor starts at zero and must reach 2/3, which takes ln 3 = 1.1 time constants. The supply voltage cancels out, so timing does not depend on it.',
    watch: [
      'Expecting a 50% duty cycle. The standard circuit always gives more than 50% high, because charging goes through both resistors.',
      'Making R₁ too small. The discharge transistor must sink the supply voltage across R₁.',
      'Counting on precise timing. Capacitor tolerance and leakage dominate the error.',
      'Leaving out the supply bypass capacitor. The bipolar 555 draws a current spike at each transition.'
    ],
    vids: [['beneater', '555 timer astable'], ['eevblog', '555 timer'], ['greatscott', '555 timer']]
  });

  L('op-adc', {
    what: 'An ADC turns a voltage into a whole-number code, and a DAC does the reverse. The number of bits sets the smallest step you can resolve. This tool gives the step size, the code for a voltage, the best possible signal-to-noise ratio, and the effective bits a real converter delivers.',
    how: [
      'Number of codes = 2ᴺ. Example (defaults): 12 bits gives 4096.',
      'LSB = Vref/2ᴺ = 3.3/4096 = 0.806 mV.',
      'Code = Vin/LSB, rounded down: 1.65/0.000806 = 2048, which is 0x800.',
      'Ideal SNR for a full-scale sine = 6.02N + 1.76 = 74 dB.',
      'From a measured SINAD, ENOB = (SINAD − 1.76)/6.02 = (68 − 1.76)/6.02 = 11.0 bits.'
    ],
    why: 'Each added bit doubles the number of levels and halves the step, which improves the ratio by 6.02 dB. Rounding to the nearest level leaves an error spread evenly over one LSB, with an RMS value of LSB/√12. Comparing a full-scale sine’s RMS value with that error gives the 1.76 dB constant. Real converters add noise and distortion, so the effective bits are fewer than the nominal bits.',
    watch: [
      'Dividing by 2ᴺ − 1 for the LSB. The usual definition divides by 2ᴺ, so the top code sits one LSB below Vref.',
      'Confusing resolution with accuracy. A 12-bit converter can have errors of several LSB.',
      'Expecting the ideal SNR from a signal that does not fill the full scale.',
      'Assuming every converter truncates. Some shift the transitions by half an LSB so they round.'
    ],
    vids: [['aae', 'analog to digital converter resolution'], ['neso', 'ADC resolution quantization'], ['iain', 'quantization noise']]
  });

  L('op-thermal-noise', {
    what: 'Every resistor produces a small random voltage because its electrons move with heat. It is called thermal, Johnson, or Johnson-Nyquist noise. It sets the floor under any signal, so you need it when you design low-noise amplifiers or work out a receiver’s sensitivity.',
    how: [
      'Convert temperature to kelvin: T = °C + 273.15.',
      'Noise voltage over a bandwidth B is vₙ = √(4kTRB), with k = 1.380649 × 10⁻²³ J/K.',
      'Example (defaults): 1 kΩ at 27 °C over 1 Hz gives √(4 × 1.38 × 10⁻²³ × 300 × 1000) = 4.07 nV.',
      'For a wider band multiply by √B. Over 10 kHz the same resistor gives 4.07 nV × 100 = 407 nV RMS.',
      'The power available to a matched load is kTB = 4.14 × 10⁻²¹ W per hertz here, or −173.8 dBm.'
    ],
    why: 'Thermal motion of charge carriers produces a fluctuating voltage with equal power at all frequencies of practical interest. The available power depends only on temperature and bandwidth, kTB. A matched load receives half of the open-circuit voltage, so equating vₙ²/(4R) with kTB gives the 4kTRB formula. Larger resistors give more noise voltage but less noise current.',
    watch: [
      'Using degrees Celsius in the formula.',
      'Scaling noise voltage in direct proportion to bandwidth. It goes as the square root.',
      'Treating the RMS value as a peak. Peaks of about 3 times RMS each way are routine.',
      'Thinking a higher-wattage resistor is quieter. Thermal noise depends only on R and T.'
    ],
    vids: [['w2aew', 'thermal noise resistor'], ['aae', 'thermal noise'], ['iain', 'thermal noise kTB']]
  });

  L('op-shunt', {
    what: 'To measure current you pass it through a small known resistor and measure the voltage it drops. The shunt voltage is tiny, so an amplifier scales it up for an ADC. This tool checks the power in the shunt, how much of the ADC range you use, and the current each ADC step represents.',
    how: [
      'Shunt voltage at full current: V = I·Rs. Example (defaults): 10 A × 10 mΩ = 0.1 V.',
      'Shunt power: P = I²·Rs = 100 × 0.01 = 1 W. Choose a rating with margin, here 2 W.',
      'Amplifier output: G·I·Rs = 20 × 0.1 = 2 V, which is 61% of a 3.3 V ADC range.',
      'The gain that fills the range is Vfs/(I·Rs) = 33.',
      'Current per ADC step = Vfs/(2ᴺ·G·Rs) = 3.3/(4096 × 20 × 0.01) = 4.03 mA.'
    ],
    why: 'Ohm’s law turns the current into a voltage, and the rest is scaling. Choosing the shunt is a trade: a larger value gives more signal over the amplifier’s offset and noise, but it wastes more power and takes more voltage away from the load. The amplifier gain then matches the shunt’s full-scale voltage to the ADC’s range.',
    watch: [
      'Under-rating the shunt. Power rises with the square of the current, and heating changes the resistance.',
      'Ignoring amplifier offset. Offset voltage divided by Rs is the current error near zero.',
      'Sensing through the same pads that carry the load current. Use a four-terminal (Kelvin) connection for low-value shunts.',
      'Putting a high-side shunt on an amplifier whose inputs cannot reach the supply voltage.'
    ],
    vids: [['eevblog', 'current sense shunt resistor'], ['greatscott', 'current sensor shunt'], ['philslab', 'current sensing']]
  });
})();
