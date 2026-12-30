// Curves added to the Narushin-Takma ones of the workbook. They are not in it.
// Each one is linear in some of its parameters: the search runs over the others (theta) and the linear ones are solved exactly at each step, as in PPM.
//   vars(c)        for each theta: [starting values, lowest, highest]
//   phi(t, c)(x)   the columns that multiply the linear coefficients
//   out(t, b, c)   theta and the coefficients -> the parameters shown, in the order of `par`
//   f(x, p)        the curve with these parameters
// c: { hi: last age, L: length of the period, s: last age before the first egg or litre }. The production curves are the integral of the classic daily ones,
// because the page works with running totals; they count from s.
import { lsq, nelderMead, dips, r2, value } from './fit.js';
const { exp, log, expm1, abs, max } = Math;
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), lg = (a, b, n) => lin(log(a), log(b), n);
const rate = (c, n) => [lg(.1 / c.L, 25 / c.L, n), log(1e-3 / c.L), log(500 / c.L)], place = (c, n) => [lin(-.2 * c.L, 1.4 * c.L, n), -3 * c.L, 6 * c.L];
const gain = (k, z) => k * z < 1e-9 ? z : -expm1(-k * z) / k; // the integral of e^(-kz) from 0 to z

// Richards: shape 1 is Gompertz, 2 the logistic, 2/3 von Bertalanffy. Before its start the curve is zero.
const rich = (x, n, k, d) => { const e = exp(-k * (x - d)); if (abs(n - 1) < 1e-6) return exp(-e); const u = 1 + (n - 1) * e; return u <= 0 ? 0 : u ** (1 / (1 - n)); };
// Lower incomplete gamma function divided by z^a e^-z, by series: all its terms are positive.
function lower(a, z) { let t = 1 / a, s = t; for (let n = 1; n < 2000; n++) { t *= z / (a + n); s += t; if (t < 1e-16 * s) break; } return s; }
// Sixteen points of Gauss-Legendre in each half of the interval.
const GX = [.0950125098376374, .2816035507792589, .4580167776572274, .6178762444026438, .755404408355003, .8656312023878318, .9445750230732326, .9894009349916499], GW = [.1894506104550685, .1826034150449236, .1691565193950025, .1495959888165767, .1246289712555339, .0951585116824928, .0622535239386479, .0271524594117541];
const integral = (f, z) => { let t = 0; const h = z / 4; for (let q = 0; q < 2; q++) { const m = h * (2 * q + 1); for (let i = 0; i < 8; i++) t += GW[i] * (f(m - h * GX[i]) + f(m + h * GX[i])); } return t * h; };

