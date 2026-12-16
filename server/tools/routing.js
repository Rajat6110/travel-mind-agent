import { connectionsFrom } from '../data/connections.js';
import { getDestination } from '../data/destinations.js';
import { addDays, monthName, monthOf } from './dates.js';

const TRANSFER_PENALTY_HOURS = 1.5;
const RISK_PENALTY = 3;

export const PREFERENCES = {
  // score = hours * h + cost * c  (lower is better)
  fastest: { h: 1, c: 1 / 6000 },
  balanced: { h: 1, c: 1 / 1200 },
  cheapest: { h: 0.12, c: 1 / 1000 },
};

function describeSeason(months) {
  const sorted = [...months].sort((a, b) => a - b);
  return `${monthName(sorted[0])}–${monthName(sorted.at(-1))}`;
}

/**
 * Decide whether a connection can be used on a date.
 * Returns { status: 'open' | 'risk' | 'closed', reason }
 */
export async function connectionStatus(conn, date, { weather, blocked }) {
  const block = blocked.get(conn.id);
  if (block) return { status: 'closed', reason: block.reason || 'Reported unavailable' };
  if (conn.season && !conn.season.includes(monthOf(date))) {
    return { status: 'closed', reason: `Seasonal: only runs ${describeSeason(conn.season)}` };
  }
  if (!conn.exposure) return { status: 'open' };

  const [a, b] = await Promise.all([weather.forDate(conn.from, date), weather.forDate(conn.to, date)]);
  let worst = null;
  for (const w of [a, b]) {
    const verdict = exposureVerdict(conn.exposure, w);
    if (!worst || rank(verdict.status) > rank(worst.status)) worst = { ...verdict, city: w === a ? conn.from : conn.to, w };
  }
  if (worst.status === 'open') return { status: 'open' };
  const cityName = getDestination(worst.city).name;
  const label = worst.w.source === 'climate' ? 'typical for the season' : worst.w.source === 'simulated' ? 'reported' : 'forecast';
  return {
    status: worst.status,
    reason: `${pretty(worst.w.condition)} ${label} at ${cityName}`,
    weather: { cityId: worst.city, condition: worst.w.condition, source: worst.w.source },
  };
}

function rank(status) {
  return status === 'closed' ? 2 : status === 'risk' ? 1 : 0;
}

function pretty(condition) {
  return {
    'heavy-snow': 'Heavy snow',
    snow: 'Snow',
    'heavy-rain': 'Heavy rain',
    rain: 'Rain',
    storm: 'Thunderstorm',
  }[condition] ?? condition;
}

function exposureVerdict(exposure, w) {
  // Long-run normals can only raise a risk; real closures need a forecast or a report.
  const certain = w.source !== 'climate';
  const c = w.condition;
  const severe = (list) => list.includes(c);
  switch (exposure) {
    case 'mountain-road':
      if (severe(['heavy-snow', 'heavy-rain', 'storm'])) return { status: certain ? 'closed' : 'risk' };
      if (severe(['snow', 'rain'])) return { status: 'risk' };
      return { status: 'open' };
    case 'hill-flight':
      if (severe(['heavy-snow', 'storm'])) return { status: certain ? 'closed' : 'risk' };
      if (severe(['snow', 'heavy-rain'])) return { status: 'risk' };
      return { status: 'open' };
    case 'monsoon-road':
      if (severe(['heavy-rain', 'storm'])) return { status: certain ? 'closed' : 'risk' };
      if (severe(['rain'])) return { status: 'risk' };
      return { status: 'open' };
    case 'coastal-rail':
      if (certain && w.rainMm >= 110) return { status: 'closed' };
      if (severe(['heavy-rain', 'storm'])) return { status: 'risk' };
      return { status: 'open' };
    default:
      return { status: 'open' };
  }
}

