// Lessons for the tools in tools-control-em.js (control systems and electromagnetics).
(function () {
  'use strict';
  const L = EE.learn;

  // ================= Control systems =================

  L('ct-second-order', {
    what: 'Many control loops, RLC circuits, and mass-spring-damper systems behave like the standard second-order system. Two numbers describe it: the damping ratio ζ (how fast oscillation dies out) and the natural frequency ω<sub>n</sub> (how fast it moves). From them you get overshoot, peak time, rise time, and settling time, which are how step-response specifications are written.',
    how: [
      'Write the denominator as s² + 2ζω<sub>n</sub>s + ω<sub>n</sub>² and read off ω<sub>n</sub> from the constant term and ζ from the s term.',
      'Classify it: ζ &lt; 1 is underdamped (it overshoots), ζ = 1 is critically damped, ζ &gt; 1 is overdamped.',
      'Example (defaults ζ = 0.5, ω<sub>n</sub> = 10 rad/s): ω<sub>d</sub> = 10·√(1 − 0.25) = 8.66 rad/s, so the poles are −5 ± j8.66.',
      'Overshoot = 100·e<sup>−πζ/√(1 − ζ²)</sup> = 16.3%. Peak time = π/ω<sub>d</sub> = 0.363 s. Settling time (2%) ≈ 4/(ζω<sub>n</sub>) = 4/5 = 0.8 s.',
      'To design from specs, go the other way: overshoot fixes ζ, then settling time fixes ζω<sub>n</sub>.'
    ],
    why: 'The step response of an underdamped system is a sinusoid at ω<sub>d</sub> inside a decaying envelope e<sup>−ζω<sub>n</sub>t</sup>. The real part of the poles, ζω<sub>n</sub>, sets how fast the envelope shrinks, which is why settling time depends only on that product. The imaginary part, ω<sub>d</sub>, sets the oscillation, and the first peak comes half a cycle in, at π/ω<sub>d</sub>. Overshoot depends only on ζ because it is the ratio of the envelope decay to the oscillation rate.',
    watch: [
      'Applying these formulas to a system with a zero or a third pole nearby. They are exact only for the standard form with no zeros.',
      'Using ω<sub>n</sub> where ω<sub>d</sub> belongs in the peak-time formula.',
      'Forgetting that 4/(ζω<sub>n</sub>) is an envelope estimate, so a simulated settling time can differ a little.',
      'Mixing rad/s and Hz. ω<sub>n</sub> here is in rad/s.'
    ],
    vids: [['douglas', 'second order system step response'], ['neso', 'second order system damping ratio'], ['matlab', 'second order system overshoot settling time']]
  });

  L('ct-first-order', {
    what: 'A first-order system has one pole and responds to a step with a smooth exponential rise and no overshoot. RC and RL circuits, thermal masses, and simple motor speed loops all look like this. Its gain K and time constant τ tell you where the output ends up and how long it takes.',
    how: [
      'Put the transfer function in the form K/(τs + 1). The pole is at s = −1/τ.',
      'The final value for a step of size A is K·A. Example (K = 2, A = 1): final value = 2.',
      'The output at time t is K·A·(1 − e<sup>−t/τ</sup>). With τ = 0.5 s and t = 0.5 s: 2·(1 − e<sup>−1</sup>) = 1.264, which is 63.2% of the way.',
      'To find the time to reach a share p of the final value, solve t = −τ·ln(1 − p). For 95%: t = −0.5·ln(0.05) = 1.50 s.',
      'Rules of thumb: rise time ≈ 2.2τ, 2% settling ≈ 4τ, bandwidth = 1/τ rad/s.'
    ],
    why: 'The differential equation τ·dy/dt + y = K·u says the rate of change is proportional to the distance left to go. A quantity that closes a fixed fraction of its remaining gap per unit time follows an exponential, so after one time constant 63.2% of the gap is gone, after two 86.5%, and so on. The pole at −1/τ is the same fact stated in the s-domain.',
    watch: [
      'Calling the response finished after one time constant. It is only 63% there. Use 4τ or 5τ.',
      'Reading τ from a form like K/(s + a) without dividing through. There τ = 1/a and the DC gain is K/a.',
      'Reporting bandwidth in Hz as 1/τ. In Hz it is 1/(2πτ).'
    ],
    vids: [['douglas', 'first order system time constant'], ['neso', 'first order system step response'], ['oct', 'RC circuit time constant']]
  });

  L('ct-tf', {
    what: 'A transfer function G(s) = N(s)/D(s) relates the output of a linear system to its input in the Laplace domain. The roots of D are the poles and the roots of N are the zeros. Poles decide stability and the shape of the natural response, so finding them is the first step in almost every control problem.',
    how: [
      'Write the numerator and denominator as polynomials in s, highest power first.',
      'Factor the denominator to get the poles. Example (default): s² + 3s + 2 = (s + 1)(s + 2), so the poles are −1 and −2.',
      'Factor the numerator for the zeros: s + 3 gives a zero at −3.',
      'Find the DC gain by setting s = 0: G(0) = 3/2 = 1.5.',
      'Check stability: every pole must have a negative real part. Here both do, so the system is stable.'
    ],
    why: 'Each pole p contributes a term e<sup>pt</sup> to the natural response. If the real part of p is negative the term decays, if it is positive the term grows without bound, and if it is zero the term neither grows nor dies. That is why the left half of the s-plane is the stable region. Zeros do not affect stability. They change how much of each mode shows up in the output.',
    watch: [
      'Entering coefficients in the wrong order, or leaving out a zero coefficient for a missing power of s.',
      'Judging stability from the zeros. Only the poles matter.',
      'Cancelling a right-half-plane pole with a zero and calling the system stable. The unstable mode is still inside the system.'
    ],
    vids: [['douglas', 'transfer function poles and zeros'], ['neso', 'poles and zeros of transfer function'], ['brunton', 'transfer functions']]
  });

  L('ct-step', {
    what: 'The step response shows how a system’s output moves when the input jumps from 0 to 1. The impulse response shows its reaction to a short kick. Engineers read overshoot, rise time, and settling time off the step response to judge whether a design meets its specification.',
    how: [
      'Find the poles and confirm the system is stable. Otherwise the response grows and has no final value.',
      'The final value of the unit step response is the DC gain G(0). Example (default 4/(s² + 2s + 4)): G(0) = 4/4 = 1.',
      'By hand, multiply G(s) by 1/s, expand in partial fractions, and invert each term with a Laplace table.',
      'For this example ω<sub>n</sub> = 2 and ζ = 0.5, so the response is a damped sinusoid. It peaks at 1.163 (16.3% overshoot) at about 1.81 s and settles within 2% by about 4 s.',
      'The impulse response is the derivative of the step response, or the inverse transform of G(s) itself.'
    ],
    why: 'A linear system’s response to any input is the sum of its responses to simple pieces, so one standard test input is enough to characterise it. The step is used because it is easy to apply and it excites both the fast transient and the final steady value. The tool integrates the system’s differential equations numerically, which gives the same curve as the partial-fraction solution.',
    watch: [
      'Applying the final value theorem to an unstable system. The limit does not exist.',
      'Using second-order overshoot formulas when the system has zeros or extra poles. Read the values from the actual response.',
      'Stopping the simulation too early and reading a settling time that has not happened yet.'
    ],
    vids: [['douglas', 'step response'], ['brunton', 'impulse response and step response'], ['neso', 'time response analysis']]
  });

  L('ct-closed-loop', {
    what: 'Feedback compares the output with the reference and drives the plant with the error. The closed-loop transfer function tells you how the output follows the reference once the loop is closed. Its poles are different from the open-loop poles, and they are the ones that decide whether the controlled system is stable.',
    how: [
      'Identify the forward path K·G(s) and the feedback path H(s).',
      'For negative feedback, T(s) = K·G / (1 + K·G·H). For positive feedback the plus becomes a minus.',
      'Clear the fractions: with G = N/D and H = 1, T = K·N / (D + K·N).',
      'Example (default G = 1/(s² + 2s), K = 8, unity feedback): T = 8 / (s² + 2s + 8).',
      'Solve the characteristic polynomial for the closed-loop poles: s = −1 ± j2.646. Both are in the left half-plane, so the loop is stable. T(0) = 8/8 = 1, so a step is tracked with no error.'
    ],
    why: 'Write the loop equations: the error is E = R − H·Y and the output is Y = K·G·E. Substituting and solving for Y/R gives K·G/(1 + K·G·H). The denominator 1 + K·G·H is zero exactly where the loop can sustain a signal with no input, which is why its roots are the closed-loop poles.',
    watch: [
      'Forgetting H in the denominator, or putting H in the numerator.',
      'Getting the sign wrong. Negative feedback gives 1 + GH. Positive feedback gives 1 − GH.',
      'Assuming a stable plant gives a stable loop. Raising K can push the closed-loop poles into the right half-plane.'
    ],
    vids: [['douglas', 'closed loop transfer function'], ['neso', 'closed loop control system transfer function'], ['matlab', 'feedback control basics']]
  });

  L('ct-bode', {
    what: 'A Bode plot shows the gain (in dB) and phase of a transfer function against frequency on a log axis. For a feedback loop you plot the open-loop transfer function and read the gain and phase margins, which tell you how far the loop is from instability. Margins are the standard way to judge and tune a loop design.',
    how: [
      'Factor the open-loop transfer function into gain, poles, and zeros. Each pole bends the magnitude down by 20 dB/decade past its corner and adds up to −90° of phase. Each zero does the opposite.',
      'Find the gain crossover, where |L| = 1 (0 dB). Phase margin = 180° + phase there.',
      'Find the phase crossover, where the phase is −180°. Gain margin = −20·log<sub>10</sub>|L| there.',
      'Example (default 1/(s(s + 1)(s + 2))): the gain crosses 0 dB at 0.446 rad/s, where the phase gives a margin of 53.4°.',
      'The phase reaches −180° at ω = √2 = 1.414 rad/s, where |L| = 1/6. Gain margin = 20·log<sub>10</sub>(6) = 15.6 dB, so the gain can rise by a factor of 6 before the loop goes unstable.'
    ],
    why: 'A loop oscillates on its own when a signal goes round it and comes back with the same size and sign. With negative feedback that happens when the open-loop gain is 1 and the phase is −180°. The margins measure how far the loop is from that point: gain margin along the magnitude axis and phase margin along the phase axis. A time delay adds phase lag that grows with frequency without changing the gain, which is why delay eats phase margin.',
    watch: [
      'Reading margins from the closed-loop plot. Margins come from the open-loop transfer function.',
      'Mixing rad/s and Hz on the frequency axis.',
      'Trusting margins for a plant that is open-loop unstable or has right-half-plane zeros. The simple rule can mislead there.',
      'Forgetting the −90° from an integrator, which is present at all frequencies.'
    ],
    vids: [['douglas', 'Bode plot gain margin phase margin'], ['matlab', 'understanding Bode plots'], ['neso', 'Bode plot']]
  });

  L('ct-routh', {
    what: 'The Routh-Hurwitz test tells you how many roots of a polynomial lie in the right half-plane without solving for them. You apply it to the closed-loop characteristic polynomial to decide stability. It is most useful when a coefficient contains an unknown gain K.',
    how: [
      'First check the necessary condition: all coefficients present and of the same sign. If not, the system is not stable.',
      'Fill the first two rows with the coefficients in alternating order. Example (default s³ + s² + 2s + 24): row s³ is 1, 2 and row s² is 1, 24.',
      'Compute each new element by cross-multiplying the two rows above and dividing by the first element of the row directly above. Row s¹: (1·2 − 1·24)/1 = −22. Row s⁰: 24.',
      'Read down the first column: 1, 1, −22, 24. Count the sign changes: + to − and − to + make 2.',
      'Two sign changes mean two right-half-plane roots, so the system is unstable. The roots confirm it: 1 ± j2.646 and −3.'
    ],
    why: 'Routh’s array is a compact way of testing the conditions (due to Hurwitz) that the coefficients of a polynomial must meet for all roots to have negative real parts. It works on the coefficients alone, so it still gives an answer when a coefficient is a symbol such as K. A zero row means the polynomial has roots placed symmetrically about the origin, such as a pair on the jω axis.',
    watch: [
      'Counting negative entries instead of sign changes in the first column.',
      'Leaving out a zero for a missing power of s when filling the first two rows.',
      'Stopping when a zero appears in the first column. Replace it with a small positive ε and carry on.',
      'Applying the test to the open-loop denominator instead of the closed-loop characteristic polynomial.'
    ],
    vids: [['douglas', 'Routh-Hurwitz criterion'], ['neso', 'Routh Hurwitz stability criterion'], ['mitocw', 'Routh stability criterion']]
  });

  L('ct-k-range', {
    what: 'Most loops are stable only for a range of gain. This tool finds that range for the characteristic equation D(s) + K·N(s) = 0. The gain at the upper limit is the ultimate gain, and the frequency there is the ultimate frequency used in Ziegler-Nichols tuning.',
    how: [
      'Write the closed-loop characteristic equation with K as a symbol. Example (default): s³ + 3s² + 2s + K = 0.',
      'Build the Routh array. Row s³: 1, 2. Row s²: 3, K. Row s¹: (6 − K)/3. Row s⁰: K.',
      'Require every first-column entry to be positive: 6 − K &gt; 0 and K &gt; 0, so 0 &lt; K &lt; 6.',
      'At the limit K = 6 the s¹ row is zero. The row above gives the auxiliary equation 3s² + 6 = 0, so s = ±j√2 and the loop oscillates at 1.414 rad/s with a period of 4.44 s.',
      'The tool gets the same limits by computing the roots across a scan of K and refining each change of stability.'
    ],
    why: 'As K changes, the closed-loop poles move continuously. A stable loop can only become unstable when a pole crosses the jω axis, so the stability limits are the gains that put a pole exactly on that axis. Routh’s zero row and the tool’s numerical scan are two ways of finding those crossings.',
    watch: [
      'Reporting only the upper limit. Some systems also need K above a lower bound, or are stable in more than one band.',
      'Using a scan range that is too wide to see a narrow stable band. Narrow it and look again.',
      'Mixing up the ultimate frequency in rad/s with the ultimate period. T<sub>u</sub> = 2π/ω.'
    ],
    vids: [['douglas', 'Routh-Hurwitz range of K for stability'], ['neso', 'range of K for stability Routh'], ['matlab', 'ultimate gain Ziegler Nichols']]
  });

  L('ct-sse', {
    what: 'Steady-state error is the difference between the reference and the output after the transient has died out. It depends on the system type (the number of integrators in the open loop) and on the kind of input. Specifications often set a limit on the error to a step or a ramp.',
    how: [
      'Confirm the closed loop is stable. The formulas mean nothing otherwise.',
      'Count the open-loop poles at s = 0. That number is the system type. Example (default 10(s + 2)/(s(s + 5))): one pole at the origin, so type 1.',
      'Compute the error constants: K<sub>p</sub> = lim G(s), K<sub>v</sub> = lim s·G(s), K<sub>a</sub> = lim s²·G(s) as s goes to 0. Here K<sub>p</sub> is infinite and K<sub>v</sub> = 10·2/5 = 4.',
      'Step error = A/(1 + K<sub>p</sub>) = 0. Ramp error = A/K<sub>v</sub> = 1/4 = 0.25. Parabola error = A/K<sub>a</sub> is infinite because K<sub>a</sub> = 0.'
    ],
    why: 'With unity feedback the error is E(s) = R(s)/(1 + G(s)). The final value theorem turns the long-time error into the limit of s·E(s) as s goes to 0, which leaves only the low-frequency behaviour of G. Each integrator in G makes the low-frequency gain infinite one power of s sooner, so each one removes the error for one more kind of input.',
    watch: [
      'Using the formulas on a loop that is unstable.',
      'Counting closed-loop poles at the origin. System type comes from the open-loop transfer function.',
      'Applying the unity-feedback formulas when H(s) is not 1 without first converting the loop.',
      'Forgetting to include the gain K in G(s).'
    ],
    vids: [['douglas', 'steady state error final value theorem'], ['neso', 'steady state error static error constants'], ['matlab', 'steady state error system type']]
  });

  L('ct-root-locus', {
    what: 'The root locus is the path the closed-loop poles follow as the gain K goes from 0 to infinity. A few rules let you sketch it by hand: where it starts and ends, its asymptotes, where it leaves the real axis, and where it crosses the jω axis. It shows at a glance how gain changes damping and stability.',
    how: [
      'Mark the open-loop poles and zeros. The locus has one branch per pole. Example (default 1/(s(s + 1)(s + 2))): poles at 0, −1, −2 and no zeros, so 3 branches.',
      'On the real axis, the locus lies to the left of an odd number of poles and zeros.',
      'Branches that do not end at a zero go to infinity along asymptotes. Centroid = (sum of poles − sum of zeros)/(n − m) = (0 − 1 − 2)/3 = −1. Angles = (2k + 1)·180°/3 = 60°, 180°, 300°.',
      'Find the breakaway point from dK/ds = 0. Here K = −(s³ + 3s² + 2s), so 3s² + 6s + 2 = 0 and the root between 0 and −1 is s = −0.423, where K = 0.385.',
      'Find the jω-axis crossing with Routh or by setting s = jω: K = 6 at ω = 1.414 rad/s.'
    ],
    why: 'A point s is a closed-loop pole when K·G(s) = −1. That splits into an angle condition (the angle of G(s) is an odd multiple of 180°) and a magnitude condition (K = 1/|G(s)|). Every sketching rule is the angle condition applied in a particular region: far from the poles it gives the asymptotes, and on the real axis it gives the odd-count rule. The magnitude condition then tells you the K at any point on the locus.',
    watch: [
      'Using the number of poles in the asymptote formulas. The divisor is poles minus zeros.',
      'Keeping a root of dK/ds = 0 that is not on the locus or that gives a negative K.',
      'Forgetting that the locus is always symmetric about the real axis.',
      'Applying the 180° rules to positive feedback or negative K, which follow the 0° rules.'
    ],
    vids: [['douglas', 'root locus'], ['neso', 'root locus rules'], ['matlab', 'root locus method']]
  });

  L('ct-pid-tune', {
    what: 'These are classic recipes for choosing PID gains from a simple experiment on the process, without a full model. The ultimate-gain method uses the gain and period at which the loop just oscillates. The reaction-curve methods use the dead time and time constant read from an open-loop step test.',
    how: [
      'Ultimate-gain method: with only proportional control, raise the gain until the loop oscillates steadily. Record that gain K<sub>u</sub> and the period T<sub>u</sub>.',
      'Apply the table. For PID: K<sub>p</sub> = 0.6K<sub>u</sub>, T<sub>i</sub> = T<sub>u</sub>/2, T<sub>d</sub> = T<sub>u</sub>/8.',
      'Example (defaults K<sub>u</sub> = 10, T<sub>u</sub> = 2 s): K<sub>p</sub> = 6, T<sub>i</sub> = 1 s, T<sub>d</sub> = 0.25 s.',
      'Convert to parallel gains if your controller needs them: K<sub>i</sub> = K<sub>p</sub>/T<sub>i</sub> = 6 and K<sub>d</sub> = K<sub>p</sub>·T<sub>d</sub> = 1.5.',
      'Reaction-curve methods: step the process input, fit the response to K·e<sup>−Ls</sup>/(Ts + 1), and use the K, L, and T in the tables.'
    ],
    why: 'Ziegler and Nichols found these rules by experiment, aiming for a response in which each overshoot is about a quarter of the one before. K<sub>u</sub> and T<sub>u</sub> locate the point where the loop has no stability margin left, and the rules back the gain off from there by a fixed factor. Cohen-Coon uses the same process model but corrects for the ratio of dead time to time constant. All of them are starting points that you then adjust on the real process.',
    watch: [
      'Treating the result as final. These rules give an aggressive, oscillatory response, and most loops need the gain reduced.',
      'Mixing controller forms. T<sub>i</sub> and T<sub>d</sub> belong to the standard form, K<sub>i</sub> and K<sub>d</sub> to the parallel form.',
      'Running the ultimate-gain test on a process that must not be allowed to oscillate.',
      'Measuring dead time L carelessly. Small errors in L change the reaction-curve gains a lot.'
    ],
    vids: [['douglas', 'PID tuning Ziegler Nichols'], ['matlab', 'PID control tuning'], ['philslab', 'PID controller implementation']]
  });

  L('ct-lead-lag', {
    what: 'A lead compensator adds phase near the gain crossover to raise phase margin and speed up the response. A lag compensator raises the low-frequency gain to cut steady-state error while leaving the crossover nearly alone. Both are one zero and one pole, and both are standard fixes when gain alone cannot meet the specification.',
    how: [
      'Lead: decide how much extra phase φ<sub>max</sub> you need. Take the phase margin shortfall and add 5° to 12° of allowance.',
      'Compute α from sin φ<sub>max</sub> = (1 − α)/(1 + α). Example (default φ<sub>max</sub> = 45°): α = (1 − 0.7071)/(1 + 0.7071) = 0.1716.',
      'Place the peak of the phase at the new gain crossover ω<sub>m</sub>: T = 1/(ω<sub>m</sub>√α). With ω<sub>m</sub> = 10 rad/s, T = 0.2414 s.',
      'The compensator is (Ts + 1)/(αTs + 1), with its zero at 1/T = 4.14 rad/s and pole at 1/(αT) = 24.1 rad/s. It adds a gain of 1/√α = 2.41 (7.66 dB) at ω<sub>m</sub>, so choose ω<sub>m</sub> where the uncompensated gain is −7.66 dB.',
      'Lag: put the zero one decade below the crossover and the pole at zero/β, where β is the low-frequency gain boost you need.'
    ],
    why: 'A zero adds phase lead and a pole adds phase lag. Putting the zero at a lower frequency than the pole gives a band between them where the net phase is positive, with its peak at the geometric mean of the two. The further apart they are, the larger the peak, which is what the sin φ<sub>max</sub> formula expresses. Swapping the order gives a lag: extra gain at low frequency, with a phase dip placed well below the crossover where it does little harm.',
    watch: [
      'Forgetting that the lead also raises the gain, which moves the crossover. That is why you add allowance and aim ω<sub>m</sub> at the new crossover.',
      'Asking one lead stage for more than about 60° of phase. Use two stages.',
      'Placing the lag zero too close to the crossover, which costs phase margin.',
      'Confusing α and 1/α between textbooks. Check which form your course uses.'
    ],
    vids: [['douglas', 'lead lag compensator design'], ['matlab', 'lead compensator Bode design'], ['neso', 'lead compensator']]
  });

  L('ct-pid-discrete', {
    what: 'A microcontroller runs a PID controller as a difference equation that updates once per sample. This tool converts continuous gains K<sub>p</sub>, K<sub>i</sub>, and K<sub>d</sub> into the coefficients of the velocity form u[k] = u[k−1] + q₀·e[k] + q₁·e[k−1] + q₂·e[k−2]. You need this whenever you move a design from paper into code.',
    how: [
      'Start from C(s) = K<sub>p</sub> + K<sub>i</sub>/s + K<sub>d</sub>·s and choose the sample time T<sub>s</sub>.',
      'Pick how to approximate s. Backward Euler replaces s with (z − 1)/(T<sub>s</sub>z), so the integral becomes a running sum and the derivative a difference of the last two errors.',
      'Collect terms in e[k], e[k−1], and e[k−2]. Backward Euler gives q₀ = K<sub>p</sub> + K<sub>i</sub>T<sub>s</sub> + K<sub>d</sub>/T<sub>s</sub>, q₁ = −K<sub>p</sub> − 2K<sub>d</sub>/T<sub>s</sub>, q₂ = K<sub>d</sub>/T<sub>s</sub>.',
      'Example (defaults K<sub>p</sub> = 2, K<sub>i</sub> = 1, K<sub>d</sub> = 0.5, T<sub>s</sub> = 0.1 s): q₀ = 2 + 0.1 + 5 = 7.1, q₁ = −2 − 10 = −12, q₂ = 5.',
      'In code, keep the last two errors and the last output, and apply the difference equation each sample.'
    ],
    why: 'A computer cannot integrate or differentiate continuously, so each operation is replaced by an approximation built from samples. Backward Euler treats the integral as a sum of rectangles, and the trapezoid and Tustin rules use trapezoids, which are more accurate for the same sample time. The velocity form computes the change in output each step, which makes it easy to limit the output and to switch between manual and automatic without a jump.',
    watch: [
      'Changing T<sub>s</sub> in the code without recomputing the coefficients.',
      'Leaving the derivative unfiltered. It amplifies measurement noise by a factor of K<sub>d</sub>/T<sub>s</sub>.',
      'Skipping output limits and anti-windup. The integral keeps growing while the actuator is saturated.',
      'Sampling too slowly. A common guide is to sample at least ten times faster than the closed-loop bandwidth.'
    ],
    vids: [['philslab', 'PID controller implementation in software'], ['douglas', 'discrete PID control'], ['matlab', 'discrete PID controller']]
  });

  L('ct-c2d', {
    what: 'To run a continuous-time filter or controller on a processor you convert its transfer function in s into one in z, which is a difference equation. This tool does that with the Tustin (bilinear) rule, or with a zero-order hold for a first-order lag. The result is the set of coefficients you put in code.',
    how: [
      'Choose the sample time T, fast enough for the dynamics you care about.',
      'Tustin: replace every s with (2/T)·(z − 1)/(z + 1) and simplify to a ratio of polynomials in z⁻¹.',
      'Example (default 1/(s + 1), T = 0.1 s): G(z) = T(1 + z⁻¹) / ((2 + T) − (2 − T)z⁻¹). Divide by 2.1: b₀ = b₁ = 0.1/2.1 = 0.04762 and a₁ = −1.9/2.1 = −0.9048.',
      'Write the difference equation: y[k] = 0.9048·y[k−1] + 0.04762·u[k] + 0.04762·u[k−1].',
      'Check it: the pole at 0.9048 is inside the unit circle, and the DC gain (set z = 1) is 0.09524/0.09524 = 1, the same as G(0).'
    ],
    why: 'The exact link between the two domains is z = e<sup>sT</sup>, which does not give a ratio of polynomials. Tustin approximates it with the trapezoid rule for integration. It maps the whole left half of the s-plane inside the unit circle, so a stable design stays stable. The zero-order hold method instead assumes the input is held constant between samples, which is what a DAC does, so it matches the step response exactly at the sample instants.',
    watch: [
      'Getting the signs of the a coefficients wrong when moving them to the right side of the difference equation.',
      'Ignoring frequency warping. Tustin compresses frequencies near half the sample rate, and this tool does not prewarp.',
      'Choosing T too large. The discrete system then stops resembling the continuous one.',
      'Judging discrete stability by the left half-plane. In z the test is the unit circle.'
    ],
    vids: [['douglas', 'discrete control Tustin bilinear transform'], ['matlab', 'continuous to discrete conversion'], ['brunton', 'discrete time dynamical systems']]
  });

  L('ct-ss', {
    what: 'State space describes a system with first-order equations ẋ = Ax + Bu and y = Cx + Du in place of one high-order transfer function. The eigenvalues of A are the poles. Controllability and observability tell you whether the input can move every state and whether the output reveals every state, which you must know before designing state feedback or an observer.',
    how: [
      'Find the characteristic polynomial det(sI − A). Example (default A = [0 1; −2 −3]): s(s + 3) + 2 = s² + 3s + 2.',
      'Its roots are the eigenvalues: −1 and −2. Both are negative, so the system is stable. As a check, the trace of A (−3) is their sum and the determinant (2) is their product.',
      'Controllability: build [B AB …] and find its rank. With B = [0; 1], AB = [1; −3], and the matrix has rank 2, so the system is controllable.',
      'Observability: stack C, CA, … and find the rank. With C = [1 0], CA = [0 1], rank 2, so it is observable.',
      'The transfer function is C(sI − A)⁻¹B + D, which here is 1/(s² + 3s + 2).'
    ],
    why: 'The solution of ẋ = Ax is built from terms e<sup>λt</sup>, one per eigenvalue λ of A, so the eigenvalues play the role of poles. The controllability matrix collects the directions the input can push the state in over time. If it has full rank, those directions span the whole state space. Observability is the mirror image for what the output can see. A mode that is uncontrollable or unobservable cancels out of the transfer function, which is why the transfer function can hide it.',
    watch: [
      'Confusing eigenvalues of A with the entries on its diagonal. They are equal only for triangular matrices.',
      'Checking rank by eye. Compute a determinant or row-reduce.',
      'Assuming the transfer function tells the whole story. A hidden unstable mode does not appear in it.',
      'Mixing up the shapes: B is a column and C is a row for a single-input, single-output system.'
    ],
    vids: [['brunton', 'controllability state space'], ['douglas', 'state space introduction'], ['matlab', 'state space controllability observability']]
  });

  L('ct-pade', {
    what: 'A time delay e<sup>−Ls</sup> is not a ratio of polynomials, so root locus, Routh, and most pole-placement methods cannot handle it directly. The Padé approximation replaces the delay with a rational transfer function that has the same gain (exactly 1) and nearly the same phase at low frequency.',
    how: [
      'Write the first-order form: e<sup>−Ls</sup> ≈ (1 − Ls/2)/(1 + Ls/2). Example (default L = 1 s): (−0.5s + 1)/(0.5s + 1).',
      'It has a pole at −2/L = −2 and a zero at +2/L = +2.',
      'Check the phase at the frequency you care about. The exact delay gives −ωL radians. At ω = 1 rad/s that is −57.3°.',
      'The approximation gives −2·arctan(ωL/2) = −2·arctan(0.5) = −53.1°, an error of 4.2°.',
      'If the error is too large at your crossover frequency, use the second-order form.'
    ],
    why: 'Padé chooses the rational function whose power series in s matches the series of e<sup>−Ls</sup> to as many terms as possible. Putting the zeros in the right half-plane as mirror images of the poles makes the magnitude exactly 1 at every frequency, like a true delay, while the phase falls with frequency. The match is good while ωL is small and drifts apart beyond that, because a finite number of poles and zeros can supply only a limited amount of phase lag.',
    watch: [
      'Using the approximation at frequencies where ωL is well above 1 (first order) or 2 (second order).',
      'Reading the small wrong-way dip at the start of the step response as real behaviour. It comes from the right-half-plane zeros.',
      'Dropping the delay entirely. Delay costs phase margin and can make a loop unstable.'
    ],
    vids: [['douglas', 'time delay in control systems'], ['matlab', 'Pade approximation time delay'], ['brunton', 'time delays control']]
  });

  L('ct-blocks', {
    what: 'This table lists the rules for simplifying a block diagram into a single transfer function, along with Mason’s gain formula and the standard loop quantities. You use them to get from a drawing of a control system to the transfer function you analyse.',
    how: [
      'Combine blocks in series by multiplying them and blocks in parallel by adding them.',
      'Replace each feedback loop with G/(1 + G·H) for negative feedback, starting with the innermost loop.',
      'When loops overlap, move a summing or pickoff point past a block so they separate. Add G or 1/G to the moved branch as the table says so the signals stay the same.',
      'Repeat until one block is left.',
      'For a tangled diagram, use Mason’s formula: list the forward paths and loops, find which loops do not touch, and compute T = ΣP<sub>k</sub>Δ<sub>k</sub>/Δ.'
    ],
    why: 'Every rule is a statement of algebra on the signals. Each block multiplies its input by a transfer function and each summing point adds signals, so rearranging the diagram is the same as rearranging the equations. Moving a point past a block changes what that branch sees, and the added G or 1/G undoes the change. Mason’s formula is the general solution of those same linear equations written in terms of paths and loops.',
    watch: [
      'Moving a pickoff point and a summing point past each other. That is not one of the allowed swaps.',
      'Forgetting the compensating G or 1/G when a point is moved.',
      'In Mason’s formula, missing a loop or treating two loops that share a node as non-touching.',
      'Using G/(1 + G) when the feedback path is not unity.'
    ],
    vids: [['neso', 'block diagram reduction'], ['douglas', 'block diagram algebra'], ['neso', 'Mason gain formula signal flow graph']]
  });

  // ================= Electromagnetics =================

  L('em-coulomb', {
    what: 'Coulomb’s law gives the force between two point charges. From it come the electric field and the potential around a charge. It is the starting point of electrostatics and the first calculation in an electromagnetics course.',
    how: [
      'Convert the charges to coulombs and the distance to metres.',
      'Force: F = q₁q₂/(4πεr²), with ε = ε<sub>r</sub>ε₀. In air, 1/(4πε₀) is about 8.99×10⁹ N·m²/C².',
      'Example (defaults: two 1 µC charges 1 m apart in air): F = 8.99×10⁹ × 10⁻⁶ × 10⁻⁶ / 1² = 8.99×10⁻³ N.',
      'Like signs repel, so this force pushes the charges apart.',
      'Field of q₁ at that distance: E = q₁/(4πεr²) = 8,988 V/m. Potential: V = q₁/(4πεr) = 8,988 V.'
    ],
    why: 'The force falls as 1/r² because the field of a point charge spreads evenly over a sphere whose area grows as r². That is Gauss’s law for the simplest geometry. The field is defined as force per unit test charge, so E is the same formula with one charge removed. Potential is the work per unit charge to bring a test charge in from far away, which integrates 1/r² to 1/r.',
    watch: [
      'Leaving charges in µC or nC, or distance in cm.',
      'Squaring r in the potential formula. Potential goes as 1/r, field as 1/r².',
      'Adding field magnitudes from several charges. Fields are vectors and must be added by components.',
      'Forgetting ε<sub>r</sub> when the charges sit in a dielectric.'
    ],
    vids: [['oct', 'Coulomb’s law'], ['vanbiezen', 'Coulomb’s law electric force'], ['khan', 'Coulomb’s law electric field']]
  });

  L('em-charge-fields', {
    what: 'Charge is often spread along a wire, over a surface, or through a volume instead of sitting at a point. This tool gives the electric field for four standard distributions: an infinite line, an infinite sheet, a ring (on its axis), and a uniformly charged sphere. These results are the building blocks for capacitors, cables, and transmission lines.',
    how: [
      'Identify the symmetry. A line has cylindrical symmetry, a sheet planar, and a sphere spherical.',
      'Choose a Gaussian surface on which E is constant: a cylinder around the line, a pillbox through the sheet, a sphere around the sphere.',
      'Apply Gauss’s law: ε·E·(area) = charge enclosed. For the line, ε·E·2πr·l = ρ<sub>l</sub>·l, so E = ρ<sub>l</sub>/(2πεr).',
      'Example (default line charge 1 nC/m, r = 1 m, air): E = 10⁻⁹/(2π × 8.854×10⁻¹² × 1) = 17.98 V/m.',
      'Potential relative to a reference distance r₀: V = (ρ<sub>l</sub>/(2πε))·ln(r₀/r) = 17.98 × ln(10) = 41.4 V.',
      'The ring has no such symmetry off its plane, so its axial field comes from adding the contributions of each piece of the ring directly.'
    ],
    why: 'Gauss’s law says the total flux out of a closed surface equals the charge inside. When symmetry makes E constant over the surface, the flux integral becomes E times area and the law gives E in one line. The line’s field falls as 1/r because the flux spreads over a cylinder whose area grows as r. The sheet’s field does not fall at all because the flux cannot spread sideways.',
    watch: [
      'Using Gauss’s law where there is not enough symmetry, such as off the axis of a ring.',
      'Setting the potential reference at infinity for an infinite line. It diverges, which is why you must pick r₀.',
      'Inside a uniformly charged sphere, using the total charge. Only the charge inside radius r counts, so E grows in proportion to r.',
      'Forgetting that real lines and sheets are finite. The formulas hold only close to them and away from the ends.'
    ],
    vids: [['oct', 'Gauss’s law infinite line of charge'], ['vanbiezen', 'electric field of a ring of charge'], ['furse', 'Gauss’s law electric field']]
  });

  L('em-capacitance', {
    what: 'Capacitance is how much charge two conductors store per volt between them. It depends only on their geometry and the insulating material. This tool covers parallel plates, coaxial cylinders, concentric spheres, an isolated sphere, and a two-wire line, which model real capacitors, cables, and stray capacitance.',
    how: [
      'Assume a charge +Q on one conductor and −Q on the other.',
      'Find the field between them with Gauss’s law, then integrate it to get the voltage V.',
      'Take C = Q/V. The assumed Q cancels and only geometry and ε remain. For parallel plates this gives C = εA/d.',
      'Example (default plates: 0.01 m², 1 mm apart, air): C = 8.854×10⁻¹² × 0.01/0.001 = 88.5 pF.',
      'At 100 V: field = V/d = 100 kV/m, charge Q = CV = 8.85 nC, energy = ½CV² = 0.443 µJ.'
    ],
    why: 'Electrostatics is linear, so doubling the charge doubles the field and the voltage, and their ratio is a constant of the structure. More plate area holds more charge at the same field. A smaller gap needs less voltage for the same field. A dielectric raises C by ε<sub>r</sub> because its polarised molecules cancel part of the field, so the same charge produces less voltage.',
    watch: [
      'Mixing units: area in cm² or spacing in mm without converting to metres.',
      'Using the parallel-plate formula when the gap is not small compared with the plate size. Fringing adds capacitance the formula leaves out.',
      'For coax and concentric spheres, swapping the inner and outer radii.',
      'For the two-wire line, using the wire diameter where the formula needs the radius.'
    ],
    vids: [['oct', 'parallel plate capacitor capacitance'], ['vanbiezen', 'capacitance of a cylindrical capacitor'], ['furse', 'capacitance coaxial cable']]
  });

  L('em-energy-density', {
    what: 'Electric and magnetic fields store energy in the space they occupy. Energy density is the energy per cubic metre at a point. It explains where the energy in a capacitor or inductor sits, and it shows why magnetic devices can store far more energy per volume than electric ones.',
    how: [
      'Electric: w<sub>e</sub> = ½εE². Example (default E = 1,000 V/m in air): ½ × 8.854×10⁻¹² × 10⁶ = 4.43×10⁻⁶ J/m³.',
      'Magnetic: w<sub>m</sub> = B²/(2μ). Example (default B = 1 T in air): 1/(2 × 4π×10⁻⁷) = 397,900 J/m³.',
      'Multiply each by the volume, assuming the field is uniform across it. For 0.001 m³: 4.43 nJ and 398 J.',
      'For a non-uniform field, integrate the density over the volume.'
    ],
    why: 'Charging a parallel-plate capacitor takes ½CV² of work. Substituting C = εA/d and V = E·d gives ½εE² times the volume between the plates, so the energy can be assigned to the field itself. The same substitution for a solenoid’s ½LI² gives B²/(2μ). The view that energy lives in the field is what lets you account for energy carried by waves, where there are no plates or coils.',
    watch: [
      'Forgetting the ½, or forgetting to square the field.',
      'Using μ₀ inside a core. The energy density there uses μ = μ<sub>r</sub>μ₀, which makes it smaller for the same B.',
      'Multiplying by volume when the field varies a lot across it.',
      'Applying these formulas to a saturating core, where B and H are no longer proportional.'
    ],
    vids: [['vanbiezen', 'energy density of electric field'], ['oct', 'energy stored in magnetic field inductor'], ['furse', 'energy stored in electric and magnetic fields']]
  });

  L('em-bfield', {
    what: 'Current produces a magnetic field. This tool gives the flux density B for a long straight wire, a circular loop (on its axis), a solenoid, and a toroid. These are the standard cases behind inductors, electromagnets, and current sensors.',
    how: [
      'Pick the geometry and its formula. For a long straight wire, B = μ₀I/(2πr).',
      'Example (default 10 A, r = 1 cm): B = 4π×10⁻⁷ × 10/(2π × 0.01) = 2×10⁻⁴ T, which is 0.2 mT.',
      'Field intensity H = B/μ = 159 A/m. For the wire this is just I/(2πr).',
      'Find the direction with the right-hand rule: thumb along the current, fingers curl the way B circles.',
      'For a long solenoid, B = μNI/length inside. For a toroid, B = μNI/(2πr) at the mean radius.'
    ],
    why: 'Ampere’s law says the line integral of H around a closed path equals the current through it. Around a straight wire, H is constant on a circle of radius r, so H·2πr = I. In a solenoid or toroid the path links the current N times, which is where the turns count comes from. A loop does not have enough symmetry for Ampere’s law, so its axial field comes from adding the contribution of each bit of current with the Biot-Savart law.',
    watch: [
      'Using the diameter where the formula needs the radius or distance.',
      'Applying the long-solenoid formula to a short, fat coil. The field near the ends is about half the centre value.',
      'Confusing B (tesla) with H (A/m). They differ by the factor μ.',
      'Assuming a core multiplies B by μ<sub>r</sub> without limit. Real cores saturate.'
    ],
    vids: [['oct', 'magnetic field of a straight current carrying wire'], ['vanbiezen', 'magnetic field of a solenoid Ampere’s law'], ['furse', 'Ampere’s law magnetic field']]
  });

  L('em-wire-force', {
    what: 'Two parallel wires carrying current push or pull on each other. The force matters for bus bars and cables under fault current, where it can bend or break supports. It is also the effect the ampere was historically defined by.',
    how: [
      'Find the field wire 1 makes at wire 2: B = μ₀I₁/(2πd). Example (default 100 A at 0.1 m): B = 2×10⁻⁴ T.',
      'The force on wire 2 per metre is F/l = I₂·B = μ₀I₁I₂/(2πd) = 100 × 2×10⁻⁴ = 0.02 N/m.',
      'Multiply by the length for the total force. For 1 m it is 0.02 N.',
      'Direction: currents in the same direction attract, and opposite currents repel.'
    ],
    why: 'A current-carrying wire in a magnetic field feels a force I·l×B, which is the Lorentz force added up over its moving charges. Each wire sits in the other’s field, so each feels a force, and the two are equal and opposite. The force grows with the product of the currents, which is why it becomes large only at fault levels of thousands of amperes.',
    watch: [
      'Getting the direction backwards. Same direction attracts, unlike electric charges.',
      'Using the formula for wires that are close together compared with their radius, or short compared with their spacing.',
      'Using RMS current for the peak mechanical force. With AC the force pulsates, and the peak during a fault can be much higher than the RMS value suggests.'
    ],
    vids: [['oct', 'force between two parallel current carrying wires'], ['vanbiezen', 'force between two parallel wires'], ['khan', 'magnetic force between two currents']]
  });

  L('em-lorentz', {
    what: 'A charged particle moving through a magnetic field feels a force at right angles to its velocity, which bends its path into a circle. This is the Lorentz force. It is the principle behind motors, mass spectrometers, cyclotrons, cathode-ray tubes, and the Hall effect.',
    how: [
      'Magnetic force: F = q·v·B·sin θ, where θ is the angle between the velocity and B.',
      'Example (default: electron at 10⁶ m/s, B = 1 mT, θ = 90°): F = 1.602×10⁻¹⁹ × 10⁶ × 10⁻³ = 1.60×10⁻¹⁶ N.',
      'Set that equal to the centripetal force mv²/r to get the radius: r = mv/(qB) = 5.69 mm.',
      'The orbit frequency is f = qB/(2πm) = 28.0 MHz, which does not depend on the speed.',
      'An electric field adds a force qE along the field, whatever the velocity.'
    ],
    why: 'The magnetic force is always at right angles to the velocity, so it does no work. It changes the direction of motion but not the speed. A force of constant size that is always sideways to the motion is exactly what circular motion needs, so the particle circles. A faster particle travels a larger circle in the same time, which is why the cyclotron frequency is independent of speed.',
    watch: [
      'Forgetting sin θ. Only the velocity component at right angles to B produces force.',
      'Getting the direction wrong for a negative charge. Reverse the right-hand-rule result for an electron.',
      'Thinking the magnetic field speeds the particle up. Only an electric field changes its energy.',
      'Using these formulas near the speed of light, where relativity changes the mass term.'
    ],
    vids: [['oct', 'magnetic force on a moving charge'], ['vanbiezen', 'charged particle in a magnetic field circular motion'], ['khan', 'magnetic force on a charge']]
  });

  L('em-faraday', {
    what: 'Faraday’s law says a changing magnetic flux through a circuit induces a voltage in it. It is how generators, transformers, inductors, and induction sensors work. This tool covers three cases: a flux change through a coil, a coil rotating in a field, and a straight conductor moving through a field.',
    how: [
      'Find the flux through one turn, Φ = B·A for a uniform field at right angles to the coil.',
      'EMF = N·ΔΦ/Δt for a coil of N turns. Example (default: 100 turns, flux changes by 0.01 Wb in 0.1 s): EMF = 100 × 0.01/0.1 = 10 V.',
      'For a rotating coil the flux varies as a cosine, so the EMF is a sine with peak N·B·A·ω, where ω = 2πf.',
      'For a conductor of length l moving at speed v at right angles to B, EMF = B·l·v.',
      'Use Lenz’s law for the polarity: the induced current flows in the direction that opposes the change in flux.'
    ],
    why: 'A changing magnetic field creates an electric field that circles around it, and that field pushes charge around the coil. Each turn encloses the same flux, so the turn voltages add, which gives the factor N. The moving-conductor result is the same law seen another way: the charges in the wire move through B and feel a Lorentz force along the wire. Lenz’s law is energy conservation. If the induced current helped the change, it would grow without limit.',
    watch: [
      'Using the flux itself where the law needs its rate of change. A large steady flux induces nothing.',
      'Leaving out the number of turns.',
      'Confusing the average EMF over an interval with the peak EMF of a rotating coil.',
      'Using the full B when the field is not at right angles to the coil. Only the perpendicular component counts.'
    ],
    vids: [['oct', 'Faraday’s law of electromagnetic induction'], ['vanbiezen', 'Faraday’s law induced EMF'], ['khan', 'Faraday’s law']]
  });

  L('em-inductance', {
    what: 'Inductance is the magnetic flux linkage a structure produces per ampere of current. Like capacitance, it depends only on geometry and material. This tool finds it for a long solenoid, a toroid, a coaxial line, and a two-wire line, which model coils and the inductance of cables.',
    how: [
      'Assume a current I and find B inside the structure with Ampere’s law.',
      'Integrate B over the cross-section to get the flux Φ through one turn.',
      'Multiply by the turns to get the flux linkage NΦ, then divide by I: L = NΦ/I. For a long solenoid this gives L = μN²A/length.',
      'Example (default: 100 turns, area 1 cm², length 10 cm, air core): L = 4π×10⁻⁷ × 100² × 10⁻⁴/0.1 = 12.6 µH.',
      'For coax and two-wire lines the same steps give an inductance per metre that depends on the logarithm of a ratio of radii or spacing.'
    ],
    why: 'N appears squared for two reasons. More turns make more field for the same current, and that field links more turns. The current cancels out because flux is proportional to current in a linear material, leaving only geometry and μ. A core raises L by μ<sub>r</sub> because it carries far more flux for the same ampere-turns.',
    watch: [
      'Doubling the turns and expecting double the inductance. It goes up four times.',
      'Using the long-solenoid formula for a short coil. It overestimates because flux leaks out near the ends.',
      'Treating μ<sub>r</sub> as a fixed number for an iron or ferrite core. It falls as the core nears saturation.',
      'Forgetting that the coax and two-wire results here are the external inductance, taken from the fields between the conductors.'
    ],
    vids: [['oct', 'inductance of a solenoid'], ['vanbiezen', 'inductance of a solenoid toroid'], ['furse', 'inductance coaxial cable']]
  });

  L('em-magnetic-circuit', {
    what: 'A magnetic circuit treats flux in a core the way an electric circuit treats current. The coil’s ampere-turns act as the source, and each part of the path has a reluctance that resists flux. It is the standard way to design inductors, transformers, and electromagnets, especially ones with an air gap.',
    how: [
      'Magnetomotive force: F = N·I. Example (default 100 turns, 1 A): 100 A·turns.',
      'Reluctance of each section: R = length/(μ·area). Core: 0.2/(1000 × 4π×10⁻⁷ × 10⁻⁴) = 1.59×10⁶ A·turns/Wb. Gap: 0.001/(4π×10⁻⁷ × 10⁻⁴) = 7.96×10⁶.',
      'The core and gap are in series, so add them: 9.55×10⁶.',
      'Flux: Φ = F/R<sub>total</sub> = 100/9.55×10⁶ = 10.5 µWb. Flux density: B = Φ/A = 0.105 T.',
      'Inductance: L = N²/R<sub>total</sub> = 10,000/9.55×10⁶ = 1.05 mH.'
    ],
    why: 'Ampere’s law around the core path gives N·I = H<sub>core</sub>·l<sub>core</sub> + H<sub>gap</sub>·l<sub>gap</sub>, which has the form of Kirchhoff’s voltage law. Flux is continuous round the path like current, and H = B/μ plays the part of Ohm’s law. Air has a permeability 1,000 times lower than this core, so a 1 mm gap has five times the reluctance of 200 mm of core. That is why the gap sets the inductance and holds 83% of the stored energy in this example.',
    watch: [
      'Ignoring the gap because it is short. It usually dominates.',
      'Using μ₀ for the core or μ<sub>r</sub>μ₀ for the gap.',
      'Forgetting fringing. Flux spreads out at the gap, so the real gap area is somewhat larger than the core area.',
      'Carrying on after B passes the core’s saturation level. The linear model no longer holds.'
    ],
    vids: [['mindset', 'magnetic circuits reluctance'], ['kanumuri', 'magnetic circuit with air gap'], ['pytel', 'magnetic circuits']]
  });

  L('em-skin', {
    what: 'At high frequency, current crowds into a thin layer at the surface of a conductor. The skin depth δ is the depth at which the current density has dropped to 37% of its surface value. Skin effect raises the resistance of wires and traces at RF and in switching converters, and it sets how thick a shield must be.',
    how: [
      'Skin depth: δ = √(ρ/(π·f·μ)).',
      'Example (default copper, 1 MHz): δ = √(1.68×10⁻⁸/(π × 10⁶ × 4π×10⁻⁷)) = 65.2 µm.',
      'Compare with the wire radius. For a 1 mm wire, r/δ = 0.5 mm/65.2 µm = 7.7, so the current flows in a thin ring.',
      'DC resistance of 1 m: ρl/(πr²) = 21.4 mΩ.',
      'AC resistance, treating the current as filling a ring one skin depth thick: ρl/(π·δ·(2r − δ)) = 87.7 mΩ, about 4.1 times the DC value.'
    ],
    why: 'Alternating current creates a changing magnetic field inside the conductor, and that field induces eddy currents. They oppose the main current in the middle of the wire and add to it near the surface, so the current is pushed outward. The effect is stronger at higher frequency and in more conductive or more magnetic materials, which is why δ falls as 1/√f. The ring formula is an estimate. The exact answer for a round wire needs Bessel functions.',
    watch: [
      'Using the ring formula when δ is larger than the radius. The current then fills the wire and R<sub>ac</sub> is close to R<sub>dc</sub>.',
      'Forgetting μ<sub>r</sub> for steel or nickel, which have a much smaller skin depth than copper.',
      'Leaving frequency in kHz or MHz without converting to hertz.',
      'Ignoring proximity effect in windings, which can raise losses well beyond skin effect alone.'
    ],
    vids: [['w2aew', 'skin effect'], ['furse', 'skin depth good conductor'], ['electroboom', 'skin effect']]
  });

  L('em-plane-wave', {
    what: 'A uniform plane wave is the simplest electromagnetic wave: E and H at right angles to each other and to the direction of travel. This tool finds how such a wave propagates in a material, including its wavelength, speed, attenuation, and intrinsic impedance. These numbers are needed for antennas, radomes, shielding, and any problem where a wave passes through something other than air.',
    how: [
      'Compute the loss tangent σ/(ωε) to see what kind of medium it is. Zero means lossless.',
      'Lossless case: phase velocity v = c/√(ε<sub>r</sub>μ<sub>r</sub>). Example (default ε<sub>r</sub> = 4): v = c/2 = 1.5×10⁸ m/s, which is 50% of c.',
      'Wavelength: λ = v/f. At 300 MHz, λ = 0.4997 m. Phase constant: β = 2π/λ = 12.6 rad/m.',
      'Intrinsic impedance: η = η₀·√(μ<sub>r</sub>/ε<sub>r</sub>) = 376.7/2 = 188.4 Ω.',
      'With conductivity, the propagation constant γ = α + jβ = √(jωμ(σ + jωε)) is complex. α gives the attenuation and 1/α the skin depth.'
    ],
    why: 'Maxwell’s equations combine into a wave equation whose solutions travel at 1/√(με). A higher permittivity or permeability stores more energy per unit field, which slows the wave and shortens its wavelength at a given frequency. The ratio of E to H in the wave is fixed by the material at √(μ/ε). Conductivity lets the electric field drive current, which takes energy out of the wave as heat, so the wave decays as it travels.',
    watch: [
      'Using the free-space wavelength inside a dielectric. It is shorter by √(ε<sub>r</sub>μ<sub>r</sub>).',
      'Assuming frequency changes in the material. Frequency stays the same. Speed and wavelength change.',
      'Using lossless formulas when σ is not small compared with ωε.',
      'Mixing up α in Np/m with attenuation in dB/m. 1 Np is 8.686 dB.'
    ],
    vids: [['furse', 'uniform plane waves'], ['empossible', 'plane waves in lossy media'], ['edmunds', 'electromagnetic plane waves']]
  });

  L('em-poynting', {
    what: 'Power density is the power an electromagnetic wave carries through each square metre, given by the Poynting vector. This tool links transmitter power and distance to power density and field strength. You need it for link budgets, RF exposure limits, and EMC field-strength tests.',
    how: [
      'Convert antenna gain from dBi to a ratio and multiply by the transmit power to get EIRP. With 0 dBi the EIRP is the transmit power: 100 W in the default example.',
      'Spread it over a sphere: S = EIRP/(4πr²). At 10 m: S = 100/(4π × 100) = 0.0796 W/m².',
      'RMS electric field: E = √(S·η₀) = √(0.0796 × 376.7) = 5.48 V/m. Peak is √2 times that, 7.74 V/m.',
      'RMS magnetic field: H = E/η₀ = 14.5 mA/m.'
    ],
    why: 'In the far field of an antenna the power flows outward and is conserved, so it spreads over a sphere of area 4πr². That is the inverse-square law. The Poynting vector E×H gives the power flow per unit area, and in free space E and H are locked together by η₀ = 377 Ω, so S = E²/η₀ in the same way that P = V²/R.',
    watch: [
      'Using these formulas in the near field, close to the antenna, where E and H are not related by 377 Ω.',
      'Adding dBi to watts. Convert the gain to a ratio first.',
      'Mixing up RMS and peak field values.',
      'Forgetting that field strength falls as 1/r while power density falls as 1/r².'
    ],
    vids: [['furse', 'Poynting vector power density'], ['iain', 'antenna gain EIRP power density'], ['vanbiezen', 'intensity of electromagnetic waves Poynting vector']]
  });

  L('em-reflection', {
    what: 'When a wave hits the boundary between two materials head-on, part reflects and part passes through. The split depends on the intrinsic impedances of the two materials. The same idea explains glare from glass, radar echoes, radome loss, and reflections on a mismatched transmission line.',
    how: [
      'Find each intrinsic impedance: η = 376.7·√(μ<sub>r</sub>/ε<sub>r</sub>) Ω. Example (default air into ε<sub>r</sub> = 4): η₁ = 376.7 Ω and η₂ = 188.4 Ω.',
      'Reflection coefficient: Γ = (η₂ − η₁)/(η₂ + η₁) = −1/3.',
      'Transmission coefficient: τ = 1 + Γ = 2/3.',
      'Reflected power = |Γ|² = 11.1%. Transmitted power = 1 − |Γ|² = 88.9%.',
      'Standing-wave ratio in medium 1 = (1 + |Γ|)/(1 − |Γ|) = 2. Return loss = −20·log<sub>10</sub>|Γ| = 9.54 dB.'
    ],
    why: 'At the boundary the tangential E and H fields must be the same on both sides. The incident wave alone cannot satisfy both conditions when the E/H ratio differs between the materials, so a reflected wave appears with just the size needed to make them match. Solving the two boundary equations gives Γ and τ. The form is identical to the reflection coefficient of a transmission line with load Z<sub>L</sub> on a line of impedance Z₀.',
    watch: [
      'Expecting τ² to be the transmitted power fraction. Power also depends on the impedance, so use 1 − |Γ|².',
      'Swapping η₁ and η₂, which flips the sign of Γ.',
      'Using these formulas at oblique incidence. Then the angle and polarisation matter.',
      'Reading a negative Γ as an error. It means the reflected E field is inverted.'
    ],
    vids: [['furse', 'plane wave reflection normal incidence'], ['empossible', 'reflection and transmission at an interface'], ['edmunds', 'reflection and transmission of electromagnetic waves']]
  });

  L('em-snell', {
    what: 'When a wave crosses a boundary at an angle it bends, and Snell’s law gives the new angle. Two special angles follow from it: the critical angle, beyond which all the light reflects, and the Brewster angle, at which one polarisation does not reflect at all. These govern optical fibre, lenses, anti-glare filters, and laser windows.',
    how: [
      'Measure angles from the normal to the surface, not from the surface.',
      'Snell’s law: n₁·sin θ₁ = n₂·sin θ₂. Example (default air to glass, n = 1 to 1.5, 30°): sin θ₂ = 0.5/1.5 = 0.333, so θ₂ = 19.47°.',
      'Brewster angle: tan θ<sub>B</sub> = n₂/n₁ = 1.5, so θ<sub>B</sub> = 56.31°.',
      'Critical angle: sin θ<sub>c</sub> = n₂/n₁. It exists only when going from the denser medium to the less dense one, so there is none in this example.',
      'The Fresnel equations give the reflected power for each polarisation. Here it is 5.8% for perpendicular (s) and 2.5% for parallel (p).'
    ],
    why: 'The wave crests must line up along the boundary on both sides. The wave travels more slowly in the denser medium, so its wavelength is shorter there, and the only way for the crests to match is for the wave to turn toward the normal. If the wave is leaving the denser medium and the angle is steep enough, no transmitted angle can satisfy the match, and everything reflects. At the Brewster angle the reflected and refracted rays are at right angles, and the dipoles in the material cannot radiate along the reflected direction for parallel polarisation.',
    watch: [
      'Measuring the angle from the surface.',
      'Looking for a critical angle when going from low n to high n.',
      'Mixing up the two polarisations. The Brewster angle applies only to parallel (p) polarisation.',
      'Leaving the calculator in radians when the angles are in degrees.'
    ],
    vids: [['oct', 'Snell’s law index of refraction'], ['vanbiezen', 'Brewster’s angle polarization by reflection'], ['khan', 'total internal reflection critical angle']]
  });

  L('em-loss-tangent', {
    what: 'In a material that is both a dielectric and a conductor, an electric field drives two currents: conduction current σE and displacement current ωεE. Their ratio is the loss tangent. It tells you whether the material behaves as a conductor or an insulator at a given frequency, which changes with frequency.',
    how: [
      'Compute ωε = 2πf·ε<sub>r</sub>ε₀. Example (default seawater-like values: 1 GHz, ε<sub>r</sub> = 81): ωε = 2π × 10⁹ × 81 × 8.854×10⁻¹² = 4.51 S/m.',
      'Loss tangent = σ/(ωε) = 4/4.51 = 0.888.',
      'Classify: much greater than 1 is a good conductor, much less than 1 is a low-loss dielectric. Here it is close to 1, so neither approximation applies.',
      'The two currents are equal when f = σ/(2πε) = 888 MHz.',
      'Charge relaxation time ε/σ = 0.179 ns is how fast free charge inside the material spreads to the surface.'
    ],
    why: 'The Ampere-Maxwell law has two source terms: J = σE and ∂D/∂t, which becomes jωεE for sinusoidal fields. Conduction current is in phase with E and turns energy into heat. Displacement current is 90° ahead and stores energy. The angle whose tangent is their ratio is how far the total current falls short of being purely reactive. Displacement current grows with frequency, so the same material can be a conductor at low frequency and a dielectric at high frequency.',
    watch: [
      'Calling a material a conductor or an insulator without saying at what frequency.',
      'Leaving out ε<sub>r</sub> or the 2π.',
      'Confusing the loss angle δ with skin depth, which uses the same symbol.',
      'Assuming σ and ε<sub>r</sub> are constant with frequency. For water and many dielectrics they are not.'
    ],
    vids: [['furse', 'loss tangent lossy dielectric'], ['empossible', 'loss tangent complex permittivity'], ['edmunds', 'displacement current']]
  });

  L('em-hall', {
    what: 'When current flows through a slab in a magnetic field, the carriers are pushed to one side and a voltage appears across the slab. This Hall voltage is used to measure magnetic fields and currents, and to find the density and sign of the carriers in a semiconductor.',
    how: [
      'Set up the geometry: current along the slab, B through its thickness t, and the Hall voltage across its width.',
      'Hall voltage: V<sub>H</sub> = I·B/(n·q·t).',
      'Example (defaults: 1 A, 1 T, t = 1 mm, n = 10²⁵ per m³): V<sub>H</sub> = 1/(10²⁵ × 1.602×10⁻¹⁹ × 0.001) = 0.624 mV.',
      'To find the carrier density from a measurement, rearrange: n = I·B/(V<sub>H</sub>·q·t).',
      'The Hall coefficient is R<sub>H</sub> = 1/(n·q) = 6.24×10⁻⁷ m³/C. Its sign tells you whether electrons or holes carry the current.'
    ],
    why: 'The magnetic force q·v×B pushes the moving carriers toward one edge. Charge builds up there until the electric field it creates balances the magnetic force, so qE = qvB. The drift velocity is v = I/(nqA), so fewer carriers must move faster for the same current, feel more force, and produce more voltage. That is why semiconductors, with far fewer carriers than metals, make good Hall sensors.',
    watch: [
      'Using the wrong dimension. t is the thickness along B, not the width the voltage is measured across.',
      'Expecting a usable voltage from a metal. With n near 10²⁹ per m³ the result is too small for most uses.',
      'Ignoring the sign. It is the piece of information that identifies the carrier type.',
      'Applying the single-carrier formula to a material where electrons and holes both carry significant current.'
    ],
    vids: [['oct', 'Hall effect'], ['vanbiezen', 'Hall effect Hall voltage'], ['edmunds', 'Hall effect semiconductor']]
  });

  L('em-drift', {
    what: 'Current density J is the current per unit cross-section of a conductor. Drift velocity is the average speed at which the electrons actually move along the wire. These connect the circuit quantities (current, resistance) to what happens inside the material, and J is what sets heating in wires and PCB traces.',
    how: [
      'Current density: J = I/A. Example (default 10 A in 1 mm²): J = 10/10⁻⁶ = 10⁷ A/m², which is 10 A/mm².',
      'Drift velocity: v<sub>d</sub> = J/(n·q) = 10⁷/(8.5×10²⁸ × 1.602×10⁻¹⁹) = 0.73 mm/s.',
      'Field in the conductor (Ohm’s law at a point): E = ρ·J = 1.68×10⁻⁸ × 10⁷ = 0.168 V/m.',
      'Heat produced per unit volume: ρJ² = 1.68×10⁶ W/m³.'
    ],
    why: 'Electrons in a metal move randomly at very high speed, and a field adds only a slow average drift on top. Current is charge crossing a surface per second, which is the carrier density times the charge times the drift velocity times the area. The density of free electrons in copper is so large that a drift of under a millimetre per second carries 10 A. The lamp still lights at once because the field that sets all the electrons drifting travels along the wire at close to the speed of light.',
    watch: [
      'Using mm² for area without converting to m².',
      'Expecting drift velocity to be fast. A fraction of a millimetre per second is normal.',
      'Confusing J = I/A with J = σE. Both are true, and E = ρJ links them.',
      'Using a free-electron density for copper on another metal.'
    ],
    vids: [['oct', 'drift velocity current density'], ['vanbiezen', 'drift velocity of electrons in a wire'], ['khan', 'current density drift velocity']]
  });

  L('em-breakdown', {
    what: 'Every insulator has a field strength above which it stops insulating and conducts, often destructively. For a uniform field, the breakdown voltage is that strength times the thickness. You use this to size clearances, insulation thickness, and capacitor voltage ratings.',
    how: [
      'Look up the dielectric strength of the material. The default 3 MV/m (3 kV/mm) is the usual textbook figure for dry air.',
      'Breakdown voltage: V = E<sub>strength</sub>·d. Example (default 1 mm gap): 3 kV/mm × 1 mm = 3,000 V.',
      'Divide by a safety factor for the working voltage. With a factor of 2: 1,500 V.',
      'Compare your applied voltage with the working voltage, not with the breakdown voltage.'
    ],
    why: 'In a strong enough field, a stray free electron gains enough energy between collisions to knock more electrons loose, and those do the same. The avalanche turns the insulator into a conductor. In a uniform field, E = V/d everywhere, so breakdown starts when V/d reaches the material’s limit. Real electrodes with sharp edges concentrate the field locally, so breakdown starts there at a much lower voltage than the uniform-field estimate.',
    watch: [
      'Treating the result as exact. Humidity, pressure, temperature, contamination, and electrode shape all change it.',
      'Applying the uniform-field formula to points, wires, or sharp edges.',
      'Using it for very small air gaps, which follow Paschen’s law and do not scale with distance in the same way.',
      'Designing with no safety factor, or comparing RMS voltage with a limit that the peak voltage must meet.'
    ],
    vids: [['vanbiezen', 'dielectric strength breakdown voltage'], ['oct', 'dielectric strength capacitor'], ['electroboom', 'dielectric breakdown']]
  });

  L('em-maxwell', {
    what: 'Maxwell’s four equations, with the constitutive relations and boundary conditions, describe all of classical electromagnetics. This page lists them in differential, integral, and phasor form along with the vector identities you need to work with them. Every other formula in this section is one of these equations applied to a particular geometry.',
    how: [
      'Pick the form that fits the problem. Use the integral form when symmetry lets you choose a surface or path on which the field is constant.',
      'Use the differential form to derive wave equations or to check whether a given field is possible, for example by testing that ∇·B = 0.',
      'Use the phasor form for sinusoidal steady state, replacing each time derivative with jω.',
      'Bring in the constitutive relations D = εE, B = μH, and J = σE to connect the fields to the material.',
      'At an interface between two materials, apply the boundary conditions to link the fields on the two sides.'
    ],
    why: 'Gauss’s law says charge is the source of electric flux, and its magnetic twin says there is no magnetic charge. Faraday’s law says a changing magnetic field makes a circulating electric field. The Ampere-Maxwell law says that current and a changing electric field both make a circulating magnetic field. The last two feed each other, which is why a disturbance in the fields travels as a wave. The integral and differential forms say the same thing, linked by the divergence theorem and Stokes’s theorem.',
    watch: [
      'Dropping the displacement current term ∂D/∂t. Without it there are no waves and the equations break charge conservation.',
      'Mixing up D with E, or B with H. They differ by ε and μ.',
      'Getting the direction of the normal wrong in the boundary conditions.',
      'Using the phasor form for signals that are not sinusoidal steady state.'
    ],
    vids: [['furse', 'Maxwell’s equations'], ['3b1b', 'divergence and curl Maxwell’s equations'], ['empossible', 'Maxwell’s equations']]
  });
})();
