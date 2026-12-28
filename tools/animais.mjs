// Writes js/animais.js: the example data of pigs, beef and dairy cattle, which are not in the PPO workbooks. Run: node tools/animais.mjs
// Pigs: Rostagno et al. (2024), Brazilian Tables for Poultry and Swine, 5th ed., tables 5.13, 5.05 and 5.22 (weight and cumulative feed as printed).
// Beef: BR-CORTE 2023 (Valadares Filho et al.), intake, maintenance and gain equations, solved for the daily gain that a diet of ME Mcal/kg of dry matter allows.
// Dairy: Wood curves through the initial yield, peak yield and peak day of Holsteins in Paraná (Evangelista et al., 2024, table 4); intake by NRC (2001).
// The prices here are the first example's: the page shows those of js/precos.js. Illustrative, from no source: operating cost, mortality and culling, cow weight and milk fat.
import { writeFileSync } from 'node:fs';
import { fitSeries, toSheet } from '../engine/fit.js';
const r = (v, d) => +v.toFixed(d);

/* pigs, housed at 63 days: [weight, cumulative feed] every 7 days from 63 to 182 days of age */
const PIGS = [
  [[26.65, 31.6], [31.62, 40.2], [37.04, 50.0], [42.88, 61.3], [49.11, 73.9], [55.68, 87.9], [62.53, 103.3], [69.64, 120.0], [76.93, 138.0], [84.35, 157.1], [91.86, 177.2], [99.41, 198.3], [106.96, 220.1], [114.44, 242.6], [121.84, 265.5], [129.12, 288.8], [136.24, 312.3], [143.19, 336.0]],
  [[27.07, 33.2], [32.45, 42.8], [38.35, 54.0], [44.72, 66.9], [51.51, 81.4], [58.67, 97.7], [66.13, 115.6], [73.82, 135.0], [81.69, 155.8], [89.67, 177.9], [97.70, 201.1], [105.72, 225.2], [113.68, 250.0], [121.53, 275.2], [129.23, 300.8], [136.74, 326.6], [144.04, 352.3], [151.10, 377.9]],
  [[25.83, 29.3], [30.73, 37.5], [36.16, 47.0], [42.12, 57.9], [48.62, 70.3], [55.62, 84.1], [63.10, 99.3], [71.04, 115.7], [79.40, 133.3], [88.13, 151.8], [97.20, 170.9], [106.56, 190.4], [116.17, 210.1], [125.97, 236.4], [135.91, 263.5], [145.96, 291.2], [156.06, 319.6], [166.18, 348.4]],
];
const pigs = PIGS.map(L => L.map(([w, f], i) => [i * 7, w, r(f - L[0][1], 1), r(2 * i / 17, 3)]));

/* beef */
const BREED = { zebu: { I: [.8126, 1.0134, 517], C: [.6241, 1.0608, 433], F: [.611, 1.0667, 402], intake: [-2.1948, .08338, 3.9328, .903], km: .1 }, cross: { I: [.7248, 1.0314, 560], C: [.6586, 1.0499, 482], intake: [-.6273, .06453, 3.871, .614], km: .073 } };
export const intake = (b, w, g) => { const [i, j, k, l] = BREED[b].intake; return i + j * w ** .75 + k * g - l * g * g; };
export function energy(b, s, w, g) { // metabolizable energy, Mcal/day
  const [a, c, mature] = BREED[b][s], empty = a * (.8915 * w ** 1.0151) ** c, gain = .963 * g ** 1.0151, el = .061 * (empty / mature * 517) ** .75 * gain ** 1.035;
  const kg = .327 / (.539 + 1.14 * (el / gain) ** -1.137), km = .513 + .173 * kg + BREED[b].km * gain; return .075 * empty ** .75 / km + el / kg;
}
export function feedlot(b, s, w, ME, days) {
  const out = [[0, w, 0]]; let feed = 0;
  for (let d = 1; d <= days; d++) { let lo = .05, hi = 2.6; for (let i = 0; i < 50; i++) { const g = (lo + hi) / 2; if (energy(b, s, w, g) < ME * intake(b, w, g)) lo = g; else hi = g; } feed += intake(b, w, lo); w += lo; out.push([d, w, feed]); }
  return out;
}
const beef = [['zebu', 'I'], ['zebu', 'C'], ['cross', 'I']].map(([b, s]) => feedlot(b, s, 380, 2.5, 154).filter(q => q[0] % 14 === 0).map(([d, w, f]) => [d, r(w, 1), r(f, 1), r(.5 * d / 154, 3)]));

/* dairy, by parity: litres and dry matter added up at the end of each week */
export function lactation({ a, b, day, kg, fat = .036 }) { // Wood's curve, y = a t^b e^(-ct), with the peak on that day; kg and fat of the cow
  const c = b / day, rows = [[0, 0, 0, 0]]; let milk = 0, feed = 0;
  for (let d = 1; d <= 301; d++) { const y = a * d ** b * Math.exp(-c * d), fcm = .4 * y + 15 * y * fat; milk += y / 1.032; feed += (.372 * fcm + .0968 * kg ** .75) * (1 - Math.exp(-.192 * (d / 7 + 3.67))); if (d % 7 === 0) rows.push([d / 7, r(milk, 0), r(feed, 0), r(8 * d / 301, 2)]); }
  return rows;
}
const dairy = [[15.13, 96, 32.58, 560], [20.97, 63, 40.82, 620], [21.37, 60, 43.36, 650]].map(([a, day, peak, kg]) => lactation({ a, day, kg, b: Math.log(peak / a) / Math.log(day / Math.E) }));

const S = {
  suinos: [pigs, { price: 7, birds: 1000, op: 20, buy: 310, phases: [[28, 1.95], [56, 1.85], [84, 1.75], [119, 1.7]] }],
  corte: [beef, { price: 395, birds: 100, op: 38, buy: 5400, yield: 54, phases: [[14, 1.05], [154, 1.2]] }],
  leite: [dairy, { price: 2.5, birds: 100, op: 100, phases: [[14, 1.6], [28, 1.45], [43, 1.3]] }],
};
export const MORE = Object.fromEntries(Object.entries(S).map(([k, [L, base]]) => [k, L.map(rows => ({ ...base, rows, curves: Object.fromEntries(['w', 'f', 'm'].map((q, j) => [q, fitSeries(rows.map(x => [x[0], x[j + 1]]), rows.at(-1)[0]).all.map(c => toSheet(c).map(v => +v.toPrecision(12)))])) }))]));
if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(new URL('../js/animais.js', import.meta.url), `// Written by tools/animais.mjs, where the sources are. Same shape as data.js: [day or week, weight or milk, feed, mortality %] per animal.\nexport const MORE = ${JSON.stringify(MORE)};\n`);
