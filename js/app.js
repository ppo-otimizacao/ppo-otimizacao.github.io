import { DATA as BOOK } from './data.js';
import { MORE } from './animais.js';
import { EXTRA } from './exemplos.js';
import { priced, untouched, SLAUGHTER } from './precos.js';
import { STATES, REGIONS, load, region, changes, days } from './mercado.js';
import { T, OWN, LANGS, NAMES, NOTES, PHASES, EXAMPLES, CURVES, GROUPS } from './text.js';
import { esc, moneyChart, profitChart, fitChart } from './chart.js';
import { number as parse, amount, rewrite, pasted, whole, cells, arrange } from './parse.js';
import { choose, fitSeries, fitDegree, fromSheet, toSheet, value, shown, barren } from '../engine/fit.js';
import { simulate } from '../engine/ppo.js';
import { BY_ID, offered, fitModel, natural, lifelike, byLoss } from '../engine/curvas.js';
import { fitFlexible, folds, misses, loss, trials, cheapest } from '../engine/flexivel.js';
import * as tools from './ferramentas.js';
import { STRAINS, CUTS, cutsAt, weightRange } from '../engine/cortes.js';

const OLD = { ...BOOK, ...MORE }, DATA = Object.fromEntries(Object.entries(OLD).map(([k, L]) => [k, L.map((s, i) => priced(k, i, s))])); // the workbooks' birds and the animals added after them, at the prices of precos.js
// Two more examples of each (js/exemplos.js), numbers 3 and 4: the second one of the page's list. Without prices of their own, they take those of the first ones; the dozen, the reference price.
for (const k in EXTRA) for (const x of EXTRA[k]) {
  const b = DATA[k][k === 'duzia' ? 1 : 0], phases = b.phases.map((p, i) => [i === b.phases.length - 1 && x.until || p[0], p[1]]), s = { ...b, phases, ...(x.part ? { buy: Math.round(b.buy * x.part) } : {}), ...x };
  DATA[k].push(s); OLD[k] = [...OLD[k], s];
}
const $ = s => document.querySelector(s), KEY = 'ppo-1', MAXAGE = 200, MAXROWS = 1000, MAXREP = 30, COLS = [1, 2, 3], C = ['w', 'f', 'm'], DASH = ['', '9 6', '2 6', '14 5 2 5', '5 4', '14 4 2 4 2 4'], BASE = [0, 1, 2], MAXSC = 20; // the first scenarios of a list always stay; more can be added after them
// Each program has two examples to open, 1 (the first three of DATA) and 2 (the two of js/exemplos.js). Opening one puts its scenarios in the place of those on the page.
const FIRST = { kg: 1, duzia: 1 }, base = (k, n = S.set[k]) => n === 2 ? [3, 4] : BASE; // FIRST: the scenario example 1 opens on, when it is not its first
// Broilers sold live, as carcass or in cuts (engine/cortes.js, the yields of PPFR). A scenario holds the basis of the price, the strain, the flock (1 males,
// 2 females, 3 as hatched: the workbook's three scenarios are females, males and as hatched) and the price of the carcass and of each cut.
// The first prices keep, over the live price entered, the ratios of the São Paulo wholesale market in December 2026 (R$/kg, the example of PPFR,
// with its sources): live 5.00, carcass 8.24, boneless breast 12.30 and rest 3.00 (both estimated), thigh and drumstick 6.80, wing 12.30.
const BASES = ['live', 'carcass', 'parts'], PIECES = [...CUTS, 'rest'], SOLD = ['carcass', ...PIECES], MARKET = { carcass: 8.24, breast: 12.3, thigh: 6.8, drum: 6.8, wing: 12.3, rest: 3 };
const WORK = ['x_carcass', 'x_parts']; // slaughter, and slaughter and cutting, per kg of carcass: one for each basis
const fromLive = p => ({ ...Object.fromEntries(SOLD.map(q => [q, Math.max(.01, Math.round(p * MARKET[q] / 5 * 100) / 100)])), ...Object.fromEntries(WORK.map(q => [q, SLAUGHTER])) });
const example = (key, i) => { const { price, birds, op, buy, yield: y, phases, rows } = DATA[key][i]; return { name: '', price, birds, op, ...(buy === undefined ? {} : { buy }), ...(y === undefined ? {} : { yield: y }), phases: phases.map((p, k) => [...p, k]), rows, own: false, src: i, ...(key === 'frango' ? { basis: 'live', strain: 'ross308ap', lot: [2, 1][i] ?? 3, sale: null } : {}) }; };
// Empty days (weeks for hens and cows) between a flock and the next one: a usual value to start with, changed in Planejamento.
const EMPTY = { frango: 14, kg: 4, duzia: 4, suinos: 7, corte: 7, leite: 9 };
const S = { lang: 'pt', gap: { ...EMPTY }, animal: 'frango', set: Object.fromEntries(Object.keys(DATA).map(k => [k, 1])), unit: 'kg', cattle: 'corte', sel: Object.fromEntries(Object.keys(DATA).map(k => [k, FIRST[k] ?? 0])), sc: Object.fromEntries(Object.keys(DATA).map(k => [k, BASE.map(i => example(k, i))])), all: false, open: false };
const ANIMALS = ['frango', 'poedeiras', 'suinos', 'bovinos'], key = () => S.animal === 'poedeiras' ? S.unit : S.animal === 'bovinos' ? S.cattle : S.animal, at = () => S.sel[key()], cur = () => S.sc[key()][at()], hens = () => S.animal === 'poedeiras', weekly = () => hens() || key() === 'leite', eggs = () => key() === 'kg' ? 'ekg' : key() === 'duzia' ? 'en' : 'w';
const li = () => LANGS.indexOf(S.lang), loc = () => ['pt-BR', 'en-US', 'es'][li()], CUR = () => S.lang === 'pt' ? 'R$' : '$';
const t = (k, o = {}) => (OWN[key()]?.[k] ?? T[k])[li()].replace('{c}', CUR()).replace(/\{(\w+)\}/g, (_, n) => o[n]);
const en = () => S.lang === 'en', number = s => parse(s, en());
const formats = {}, format = (k, o) => formats[loc() + k] ??= new Intl.NumberFormat(loc(), o); // building a number format is slow and the tables show hundreds of numbers: keep each one
const num = (v, d = 0, min = d) => format(`${min}-${d}`, { minimumFractionDigits: min, maximumFractionDigits: d, useGrouping: 'always' }).format(v).replace('-', '−');
const money = (v, d = 0) => (v < 0 && Math.abs(v) >= .5 * 10 ** -d ? '−' : '') + CUR() + (S.lang === 'pt' ? '\u00a0' : '') + num(Math.abs(v), d);
const short = v => (v < 0 ? '−' : '') + format('short', { notation: 'compact', maximumFractionDigits: 2 }).format(Math.abs(v));
const age = n => `${n} ${t(weekly() ? (n === 1 ? 'week' : 'weeks') : (n === 1 ? 'day' : 'days'))}`, given = i => i < base(key()).length ? NAMES[key()][base(key())[i]][li()] : t('newsc'), name = i => S.sc[key()][i].name.trim() || given(i);
// Scenarios with the same name are flocks of the same treatment. One added and not named yet belongs to none.
const treat = i => i < base(key()).length || S.sc[key()][i].name.trim() ? name(i).toLowerCase() : `#${i}`, flocks = i => S.sc[key()].map((_, j) => j).filter(j => treat(j) === treat(i)), nth = i => flocks(i).indexOf(i) + 1;
const dashOf = i => DASH[[...new Set(S.sc[key()].map((_, j) => treat(j)))].indexOf(treat(i)) % DASH.length]; // flocks of a treatment share the line style
const title = i => flocks(i).length > 1 ? `${name(i)}, ${t('nthlot', { n: nth(i) })}` : name(i);
const field = (v, min = 0) => format('field' + min, { minimumFractionDigits: min, maximumFractionDigits: 10, useGrouping: false }).format(v);

const cutUp = s => s.basis === 'carcass' || s.basis === 'parts', sells = s => s.basis === 'carcass' ? ['carcass'] : PIECES, division = (s, kg) => cutsAt(s.strain, s.lot, kg * 1000); // grams of each part
const worthOf = (s, kg) => { const g = division(s, kg); return g && sells(s).reduce((sum, q) => sum + g[q] / 1000 * s.sale[q], 0); };
const workOf = (s, kg) => division(s, kg).carcass / 1000 * s.sale['x_' + s.basis];

const series = j => j === 0 ? 0 : (j - 1) % 3 + 1; // which of weight, feed and mortality a column of the table holds: 1, 2 or 3

/* calculation: the workbook's own curves for the example data, new ones for data the person entered */
const cache = new WeakMap(), fitted = new Map(); // each series fitted so far: correcting one column does not fit the other two again
function fitOnce(pts, last) {
  const k = last + '|' + pts.join(); if (!fitted.has(k)) { if (fitted.size > 2000) fitted.clear(); fitted.set(k, fitSeries(pts, last)); }
  return fitted.get(k);
}
// Repeated data. A row is [age, weight, feed, mortality, weight, feed, mortality...], three columns for each repetition: a box, pen or animal followed over
// time (longitudinal). An age in more than one row holds other animals (cross-sectional). The curve of the flock takes every value.
const points = (rows, j, i) => rows.flatMap(r => { const v = []; for (let c = i === undefined ? j : j + 3 * i; c < r.length; c += 3) { if (r[c] !== null) v.push([r[0], r[c]]); if (i !== undefined) break; } return v; }).sort((a, b) => a[0] - b[0]);
const ages = pts => new Set(pts.map(p => p[0])).size, repsOf = rows => ((rows[0]?.length ?? 4) - 1) / 3;
const complete = rows => { const n = repsOf(rows); return n < 2 ? [] : Array.from({ length: n }, (_, i) => i).filter(i => COLS.every(j => ages(points(rows, j, i)) >= 6)); }; // those with a curve and a profit of their own
const means = pts => { const m = new Map(); for (const [a, v] of pts) { const q = m.get(a) ?? [0, 0]; m.set(a, [q[0] + v, q[1] + 1]); } return [...m].map(([a, [v, n]]) => [a, v / n]); };
const lastOf = pts => Math.floor(Math.min(...pts.map(p => p.at(-1)[0])));
// Points left out of the curves by hand: s.out holds [age, column, value] of each one. The data stay in the table.
const cleaned = new WeakMap();
function rowsOf(s) {
  if (!s.out?.length) return s.rows; let q = cleaned.get(s.out);
  if (q?.from !== s.rows) { const gone = new Set(s.out.map(String)); q = { from: s.rows, rows: s.rows.map(r => r.map((v, c) => c && gone.has([r[0], c, v].join()) ? null : v)) }; cleaned.set(s.out, q); }
  return q.rows;
}
const touched = (s, j) => !!s.out?.some(q => series(q[1]) === j + 1);
// The curve of each series: the workbook's rule (highest R² among NT1, NT2 and NT3) among the ones that make biological sense (lifelike, engine/curvas.js) unless s.fit names another one: 1, 2 or 3, the id of a curve of
// engine/curvas.js, 'sp' or 'se', the flexible curve (engine/flexivel.js) smoothed by REML or by the lowest loss in money, or 'all', the lowest loss in money among all of them.
const FLEX = ['sp', 'se'], isMade = (k, j) => j === 0 && (k === 'kg' || k === 'duzia' || k === 'leite'), models = new Map(), topOf = j => j === 2 ? 100 : Infinity;
function once(id, pts, make) { const k = id + '|' + pts.join(); if (!models.has(k)) { if (models.size > 20000) models.clear(); models.set(k, make()); } return models.get(k); }
const modelOnce = (id, pts) => once(id, pts, () => fitModel(id, pts));
// What the flexible curve must know of a series, and the name of the fit. boxes: the values of each box or animal followed over time.
const flexible = (k, j, boxes) => ({ o: { free: !isMade(k, j), shape: j === 2 ? 'valley' : 'peak', top: topOf(j), boxes }, id: `${j}${isMade(k, j)}${boxes ? boxes.map(b => b.length) : ''}` });
function flexOnce(k, j, pts, boxes) { const { o, id } = flexible(k, j, boxes); return once('sp' + id, pts, () => { const q = fitFlexible(pts, o); return q && { ...q, id: 'sp' }; }); }
const trialsOnce = (k, j, pts, boxes) => { const { o, id } = flexible(k, j, boxes); return once('trials' + id, pts, () => trials(pts, o)); };
function flexByLoss(k, j, pts, boxes, worth) {
  const { o, id } = flexible(k, j, boxes), b = cheapest(trialsOnce(k, j, pts, boxes), worth); if (!b) return null;
  return { ...once('se' + b.lambda + id, pts, () => ({ ...fitFlexible(pts, { ...o, lambda: b.lambda, kappa: b.kappa ?? 1 }), id: 'se' })), loss: b.loss };
}
// The error of a curve at the ages left out of its fit (cross-validation). id: 1, 2, 3, 'sp' or a curve of engine/curvas.js.
function missOnce(id, k, j, pts, boxes) {
  const tag = boxes ? boxes.map(b => b.length) : '', F = once('folds' + tag, pts, () => folds(pts, boxes));
  return once(`miss${id}|${j}${isMade(k, j)}${tag}`, pts, () => misses(F, id === 'sp' ? (p, b) => fitFlexible(p, flexible(k, j, b).o)?.at : typeof id === 'number' ? p => { const c = fitDegree(p, id, pts.at(-1)[0]); return c && (x => value(c, x)); } : p => fitModel(id, p, modelOnce(id, pts)?.theta)?.at));
}
// Every curve for a series, the best first: nature, and then the lowest loss in money. want: { boxes, worth }.
const tried = (k, j) => [1, 2, 3, 'sp', ...offered(isMade(k, j)).map(m => m.id)];
const ranking = (k, j, pts, base, { boxes, worth }) => byLoss([...base.all.map((q, m) => q && { ...q, id: m + 1 }), flexOnce(k, j, pts, boxes), ...offered(isMade(k, j)).map(m => modelOnce(m.id, pts))].filter(Boolean)
  .map(q => ({ ...q, group: BY_ID[q.id]?.group, loss: loss(missOnce(q.id, k, j, pts, boxes), worth) })).concat(flexByLoss(k, j, pts, boxes, worth) ?? []).map(q => ({ ...q, fine: !q.dips && natural(q, pts, topOf(j)) })));
