// The flexible curve: a penalised spline that is only allowed the shapes of nature, and the choice of a curve by money instead of AICc or BIC.
// Shape (SCAM, Pya and Wood, 2015): the daily rate is a quadratic spline r(x) = sum r_j M_j(x) with every r_j >= 0, so the curve, its integral, never falls.
//   The rate changes direction at most once: 'peak' (weight, eggs, milk, feed: it rises up to a peak and then falls, the sigmoid of the growth curves) or
//   'valley' (mortality: fast at the start, slow in the middle, faster at the end). Either may lack one of its sides. The page also tries every place of the turn.
// Flexibility: the penalty is lambda times the integral of f''², which pulls the curve towards a straight line. Lambda comes from the restricted maximum likelihood
//   (REML, Wood, 2011) of the same spline as a mixed model. With boxes or animals followed over time each one has a random slope, larger with age (a GAMM),
//   so a box that grows more does not count as many independent values. Or lambda is the one of lowest loss in money, with cv() below.
import { nelderMead, barren, r2, dips } from './fit.js';
const { abs, log, max, min, sqrt } = Math, MOST = 18, zero = (n, m) => Array.from({ length: n }, () => new Array(m).fill(0));

// The quadratic B-splines on the knots K (0 to 1): of each interval, the three that are not zero, as polynomials c0 + c1 u + c2 u² of u, 0 to 1 inside it.
function pieces(K) {
  const t = [0, 0, ...K, 1, 1], n = K.length - 1, out = [];
  for (let i = 0; i < n; i++) {
    const at = x => { let N = [1]; const s = i + 2; for (let d = 1; d <= 2; d++) { const M = new Array(d + 1).fill(0); for (let r = 0; r < d; r++) { const a = t[s + r + 1], b = t[s + r + 1 - d], q = N[r] / (a - b); M[r] += (a - x) * q; M[r + 1] += (x - b) * q; } N = M; } return N; };
    const A = at(K[i]), M = at((K[i] + K[i + 1]) / 2), B = at(K[i + 1]); out.push(A.map((a, r) => [a, -3 * a + 4 * M[r] - B[r], 2 * a - 4 * M[r] + 2 * B[r]]));
  }
  return out; // piece i holds the splines i, i + 1 and i + 2
}
function setup(pts, free) {
  const lo = free ? 0 : barren(pts), hi = max(...pts.map(p => p[0])), L = hi - lo, X = [...new Set(pts.map(p => (p[0] - lo) / L))].filter(x => x > 0 && x < 1).sort((a, b) => a - b);
  const m = min(X.length, MOST), K = [0, ...Array.from({ length: m }, (_, i) => X[Math.round((i + .5) * X.length / m - .5)]), 1], P = pieces(K), n = P.length, J = n + 2, off = free ? 1 : 0, p = J + off;
  const upTo = [new Array(J).fill(0)]; P.forEach((q, i) => { const h = K[i + 1] - K[i], s = upTo[i].slice(); q.forEach(([a, b, c], r) => { s[i + r] += h * (a + b / 2 + c / 3); }); upTo.push(s); });
  const S = zero(p, p); P.forEach((q, i) => { const h = K[i + 1] - K[i]; q.forEach((a, r) => q.forEach((b, s) => { S[i + r + off][i + s + off] += (a[1] * b[1] + a[1] * b[2] + a[2] * b[1] + 4 / 3 * a[2] * b[2]) / h; })); });
  const row = age => { const x = (age - lo) / L; if (x <= 0) return new Array(p).fill(0).map((_, j) => +(j < off)); let i = 0; while (i < n - 1 && x > K[i + 1]) i++; const h = K[i + 1] - K[i], u = (x - K[i]) / h, v = upTo[i].slice(); P[i].forEach(([a, b, c], r) => { v[i + r] += h * u * (a + u * (b / 2 + u * c / 3)); }); return free ? [1, ...v] : v; };
  return { lo, hi, L, K, P, S, p, off, row, upTo };
}
// Cholesky of A, or null; and the solution of A x = b with it.
function chol(A) { const n = A.length, R = zero(n, n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= R[i][k] * R[j][k]; if (i === j) { if (!(s > 1e-14 * A[i][i])) return null; R[i][i] = sqrt(s); } else R[i][j] = s / R[j][j]; } return R; }
function back(R, b) { const n = R.length, y = b.slice(); for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) y[i] -= R[i][k] * y[k]; y[i] /= R[i][i]; } for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) y[i] -= R[k][i] * y[k]; y[i] /= R[i][i]; } return y; }
// The least g'Ag - 2c'g with g >= 0 (Lawson and Hanson, 1974).
function nnls(A, c) {
  const n = c.length, g = new Array(n).fill(0), on = new Array(n).fill(false), tiny = 1e-10 * max(...c.map(abs), 1e-300); let P = [];
  const solve = () => { const R = chol(P.map(i => P.map(j => A[i][j]))); return R && back(R, P.map(i => c[i])); };
  for (let it = 0; it < 6 * n; it++) {
    let w = tiny, k = -1; for (let i = 0; i < n; i++) if (!on[i]) { let d = c[i]; for (const j of P) d -= A[i][j] * g[j]; if (d > w) { w = d; k = i; } }
    if (k < 0) break; on[k] = true; P.push(k); let z = solve(); if (!z || z.at(-1) <= 0) { P.pop(); on[k] = 'no'; continue; } // it cannot be told apart from the others
    while (z.some(v => v <= 0)) { let a = 1; z.forEach((v, i) => { if (v <= 0) a = min(a, g[P[i]] / (g[P[i]] - v)); }); P.forEach((j, i) => { g[j] += a * (z[i] - g[j]); }); P = P.filter(j => { if (g[j] > 1e-13) return true; g[j] = 0; on[j] = false; return false; }); z = solve(); if (!z) return { g, P }; }
    P.forEach((j, i) => { g[j] = z[i]; }); for (let i = 0; i < n; i++) if (on[i] === 'no') on[i] = false;
  }
  return { g, P };
}
// The rates that change direction once at j, as sums of columns with coefficients >= 0.
const TURNS = { peak: (J, j) => Array.from({ length: J }, (_, k) => Array.from({ length: J }, (_, i) => +(k <= j ? i >= k && i <= j : i > j && i <= k))),
  valley: (J, j) => Array.from({ length: J }, (_, k) => Array.from({ length: J }, (_, i) => +(k === j || (k < j ? i <= k : i >= k)))) };