export const MODELS = [
  /* growth */
  { id: 'gz', group: 'growth', par: ['A', 'k', 'd'], f: (x, [A, k, d]) => A * exp(-exp(-k * (x - d))),
    vars: c => [rate(c, 8), place(c, 9)], phi: ([r, d]) => { const k = exp(r); return x => [exp(-exp(-k * (x - d)))]; }, out: ([r, d], [A]) => [A, exp(r), d] },
  { id: 'l3', group: 'growth', par: ['A', 'k', 'd'], f: (x, [A, k, d]) => A / (1 + exp(-k * (x - d))),
    vars: c => [rate(c, 8), place(c, 9)], phi: ([r, d]) => { const k = exp(r); return x => [1 / (1 + exp(-k * (x - d)))]; }, out: ([r, d], [A]) => [A, exp(r), d] },
  { id: 'vb', group: 'growth', par: ['A', 'k', 'd'], f: (x, [A, k, d]) => A * max(0, 1 - exp(-k * (x - d)) / 3) ** 3,
    vars: c => [rate(c, 8), place(c, 9)], phi: ([r, d]) => { const k = exp(r); return x => [max(0, 1 - exp(-k * (x - d)) / 3) ** 3]; }, out: ([r, d], [A]) => [A, exp(r), d] },
  { id: 'ri', group: 'growth', par: ['A', 'k', 'd', 'n'], f: (x, [A, k, d, n]) => A * rich(x, n, k, d),
    vars: c => [rate(c, 6), place(c, 7), [[.4, .8, 1.5, 3, 6], .05, 40]], phi: ([r, d, n]) => { const k = exp(r); return x => [rich(x, n, k, d)]; }, out: ([r, d, n], [A]) => [A, exp(r), d, n] },
  { id: 'lo', group: 'growth', par: ['A', 'B', 'k', 'n'], f: (x, [A, B, k, n]) => { const u = (x / k) ** n; return u === Infinity ? A : (B + A * u) / (1 + u); },
    vars: c => [[lg(c.hi / 10, c.hi * 4, 8), log(c.hi / 1e3), log(c.hi * 1e3)], [lin(.6, 6, 8), .1, 30]], phi: ([r, n]) => { const k = exp(r); return x => { const u = (x / k) ** n; return u === Infinity ? [1, 0] : [u / (1 + u), 1 / (1 + u)]; }; }, out: ([r, n], [A, B]) => [A, B, exp(r), n] },
  { id: 'wb', group: 'growth', par: ['A', 'B', 'k', 'n'], f: (x, [A, B, k, n]) => A - (A - B) * exp(-((x / k) ** n)),
    vars: c => [[lg(c.hi / 10, c.hi * 4, 8), log(c.hi / 1e3), log(c.hi * 1e3)], [lin(.6, 6, 8), .1, 30]], phi: ([r, n]) => { const k = exp(r); return x => { const e = exp(-((x / k) ** n)); return [1 - e, e]; }; }, out: ([r, n], [A, B]) => [A, B, exp(r), n] },
  /* eggs and milk: running totals */
  { id: 'wo', group: 'made', par: ['a', 'b', 'c'], f: (x, [a, b, c], s = 0) => { const z = x - s; return z <= 0 ? 0 : a * z ** (b + 1) * exp(-c * z) * lower(b + 1, c * z); },
    vars: c => [[[.02, .1, .25, .6, 1.5], -.6, 12], rate(c, 10)], phi: ([b, r], c) => { const k = exp(r), T = c.hi - c.s; return x => { const z = x - c.s; return [z <= 0 ? 0 : (z / T) ** (b + 1) * exp(-k * z) * lower(b + 1, k * z)]; }; }, out: ([b, r], [A], c) => [A * (c.hi - c.s) ** -(b + 1), b, exp(r)] },
  { id: 'wi', group: 'made', par: ['a', 'b', 'c', 'k'], f: (x, [a, b, c, k], s = 0) => { const z = max(0, x - s); return a * z + b * gain(k, z) + c * z * z / 2; },
    vars: c => [[lg(3 / c.L, 60 / c.L, 14), log(1.5 / c.L), log(500 / c.L)]], phi: ([r], c) => { const k = exp(r); return x => { const z = max(0, x - c.s); return [z, gain(k, z), z * z / 2]; }; }, out: ([r], [a, b, q]) => [a, b, q, exp(r)] },
  { id: 'di', group: 'made', par: ['a', 'b', 'c', 'd'], f: (x, [a, b, c, d], s = 0) => { const z = x - s; return z <= 0 ? 0 : a * integral(t => exp(b * gain(c, t) - d * t), z); },
    vars: c => [[lg(1 / c.L, 60 / c.L, 4), log(.01 / c.L), log(500 / c.L)], [lg(2 / c.L, 60 / c.L, 4), log(.5 / c.L), log(500 / c.L)], [lg(.1 / c.L, 4 / c.L, 3), log(1e-3 / c.L), log(100 / c.L)]],
    phi: ([p, q, r], c) => { const b = exp(p), k = exp(q), d = exp(r); return x => { const z = x - c.s; return [z <= 0 ? 0 : integral(t => exp(b * gain(k, t) - d * t), z)]; }; }, out: ([p, q, r], [a]) => [a, exp(p), exp(q), exp(r)] },
  { id: 'mc', group: 'made', par: ['a', 'k', 'c'], f: (x, [a, k, c], s = 0) => { const z = max(0, x - s); return a * (gain(c, z) - gain(c + k, z)); },
    vars: c => [[lg(2 / c.L, 100 / c.L, 9), log(.5 / c.L), log(1e3 / c.L)], [lg(.02 / c.L, 4 / c.L, 7), log(1e-4 / c.L), log(50 / c.L)]], phi: ([p, q], c) => { const k = exp(p), g = exp(q); return x => { const z = max(0, x - c.s); return [gain(g, z) - gain(g + k, z)]; }; }, out: ([p, q], [a]) => [a, exp(p), exp(q)] },
  /* simple */
  { id: 'li', group: 'simple', par: ['a', 'b'], f: (x, [a, b]) => a + b * x, vars: () => [], phi: (t, c) => x => [1, x / c.hi], out: (t, [a, b], c) => [a, b / c.hi] },
  { id: 'qu', group: 'simple', par: ['a', 'b', 'c'], f: (x, [a, b, c]) => a + x * (b + x * c), vars: () => [], phi: (t, c) => x => { const z = x / c.hi; return [1, z, z * z]; }, out: (t, [a, b, q], c) => [a, b / c.hi, q / c.hi ** 2] },
  { id: 'cu', group: 'simple', par: ['a', 'b', 'c', 'd'], f: (x, [a, b, c, d]) => a + x * (b + x * (c + x * d)), vars: () => [], phi: (t, c) => x => { const z = x / c.hi; return [1, z, z * z, z ** 3]; }, out: (t, [a, b, q, d], c) => [a, b / c.hi, q / c.hi ** 2, d / c.hi ** 3] },
  { id: 'po', group: 'simple', par: ['a', 'b'], f: (x, [a, b]) => a * x ** b, vars: () => [[lin(.2, 5, 25), .02, 20]], phi: ([b], c) => x => [(x / c.hi) ** b], out: ([b], [a], c) => [a * c.hi ** -b, b] },
  { id: 'p3', group: 'simple', par: ['a', 'b', 'c'], f: (x, [a, b, c]) => a + b * x ** c, vars: () => [[lin(.2, 5, 25), .02, 20]], phi: ([b], c) => x => [1, (x / c.hi) ** b], out: ([b], [a, q], c) => [a, q * c.hi ** -b, b] },
  { id: 'ex', group: 'simple', par: ['a', 'b', 'k'], f: (x, [a, b, k]) => a + b * exp(k * x), vars: c => [rate(c, 20)], phi: ([r], c) => { const k = exp(r); return x => [1, exp(k * (x - c.hi))]; }, out: ([r], [a, b], c) => { const k = exp(r); return [a, b * exp(-k * c.hi), k]; } },
  { id: 'mo', group: 'simple', par: ['A', 'B', 'k'], f: (x, [A, B, k]) => A - B * exp(-k * x), vars: c => [rate(c, 20)], phi: ([r]) => { const k = exp(r); return x => [1, -exp(-k * x)]; }, out: ([r], [A, B]) => [A, B, exp(r)] },
];
export const BY_ID = Object.fromEntries(MODELS.map(m => [m.id, m]));
// The curves offered for a series; made: it is a running total of eggs or milk.
export const offered = made => MODELS.filter(m => made || m.group !== 'made');

