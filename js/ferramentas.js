// "Planejamento": what the result of the open scenario is worth in practice. One more day, profit per year, other prices, and values read at an age or a weight.
// h, the host (js/app.js): the results and the helpers of the page. The choices made here last while the page is open; the empty days are kept with the data.
import { yearly, margins, shifts, room, reach } from '../engine/plano.js';
import { value, shown } from '../engine/fit.js';
import { marginChart, profitChart, esc } from './chart.js';

const TEXT = {
  pt: {
    h: 'Planejamento', tabs: { day: ['Mais um dia compensa?', 'Mais uma semana compensa?'], year: 'Lucro por ano', price: 'E se o preço mudar?', calc: 'Calcular' }, tablist: 'Ferramenta',
    next: (a, b, r, c, p) => `De ${a} para ${b}, a receita varia ${r} e o custo, ${c}. Resultado: ${p}.`, end: a => `Não há dados depois de ${a}.`,
    chart: ['Receita e custo de cada dia a mais', 'Receita e custo de cada semana a mais'], chartd: 'Enquanto a linha da receita fica acima da linha do custo, esperar aumenta o lucro.',
    shift: 'Antes ou depois do melhor momento', when: 'Momento', gap: 'Diferença', lost: 'Deixa de ganhar', best: 'melhor',
    empty: { all: 'Dias de vazio entre lotes', w: 'Semanas de vazio entre lotes', leite: 'Semanas secas' }, emptyh: { frango: 'Da retirada das aves ao próximo alojamento: limpeza, desinfecção e descanso do galpão.', hens: 'Da retirada das aves ao próximo alojamento.', suinos: 'Da saída dos animais ao próximo alojamento: limpeza, desinfecção e descanso da instalação.', corte: 'Da saída de um lote à entrada do próximo no confinamento.', leite: 'Da secagem ao próximo parto.' }, e_gap: 'Informe um número de 0 a 400.',
    lots: ['lote por ano', 'lotes por ano'], lotsm: ['lactação por ano', 'lactações por ano'], year: (a, p, n) => `Maior lucro por ano com ${a}: ${p}, com ${n}.`, ysame: 'É também o momento de maior lucro por lote.', ydiff: (a, p) => `Com ${a}, o momento de maior lucro por lote, seriam ${p} por ano.`, yloss: 'Sem lucro em nenhum momento: não há lucro por ano a comparar.',
    ychart: 'Lucro por ano conforme o momento', ychartd: 'Lucro do lote × lotes por ano. O ponto marca o máximo de cada cenário.', ycols: ['Cenário', 'Melhor momento por ano', 'Lotes por ano', 'Lucro por ano', 'Melhor momento por lote', 'Lucro por ano nesse momento'],
    chick: 'A compra das aves está no custo operacional, um percentual da ração. Assim, ela pesa pouco nas idades menores, e o melhor momento por ano pode ficar mais cedo do que deveria. Para um resultado mais fiel, informe a compra em Outros custos e retire-a do percentual.',
    fall: (a, q, p, f) => `Com ${a}, o preço de venda pode cair até ${q}${p ? `, para ${p},` : ''} sem prejuízo. O preço da ração pode subir até ${f}.`, need: (a, q, p) => `Com ${a}, o preço de venda precisa subir ${q}${p ? `, para ${p},` : ''} para cobrir o custo.`,
    step: 'Variação', grid: 'Melhor momento e lucro em cada caso', gridd: 'Linhas: preço de venda. Colunas: preço da ração. O caso central é o atual.', sale: 'Venda', feed: 'Ração',
    by: { age: ['Informar o dia', 'Informar a semana'], made: { w: 'Informar o peso', ekg: 'Informar os ovos', en: 'Informar os ovos', leite: 'Informar o leite' } }, unit: { w: 'kg', ekg: 'kg/ave', en: 'ovos/ave', leite: 'L/vaca' },
    e_age: (x, y) => `Informe um número inteiro de ${x} a ${y}.`, e_made: 'Informe um número maior que zero.', at: a => `Valores com ${a}`, date: 'Data', reached: (v, x, a) => `${v}: alcançado com ${x}. Valores com ${a}:`, never: (v, a) => `${v}: não alcançado até ${a}.`, outday: 'Nessa idade, o peso está fora da faixa dos rendimentos.',
    daily: { w: 'Ganho no dia', ekg: 'Ovos na semana', en: 'Ovos na semana', leite: 'Leite na semana' }, max: 'Diferença para o máximo',
  },
  en: {
    h: 'Planning', tabs: { day: ['Is one more day worth it?', 'Is one more week worth it?'], year: 'Profit per year', price: 'What if prices change?', calc: 'Calculate' }, tablist: 'Tool',
    next: (a, b, r, c, p) => `From ${a} to ${b}, revenue changes by ${r} and cost by ${c}. Result: ${p}.`, end: a => `There are no data after ${a}.`,
    chart: ['Revenue and cost of each further day', 'Revenue and cost of each further week'], chartd: 'While the revenue line is above the cost line, waiting increases the profit.',
    shift: 'Before or after the best moment', when: 'Moment', gap: 'Difference', lost: 'Profit given up', best: 'best',
    empty: { all: 'Empty days between flocks', w: 'Empty weeks between flocks', leite: 'Dry weeks' }, emptyh: { frango: 'From the removal of the birds to the next housing: cleaning, disinfection and rest of the house.', hens: 'From the removal of the birds to the next housing.', suinos: 'From the departure of the animals to the next housing: cleaning, disinfection and rest of the building.', corte: 'From the departure of one batch to the entry of the next one in the feedlot.', leite: 'From drying off to the next calving.' }, e_gap: 'Enter a number from 0 to 400.',
    lots: ['flock per year', 'flocks per year'], lotsm: ['lactation per year', 'lactations per year'], year: (a, p, n) => `Highest profit per year at ${a}: ${p}, with ${n}.`, ysame: 'It is also the moment of highest profit per flock.', ydiff: (a, p) => `At ${a}, the moment of highest profit per flock, it would be ${p} per year.`, yloss: 'No profit at any moment: there is no profit per year to compare.',
    ychart: 'Profit per year by moment', ychartd: 'Flock profit × flocks per year. The dot marks the maximum of each scenario.', ycols: ['Scenario', 'Best moment per year', 'Flocks per year', 'Profit per year', 'Best moment per flock', 'Profit per year at that moment'],
    chick: 'The purchase of the birds is in the operating cost, a percentage of the feed. It therefore weighs little at younger ages, and the best moment per year may come out earlier than it should. For a more accurate result, enter the purchase under Other costs and take it out of the percentage.',
    fall: (a, q, p, f) => `At ${a}, the selling price can fall by up to ${q}${p ? `, to ${p},` : ''} without a loss. The feed price can rise by up to ${f}.`, need: (a, q, p) => `At ${a}, the selling price must rise by ${q}${p ? `, to ${p},` : ''} to cover the cost.`,
    step: 'Change', grid: 'Best moment and profit in each case', gridd: 'Rows: selling price. Columns: feed price. The case in the centre is the current one.', sale: 'Sale', feed: 'Feed',
    by: { age: ['Enter the day', 'Enter the week'], made: { w: 'Enter the weight', ekg: 'Enter the eggs', en: 'Enter the eggs', leite: 'Enter the milk' } }, unit: { w: 'kg', ekg: 'kg/hen', en: 'eggs/hen', leite: 'L/cow' },
    e_age: (x, y) => `Enter a whole number from ${x} to ${y}.`, e_made: 'Enter a number above zero.', at: a => `Values at ${a}`, date: 'Date', reached: (v, x, a) => `${v}: reached at ${x}. Values at ${a}:`, never: (v, a) => `${v}: not reached by ${a}.`, outday: 'At this age, the weight is outside the range of the yields.',
    daily: { w: 'Gain on the day', ekg: 'Eggs in the week', en: 'Eggs in the week', leite: 'Milk in the week' }, max: 'Difference from the maximum',
  },
  es: {
    h: 'Planificación', tabs: { day: ['¿Conviene un día más?', '¿Conviene una semana más?'], year: 'Ganancia por año', price: '¿Y si cambia el precio?', calc: 'Calcular' }, tablist: 'Herramienta',
    next: (a, b, r, c, p) => `De ${a} a ${b}, el ingreso varía ${r} y el costo, ${c}. Resultado: ${p}.`, end: a => `No hay datos después de ${a}.`,
    chart: ['Ingreso y costo de cada día más', 'Ingreso y costo de cada semana más'], chartd: 'Mientras la línea del ingreso queda por encima de la línea del costo, esperar aumenta la ganancia.',
    shift: 'Antes o después del mejor momento', when: 'Momento', gap: 'Diferencia', lost: 'Deja de ganar', best: 'mejor',
    empty: { all: 'Días de vacío entre lotes', w: 'Semanas de vacío entre lotes', leite: 'Semanas secas' }, emptyh: { frango: 'Del retiro de las aves al próximo alojamiento: limpieza, desinfección y descanso del galpón.', hens: 'Del retiro de las aves al próximo alojamiento.', suinos: 'De la salida de los animales al próximo alojamiento: limpieza, desinfección y descanso de la instalación.', corte: 'De la salida de un lote a la entrada del próximo en el corral.', leite: 'Del secado al próximo parto.' }, e_gap: 'Informe un número de 0 a 400.',
    lots: ['lote por año', 'lotes por año'], lotsm: ['lactancia por año', 'lactancias por año'], year: (a, p, n) => `Mayor ganancia por año con ${a}: ${p}, con ${n}.`, ysame: 'Es también el momento de mayor ganancia por lote.', ydiff: (a, p) => `Con ${a}, el momento de mayor ganancia por lote, serían ${p} por año.`, yloss: 'Sin ganancia en ningún momento: no hay ganancia por año para comparar.',
    ychart: 'Ganancia por año según el momento', ychartd: 'Ganancia del lote × lotes por año. El punto marca el máximo de cada escenario.', ycols: ['Escenario', 'Mejor momento por año', 'Lotes por año', 'Ganancia por año', 'Mejor momento por lote', 'Ganancia por año en ese momento'],
    chick: 'La compra de las aves está en el costo operativo, un porcentaje del alimento. Así, pesa poco en las edades menores, y el mejor momento por año puede quedar más temprano de lo que debería. Para un resultado más fiel, informe la compra en Otros costos y quítela del porcentaje.',
    fall: (a, q, p, f) => `Con ${a}, el precio de venta puede bajar hasta ${q}${p ? `, a ${p},` : ''} sin pérdida. El precio del alimento puede subir hasta ${f}.`, need: (a, q, p) => `Con ${a}, el precio de venta debe subir ${q}${p ? `, a ${p},` : ''} para cubrir el costo.`,
    step: 'Variación', grid: 'Mejor momento y ganancia en cada caso', gridd: 'Filas: precio de venta. Columnas: precio del alimento. El caso central es el actual.', sale: 'Venta', feed: 'Alimento',
    by: { age: ['Informar el día', 'Informar la semana'], made: { w: 'Informar el peso', ekg: 'Informar los huevos', en: 'Informar los huevos', leite: 'Informar la leche' } }, unit: { w: 'kg', ekg: 'kg/ave', en: 'huevos/ave', leite: 'L/vaca' },
    e_age: (x, y) => `Informe un número entero de ${x} a ${y}.`, e_made: 'Informe un número mayor que cero.', at: a => `Valores con ${a}`, date: 'Fecha', reached: (v, x, a) => `${v}: alcanzado con ${x}. Valores con ${a}:`, never: (v, a) => `${v}: no alcanzado hasta ${a}.`, outday: 'En esa edad, el peso está fuera del rango de los rendimientos.',
    daily: { w: 'Ganancia de peso en el día', ekg: 'Huevos en la semana', en: 'Huevos en la semana', leite: 'Leche en la semana' }, max: 'Diferencia con el máximo',
  },
};
const VIEWS = ['day', 'year', 'price', 'calc'], STEPS = [5, 10, 20];
let view = 'day', step = 10, by = 'age', typed = {}, h, T; // typed: what was written in Calcular, for each program