// boxes: the points of each box or animal followed over time, when there is more than one; every point of pts must then be in one of them.
function problem(pts, { free, boxes }) {
  const B = setup(pts, free), top = max(...pts.map(p => abs(p[1]))) || 1, groups = boxes?.length > 1 ? boxes : [pts], n = pts.length, { p } = B, G = zero(p, p), c = new Array(p).fill(0); let yy = 0;
  const Z = groups.map(L => { const xz = new Array(p).fill(0); let zz = 0, zy = 0; for (const [x, y] of L) { const r = B.row(x), v = y / top, z = max(0, x - B.lo) / B.L; yy += v * v; zz += z * z; zy += z * v; for (let i = 0; i < p; i++) if (r[i]) { c[i] += r[i] * v; xz[i] += r[i] * z; for (let j = 0; j < p; j++) G[i][j] += r[i] * r[j]; } } return { xz, zz, zy }; });
  // kappa: the variance of the error over that of the slopes of the boxes. The slopes are taken out of the equations.
  const under = kappa => { if (kappa === undefined) return { G, c, yy, det: 0 }; const H = G.map(r => r.slice()), d = c.slice(); let y = yy, det = 0; for (const { xz, zz, zy } of Z) { const q = zz + kappa; det += log(q / kappa); y -= zy * zy / q; for (let i = 0; i < p; i++) { d[i] -= xz[i] * zy / q; for (let j = 0; j < p; j++) H[i][j] -= xz[i] * xz[j] / q; } } return { G: H, c: d, yy: y, det }; };
  return { B, top, n, under, many: groups.length > 1 };
}
const plus = (G, S, l) => G.map((r, i) => r.map((v, j) => v + l * S[i][j] + (i === j ? 1e-11 : 0)));
// Minus twice the restricted log-likelihood, up to a constant. Two directions of the curve are not penalised (its start and its slope), or one when it starts at zero.
function reml(q, l, kappa) {
  const { G, c, yy, det } = q.under(kappa), { S, p, off } = q.B, R = chol(plus(G, S, l)); if (!R) return 1e300;
  const b = back(R, c), rss = max(yy - b.reduce((a, v, i) => a + v * c[i], 0), 1e-13 * yy, 1e-300), loose = 1 + off; return (q.n - loose) * log(rss) + 2 * R.reduce((a, r, i) => a + log(r[i]), 0) - (p - loose) * log(l) + det;
}
// The most smoothing allowed still leaves the curve about four degrees of freedom. Without this limit, REML turns eight points of mortality into a straight line and the phases
// disappear; data that are really a straight line still give one.
const LOW = -8, HIGH = -3, inside = (v, a, b) => v >= a && v <= b;
function smoothness(q) {
  const at = z => inside(z[0], LOW, HIGH) && (!q.many || inside(z[1], -6, 6)) ? reml(q, 10 ** z[0], q.many ? 10 ** z[1] : undefined) : 1e300; let best = [Infinity];
  for (let a = LOW; a <= HIGH; a += q.many ? 1 : .5) for (const b of q.many ? [-4, -2, 0, 2, 4] : [0]) { const z = q.many ? [a, b] : [a], v = at(z); if (v < best[0]) best = [v, z]; }
  const z = nelderMead(at, best[1], .3, 60)[1]; return { lambda: 10 ** z[0], ...(q.many ? { kappa: 10 ** z[1] } : {}) };
}
function shaped(q, lambda, kappa, shape) {
  const { G, c } = q.under(kappa), { S, p, off } = q.B, J = p - off, A = plus(G, S, lambda); let best = null;
  for (let j = 0; j < J; j++) {
    const V = TURNS[shape](J, j).map(v => off ? [0, ...v] : v); if (off) V.unshift([1, ...new Array(J).fill(0)]); // the columns, each a list of the rates it adds to
    const AV = V.map(v => A.map(r => { let s = 0; for (let i = 0; i < p; i++) if (v[i]) s += r[i]; return s; })), H = V.map(v => AV.map(a => { let s = 0; for (let i = 0; i < p; i++) if (v[i]) s += a[i]; return s; })), d = V.map(v => { let s = 0; for (let i = 0; i < p; i++) if (v[i]) s += c[i]; return s; });
    const { g, P } = nnls(H, d), cost = -g.reduce((a, v, i) => a + v * d[i], 0); if (!best || cost < best.cost - 1e-12 * abs(best.cost)) best = { cost, V, g, P, H };
  }
  const b = new Array(p).fill(0); best.V.forEach((v, k) => { if (best.g[k]) for (let i = 0; i < p; i++) b[i] += v[i] * best.g[k]; });
  // effective degrees of freedom: the parameters the curve really uses, from one (all of it held by the shape or by the penalty) up
  const { P, H, V } = best, R = P.length ? chol(P.map(i => P.map(j => H[i][j]))) : null; let edf = 0; if (R) P.forEach((k, i) => { const gv = P.map(m => { let s = 0; for (let a = 0; a < p; a++) if (V[m][a]) for (let e = 0; e < p; e++) if (V[k][e]) s += G[a][e]; return s; }); edf += back(R, gv)[i]; });
  return { b, edf };
}
function curve(q, { b, edf }, lambda, kappa, pts, top) {
  const { K, P, lo, L, off, upTo } = q.B, r = b.slice(off), f0 = off ? b[0] : 0, C = P.map((s, i) => { const h = K[i + 1] - K[i], g = [0, 1, 2].map(d => s.reduce((a, w, k) => a + w[d] * r[i + k], 0)); return [f0 + upTo[i].reduce((a, v, k) => a + v * r[k], 0), h * g[0], h * g[1] / 2, h * g[2] / 3]; });
  const find = x => { let a = 0, z = C.length - 1; while (a < z) { const m = (a + z + 1) >> 1; if (x >= K[m]) a = m; else z = m - 1; } return a; };
  const at = age => { const x = (age - lo) / L; if (x <= 0) return f0 * q.top; const i = find(min(x, 1)), u = (min(x, 1) - K[i]) / (K[i + 1] - K[i]), [a, d, e, f] = C[i], y = a + u * (d + u * (e + u * f)), end = x > 1 ? (x - 1) * r.at(-1) : 0; return min(top, (y + end) * q.top); }; // beyond the data, the last rate
  let peak = 0, most = -1; for (let i = 0; i <= 400; i++) { const x = i / 400, j = find(x), u = (x - K[j]) / (K[j + 1] - K[j]), v = (C[j][1] + u * (2 * C[j][2] + 3 * u * C[j][3])) / (K[j + 1] - K[j]); if (v > most * (1 + 1e-9)) { most = v; peak = lo + x * L; } }
  const c = { at, edf, lambda, kappa, p: [lambda, edf], s: off ? 0 : lo, turn: peak }; return { ...c, r2: r2(c, pts), dips: dips(c, pts) };
}
// One flexible curve, or null with fewer than 5 ages. o: { free: it may start above zero (weight, feed, mortality; not the running totals of eggs and milk),
// shape, top: the most it can reach, boxes, lambda and kappa: when they are already known }
export function fitFlexible(points, o = {}) {
  const pts = points.slice().sort((a, b) => a[0] - b[0]); if (new Set(pts.map(p => p[0])).size < 5 || !(pts.at(-1)[0] > (o.free ? 0 : barren(pts)))) return null;
  const q = problem(pts, o), { lambda, kappa } = o.lambda ? o : smoothness(q); return curve(q, shaped(q, lambda, q.many ? kappa : undefined, o.shape ?? 'peak'), lambda, kappa, pts, o.top ?? Infinity);
}

