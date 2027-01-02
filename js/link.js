// Data read from a link, again and again: a Google Sheet, or the address of any system that gives CSV or JSON. The same file in PPO and PPFM: a correction in one goes to the other.
// No page here (tests/test_link.mjs runs it in Node). The link stays in the browser of the person and is asked for directly, without cookies.
export const WORDS = {
  pt: {
    open: 'Receber dados de um link', h: 'Dados em tempo real', lead: 'Informe o link da planilha ou do sistema em que as medidas da avaliação são registradas. A leitura é feita ao abrir a página e, enquanto a página estiver visível, a cada minuto. Com medidas novas, as curvas e os resultados são recalculados.',
    url: 'Link', go: 'Ler o link', wait: 'Lendo…', cancel: 'Cancelar', formats: 'Links aceitos',
    list: ['Planilha Google: em Compartilhar, selecione “Qualquer pessoa com o link”. Para ler outra aba, abra a aba e copie o link da barra de endereço. As respostas de um formulário Google também são aceitas.', 'Balança, sensor ou sistema de gestão: link https que forneça os dados em CSV ou JSON e permita a leitura por outros sites (CORS). Consulte o fornecedor.', 'O link deve trazer todas as medidas da avaliação, e não somente a última.'],
    err: { url: 'Informe um link completo, iniciado por https://.', denied: 'A planilha não está acessível. Em Compartilhar, selecione “Qualquer pessoa com o link”.', html: 'O link abre uma página, e não os dados. Informe um link que forneça CSV ou JSON.', empty: 'Não há colunas com números suficientes neste link.', net: 'Não foi possível ler o link. Verifique a conexão e se o sistema permite a leitura por outros sites (CORS).', cols: 'As colunas escolhidas não foram encontradas no link. Clique em Alterar para escolher novamente.' },
    dec: 'Casas decimais', comma: 'Vírgula (1.000,5)', point: 'Ponto (1,000.5)', cold: 'As colunas escolhidas são lidas novamente a cada minuto.', from: 'Data de início (idade zero)', fromh: 'A coluna da idade traz datas. A idade é contada a partir desta data.', cum: 'Os valores devem ser acumulados, como na tabela.',
    on: 'Dados recebidos do link.', last: t => `Última leitura: ${t}.`, never: 'Ainda sem leitura.', now: 'Ler agora', change: 'Alterar', stop: 'Desativar', stopped: 'Link desativado. Os dados permanecem na tabela.', left: 'Link desativado.', same: 'Leitura concluída. Nenhuma medida nova.', fresh: 'Leitura concluída. Dados atualizados.', started: n => `Link em uso: ${n} linhas lidas.`,
    lock: 'A tabela é atualizada pelo link. Para alterar os valores, desative o link.', mean: { hour: 'Há muitas leituras: a tabela traz a média de cada hora.', day: 'Há muitas leituras: a tabela traz a média de cada dia.', week: 'Há muitas leituras: a tabela traz a média de cada semana.', x: 'Há muitas leituras: a tabela traz a média de cada idade.' },
  },
  en: {
    open: 'Receive data from a link', h: 'Real-time data', lead: 'Enter the link of the sheet or system where the measurements are recorded. It is read when the page opens and every minute while the page is visible. With new measurements, the curves and results are recalculated.',
    url: 'Link', go: 'Read the link', wait: 'Reading…', cancel: 'Cancel', formats: 'Accepted links',
    list: ['Google Sheet: under Share, select “Anyone with the link”. To read another tab, open it and copy the link from the address bar. The answers of a Google Form are accepted too.', 'Scale, sensor or management system: an https link that gives the data as CSV or JSON and may be read by other sites (CORS). Ask the supplier.', 'The link must give all the measurements, not only the latest one.'],
    err: { url: 'Enter a complete link, starting with https://.', denied: 'The sheet cannot be accessed. Under Share, select “Anyone with the link”.', html: 'The link opens a page, not the data. Enter a link that gives CSV or JSON.', empty: 'There are no columns with enough numbers in this link.', net: 'The link could not be read. Check the connection and whether the system may be read by other sites (CORS).', cols: 'The chosen columns were not found in the link. Click Change to choose them again.' },
    dec: 'Decimal mark', comma: 'Comma (1.000,5)', point: 'Point (1,000.5)', cold: 'The chosen columns are read again every minute.', from: 'Start date (age zero)', fromh: 'The age column holds dates. The age is counted from this date.', cum: 'The values must be cumulative, as in the table.',
    on: 'Data received from the link.', last: t => `Last reading: ${t}.`, never: 'Not read yet.', now: 'Read now', change: 'Change', stop: 'Turn off', stopped: 'Link turned off. The data stay in the table.', left: 'Link turned off.', same: 'Reading complete. No new measurements.', fresh: 'Reading complete. Data updated.', started: n => `Link in use: ${n} rows read.`,
    lock: 'The table is updated by the link. To change the values, turn off the link.', mean: { hour: 'There are many readings: the table has the mean of each hour.', day: 'There are many readings: the table has the mean of each day.', week: 'There are many readings: the table has the mean of each week.', x: 'There are many readings: the table has the mean of each age.' },
  },
  es: {
    open: 'Recibir datos de un enlace', h: 'Datos en tiempo real', lead: 'Indique el enlace de la planilla o del sistema donde se registran las medidas de la evaluación. La lectura se hace al abrir la página y, mientras la página esté visible, cada minuto. Con medidas nuevas, las curvas y los resultados se recalculan.',
    url: 'Enlace', go: 'Leer el enlace', wait: 'Leyendo…', cancel: 'Cancelar', formats: 'Enlaces aceptados',
    list: ['Hoja de cálculo de Google: en Compartir, seleccione “Cualquier persona con el enlace”. Para leer otra hoja, ábrala y copie el enlace de la barra de direcciones. También se aceptan las respuestas de un formulario de Google.', 'Balanza, sensor o sistema de gestión: enlace https que entregue los datos en CSV o JSON y permita la lectura desde otros sitios (CORS). Consulte al proveedor.', 'El enlace debe traer todas las medidas de la evaluación, y no solo la última.'],
    err: { url: 'Indique un enlace completo, que comience con https://.', denied: 'No es posible acceder a la planilla. En Compartir, seleccione “Cualquier persona con el enlace”.', html: 'El enlace abre una página, y no los datos. Indique un enlace que entregue CSV o JSON.', empty: 'No hay columnas con números suficientes en este enlace.', net: 'No fue posible leer el enlace. Verifique la conexión y si el sistema permite la lectura desde otros sitios (CORS).', cols: 'Las columnas elegidas no se encontraron en el enlace. Haga clic en Cambiar para elegirlas de nuevo.' },
    dec: 'Decimales', comma: 'Coma (1.000,5)', point: 'Punto (1,000.5)', cold: 'Las columnas elegidas se leen de nuevo cada minuto.', from: 'Fecha de inicio (edad cero)', fromh: 'La columna de la edad trae fechas. La edad se cuenta a partir de esta fecha.', cum: 'Los valores deben ser acumulados, como en la tabla.',
    on: 'Datos recibidos del enlace.', last: t => `Última lectura: ${t}.`, never: 'Aún sin lectura.', now: 'Leer ahora', change: 'Cambiar', stop: 'Desactivar', stopped: 'Enlace desactivado. Los datos permanecen en la tabla.', left: 'Enlace desactivado.', same: 'Lectura concluida. Ninguna medida nueva.', fresh: 'Lectura concluida. Datos actualizados.', started: n => `Enlace en uso: ${n} filas leídas.`,
    lock: 'La tabla se actualiza con el enlace. Para modificar los valores, desactive el enlace.', mean: { hour: 'Hay muchas lecturas: la tabla trae la media de cada hora.', day: 'Hay muchas lecturas: la tabla trae la media de cada día.', week: 'Hay muchas lecturas: la tabla trae la media de cada semana.', x: 'Hay muchas lecturas: la tabla trae la media de cada edad.' },
  },
};

