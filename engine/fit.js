// Narushin-Takma curves: a cubic over a polynomial of degree 1 (NT1), 2 (NT2) or 3 (NT3).
// A curve is { num, den }, coefficients from the highest power down, in x.
export const horner = (c, x) => { let v = 0; for (const k of c) v = v * x + k; return v; };
export const value = (c, x) => c.at ? c.at(x) : horner(c.num, x) / horner(c.den, x); // the other curves (engine/curvas.js) come as a function
// The curve as the page shows it. Hens: none laid up to c.from, the last age without eggs. The NT curves swing around zero there (3 dozen in week 4), and
// value(), without this, is what the fits and the tests use.
export const shown = (c, x) => c.from === undefined ? value(c, x) : x <= c.from ? 0 : Math.max(0, value(c, x));
// The last age without production, 0 when there is none. pts: [[age, value]...], in order; an age with several values counts as laid with any above zero.
export function barren(pts) { const laid = new Set(pts.filter(q => q[1] > 0).map(q => q[0])); return pts.findLast(q => !laid.has(q[0]))?.[0] ?? 0; }
// The workbook writes the denominator with a leading 1: (a x³ + b x² + c x + d) / (x^k + f x^(k-1) + ...).
export const fromSheet = p => ({ num: p.slice(0, 4), den: [1, ...p.slice(4)] });
export const toSheet = c => [...c.num, ...c.den.slice(1)].map(v => v / c.den[0]);

export function r2(c, pts) {
  const mean = pts.reduce((a, p) => a + p[1], 0) / pts.length; let sse = 0, sst = 0;
  for (const [x, y] of pts) { sse += (y - value(c, x)) ** 2; sst += (y - mean) ** 2; }
  return sst ? 1 - sse / sst : (sse < 1e-18 ? 1 : 0);
}

