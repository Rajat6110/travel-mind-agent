// The advisor: concrete, quantified, one-click suggestions for improving a plan.
// Every suggestion is checked against the plan's own data and carries a `patch`
// (a change to the trip request) that the UI can apply and replan with.
import { DESTINATIONS, getDestination } from '../data/destinations.js';
import { connectionsFrom } from '../data/connections.js';
import { findRoutes } from '../tools/routing.js';
import { estimateBudget, STAY_TIERS } from '../tools/budget.js';
import { addDays, daysBetween, monthName, monthOf, todayISO } from '../tools/dates.js';
import { describeMonths } from '../tools/feasibility.js';
import { weekdayOf } from '../tools/scheduler.js';
import { researchDestination } from '../tools/research.js';

const inr = (n) => `₹${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;
const name = (id) => getDestination(id).name;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MODE = { flight: 'flight', train: 'train', bus: 'bus', taxi: 'road' };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function addMonths(iso, k) {
  const [y, m, d] = iso.split('-').map(Number);
  const total = m - 1 + k;
  const ny = y + Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const dim = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, dim)).padStart(2, '0')}`;
}

const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function isOpen(d, month) {
  if (d.temple?.open && !d.temple.open.includes(month)) return false;
  if (d.trek?.season && !d.trek.season.includes(month)) return false;
  return true;
}

function reachableIn(id, month) {
  return connectionsFrom(id).some((c) => !c.season || c.season.includes(month));
}

