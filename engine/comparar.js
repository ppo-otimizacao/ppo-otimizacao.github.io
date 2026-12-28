// Statistical comparison of the scenarios.
// Curves (weight, eggs or milk; feed; mortality): does one curve describe two flocks as well as one curve for each? The extra sum of squares
//   gives the F, with the same Narushin-Takma model for all of them; the model is the one with the lowest sum of AICc.
//   With repeated ages the values are weighted by age (weights, below).
// Highest profit: the error of the three curves is carried to the profit (delta method). Every pair is tested by Student's t with the degrees of
//   freedom of Welch and Satterthwaite. Scenarios that share the data of a series share its error too, which leaves the difference between them.
//   The page draws the curve of highest R², the workbook's rule. With few points it has almost as many parameters as data and is loose between them,
//   so the error is that of the curve of lowest AICc: in simulated flocks it follows the real spread of the profit, and the other is many times larger.
// The p of the pairs is adjusted by Holm.
import { fitDegree, value } from './fit.js';
import { tTwoTail, tCrit, fTail } from './stats.js';

const sum = (L, f = v => v) => L.reduce((a, v) => a + f(v), 0), sq = v => v * v;
const sse = (c, pts, h) => sum(pts, p => sq((p[1] - value(c, p[0])) / (h ? h(p[0]) : 1)));

// Weights by age. Between animals the variation usually grows with weight, and the F test, which assumes it equal at every age, then finds differences
//   that do not exist. The values repeated at an age show how the variation changes: standard deviation = mean ^ power, with the power of highest
//   likelihood for the variation within the ages (the curves play no part in it), and each value counts as 1 / variance. Without repeated ages the
//   weights would be a guess: simulated, they made the test worse, so there are none.
const POWERS = [0, .5, 1], FLOOR = .02, LEAST = 8; // equal at every age, in between, proportional to the mean (constant coefficient of variation): a finer scale follows the noise of the few values at each age
const byAge = p => { const m = new Map(); for (const [a, v] of p) m.has(a) ? m.get(a).push(v) : m.set(a, [v]); return m; };
export function weights(sets) {
  const cells = sets.flatMap(p => [...byAge(p)].map(([a, L]) => { const m = sum(L) / L.length; return { a, m, df: L.length - 1, ss: sum(L, v => sq(v - m)) }; })), mu = new Map([...byAge(cells.map(c => [c.a, Math.abs(c.m)]))].map(([a, L]) => [a, sum(L) / L.length]));
  const top = Math.max(...mu.values()); for (const [a, v] of mu) mu.set(a, Math.max(v / top, FLOOR)); // near zero the weight would have no limit
  const used = cells.filter(c => c.df > 0 && c.ss > 0), df = sum(used, c => c.df); if (df < LEAST || new Set(used.map(c => c.a)).size < 3) return null;
  let best = null; for (const e of POWERS) { const v = df / 2 * Math.log(sum(used, c => c.ss / mu.get(c.a) ** (2 * e))) + e * sum(used, c => c.df * Math.log(mu.get(c.a))); if (!best || v < best.v) best = { v, e }; }
  const { e } = best; return e ? { power: e, h: a => mu.get(a) ** e } : null;
}
// The same least squares from the mean of each age, which counts as many times as it has values: far fewer points to fit.
function fitMeans(pts, k, h) { const m = byAge(pts); return fitDegree([...m].map(([a, L]) => [a, sum(L) / L.length]), k, 0, a => (h ? h(a) : 1) / Math.sqrt(m.get(a).length)); }

const aicc = (p, e, k) => { const n = p.length, q = 5 + k; return n > q + 1 ? n * Math.log(Math.max(e, 1e-20 * sum(p, z => sq(z[1])), 1e-300) / n) + 2 * q + 2 * q * (q + 1) / (n - q - 1) : Infinity; };
// The curve whose error is carried to the profit; with too few points for the AICc, the one with fewest parameters.
export function lean(pts) { let best = null; for (const k of [1, 2, 3]) { const c = fitDegree(pts, k, 0), v = c && aicc(pts, sse(c, pts), k); if (c && (!best || v < best.v)) best = { c, v }; } return best?.c ?? null; }

