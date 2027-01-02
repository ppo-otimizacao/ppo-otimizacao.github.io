// Saves the scenarios of the open program in an .xlsx file and opens it again; also takes the flock data from any other sheet. Loaded only when asked for.
// h, the host (js/app.js). In the file, the first three sheets can be changed in Excel and are read back by position, so the language does not matter.
// The last one holds everything as text, for what the others do not show (the curves chosen, the points left out).
import { write, open as read, columns } from './planilha.js';
import { WORDS, place } from './link.js';
import { rowsFor } from './linkbox.js';
const KEEP = 'PPO', CHUNK = 30000;
const L = {
  pt: { sheets: ['Cenários', 'Ração', 'Dados', 'Resultado', 'Curvas'], no: 'Cenário', gap: 'Vazio', best: 'Melhor momento', year: 'Melhor momento por ano', yp: 'Lucro por ano', eq: 'Equação', par: 'Parâmetros', note: 'As planilhas Cenários, Ração e Dados podem ser alteradas e abertas novamente no PPO. Não altere esta.', out: 'Fora da curva', yes: 'sim', left: 'Pontos retirados',
    h: 'Abrir planilha', sheet: 'Planilha', d: 'Indique a coluna de cada dado. O cenário aberto passa a usar esses valores.', none: 'Não informado', col: 'coluna', go: 'Usar estes dados', nodata: 'Não há colunas com números suficientes nesta planilha.', miss: 'Selecione as quatro colunas, sem repetir.', rows: n => `${n} linhas com dados.` },
  en: { sheets: ['Scenarios', 'Feed', 'Data', 'Result', 'Curves'], no: 'Scenario', gap: 'Empty period', best: 'Best moment', year: 'Best moment per year', yp: 'Profit per year', eq: 'Equation', par: 'Parameters', note: 'The sheets Scenarios, Feed and Data can be changed and opened again in PPO. Do not change this one.', out: 'Left out of the curve', yes: 'yes', left: 'Points left out',
    h: 'Open a spreadsheet', sheet: 'Sheet', d: 'Choose the column of each measure. The open scenario will use these values.', none: 'Not given', col: 'column', go: 'Use these data', nodata: 'There are no columns with enough numbers in this sheet.', miss: 'Select the four columns, without repeating any.', rows: n => `${n} rows with data.` },
  es: { sheets: ['Escenarios', 'Alimento', 'Datos', 'Resultado', 'Curvas'], no: 'Escenario', gap: 'Vacío', best: 'Mejor momento', year: 'Mejor momento por año', yp: 'Ganancia por año', eq: 'Ecuación', par: 'Parámetros', note: 'Las planillas Escenarios, Alimento y Datos pueden modificarse y abrirse de nuevo en el PPO. No modifique esta.', out: 'Fuera de la curva', yes: 'sí', left: 'Puntos quitados',
    h: 'Abrir planilla', sheet: 'Planilla', d: 'Indique la columna de cada dato. El escenario abierto pasa a usar estos valores.', none: 'No informado', col: 'columna', go: 'Usar estos datos', nodata: 'No hay columnas con números suficientes en esta planilla.', miss: 'Seleccione las cuatro columnas, sin repetir.', rows: n => `${n} filas con datos.` },
};

// The inputs of a scenario, one column each: heading, how to read it and how to put it back.
function fields(k, h) {
  const t = h.t, unit = k === 'duzia' ? 'perdz' : 'perkg', plain = (q, label) => [label, s => s[q], (s, v) => { s[q] = v; }], F = [plain('price', `${t('price_' + k)} (${t(unit)})`), plain('birds', t('birds')), plain('op', `${t('op')} (${t('opu')})`)];
  if (['suinos', 'corte'].includes(k)) F.push(plain('buy', `${t('buy')} (${t('perhead')})`)); if (k === 'corte') F.push(plain('yield', `${t('yield')} (%)`));
  const extra = (q, label) => [label, s => s.x?.[q] ?? 0, (s, v) => { s.x = { bird: 0, lot: 0, day: 0, ...s.x, [q]: v }; }], weekly = ['kg', 'duzia', 'leite'].includes(k);
  if (['frango', 'kg', 'duzia'].includes(k)) F.push(extra('bird', `${t('x_bird')} (${t('perbird')})`)); F.push(extra('lot', `${t('x_lot')} (${h.CUR})`), extra('day', `${t(weekly ? 'x_week' : 'x_day')} (${t(weekly ? 'perweek' : 'perday')})`));
  if (h.weighed) F.push(...['min', 'max'].map(q => [`${t('range_w')}, ${t(q)} (kg)`, s => s[q] ?? null, (s, v) => { if (v === null) delete s[q]; else s[q] = v; }, true])); // may be left blank
  if (k === 'frango') F.push(...[...h.SOLD, ...h.WORK].map(q => [`${t(q.startsWith('x_') ? q : 'p_' + q)} (${t(q.startsWith('x_') ? 'perkgc' : 'perkg')})`, s => s.sale?.[q] ?? null, (s, v) => { if (s.sale && v !== null) s.sale = { ...s.sale, [q]: v }; }]));
  return F;
}
const near = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b))); // Excel keeps 15 digits

