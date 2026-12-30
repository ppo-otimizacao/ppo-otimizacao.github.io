export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const r1 = v => Math.round(v * 10) / 10;
export function ticks(a, b, n) {
  const raw = (b - a) / n || 1, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].find(m => m * p >= raw * .999) * p, out = [];
  for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-9; v += s) out.push(+v.toPrecision(12));
  return out;
}
const frame = (W, H, m, x0, x1, y0, y1) => ({ W, H, m, x0, x1, sx: v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r), sy: v => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b), y0, y1 });
const axes = (s, o) => {
  const { W, H, m } = s, tx = ticks(s.x0, s.x1, Math.max(3, Math.round((W - m.l - m.r) / (o.dx || 90)))).filter(v => Number.isInteger(v)), ty = ticks(s.y0, s.y1, o.ny || 5);
  return ty.map(v => `<line class="${v === 0 ? 'c-axis' : 'c-grid'}" x1="${m.l}" x2="${W - m.r}" y1="${r1(s.sy(v))}" y2="${r1(s.sy(v))}"/><text class="c-text" text-anchor="end" x="${m.l - 8}" y="${r1(s.sy(v)) + 4}">${esc(o.num(v))}</text>`).join('')
    + tx.map(v => `<text class="c-text" text-anchor="middle" x="${r1(s.sx(v))}" y="${H - m.b + 20}">${v}</text>`).join('') + `<text class="c-name" text-anchor="end" x="${W - m.r}" y="${H - 4}">${esc(o.xName)}</text>`;
};
const gutter = (ys, num) => Math.max(46, ...ticks(Math.min(0, ...ys), Math.max(...ys) * 1.05 || 1, 4).map(v => Math.round(12 + 7.3 * num(v).length))); // room for the longest number of the axis
const line = (P, s) => 'M' + P.map(([x, y]) => r1(s.sx(x)) + ' ' + r1(s.sy(y))).join('L');
const open = (W, H, label) => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">`;
const layer = s => `<g class="cross"></g><rect class="c-hit" x="${s.m.l}" y="${s.m.t}" width="${s.W - s.m.l - s.m.r}" height="${s.H - s.m.t - s.m.b}"/>`;
// Labels at the ends of lines, pushed apart when they would touch.
function spread(L, gap, lo, hi) { L.sort((a, b) => a.y - b.y); for (let i = 1; i < L.length; i++) L[i].y = Math.max(L[i].y, L[i - 1].y + gap); const over = L.at(-1).y - hi; if (over > 0) for (let i = L.length - 1; i >= 0; i--) L[i].y = Math.min(L[i].y - (i === L.length - 1 ? over : 0), i < L.length - 1 ? L[i + 1].y - gap : hi); return L; }