const signed = (v, d = 0) => (Math.abs(v) < .5 * 10 ** -d ? '' : v > 0 ? '+' : '') + h.money(v, d), pct = v => `${h.num(Math.abs(v) * 100, 1)}%`, pick = o => o[h.key] ?? (h.hens ? o.hens : undefined) ?? o.all;
const box = (id, label, v, unit, hint, mode = 'decimal') => `<div class="tl-in"><label class="lab" for="${id}">${label}</label><div class="box"><input id="${id}" inputmode="${mode}" autocomplete="off" value="${esc(v)}" aria-describedby="${id}-e${hint ? ` ${id}-h` : ''}"><span>${unit}</span></div><p class="err" id="${id}-e"></p>${hint ? `<p class="hint" id="${id}-h">${hint}</p>` : ''}</div>`;
const fail = (id, msg) => { const el = h.box.querySelector('#' + id); if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); h.box.querySelector(`#${id}-e`).textContent = msg; };
const width = () => Math.max(300, Math.floor(h.box.clientWidth)), unitName = () => h.t(h.weekly ? 'weeks' : 'days');

function dayView(out) {
  const r = h.r, b = r.best, M = margins(r.days), n = M.find(d => d.age === b.age + 1), steps = h.weekly ? [-8, -4, -2, -1, 0, 1, 2, 4, 8] : h.key === 'frango' ? [-7, -5, -3, -1, 0, 1, 3, 5, 7] : [-21, -14, -7, -3, 0, 3, 7, 14, 21], W = width();
  const vals = M.flatMap(d => [d.revenue, d.cost]), c = M.length > 1 ? marginChart({ days: M, best: b.age, W, H: W < 560 ? 260 : 300, left: h.left([Math.max(...vals), Math.min(0, ...vals), Math.max(...vals) / 3], h.short), num: h.short, xName: h.xName, t: { revenue: h.t('revenue'), cost: h.t('cost') }, label: `${T.chart[+h.weekly]}. ${T.chartd}` }) : null;
  out.innerHTML = `<p class="tl-say">${n ? T.next(h.age(b.age), h.age(n.age), signed(n.revenue), signed(n.cost), `<b>${signed(n.profit)}</b>`) : T.end(h.age(b.age))}</p>
    ${c ? `<h3>${T.chart[+h.weekly]} (${h.cur})</h3><p class="small">${T.chartd}</p>${W < 560 ? `<ul class="legend">${[['l-rev', 'revenue'], ['l-cost', 'cost']].map(([k, n]) => `<li><svg viewBox="0 0 28 10" aria-hidden="true"><path class="${k}" d="M2 5h24"/></svg>${h.t(n)}</li>`).join('')}</ul>` : ''}${h.plot('p-margin', c.svg)}` : ''}
    <h3>${T.shift}</h3><div class="scroll"><table class="t tl-t"><thead><tr><th class="l" scope="col">${T.when}</th><th scope="col">${T.gap} (${unitName()})</th><th scope="col">${h.t('profit')}</th><th scope="col">${T.lost}</th></tr></thead><tbody>${shifts(r, steps).map(q => `<tr${q.shift ? '' : ' class="top"'}><th class="l" scope="row">${h.age(q.day.age)}</th><td>${q.shift ? (q.shift > 0 ? '+' : '−') + Math.abs(q.shift) : T.best}</td><td class="${q.day.profit < 0 ? 'neg' : ''}">${h.money(q.day.profit)}</td><td>${!q.shift ? '' : q.lost < 0 ? signed(-q.lost) : h.money(q.lost)}</td></tr>`).join('')}</tbody></table></div>`;
  if (c) { const at = a => M.find(d => d.age === a); h.hover('p-margin', c.s, M.map(d => d.age), a => `<dl><dt>${h.t('revenue')}</dt><dd>${signed(at(a).revenue)}</dd><dt>${h.t('cost')}</dt><dd>${signed(at(a).cost)}</dd><dt>${h.t('profit')}</dt><dd><b>${signed(at(a).profit)}</b></dd></dl>`, a => [at(a).revenue, at(a).cost]); }
}