const laying = (k, j) => j === 0 && (k === 'kg' || k === 'duzia');
function pick(k, j, pts, mode, base, want) { // with the last age without eggs, for shown()
  const q = choice(k, j, pts, mode, base, want); return laying(k, j) && q.best ? { ...q, best: { ...q.best, from: barren(pts) } } : q;
}
function choice(k, j, pts, mode, base, want) {
  if (!mode) {
    const best = lifelike(base.all.map((q, m) => q && { ...q, id: m + 1 }), () => flexOnce(k, j, pts, want.boxes), pts, topOf(j)); if (!best || best.id === base.model) return base;
    return typeof best.id === 'number' ? { ...base, best, model: best.id } : { ...base, best, mode: best.id, model: 0, notnt: true };
  }
  const best = mode === 'all' ? ranking(k, j, pts, base, want)[0] : mode === 'sp' ? flexOnce(k, j, pts, want.boxes) : mode === 'se' ? flexByLoss(k, j, pts, want.boxes, want.worth) : typeof mode === 'number' ? base.all[mode - 1] && { ...base.all[mode - 1], id: mode } : modelOnce(mode, pts);
  return best ? { ...base, best, mode, model: typeof best.id === 'number' ? best.id : 0 } : { ...base, missing: true }; // a curve that the data do not allow leaves the workbook's in its place
}
// One repetition of the scenario: the same curve as the whole scenario, fitted to its own values. What the money chose for the flock is not chosen again.
function pickRep(k, j, pts, mode, base, flock) {
  if (mode === 'se' || (mode === 'all' && flock.best.id === 'se')) { const best = fitFlexible(pts, { ...flexible(k, j).o, lambda: flock.best.lambda }); if (best) return { ...base, best: { ...best, id: 'se' }, mode, model: 0 }; mode = undefined; }
  return pick(k, j, pts, mode === 'all' ? flock.best.id ?? flock.model : mode, base, {});
}
// The values of each box or animal of a series, when there is more than one.
const boxesOf = (rows, j) => { const n = repsOf(rows); if (n < 2) return; const L = Array.from({ length: n }, (_, i) => points(rows, j, i)).filter(p => p.length); return L.length > 1 ? L : undefined; };
// The money of an error of one unit in a series at each age, with the prices of the scenario: a kg (or an egg) sold by every live animal, a kg of feed eaten by
// them, or 1% of the animals, at what each would be sold for. curves: the default ones, so the choice in one series does not depend on that of another.
function worthOf1(k, s, j, q) {
  const unit = k === 'duzia' ? 12 : k === 'corte' ? 1500 / s.yield : 1, alive = x => (1 - Math.min(100, Math.max(0, value(q.m, x))) / 100) * s.birds, made = x => Math.max(0, value(q.w, x));
  const each = x => { const kg = made(x), v = cutUp(s) && division(s, kg) ? (worthOf(s, kg) - workOf(s, kg)) / kg : s.price / unit; return Math.max(0, v); };
  return j === 0 ? x => alive(x) * each(x) : j === 1 ? x => alive(x) * (s.phases.find(p => x <= p[0]) ?? s.phases.at(-1))[1] * (1 + s.op / 100) : x => s.birds / 100 * made(x) * each(x);
}
function curves(k, i) {
  const s = S.sc[k][i], rows = rowsOf(s), priced = C.some(c => s.fit?.[c] === 'all' || s.fit?.[c] === 'se'), mode = JSON.stringify([s.fit, s.own, ...(priced ? [s.price, s.birds, s.op, s.phases, s.yield, s.basis, s.sale, s.strain, s.lot] : [])]); /* the prices only count where money chooses the curve */ if (!cache.has(rows)) cache.set(rows, new Map()); const kept = cache.get(rows); if (kept.has(mode)) return kept.get(mode);
  const out = { pts: COLS.map(j => points(rows, j)) }; out.last = lastOf(out.pts);
  const base = C.map((c, j) => s.own || touched(s, j) ? fitOnce(out.pts[j], out.last) : choose(DATA[k][s.src].curves[c].map(q => q && fromSheet(q)), out.pts[j])), boxes = COLS.map(j => s.own ? boxesOf(rows, j) : undefined), usual = {}; C.forEach((c, j) => { usual[c] = pick(k, j, out.pts[j], undefined, base[j], { boxes: boxes[j] }); });
  out.want = () => { const q = { w: usual.w.best, f: usual.f.best, m: usual.m.best }; return C.map((_, j) => ({ boxes: boxes[j], worth: worthOf1(k, s, j, q) })); }; const want = priced ? out.want() : boxes.map(b => ({ boxes: b }));
  C.forEach((c, j) => { const m = s.fit?.[c]; out[c] = m ? pick(k, j, out.pts[j], m, base[j], want[j]) : usual[c]; });
  out.other = C.some(c => out[c].mode); out.free = s.own || k in MORE || out.other || !!s.out?.length; // free: not the workbook's own example, whose curves go beyond its data
  const reps = s.own ? complete(rows) : []; out.reps = reps.length > 1 ? reps.map(i => ({ n: i + 1, pts: COLS.map(j => points(rows, j, i)) })) : [];
  out.test = out.reps.length ? out.pts.map(means) : out.pts; // values of the same box are not independent: a test with no other error to use takes one value per age
  kept.set(mode, out); return out;
}
const range = s => s.min || s.max ? [s.min ?? 0, s.max ?? Infinity] : undefined;
function result(k, i) {
  const s = S.sc[k][i], c = curves(k, i), start = p => laying(k, 0) ? barren(p) : 0;
  const run = (q, p = c.pts[0], last = c.free ? c.last : undefined, z = s) => simulate({ ...z, ...(cutUp(z) ? { worth: kg => worthOf(z, kg), work: kg => workOf(z, kg) } : {}), extra: z.x, within: range(z), unit: k === 'duzia' ? 12 : k === 'corte' ? 1500 / z.yield : 1, sold: k === 'leite', start: start(p), last }, q), best = { w: c.w.best, f: c.f.best, m: c.m.best };
  // The same flock with the selling prices and the feed prices multiplied by a factor (js/ferramentas.js).
  const vary = (price, feed) => run(best, undefined, undefined, { ...s, price: s.price * price, phases: s.phases.map(p => [p[0], p[1] * feed]), ...(s.sale ? { sale: { ...s.sale, ...Object.fromEntries(SOLD.map(q => [q, s.sale[q] * price])) } } : {}) });
  const reps = c.reps.map(q => ({ ...q, solve() { const last = lastOf(q.pts), [w, f, m] = q.pts.map((p, j) => pickRep(k, j, p, s.fit?.[C[j]], fitOnce(p, last), c[C[j]]).best); return Object.assign(this, run({ w, f, m }, q.pts[0], last)); } })); // solved by estatistica.js, after the page is drawn
  return { s, c, run, vary, reps, start: start(c.pts[0]), ...run(best) };
}

/* what is kept: only plausible numbers are read back, from the browser or from a link */
const EXTRAS = ['bird', 'lot', 'day'], weighed = k => k === 'frango' || k === 'suinos' || k === 'corte'; // other costs; programs in which the animal is sold by weight
const feedOk = f => f !== null && typeof f === 'object' && typeof f.url === 'string' && f.url.length <= 2000 && /^https:\/\//.test(f.url) && [null, '.', ','].includes(f.dec ?? null) && Array.isArray(f.cols) && f.cols.length === 4 && f.cols.every(c => c && Number.isInteger(c.i) && c.i >= 0 && c.i < 60 && typeof c.head === 'string' && c.head.length <= 200) && (f.from === undefined || /^\d{4}-\d\d-\d\d$/.test(f.from));
const fin = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
function clean(o, k, n, kept) { // n: the example it is, none for one that was added
  const e = example(k, n ?? (Number.isInteger(o?.src) && DATA[k][o.src] ? o.src : 0)); if (!o || typeof o !== 'object') return e;
  if (kept && untouched(o, OLD[k][e.src]) && (!o.sale || SOLD.every(q => o.sale[q] === fromLive(o.price)[q]))) { const { price, buy, phases } = e; o = { ...o, price, buy, phases, ...(o.sale ? { sale: fromLive(price) } : {}) }; } // the first example's prices, kept by the browser: the new ones take their place
  if (typeof o.name === 'string') e.name = o.name.slice(0, 40); if (o.pending === true) e.pending = true;
  if (fin(o.price, 1e-9, 1e9)) e.price = o.price; if (fin(o.birds, 1, 1e10)) e.birds = Math.round(o.birds); if (fin(o.op, 0, 1000)) e.op = o.op; if ('buy' in e && fin(o.buy, 0, 1e9)) e.buy = o.buy; if ('yield' in e && fin(o.yield, 1, 100)) e.yield = o.yield;
  if (Array.isArray(o.phases) && o.phases.length && o.phases.length <= 20 && o.phases.every((p, j) => Array.isArray(p) && Number.isInteger(p[0]) && fin(p[0], (o.phases[j - 1]?.[0] ?? 0) + 1, MAXAGE) && fin(p[1], 1e-9, 1e9))) e.phases = o.phases.map(p => [p[0], p[1], Number.isInteger(p[2]) ? p[2] : null]);
  if (k === 'frango') {
    if (Object.hasOwn(STRAINS, o.strain)) e.strain = o.strain; if ([1, 2, 3].includes(o.lot)) e.lot = o.lot;
    if (o.sale && SOLD.every(q => fin(o.sale[q], q === 'carcass' ? 1e-9 : 0, 1e9))) { e.sale = Object.fromEntries([...SOLD.map(q => [q, o.sale[q]]), ...WORK.map(q => [q, fin(o.sale[q], 0, 1e9) ? o.sale[q] : 0])]); /* kept or linked before this cost existed: none, so the result is the same */ if (BASES.includes(o.basis)) e.basis = o.basis; }
  }
  if (o.own && Array.isArray(o.rows) && o.rows.length <= MAXROWS && o.rows.every(r => Array.isArray(r) && fin(r[0], 0, MAXAGE))) { const w = o.rows[0]?.length, n = Number.isInteger((w - 1) / 3) && w <= 1 + 3 * MAXREP ? w : 4, rows = o.rows.map(r => r.slice(0, n)); if (rows.every(r => r.length === n && r.slice(1).every(v => v === null || fin(v, 0, 1e6))) && enough(rows)) { e.rows = rows; e.own = true; } }
  if (o.x && EXTRAS.every(q => fin(o.x[q], 0, 1e12)) && EXTRAS.some(q => o.x[q])) e.x = Object.fromEntries(EXTRAS.map(q => [q, o.x[q]]));
  if (weighed(k)) for (const q of ['min', 'max']) if (fin(o[q], 1e-9, 1e5)) e[q] = o[q]; if (e.min >= e.max) delete e.min;
  if (typeof o.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.date) && Number.isFinite(Date.parse(o.date)) && k !== 'leite') e.date = o.date;
  if (o.fit && typeof o.fit === 'object') { const f = Object.fromEntries(C.flatMap((c, j) => { const v = o.fit[c]; return v === 'all' || FLEX.includes(v) || [1, 2, 3].includes(v) || offered(isMade(k, j)).some(m => m.id === v) ? [[c, v]] : []; })); if (Object.keys(f).length) e.fit = f; }
  if (kept && feedOk(o.feed)) { const { url, dec = null, cols, from, t } = o.feed; e.feed = { url, dec, cols, ...(from ? { from } : {}), t: fin(t, 0, 1e15) ? t : 0 }; }
  if (Array.isArray(o.out)) { const at = new Set(e.rows.flatMap(r => r.slice(1).map((v, c) => [r[0], c + 1, v].join()))), L = o.out.filter(q => Array.isArray(q) && q.length === 3 && at.has(q.join())); if (L.length && enough(rowsOf({ rows: e.rows, out: L }))) e.out = L; }
  return e;
}
const slim = ({ rows, draft, ...s }) => s.own ? { ...s, rows } : s, bare = ({ feed, ...s }) => slim(s), /* the link of the data stays in this browser: neither the file nor the address to share has it */ same = (s, k, n) => JSON.stringify(slim(s)) === JSON.stringify(slim(example(k, n)));
const which = k => S.sc[k].length === base(k).length && S.sc[k].every((s, i) => same(s, k, base(k)[i])) ? S.set[k] : ''; // the example on the page, while nothing in it was changed
// Kept or linked when each example had a list of its own (frango and frango2): the open one stays, followed by what the person did in the other.
function join(o, k, kept) {
  const two = o.set?.[k] === 2, L = o.sc[two ? k + '2' : k] ?? [], other = o.sc[two ? k : k + '2'] ?? [], n = base(k, two ? 1 : 2); if (!Array.isArray(L) || !Array.isArray(other)) return;
  const did = other.flatMap((q, i) => !q || typeof q !== 'object' || (i < n.length && same(clean(q, k, n[i], kept), k, n[i])) ? [] : [i < n.length ? { ...q, src: n[i], name: q.name || NAMES[k][n[i]][0] } : q]);
  const first = base(k, two ? 2 : 1).map((_, i) => L[i]); o.sc[k] = [...first, ...L.slice(first.length), ...did]; if (two) o.sel = { ...o.sel, [k]: o.sel?.[k + '2'] };
}
const enough = rows => COLS.every(j => ages(points(rows, j)) >= 6);
const pack = (how = bare) => ({ animal: S.animal, gap: S.gap, set: S.set, unit: S.unit, cattle: S.cattle, sel: S.sel, sc: Object.fromEntries(Object.entries(S.sc).map(([k, L]) => [k, L.map(how)])) });
function unpack(o, kept) {
  if (!o || typeof o !== 'object') return; if (ANIMALS.includes(o.animal)) S.animal = o.animal; if (o.unit === 'kg' || o.unit === 'duzia') S.unit = o.unit; if (o.cattle === 'corte' || o.cattle === 'leite') S.cattle = o.cattle;
  for (const k in DATA) { if (fin(o.gap?.[k], 0, 400)) S.gap[k] = o.gap[k]; S.set[k] = o.set?.[k] === 2 ? 2 : 1; if (o.sc?.[k + '2']) join(o, k, kept); const L = Array.isArray(o.sc?.[k]) ? o.sc[k] : [], first = base(k).map((_, i) => L[i]), more = L.slice(first.length, MAXSC).filter(q => q && typeof q === 'object'); S.sc[k] = [...first, ...more].map((q, i) => clean(q, k, base(k)[i], kept)); const n = o.sel?.[k]; S.sel[k] = Number.isInteger(n) && S.sc[k][n] ? n : Math.min(S.sel[k], S.sc[k].length - 1); }
}
const showExample = () => { const e = $('#examples'); if (e) e.value = which(key()); };
const keep = () => { showExample(); try { localStorage.setItem(KEY, JSON.stringify(pack(slim))); } catch { /* private mode: nothing is kept */ } };
const url = () => { const u = new URL(location.href); u.hash = ''; u.search = ''; u.searchParams.set('lang', S.lang); if (hens()) { u.searchParams.set('a', 'poedeiras'); u.searchParams.set('u', S.unit); } else if (S.animal !== 'frango') u.searchParams.set('a', key()); return u; };
const encode = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));