// Revenue and cost; the distance between the two lines is the profit, measured at the best age.
export function moneyChart(o) { // days, best, W, H, num, xName, t { revenue, cost }, mark [line1, line2], label
  const D = o.days, { W, H } = o, top = Math.max(...D.flatMap(d => [d.revenue, d.cost])), high = o.best.revenue / (top * 1.06 || 1), m = { l: o.left, r: W < 560 ? 12 : 76, t: Math.max(14, Math.round((46 - (1 - high) * (H - 44)) / (high || 1))), b: 44 }, s = frame(W, H, m, D[0].age - 1, D.at(-1).age, Math.min(0, ...D.map(d => d.revenue)), top * 1.06 || 1);
  let area = '', run = [], sign = null; // one patch per stretch of profit or loss, meeting where the lines cross
  const close = () => { if (run.length > 1) area += `<path class="${sign ? 'a-gain' : 'a-loss'}" d="${line([...run.map(q => [q[0], q[1]]), ...run.slice().reverse().map(q => [q[0], q[2]])], s)}Z"/>`; };
  D.forEach((d, i) => {
    const g = d.revenue >= d.cost; if (sign !== null && g !== sign) { const p = D[i - 1], a = p.revenue - p.cost, b = d.revenue - d.cost, k = a / (a - b), x = p.age + k, y = p.revenue + k * (d.revenue - p.revenue); run.push([x, y, y]); close(); run = [[x, y, y]]; }
    sign = g; run.push([d.age, d.revenue, d.cost]);
  }); close();
  const b = o.best, x = r1(s.sx(b.age)), ya = r1(s.sy(b.revenue)), yb = r1(s.sy(b.cost)), last = D.at(-1);
  const ends = spread([{ y: s.sy(last.revenue), n: o.t.revenue }, { y: s.sy(last.cost), n: o.t.cost }], 17, m.t + 6, H - m.b), left = x > m.l + 190 || x + 180 > W;
  const names = W < 560 ? '' : ends.map(e => `<text class="c-end" x="${W - m.r + 8}" y="${r1(e.y) + 4}">${esc(e.n)}</text>`).join('');
  const near = D.filter(d => { const q = s.sx(d.age) - x; return left ? q <= 0 && q > -180 : q >= 0 && q < 180; }); // the label sits above both lines along its whole width
  const ly = Math.max(16, r1(s.sy(Math.max(...near.map(d => Math.max(d.revenue, d.cost))))) - 30), lx = left ? x - 12 : x + 12, anchor = left ? 'end' : 'start';
  return { s, svg: `${open(W, H, o.label)}${axes(s, o)}${area}<path class="l-rev" d="${line(D.map(d => [d.age, d.revenue]), s)}"/><path class="l-cost" d="${line(D.map(d => [d.age, d.cost]), s)}"/>${names}
    <g class="mark"><path d="M${x} ${ya}V${yb}M${x - 7} ${ya}h14M${x - 7} ${yb}h14"/><line class="c-drop" x1="${x}" x2="${x}" y1="${Math.max(ya, yb)}" y2="${H - m.b}"/><text class="m1" text-anchor="${anchor}" x="${lx}" y="${r1(ly)}">${esc(o.mark[0])}</text><text class="m2" text-anchor="${anchor}" x="${lx}" y="${r1(ly) + 17}">${esc(o.mark[1])}</text></g>${layer(s)}</svg>` };
}
// What each further day adds to the revenue and to the cost. The lines cross at the best age.
export function marginChart(o) { // days [{ age, revenue, cost }], best, W, H, left, num, xName, t { revenue, cost }, label
  const D = o.days, { W, H } = o, all = D.flatMap(d => [d.revenue, d.cost]), lo = Math.min(0, ...all), hi = Math.max(...all), m = { l: o.left, r: W < 560 ? 12 : 76, t: 14, b: 44 }, s = frame(W, H, m, D[0].age - 1, D.at(-1).age, lo, hi + (hi - lo) * .05 || 1), last = D.at(-1), x = r1(s.sx(o.best));
  const names = W < 560 ? '' : spread([{ y: s.sy(last.revenue), n: o.t.revenue }, { y: s.sy(last.cost), n: o.t.cost }], 17, m.t + 6, H - m.b).map(e => `<text class="c-end" x="${W - m.r + 8}" y="${r1(e.y) + 4}">${esc(e.n)}</text>`).join('');
  return { s, svg: `${open(W, H, o.label)}${axes(s, { ...o, ny: 4 })}<line class="c-drop" x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b}"/><path class="l-rev" d="${line(D.map(d => [d.age, d.revenue]), s)}"/><path class="l-cost" d="${line(D.map(d => [d.age, d.cost]), s)}"/>${names}${layer(s)}</svg>` };
}
// Profit of the three scenarios.
export function profitChart(o) { // series [{ name, days, best, on, dash }], W, H, num, xName, label
  const { W, H } = o, all = o.series.flatMap(q => q.days), lo = Math.min(0, ...all.map(d => d.profit)), hi = Math.max(0, ...all.map(d => d.profit)), m = { l: o.left, r: 26, t: 14, b: 44 }, end = Math.max(...all.map(d => d.age));
  const s = frame(W, H, m, 0, end, lo - (hi - lo) * .03, hi + (hi - lo) * .06 || 1), order = o.series.slice().sort((a, b) => a.on - b.on);
  const ends = spread(o.series.map(q => ({ y: s.sy(q.days.at(-1).profit), x: s.sx(q.days.at(-1).age) + 9, n: q.n })), 16, m.t + 4, H - m.b - 2);
  return { s, svg: `${open(W, H, o.label)}${axes(s, o)}${order.map(q => `<path class="l-sc${q.on ? ' on' : ''}" stroke-dasharray="${q.dash}" d="${line(q.days.map(d => [d.age, d.profit]), s)}"/>`).join('')}${order.map(q => `<circle class="dot${q.on ? ' on' : ''}" cx="${r1(s.sx(q.best.age))}" cy="${r1(s.sy(q.best.profit))}" r="5"/>`).join('')}${ends.map(e => `<text class="c-end" x="${r1(e.x)}" y="${r1(e.y) + 4}">${e.n}</text>`).join('')}${layer(s)}</svg>` };
}
// Measured points and the fitted curve. A point is a button that leaves it out of the curve or brings it back.
export function fitChart(o) { // points, gone (those left out), lines (the points of each repetition), f, W, H, num, xName, label, end, say(point, out): its name
  const all = [...o.points, ...o.gone].length, r = all > 30 ? 2.5 : 4, big = all > 30 ? 7 : 12, dot = (p, out) => `<g class="pt-b" role="button" ${all > 60 ? '' : 'tabindex="0" '}data-pt="${esc(JSON.stringify(p[2]))}" aria-pressed="${out}" aria-label="${esc(o.say(p, out))}"><title>${esc(o.say(p, out))}</title><circle class="pt-h" cx="${r1(s.sx(p[0]))}" cy="${r1(s.sy(p[1]))}" r="${big}"/><circle class="${out ? 'pt out' : 'pt'}" cx="${r1(s.sx(p[0]))}" cy="${r1(s.sy(p[1]))}" r="${r}"/></g>`;
  const { W, H } = o, C = Array.from({ length: 121 }, (_, i) => { const x = o.points[0][0] + (o.end - o.points[0][0]) * i / 120; return [x, o.f(x)]; }), ys = [...o.points, ...o.gone, ...C].map(p => p[1]), s = frame(W, H, { l: gutter(ys, o.num), r: 10, t: 10, b: 40 }, 0, Math.max(o.end, ...o.gone.map(p => p[0])), Math.min(0, ...ys), Math.max(...ys) * 1.05 || 1);
  return `${open(W, H, o.label).replace('role="img"', 'role="group"')}${axes(s, { ...o, ny: 4, dx: 70 })}${o.lines.map(P => `<path class="l-rep" d="${line(P, s)}"/>`).join('')}<path class="l-fit" d="${line(C, s)}"/>${o.points.map(p => dot(p, false)).join('')}${o.gone.map(p => dot(p, true)).join('')}</svg>`;
}
// One series in all the scenarios: the fitted curves, with the number of each one at its end. Curves that end together share a label: "1–3, 8".
const runs = L => L.sort((a, b) => a - b).reduce((R, n) => { const r = R.at(-1); if (r && n === r[1] + 1) r[1] = n; else R.push([n, n]); return R; }, []).map(([a, b]) => a === b ? a : b === a + 1 ? `${a}, ${b}` : `${a}–${b}`).join(', ');
export function curvesChart(o) { // series [{ n, f, from, to, on, dash }], W, H, num, xName, label, fill: the area under the open one
  const { W, H } = o, L = o.series.map(q => ({ ...q, P: Array.from({ length: 121 }, (_, i) => { const x = q.from + (q.to - q.from) * i / 120; return [x, q.f(x)]; }) })), ys = L.flatMap(q => q.P.map(p => p[1])), end = Math.max(...L.map(q => q.to)), ends = [];
  const at = r => frame(W, H, { l: gutter(ys, o.num), r, t: 10, b: 40 }, 0, end, Math.min(0, ...ys), Math.max(...ys) * 1.05 || 1), h = at(0);
  for (const q of L) { const y = h.sy(q.P.at(-1)[1]), k = ends.find(e => e.to === q.to && Math.abs(e.y0 - y) < 4); if (k) k.n.push(q.n); else ends.push({ to: q.to, y, y0: y, n: [q.n] }); }
  for (const e of ends) e.n = o.bare ? '' : runs(e.n); const s = at(o.bare ? 12 : Math.min(90, 12 + Math.round(7.4 * Math.max(...ends.map(e => e.n.length))))); // bare: a legend outside the chart names the curves
  return { s, svg: `${open(W, H, o.label)}${axes(s, { ...o, ny: 4, dx: 70 })}${o.fill ? L.filter(q => q.on).map(q => `<path class="a-under" d="${line([...q.P, [q.to, 0], [q.from, 0]], s)}Z"/>`).join('') : ''}${L.slice().sort((a, b) => a.on - b.on).map(q => `<path class="l-sc${q.on ? ' on' : ''}" stroke-dasharray="${q.dash}" d="${line(q.P, s)}"/>`).join('')}${spread(ends, 15, s.m.t + 4, H - s.m.b - 2).map(e => `<text class="c-end" x="${r1(s.sx(e.to) + 6)}" y="${r1(e.y) + 4}">${e.n}</text>`).join('')}${layer(s)}</svg>` };
}