function yearView(out) {
  const L = h.R.map((r, i) => r.best ? { i, r, y: perYear(r, h.gap, h.weekly) } : null).filter(Boolean), me = L.find(q => q.i === h.at), W = width(), y = me.y, lots = v => { const w = h.key === 'leite' ? T.lotsm : T.lots; return `${h.num(v, 1)} ${w[v < 1.95 ? 0 : 1]}`; };
  const vals = L.flatMap(q => q.y.days.map(d => d.profit)), c = profitChart({ series: L.map(q => ({ n: q.i + 1, days: q.y.days, best: q.y.best, on: q.i === h.at, dash: h.dash(q.i) })), W, H: Math.max(W < 560 ? 260 : 300, 80 + 16 * L.length), left: h.left([Math.max(...vals), Math.min(0, ...vals), Math.max(...vals) / 3], h.short), num: h.short, xName: h.xName, label: `${T.ychart}. ${L.map(q => `${h.name(q.i)}: ${h.age(q.y.best.age)}, ${h.money(q.y.best.profit)}`).join('; ')}` });
  out.innerHTML = `<p class="tl-say">${y.best.profit > 0 ? `<b>${T.year(h.age(y.best.age), h.money(y.best.profit), lots(y.best.lots))}</b> ${y.best.age === y.flock.age ? T.ysame : T.ydiff(h.age(y.flock.age), h.money(y.flock.profit))}` : T.yloss}</p>${(h.key === 'frango' || h.hens) && !me.r.s.x?.bird ? `<p class="warn">${T.chick}</p>` : ''}
    <h3>${T.ychart} (${h.cur})</h3><p class="small">${T.ychartd}</p>${h.plot('p-year', c.svg)}
    <div class="scroll"><table class="t tl-t"><thead><tr>${T.ycols.map((n, j) => `<th scope="col"${j ? j === 2 || j > 3 ? ' class="opt"' : '' : ' class="l"'}>${n}</th>`).join('')}</tr></thead><tbody>${L.map(({ i, y: q }) => `<tr aria-selected="${i === h.at}"><th class="l" scope="row">${i + 1}. ${esc(h.name(i))}</th><td>${h.age(q.best.age)}</td><td class="opt">${h.num(q.best.lots, 2)}</td><td class="${q.best.profit < 0 ? 'neg' : ''}">${h.money(q.best.profit)}</td><td class="opt">${h.age(q.flock.age)}</td><td class="opt">${h.money(q.flock.profit)}</td></tr>`).join('')}</tbody></table></div>`;
  const on = (q, a) => q.y.days.find(d => d.age === a), A = L.flatMap(q => q.y.days.map(d => d.age));
  h.hover('p-year', c.s, [Math.min(...A), Math.max(...A)], a => `<dl>${L.map(q => on(q, a) ? `<dt>${q.i + 1}. ${esc(h.name(q.i))}</dt><dd>${h.money(on(q, a).profit)}</dd>` : '').join('')}</dl>`, a => L.map(q => on(q, a)?.profit).filter(v => v !== undefined));
}

