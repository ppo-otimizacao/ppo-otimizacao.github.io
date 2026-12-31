// Paired comparison of two scenarios measured at the same ages.
// The curves of two flocks miss their points in the same way: the model has the same shape, the feed and the calendar are the same. In the thesis's
//   two houses (js/exemplos.js) the residuals have a correlation of 0.93 to 0.998. A test that takes these errors as independent counts them twice, when in
//   the difference they cancel out. Here each age is a block: what is modelled is the difference between the two flocks at each age, a smooth curve over the ages,
//   by least squares with weights. The error is what is left of the differences.
// Weights: standard deviation proportional to the size of the measure (constant coefficient of variation). In 300 simulated pairs of flocks for each case,
//   false alarms of the profit stay at 0-5% (9% at worst) with independent or shared errors, constant or growing with weight; without the weights they reach 26%.
// The whole curves of a series are compared on the same differences (curveTests).
// What it cannot see, as no test on one flock of each can: a flock that is better by chance at every age. Then false alarms rise.
import { value, shown } from './fit.js';
import { lean, spread, profitError, profitTests, interval, holm } from './comparar.js';
import { tTwoTail, tCrit, fTail } from './stats.js';

const sum = (L, f = v => v) => L.reduce((a, v, i) => a + f(v, i), 0), sq = v => v * v, C = ['w', 'f', 'm'], LEAST = 6, FLOOR = .02, POWERS = [0, .5, 1];

// Points of the two flocks at the same age, or nearly: each the nearest to the other and closer than half the way to the neighbouring ages (the slaughter ages may differ by a day or two).
export function pairsOf(a, b) {
  const gap = (L, i) => Math.min(i ? L[i][0] - L[i - 1][0] : Infinity, i < L.length - 1 ? L[i + 1][0] - L[i][0] : Infinity), near = (L, x) => L.reduce((m, p, i) => Math.abs(p[0] - x) < Math.abs(L[m][0] - x) ? i : m, 0);
  return a.flatMap((p, i) => { const j = near(b, p[0]), q = b[j]; return near(a, q[0]) === i && Math.abs(q[0] - p[0]) <= .5 * Math.min(gap(a, i), gap(b, j)) ? [[p, q]] : []; });
}
// Weighted least squares of a polynomial, a parabola with up to 11 ages and of degree 5 at most, by the number of ages alone: y at X, with standard deviation h up to a constant. u: orthonormal directions, b: how far along each.
function smooth(X, y, h) {
  const k = Math.max(2, Math.min(5, Math.floor(X.length / 4))), lo = Math.min(...X), hi = Math.max(...X), v = x => (2 * x - lo - hi) / (hi - lo), Y = y.map((z, r) => z / h[r]), Q = [], T = [];
  for (let j = 0; j <= k; j++) {
    const q = X.map((x, r) => v(x) ** j / h[r]), t = new Array(k + 1).fill(0); t[j] = 1;
    for (let twice = 0; twice < 2; twice++) Q.forEach((u, i) => { const d = sum(u, (z, r) => z * q[r]); u.forEach((z, r) => { q[r] -= d * z; }); T[i].forEach((z, r) => { t[r] -= d * z; }); });
    const s = Math.hypot(...q); Q.push(q.map(z => z / s)); T.push(t.map(z => z / s));
  }
  const b = Q.map(q => sum(q, (z, r) => z * Y[r])), df = X.length - k - 1;
  return { u: T.map(t => x => sum(t, (z, e) => z * v(x) ** e)), b, df, s2: sum(Y, (z, r) => sq(z - sum(Q, (q, d) => q[r] * b[d]))) / df };
}
const pool = V => { const v = sum(V, q => q.v); return { se: Math.sqrt(v), df: v > 0 ? v * v / sum(V, q => q.v * q.v / q.df) : Infinity }; };
// d: the difference on the page, second minus first; est: the one of the paired model. When the two point to opposite sides there is nothing to claim.
const verdict = (d, est, V) => { const { se, df } = pool(V), e = se > 0 ? tCrit(df) * se : 0, tiny = 1e-9 * Math.max(Math.abs(d), Math.abs(est)); return { d, est, se, df, ci: [est - e, est + e], raw: d * est < 0 ? 1 : se <= tiny ? (Math.abs(est) > 0 ? 0 : 1) : tTwoTail(est / se, df) }; };

