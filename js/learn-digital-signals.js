// Lessons for the tools in tools-digital-signals.js.
(function () {
  'use strict';
  const L = EE.learn;

  // ---------- Digital and embedded ----------

  L('dg-base', {
    what: 'A number base sets how many digit symbols you have and what each position is worth. Computers store everything in base 2, and engineers write those bits in hex (base 16) or octal (base 8) because each hex digit stands for exactly four bits. You convert between bases every time you read a register value, a memory address, or a datasheet bit field.',
    how: [
      'To read a number in any base, multiply each digit by the base raised to its position and add. FF in hex is 15·16 + 15 = 255.',
      'To convert a decimal integer to another base, divide by the new base over and over and read the remainders from last to first. Example: 255 ÷ 16 = 15 remainder 15, then 15 ÷ 16 = 0 remainder 15, so 255 = FF.',
      'For the fraction, multiply by the new base over and over and read off the integer parts. 0.625 × 16 = 10.0, and 10 is the digit A, so 255.625 = FF.A in hex.',
      'Between binary and hex, skip the arithmetic: group the bits in fours from the point outward. 1111 1111.1010 is FF.A.'
    ],
    why: 'Positional notation writes a value as a sum of digits times powers of the base. Dividing by the base peels off the lowest digit as the remainder, which is why the remainders come out in reverse order. Hex and octal line up with binary because 16 and 8 are powers of 2, so one digit maps to a fixed group of bits.',
    watch: [
      'Reading the remainders in the order you found them. The first remainder is the least significant digit.',
      'Expecting every decimal fraction to end in binary. 0.1 repeats forever in base 2, which is where floating point rounding comes from.',
      'Grouping bits for hex starting from the wrong end. Group from the binary point, and pad the outer groups with zeros.'
    ],
    vids: [['neso', 'number system conversion'], ['oct', 'decimal to binary hexadecimal conversion']]
  });

  L('dg-signed', {
    what: 'Signed-number codes let a fixed number of bits hold negative values. Two’s complement is the one almost every processor uses. One’s complement and sign-magnitude show up in older hardware, checksums, and floating point. You need this to read a signed register correctly and to know the range a variable can hold.',
    how: [
      'Write the magnitude in binary at the full width. Example: 42 in 8 bits is 0010 1010.',
      'For two’s complement of a negative number, invert every bit and add 1: 1101 0101 + 1 = 1101 0110, which is 0xD6. That is −42.',
      'One’s complement stops after the inversion (1101 0101). Sign-magnitude keeps the magnitude and sets the top bit (1010 1010).',
      'To decode a two’s complement pattern, give the top bit a negative weight: −128 + 64 + 16 + 4 + 2 = −42.',
      'Check the range. In n bits two’s complement holds −2ⁿ⁻¹ to 2ⁿ⁻¹ − 1, which is −128 to 127 for 8 bits.'
    ],
    why: 'Two’s complement stores −x as 2ⁿ − x. Adding that to x gives 2ⁿ, which is zero once the carry out of the top bit is dropped, so the same adder handles signed and unsigned numbers with no extra logic. The other two codes have two patterns for zero and need special handling in arithmetic, which is why they lost.',
    watch: [
      'Forgetting the width. 1101 0110 is −42 in 8 bits but +214 if you read it as a 16-bit value.',
      'Widening a negative number with zeros. Copy the sign bit into the new upper bits (sign extension).',
      'Negating the most negative value. −128 has no positive partner in 8 bits, so negating it gives −128 again.'
    ],
    vids: [['neso', 'twos complement'], ['beneater', 'negative numbers in binary'], ['intermation', 'twos complement representation']]
  });

  L('dg-arith', {
    what: 'This is what an ALU does: add, subtract, or multiply two fixed-width binary numbers and set the status flags. The flags tell the program whether the result is zero (Z), negative (N), carried out of the top bit (C), or overflowed as a signed number (V). You need them to understand conditional branches and to catch arithmetic that does not fit.',
    how: [
      'Line up the two numbers and add column by column from the right, carrying into the next column.',
      'Example (defaults): 1011 0101 + 0110 1110. As unsigned numbers that is 181 + 110 = 291, which does not fit in 8 bits. The 8 bits kept are 0010 0011 = 35 and the carry out sets C = 1.',
      'Read the same bits as signed: −75 + 110 = 35. That fits, so V = 0.',
      'For addition, V = 1 only when both inputs have the same sign and the result has the other sign.',
      'Subtract by adding the inverted B plus 1. In this tool C after a subtraction means no borrow.'
    ],
    why: 'The adder does not know whether its inputs are signed. It produces one bit pattern, and C and V report whether that pattern is right under each reading: C for unsigned, V for signed. Subtraction as A + NOT B + 1 works because NOT B + 1 is the two’s complement of B.',
    watch: [
      'Treating carry and overflow as the same thing. The default example has C = 1 and V = 0.',
      'Assuming the carry flag means the same after a subtraction on every processor. ARM stores no borrow, and x86 stores borrow.',
      'Expecting a full product from an n-bit multiply. Only the low n bits are kept.'
    ],
    vids: [['neso', 'binary addition and subtraction'], ['intermation', 'carry and overflow flags'], ['beneater', 'binary adder']]
  });

  L('dg-bitwise', {
    what: 'Bitwise operations act on each bit position separately: AND, OR, XOR, NOT, shifts, and rotates. They are how firmware sets, clears, toggles, and tests single bits in hardware registers, and how fast multiply and divide by powers of two are done.',
    how: [
      'Write both numbers in binary at the same width. Example: 0xB5 = 1011 0101 and 0x6E = 0110 1110.',
      'Apply the operation column by column. AND gives 1 only where both bits are 1: 0010 0100 = 0x24. OR gives 1 where either is 1: 0xFF. XOR gives 1 where they differ: 0xDB.',
      'Shift left by 2 moves every bit two places up and fills with zeros: 1101 0100 = 0xD4. Bits pushed past the width are lost.',
      'Shift right has two forms. Logical fills with zeros (0x2D). Arithmetic copies the sign bit (0xED), which keeps a negative number negative.',
      'Use masks for single bits: OR with 1 &lt;&lt; k to set bit k, AND with NOT (1 &lt;&lt; k) to clear it, XOR with 1 &lt;&lt; k to toggle it.'
    ],
    why: 'Each result bit depends only on the input bits in the same column, so the hardware is one gate per bit and there are no carries. A shift left by one doubles the value because every bit moves to a position worth twice as much. An arithmetic shift right copies the sign bit so the two’s complement value is halved and keeps its sign.',
    watch: [
      'Mixing up the bitwise operators (&amp;, |) with the logical ones (&amp;&amp;, ||) in C.',
      'Right-shifting a signed value and expecting zeros to come in. Whether you get a logical or arithmetic shift depends on the type.',
      'Clearing a bit with AND against the mask instead of the inverted mask. That clears every other bit.'
    ],
    vids: [['neso', 'bitwise operators'], ['mitchdavis', 'bit manipulation registers'], ['intermation', 'bitwise operations']]
  });

  L('dg-ieee', {
    what: 'IEEE 754 is the standard format for floating point numbers. It packs a sign bit, an exponent, and a fraction into 32 or 64 bits, like scientific notation in base 2. Knowing the layout explains why some decimals cannot be stored exactly and lets you read a float out of a memory dump or a serial stream.',
    how: [
      'Write the magnitude in binary. Example: 6.75 = 110.11.',
      'Normalize so there is a single 1 before the point: 1.1011 × 2².',
      'The sign bit is 1 for a negative number.',
      'Add the bias to the exponent. Single precision uses a bias of 127, so 2 + 127 = 129 = 1000 0001.',
      'The fraction field is the bits after the point, padded with zeros to 23 bits: 1011 000... The leading 1 is not stored.',
      'Join sign, exponent, and fraction: 1 | 1000 0001 | 1011 0...0 = 0xC0D80000 for −6.75.'
    ],
    why: 'A normalized binary number always starts with 1, so the format leaves that bit out and gains one bit of precision. The exponent is stored with a bias, not as a signed number, so larger floats have larger bit patterns and can be compared like integers. An exponent field of all zeros or all ones is set aside for zero, subnormals, infinity, and NaN.',
    watch: [
      'Storing the true exponent and forgetting the bias.',
      'Putting the leading 1 into the fraction field.',
      'Comparing floats for exact equality. Values such as 0.1 are rounded when stored, and the tool shows the rounding error.',
      'Reading the bytes in the wrong order on a little-endian machine.'
    ],
    vids: [['neso', 'IEEE 754 floating point'], ['intermation', 'IEEE 754 single precision'], ['oct', 'IEEE 754 floating point binary']]
  });

  L('dg-gray', {
    what: 'Gray code is a binary code in which each count differs from the one before it in exactly one bit. It is used on rotary and linear encoders, on the axes of Karnaugh maps, and for passing counters between clock domains, wherever a reading taken mid-change must not be wildly wrong.',
    how: [
      'Binary to Gray: keep the top bit. Each lower Gray bit is the XOR of that binary bit and the binary bit to its left.',
      'Example: binary 1011. Top bit 1. Then 1 XOR 0 = 1, 0 XOR 1 = 1, 1 XOR 1 = 0. Gray code is 1110.',
      'The shortcut is g = b XOR (b shifted right by one).',
      'Gray to binary: keep the top bit. Each lower binary bit is the XOR of the binary bit you just found and the next Gray bit.'
    ],
    why: 'In plain binary a step such as 0111 to 1000 flips four bits. Real bits never flip at the same instant, so a reading taken during the change can be any value. With only one bit changing per step, a reading taken mid-change is either the old value or the new one. The XOR rule works because a Gray bit records whether two neighboring binary bits differ.',
    watch: [
      'Using the binary-to-Gray rule in both directions. Decoding chains through the bits from the top down, using each binary bit as you find it.',
      'Doing arithmetic on Gray code. Convert to binary first.'
    ],
    vids: [['neso', 'gray code conversion'], ['aae', 'gray code binary conversion']]
  });

  L('dg-bcd', {
    what: 'Binary-coded decimal stores each decimal digit in its own group of four bits. It is used where numbers are shown to people or must stay exact in decimal: seven-segment displays, real-time clock chips, and meters. Excess-3 is a variant that adds 3 to each digit before encoding.',
    how: [
      'Split the decimal number into digits. Example: 1987 is 1, 9, 8, 7.',
      'Write each digit as a 4-bit binary number: 0001 1001 1000 0111.',
      'For excess-3, add 3 to each digit first: 4, 12, 11, 10 gives 0100 1100 1011 1010.',
      'To decode, cut the bits into groups of four and read each group as one digit. A group above 1001 is not valid BCD.'
    ],
    why: 'BCD trades storage for easy conversion to and from decimal digits, since each group drives one display digit with no division. Four bits have 16 patterns and BCD uses 10 of them, so it needs more bits than plain binary: 16 against 11 for 1987. Excess-3 makes the nines complement of a digit a plain bit inversion, which simplified decimal subtraction in early machines.',
    watch: [
      'Confusing BCD with plain binary. 1987 in binary is 111 1100 0011, a different pattern.',
      'Adding BCD numbers with a binary adder and forgetting the correction. When a digit sum passes 9 you add 6 to that digit.'
    ],
    vids: [['neso', 'BCD code'], ['aae', 'BCD and excess-3 code']]
  });

  L('dg-ascii', {
    what: 'ASCII assigns a 7-bit number to each letter, digit, punctuation mark, and control character. It is the base of nearly all text sent over serial links and stored in files. You need the mapping to read a logic analyzer or serial capture and to write code that parses text.',
    how: [
      'Look up each character’s code. Example: H is 0x48, e is 0x65, l is 0x6C, o is 0x6F.',
      '“Hello” is the five bytes 48 65 6C 6C 6F.',
      'Write each byte in binary for the bits on the wire: 0x48 is 0100 1000.',
      'Use the landmarks to work without a table: digits start at 0x30, capitals at 0x41, and lower case at 0x61.'
    ],
    why: 'The codes were laid out so that common operations are simple bit tricks. A digit character is 0x30 plus its value, so subtracting 0x30 turns it into a number. Upper and lower case letters differ only in bit 5, so one bit flips the case.',
    watch: [
      'Confusing the character ’5’ (0x35) with the number 5.',
      'Forgetting line endings. A new line is 0x0A on Unix systems and the pair 0x0D 0x0A on Windows and many serial devices.',
      'Assuming one byte per character for text outside the ASCII range.'
    ],
    vids: [['intermation', 'ASCII character encoding'], ['neso', 'ASCII code'], ['beneater', 'serial ASCII']]
  });

  L('dg-bool', {
    what: 'A Boolean expression describes a logic function with AND, OR, and NOT. Simplifying it means finding an equal expression with fewer terms, which means fewer gates. This tool builds the truth table, lists the minterms, and finds the minimum sum of products and product of sums.',
    how: [
      'Build the truth table: evaluate the expression for every combination of inputs.',
      'List the rows where the output is 1. Those row numbers are the minterms. Example: A’B + AC + BC is 1 for rows 2, 3, 5, and 7.',
      'Put the 1s on a Karnaugh map and circle the largest groups of 1, 2, 4, or 8 neighboring cells. Each group is a product term with the changing variables dropped.',
      'Here the groups are A’B (cells 2, 3) and AC (cells 5, 7). The term BC covers cells 3 and 7, which are already covered, so it is dropped.',
      'The minimum sum of products is A’B + AC. For the product of sums, group the 0s and invert with De Morgan’s theorem.'
    ],
    why: 'Two product terms that differ in only one variable combine, because XY + XY’ = X. A Karnaugh map puts such terms side by side so you can see the combinations. The tool does the same merging by the Quine-McCluskey method, which is the K-map procedure written as an algorithm. The dropped BC term is the consensus of the other two.',
    watch: [
      'Circling groups that are not a power of two in size, or missing groups that wrap around the map edges.',
      'Keeping a redundant term because it is a prime implicant. Only terms needed to cover a 1 belong in the answer.',
      'Getting precedence wrong. NOT binds first, then AND, then OR.'
    ],
    vids: [['neso', 'karnaugh map'], ['aae', 'K-map simplification'], ['oct', 'boolean algebra simplification']]
  });

  L('dg-minterms', {
    what: 'This minimizes a logic function given as a list of minterms, the input combinations where the output is 1. Don’t-care terms are combinations that never occur or whose output does not matter. It is the usual starting point when a design begins from a truth table or a state table.',
    how: [
      'Number the truth table rows with A as the most significant bit. Minterm 5 with four variables is 0101, or A’BC’D.',
      'Mark the minterms on a K-map. Example: Σm(0, 2, 5, 7, 8, 10, 13, 15).',
      'Circle the largest groups. Cells 0, 2, 8, 10 are the four corners and form one group where B = 0 and D = 0: the term B’D’.',
      'Cells 5, 7, 13, 15 form a group where B = 1 and D = 1: the term BD.',
      'The answer is B’D’ + BD. Use a don’t-care cell in a group when it makes the group larger, and ignore it otherwise.'
    ],
    why: 'A group of 2ᵏ neighboring cells removes k variables, because those variables take both values inside the group and so do not affect the output. Don’t-cares can be counted as 1 or 0, whichever gives larger groups. Quine-McCluskey tabulates the same merging, so it works past the four or five variables a map can show.',
    watch: [
      'Forgetting that the four corners of a 4-variable map are neighbors.',
      'Covering every don’t-care. They are optional.',
      'Using the wrong bit order for the minterm numbers.'
    ],
    vids: [['neso', 'k map dont care'], ['neso', 'quine mccluskey method'], ['aae', 'K-map minterms']]
  });

  L('dg-gates', {
    what: 'This page shows the basic logic gates with their symbols, Boolean expressions, and truth tables. Gates are the building blocks of every digital circuit, and reading a truth table is the first skill in digital design.',
    how: [
      'Find the gate and read its truth table row by row: each row is one input combination and the output it gives.',
      'Learn each gate by its one-line rule. AND is 1 only when all inputs are 1. OR is 1 when any input is 1. XOR is 1 when the inputs differ.',
      'NAND, NOR, and XNOR are the same gates with the output inverted.',
      'To analyze a circuit, work from the inputs to the output and write the value at each gate output.'
    ],
    why: 'Any logic function can be built from AND, OR, and NOT. NAND alone, or NOR alone, is also enough, which is why they are called universal gates. In CMOS the inverting gates are the natural ones to build, so real designs lean on NAND and NOR.',
    watch: [
      'Mixing up XOR and OR. They differ only when both inputs are 1.',
      'Missing the inversion bubble on a symbol.',
      'Thinking NAND means both inputs inverted then ANDed. It is the AND output inverted.'
    ],
    vids: [['neso', 'logic gates'], ['beneater', 'logic gates from transistors'], ['oct', 'logic gates truth tables']]
  });

  L('dg-flipflops', {
    what: 'A flip-flop stores one bit and changes only on a clock edge. The characteristic table tells you the next state for given inputs. The excitation table runs the other way: it tells you which inputs cause a wanted change of state. You use the first to analyze a circuit and the second to design counters and state machines.',
    how: [
      'To analyze, look up the present state Q and the inputs in the characteristic table and read the next state.',
      'To design, write the state table: present state and wanted next state for each flip-flop.',
      'For each transition (0 to 0, 0 to 1, 1 to 0, 1 to 1), read the required inputs from the excitation table. X entries are don’t-cares.',
      'Minimize the logic for each flip-flop input with a K-map.'
    ],
    why: 'The D flip-flop copies its input, so its next state equals D. The JK adds hold, set, reset, and toggle in one device, and the T either holds or toggles. Because a JK can reach a given next state in more than one way, its excitation table is full of don’t-cares, which often gives simpler input logic.',
    watch: [
      'Using the characteristic table where the excitation table is needed during design.',
      'Treating a latch as a flip-flop. A latch follows its input while enabled, and a flip-flop samples on an edge.',
      'Using the forbidden SR input combination.'
    ],
    vids: [['neso', 'flip flop excitation table'], ['aae', 'flip flops explained'], ['beneater', 'JK flip flop']]
  });

  L('dg-timing', {
    what: 'Every path between two flip-flops has to meet setup and hold requirements. Setup decides how fast the clock can run. Hold decides whether the circuit works at all. This is the core calculation of static timing analysis for FPGAs and digital ICs.',
    how: [
      'Follow the data: it leaves the first flip-flop after the clock-to-Q delay, passes through logic, and must arrive a setup time before the next clock edge.',
      'Minimum period: T = t<sub>cq,max</sub> + t<sub>logic,max</sub> + t<sub>setup</sub> − skew. Example: 0.5 + 4 + 0.3 − 0.1 = 4.7 ns, so the maximum clock is 1/4.7 ns, about 213 MHz.',
      'Setup slack is the period minus that minimum: 10 − 4.7 = 5.3 ns.',
      'Hold check uses the fastest path: t<sub>cq,min</sub> + t<sub>logic,min</sub> − t<sub>hold</sub> − skew = 0.2 + 0.5 − 0.1 − 0.1 = 0.5 ns.',
      'Both slacks must be zero or positive.'
    ],
    why: 'A flip-flop needs its input steady for a short window around the clock edge, or its output can go metastable. Setup compares the slowest path with one clock period, so a longer period fixes it. Hold compares the fastest path with the same clock edge, so the period does not appear and slowing the clock cannot fix a hold violation. Skew moves the capturing edge later, which gives the data more time (helps setup) and lets new data race in (hurts hold).',
    watch: [
      'Using maximum delays for the hold check. Hold uses minimum delays.',
      'Trying to fix a hold violation by lowering the clock frequency.',
      'Getting the sign of skew backward. Here it is positive when the capturing clock arrives later.',
      'Leaving out clock jitter, which this tool does not include.'
    ],
    vids: [['neso', 'setup and hold time'], ['mutlu', 'timing and verification'], ['aae', 'setup time hold time flip flop']]
  });

  L('dg-noise', {
    what: 'Noise margin is how much noise a logic signal can pick up between a driver and a receiver and still be read correctly. Fan-out is how many inputs one output can drive while keeping valid levels. You check both when connecting parts from different logic families or loading one output with many inputs.',
    how: [
      'Take four voltages from the datasheets: the driver’s V<sub>OH</sub> minimum and V<sub>OL</sub> maximum, and the receiver’s V<sub>IH</sub> minimum and V<sub>IL</sub> maximum.',
      'High margin: NM<sub>H</sub> = V<sub>OH</sub> − V<sub>IH</sub> = 2.4 − 2.0 = 0.4 V.',
      'Low margin: NM<sub>L</sub> = V<sub>IL</sub> − V<sub>OL</sub> = 0.8 − 0.4 = 0.4 V.',
      'Fan-out in each state is the driver current divided by one input’s current, rounded down: 400 µA / 40 µA = 10 high, and 16 mA / 1.6 mA = 10 low.',
      'The usable fan-out is the smaller of the two.'
    ],
    why: 'A driver guarantees its output is beyond a certain level, and a receiver guarantees it reads anything beyond a less strict level. The gap between the two is the margin for noise, ground shifts, and ringing. The output voltage guarantees hold only up to a rated current, so the number of inputs you can hang on it is that current divided by what each input draws.',
    watch: [
      'Using typical values. Margins come from worst-case minimum and maximum figures.',
      'A negative margin when mixing families, such as a 3.3 V output into a 5 V CMOS input.',
      'Applying DC fan-out to CMOS. CMOS inputs draw almost no DC current, and the real limit is capacitive load and edge speed.'
    ],
    vids: [['aae', 'noise margin logic families'], ['neso', 'noise margin fan out']]
  });

  L('dg-uart', {
    what: 'A UART sends bits at an agreed baud rate with no shared clock. Each end makes its own bit timing by dividing a clock, so the divisor must be a whole number and the real baud rate is usually a little off. This tool finds the divisor and the error so you know whether the link will be reliable.',
    how: [
      'Divide the UART clock by the oversampling factor times the baud rate. Example: 16 MHz / (16 × 9600) = 104.17.',
      'Round to a whole number: 104.',
      'Work back to the real rate: 16 MHz / (16 × 104) = 9615.4 baud.',
      'Error = (9615.4 − 9600) / 9600 = +0.16%.',
      'Check the register convention. Many microcontrollers want divisor − 1, which is 103 here.'
    ],
    why: 'The receiver resynchronizes on each start bit and then samples every bit at its own rate. Any rate mismatch builds up across the frame, and by the last bit the sample point has drifted by the error times the number of bits. If the drift from both ends together approaches half a bit, the last bit is misread. That is the reason for the rule of thumb of about 2% to 3% total for a 10-bit frame.',
    watch: [
      'Forgetting the minus 1 when the register stores divisor − 1.',
      'Choosing a clock that gives large errors at standard rates. Crystals such as 11.0592 MHz exist because they divide exactly.',
      'Counting only your own end’s error. The two ends add.'
    ],
    vids: [['beneater', 'UART serial'], ['mitchdavis', 'UART bare metal'], ['circuitbread', 'UART baud rate']]
  });

  L('dg-timer', {
    what: 'A hardware timer counts clock ticks and resets at a top value, which sets the frequency of an interrupt or a PWM output. The prescaler divides the clock first so that slow frequencies fit in the counter. The number of counts per period also sets how finely you can adjust the PWM duty cycle.',
    how: [
      'Counts per period = clock / (prescaler × target frequency). Example: 16 MHz / (1 × 1 kHz) = 16,000.',
      'Pick the smallest prescaler whose count fits the timer width. 16,000 fits a 16-bit timer, so the prescaler is 1.',
      'The top or reload value is counts − 1 = 15,999, because the counter starts at zero.',
      'PWM resolution is log₂(counts) = log₂(16,000), about 13.97 bits. One duty step is 1/16,000 = 0.00625%.',
      'If the count is not a whole number, round it and recompute the real frequency.'
    ],
    why: 'The timer counts 0, 1, ... up to top and then wraps, so one period is top + 1 ticks. A larger prescaler makes each tick longer, which reaches lower frequencies but leaves fewer ticks per period and so coarser duty steps. That is why you pick the smallest prescaler that fits.',
    watch: [
      'Loading the count where the register wants count − 1.',
      'Asking for a high PWM frequency and a high resolution together. Their product is fixed by the timer clock.',
      'Forgetting that center-aligned PWM runs at half the frequency for the same top value.'
    ],
    vids: [['mitchdavis', 'timer prescaler'], ['embedded', 'PWM timer microcontroller'], ['philslab', 'STM32 timer PWM']]
  });

  L('dg-i2c', {
    what: 'I²C lines are open-drain: devices can only pull them low, and a resistor pulls them back high. The resistor has a lower limit, set by how much current a device can sink, and an upper limit, set by how fast the line must rise against the bus capacitance. You pick a value between the two.',
    how: [
      'Minimum: R<sub>min</sub> = (V<sub>DD</sub> − 0.4 V) / I<sub>OL</sub>. Example at 3.3 V, standard mode, 3 mA: (3.3 − 0.4) / 0.003 = 967 Ω.',
      'Maximum: R<sub>max</sub> = t<sub>r</sub> / (0.8473 × C<sub>b</sub>). With a 1000 ns rise limit and 100 pF: 1 µs / (0.8473 × 100 pF) = 11.8 kΩ.',
      'Pick a standard value between them. Lower values give faster edges and use more current.',
      'Estimate C<sub>b</sub> by adding each device’s pin capacitance to the trace or cable capacitance.'
    ],
    why: 'When a device pulls the line low, the resistor current flows into its pin. Too small a resistor means more current than the pin can sink while holding a valid low level. When the line is released, the resistor charges the bus capacitance as an RC circuit, and the specification measures rise time from 30% to 70% of V<sub>DD</sub>. That interval is RC·ln(0.7/0.3) = 0.8473·RC, which is where the constant comes from.',
    watch: [
      'Fitting pull-ups on several boards of the same bus. They sit in parallel and can fall below the minimum.',
      'Ignoring cable capacitance on long runs.',
      'Using a standard-mode value at 400 kHz. The rise time limit is tighter in fast mode.',
      'Supplies of 2 V or less, where the low-level limit changes and this tool does not apply it.'
    ],
    vids: [['beneater', 'I2C'], ['philslab', 'I2C pull-up resistor'], ['circuitbread', 'I2C pull up resistors']]
  });

  L('dg-debounce', {
    what: 'A mechanical switch bounces for a few milliseconds when it changes state, and a fast digital input sees that as many presses. An RC filter slows the edge so the bounces never reach the logic threshold. This tool sizes the capacitor for a given resistor and bounce time.',
    how: [
      'Find the bounce time from the switch datasheet or a scope capture. The example uses 10 ms.',
      'The capacitor charges through R as v(t) = V<sub>DD</sub>(1 − e<sup>−t/RC</sup>). Require that v stays under the threshold for the whole bounce time.',
      'Solve for C: C = t / [R · ln(V<sub>DD</sub> / (V<sub>DD</sub> − V<sub>th</sub>))]. Example: 0.01 / (10,000 × ln(5 / 2.5)) = 0.01 / 6931 = 1.44 µF.',
      'Choose the next standard value up, and feed the result into a Schmitt-trigger input.'
    ],
    why: 'Each time the contact closes it discharges the capacitor quickly, and each time it opens the capacitor starts to recharge through R. If the recharge during one bounce gap cannot reach the threshold, the logic input sees one clean transition. The formula is the RC charging equation solved for the time to reach the threshold.',
    watch: [
      'Driving a plain logic input with the slow edge. Use a Schmitt trigger so the slow ramp does not cause its own glitches.',
      'Leaving out a small series resistor on the switch side, so the contact takes the full discharge current.',
      'Making RC so large that quick presses are missed. The tool shows the settling time.'
    ],
    vids: [['beneater', 'switch debouncing'], ['eevblog', 'switch debounce'], ['w2aew', 'switch bounce']]
  });

  L('dg-parity', {
    what: 'A parity bit is one extra bit added to a word so the total number of 1s is even (even parity) or odd (odd parity). The receiver recounts and flags a mismatch. It is the simplest error check and is used in UART frames and memory.',
    how: [
      'Count the 1s in the data. Example: 1011001 has four.',
      'For even parity, add a bit that makes the total even. Four is already even, so the bit is 0.',
      'For odd parity, add the opposite: 1.',
      'In hardware, the even parity bit is the XOR of all the data bits.',
      'The receiver XORs every received bit, parity included. With even parity the result should be 0.'
    ],
    why: 'XOR of a set of bits is 1 exactly when an odd number of them are 1, so it works as a one-bit count. Flipping any single bit changes the count from even to odd, and the receiver sees it. Flipping two bits puts it back, so an even number of errors goes through unseen.',
    watch: [
      'Expecting parity to correct errors, or to catch two flipped bits. It does neither.',
      'Setting even parity on one end of a link and odd on the other.'
    ],
    vids: [['neso', 'parity bit'], ['beneater', 'error detection parity']]
  });

  L('dg-hamming', {
    what: 'The Hamming (7,4) code adds three parity bits to four data bits so the receiver can find and fix any single flipped bit. It is the standard first example of an error-correcting code, and the same idea protects ECC memory.',
    how: [
      'Place the bits in positions 1 to 7. Parity bits go at positions 1, 2, and 4, and data bits at 3, 5, 6, and 7.',
      'Compute each parity bit over its group: p₁ = d₁ ⊕ d₂ ⊕ d₄, p₂ = d₁ ⊕ d₃ ⊕ d₄, p₃ = d₂ ⊕ d₃ ⊕ d₄.',
      'Example: data 1011 gives p₁ = 1 ⊕ 0 ⊕ 1 = 0, p₂ = 1 ⊕ 1 ⊕ 1 = 1, p₃ = 0 ⊕ 1 ⊕ 1 = 0. The codeword is 0110011.',
      'To decode, recompute the three checks on the received word to get the syndrome bits s₁, s₂, s₃.',
      'Read s₃s₂s₁ as a binary number. Zero means no error. Any other value is the position of the flipped bit, so invert that bit.'
    ],
    why: 'Each parity bit covers the positions whose binary index has a particular bit set: p₁ covers 1, 3, 5, 7, p₂ covers 2, 3, 6, 7, and p₃ covers 4 to 7. A single error at position k fails exactly the checks that match the 1 bits of k, so the failed checks spell out k in binary. Three checks give eight outcomes, enough for no error plus seven positions.',
    watch: [
      'Putting data bits into positions 1, 2, or 4.',
      'Reading the syndrome in the wrong bit order.',
      'Trusting it with two errors. A double error makes the decoder flip a third, correct bit.'
    ],
    vids: [['3b1b', 'hamming codes'], ['beneater', 'hamming code error correction'], ['neso', 'hamming code']]
  });

  L('dg-crc', {
    what: 'A cyclic redundancy check is a short checksum added to a message so the receiver can detect corruption. It catches burst errors far better than parity or a simple sum, which is why Ethernet, USB, CAN, SD cards, and most file formats use one. You compute it when writing a driver or checking a captured frame.',
    how: [
      'Treat the message bits as the coefficients of a long polynomial and append as many zero bits as the CRC is wide.',
      'Divide by the generator polynomial using XOR in place of subtraction: wherever the leading bit is 1, XOR the generator in under it, then move one bit along.',
      'The remainder left at the end is the CRC.',
      'Apply the variant’s extra settings: the initial register value, bit reflection of the input and output, and the final XOR.',
      'Check your code with the standard test message. The CRC-32 of the text 123456789 is 0xCBF43926.'
    ],
    why: 'XOR division is polynomial division with coefficients that are 0 or 1, where adding and subtracting are the same operation. Sending the message with its remainder attached makes the whole frame divisible by the generator. An error pattern goes unseen only if it is itself a multiple of the generator, and generators are chosen so that short bursts and small numbers of bit errors never are.',
    watch: [
      'Matching only the polynomial. Two CRCs with the same polynomial give different answers if the initial value, reflection, or final XOR differ.',
      'Sending the CRC bytes in the wrong order.',
      'Treating a CRC as security. It detects accidents and is easy to forge.'
    ],
    vids: [['beneater', 'CRC cyclic redundancy check'], ['neso', 'cyclic redundancy check']]
  });

  L('dg-memory', {
    what: 'The number of address lines sets how many locations a memory or a processor can reach, and the word size sets how many bits each location holds. You use this to size memory chips, lay out a memory map, and work out how many address bits a decoder needs.',
    how: [
      'Locations = 2 raised to the number of address lines. Example: 16 lines give 2¹⁶ = 65,536 locations.',
      'Capacity in bits = locations × word size: 65,536 × 8 = 524,288 bits, which is 64 KiB.',
      'The highest address is locations − 1, or 0xFFFF.',
      'Going the other way, the lines needed for N locations is log₂ N rounded up. For 1000 locations that is 10 lines, which reach 1024.'
    ],
    why: 'Each address line is one bit, and n bits have 2ⁿ distinct patterns, so each added line doubles the reach. This is also why memory sizes come in powers of two and why the binary prefixes step by 1024.',
    watch: [
      'Confusing bits and bytes, or the 1000-based kB with the 1024-based KiB.',
      'Being off by one on the top address. The addresses run from 0 to 2ⁿ − 1.',
      'Rounding log₂ down. 1000 locations need 10 lines, and 9 lines reach only 512.'
    ],
    vids: [['beneater', 'RAM address decoding'], ['intermation', 'memory addressing'], ['neso', 'memory organization']]
  });

  L('dg-counter', {
    what: 'A counter is a chain of flip-flops that steps through a fixed sequence of states. The number of states is its modulus. Counters divide clock frequencies, time events, and sequence state machines. Ring counters, Johnson counters, and LFSRs are shift registers with feedback that trade state count for simpler decoding or pseudo-random sequences.',
    how: [
      'A binary counter with n flip-flops has 2ⁿ states. Example: 4 flip-flops count 0 to 15.',
      'Each stage halves the frequency, so the last stage gives f<sub>clk</sub> / 2ⁿ: 1 MHz / 16 = 62.5 kHz.',
      'For a counter of modulus M you need n = log₂ M rounded up. A mod-10 counter needs 4 flip-flops and leaves 16 − 10 = 6 states unused.',
      'A mod-M counter outputs f<sub>clk</sub> / M: 1 MHz / 10 = 100 kHz.',
      'With the same n flip-flops, a ring counter has n states, a Johnson counter has 2n, and a maximal-length LFSR has 2ⁿ − 1.'
    ],
    why: 'n bits have 2ⁿ patterns, and a binary counter visits all of them. A ring counter moves a single 1 around, so it uses only n patterns but needs no decoding. A Johnson counter feeds back the inverted output and doubles that. An LFSR feeds back the XOR of chosen taps. With the right taps it visits every state except all zeros, which would lock it up.',
    watch: [
      'Leaving the unused states of a truncated counter unhandled. The circuit must find its way back to the valid sequence if it powers up in one.',
      'Using a ripple counter where all outputs must change together. Its stages change one after another.',
      'Starting an LFSR at all zeros.'
    ],
    vids: [['neso', 'counters digital electronics'], ['aae', 'ring counter johnson counter'], ['beneater', 'binary counter']]
  });

  // ---------- Signals and DSP ----------

  L('sg-freq', {
    what: 'Frequency, period, angular frequency, and wavelength are four ways to describe the same repeating signal. You convert between them all the time: period for timing, ω for circuit equations, and wavelength for antennas and transmission lines.',
    how: [
      'Period is the inverse of frequency: T = 1/f. Example: 100 MHz gives 10 ns.',
      'Angular frequency: ω = 2πf = 6.283 × 10⁸ rad/s.',
      'Wavelength: λ = v/f. In free space v = c, so λ = 299,792,458 / 100 × 10⁶ = 2.998 m.',
      'In a cable, multiply c by the velocity factor first.',
      'A quarter wavelength here is 0.749 m, the length of a quarter-wave antenna or matching section.'
    ],
    why: 'One cycle takes T seconds, so 1/T cycles fit in a second. One cycle is 2π radians of phase, which gives the 2π in ω. A wave moving at speed v covers one wavelength per period, so λ = vT = v/f. Waves travel slower in a dielectric, by a factor of 1/√ε<sub>r</sub>, so the same frequency has a shorter wavelength inside a cable.',
    watch: [
      'Putting f in hertz into a formula that wants ω in rad/s, or the reverse. The answer is off by 2π.',
      'Using the free-space wavelength to cut a coax stub.',
      'Slipping a prefix: MHz with ns, or GHz with mm.'
    ],
    vids: [['oct', 'frequency period wavelength'], ['vanbiezen', 'frequency wavelength wave speed'], ['khan', 'amplitude period frequency wavelength']]
  });

  L('sg-alias', {
    what: 'Sampling turns a continuous signal into numbers taken at a fixed rate. If the signal has content above half the sample rate (the Nyquist frequency), that content shows up at a false lower frequency. This is aliasing. You check it when choosing an ADC sample rate and an anti-aliasing filter.',
    how: [
      'Find the Nyquist frequency: f<sub>s</sub>/2. Example: 10 kHz sampling gives 5 kHz.',
      'If the signal is below that, it is captured correctly.',
      'If not, subtract the nearest multiple of f<sub>s</sub> and take the absolute value: |7000 − 10,000| = 3000 Hz. A 7 kHz tone shows up at 3 kHz.',
      'To avoid aliasing, sample faster than twice the highest frequency present: more than 14 kHz for this tone.',
      'Put a low-pass filter ahead of the ADC to remove whatever is above f<sub>s</sub>/2.'
    ],
    why: 'Sampling copies the signal’s spectrum around every multiple of the sample rate. Samples of a 7 kHz tone taken at 10 kHz are identical to samples of a 3 kHz tone, so nothing after the sampler can tell them apart. If the original spectrum is narrower than f<sub>s</sub>/2 the copies do not overlap and the signal can be rebuilt exactly, which is the sampling theorem.',
    watch: [
      'Sampling at exactly twice the signal frequency. You need more than twice, with room for the filter’s transition band.',
      'Trying to filter out aliasing after the ADC. By then the alias sits on top of real signal.',
      'Counting only the wanted signal. Noise and interference above Nyquist fold down too.'
    ],
    vids: [['iain', 'sampling theorem aliasing'], ['vanveen', 'aliasing sampling'], ['neso', 'nyquist sampling theorem']]
  });

  L('sg-dft', {
    what: 'The discrete Fourier transform turns N time samples into N frequency bins, each a complex number giving the amplitude and phase of one frequency. The FFT is a fast way to compute it. It is how a spectrum analyzer view or a spectrogram is made.',
    how: [
      'For each bin k, multiply the samples by a complex sinusoid with k cycles in the record and add: X[k] = Σ x[n]·e<sup>−j2πkn/N</sup>.',
      'Bin k sits at frequency k·f<sub>s</sub>/N. Example: 8 samples at 8 kHz give 1 kHz bins.',
      'The example 1, 0, −1, 0, ... is a cosine with two cycles in the record, so all the energy is in bin 2 (2 kHz) and its mirror, bin 6. |X[2]| = 4.',
      'Turn a bin magnitude into a sine amplitude with 2|X|/N: 2 × 4 / 8 = 1.',
      'Check with Parseval: Σx² = 4 in time and Σ|X|²/N = (16 + 16)/8 = 4 in frequency.'
    ],
    why: 'Each bin is a correlation of the signal with a sinusoid at that bin’s frequency. Sinusoids with a whole number of cycles in the record are orthogonal, so each one picks out only its own component. A real signal splits each sinusoid between a positive and a negative frequency bin, which is why the upper half mirrors the lower half and why the factor of 2 appears.',
    watch: [
      'Reading |X[k]| as the amplitude. Scale by 2/N, or by 1/N at DC and at N/2.',
      'Treating bins above N/2 as new frequencies. For real input they mirror the lower bins.',
      'Expecting one clean line from a tone that does not land on a bin. It leaks into its neighbors.'
    ],
    vids: [['3b1b', 'fourier transform'], ['vanveen', 'discrete fourier transform'], ['brunton', 'discrete fourier transform']]
  });

  L('sg-fftres', {
    what: 'The spacing between FFT bins sets how close two tones can be and still show as separate peaks. It depends only on how long you record. This tool links sample rate, FFT size, record length, and resolution so you can plan a capture.',
    how: [
      'Bin spacing: Δf = f<sub>s</sub>/N. Example: 48,000 / 1024 = 46.9 Hz.',
      'Record length: N/f<sub>s</sub> = 21.3 ms. Bin spacing is one over this.',
      'The spectrum runs from 0 to f<sub>s</sub>/2 = 24 kHz, in N/2 + 1 = 513 bins.',
      'For a wanted resolution, N = f<sub>s</sub>/Δf. For 10 Hz: 48,000 / 10 = 4800 samples, or 8192 as the next power of two.',
      'That takes 1/10 Hz = 0.1 s of signal whatever the sample rate.'
    ],
    why: 'To tell two tones apart you have to watch long enough for them to drift a full cycle relative to each other, which takes 1/Δf seconds. Sampling faster adds samples and widens the frequency range, but the record covers the same time, so the bins are no finer. Zero padding interpolates between bins and adds no information.',
    watch: [
      'Raising the sample rate to get finer resolution. Record for longer.',
      'Counting zero padding as resolution.',
      'Forgetting the window. It widens every peak beyond one bin.'
    ],
    vids: [['vanveen', 'FFT frequency resolution'], ['iain', 'FFT resolution zero padding'], ['matlab', 'understanding the FFT']]
  });

  L('sg-conv', {
    what: 'Convolution combines an input sequence with a system’s impulse response to give the output. It is the basic operation of every FIR filter. Correlation is close kin and measures how alike two sequences are at each shift, which is how radar and GPS find delays.',
    how: [
      'Flip h, slide it across x one step at a time, multiply the overlapping samples, and add. Each position gives one output sample.',
      'Or use the table method: write a shifted, scaled copy of h for each sample of x and add the columns.',
      'Example: x = 1, 2, 3 and h = 1, 1, 1. The copies are (1, 1, 1), (0, 2, 2, 2), and (0, 0, 3, 3, 3). The column sums are 1, 3, 6, 5, 3.',
      'The length is N + M − 1 = 3 + 3 − 1 = 5.',
      'Check: the sum of the output equals the product of the two sums. 18 = 6 × 3.'
    ],
    why: 'Any input is a sum of scaled, shifted impulses. A linear time-invariant system answers each impulse with a scaled, shifted copy of its impulse response, and the output is the sum of those copies. That sum is the convolution formula. It is also how you multiply polynomials, which is why the table looks like long multiplication.',
    watch: [
      'Forgetting to flip one sequence when using the sliding method. Without the flip you are computing correlation.',
      'Getting the output length or the starting index wrong.',
      'Swapping the order in correlation. Convolution does not care about order, and correlation does.'
    ],
    vids: [['iain', 'convolution explained'], ['neso', 'discrete time convolution'], ['3b1b', 'convolution']]
  });

  L('sg-fir', {
    what: 'An FIR filter is a weighted sum of the most recent input samples. The window method is the simplest way to find the weights (taps): start from the ideal filter’s impulse response, a sinc, and taper it with a window. FIR filters are always stable and can have exactly linear phase.',
    how: [
      'Choose the cutoff and the number of taps. More taps give a sharper filter: the transition width is about 3.3·f<sub>s</sub>/N for a Hamming window. Example: 3.3 × 48,000 / 31, about 5.1 kHz.',
      'Compute the ideal low-pass taps: h<sub>d</sub>[m] = sin(2πf<sub>c</sub>m/f<sub>s</sub>)/(πm), with m counted from the center tap, where h<sub>d</sub>[0] = 2f<sub>c</sub>/f<sub>s</sub> = 0.25.',
      'Multiply each tap by the window value at that position.',
      'Scale all taps so they add to 1 (unity gain at DC). The center tap ends up at 0.2507.',
      'The delay is (N − 1)/2 = 15 samples, or 0.31 ms at 48 kHz.'
    ],
    why: 'A perfect brick-wall low-pass has a sinc impulse response that runs forever in both directions. Chopping it off sharply causes ripple and poor stopband rejection. A window fades the ends out smoothly, which lowers the ripple and widens the transition. Symmetric taps delay every frequency by the same time, so the waveform shape is kept.',
    watch: [
      'Expecting −3 dB at the cutoff. The window method gives about −6 dB there.',
      'Using too few taps for a narrow transition. Use the 3.3·f<sub>s</sub>/N estimate to size N.',
      'Forgetting the group delay of (N − 1)/2 samples in a real-time or control loop.',
      'Picking an even tap count for a high-pass design.'
    ],
    vids: [['vanveen', 'FIR filter design window method'], ['philslab', 'FIR filter design'], ['radke', 'FIR filter design windowing']]
  });

  L('sg-biquad', {
    what: 'A biquad is a second-order IIR filter: two poles and two zeros, five coefficients. It gives low-pass, high-pass, band-pass, notch, peaking, and shelf responses with very little computation, and is the building block of audio equalizers. Higher-order filters are made by cascading biquads.',
    how: [
      'Compute ω₀ = 2πf₀/f<sub>s</sub> and α = sin(ω₀)/(2Q). Example: f₀ = 1 kHz at 48 kHz gives ω₀ = 0.1309 rad.',
      'Put those into the formulas for the filter type. For the low-pass: b₀ = b₂ = (1 − cos ω₀)/2, b₁ = 1 − cos ω₀, a₀ = 1 + α, a₁ = −2cos ω₀, a₂ = 1 − α.',
      'Divide every coefficient by a₀. The example gives b₀ = 0.003916, b₁ = 0.007832, a₁ = −1.8153, a₂ = 0.8310.',
      'Run y[n] = b₀x[n] + b₁x[n−1] + b₂x[n−2] − a₁y[n−1] − a₂y[n−2].',
      'Check stability: the pole radius must be under 1. Here it is 0.912.'
    ],
    why: 'The formulas come from an analog second-order prototype mapped to the digital domain with the bilinear transform. That transform squeezes the whole analog frequency axis into 0 to f<sub>s</sub>/2, so the corner frequency is pre-warped to land where you ask. Feeding back past outputs gives a sharp response from few coefficients, at the cost of nonlinear phase and possible instability.',
    watch: [
      'The sign of a₁ and a₂. Some libraries add the feedback terms and store the coefficients with the opposite sign.',
      'Forgetting to normalize by a₀.',
      'Low corner frequencies in fixed point or single precision. The poles sit close to the unit circle and rounding matters.',
      'Building a high-order filter as one section. Cascade biquads.'
    ],
    vids: [['philslab', 'IIR filter biquad'], ['vanveen', 'IIR filter design bilinear transform'], ['matlab', 'IIR filter design']]
  });

  L('sg-ema', {
    what: 'The exponential moving average is the simplest digital low-pass filter: each output is a blend of the new sample and the previous output. It takes one multiply and one stored value, so it is everywhere in embedded code for smoothing sensor readings. It is the digital version of an RC filter.',
    how: [
      'The update is y[n] = α·x[n] + (1 − α)·y[n−1], with α between 0 and 1.',
      'A small α smooths more and responds more slowly.',
      'To hit a cutoff, solve cos ω<sub>c</sub> = 1 − α²/(2(1 − α)) with ω<sub>c</sub> = 2πf<sub>c</sub>/f<sub>s</sub>. Example: 10 Hz at 1 kHz gives α = 0.0609.',
      'The quick estimate α = Δt/(RC + Δt) with RC = 1/(2πf<sub>c</sub>) gives 0.0591, close when f<sub>c</sub> is well below f<sub>s</sub>.',
      'The step response time constant is −1/(f<sub>s</sub>·ln(1 − α)) = 15.9 ms, about 16 samples.'
    ],
    why: 'Expanding the recursion shows the output is a weighted sum of all past inputs, with weights that shrink by a factor of 1 − α per sample. That is an exponentially decaying impulse response, the same shape as an RC circuit’s. The weights add to 1, so a constant input passes through unchanged.',
    watch: [
      'Mixing up the two conventions. Some code puts α on the old output, not the new sample.',
      'Integer truncation in fixed-point code, which can leave the output stuck just short of the input.',
      'Starting y at zero and getting a slow ramp at power-up. Start it at the first sample.'
    ],
    vids: [['philslab', 'low pass filter IIR first order'], ['iain', 'moving average filter'], ['matlab', 'low pass filter']]
  });

  L('sg-movavg', {
    what: 'A moving average replaces each sample with the mean of the last N samples. It is the best filter for reducing random noise while keeping edges sharp, and it has deep nulls at set frequencies, which makes it handy for removing mains hum. As a frequency-selective filter it is poor.',
    how: [
      'Output: y[n] = (x[n] + x[n−1] + ... + x[n−N+1]) / N.',
      'Gain at frequency f: |H| = |sin(πfN/f<sub>s</sub>) / (N·sin(πf/f<sub>s</sub>))|. Example: N = 8, f<sub>s</sub> = 1 kHz, f = 50 Hz gives 0.760, or −2.4 dB.',
      'Nulls fall at multiples of f<sub>s</sub>/N: 125 Hz, 250 Hz, and so on.',
      'The −3 dB point is near 0.443·f<sub>s</sub>/N for large N. The exact value here is 55.7 Hz.',
      'White noise drops by √N = 2.83, and the delay is (N − 1)/2 = 3.5 samples.'
    ],
    why: 'Averaging N samples of independent noise cuts its RMS by √N, while a steady signal is unchanged. A sinusoid with a whole number of cycles in the N-sample window averages to exactly zero, which gives the nulls. The impulse response is a rectangle, and the transform of a rectangle is a sinc-like curve with high side lobes, so frequencies between the nulls are only weakly reduced.',
    watch: [
      'Using it to separate nearby frequency bands. The first side lobe is only about 13 dB down.',
      'Forgetting the delay of (N − 1)/2 samples.',
      'Expecting hum removal when the window is not a whole number of mains cycles.'
    ],
    vids: [['iain', 'moving average filter frequency response'], ['vanveen', 'moving average filter'], ['philslab', 'moving average filter']]
  });

  L('sg-windows', {
    what: 'A window is a weighting applied to a block of samples before an FFT, or to the taps of an FIR filter. It trades frequency resolution for leakage. This page compares the common windows so you can choose one for a measurement.',
    how: [
      'Decide what matters. To separate two close tones of similar size you want a narrow main lobe. To see a weak tone beside a strong one you want low side lobes.',
      'Read the table. Rectangular has the narrowest main lobe and the highest side lobes. Hann and Hamming are the general-purpose middle. Blackman has the lowest side lobes of these and the widest main lobe.',
      'Multiply the main-lobe width in bins by the bin spacing f<sub>s</sub>/N to get hertz. Example: 48 kHz and 1024 points give 46.9 Hz bins.',
      'Multiply the samples by the window, then take the FFT. Correct amplitudes for the window’s gain.'
    ],
    why: 'An FFT treats the record as one period of a repeating signal. If the record does not hold a whole number of cycles, the ends do not line up, and that jump spreads energy across every bin. A window brings the ends smoothly to zero and removes the jump. Tapering also shortens the effective record, and a shorter record means a wider peak.',
    watch: [
      'Using no window on a signal that is not periodic in the record. Leakage will hide small components.',
      'Comparing amplitudes without correcting for the window’s gain.',
      'Windowing a transient that already starts and ends at zero inside the record. Rectangular is right for that.'
    ],
    vids: [['vanveen', 'window functions spectral leakage'], ['iain', 'windowing FFT'], ['matlab', 'spectral leakage windowing']]
  });

  L('sg-fourier', {
    what: 'A Fourier series writes any periodic waveform as a sum of sine waves at the fundamental frequency and its whole-number multiples, the harmonics. It tells you how much bandwidth a square wave or pulse train needs and what a filter will do to it.',
    how: [
      'Find the fundamental frequency f₀ = 1/T. Harmonic n is at n·f₀.',
      'Look up or integrate for the coefficients. A square wave of amplitude A has only odd harmonics, with amplitude 4A/(nπ).',
      'Example: A = 1 gives a fundamental of 4/π = 1.273, a third harmonic of 0.424, and a fifth of 0.255.',
      'The RMS of the fundamental is 1.273/√2 = 0.900 against 1 for the whole wave. The rest is in the harmonics, a THD of 48.3%.',
      'Add the first few terms to see the wave take shape. The ripple at the jumps (Gibbs phenomenon) never goes away.'
    ],
    why: 'Sines and cosines at multiples of f₀ are orthogonal over one period, so each coefficient can be found by multiplying the waveform by that sinusoid and averaging. Waveforms with sharp jumps have harmonics that fall off as 1/n. Smoother ones such as the triangle fall off as 1/n². Symmetry removes whole sets of terms: half-wave symmetry leaves only odd harmonics.',
    watch: [
      'Forgetting the DC term for a waveform that is not centered on zero, such as a pulse train.',
      'Mixing peak and RMS amplitudes when adding harmonic powers.',
      'Assuming a square wave needs bandwidth only up to its fundamental. Clean edges need several odd harmonics.'
    ],
    vids: [['3b1b', 'fourier series'], ['oct', 'fourier series square wave'], ['neso', 'fourier series']]
  });

  L('sg-rms', {
    what: 'RMS is the DC value that would deliver the same power to a resistor as the waveform does. Average, peak, crest factor, and form factor describe the shape in other ways. You need them to size components for heating, to read a multimeter correctly, and to set headroom in an amplifier or ADC.',
    how: [
      'RMS: square the waveform, average over one period, and take the square root.',
      'For a sine: V<sub>rms</sub> = V<sub>p</sub>/√2. Example: a 1 V peak gives 0.707 V.',
      'The rectified average of a sine is 2V<sub>p</sub>/π = 0.637 V.',
      'Crest factor = peak/RMS = 1.414. Form factor = RMS/average = 1.111.',
      'Other shapes: square V<sub>p</sub>, triangle V<sub>p</sub>/√3, pulse V<sub>p</sub>√D.'
    ],
    why: 'Power in a resistor is v²/R at every instant, so average power depends on the mean of v². Taking the square root brings that back to volts. A waveform with a DC part and an AC part has a total RMS of √(DC² + AC<sub>rms</sub>²), because the cross term averages to zero.',
    watch: [
      'Using 0.707 for a waveform that is not a sine.',
      'Trusting a cheap meter on a distorted waveform. An average-responding meter multiplies by 1.111 and is right only for sines.',
      'Adding RMS values directly. Add the squares and take the root.',
      'AC coupling that removes a DC part you needed to count.'
    ],
    vids: [['oct', 'RMS voltage'], ['aae', 'RMS and average value'], ['eevblog', 'true RMS']]
  });

  L('sg-thd', {
    what: 'Total harmonic distortion measures how much of a signal sits in harmonics that should not be there. It is the standard figure for amplifier linearity, ADC performance, and power quality on a mains supply.',
    how: [
      'Measure the amplitude of the fundamental and of each harmonic, usually from an FFT.',
      'Combine the harmonics as the root of the sum of squares. Example: √(0.1² + 0.05² + 0.02²) = 0.1136.',
      'Divide by the fundamental: 0.1136 / 1 = 11.36%. That is THD-F.',
      'In dB: 20·log₁₀(0.1136) = −18.9 dB.',
      'THD-R divides by the total, harmonics included: 0.1136 / 1.0064 = 11.28%.'
    ],
    why: 'A nonlinear system fed one sine wave puts out that sine plus multiples of its frequency. Sinusoids at different frequencies are orthogonal, so their powers add, which is why the harmonics combine as the root of the sum of squares and not as a plain sum. Dividing by the fundamental gives a ratio that does not depend on signal level.',
    watch: [
      'Adding harmonic amplitudes directly.',
      'Mixing the two definitions. THD-F can pass 100%, and THD-R cannot.',
      'Mixing peak and RMS amplitudes in one list.',
      'Confusing THD with THD+N, which also counts noise.'
    ],
    vids: [['aae', 'total harmonic distortion'], ['eevblog', 'THD measurement'], ['benyaakov', 'THD']]
  });

  L('sg-quant', {
    what: 'An ADC rounds each sample to the nearest of 2ᴺ levels. The rounding error behaves like added noise and sets the best signal-to-noise ratio the converter can reach. This tool gives the step size, ideal SNR, the effective number of bits from a measured SINAD, and what oversampling buys.',
    how: [
      'Step size: LSB = V<sub>FS</sub>/2ᴺ. Example: 3.3 V / 4096 = 0.806 mV.',
      'Quantization noise: LSB/√12 = 0.233 mV RMS.',
      'Ideal SNR for a full-scale sine: 6.02·N + 1.76 = 6.02 × 12 + 1.76 = 74.0 dB.',
      'Effective bits from a measurement: ENOB = (SINAD − 1.76)/6.02 = (68 − 1.76)/6.02 = 11.0 bits.',
      'Oversampling by a factor OSR and then filtering gains 10·log₁₀(OSR) dB. Each extra bit costs 4× the sample rate, so 2 extra bits need 16×.'
    ],
    why: 'The rounding error is spread evenly between −LSB/2 and +LSB/2, and a uniform distribution of width LSB has an RMS of LSB/√12. Dividing a full-scale sine’s RMS by that gives the 6.02N + 1.76 dB rule. Each extra bit halves the step, which is 6 dB. The noise power is fixed and spread from 0 to f<sub>s</sub>/2, so sampling faster and filtering leaves less of it in your band.',
    watch: [
      'Expecting the ideal SNR from a real converter. Thermal noise, distortion, and clock jitter lower it, which is what ENOB reports.',
      'Counting on oversampling gain with a clean, static input. The noise must be random, so the input needs about an LSB of noise or dither.',
      'Applying the full-scale formula to a small signal. SNR falls dB for dB as the signal shrinks.'
    ],
    vids: [['iain', 'quantization noise'], ['aae', 'ADC quantization error SNR'], ['vanveen', 'quantization']]
  });

  L('sg-db', {
    what: 'The decibel is a logarithmic way to write a ratio. It turns the multiplying of gains into adding and puts very large and very small signals on one scale. Units such as dBm and dBV attach a fixed reference so they can state absolute levels. You meet dB in every gain, filter, noise, and link budget calculation.',
    how: [
      'For a power ratio: dB = 10·log₁₀(P₂/P₁). A ratio of 2 is 3.01 dB.',
      'For a voltage ratio into the same impedance: dB = 20·log₁₀(V₂/V₁). A ratio of 2 is 6.02 dB.',
      'To go back: power ratio = 10<sup>dB/10</sup> and voltage ratio = 10<sup>dB/20</sup>. So −3 dB is 0.501 in power and 0.708 in voltage.',
      'dBm is power relative to 1 mW. 0 dBm is 1 mW, which is √(0.001 × 50) = 0.224 V RMS in 50 Ω.',
      'To add uncorrelated levels, convert to power, add, and convert back. Two 90 dB sources give 93 dB.'
    ],
    why: 'Logarithms turn products into sums, so the gains of cascaded stages add in dB. Power goes as voltage squared, and the log of a square is twice the log, which is where the 20 comes from. It makes a dB change mean the same thing whether you measure voltage or power, provided the impedance is the same.',
    watch: [
      'Using 10·log for a voltage ratio or 20·log for a power ratio.',
      'Adding dBm values. Add dB to dBm, but convert to watts to add two powers.',
      'Using the 20·log rule across different impedances.',
      'Confusing dBV, dBu, and dBm. They have different references.'
    ],
    vids: [['w2aew', 'decibels dB dBm'], ['oct', 'decibels logarithms'], ['eevblog', 'dB tutorial']]
  });

  L('sg-zresp', {
    what: 'A digital filter is fully described by the coefficients of its transfer function H(z). From them you can find the gain and phase at any frequency, the poles and zeros, and whether the filter is stable. Use this to check a filter before you put it in code.',
    how: [
      'Write H(z) = (b₀ + b₁z⁻¹ + ...)/(a₀ + a₁z⁻¹ + ...). Example: b = 0.5, a = 1, −0.5 gives H(z) = 0.5/(1 − 0.5z⁻¹).',
      'DC gain: set z = 1. 0.5/(1 − 0.5) = 1.',
      'Gain at the Nyquist frequency: set z = −1. 0.5/(1 + 0.5) = 0.333.',
      'At any other frequency put z = e<sup>jω</sup> with ω = 2πf/f<sub>s</sub> and take the magnitude and angle. At 100 Hz with a 1 kHz sample rate the gain is 0.753 (−2.46 dB) and the phase is −26.3°.',
      'Find the poles from the denominator. Here there is one at z = 0.5, inside the unit circle, so the filter is stable.'
    ],
    why: 'z⁻¹ stands for a delay of one sample, so H(z) is the difference equation in shorthand. A sinusoid at frequency ω comes back from each delay multiplied by e<sup>−jω</sup>, so putting z = e<sup>jω</sup> gives the gain and phase at that frequency. Each pole adds a term to the impulse response that grows or decays as (pole radius)ⁿ, so every pole must have a radius under 1.',
    watch: [
      'Sign conventions. This tool writes the denominator as a₀ + a₁z⁻¹ + ..., so the feedback terms are subtracted in the difference equation.',
      'Entering coefficients in powers of z when the tool expects powers of z⁻¹.',
      'Leaving the denominator blank for an FIR filter. Enter 1.',
      'Entering frequency in hertz where a formula wants radians per sample.'
    ],
    vids: [['vanveen', 'frequency response from transfer function z'], ['neso', 'z transform'], ['wage', 'z transform pole zero']]
  });

  L('sg-energy', {
    what: 'Energy, average power, RMS, mean, and variance summarize a block of samples in a few numbers. They are what you compute first on measured data: level, DC offset, and the size of the AC part or the noise.',
    how: [
      'Energy: square every sample and add. Example: 1, 2, 3, 4 gives 1 + 4 + 9 + 16 = 30.',
      'Average power: energy divided by the number of samples, 30/4 = 7.5. RMS is its square root, 2.739.',
      'Mean: the sum divided by N, 10/4 = 2.5. That is the DC value.',
      'Variance: the mean of the squared deviations from the mean, 1.25. Its square root, 1.118, is the AC RMS.',
      'Check: power = mean² + variance, and 6.25 + 1.25 = 7.5.'
    ],
    why: 'The power in a resistor goes as the square of the voltage, so the sum of squares is the natural measure of signal size. Splitting each sample into the mean plus a deviation and squaring gives the DC power plus the AC power, with a cross term that sums to zero. Parseval’s theorem says the same energy can be counted in the frequency domain.',
    watch: [
      'Confusing energy with power. A signal that goes on forever has infinite energy and finite power.',
      'Mixing the divide-by-N variance used here with the divide-by-(N − 1) sample variance from statistics.',
      'Reporting RMS as the noise level when there is a DC offset. Use the standard deviation.'
    ],
    vids: [['neso', 'energy and power signals'], ['iain', 'energy and power signals'], ['panagos', 'signal energy and power']]
  });

  // ---------- Reference ----------

  L('ref-laplace', {
    what: 'The Laplace transform turns functions of time into functions of the complex frequency s. It turns the differential equations of circuits and control systems into algebra. This table lists the common pairs and properties you need to go each way without integrating.',
    how: [
      'Transform the circuit or equation: derivatives become multiplication by s, with initial conditions as extra terms.',
      'Solve for the output in the s domain with algebra.',
      'Break the result into simple pieces with partial fractions.',
      'Match each piece to a row of the table and read off its time function.',
      'Use the properties (time shift, frequency shift, scaling) to fit forms that are not listed.'
    ],
    why: 'The transform weighs a signal against decaying exponentials e<sup>−st</sup>. Exponentials keep their shape when differentiated, so calculus becomes multiplication by s. The poles of the result tell you the time behavior: a pole’s real part sets the decay rate and its imaginary part sets the oscillation frequency.',
    watch: [
      'Dropping the initial condition terms when you transform a derivative.',
      'Skipping partial fractions and trying to match a complicated expression to the table in one step.',
      'Applying the final value theorem when the system has poles in the right half plane or on the imaginary axis.'
    ],
    vids: [['douglas', 'laplace transform'], ['oct', 'laplace transform'], ['leonard', 'laplace transform'], ]
  });

  L('ref-fourier', {
    what: 'The Fourier transform shows what frequencies a signal is made of. This table lists the standard pairs (pulse and sinc, impulse and constant, exponential, Gaussian) and the properties that let you build new transforms from them.',
    how: [
      'Write your signal in terms of table entries: shifted, scaled, added, or multiplied.',
      'Apply the matching property. A delay in time multiplies the spectrum by a phase ramp. Multiplying by a cosine shifts the spectrum up and down, which is modulation.',
      'Use duality when your function has the shape of a listed transform.',
      'Check with Parseval: the energy is the same in both domains.'
    ],
    why: 'The transform measures how strongly a signal correlates with a sinusoid at each frequency. A signal that is narrow in time must be wide in frequency and the reverse, which is why a short pulse needs a large bandwidth. Convolution in one domain is multiplication in the other, which is what makes filtering simple to analyze in frequency.',
    watch: [
      'Mixing the f (hertz) and ω (rad/s) conventions. The factors of 2π move around.',
      'Using different definitions of sinc. Some include π in the argument and some do not.',
      'Forgetting the negative-frequency half of a real signal’s spectrum.'
    ],
    vids: [['3b1b', 'fourier transform'], ['iain', 'fourier transform properties'], ['neso', 'fourier transform properties']]
  });

  L('ref-ztransform', {
    what: 'The z-transform does for sampled signals what the Laplace transform does for continuous ones. It turns difference equations into algebra and digital filters into transfer functions H(z). This table lists the common pairs and properties.',
    how: [
      'Transform the difference equation term by term. A delay of k samples becomes multiplication by z<sup>−k</sup>.',
      'Solve for H(z) = Y(z)/X(z), or for the output Y(z).',
      'Expand in partial fractions, usually of Y(z)/z.',
      'Match each term to the table to get the sequence. Check the region of convergence to know whether the sequence is right-sided.'
    ],
    why: 'The transform is a power series in z⁻¹ whose coefficients are the samples, so a delay is one multiplication by z⁻¹. The unit circle, z = e<sup>jω</sup>, plays the part the jω axis plays for Laplace: evaluate there for the frequency response. Poles inside the unit circle give decaying sequences, which is the stability rule.',
    watch: [
      'Ignoring the region of convergence. The same expression can stand for two different sequences.',
      'Mixing forms in z with forms in z⁻¹ partway through a problem.',
      'Checking stability with the left-half-plane rule from Laplace. In z the test is the unit circle.'
    ],
    vids: [['neso', 'z transform'], ['vanveen', 'z transform'], ['wage', 'inverse z transform']]
  });

  L('ref-boolean', {
    what: 'These are the algebra rules for logic: identity, complement, distributive, absorption, De Morgan, and consensus. You use them to simplify expressions by hand, to turn AND-OR logic into NAND or NOR, and to check that two circuits are equal.',
    how: [
      'Look for a pattern on the left side of a law and replace it with the right side.',
      'Factor common terms: AB + AC = A(B + C). Then use X + X’ = 1 and X·1 = X.',
      'Use absorption to drop terms: A + AB = A.',
      'Use De Morgan to push an inversion through: (AB)’ = A’ + B’ and (A + B)’ = A’B’.',
      'Check the result against the truth table for at least a few rows.'
    ],
    why: 'Every law can be proved by writing out the truth table for both sides, since the variables take only two values. Each law has a dual: swap AND with OR and 0 with 1 and it still holds. De Morgan’s theorem is why any circuit can be built from NAND gates alone.',
    watch: [
      'Applying De Morgan to part of a term, or forgetting to change the operator when you break the bar.',
      'Missing the second distributive law, A + BC = (A + B)(A + C). Ordinary algebra has no such rule.',
      'Carrying over habits from ordinary algebra. A + A = A, and A·A = A.'
    ],
    vids: [['neso', 'boolean algebra laws'], ['oct', 'boolean algebra de morgan'], ['aae', 'boolean algebra simplification']]
  });

  L('ref-logic-levels', {
    what: 'Each logic family guarantees certain output voltages and accepts certain input voltages as 0 and 1. This table lists those thresholds for the common families so you can check whether one device can drive another directly.',
    how: [
      'Find the driver’s V<sub>OH</sub> minimum and V<sub>OL</sub> maximum, and the receiver’s V<sub>IH</sub> minimum and V<sub>IL</sub> maximum.',
      'The connection is safe when V<sub>OH</sub> is above V<sub>IH</sub> and V<sub>OL</sub> is below V<sub>IL</sub>, with some margin. The noise margin tool does the subtraction.',
      'Check that the driver’s high level does not exceed what the receiver’s input can stand. A 5 V output into a 3.3 V part needs a 5 V tolerant input or a level shifter.',
      'If the levels do not fit, add a level shifter, a divider, or a buffer from a compatible family.'
    ],
    why: 'TTL thresholds are fixed voltages set by its transistor circuit. CMOS thresholds are fractions of the supply, so they move with V<sub>DD</sub>. That is why a 3.3 V CMOS output can drive a TTL-level 5 V input but may not reach the higher threshold of a 5 V CMOS input.',
    watch: [
      'Assuming all 5 V logic has the same thresholds. TTL-level and CMOS-level inputs differ.',
      'Driving a 3.3 V input that is not 5 V tolerant from a 5 V output.',
      'Using typical values where the worst-case ones decide.',
      'Taking table values as final. Confirm them in the datasheet of the part you are using.'
    ],
    vids: [['aae', 'logic families TTL CMOS'], ['eevblog', 'logic level shifting'], ['beneater', 'TTL logic levels']]
  });
})();
