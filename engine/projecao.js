// The flock beyond its last measurement. The curve of each series is kept as it is up to there, and only its continuation comes from here, added to its last value.
// The NT curves of the workbook cannot do it: outside the data a ratio of polynomials may go anywhere (in tests with the last measurements hidden, up to six times the real value).
//   weight, eggs and milk: the mean of the curves of growth, or of laying and lactation (engine/curvas.js). Every one that never falls counts the same, so no criterion picks one of them;
//   feed and mortality: the flexible curve (engine/flexivel.js), which goes on at its last rate.
// In the examples, with 15 to 35% of the ages hidden, this was the way that missed least.
import { MODELS, fitModel } from './curvas.js';
import { fitFlexible } from './flexivel.js';
import { value } from './fit.js';
const { abs, max, min, floor, hypot } = Math, mean = L => L.reduce((a, b) => a + b, 0) / L.length, ages = P => [...new Set(P.map(p => p[0]))].sort((a, b) => a - b);

// What continues a series (j: 0, 1 or 2): a list of functions of the age, empty when the data are too few. made: the first one is a running total of eggs or milk, and not a weight.
function follow(P, j, made) {
  const L = j ? [] : MODELS.filter(m => m.group === (made ? 'made' : 'growth')).map(m => fitModel(m.id, P)).filter(q => q && !q.dips); if (!L.length) L.push(flexOf(P, j, made)); return L.filter(Boolean).map(q => q.at);
}
export const followers = (pts, made) => pts.map((P, j) => follow(P, j, made));
// The continuation of one series from the value y at the age a, age by age up to b, never falling. -> { at(x), apart(x): how far the curves of the list are from each other }
function onward(L, a, y, b, top) {
  const n = max(1, Math.ceil(b - a)), T = [y], W = [0], one = L.map(() => 0);
  for (let i = 1; i <= n; i++) { L.forEach((f, k) => { one[k] += max(0, f(a + i) - f(a + i - 1)); }); const m = mean(one); T.push(min(top, y + m)); W.push(max(...one.map(v => abs(v - m)))); }
  const read = (Q, x) => { const u = min(n, max(0, x - a)), i = min(n - 1, floor(u)); return Q[i] + (Q[i + 1] - Q[i]) * (u - i); }; return { at: x => read(T, x), apart: x => read(W, x) };
}
// The three curves of the flock, known up to the age a and continued up to b. tail: the continuation alone.
export function beyond(curves, F, a, b) {
  return ['w', 'f', 'm'].map((c, j) => { const q = onward(F[j], a, value(curves[c], a), b, j === 2 ? 100 : Infinity); return { at: x => x <= a ? value(curves[c], x) : q.at(x), apart: x => x <= a ? 0 : q.apart(x) }; });
}
// How far the same projection misses when the last 15, 25 and 35% of the ages of a series are hidden.
// rate: for each series, the largest error by day (or week) of distance, and never less than a part of its last rate (LEAST): a flock that went on regularly up to now may still change.
// show: the three curves with the last 25% of the ages hidden, or the part nearest to it. null when what is left of one of them is too little.
const LEAST = .1, FEW = 5, flexOf = (P, j, made) => fitFlexible(P, { free: j > 0 || !made, shape: j === 2 ? 'valley' : 'peak', top: j === 2 ? 100 : Infinity });
export function trial(pts, made) {
  const gone = new Map(), upTo = (j, at) => { // one series with only the ages up to `at`
    const k = j + '|' + at; if (gone.has(k)) return gone.get(k); const P = pts[j].filter(p => p[0] <= at), b = pts[j].at(-1)[0]; let q = null;
    if (ages(P).length >= FEW && at < b) { const c = flexOf(P, j, made), L = follow(P, j, made), a = P.at(-1)[0]; if (c && L.length) { const z = onward(L, a, c.at(a), b, j === 2 ? 100 : Infinity); q = { at: x => x <= a ? c.at(x) : z.at(x), a }; } }
    gone.set(k, q); return q;
  };
  const rate = pts.map((P, j) => {
    const A = ages(P); let most = null; for (const part of [.25, .15, .35]) { const q = upTo(j, A[A.length - 1 - max(1, Math.round(A.length * part))]); if (q) for (const [x, y] of P) if (x > q.a) most = max(most ?? 0, abs(q.at(x) - y) / (x - q.a)); }
    const c = flexOf(P, j, made), z = A.at(-1); return most === null || !c ? null : max(most, LEAST * (c.at(z) - c.at(A[0] + .9 * (z - A[0]))) / (.1 * (z - A[0])));
  });
  if (rate.some(v => !Number.isFinite(v) || v === null)) return null;
  const A = ages(pts[0]); let show = null; for (const part of [.25, .15, .35]) { const at = A[A.length - 1 - max(1, Math.round(A.length * part))], q = [0, 1, 2].map(j => upTo(j, at)); if (q.every(Boolean)) { show = { at, curves: { w: q[0], f: q[1], m: q[2] } }; break; } }
  return { rate, show };
}
// The flock up to the age `to`. curves: those of the page; a: the last age they are used at; last: the last age measured; run(curves, to): the simulation (engine/ppo.js) with the prices of the scenario.
// half[j](x): half of the range of each series; the range of the profit is what those of the three series do to it, one at a time, taken together as independent.
export function project({ curves, F, test, a, last, to, run }) {
  const q = beyond(curves, F, a, to), half = q.map((z, j) => x => x <= a ? 0 : hypot(z.apart(x), (test?.rate[j] ?? 0) * (x - min(a, last)))), set = (j, s) => Object.fromEntries(['w', 'f', 'm'].map((c, i) => [c, i === j && s ? { at: x => min(i === 2 ? 100 : Infinity, max(0, q[i].at(x) + s * half[i](x))) } : q[i]])), r = run(set(-1, 0), to);
  const spread = new Map(r.days.map(d => [d.age, [0, 0]])); if (test) for (const j of [0, 1, 2]) { const D = [-1, 1].map(s => new Map(run(set(j, s), to).days.map(d => [d.age, d.profit]))); for (const d of r.days) { const E = D.map(m => m.has(d.age) ? m.get(d.age) - d.profit : 0), w = spread.get(d.age); w[0] += min(0, ...E) ** 2; w[1] += max(0, ...E) ** 2; } }
  return { ...r, curves: set(-1, 0), half, days: r.days.map(d => { const [l, h] = spread.get(d.age); return { ...d, low: d.profit - l ** .5, high: d.profit + h ** .5 }; }) };
}
// "10.113" typed in Portuguese or Spanish: is it 10113 (big) or 10.113 (v)? The one nearer in size to the largest of the data, L. The same rule as in PPM and PPFM.
export const bigger = (v, big, L) => { const hi = max(...L.map(abs)), far = z => abs(Math.log(abs(z) / hi)); return Number.isNaN(v) || far(big) < far(v); };