export function holm(L) { // L: [{ raw }]; adds p to each
  let top = 0; [...L].sort((a, b) => a.raw - b.raw).forEach((q, n) => { q.p = top = Math.max(top, Math.min(1, q.raw * (L.length - n))); }); return L;
}
// F of one curve for all the flocks against one for each. sets: points of each flock, full: the sum of squares of each one alone.
function coincide(sets, full, k, fit, h) {
  const all = sets.flat(), one = fit(all, k), np = 4 + k, df1 = (sets.length - 1) * np, df2 = all.length - sets.length * np; if (!one || !(df2 > 0)) return null;
  const e1 = sum(full), extra = Math.max(0, sse(one, all, h) - e1), least = 1e-20 * sum(all, p => sq(p[1] / (h ? h(p[0]) : 1))); // under this, only the rounding of the computer is left
  const F = extra <= least ? 0 : extra / df1 / (Math.max(e1, least) / df2); return { F, df1, df2, raw: fTail(F, df1, df2) };
}
// One series in all the scenarios. sets: [[age, value]...] of each one. A generator: it stops after each fit, so the page can breathe.
// group: the scenarios with the same data share a number. pair(i, j): the test of two scenarios, or null when they have the same data.
export function* seriesTests(sets) {
  const ids = sets.map(p => p.join(';')), names = [...new Set(ids)], group = ids.map(s => names.indexOf(s)), own = names.map(s => sets[ids.indexOf(s)]), m = own.length;
  if (m < 2) return { group, model: 0, all: null, pair: () => null };
  const w = weights(own), h = w?.h, fit = own.some(p => byAge(p).size < p.length) ? (p, k) => fitMeans(p, k, h) : (p, k) => fitDegree(p, k, 0); let best = null;
  for (const k of [1, 2, 3]) {
    const np = 4 + k, full = []; for (const p of own) { const c = fit(p, k); yield; if (!c) break; full.push(sse(c, p, h)); } if (full.length < m) continue;
    const score = sum(own.map((p, a) => aicc(p, full[a], k)));
    if (!best || score < best.score) best = { k, full, score };
  }
  if (!best) return { group, model: 0, all: null, pair: () => null };
  const { k, full } = best, tests = []; for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) { const q = coincide([own[a], own[b]], [full[a], full[b]], k, fit, h); yield; if (q) tests.push({ a, b, ...q }); }
  holm(tests); const all = m === 2 ? tests[0] ?? null : coincide(own, full, k, fit, h);
  return { group, model: k, power: w?.power ?? 0, all, pair: (i, j) => tests.find(q => q.a === Math.min(group[i], group[j]) && q.b === Math.max(group[i], group[j])) ?? null };
}