// A Google Sheet's address, as copied from the browser, becomes the one that gives its data; any other is read as it is. null: not an address that can be read.
export function address(text) {
  let u; try { u = new URL(String(text).trim()); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const gid = /[#&?]gid=(\d+)/.exec(u.href)?.[1];
  if (u.hostname === 'docs.google.com') {
    const pub = /^\/spreadsheets\/(?:u\/\d+\/)?d\/e\/([\w-]+)/.exec(u.pathname), own = /^\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]{20,})/.exec(u.pathname);
    if (pub) return { kind: 'text', url: `https://docs.google.com/spreadsheets/d/e/${pub[1]}/pub?output=csv${gid ? `&single=true&gid=${gid}` : ''}` };
    if (own) return { kind: 'google', url: `https://docs.google.com/spreadsheets/d/${own[1]}/gviz/tq?tqx=out:json${gid ? `&gid=${gid}` : ''}` }; // figures as they are, whatever the way the sheet shows them
  }
  return { kind: 'text', url: u.href };
}

/* text -> cells */
const ROWS = 50000, COLS = 60, isObj = x => !!x && typeof x === 'object' && !Array.isArray(x), plain = x => x === null || typeof x !== 'object';
const leaf = v => typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' ? v.trim().slice(0, 200) : '';
function flat(o, pre = '', out = {}) { for (const [k, v] of Object.entries(o)) { if (isObj(v)) { if (!pre) flat(v, k + '.', out); } else if (!Array.isArray(v)) out[pre + k] = leaf(v); } return out; }
function tables(j, deep = 0, out = []) { // every table in the answer: lists of records or of rows, and columns side by side ({ time: [...], weight: [...] })
  if (Array.isArray(j)) { if (j.some(x => isObj(x) || Array.isArray(x))) out.push({ n: j.length, rows: () => listRows(j) }); return out; }
  if (!isObj(j) || deep > 3) return out;
  const cols = Object.entries(j).filter(([, v]) => Array.isArray(v) && v.length > 2 && v.every(plain)), n = cols.map(([, v]) => v.length).sort((a, b) => cols.filter(c => c[1].length === b).length - cols.filter(c => c[1].length === a).length)[0], side = cols.filter(([, v]) => v.length === n).slice(0, COLS);
  if (side.length > 1) out.push({ n, rows: () => [side.map(c => c[0]), ...Array.from({ length: Math.min(n, ROWS) }, (_, i) => side.map(c => leaf(c[1][i])))] });
  for (const v of Object.values(j)) tables(v, deep + 1, out);
  return out;
}
function listRows(list) {
  list = list.slice(0, ROWS); if (Array.isArray(list[0])) return list.map(r => Array.isArray(r) ? r.slice(0, COLS).map(leaf) : []);
  const recs = list.filter(isObj).map(x => flat(x)), keys = [...new Set(recs.flatMap(Object.keys))].slice(0, COLS);
  return [keys, ...recs.map(r => keys.map(k => r[k] ?? ''))];
}
function jsonRows(j) {
  const best = tables(j).sort((a, b) => b.n - a.n)[0]; if (best) return best.rows();
  if (!isObj(j)) return []; const e = Object.entries(j), recs = e.filter(([, v]) => isObj(v) && !Object.values(v).some(isObj)); // { "2027-01-05": 312, ... } or { "2027-01-05": { "weight": 312 }, ... }, perhaps inside another name
  if (recs.length > 1) return listRows(recs.map(([k, v]) => ({ key: k, ...v })));
  if (recs.length === 1 && e.length - recs.length < 3) return jsonRows(recs[0][1]);
  return [['', ''], ...e.filter(([, v]) => plain(v)).map(([k, v]) => [k, leaf(v)])];
}
function csvRows(text) {
  const s = text.replace(/^\ufeff/, ''), first = s.slice(0, 1e5).split(/\r?\n/).filter(l => l.trim()).slice(0, 20), many = c => first.filter(l => l.includes(c)).length > first.length / 2, sep = ['\t', ';', ','].find(many) ?? ',';
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length && rows.length < ROWS; i++) { const c = s[i]; if (q) { if (c !== '"') f += c; else if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else if (c === '"' && !f.trim()) { q = true; f = ''; } else if (c === sep) { row.push(f.trim()); f = ''; } else if (c === '\n') { row.push(f.trim()); rows.push(row.slice(0, COLS)); row = []; f = ''; } else if (c !== '\r') f += c; }
  if (f.trim() || row.length) { row.push(f.trim()); rows.push(row.slice(0, COLS)); }
  return rows.filter(r => r.some(c => c !== ''));
}
// A cell as a figure: dec, the decimal mark of the text. What does not follow it is no figure: better none than a thousand times less.
export function figure(v, dec) {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').replace(/\u2212/g, '-').replace(/\s*(kg|g|mg|t|l|ml|cm|mm|m|%)\.?$/i, '').replace(/[\s\u00a0\u202f]/g, ''); if (!s) return NaN;
  const t = dec === ',' ? '\\.' : ',', d = dec === ',' ? ',' : '\\.';
  return new RegExp(`^[+-]?(\\d+|\\d{1,3}(${t}\\d{3})+)?(${d}\\d+)?(e[+-]?\\d+)?$`, 'i').test(s) && /^[+-]?[.,]?\d/.test(s) ? Number(s.replace(new RegExp(t, 'g'), '').replace(dec, '.')) : NaN;
}
export function decimalOf(cells, home) { // the mark the text uses; home: that of the page's language, when the text does not tell (12.400)
  const s = cells.filter(c => typeof c === 'string' && /^[+-]?[\d.,\s]+([a-z]{1,2}|%)?$/i.test(c.trim())).map(c => c.replace(/[^\d.,]/g, '')).filter(c => /^\d*[.,]?\d+$|^\d{1,3}([.,]\d{3})+([.,]\d+)?$/.test(c)); // no dates
  for (const x of s) { const c = x.lastIndexOf(','), p = x.lastIndexOf('.'); if (c >= 0 && p >= 0) return c > p ? ',' : '.'; }
  for (const x of s) { if (/,\d{3},|\.\d{3}\./.test(x)) return x.includes(',') ? '.' : ','; const m = /([.,])(\d+)$/.exec(x); if (m && (m[2].length !== 3 || /^0?[.,]/.test(x))) return m[1]; }
  return home;
}

