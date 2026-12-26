// "1.234,5", "1,234.5", "0,6" and "0.6" are all accepted. In English (en), "1,234" is one thousand and so on; in Portuguese and Spanish it is 1.234.
const THOUSANDS = /^[+-]?[1-9]\d{0,2}(,\d{3})+$/;
export function number(s, en = false) {
  s = String(s).trim().replace(/[\s\u00a0]/g, '').replace('−', '-'); if (!s) return NaN;
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = s.split(',').length === 2 && !(en && THOUSANDS.test(s)) ? s.replace(',', '.') : s.replace(/,/g, '');
  return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN;
}
// Pasted text -> rows of cells. Columns are split by tab, then semicolon, then spaces, then comma.
export function cells(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim()), all = re => lines.filter(l => re.test(l.trim())).length > lines.length / 2;
  const sep = all(/\t/) ? '\t' : all(/;/) ? ';' : all(/^\S+\s+\S+$/) ? /\s+/ : all(/^[^,]+,[^,]+$/) && !all(/^-?\d+,\d+$/) ? ',' : all(/^-?\d+,\d+$/) && lines.length > 1 ? null : '\t';
  return lines.map(l => sep === null ? [l.trim()] : l.trim().split(sep).map(c => c.trim()));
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
