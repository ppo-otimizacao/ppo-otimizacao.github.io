// The window that asks for the link of a scenario's data, the line that tells its state and the reading of its four columns (js/link.js reads the link). Loaded only when a link is used.
import { WORDS, why, place, thin } from './link.js';
import { esc } from './chart.js';

export const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
export function ask(lang, url, use) { // use(url): reads it and goes on; what it throws is shown here
  const T = WORDS[lang]; document.querySelector('#linkbox')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<dialog id="linkbox" class="guide mkbox" aria-labelledby="lk-t"><form novalidate><div class="g-head"><h2 id="lk-t">${T.h}</h2><button type="button" class="g-x" data-close aria-label="${T.cancel}">${X}</button></div><div class="g-body"><p class="small">${T.lead}</p>
    <div class="lk-in"><label class="lab" for="lk-u">${T.url}</label><div class="box"><input id="lk-u" type="url" inputmode="url" autocomplete="off" spellcheck="false" maxlength="2000" value="${esc(url)}" aria-describedby="lk-e"></div><p class="err" id="lk-e" role="alert"></p></div>
    <h3>${T.formats}</h3><ul class="small lk-how">${T.list.map(x => `<li>${x}</li>`).join('')}</ul></div>
    <div class="mk-foot"><button type="button" class="btn ghost" data-close>${T.cancel}</button><button type="submit" class="btn">${T.go}</button></div></form></dialog>`);
  const box = document.querySelector('#linkbox'), go = box.querySelector('[type=submit]'), input = box.querySelector('input');
  box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.close(); }; box.onclose = () => box.remove();
  box.onsubmit = async e => {
    e.preventDefault(); if (go.disabled) return; go.disabled = true; go.textContent = T.wait; box.querySelector('.err').textContent = '';
    try { await use(input.value.trim(), () => box.isConnected); box.close(); } catch (x) { if (!box.isConnected) return; box.querySelector('.err').textContent = T.err[why(x)]; go.disabled = false; go.textContent = T.go; input.focus(); }
  };
  box.showModal(); input.select();
}
export const state = (lang, { t, failed, mean }, clock, quiet) => { const T = WORDS[lang]; return `<p class="small"><b>${T.on}</b> ${t ? T.last(clock(t)) : T.never}${mean ? ` ${T.mean[mean]}` : ''}</p>${failed ? `<p class="err"${quiet ? '' : ' role="alert"'}>${T.err[failed]}</p>` : ''}<div class="row">${['now', 'change', 'stop'].map(k => `<button type="button" class="link" data-feed="${k}">${T[k]}</button>`).join('')}</div>`; };

// The four columns of an answer as the rows of the table. f: { cols: [{ i, head }], from: the date of age zero, when the ages come as dates }; weekly: the ages are weeks.
export function rowsFor(f, { rows, dated }, weekly, max) {
  const at = f.cols.map(c => place(rows, c)), num = v => typeof v === 'number' ? v : null; if (at.some(i => i < 0)) throw Error('cols');
  let d = rows.map(r => at.map(i => num(r[i]))).filter(r => r[0] !== null && r.slice(1).some(v => v !== null));
  if (dated.includes(at[0])) { const zero = f.from ? Date.parse(f.from) / 864e5 + 25569 : NaN; d = d.map(r => { const n = Math.floor(r[0] + 1e-6) - zero; return [weekly ? +(n / 7).toFixed(2) : n, ...r.slice(1)]; }).filter(r => r[0] >= 0); } // 25569: 1970-01-01 as Excel counts it
  if (!d.length) throw Error('empty'); const q = thin(d, max); return { rows: q.rows.sort((a, b) => a[0] - b[0]), mean: q.mean };
}
