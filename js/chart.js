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
// Gain by period. Above, a bar for each period, as wide as it: the mean gain, lighter beyond the data. Below, on the same x axis and with its own scale, the relative rate, when there is one.
// o: bars [{ a, b, v, out }], rel [[x, y or null]], lo, hi, mark: the best age, names [above, below], xName, num, pct, label, top: the value written at the largest bar, W, H. paper: the file to download.
export function rateChart(o, paper = false) {
  const { W, H } = o, F = `font-family="${paper ? 'Arial, Helvetica, sans-serif' : 'Encode Sans, Segoe UI, sans-serif'}"`, fs = paper ? 16 : 13, ink = paper ? '#000' : '#17211a', soft = paper ? '#000' : '#4c5a50', rule = '#e1e8e2', right = W - 18, foot = paper ? 62 : 48, head = fs + 16, R = o.rel.filter(p => p[1] !== null), two = R.length > 1;
  const lower = head + 12, free = H - foot - head - (two ? lower : 0), h1 = Math.round(free * (two ? .6 : 1)), yA = head + h1, yB = yA + lower, yC = two ? H - foot : yA, edge = (o.hi - o.lo) * .01, [x0, x1] = [o.lo - edge, o.hi + edge], V = o.bars.map(q => q.v);
  const [a0, a1] = [Math.min(0, ...V), Math.max(0, ...V)], pad = (a1 - a0 || 1) * .1, y0 = a0 < 0 ? a0 - pad * 1.4 : 0, y1 = a1 > 0 ? a1 + pad * 1.4 : 0, L = R.map(p => p[1]), [b0, b1] = two ? [Math.min(0, ...L) * 1.08, Math.max(0, ...L) * 1.08 || 1] : [0, 1];
  const Y = ticks(y0, y1, Math.max(4, Math.round(h1 / 42))), Z = ticks(b0, b1, 3), left = Math.max(paper ? 70 : 56, 20 + Math.max(...Y.map(v => o.num(v).length), ...(two ? Z.map(v => o.pct(v).length) : [])) * fs * .58), sx = v => left + (v - x0) / (x1 - x0) * (right - left), sy = v => yA - (v - y0) / (y1 - y0) * h1, sz = v => yC - (v - b0) / (b1 - b0) * (yC - yB);
  const T = (x, y, t, a = 'middle', more = '') => `<text ${F} font-size="${fs}" fill="${soft}" text-anchor="${a}" x="${r1(x)}" y="${r1(y)}" ${more}>${esc(t)}</text>`, grid = (L, f, n) => L.map(v => `<path d="M${left} ${r1(f(v))}H${right}" stroke="${rule}"/>${T(left - 9, f(v) + fs * .35, n(v), 'end')}`).join(''), name = (t, y) => T(left, y, t, 'start', `font-weight="600" style="fill:${ink}"`);
  const best = o.bars.reduce((a, q) => Math.abs(q.v) > Math.abs(a.v) ? q : a, o.bars[0]), bar = q => {
    const u = sx(q.a), v = sx(q.b), g = v - u > 7 ? 1 : v - u > 3 ? .5 : 0, w = Math.max(.6, v - u - 2 * g), z = sy(0), e = sy(q.v), r = Math.min(4, w / 2, Math.abs(z - e)), k = q.v < 0 ? 1 : -1, l = u + g;
    return `<path d="M${r1(l)} ${r1(z)}V${r1(e - k * r)}Q${r1(l)} ${r1(e)} ${r1(l + r)} ${r1(e)}H${r1(l + w - r)}Q${r1(l + w)} ${r1(e)} ${r1(l + w)} ${r1(e - k * r)}V${r1(z)}Z" fill="#24782f"${q.out ? ' fill-opacity=".4"' : ''}/>`;
  };
  let d = '', on = false; for (const [x, y] of o.rel) { if (y !== null) d += `${on ? 'L' : 'M'}${r1(sx(x))} ${r1(sz(y))}`; on = y !== null; }
  const X = ticks(x0, x1, Math.max(3, Math.round((W - left) / 95))).filter(v => v >= x0 && v <= x1);
  return { sx, left, right, top: head, yA, yC, x0, x1, svg: `<svg ${paper ? `xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" ` : ''}viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label)}">${paper ? `<rect width="${W}" height="${H}" fill="#fff"/>` : ''}${name(o.names[0], fs + 1)}${grid(Y, sy, o.num)}<g class="hot"></g>${o.bars.map(bar).join('')}<path d="M${left} ${r1(sy(0))}H${right}" stroke="${ink}"/>${best?.v ? T(Math.max(left + o.top.length * fs * .3, Math.min(right - o.top.length * fs * .3, sx((best.a + best.b) / 2))), sy(best.v) + (best.v > 0 ? -6 : fs + 4), o.top, 'middle', `font-weight="600" style="fill:${ink}"`) : ''}
    ${two ? `${name(o.names[1], yA + fs + 15)}${grid(Z, sz, o.pct)}<path d="M${left} ${r1(sz(0))}H${right}" stroke="${ink}"/><path d="${d}" fill="none" stroke="#24782f" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>` : ''}${X.map(v => `<path d="M${r1(sx(v))} ${yC}v5" stroke="${ink}"/>${T(sx(v), yC + fs + 8, o.num(v))}`).join('')}${T(right, H - 6, o.xName, 'end', `font-weight="600" style="fill:${ink}"`)}${o.mark > o.lo ? `<path d="M${r1(sx(o.mark))} ${head}V${yC}" stroke="${ink}" stroke-width="1.25" stroke-dasharray="3 4"/>` : ''}${paper ? '' : `<rect class="c-hit" x="${left}" y="${head}" width="${right - left}" height="${yC - head}"/>`}</svg>` };
}
// The projection: the profit above and the weight, the eggs or the milk below, on the same x axis. Solid up to o.end, the last age calculated, and dashed after it, with the range shaded.
// o: panels [{ name, P [[x, y]], band [[x, low, high]], points, goal { y, label }, dot [x, y] }], end, endLabel, xName, num, label, W, H. paper: the file to download.
export function projChart(o, paper = false) {
  const { W, H } = o, F = `font-family="${paper ? 'Arial, Helvetica, sans-serif' : 'Encode Sans, Segoe UI, sans-serif'}"`, fs = paper ? 16 : 13, ink = paper ? '#000' : '#17211a', soft = paper ? '#000' : '#4c5a50', rule = '#e1e8e2', green = '#24782f', foot = paper ? 62 : 48, head = fs + 16, gap = head + 14, right = W - 18;
  const free = H - foot - head - gap, h1 = Math.round(free * .56), tops = [head, head + h1 + gap], highs = [h1, free - h1], all = o.panels.flatMap(q => q.P.map(p => p[0])), [a, b] = [Math.min(...all), Math.max(...all)], x0 = a - (b - a) * .02, x1 = b + (b - a) * .02;
  const S = o.panels.map((q, i) => { const Y = [...q.P.map(p => p[1]), ...q.band.flatMap(p => [p[1], p[2]]), ...q.points.map(p => p[1]), ...(q.goal ? [q.goal.y] : []), 0], lo = Math.min(...Y), hi = Math.max(...Y), y0 = lo < 0 ? lo - (hi - lo) * .05 : 0, y1 = hi + (hi - lo) * .07 || 1; return { y0, y1, T: ticks(y0, y1, Math.max(3, Math.round(highs[i] / 44))), sy: v => tops[i] + highs[i] - (v - y0) / (y1 - y0) * highs[i] }; });
  const left = Math.max(paper ? 70 : 46, 20 + Math.max(...S.flatMap(s => s.T.map(v => o.num(v).length))) * fs * .58), sx = v => left + (v - x0) / (x1 - x0) * (right - left), yC = tops[1] + highs[1], id = paper ? 'pjp' : 'pj';
  const T = (x, y, t, at = 'middle', more = '', color = soft) => `<text ${F} font-size="${fs}" fill="${color}" text-anchor="${at}" x="${r1(x)}" y="${r1(y)}" ${more}>${esc(t)}</text>`, bold = (x, y, t, at, c = ink) => T(x, y, t, at, 'font-weight="600"', c), path = (P, f) => 'M' + P.map(p => `${r1(sx(p[0]))} ${r1(f(p[1]))}`).join('L');
  const panel = (q, i) => {
    const { T: Y, sy } = S[i], now = q.P.filter(p => p[0] <= o.end), then = q.P.filter(p => p[0] >= o.end), B = q.band; let g = '';
    if (q.goal) { // the curve only rises: at the left it is under the goal, where the name fits; when the goal is so low that it is not, the name goes to the right, under the line
      const y = sy(q.goal.y), w = q.goal.label.length * fs * .6, over = [...q.P, ...q.points].some(p => sx(p[0]) < left + 14 + w && sy(p[1]) < y + 4); g = `<path d="M${left} ${r1(y)}H${right}" stroke="${ink}" stroke-width="1.4" stroke-dasharray="2 4"/>${over ? bold(right - 6, y + fs + 4, q.goal.label, 'end') : bold(left + 8, y - 7, q.goal.label, 'start')}`;
    }
    return `${bold(left, tops[i] - 12, q.name, 'start')}${Y.map(v => `<path d="M${left} ${r1(sy(v))}H${right}" stroke="${v === 0 ? ink : rule}"/>${T(left - 9, sy(v) + fs * .35, o.num(v), 'end')}`).join('')}${B.length > 1 ? `<path d="${path(B.map(p => [p[0], p[2]]), sy)}L${path(B.slice().reverse().map(p => [p[0], p[1]]), sy).slice(1)}Z" fill="#cfe8d2"/>` : ''}
    <path d="M${r1(sx(o.end))} ${tops[i]}V${tops[i] + highs[i]}" stroke="${soft}" stroke-dasharray="2 4"/>${q.points.map(p => `<circle cx="${r1(sx(p[0]))}" cy="${r1(sy(p[1]))}" r="${q.points.length > 30 ? 2.2 : 3.5}" fill="${ink}" fill-opacity=".42"/>`).join('')}<g fill="none" stroke="${green}" stroke-width="2.75" stroke-linejoin="round" stroke-linecap="round">${now.length > 1 ? `<path d="${path(now, sy)}"/>` : ''}${then.length > 1 ? `<path d="${path(then, sy)}" stroke-dasharray="7 6"/>` : ''}</g>${g}${q.dot ? `<circle cx="${r1(sx(q.dot[0]))}" cy="${r1(sy(q.dot[1]))}" r="6.5" fill="${green}" stroke="#fff" stroke-width="2"/>` : ''}`;
  };
  const X = ticks(x0, x1, Math.max(3, Math.round((W - left) / 95))).filter(v => Number.isInteger(v)), mid = sx(o.end), lw = o.endLabel.length * fs * .56, tight = mid + lw / 2 > right || mid - lw / 2 < left + o.panels[1].name.length * fs * .6 + 8; // the name of the dotted line goes beside it, where there is room
  return { sx, sy: S.map(s => s.sy), left, right, top: head, yC, x0, x1, svg: `<svg ${paper ? `xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" ` : ''}viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label)}">${paper ? `<rect width="${W}" height="${H}" fill="#fff"/>` : ''}${o.panels.map(panel).join('')}${T(tight ? right : mid, tops[1] - 12, o.endLabel, tight ? 'end' : 'middle')}<path d="M${left} ${yC}H${right}" stroke="${ink}"/>${X.map(v => `<path d="M${r1(sx(v))} ${yC}v5" stroke="${ink}"/>${T(sx(v), yC + fs + 8, o.num(v))}`).join('')}${bold(right, H - 6, o.xName, 'end')}<g class="hot"></g>${paper ? '' : `<rect class="c-hit" x="${left}" y="${head}" width="${right - left}" height="${yC - head}"/>`}</svg>` };
}
