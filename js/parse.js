// "1.234,5", "1,234.5", "0,6" and "0.6" are all accepted. In English (en), "1,234" is one thousand and so on; in Portuguese and Spanish it is 1.234.
const THOUSANDS = /^[+-]?[1-9]\d{0,2}(,\d{3})+$/;
export function number(s, en = false) {
  s = String(s).trim().replace(/[\s\u00a0]/g, '').replace('−', '-'); if (!s) return NaN;
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = s.split(',').length === 2 && !(en && THOUSANDS.test(s)) ? s.replace(',', '.') : s.replace(/,/g, '');
  return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN;
}
// Amounts of money, which people write with the thousands grouped: "10.000" is ten thousand in Portuguese and Spanish, where number() would read ten.
export const amount = (s, en = false) => !en && /^\s*[1-9]\d{0,2}(\.\d{3})+(,\d+)?\s*$/.test(s) ? number(String(s).replace(/\./g, '')) : number(s, en);
// Pasted text -> rows of cells. Columns are split by tab, then semicolon, then spaces, then comma.
export function cells(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim()), all = re => lines.filter(l => re.test(l.trim())).length > lines.length / 2;
  const sep = all(/\t/) ? '\t' : all(/;/) ? ';' : all(/^\S+\s+\S+$/) ? /\s+/ : all(/^[^,]+,[^,]+$/) && !all(/^-?\d+,\d+$/) ? ',' : all(/^-?\d+,\d+$/) && lines.length > 1 ? null : '\t';
  return lines.map(l => sep === null ? [l.trim()] : (sep === '\t' ? l : l.trim()).split(sep).map(c => c.trim())); // a tab at the start is an empty first cell, as in merged ages
}
// Whole quantities, such as 100.000 or 100,000 birds: separators only group the digits.
export const whole = s => { const v = String(s).trim().replace(/[\s\u00a0.,]/g, ''); return /^\d+$/.test(v) ? Number(v) : NaN; };
// A cell typed in one language, written for another: "2,50" <-> "2.50". The value never changes.
export function rewrite(s, from, to) {
  const v = number(s, from), marks = s.match(/[.,]/g)?.length ?? 0, mark = to ? '.' : ',';
  if (from === to || !marks || Number.isNaN(v)) return s;
  return marks === 1 && !(from && THOUSANDS.test(s.trim())) ? s.replace(/[.,]/, mark) : String(v).replace('.', mark);
}
// Cells pasted into the English page from a sheet with decimal commas: one "0,6" shows that "1,234" beside it is 1.234 too.
export const pasted = (g, en) => en && g.flat().some(c => /^[+-]?\d+,\d+$/.test(c) && !THOUSANDS.test(c)) ? g.map(r => r.map(c => rewrite(c, false, true))) : g;

// Pasted cells -> { g, cols, grow }: the rows without their headings, the column of the table where each one goes and whether they may add repetitions. In the table the repetitions lie side by
// side: age, then weight, feed and mortality of the first, of the second and so on. The headings tell the other two arrangements apart: a column that
// names the box, pen or animal (day, box, weight, feed, mortality), and the repetitions of each series together (weight 1, weight 2, feed 1, feed 2).
const ID = /^(rep|repeti[cç][aã]o|repetici[oó]n|repetition|replicate|r[eé]plica|box|boxe|baia|parcela|pen|plot|corral|lote|flock|batch|animal|ave|bird|vaca|cow|id)(n[ºo]?)?$/i;
const base = h => h.toLowerCase().replace(/\(.*?\)|[^\p{L}]/gu, ' ').split(' ').filter(w => w.length > 1).join(''); // "Peso R1 (kg)" and "Peso 2" are the same series
export function arrange(g, c0) {
  let head = null; while (g.length > 1 && g[0].every(c => !Number.isFinite(number(c)))) { head = g[0]; g = g.slice(1); }
  const k = head && c0 === 0 ? head.slice(0, 2).findIndex(c => ID.test(c.replace(/[^\p{L}]/gu, ''))) : -1;
  if (k >= 0) {
    const ids = [], count = {}, out = new Map(); let id = '', age = ''; // merged cells arrive empty after the first one
    for (const r of g) {
      const [a, ...v] = r.filter((_, j) => j !== k); id = r[k] || id; age = a || age; if (!ids.includes(id)) ids.push(id);
      const i = ids.indexOf(id), key = `${age}|${count[i + '|' + age] = (count[i + '|' + age] ?? 0) + 1}`; if (!out.has(key)) out.set(key, [age]); [0, 1, 2].forEach(j => { out.get(key)[1 + 3 * i + j] = v[j] ?? ''; });
    }
    const w = 1 + 3 * ids.length; return { g: [...out.values()].map(r => Array.from({ length: w }, (_, j) => r[j] ?? '')), cols: Array.from({ length: w }, (_, j) => j), grow: true };
  }
  let n = Math.max(...g.map(r => r.findLastIndex(c => c) + 1)); const first = c0 === 0 ? 1 : 0, names = head?.slice(first, n).map(base) ?? [], runs = names.reduce((a, h) => { if (h === a.at(-1)?.[0]) a.at(-1)[1]++; else a.push([h, 1]); return a; }, []), size = runs[0]?.[1], to = c0 + first;
  if (size > 1 && names.every(Boolean) && runs.every(r => r[1] === size) && new Set(runs.map(r => r[0])).size === runs.length && (to - 1) % 3 + runs.length <= 3) return { g, cols: [...(first ? [0] : []), ...names.map((_, j) => to + 3 * (j % size) + Math.floor(j / size))], grow: true };
  if (c0 === 0 && n > 4) { n = 1 + 3 * Math.floor((n - 1) / 3); if (names.every(Boolean) && names.length) while (n > 4 && [1, 2, 3].some(j => names[n - 1 - j] !== names[3 - j])) n -= 3; } // other columns of the sheet, such as feed conversion, are not a repetition
  return { g, cols: Array.from({ length: n }, (_, j) => c0 + j), grow: c0 === 0 || ((c0 - 1) % 3 === 0 && n % 3 === 0) };
}
