// The areas under the curves of profit, weight (eggs, milk), feed and mortality, compared between scenarios or, with several flocks of each, between treatments.
// The highest profit is one day; the area sums up the whole period. Drawn by js/estatistica.js, which gives the helpers in k.
import { value } from '../engine/fit.js';
import { letters, flockMeans } from '../engine/comparar.js';
import { area, compare } from '../engine/pareado.js';
import { curvesChart } from './chart.js';

const C = ['w', 'f', 'm'];
const TEXT = {
  pt: {
    d: 'A área debaixo da curva resume o período inteiro, e não só o melhor momento. Nível de significância: 5%.', scenario: n => `cenário ${n}`, treatment: n => `tratamento ${n}`, two: n => `a área do ${n} é a maior e difere da outra`, all: n => `a área do ${n} é a maior e difere de todas as demais`, but: (n, l) => `a área do ${n} é a maior, mas não difere estatisticamente da área do ${l}`, tie: n => `a área do ${n} é a maior, mas não difere estatisticamente`, equal: 'a área é a mesma em todos.', none: 'os dados não permitem calcular o erro-padrão.',
    table: 'Área debaixo de cada curva', letters: 'Na mesma coluna, áreas seguidas da mesma letra não diferem a 5%.', period: (p, q) => `Período em comum: lucro, ${p}; demais curvas, ${q}.`, to: 'a',
    pairs: 'Diferença entre as áreas', about: 'Primeiro menos o segundo. Em negrito, as diferenças significativas.', same: 'mesmos dados',
    m1: 'A área é a integral da curva ajustada, no período que todos têm em comum. Dividida pela duração do período, ela é a altura média da curva. A área do lucro soma o lucro que o lote teria se fosse encerrado em cada idade: valores negativos diminuem a área.',
    m2: 'Quando os cenários têm medidas em pelo menos seis idades em comum, o teste é pareado por idade: a diferença entre os dois, descrita por um polinômio, é integrada, e o seu erro vem do que sobra em torno dela. Os erros comuns aos dois cenários são descontados. Sem idades em comum, ou com medidas repetidas na mesma idade, os erros são tratados como independentes.',
    flocks: (o, m) => `Cada ${o} tem a sua curva e a sua área. As médias dos tratamentos são comparadas pela variação entre ${m}, com o teste de Welch, e os pares, pelo t de Welch. O lucro é dividido pelo número inicial de animais.`,
  },
  en: {
    d: 'The area under the curve sums up the whole period, not only the best moment. Significance level: 5%.', scenario: n => `scenario ${n}`, treatment: n => `treatment ${n}`, two: n => `the area of ${n} is the largest and differs from the other`, all: n => `the area of ${n} is the largest and differs from all the others`, but: (n, l) => `the area of ${n} is the largest, but does not differ statistically from that of ${l}`, tie: n => `the area of ${n} is the largest, but does not differ statistically`, equal: 'the area is the same in all of them.', none: 'the data do not allow the standard error to be calculated.',
    table: 'Area under each curve', letters: 'In the same column, areas followed by the same letter do not differ at 5%.', period: (p, q) => `Period in common: profit, ${p}; other curves, ${q}.`, to: 'to',
    pairs: 'Difference between the areas', about: 'First minus the second. Significant differences in bold.', same: 'same data',
    m1: 'The area is the integral of the fitted curve over the period all of them have in common. Divided by the length of the period, it is the mean height of the curve. The area of the profit adds up the profit the flock would have if it were closed at each age: negative values reduce the area.',
    m2: 'When the scenarios were measured at six or more ages in common, the test is paired by age: the difference between the two, described by a polynomial, is integrated, and its error comes from what is left around it. The errors shared by the two scenarios are discounted. Without ages in common, or with repeated measurements at the same age, the errors are treated as independent.',
    flocks: (o, m) => `Each ${o} has its own curve and its own area. The means of the treatments are compared by the variation between ${m}, with Welch’s test, and the pairs by Welch’s t. The profit is divided by the initial number of animals.`,
  },
  es: {
    d: 'El área bajo la curva resume el período completo, y no solo el mejor momento. Nivel de significación: 5%.', scenario: n => `escenario ${n}`, treatment: n => `tratamiento ${n}`, two: n => `el área del ${n} es la mayor y difiere de la otra`, all: n => `el área del ${n} es la mayor y difiere de todas las demás`, but: (n, l) => `el área del ${n} es la mayor, pero no difiere estadísticamente del área del ${l}`, tie: n => `el área del ${n} es la mayor, pero no difiere estadísticamente`, equal: 'el área es la misma en todos.', none: 'los datos no permiten calcular el error estándar.',
    table: 'Área bajo cada curva', letters: 'En la misma columna, las áreas seguidas de la misma letra no difieren al 5%.', period: (p, q) => `Período en común: ganancia, ${p}; demás curvas, ${q}.`, to: 'a',
    pairs: 'Diferencia entre las áreas', about: 'Primero menos el segundo. En negrita, las diferencias significativas.', same: 'mismos datos',
    m1: 'El área es la integral de la curva ajustada, en el período que todos tienen en común. Dividida por la duración del período, es la altura media de la curva. El área de la ganancia suma la ganancia que tendría el lote si se cerrara en cada edad: los valores negativos reducen el área.',
    m2: 'Cuando los escenarios tienen mediciones en al menos seis edades en común, la prueba es pareada por edad: la diferencia entre los dos, descrita por un polinomio, se integra, y su error proviene de lo que queda alrededor de ella. Los errores comunes a los dos escenarios se descuentan. Sin edades en común, o con mediciones repetidas en la misma edad, los errores se tratan como independientes.',
    flocks: (o, m) => `Cada ${o} tiene su curva y su área. Las medias de los tratamientos se comparan por la variación entre ${m}, con la prueba de Welch, y los pares, con la t de Welch. La ganancia se divide por el número inicial de animales.`,
  },
};

