# EE Toolbox

Calculators and reference tables for electrical engineering. Live at
https://theonlyrealagentp.github.io/ee-toolbox/

Every calculator shows the formula and assumptions it uses and updates as you
type. Each input has a unit menu (Ω, kΩ, MΩ and so on). Nothing is installed
and nothing is sent anywhere: it is a static page.

Sister site for civil engineering: https://theonlyrealagentp.github.io/ce-toolbox/

## Areas covered

Circuit analysis, AC circuits and power, passive components, filters and
resonance, op-amps, diodes and transistors, power electronics, digital and
embedded, signals and DSP, control systems, electromagnetics, RF and
transmission lines, communications, power systems, machines and transformers,
wiring and PCB, batteries and energy, general tools, and reference tables.

## Adding a calculator

There is no build step. Each calculator is one `EE.add({...})` call in a file
under `js/`. Give it:

- `id`, `cat`, `title`, `desc`, and optional search `keys`
- `inputs`: each with a key `k`, a `label`, a default `d` in base SI units, and
  either a quantity `q` from the table in `js/core.js` (which supplies the unit
  menu), a literal `unit` label, `options` for a menu, or `text: true` for
  free-form text
- `compute(v)`: receives every input in base SI units and returns
  `{ out: [{ l, v, q }], warn, note, diagram, html }`
- `formula`: HTML shown under the results

`js/core.js` also provides complex-number helpers (`EE.cadd`, `EE.cmul`,
`EE.cdiv`, `EE.cpolar`, ...), `EE.solve` for linear systems, and plotting on
linear or log axes.

## Tests

`tests/run.sh` runs every calculator with its example values in headless
Chrome and compares results with hand calculations in `tests/checks-*.js`:

    sh tests/run.sh "tools-circuits.js" checks-circuits.js

## Disclaimer

This is a study and bench aid. Check results against your textbook,
datasheets, and the codes that apply to your work. It does not replace a
licensed engineer or the current National Electrical Code.

## License

MIT. See [LICENSE](LICENSE).