// Cross-validation in money: the curve is fitted without some of the ages, and what it says there is compared with what was measured. The first and the last ages
// always stay, because the profit is never read outside the data. With boxes followed over time whole boxes are left out: the values of a box are not independent.
export function folds(pts, boxes) {
  const A = [...new Set(pts.map(p => p[0]))].sort((a, b) => a - b).slice(1, -1), most = pts.length > 2000 ? 3 : A.length > 30 ? 5 : 10, parts = (L, n = min(most, L.length)) => Array.from({ length: n }, (_, i) => new Set(L.filter((_, k) => k % n === i)));
  if (boxes?.length > 1) return parts(boxes).map(gone => { const stay = boxes.filter(b => !gone.has(b)); return { out: [...gone].flat(), boxes: stay, used: stay.flat().sort((a, b) => a[0] - b[0]) }; });
  return parts(A).map(gone => ({ out: pts.filter(p => gone.has(p[0])), used: pts.filter(p => !gone.has(p[0])) }));
}
// The errors of a way of fitting at the points left out, [[age, error]...], or null when the data left do not allow it. fit(points, boxes) -> a function of the age.
// They do not depend on the prices, so another price does not fit anything again.
export function misses(F, fit) { const M = []; for (const f of F) { const at = fit(f.used, f.boxes); if (!at) return null; for (const [x, y] of f.out) { const e = abs(at(x) - y); if (!Number.isFinite(e)) return null; M.push([x, e]); } } return M.length ? M : null; }
// The mean loss. worth(age): the money of one unit (kg, egg, 1% of mortality) of error at that age.
export const loss = (M, worth) => M && M.reduce((a, [x, e]) => a + e * worth(x), 0) / M.length;
// The errors of the flexible curve with each flexibility, and the flexibility of lowest loss; between equals, the smoother one.
export function trials(points, o) {
  const pts = points.slice().sort((a, b) => a[0] - b[0]), kappa = fitFlexible(pts, o)?.kappa, F = folds(pts, o.boxes);
  return Array.from({ length: HIGH - LOW }, (_, i) => 10 ** (HIGH - i)).map(lambda => ({ lambda, kappa, M: misses(F, (p, boxes) => fitFlexible(p, { ...o, boxes, lambda, kappa: kappa ?? 1 })?.at) }));
}
export function cheapest(T, worth) { let best = null; for (const q of T) { const v = loss(q.M, worth); if (v !== null && (!best || v < best.loss * (1 - 1e-6))) best = { ...q, loss: v }; } return best; }
