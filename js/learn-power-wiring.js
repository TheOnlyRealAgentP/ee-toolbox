// Lessons for the tools in tools-power-wiring.js.
(function () {
  'use strict';
  const L = EE.learn;

  // ---- Power systems ----

  L('ps-3ph', {
    what: 'A balanced three-phase load has the same impedance in each phase, so you solve one phase and multiply by three. This tool gives the phase and line quantities and the real, reactive, and apparent power for a wye or delta load. You need it for motors, heaters, and any load fed from a three-phase panel.',
    how: [
      'Find the voltage across one impedance. Wye: V<sub>ph</sub> = V<sub>L</sub>/√3. Delta: V<sub>ph</sub> = V<sub>L</sub>.',
      'Find the impedance magnitude and angle: |Z| = √(R² + X²), θ = tan⁻¹(X/R).',
      'Phase current is V<sub>ph</sub>/|Z|. In wye the line current equals it. In delta the line current is √3 times larger.',
      'Example (defaults): 480 V wye, Z = 8 + j6 Ω. V<sub>ph</sub> = 480/√3 = 277.1 V, |Z| = 10 Ω, I = 27.71 A, power factor = 8/10 = 0.8 lagging.',
      'Power: P = 3·I<sub>ph</sub>²·R = 3(27.71)²(8) = 18.43 kW, Q = 3·I<sub>ph</sub>²·X = 13.82 kvar, S = √3·V<sub>L</sub>·I<sub>L</sub> = 23.04 kVA.'
    ],
    why: 'The three source voltages are equal and 120° apart, so with equal impedances the three currents are also equal and 120° apart. They sum to zero, which is why a balanced wye needs no neutral current and one phase tells you everything. The √3 comes from subtracting two phasors 120° apart: a line-to-line voltage is the difference of two phase voltages.',
    watch: [
      'Using the line voltage across a wye impedance. Divide by √3 first.',
      'Putting √3 in both the voltage and the current. Only one of them changes between phase and line, depending on the connection.',
      'Using the angle between line voltage and line current for the power factor. The power factor angle is the impedance angle.',
      'Forgetting that the same three impedances draw three times the power in delta as in wye.'
    ],
    vids: [['pytel', 'three phase wye delta load'], ['oct', 'three phase power'], ['studyforfe', 'balanced three phase circuit']]
  });

  L('ps-unbal', {
    what: 'When the three phase impedances differ, the currents no longer cancel. This tool finds each line current, the neutral current in a four-wire system, or the neutral shift when there is no neutral wire. It shows why panels with uneven single-phase loads carry neutral current.',
    how: [
      'Write the three source phase voltages: V<sub>an</sub> at 0°, V<sub>bn</sub> at −120°, V<sub>cn</sub> at +120°, each V<sub>L</sub>/√3 in magnitude.',
      'Four-wire: each phase is independent, so I<sub>k</sub> = V<sub>kn</sub>/Z<sub>k</sub>. Add the three current phasors to get the neutral current.',
      'Example (defaults): 208 V gives 120.1 V per phase. With 10, 10, and 20 Ω the currents are 12.01 A, 12.01 A, and 6.00 A. Their phasor sum is 6.00 A at −60°.',
      'Three-wire: first find the load neutral voltage with Millman, V<sub>nN</sub> = Σ(V<sub>k</sub>/Z<sub>k</sub>) / Σ(1/Z<sub>k</sub>), then I<sub>k</sub> = (V<sub>k</sub> − V<sub>nN</sub>)/Z<sub>k</sub>.',
      'Total power is the sum of the three phase powers, I<sub>k</sub>²·R<sub>k</sub>. Here it is 3605 W.'
    ],
    why: 'With a neutral wire, the load neutral is held at the source neutral, so each impedance sees its own phase voltage. Without it, Kirchhoff’s current law forces the three currents to sum to zero, and the load neutral point moves until they do. Millman’s theorem is that current law written as one node equation.',
    watch: [
      'Adding current magnitudes for the neutral. They are phasors 120° apart, so add them as complex numbers.',
      'Assuming each load still sees 120 V when the neutral is open. The lightly loaded phase can see a much higher voltage.',
      'Mixing up the b and c angles. This tool uses abc sequence with b at −120°.'
    ],
    vids: [['pytel', 'unbalanced wye load neutral current'], ['studyforfe', 'unbalanced three phase load'], ['davegordon', 'neutral current three phase']]
  });

  L('ps-convert', {
    what: 'This converts between volts, amps, kW, kVA, kvar, and horsepower for DC, single-phase, and three-phase circuits. You use it to size a feeder from a nameplate or to check a load against a transformer or generator rating.',
    how: [
      'Find apparent power. Three-phase: S = √3·V<sub>L</sub>·I. Single-phase and DC: S = V·I.',
      'Real power is P = S·PF. Reactive power is Q = S·√(1 − PF²).',
      'Example (defaults): 480 V, 100 A, three-phase, PF 0.85. S = √3(480)(100) = 83.1 kVA, P = 70.7 kW, Q = 43.8 kvar.',
      'For shaft horsepower, treat P as motor input: hp = P·η/745.7 = 70,668(0.90)/745.7 = 85.3 hp.',
      'To go the other way, divide: I = S/(√3·V<sub>L</sub>) for three-phase.'
    ],
    why: 'Voltage times current gives apparent power, the amount the wires and transformer must carry. Only the part of the current in phase with the voltage delivers energy, which is what the power factor accounts for. In three-phase, three phase powers of V<sub>ph</sub>·I each add up to √3·V<sub>L</sub>·I. One horsepower is defined as 745.7 W.',
    watch: [
      'Leaving out √3 for three-phase, or using it with line-to-neutral voltage.',
      'Sizing conductors from kW. Current follows kVA, so divide kW by the power factor first.',
      'Confusing motor output (the nameplate horsepower) with electrical input. Input is larger by 1/η.'
    ],
    vids: [['mindset', 'kW kVA power factor explained'], ['electricianu', 'kVA to amps three phase'], ['oct', 'power factor real reactive apparent power']]
  });

  L('ps-pfc3', {
    what: 'Inductive loads draw reactive power that raises the line current without doing work. A capacitor bank at the load supplies that reactive power locally. This tool sizes the bank in kvar and in farads per phase to reach a target power factor.',
    how: [
      'Find the two power factor angles: θ = cos⁻¹(PF).',
      'The real power does not change. The reactive power is Q = P·tan θ before and after.',
      'The bank supplies the difference: Q<sub>c</sub> = P(tan θ₁ − tan θ₂). Example (defaults): 100 kW from 0.70 to 0.95 gives 102.0 − 32.9 = 69.2 kvar.',
      'Convert to capacitance. Delta bank: C = Q<sub>c</sub>/(3·ω·V<sub>L</sub>²) = 69,152/(3·377·480²) = 265 µF per phase. A wye bank needs three times that.',
      'Check the gain: line current falls from 171.8 A to 126.6 A.'
    ],
    why: 'Draw the power triangle with P horizontal and Q vertical. A capacitor draws leading reactive power, which cancels part of the lagging Q and shortens the vertical side while P stays the same. The hypotenuse S shrinks, and so does the current. A capacitor’s reactive power is V²·ω·C, so in delta each one sees the full line voltage and produces three times what it would in wye.',
    watch: [
      'Subtracting power factors or angles instead of tangents.',
      'Using the line voltage in the wye formula as if it were across each capacitor. The wye form above already accounts for V<sub>L</sub>/√3.',
      'Forgetting that the kvar result is the total for the bank, while the capacitance is per phase.',
      'Correcting past unity. An overcorrected load is leading and the current rises again.'
    ],
    vids: [['pytel', 'three phase power factor correction'], ['studyforfe', 'power factor correction capacitor bank'], ['mindset', 'power factor correction']]
  });

  L('ps-pu', {
    what: 'The per-unit system expresses every voltage, current, and impedance as a fraction of a chosen base. It removes transformer turns ratios from the circuit and keeps equipment impedances in a narrow, familiar range. Power system fault and load flow studies are done in per unit.',
    how: [
      'Pick a base power for the whole system and a base voltage for each voltage level.',
      'Compute the derived bases: Z<sub>base</sub> = V<sub>base</sub>²/S<sub>base</sub> and I<sub>base</sub> = S<sub>base</sub>/(√3·V<sub>base</sub>).',
      'Example (defaults): 100 MVA and 138 kV give Z<sub>base</sub> = 138²/100 = 190.44 Ω and I<sub>base</sub> = 418.4 A.',
      'Divide actual values by the base: 19.044 Ω / 190.44 Ω = 0.1 pu.',
      'Nameplate impedances are on the equipment’s own rating. Move them to the system base with Z<sub>new</sub> = Z<sub>old</sub>·(S<sub>new</sub>/S<sub>old</sub>)·(V<sub>old</sub>/V<sub>new</sub>)². Here 0.1 pu on 50 MVA becomes 0.2 pu on 100 MVA.'
    ],
    why: 'Base voltages on the two sides of a transformer are chosen in the same ratio as its turns, so a per-unit impedance has the same value seen from either side and the ideal transformer drops out of the circuit. The base change formula is just converting per unit to ohms on the old base and back to per unit on the new one. Since Z<sub>base</sub> = V²/S, a bigger base power makes the same ohms a bigger per-unit number.',
    watch: [
      'Inverting the power ratio when changing base. Per-unit impedance goes up when base MVA goes up.',
      'Using different base MVA in different parts of the system. There is one base power everywhere.',
      'Mixing line-to-line kV with single-phase MVA. Use three-phase power with line-to-line voltage, or single-phase power with line-to-neutral voltage.'
    ],
    vids: [['generalpac', 'per unit system'], ['elecpe', 'per unit change of base'], ['studyforfe', 'per unit analysis']]
  });

  L('ps-fault-xfmr', {
    what: 'This estimates the worst-case three-phase short-circuit current at the secondary terminals of a transformer. You need it to choose breakers and fuses with enough interrupting rating and to label equipment.',
    how: [
      'Find the full-load secondary current: I<sub>FL</sub> = S/(√3·V) for three-phase.',
      'Convert percent impedance to per unit: Z<sub>pu</sub> = %Z/100.',
      'With a stiff (infinite) source, I<sub>sc</sub> = I<sub>FL</sub>/Z<sub>pu</sub>.',
      'Example (defaults): 1 MVA, 480 V, 5.75%. I<sub>FL</sub> = 1,000,000/(√3·480) = 1203 A and I<sub>sc</sub> = 1203/0.0575 = 20.9 kA, about 17.4 times full load.',
      'If the source has a known short-circuit power, add its impedance on the transformer base, S/S<sub>sc</sub>, to Z<sub>pu</sub> before dividing.'
    ],
    why: 'Percent impedance is the share of rated voltage needed to push rated current through a shorted transformer. If 5.75% of voltage drives rated current, full voltage drives 1/0.0575 times rated current. A weaker source adds impedance in series and lowers the result. This tool adds the two impedance magnitudes directly, which slightly overstates the impedance sum and is noted on the page as an approximation.',
    watch: [
      'Using the primary voltage for a secondary fault current.',
      'Dividing by 5.75 and forgetting the percent. Divide by 0.0575.',
      'Treating the result as the fault current at a panel far downstream. Cable impedance lowers it, and motors feeding back raise it.'
    ],
    vids: [['electricianu', 'available fault current transformer'], ['generalpac', 'fault current transformer impedance'], ['davegordon', 'transformer short circuit current calculation']]
  });

  L('ps-symcomp', {
    what: 'Symmetrical components split three unbalanced phasors into three balanced sets: positive, negative, and zero sequence. Each set can be analyzed on its own single-phase circuit. It is the standard method for unbalanced faults and for measuring voltage unbalance.',
    how: [
      'Write the three phasors in rectangular form. Let a = 1∠120°, so a² = 1∠240°.',
      'Zero sequence: V₀ = (V<sub>a</sub> + V<sub>b</sub> + V<sub>c</sub>)/3.',
      'Positive sequence: V₁ = (V<sub>a</sub> + a·V<sub>b</sub> + a²·V<sub>c</sub>)/3. Negative sequence: V₂ = (V<sub>a</sub> + a²·V<sub>b</sub> + a·V<sub>c</sub>)/3.',
      'Example (defaults): 100∠0°, 80∠−110°, 90∠130° gives V₀ = 5.35∠−22.9°, V₁ = 89.7∠6.3°, V₂ = 9.77∠−52.6°.',
      'The unbalance factor is |V₂|/|V₁| = 10.9%. To go back, V<sub>a</sub> = V₀ + V₁ + V₂, and rotate V₁ and V₂ by a² and a for the other phases.'
    ],
    why: 'Any three phasors have six degrees of freedom, and so do three sequence phasors, so the change of variables is always possible and reversible. Multiplying by a rotates b and c back onto a for a positive-sequence set, so that sum picks out only the positive part while the other two sets cancel. The payoff is that in a symmetrical network the three sequences do not interact, so each has its own simple circuit.',
    watch: [
      'Swapping a and a² between the positive and negative formulas.',
      'Forgetting the divide by 3.',
      'Adding magnitudes. Every step is complex arithmetic.',
      'Assuming zero sequence exists in line-to-line voltages. Line-to-line voltages always sum to zero, so their zero-sequence part is zero.'
    ],
    vids: [['generalpac', 'symmetrical components'], ['elecpe', 'symmetrical components example'], ['romero', 'symmetrical components']]
  });

  L('ps-faults', {
    what: 'This finds the fault current for the four standard fault types from the Thevenin sequence reactances at the fault point. Protection engineers compare these to set relays, because the largest fault is not always the three-phase one.',
    how: [
      'Reduce each sequence network to one reactance seen from the fault: X₁, X₂, X₀. Use the prefault voltage E, usually 1.0 pu.',
      'Three-phase: only the positive network. I = E/X₁ = 1/0.2 = 5 pu with the defaults.',
      'Single line-to-ground: the three networks in series. I = 3E/(X₁ + X₂ + X₀) = 3/0.5 = 6 pu.',
      'Line-to-line: positive and negative in series. I = √3·E/(X₁ + X₂) = 1.732/0.4 = 4.33 pu.',
      'Double line-to-ground: negative and zero in parallel, in series with positive. The tool gives 5.73 pu line current and 7.5 pu in the ground.',
      'Multiply by the base current to get amps.'
    ],
    why: 'Each fault type imposes boundary conditions on the phase voltages and currents at the fault. Written in sequence components, those conditions say how the three sequence networks connect: in series for a single line-to-ground fault, and so on. The factor 3 appears because the fault current is the sum of three equal sequence currents. A low X₀, common near solidly grounded transformers, makes ground faults exceed the three-phase fault, as in this example.',
    watch: [
      'Forgetting the 3 on the single line-to-ground current, or the √3 on line-to-line.',
      'Putting the fault resistance in once for a ground fault. It appears as 3Z<sub>f</sub> in the zero-sequence path.',
      'Using X₀ of a line or transformer without checking the grounding. A delta or ungrounded wye blocks zero-sequence current.'
    ],
    vids: [['generalpac', 'single line to ground fault sequence networks'], ['romero', 'fault analysis by hand'], ['elecpe', 'unsymmetrical faults']]
  });

  L('ps-line', {
    what: 'A transmission line is modeled per phase as a series impedance, with shunt capacitance added for medium-length lines. This tool finds what the sending end must supply for a given load, and the line’s regulation, loss, and efficiency.',
    how: [
      'Work per phase: V<sub>R</sub> = V<sub>L</sub>/√3 as the reference, and I<sub>R</sub> = P/(√3·V<sub>L</sub>·PF) at the power factor angle.',
      'Build the ABCD constants. Short line: A = D = 1, B = Z, C = 0. Nominal π: A = D = 1 + ZY/2, B = Z, C = Y(1 + ZY/4).',
      'Example (defaults): Z = 10 + j50 Ω and Y = j0.0006 S give A = 0.985∠0.17° and B = 50.99∠78.7° Ω. I<sub>R</sub> = 100 MW/(√3·220 kV·0.9) = 291.6 A.',
      'V<sub>S</sub> = A·V<sub>R</sub> + B·I<sub>R</sub> and I<sub>S</sub> = C·V<sub>R</sub> + D·I<sub>R</sub>, as phasors. The result is 233.2 kV line-to-line.',
      'Regulation = (|V<sub>S</sub>|/|A| − |V<sub>R</sub>|)/|V<sub>R</sub>| = 7.6%. Efficiency = P<sub>R</sub>/P<sub>S</sub> = 97.7%.'
    ],
    why: 'The nominal-π model lumps half the line’s capacitance at each end and all the series impedance in the middle. Writing Kirchhoff’s laws for that circuit gives two linear equations, which is what the ABCD form is. Dividing V<sub>S</sub> by |A| in the regulation gives the receiving voltage with the load removed, which is higher than V<sub>S</sub> itself on a line with capacitance. Lumping is acceptable while the line is short compared with a wavelength, which is where the length limits on the page come from.',
    watch: [
      'Using line-to-line voltage inside the phasor equations. Work line-to-neutral, then multiply by √3 at the end.',
      'Giving the current the wrong angle sign. Lagging loads have a negative current angle.',
      'Computing regulation with |V<sub>S</sub>| instead of |V<sub>S</sub>|/|A| when the line has shunt capacitance.',
      'Using this model for a very long line. It needs the distributed model.'
    ],
    vids: [['kanumuri', 'medium transmission line nominal pi'], ['studyforfe', 'transmission line ABCD parameters'], ['elecpe', 'transmission line voltage regulation']]
  });

  L('ps-line-lc', {
    what: 'The inductance and capacitance of an overhead line depend only on conductor size and spacing. This tool computes them per kilometre for a three-phase line with one conductor per phase, and the reactances that feed the line models.',
    how: [
      'Find the geometric mean distance: GMD = (D₁₂·D₂₃·D₃₁)<sup>1/3</sup>. Example (defaults): (4·4·8)<sup>1/3</sup> = 5.04 m.',
      'Find the GMR. For a solid round conductor it is 0.7788·r, here 0.7788(12.5 mm) = 9.74 mm. For stranded conductors use the table value.',
      'Inductance: L = 2×10⁻⁷·ln(GMD/GMR) H/m = 1.25 mH/km. Reactance: X<sub>L</sub> = 2πf·L = 0.471 Ω/km.',
      'Capacitance to neutral: C = 2πε₀/ln(GMD/r) = 9.27 nF/km. Note that it uses the actual radius, not the GMR.',
      'Scale to the line: series reactance multiplies by length (47.1 Ω for 100 km), and shunt susceptance multiplies by length too.'
    ],
    why: 'Inductance comes from the magnetic flux linking a conductor, found by integrating the field from the conductor out to the others. The 0.7788 factor accounts for flux inside a solid conductor. Capacitance comes from the electric field of charge that sits on the conductor surface, so the true radius applies. Transposing the line makes each phase occupy each position equally, which is why one average spacing, the GMD, works for all three phases.',
    watch: [
      'Using the GMR in the capacitance formula or the radius in the inductance formula.',
      'Taking the arithmetic mean of the spacings instead of the cube root of the product.',
      'Mixing units inside the logarithm. GMD and GMR must be in the same unit.',
      'Multiplying capacitive reactance by length. It is divided by length, because capacitance adds in parallel.'
    ],
    vids: [['kanumuri', 'inductance of three phase transmission line GMD GMR'], ['studyforfe', 'transmission line inductance capacitance'], ['elecpe', 'GMD GMR']]
  });

  L('ps-sil', {
    what: 'Surge impedance loading (SIL) is the power a line carries when it is terminated in its own characteristic impedance. At that load the line neither absorbs nor produces net reactive power. Planners use SIL as a yardstick for how heavily a line is loaded.',
    how: [
      'Compute the surge impedance from per-length values: Z<sub>c</sub> = √(L/C).',
      'Example (defaults): L = 1 mH/km and C = 11 nF/km give Z<sub>c</sub> = √(0.001/1.1×10⁻⁸) = 301.5 Ω.',
      'SIL = V<sub>L</sub>²/Z<sub>c</sub> = (345 kV)²/301.5 = 394.8 MW.',
      'Line current at SIL is SIL/(√3·V<sub>L</sub>) = 660.6 A.'
    ],
    why: 'The series inductance absorbs reactive power in proportion to I², and the shunt capacitance produces it in proportion to V². Setting ωL·I² = ωC·V² gives V/I = √(L/C), the load at which the two balance. Below SIL the line is a net source of vars and the receiving voltage rises. Above SIL it absorbs vars and the voltage sags. The model is lossless, so the result is an idealization.',
    watch: [
      'Mixing per-km and per-m values for L and C. Both must be per the same length.',
      'Treating SIL as the thermal limit. Short lines carry well above SIL, and long lines are limited below it by stability.',
      'Using line-to-neutral voltage in V²/Z<sub>c</sub> for three-phase power. Line-to-line voltage gives the three-phase total directly.'
    ],
    vids: [['kanumuri', 'surge impedance loading'], ['studyforfe', 'surge impedance loading'], ['elecpe', 'surge impedance loading transmission line']]
  });

  L('ps-transfer', {
    what: 'Real power flows between two buses mainly because their voltages differ in phase angle. This tool applies the power-angle equation for a lossless reactance. It is the starting point for steady-state stability and for understanding why long lines carry less.',
    how: [
      'Find the maximum transfer: P<sub>max</sub> = V₁·V₂/X. Example (defaults): (230 kV)²/50 Ω = 1058 MW.',
      'Real power at angle δ: P = P<sub>max</sub>·sin δ. At 30° that is 529 MW.',
      'Reactive power at each end: Q<sub>S</sub> = (V₁² − V₁V₂cos δ)/X = 141.8 Mvar, and Q<sub>R</sub> = (V₁V₂cos δ − V₂²)/X = −141.8 Mvar.',
      'To find the angle for a given power, δ = sin⁻¹(P/P<sub>max</sub>). For 400 MW it is 22.2°.'
    ],
    why: 'The current through the reactance is (V₁ − V₂)/jX. Multiply by the conjugate to get complex power and the real part reduces to V₁V₂sin δ/X. Angle drives real power and voltage magnitude difference drives reactive power. With equal voltages both ends must supply vars to the line, which is why Q<sub>R</sub> is negative here. Beyond 90° more angle gives less power, and the system loses synchronism.',
    watch: [
      'Entering the angle in radians, or taking sin of degrees on a calculator set to radians.',
      'Mixing line-to-line and line-to-neutral voltages. Line-to-line with per-phase X gives three-phase power.',
      'Planning to operate near 90°. Real systems hold a margin well below P<sub>max</sub>.'
    ],
    vids: [['kanumuri', 'power angle equation'], ['studyforfe', 'power transfer equation two bus'], ['elecpe', 'power angle curve']]
  });

  L('ps-factors', {
    what: 'Utilities describe how a load uses its supply with a set of ratios: load factor, demand factor, diversity factor, and utilization factor. They are used to size transformers and feeders and to set rates.',
    how: [
      'Average demand = energy / time. Example (defaults): 36,000 kWh over 720 h is 50 kW.',
      'Load factor = average / peak = 50/100 = 0.5.',
      'Demand factor = peak / connected load = 100/160 = 0.625.',
      'Diversity factor = sum of individual peaks / system peak = 130/100 = 1.3. Coincidence factor is its reciprocal, 0.769.',
      'Utilization factor = peak / rated capacity = 100/150 = 0.667.'
    ],
    why: 'Not everything connected runs at once, and separate loads do not peak at the same moment. Demand factor captures the first effect and diversity the second, so a feeder serving many customers can be smaller than the sum of their peaks. Load factor tells how evenly the supply is used. A low load factor means equipment sized for a peak that rarely occurs.',
    watch: [
      'Inverting a ratio. Load factor and demand factor are at most 1, and diversity factor is at least 1.',
      'Using energy and time in mismatched units, such as kWh with days.',
      'Confusing demand factor with diversity factor. One compares to connected load, the other compares separate peaks.'
    ],
    vids: [['kanumuri', 'load factor demand factor diversity factor'], ['studyforfe', 'load factor diversity factor'], ['mindset', 'load factor']]
  });

  L('ps-cost', {
    what: 'Electricity is billed by energy in kilowatt-hours, and larger customers also pay for their peak demand in kilowatts. This tool turns a load’s power and running hours into energy and cost.',
    how: [
      'Convert power to kW and multiply by hours of use: energy = kW × hours.',
      'Example (defaults): 1.5 kW for 8 h/day is 12 kWh per day, or 360 kWh in 30 days.',
      'Energy cost = kWh × rate = 360 × $0.12 = $43.20.',
      'If there is a demand charge, add peak kW × the charge once per billing period.'
    ],
    why: 'Energy is power integrated over time, so a constant load is simply power times hours. The energy charge pays for fuel and generation. The demand charge pays for the capacity the utility must keep ready for your peak, even if you rarely reach it. That is why two customers with the same kWh can get different bills.',
    watch: [
      'Using watts with a $/kWh rate. Divide by 1000 first.',
      'Using nameplate power for a load that cycles, such as a refrigerator. Use the average or the duty cycle.',
      'Multiplying the demand charge by hours. It is applied to kW, once per period.'
    ],
    vids: [['oct', 'cost of electricity kilowatt hours'], ['mindset', 'kWh explained'], ['khan', 'electric power and energy']]
  });

  L('ps-dispatch', {
    what: 'Economic dispatch splits a load between generators so the total fuel cost is as low as possible. For two units with quadratic cost curves and no losses, the answer is to run both at the same incremental cost.',
    how: [
      'Write each cost as C = a + b·P + c·P². The incremental cost is dC/dP = b + 2c·P.',
      'Set the two incremental costs equal and use P₁ + P₂ = P<sub>D</sub>.',
      'Solve: P₁ = (b₂ − b₁ + 2c₂·P<sub>D</sub>)/[2(c₁ + c₂)].',
      'Example (defaults): P₁ = (6.3 − 7 + 2(0.006)(500))/(2(0.010)) = 265 MW, so P₂ = 235 MW.',
      'Check: λ = 7 + 2(0.004)(265) = 9.12 $/MWh, and 6.3 + 2(0.006)(235) = 9.12 $/MWh.',
      'If a unit lands outside its limits, hold it at the limit and give the rest to the other.'
    ],
    why: 'If one unit’s next megawatt cost less than the other’s, you could shift a megawatt to the cheaper unit and save money. The minimum is reached only when no such shift helps, which means equal incremental costs. Formally it is a Lagrange multiplier problem, and λ is the system cost of one more MWh. The fixed term a does not affect the split.',
    watch: [
      'Equating total costs or average costs instead of incremental costs.',
      'Dropping the factor 2 when differentiating c·P².',
      'Ignoring generator limits after solving.',
      'Applying this where line losses matter. Losses need penalty factors, which this tool leaves out.'
    ],
    vids: [['kanumuri', 'economic dispatch'], ['studyforfe', 'economic dispatch incremental cost'], ['elecpe', 'economic dispatch']]
  });

  // ---- Machines and transformers ----

  L('mt-ideal', {
    what: 'An ideal transformer changes voltage and current by its turns ratio with no losses. It is the first model for any transformer problem and the basis for referring impedances from one side to the other.',
    how: [
      'Turns ratio a = N₁/N₂. Example (defaults): 1000/100 = 10.',
      'Voltage scales with turns: V₂ = V₁/a = 2400/10 = 240 V.',
      'Secondary current from the load: I₂ = V₂/Z<sub>L</sub> = 240/2.4 = 100 A.',
      'Current scales the other way: I₁ = I₂/a = 10 A.',
      'The source sees the load as a²·Z<sub>L</sub> = 100(2.4) = 240 Ω. Check: 2400 V/10 A = 240 Ω.'
    ],
    why: 'Both windings link the same core flux, so by Faraday’s law each turn has the same voltage and winding voltage is proportional to turns. With no losses, power in equals power out, so current must scale inversely. Dividing V₁ = a·V₂ by I₁ = I₂/a gives the a² impedance rule.',
    watch: [
      'Scaling current the same direction as voltage. The high-voltage side has the low current.',
      'Using a instead of a² to refer an impedance.',
      'Applying it to DC. A transformer needs changing flux.'
    ],
    vids: [['oct', 'transformers turns ratio'], ['pytel', 'ideal transformer'], ['mindset', 'how transformers work']]
  });

  L('mt-tests', {
    what: 'Two simple tests give the parameters of a transformer’s equivalent circuit. The open-circuit test finds the core branch and the short-circuit test finds the series winding impedance. You need these values before you can predict regulation or efficiency.',
    how: [
      'Open-circuit test (rated voltage, other side open): R<sub>c</sub> = V<sub>oc</sub>²/P<sub>oc</sub>. Example (defaults): 240²/120 = 480 Ω.',
      'Core loss current is V<sub>oc</sub>/R<sub>c</sub> = 0.5 A. Magnetizing current is √(I<sub>oc</sub>² − 0.5²) = √(4 − 0.25) = 1.94 A, so X<sub>m</sub> = 240/1.94 = 123.9 Ω.',
      'Short-circuit test (rated current, other side shorted): R<sub>eq</sub> = P<sub>sc</sub>/I<sub>sc</sub>² = 600/400 = 1.5 Ω.',
      'Z<sub>eq</sub> = V<sub>sc</sub>/I<sub>sc</sub> = 48/20 = 2.4 Ω, and X<sub>eq</sub> = √(2.4² − 1.5²) = 1.87 Ω.',
      'Each result is referred to the side where the instruments were. Use a² to move it.'
    ],
    why: 'With the secondary open, almost no load current flows, so the series drop is negligible and the wattmeter reads core loss. With the secondary shorted, only a few percent of rated voltage is applied, so the core flux and core loss are tiny and the wattmeter reads copper loss. Each test isolates one part of the circuit.',
    watch: [
      'Forgetting which side each test was measured on. The two tests are often done on opposite sides.',
      'Computing X<sub>m</sub> as V<sub>oc</sub>/I<sub>oc</sub>. Remove the core loss current first.',
      'Using three-phase totals in these single-phase formulas without converting to per-phase values.'
    ],
    vids: [['pytel', 'transformer open circuit short circuit test'], ['kanumuri', 'open circuit and short circuit test of transformer'], ['studyforfe', 'transformer open circuit short circuit test']]
  });

  L('mt-regeff', {
    what: 'Voltage regulation is how much the secondary voltage changes between no load and full load. Efficiency is output over input. This tool finds both at any load and power factor from the simplified equivalent circuit.',
    how: [
      'Load current: I = x·S/V₂. Example (defaults): 10 kVA at 240 V and full load gives 41.67 A.',
      'Write I as a phasor at the power factor angle, negative for lagging. Then V₁′ = V₂ + I(R<sub>eq</sub> + jX<sub>eq</sub>).',
      'Regulation = (|V₁′| − V₂)/V₂. Here |V₁′| = 248.4 V, so regulation is 3.49%.',
      'Copper loss = I²·R<sub>eq</sub> = 41.67²(0.1) = 173.6 W. Output = 10,000(0.8) = 8000 W.',
      'Efficiency = 8000/(8000 + 173.6 + 100) = 96.69%.',
      'Efficiency peaks where copper loss equals core loss: load fraction = √(100/173.6) = 0.759.'
    ],
    why: 'The no-load secondary voltage equals the source voltage referred to the secondary, and under load the series impedance drops part of it. The drop depends on the angle of the current, so a lagging load gives more regulation and a leading load can make it negative. Core loss is fixed by voltage, while copper loss grows with current squared. Loss per unit of output is least where the two are equal.',
    watch: [
      'Adding the IR and IX drops arithmetically instead of as phasors.',
      'Using kVA as the output power. Output is kVA times power factor.',
      'Scaling copper loss with load instead of load squared.',
      'Using impedances referred to the primary with secondary voltage and current.'
    ],
    vids: [['pytel', 'transformer voltage regulation efficiency'], ['kanumuri', 'transformer efficiency and regulation'], ['studyforfe', 'transformer voltage regulation']]
  });

  L('mt-auto', {
    what: 'An autotransformer uses one winding, or two windings connected in series, so part of the power passes straight through by conduction. Reconnecting a two-winding transformer this way gives a much larger kVA rating for a small voltage change.',
    how: [
      'Connect the series winding on top of the common winding. High side voltage is V<sub>common</sub> + V<sub>series</sub>.',
      'Example (defaults): 2400 V common and 240 V series give 2640 V on the high side.',
      'The series winding still carries its rated current, 10,000/240 = 41.67 A, but now at 2640 V.',
      'Rating = S·(V<sub>common</sub> + V<sub>series</sub>)/V<sub>series</sub> = 10 kVA × 2640/240 = 110 kVA.',
      'Only the original 10 kVA is transferred by induction. The other 100 kVA is conducted directly.'
    ],
    why: 'Each winding is still limited to its rated voltage and current, so the magnetic circuit handles the same power as before. The extra capacity comes from the direct electrical connection between input and output, which carries current without going through the core. The advantage is largest when the two voltages are close and shrinks as the ratio grows.',
    watch: [
      'Assuming the autotransformer still isolates the two sides. It does not.',
      'Using the wrong winding in the rating formula. The series winding voltage goes in the denominator.',
      'Expecting a large gain for a large voltage ratio. At 10:1 the gain is small.'
    ],
    vids: [['pytel', 'autotransformer'], ['kanumuri', 'autotransformer kVA rating'], ['studyforfe', 'autotransformer']]
  });

  L('mt-3ph-conn', {
    what: 'A three-phase transformer bank can be connected wye or delta on each side. The connection changes the ratio of line voltages and can add a 30° phase shift. You need this to pick a bank for a given pair of system voltages.',
    how: [
      'Find the voltage across each primary winding. Wye: V<sub>L</sub>/√3. Delta: V<sub>L</sub>.',
      'Divide by the turns ratio a of one phase to get the secondary winding voltage.',
      'Convert back to line voltage. Wye secondary: multiply by √3. Delta: no change.',
      'Example (defaults): Y-Y, 13.8 kV, a = 28.75. Primary winding 7967 V, secondary winding 277.1 V, secondary line voltage 480 V.',
      'Shortcut ratios: Y-Y and Δ-Δ give a, Y-Δ gives √3·a, Δ-Y gives a/√3.'
    ],
    why: 'The turns ratio acts on winding voltages, not line voltages. A wye winding sees line voltage divided by √3 and a delta winding sees the full line voltage, so mixed connections pick up a factor of √3. Because a line-to-line voltage is 30° away from a phase voltage, Y-Δ and Δ-Y banks shift the secondary by 30°.',
    watch: [
      'Applying the turns ratio directly to line voltages for a Y-Δ or Δ-Y bank.',
      'Ignoring the 30° shift when paralleling transformers. A Y-Δ bank cannot be paralleled with a Y-Y bank.',
      'Confusing the bank’s line voltage ratio with the per-phase turns ratio on a nameplate.'
    ],
    vids: [['pytel', 'three phase transformer connections'], ['davegordon', 'wye delta transformer connections'], ['mindset', 'three phase transformers delta wye']]
  });

  L('mt-sync-speed', {
    what: 'The stator of an AC machine produces a magnetic field that rotates at synchronous speed, set by the supply frequency and the number of poles. An induction motor runs slightly slower. The difference, as a fraction, is the slip.',
    how: [
      'Synchronous speed: n<sub>s</sub> = 120·f/P in rpm. Example (defaults): 120(60)/4 = 1800 rpm.',
      'Slip: s = (n<sub>s</sub> − n)/n<sub>s</sub> = (1800 − 1750)/1800 = 2.78%.',
      'Rotor frequency: f<sub>r</sub> = s·f = 0.0278(60) = 1.67 Hz.'
    ],
    why: 'One electrical cycle moves the field past one pair of poles. A machine with P poles has P/2 pairs, so the field needs P/2 cycles per revolution, which gives 120f/P in rpm. An induction rotor must turn slower than the field so that the field cuts the rotor bars and induces the current that makes torque. At exactly synchronous speed there is no induced current and no torque.',
    watch: [
      'Using pole pairs where the formula wants poles.',
      'Dividing the speed difference by rotor speed instead of synchronous speed.',
      'Guessing the pole count wrong from a nameplate. Pick the synchronous speed just above the rated speed.'
    ],
    vids: [['pytel', 'synchronous speed and slip'], ['mindset', 'induction motor slip'], ['sabin', 'how does an induction motor work']]
  });

  L('mt-induction', {
    what: 'The per-phase equivalent circuit of an induction motor looks like a transformer whose secondary resistance is R₂/s. Solving it at a given slip gives the current, power factor, losses, torque, and efficiency. It also gives the starting and breakdown torque.',
    how: [
      'Use the phase voltage V<sub>L</sub>/√3. Find the rotor branch R₂/s + jX₂, put it in parallel with jX<sub>M</sub>, and add R₁ + jX₁ to get Z<sub>in</sub>.',
      'Stator current I₁ = V<sub>φ</sub>/Z<sub>in</sub>. Example (defaults): 18.9 A at 0.832 lagging, so input power is 12.5 kW.',
      'Subtract stator copper loss 3I₁²R₁ = 686 W to get the air-gap power, 11.84 kW.',
      'Rotor copper loss is s·P<sub>AG</sub> = 0.022(11,839) = 260 W. Converted power is (1 − s)·P<sub>AG</sub> = 11.58 kW.',
      'Induced torque = P<sub>AG</sub>/ω<sub>sync</sub> = 11,839/188.5 = 62.8 N·m.',
      'Subtract rotational losses for shaft output: 11,578 − 1100 = 10.48 kW, efficiency 83.7%.'
    ],
    why: 'The rotor is a short-circuited secondary whose induced voltage and frequency both scale with slip. Dividing the rotor circuit through by s leaves a fixed voltage and reactance with resistance R₂/s. That one resistor then stands for both the rotor copper loss, R₂, and the mechanical output, R₂(1 − s)/s. This is why air-gap power always splits as s to copper loss and 1 − s to the shaft. The Thevenin form of the stator side gives the torque-speed curve and its maximum.',
    watch: [
      'Using line voltage in the per-phase circuit.',
      'Dividing air-gap power by rotor speed for induced torque. Use synchronous speed, or use converted power with rotor speed.',
      'Entering slip as 2.2 in a formula that needs 0.022.',
      'Trusting the starting values closely. The tool holds parameters constant, and real rotors change at standstill.'
    ],
    vids: [['pytel', 'induction motor equivalent circuit'], ['kanumuri', 'induction motor equivalent circuit power flow'], ['studyforfe', 'induction motor air gap power torque']]
  });

  L('mt-torque', {
    what: 'Mechanical power is torque times angular speed. This tool solves that relation for whichever of the three you do not know, in SI and in horsepower, pound-feet, and rpm.',
    how: [
      'Convert speed to rad/s: ω = 2π·n/60. Example (defaults): 1750 rpm is 183.3 rad/s.',
      'Convert power to watts: 10 hp × 745.7 = 7457 W.',
      'Torque = P/ω = 7457/183.3 = 40.7 N·m.',
      'US shortcut: torque (lb·ft) = 5252 × hp / rpm = 5252(10)/1750 = 30.0 lb·ft.'
    ],
    why: 'Work is force times distance, and for rotation that becomes torque times angle. Dividing by time gives power as torque times angular velocity. The constant 5252 is just the unit conversion: 33,000 ft·lb/min per horsepower divided by 2π radians per revolution.',
    watch: [
      'Using rpm directly in P = τ·ω. Convert to rad/s.',
      'Mixing N·m with horsepower in the 5252 formula, which needs lb·ft.',
      'Using electrical input power when the question asks for shaft torque.'
    ],
    vids: [['oct', 'torque power angular speed'], ['pytel', 'motor torque horsepower speed'], ['mindset', 'torque and horsepower motor']]
  });

  L('mt-fla', {
    what: 'A motor’s full-load current follows from its rated output, voltage, efficiency, and power factor. You use it to estimate the running current when the nameplate value is not at hand.',
    how: [
      'Convert output to watts: 10 hp × 745.7 = 7457 W.',
      'Electrical input = output/η = 7457/0.90 = 8286 W.',
      'Apparent power = input/PF = 8286/0.85 = 9748 VA.',
      'Three-phase current = S/(√3·V) = 9748/(√3·460) = 12.2 A. For single-phase drop the √3, and for DC also drop the power factor.'
    ],
    why: 'The nameplate power is what the shaft delivers. The motor must draw more than that to cover its losses, which is the efficiency term, and more current again because part of the current is reactive, which is the power factor term. The rest is the ordinary three-phase power formula solved for current.',
    watch: [
      'Leaving out efficiency or power factor, which understates the current.',
      'Multiplying by efficiency instead of dividing.',
      'Using this estimate to size code-required conductors and protection. Electrical codes have their own motor current tables for that.'
    ],
    vids: [['electricianu', 'motor full load current'], ['pytel', 'three phase motor current calculation'], ['davegordon', 'motor full load amps calculation']]
  });

  L('mt-dc-motor', {
    what: 'A DC motor is modeled as a back EMF in series with the armature resistance. From the terminal voltage, armature current, and machine constant you get speed, torque, and efficiency. This tool covers shunt, separately excited, and series motors.',
    how: [
      'Back EMF: E<sub>a</sub> = V<sub>t</sub> − I<sub>a</sub>·R<sub>a</sub>. Example (defaults, shunt): 250 − 50(0.2) = 240 V.',
      'Speed: ω = E<sub>a</sub>/Kφ = 240/1.5 = 160 rad/s, or 1528 rpm.',
      'Developed torque: τ = Kφ·I<sub>a</sub> = 1.5(50) = 75 N·m. Developed power is E<sub>a</sub>·I<sub>a</sub> = 12 kW.',
      'Shunt field current is V<sub>t</sub>/R<sub>f</sub> = 2 A, so line current is 52 A and input is 13 kW.',
      'Shaft output = 12,000 − 500 = 11.5 kW. Efficiency = 11.5/13 = 88.5%.',
      'For a series motor add R<sub>s</sub> to the drop and use Kφ = K<sub>f</sub>·I<sub>a</sub>, so torque goes as I<sub>a</sub>².'
    ],
    why: 'Conductors moving through the field generate a voltage proportional to flux and speed, and that voltage opposes the supply. Current in the same conductors produces torque proportional to flux and current. The same constant Kφ appears in both because electrical power E<sub>a</sub>·I<sub>a</sub> must equal mechanical power τ·ω. In a series motor the armature current also makes the flux, which gives high starting torque and a speed that climbs at light load.',
    watch: [
      'Using terminal voltage instead of back EMF to find speed.',
      'Including the shunt field current in the armature current.',
      'Mixing rpm with a constant given in V·s/rad.',
      'Running the series formulas at very light load. The linear flux assumption fails and real speed runs away.'
    ],
    vids: [['pytel', 'DC shunt motor back EMF speed torque'], ['kanumuri', 'DC motor speed torque'], ['studyforfe', 'DC motor back emf']]
  });

  L('mt-dc-gen', {
    what: 'The voltage generated in a DC machine’s armature depends on how many conductors it has, how they are connected, the flux per pole, and the speed. This tool computes that EMF and the terminal voltage of a generator under load.',
    how: [
      'Count the parallel paths a. Lap winding: a equals the number of poles. Wave winding: a = 2.',
      'E<sub>a</sub> = Z·P·φ·n/(60·a), with n in rpm and φ in webers.',
      'Example (defaults): lap, 500 conductors, 4 poles, 0.02 Wb, 1200 rpm. E<sub>a</sub> = 500(4)(0.02)(1200)/(60·4) = 200 V.',
      'Terminal voltage as a generator: V<sub>t</sub> = E<sub>a</sub> − I<sub>a</sub>·R<sub>a</sub> = 200 − 40(0.25) = 190 V.',
      'Developed power is E<sub>a</sub>·I<sub>a</sub> = 8 kW, and developed torque is that divided by ω.'
    ],
    why: 'Each conductor cuts the flux of P poles per revolution, so its average voltage is P·φ·n/60. The conductors in one path are in series and their voltages add, giving Z/a conductors’ worth. More parallel paths mean less voltage and more current capacity, which is the trade between lap and wave windings.',
    watch: [
      'Using conductors where turns are given, or the reverse. One turn is two conductors.',
      'Using a = 2 for a lap winding.',
      'Adding the armature drop for a generator. A generator’s terminal voltage is below E<sub>a</sub>, and a motor’s is above.'
    ],
    vids: [['kanumuri', 'EMF equation of DC generator'], ['pytel', 'DC generator generated voltage'], ['sabin', 'DC generator working']]
  });

  L('mt-syncgen', {
    what: 'A cylindrical-rotor synchronous generator is modeled per phase as an internal voltage E<sub>A</sub> behind the synchronous reactance. This tool finds E<sub>A</sub>, the power angle, and the voltage regulation for a given load.',
    how: [
      'Phase voltage: V<sub>φ</sub> = V<sub>L</sub>/√3 at 0°. Example (defaults): 277.1 V.',
      'Armature current: I<sub>A</sub> = S/(√3·V<sub>L</sub>) = 49,883/(√3·480) = 60 A, at −36.87° for 0.8 lagging.',
      'E<sub>A</sub> = V<sub>φ</sub> + I<sub>A</sub>(R<sub>A</sub> + jX<sub>S</sub>). Here 277.1 + (48 − j36)(j1) = 313.1 + j48 = 316.8 V at 8.7°.',
      'The angle of E<sub>A</sub> is the power angle δ.',
      'Regulation = (|E<sub>A</sub>| − V<sub>φ</sub>)/V<sub>φ</sub> = 14.3%. Check power: 3·V<sub>φ</sub>·E<sub>A</sub>·sin δ/X<sub>S</sub> = 39.9 kW.'
    ],
    why: 'The field winding induces E<sub>A</sub> in the stator. Load current creates its own rotating field that opposes or aids the rotor field, and that effect plus leakage is lumped into X<sub>S</sub>. A lagging load demagnetizes the machine, so E<sub>A</sub> must be well above the terminal voltage, which shows up as large regulation. The power-angle formula is the same one that governs power transfer across any reactance.',
    watch: [
      'Using line voltage in the phasor equation.',
      'Giving a lagging current a positive angle.',
      'Using the generator equation for a motor. For a motor the I<sub>A</sub> term is subtracted.',
      'Applying this to salient-pole machines, which need two reactances.'
    ],
    vids: [['pytel', 'synchronous generator phasor diagram'], ['kanumuri', 'synchronous generator voltage regulation'], ['studyforfe', 'synchronous generator internal voltage']]
  });

  L('mt-stepper', {
    what: 'A stepper motor moves a fixed angle for each pulse, so speed is set by the pulse rate. This tool converts between step angle, pulse rate, and shaft speed, and gives a rough upper speed set by how fast current can build in the winding.',
    how: [
      'Full steps per revolution = 360°/step angle. Example (defaults): 360/1.8 = 200.',
      'Pulses per revolution = full steps × microsteps.',
      'Speed = pulse rate / pulses per revolution = 1000/200 = 5 rev/s = 300 rpm.',
      'Rough limit: time to build rated current is about t = 2·L·I/V = 2(0.004)(2)/24 = 0.67 ms per step, so the maximum is about 1/(0.00067 × 200) = 7.5 rev/s, or 450 rpm.'
    ],
    why: 'Each pulse advances the stator field by one step and the rotor follows, so position and speed are known without feedback. Winding current cannot change instantly because V = L·di/dt. When steps come faster than the current can rise, torque falls off. A higher supply voltage raises di/dt, which is why drivers run well above the motor’s rated voltage. The speed limit here is an estimate, not a datasheet figure.',
    watch: [
      'Forgetting microstepping when converting pulse rate to speed.',
      'Treating the estimated maximum speed as usable speed under load. Torque is already low there.',
      'Assuming microstepping multiplies accuracy. It mainly smooths motion.'
    ],
    vids: [['greatscott', 'stepper motor'], ['mindset', 'how stepper motors work'], ['philslab', 'stepper motor driver']]
  });

  L('mt-gear', {
    what: 'A gear reduction trades speed for torque. Seen from the motor, the load torque is divided by the ratio and the load inertia by the ratio squared. Servo and motion designs use this to size the motor and to match inertias.',
    how: [
      'Load speed = motor speed / N. Example (defaults): 1500/5 = 300 rpm.',
      'Load torque at the motor = τ<sub>load</sub>/(N·η) = 10/(5 × 0.9) = 2.22 N·m.',
      'Reflected inertia = J<sub>load</sub>/N² = 0.05/25 = 0.002 kg·m².',
      'Total inertia at the motor = 0.002 + 0.002 = 0.004 kg·m². The inertia ratio is 1.',
      'Accelerating torque = J<sub>total</sub>·α = 0.004(100) = 0.4 N·m, so the motor needs 2.62 N·m while accelerating.'
    ],
    why: 'Power is the same on both sides of an ideal gear, so if speed drops by N, torque rises by N. Kinetic energy is ½Jω², and the load turns N times slower, so its energy matches that of an inertia J/N² on the motor shaft. Gear losses mean the motor must supply a little more torque, which is the 1/η term.',
    watch: [
      'Dividing inertia by N instead of N².',
      'Multiplying by efficiency when the motor drives the load. The motor torque goes up, so divide.',
      'Using load acceleration with motor-side inertia. Motor acceleration is N times the load acceleration.'
    ],
    vids: [['vanbiezen', 'gear ratio torque'], ['philslab', 'motor sizing gear ratio inertia'], ['oct', 'gear ratio torque speed']]
  });

  L('mt-start', {
    what: 'An induction motor started across the line draws several times its full-load current for a few seconds. That inrush pulls down the bus voltage. This tool gives the starting kVA and a first estimate of the dip.',
    how: [
      'Starting current = full-load current × locked-rotor multiple. Example (defaults): 65 × 6 = 390 A.',
      'Starting apparent power: S<sub>start</sub> = √3·V·I = √3(480)(390) = 324 kVA.',
      'Dip ≈ S<sub>start</sub>/(S<sub>start</sub> + S<sub>sc</sub>) = 324/(324 + 10,000) = 3.1%.',
      'Bus voltage during the start is about 480(1 − 0.031) = 465 V.',
      'A reduced-voltage starter lowers the starting current by the percentage you enter.'
    ],
    why: 'At standstill the slip is 1, so the rotor branch impedance is small and the motor looks like a low impedance. The supply and the motor then form a voltage divider. Expressing each as a short-circuit kVA at rated voltage turns that divider into the ratio above. It is a first estimate because it treats both impedances as having the same angle.',
    watch: [
      'Using running kVA instead of locked-rotor kVA.',
      'Using the utility fault level at the service when the motor is fed through a small transformer. Use the short-circuit power at the motor bus.',
      'Forgetting that reduced-voltage starting also cuts starting torque.'
    ],
    vids: [['mindset', 'motor starting current inrush'], ['electricianu', 'motor inrush current'], ['kanumuri', 'starting of induction motor']]
  });

  // ---- Wiring and PCB ----

  L('wp-awg', {
    what: 'American Wire Gauge numbers follow a geometric series, so diameter can be computed from the gauge number. From the diameter you get area and resistance. This tool does that for copper or aluminum at any temperature.',
    how: [
      'Diameter: d = 0.005 in × 92<sup>(36 − n)/39</sup>. Example (defaults): 12 AWG gives 0.005 × 92<sup>24/39</sup> = 0.0808 in, or 2.05 mm.',
      'Area: A = πd²/4 = 3.31 mm².',
      'Resistivity at temperature: ρ(T) = ρ₂₀[1 + α(T − 20)].',
      'Resistance: R = ρ·L/A. For copper at 20°C that is 5.21 Ω/km, so 30 m is 0.156 Ω.'
    ],
    why: 'The gauge was defined with 36 AWG at 0.005 in and 4/0 at 0.46 in, with 39 equal ratio steps between. The ratio of the two diameters is 92, which gives the formula. Each step changes the diameter by about 12%, so three gauge numbers roughly halve or double the area and the resistance. Resistance rises with temperature because metal atoms scatter electrons more as they vibrate.',
    watch: [
      'Forgetting that a larger gauge number is a smaller wire.',
      'Using n = 1, 2, 3, 4 for 1/0 to 4/0. They are 0, −1, −2, −3.',
      'Using the 20°C resistance for a wire that runs hot.',
      'Counting only one conductor when the current goes out and back.'
    ],
    vids: [['electricianu', 'wire gauge AWG explained'], ['oct', 'resistivity and resistance of wire'], ['mindset', 'wire gauge']]
  });

  L('wp-awg-table', {
    what: 'This table lists diameter, area, and resistance per length for 4/0 through 40 AWG in copper and aluminum. It is computed from the gauge formula for solid wire at 20°C. Use it to pick a size or to look up resistance for a voltage drop check.',
    how: [
      'Find the row for the gauge. Read the diameter and area in metric or in inches and circular mils.',
      'Read the resistance per km or per 1000 ft and multiply by your length. For a two-wire run, use twice the one-way length.',
      'To choose a size from a resistance limit, go down the table until the resistance is at or below what you need.',
      'For another temperature, multiply by 1 + α(T − 20), with α about 0.0039 per °C for copper.'
    ],
    why: 'Diameters follow a fixed ratio from one gauge to the next, so area and resistance change by a fixed ratio too: about a factor of 2 every three sizes and 10 every ten sizes. Aluminum has higher resistivity than copper, so the same gauge has roughly 1.6 times the resistance. Published tables can differ slightly because of rounding and stranding.',
    watch: [
      'Reading the table backward. 4/0 is the largest wire and 40 the smallest.',
      'Using this table as an ampacity table. Resistance does not tell you the allowed current.',
      'Confusing circular mils with square mils. One circular mil is the area of a 1 mil diameter circle.'
    ],
    vids: [['electricianu', 'wire sizes AWG chart'], ['mindset', 'wire gauge'], ['davegordon', 'circular mils wire size']]
  });

  L('wp-vdrop', {
    what: 'Every wire run loses some voltage across its own resistance. This tool finds that drop in volts and percent, and the power lost as heat, for DC, single-phase, and three-phase circuits. Long runs are often sized by voltage drop instead of ampacity.',
    how: [
      'Find the resistance of one conductor: R = ρ(T)·L/A, with L the one-way length.',
      'Example (defaults): 15 m of 12 AWG copper at 75°C is 0.0950 Ω.',
      'Two-wire circuits: V<sub>drop</sub> = 2·I·R = 2(15)(0.0950) = 2.85 V. Three-phase: √3·I·R.',
      'Percent drop = 2.85/120 = 2.38%. Voltage at the load is 117.15 V.',
      'Power lost = V<sub>drop</sub>·I = 42.8 W. For AC with reactance, replace R by R·cos θ + X·sin θ.'
    ],
    why: 'It is Ohm’s law applied to the wire. In a two-wire circuit the current flows out and back, so the drop appears twice. In balanced three-phase there is no return current, and the line-to-line drop is √3 times the drop in one conductor. The R·cos θ + X·sin θ form keeps only the part of the drop in phase with the load voltage, which is accurate when the drop is small.',
    watch: [
      'Using the one-way length without the factor of 2 for two-wire circuits.',
      'Using 2 instead of √3 for three-phase.',
      'Using 20°C resistance for a loaded conductor. Warm wire has more resistance.',
      'Ignoring reactance on large conductors, where it can exceed the resistance.'
    ],
    vids: [['electricianu', 'voltage drop calculation'], ['davegordon', 'voltage drop calculation'], ['mindset', 'voltage drop explained']]
  });

  L('wp-minsize', {
    what: 'This turns the voltage drop formula around: given the current, length, and allowed drop, it finds the smallest conductor area and the next standard AWG size. It is handy for low-voltage DC runs, where a small drop in volts is a large percentage.',
    how: [
      'Allowed drop in volts = percent × source voltage. Example (defaults): 3% of 12 V is 0.36 V.',
      'Minimum area: A = k·ρ·L·I/V<sub>drop</sub>, with k = 2 for two-wire and √3 for three-phase.',
      'Here A = 2(1.724×10⁻⁸)(5)(10)/0.36 = 4.79 mm².',
      'Pick the next standard size at or above that: 10 AWG, 5.26 mm².',
      'Check the actual drop with that size: 0.328 V, or 2.73%.'
    ],
    why: 'Voltage drop is I times the round-trip resistance, and resistance is ρL/A, so solving for A is one step of algebra. The answer rarely lands on a standard size, so you round up, which is why the actual drop comes out below the limit. The tool considers resistance only, so it suits DC and small AC conductors.',
    watch: [
      'Stopping at voltage drop. The wire must also have enough ampacity for the current.',
      'Rounding down to the nearest size.',
      'Using the round-trip length and also the factor of 2.',
      'Applying a percent limit to the wrong voltage, such as 120 V for a 12 V circuit.'
    ],
    vids: [['electricianu', 'wire size for voltage drop'], ['davegordon', 'sizing conductors for voltage drop'], ['greatscott', 'wire gauge current']]
  });

  L('wp-ampacity', {
    what: 'Ampacity is the current a conductor can carry continuously without its insulation exceeding its temperature rating. This tool looks up NEC Table 310.16 values for copper and aluminum at 60, 75, and 90°C. The table values on the page were entered from memory, so confirm them against the code book.',
    how: [
      'Choose the conductor material and size.',
      'Choose the temperature column. It is limited by the insulation and by the terminals, which are usually rated 60°C or 75°C (110.14(C)).',
      'Read the ampacity. Example (defaults): 12 AWG copper at 75°C is 25 A, so an 18 A load is 72% of it.',
      'For 14, 12, and 10 AWG, also apply the overcurrent limit in 240.4(D): 15, 20, and 30 A for copper. The 12 AWG wire here is limited to a 20 A device.'
    ],
    why: 'Current heats the wire by I²R, and the heat must escape through the insulation to the surroundings. The ampacity is the current at which the conductor settles at the insulation’s rated temperature under the table’s conditions. Higher-rated insulation can run hotter, so it gets a higher number. Bigger wire has less resistance and more surface, so it carries more, but not in proportion to area.',
    watch: [
      'Using the 90°C column because the wire is THHN when the terminals are rated 75°C.',
      'Putting a 25 A breaker on 12 AWG copper because the table says 25 A. The small conductor rule caps it at 20 A.',
      'Skipping the corrections for hot ambient or many conductors in one raceway. This tool does not apply them.',
      'Treating this lookup as a substitute for the adopted code.'
    ],
    vids: [['electricianu', 'NEC 310.16 ampacity table'], ['davegordon', 'conductor ampacity 310.16'], ['electricianu', 'terminal temperature rating 110.14']]
  });

  L('wp-breaker', {
    what: 'A load that runs for three hours or more is a continuous load, and the overcurrent device must be rated for 125% of it. This tool applies that rule and picks the next standard breaker or fuse size.',
    how: [
      'Separate the load into continuous and non-continuous parts.',
      'Minimum rating = 1.25 × continuous + 1.00 × non-continuous.',
      'Example (defaults): 1.25(32) + 10 = 50 A.',
      'Choose the next standard rating at or above that, here 50 A.',
      'The conductor needs at least that same ampacity before any correction factors.'
    ],
    why: 'Standard breakers are tested in open air, but in a panel they sit beside other warm devices. Held at full rating for hours, they can overheat and trip early. Limiting the continuous part to 80% of the rating, which is the same as sizing at 125%, leaves the margin. The page cites NEC 210.20(A) and 215.3 for the rule.',
    watch: [
      'Applying 125% to the whole load when part is non-continuous.',
      'Multiplying by 0.8 where you should multiply by 1.25, or the reverse.',
      'Sizing the breaker and forgetting the conductor must match it.',
      'Applying this rule to motors, which have their own sizing rules.'
    ],
    vids: [['electricianu', 'continuous load 125 percent'], ['davegordon', 'breaker sizing continuous load'], ['electricianu', '80 percent breaker rule']]
  });

  L('wp-wire-r', {
    what: 'The resistance of a round wire follows from its material, length, and diameter. This tool computes it for common metals or a custom resistivity, along with the voltage drop and heat at a given current. It is useful for heating elements, shunts, and long sensor leads.',
    how: [
      'Area: A = πd²/4. Example (defaults): 1 mm diameter gives 0.785 mm².',
      'Adjust resistivity for temperature: ρ(T) = ρ₂₀[1 + α(T − 20)].',
      'R = ρ·L/A = (1.724×10⁻⁸)(10)/(0.785×10⁻⁶) = 0.2195 Ω.',
      'At 5 A: V = I·R = 1.10 V and P = I²·R = 5.49 W.',
      'Current density is I/A = 6.37 A/mm², a quick check on heating.'
    ],
    why: 'Electrons lose energy in collisions as they drift through the metal. A longer wire means more collisions in series, and a larger cross-section gives more parallel paths, so resistance is proportional to L/A. Resistivity is the material’s own contribution. In metals it rises roughly linearly with temperature over ordinary ranges.',
    watch: [
      'Using diameter where the formula needs radius, or forgetting to square it.',
      'Leaving the area in mm² with resistivity in Ω·m. Convert to m².',
      'Ignoring temperature for a heating element, where it changes the resistance during warm-up.'
    ],
    vids: [['oct', 'resistivity and resistance'], ['vanbiezen', 'resistivity of a wire'], ['khan', 'resistivity and conductivity']]
  });

  L('wp-fusing', {
    what: 'Fusing current is the current that melts a wire. Preece’s formula estimates it for steady current in free air, and Onderdonk’s for a short pulse. They are used to judge fuse wire, bond wires, and how a conductor survives a fault.',
    how: [
      'Get the wire diameter. Example (defaults): 24 AWG is 0.511 mm.',
      'Preece: I = 80·d<sup>3/2</sup> with d in mm = 80(0.511)<sup>1.5</sup> = 29.2 A.',
      'Onderdonk: I = A·√{log₁₀[(T<sub>m</sub> − T<sub>a</sub>)/(234 + T<sub>a</sub>) + 1]/(33·t)}, with A in circular mils and t in seconds.',
      'For 404 circular mils, 1 s, and 25°C ambient, the result is 59.1 A.',
      'Shorter pulses allow more current, in proportion to 1/√t.'
    ],
    why: 'In steady state, heat made in the wire, which grows with I² and falls with area, must equal heat lost from the surface, which grows with diameter. Balancing the two at the melting point gives current proportional to d<sup>3/2</sup>. For a short pulse there is no time to lose heat, so all the I²R·t energy goes into raising the copper to its melting point. That makes I²·t a constant for a given area.',
    watch: [
      'Treating fusing current as a safe working current. Insulation fails far below it.',
      'Using Onderdonk for long durations, where heat loss matters and it underestimates what the wire survives.',
      'Entering area in mm² where the formula needs circular mils.',
      'Applying these copper formulas to other metals.'
    ],
    vids: [['eevblog', 'fuse wire fusing current'], ['electroboom', 'fuse'], ['greatscott', 'fuse']]
  });

  L('wp-trace', {
    what: 'A PCB trace heats up as it carries current. This tool uses the curve fit to the IPC-2221 charts to find the trace width for a current and allowed temperature rise, or the current a given trace can carry.',
    how: [
      'Pick the constant: k = 0.048 for external layers, 0.024 for internal.',
      'Solve I = k·ΔT<sup>0.44</sup>·A<sup>0.725</sup> for the area in square mils: A = [I/(k·ΔT<sup>0.44</sup>)]<sup>1/0.725</sup>.',
      'Example (defaults): 1 A, 10°C rise, external. A = [1/(0.048 × 10<sup>0.44</sup>)]<sup>1.379</sup> = 16.3 mil².',
      'Divide by copper thickness, 1.378 mil for 1 oz: width = 11.8 mil, or 0.30 mm.',
      'Check the resistance and voltage drop of the finished trace, which often matter more than heating.'
    ],
    why: 'The formula is an empirical fit to measured charts, not a derivation. Its shape makes sense: more cross-section means less resistance and more surface, so current capacity grows with area, but less than in proportion. Internal traces are surrounded by board material that conducts heat poorly compared with moving air, so the standard gives them half the constant.',
    watch: [
      'Using mm² in a formula that expects square mils.',
      'Using the external constant for an inner layer.',
      'Forgetting copper weight. Half-ounce copper needs twice the width.',
      'Sizing only for temperature on a long, low-voltage trace where voltage drop is the real limit.'
    ],
    vids: [['feranec', 'PCB trace width current'], ['philslab', 'PCB trace width current'], ['eevblog', 'PCB trace current capacity']]
  });

  L('wp-trace-r', {
    what: 'A copper trace is a thin, flat resistor. This tool finds its resistance, voltage drop, and heating from width, length, copper weight, and temperature. You need it for power traces, current-sense layouts, and ground return paths.',
    how: [
      'Copper thickness: 35 µm per oz/ft².',
      'Sheet resistance: R<sub>sheet</sub> = ρ/t = 1.724×10⁻⁸/35×10⁻⁶ = 0.493 mΩ per square at 20°C.',
      'Count squares: length/width. Example (defaults): 100 mm/0.254 mm = 394 squares.',
      'R = R<sub>sheet</sub> × squares = 0.000493 × 394 = 0.194 Ω.',
      'At 1 A the drop is 0.194 V and the heat is 0.194 W.'
    ],
    why: 'R = ρL/(W·t) can be regrouped as (ρ/t)(L/W). The first factor depends only on the copper layer and the second only on the trace shape. Any square of the same copper, large or small, has the same resistance, because doubling its length and width cancels. That lets you estimate resistance by counting squares on a layout.',
    watch: [
      'Mixing mils and millimetres in length and width. The ratio needs matching units.',
      'Assuming finished copper equals the base weight. Plating adds thickness on outer layers.',
      'Ignoring the temperature rise. Copper gains about 0.4% resistance per °C.'
    ],
    vids: [['philslab', 'PCB trace resistance'], ['feranec', 'PCB trace resistance voltage drop'], ['eevblog', 'PCB trace resistance']]
  });

  L('wp-via', {
    what: 'A plated via is a short copper tube through the board. This tool finds its resistance and a rough current rating by applying the IPC-2221 trace relation to the barrel cross-section. Use it to decide how many vias a power path needs.',
    how: [
      'Barrel area: A = π(d + t)·t, with d the finished hole and t the plating. Example (defaults): π(0.3 + 0.025)(0.025) = 0.0255 mm².',
      'Resistance: R = ρ·h/A. For a 1.6 mm board this is about 1.1 mΩ at the operating temperature.',
      'Current estimate: I ≈ 0.048·ΔT<sup>0.44</sup>·A<sup>0.725</sup> with A in mil². Here A = 39.6 mil² and I = 1.9 A for a 10°C rise.',
      'Vias needed = total current / rating, rounded up: 3/1.9 gives 2.'
    ],
    why: 'The current flows through a ring of plated copper, so the cross-section is the circumference at mid-plating times the plating thickness. The current rating borrows the external-trace fit, treating the barrel as a trace of the same area. That is an approximation: a via is short and well connected to copper planes, so real vias often carry more.',
    watch: [
      'Using the drilled hole size instead of the finished hole size.',
      'Using the pad diameter in the area. Only the plating conducts.',
      'Assuming parallel vias share current equally. The ones nearest the source carry more.',
      'Reading the rating as a hard limit. It is an estimate.'
    ],
    vids: [['feranec', 'via current capacity'], ['philslab', 'PCB via current'], ['eevblog', 'PCB via current']]
  });

  L('wp-copper', {
    what: 'PCB copper is specified by weight: ounces of copper spread over one square foot. This tool converts weight to thickness and back and gives the sheet resistance. You need the thickness for trace resistance, current capacity, and impedance.',
    how: [
      'Multiply ounces by 35 µm (1.378 mil). Example (defaults): 1 oz/ft² is 35 µm.',
      'To go back, divide the thickness in µm by 35.',
      'Sheet resistance: R<sub>sheet</sub> = ρ/t = 0.493 mΩ per square for 1 oz copper at 20°C.',
      'Halve the sheet resistance for 2 oz and double it for ½ oz.'
    ],
    why: 'Weight per area divided by density is thickness. One ounce over a square foot of copper works out to about 35 µm, the nominal figure this tool uses. Thicker copper has proportionally more cross-section for the same width, so sheet resistance is inversely proportional to weight.',
    watch: [
      'Treating the nominal thickness as exact. Finished thickness varies with plating and processing.',
      'Assuming inner and outer layers have the same finished thickness for the same base weight.',
      'Confusing mils with millimetres. 1.378 mil is 0.035 mm.'
    ],
    vids: [['feranec', 'PCB copper thickness oz'], ['philslab', 'PCB copper weight'], ['eevblog', 'PCB copper weight thickness']]
  });
})();
