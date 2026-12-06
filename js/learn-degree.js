// Lessons for the tools in tools-degree.js.
(function () {
  'use strict';
  const L = EE.learn;

  L('gn-stats', {
    what: 'Statistics summarize a set of measurements: where they center (mean, median), how much they scatter (standard deviation), and how well you know the true mean (confidence interval). With x-y pairs, regression finds the straight line that fits best. You need this for every lab report and for judging whether a measured difference is real.',
    how: [
      'Add the values and divide by the count to get the mean. Example (defaults): eight readings sum to 96.4, so the mean is 96.4/8 = 12.05.',
      'Subtract the mean from each value, square the differences, and add them. Here the sum of squares is 0.42.',
      'Divide by n − 1 for the sample variance: 0.42/7 = 0.06. The square root is the sample standard deviation, s = 0.245.',
      'The standard error of the mean is s/√n = 0.245/√8 = 0.0866.',
      'For a 95% interval, look up Student t with n − 1 = 7 degrees of freedom (2.365) and multiply: 2.365 × 0.0866 = 0.205. The interval is 12.05 ± 0.205, or 11.85 to 12.25.',
      'For a line, slope = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)² and intercept = ȳ − slope·x̄. r² tells you what share of the variation in y the line explains.'
    ],
    why: 'The mean of a sample is itself a random quantity, and it scatters less than single readings do by a factor of √n. That is why averaging more readings narrows the interval. Dividing by n − 1 corrects for the fact that deviations are measured from the sample mean, which is already fitted to the data. The t distribution replaces the normal one because s is only an estimate of the true spread, and it matters most when n is small. The regression line is the one that makes the sum of squared vertical errors as small as possible.',
    watch: [
      'Using the population formula (divide by n) on a sample. Calculators label the two as σ and s.',
      'Quoting the standard deviation when you mean the standard error. One describes single readings, the other the mean.',
      'Using 1.96 for a small sample. With 8 readings the multiplier is 2.365.',
      'Reading a high r² as proof of cause, or fitting a line to data that is clearly curved.'
    ],
    vids: [['oct', 'standard deviation and variance'], ['oct', 'confidence interval t distribution'], ['khan', 'least squares regression line']]
  });

  L('gn-prob', {
    what: 'A probability distribution tells you how likely each outcome of a random quantity is. The normal distribution models noise, the binomial counts successes in repeated trials (such as bit errors in a block), the Poisson counts random arrivals, and the exponential gives the time between them. The Q-function is the tail of the normal curve and appears in every bit error rate formula.',
    how: [
      'Normal: convert the value to a z-score, z = (x − μ)/σ. Example (defaults): μ = 0, σ = 1, b = 1.96 gives z = 1.96.',
      'Look up Φ(z) in a table or compute it: P(X < 1.96) = 0.975. The tail is Q(1.96) = 1 − 0.975 = 0.025.',
      'For a range, subtract two table values: P(−1 < X < 1.96) = 0.975 − 0.1587 = 0.8163.',
      'Binomial: P(X = k) = C(n, k)·pᵏ·(1 − p)ⁿ⁻ᵏ. With n = 10, p = 0.5, k = 3: 120/1024 = 0.117. Add the terms from 0 to k for P(X ≤ k) = 0.172.',
      'Poisson: P(X = k) = e<sup>−λ</sup>λᵏ/k!. With λ = 2 and k = 3: e⁻² × 8/6 = 0.180.',
      'Exponential: P(X < x) = 1 − e<sup>−λx</sup>. With λ = 2, P(X < 1.5) = 1 − e⁻³ = 0.950.'
    ],
    why: 'Every normal curve has the same shape once you shift by the mean and scale by the standard deviation, so one table of Φ(z) serves them all. The binomial formula counts the number of ways to place k successes among n trials and multiplies by the probability of each such arrangement. The Poisson distribution is the limit of the binomial when there are many trials and each success is rare, with λ = n·p held fixed. If events arrive at a Poisson rate, the waiting time between them is exponential, which is why the two share the parameter λ.',
    watch: [
      'Mixing up Q(z) and Φ(z). Q is the area to the right, Φ the area to the left, and they add to 1.',
      'Forgetting to convert to a z-score before using a standard normal table.',
      'Confusing P(X ≤ k) with P(X < k) for a discrete distribution. They differ by P(X = k).',
      'Using the standard deviation where a formula wants the variance, or the reverse.'
    ],
    vids: [['iain', 'Q function'], ['oct', 'binomial distribution'], ['oct', 'normal distribution z score']]
  });

  L('dg-cpu', {
    what: 'The CPU performance equation breaks execution time into three factors: how many instructions run, how many clock cycles each takes on average (CPI), and how long a cycle is. Amdahl’s law tells you how much the whole program speeds up when you improve only part of it. Architects use both to decide which improvement is worth building.',
    how: [
      'Execution time = instruction count × CPI / clock rate. Example (defaults): 2×10⁹ instructions × 1.5 cycles / 2 GHz = 1.5 s.',
      'MIPS = clock rate / (CPI × 10⁶) = 2×10⁹ / 1.5×10⁶ = 1,333.',
      'Amdahl: write the improved share as a fraction f and its speedup as s. Speedup = 1 / [(1 − f) + f/s]. With f = 0.6 and s = 4: 1 / (0.4 + 0.15) = 1.82.',
      'The new time is 1.5 s / 1.82 = 0.825 s. Even if the improved share took no time at all, the speedup could not pass 1 / (1 − f) = 2.5.',
      'Pipeline: speedup = stages / (1 + stall cycles per instruction). With 5 stages and 20% of instructions stalling for 1 cycle: 5 / 1.2 = 4.17.'
    ],
    why: 'Time is cycles multiplied by the cycle time, and cycles are instructions multiplied by the average cycles each one needs. The three factors trade against each other: a simpler instruction set raises the instruction count but lowers CPI and cycle time. Amdahl’s law follows from splitting the old time into the part you improve and the part you do not. The untouched part stays the same size, so it sets a ceiling no matter how fast the rest becomes. A pipeline overlaps instructions, so ideally one finishes every cycle, and each stall adds a wasted cycle to that ideal.',
    watch: [
      'Comparing machines by MIPS or clock rate alone. A higher clock rate with a higher CPI can be slower.',
      'Using the share of instructions in Amdahl’s law when the law needs the share of execution time.',
      'Averaging CPI without weighting by how often each instruction class runs.',
      'Expecting an n-stage pipeline to be n times faster. Stalls, flushes, and latch delay all reduce it.'
    ],
    vids: [['intermation', 'CPU performance equation'], ['mutlu', 'pipelining'], ['neso', 'Amdahl law']]
  });

  L('dg-cache', {
    what: 'A cache is a small, fast memory that keeps copies of recently used blocks of main memory. The hardware splits each address into a tag, an index, and a block offset to find a block. This tool gives those field widths, the true storage cost, and the average memory access time, which is the figure that decides how fast memory feels to the processor.',
    how: [
      'Blocks = capacity / block size. Example (defaults): 32,768 bytes / 64 bytes = 512 blocks.',
      'Sets = blocks / associativity = 512 / 4 = 128.',
      'Offset bits = log₂(block size) = log₂ 64 = 6. Index bits = log₂(sets) = log₂ 128 = 7.',
      'Tag bits are what is left of the address: 32 − 7 − 6 = 19.',
      'Storage per block is the data plus the tag plus a valid bit: 512 + 19 + 1 = 532 bits. Times 512 blocks gives 272,384 bits, about 33.25 KiB for a "32 KiB" cache.',
      'AMAT = hit time + miss rate × miss penalty = 1 ns + 0.05 × 100 ns = 6 ns.'
    ],
    why: 'The offset picks a byte inside a block, so it needs enough bits to count the bytes in one block. The index picks a set, so it needs enough bits to count the sets. Many memory blocks share each set, and the stored tag is how the cache tells which one is present. Raising associativity cuts the number of sets, which moves bits from the index to the tag and makes conflicts rarer at the cost of more comparators. AMAT is an expected value: every access pays the hit time, and the fraction that miss also pay the penalty.',
    watch: [
      'Using the number of blocks for the index of a set-associative cache. The index counts sets.',
      'Forgetting the tag and valid bits when asked for total cache size.',
      'Mixing bytes and bits, or word addressing and byte addressing, when finding the offset.',
      'Entering a miss rate of 5% as 5 in the AMAT formula. It is 0.05.'
    ],
    vids: [['intermation', 'cache tag index offset'], ['mutlu', 'cache memory'], ['neso', 'cache mapping direct mapped']]
  });

  L('dg-subnet', {
    what: 'An IPv4 address is 32 bits. The prefix length says how many leading bits name the network, and the rest name a host on it. Subnetting is working out which addresses share a network, which you need for configuring interfaces, writing routing tables, and answering networking exam questions.',
    how: [
      'Write the mask: the prefix length in ones, then zeros. Example (default): /26 is 26 ones, which is 255.255.255.192.',
      'Only the octet where the mask changes needs work. Here it is the last one: the address ends in 37 and the mask in 192.',
      'AND them for the network: 37 is 00100101, 192 is 11000000, so the result is 0. The network is 192.168.10.0.',
      'Set all the host bits to 1 for the broadcast address: 0 + 63 = 63, giving 192.168.10.63.',
      'Hosts run from the network address plus 1 to the broadcast minus 1: 192.168.10.1 to 192.168.10.62.',
      'Usable hosts = 2<sup>32 − prefix</sup> − 2 = 2⁶ − 2 = 62.'
    ],
    why: 'Routers forward by comparing the network bits of a destination with the entries in their tables, so every host on a link must agree on where the network part ends. The mask marks that boundary, and a bitwise AND strips the host bits away. The all-zeros host value is reserved to name the network and the all-ones value to reach every host on it, which is where the "minus 2" comes from. A shortcut: the block size in the interesting octet is 256 minus the mask value (256 − 192 = 64), and networks start at multiples of it.',
    watch: [
      'Counting the network and broadcast addresses as hosts.',
      'Doing the AND in decimal. Convert the one changing octet to binary, or use the block-size shortcut.',
      'Assuming the mask from the address class. With CIDR the prefix is whatever is written after the slash.',
      'Mixing up the subnet mask with the wildcard mask, which is its bitwise inverse.'
    ],
    vids: [['beneater', 'IP address subnet'], ['neso', 'subnetting IPv4'], ['intermation', 'IP addressing']]
  });

  L('sd-carriers', {
    what: 'A semiconductor conducts through two kinds of carriers: electrons in the conduction band and holes in the valence band. Doping sets how many of each there are, and the Fermi level is a single number that summarizes the balance. These concentrations are the starting point for every device calculation: resistivity, junction potential, diode current, and transistor threshold.',
    how: [
      'Find the intrinsic concentration n<sub>i</sub> for the material and temperature. Example (defaults, silicon at 300 K): the tool’s constants give 6.68×10⁹ cm⁻³. Many textbooks tell you to use 1.5×10¹⁰ or 1.0×10¹⁰, and you can enter that value.',
      'When the net doping is far above n<sub>i</sub>, the majority carrier equals the net doping: n = N<sub>D</sub> − N<sub>A</sub> = 10¹⁶ cm⁻³.',
      'The minority carrier follows from mass action, n·p = n<sub>i</sub>²: p = (6.68×10⁹)² / 10¹⁶ = 4,460 cm⁻³.',
      'The thermal energy is kT = 8.617×10⁻⁵ × 300 = 0.02585 eV.',
      'The Fermi level sits kT·ln(n/n<sub>i</sub>) above the intrinsic level: 0.02585 × ln(10¹⁶ / 6.68×10⁹) = 0.368 eV.'
    ],
    why: 'Heat breaks bonds and creates electron-hole pairs, and pairs recombine at a rate proportional to the product n·p. At equilibrium the two rates balance, so n·p depends only on the material and temperature and equals n<sub>i</sub>². Adding donors raises n, and recombination then pushes p down by the same factor. The exponential in n<sub>i</sub> comes from the Boltzmann chance that a bond has the band-gap energy, which is why a wider gap (gallium arsenide) has far fewer intrinsic carriers than a narrow one (germanium). The Fermi level moves toward the band that holds the majority carrier, as the logarithm of the concentration.',
    watch: [
      'Using a different n<sub>i</sub> from your textbook and then wondering why answers are off by a factor of two to five.',
      'Forgetting to subtract compensating dopants. The net doping is N<sub>D</sub> − N<sub>A</sub>.',
      'Mixing cm⁻³ and m⁻³. Device physics problems almost always use cm⁻³.',
      'Applying n = N<sub>D</sub> at high temperature or light doping, where n<sub>i</sub> is no longer small. Use the full square-root formula there.'
    ],
    vids: [['edmunds', 'intrinsic carrier concentration'], ['edmunds', 'Fermi level doping'], ['aae', 'intrinsic and extrinsic semiconductor']]
  });

  L('em-photon', {
    what: 'Light delivers energy in packets called photons, each with energy set by its frequency. Matter behaves as a wave too: a moving electron has a wavelength set by its momentum. These two ideas are the entry point to modern physics and explain LEDs, solar cells, photodetectors, lasers, and electron microscopes.',
    how: [
      'Photon energy is E = hc/λ. In handy units, E in eV = 1239.84 / λ in nm. Example (default): 1239.84 / 550 = 2.25 eV, which is 3.61×10⁻¹⁹ J.',
      'Frequency is f = c/λ = 545 THz for green light at 550 nm.',
      'de Broglie: an electron accelerated through V volts has kinetic energy eV and momentum √(2meV). Its wavelength is h/p, about 1.2264 nm / √V. At 100 V that is 0.123 nm.',
      'Photoelectric effect: subtract the work function from the photon energy. With 550 nm light on a 2.1 eV surface, K<sub>max</sub> = 2.25 − 2.10 = 0.154 eV, so 0.154 V stops the fastest electrons.',
      'The cutoff wavelength is where the photon energy equals the work function: 1239.84 / 2.1 = 590 nm. Longer wavelengths free no electrons.'
    ],
    why: 'Planck and Einstein found that light exchanges energy only in units of h·f, which explains why dim blue light can eject electrons that bright red light cannot: each electron absorbs one photon, and that photon either has enough energy or it does not. De Broglie proposed that the same relation between momentum and wavelength, p = h/λ, holds for matter. Electrons at ordinary lab voltages have wavelengths near atomic spacings, which is why they diffract from crystals and why an electron microscope resolves far finer detail than a light microscope. In a semiconductor the band gap plays the role of the work function, so the same arithmetic gives the color of an LED or the cutoff of a photodiode.',
    watch: [
      'Using the photon formula E = hc/λ for an electron. For matter, find the momentum first and use λ = h/p.',
      'Mixing joules and electron volts. Multiply eV by 1.602×10⁻¹⁹ to get joules.',
      'Thinking brighter light raises the electron energy. Intensity changes how many electrons leave, not how fast.',
      'Using the non-relativistic de Broglie formula at tens of kilovolts and above, as in an electron microscope.'
    ],
    vids: [['oct', 'photon energy wavelength frequency'], ['oct', 'photoelectric effect work function'], ['zakslab', 'de Broglie wavelength electron']]
  });
})();