const sum = (L, f) => L.reduce((a, v) => a + f(v), 0);
// Akaike's criterion corrected for small samples, np: parameters of the curve. Lower is better; none when there are too few points for the parameters.
export function aicc(pts, f, np) {
  const n = pts.length, q = np + 1, sse = sum(pts, p => (p[1] - f(p[0])) ** 2);
  return n > q + 1 ? n * log(max(sse, 1e-20 * sum(pts, p => p[1] ** 2), 1e-300) / n) + 2 * q + 2 * q * (q + 1) / (n - q - 1) : Infinity;
}
// One curve for one series, or null. points: [[age, value]...]
export function fitModel(id, points) {
  const m = BY_ID[id], pts = points.slice().sort((a, b) => a[0] - b[0]), np = m.par.length; if (new Set(pts.map(p => p[0])).size < np + 1) return null;
  const hi = pts.at(-1)[0], s = m.group === 'made' ? pts.findLast((p, i) => p[1] === 0 && pts.slice(0, i).every(q => q[1] === 0))?.[0] ?? 0 : 0, c = { hi, s, L: hi - max(s, pts[0][0]) }, Y = pts.map(p => p[1]); if (!(c.L > 0)) return null;
  const V = m.vars(c), step = V.map(([g]) => (g.at(-1) - g[0]) / (g.length - 1)), real = z => z.map((v, j) => v * step[j]); // each theta in units of its own grid
  const inside = t => t.every((v, j) => v >= V[j][1] && v <= V[j][2]), solve = t => { if (!inside(t)) return null; const phi = m.phi(t, c), A = pts.map(p => phi(p[0])); return A.every(r => r.every(Number.isFinite)) ? lsq(A, Y) : null; }, cost = z => solve(real(z))?.sse ?? 1e300;
  let best = [0, []];
  if (V.length) {
    let grid = [[]]; V.forEach(([g], j) => { grid = grid.flatMap(q => g.map(v => [...q, v / step[j]])); });
    const L = grid.map(z => [cost(z), z]).filter(q => q[0] < 1e300).sort((a, b) => a[0] - b[0]), from = []; for (const q of L) { if (from.length === 3) break; if (from.every(o => o[1].some((v, j) => abs(v - q[1][j]) > 1.5))) from.push(q); }
    best = from.map(q => nelderMead(cost, nelderMead(cost, q[1], .5, 300)[1], .03, 500)).sort((a, b) => a[0] - b[0])[0]; if (!best) return null;
  }
  const t = real(best[1]), fit = solve(t); if (!fit) return null;
  const p = m.out(t, fit.beta, c); return p.every(Number.isFinite) ? known(id, p, s, pts) : null;
}
// The curve with parameters already fitted to these points, in the order of the age.
export function known(id, p, s, pts) {
  const m = BY_ID[id], np = p.length, low = pts.some(q => q[1] < 0) ? -Infinity : 0, at = x => max(low, m.f(x, p, s)); // no negative weight, feed or mortality: a straight line that starts below zero would give feed back to the flock
  const q = { at, id, p, np, s }; return { ...q, r2: r2(q, pts), aicc: aicc(pts, at, np), dips: dips(q, pts) };
}
// The curves in the order of the AICc, those that dip between the points last.
export const order = L => L.filter(Boolean).sort((a, b) => a.dips - b.dips || a.aicc - b.aicc || b.r2 - a.r2);