// One series of two flocks: the difference at each age, second minus first, as a smooth curve over the ages. A, B: the points; fa, fb: the curves of the page.
// power: the standard deviation grows with the measure raised to it. Null when it cannot be paired: fewer than six ages in common, or repeated ages (the values repeated already give the error).
function difference(A, B, fa, fb, power = 1) {
  if ([A, B].some(p => new Set(p.map(z => z[0])).size < p.length)) return null;
  const P = pairsOf(A, B), mid = x => (fa(x) + fb(x)) / 2, X = P.map(([p, q]) => (p[0] + q[0]) / 2), size = P.map(([p, q]) => Math.abs(p[1] + q[1]) / 2), top = Math.max(...size); if (P.length < LEAST || !(top > 0)) return null;
  const h = size.map(z => Math.max(z / top, FLOOR) ** power);
  return { P, X, h, mid, ...smooth(X, P.map(([p, q]) => (q[1] - mid(q[0])) - (p[1] - mid(p[0]))), h) }; // each value against the curve at its own age
}
// Do the whole curves of a series differ? F of the smooth difference against none at all. L: [{ pts, f }] of each scenario. The same form as seriesTests() of
// comparar.js, or null when a pair cannot be paired. Unlike the profit and the areas, which hang on the later ages, this F gives every age a say, and the wrong weights
// spoil it: in simulations, 43-75% of false alarms with an error equal at every age and weights proportional to the measure. How the error grows cannot be told from
// one value per age, so the F is taken with each of the three ways and the largest p counts: a difference is one that all three find.
// For more than two scenarios, all: the smallest p of the pairs, by Holm.
export function curveTests(L) {
  const ids = L.map(q => q.pts.join(';')), names = [...new Set(ids)], group = ids.map(s => names.indexOf(s)), own = names.map(s => L[ids.indexOf(s)]), tests = [];
  for (let a = 0; a < own.length; a++) for (let b = a + 1; b < own.length; b++) {
    let top = null; for (const power of POWERS) {
      const q = difference(own[a].pts, own[b].pts, own[a].f, own[b].f, power); if (!q) return null;
      const df1 = q.b.length, found = sum(q.b, sq), F = found > 0 ? found / df1 / Math.max(q.s2, 1e-20 * found) : 0, raw = fTail(F, df1, q.df); if (!top || raw > top.raw) top = { a, b, F, df1, df2: q.df, power, raw };
    }
    tests.push(top);
  }
  holm(tests); const least = tests.length ? tests.reduce((m, q) => q.p < m.p ? q : m) : null;
  return { group, paired: true, all: least && { ...least, raw: least.p }, pair: (i, j) => tests.find(q => q.a === Math.min(group[i], group[j]) && q.b === Math.max(group[i], group[j])) ?? null };
}

