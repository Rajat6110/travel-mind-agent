import { getDestination } from '../data/destinations.js';
import { monthName, monthOf } from './dates.js';

const fmt = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/**
 * Evaluate whether a plan works. Each check is pass | warn | fail.
 */
export function describeMonths(months) {
  if (!months?.length) return 'all year';
  const sorted = [...months].sort((a, b) => a - b);
  // Handle windows that wrap the new year, like Nov–Apr
  const set = new Set(sorted);
  let startM = sorted.find((m) => !set.has(((m + 10) % 12) + 1)) ?? sorted[0];
  const run = [];
  for (let k = 0, m = startM; k < 12 && set.has(m); k++, m = (m % 12) + 1) run.push(m);
  if (run.length === sorted.length) return `${monthName(run[0])} to ${monthName(run.at(-1))}`;
  return sorted.map(monthName).join(', ');
}

export function evaluateFeasibility({ request, journeys, allocation, budget, research, days, droppedStops, stops = [] }) {
  const checks = [];
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail });

  // 1. Time window
  if (allocation.shortfall > 0) {
    add('time', 'Fits your dates', 'fail', `Needs ${allocation.shortfall} more day${allocation.shortfall > 1 ? 's' : ''} than the ${request.days} you have, even with minimum stays.`);
  } else {
    const free = allocation.spare;
    add('time', 'Fits your dates', 'pass', free > 0 ? `${request.days} days with ${free} day${free > 1 ? 's' : ''} of breathing room beyond minimum stays.` : `Fits exactly in ${request.days} days at minimum stays. No slack.`);
  }

  // 2. Budget
  if (request.budget > 0) {
    const ratio = budget.total / request.budget;
    if (ratio <= 1) add('budget', 'Within budget', 'pass', `${fmt(budget.total)} estimated against ${fmt(request.budget)}, leaving ${fmt(request.budget - budget.total)}.`);
    else if (ratio <= 1.1) add('budget', 'Within budget', 'warn', `${fmt(budget.total)} is ${fmt(budget.total - request.budget)} over your ${fmt(request.budget)} budget. Close enough to trim.`);
    else add('budget', 'Within budget', 'fail', `${fmt(budget.total)} is ${fmt(budget.total - request.budget)} over your ${fmt(request.budget)} budget.`);
  }

  // 3. Reachability
  const unreachable = journeys.filter((j) => !j.route);
  if (unreachable.length) {
    add('routes', 'Every leg has a route', 'fail', unreachable.map((j) => `No open route ${getDestination(j.from).name} → ${getDestination(j.to).name}`).join('; '));
  } else if (droppedStops.length) {
    add('routes', 'Every leg has a route', 'warn', `Skipped ${droppedStops.map((d) => d.name).join(', ')}: no way in or out on those dates.`);
  } else {
    add('routes', 'Every leg has a route', 'pass', `${journeys.length} journeys, ${journeys.reduce((s, j) => s + j.route.legs.length, 0)} connections, all open.`);
  }

  // 3b. Temples and treks that are shut on your dates
  const shut = [];
  for (const s of stops) {
    const d = getDestination(s.cityId);
    const m = s.arrive ? monthOf(s.arrive) : null;
    if (!m) continue;
    if (d.temple?.open && !d.temple.open.includes(m)) shut.push(`${d.temple.name} is closed in ${monthName(m)} (open ${describeMonths(d.temple.open)})`);
    else if (d.trek?.season && !d.trek.season.includes(m)) shut.push(`the ${d.trek.name} trek isn’t done in ${monthName(m)} (season: ${describeMonths(d.trek.season)})`);
  }
  if (shut.length) add('open', 'Open on your dates', 'fail', shut.map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('. ') + '.');
  else if (stops.some((s) => getDestination(s.cityId).temple || getDestination(s.cityId).trek)) add('open', 'Open on your dates', 'pass', 'Every temple and trek on the plan is open when you get there.');

  // 4. Season
  const offSeason = research.filter((r) => !r.inSeason);
  if (offSeason.length) {
    add('season', 'Good time to visit', 'warn', offSeason.map((r) => `${r.name} is off-season in ${monthName(r.month)} (best: ${r.bestMonths.map(monthName).join(', ')})`).join('. '));
  } else {
    add('season', 'Good time to visit', 'pass', 'Every stop is in its best season on your dates.');
  }

  // 5. Weather exposure on the chosen routes
  const risky = journeys.filter((j) => j.route?.risk.length);
  if (risky.length) {
    add('weather', 'Weather on travel days', 'warn', risky.map((j) => `${getDestination(j.from).name} → ${getDestination(j.to).name}: ${j.route.risk[0].reason.charAt(0).toLowerCase()}${j.route.risk[0].reason.slice(1)}`).join('; '));
  } else {
    add('weather', 'Weather on travel days', 'pass', 'No weather threats on the routes you’ll travel.');
  }

  // 6. Altitude
  const high = days.filter((d) => d.type === 'acclimatize');
  const highStops = research.filter((r) => r.altitude >= 3000 || (getDestination(r.cityId).trek?.maxAltitude ?? 0) >= 3500);
  if (highStops.length) {
    const short = allocation.acclimatizationShort;
    if (short) add('altitude', 'Altitude acclimatization', 'fail', `Not enough days at ${short} to acclimatize safely.`);
    else {
      const notes = [];
      if (high.length) notes.push(`${high.length} rest day${high.length === 1 ? '' : 's'} on arrival at ${highStops.filter((s) => s.altitude >= 3000).map((s) => s.name).join(', ')}`);
      const treks = highStops.filter((s) => getDestination(s.cityId).trek?.maxAltitude >= 3500);
      if (treks.length) notes.push(`${treks.map((s) => `${s.name} tops out at ${getDestination(s.cityId).trek.maxAltitude.toLocaleString('en-IN')} m`).join(', ')}; the climb is paced over stages`);
      add('altitude', 'Altitude acclimatization', 'pass', `${notes.join('. ')}.`);
    }
  }

  // 7. Travel load
  const routed = journeys.filter((j) => j.route);
  const longest = routed.reduce((m, j) => (j.route.hours > (m?.route.hours ?? 0) ? j : m), null);
  const travelDays = days.filter((d) => d.type === 'travel').length;
  const share = days.length ? travelDays / days.length : 0;
  if (longest && longest.route.hours > 14 && longest.route.travelDays < 2 && !longest.route.legs[0].overnight) {
    add('load', 'Manageable travel load', 'warn', `${getDestination(longest.from).name} → ${getDestination(longest.to).name} takes ${longest.route.hours} h in one go.`);
  } else if (share > 0.45) {
    add('load', 'Manageable travel load', 'warn', `${travelDays} of ${days.length} days are spent travelling. Consider fewer stops.`);
  } else {
    add('load', 'Manageable travel load', 'pass', `${travelDays} travel day${travelDays === 1 ? '' : 's'} out of ${days.length}.`);
  }

  const score = Math.max(0, 100 - checks.reduce((s, c) => s + (c.status === 'fail' ? 30 : c.status === 'warn' ? 10 : 0), 0));
  const fails = checks.filter((c) => c.status === 'fail').length;
  const warns = checks.filter((c) => c.status === 'warn').length;
  const verdict = fails ? 'not-feasible' : warns ? 'feasible-with-cautions' : 'feasible';
  return { verdict, score, checks };
}