// The directions in which the data let a fitted curve move: u[d](x), orthonormal over the points (q[d] holds them there), and the variance of the points.
export function spread(c, pts) {
  const k = c.den.length - 1, xs = pts.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), mid = (lo + hi) / 2, half = (hi - lo) / 2;
  const row = x => { const v = (x - mid) / half, q = c.den.reduce((a, z) => a * x + z, 0), f = value(c, x); return [1 / q, v / q, v * v / q, v ** 3 / q, ...Array.from({ length: k }, (_, j) => f * v ** (j + 1) / q)]; };
  const A = xs.map(row), Q = [], T = [], n = xs.length, m = 4 + k;
  for (let j = 0; j < m; j++) {
    const v = A.map(a => a[j]), t = new Array(m).fill(0), size = Math.hypot(...v); t[j] = 1; if (!(size > 0)) continue;
    for (let twice = 0; twice < 2; twice++) Q.forEach((q, i) => { const d = sum(q.map((z, r) => z * v[r])); for (let r = 0; r < n; r++) v[r] -= d * q[r]; for (let r = 0; r < m; r++) t[r] -= d * T[i][r]; });
    const s = Math.hypot(...v); if (!(s > 1e-9 * size)) continue; // the data cannot tell this parameter from the others: the curve does not move with it
    Q.push(v.map(z => z / s)); T.push(t.map(z => z / s));
  }
  const df = n - Q.length; return df > 0 ? { q: Q, u: T.map(t => x => { const a = row(x); return sum(t.map((z, i) => z * a[i])); }), s2: sse(c, pts) / df, df } : null;
}
// How the profit at the best age answers to an error in each point of each series. run(curves): the flock simulated with these curves, those of lean().
// best: that day, or a function that reads another number from the flock simulated.
export function profitError(run, curves, points, best) {
  const read = typeof best === 'function' ? best : r => r.days.find(d => d.age === best.age)?.profit, at = q => read(run(q)), out = {}, here = at(curves); if (here === undefined) return null;
  for (const c of ['w', 'f', 'm']) {
    const g = spread(curves[c], points[c]); if (!g) return null; const { s2, df } = g, h = Math.sqrt(s2), w = new Array(points[c].length).fill(0);
    if (h > 0) for (const [d, u] of g.u.entries()) {
      const move = z => at({ ...curves, [c]: { at: x => value(curves[c], x) + z * u(x) } }), up = move(h) ?? here, down = move(-h) ?? here, slope = (up - down) / (2 * h); // where a move leaves the range of the yields, the slope is that of one side only
      if (!Number.isFinite(slope)) return null; g.q[d].forEach((z, r) => { w[r] += slope * z; });
    }
    const v = weights([points[c]]); out[c] = { id: points[c].join(';'), w, s2, df }; if (!v) continue;
    // The curve is the same, but each point moves it by its own error, larger where the values of an age vary more: variance = s2 × h². s2 is what gives the
    // sum of squares of this curve on average, and the degrees of freedom are Satterthwaite's; both are the usual ones when h is 1.
    const H = points[c].map(p => sq(v.h(p[0]))), far = H.map((_, r) => 1 - sum(g.q, q => sq(q[r]))), mean = sum(H.map((z, r) => z * far[r])), spreadOf = sum(H.map((z, r) => z * z * (2 * far[r] - 1))) + sum(g.q, a => sum(g.q, b => sq(sum(H.map((z, r) => z * a[r] * b[r])))));
    out[c] = { ...out[c], w: w.map((z, r) => z * Math.sqrt(H[r])), s2: s2 * df / mean, df: mean * mean / spreadOf };
  }
  return out;
}
const pool = V => { const v = sum(V, q => q.v); return { se: Math.sqrt(v), df: v > 0 ? v * v / sum(V, q => q.v * q.v / q.df) : Infinity }; };
export const profitSE = e => pool(Object.values(e).map(q => ({ v: q.s2 * sum(q.w, sq), df: q.df })));
export const interval = (mean, { se, df }) => { const e = se > 0 ? tCrit(df) * se : 0; return [mean - e, mean + e]; };

// L: [{ profit, error }], error from profitError(). Every pair i < j: difference, standard error, df, t and p; same: nothing differs between them.
export function profitTests(L) {
  const pairs = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], d = a.profit - b.profit, V = Object.keys(a.error).flatMap(c => { const p = a.error[c], q = b.error[c]; return p.id === q.id ? [{ v: (p.s2 + q.s2) / 2 * sum(p.w.map((z, r) => sq(z - q.w[r]))), df: Math.min(p.df, q.df) }] : [p, q].map(z => ({ v: z.s2 * sum(z.w, sq), df: z.df })); });
    const { se, df } = pool(V), tiny = 1e-9 * Math.max(Math.abs(a.profit), Math.abs(b.profit)); pairs.push(se <= tiny ? { i, j, d, se: 0, df, same: Math.abs(d) <= tiny, raw: Math.abs(d) <= tiny ? 1 : 0 } : { i, j, d, se, df, t: d / se, raw: tTwoTail(d / se, df) });
  }
  holm(pairs.filter(q => !q.same)); for (const q of pairs) q.p ??= 1; return pairs;
}
// Compact letters, as in PPFM: a set is split in two whenever it holds a pair that differs, and sets inside another one are dropped.
export function letters(means, differ) {
  const k = means.length; let S = [new Set(means.keys())];
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (differ(i, j)) {
    S = S.flatMap(s => s.has(i) && s.has(j) ? [new Set([...s].filter(v => v !== i)), new Set([...s].filter(v => v !== j))] : [s]);
    S = S.filter((s, a) => !S.some((z, b) => a !== b && [...s].every(v => z.has(v)) && (z.size > s.size || b < a)));
  }
  const top = s => Math.max(...[...s].map(i => means[i])), low = s => Math.min(...[...s].map(i => means[i])); S.sort((a, b) => top(b) - top(a) || low(b) - low(a));
  return means.map((_, i) => S.map((s, n) => s.has(i) ? String.fromCharCode(97 + n) : '').join(''));
}

