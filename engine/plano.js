// What to do with the result of a flock (engine/ppo.js): profit per year, one more day, other prices, and values read at an age or a weight.
const top = (L, f) => L.reduce((a, d) => a && f(a) >= f(d) ? a : d, null);

// Profit per year when one flock follows another. gap: empty days (or weeks) between them; year: 365 days or 365 / 7 weeks.
// The place is taken for age + gap, so the best age here is the one of highest profit per day of use, at or before that of highest profit per flock.
export function yearly(r, gap, year) {
  const at = d => ({ age: d.age, lots: year / (d.age + gap), lot: d.profit, profit: d.profit * year / (d.age + gap) }), days = r.days.map(at);
  return { days, best: top(r.fits ? days.filter((_, i) => r.fits(r.days[i])) : days, d => d.profit) ?? top(days, d => d.profit), flock: at(r.best) };
}
// What each day adds to the revenue, to the cost and to the profit.
export const margins = days => days.slice(1).map((d, i) => ({ age: d.age, revenue: d.revenue - days[i].revenue, cost: d.cost - days[i].cost, profit: d.profit - days[i].profit }));
// The profit when the sale comes before or after the best age. Ages outside the period are left out.
export const shifts = (r, steps) => steps.map(s => ({ s, d: r.days.find(d => d.age === r.best.age + s) })).filter(q => q.d).map(({ s, d }) => ({ shift: s, day: d, lost: r.best.profit - d.profit }));
// How far the selling price can fall and the feed price can rise, as a fraction, before the flock sold at this age makes no profit.
// feed: what the feed costs with the operating cost that is charged on it.
export const room = (d, op) => { const feed = d.feedMoney * (1 + op / 100); return { price: d.revenue > 0 ? d.cost / d.revenue - 1 : null, feed: feed > 0 ? d.profit / feed : null }; };
// First age at which the curve reaches v, to a hundredth of a day, or null. f(x), from, to: the period.
export function reach(f, v, from, to) {
  if (f(from) >= v) return from;
  const n = 40 * (to - from); for (let i = 1; i <= n; i++) { let a = from + (i - 1) / 40, b = from + i / 40; if (!(f(b) >= v)) continue; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (f(m) >= v) b = m; else a = m; } return b; }
  return null;
}
// What the flock adds in each period of `step` days (or weeks), at round ages, by the curve f: the gain, and its mean per day (or week).
export function periods(f, from, to, step) {
  const at = [from]; for (let a = (Math.floor(from / step + 1e-9) + 1) * step; a < to - 1e-9; a += step) at.push(a); if (to > from) at.push(to);
  return at.slice(1).map((b, i) => { const a = at[i], gain = f(b) - f(a); return { from: a, to: b, made: f(b), gain, mean: gain / (b - a) }; });
}
// The gain at x as a part of what there already is. Left out (null) below 2% of the highest value, where it grows without limit.
export function relative(f, from, to, n = 300) {
  const e = 1e-5 * (to - from), P = Array.from({ length: n + 1 }, (_, i) => { const x = from + (to - from) * i / n, a = Math.max(from, x - e), b = Math.min(to, x + e); return [x, f(x), (f(b) - f(a)) / (b - a)]; }), most = Math.max(...P.map(q => q[1]));
  return P.map(([x, y, v]) => [x, y > .02 * most ? v / y : null]);
}