function distanceKm(a, b) {
  const R = 6371;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Nearby destination of the same kind that works in that month. */
function alternativeFor(id, month, exclude) {
  const d = getDestination(id);
  const kinds = d.kind.filter((k) => k !== 'transit');
  return Object.values(DESTINATIONS)
    .filter((x) => !x.transitOnly && !exclude.has(x.id) && x.id !== id)
    .filter((x) => x.kind.some((k) => kinds.includes(k)))
    .filter((x) => x.bestMonths.includes(month) && isOpen(x, month) && reachableIn(x.id, month))
    .map((x) => ({ x, score: distanceKm(d, x) - 300 * x.kind.filter((k) => kinds.includes(k)).length - (x.kind[0] === d.kind[0] ? 150 : 0) }))
    .sort((a, b) => a.score - b.score)[0]?.x ?? null;
}

function permutations(list) {
  if (list.length <= 1) return [list];
  const out = [];
  list.forEach((item, i) => {
    for (const rest of permutations([...list.slice(0, i), ...list.slice(i + 1)])) out.push([item, ...rest]);
  });
  return out;
}

/** Why a place is off-season in that month, in plain words with numbers. */
function seasonReason(id, date) {
  const r = researchDestination(id, date);
  const m = monthName(r.month);
  if (r.climate.rainMm >= 150) {
    const kind = getDestination(id).kind;
    const effect = kind.includes('coast') ? 'seas turn rough and most beach shacks shut'
      : kind.includes('trek') ? 'trails turn slippery and leech-ridden and the peaks hide in cloud'
      : kind.includes('hills') ? 'hill roads see landslides and the views cloud over'
      : 'heavy downpours cut into sightseeing';
    return `${r.name} is in the monsoon in ${m} (about ${r.climate.rainMm} mm of rain): ${effect}.`;
  }
  if (r.climate.high >= 37) return `${r.name} is very hot in ${m} (around ${r.climate.high} °C).`;
  if (r.climate.low <= -3) return `${r.name} is freezing in ${m} (nights around ${r.climate.low} °C), and many roads and passes close.`;
  return `${m} is outside ${r.name}’s best season.`;
}

export async function advise({ ctx, stops, solution, built, feasibility, trial }) {
  const { req, weather, blocked } = ctx;
  const out = [];
  const add = (s) => out.push(s);
  const shortfall = solution.allocation?.shortfall ?? 0;
  // If a stop couldn't be reached at all there are no built stays; estimate arrival dates instead.
  const builtStops = built.stops.length
    ? built.stops
    : stops.map((id, i) => ({ cityId: id, name: name(id), arrive: addDays(req.startDate, 1 + i * 2), stayDays: getDestination(id).minDays, missed: [], leisureDays: 0 }));
  const offsetOf = (cityId) => {
    const s = builtStops.find((x) => x.cityId === cityId);
    return s?.arrive ? daysBetween(req.startDate, s.arrive) : 0;
  };
  const inTrip = new Set([req.origin, ...stops]);

  // 1. A temple or trek is shut on these dates
  const shut = builtStops.filter((s) => s.arrive && !isOpen(getDestination(s.cityId), monthOf(s.arrive)));
  if (shut.length) {
    for (let k = 1; k <= 11; k++) {
      const start = addMonths(req.startDate, k);
      if (start < todayISO()) continue;
      if (shut.every((s) => isOpen(getDestination(s.cityId), monthOf(addDays(start, offsetOf(s.cityId)))))) {
        const what = shut.map((s) => getDestination(s.cityId).temple?.name ?? `the ${getDestination(s.cityId).trek.name} trek`);
        add({
          id: 'move-open', kind: 'dates', priority: 100,
          title: `Go in ${monthName(monthOf(start))} instead`,
          detail: `${what.join(' and ')} ${what.length > 1 ? 'are' : 'is'} closed on your dates. Starting on ${longDate(start)} gets you there while ${what.length > 1 ? 'they are' : 'it is'} open (${describeMonths(getDestination(shut[0].cityId).temple?.open ?? getDestination(shut[0].cityId).trek.season)}).`,
          impact: ['Fixes a closure'],
          action: { label: `Move to ${longDate(start)}`, patch: { startDate: start } },
        });
        break;
      }
    }
    for (const s of shut) {
      const month = monthOf(s.arrive);
      const alt = alternativeFor(s.cityId, month, inTrip);
      if (!alt) continue;
      const what = alt.trek ? `the ${alt.trek.name} trek (${alt.trek.difficulty.toLowerCase()}, up to ${alt.trek.maxAltitude.toLocaleString('en-IN')} m)` : alt.temple ? alt.temple.name : alt.name;
      add({
        id: `swap-${s.cityId}`, kind: 'swap', priority: 95,
        title: `Swap ${s.name} for ${alt.name}`,
        detail: `${s.name} is closed in ${monthName(month)}. ${alt.name} has ${what}, and ${monthName(month)} is one of its best months.`,
        impact: ['Keeps your dates'],
        action: { label: `Swap in ${alt.name}`, patch: { stops: stops.map((x) => (x === s.cityId ? alt.id : x)) } },
      });
    }
  }

  // 2. Not enough days
  if (shortfall > 0) {
    add({
      id: 'add-days', kind: 'time', priority: 98,
      title: `Add ${plural(shortfall, 'day')} to keep every stop`,
      detail: `Travel plus the minimum sensible stay at each place needs ${req.days + shortfall} days; you have ${req.days}. The plan as shown runs over your dates.`,
      impact: [`${req.days + shortfall} days in total`],
      action: { label: `Make it ${req.days + shortfall} days`, patch: { days: req.days + shortfall } },
    });
    if (stops.length > 1) {
      const freed = stops.map((id) => {
        const j = solution.journeys.find((x) => x.to === id);
        return { id, days: getDestination(id).minDays + (j?.route?.travelDays ?? 1) - 1 };
      });
      const enough = freed.filter((f) => f.days >= shortfall).sort((a, b) => a.days - b.days);
      const pick = enough[0] ?? freed.sort((a, b) => b.days - a.days)[0];
      add({
        id: 'drop-stop', kind: 'time', priority: 88,
        title: `Drop ${name(pick.id)} to fit ${req.days} days`,
        detail: `${name(pick.id)} needs at least ${plural(getDestination(pick.id).minDays, 'day')} plus the travel to reach it. Leaving it out frees about ${plural(pick.days, 'day')}${pick.days < shortfall ? `, which still leaves you ${plural(shortfall - pick.days, 'day')} short` : ' and the rest of the trip fits'}.`,
        impact: [`Frees about ${plural(pick.days, 'day')}`],
        action: { label: `Remove ${name(pick.id)}`, patch: { stops: stops.filter((x) => x !== pick.id) } },
      });
    }
  }

  // 3. Better order of stops (fewer travel days, hours or rupees)
  if (stops.length >= 2 && stops.length <= 5) {
    const pairCache = new Map();
    const pair = async (a, b) => {
      const key = `${a}>${b}`;
      if (!pairCache.has(key)) {
        const r = await findRoutes(a, b, { date: req.startDate, preference: req.preference, weather, blocked, modes: req.modes });
        pairCache.set(key, r.options[0] ?? null);
      }
      return pairCache.get(key);
    };
    const evaluate = async (order) => {
      const nodes = [req.origin, ...order, ...(req.returnToOrigin ? [req.origin] : [])];
      let days = 0;
      let hours = 0;
      let cost = 0;
      let flyUp = 0;
      for (let i = 1; i < nodes.length; i++) {
        const o = await pair(nodes[i - 1], nodes[i]);
        if (!o) return null;
        days += o.travelDays;
        hours += o.hours;
        cost += o.cost;
        // Flying straight to altitude costs an extra rest day
        if (getDestination(nodes[i]).acclimatization && o.legs.at(-1).mode === 'flight' && i < nodes.length - (req.returnToOrigin ? 1 : 0)) {
          days += 1;
          flyUp += 1;
        }
      }
      return { order, days, hours, cost, flyUp };
    };
    const current = await evaluate(stops);
    if (current) {
      let best = current;
      for (const order of permutations(stops)) {
        const e = await evaluate(order);
        if (!e) continue;
        // Never trade a gradual climb by road for flying straight up to altitude.
        if (e.flyUp > current.flyUp) continue;
        const better = e.days < best.days || (e.days === best.days && (e.hours < best.hours - 5 || (Math.abs(e.hours - best.hours) <= 2 && e.cost < best.cost - 2000)));
        if (better) best = e;
      }
      if (best !== current && best.order.join() !== stops.join()) {
        const gains = [];
        if (best.days < current.days) gains.push(`${plural(current.days - best.days, 'travel day')} fewer`);
        if (best.hours < current.hours) gains.push(`${Math.round(current.hours - best.hours)} h less on the road`);
        if (best.cost < current.cost) gains.push(`${inr(current.cost - best.cost)} less per person on tickets`);
        const altitudeNote = stops.some((id) => getDestination(id).acclimatization) && best.days < current.days
          ? ' It also climbs to altitude gradually instead of flying straight up, so you need fewer rest days.'
          : '';
        add({
          id: 'reorder', kind: 'order', priority: 85,
          title: `Visit in this order: ${best.order.map(name).join(' → ')}`,
          detail: `The same stops in a different sequence: ${gains.join(', ')}.${altitudeNote}`,
          impact: gains,
          action: { label: 'Reorder stops', patch: { stops: best.order } },
        });
      }
    }
  }

  // 4. A key sight falls on its weekly closing day
  for (const s of builtStops) {
    for (const m of s.missed ?? []) {
      if (m.reason !== 'closed' || !m.key) continue;
      const stayDays = built.days.filter((d) => d.cityId === s.cityId && d.type === 'explore');
      const closed = getDestination(s.cityId).attractions.find((a) => (a.name ?? a) === m.name)?.closed ?? [];
      const shift = [1, -1, 2, -2].find((k) => addDays(req.startDate, k) >= todayISO() && stayDays.some((d) => !closed.includes((weekdayOf(d.date) + k + 7) % 7)));
      if (shift === undefined) continue;
      const newStart = addDays(req.startDate, shift);
      const newDay = stayDays.map((d) => addDays(d.date, shift)).find((date) => !closed.includes(weekdayOf(date)));
      add({
        id: `weekday-${s.cityId}`, kind: 'dates', priority: 92,
        title: `Start ${Math.abs(shift) === 1 ? 'a day' : `${Math.abs(shift)} days`} ${shift > 0 ? 'later' : 'earlier'} to see ${m.name.split(' at ')[0]}`,
        detail: `Your time in ${s.name} falls on a ${m.weekday}, when ${m.name.split(' at ')[0]} is closed, so the plan currently skips it. Starting on ${longDate(newStart)} puts ${s.name} on a ${WEEKDAYS[weekdayOf(newDay)]}.`,
        impact: ['Adds a must-see'],
        action: { label: `Start ${longDate(newStart)}`, patch: { startDate: newStart } },
      });
    }
  }

  // 5. Budget: concrete savings, measured
  if (req.budget && built.budget.total > req.budget) {
    const over = built.budget.total - req.budget;
    if (req.preference !== 'cheapest') {
      const t = await trial({ preference: 'cheapest' });
      if (t && t.total < built.budget.total - 1000 && t.shortfall <= shortfall) {
        const changed = t.journeys.filter((j) => {
          const cur = solution.journeys.find((x) => x.from === j.from && x.to === j.to);
          return cur && cur.route?.id !== j.route?.id;
        }).map((j) => `${name(j.from)} → ${name(j.to)} by ${MODE[j.route.legs[0].mode]}`);
        add({
          id: 'cheaper-routes', kind: 'budget', priority: 80,
          title: 'Switch to the cheapest routes',
          detail: `${changed.length ? `${changed.slice(0, 3).join(', ')}. ` : ''}The trip comes to ${inr(t.total)}, ${t.total <= req.budget ? 'within' : `still ${inr(t.total - req.budget)} over`} your budget.`,
          impact: [`Saves ${inr(built.budget.total - t.total)}`],
          action: { label: 'Use cheapest routes', patch: { preference: 'cheapest' } },
        });
      }
    }
    const tierIdx = STAY_TIERS.indexOf(req.stayTier);
    if (tierIdx > 0) {
      const lower = STAY_TIERS[tierIdx - 1];
      const est = estimateBudget({ days: built.days, journeys: solution.journeys, travellers: req.travellers, stayTier: lower });
      const saving = built.budget.total - est.total;
      add({
        id: 'stay-tier', kind: 'budget', priority: saving >= over ? 82 : 76,
        title: `Book ${lower} stays`,
        detail: `Stays cost ${inr(built.budget.categories.stays)} now. ${lower === 'budget' ? 'Guesthouses and homestays' : 'Mid-range hotels'} bring the trip to ${inr(est.total)}, ${est.total <= req.budget ? 'within' : `${inr(est.total - req.budget)} over`} your budget.`,
        impact: [`Saves ${inr(saving)}`],
        action: { label: `Use ${lower} stays`, patch: { stayTier: lower } },
      });
    }
  } else if (req.budget && built.budget.total < req.budget * 0.7 && req.stayTier !== 'luxury') {
    const higher = STAY_TIERS[STAY_TIERS.indexOf(req.stayTier) + 1];
    const est = estimateBudget({ days: built.days, journeys: solution.journeys, travellers: req.travellers, stayTier: higher });
    if (est.total <= req.budget) {
      add({
        id: 'upgrade', kind: 'budget', priority: 30,
        title: `Your budget covers ${higher} stays`,
        detail: `You’re ${inr(req.budget - built.budget.total)} under budget. ${higher === 'luxury' ? 'Heritage and luxury hotels' : 'Comfortable mid-range hotels'} would bring the trip to ${inr(est.total)}.`,
        impact: [`${inr(req.budget - est.total)} still spare`],
        action: { label: `Use ${higher} stays`, patch: { stayTier: higher } },
      });
    }
  }

  // 6. Off-season stops: move dates, or swap for something in season
  const offSeason = builtStops.filter((s) => s.arrive && !getDestination(s.cityId).bestMonths.includes(monthOf(s.arrive)));
  if (offSeason.length && !out.some((s) => s.id === 'move-open')) {
    for (let k = 1; k <= 11; k++) {
      const start = addMonths(req.startDate, k);
      if (start < todayISO()) continue;
      const fits = builtStops.every((s) => {
        const d = getDestination(s.cityId);
        const m = monthOf(addDays(start, offsetOf(s.cityId)));
        return d.bestMonths.includes(m) && isOpen(d, m);
      });
      if (fits) {
        add({
          id: 'move-season', kind: 'dates', priority: 70,
          title: `Every stop is in season in ${monthName(monthOf(start))}`,
          detail: `${offSeason.map((s) => seasonReason(s.cityId, s.arrive)).join(' ')} Starting on ${longDate(start)} puts each stop in its best months.`,
          impact: [`Fixes ${plural(offSeason.length, 'season warning')}`],
          action: { label: `Move to ${longDate(start)}`, patch: { startDate: start } },
        });
        break;
      }
    }
    for (const s of offSeason.slice(0, 2)) {
      if (shut.some((x) => x.cityId === s.cityId)) continue;
      const month = monthOf(s.arrive);
      const alt = alternativeFor(s.cityId, month, inTrip);
      if (!alt) continue;
      add({
        id: `season-swap-${s.cityId}`, kind: 'swap', priority: 60,
        title: `${alt.name} suits ${monthName(month)} better than ${s.name}`,
        detail: `${seasonReason(s.cityId, s.arrive)} ${alt.name} (${alt.region}) is at its best in ${monthName(month)}.`,
        impact: ['Keeps your dates'],
        action: { label: `Swap in ${alt.name}`, patch: { stops: stops.map((x) => (x === s.cityId ? alt.id : x)) } },
      });
    }
  }

  // 7. Weather-exposed route with no slack
  // Only real threats: heavy rain, snow or storms (forecast, reported, or typical for the month), not ordinary drizzle.
  const risky = solution.journeys.filter((j) => j.route?.risk?.some((r) => /Heavy|Thunderstorm/.test(r.reason)));
  if (risky.length && !(solution.allocation?.buffers?.length) && shortfall === 0) {
    const j = risky[0];
    add({
      id: 'buffer', kind: 'weather', priority: 65,
      title: `Add a spare day before ${name(j.from)} → ${name(j.to)}`,
      detail: `${j.route.risk.find((r) => /Heavy|Thunderstorm/.test(r.reason)).reason} on that route. One day of slack means a closure costs you a day of sightseeing, not a missed onward connection.`,
      impact: ['Protects the plan'],
      action: { label: 'Add 1 day', patch: { days: req.days + 1 } },
    });
  }

  // 8. Must-sees that didn't fit
  if (shortfall === 0) {
    const tight = builtStops.find((s) => (s.missed ?? []).some((m) => m.reason === 'time' && m.key));
    if (tight) {
      const m = tight.missed.find((x) => x.reason === 'time' && x.key);
      add({
        id: `missed-${tight.cityId}`, kind: 'time', priority: 75,
        title: `One more day in ${tight.name} for ${m.name}`,
        detail: `With ${plural(tight.stayDays, 'day')} there, the plan can’t fit ${m.name}.`,
        impact: ['Adds a must-see'],
        action: { label: 'Add 1 day', patch: { days: req.days + 1 } },
      });
    }
  }

  // 9. Free days worth filling: a nearby place that fits the trip
  const free = builtStops.reduce((n, s) => n + (s.leisureDays ?? 0), 0);
  if (free >= 2 && shortfall === 0 && stops.length < 6) {
    const tripKinds = new Set(stops.flatMap((id) => getDestination(id).kind));
    let best = null;
    for (const s of builtStops) {
      const month = monthOf(s.arrive);
      for (const c of connectionsFrom(s.cityId)) {
        const d = getDestination(c.to);
        if (d.transitOnly || inTrip.has(d.id) || c.hours > 9) continue;
        if (c.season && !c.season.includes(month)) continue;
        if (!d.bestMonths.includes(month) || !isOpen(d, month) || d.minDays > free) continue;
        if (!req.modes.includes(c.mode)) continue;
        const score = d.kind.filter((k) => tripKinds.has(k)).length * 3 + (d.trek || d.temple ? 1 : 0) - c.hours / 3;
        if (!best || score > best.score) best = { score, d, c, after: s.cityId };
      }
    }
    if (best) {
      const idx = stops.indexOf(best.after);
      const highlight = best.d.trek ? `the ${best.d.trek.name} trek` : best.d.temple ? best.d.temple.name : (getDestination(best.d.id).attractions[0]?.name ?? getDestination(best.d.id).attractions[0]);
      add({
        id: 'add-stop', kind: 'add', priority: 50,
        title: `Use your free days for ${best.d.name}`,
        detail: `The plan has ${plural(free, 'unscheduled day')}. ${best.d.name} is ${best.c.hours} h from ${name(best.after)} by ${MODE[best.c.mode]} and in season, with ${highlight}.`,
        impact: ['No extra days needed'],
        action: { label: `Add ${best.d.name}`, patch: { stops: [...stops.slice(0, idx + 1), best.d.id, ...stops.slice(idx + 1)] } },
      });
    }
  }

  // Keep the strongest, drop duplicates that would apply the same change
  const seen = new Set();
  return out
    .sort((a, b) => b.priority - a.priority)
    .filter((s) => {
      const key = JSON.stringify(s.action?.patch ?? s.id);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6)
    .map(({ priority, ...s }) => s);
}