// Linear least squares by Gram-Schmidt, applied twice. Null when the columns cannot be told apart.
export function lsq(A, y) {
  const n = y.length, m = A[0].length, Q = [], R = [], s = [], b = [], r = y.slice();
  for (let j = 0; j < m; j++) {
    const v = A.map(a => a[j]); s[j] = Math.hypot(...v); if (!(s[j] > 1e-150) || !Number.isFinite(s[j])) return null;
    for (let i = 0; i < n; i++) v[i] /= s[j]; R[j] = new Array(m).fill(0);
    for (let k2 = 0; k2 < 2; k2++) for (let k = 0; k < j; k++) { let d = 0; for (let i = 0; i < n; i++) d += Q[k][i] * v[i]; R[k][j] += d; for (let i = 0; i < n; i++) v[i] -= d * Q[k][i]; }
    const q = Math.hypot(...v); if (!(q > 1e-10)) return null; R[j][j] = q; for (let i = 0; i < n; i++) v[i] /= q; Q[j] = v;
    let d = 0; for (let i = 0; i < n; i++) d += v[i] * r[i]; b[j] = d; for (let i = 0; i < n; i++) r[i] -= d * v[i];
  }
  const x = new Array(m); for (let j = m - 1; j >= 0; j--) { let t = b[j]; for (let k = j + 1; k < m; k++) t -= R[j][k] * x[k]; x[j] = t / R[j][j]; }
  return { sse: r.reduce((a, v) => a + v * v, 0), beta: x.map((v, j) => v / s[j]) };
}
// The sum of squares of lsq(A, y) alone, for the search, for the columns v³/q, v²/q, v/q and 1/q: the same operations in the
// same order, so the same number to the last bit, on columns that are reused from one trial to the next.
let cols = [], res = [];
function trial(V, den, y) {
  const n = V.length; if (res.length !== n) { cols = [0, 1, 2, 3].map(() => new Array(n).fill(0)); res = new Array(n).fill(0); }
  const [a, b, c, e] = cols, r = res; let sse = 0;
  for (let i = 0; i < n; i++) { const v = V[i], q = den(v); a[i] = v * v * v / q; b[i] = v * v / q; c[i] = v / q; e[i] = 1 / q; r[i] = y[i]; }
  for (let j = 0; j < 4; j++) {
    const v = cols[j], s = Math.hypot(...v); if (!(s > 1e-150) || !Number.isFinite(s)) return null;
    for (let i = 0; i < n; i++) v[i] /= s;
    if (j) { // each pass takes one column out of v and measures v against the next one
      let u = a, d = 0; for (let i = 0; i < n; i++) d += u[i] * v[i];
      for (let k = 1; k < 2 * j; k++) { const w = cols[k % j]; let t = 0; for (let i = 0; i < n; i++) { const z = v[i] - d * u[i]; v[i] = z; t += w[i] * z; } u = w; d = t; }
      for (let i = 0; i < n; i++) v[i] -= d * u[i];
    }
    const q = Math.hypot(...v); if (!(q > 1e-10)) return null;
    let d = 0; for (let i = 0; i < n; i++) { const z = v[i] / q; v[i] = z; d += z * r[i]; }
    sse = 0; for (let i = 0; i < n; i++) { const z = r[i] - d * v[i]; r[i] = z; sse += z * z; }
  }
  return sse;
}
export function nelderMead(f, x0, step, iters) {
  const n = x0.length, S = [x0, ...x0.map((_, i) => x0.map((v, j) => i === j ? v + step : v))].map(x => [f(x), x]); let mark = null, since = 0, span = 1;
  for (let it = 0; it < iters; it++) {
    S.sort((a, b) => a[0] - b[0]); if (S[n][0] - S[0][0] <= 1e-12 * S[0][0]) break;
    // At the limit of the arithmetic the simplex goes round the same positions for ever. Each step depends only on the one before,
    // so once a position comes back, the whole turns left to do are skipped: the answer is the one the last step would give.
    since++; if (mark && S.every((v, i) => v === mark[i] || (v[0] === mark[i][0] && v[1].every((u, j) => Object.is(u, mark[i][1][j]))))) { iters = it + (iters - it) % since; mark = null; span = Infinity; if (it === iters) break; } else if (since >= span) { mark = S.slice(); since = 0; span *= 2; }
    const c = x0.map((_, j) => { let t = 0; for (let i = 0; i < n; i++) t += S[i][1][j]; return t / n; }), w = S[n][1];
    const at = k => { const x = c.map((v, j) => v + k * (w[j] - v)); return [f(x), x]; }, r = at(-1);
    if (r[0] < S[0][0]) { const e = at(-2); S[n] = e[0] < r[0] ? e : r; } else if (r[0] < S[n - 1][0]) S[n] = r;
    else { const k = at(r[0] < S[n][0] ? -.5 : .5); if (k[0] < Math.min(r[0], S[n][0])) S[n] = k; else for (let i = 1; i <= n; i++) { const x = S[i][1].map((u, j) => (u + S[0][1][j]) / 2); S[i] = [f(x), x]; } }
  }
  return S.sort((a, b) => a[0] - b[0])[0];
}
const mul = (a, b) => { const o = new Array(a.length + b.length - 1).fill(0); a.forEach((p, i) => b.forEach((q, j) => { o[i + j] += p * q; })); return o; };
const add = (a, b) => { const n = Math.max(a.length, b.length), g = (c, i) => c[i - (n - c.length)] ?? 0; return Array.from({ length: n }, (_, i) => g(a, i) + g(b, i)); };