/* inputs */
const seg = (list, on, attr, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([v, n]) => `<button type="button" data-${attr}="${v}" aria-pressed="${v === on}">${esc(n)}</button>`).join('')}</div>`;
const input = (id, label, v, unit, hint = '') => `<div><label class="lab" for="${id}">${label}</label><div class="box"><input id="${id}" data-in="${id}" inputmode="decimal" autocomplete="off" value="${esc(v)}" aria-describedby="${id}-e${hint ? ` ${id}-h` : ''}"><span>${unit}</span></div><p class="err" id="${id}-e"></p>${hint ? `<p class="hint" id="${id}-h">${hint}</p>` : ''}</div>`;
const strainName = id => STRAINS[id].name + (STRAINS[id].like ? ` (${t('estimate')})` : ''), lotName = n => t('lot' + n), kgs = v => num(v, 2);
const rangeOf = s => { const [a, b] = weightRange(s.strain, s.lot); return { a: kgs(a), b: kgs(b), s: STRAINS[s.strain].name }; };
function saleInputs(s) { // broilers: what the price is for and, for carcass and cuts, what sets the yields
  const price = s.basis === 'live' ? input('price', t('price_frango'), field(s.price, 2), t('perkg')) : s.basis === 'carcass' ? input('s-carcass', t('price_carcass'), field(s.sale.carcass, 2), t('perkg'))
    : `<div class="cuts" role="group" aria-label="${t('price_parts')}"><span class="lab">${t('price_parts')}</span>${PIECES.map(q => input('s-' + q, t('p_' + q), field(s.sale[q], 2), t('perkg'))).join('')}</div>`;
  return `<div><span class="lab">${t('basis')}</span>${seg(BASES.map(b => [b, t('b_' + b)]), s.basis, 'basis', t('basis'))}</div><div class="sale" id="sale">${s.basis === 'live' ? price : `<div><label class="lab" for="strain">${t('strain')}</label><select id="strain" aria-describedby="strain-h">${Object.keys(STRAINS).map(id => `<option value="${id}"${id === s.strain ? ' selected' : ''}>${esc(strainName(id))}</option>`).join('')}</select><p class="hint" id="strain-h">${t(STRAINS[s.strain].like ? 'strainest' : 'strainh')}</p></div>
    <div><span class="lab">${t('lot')}</span>${seg([2, 1, 3].map(n => [n, lotName(n)]), s.lot, 'lot', t('lot'))}</div>${price}<p class="hint">${t('h_' + s.basis)}</p>${input('s-x_' + s.basis, t('x_' + s.basis), field(s.sale['x_' + s.basis], 2), t('perkgc'), t('xh_' + s.basis))}`}</div>`;
}
// What is optional stays folded until it is used: other costs, the weight the buyer takes and the date.
const folded = (id, name, on, body) => `<details class="more" id="${id}"${$('#' + id)?.open || on ? ' open' : ''}><summary>${name}</summary><div class="more-b">${body}</div></details>`;
const moreInputs = (s, k) => folded('mo-cost', t('morecost'), s.x, `<p class="hint">${t('morecosth')}</p>${k === 'frango' || hens() ? input('x-bird', t('x_bird'), field(s.x?.bird ?? 0, 2), t('perbird')) : ''}${input('x-lot', t('x_lot'), num(s.x?.lot ?? 0, 2), CUR())}${input('x-day', t(weekly() ? 'x_week' : 'x_day'), num(s.x?.day ?? 0, 2), t(weekly() ? 'perweek' : 'perday'))}`)
  + (k === 'leite' ? '' : folded('mo-sale', t(weighed(k) ? 'moresale' : 'moredate'), s.min || s.max || s.date, `${weighed(k) ? `<div role="group" aria-labelledby="rg-l"><span class="lab" id="rg-l">${t('range_w')}</span><div class="rg">${['min', 'max'].map(q => `<div class="box"><input id="${q}" data-in="${q}" inputmode="decimal" autocomplete="off" aria-label="${t('range_w')}, ${t(q)}" aria-describedby="rg-e rg-h" placeholder="${t(q)}" value="${s[q] ? field(s[q]) : ''}"><span>kg</span></div>`).join('')}</div><p class="err" id="rg-e"></p><p class="hint" id="rg-h">${t('range_h')}</p></div>` : ''}<div><label class="lab" for="date">${t(hens() ? 'date_h' : 'date')}</label><div class="box"><input type="date" id="date" data-in="date" value="${s.date ?? ''}" min="2000-01-01" max="2099-12-31"></div></div>`));
const phaseName = p => PHASES[hens() ? 'poedeiras' : key()][p[2]]?.[li()];
function drawInputs() {
  const s = cur(), k = key(), one = s.phases.length === 1;
  $('#inputs').innerHTML = `${hens() ? `<div><span class="lab">${t('sellby')}</span>${seg([['kg', t('kg')], ['duzia', t('duzia')]], S.unit, 'unit', t('sellby'))}</div>` : S.animal === 'bovinos' ? `<div><span class="lab">${t('cattle')}</span>${seg([['corte', t('corte')], ['leite', t('leite')]], S.cattle, 'cattle', t('cattle'))}</div>` : ''}
    <div><label class="lab" for="examples">${t('example')}</label><select id="examples"><option value="">${t('choose')}</option>${EXAMPLES[k].map((n, i) => `<option value="${i + 1}">${n[li()]}</option>`).join('')}</select></div>
    <div><span class="lab">${t('scenario')}</span>${seg(S.sc[key()].map((_, i) => [i, i + 1]), at(), 'sc', t('scenario'))}${S.sc[key()].length < MAXSC ? `<button type="button" class="link" id="addsc">${t('addsc')}</button>` : `<p class="hint">${t('maxsc', { n: MAXSC })}</p>`}</div>
    <div><label class="lab" for="name">${t('name')}</label><div class="box"><input id="name" maxlength="40" autocomplete="off" value="${esc(name(at()))}" aria-describedby="name-h"></div><p class="hint" id="name-h">${t('sametreat')}</p>${S.sc[key()].length < MAXSC ? `<button type="button" class="link" data-addlot>${t('addlot')}</button>` : ''}</div>
    <div id="side-link"></div>
    <button type="button" class="btn ghost" id="market">${t('mk')}</button>
    ${k === 'frango' ? saleInputs(s) : input('price', t('price_' + k), field(s.price, 2), t(k === 'duzia' ? 'perdz' : 'perkg'))}${s.yield === undefined ? '' : input('yield', t('yield'), field(s.yield), '%')}${input('birds', t('birds'), num(s.birds), t('ofbirds'))}${s.buy === undefined ? '' : input('buy', t('buy'), field(s.buy, 2), t('perhead'))}${input('op', t('op'), field(s.op), t('opu'), t('oph'))}${moreInputs(s, k)}
    <fieldset><legend class="lab">${t('feed')}</legend><table class="phases"><thead><tr><th scope="col">${t('phase')}</th><th scope="col">${t(weekly() ? 'until_w' : 'until_d')}</th><th scope="col">${t('feedprice')}</th><td></td></tr></thead><tbody>
    ${s.phases.map((p, i) => { const n = phaseName(p) ?? `${t('phase')} ${i + 1}`; return `<tr><th scope="row">${n}</th><td><div class="box"><input inputmode="numeric" autocomplete="off" data-ph="${i}" data-j="0" aria-label="${n}, ${t(weekly() ? 'until_w' : 'until_d')}" value="${p[0]}"></div></td><td><div class="box"><input inputmode="decimal" autocomplete="off" data-ph="${i}" data-j="1" aria-label="${n}, ${t('feedprice')}" value="${field(p[1], 2)}"></div></td><td>${one ? '' : `<button type="button" class="x" data-del="${i}" aria-label="${t('delphase', { n: i + 1 })}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></button>`}</td></tr>`; }).join('')}
    </tbody></table><p class="err" id="ph-e" role="alert"></p>${s.phases.length < 20 && s.phases.at(-1)[0] < MAXAGE ? `<button type="button" class="link" id="addph">${t('addphase')}</button>` : ''}</fieldset>
    <div class="acts"><button type="button" class="link" id="copyall">${t('copyall')}</button>${at() < base(key()).length ? `<button type="button" class="link" id="reset">${t('reset')}</button>` : `<button type="button" class="link" id="delsc">${t('delsc')}</button>`}</div><p class="now" id="now" role="status"></p>`; showExample(); drawFeed();
}
const fresh = (k, n) => { S.set[k] = n; S.sc[k] = base(k).map(i => example(k, i)); S.sel[k] = n === 1 && FIRST[k] || 0; tools.forget(); };
function openExample(n) { // what the person had changed can be brought back
  const k = key(), sc = S.sc[k], sel = S.sel[k], set = S.set[k], changed = !which(k); fresh(k, n); S.all = S.open = false; render(); $('#toast').classList.remove('on');
  if (changed) toast(t('opened'), () => { S.sc[k] = sc; S.sel[k] = sel; S.set[k] = set; S.open = false; render(); });
}
const mark = (el, msg, box) => { el.toggleAttribute('aria-invalid', false); if (msg) el.setAttribute('aria-invalid', 'true'); $(box).textContent = msg ? `${msg} ${t('e_keep')}` : ''; };
function typed(el) {
  const s = cur(), id = el.dataset.in;
  if (el.id === 'name') { s.name = el.value === given(at()) ? '' : el.value; keep(); drawTests(); return drawCompare(); }
  if (id === 'price') { const v = number(el.value), ok = fin(v, 1e-9, 1e9); if (ok) s.price = v; mark(el, ok ? '' : t('e_num'), '#price-e'); }
  if (id?.startsWith('s-')) { const q = id.slice(2), v = number(el.value), ok = fin(v, q === 'carcass' ? 1e-9 : 0, 1e9); if (ok) s.sale[q] = v; mark(el, ok ? '' : t(q === 'carcass' ? 'e_num' : 'e_zero'), `#${id}-e`); }
  if (id === 'birds') { const v = whole(el.value), ok = fin(v, 1, 1e10); if (ok) s.birds = v; mark(el, ok ? '' : t('e_num'), '#birds-e'); }
  if (id === 'buy') { const v = amount(el.value, en()), ok = fin(v, 0, 1e9); if (ok) s.buy = v; mark(el, ok ? '' : t('e_zero'), '#buy-e'); }
  if (id === 'yield') { const v = number(el.value), ok = fin(v, 1, 100); if (ok) s.yield = v; mark(el, ok ? '' : t('e_yield'), '#yield-e'); }
  if (id === 'op') { const v = number(el.value), ok = fin(v, 0, 1000); if (ok) s.op = v; mark(el, ok ? '' : t('e_op'), '#op-e'); }
  if (id?.startsWith('x-')) { const q = id.slice(2), v = el.value.trim() ? amount(el.value, en()) : 0, ok = fin(v, 0, 1e12); if (ok) { const x = { bird: 0, lot: 0, day: 0, ...s.x, [q]: v }; if (EXTRAS.some(z => x[z])) s.x = x; else delete s.x; } mark(el, ok ? '' : t('e_zero'), `#${id}-e`); }
  if (id === 'min' || id === 'max') { const [a, b] = ['min', 'max'].map(q => { const e = $('#' + q); return e.value.trim() ? number(e.value) : null; }), good = v => v === null || fin(v, 1e-9, 1e5), ok = good(a) && good(b) && !(a !== null && b !== null && a >= b); if (ok) { for (const [q, v] of [['min', a], ['max', b]]) if (v === null) delete s[q]; else s[q] = v; } for (const q of ['min', 'max']) $('#' + q).toggleAttribute('aria-invalid', false); mark(el, ok ? '' : t('e_range'), '#rg-e'); }
  if (id === 'date') { if (el.value) s.date = el.value; else delete s.date; }
  if (el.dataset.ph !== undefined) {
    const rows = s.phases.map((p, i) => [0, 1].map(j => $(`[data-ph="${i}"][data-j="${j}"]`))); let bad = '';
    const v = rows.map(([a, b]) => [whole(a.value), number(b.value)]);
    rows.forEach(([a, b], i) => { const okA = Number.isInteger(v[i][0]) && v[i][0] > (v[i - 1]?.[0] ?? 0) && v[i][0] <= MAXAGE, okB = fin(v[i][1], 1e-9, 1e9); [[a, okA], [b, okB]].forEach(([q, ok]) => { if (ok) q.removeAttribute('aria-invalid'); else q.setAttribute('aria-invalid', 'true'); }); if (!okA) bad = t('e_age', { n: MAXAGE }); else if (!okB) bad ||= t('e_num'); });
    $('#ph-e').textContent = bad ? `${bad} ${t('e_keep')}` : ''; if (bad) return; s.phases = v.map((p, i) => [...p, s.phases[i][2]]);
  }
  keep(); drawResults();
}

/* market prices by state and in other regions (js/mercado.js): the window shows the old and the new prices, and nothing changes until it is confirmed */
let market, mkAll = false;
const mkPick = () => { try { const o = JSON.parse(localStorage.getItem('ppo-mercado')); return { reg: region(market, o.reg) ? o.reg : 'BR', uf: Object.hasOwn(STATES, o.uf) ? o.uf : '', extra: fin(o.extra, 0, 5000) ? o.extra : 0 }; } catch { return { reg: 'BR', uf: '', extra: 0 }; } };
let mkReg = 'BR'; const mkPlace = () => region(market, mkReg) ?? market.states[$('#mk-uf').value]; // undefined: no state chosen yet
const mkFor = (s, extra) => { const L = DATA[key()], c = changes(key(), s, L[0].phases, mkPlace(), extra); return c.buy ? { ...c, buy: Math.round(c.buy * L[s.src].buy / L[0].buy) } : c; }; // lighter animals cost less
const mkExtra = () => { const v = $('#mk-x').value.trim() ? number($('#mk-x').value) : 0; return fin(v, 0, 5000) ? v : null; };
async function openMarket() {
  const b = $('#market'); if (b.ariaBusy === 'true') return; b.ariaBusy = 'true'; // a second click while the prices arrive
  try { market = await load(); } catch (e) { console.error(e); toast(t('mkfail')); return; } finally { b.ariaBusy = null; }
  let box = $('#mkbox'); if (!box) { box = document.createElement('dialog'); box.id = 'mkbox'; box.className = 'guide mkbox'; box.setAttribute('aria-labelledby', 'mk-t'); document.body.append(box); box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) box.close(); }); box.addEventListener('close', () => $('#market')?.focus()); box.addEventListener('input', drawMarket); box.addEventListener('submit', e => { e.preventDefault(); applyMarket(); }); }
  const p = mkPick(), same = q => JSON.stringify([q.price, q.phases.map(x => x[1])]), L = S.sc[key()], group = (label, est) => `<optgroup label="${label}">${Object.keys(STATES).filter(u => market.states[u] && !!market.states[u].estimate === est).map(u => `<option value="${u}"${u === p.uf ? ' selected' : ''}>${esc(STATES[u])}</option>`).join('')}</optgroup>`;
  mkReg = p.reg; mkAll = L.every(q => same(q) === same(L[0])); // scenarios that differ in price are there to compare prices: only the open one, unless asked
  box.innerHTML = `<form novalidate><div class="g-head"><h2 id="mk-t">${t('mkt')}</h2><button type="button" class="g-x" data-close aria-label="${t('close')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>
    <div class="g-body"><div class="mk-r"><span class="lab">${t('mkreg')}</span><div id="mk-r"></div></div><div class="mk-in"><div id="mk-st"><label class="lab" for="mk-uf">${t('mkuf')}</label><select id="mk-uf"><option value="" disabled${p.uf ? '' : ' selected'}>${t('mkpick')}</option>${group(t('mkreal'), false)}${group(t('mkest'), true)}</select></div>
      ${input('mk-x', t('mkextra'), field(p.extra), t('mkton'), t('mkextrah')).replace(' data-in="mk-x"', '')}</div>
      <div class="mk-w"><span class="lab">${t('mkwhere')}</span><div id="mk-w"></div></div><div id="mk-list" aria-live="polite"></div></div>
    <div class="mk-foot"><button type="button" class="btn ghost" data-close>${t('cancel')}</button><button type="submit" class="btn" id="mk-go">${t('mkgo')}</button></div></form>`;
  $('#mk-r').onclick = e => { const b = e.target.closest('button'); if (b) { mkReg = b.dataset.mkr; drawMarket(); $(`[data-mkr="${mkReg}"]`).focus(); } };
  $('#mk-w').onclick = e => { const b = e.target.closest('button'); if (b) { mkAll = b.dataset.mkw === 'all'; drawMarket(); $(`[data-mkw="${b.dataset.mkw}"]`).focus(); } };
  drawMarket(); box.showModal(); (mkReg === 'BR' ? $('#mk-uf') : $(`[data-mkr="${mkReg}"]`)).focus();
}
const LEVELS = { estimativa: 'mkestl', pesquisa: 'mkweekly', nacional: 'mknat', uniao: 'mkeu', provincias: 'mkprov', paises: 'mkmean', minimo: 'mkmin' }, SOURCES = { 'Ministério da Agricultura da China': [, 'China’s Ministry of Agriculture', 'Ministerio de Agricultura de China'], 'Comissão Europeia': [, 'European Commission', 'Comisión Europea'], 'ALIC (Japão)': [, 'ALIC (Japan)', 'ALIC (Japón)'], 'Bureau of Animal Industry (Filipinas)': [, 'Bureau of Animal Industry (Philippines)'], 'FAO (Tailândia)': [, 'FAO (Thailand)', 'FAO (Tailandia)'] };
function drawMarket() {
  $('#mk-r').innerHTML = seg(['BR', ...REGIONS.filter(r => region(market, r))].map(r => [r, t('mkr_' + r)]), mkReg, 'mkr', t('mkreg')); $('#mk-st').hidden = mkReg !== 'BR';
  $('#mk-w').innerHTML = seg([['one', t('mkone')], ['all', t('mkall')]], mkAll ? 'all' : 'one', 'mkw', t('mkwhere'));
  const extra = mkExtra(), k = key(), s = cur(), st = mkPlace(); $('#mk-go').hidden = !st || extra === null; mark($('#mk-x'), extra === null ? t('e_mkx') : '', '#mk-x-e'); if (extra === null) $('#mk-x-e').textContent = t('e_mkx');
  if (!st || extra === null) { $('#mk-list').innerHTML = ''; return; }
  const c = mkFor(s, extra), P = st.prices, date = d => new Date(d + 'T12:00:00').toLocaleDateString(loc()), old = q => days(q.date) > (q.level === 'paises' ? 120 : q.level === 'uniao' || q.level === 'minimo' ? 75 : 30) ? `, ${t('mkold')}` : '', of = q => date(q.date) + (q.level === 'estimativa' ? `, ${t('mkestl')}` : '') + old(q);
  const row = (n, small, now, next, d = 2) => `<tr><th class="l" scope="row">${n}${small ? `<small>${small}</small>` : ''}</th><td>${num(now, d)}</td><td><b>${num(next, d)}</b></td></tr>`, unit = k === 'duzia' ? 'perdz' : 'perkg';
  $('#mk-list').innerHTML = `<table class="t mk-t"><thead><tr><th class="l" scope="col">${t('mkitem')}</th><th scope="col">${t('mknow')}</th><th scope="col">${t('mknew')}</th></tr></thead><tbody>
    ${c.price ? row(`${t('price_' + k)} (${t(unit).replace(CUR(), 'R$')})`, `${(c.q.cur ?? 'R$').replace('¢', '$')} ${num(c.q.cur === 'US¢' ? c.q.value / 100 : c.q.value, 2)}/${t('mk_' + c.q.unit)} · ${t(LEVELS[c.q.level] ?? 'mklevel', { n: Object.keys(c.q.parts ?? {}).length })} · ${date(c.q.date)}${old(c.q)}`, s.price, c.price) : ''}${c.buy ? row(`${t('buy')} (${t('perhead').replace(CUR(), 'R$')})`, '', s.buy, c.buy, 0) : ''}
    ${s.phases.map((p, i) => row(`${phaseName(p) ?? `${t('phase')} ${i + 1}`} (R$/kg)`, '', p[1], c.feed[i])).join('')}</tbody></table>
    <p class="small">${t('mkfeed', { m: num(P.milho.kg, 2), dm: of(P.milho), f: num(P.fareloSoja.kg, 2), df: of(P.fareloSoja) })}${c.buy ? ' ' + t('mkbuy') : ''}</p>${c.price ? '' : `<p class="small"><b>${t(cutUp(s) ? 'mkcut' : st.world ? 'mknoner' : 'mknone')}</b></p>`}${st.world ? `<p class="small">${t('mkregd', { d: num(st.world.dollar, 2), x: date(st.world.fx) })}${c.price && (c.q.of === 'carcass' || c.q.of === 'live') ? ' ' + t('mk_' + c.q.of) : ''}</p>` : ''}${st.estimate ? `<p class="small"><b>${t('mkest')}.</b> ${t('mkestd')}</p>` : ''}
    <p class="small">${t('mksrc')}: ${(st.sources ?? [{ name: st.source, url: st.url }]).map(q => `<a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(SOURCES[q.name]?.[li()] ?? q.name)}</a>`).join(', ')}. ${t('mkcheck')}</p>`;
}
function applyMarket() {
  const extra = mkExtra(), uf = $('#mk-uf').value; if (!mkPlace() || extra === null) return;
  const k = key(), L = mkAll ? S.sc[key()] : [cur()], before = L.map(s => [s, s.price, s.buy, s.phases]);
  for (const s of L) { const c = mkFor(s, extra); s.phases = s.phases.map((p, i) => [p[0], c.feed[i], p[2]]); if (c.price) s.price = c.price; if (c.buy) s.buy = c.buy; }
  try { localStorage.setItem('ppo-mercado', JSON.stringify({ reg: mkReg, uf, extra })); } catch { /* not kept */ }
  $('#mkbox').close(); keep(); drawInputs(); drawResults(); $('#market').focus();
  toast(t('mkdone', { s: mkReg === 'BR' ? STATES[uf] : t('mkr_' + mkReg) }), () => { for (const [s, price, buy, phases] of before) { s.price = price; s.phases = phases; if (buy !== undefined) s.buy = buy; } keep(); drawInputs(); drawResults(); });
}