// The page's rule for the curve: the best fit first, then the money. Curves within NEAR of the lowest AICc describe the data equally well (Burnham and
// Anderson, 2002); among them, the one with the highest profit. Without the first part, a curve that misses the data would win by inventing profit.
export const NEAR = 2;
export const near = L => { const ok = order(L).filter(q => !q.dips && Number.isFinite(q.aicc)); return ok.filter(q => q.aicc - ok[0].aicc <= NEAR); };
// sets { w, f, m }: the curves allowed for each series. All the combinations are tried, because the feed curve that pays more can change with the weight curve.
// run(curves) is the result of simulate. A best age outside the weights the buyer takes loses to one inside; in a tie, the lowest AICc stays.
export function richest(sets, run) {
  const table = q => { const kept = new Map(); return { q, at: x => { let v = kept.get(x); if (v === undefined) kept.set(x, v = value(q, x)); return v; } }; }, [W, F, M] = [sets.w, sets.f, sets.m].map(L => L.length > 1 ? L.map(table) : L.map(q => ({ q, at: x => value(q, x) })));
  if (W.length * F.length * M.length === 1) return { w: W[0].q, f: F[0].q, m: M[0].q };
  let top = null;
  for (const w of W) for (const f of F) for (const m of M) {
    const r = run({ w, f, m }), inside = !!r.best && !r.outside, profit = r.best?.profit ?? -Infinity;
    if (!top || (inside !== top.inside ? inside : profit > top.profit)) top = { w: w.q, f: f.q, m: m.q, inside, profit };
  }
  return { w: top.w, f: top.f, m: top.m };
}
