// Writes js/exemplos.js: the additional examples, added to the page on request (two for each program). Run: node tools/exemplos.mjs
// They have no prices of their own, except the thesis's: the page gives them those of the other examples (js/precos.js). Illustrative, from no source: operating cost, mortality of pigs
// and cattle, culling, cow weight and milk fat. The texts, with the link to each source, are in js/text.js (NAMES and NOTES).
import { readFileSync, writeFileSync } from 'node:fs';
import { fitSeries, toSheet } from '../engine/fit.js';
import { feedlot, lactation } from './animais.mjs';
const r = (v, d) => +v.toFixed(d), HENS = JSON.parse(readFileSync(new URL('./poedeiras.json', import.meta.url)));

/* broilers: FREITAS, R. C. de. Novo método para análise de mudança na produção animal. 2025. Tese (Doutorado em Ciência Animal), Unesp, Araçatuba. https://hdl.handle.net/11449/316627
   Conventional and climate-controlled houses, means of 1,297 flocks of a company in Minas Gerais, 2023. Rows: figures 12, 13, 15, 16, 18 and 19 (tables 46 to 48, with more decimals).
   Feed at 14 and 35 days is the standard of the strains, not a measurement. Prices, operating cost and phases: figures 25 and 26. The curves are the thesis's own; null: discarded there as
   overfitting. The thesis houses 40,000,000 birds in each; here 100,000, as in the other examples: the age and the profit per bird are the same. tests/test_exemplos.mjs compares them with figure 28. */
const THESIS = { price: 5.4, birds: 100000, op: 24.5, phases: [[7, 1.781], [21, 1.737], [35, 1.643], [40, 1.588], [50, 1.52]] };
const frango = [
  { ...THESIS, rows: [[0, .044792, 0, 0], [7, .166048, .256872, .763569], [14, .428543, .456, 1.615074], [21, .870823, 1.150441, 2.949449], [28, 1.461492, 2.154893, 3.45261], [35, 2.043562, 2.994, 3.999485], [42, null, null, 4.906066], [47.5236, 3.086321, 5.635129, 6.23261]],
    curves: {
      w: [[-1.09219e26, 1.13963e28, -1.8947e28, 2.30233e29, 4.32279e30], [.066593912, -.490612242, 9.098428511, 26.1466932, -15.58893774, 588.5270093], null],
      f: [[-9.38149e24, -8.67109e27, -2.87271e28, -6.73797e28, -3.91678e30], null, null],
      m: [[-1.77985e26, 1.20183e28, -6.80534e29, 4.92972e29, -3.91866e30], null, null],
    } },
  { ...THESIS, rows: [[0, .044327, 0, 0], [7, .177832, .25862, .908502], [14, .466455, .456, 1.868654], [21, .95176, 1.164522, 2.833541], [28, 1.594873, 2.207243, 3.233239], [35, 2.24175, 2.994, 3.751717], [42, null, null, 4.616624], [45.8536, 3.203462, 5.584691, 5.76682]],
    curves: {
      w: [[3.01251e26, -3.03315e28, 6.00156e28, -5.5926e29, -1.01476e31], [3.44667e26, -2.44528e28, -2.76138e27, -5.2e29, 1.0476e29, -1.06833e31], [3.05934e27, -3.55192e28, 1.92913e29, 1.05424e29, 3.24702e28, 3.98023e27, 2.74896e30]],
      f: [[-1.58999e25, -1.40599e27, -1.51401e28, -5.16058e27, -9.33705e29], null, null],
      m: [[1.27457e26, -8.76602e27, 3.25199e29, -1.72165e29, 1.53998e30], null, null],
    } },
];

/* hens: performance standards of the breeder, middle of the range printed for each week. Hy-Line W-80, April 2026, and Hy-Line Brown, December 2025, conventional systems, international standards.
   poedeiras.json: [week, kg of eggs, eggs, feed (kg), mortality %], running totals. Eggs per hen present (hen-day), since the program multiplies them by the hens alive. The kg of eggs are the
   eggs of each week × the egg weight of the week; the guide's own column of egg mass is up to 3% higher than that. Weeks before the first egg are left blank, except the last. */
const hens = col => HENS.map(L => ({ rows: L.map(q => [q[0], q[0] < 17 ? null : q[col], q[3], q[4]]), until: 100 }));