function priceView(out) {
  const r = h.r, b = r.best, k = room(b, r.s.op), cut = r.s.basis === 'carcass' || r.s.basis === 'parts', F = [-2, -1, 0, 1, 2].map(v => v * step / 100), tag = v => v ? (v > 0 ? '+' : '−') + h.num(Math.abs(v) * 100) + '%' : '0%', small = matchMedia('(max-width: 640px)').matches;
  const price = v => cut ? '' : `${h.money(r.s.price * (1 + v), 2)}${h.t(h.key === 'duzia' ? 'perdz' : 'perkg').replace(h.cur, '')}`, say = k.price === null ? '' : k.price <= 0 ? T.fall(h.age(b.age), pct(k.price), price(k.price), k.feed === null ? '' : pct(k.feed)) : T.need(h.age(b.age), pct(k.price), price(k.price));
  out.innerHTML = `<p class="tl-say">${say}</p><h3>${T.grid}</h3><p class="small">${T.gridd}${small ? ` ${h.xName}.` : ''}</p><div class="scroll"><table class="t tl-g"><thead><tr><th class="l" scope="col">${T.sale} \\ ${T.feed}</th>${F.map(f => `<th scope="col">${tag(f)}</th>`).join('')}</tr></thead><tbody>${F.slice().reverse().map(p => `<tr><th class="l" scope="row">${tag(p)}</th>${F.map(f => { const q = p || f ? r.vary(1 + p, 1 + f).best : b; return `<td${p || f ? '' : ' class="on"'}><b>${small ? q.age : h.age(q.age)}</b><small class="${q.profit < 0 ? 'neg' : ''}">${small ? h.short(q.profit) : h.money(q.profit)}</small></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}

const amount = v => `${h.num(v, h.key === 'duzia' || h.key === 'leite' ? 0 : h.stock ? 1 : 2)} ${T.unit[h.made]}`;
function values(d) { // what the flock is at one age, and what it leaves
  const r = h.r, i = r.days.indexOf(d), before = r.days[i - 1], f = d.feed / (r.s.buy === undefined ? d.made / (h.key === 'duzia' ? 12 : 1) : d.made - value(r.c.w.best, 0)), g = before ? d.made - before.made : null;
  const L = [r.s.date && h.date ? [T.date, h.date(d.age)] : null, [h.t(h.made === 'w' || h.made === 'leite' ? 's_weight' : 's_eggkg'), amount(d.made)], g === null ? null : [T.daily[h.made], h.made === 'w' ? `${h.num(g * 1000)} g` : amount(g)], [h.t('s_feed'), `${h.num(d.feed, h.stock ? 0 : 2)} kg`], Number.isFinite(f) && f > 0 ? [h.t('s_conv'), h.num(f, 2)] : null, [h.t('s_mort'), h.num(d.mort, 1) + '%'], [h.t('alive'), h.num(d.alive)], [h.t('revenue'), h.money(d.revenue)], [h.t('cost'), h.money(d.cost)], [h.t(d.profit < 0 ? 'loss' : 'profit'), h.money(Math.abs(d.profit))], [T.max, d === r.best ? h.money(0) : signed(d.profit - r.best.profit)]].filter(Boolean);
  return `<dl class="stats">${L.map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}
function calcView(out) {
  const r = h.r, D = r.days, el = h.box.querySelector('#tl-v'), a0 = D[0].age, a1 = D.at(-1).age, v = h.number(el.value);
  if (by === 'age') { const d = D.find(q => q.age === v); fail('tl-v', Number.isInteger(v) && v >= a0 && v <= a1 ? '' : T.e_age(a0, a1)); if (d) out.innerHTML = `<h3>${T.at(h.age(v))}</h3>${values(d)}`; else if (Number.isInteger(v) && v >= a0 && v <= a1) out.innerHTML = `<p class="tl-say">${T.outday}</p>`; else out.innerHTML = ''; return; }
  fail('tl-v', v > 0 ? '' : T.e_made); if (!(v > 0)) { out.innerHTML = ''; return; }
  const x = reach(z => Math.max(0, shown(r.c.w.best, z)), v, h.hens ? Math.max(1, r.start) : 0, r.end), d = x === null ? null : D.find(q => q.age >= x - 1e-6);
  out.innerHTML = `<p class="tl-say">${x === null ? T.never(amount(v), h.age(r.end)) : T.reached(amount(v), `${h.num(x, 1)} ${unitName()}`, d ? h.age(d.age) : '')}</p>${d ? values(d) : ''}`;
}

const VIEW = { day: dayView, year: yearView, price: priceView, calc: calcView };
const fill = () => { VIEW[view](h.box.querySelector('#tl-out')); };
const speak = () => { h.box.querySelector('#tl-s').textContent = h.box.querySelector('.tl-say')?.textContent ?? h.box.querySelector('#tl-out h3')?.textContent ?? ''; }; // for screen readers, after a change made here
const first = () => by === 'age' ? String(h.r.best.age) : h.field(+h.r.best.made.toFixed(h.key === 'duzia' || h.key === 'leite' || h.stock ? 0 : 1)); // Calcular opens on the best age
export function draw(host) {
  h = host; T = TEXT[h.lang]; if (!h.box.dataset.on) { h.box.dataset.on = '1'; listen(h.box); }
  if (!h.r.best) { h.box.innerHTML = ''; return; }
  const k = h.key, seg = (list, on, attr, label) => h.seg(list, on, attr, label), top = view === 'year' ? box('tl-gap', T.empty[k] ?? (h.weekly ? T.empty.w : T.empty.all), h.field(h.gap), unitName(), pick(T.emptyh), 'numeric')
    : view === 'price' ? `<div class="tl-in"><span class="lab">${T.step}</span>${seg(STEPS.map(v => [v, v + '%']), step, 'step', T.step)}</div>`
    : view === 'calc' ? `<div class="tl-in tl-by">${seg([['age', T.by.age[+h.weekly]], ['made', T.by.made[h.made]]], by, 'by', T.tabs.calc)}</div>${box('tl-v', by === 'age' ? h.xName : h.t('h_' + (h.made === 'leite' ? 'w' : h.made)), typed[k + by] ?? first(), by === 'age' ? unitName() : T.unit[h.made])}` : '';
  h.box.innerHTML = `<h2>${T.h}</h2><p class="small">${esc(h.name(h.at))}</p><div class="tl-tabs">${seg(VIEWS.map(v => [v, v === 'day' ? T.tabs.day[+h.weekly] : T.tabs[v]]), view, 'tool', T.tablist)}</div>${top ? `<div class="tl-top">${top}</div>` : ''}<p class="sr" id="tl-s" role="status"></p><div id="tl-out"></div>`;
  fill();
}
function listen(el) {
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { tool, step: s, by: w } = b.dataset, again = q => { draw(h); el.querySelector(q)?.focus(); speak(); }; if (tool) { view = tool; again(`[data-tool="${tool}"]`); } else if (s) { step = +s; again(`[data-step="${s}"]`); } else if (w) { by = w; again(`[data-by="${w}"]`); } });
  el.addEventListener('input', e => {
    if (e.target.id === 'tl-v') { typed[h.key + by] = e.target.value; fill(); speak(); }
    if (e.target.id === 'tl-gap') { const v = h.number(e.target.value), ok = v >= 0 && v <= 400; fail('tl-gap', ok ? '' : T.e_gap); if (ok) { h.gap = v; h.setGap(v); fill(); speak(); } }
  });
}
export const forget = () => { typed = {}; }; // the language changed, or other data came: the numbers written before do not fit
export const perYear = (r, gap, weekly) => yearly(r, gap, weekly ? 365 / 7 : 365);
