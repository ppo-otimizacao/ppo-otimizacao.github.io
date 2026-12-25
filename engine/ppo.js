import { value } from './fit.js';
// One flock, day by day (broilers) or week by week (layers), with the workbook's formulas.
// in: { price, birds, op (%), phases [[last age, feed price]], unit: units sold per priced unit (12 for the dozen), start: first age with production,
// buy: price paid per animal, sold: true when the product leaves every week (milk) and not with the animal at the end,
// last: last age measured. The curves are not carried beyond it, except in the workbook's own examples }
export function simulate(s, curves) {
  const end = Math.min(s.phases.at(-1)[0], s.last ?? Infinity), days = []; let feedBefore = null, feedMoney = 0, madeBefore = 0, milked = 0;
  for (let age = 1; age <= end; age++) {
    const feed = value(curves.f, age), eaten = feedBefore === null || feedBefore < 0 ? feed : feed - feedBefore; feedBefore = feed;
    const mort = Math.max(0, value(curves.m, age)), alive = (1 - mort / 100) * s.birds;
    feedMoney += alive * eaten * s.phases.find(p => age <= p[0])[1];
    const made = age < s.start ? 0 : Math.max(0, value(curves.w, age)), amount = s.sold ? milked += alive * (made - madeBefore) : alive * made; madeBefore = made;
    const revenue = amount * s.price / s.unit, cost = feedMoney * (1 + s.op / 100) + (s.buy ?? 0) * s.birds;
    days.push({ age, amount, alive, mort, made, feed, feedMoney, revenue, cost, profit: revenue - cost });
  }
  const best = days.reduce((a, d) => d.profit > a.profit ? d : a), units = best.made / s.unit, gained = s.buy === undefined ? units : best.made - value(curves.w, 0); // a bought animal is judged by the kg it gained
  let even = null; for (const d of days.slice(0, best.age).reverse()) { if (d.profit <= 0) break; even = d.age; }
  // The ages around the best one whose profit is within 1% of it: the peak is usually flat.
  let from = best.age, to = best.age; const near = a => best.profit > 0 && days[a - 1]?.profit >= .99 * best.profit; while (near(from - 1)) from--; while (near(to + 1)) to++;
  return { days, best, from, to, end, even, atEnd: best.age === end, conversion: best.feed / gained, feedCost: best.feedMoney / (best.feed * best.alive), unitCost: best.cost / (best.amount / s.unit), perBird: best.profit / s.birds };
}
