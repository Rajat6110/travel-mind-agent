import { DESTINATIONS } from '../data/destinations.js';
import { CONNECTIONS } from '../data/connections.js';
import { addDays, isValidISO, todayISO } from '../tools/dates.js';
import { STAY_TIERS } from '../tools/budget.js';
import { PREFERENCES } from '../tools/routing.js';

const MODES = ['flight', 'train', 'bus', 'taxi'];
const PACES = { relaxed: 1, balanced: 2, packed: 3 };
const SEVERITIES = ['heavy-snow', 'heavy-rain', 'storm'];

export class RequestError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

const clampInt = (v, min, max, fallback) => {
  const n = Number.parseInt(v, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

export function normalizeRequest(input = {}) {
  const origin = String(input.origin ?? '').toUpperCase();
  if (!DESTINATIONS[origin] || DESTINATIONS[origin].transitOnly) throw new RequestError('Choose a starting city from the list.');

  const stops = [];
  for (const s of Array.isArray(input.stops) ? input.stops : []) {
    const id = String(s).toUpperCase();
    if (!DESTINATIONS[id] || DESTINATIONS[id].transitOnly) throw new RequestError(`“${s}” isn’t a destination TravelMind knows yet.`);
    if (id !== origin && !stops.includes(id)) stops.push(id);
  }
  if (!stops.length) throw new RequestError('Add at least one destination other than your starting city.');
  if (stops.length > 6) throw new RequestError('Plan up to 6 destinations per trip.');

  const startDate = isValidISO(input.startDate) ? input.startDate : addDays(todayISO(), 30);
  const modes = Array.isArray(input.modes) ? input.modes.filter((m) => MODES.includes(m)) : MODES;

  return {
    origin,
    stops,
    returnToOrigin: input.returnToOrigin !== false,
    startDate,
    days: clampInt(input.days, 2, 45, 10),
    travellers: clampInt(input.travellers, 1, 12, 2),
    budget: Math.max(0, Number(input.budget) || 0),
    stayTier: STAY_TIERS.includes(input.stayTier) ? input.stayTier : 'comfort',
    preference: PREFERENCES[input.preference] ? input.preference : 'balanced',
    pace: PACES[input.pace] ? input.pace : 'balanced',
    modes: modes.length ? modes : MODES,
    allowDropStops: Boolean(input.allowDropStops),
  };
}

export function activitiesPerDay(pace) {
  return PACES[pace] ?? 2;
}

const connIds = new Set(CONNECTIONS.map((c) => c.id));

/** Conditions are changes in the world reported after planning: closed connections and severe weather. */
export function normalizeConditions(input = {}) {
  const blocked = [];
  for (const b of Array.isArray(input.blocked) ? input.blocked : []) {
    if (connIds.has(b?.connectionId) && !blocked.some((x) => x.connectionId === b.connectionId)) {
      blocked.push({ connectionId: b.connectionId, reason: String(b.reason || 'Reported unavailable').slice(0, 80) });
    }
  }
  const weather = [];
  for (const w of Array.isArray(input.weather) ? input.weather : []) {
    if (DESTINATIONS[w?.cityId] && isValidISO(w.from) && SEVERITIES.includes(w.severity)) {
      weather.push({ cityId: w.cityId, from: w.from, to: isValidISO(w.to) ? w.to : w.from, severity: w.severity });
    }
  }
  return { blocked, weather };
}