// Profit over the ages from lo to hi, a day (or week) at a time. An age left out for want of yields counts as the mean of the others.
const under = (lo, hi, by = 1) => r => { const L = r.days.filter(d => d.age >= lo && d.age <= hi); return L.length ? L.reduce((a, d) => a + d.profit, 0) / L.length * (hi - lo + 1) / by : NaN; };

// rows: [{ name, no, on, dash, units: [{ pts, cur, slim, run, days: the flock simulated, birds }] }], one unit for a scenario, several for the flocks of a treatment.
export async function drawAreas(h, k, rows, several) {
  const T = TEXT[h.lang], { t, num, money } = h, { list, P, signed, amount, head } = k.say, all = rows.flatMap(r => r.units), who = i => several ? T.treatment(rows[i].name) : T.scenario(rows[i].no);
  const series = C.map(c => [Math.max(...all.map(u => u.pts[c][0][0])), Math.min(...all.map(u => u.pts[c].at(-1)[0]))]);
  const span = [[Math.max(...all.map(u => u.days.days[0].age)), Math.floor(Math.min(...all.map(u => u.days.end), ...series.map(q => q[1])))], ...series]; // the profit no further than the last measurement, even where the page draws it
  const V = []; for (let j = 0; j < 4; j++) {
    const [lo, hi] = span[j], what = j ? { c: C[j - 1], lo, hi } : { read: under(lo, hi) }, of = u => j ? area(x => value(u.cur[C[j - 1]], x), lo, hi) : under(lo, hi, several ? u.birds : 1)(u.days); let q = null;
    if (hi > lo) {
      if (several) { const m = flockMeans(rows.map(r => r.units.map(of))); q = { values: m.T.map(z => z.mean), pairs: m.all ? m.pairs : null }; }
      else if (!(q = await k.step(compare(all, what, k.leanOf)))) return null;
    }
    const pair = (a, b) => q?.pairs?.find(z => z.i === Math.min(a, b) && z.j === Math.max(a, b)), differs = (a, b) => pair(a, b).p < .05;
    V.push({ lo, hi, values: q?.values, pairs: q?.pairs, pair, differs, mark: q?.pairs && !q.pairs.every(z => z.same) ? letters(q.values, differs) : [] });
  }
  const step = t(h.weekly ? 'week' : 'day'), cur = money(0).replace(/[\d.,\s]/g, ''), names = [t(several ? 's_bird' : 'profit'), ...[0, 1, 2].map(head)], units = [cur, ...h.heads.map(z => t(z).match(/\((.*)\)/)?.[1] ?? '')].map(u => `${u} × ${step}`);
  const show = (j, v) => { const a = Math.abs(v); return j ? num(v, a >= 1000 ? 0 : a >= 100 ? 1 : 2) : money(v, several && a < 1000 ? 2 : 0); }, diff = (j, d) => j ? amount(d) : signed(d, z => show(0, z));
  const said = V.map((q, j) => {
    let s = T.none; if (q.pairs) { const top = q.values.reduce((a, v, n) => v > q.values[a] ? n : a, 0), like = q.values.map((_, n) => n).filter(n => n !== top && !q.differs(top, n)), p = rows.length === 2 ? ` (${P(q.pair(0, 1).p)})` : '';
      s = q.pairs.every(z => z.same) ? T.equal : (!like.length ? (rows.length === 2 ? T.two : T.all)(who(top)) : like.length === rows.length - 1 ? T.tie(who(top)) : T.but(who(top), list(like.map(who)))) + p + '.'; }
    return `<b>${names[j]}:</b> ${s}`;
  });
  const th = names.map((n, j) => `<th scope="col">${n}<small>${units[j]}</small></th>`).join(''), label = i => several ? rows[i].name : `${rows[i].no}. ${rows[i].name}`, short = i => several ? rows[i].name : rows[i].no;
  const body = rows.map((r, i) => `<tr${r.on ? ' aria-selected="true"' : ''}><td class="l">${label(i)}</td>${V.map((q, j) => q.values ? `<td>${show(j, q.values[i])}${q.mark[i] ? `<span class="st-l">${q.mark[i]}</span>` : ''}</td>` : '<td></td>').join('')}</tr>`).join('');
  const lines = []; for (let a = 0; a < rows.length; a++) for (let b = a + 1; b < rows.length; b++) lines.push(`<tr><th class="l${several ? ' st-w' : ''}" scope="row">${short(a)} − ${short(b)}</th>${V.map((q, j) => { const z = q.pair(a, b); if (z?.same) return `<td class="st-w">${T.same}</td>`; if (!q.values) return '<td></td>'; const v = diff(j, q.values[a] - q.values[b]); return `<td>${z?.p < .05 ? `<b>${v}</b>` : v}${z ? `<small>${P(z.p)}</small>` : ''}</td>`; }).join('')}</tr>`);
  const mean = (r, j) => x => r.units.reduce((a, u) => a + value(u.cur[C[j]], x), 0) / r.units.length, round = v => num(v, 1, 0), ages = ([lo, hi]) => `${round(lo)} ${T.to} ${h.age(round(hi))}`, rest = [...new Set(span.slice(1).map(ages))].join(', ');
  const charts = C.map((_, j) => V[j + 1].values ? curvesChart({ bare: several, fill: true, series: rows.map((r, i) => ({ n: r.no ?? i + 1, f: mean(r, j), from: span[j + 1][0], to: span[j + 1][1], on: r.on, dash: r.dash })), W: k.W, H: 240, num: v => num(v, 3, 0), xName: h.xName, label: `${t(h.heads[j])}. ${said[j + 1].replace(/<[^>]+>/g, '')}` }) : null);
  h.box.innerHTML = `${k.top(T.d)}<ul class="st-say">${said.map(s => `<li>${s}</li>`).join('')}</ul>${k.warn}${several ? k.key : ''}
    <div class="fits">${charts.map((c, j) => `<figure><h3>${t(h.heads[j])}</h3>${c ? `<div class="plot" data-st="${j}">${c.svg}<div class="tip" aria-hidden="true"></div></div>` : ''}</figure>`).join('')}</div>
    <div class="two"><div><h3>${T.table}</h3><div class="scroll" tabindex="0" role="region" aria-label="${T.table}"><table class="t st-area"><thead><tr><th class="l" scope="col">${several ? k.treat : t('scenario')}</th>${th}</tr></thead><tbody>${body}</tbody></table></div><p class="small">${T.letters} ${T.period(ages(span[0]), rest)}</p></div>
    <div><h3>${T.pairs}</h3><div class="scroll${lines.length > 10 ? ' st-long' : ''}" tabindex="0" role="region" aria-label="${T.pairs}"><table class="t st-pairs st-area"><thead><tr><th class="l" scope="col">${k.pair}</th>${th}</tr></thead><tbody>${lines.join('')}</tbody></table></div><p class="small">${T.about}</p></div></div>
    ${k.details([T.m1, several ? T.flocks(...k.words) : T.m2])}`;
  charts.forEach((c, j) => c && h.hover(h.box.querySelector(`[data-st="${j}"]`), c.s, [Math.ceil(span[j + 1][0]), Math.floor(span[j + 1][1])], n => `<dl>${rows.map((r, i) => `<dt>${label(i)}</dt><dd>${num(mean(r, j)(n), j === 2 ? 2 : 3, 0)}</dd>`).join('')}</dl>`, n => rows.map(r => mean(r, j)(n))));
}