/** Enumerate simple paths up to maxLegs between two cities. */
function enumeratePaths(from, to, { maxLegs, modes }) {
  const results = [];
  const walk = (city, path, visited) => {
    if (path.length > maxLegs) return;
    if (city === to && path.length) {
      results.push(path);
      return;
    }
    for (const conn of connectionsFrom(city)) {
      if (visited.has(conn.to)) continue;
      if (modes && !modes.includes(conn.mode)) continue;
      // Don't route *through* another planned destination's long detours: keep it simple, allow any hub.
      visited.add(conn.to);
      walk(conn.to, [...path, conn], visited);
      visited.delete(conn.to);
    }
  };
  walk(from, [], new Set([from]));
  return results;
}

export function travelDaysFor(hours, legs) {
  const overnight = legs.length === 1 && legs[0].overnight;
  if (overnight && hours <= 17) return 1;
  if (hours <= 12) return 1;
  return Math.ceil(hours / 12);
}

/**
 * Find ranked route options for a journey.
 * Returns { options, rejected } where rejected lists connections that were ruled out and why.
 */
export async function findRoutes(from, to, { date, preference = 'balanced', weather, blocked = new Map(), modes = null, maxLegs = 3, limit = 4 }) {
  const weights = PREFERENCES[preference] ?? PREFERENCES.balanced;
  const statusCache = new Map();
  const rejected = new Map();

  const paths = enumeratePaths(from, to, { maxLegs, modes });
  const options = [];

  for (const legs of paths) {
    let hoursSoFar = 0;
    let nightsOnBoard = 0;
    let ok = true;
    const risk = [];
    const enriched = [];
    for (const leg of legs) {
      // A connection after an overnight service runs the next day; otherwise roll over every ~14 h.
      const legDate = addDays(date, nightsOnBoard + Math.floor(hoursSoFar / 14));
      const key = `${leg.id}|${legDate}`;
      if (!statusCache.has(key)) statusCache.set(key, await connectionStatus(leg, legDate, { weather, blocked }));
      const st = statusCache.get(key);
      if (st.status === 'closed') {
        ok = false;
        if (!rejected.has(leg.id)) rejected.set(leg.id, { connection: summarizeLeg(leg), date: legDate, reason: st.reason });
        break;
      }
      if (st.status === 'risk') risk.push({ connectionId: leg.id, reason: st.reason });
      enriched.push({ ...summarizeLeg(leg), date: legDate, status: st.status, statusReason: st.reason ?? null });
      if (leg.overnight) nightsOnBoard += 1;
      else hoursSoFar += leg.hours + (enriched.length > 1 ? TRANSFER_PENALTY_HOURS : 0);
    }
    if (!ok) continue;
    const hours = legs.reduce((s, l) => s + l.hours, 0) + TRANSFER_PENALTY_HOURS * (legs.length - 1);
    const cost = legs.reduce((s, l) => s + l.cost, 0);
    // Flying straight to high altitude means an extra rest day on arrival: price that in.
    const altitudePenalty = getDestination(to).acclimatization && legs.at(-1).mode === 'flight' ? 12 * weights.h : 0;
    const score = hours * weights.h + cost * weights.c + (legs.length - 1) * 0.75 + risk.length * RISK_PENALTY + altitudePenalty;
    options.push({
      id: legs.map((l) => l.id).join('+'),
      legs: enriched,
      hours,
      cost,
      risk,
      travelDays: travelDaysFor(hours, legs),
      score: Math.round(score * 100) / 100,
    });
  }

  options.sort((a, b) => a.score - b.score);
  // Collapse near-duplicates: keep at most one option per distinct mode signature + via.
  const seen = new Set();
  const unique = options.filter((o) => {
    const sig = o.legs.map((l) => `${l.to}:${l.mode}`).join('>');
    if (seen.has(sig)) return false;
    seen.add(sig);
    return true;
  });

  return { options: unique.slice(0, limit), all: unique, rejected: [...rejected.values()] };
}

function summarizeLeg(leg) {
  return {
    connectionId: leg.id,
    from: leg.from,
    to: leg.to,
    mode: leg.mode,
    hours: leg.hours,
    cost: leg.cost,
    operator: leg.operator,
    exposure: leg.exposure,
    overnight: leg.overnight,
  };
}
