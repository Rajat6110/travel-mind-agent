import { getDestination } from '../data/destinations.js';

export const STAY_TIERS = ['budget', 'comfort', 'luxury'];
const CONTINGENCY = 0.1;

/**
 * Estimate trip cost from the day-by-day timeline.
 * Returns totals per category and per city (INR, all travellers).
 */
export function estimateBudget({ days, journeys, travellers, stayTier }) {
  const rooms = Math.ceil(travellers / 2);
  const categories = { transport: 0, stays: 0, food: 0, activities: 0, local: 0 };
  const byCity = {};
  const addCity = (id, amount) => {
    byCity[id] = (byCity[id] ?? 0) + amount;
  };

  for (const j of journeys) {
    if (!j.route) continue;
    categories.transport += j.route.cost * travellers;
  }

  days.forEach((day, i) => {
    const isLast = i === days.length - 1;
    const city = getDestination(day.cityId);
    // Night costs: every night except the final day; nights on an overnight vehicle are free.
    if (!isLast && day.night !== 'vehicle') {
      const nightCity = getDestination(day.nightCityId ?? day.cityId);
      let rate = nightCity.costs.stay[stayTier];
      if (day.night === 'en-route') rate = Math.round(rate * 0.7);
      categories.stays += rate * rooms;
      addCity(nightCity.id, rate * rooms);
    }
    const food = city.costs.food * travellers;
    categories.food += food;
    addCity(city.id, food);
    if (day.type === 'explore' || day.type === 'buffer') {
      const share = day.type === 'buffer' ? 0.5 : 1;
      const act = Math.round(city.costs.activities * share) * travellers;
      const local = Math.round(city.costs.local * share) * travellers;
      categories.activities += act;
      categories.local += local;
      addCity(city.id, act + local);
    } else if (day.type === 'acclimatize') {
      const local = Math.round(city.costs.local * 0.3) * travellers;
      categories.local += local;
      addCity(city.id, local);
    }
  });

  const subtotal = Object.values(categories).reduce((s, v) => s + v, 0);
  const contingency = Math.round(subtotal * CONTINGENCY);
  return {
    categories,
    byCity,
    subtotal,
    contingency,
    total: subtotal + contingency,
    perPerson: Math.round((subtotal + contingency) / travellers),
  };
}
