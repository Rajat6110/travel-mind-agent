import { CLIMATE_PROFILES, getDestination } from '../data/destinations.js';
import { addDays, daysBetween, monthOf, todayISO } from './dates.js';

const FORECAST_HORIZON_DAYS = 15;
const CACHE_TTL_MS = 30 * 60 * 1000;
const cache = new Map(); // cityId -> { at, days: Map<date, obs> }
const inflight = new Map(); // cityId -> Promise

export const SEVERITY_ORDER = ['clear', 'cloudy', 'rain', 'snow', 'heavy-rain', 'heavy-snow', 'storm'];

export function classify({ rainMm = 0, snowCm = 0, code = 0 }) {
  if (code >= 95) return 'storm';
  if (snowCm >= 10) return 'heavy-snow';
  if (rainMm >= 50) return 'heavy-rain';
  if (snowCm >= 1) return 'snow';
  if (rainMm >= 8) return 'rain';
  if (code >= 3) return 'cloudy';
  return 'clear';
}

const SIMULATED = {
  'heavy-snow': { rainMm: 30, snowCm: 35, code: 75, dHigh: -10, dLow: -8 },
  'heavy-rain': { rainMm: 120, snowCm: 0, code: 65, dHigh: -4, dLow: -1 },
  storm: { rainMm: 80, snowCm: 0, code: 95, dHigh: -5, dLow: -2 },
};

function climateFor(cityId, date) {
  const d = getDestination(cityId);
  const profile = CLIMATE_PROFILES[d.climate];
  const [high, low, monthRain] = profile[monthOf(date) - 1];
  const offset = d.tempOffset ?? 0;
  const rainMonth = monthRain * (d.rainFactor ?? 1);
  // A "typical day" in that month: spread the monthly total over the month's rainy days.
  const rainyDays = Math.max(1, Math.min(25, Math.round(rainMonth / 12)));
  // Months under ~60 mm are mostly dry; don't flag a typical day as rainy.
  const typicalRain = rainMonth >= 60 ? Math.round(rainMonth / rainyDays) : 0;
  const snowCm = low + offset <= 0 && rainMonth >= 40 ? Math.round(rainMonth / 20) : 0;
  let condition = classify({ rainMm: typicalRain, snowCm: snowCm >= 10 ? 5 : snowCm });
  if (rainMonth >= 400) condition = 'heavy-rain';
  return {
    date,
    high: high + offset,
    low: low + offset,
    rainMm: typicalRain,
    snowCm,
    monthlyRainMm: Math.round(rainMonth),
    condition,
    source: 'climate',
  };
}

async function fetchForecast(cityId, fetchImpl) {
  const hit = cache.get(cityId);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.days;
  if (!inflight.has(cityId)) {
    inflight.set(cityId, requestForecast(cityId, fetchImpl).finally(() => inflight.delete(cityId)));
  }
  return inflight.get(cityId);
}

async function requestForecast(cityId, fetchImpl) {
  const d = getDestination(cityId);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}` +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum' +
    '&timezone=Asia%2FKolkata&forecast_days=16';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetchImpl(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Open-Meteo responded ${res.status}`);
    const json = await res.json();
    if (!json.daily?.time) throw new Error('Open-Meteo returned no daily data');
    const days = new Map();
    json.daily.time.forEach((date, i) => {
      const obs = {
        date,
        high: Math.round(json.daily.temperature_2m_max[i]),
        low: Math.round(json.daily.temperature_2m_min[i]),
        rainMm: Math.round(json.daily.precipitation_sum[i] ?? 0),
        snowCm: Math.round(json.daily.snowfall_sum[i] ?? 0),
        code: json.daily.weather_code[i] ?? 0,
        source: 'forecast',
      };
      obs.condition = classify(obs);
      days.set(date, obs);
    });
    cache.set(cityId, { at: Date.now(), days });
    return days;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Weather service used by the agent. One instance per planning run so that
 * simulated conditions (from the "change conditions" panel) apply consistently.
 */
export function createWeatherService({ simulated = [], offline = process.env.TRAVELMIND_OFFLINE === '1', fetchImpl = globalThis.fetch } = {}) {
  const failures = new Set();

  function simulatedFor(cityId, date) {
    const ev = simulated.find((s) => s.cityId === cityId && date >= s.from && date <= (s.to ?? s.from));
    if (!ev) return null;
    const base = climateFor(cityId, date);
    const sim = SIMULATED[ev.severity] ?? SIMULATED['heavy-rain'];
    return {
      ...base,
      high: base.high + sim.dHigh,
      low: base.low + sim.dLow,
      rainMm: sim.rainMm,
      snowCm: sim.snowCm,
      condition: ev.severity,
      source: 'simulated',
    };
  }

  async function forDate(cityId, date) {
    const sim = simulatedFor(cityId, date);
    if (sim) return sim;
    const ahead = daysBetween(todayISO(), date);
    if (!offline && ahead >= 0 && ahead <= FORECAST_HORIZON_DAYS && !failures.has(cityId)) {
      try {
        const days = await fetchForecast(cityId, fetchImpl);
        if (days.has(date)) return days.get(date);
      } catch {
        failures.add(cityId);
      }
    }
    return climateFor(cityId, date);
  }

  async function forRange(cityId, startDate, nights) {
    const out = [];
    for (let i = 0; i <= Math.max(0, nights); i++) out.push(await forDate(cityId, addDays(startDate, i)));
    return out;
  }

  return { forDate, forRange, failedCities: () => [...failures] };
}

export function worstCondition(list) {
  return list.reduce((worst, w) => (SEVERITY_ORDER.indexOf(w.condition) > SEVERITY_ORDER.indexOf(worst) ? w.condition : worst), 'clear');
}