/* several flocks of each treatment: the error is the variation between them */
// Mean of the flocks of each treatment, compared by Welch's test and, in pairs, Welch's t with Holm, as in PPFM. G: the values of the flocks of each treatment.
export function flockMeans(G) {
  const T = G.map(L => { const n = L.length, mean = sum(L) / n; return { mean, se: Math.sqrt(sum(L, v => sq(v - mean)) / (n - 1) / n), df: n - 1, n }; }), k = T.length;
  if (k < 2 || !T.every(q => q.df > 0 && q.se > 1e-9 * Math.abs(q.mean))) return { T, all: null, pairs: [] };
  const w = T.map(q => 1 / sq(q.se)), W = sum(w), centre = sum(T.map((q, i) => w[i] * q.mean)) / W, A = sum(T.map((q, i) => sq(1 - w[i] / W) / q.df));
  const F = sum(T.map((q, i) => w[i] * sq(q.mean - centre))) / (k - 1) / (1 + 2 * (k - 2) / (k * k - 1) * A), df1 = k - 1, df2 = (k * k - 1) / (3 * A), pairs = [];
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { const { se, df } = pool([T[i], T[j]].map(q => ({ v: sq(q.se), df: q.df }))), d = T[i].mean - T[j].mean; pairs.push({ i, j, d, se, df, t: d / se, raw: tTwoTail(d / se, df) }); }
  return { T, all: { F, df1, df2, raw: fTail(F, df1, df2) }, pairs: holm(pairs) };
}
// Whole curves: the F test for functional data (Shen and Faraway, 2004). Each flock is one curve, read at the same ages; between treatments against
// between flocks, integrated over the period. The degrees of freedom are multiplied by the number of independent ways in which the flocks vary (k).
function functional(G) { // G: per treatment, the curves of its flocks as lists of values
  const all = G.flat(), n = all.length, g = G.length, m = all[0].length, mean = L => Array.from({ length: m }, (_, x) => sum(L, c => c[x]) / L.length), M = mean(all), E = [], dot = (a, b) => sum(a.map((v, x) => v * b[x])); let between = 0;
  for (const L of G) { const c = mean(L); between += L.length * sum(c.map((v, x) => sq(v - M[x]))); for (const q of L) E.push(q.map((v, x) => v - c[x])); }
  const within = sum(E, e => dot(e, e)), least = 1e-18 * sum(all, c => dot(c, c)); if (between + within <= least) return { same: true }; if (within <= least || n <= g) return null; // nothing varies between flocks: no error to compare with
  const k = sq(within) / sum(E, a => sum(E, b => sq(dot(a, b)))), F = between / (g - 1) / (within / (n - g)), df1 = (g - 1) * k, df2 = (n - g) * k; return { F, df1, df2, raw: fTail(F, df1, df2) };
}
// G: per treatment, [{ f, from, to }] of its flocks. Compared over the ages all of them have; same: identical data everywhere.
export function flockCurves(G) {
  const L = G.flat(), lo = Math.max(...L.map(q => q.from)), hi = Math.min(...L.map(q => q.to)); if (!(hi > lo)) return { lo, hi, all: null, pairs: [] };
  const V = G.map(g => g.map(q => Array.from({ length: 61 }, (_, i) => q.f(lo + (hi - lo) * i / 60)))), all = functional(V), pairs = []; if (all?.same) return { lo, hi, same: true, all: null, pairs };
  for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) { const q = functional([V[i], V[j]]); if (q) pairs.push({ i, j, ...q }); }
  holm(pairs.filter(q => !q.same)); return { lo, hi, all, pairs };
}
