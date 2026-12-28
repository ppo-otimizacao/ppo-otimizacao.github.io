// "Atualizar preços de mercado": the selling price and the feed prices of a state of Brazil, or of the United States, China, Europe and Asia. The quotations are the ones of the PPFR site, which reads them every Saturday
// (tools/mercado.py in its repository, with the sources and how the other states are estimated). Nothing changes until the person confirms.
import { PRICES } from './precos.js';

export const REGIONS = ['US', 'CN', 'EU', 'AS']; // besides Brazil; the last two are means of countries
const URL_DATA = 'https://ppfr-racoes.github.io/dados/mercado.json';
export const STATES = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};
let data;
export async function load() { // asked for only when the window is opened
  if (data) return data;
  const r = await fetch(URL_DATA, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${URL_DATA}: ${r.status}`);
  const d = await r.json(); if (!d.states || !Object.keys(d.states).length) throw new Error('no state'); return (data = d);
}

// Feed, by phase: kg of corn, soybean meal and soybean oil in one kg of it. The feed price of a state is the example's (precos.js) plus these amounts times how far each price is from
// the one the example was made with. Broilers, hens and pigs: the PPFR least-cost formulas the examples come from (Rostagno et al., 2024); in the hens' feed, sorghum counts as 0.82 of
// corn, its price ratio. Against formulating again at the prices of each state: 0 to 1% off on average (pigs 4 to 6%, where broken rice would replace very dear corn).
const LAYERS = [[.594, .208], [.598, .193], [.602, .178], [.639, .136], [.592, .203], [.64, .158], [.64, .157], [.639, .156], [.636, .156], [.633, .155]];
const FORMULA = {
  frango: [[.456, .464, .031], [.466, .453, .036], [.539, .402, .03], [.575, .367, .033], [.586, .352, .038]],
  kg: LAYERS, duzia: LAYERS,
  suinos: [[.648, .282], [.713, .215], [.772, .154], [.824, .101]],
  // Cattle, per kg of dry matter, corn at 88% and soybean meal at 89% of it. Beef: 57% of grain in the finishing diet, the mean of the ranges in the 2023 survey of feedlot nutritionists
  // (Monsalve and Millen, 2025), and 41% in the adaptation one, whose roughage goes from 15.7 to 38.8%; the protein comes mostly from by-products, which are not followed.
  corte: [[.47, 0], [.65, 0]],
  // Dairy: 50.5% of roughage and 15.7% of crude protein, the means of the survey of dairy nutritionists (Silva et al., 2019): with corn silage and 4.5% of minerals, 27% of corn and 18% of soybean meal.
  leite: [[.305, .204], [.305, .204], [.305, .204]],
};
// A region of the file as if it were a state: what the farm sells there (`sales`; Europe's milk is among the feed prices) with the feed prices.
export const region = (d, id) => { const r = REGIONS.includes(id) && d.world?.regions?.[id]; return r ? { prices: { ...r.prices, ...r.sales }, sources: r.sources, world: d.world } : null; };
// from R$ per kg to the unit of the program: a dozen of eggs of 57.5 g, 15 kg of carcass, a litre of milk
const FROM_KG = { frango: 1, kg: 1, duzia: .69, suinos: 1, corte: 15, leite: 1.03 };
const BASE = { milho: 1.1, fareloSoja: 2.1, oleoSoja: 7.3 }; // R$/kg, the prices behind the examples of precos.js
const SALE = { frango: 'frangoVivo', kg: 'ovo', duzia: 'ovo', suinos: 'suino', corte: 'boiGordo', leite: 'leite' };
const cents = v => Math.round(v * 100) / 100;

// What would change in scenario s of program k. ex: the example's phases, [last age, price]; extra: milling, freight and so on, R$ per tonne of feed.
// price: null when the state has no quotation (or the birds are sold as carcass or in cuts, which have none): the one entered stays. The purchase of the animal follows the selling price, in the example's proportion.
export function changes(k, s, ex, state, extra = 0) {
  const q = s.basis === undefined || s.basis === 'live' ? state.prices[SALE[k]] ?? null : null;
  const price = q && cents(state.world ? q.kg * FROM_KG[k] : k === 'duzia' ? q.value / 30 : k === 'kg' ? q.kg : q.value), first = PRICES[k];
  const feed = s.phases.map(([end, , j]) => { // a phase the person added takes the feed the example gives at that age
    const i = j ?? Math.max(0, ex.findIndex(p => p[0] >= end) < 0 ? ex.length - 1 : ex.findIndex(p => p[0] >= end)), [corn, meal, oil = 0] = FORMULA[k][i];
    return Math.max(.01, cents(first.feed[i] + corn * (state.prices.milho.kg - BASE.milho) + meal * (state.prices.fareloSoja.kg - BASE.fareloSoja) + oil * ((state.prices.oleoSoja?.kg ?? BASE.oleoSoja) - BASE.oleoSoja) + extra / 1000));
  });
  return { q, price, buy: price && s.buy !== undefined ? Math.round(first.buy / first.price * price) : null, feed };
}
export const days = (date, now = new Date()) => Math.floor((now - new Date(date + 'T12:00:00')) / 864e5);