/* results */
let R = [];
const left = (vals, f) => Math.round(18 + 7.3 * Math.max(...vals.map(v => f(v).length)));
function drawTools() { const k = key(), made = eggs() === 'w' && k === 'leite' ? 'leite' : eggs(); tools.draw({ box: $('#tools'), R, r: R[at()], at: at(), key: k, made, hens: hens(), stock: k in MORE, weekly: weekly(), lang: S.lang, cur: CUR(), gap: S.gap[k], setGap: v => { S.gap[k] = v; keep(); }, t, num, money, short, age, name: title, dash: dashOf, field, number, seg, plot, hover, left, date: n => dateAt(cur(), n), xName: t(weekly() ? 'age_w' : 'age_d') }); }
// The day of the calendar at an age: broilers and hens count from the day they hatched or were housed, pigs and cattle from the day they came in.
const dateAt = (s, n) => { const d = new Date(s.date + 'T12:00:00'); d.setDate(d.getDate() + n * (weekly() ? 7 : 1)); return d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
function drawResults() { R = S.sc[key()].map((_, i) => result(key(), i)); drawAnswer(); drawTools(); drawCompare(); drawDays(); drawFlock(); drawTests(); }
// The scenarios of each treatment, in the order of their first flock; settings: whether its flocks have the same prices and costs.
const treatments = () => { const seen = new Map(); S.sc[key()].forEach((s, i) => { const k = treat(i); if (!seen.has(k)) seen.set(k, { name: name(i), lots: [] }); seen.get(k).lots.push(i); });
  return [...seen.values()].map(q => ({ ...q, settings: new Set(q.lots.map(i => { const { price, op, buy, yield: y, phases, basis, strain, sale, x, min, max } = S.sc[key()][i]; return JSON.stringify([basis === undefined || basis === 'live' ? price : [basis, strain, sells({ basis }).map(z => sale[z]), sale['x_' + basis]], op, buy, y, phases.map(p => p.slice(0, 2)), x, min, max]); })).size === 1 })); };
let testing; // the statistical comparison comes after the rest, so that typing is not held up
function drawTests() {
  clearTimeout(testing); const names = S.sc[key()].map((_, i) => title(i)), dashes = names.map((_, i) => dashOf(i)); // as they are now: a scenario may be removed while the tests are computed
  testing = setTimeout(() => import('./estatistica.js').then(m => m.draw({ box: $('#tests'), repbox: $('#fl-reps'), R, key: key(), at: at(), lang: S.lang, dash: i => dashes[i], t, num, money, age, name: i => names[i], treatments: treatments(), full: S.sc[key()].length >= MAXSC, hover, heads: ['h_' + eggs(), 'h_f', 'h_m'], xName: t(weekly() ? 'age_w' : 'age_d'), herd: key() === 'leite', weekly: weekly(), other: R.some(r => r.c.other) })).catch(e => console.error(e)), 150);
}
const on = (r, n) => r.days[n - r.days[0]?.age]; // the day of an age: carcass and cuts start at the first weight with known yields
const plot = (id, html) => `<div class="plot" id="${id}">${html}<div class="tip" aria-hidden="true"></div></div>`;
function hover(id, s, ages, body, dots) { // the ages follow the pointer; the table below holds the same numbers
  const box = typeof id === 'string' ? $('#' + id) : id, hit = box.querySelector('.c-hit'), tip = box.querySelector('.tip'), cross = box.querySelector('.cross');
  const off = () => { tip.classList.remove('on'); cross.innerHTML = ''; };
  hit.onpointerdown = hit.onpointermove = e => {
    const r = box.querySelector('svg').getBoundingClientRect(), x = (e.clientX - r.left) * s.W / r.width, a = Math.round(s.x0 + (x - s.m.l) / (s.W - s.m.l - s.m.r) * (s.x1 - s.x0)), n = Math.min(ages.at(-1), Math.max(ages[0], a)), X = s.sx(n);
    cross.innerHTML = `<line x1="${X}" x2="${X}" y1="${s.m.t}" y2="${s.H - s.m.b}"/>${dots(n).map(v => `<circle cx="${X}" cy="${s.sy(v)}" r="5"/>`).join('')}`;
    tip.innerHTML = `<b>${age(n)}</b>${body(n)}`; tip.classList.add('on'); const w = tip.offsetWidth, px = X * r.width / s.W; tip.style.transform = `translate(${Math.max(0, px + 14 + w > r.width ? px - w - 14 : px + 14)}px, ${s.m.t + 4}px)`;
  };
  hit.onpointerleave = e => { if (e.pointerType !== 'touch') off(); }; hit.onpointercancel = off; // a finger lifts to read: the values stay until the next touch
}
function drawAnswer() {
  const r = R[at()], b = r.best, k = key(), s = r.s, box = $('#answer');
  if (!b) { $('#now').textContent = t('noyield'); box.innerHTML = `<h1>${t('noyield')}</h1><p class="under">${esc(title(at()))}. ${t('noyieldd', { ...rangeOf(s), w: kgs(Math.max(...r.c.pts[0].map(p => p[1]))) })}</p>`; return; }
  const cut = cutUp(s), topped = cut && r.days.at(-1).age < r.end, good = b.profit > 0, period = s.phases.at(-1)[0], notes = [];
  if (good && !weekly() && b.age <= s.phases[0][0] && r.end > s.phases[0][0]) notes.push(t('early')); else if (good && r.atEnd) notes.push(topped ? t('attop', { ...rangeOf(s), a: age(b.age) }) : t('atend', { a: age(b.age) })); else if (good && cut && b === r.days[0]) notes.push(t('atfirst', { a: age(b.age), a0: rangeOf(s).a }));
  if ((s.own || k in MORE) && r.end < period) notes.push(t('short', { a: age(r.end) }));
  if (r.outside) notes.push(t('rg_none', { r: rangeText(s) })); else if (r.free && r.free !== b) notes.push(t('rg_cost', { r: rangeText(s), a: age(r.free.age), w: `${num(r.free.made, k === 'frango' ? 2 : 0)} kg`, p: money(r.free.profit - b.profit) }));
  if (s.pending) notes.unshift(t('pending'));
  const under = good ? [r.to > r.from ? t('range', { x: r.from, y: age(r.to) }) : '', k !== 'frango' && r.even > 1 ? t('even', { a: age(r.even) }) : ''].filter(Boolean).join(' ') : t('lossd', { p: money(-b.profit), a: age(b.age) }), dated = s.date ? ` ${t('dated', { d: dateAt(s, b.age) })}` : '';
  const L = [[eggs() === 'w' ? 's_weight' : 's_eggkg', k === 'duzia' ? `${num(b.made, 0)} ${t('eggs')}` : k === 'leite' ? `${num(b.made)} L` : `${num(b.made, k in MORE ? 1 : 2)} kg`], ['s_feed', `${num(b.feed, k in MORE ? 0 : 2)} kg`], ['s_conv', Number.isFinite(r.conversion) ? num(r.conversion, 2) + (k === 'duzia' ? ' ' + t('kgdz') : '') : ''], ['s_mort', num(b.mort, 1) + '%'], cut ? ['s_unit_carcass', money(b.cost / (b.alive * division(s, b.made).carcass / 1000), 2)] : ['s_unit_' + k, Number.isFinite(r.unitCost) ? money(r.unitCost, 2) : ''], ['s_fc', money(r.feedCost, 2)], ['s_alive', num(b.alive)], ['s_bird', money(r.perBird, 2)]].filter(q => q[1]);
  const W = Math.max(300, Math.floor(box.clientWidth)), H = W < 560 ? 320 : 400, vals = r.days.flatMap(d => [d.revenue, d.cost]);
  const c = moneyChart({ days: r.days, best: b, W, H, left: left([Math.max(...vals), Math.max(...vals) / 3], short), num: short, xName: t(weekly() ? 'age_w' : 'age_d'), t: { revenue: t('revenue'), cost: t('cost') }, mark: [`${t(good ? 'profit' : 'loss')} ${money(Math.abs(b.profit))}`, age(b.age)], label: `${t('h_money')}. ${t('head', { a: age(b.age), p: money(b.profit) })}` });
  const key2 = (cls, n) => `<li><svg viewBox="0 0 28 10" aria-hidden="true"><path class="${cls}" d="M2 5h24"/></svg>${n}</li>`;
  const head = good ? t('head', { a: age(b.age), p: money(b.profit) }) : t('headloss'); $('#now').textContent = head;
  box.innerHTML = `<h1>${head}</h1><p class="under">${esc(title(at()))}. ${under}${dated}</p>${notes.map(n => `<p class="warn">${n}</p>`).join('')}
    <dl class="stats">${L.map(([n, v]) => `<div><dt>${t(n)}</dt><dd>${v}</dd></div>`).join('')}</dl><h2>${t('h_money')} (${CUR()})</h2><p class="small">${t('moneyd')}</p>${W < 560 ? `<ul class="legend">${key2('l-rev', t('revenue'))}${key2('l-cost', t('cost'))}</ul>` : ''}${plot('p-money', c.svg)}${cut ? divided(r) : ''}`;
  hover('p-money', c.s, r.days.map(d => d.age), n => { const d = on(r, n); return `<dl><dt>${t('revenue')}</dt><dd>${money(d.revenue)}</dd><dt>${t('cost')}</dt><dd>${money(d.cost)}</dd><dt>${t(d.profit < 0 ? 'loss' : 'profit')}</dt><dd><b>${money(Math.abs(d.profit))}</b></dd></dl>`; }, n => [on(r, n).revenue, on(r, n).cost]);
}
const rangeText = s => { const f = v => num(v, 2, 0); return s.min && s.max ? t('rg_both', { a: f(s.min), b: f(s.max) }) : s.min ? t('rg_min', { a: f(s.min) }) : t('rg_max', { b: f(s.max) }); };
// How the bird divides at the best age; only what is sold on the basis chosen makes up the income.
function divided({ s, best: b, days }) {
  const g = division(s, b.made), sold = sells(s), row = q => { const kg = g[q] / 1000, on = sold.includes(q); return `<tr${q === 'carcass' ? '' : ' class="cut"'}><th class="l" scope="row">${t('p_' + q)}</th><td>${num(kg, 3)}</td><td class="opt">${num(g[q] / b.made / 10, 1)}%</td><td>${on ? money(s.sale[q], 2) : ''}</td><td>${on ? money(kg * s.sale[q], 2) : ''}</td></tr>`; };
  return `<h2>${t('h_cuts', { a: age(b.age) })}</h2><p class="small">${t('cutsd', { s: esc(strainName(s.strain)), l: lotName(s.lot), w: kgs(b.made) })}</p><div class="scroll"><table class="t"><thead><tr><th class="l" scope="col">${t('product')}</th><th scope="col">${t('kgbird')}</th><th class="opt" scope="col">${t('pctlive')}</th><th scope="col">${t('priceof')}</th><th scope="col">${t('perb')}</th></tr></thead><tbody>${SOLD.map(row).join('')}<tr class="top"><th class="l" scope="row">${t('revenue')}</th><td></td><td class="opt"></td><td></td><td>${money(b.revenue / b.alive, 2)}</td></tr><tr><th class="l" scope="row">${t('x_' + s.basis)}</th><td>${num(g.carcass / 1000, 3)}</td><td class="opt"></td><td>${money(s.sale['x_' + s.basis], 2)}</td><td>${money(-workOf(s, b.made), 2)}</td></tr></tbody></table></div><p class="small">${t('cutdef')} ${t('span', { x: days[0].age, y: age(days.at(-1).age), ...rangeOf(s) })}</p>`;
}
function drawCompare() {
  const box = $('#compare'), k = key(), wide = matchMedia('(min-width: 1501px)').matches, W = Math.max(300, Math.floor(wide ? (box.clientWidth - 40) / 2 : box.clientWidth)), vals = R.flatMap(r => r.days.map(d => d.profit));
  if (!vals.length) { box.innerHTML = ''; return; }
  const mixed = k === 'frango' && R.some(r => cutUp(r.s)), named = (r, i) => mixed ? `${title(i)}, ${t('b_' + r.s.basis).toLowerCase()}` : title(i), ages = R.flatMap(r => r.days.map(d => d.age));
  const c = profitChart({ series: R.map((r, i) => ({ n: i + 1, days: r.days, best: r.best, on: i === at(), dash: dashOf(i) })).filter(q => q.best), W, H: Math.max(300, 80 + 16 * R.length), left: left([Math.max(...vals), Math.min(0, ...vals), Math.max(...vals) / 3], short), num: short, xName: t(weekly() ? 'age_w' : 'age_d'), label: `${t('h_cmp')}. ${R.map((r, i) => `${named(r, i)}: ${r.best ? `${age(r.best.age)}, ${money(r.best.profit)}` : t('noyield')}`).join('; ')}` });
  box.innerHTML = `<h2>${t('h_cmp')}</h2><p class="small">${t('cmpd')}</p><div class="two">${plot('p-cmp', c.svg)}<div class="scroll"><table class="t cmp"><thead><tr><th class="l" scope="col">${t('scenario')}</th><th scope="col">${t('bestage')}</th><th scope="col">${t('profit')}</th><th scope="col">${t('s_bird')}</th><th scope="col" class="opt">${t('s_unit_' + k)}</th></tr></thead><tbody>${R.map((r, i) => `<tr data-sc="${i}" aria-selected="${i === at()}"><td class="l"><button type="button" class="pick" data-sc="${i}" aria-pressed="${i === at()}"><svg viewBox="0 0 28 10" aria-hidden="true"><path class="l-sc${i === at() ? ' on' : ''}" stroke-dasharray="${dashOf(i)}" d="M2 5h24"/></svg>${i + 1}. ${esc(named(r, i))}</button></td>${r.best ? '' : `<td colspan="4">${t('noyield')}</td></tr>`}${!r.best ? '' : `<td>${age(r.best.age)}</td><td class="${r.best.profit < 0 ? 'neg' : ''}">${money(r.best.profit)}</td><td>${money(r.perBird, 2)}</td><td class="opt">${Number.isFinite(r.unitCost) ? money(r.unitCost, 2) : ''}</td></tr>`}`).join('')}</tbody></table></div></div>`;
  hover('p-cmp', c.s, [Math.min(...ages), Math.max(...ages)], n => `<dl>${R.map((r, i) => on(r, n) ? `<dt>${i + 1}. ${esc(named(r, i))}</dt><dd>${money(on(r, n).profit)}</dd>` : '').join('')}</dl>`, n => R.map(r => on(r, n)?.profit).filter(v => v !== undefined));
}
function drawDays() {
  const r = R[at()], b = r.best, k = key(); if (!b) { $('#days').innerHTML = ''; return; }
  const from = Math.max(r.days[0].age, Math.min(b.age - 5, r.days.at(-1).age - 10)), D = S.all ? r.days : r.days.filter(d => d.age >= from && d.age <= from + 10);
  $('#days').innerHTML = `<h2>${t('h_days')} (${CUR()})</h2><p class="small">${esc(title(at()))}</p><div class="scroll" tabindex="0" role="region" aria-label="${t('h_days')}"><table class="t"><thead><tr><th class="l" scope="col">${t(weekly() ? 'c_age_w' : 'c_age_d')}</th><th class="opt" scope="col">${t('alive')}</th><th class="opt" scope="col">${t('c_' + eggs())}</th><th class="opt" scope="col">${t('c_f')}</th><th scope="col">${t('revenue')}</th><th scope="col">${t('cost')}</th><th scope="col">${t('profit')}</th><th scope="col">${t('diff')}</th></tr></thead><tbody>${D.map(d => `<tr${d === b ? ' class="top"' : ''}><th class="l" scope="row">${d.age}</th><td class="opt">${num(d.alive)}</td><td class="opt">${num(d.made, k === 'leite' ? 0 : k === 'duzia' || k in MORE ? 1 : 3)}</td><td class="opt">${num(d.feed, k in MORE ? 1 : 3)}</td><td>${num(d.revenue)}</td><td>${num(d.cost)}</td><td class="${d.profit < 0 ? 'neg' : ''}">${num(d.profit)}</td><td>${d === b ? '' : num(d.profit - b.profit)}</td></tr>`).join('')}</tbody></table></div>${r.days.length > 11 ? `<button type="button" class="link" id="all" aria-expanded="${S.all}">${t(S.all ? 'showfew' : 'showall')}</button>` : ''}`;
}

/* flock data */
const curveName = q => CURVES[q.best.id]?.[li()] ?? 'NT' + q.model;
function curvePick(c, j, mode) { // which curve describes a series
  const o = (v, n) => `<option value="${v}"${String(mode ?? '') === String(v) ? ' selected' : ''}>${n}</option>`, L = offered(isMade(key(), j));
  return `<select class="fl-c" id="fit-${c}" data-fit="${c}" aria-label="${t('model')}, ${t(['h_' + eggs(), 'h_f', 'h_m'][j])}">${o('', t('auto_nt'))}${o('all', t('auto_all'))}<optgroup label="Narushin-Takma">${[1, 2, 3].map(m => o(m, 'NT' + m)).join('')}</optgroup><optgroup label="${GROUPS.flex[li()]}">${FLEX.map(m => o(m, CURVES[m][li()])).join('')}</optgroup>${['made', 'growth', 'simple'].map(g => { const M = L.filter(m => m.group === g); return M.length ? `<optgroup label="${GROUPS[g][li()]}">${M.map(m => o(m.id, CURVES[m.id][li()])).join('')}</optgroup>` : ''; }).join('')}</select>`;
}
// Every curve for each series, the lowest loss in money first, with the best age and the profit it would give, the other two series as they are.
// Leaving ages out means fitting every curve many times, so the page breathes between two curves; what was fitted once is kept.
let ranked = 0;
async function drawRank() {
  const r = R[at()], k = key(), heads = ['h_' + eggs(), 'h_f', 'h_m'], now = { w: r.c.w.best, f: r.c.f.best, m: r.c.m.best }, id = ++ranked, box = $('#rank-b'); let t0 = performance.now();
  const breathe = async () => { if (performance.now() - t0 > 40) { if (!box.innerHTML) box.innerHTML = `<p class="small" role="status">${t('rankbusy')}</p>`; await new Promise(f => setTimeout(f)); t0 = performance.now(); } return id === ranked && box.isConnected; };
  const want = r.c.want(), L = []; for (const j of [0, 1, 2]) { for (const m of tried(k, j)) { missOnce(m, k, j, r.c.pts[j], want[j].boxes); if (!await breathe()) return; } trialsOnce(k, j, r.c.pts[j], want[j].boxes); L.push(ranking(k, j, r.c.pts[j], r.c[C[j]], want[j])); if (!await breathe()) return; }
  const lossd = v => num(v, v < 10 ? 2 : v < 100 ? 1 : 0);
  box.innerHTML = `<p class="small">${t('rankd')}</p><div class="ranks${k !== 'frango' || Math.abs(r.best?.profit ?? 0) >= 1e6 ? ' wide' : ''}">${C.map((c, j) => { const on = r.c[c].best.id ?? r.c[c].model; return `<div><h3>${t(heads[j])}</h3><div class="scroll"><table class="t"><thead><tr><th class="l" scope="col">${t('model')}</th><th class="opt" scope="col">R²</th><th scope="col">${t('err')} (${CUR()})</th><th scope="col">${t(weekly() ? 'age_w' : 'age_d')}</th><th scope="col">${t('profit')} (${CUR()})</th></tr></thead><tbody>${L[j].map(q => { const z = (q.id === on ? r : r.run({ ...now, [c]: q }, undefined, r.c.last)).best; return `<tr aria-selected="${q.id === on}"><td class="l"><button type="button" class="pick" data-use="${c}" data-id="${q.id}" aria-pressed="${q.id === on}">${CURVES[q.id]?.[li()] ?? 'NT' + q.id}</button>${!q.fine ? `<small>${t('swings')}</small>` : q.group === 'simple' ? `<small>${t('nophase')}</small>` : ''}</td><td class="opt">${num(q.r2, 4)}</td><td>${q.loss === null ? '' : lossd(q.loss)}</td><td>${z ? z.age : ''}</td><td>${z ? num(z.profit) : ''}</td></tr>`; }).join('')}</tbody></table></div></div>`; }).join('')}</div>`;
}
function useCurve(c, v) { const s = cur(), f = { ...s.fit }; if (v === '') delete f[c]; else f[c] = /^[123]$/.test(v) ? +v : v; if (Object.keys(f).length) s.fit = f; else delete s.fit; keep(); drawResults(); }
function togglePoint(id) {
  const s = cur(), k = String(id), had = s.out ?? [], L = had.some(q => String(q) === k) ? had.filter(q => String(q) !== k) : [...had, id];
  if (L.length > had.length && !enough(rowsOf({ rows: s.rows, out: L }))) return toast(t('pt_few'));
  if (L.length) s.out = L; else delete s.out; keep(); drawResults();
}
const colName = j => t(j === 0 ? (weekly() ? 'c_age_w' : 'c_age_d') : j === 1 ? 'c_' + eggs() : j === 2 ? 'c_f' : 'c_m');
function drawFlock() {
  const r = R[at()], box = $('#flock'), W = box.clientWidth, one = matchMedia('(max-width: 940px)').matches, w = Math.max(230, Math.floor(one ? W : (W - 48) / 3)), heads = ['h_' + eggs(), 'h_f', 'h_m'];
  const r2 = v => num(v, v > .9999 ? 6 : 4), sci = v => { const [m, e] = v.toExponential(4).split('e'); return Math.abs(v) >= 1e6 || (v && Math.abs(v) < 1e-3) ? `${num(+m, 4)} × 10<sup>${String(+e).replace('-', '−')}</sup>` : num(v, 4); };
  const s = r.s, gone = new Set((s.out ?? []).map(String)), dotsOf = j => { const L = [[], []]; for (const z of s.rows) for (let c = j + 1; c < z.length; c += 3) if (z[c] !== null) { const id = [z[0], c, z[c]]; L[+gone.has(id.join())].push([z[0], z[c], id]); } return L; };
  const fits = `<div class="fits">${C.map((c, j) => { const q = r.c[c], [used, out] = dotsOf(j), said = t('curve', { n: curveName(q), r: r2(q.best.r2) }) + (q.best.loss === undefined || q.best.loss === null ? '' : `. ${t('lossis', { p: money(q.best.loss, q.best.loss < 100 ? 2 : 0) })}`); return `<figure><h3>${t(heads[j])}</h3>${curvePick(c, j, s.fit?.[c])}<p class="small">${said}${q.missing ? '. ' + t('nocurve') : ''}${q.notnt ? '. ' + t('notnt') : ''}${q.best.dips ? '. ' + t('noise') : ''}</p>${plot('p-' + c, fitChart({ points: used, gone: out, lines: r.c.reps.map(z => z.pts[j]), f: x => Math.max(q.floor ??= Math.min(0, ...r.c.pts[j].map(p => p[1])), shown(q.best, x)), W: w, H: 220, end: r.end, num: v => num(v, 3, 0), say: (p, off) => t(off ? 'pt_in' : 'pt_out', { a: age(p[0]), v: num(p[1], 3, 0) }), xName: t(weekly() ? 'age_w' : 'age_d'), label: `${t(heads[j])}. ${said}` }))}</figure>`; }).join('')}</div><p class="small fl-tip">${t('pt_tip')}</p><div class="row fl-acts">${s.out?.length ? `<span class="small">${t(s.out.length === 1 ? 'pt_one' : 'pt_many', { n: s.out.length })}</span><button type="button" class="link" id="ptall">${t('pt_all')}</button>` : ''}${s.fit && S.sc[key()].length > 1 ? `<button type="button" class="link" id="fitall">${t('fitall')}</button>` : ''}${s.fit ? `<button type="button" class="link" id="fitback">${t('fitback')}</button>` : ''}</div>`;
  const others = C.flatMap((c, j) => { const q = r.c[c].best, m = BY_ID[q.id]; if (FLEX.includes(q.id)) return [`<li><b>${t(heads[j])}.</b> ${CURVES[q.id][li()]}: <span class="eq">${CURVES[q.id][3]}</span>${q.s ? `, ${t('fromage', { a: age(q.s) })}` : ''}. ${t(j === 2 ? 'flexm' : 'flexp', { g: num(q.edf, 1), a: age(Math.round(q.turn)) })} λ = ${sci(q.lambda)}</li>`]; return m ? [`<li><b>${t(heads[j])}.</b> ${CURVES[q.id][li()]}: <span class="eq">${CURVES[q.id][3]}</span>${q.s ? `, ${t('fromage', { a: age(q.s) })}` : ''}. ${m.par.map((n, z) => `${n} = ${sci(q.p[z])}`).join('; ')}</li>`] : []; });
  const rank = `<details class="coef" id="rank"${$('#rank')?.open ? ' open' : ''}><summary>${t('rank')}</summary><div id="rank-b"></div></details>`;
  const coef = `${rank}<details class="coef" id="coef"${$('#coef')?.open ? ' open' : ''}><summary>${t('coef')}</summary>${others.length ? `<ul class="small eqs">${others.join('')}</ul>` : ''}<p class="small">${t('coefd')}${hens() ? ' ' + t('coefh') : ''}</p><div class="scroll" tabindex="0" role="region" aria-label="${t('coef')}"><table class="t"><thead><tr><th class="l" scope="col">${t('series')}</th><th class="l" scope="col">${t('model')}</th><th scope="col">R²</th>${[...'abcdfgh'].map(z => `<th scope="col">${z}</th>`).join('')}</tr></thead><tbody>${C.flatMap((c, j) => r.c[c].all.map((q, m) => q && `<tr${m + 1 === r.c[c].model ? ' aria-selected="true"' : ''}><th class="l" scope="row">${t(heads[j])}</th><td class="l">NT${m + 1}</td><td>${r2(q.r2)}</td>${Array.from({ length: 7 }, (_, z) => { const p = toSheet(q); return `<td>${p[z] === undefined ? '' : sci(p[z])}</td>`; }).join('')}</tr>`).filter(Boolean)).join('')}</tbody></table></div></details>`;
  if (!$('#fl-view')) box.innerHTML = '<h2 id="fl-h"></h2><p class="small" id="fl-d"></p><div class="row" id="fl-b"></div><div class="feed" id="fl-k" hidden></div><div class="edit" id="fl-e"></div><div id="fl-view"></div><div id="fl-reps"></div>';
  $('#fl-h').textContent = t('h_data'); $('#fl-d').innerHTML = r.s.pending ? t('pending') : r.s.own ? t('dataown') : NOTES[key()][r.s.src - 3]?.[li()] ?? t(hens() ? 'datad_h' : 'datad'); $('#fl-view').innerHTML = fits + coef;
  if ($('#rank').open) drawRank(); $('#rank').ontoggle = () => { if ($('#rank')?.open && !$('#rank-b').innerHTML) drawRank(); };
  $('#fl-b').innerHTML = `<button type="button" class="btn ghost" id="edit" aria-expanded="${S.open}" aria-controls="fl-e">${t(S.open ? 'close' : 'edit')}</button><button type="button" class="btn ghost" id="openfile">${t('openfile')}</button>${r.s.feed ? '' : `<button type="button" class="btn ghost" id="readlink">${t('live')}</button>`}`; drawFeed();
  if (!S.open) $('#fl-e').innerHTML = ''; else if (!$('#rows')) drawEdit();
}
const wide = () => cur().draft?.[0]?.length ?? 4, cross = d => `<button type="button" class="x" ${d}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></button>`;
const cellRow = (r, i) => `<tr>${r.map((v, j) => `<td><input inputmode="decimal" autocomplete="off" data-r="${i}" data-c="${j}" aria-label="${colName(series(j))}, ${j && r.length > 4 ? `${t('rep', { n: Math.ceil(j / 3) })}, ` : ''}${t('row')} ${i + 1}" value="${esc(v)}"${v.trim() && !Number.isFinite(number(v)) ? ' aria-invalid="true"' : ''}${cur().feed ? ' readonly' : ''}></td>`).join('')}</tr>`;
function drawEdit() {
  cur().draft ??= cur().pending ? [] : cur().rows.map(r => r.map(v => v === null ? '' : field(v))); pad();
  const n = repsOf(cur().draft), many = n > 1, th = j => `<th scope="col">${colName(series(j))}</th>`, cols = Array.from({ length: 3 * n }, (_, j) => th(j + 1)).join(''), left = $('.grid-wrap')?.scrollLeft;
  $('#fl-e').innerHTML = `${cur().feed ? '' : `<p class="small">${t('paste')}</p>`}<ul class="small reph"${cur().feed ? ' hidden' : ''}><li><b>${t('cross')}</b> ${t('crossd')}</li><li><b>${t('long')}</b> ${t('longd')}</li></ul><div class="grid-wrap"><table class="grid${many ? ' reps' : ''}"${many ? ` style="width: ${5 + 18 * n}rem"` : ''}><thead>${many ? `<tr><th scope="col" rowspan="2">${colName(0)}</th>${Array.from({ length: n }, (_, i) => `<th scope="colgroup" colspan="3"><span>${t('rep', { n: i + 1 })}${cross(`data-delrep="${i}" aria-label="${t('delrep', { n: i + 1 })}"`)}</span></th>`).join('')}</tr><tr>${cols}</tr>` : `<tr>${th(0)}${cols}</tr>`}</thead><tbody id="rows">${cur().draft.map(cellRow).join('')}</tbody></table></div><p class="hint" id="fl-s" role="status"></p><div class="row"${cur().feed ? ' hidden' : ''}>${n < MAXREP ? `<button type="button" class="link" id="addrep">${t('addrep')}</button>` : ''}<button type="button" class="link" id="clear">${t('clear')}</button></div>`;
  if (left) $('.grid-wrap').scrollLeft = left; status();
}
const pad = () => { const w = wide(), blank = () => new Array(w).fill(''); while (cur().draft.length < 12 || (cur().draft.length < MAXROWS && cur().draft.at(-1).some(c => c.trim()))) cur().draft.push(blank()); };
function readDraft(draft = cur().draft) {
    let bad = false; const rows = [], neg = v => { const n = number(v); if (!v.trim()) return null; if (!fin(n, 0, 1e6)) { bad = true; return null; } return n; };
    for (const r of draft) { const a = neg(r[0]); if (a === null) { if (r.some(c => c.trim())) bad = true; continue; } if (a > MAXAGE) { bad = true; continue; } rows.push([a, ...r.slice(1).map(neg)]); }
    rows.sort((a, b) => a[0] - b[0]); return { rows, n: COLS.map(j => ages(points(rows, j))), bad, ok: enough(rows) };
}
function status({ rows, n, bad, ok } = readDraft()) {
  const k = repsOf(rows), filled = Array.from({ length: k }, (_, i) => i).filter(i => COLS.some(j => points(rows, j, i).length)), whole = complete(rows), part = filled.filter(i => !whole.includes(i)).map(i => i + 1);
  const twice = filled.some(i => COLS.some(j => { const p = points(rows, j, i); return ages(p) < p.length; })), said = [ok ? t('used', { n: ages(rows) }) : t('need', { n: COLS.map((j, i) => `${colName(j)} ${n[i]}`).join(', ') })];
  if (ok && twice) said.push(t('twice')); if (ok && whole.length > 1) said.push(t('wholereps', { n: whole.length })); if (ok && filled.length > 1 && part.length) said.push(t('partreps', { n: part.join(', ') })); if (bad) said.push(t('badcells'));
  $('#fl-s').textContent = said.join(' ');
}
// The points left out that are no longer in the table are forgotten; if what is left is too little, all of them count again.
function pruneOut(s) { if (!s.out) return; const at = new Set(s.rows.flatMap(r => r.slice(1).map((v, c) => [r[0], c + 1, v].join()))), L = s.out.filter(q => at.has(q.join())); if (L.length && enough(rowsOf({ rows: s.rows, out: L }))) s.out = L; else delete s.out; }
let timer;
function edited() { // a change of scenario within the delay must not send these rows to another one
  const s = cur(); clearTimeout(timer);
  timer = setTimeout(() => { if (cur() !== s || !S.open) return; const d = readDraft(); if (d.ok) { s.rows = d.rows; s.own = true; delete s.pending; pruneOut(s); keep(); drawResults(); } status(d); }, 200);
}

/* saving */
async function xlsx() { (await import('./arquivo.js')).save(fileHost()); }
const fileHost = () => { const k = key(); return { R, key: k, program: hens() ? 'poedeiras-' + k : k, state: { ...pack(), set: { [k]: S.set[k] }, sel: { [k]: at() }, gap: { [k]: S.gap[k] }, sc: { [k]: S.sc[k].map(bare) } }, max: MAXROWS, field, date: cur().date, rowsOf, t, title, phaseName, colName, weekly: weekly(), weighed: weighed(k), CUR: CUR(), lang: S.lang, SOLD, WORK, division: (s, kg) => cutUp(s) ? division(s, kg) : null, curveName, eggs: eggs(), CURVES, toSheet, yearly: tools.perYear, gap: S.gap[k], number, esc, toast,
  examples: k => q => { const n = Number.isInteger(q.src) && DATA[k]?.[q.src] ? q.src : 0, e = example(k, n); return { ...e, shown: q.name || NAMES[k][n][li()] }; }, // the example a kept scenario came from
  // a file saved by the site: its scenarios take the place of those on the page
  restore(o) {
    const k = Object.keys(o?.sc ?? {}).find(q => q in DATA); if (!k || !Array.isArray(o.sc[k]) || !o.sc[k].length) return false;
    const was = { animal: S.animal, unit: S.unit, cattle: S.cattle, gap: S.gap[k], sc: S.sc[k], sel: S.sel[k], set: S.set[k] }, to = v => { S.animal = v.animal; S.unit = v.unit; S.cattle = v.cattle; S.gap[k] = v.gap; S.sc[k] = v.sc; S.sel[k] = v.sel; S.set[k] = v.set; S.open = S.all = false; tools.forget(); render(); }, set = o.set?.[k] === 2 ? 2 : 1, n = o.sel?.[k];
    const sc = o.sc[k].slice(0, MAXSC).map((q, i) => clean(q, k, base(k, set)[i])); while (sc.length < base(k, set).length) sc.push(example(k, base(k, set)[sc.length]));
    to({ animal: k === 'kg' || k === 'duzia' ? 'poedeiras' : k === 'corte' || k === 'leite' ? 'bovinos' : k, unit: k === 'kg' || k === 'duzia' ? k : S.unit, cattle: k === 'corte' || k === 'leite' ? k : S.cattle, gap: fin(o.gap?.[k], 0, 400) ? o.gap[k] : S.gap[k], sc, sel: sc[n] ? n : 0, set });
    toast(t('restored', { n: sc.length }), () => to(was)); return true;
  },
  // any other sheet: its columns go to the table of the open scenario, and count if there are enough ages
  take(rows, feed) { const s = cur(), old = [s.draft, s.rows, s.own, s.out, s.pending, s.feed]; if (feed) s.feed = { ...feed, t: Date.now() }; else delete s.feed; s.draft = rows.map(r => r.map(v => typeof v === 'number' ? field(v) : v ?? '')); S.open = true; $('#fl-e').innerHTML = ''; drawFlock(); const d = readDraft(); if (d.ok) { s.rows = d.rows; s.own = true; delete s.pending; pruneOut(s); drawResults(); } keep(); status(d); $('#flock').scrollIntoView({ block: 'start' }); toast(feed ? Lk.WORDS[S.lang].started(rows.length) : t('taken', { n: rows.length }), () => { [s.draft, s.rows, s.own, s.out, s.pending, s.feed] = old; for (const q of ['out', 'pending', 'draft', 'feed']) if (s[q] === undefined) delete s[q]; $('#fl-e').innerHTML = ''; keep(); drawFlock(); drawResults(); }); },
}; };
/* data read from a link again and again (js/link.js): each scenario may have its own, and its table follows it until it is turned off */
// s.feed: { url, dec, cols: the four columns as { i, head }, from: the date of age zero, when the ages are dates, t: the last reading, failed, mean }
const EVERY = 6e4; let Lk = null, Box = null, reading = false, typedAt = 0;
const linked = async () => { [Lk, Box] = await Promise.all([import('./link.js'), import('./linkbox.js')]); }, feeds = () => S.sc[key()].filter(s => s.feed), home = () => en() ? '.' : ',';
const clock = v => new Intl.DateTimeFormat(loc(), { ...(new Date(v).toDateString() === new Date().toDateString() ? {} : { day: '2-digit', month: '2-digit' }), hour: '2-digit', minute: '2-digit' }).format(v);
function drawFeed() { // at the side, where it is turned on, and by the table that follows the link
  const f = cur().feed, on = f && Box, at = document.activeElement?.dataset?.feed, from = at && place(), b = $('#fl-k'), side = $('#side-link');
  if (b) { b.hidden = !on; b.innerHTML = on ? Box.state(S.lang, f, clock) : ''; }
  if (side) side.innerHTML = on ? `<div class="feed">${Box.state(S.lang, f, clock, true)}</div>` : f ? '' : `<button type="button" class="btn ghost" data-live>${t('live')}</button>`;
  if (at) $(`${from} [data-feed="${at}"]`)?.focus({ preventScroll: true });
}
const place = () => document.activeElement?.closest('#side-link') ? '#side-link' : '#fl-k'; // which of the two has the focus
async function openLink() {
  const s = cur(), old = s.feed; try { await linked(); } catch (e) { console.error(e); return toast(t('badfile')); }
  Box.ask(S.lang, old?.url ?? '', async (url, still) => {
    const got = await Lk.read(url, home(), old?.url === url ? old.dec ?? undefined : undefined), [{ columns }, file] = await Promise.all([import('./planilha.js'), import('./arquivo.js')]); if (!still() || cur() !== s) return;
    if (columns(got.rows).length < 4) throw Error('empty'); await file.fromLink({ ...got, url, old }, fileHost());
  });
}
function unlink() { const s = cur(), f = s.feed, back = place() === '#fl-k' ? '#readlink' : '#side-link button'; delete s.feed; keep(); if (S.open) drawEdit(); drawFlock(); $(back).focus(); toast(Lk.WORDS[S.lang].stopped, () => { s.feed = f; keep(); if (cur() === s) { if (S.open) drawEdit(); drawFlock(); } }); }
async function poll(loud) { // the scenarios of the program on the page; a link used by two of them is read once
  if (reading || !feeds().length || (!loud && Date.now() - typedAt < 15e3)) return; reading = true; const from = place(), k = key(), L = feeds().map(s => [s, s.feed]), asked = new Map(), home1 = home(); let news = false; // not under the fingers of who is typing: the next time
  try { if (!Lk) await linked(); } catch { reading = false; return; }
  const got = await Promise.all(L.map(([, f]) => { const id = f.url + '|' + f.dec; if (!asked.has(id)) asked.set(id, Lk.read(f.url, home1, f.dec ?? undefined)); return asked.get(id).then(a => Box.rowsFor(f, a, k !== 'frango' && k !== 'suinos' && k !== 'corte', MAXROWS)).catch(e => ({ bad: Lk.why(e) })); }));
  reading = false; if (key() !== k) return keep(); // another program is open now: read when it comes back
  L.forEach(([s, f], i) => { if (s.feed !== f) return; const q = got[i]; f.failed = q.bad; if (q.bad) return; f.t = Date.now(); f.mean = q.mean; if (follow(s, q.rows)) news = true; });
  const at = document.activeElement?.id; keep(); if (news) { if (S.open && cur().feed) drawEdit(); drawResults(); if (at && document.activeElement?.id !== at) document.getElementById(at)?.focus({ preventScroll: true }); } else drawFeed();
  if (loud) { $(`${from} [data-feed="now"]`)?.focus({ preventScroll: true }); if (!cur().feed?.failed) toast(Lk.WORDS[S.lang][news ? 'fresh' : 'same']); }
}
function follow(s, rows) { // false: nothing new. With too few ages measured, the rows wait in the table, as when they are typed
  const draft = rows.map(r => r.map(v => v === null ? '' : field(v))), d = readDraft(draft), was = s.own ? s.rows : s.draft ? readDraft(s.draft).rows : null; if (JSON.stringify(d.rows) === JSON.stringify(was)) return false;
  s.draft = draft; if (d.ok) { s.rows = d.rows; s.own = true; delete s.pending; pruneOut(s); } return true;
}
document.addEventListener('input', () => { typedAt = Date.now(); }, true);
setInterval(() => { if (!document.hidden) poll(); }, EVERY); const stale = () => { if (!document.hidden && feeds().some(s => Date.now() - s.feed.t > EVERY)) poll(); }; document.addEventListener('visibilitychange', stale);
let tt; function toast(msg, undo) { const b = $('#toast'); b.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button">${t('undo')}</button>` : ''}`; if (undo) b.querySelector('button').onclick = () => { undo(); b.classList.remove('on'); }; b.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => b.classList.remove('on'), undo ? 8000 : 4000); }
async function share() { const u = url(); u.hash = 'd=' + encode(pack()); try { await navigator.clipboard.writeText(u.href); toast(t('copied')); } catch { history.replaceState(null, '', u); toast(t('linkhere')); } }

/* page */
function render() {
  for (const k in S.sc) for (const q of S.sc[k]) if (NAMES[k][q.src].includes(q.name)) q.name = NAMES[k][q.src][li()]; // the name of an example, in the language of the page
  document.documentElement.lang = ['pt-BR', 'en', 'es'][li()]; document.title = t('title'); $('#a11y').href = `acessibilidade.html#${S.lang}`;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); document.querySelectorAll('[data-l]').forEach(e => e.setAttribute('aria-label', t(e.dataset.l)));
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === S.lang)); document.querySelectorAll('[data-animal]').forEach(b => b.setAttribute('aria-pressed', b.dataset.animal === S.animal));
  $('#menu').innerHTML = ['open', 'live', 'xlsx', 'print', 'link'].map(k => `<button type="button" data-save="${k}"><b>${t(k)}</b><span>${t(k + 'd')}</span></button>`).join('');
  const box = $('#tests'); const list = key() + S.set[key()]; if (box.dataset.list !== list) { box.innerHTML = ''; box.dataset.list = list; } // the comparison of another example does not stay on the page while the new one is computed
  $('#flock').innerHTML = ''; $('#mo-cost')?.remove(); $('#mo-sale')?.remove(); /* folded again unless in use */ history.replaceState(null, '', url()); keep(); drawInputs(); drawResults(); if (feeds().length) { if (!Box) linked().then(drawFeed, () => {}); stale(); }
}
const refocus = (fn, sel) => { fn(); $(sel)?.focus(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button, tr[data-sc]'); if (!b) return; const d = b.dataset, s = cur();
  if (d.lang) { const was = en(); S.lang = d.lang; tools.forget(); $('#toast').classList.remove('on'); // its Undo would bring back rows written for the other language
    for (const q of Object.values(S.sc).flat()) q.draft = q.draft?.map(r => r.map(c => rewrite(c, was, en()))); // the numbers already in the table change their decimal mark too
    try { localStorage.setItem('ppo-lang', S.lang); } catch { /* not kept */ } render(); }
  else if (d.animal) { S.animal = d.animal; S.all = false; S.open = false; render(); }
  else if (d.unit) refocus(() => { const n = S.set[key()]; if (which(d.unit) && S.set[d.unit] !== n) fresh(d.unit, n); /* the same hens, sold the other way */ S.unit = d.unit; S.open = false; render(); }, `[data-unit="${d.unit}"]`);
  else if (d.cattle) refocus(() => { S.cattle = d.cattle; S.all = false; S.open = false; render(); }, `[data-cattle="${d.cattle}"]`);
  else if (d.basis) refocus(() => { s.sale ??= fromLive(s.price); s.basis = d.basis; S.all = false; keep(); drawInputs(); drawResults(); }, `[data-basis="${d.basis}"]`);
  else if (d.lot) refocus(() => { s.lot = +d.lot; keep(); drawInputs(); drawResults(); }, `[data-lot="${d.lot}"]`);
  else if (d.sc !== undefined) refocus(() => { S.sel[key()] = +d.sc; S.open = false; render(); }, b.closest('#compare') ? `.pick[data-sc="${d.sc}"]` : `.seg [data-sc="${d.sc}"]`);
  else if (d.save) { $('#menu').hidePopover(); ({ open: () => $('#file').click(), live: openLink, xlsx, print: () => window.print(), link: share })[d.save](); }
  else if (d.del) { s.phases.splice(+d.del, 1); keep(); drawInputs(); drawResults(); $(`[data-ph="${Math.min(+d.del, s.phases.length - 1)}"]`).focus(); }
  else if (b.id === 'addph') { const [a, p] = s.phases.at(-1); s.phases.push([Math.min(MAXAGE, a + 7), p, null]); keep(); drawInputs(); drawResults(); $(`[data-ph="${s.phases.length - 1}"]`).focus(); }
  else if (b.id === 'copyall') { const L = S.sc[key()], sale = q => q.basis === undefined ? {} : { basis: q.basis, strain: q.strain, sale: q.sale && { ...q.sale } }, before = L.map(q => { const { price, birds, op, buy, yield: y, phases } = q; return { price, birds, op, buy, yield: y, phases, x: q.x, min: q.min, max: q.max, ...sale(q) }; }); /* the sex stays: it belongs to the flock's data */ L.forEach(q => { if (q !== s) { q.price = s.price; q.birds = s.birds; q.op = s.op; q.buy = s.buy; q.yield = s.yield; q.phases = s.phases.map(p => [...p]); Object.assign(q, sale(s)); for (const z of ['x', 'min', 'max']) if (s[z]) q[z] = s[z]; else delete q[z]; } }); keep(); drawResults(); toast(t('copydone'), () => { before.forEach((v, i) => { if (!L[i]) return; Object.assign(L[i], v); for (const z of ['x', 'min', 'max']) if (L[i][z] === undefined) delete L[i][z]; }); render(); }); }
  else if (b.id === 'addsc') { const L = S.sc[key()], from = at() + 1; L.push({ ...s, name: '', pending: undefined, phases: s.phases.map(p => [...p]), ...(s.sale ? { sale: { ...s.sale } } : {}), ...(s.feed ? { feed: { ...s.feed } } : {}), draft: s.feed && !s.own ? s.draft : undefined }); S.sel[key()] = L.length - 1; S.open = false; render(); toast(t('added', { n: L.length, m: from })); $('#name').select(); }
  else if (d.addlot !== undefined) { // another flock of the open treatment: its prices, an empty table, and the same name, which is what joins them
    const L = S.sc[key()], n = name(at()); if (L.length >= MAXSC) return; s.name = n; L.push({ ...s, phases: s.phases.map(p => [...p]), ...(s.sale ? { sale: { ...s.sale } } : {}), pending: true, draft: undefined, feed: undefined }); S.sel[key()] = L.length - 1; S.open = true; render(); toast(t('addedlot', { n: nth(at()), s: n })); $('#flock').scrollIntoView({ block: 'start' }); $('#rows input').focus({ preventScroll: true }); }
  else if (b.id === 'delsc') { const L = S.sc[key()], k = key(), i = at(); L.splice(i, 1); S.sel[k] = i - 1; S.open = false; render(); $(`.seg [data-sc="${i - 1}"]`).focus(); toast(t('removed', { n: i + 1 }), () => { L.splice(i, 0, s); S.sel[k] = i; render(); }); }
  else if (b.id === 'reset') { const k = key(), i = at(); S.sc[k][i] = example(k, base(k)[i]); S.open = false; render(); $('#reset').focus(); toast(t('resetdone'), () => { S.sc[k][i] = s; render(); }); }
  else if (b.id === 'market') openMarket();
  else if (b.id === 'openfile') $('#file').click();
  else if (b.id === 'readlink' || d.live !== undefined) openLink();
  else if (d.feed) { b.focus({ preventScroll: true }); /* Safari does not focus what is clicked */ ({ now: () => poll(true), change: openLink, stop: unlink })[d.feed](); }
  else if (d.use) { useCurve(d.use, d.id); $(`[data-use="${d.use}"][data-id="${d.id}"]`)?.focus(); }
  else if (b.id === 'ptall') { const old = s.out; delete s.out; keep(); drawResults(); $('#edit').focus(); toast(t('pt_back'), () => { s.out = old; keep(); drawResults(); }); }
  else if (b.id === 'fitall') { const L = S.sc[key()].filter(q => q !== s), before = L.map(q => q.fit); for (const q of L) q.fit = { ...s.fit }; keep(); drawResults(); $('#fitall').focus(); toast(t('fitdone'), () => { L.forEach((q, i) => { if (before[i]) q.fit = before[i]; else delete q.fit; }); keep(); drawResults(); }); }
  else if (b.id === 'fitback') { const old = s.fit; delete s.fit; keep(); drawResults(); $('#fit-w').focus(); toast(t('fitgone'), () => { s.fit = old; keep(); drawResults(); }); }
  else if (b.id === 'all') { S.all = !S.all; drawDays(); $('#all').focus(); }
  else if (b.id === 'edit') { S.open = !S.open; drawFlock(); $('#edit').focus(); }
  else if (b.id === 'addrep') { const c = wide(); s.draft = s.draft.map(r => [...r, '', '', '']); drawEdit(); const el = $(`[data-r="0"][data-c="${c}"]`); el.focus(); el.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  else if (d.delrep !== undefined) { const old = s.draft, i = +d.delrep; s.draft = old.map(r => r.toSpliced(1 + 3 * i, 3)); drawEdit(); edited(); $('#addrep').focus(); toast(t('repgone', { n: i + 1 }), () => { s.draft = old; if (S.open && cur() === s) { drawEdit(); edited(); } }); }
  else if (b.id === 'clear') { const old = s.draft; s.draft = []; drawEdit(); edited(); $('#rows input').focus(); toast(t('cleared'), () => { s.draft = old; if (S.open && cur() === s) { drawEdit(); edited(); } }); }
});
document.addEventListener('input', e => {
  const el = e.target; if (el.dataset.r === undefined) { if (el.closest('#inputs') && el.id !== 'examples') typed(el); return; }
  $('#toast').classList.remove('on'); const i = +el.dataset.r; cur().draft[i][+el.dataset.c] = el.value; if (el.value.trim() && !Number.isFinite(number(el.value))) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  const n = cur().draft.length; pad(); if (cur().draft.length > n) $('#rows').insertAdjacentHTML('beforeend', cur().draft.slice(n).map((r, k) => cellRow(r, n + k)).join('')); edited();
});
document.addEventListener('change', e => { if (e.target.id === 'strain') refocus(() => { cur().strain = e.target.value; keep(); drawInputs(); drawResults(); }, '#strain'); if (e.target.dataset.fit) refocus(() => useCurve(e.target.dataset.fit, e.target.value), '#' + e.target.id); if (e.target.id === 'file' && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ''; import('./arquivo.js').then(m => m.open(f, fileHost())).catch(z => { console.error(z); toast(t('badfile')); }); } if (e.target.id === 'examples' && e.target.value) refocus(() => openExample(+e.target.value), '#examples'); });
document.addEventListener('focusout', e => { if (e.target.id === 'birds' && !e.target.hasAttribute('aria-invalid')) e.target.value = num(cur().birds); if (e.target.id === 'name' && !e.target.value.trim()) e.target.value = name(at()); });
document.addEventListener('paste', e => {
  const el = e.target; if (el.dataset?.r === undefined) return; if (cur().feed) { e.preventDefault(); return toast(Lk.WORDS[S.lang].lock); } const cut = pasted(cells(e.clipboardData.getData('text')), en()); if (cut.length === 1 && cut[0].length === 1) return; e.preventDefault(); $('#toast').classList.remove('on');
  const r0 = +el.dataset.r, c0 = +el.dataset.c, { g, cols, grow } = arrange(cut, c0), old = wide();
  if (r0 === 0 && c0 === 0 && g.length > 1) cur().draft = []; // a flock pasted from its first age replaces the table, so nothing of the old one is left below it
  const top = Math.max(...cols), w = grow ? Math.max(wide(), Math.min(1 + 3 * MAXREP, 1 + 3 * Math.ceil(top / 3))) : wide(), D = cur().draft; for (const r of D) while (r.length < w) r.push('');
  g.forEach((r, i) => { if (r0 + i >= MAXROWS) return; D[r0 + i] ??= new Array(w).fill(''); cols.forEach((c, j) => { if (c < w) D[r0 + i][c] = r[j] ?? ''; }); }); drawEdit(); if (r0 + g.length > MAXROWS || (grow && top >= w)) toast(t('toomuch', { n: MAXROWS, m: MAXREP })); else if (w > 4 && w !== old) toast(t('newreps', { n: (w - 1) / 3 })); $(`[data-r="${r0}"][data-c="${c0}"]`).focus(); edited();
});
document.addEventListener('keydown', e => { const el = e.target; if (el.dataset?.r === undefined || !['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault(); $(`[data-r="${+el.dataset.r + (e.key === 'ArrowUp' ? -1 : 1)}"][data-c="${el.dataset.c}"]`)?.focus(); });
// A point of a curve: a click, or Enter and the space bar, leaves it out or brings it back.
const pointed = (e, el) => { const g = el.closest?.('[data-pt]'); if (!g) return; e.preventDefault(); const id = JSON.parse(g.dataset.pt); togglePoint(id); [...document.querySelectorAll('[data-pt]')].find(q => q.dataset.pt === JSON.stringify(id))?.focus(); };
document.addEventListener('click', e => pointed(e, e.target)); document.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pointed(e, e.target); });
document.addEventListener('pointerdown', e => document.querySelectorAll('.tip.on').forEach(q => { const p = q.parentElement; if (!p.contains(e.target)) { q.classList.remove('on'); p.querySelector('.cross').innerHTML = ''; } }));
$('#inputs').addEventListener('submit', e => e.preventDefault());
addEventListener('beforeprint', drawInputs); // opens the optional costs that are filled in, so that the report shows them
let width = innerWidth, rz; addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; clearTimeout(rz); rz = setTimeout(() => { drawAnswer(); drawTools(); drawCompare(); drawFlock(); drawTests(); }, 120); });

/* "Como usar": the step-by-step guide, loaded when asked for */
$('#howto')?.addEventListener('click', () => import('./guide.js').then(g => g.open(S.lang, key())));

const q = new URLSearchParams(location.search);
try { unpack(JSON.parse(localStorage.getItem(KEY)), true); } catch { /* nothing kept, or unreadable */ }
if (location.hash.startsWith('#d=')) try { unpack(decode(location.hash.slice(3))); } catch { /* damaged link: the page opens with what it had */ }
else if (q.get('a')) { const a = q.get('a'), u = q.get('u'); if (a === 'corte' || a === 'leite') { S.animal = 'bovinos'; S.cattle = a; } else S.animal = ANIMALS.includes(a) ? a : 'frango'; if (u === 'kg' || u === 'duzia') S.unit = u; }
addEventListener('hashchange', () => { if (location.hash.startsWith('#d=')) location.reload(); }); // a link with data pasted where the site is already open
let saved; try { saved = localStorage.getItem('ppo-lang'); } catch { /* not kept */ }
S.lang = [q.get('lang'), saved].find(l => LANGS.includes(l)) ?? 'pt';
render(); poll(); // the links are read at the opening, however recent the last reading