/* dates and times -> days, as Excel counts them, in the time of this computer */
const DAY = 864e5, ZERO = Date.UTC(1899, 11, 30), TIME = '(?:[T ,]+(\\d{1,2}):(\\d{2})(?::(\\d{2})(?:[.,]\\d+)?)?\\s*([ap]\\.?m\\.?)?\\s*(Z|[+-]\\d{2}:?\\d{2})?)?', ISO = new RegExp(`^(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})${TIME}$`, 'i'), LOCAL = new RegExp(`^(\\d{1,2})([-/.])(\\d{1,2})\\2(\\d{4}|\\d{2})${TIME}$`, 'i'), GOOGLE = /^Date\((\d{4}),(\d+),(\d+)(?:,(\d+),(\d+),(\d+)(?:,\d+)?)?\)$/;
const wall = t => t - new Date(t).getTimezoneOffset() * 6e4;
function stamp(s) { // -> { y, m, d } or, when the order of day and month is not known, { y, a, b }; h: the time, as a fraction of the day
  let q = GOOGLE.exec(s); if (q) return { y: +q[1], m: +q[2] + 1, d: +q[3], h: ((+q[4] || 0) + (+q[5] || 0) / 60 + (+q[6] || 0) / 3600) / 24 };
  const time = (h, n, c, pm) => { if (h === undefined) return 0; h = +h; if (pm) h = h % 12 + (/p/i.test(pm) ? 12 : 0); return h < 24 && n < 60 && !(c >= 60) ? (h + n / 60 + (+c || 0) / 3600) / 24 : NaN; };
  if ((q = ISO.exec(s))) return { y: +q[1], m: +q[2], d: +q[3], h: time(q[4], q[5], q[6], q[7]), z: q[8] };
  if ((q = LOCAL.exec(s))) return { a: +q[1], b: +q[3], y: +q[4] + (q[4].length === 2 ? 2000 : 0), h: time(q[5], q[6], q[7], q[8]), z: q[9] };
  return null;
}
function serial(q, first) { // first: the month comes first
  const [m, d] = q.m ? [q.m, q.d] : first ? [q.a, q.b] : [q.b, q.a], t = new Date(Date.UTC(q.y, m - 1, d)); if (t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d || !(q.h >= 0)) return null;
  let v = +t + q.h * DAY; if (q.z) { const o = /^([+-])(\d\d):?(\d\d)$/.exec(q.z); v = wall(v - (o ? (o[1] === '-' ? -1 : 1) * (+o[2] * 60 + +o[3]) * 6e4 : 0)); }
  return +((v - ZERO) / DAY).toFixed(6);
}
// A column of dates, whole from its first one on, becomes numbers. One day above 12 tells the order of day and month of all the others; us: month first when nothing tells. false: it is not one.
function dateColumn(rows, c, us) {
  const from = rows.findIndex(r => r[c] !== '' && r[c] !== undefined && typeof r[c] === 'string' && stamp(r[c]));
  if (from >= 0) {
    const I = rows.flatMap((r, i) => i >= from && r[c] !== '' && r[c] !== undefined ? [i] : []), L = I.map(i => typeof rows[i][c] === 'string' ? stamp(rows[i][c]) : null); if (L.length < 3 || L.includes(null)) return false;
    const first = L.some(q => q.b > 12) || (us && !L.some(q => q.a > 12)), V = L.map(q => serial(q, first)); if (V.includes(null)) return false; I.forEach((i, k) => { rows[i][c] = V[k]; }); return true;
  }
  const I = rows.flatMap((r, i) => typeof r[c] === 'number' ? [i] : []), all = (a, b) => I.length > 2 && I.every(i => rows[i][c] >= a && rows[i][c] <= b), s = all(1.2e9, 2.6e9) ? 1e3 : all(1.2e12, 2.6e12) ? 1 : 0; // the clock of computers: seconds or thousandths since 1970
  if (s) for (const i of I) rows[i][c] = +((wall(rows[i][c] * s) - ZERO) / DAY).toFixed(6);
  return s > 0;
}