export function sheets(h) {
  const T = L[h.lang], k = h.key, t = h.t, F = fields(k, h), age = t(h.weekly ? 'age_w' : 'age_d'), S = h.R.map(r => r.s), many = Math.max(...S.map(s => (s.rows[0].length - 1) / 3)), cuts = h.R.some(r => h.division(r.s, 2)), at = v => v ?? '';
  const names = h.R.map((_, i) => h.title(i)), years = h.R.map(r => r.best ? h.yearly(r, h.gap, h.weekly) : null);
  const one = [[T.no, t('name'), ...F.map(f => f[0]), T.best, `${t('profit')} (${h.CUR})`, `${T.year} (${T.gap}: ${h.gap})`, `${T.yp} (${h.CUR})`], ...h.R.map((r, i) => [i + 1, names[i], ...F.map(f => f[1](r.s)), r.best?.age, r.best?.profit, years[i]?.best.age, years[i]?.best.profit])];
  const feed = [[T.no, t('phase'), t(h.weekly ? 'until_w' : 'until_d'), t('feedprice')], ...S.flatMap((s, i) => s.phases.map((p, z) => [i + 1, h.phaseName(p) ?? `${t('phase')} ${z + 1}`, p[0], p[1]]))];
  const data = [[T.no, h.colName(0), ...Array.from({ length: 3 * many }, (_, j) => h.colName(j % 3 + 1) + (many > 1 ? `, ${t('rep', { n: Math.floor(j / 3) + 1 })}` : ''))], ...S.flatMap((s, i) => s.rows.map(r => [i + 1, ...r]))];
  const res = [[T.no, t('name'), age, t('alive'), h.colName(1), h.colName(2), h.colName(3), ...['revenue', 'cost', 'profit'].map(q => `${t(q)} (${h.CUR})`), ...(cuts ? h.SOLD.map(q => `${t('p_' + q)} (${t('kgbird')})`) : [])], ...h.R.flatMap((r, i) => r.days.map(d => { const g = cuts && h.division(r.s, d.made); return [i + 1, names[i], d.age, d.alive, d.made, d.feed, d.mort, d.revenue, d.cost, d.profit, ...(g ? h.SOLD.map(q => g[q] / 1000) : [])]; }))];
  const letters = [...'abcdfgh'], curve = [[T.no, t('series'), t('model'), 'R²', T.left, T.eq, T.par], ...h.R.flatMap((r, i) => ['w', 'f', 'm'].map((c, j) => { const q = r.c[c], m = h.CURVES[q.best.id], p = m ? q.best.p : h.toSheet(q.best); return [i + 1, t(['h_' + h.eggs, 'h_f', 'h_m'][j]), h.curveName(q), q.best.r2, (r.s.out ?? []).filter(z => (z[1] - 1) % 3 === j).length, m ? m[3] : 'y = (ax³ + bx² + cx + d) / ' + ['(x + f)', '(x² + fx + g)', '(x³ + fx² + gx + h)'][p.length - 5], ...p.map((v, z) => m ? v : v)]; }))];
  curve[0].push(...Array.from({ length: Math.max(...curve.map(r => r.length)) - 7 }, () => ''));
  const text = JSON.stringify(h.state), parts = []; for (let i = 0; i < text.length; i += CHUNK) parts.push([text.slice(i, i + CHUNK)]);
  return [one, feed, data, res, curve].map((rows, i) => ({ name: T.sheets[i], rows: rows.map(r => r.map(at)) })).concat({ name: KEEP, rows: [[T.note], ...parts], heads: [0] });
}
export function save(h) { const a = document.createElement('a'); a.href = URL.createObjectURL(write(sheets(h))); a.download = `ppo-${h.program}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }

// A file saved by the site: the state kept as text, with what was changed in the first three sheets.
export async function restore(book, h) {
  const own = book.at(-1); if (own?.name !== KEEP || book.length !== 6) return null;
  let o; try { o = JSON.parse((await own.rows()).slice(1).map(r => r[0]).join('')); } catch { return null; }
  const k = Object.keys(o.sc)[0], list = o.sc[k], F = fields(k, { ...h, weighed: ['frango', 'suinos', 'corte'].includes(k) }), [one, feed, data] = await Promise.all(book.slice(0, 3).map(s => s.rows())), num = v => typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? h.number(v) : null;
  return { o, k, list, example: (i, e) => { // e: the scenario as it was, with the data of the example when it had none of its own
    const s = { ...e }, row = one.find((r, z) => z && r[0] === i + 1); if (row) { const n = String(row[1] ?? '').trim(); if (n && n !== e.shown) s.name = n; F.forEach((f, j) => { const v = num(row[j + 2]), was = f[1](e); if (Number.isNaN(v) || near(v, was) || (v === null && !f[3])) return; f[2](s, v); }); }
    const P = feed.filter((r, z) => z && r[0] === i + 1).map(r => [num(r[2]), num(r[3])]); if (P.length && P.every(p => Number.isInteger(p[0]) && p[1] > 0)) { const old = e.phases; if (P.length !== old.length || P.some((p, z) => !near(p[0], old[z][0]) || !near(p[1], old[z][1]))) s.phases = P.map((p, z) => [...p, P.length === old.length ? old[z][2] : null]); }
    const w = e.rows[0].length, D = data.filter((r, z) => z && r[0] === i + 1 && num(r[1]) !== null).map(r => Array.from({ length: w }, (_, z) => num(r[z + 1]))); if (D.length && D.every(r => r.every(v => !Number.isNaN(v))) && (D.length !== e.rows.length || D.some((r, z) => r.some((v, c) => !near(v, e.rows[z][c]))))) { s.rows = D.sort((a, b) => a[0] - b[0]); s.own = true; }
    return s;
  } };
}

/* any other sheet: the person says which column is which */
const GUESS = [/^(dia|day|d[ií]a|idade|age|edad|semana|week|sem)/i, /peso|weight|ovo|egg|huevo|leite|milk|leche|^pv|^bw|^kg/i, /ra[cç][aã]o|consumo|feed|intake|alimento|mat[eé]ria seca|dry matter|materia seca|dmi|^cr\b/i, /mort|descarte|cull|viab/i];
export async function open(file, h) {
  const book = await read(file, s => h.number(s)), back = await restore(book, h);
  if (back) { const base = h.examples(back.k), { o, k, list } = back; o.sc = { [k]: list.map((q, i) => back.example(i, { ...base(q), ...q, rows: q.own ? q.rows : base(q).rows })) }; if (h.restore(o)) return; throw Error('state'); }
  await choose(book, h);
}
// What a link gave (js/link.js) goes through the same choice of columns. link: { url, rows, dated, dec, again, old: the columns in use, when the link is being changed }
export const fromLink = (link, h) => choose([{ name: '', rows: async () => link.rows }], h, link);
async function choose(book, h, link) {
  const T = L[h.lang], W = link && WORDS[h.lang], esc = h.esc; let i = 0, from = link?.old?.from ?? h.date ?? ''; for (let z = 0; z < Math.min(book.length, 30); z++) if (columns(await book[z].rows()).length > 3) { i = z; break; }
  let box = document.querySelector('#filebox'); if (!box) { box = document.createElement('dialog'); box.id = 'filebox'; box.className = 'guide mkbox'; box.setAttribute('aria-labelledby', 'fb-t'); document.body.append(box); box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) box.close(); }); }
  let rows, cols, sel;
  const names = [0, 1, 2, 3].map(h.colName), load = async () => { rows = await book[i].rows(); cols = columns(rows); const free = cols.slice(); sel = GUESS.map(re => { const z = free.findIndex(c => re.test(c.name)); return z < 0 ? null : free.splice(z, 1)[0].i; }); if (cols.length > 3 && sel.filter(v => v !== null).length < 2) sel = cols.slice(0, 4).map(c => c.i); if (link && sel[0] === null) sel[0] = link.dated.find(c => !sel.includes(c)) ?? null; if (link?.old) { const was = link.old.cols.map(c => place(rows, c)); if (!was.includes(-1)) sel = was; } };
  const aged = () => !!link?.dated.includes(sel[0]), feed = () => ({ url: link.url, dec: link.dec, cols: sel.map(c => ({ i: c, head: (cols.find(q => q.i === c)?.name ?? '').slice(0, 200) })), ...(aged() ? { from } : {}) });
  const got = () => link ? (() => { try { return rowsFor(feed(), { rows, dated: link.dated }, h.weekly, h.max).rows; } catch { return []; } })() : rows.filter(r => typeof r[sel[0]] === 'number').map(r => sel.map(c => typeof r[c] === 'number' ? r[c] : null)), good = () => sel.every(v => v !== null) && new Set(sel).size === 4;
  const draw = () => {
    const D = good() ? got() : [], say = cols.length < 4 ? T.nodata : !good() ? T.miss : aged() && !from ? '' : T.rows(D.length), extra = W ? `${link.dec === null ? '' : `<div><label class="lab" for="fb-dec">${W.dec}</label><select id="fb-dec">${[[',', W.comma], ['.', W.point]].map(([v, n]) => `<option value="${v}"${v === link.dec ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`}${aged() ? `<div><label class="lab" for="fb-from">${W.from}</label><div class="box"><input type="date" id="fb-from" value="${from}" min="2000-01-01" max="2099-12-31" aria-describedby="fb-fh"></div><p class="hint" id="fb-fh">${W.fromh}</p></div>` : ''}` : '';
    box.innerHTML = `<form novalidate><div class="g-head"><h2 id="fb-t">${W ? W.h : T.h}</h2><button type="button" class="g-x" data-close aria-label="${h.t('cancel')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div><div class="g-body"><p class="small">${T.d}${W ? ` ${W.cum} ${W.cold}` : ''}</p>
      <div class="mk-in fb-in">${book.length > 1 ? `<div class="fb-all"><label class="lab" for="fb-s">${T.sheet}</label><select id="fb-s">${book.map((s, z) => `<option value="${z}"${z === i ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>` : ''}${names.map((n, j) => `<div><label class="lab" for="fb-${j}">${n}</label><select id="fb-${j}" data-j="${j}"><option value="">${T.none}</option>${cols.map(c => `<option value="${c.i}"${c.i === sel[j] ? ' selected' : ''}>${esc(c.name ? `${c.letter}: ${c.name}` : `${T.col} ${c.letter}`)}</option>`).join('')}</select></div>`).join('')}${extra}</div>
      <p class="hint" role="status">${say}</p>${D.length ? `<div class="scroll"><table class="t"><thead><tr>${names.map(n => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${D.slice(0, 5).map(r => `<tr>${r.map(v => `<td>${typeof v === 'number' ? h.field(v) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}</div>
      <div class="mk-foot"><button type="button" class="btn ghost" data-close>${h.t('cancel')}</button>${D.length ? `<button type="submit" class="btn">${T.go}</button>` : ''}</div></form>`;
  };
  await load(); draw();
  box.onchange = async e => { const id = e.target.id; if (id === 'fb-s') { i = +e.target.value; await load(); } else if (id === 'fb-from') from = e.target.value; else if (id === 'fb-dec') { const was = sel; Object.assign(link, link.again(e.target.value)); await load(); sel = sel.map((c, j) => was[j] !== null && cols.some(q => q.i === was[j]) ? was[j] : c); } else sel[+e.target.dataset.j] = e.target.value === '' ? null : +e.target.value; draw(); box.querySelector('#' + id)?.focus(); };
  box.onsubmit = e => { e.preventDefault(); const D = got(), f = link && feed(); box.close(); h.take(D, f); }; box.showModal();
}
