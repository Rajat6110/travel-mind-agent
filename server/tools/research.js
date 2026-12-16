import { CLIMATE_PROFILES, getDestination } from '../data/destinations.js';
import { monthName, monthOf } from './dates.js';

/** Research a destination for a given visit date: season fit, climate, highlights and cautions. */
export function researchDestination(cityId, date) {
  const d = getDestination(cityId);
  if (!d) return null;
  const month = monthOf(date);
  const [high, low, rain] = CLIMATE_PROFILES[d.climate][month - 1];
  const offset = d.tempOffset ?? 0;
  const rainMm = Math.round(rain * (d.rainFactor ?? 1));
  const inSeason = d.bestMonths.includes(month);

  const cautions = [];
  if (high + offset >= 39) cautions.push(`Very hot in ${monthName(month)} (around ${high + offset} °C). Plan sightseeing early and late.`);
  if (low + offset <= -5) cautions.push(`Freezing nights (around ${low + offset} °C). Pack serious winter layers.`);
  if (rainMm >= 300) cautions.push(`Peak monsoon (about ${rainMm} mm this month). Expect disruptions and slippery roads.`);
  if (d.altitude >= 3000) cautions.push(`High altitude at ${d.altitude.toLocaleString('en-IN')} m. Acclimatize before strenuous activity.`);

  return {
    cityId,
    name: d.name,
    region: d.region,
    altitude: d.altitude,
    month,
    inSeason,
    bestMonths: d.bestMonths,
    climate: { high: high + offset, low: low + offset, rainMm },
    highlights: d.attractions.slice(0, 3),
    notes: d.notes,
    cautions,
    minDays: d.minDays,
    idealDays: d.idealDays,
  };
}