// -> { rows, dated, dec }: cells as numbers or text; dated: the columns of dates, now in days; dec: the decimal mark the text was read with, null when the figures came as figures.
// Throws 'html', 'denied' or 'empty'.
export function parse(text, kind, home, dec) {
  const s = String(text).trim(); let rows, mark = null;
  if (kind === 'google') {
    let j; try { j = JSON.parse(s.slice(s.indexOf('(') + 1, s.lastIndexOf(')'))); } catch { throw Error('denied'); } if (j.status === 'error' || !j.table) throw Error('denied');
    rows = [j.table.cols.map(c => String(c?.label ?? '').trim()), ...j.table.rows.slice(0, ROWS).map(r => j.table.cols.map((_, i) => leaf(r.c?.[i]?.v)))].map(r => r.slice(0, COLS));
  } else if (/^[[{]/.test(s)) { let j; try { j = JSON.parse(s); } catch { throw Error('empty'); } rows = jsonRows(j); }
  else if (/^<(!doctype|html|\?xml)/i.test(s)) throw Error('html');
  else { rows = csvRows(s); mark = dec ?? decimalOf(rows.flat(), home); }
  const w = rows.reduce((a, r) => Math.max(a, r.length), 0), dated = []; if (!w) throw Error('empty');
  for (let c = 0; c < w; c++) if (dateColumn(rows, c, home === '.')) dated.push(c);
  return { rows: rows.map(r => Array.from({ length: w }, (_, c) => { const v = r[c] ?? ''; if (typeof v !== 'string') return v; const n = figure(v, mark ?? '.'); return Number.isNaN(n) ? v : n; })), dated, dec: mark };
}
// Reads the link. Throws 'url', 'net' too. again(dec): the same answer with another decimal mark.
export async function read(link, home, dec) {
  const a = address(link); if (!a) throw Error('url'); let text;
  try { const r = await fetch(a.url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error(r.status); text = await r.text(); } catch (e) { console.warn(e); throw Error(a.kind === 'google' && navigator.onLine !== false ? 'denied' : 'net'); }
  return { ...parse(text, a.kind, home, dec), again: d => parse(text, a.kind, home, d) };
}
export const why = e => Object.hasOwn(WORDS.pt.err, e.message) ? e.message : 'net';

/* the columns chosen before */
const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
// Where a column is now: by its title, so that another one put in between does not change what is read. -1: it is gone. col: { i, head }
export function place(rows, col) {
  const top = rows.slice(0, 20), at = i => top.some(r => norm(r[i]) === norm(col.head)); if (!col.head) return col.i < (rows[0]?.length ?? 0) ? col.i : -1; if (at(col.i)) return col.i;
  for (const r of top) { const i = r.findIndex(c => norm(c) === norm(col.head)); if (i >= 0) return i; } return -1;
}
export const okCol = c => isObj(c) && Number.isInteger(c.i) && c.i >= 0 && c.i < COLS && typeof c.head === 'string' && c.head.length <= 200;
export const okFeed = f => isObj(f) && typeof f.url === 'string' && f.url.length <= 2000 && !!address(f.url) && [null, '.', ','].includes(f.dec ?? null);

// More rows than the table takes: the mean of each hour, day or week of a column of dates (in days), the smallest that fits, or of each equal age. -> { rows, mean }
export function thin(rows, max, days) {
  if (rows.length <= max) return { rows, mean: null };
  for (const [k, step] of days ? [['hour', 1 / 24], ['day', 1], ['week', 7]] : [['x', 0]]) {
    const G = new Map(); for (const r of rows) { const g = step ? Math.floor(r[0] / step + 1e-6) : r[0]; G.has(g) ? G.get(g).push(r) : G.set(g, [r]); } if (G.size > max || G.size === rows.length) continue;
    return { mean: k, rows: [...G.values()].map(L => L[0].map((_, c) => { const V = L.map(r => r[c]).filter(v => typeof v === 'number'); return V.length ? +(V.reduce((a, b) => a + b, 0) / V.length).toPrecision(12) : null; })) };
  }
  return { rows, mean: null };
}
