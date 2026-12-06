// Lessons for the tools in tools-semi-power.js.
(function () {
  'use strict';
  const L = EE.learn;

  // ---- Diodes and transistors ----

  L('sd-shockley', {
    what: 'The Shockley equation ties the current through a diode to the voltage across it. It is the exponential curve behind every diode model you meet later. You need it when the constant 0.7 V drop is too crude, for example in log amplifiers, temperature sensors, and small-signal analysis.',
    how: [
      'Find the thermal voltage V<sub>T</sub> = kT/q with T in kelvin. At 27°C it is 25.865 mV.',
      'Form the exponent V<sub>D</sub>/(nV<sub>T</sub>). For the example, 0.65/0.025865 = 25.13.',
      'Current: I<sub>D</sub> = I<sub>S</sub>(e<sup>25.13</sup> − 1) = 10<sup>−12</sup> × 8.2 × 10<sup>10</sup> = 82 mA.',
      'Going the other way, V<sub>D</sub> = nV<sub>T</sub>·ln(I<sub>D</sub>/I<sub>S</sub> + 1).',
      'The small-signal resistance at that point is r<sub>d</sub> = nV<sub>T</sub>/I<sub>D</sub> = 25.865 mV / 82 mA = 0.315 Ω.'
    ],
    why: 'Carriers need thermal energy to cross the junction barrier. A forward voltage lowers the barrier, and the number of carriers with enough energy grows exponentially with V/V<sub>T</sub>. The −1 term is the small reverse current that flows when the barrier is raised instead. Because the curve is exponential, about 60 mV more voltage (for n = 1) gives ten times the current.',
    watch: [
      'Using °C in kT/q. Temperature must be in kelvin.',
      'Treating I<sub>S</sub> as a fixed constant. It varies widely between parts and roughly doubles every few degrees, so the result is only as good as the I<sub>S</sub> you enter.',
      'Expecting the equation to hold at high current. Series resistance adds extra voltage that the model leaves out.'
    ],
    vids: [['aae', 'diode equation'], ['edmunds', 'pn junction diode current'], ['oct', 'diodes']]
  });

  L('sd-diode-circuit', {
    what: 'A source, a resistor, and a diode in series is the basic diode circuit. The tool finds the operating point, the current and diode voltage that satisfy both the resistor and the diode curve. It also shows how close the quick 0.7 V estimate comes.',
    how: [
      'Start with the constant-drop model: I = (V<sub>s</sub> − V<sub>on</sub>)/R = (5 − 0.7)/1000 = 4.3 mA.',
      'For the exact answer write KVL: V<sub>s</sub> = I·R + nV<sub>T</sub>·ln(I/I<sub>S</sub> + 1).',
      'This has no closed form. Guess V<sub>D</sub>, compute I from the resistor, compute a new V<sub>D</sub> from the diode equation, and repeat. Two or three passes settle it.',
      'The example converges to I = 4.43 mA at V<sub>D</sub> = 0.574 V. The 0.7 V estimate is about 2.8% low.',
      'Graphically this is where the load line (from V<sub>s</sub> on the voltage axis to V<sub>s</sub>/R on the current axis) crosses the diode curve.'
    ],
    why: 'The resistor and the diode carry the same current and their voltages must add up to the source. The resistor gives a straight line and the diode gives an exponential, so there is one crossing. Because the diode curve is so steep, a large change in current moves V<sub>D</sub> only a little. That is why assuming a fixed drop works well when the source is much larger than 0.7 V.',
    watch: [
      'Trusting the 0.7 V model when the source is only a volt or two. The error grows fast as V<sub>s</sub> approaches the diode drop.',
      'Forgetting to check that the diode is forward biased. If the source is below about 0.5 V, or reversed, the current is essentially zero.',
      'Putting the diode power as V<sub>s</sub>·I. The diode only dissipates V<sub>D</sub>·I; the resistor takes the rest.'
    ],
    vids: [['aae', 'diode load line analysis'], ['oct', 'diode circuits'], ['fiore', 'diode circuit analysis']]
  });

  L('sd-zener', {
    what: 'A Zener diode in reverse breakdown holds a nearly constant voltage. With one series resistor it makes a simple regulator for small loads and voltage references. The design job is picking a resistor that keeps the Zener alive at the worst corners of input voltage and load.',
    how: [
      'The resistor carries the Zener current plus the load current: I<sub>Z</sub> = (V<sub>in</sub> − V<sub>Z</sub>)/R − I<sub>L</sub>.',
      'Worst case for too little Zener current is lowest input with heaviest load: R<sub>max</sub> = (10 − 5.1)/(0.020 + 0.005) = 196 Ω.',
      'Worst case for overheating is highest input with lightest load: R<sub>min</sub> = (14 − 5.1)/(1/5.1 + 0) = 45.4 Ω.',
      'Pick a standard value between the two. With 196 Ω the Zener peaks at (14 − 5.1)/196 = 45.4 mA, or 0.23 W.',
      'Check the resistor power at maximum input: 8.9²/196 = 0.40 W.'
    ],
    why: 'In breakdown the Zener voltage changes very little with current, so the resistor absorbs the difference between input and output. Whatever current the load does not take must flow through the Zener. If that current falls below the knee, regulation is lost; if it is too high, the diode overheats. The two resistor limits come from those two failures.',
    watch: [
      'Sizing the resistor at nominal input only. The limits come from the corners, not the middle.',
      'Forgetting the no-load case. With the load removed, the Zener takes all the current.',
      'If R<sub>min</sub> comes out larger than R<sub>max</sub>, no resistor works. You need a higher power Zener, a narrower input range, or a different regulator.'
    ],
    vids: [['aae', 'zener diode voltage regulator'], ['oct', 'zener diode voltage regulator'], ['fiore', 'zener regulator']]
  });

  L('sd-rectifier', {
    what: 'A rectifier turns AC into pulsating DC, and a filter capacitor smooths the pulses. This is the front end of every linear power supply. The tool gives the peak and average output, the ripple, and the reverse voltage the diodes must stand.',
    how: [
      'Peak input: V<sub>m</sub> = √2·V<sub>rms</sub> = 1.414 × 12 = 16.97 V.',
      'Subtract the diode drops in the path. A bridge has two: 16.97 − 1.4 = 15.57 V peak output.',
      'Ripple frequency is twice the line frequency for full-wave: 120 Hz.',
      'Load current is about V<sub>peak</sub>/R<sub>L</sub> = 0.156 A. Ripple ≈ I<sub>L</sub>/(f·C) = 0.156/(120 × 0.0022) = 0.59 V peak to peak.',
      'DC output ≈ peak minus half the ripple = 15.28 V. To hit a 0.5 V ripple target you need C = I<sub>L</sub>/(f·ΔV) = 2600 µF.'
    ],
    why: 'The capacitor charges to the peak through the diodes, then the diodes turn off and the capacitor alone feeds the load until the next peak. During that time it loses charge I·T, and ΔV = ΔQ/C gives the ripple. Full-wave rectifiers refill the capacitor twice per cycle, so they need half the capacitance for the same ripple. The formula assumes the capacitor discharges for the whole period, which slightly overstates the ripple.',
    watch: [
      'Using the RMS voltage as the DC output. The capacitor charges to the peak, √2 times higher.',
      'Using the line frequency for a full-wave ripple calculation. It is double.',
      'Forgetting the second diode drop in a bridge, or the 2V<sub>m</sub> peak inverse voltage in half-wave and center-tapped circuits.'
    ],
    vids: [['aae', 'full wave rectifier with capacitor filter'], ['oct', 'full wave bridge rectifier'], ['fiore', 'rectifier filter capacitor ripple']]
  });

  L('sd-bjt-divider', {
    what: 'Voltage-divider bias is the standard way to set the DC operating point of a BJT amplifier. Two resistors set the base voltage and an emitter resistor turns it into a stable current. You use this analysis to find I<sub>C</sub> and V<sub>CE</sub> before any small-signal work.',
    how: [
      'Replace the divider with its Thevenin equivalent: V<sub>TH</sub> = 12 × 10k/(47k + 10k) = 2.105 V, R<sub>TH</sub> = 47k ∥ 10k = 8.25 kΩ.',
      'Write KVL around the base-emitter loop: I<sub>B</sub> = (V<sub>TH</sub> − V<sub>BE</sub>)/[R<sub>TH</sub> + (β + 1)R<sub>E</sub>] = (2.105 − 0.7)/(8246 + 101 000) = 12.9 µA.',
      'I<sub>C</sub> = βI<sub>B</sub> = 1.29 mA and I<sub>E</sub> = 1.30 mA.',
      'Collector loop: V<sub>CE</sub> = 12 − 1.286 mA × 2.2k − 1.299 mA × 1k = 7.87 V.',
      'Check the region. V<sub>CE</sub> is well above V<sub>CE(sat)</sub>, so the transistor is in the forward active region and the answer stands.'
    ],
    why: 'The emitter resistor gives negative feedback. If I<sub>C</sub> tries to rise, the emitter voltage rises, V<sub>BE</sub> shrinks, and the current is pulled back. When (β + 1)R<sub>E</sub> is much larger than R<sub>TH</sub>, the current is close to (V<sub>TH</sub> − V<sub>BE</sub>)/R<sub>E</sub> and hardly depends on β. That is the point of the circuit, since β varies widely between parts.',
    watch: [
      'Ignoring the base current loading the divider. Using V<sub>B</sub> = V<sub>TH</sub> is only good when R<sub>TH</sub> is small next to (β + 1)R<sub>E</sub>.',
      'Not checking for saturation. If V<sub>CE</sub> comes out below about 0.2 V, I<sub>C</sub> = βI<sub>B</sub> no longer holds.',
      'Using R<sub>E</sub> instead of (β + 1)R<sub>E</sub> in the base loop.'
    ],
    vids: [['aae', 'voltage divider bias BJT'], ['neso', 'voltage divider bias'], ['fiore', 'BJT voltage divider bias']]
  });

  L('sd-bjt-base', {
    what: 'These are the two simplest BJT bias circuits. Fixed bias feeds the base from the supply through one resistor. Collector feedback connects that resistor to the collector instead, which stabilizes the operating point. You meet both early in an electronics course to see why bias stability matters.',
    how: [
      'Fixed bias: KVL from the supply through R<sub>B</sub> and the base-emitter junction gives I<sub>B</sub> = (V<sub>CC</sub> − V<sub>BE</sub>)/[R<sub>B</sub> + (β + 1)R<sub>E</sub>].',
      'Example with R<sub>E</sub> = 0: I<sub>B</sub> = (12 − 0.7)/470k = 24.0 µA, so I<sub>C</sub> = 100 × 24.0 µA = 2.40 mA.',
      'V<sub>CE</sub> = 12 − 2.40 mA × 2.2k = 6.71 V.',
      'Collector feedback: R<sub>C</sub> carries I<sub>C</sub> + I<sub>B</sub>, so the loop becomes I<sub>B</sub> = (V<sub>CC</sub> − V<sub>BE</sub>)/[R<sub>B</sub> + (β + 1)(R<sub>C</sub> + R<sub>E</sub>)].',
      'Compare I<sub>C</sub> with the saturation current, about (V<sub>CC</sub> − V<sub>CE(sat)</sub>)/(R<sub>C</sub> + R<sub>E</sub>) = 5.36 mA, to confirm the transistor is active.'
    ],
    why: 'In fixed bias the base current is set by the supply and R<sub>B</sub> alone, so I<sub>C</sub> = βI<sub>B</sub> scales directly with β. Double β and the collector current doubles. In the feedback circuit, a rising collector current lowers the collector voltage, which lowers the base drive and pushes the current back down. The same feedback keeps the transistor out of hard saturation.',
    watch: [
      'Designing with fixed bias for a single β value. A real part may have twice that gain and sit in saturation.',
      'Forgetting that R<sub>C</sub> carries I<sub>B</sub> as well as I<sub>C</sub> in the feedback circuit.',
      'Accepting a negative V<sub>CE</sub>. That means the transistor is saturated and the active-region equations do not apply.'
    ],
    vids: [['aae', 'fixed bias BJT'], ['aae', 'collector feedback bias'], ['neso', 'collector to base bias']]
  });

  L('sd-bjt-switch', {
    what: 'A BJT used as a switch is driven hard on (saturated) or fully off. This is how a logic pin turns on a relay, LED string, or motor that needs more current than the pin can supply. The design task is choosing a base resistor that guarantees saturation.',
    how: [
      'Decide the load current. Example: 100 mA.',
      'Choose a forced β well below the datasheet minimum. With β<sub>forced</sub> = 10, I<sub>B</sub> = I<sub>C</sub>/10 = 10 mA.',
      'Base resistor: R<sub>B</sub> = (V<sub>in</sub> − V<sub>BE(sat)</sub>)/I<sub>B</sub> = (3.3 − 0.8)/0.010 = 250 Ω. Pick the next lower standard value.',
      'Check that the driving pin can supply 10 mA.',
      'On-state dissipation ≈ V<sub>CE(sat)</sub>·I<sub>C</sub> + V<sub>BE(sat)</sub>·I<sub>B</sub> = 0.2 × 0.1 + 0.8 × 0.01 = 28 mW.'
    ],
    why: 'In saturation the collector current is set by the load, not by β. To be sure the transistor gets there with any part at any temperature, you give it several times the base current that the minimum β would require. Datasheets specify V<sub>CE(sat)</sub> at I<sub>C</sub>/I<sub>B</sub> of 10 or 20, so designing to that ratio means the datasheet figure applies to your circuit.',
    watch: [
      'Sizing the base resistor with the typical β. The transistor then sits partly on and runs hot.',
      'Leaving out a flyback diode across a relay coil or motor. The inductive kick will destroy the transistor.',
      'Drawing more base current than the microcontroller pin is rated for.'
    ],
    vids: [['aae', 'transistor as a switch'], ['greatscott', 'transistor as a switch'], ['oct', 'transistor as a switch']]
  });

  L('sd-bjt-amp', {
    what: 'Small-signal analysis finds the gain, input resistance, and output resistance of a single-transistor amplifier once the bias point is known. The three configurations trade these off: common emitter for voltage gain, emitter follower for buffering, common base for low input resistance. This is the core of a first analog electronics course.',
    how: [
      'From the bias current find the small-signal parameters: g<sub>m</sub> = I<sub>C</sub>/V<sub>T</sub> = 1 mA/25.865 mV = 38.7 mS and r<sub>π</sub> = β/g<sub>m</sub> = 2.59 kΩ.',
      'Draw the mid-band AC circuit: capacitors become shorts, DC supplies become ground, the transistor becomes r<sub>π</sub> and a g<sub>m</sub>v<sub>π</sub> source.',
      'Common emitter with bypassed emitter: A<sub>v</sub> = −g<sub>m</sub>(R<sub>C</sub> ∥ R<sub>L</sub>) = −38.7 mS × (4.7k ∥ 10k = 3.20 kΩ) = −123.6.',
      'Input resistance: R<sub>in</sub> = R<sub>B</sub> ∥ r<sub>π</sub> = 8.2k ∥ 2.59k = 1.97 kΩ.',
      'Include the source divider: −123.6 × 1966/(1966 + 50) = −120.5 overall.'
    ],
    why: 'For small swings around the bias point the exponential transistor curve looks like a straight line, so the device can be replaced by linear elements. The slope of I<sub>C</sub> against V<sub>BE</sub> is g<sub>m</sub> = I<sub>C</sub>/V<sub>T</sub>, which is why gain depends on bias current. An unbypassed emitter resistor appears multiplied by (β + 1) from the base, which lowers gain but raises input resistance and makes the gain less dependent on the transistor.',
    watch: [
      'Using DC values in the AC circuit. R<sub>E</sub> counts only if it is not bypassed.',
      'Forgetting the load. Gain uses R<sub>C</sub> ∥ R<sub>L</sub>, not R<sub>C</sub> alone.',
      'Dropping the minus sign on a common emitter stage. The output is inverted.',
      'Reusing g<sub>m</sub> after changing the bias current. It moves with I<sub>C</sub>.'
    ],
    vids: [['aae', 'common emitter amplifier small signal analysis'], ['hajimiri', 'common emitter amplifier'], ['fiore', 'BJT small signal amplifier']]
  });

  L('sd-mosfet-id', {
    what: 'The square-law model gives the drain current of a MOSFET from its gate and drain voltages. The first step in any MOSFET problem is deciding which region the device is in: cutoff, triode, or saturation. Each region has its own equation.',
    how: [
      'Compute the overdrive V<sub>OV</sub> = V<sub>GS</sub> − V<sub>t</sub> = 3 − 1 = 2 V. If it is zero or negative, the device is off.',
      'Compare V<sub>DS</sub> with V<sub>OV</sub>. Here 5 V ≥ 2 V, so the device is in saturation.',
      'Saturation: I<sub>D</sub> = ½k<sub>n</sub>V<sub>OV</sub>² = ½ × 2 mA/V² × 4 = 4 mA.',
      'If V<sub>DS</sub> were below V<sub>OV</sub>, use the triode equation I<sub>D</sub> = k<sub>n</sub>[V<sub>OV</sub>V<sub>DS</sub> − V<sub>DS</sub>²/2].',
      'Transconductance in saturation: g<sub>m</sub> = 2I<sub>D</sub>/V<sub>OV</sub> = 4 mS.'
    ],
    why: 'The gate voltage above threshold attracts a sheet of charge that forms the channel, and the charge is proportional to V<sub>OV</sub>. At low V<sub>DS</sub> the channel acts like a resistor. As V<sub>DS</sub> rises, the channel thins at the drain end and pinches off when V<sub>DS</sub> = V<sub>OV</sub>. Beyond that the current stops growing, apart from a small slope modeled by λ. This is the long-channel model, an approximation for modern short devices.',
    watch: [
      'Mixing up the two forms of the constant. Here k<sub>n</sub> includes W/L and the equation has ½ in front; some books fold the ½ into K.',
      'Skipping the region check and applying the saturation equation everywhere.',
      'MOSFET “saturation” is the flat, amplifier region. It is the opposite of BJT saturation.'
    ],
    vids: [['aae', 'MOSFET drain current equation regions of operation'], ['hajimiri', 'MOSFET IV characteristics'], ['edmunds', 'MOSFET current derivation']]
  });

  L('sd-mosfet-bias', {
    what: 'This is the DC operating point of a MOSFET amplifier biased with a gate divider and a source resistor. It is the MOSFET version of BJT voltage-divider bias. You need I<sub>D</sub> and V<sub>DS</sub> before you can find the gain.',
    how: [
      'The gate draws no current, so V<sub>G</sub> is a plain divider: 12 × 470k/(1M + 470k) = 3.84 V.',
      'Write V<sub>GS</sub> = V<sub>G</sub> − I<sub>D</sub>R<sub>S</sub> and substitute into I<sub>D</sub> = ½k<sub>n</sub>(V<sub>GS</sub> − V<sub>t</sub>)².',
      'Solve the quadratic in I<sub>D</sub> and keep the smaller root. Example: I<sub>D</sub> = 1.58 mA, V<sub>GS</sub> = 2.26 V.',
      'V<sub>D</sub> = 12 − 1.58 mA × 2.2k = 8.52 V and V<sub>S</sub> = 1.58 V, so V<sub>DS</sub> = 6.94 V.',
      'Confirm saturation: V<sub>DS</sub> = 6.94 V is larger than V<sub>OV</sub> = 1.26 V.'
    ],
    why: 'The source resistor does the same job as the emitter resistor in a BJT stage. More current raises the source voltage, which cuts V<sub>GS</sub> and pulls the current back. Because the device law is a square, the loop equation is a quadratic with two roots. The larger root would put V<sub>GS</sub> below threshold, which contradicts the assumption that the device is on, so it is discarded.',
    watch: [
      'Keeping the wrong root of the quadratic. Check that V<sub>GS</sub> &gt; V<sub>t</sub> for the one you keep.',
      'Forgetting to verify saturation after solving.',
      'Unit slips with k<sub>n</sub> in mA/V². Work in mA and kΩ, or convert everything to A and Ω.'
    ],
    vids: [['aae', 'MOSFET voltage divider bias'], ['neso', 'MOSFET biasing'], ['fiore', 'MOSFET biasing']]
  });

  L('sd-mosfet-amp', {
    what: 'Small-signal analysis of a single MOSFET stage gives its gain and its input and output resistance. Common source gives voltage gain, the source follower buffers, and common gate offers low input resistance. The method matches the BJT case, except the gate draws no current.',
    how: [
      'Get g<sub>m</sub> from the bias point: g<sub>m</sub> = 2I<sub>D</sub>/V<sub>OV</sub> = 2 × 1 mA/0.5 V = 4 mS.',
      'Draw the mid-band AC circuit: capacitors shorted, supplies grounded, the transistor replaced by a g<sub>m</sub>v<sub>gs</sub> current source.',
      'Common source with R<sub>S</sub> bypassed: A<sub>v</sub> = −g<sub>m</sub>(R<sub>D</sub> ∥ R<sub>L</sub>) = −4 mS × 3.20 kΩ = −12.8.',
      'R<sub>in</sub> is just the gate bias resistance, 1 MΩ. R<sub>out</sub> ≈ R<sub>D</sub> = 4.7 kΩ.',
      'With a 1 kΩ source the input divider is 1M/(1M + 1k), so the overall gain is −12.78.'
    ],
    why: 'Linearizing the square law around the bias point gives a slope dI<sub>D</sub>/dV<sub>GS</sub> = k<sub>n</sub>V<sub>OV</sub> = 2I<sub>D</sub>/V<sub>OV</sub>. That slope is g<sub>m</sub>. A MOSFET has lower g<sub>m</sub> than a BJT at the same current, so its voltage gain is lower, but its nearly infinite input resistance means it does not load the source. An unbypassed R<sub>S</sub> divides the gain by 1 + g<sub>m</sub>R<sub>S</sub>.',
    watch: [
      'Using the BJT formula g<sub>m</sub> = I/V<sub>T</sub> for a MOSFET.',
      'Leaving out R<sub>L</sub> in parallel with R<sub>D</sub>.',
      'Expecting a follower gain above 1. It is always slightly less.'
    ],
    vids: [['aae', 'common source amplifier small signal analysis'], ['hajimiri', 'common source amplifier'], ['neso', 'common source amplifier']]
  });

  L('sd-mosfet-switch', {
    what: 'A power MOSFET used as a switch loses power in two ways: resistive loss while it is on, and switching loss during each transition. This estimate tells you how hot the device will run and whether you need a heat sink. It also sizes the gate driver.',
    how: [
      'Conduction loss: I²·R<sub>DS(on)</sub>·D = 5² × 0.05 × 0.5 = 0.625 W.',
      'Switching loss: ½·V·I·(t<sub>r</sub> + t<sub>f</sub>)·f = ½ × 24 × 5 × 40 ns × 100 kHz = 0.24 W.',
      'Add them: 0.865 W in the MOSFET.',
      'Gate drive power: Q<sub>g</sub>·V<sub>g</sub>·f = 30 nC × 10 V × 100 kHz = 30 mW. This heats the driver and gate resistor, not the MOSFET channel.',
      'Feed the total into a junction temperature calculation.'
    ],
    why: 'While on, the channel is a resistor, so loss is I²R for the fraction of time it conducts. During a transition the device briefly has both high voltage across it and high current through it. With linear edges the energy per transition is the area of a triangle, ½·V·I·t, and it happens twice per cycle, so the loss rises in proportion to frequency. This formula is a first estimate; it leaves out output capacitance and diode recovery.',
    watch: [
      'Using the 25°C R<sub>DS(on)</sub>. It is much higher when hot.',
      'Ignoring switching loss at high frequency, where it can exceed conduction loss.',
      'Using datasheet rise and fall times as if they applied to your gate drive. They depend on your driver and gate resistor.'
    ],
    vids: [['benyaakov', 'MOSFET switching losses'], ['profkim', 'MOSFET switching loss conduction loss'], ['eevblog', 'MOSFET gate drive']]
  });

  L('sd-mirror', {
    what: 'A current mirror copies a reference current into another branch. It is the standard way to bias stages and build active loads inside integrated circuits. The tool shows the copy and the two main errors: base current and Early effect.',
    how: [
      'The reference transistor is diode-connected, so I<sub>REF</sub> = (V<sub>CC</sub> − V<sub>BE</sub>)/R = (5 − 0.7)/4300 = 1 mA.',
      'Both base currents come out of I<sub>REF</sub>: I<sub>O</sub> = I<sub>REF</sub>/(1 + 2/β) = 1 mA/1.02 = 0.980 mA.',
      'Correct for the output voltage: multiply by 1 + (V<sub>O</sub> − V<sub>BE</sub>)/V<sub>A</sub> = 1 + 1.3/50 = 1.026, giving 1.006 mA.',
      'Output resistance: r<sub>o</sub> = V<sub>A</sub>/I<sub>O</sub> ≈ 49.7 kΩ.'
    ],
    why: 'Two matched transistors with the same V<sub>BE</sub> at the same temperature carry the same collector current, because current depends exponentially on V<sub>BE</sub> alone. Tying collector to base on the reference side forces its V<sub>BE</sub> to whatever value carries I<sub>REF</sub>. The second transistor shares that V<sub>BE</sub> and so copies the current. The copy is not perfect because the bases steal a little current and because collector current rises slightly with V<sub>CE</sub>.',
    watch: [
      'Building this with unmatched discrete transistors and expecting accuracy. Mismatch and temperature differences dominate.',
      'Letting the output voltage fall below about V<sub>CE(sat)</sub>. The output transistor saturates and the mirror stops working.',
      'Forgetting that the 2/β error grows with each extra output added.'
    ],
    vids: [['aae', 'current mirror BJT'], ['hajimiri', 'current mirror'], ['neso', 'current mirror']]
  });

  L('sd-diffpair', {
    what: 'A differential pair amplifies the difference between two inputs and rejects what they have in common. It is the input stage of nearly every op-amp. The key numbers are differential gain, common-mode gain, and their ratio, CMRR.',
    how: [
      'The tail current splits evenly, so each transistor carries I<sub>EE</sub>/2 = 0.5 mA and g<sub>m</sub> = 0.5 mA/25.865 mV = 19.3 mS.',
      'Differential gain taken between the collectors: A<sub>d</sub> = g<sub>m</sub>R<sub>C</sub> = 19.3 mS × 10 kΩ = 193. From one collector it is half, 96.7.',
      'Common-mode gain, single-ended: A<sub>cm</sub> ≈ −R<sub>C</sub>/(2R<sub>EE</sub>) = −10k/200k = −0.05.',
      'CMRR = 96.7/0.05 = 1933, or 65.7 dB.',
      'Differential input resistance is 2r<sub>π</sub> = 10.3 kΩ.'
    ],
    why: 'For a differential input, one transistor’s current rises as the other’s falls by the same amount, so the common emitter node does not move and acts as an AC ground. Each half is then a plain common emitter stage. For a common-mode input both currents try to rise together, and the tail resistance resists that like a large emitter resistor shared by both, so the gain is tiny. A better current source (larger R<sub>EE</sub>) gives a higher CMRR.',
    watch: [
      'Confusing single-ended and differential output gain. They differ by a factor of two.',
      'Driving the inputs with more than a few tens of millivolts of difference. The pair is only linear over about ±V<sub>T</sub>.',
      'Using the full tail current to find g<sub>m</sub>. Each side carries half.'
    ],
    vids: [['aae', 'differential amplifier BJT'], ['hajimiri', 'differential pair'], ['neso', 'differential amplifier']]
  });

  L('sd-darlington', {
    what: 'A Darlington pair is two transistors connected so the first one’s emitter current drives the second one’s base. The result behaves like one transistor with very high current gain. Use it when a small control current must switch a large load.',
    how: [
      'Overall gain: β = β₁β₂ + β₁ + β₂ = 100 × 100 + 100 + 100 = 10 200.',
      'Base current needed for a 1 A load: 1/10 200 = 98 µA.',
      'The input must overcome two junctions: 2V<sub>BE</sub> = 1.4 V.',
      'On-state voltage is V<sub>BE</sub> + V<sub>CE(sat)</sub> of the first transistor = 0.7 + 0.2 = 0.9 V.',
      'Dissipation at 1 A is therefore 0.9 W.'
    ],
    why: 'The first transistor multiplies the input current by about β₁ and hands it to the second, which multiplies again by β₂. The cost comes from the wiring. The second transistor’s collector-base junction is held by the first transistor’s V<sub>CE</sub>, so it can never saturate, and the pair always drops close to a volt when on.',
    watch: [
      'Expecting a 0.2 V saturation voltage. Plan for roughly 1 V and the heat that goes with it.',
      'Driving it from a low logic voltage without allowing for the 1.4 V input drop.',
      'Using the small-current β. Gain falls at high collector current, so read h<sub>FE</sub> at your load current.'
    ],
    vids: [['aae', 'darlington pair'], ['greatscott', 'darlington transistor'], ['oct', 'darlington transistor']]
  });

  L('sd-thermal', {
    what: 'Every watt dissipated in a semiconductor raises its junction temperature above the surroundings. This tool finds the junction temperature from the power and the thermal resistances in the heat path. It tells you whether a part survives without a heat sink.',
    how: [
      'Add the thermal resistances from junction to ambient. Without a heat sink that is the single figure θ<sub>JA</sub>.',
      'Temperature rise = P × θ. Example: 1 W × 62 °C/W = 62 °C.',
      'Junction temperature = ambient + rise = 25 + 62 = 87 °C.',
      'Compare with the maximum: 150 − 87 = 63 °C of margin.',
      'Largest allowed power at this ambient: (150 − 25)/62 = 2.02 W.'
    ],
    why: 'Heat flow behaves like current in a resistor chain. Power is the current, temperature difference is the voltage, and thermal resistance in °C/W is the resistance. Resistances in the path from junction to case to sink to air add in series, so you can analyze the heat path with Ohm’s law.',
    watch: [
      'Using a 25°C ambient for equipment that sits in a warm enclosure.',
      'Running right at the maximum junction temperature. Life shortens quickly when hot, so leave margin.',
      'Using θ<sub>JA</sub> and adding a heat sink figure on top. With a sink, use θ<sub>JC</sub> + θ<sub>CS</sub> + θ<sub>SA</sub> instead.'
    ],
    vids: [['eevblog', 'thermal design heatsink junction temperature'], ['benyaakov', 'thermal resistance junction temperature'], ['greatscott', 'heatsink']]
  });

  L('sd-pn', {
    what: 'When p-type and n-type silicon meet, carriers diffuse across and leave a depleted region with a built-in voltage. This tool computes that voltage, the width of the depletion region, and the junction capacitance. These are the starting quantities of a semiconductor devices course.',
    how: [
      'Built-in potential: V<sub>bi</sub> = V<sub>T</sub>·ln(N<sub>A</sub>N<sub>D</sub>/n<sub>i</sub>²) = 25.865 mV × ln(10<sup>33</sup>/2.25 × 10<sup>20</sup>) = 0.753 V.',
      'Depletion width: W = √[(2ε<sub>s</sub>/q)(V<sub>bi</sub> + V<sub>R</sub>)(1/N<sub>A</sub> + 1/N<sub>D</sub>)]. For the example W = 0.327 µm at zero bias.',
      'Split it by doping: x<sub>n</sub> = W·N<sub>A</sub>/(N<sub>A</sub> + N<sub>D</sub>) = 0.298 µm on the n side and 0.030 µm on the p side.',
      'Capacitance per unit area is ε<sub>s</sub>/W, the parallel-plate formula with W as the gap.',
      'Peak field at the junction: E<sub>max</sub> = 2(V<sub>bi</sub> + V<sub>R</sub>)/W.'
    ],
    why: 'Diffusion moves electrons and holes across the junction until the field from the exposed dopant ions balances it. Setting drift equal to diffusion gives the built-in potential. Charge neutrality requires equal charge on each side, N<sub>A</sub>x<sub>p</sub> = N<sub>D</sub>x<sub>n</sub>, so the depletion region reaches further into the lightly doped side. Solving Poisson’s equation with fully depleted, abrupt edges gives the width formula.',
    watch: [
      'Mixing cm and m. Doping is in cm⁻³ while ε₀ is usually in F/m.',
      'Putting the wide part of the depletion region on the heavily doped side. It is the other way round.',
      'Using a different n<sub>i</sub> from your textbook. It changes V<sub>bi</sub> noticeably.'
    ],
    vids: [['edmunds', 'pn junction depletion width built-in potential'], ['danner', 'pn junction'], ['aae', 'pn junction depletion region']]
  });

  L('sd-conductivity', {
    what: 'Conductivity tells you how easily a doped semiconductor carries current. It depends on how many electrons and holes there are and how freely each moves. You use it to find the resistance of a doped layer or an integrated resistor.',
    how: [
      'Find the carrier concentrations. For n-type with N<sub>D</sub> = 10<sup>16</sup> cm⁻³, n ≈ N<sub>D</sub> and p = n<sub>i</sub>²/n = 2.25 × 10<sup>4</sup> cm⁻³.',
      'σ = q(nµ<sub>n</sub> + pµ<sub>p</sub>). The hole term is negligible: σ = 1.6 × 10<sup>−19</sup> × 10<sup>16</sup> × 1350 = 2.16 S/cm.',
      'Resistivity: ρ = 1/σ = 0.462 Ω·cm.',
      'Sheet resistance for a layer of thickness t: ρ/t = 0.462 Ω·cm / 10<sup>−4</sup> cm = 4623 Ω per square.',
      'Resistance of a strip = sheet resistance × (length/width).'
    ],
    why: 'Current density is charge times carrier density times drift velocity, and drift velocity is mobility times field. Adding the electron and hole contributions gives σ = q(nµ<sub>n</sub> + pµ<sub>p</sub>). Doping raises one carrier type by many orders of magnitude and suppresses the other through n·p = n<sub>i</sub>², so the majority carrier sets the conductivity.',
    watch: [
      'Forgetting to convert thickness to cm before dividing into a resistivity in Ω·cm.',
      'Using the lightly doped mobility values for heavy doping. Mobility falls as doping rises.',
      'Treating “ohms per square” as ohms per unit area. It is the resistance of any square, whatever its size.'
    ],
    vids: [['edmunds', 'semiconductor conductivity mobility'], ['danner', 'conductivity mobility semiconductor'], ['aae', 'drift current conductivity semiconductor']]
  });

  // ---- Power electronics ----

  L('pe-buck', {
    what: 'A buck converter steps a DC voltage down efficiently by switching the input on and off and averaging the result with an inductor and capacitor. It is the most common switching regulator. The tool sizes the inductor and output capacitor for a chosen ripple.',
    how: [
      'Duty cycle: D = V<sub>out</sub>/V<sub>in</sub> = 5/12 = 41.7%.',
      'Choose the inductor ripple, here 30% of the 2 A load: ΔI<sub>L</sub> = 0.6 A.',
      'Inductance: L = V<sub>out</sub>(1 − D)/(f·ΔI<sub>L</sub>) = 5 × 0.583/(500 kHz × 0.6) = 9.7 µH.',
      'Peak inductor current = I<sub>out</sub> + ΔI<sub>L</sub>/2 = 2.3 A. The inductor must not saturate below this.',
      'Output capacitor: C = ΔI<sub>L</sub>/(8·f·ΔV) = 0.6/(8 × 500 kHz × 0.05) = 3 µF. Then check ESR ripple: 0.6 A × 20 mΩ = 12 mV.'
    ],
    why: 'In steady state the average voltage across an inductor must be zero, or its current would grow without limit. Setting volt-seconds during the on time, (V<sub>in</sub> − V<sub>out</sub>)·D, equal to those during the off time, V<sub>out</sub>(1 − D), gives V<sub>out</sub> = D·V<sub>in</sub>. The ripple comes from v = L·di/dt applied over the off time. The capacitor formula comes from the charge in the triangular ripple current.',
    watch: [
      'Rating the inductor for the load current instead of the peak current.',
      'Sizing the capacitor from capacitance alone. ESR often sets the ripple, especially with electrolytics.',
      'Applying D = V<sub>out</sub>/V<sub>in</sub> at light load. Below the CCM boundary (0.3 A here) the relation changes.'
    ],
    vids: [['profkim', 'buck converter'], ['ubcpe', 'buck converter analysis'], ['greatscott', 'buck converter']]
  });

  L('pe-boost', {
    what: 'A boost converter steps a DC voltage up. An inductor stores energy while a switch shorts it to ground, then releases that energy through a diode to an output above the input. It runs LED drivers, battery-powered rails, and power factor correction stages.',
    how: [
      'Duty cycle: D = 1 − V<sub>in</sub>/V<sub>out</sub> = 1 − 5/12 = 58.3%.',
      'Average inductor current equals the input current: I<sub>L</sub> = I<sub>out</sub>/(1 − D) = 0.5/0.417 = 1.2 A.',
      'Ripple at 30%: ΔI<sub>L</sub> = 0.36 A. Inductance: L = V<sub>in</sub>·D/(f·ΔI<sub>L</sub>) = 5 × 0.583/(500 kHz × 0.36) = 16.2 µH.',
      'Peak current in the inductor and switch: 1.2 + 0.18 = 1.38 A.',
      'Output capacitor: C = I<sub>out</sub>·D/(f·ΔV) = 0.5 × 0.583/(500 kHz × 0.05) = 11.7 µF.'
    ],
    why: 'Volt-second balance on the inductor gives V<sub>in</sub>·D = (V<sub>out</sub> − V<sub>in</sub>)(1 − D), so V<sub>out</sub> = V<sub>in</sub>/(1 − D). Power in equals power out in the ideal case, so stepping the voltage up means the input current is higher than the output current by the same ratio. The output capacitor must supply the whole load during the on time, because the diode is off then.',
    watch: [
      'Sizing the inductor and switch for the output current. They carry the larger input current.',
      'Expecting very high step-up ratios. Losses limit the practical gain well below what 1/(1 − D) suggests.',
      'Forgetting that the output cannot go below the input. With the switch off, the input still reaches the output through the diode.'
    ],
    vids: [['profkim', 'boost converter'], ['ubcpe', 'boost converter analysis'], ['greatscott', 'boost converter']]
  });

  L('pe-buckboost', {
    what: 'The inverting buck-boost converter produces an output that can be larger or smaller in magnitude than the input, with opposite polarity. It is the simplest way to make a negative rail from a positive supply. All the energy passes through the inductor.',
    how: [
      'Duty cycle: D = |V<sub>out</sub>|/(V<sub>in</sub> + |V<sub>out</sub>|) = 5/17 = 29.4%.',
      'Average inductor current: I<sub>L</sub> = I<sub>out</sub>/(1 − D) = 1/0.706 = 1.42 A.',
      'Ripple at 30%: 0.425 A. L = V<sub>in</sub>·D/(f·ΔI<sub>L</sub>) = 12 × 0.294/(500 kHz × 0.425) = 16.6 µH.',
      'Peak current: 1.42 + 0.21 = 1.63 A.',
      'Switch and diode must block V<sub>in</sub> + |V<sub>out</sub>| = 17 V.'
    ],
    why: 'During the on time the inductor sees V<sub>in</sub>; during the off time it discharges into the output, which sits at −V<sub>out</sub>. Volt-second balance, V<sub>in</sub>·D = |V<sub>out</sub>|(1 − D), gives the D/(1 − D) ratio. The input never connects directly to the output, so the inductor carries the sum of the average input and output currents.',
    watch: [
      'Forgetting the output is negative with respect to the input ground.',
      'Rating the switch for V<sub>in</sub> only. It sees the input plus the output.',
      'Using the buck inductor current. Here I<sub>L</sub> is larger than I<sub>out</sub>.'
    ],
    vids: [['profkim', 'buck-boost converter'], ['ubcpe', 'buck boost converter'], ['benyaakov', 'buck boost converter']]
  });

  L('pe-flyback', {
    what: 'A flyback converter is an isolated buck-boost. A coupled inductor (called the transformer) stores energy from the input during the on time and delivers it to the output during the off time. It is the usual choice for isolated supplies up to roughly 100 W, such as phone chargers.',
    how: [
      'Design at minimum input, where duty cycle and current are highest. Turns ratio: n = V<sub>in,min</sub>·D/[(V<sub>out</sub> + V<sub>D</sub>)(1 − D)] = 24 × 0.45/(5.5 × 0.55) = 3.57.',
      'Input power: P<sub>out</sub>/η = 10/0.85 = 11.8 W.',
      'Primary current averaged over the on time: P<sub>in</sub>/(V<sub>in,min</sub>·D) = 11.76/(24 × 0.45) = 1.09 A.',
      'Ripple at 60%: 0.654 A. Primary inductance: L<sub>p</sub> = V<sub>in,min</sub>·D/(f·ΔI) = 10.8/(100 kHz × 0.654) = 165 µH. Peak current 1.42 A.',
      'Switch stress at maximum input: 36 + n(V<sub>out</sub> + V<sub>D</sub>) = 36 + 19.6 = 55.6 V, before the leakage spike.'
    ],
    why: 'While the switch is on, the secondary diode is reverse biased and the core simply stores energy as an inductor. When the switch opens, the stored energy can only leave through the secondary. Volt-second balance on the magnetizing inductance, with the output reflected through the turns ratio, gives the buck-boost relation scaled by n. The reflected output voltage adds to the input across the open switch.',
    watch: [
      'Treating the flyback transformer as an ordinary transformer. It stores energy and needs an air gap.',
      'Leaving no margin for the leakage inductance spike on the switch. A clamp or snubber is needed.',
      'Designing at nominal input. Peak current is worst at minimum input and voltage stress is worst at maximum input.'
    ],
    vids: [['profkim', 'flyback converter'], ['benyaakov', 'flyback converter'], ['ubcpe', 'flyback converter']]
  });

  L('pe-forward', {
    what: 'A forward converter is an isolated buck. A true transformer passes energy to the output while the switch is on, and an output inductor smooths it. It suits higher power than a flyback because the transformer does not store the energy.',
    how: [
      'From V<sub>out</sub> + V<sub>D</sub> = D·V<sub>in</sub>·N<sub>s</sub>/N<sub>p</sub> at minimum input: N<sub>s</sub>/N<sub>p</sub> = 5.5/(0.45 × 36) = 0.340.',
      'Duty cycle at maximum input: D = 5.5/(72 × 0.340) = 22.5%.',
      'Size the inductor at maximum input, where ripple is largest: L = (V<sub>out</sub> + V<sub>D</sub>)(1 − D<sub>min</sub>)/(f·ΔI<sub>L</sub>) = 5.5 × 0.775/(100 kHz × 3 A) = 14.2 µH.',
      'Inductor peak current: 10 + 1.5 = 11.5 A.',
      'Switch stress with an equal-turns reset winding: 2·V<sub>in,max</sub> = 144 V.'
    ],
    why: 'The secondary delivers a scaled copy of the input voltage during the on time, and the output filter averages it exactly as a buck converter does. The transformer core must be reset every cycle or its flux would climb to saturation. A reset winding with the same turns as the primary applies −V<sub>in</sub> during the off time, which takes as long as the on time. That is why the duty cycle is limited to 50% and the switch sees twice the input.',
    watch: [
      'Letting the duty cycle exceed 50% with a 1:1 reset winding. The core will saturate.',
      'Sizing the output inductor at minimum input. Ripple is largest at maximum input.',
      'Forgetting the magnetizing current. The primary peak shown is the reflected load only.'
    ],
    vids: [['profkim', 'forward converter'], ['benyaakov', 'forward converter'], ['kanumuri', 'forward converter']]
  });

  L('pe-linear', {
    what: 'A linear regulator drops the excess voltage across a pass transistor and turns it into heat. It is quiet and simple but wasteful when the input is much higher than the output. This check tells you the dissipation, efficiency, and whether the part overheats.',
    how: [
      'Dissipation: P = (V<sub>in</sub> − V<sub>out</sub>)·I<sub>out</sub> + V<sub>in</sub>·I<sub>Q</sub> = 7 × 0.5 + 12 × 0.005 = 3.56 W.',
      'Efficiency: V<sub>out</sub>·I<sub>out</sub>/[V<sub>in</sub>(I<sub>out</sub> + I<sub>Q</sub>)] = 2.5/6.06 = 41%.',
      'Check headroom: minimum input is V<sub>out</sub> + V<sub>dropout</sub> = 7 V, so 12 V leaves 5 V to spare.',
      'Junction temperature: 25 + 3.56 × 50 = 203 °C. That is far too hot, so this example needs a heat sink, a lower input voltage, or a switching regulator.'
    ],
    why: 'The load current flows straight through the pass element from input to output, so input current equals output current plus a small ground current. The regulator must absorb the whole voltage difference at that current. Efficiency is therefore close to V<sub>out</sub>/V<sub>in</sub>, whatever the part.',
    watch: [
      'Checking only the current rating. Most linear regulator failures are thermal.',
      'Feeding it too little input. Below V<sub>out</sub> + dropout the output falls out of regulation.',
      'Using the best-case input voltage. Dissipation is worst at maximum input and maximum load.'
    ],
    vids: [['eevblog', 'linear regulator'], ['greatscott', 'linear voltage regulator'], ['aae', 'linear voltage regulator']]
  });

  L('pe-lm317', {
    what: 'An adjustable three-terminal regulator such as the LM317 holds a fixed reference voltage between its output and adjust pins. Two resistors scale that up to the output you want. The tool finds the output for given resistors, or R₂ for a target voltage.',
    how: [
      'The regulator keeps V<sub>ref</sub> = 1.25 V across R₁, so the current in R₁ is 1.25/240 = 5.2 mA.',
      'That current, plus the small adjust pin current, flows through R₂.',
      'V<sub>out</sub> = V<sub>ref</sub>(1 + R₂/R₁) + I<sub>adj</sub>·R₂ = 1.25 × (1 + 720/240) + 50 µA × 720 = 5.00 + 0.036 = 5.036 V.',
      'To design for a target: R₂ = (V<sub>out</sub> − V<sub>ref</sub>)/(V<sub>ref</sub>/R₁ + I<sub>adj</sub>).'
    ],
    why: 'The regulator adjusts its output until the voltage from output to adjust equals the internal reference. That fixes the current in R₁. The same current has nowhere to go but through R₂, so the voltage across R₂ is set too, and the output is the sum of the two drops. The adjust pin current adds a small error that grows with R₂.',
    watch: [
      'Swapping R₁ and R₂. R₁ goes from output to adjust.',
      'Making R₁ too large. The programming current then falls below the regulator’s minimum load and the output drifts up at light load.',
      'Forgetting resistor tolerance. Two 5% resistors can move the output by several percent.'
    ],
    vids: [['eevblog', 'LM317'], ['greatscott', 'LM317 adjustable regulator'], ['w2aew', 'LM317']]
  });

  L('pe-heatsink', {
    what: 'This sizes a heat sink for a device with known power dissipation. You get the largest sink-to-ambient thermal resistance that keeps the junction under your limit. Any heat sink with a lower °C/W figure will do.',
    how: [
      'Total allowed thermal resistance: (T<sub>J,max</sub> − T<sub>A</sub>)/P = (125 − 40)/10 = 8.5 °C/W.',
      'Subtract the parts you cannot change: θ<sub>SA</sub> ≤ 8.5 − θ<sub>JC</sub> − θ<sub>CS</sub> = 8.5 − 1.5 − 0.5 = 6.5 °C/W.',
      'Pick a heat sink rated at or below 6.5 °C/W under your airflow.',
      'At that limit the case sits at 125 − 10 × 1.5 = 110 °C and the sink at 105 °C.'
    ],
    why: 'Heat flows through junction, case, interface, and sink in series, so the thermal resistances add like series resistors. The temperature budget divided by the power gives the total resistance you can afford. What is left after the fixed parts is the heat sink’s share.',
    watch: [
      'Getting a negative answer and ignoring it. It means no heat sink is good enough; reduce the power or use a part with lower θ<sub>JC</sub>.',
      'Leaving out the interface resistance of the pad or grease.',
      'Using a natural-convection rating for a sink mounted in the wrong orientation or inside a closed box.'
    ],
    vids: [['eevblog', 'heatsink thermal design'], ['greatscott', 'heatsink'], ['benyaakov', 'heatsink thermal resistance']]
  });

  L('pe-snubber', {
    what: 'An RC snubber is a resistor and capacitor in series across a switch or diode. It damps the ringing that parasitic inductance and capacitance cause at each switching edge. These are rule-of-thumb starting values that you then tune on the bench.',
    how: [
      'Measure the ringing frequency without the snubber, here 50 MHz, and estimate the node capacitance, 100 pF.',
      'Find the parasitic inductance: L = 1/[(2πf)²·C<sub>p</sub>] = 101 nH.',
      'Set the resistor to the characteristic impedance: R = √(L/C<sub>p</sub>) = 31.8 Ω.',
      'Make the snubber capacitor a few times C<sub>p</sub>: 3 × 100 pF = 300 pF.',
      'Check the resistor power: C<sub>s</sub>·V²·f = 300 pF × 24² × 200 kHz = 35 mW.'
    ],
    why: 'The stray inductance and capacitance form a resonant circuit with almost no damping, so each edge sets it ringing. A resistor equal to √(L/C) gives roughly critical damping. The series capacitor blocks DC so the resistor only conducts during the edges, and it must be large next to C<sub>p</sub> to let the resistor do its work. Each cycle the capacitor charges and discharges through the resistor, which costs C·V²·f.',
    watch: [
      'Making the capacitor much bigger than needed. Loss rises in direct proportion.',
      'Measuring the ringing with a long probe ground lead, which adds its own ringing.',
      'Using a wirewound resistor. Its inductance defeats the snubber.'
    ],
    vids: [['benyaakov', 'RC snubber design'], ['w2aew', 'snubber'], ['eevblog', 'snubber']]
  });

  L('pe-pwm', {
    what: 'A PWM signal switches between two levels with a set duty cycle. Its average and RMS values are different, and which one matters depends on the load. You need this for motor drives, LED dimming, heaters, and filtered PWM used as a DAC.',
    how: [
      'Average: V<sub>L</sub> + D(V<sub>H</sub> − V<sub>L</sub>) = 0 + 0.25 × 5 = 1.25 V.',
      'RMS: √[D·V<sub>H</sub>² + (1 − D)·V<sub>L</sub>²] = √(0.25 × 25) = 2.5 V.',
      'Ripple (AC part) RMS: √(V<sub>rms</sub>² − V<sub>avg</sub>²) = √(6.25 − 1.5625) = 2.17 V.',
      'Timing: period = 1/f = 1 ms, on time = D × period = 0.25 ms.',
      'Duty for a target average: (V<sub>target</sub> − V<sub>L</sub>)/(V<sub>H</sub> − V<sub>L</sub>) = 3.3/5 = 66%.'
    ],
    why: 'The average is the area under the waveform divided by the period, so it scales with D. RMS is the square root of the average of the square, so it scales with √D. A resistor’s heating follows the RMS value, while a low-pass filter or a motor’s inertia responds to the average. That is why a 25% duty heater gets 25% of full power but sees 50% of the RMS voltage.',
    watch: [
      'Using the average voltage to compute power in a resistor. Use RMS.',
      'Assuming an LED’s brightness or a motor’s speed is exactly proportional to duty cycle.',
      'Forgetting a nonzero low level when the signal does not swing to ground.'
    ],
    vids: [['greatscott', 'PWM'], ['oct', 'pulse width modulation'], ['aae', 'pulse width modulation']]
  });

  L('pe-inductor', {
    what: 'This is the first pass at winding a power inductor on a chosen core. You find the turns for the inductance you need and check that the core does not saturate at peak current. Saturation is the usual way a home-wound inductor fails.',
    how: [
      'Turns from the core’s A<sub>L</sub>: N = √(L/A<sub>L</sub>) = √(100 µH/100 nH) = 31.6, so wind 32.',
      'Inductance with 32 turns: 32² × 100 nH = 102.4 µH.',
      'Peak flux density: B = L·I<sub>peak</sub>/(N·A<sub>e</sub>) = 100 µH × 2 A/(32 × 50 mm²) = 0.125 T.',
      'Compare with the limit, 0.3 T. The core is fine up to 4.8 A.',
      'Stored energy: ½LI² = ½ × 100 µH × 4 = 0.2 mJ.'
    ],
    why: 'Inductance grows with the square of the turns because each turn both creates flux and links it, which is what A<sub>L</sub> in nH per turn squared expresses. Flux linkage is L·I = N·B·A<sub>e</sub>, and rearranging gives the flux density. Above the saturation flux density the core stops adding inductance, the current rises sharply, and the converter fails.',
    watch: [
      'Checking saturation at the average current. Use the peak.',
      'Using the ungapped A<sub>L</sub> for a gapped core, or the other way round.',
      'Stopping here. Wire resistance, window fill, and core loss still need checking.'
    ],
    vids: [['benyaakov', 'inductor design'], ['profkim', 'inductor design'], ['greatscott', 'inductor']]
  });

  L('pe-cap', {
    what: 'Hold-up time is how long a bulk capacitor can keep a load running after the input disappears. Power supplies need it to ride through brief dropouts. The tool also gives the heat that ripple current produces in the capacitor’s ESR.',
    how: [
      'Usable energy is the difference between the starting and ending stored energy: ½C(V₁² − V₂²) = ½ × 0.01 × (576 − 324) = 1.26 J.',
      'Hold-up time at constant power: t = energy/P = 1.26/50 = 25.2 ms.',
      'To design for a time: C = 2P·t/(V₁² − V₂²) = 2 × 50 × 0.02/252 = 7940 µF.',
      'ESR heating: I<sub>ripple</sub>²·ESR = 2² × 0.05 = 0.2 W.'
    ],
    why: 'A capacitor stores ½CV². A switching converter downstream draws constant power, so as the capacitor voltage falls the current rises, and an energy balance is the correct way to find the time. Only the energy between the starting voltage and the lowest voltage the load accepts is usable. Ripple current flowing through the capacitor’s internal resistance heats it like any resistor.',
    watch: [
      'Using ΔV = I·t/C for a constant-power load. That is the constant-current formula.',
      'Forgetting converter efficiency. The capacitor supplies load power divided by efficiency.',
      'Ignoring tolerance and ageing of electrolytics. Add margin.'
    ],
    vids: [['benyaakov', 'hold up time capacitor'], ['eevblog', 'capacitor ripple current ESR'], ['oct', 'energy stored in a capacitor']]
  });

  L('pe-transformer', {
    what: 'The transformer EMF equation links voltage, frequency, turns, flux density, and core area. It tells you how many turns a winding needs so the core does not saturate. The tool also gives the turns ratio and winding currents from the VA rating.',
    how: [
      'Volts per turn: 4.44·f·B·A = 4.44 × 60 × 1.2 × 0.001 = 0.320 V per turn.',
      'Primary turns: 120/0.320 = 375.',
      'Secondary turns: 12/0.320 = 37.5. The ratio N<sub>p</sub>/N<sub>s</sub> is 10.',
      'Currents at rated VA: I<sub>p</sub> = 100/120 = 0.83 A, I<sub>s</sub> = 100/12 = 8.3 A.',
      'For a square wave use 4.0 in place of 4.44.'
    ],
    why: 'Faraday’s law says the voltage on a winding is N times the rate of change of flux. For a sine wave of flux with peak B·A, the RMS voltage works out to 4.44·f·N·B·A, where 4.44 is √2·π. Too few turns for the voltage and frequency force the flux past saturation. Both windings share the same flux, so volts per turn is the same for each and voltages scale with turns.',
    watch: [
      'Running a 60 Hz transformer at 50 Hz with the same voltage. Flux rises 20% and the core may saturate.',
      'Using the gross core area. Use the net iron area.',
      'Winding exactly the ideal secondary turns. Real transformers need a few percent extra to make up for winding drops.'
    ],
    vids: [['mindset', 'how transformers work'], ['kanumuri', 'transformer EMF equation'], ['oct', 'transformers turns ratio']]
  });

  L('pe-rect3', {
    what: 'Three-phase rectifiers turn a three-phase supply into DC with much less ripple than single-phase. The six-pulse bridge feeds most motor drives and industrial DC supplies. With thyristors in place of diodes the firing angle controls the output.',
    how: [
      'Six-pulse average: V<sub>d</sub> = 1.35·V<sub>LL</sub>·cos α = 1.35 × 480 × 1 = 648 V.',
      'Ripple frequency is six times the line frequency: 360 Hz.',
      'Each device must block the peak line voltage: √2 × 480 = 679 V.',
      'Each device conducts for a third of the cycle: average I<sub>d</sub>/3 = 3.33 A, RMS I<sub>d</sub>/√3 = 5.77 A.',
      'RMS line current: I<sub>d</sub>·√(2/3) = 8.16 A.'
    ],
    why: 'At any instant the bridge connects the load to whichever pair of lines has the largest voltage between them. The output therefore rides along the tops of the six line-to-line waveforms. Averaging one 60° segment of a line-to-line sine wave gives 3√2/π = 1.35 times the RMS line voltage. Delaying the firing by α shifts the segment and multiplies the average by cos α.',
    watch: [
      'Using the phase voltage where the formula wants line-to-line.',
      'Applying cos α with a resistive load at large firing angles. The current becomes discontinuous and the formula fails.',
      'Rating devices for I<sub>d</sub>. Each one carries the load current only a third of the time.'
    ],
    vids: [['kanumuri', 'three phase full wave rectifier'], ['profkim', 'three phase rectifier'], ['mindset', 'three phase rectifier']]
  });

  L('pe-efficiency', {
    what: 'Efficiency is output power divided by input power. A loss budget lists where the missing power goes so you know what to fix first. Every watt of loss is heat you have to remove.',
    how: [
      'Add the individual losses: 1.2 + 0.8 + 0.5 = 2.5 W.',
      'Input power = output + losses = 50 + 2.5 = 52.5 W.',
      'Efficiency = 50/52.5 = 95.2%.',
      'To turn an efficiency into a loss: P<sub>loss</sub> = P<sub>out</sub>(1/η − 1) = 50 × (1/0.9 − 1) = 5.56 W.',
      'Rank the losses by share. Here the first is 48% of the total, so it is the one to attack.'
    ],
    why: 'Energy is conserved, so whatever enters and does not leave as output must be dissipated inside. Writing loss in terms of output power gives P<sub>out</sub>(1/η − 1). The loss is not simply (1 − η) times the output, because efficiency is defined against the input.',
    watch: [
      'Computing loss as P<sub>out</sub> × (1 − η). That is P<sub>in</sub> × (1 − η).',
      'Adding efficiencies of cascaded stages. They multiply.',
      'Comparing efficiencies when losses are the real concern. Going from 90% to 95% halves the heat.'
    ],
    vids: [['profkim', 'converter efficiency power loss'], ['benyaakov', 'power converter losses efficiency'], ['oct', 'efficiency power']]
  });

  L('pe-thyristor', {
    what: 'Phase control delays the turn-on of an SCR or triac within each half cycle to vary the power delivered to a load. Light dimmers and heater controllers work this way. The tool gives the average and RMS load voltage for a resistive load.',
    how: [
      'Peak supply: V<sub>m</sub> = √2 × 120 = 169.7 V.',
      'Full-wave average: V<sub>m</sub>(1 + cos α)/π = 169.7 × (1 + 0)/π = 54.0 V at α = 90°.',
      'RMS: V<sub>supply</sub>·√[1 − α/π + sin 2α/(2π)] = 120 × √(1 − 0.5 + 0) = 84.9 V. Put α in radians.',
      'Power: V<sub>rms</sub>²/R = 84.9²/10 = 720 W, half of the full-on power.',
      'Power factor = V<sub>rms,load</sub>/V<sub>supply</sub> = 0.707.'
    ],
    why: 'The device blocks until it is triggered at angle α, then conducts until the current falls to zero at the end of the half cycle. Integrating the sine wave from α to π gives the average, and integrating its square gives the RMS. Power in a resistor follows the RMS value, which is why the average is not used for heating.',
    watch: [
      'Leaving α in degrees inside the α/π and sin 2α terms.',
      'Using the average voltage to find heater power.',
      'Applying these formulas to a motor or other inductive load. Conduction continues past the zero crossing.'
    ],
    vids: [['kanumuri', 'single phase controlled rectifier R load'], ['profkim', 'thyristor phase control'], ['aae', 'SCR phase control']]
  });

  // ---- Batteries and energy ----

  L('be-life', {
    what: 'Battery life is capacity divided by the average current drawn. For a device that sleeps most of the time, the average current is far below the active current. This estimate is the first step in choosing a battery for a portable or sensor design.',
    how: [
      'Derate the capacity to what is usable: 2000 mAh × 80% = 1600 mAh.',
      'Constant load: life = usable capacity/current = 1600 mAh/100 mA = 16 h.',
      'Duty-cycled load: I<sub>avg</sub> = (I<sub>active</sub>·t<sub>active</sub> + I<sub>sleep</sub>·t<sub>sleep</sub>)/(t<sub>active</sub> + t<sub>sleep</sub>), then divide as before.',
      'For lead-acid at high current, apply Peukert: t = H·[C/(I·H)]<sup>k</sup>.'
    ],
    why: 'Capacity in amp-hours is charge, and current is charge per unit time, so dividing gives time. Averaging the current over a cycle works because the battery only cares about the total charge removed. Real batteries deliver less than their rating at high current, which the Peukert exponent models, and never reach their full rating before the cutoff voltage, which the usable share covers.',
    watch: [
      'Using the full rated capacity. Cutoff voltage, cold, and ageing all take a share.',
      'Ignoring sleep current. In a sensor that wakes rarely, it can dominate.',
      'Forgetting regulator quiescent current and battery self-discharge on long-life designs.'
    ],
    vids: [['greatscott', 'battery life low power'], ['eevblog', 'battery capacity'], ['oct', 'battery capacity amp hours']]
  });

  L('be-convert', {
    what: 'Battery capacity is quoted in mAh, Ah, Wh, or as a C-rate, and you often need to move between them. Wh is the one that measures energy, so it is the fair way to compare batteries of different voltage.',
    how: [
      'mAh to Ah: divide by 1000. 2500 mAh = 2.5 Ah.',
      'Ah to Wh: multiply by nominal voltage. 2.5 Ah × 3.7 V = 9.25 Wh.',
      'Wh to joules: multiply by 3600. 9.25 Wh = 33 300 J.',
      'C-rate = current/capacity in Ah. 1 A from 2.5 Ah is 0.4C, and it empties the battery in 2.5 h.',
      'Current at a C-rate: 0.5C × 2.5 Ah = 1.25 A.'
    ],
    why: 'An amp-hour is a quantity of charge: one amp flowing for an hour, or 3600 coulombs. Energy is charge times voltage, so the same amp-hours at a higher voltage holds more energy. The C-rate scales current to battery size, which lets datasheets give charge and discharge limits that apply across a family of cells.',
    watch: [
      'Comparing mAh between batteries of different voltage. Compare Wh.',
      'Reading 2C as two hours. It is twice the one-hour current, so about half an hour.',
      'Using the full-charge voltage for Wh. Use the nominal voltage.'
    ],
    vids: [['greatscott', 'battery capacity mAh Wh'], ['oct', 'amp hours watt hours'], ['mindset', 'battery capacity']]
  });

  L('be-pack', {
    what: 'Cells are wired in series to raise voltage and in parallel to raise capacity. A pack described as 4S2P has four cells in series, each position two cells wide. The tool gives the pack voltage range, capacity, energy, and internal resistance.',
    how: [
      'Voltage: series count × cell voltage. 4 × 3.7 = 14.8 V nominal, 16.8 V full, 12.0 V empty.',
      'Capacity: parallel count × cell capacity. 2 × 3 Ah = 6 Ah.',
      'Energy: 14.8 V × 6 Ah = 88.8 Wh, the same as 8 cells × 11.1 Wh.',
      'Resistance: R<sub>cell</sub> × S/P = 0.03 × 4/2 = 0.06 Ω.',
      'At a 5 A load each cell carries 2.5 A, the pack sags 5 × 0.06 = 0.3 V, and it dissipates 5² × 0.06 = 1.5 W.'
    ],
    why: 'Series cells carry the same current and their voltages add. Parallel cells share the same voltage and their currents add. The pack follows the same rules as series and parallel sources and resistors. Total energy is just the number of cells times the energy of one, however they are arranged.',
    watch: [
      'Expecting series cells to add capacity. Series adds voltage only.',
      'Designing the load for the nominal voltage only. It must work from full down to empty.',
      'Building lithium packs without balancing and protection. Mismatched cells get overcharged or over-discharged.'
    ],
    vids: [['greatscott', 'battery pack series parallel'], ['oct', 'batteries in series and parallel'], ['mindset', 'batteries series parallel']]
  });

  L('be-charge', {
    what: 'Charge time is roughly the charge to be replaced divided by the charge current, with an allowance for losses. It is an estimate for planning. Real chargers taper the current near the end.',
    how: [
      'Charge to replace: capacity × (1 − starting state of charge) = 2000 mAh × 1 = 2000 mAh.',
      'Ideal time: 2 Ah/0.5 A = 4 h.',
      'Divide by charge efficiency: 4/0.85 = 4.7 h.',
      'Check the charge rate: 0.5 A/2 Ah = 0.25C. Compare with the cell maker’s limit.'
    ],
    why: 'Charging puts back the charge that was removed, so time is charge over current. Some of the charge goes into side reactions and heat instead of being stored, so you must supply more than you get back. The efficiency figure covers that. Lithium chargers also switch to constant voltage near full, where the current falls, so the last part takes longer than this simple figure.',
    watch: [
      'Charging faster than the cell’s rated C-rate to save time.',
      'Expecting the estimate to be exact for lithium cells. The constant-voltage phase stretches the end.',
      'Using lead-acid efficiency for lithium or the reverse.'
    ],
    vids: [['greatscott', 'lithium battery charging'], ['eevblog', 'lithium ion battery charging'], ['oct', 'battery charging time']]
  });

  L('be-supercap', {
    what: 'A supercapacitor can keep a small load running for seconds to minutes when power fails. Unlike a battery, its voltage falls steadily as it discharges, so only part of its energy is usable. The tool gives the backup time for constant-current and constant-power loads.',
    how: [
      'Stored energy: ½CV₁² = ½ × 10 × 25 = 125 J.',
      'Usable energy down to the minimum voltage: ½C(V₁² − V₂²) = ½ × 10 × (25 − 9) = 80 J, which is 64% of the total.',
      'Constant current: t = C(V₁ − V₂ − I·ESR)/I = 10 × (2 − 0.005)/0.1 = 199.5 s.',
      'Constant power: t = usable energy/P = 80/0.5 = 160 s.'
    ],
    why: 'For a capacitor i = C·dv/dt, so a constant current drops the voltage in a straight line and time is C·ΔV/I. A constant-power load draws more current as the voltage falls, so you use the energy balance instead. The ESR causes an immediate step down in voltage when the load connects, which eats into the usable range.',
    watch: [
      'Counting all of ½CV² as usable. The load stops working before the capacitor is empty.',
      'Ignoring leakage for long backup times.',
      'Exceeding the rated voltage. Series cells need balancing.'
    ],
    vids: [['greatscott', 'supercapacitor'], ['eevblog', 'supercapacitor'], ['oct', 'energy stored in a capacitor']]
  });

  L('be-cost', {
    what: 'Electricity is billed by energy, in kilowatt-hours. Energy is power multiplied by the time it is used. This lets you work out what an appliance costs to run.',
    how: [
      'Convert power to kW: 1500 W = 1.5 kW.',
      'Energy per day: 1.5 kW × 3 h = 4.5 kWh.',
      'Energy in the period: 4.5 × 30 days = 135 kWh.',
      'Cost: 135 kWh × 0.13 per kWh = 17.55.',
      'Per year: 4.5 × 365 = 1642.5 kWh, costing 213.53.'
    ],
    why: 'Power is the rate of using energy, so energy is power times time. A kilowatt-hour is 1000 W for one hour, or 3.6 MJ. The utility meter adds this up continuously, and the bill is the total multiplied by the rate.',
    watch: [
      'Mixing up kW and kWh. One is a rate, the other a quantity.',
      'Using nameplate power for appliances that cycle, such as refrigerators. Use the average.',
      'Forgetting to convert watts to kilowatts before multiplying by the rate.'
    ],
    vids: [['oct', 'cost of electricity kWh'], ['mindset', 'kWh explained'], ['khan', 'electric power and energy']]
  });

  L('be-solar', {
    what: 'This is a rule-of-thumb sizing for an off-grid solar system: how much panel and how much battery a daily load needs. It gives planning numbers, not a finished design.',
    how: [
      'Array power: daily load/(peak sun hours × efficiency) = 1200/(5 × 0.75) = 320 W.',
      'Panels: 320/300 = 1.07, so round up to 2 panels, 600 W installed.',
      'Battery energy: daily load × days of autonomy/depth of discharge = 1200 × 2/0.5 = 4800 Wh.',
      'Battery capacity: 4800 Wh/12 V = 400 Ah.',
      'Charge controller current: array power/battery voltage × 1.25 = 600/12 × 1.25 = 62.5 A.'
    ],
    why: 'The array must put back each day what the load takes out, plus losses. Peak sun hours express a day’s sunshine as the equivalent number of hours at full 1000 W/m² intensity, so panel rating times peak sun hours gives daily energy. The battery must carry the load through sunless days without going below the depth of discharge that protects its life.',
    watch: [
      'Using annual-average sun hours for a system that must work in winter. Use the worst month.',
      'Forgetting depth of discharge, which doubles a lead-acid bank.',
      'Leaving out system losses. Panels rarely deliver nameplate power.'
    ],
    vids: [['mindset', 'solar panel system sizing'], ['greatscott', 'off grid solar system'], ['profkim', 'photovoltaic system sizing']]
  });

  L('be-runtime', {
    what: 'A battery’s mAh rating is at the cell voltage, but the load often runs at a different voltage through a converter. To find run time you must work in energy. This explains why a power bank delivers fewer mAh than its label.',
    how: [
      'Stored energy: 10 Ah × 3.7 V = 37 Wh.',
      'Energy after the converter: 37 × 0.85 = 31.45 Wh.',
      'Capacity at the output voltage: 31.45 Wh/5 V = 6.29 Ah, or 6290 mAh.',
      'Run time: 31.45 Wh/(5 V × 1 A) = 6.29 h.',
      'Current drawn from the cells: 5 W/(0.85 × 3.7 V) = 1.59 A.'
    ],
    why: 'A converter trades voltage for current while conserving power, less its losses. Stepping 3.7 V up to 5 V means the cells supply more current than the load receives. Amp-hours are therefore not conserved across the converter, but watt-hours (times efficiency) are.',
    watch: [
      'Dividing the labeled mAh by the load current. That ignores the voltage change and the losses.',
      'Assuming 100% converter efficiency.',
      'Forgetting that efficiency drops at very light and very heavy loads.'
    ],
    vids: [['greatscott', 'power bank capacity'], ['eevblog', 'power bank capacity'], ['oct', 'watt hours amp hours']]
  });

  L('be-rint', {
    what: 'A real battery behaves like an ideal source in series with a small internal resistance. That resistance makes the terminal voltage sag under load and wastes power as heat. You can measure it with two voltage readings and one current reading.',
    how: [
      'Measure the open-circuit voltage: 12.6 V.',
      'Apply a known load and measure terminal voltage and current: 12.1 V at 5 A.',
      'r = (V<sub>oc</sub> − V<sub>load</sub>)/I = 0.5/5 = 0.1 Ω.',
      'Power lost inside the battery: I²r = 25 × 0.1 = 2.5 W.',
      'The model predicts a short-circuit current of V<sub>oc</sub>/r = 126 A and a maximum load power of V<sub>oc</sub>²/(4r) = 397 W. These are extrapolations. Do not test them.'
    ],
    why: 'This is the Thevenin equivalent of the battery. The load current flows through the internal resistance, and the drop I·r is subtracted from the open-circuit voltage before it reaches the terminals. Maximum power transfer happens when the load equals the internal resistance, but half the power is then burned inside the battery, so nobody runs a battery there.',
    watch: [
      'Measuring the loaded voltage at the far end of long leads. Lead resistance gets counted as battery resistance.',
      'Waiting too long under load. The voltage keeps drifting as the battery discharges.',
      'Treating r as a constant. It rises as the battery empties, cools, or ages.'
    ],
    vids: [['oct', 'internal resistance of a battery'], ['vanbiezen', 'internal resistance emf battery'], ['greatscott', 'battery internal resistance']]
  });
})();