// a, b: { pts: { w, f, m }, cur: the curves of the page, run(curves): the flock simulated }. Null when they cannot be paired: fewer than six ages in common, repeated ages
// (the values repeated already give the error), or no data that differ.
export function pairUp(a, b, leanOf = lean) {
  const D = {}, base = {}; let differ = false;
  for (const c of C) {
    const A = a.pts[c], B = b.pts[c], same = A.join(';') === B.join(';'), q = difference(A, B, x => value(a.cur[c], x), x => value(b.cur[c], x)); if (!q) return null;
    const { P, X, h } = q; base[c] = q.mid; differ ||= !same;
    // The error the two share cancels out, except where the two scenarios answer to it differently (other prices, another best age).
    const both = X.map((x, r) => [x, (P[r][0][1] + P[r][1][1]) / 2]), one = leanOf(both), g = one && spread(one, both); if (!g) return null;
    D[c] = { ...q, same, common: sum(both, (p, r) => sq((p[1] - value(one, p[0])) / h[r])) / g.df, dfc: g.df };
  }
  if (!differ) return null;
  const curves = (side, move) => Object.fromEntries(C.map(c => { const q = D[c], k = q.b.map((z, d) => side / 2 * ((q.same ? 0 : z) + (move?.c === c && move.d === d && !move.both ? move.z : 0)) + (move?.c === c && move.d === d && move.both ? move.z : 0)); return [c, { at: x => base[c](x) + sum(k, (z, d) => z * q.u[d](x)) }]; }));
  return {
    // read(flock simulated): the number compared, such as the highest profit. d: its difference on the page.
    profit(read, d) {
      const est = move => read(b.run(curves(1, move))) - read(a.run(curves(-1, move))), V = [];
      for (const c of C) for (const both of [false, true]) {
        const q = D[c], s2 = both ? q.common : q.s2, z = Math.sqrt(s2); if (!(z > 0) || (!both && q.same)) continue;
        V.push({ v: s2 * sum(q.b, (_, d) => sq((est({ c, d, both, z }) - est({ c, d, both, z: -z })) / (2 * z))), df: both ? q.dfc : q.df });
      }
      return V.length && V.every(q => Number.isFinite(q.v)) ? verdict(d, est(), V) : null;
    },
    // The area between the curves of a series from lo to hi. What the two share cancels out whole.
    area(c, lo, hi, d) { const q = D[c], g = q.u.map(u => area(u, lo, hi)); return q.same ? null : verdict(d, sum(g, (z, i) => z * q.b[i]), [{ v: q.s2 * sum(g, sq), df: q.df }]); },
  };
}

// Area under a curve from lo to hi (Simpson).
export function area(f, lo, hi) { const n = 200, h = (hi - lo) / n; let t = f(lo) + f(hi); for (let i = 1; i < n; i++) t += (i % 2 ? 4 : 2) * f(lo + i * h); return t * h / 3; }

// All the scenarios, two at a time. L: [{ pts, cur, slim (the curves of lean()), run, days: the flock on the page }].
// what: { read } for a number of the simulated flock, { c, lo, hi } for the area under the curve of a series.
// Pairs that cannot be paired take the test for independent errors, with the errors of each curve (profitError, spread). A generator, so that the page can breathe.
// Gives the pairs i < j, first minus second: d, p (Holm), ci, paired; same: identical data; null when there is no error to use.
export function* compare(L, what, leanOf = lean) {
  const values = L.map(q => what.read ? what.read(q.days) : area(x => shown(q.cur[what.c], x), what.lo, what.hi)), alone = new Map(), pairs = [];
  const single = q => { if (!alone.has(q)) alone.set(q, C.every(c => q.slim[c]) ? what.read ? profitError(q.run, q.slim, q.pts, what.read) : areaError(q, what) : null); return alone.get(q); };
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const d = values[i] - values[j], m = pairUp(L[j], L[i], leanOf); yield;
    if (!what.read && L[i].pts[what.c].join(';') === L[j].pts[what.c].join(';')) { pairs.push({ i, j, d: 0, same: true, raw: 1, p: 1 }); continue; }
    const q = m && (what.read ? m.profit(what.read, d) : m.area(what.c, what.lo, what.hi, d)); if (q) { pairs.push({ i, j, ...q, paired: true }); continue; }
    const e = [single(L[i]), single(L[j])]; if (!e.every(Boolean)) return { values, pairs: null };
    const [z] = profitTests([{ profit: values[i], error: e[0] }, { profit: values[j], error: e[1] }]); pairs.push({ ...z, i, j, ci: interval(d, z) });
  }
  holm(pairs.filter(q => !q.same)); return { values, pairs, errors: pairs.some(q => !q.paired) ? L.map(single) : null };
}
// The error of the area under one curve, in the same form as that of the profit.
function areaError(q, { c, lo, hi }) { const g = spread(q.slim[c], q.pts[c]); if (!g) return null; const k = g.u.map(u => area(u, lo, hi)); return { [c]: { id: q.pts[c].join(';'), w: q.pts[c].map((_, r) => sum(k, (z, d) => z * g.q[d][r])), s2: g.s2, df: g.df } }; }