/* pigs. PIC (Wean-to-finish management manual, table I-2): progeny of PIC337, from 70 days of age, [kg, cumulative feed since weaning] every 7 days.
   Topigs Norsvin (Feeding manual, TN Tempo finishers, 2020, table 1): barrows, [kg, net energy, MJ a day] every 7 days; feed: that energy over the net energy of the diets of table 2. */
const PIC = [[28.6, 33.8], [34.1, 43.7], [39.9, 55], [46, 67.7], [52.4, 81.6], [59, 96.7], [65.7, 112.8], [72.5, 129.8], [79.3, 147.6], [86.2, 166], [93, 185.1], [99.8, 204.6], [106.5, 224.5], [113.1, 244.7], [119.6, 265.2], [125.9, 286], [132.1, 307], [138.1, 328]];
const TEMPO = [[25, 10.84], [29.6, 12.86], [35.2, 14.94], [41.3, 16.98], [47.9, 18.92], [54.9, 20.68], [62.3, 22.21], [69.9, 23.49], [77.8, 24.91], [85.9, 26.48], [94, 28.34], [102.2, 29.59], [110.4, 30.65], [118.6, 31.54], [126.6, 32.27], [134.5, 32.84], [142.2, 33.29], [149.7, 33.61]];
const dead = i => r(2 * i / 17, 3), energy = kg => kg < 35 ? 9.8 : kg < 55 ? 9.5 : kg < 75 ? 9.3 : kg < 100 ? 9.2 : 9.1; let eaten = 0;
const suinos = [{ rows: PIC.map(([w, f], i) => [i * 7, w, r(f - PIC[0][1], 1), dead(i)]) },
  { rows: TEMPO.map(([w, ne], i) => { if (i) { const [w0, ne0] = TEMPO[i - 1]; eaten += 3.5 * (ne0 / energy(w0) + ne / energy(w)); } return [i * 7, w, r(eaten, 1), dead(i)]; }) }];

/* beef: BR-CORTE 2023, the same calculation as the first examples (tools/animais.mjs), for two other classes. part: the purchase, by weight, against the 380 kg of the first example */
const beef = (b, s, kg) => ({ rows: feedlot(b, s, kg, 2.5, 154).filter(q => q[0] % 14 === 0).map(([d, w, f]) => [d, r(w, 1), r(f, 1), r(.5 * d / 154, 3)]), ...(kg === 380 ? {} : { part: kg / 380 }) });
const corte = [beef('zebu', 'F', 300), beef('cross', 'C', 380)];

/* dairy: Wood curves. Girolando, 3/4 Holstein, 1/4 Gyr (Rosa et al., 2022, doi 10.1590/S1678-3921.pab2022.v57.02678): initial yield 13.90 kg, peak of 16.8 kg on day 41.
   Jersey, first lactation (Lazzari, 2013, dissertation, UFSM): 14.286 t^0.136 e^(-0.021 t), t in weeks. Intake by NRC (2001). */
const leite = [lactation({ a: 13.9, b: Math.log(16.8 / 13.9) / Math.log(41 / Math.E), day: 41, kg: 530, fat: .039 }), lactation({ a: 14.286 / 7 ** .136, b: .136, day: 7 * .136 / .021, kg: 400, fat: .047 })].map(rows => ({ op: 60, rows })); // the 100% of the first examples is for cows of 32 to 43 kg a day at the peak

const curves = rows => Object.fromEntries(['w', 'f', 'm'].map((q, j) => { const p = rows.filter(x => x[j + 1] !== null).map(x => [x[0], x[j + 1]]); return [q, fitSeries(p, rows.at(-1)[0]).all.map(c => toSheet(c).map(v => +v.toPrecision(12)))]; }));
const EXTRA = Object.fromEntries(Object.entries({ frango, kg: hens(1), duzia: hens(2), suinos, corte, leite }).map(([k, L]) => [k, L.map(s => ({ ...s, curves: s.curves ?? curves(s.rows) }))]));
writeFileSync(new URL('../js/exemplos.js', import.meta.url), `// Written by tools/exemplos.mjs, where the sources are. Two more examples for each program, added on request. Same shape as data.js; those without prices take the ones of the first examples.\nexport const EXTRA = ${JSON.stringify(EXTRA)};\n`);