const GRID = Array.from({ length: 81 }, (_, i) => -1 + i / 40);
// Fit one degree. Ages are mapped to v in [-1, 1] and the denominator is 1 + b1 v + b2 v² + b3 v³, kept positive over
// the whole period, so the curve can never shoot to infinity between two points. The numerator is solved exactly for each b.
// h: the standard deviation expected at each age, up to a constant, for a weighted fit (engine/comparar.js); each point counts as 1 / h².
export function fitDegree(pts, k, hi, h) {
  if (new Set(pts.map(p => p[0])).size < 5 + k) return null; // repeated ages do not count: with few ages the curve would be loose between them
  const lo = Math.min(...pts.map(p => p[0])), top = Math.max(hi, ...pts.map(p => p[0])), mid = (lo + top) / 2, half = (top - lo) / 2, V = pts.map(p => (p[0] - mid) / half), H = h && pts.map(p => h(p[0])), Y = pts.map((p, i) => h ? p[1] / H[i] : p[1]), at = h && new Map(V.map((v, i) => [v, H[i]]));
  const den = (b, v) => { let q = 0; for (let i = k - 1; i >= 0; i--) q = (q + b[i]) * v; return 1 + q; }, scaled = h ? (b, v) => den(b, v) * at.get(v) : den; // dividing a point by h is the same as multiplying its denominator
  const ok = b => { for (let i = 0; i <= 80; i++) if (!(den(b, GRID[i]) > .03)) return false; return true; }; // near zero the curve would jump at the first or last age
  const solve = b => ok(b) ? lsq(V.map(v => { const q = scaled(b, v); return [v * v * v / q, v * v / q, v / q, 1 / q]; }), Y) : null, cost = b => (ok(b) ? trial(V, v => scaled(b, v), Y) : null) ?? 1e300;
  const starts = [new Array(k).fill(0)];
  let q = V.map((_, i) => h ? H[i] : 1); // linearised fit, repeated with the previous denominator as weight
  for (let it = 0; it < 12; it++) {
    const s = lsq(V.map((v, i) => [v ** 3, v * v, v, 1, ...Array.from({ length: k }, (_, j) => -pts[i][1] * v ** (j + 1))].map(z => z / q[i])), pts.map((p, i) => p[1] / q[i])); if (!s) break;
    const b = s.beta.slice(4); starts.push(b); q = V.map(v => { const d = den(b, v); return (Math.abs(d) < .05 ? .05 : d) * (h ? at.get(v) : 1); });
  }
  let grid = [[]]; for (let j = 0; j < k; j++) grid = grid.flatMap(g => [-.8, -.3, .3, .8].map(z => [...g, z]));
  const best = [...starts, ...grid].map(b => [cost(b), b]).filter(z => z[0] < 1e300).sort((a, b) => a[0] - b[0]).slice(0, 4).map(([, b]) => nelderMead(cost, nelderMead(cost, b, .15, 400)[1], .02, 600)).sort((a, b) => a[0] - b[0])[0];
  const s = best && solve(best[1]); if (!s) return null;
  const line = [1 / half, -mid / half], pow = [[1], line, mul(line, line), mul(mul(line, line), line)], sum = c => c.reduce((a, z, i) => add(a, pow[i].map(p => p * z)), [0]);
  return { num: sum([s.beta[3], s.beta[2], s.beta[1], s.beta[0]]), den: sum([1, ...best[1]]).slice(-(k + 1)) };
}
// These are running totals or a growing weight: a curve that falls clearly between two points is following noise.
export function dips(c, pts) {
  const lo = pts[0][0], hi = pts.at(-1)[0], ys = pts.map(p => p[1]), room = .03 * (Math.max(...ys) - Math.min(...ys)); let peak = -Infinity;
  for (let i = 0; i <= 300; i++) { const v = value(c, lo + (hi - lo) * i / 300); if (!Number.isFinite(v) || v < peak - room) return true; peak = Math.max(peak, v); }
  return false;
}
// All three curves for one series; the best is the highest R², the workbook's rule, among those that do not dip.
export function fitSeries(points, horizon) {
  const pts = points.slice().sort((a, b) => a[0] - b[0]);
  return choose([1, 2, 3].map(k => fitDegree(pts, k, horizon)), pts);
}
export function choose(curves, points) {
  const all = curves.map(c => c && { ...c, r2: r2(c, points), dips: dips(c, points) }), good = all.filter(c => c && !c.dips), from = good.length ? good : all.filter(Boolean);
  const best = from.reduce((a, c) => !a || c.r2 > a.r2 ? c : a, null);
  return { all, best, model: best ? all.indexOf(best) + 1 : 0 };
}
