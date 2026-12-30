import { value } from './fit.js';
// One flock, day by day (broilers) or week by week (layers), with the workbook's formulas.
// in: { price, birds, op (%), phases [[last age, feed price]], unit: units sold per priced unit (12 for the dozen), start: first age with production,
// buy: price paid per animal, sold: true when the product leaves every week (milk) and not with the animal at the end,
// worth: money per bird at a live weight, for broilers sold as carcass or in cuts; null where the yields are not known, and that age is left out,
// work: money per bird at a live weight for slaughter and cutting, charged on the birds sold and not raised by the operating cost,
// extra: { bird, lot, day }, money per bird housed, per flock and per day (or week), none of it raised by the operating cost,
// within: [lowest, highest] live weight the buyer takes: the best age is searched only among those with such a weight,
// last: last age measured. The curves are not carried beyond it, except in the workbook's own examples }
export function simulate(s, curves) {
  const end = Math.min(s.phases.at(-1)[0], s.last ?? Infinity), days = []; let feedBefore = null, feedMoney = 0, madeBefore = 0, milked = 0;
  for (let age = 1; age <= end; age++) {
    const feed = value(curves.f, age), eaten = feedBefore === null || feedBefore < 0 ? feed : feed - feedBefore; feedBefore = feed;
    const mort = Math.max(0, value(curves.m, age)), alive = (1 - mort / 100) * s.birds;
    feedMoney += alive * eaten * s.phases.find(p => age <= p[0])[1];
    const made = age < s.start ? 0 : Math.max(0, value(curves.w, age)), amount = s.sold ? milked += alive * (made - madeBefore) : alive * made; madeBefore = made;
    const worth = s.worth?.(made); if (worth === null) continue; // the birds have eaten up to here all the same
    const revenue = s.worth ? alive * worth : amount * s.price / s.unit, cost = feedMoney * (1 + s.op / 100) + (s.buy ?? 0) * s.birds + (s.work ? alive * s.work(made) : 0) + (s.extra ? s.extra.bird * s.birds + s.extra.lot + s.extra.day * age : 0);
    days.push({ age, amount, alive, mort, made, feed, feedMoney, revenue, cost, profit: revenue - cost });
  }
  if (!days.length) return { days, end };
  const top = L => L.reduce((a, d) => d.profit > a.profit ? d : a), taken = d => !s.within || (d.made >= s.within[0] && d.made <= s.within[1]), some = days.some(taken), fits = some ? taken : () => true; // no age with such a weight: outside is true and the whole period counts
  const best = top(days.filter(fits)), units = best.made / s.unit, gained = s.buy === undefined ? units : best.made - value(curves.w, 0); // a bought animal is judged by the kg it gained
  let even = null; for (const d of days.slice(0, days.indexOf(best) + 1).reverse()) { if (d.profit <= 0) break; even = d.age; }
  // The ages around the best one whose profit is within 1% of it: the peak is usually flat.
  let from = best.age, to = best.age; const first = days[0].age, near = a => best.profit > 0 && days[a - first]?.profit >= .99 * best.profit && fits(days[a - first]); while (near(from - 1)) from--; while (near(to + 1)) to++;
  return { days, best, ...(s.within ? { fits, outside: !some, free: top(days) } : {}), from, to, end, even, atEnd: best === days.at(-1), conversion: best.feed / gained, feedCost: best.feedMoney / (best.feed * best.alive), unitCost: best.cost / (best.amount / s.unit), perBird: best.profit / s.birds };
}
