// The prices every example opens with, R$, Brazil, December 2026, in place of the older ones of data.js (the workbooks', which the tests compare with)
// and animais.js. To update them, change only this file. Operating cost, birds, flock data and the ages of each phase stay as they were.
// Feed of broilers, hens and pigs: least-cost formulas of the PPFR site with its ingredient prices of December 2026 (corn 1.10, soybean meal 2.10 per kg),
// ingredients only. Check: Embrapa's cost of broilers in Paraná (November, 5.07 per kg, 66% of it feed) gives about 1.98 per kg of feed at a conversion of 1.7.
const LAYERS = [1.41, 1.35, 1.27, 1.2, 1.32, 1.51, 1.49, 1.46, 1.44, 1.42]; // white hens: pullets to pre-lay, then egg mass of 62, 58 and 54 g a day, with the phases between them in the middle
const EGGS = 4.45; // a dozen. Cepea, white eggs, Bastos (SP), Dec 23: 133.48 per 30 dozen
export const PRICES = {
  frango: { price: 5, feed: [2.16, 2.12, 1.96, 1.91, 1.91] }, // live bird in São Paulo, Scot Consultoria, Dec 23 (Paraná 4.97, Santa Catarina 5.11)
  kg: { price: 5.93, feed: LAYERS }, // the same quotation at 62.5 g per egg, the middle of the "extra" class
  duzia: { price: [3.56, EGGS, 5.34], feed: LAYERS }, // the workbook's three scenarios: 20% below, reference, 20% above
  suinos: { price: 5.85, buy: 265, feed: [1.56, 1.46, 1.37, 1.3] }, // Cepea, Minas Gerais, Dec 23 (São Paulo 5.32). Piglet of about 27 kg: estimated from the 22 kg one in Santa Catarina, 9.50-10.50 per kg (Agrolink, Dec 25)
  corte: { price: 395, buy: 5670, feed: [1.05, 1.2] }, // Cepea, São Paulo, Dec 23: 395.20. Feeder steer: Scot, São Paulo, Dec 23, 14.93 per kg × 380 kg. Finishing diet, per kg of dry matter, November: 1.11 (Ponta Agro, Southeast) to 1.25 (USP, São Paulo); adaptation: no quotation, estimated
  leite: { price: 2.62, feed: [1.6, 1.45, 1.3] }, // Cepea, Brazil, the latest one (milk of October). The diet has no quotation: estimated, as before
};
// Slaughter of broilers, per kg of carcass, without the live bird. Areté for AVEC, October 2026, table 5.4: 0.15 euro in Brazil in 2024 (transport of the live birds .02;
// energy, water, inspection and packing .05; labour .05; building and equipment .04) × 6.04, the PTAX of December 23, 2026. The older figure of Embrapa
// (Martins et al., 2007, Documentos 121: 584.52 per t in August 2006, a plant of Santa Catarina) gives 1.75 with the IPCA to November 2026.
// No figure was found for cutting and deboning: the first cost of the cuts is the slaughter alone, and the page says so.
export const SLAUGHTER = .9;
const at = (v, i) => Array.isArray(v) ? v[i] : v;
export const priced = (k, i, s) => { const { price, buy, feed } = PRICES[k]; return { ...s, price: at(price, i), ...(buy === undefined ? {} : { buy }), phases: s.phases.map((p, j) => [p[0], feed[j]]) }; };
// Whether the prices kept in a browser are still those of the example `s` as it was before: nobody changed them.
export const untouched = (o, s) => o.price === s.price && o.buy === s.buy && Array.isArray(o.phases) && o.phases.length === s.phases.length && s.phases.every((p, j) => o.phases[j]?.[0] === p[0] && o.phases[j][1] === p[1]);
