// The same functions as in PPFM (engine/stats.js).
// Student's t, through the regularised incomplete beta function (continued fraction, Lentz).
function lgamma(z) {
  const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < .5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
  z -= 1; let a = .99999999999980993; g.forEach((v, i) => { a += v / (z + i + 1); });
  const t = z + 7.5; return .5 * Math.log(2 * Math.PI) + (z + .5) * Math.log(t) - t + Math.log(a);
}
function betainc(x, a, b) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - betainc(1 - x, b, a);
  const T = 1e-300, fix = v => Math.abs(v) < T ? T : v;
  let c = 1, d = 1 / fix(1 - (a + b) * x / (a + 1)), h = d;
  for (let m = 1; m < 500; m++) {
    const m2 = 2 * m;
    for (const n of [m * (b - m) * x / ((a + m2 - 1) * (a + m2)), -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1))]) {
      d = 1 / fix(1 + n * d); c = fix(1 + n / c); h *= d * c;
      if (n < 0 && Math.abs(d * c - 1) < 1e-15) m = 500;
    }
  }
  return h * Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)) / a;
}
export const tTwoTail = (t, df) => betainc(df / (df + t * t), df / 2, .5);
// Upper tail of the F distribution.
export const fTail = (F, a, b) => betainc(b / (b + a * F), b / 2, a / 2);
export function tCrit(df, p = .05) {
  let a = 0, b = 1; while (tTwoTail(b, df) > p) b *= 2;
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (tTwoTail(m, df) > p) a = m; else b = m; }
  return (a + b) / 2;
}
