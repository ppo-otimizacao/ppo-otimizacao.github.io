// "1.234,5", "1,234.5", "0,6" and "0.6" are all accepted.
export function number(s) {
  s = String(s).trim().replace(/[\s\u00a0]/g, '').replace('−', '-'); if (!s) return NaN;
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = s.split(',').length === 2 ? s.replace(',', '.') : s.replace(/,/g, '');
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
