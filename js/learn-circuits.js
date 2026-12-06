// Lessons for the tools in tools-circuits.js.
(function () {
  'use strict';
  const L = EE.learn;

  L('ohm', {
    what: 'Ohm’s law ties together the voltage across a resistor, the current through it, and its resistance. The power law tells you how much heat the part must shed. Know any two of V, I, R, and P and you can find the other two. You use it in almost every circuit problem, usually without noticing.',
    how: [
      'Write down the two quantities you know and mark the polarity of V and the direction of I on the part.',
      'Pick the form that has only one unknown: V = I·R, I = V/R, or R = V/I.',
      'Example (defaults): 12 V across a part carrying 0.02 A gives R = 12/0.02 = 600 Ω.',
      'Get power from whichever form uses what you know: P = V·I = 12 × 0.02 = 0.24 W. The forms I²R and V²/R give the same number.',
      'Compare P with the part’s power rating and leave margin.'
    ],
    why: 'In a resistor, charge carriers lose energy in collisions at a rate that grows in step with the push on them, so current is proportional to voltage. Voltage is energy per charge and current is charge per second, so their product is energy per second, which is power. Substituting V = I·R into P = V·I gives the other two power forms.',
    watch: [
      'Using the supply voltage instead of the voltage across the part you are solving for.',
      'Dropping a prefix: 20 mA is 0.02 A, and 4.7 kΩ is 4700 Ω.',
      'Applying V = I·R to a diode, LED, or other part that is not a plain resistance.',
      'With AC, mixing peak and RMS values. Power formulas need RMS.'
    ],
    vids: [['oct', 'ohm’s law'], ['vanbiezen', 'ohm’s law power resistor'], ['mindset', 'ohms law explained']]
  });

  L('res-combo', {
    what: 'Parts in series carry the same current. Parts in parallel share the same voltage. Replacing a group with one equivalent part is the first step in simplifying most circuits. The rules for capacitors are the mirror image of the rules for resistors and inductors.',
    how: [
      'Decide whether the parts are in series (one path, same current) or parallel (same two nodes, same voltage).',
      'Resistors and inductors: series values add. In parallel, add the reciprocals and take the reciprocal of the sum.',
      'Capacitors: parallel values add. In series, use the reciprocal rule.',
      'Example (defaults): 100, 220, and 470 Ω in series give 790 Ω. In parallel, 1/100 + 1/220 + 1/470 = 0.016673, so the equivalent is 59.98 Ω.',
      'Check: a parallel result is always smaller than the smallest part.'
    ],
    why: 'In series the same current flows through each resistor, so the voltages I·R add and the total behaves like the sum of the resistances. In parallel the same voltage drives each branch, so the currents V/R add, which means conductances add. Capacitors store charge Q = C·V: in parallel the charges add at one voltage, and in series the voltages add at one charge, which swaps the two rules.',
    watch: [
      'Using the resistor rules for capacitors.',
      'Calling two parts parallel when they share only one node.',
      'Forgetting the last reciprocal in the parallel formula.',
      'Adding inductors that are magnetically coupled. The simple rule assumes no coupling.'
    ],
    vids: [['oct', 'series and parallel resistors'], ['vanbiezen', 'equivalent resistance'], ['e4f', 'equivalent resistance circuit']]
  });

  L('divider', {
    what: 'Two resistors in series split a voltage in proportion to their resistances. A divider sets a reference level, scales a signal down for an ADC, or biases a transistor. A load on the output sits in parallel with the bottom resistor and pulls the output down.',
    how: [
      'With no load, the same current flows in both resistors: I = Vin / (R₁ + R₂).',
      'The output is the drop across the bottom resistor: Vout = Vin·R₂ / (R₁ + R₂).',
      'Example (defaults): 12 V, R₁ = 10 kΩ, R₂ = 4.7 kΩ gives Vout = 12 × 4700/14700 = 3.84 V and I = 0.816 mA.',
      'With a load, first replace R₂ by R₂ in parallel with RL, then use the same formula.',
      'To judge loading quickly, compare the load with the Thevenin resistance R₁ ∥ R₂, here 3.2 kΩ.'
    ],
    why: 'The series current is set by the total resistance, and each resistor drops I·R, so each gets a share of the voltage equal to its share of the resistance. Seen from the output, the divider is a Thevenin source of voltage Vin·R₂/(R₁ + R₂) behind R₁ ∥ R₂. Any load current flows through that resistance and lowers the output.',
    watch: [
      'Putting R₁ on top of the fraction. The output is across R₂, so R₂ goes on top.',
      'Ignoring the load. A load equal to R₁ ∥ R₂ halves the unloaded output.',
      'Using a divider as a power supply. The output moves whenever the load current changes.'
    ],
    vids: [['oct', 'voltage divider circuit'], ['aae', 'voltage divider rule'], ['eevblog', 'voltage divider']]
  });

  L('divider-design', {
    what: 'This runs the divider in reverse: you know the input, the output you want, and how much current you are willing to spend. It gives the two resistor values. You do this whenever you need a reference level or must scale a signal.',
    how: [
      'Choose the divider current. Make it at least ten times the load current so the load barely shifts the output.',
      'The bottom resistor drops the output voltage: R₂ = Vout / I.',
      'The top resistor drops the rest: R₁ = (Vin − Vout) / I.',
      'Example (defaults): 5 V down to 3.3 V at 1 mA gives R₂ = 3.3/0.001 = 3300 Ω and R₁ = 1.7/0.001 = 1700 Ω.',
      'Round to standard values and recompute Vout with the divider formula to see the error.'
    ],
    why: 'The same current flows in both resistors when no load is attached, so Ohm’s law applied to each resistor gives its value directly. The current you pick is a trade: more current makes the output stiffer against loading but wastes power, here 5 V × 1 mA = 5 mW.',
    watch: [
      'Picking megohm values to save power and then loading the divider with an ADC or meter that draws comparable current.',
      'Forgetting that resistor tolerance moves the output. Two 5% parts can shift the ratio by several percent.',
      'Rounding both resistors the same direction without rechecking the ratio.'
    ],
    vids: [['oct', 'voltage divider circuit'], ['circuitbread', 'voltage divider'], ['greatscott', 'voltage divider']]
  });

  L('current-divider', {
    what: 'A current entering a parallel group splits between the branches. The branch with the least resistance carries the most. You use this to find branch currents without solving for the node voltage first, and to size shunts.',
    how: [
      'Turn each resistance into a conductance, G = 1/R.',
      'Each branch takes the share Gk / ΣG of the total current.',
      'Example (defaults): 0.1 A into 100, 220, and 470 Ω. ΣG = 0.016673 S, so the 100 Ω branch carries 0.1 × 0.01/0.016673 = 0.060 A.',
      'The same way, the 220 Ω branch carries 0.027 A and the 470 Ω branch 0.013 A.',
      'Check that the branch currents add back to the total. For two branches the shortcut is I₁ = I·R₂ / (R₁ + R₂).'
    ],
    why: 'Parallel branches share one voltage, V = I·Req. Each branch current is that voltage divided by its own resistance, so current is proportional to conductance. The two-branch shortcut is the same statement with the algebra done, which is why the opposite resistor appears on top.',
    watch: [
      'Putting the branch’s own resistor on top in the two-branch formula. It is the other one.',
      'Using the two-branch shortcut on three or more branches.',
      'Applying it to parts that are not truly in parallel.'
    ],
    vids: [['oct', 'current divider circuit'], ['aae', 'current divider rule'], ['vanbiezen', 'current divider']]
  });

  L('wye-delta', {
    what: 'Three resistors joined in a triangle (delta, or π) can be swapped for three joined at a common point (wye, or T) with no change seen from the three terminals. The swap unlocks bridge circuits that have no series or parallel pairs. It also relates the two ways of connecting three-phase loads.',
    how: [
      'Label the three terminals a, b, c and identify which form you have.',
      'Delta to wye: each wye resistor is the product of the two delta resistors touching that terminal, divided by the sum of all three.',
      'Example (defaults): Rab = 30, Rbc = 60, Rca = 90 Ω, sum 180. Ra = 30 × 90/180 = 15 Ω, Rb = 30 × 60/180 = 10 Ω, Rc = 60 × 90/180 = 30 Ω.',
      'Wye to delta: N = RaRb + RbRc + RcRa. Each delta resistor is N divided by the wye resistor at the opposite terminal.',
      'Redraw the circuit with the new form, then finish with series and parallel steps.'
    ],
    why: 'Two networks are equivalent if the resistance measured between every pair of terminals matches. Writing that condition for the three pairs gives three equations, and solving them gives the conversion formulas. Nothing outside the three terminals can tell the two forms apart.',
    watch: [
      'Pairing the wrong resistors. The wye resistor at a uses the two delta resistors that touch a.',
      'Losing track of the terminals when you redraw. Keep the labels on the diagram.',
      'Forgetting the balanced case shortcut: equal resistors give R(wye) = R(delta)/3.'
    ],
    vids: [['oct', 'delta to wye conversion'], ['aae', 'star delta transformation'], ['vanbiezen', 'delta wye transformation']]
  });

  L('thevenin', {
    what: 'Any network of sources and resistors, seen from two terminals, acts like one voltage source in series with one resistor (Thevenin) or one current source in parallel with the same resistor (Norton). The equivalent lets you swap loads without solving the whole circuit again. It also tells you the most power the source can deliver.',
    how: [
      'Remove the load and find the open-circuit voltage. That is Vth.',
      'Find Rth: turn off independent sources (short voltage sources, open current sources) and find the resistance between the terminals, or use Rth = Voc / Isc.',
      'The Norton current is IN = Vth / Rth. Example (defaults): 10 V and 100 Ω give IN = 0.1 A.',
      'Reattach the load. I = Vth / (Rth + RL) = 10/320 = 31.25 mA, and the load voltage is 6.875 V.',
      'Maximum power goes to a load equal to Rth: Pmax = Vth²/(4Rth) = 100/400 = 0.25 W.'
    ],
    why: 'A linear circuit has a straight-line relation between terminal voltage and terminal current. A straight line needs only two numbers, its intercept (Voc) and its slope (Rth), and a source with a series resistor produces exactly that line. Load power is zero for a short and for an open, and it peaks in between where RL = Rth.',
    watch: [
      'Turning off dependent sources when finding Rth. Leave them on and use a test source or Voc / Isc.',
      'Reading maximum power transfer as maximum efficiency. At RL = Rth half the power is lost in Rth.',
      'Including the load when you compute Vth or Rth.'
    ],
    vids: [['oct', 'thevenin’s theorem'], ['aae', 'thevenin theorem norton theorem'], ['e4f', 'thevenin equivalent circuit']]
  });

  L('dc-solver', {
    what: 'Nodal analysis finds every node voltage in a circuit by writing Kirchhoff’s current law at each node. It works on any circuit, including ones that will not reduce by series and parallel steps. This tool builds and solves those equations from a netlist, the same way SPICE does.',
    how: [
      'Pick a ground node and number the other nodes.',
      'At each unknown node write: the sum of currents leaving through resistors, (Vn − Vneighbor)/R, equals the source current entering.',
      'A voltage source to ground fixes its node. In the default netlist V(1) = 12 V.',
      'Example: node 2 gives (V₂ − 12)/1k + V₂/2.2k + (V₂ − V₃)/470 = 0, and node 3 gives (V₃ − V₂)/470 + V₃/1k = 2 mA.',
      'Solve the two equations: V₂ = 6.26 V and V₃ = 4.90 V. Branch currents follow from Ohm’s law.'
    ],
    why: 'Charge cannot pile up at a node, so the currents there sum to zero. Writing each resistor current in terms of node voltages turns that statement into linear equations with the node voltages as unknowns. The tool uses modified nodal analysis, which adds one extra unknown, the source current, for each voltage source so that floating sources are handled too.',
    watch: [
      'Sign errors. Pick one convention, such as currents leaving the node are positive, and hold to it.',
      'Forgetting a ground. Every circuit needs a node 0.',
      'Getting a current source backwards. In the netlist, current flows through the source from the first node to the second.',
      'Leaving a node connected to only one element, which makes the equations unsolvable.'
    ],
    vids: [['oct', 'node voltage method'], ['e4f', 'nodal analysis'], ['aae', 'nodal analysis']]
  });

  L('rc-rl', {
    what: 'A capacitor’s voltage and an inductor’s current cannot jump. After a switch closes they move toward their final value along an exponential curve. The time constant τ sets the pace. You need this for timing circuits, debouncing, rise times, and relay coils.',
    how: [
      'Find the time constant: τ = R·C for an RC circuit, τ = L/R for an RL circuit. R is the resistance the capacitor or inductor sees.',
      'Find the initial value x₀ (just before the switch) and the final value x∞ (after a long time, with C open or L shorted).',
      'Write x(t) = x∞ + (x₀ − x∞)·e^(−t/τ).',
      'Example (defaults): 10 kΩ and 1 µF give τ = 10 ms. Charging from 0 toward 5 V, at t = 10 ms the voltage is 5(1 − e⁻¹) = 3.16 V, which is 63% of the way.',
      'To find when a level is reached, solve for t: t = −τ·ln[(x − x∞)/(x₀ − x∞)]. Reaching 3.3 V takes 10.8 ms.'
    ],
    why: 'The capacitor current is C·dv/dt and it must flow through R, so the rate of change of voltage is proportional to how far the voltage still has to go. A quantity whose rate of change is proportional to its remaining distance decays exponentially. After one τ, 37% of the gap is left, and after about five τ the change is essentially complete.',
    watch: [
      'Using the wrong R. It is the Thevenin resistance seen from the capacitor or inductor terminals.',
      'Writing L·R instead of L/R for the RL time constant.',
      'Assuming the capacitor is fully charged after one time constant. It is at 63%.',
      'Treating a capacitor voltage or inductor current as if it could change instantly at the switch.'
    ],
    vids: [['oct', 'RC circuits time constant'], ['aae', 'RC RL transient analysis'], ['vanbiezen', 'RC circuit charging capacitor']]
  });

  L('rlc-step', {
    what: 'A circuit with both an inductor and a capacitor can ring. This tool tells you whether a series or parallel RLC circuit rings (underdamped), returns as fast as possible without ringing (critically damped), or creeps (overdamped). It matters for snubbers, filters, and overshoot on switched signals.',
    how: [
      'Compute the natural frequency ω₀ = 1/√(LC).',
      'Compute the neper frequency: α = R/(2L) for series, α = 1/(2RC) for parallel.',
      'Compare them with the damping ratio ζ = α/ω₀. Below 1 is underdamped, 1 is critical, above 1 is overdamped.',
      'Example (series defaults): 100 Ω, 10 mH, 0.1 µF give ω₀ = 31,623 rad/s, α = 5000 1/s, and ζ = 0.158. It rings.',
      'The roots are s = −α ± √(α² − ω₀²). Here they are −5000 ± j31,225, so the ringing frequency is 31,225 rad/s (4.97 kHz) and the overshoot is about 60%.'
    ],
    why: 'Kirchhoff’s law for the loop gives a second-order differential equation, and its characteristic equation is s² + 2αs + ω₀² = 0. Energy sloshes between the inductor and the capacitor at ω₀ while the resistor drains it at a rate set by α. If the drain is slow compared with the sloshing, the roots are complex and you see a decaying sine.',
    watch: [
      'Using the series formula for α in a parallel circuit. Raising R damps a series circuit and undamps a parallel one.',
      'Confusing ω₀ in rad/s with f₀ in Hz. Divide by 2π.',
      'Expecting the circuit to ring at ω₀. It rings at the lower damped frequency ωd = √(ω₀² − α²).'
    ],
    vids: [['oct', 'RLC circuit'], ['aae', 'RLC circuit transient response'], ['mitocw', 'second order circuits underdamped']]
  });

  L('led', {
    what: 'An LED holds a nearly fixed forward voltage once it conducts, so it will draw as much current as the supply allows unless something limits it. A series resistor sets the current. This is the simplest design calculation in electronics and one of the most used.',
    how: [
      'Look up the forward voltage Vf and the current you want from the datasheet.',
      'The resistor drops whatever the LEDs do not: VR = Vs − n·Vf.',
      'Divide by the current: R = VR / I. Example (defaults): (5 − 2)/0.02 = 150 Ω.',
      'Find the resistor’s power: P = VR·I = 3 × 0.02 = 0.06 W. Pick a rating with about twice that, so 1/8 W or more.',
      'Round R up to the next standard value so the current stays at or below the target.'
    ],
    why: 'A diode’s current rises very steeply with voltage, so its voltage barely moves over the useful current range. The resistor absorbs the rest of the supply voltage and Ohm’s law on the resistor fixes the current. The power lost in the resistor is why efficiency is only 40% in the example.',
    watch: [
      'Dividing the full supply voltage by the current and forgetting to subtract Vf.',
      'Stacking so many LEDs that n·Vf is at or above the supply. Nothing is left for the resistor.',
      'Leaving too little voltage across the resistor. Small changes in Vf or supply then swing the current a lot.',
      'Putting LEDs directly in parallel on one resistor. They do not share current evenly.'
    ],
    vids: [['greatscott', 'LED resistor'], ['oct', 'LED circuit resistor'], ['circuitbread', 'LED current limiting resistor']]
  });

  L('wheatstone', {
    what: 'A Wheatstone bridge is two voltage dividers fed from the same source, with the output taken between their midpoints. It turns a small resistance change into a voltage that sits near zero, which is easy to amplify. Strain gauges, load cells, RTDs, and pressure sensors are read this way.',
    how: [
      'Treat each side as a voltage divider and find its midpoint voltage.',
      'Example (defaults): 10 V, left side 1000/1000 Ω gives 5 V. Right side 1000 Ω over 1010 Ω gives 10 × 1010/2010 = 5.0249 V.',
      'The bridge output is the difference: 5.0249 − 5 = 24.9 mV.',
      'The bridge is balanced (zero output) when R₁/R₂ = R₃/R₄. Here that needs R₄ = 1000 Ω.',
      'At balance you can find an unknown resistor from the other three: R₄ = R₂·R₃ / R₁.'
    ],
    why: 'When both dividers have the same ratio their midpoints are at the same voltage, so the difference is zero no matter what the supply does. A small change in one arm unbalances the ratios and the difference grows nearly in proportion to it. Measuring a difference from zero is far more sensitive than measuring a small change on top of a large voltage.',
    watch: [
      'Mislabeling the arms. The balance condition depends on which resistors share a side.',
      'Assuming the output is exactly linear in the resistance change. It is only approximately linear for small changes.',
      'Loading the output with a low-resistance meter. The formula assumes no current is drawn from the midpoints.'
    ],
    vids: [['oct', 'wheatstone bridge circuit'], ['aae', 'wheatstone bridge'], ['vanbiezen', 'wheatstone bridge']]
  });

  L('energy-store', {
    what: 'A capacitor stores energy in its electric field and an inductor stores it in its magnetic field. The stored energy tells you how long a capacitor can hold up a supply, how hard a relay coil kicks back, and how big the parts in a switching converter must be.',
    how: [
      'Capacitor: W = ½·C·V². Example (defaults): 100 µF at 12 V stores ½ × 0.0001 × 144 = 7.2 mJ.',
      'The charge on the capacitor is Q = C·V = 1.2 mC.',
      'Inductor: W = ½·L·I². Example: 10 mH carrying 2 A stores ½ × 0.01 × 4 = 20 mJ.',
      'The inductor’s flux linkage is λ = L·I = 0.02 Wb-turns.',
      'To find usable energy between two voltages, subtract: ½·C·(V₁² − V₂²).'
    ],
    why: 'Power into a capacitor is v·i = v·C·dv/dt. Integrating that from zero up to V gives ½CV². The half appears because the early charge is moved in against a low voltage and only the last bit against the full voltage. The inductor result follows the same way from v = L·di/dt.',
    watch: [
      'Forgetting to square the voltage or current.',
      'Assuming all the stored energy is usable. A circuit usually stops working before the capacitor reaches zero volts.',
      'Opening an inductor circuit with no path for the current. The stored energy forces a voltage spike.'
    ],
    vids: [['oct', 'energy stored in a capacitor'], ['vanbiezen', 'energy stored in an inductor'], ['khan', 'energy of a capacitor']]
  });
})();
