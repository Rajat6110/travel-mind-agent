import { getDestination } from '../data/destinations.js';
import { getConnection } from '../data/connections.js';
import { addDays, monthName } from '../tools/dates.js';
import { createWeatherService } from '../tools/weather.js';
import { findRoutes } from '../tools/routing.js';
import { researchDestination } from '../tools/research.js';
import { estimateBudget } from '../tools/budget.js';
import { evaluateFeasibility } from '../tools/feasibility.js';
import { activitiesPerDay, normalizeConditions, normalizeRequest } from './request.js';
import { fillStay, planStayDays, trekItems } from '../tools/scheduler.js';
import { advise } from './advisor.js';

const MAX_SOLVE_ITERATIONS = 5;
const name = (id) => getDestination(id).name;
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const MODE_LABEL = { flight: 'flight', train: 'train', bus: 'bus', taxi: 'road' };
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

export function describeRoute(route) {
  if (!route) return 'no route';
  const via = route.legs.slice(0, -1).map((l) => name(l.to));
  const modes = [...new Set(route.legs.map((l) => MODE_LABEL[l.mode]))].join(' + ');
  return `${modes}${via.length ? ` via ${via.join(', ')}` : ''} (${route.hours} h, ${inr(route.cost)})`;
}

function createTrace() {
  const steps = [];
  return {
    steps,
    log(phase, title, detail, status = 'ok', extra = {}) {
      steps.push({ step: steps.length + 1, phase, title, detail, status, ...extra });
    },
  };
}

/**
 * Plan a trip. `conditions` are disruptions reported after an earlier plan (closed connections,
 * severe weather); `previous` is that earlier plan, used to explain what changed and why.
 */
export async function planTrip(rawRequest, { conditions: rawConditions = {}, previous = null, weatherOptions = {} } = {}) {
  const req = normalizeRequest(rawRequest);
  const conditions = normalizeConditions(rawConditions);
  const trace = createTrace();
  const weather = createWeatherService({ simulated: conditions.weather, ...weatherOptions });
  const blocked = new Map(conditions.blocked.map((b) => [b.connectionId, b]));
  const ctx = { req, weather, blocked };

  // 1. Understand the brief
  const route = [req.origin, ...req.stops, ...(req.returnToOrigin ? [req.origin] : [])].map(name).join(' → ');
  trace.log('understand', 'Read the trip brief',
    `${route}. ${req.days} days from ${req.startDate}, ${req.travellers} traveller${req.travellers > 1 ? 's' : ''}` +
    `${req.budget ? `, budget ${inr(req.budget)}` : ', no budget cap'}, ${req.stayTier} stays, ${req.preference} routing.`, 'info');
  if (conditions.blocked.length || conditions.weather.length) {
    const parts = [
      ...conditions.blocked.map((b) => {
        const c = getConnection(b.connectionId);
        return `${c.operator}, ${name(c.from)} → ${name(c.to)}: ${lowerFirst(b.reason)}`;
      }),
      ...conditions.weather.map((w) => `${w.severity === 'storm' ? 'Thunderstorms' : w.severity === 'heavy-snow' ? 'Heavy snow' : 'Heavy rain'} at ${name(w.cityId)} from ${w.from}${w.to !== w.from ? ` to ${w.to}` : ''}`),
    ];
    trace.log('understand', 'Took in changed conditions', parts.join('; '), 'warn');
  }

  // 2. Research each destination (approximate dates are fine for seasonality)
  let cursor = 0;
  const research = req.stops.map((id) => {
    const r = researchDestination(id, addDays(req.startDate, cursor));
    cursor += getDestination(id).idealDays + 1;
    trace.log('research', `Researched ${r.name}`,
      `${r.region}, ${r.altitude.toLocaleString('en-IN')} m. ${monthName(r.month)} averages ${r.climate.high}°/${r.climate.low}° with ${r.climate.rainMm} mm rain, ` +
      `${r.inSeason ? 'in season' : 'off-season'}. ${r.cautions.length ? r.cautions.join(' ') : r.notes}`,
      r.inSeason && !r.cautions.length ? 'ok' : 'warn', { tool: 'research_destination' });
    return r;
  });

  // 3. Route, allocate and adapt
  const adjustments = [];
  const droppedStops = [];
  let stops = [...req.stops];
  let prefs = {};
  let solution = await solveWithDrops();

  async function solveWithDrops() {
    for (;;) {
      const sol = await solve(ctx, stops, prefs);
      if (!sol.unreachable) return sol;
      const j = sol.unreachable;
      const stopIdx = stops.indexOf(j.to) >= 0 ? stops.indexOf(j.to) : stops.indexOf(j.from);
      const reasons = j.search.rejected.slice(0, 3).map((r) => `${r.connection.operator}: ${r.reason}`).join('; ');
      if (stopIdx < 0 || stops.length <= 1) {
        trace.log('route', `No way to travel ${name(j.from)} → ${name(j.to)}`, reasons || 'No connections between these cities.', 'fail', { tool: 'find_routes' });
        return sol;
      }
      const dropped = stops[stopIdx];
      trace.log('adjust', `Skipped ${name(dropped)}: unreachable`,
        `Every route ${name(j.from)} → ${name(j.to)} on ${j.date} is closed (${reasons || 'no connections'}). Rebuilt the trip without it.`, 'warn');
      adjustments.push({ type: 'drop-stop', text: `Skipped ${name(dropped)}: no open route on ${j.date}.` });
      droppedStops.push({ cityId: dropped, name: name(dropped), reason: 'unreachable' });
      stops = stops.filter((s) => s !== dropped);
      prefs = {};
    }
  }

  // Log the routing decisions, with investigation detail when a previous route broke
  for (const j of solution.journeys) logJourney(trace, j, previous, blocked);

  // 3a. Not enough days: switch the slowest journeys to faster options
  if (solution.allocation?.shortfall > 0) {
    const candidates = [];
    for (const j of solution.journeys) {
      const fastest = j.search.all.reduce((best, o) => (!best || o.travelDays < best.travelDays || (o.travelDays === best.travelDays && o.hours < best.hours) ? o : best), null);
      if (fastest && fastest.travelDays < j.route.travelDays) candidates.push({ index: j.index, saves: j.route.travelDays - fastest.travelDays, j, fastest });
    }
    candidates.sort((a, b) => b.saves - a.saves);
    for (const c of candidates) {
      if (solution.allocation.shortfall <= 0) break;
      // Pin the exact faster route, then check the trip really got shorter before claiming it.
      const before = solution.allocation.shortfall;
      const prevPrefs = prefs;
      const prevSolution = solution;
      prefs = { ...prefs, [c.index]: { routeId: c.fastest.id } };
      solution = await solveWithDrops();
      const saved = before - (solution.allocation?.shortfall ?? before);
      if (saved <= 0 || solution.unreachable) {
        prefs = prevPrefs;
        solution = prevSolution;
        continue;
      }
      const lostRest = getDestination(c.j.to).acclimatization && c.fastest.legs.at(-1).mode === 'flight' && c.j.route.legs.at(-1).mode !== 'flight';
      trace.log('adjust', `Sped up ${name(c.j.from)} → ${name(c.j.to)}`,
        `Short on days, so switched from ${describeRoute(c.j.route)} to ${describeRoute(c.fastest)}, saving ${saved} day${saved > 1 ? 's' : ''}.` +
        (lostRest ? ` Flying in means an extra rest day in ${name(c.j.to)} to acclimatize.` : ''), 'warn');
      adjustments.push({ type: 'faster-route', text: `Switched ${name(c.j.from)} → ${name(c.j.to)} to ${MODE_LABEL[c.fastest.legs[0].mode]} to save ${saved} day${saved > 1 ? 's' : ''}${lostRest ? ', with an extra rest day on arrival' : ''}.` });
    }
  }

  // 3b. Still short and allowed to drop stops: drop the stop that frees the most days
  while (solution.allocation?.shortfall > 0 && req.allowDropStops && stops.length > 1) {
    const victim = [...stops].sort((a, b) => getDestination(b).minDays - getDestination(a).minDays)[0];
    stops = stops.filter((s) => s !== victim);
    droppedStops.push({ cityId: victim, name: name(victim), reason: 'time' });
    trace.log('adjust', `Dropped ${name(victim)} to fit your dates`, `Even with the fastest routes the trip ran ${solution.allocation.shortfall} day(s) over.`, 'warn');
    adjustments.push({ type: 'drop-stop', text: `Dropped ${name(victim)} so the trip fits in ${req.days} days.` });
    solution = await solveWithDrops();
  }

  // 4. Build days, weather and budget
  let built = await buildPlanBody(ctx, stops, solution);

  // 4a. Over budget: try cheaper routes where the dates still work
  if (req.budget && built.budget.total > req.budget && solution.journeys.every((j) => j.route)) {
    for (const j of [...solution.journeys].sort((a, b) => b.route.cost - a.route.cost)) {
      if (built.budget.total <= req.budget) break;
      const cheaper = j.search.all.filter((o) => o.cost < j.route.cost).sort((a, b) => a.cost - b.cost)[0];
      if (!cheaper) continue;
      const trialPrefs = { ...prefs, [j.index]: 'cheapest' };
      const trial = await solve(ctx, stops, trialPrefs);
      if (trial.unreachable || trial.allocation.shortfall > (solution.allocation.shortfall || 0)) continue;
      const trialBody = await buildPlanBody(ctx, stops, trial);
      if (trialBody.budget.total >= built.budget.total) continue;
      const newRoute = trial.journeys[j.index].route;
      trace.log('adjust', `Saved money on ${name(j.from)} → ${name(j.to)}`,
        `Over budget, so swapped ${describeRoute(j.route)} for ${describeRoute(newRoute)}. Trip total drops by ${inr(built.budget.total - trialBody.budget.total)}.`, 'warn');
      adjustments.push({ type: 'cheaper-route', text: `Took the ${MODE_LABEL[newRoute.legs[0].mode]} for ${name(j.from)} → ${name(j.to)} to save ${inr(built.budget.total - trialBody.budget.total)}.` });
      prefs = trialPrefs;
      solution = trial;
      built = trialBody;
    }
  }

  trace.log('budget', 'Estimated costs',
    `${inr(built.budget.total)} for ${req.travellers} (${inr(built.budget.perPerson)} each): transport ${inr(built.budget.categories.transport)}, stays ${inr(built.budget.categories.stays)}, food ${inr(built.budget.categories.food)}, plus 10% contingency.`,
    req.budget && built.budget.total > req.budget ? 'warn' : 'ok', { tool: 'estimate_budget' });

  // 6. Feasibility
  const feasibility = evaluateFeasibility({
    request: req,
    journeys: solution.journeys,
    allocation: solution.allocation ?? { shortfall: 0, spare: 0 },
    budget: built.budget,
    research: research.filter((r) => stops.includes(r.cityId)),
    days: built.days,
    droppedStops,
    stops: built.stops,
  });
  const fails = feasibility.checks.filter((c) => c.status !== 'pass');
  trace.log('feasibility', 'Checked feasibility',
    `${feasibility.verdict === 'feasible' ? 'Feasible' : feasibility.verdict === 'not-feasible' ? 'Not feasible' : 'Feasible with cautions'} (score ${feasibility.score}/100).` +
    (fails.length ? ` Watch: ${fails.map((c) => c.label.toLowerCase()).join(', ')}.` : ''),
    feasibility.verdict === 'feasible' ? 'ok' : feasibility.verdict === 'not-feasible' ? 'fail' : 'warn', { tool: 'evaluate_feasibility' });

  // 7. Advise: concrete, measured improvements the traveller can apply in one click
  const trial = async (patch) => {
    const ctx2 = { ...ctx, req: { ...req, ...patch } };
    const sol = await solve(ctx2, stops, {});
    if (!sol || sol.unreachable) return null;
    const body = await buildPlanBody(ctx2, stops, sol);
    return { total: body.budget.total, shortfall: sol.allocation.shortfall, journeys: sol.journeys };
  };
  const suggestions = await advise({ ctx, stops, solution, built, feasibility, trial });
  if (suggestions.length) {
    trace.log('advise', `Found ${suggestions.length} way${suggestions.length > 1 ? 's' : ''} to improve the plan`,
      suggestions.map((x) => x.title).join('. ') + '.', 'info', { tool: 'advise' });
  }

  const counts = { forecast: 0, climate: 0, simulated: 0 };
  for (const d of built.days) if (d.weather) counts[d.weather.source] += 1;

  return {
    request: req,
    conditions,
    originAltitude: getDestination(req.origin).altitude,
    summary: {
      title: [req.origin, ...stops, ...(req.returnToOrigin ? [req.origin] : [])].map(name).join(' → '),
      startDate: req.startDate,
      endDate: addDays(req.startDate, built.days.length - 1),
      days: built.days.length,
      travellers: req.travellers,
    },
    stops: built.stops,
    journeys: solution.journeys.map((j) => ({
      index: j.index,
      from: j.from,
      to: j.to,
      fromName: name(j.from),
      toName: name(j.to),
      date: j.date,
      route: j.route,
      alternatives: j.search.options.filter((o) => o.id !== j.route?.id).slice(0, 3),
      // Only report closures on direct connections between the two cities; others are just paths not taken.
      rejected: j.search.rejected.filter((r) => [r.connection.from, r.connection.to].every((c) => c === j.from || c === j.to)),
    })),
    days: built.days,
    budget: built.budget,
    feasibility,
    adjustments,
    suggestions,
    droppedStops,
    weatherSources: counts,
    trace: trace.steps,
  };
}

/** Pick routes and allocate days until travel days and dates agree with each other. */
async function solve(ctx, stops, prefs) {
  const { req, weather, blocked } = ctx;
  const nodes = [req.origin, ...stops, ...(req.returnToOrigin ? [req.origin] : [])];
  const pairs = nodes.slice(1).map((to, i) => ({ index: i, from: nodes[i], to }));
  let travelDays = pairs.map(() => 1);
  let arrivalModes = pairs.map(() => null);
  let riskyDepartures = pairs.map(() => false);
  let result = null;

  for (let iter = 0; iter < MAX_SOLVE_ITERATIONS; iter++) {
    const allocation = allocate(req, stops, travelDays, arrivalModes, riskyDepartures);
    const departDays = [];
    let day = 0;
    pairs.forEach((p, i) => {
      departDays.push(day);
      day += travelDays[i] + (i < stops.length ? allocation.stayDays[i] : 0);
    });

    const searches = await Promise.all(pairs.map((p, i) => findRoutes(p.from, p.to, {
      date: addDays(req.startDate, departDays[i]),
      preference: typeof prefs[i] === 'string' ? prefs[i] : req.preference,
      weather,
      blocked,
      modes: req.modes,
    })));

    const journeys = pairs.map((p, i) => ({
      ...p,
      date: addDays(req.startDate, departDays[i]),
      departDay: departDays[i],
      search: searches[i],
      route: (prefs[i]?.routeId && searches[i].all.find((o) => o.id === prefs[i].routeId)) || searches[i].options[0] || null,
    }));
    const missing = journeys.find((j) => !j.route);
    if (missing) return { unreachable: missing, journeys };

    const nextTravel = journeys.map((j) => j.route.travelDays);
    const nextModes = journeys.map((j) => j.route.legs.at(-1).mode);
    const nextRisk = journeys.map((j) => j.route.risk.length > 0);
    result = { journeys, allocation, stops };
    const stable = nextTravel.every((v, i) => v === travelDays[i])
      && nextModes.every((v, i) => v === arrivalModes[i])
      && nextRisk.every((v, i) => v === riskyDepartures[i]);
    if (stable) break;
    travelDays = nextTravel;
    arrivalModes = nextModes;
    riskyDepartures = nextRisk;
  }
  return result;
}

/** Split the trip's days between travel and stays. */
export function allocate(req, stops, travelDays, arrivalModes, riskyDepartures) {
  const needs = stops.map((id, i) => {
    const d = getDestination(id);
    let min = d.minDays;
    let acclim = 0;
    if (d.acclimatization) {
      acclim = arrivalModes[i] === 'flight' ? 2 : 1;
      min = Math.max(min, acclim + 1);
    }
    return { min, ideal: Math.max(d.idealDays, min), acclim };
  });
  const stayDays = needs.map((n) => n.min);
  const travelTotal = travelDays.reduce((s, v) => s + v, 0);
  const spare = req.days - travelTotal - stayDays.reduce((s, v) => s + v, 0);
  let remaining = Math.max(0, spare);
  const buffers = new Set();

  // Reach ideal length at each stop, in trip order
  needs.forEach((n, i) => {
    const add = Math.min(n.ideal - stayDays[i], remaining);
    stayDays[i] += add;
    remaining -= add;
  });
  // Weather buffer before journeys that carry a weather risk (journey i+1 leaves stop i)
  stops.forEach((_, i) => {
    if (remaining > 0 && riskyDepartures[i + 1]) {
      stayDays[i] += 1;
      buffers.add(i);
      remaining -= 1;
    }
  });
  // Spread leftover days, favouring places with more to see
  const order = stops.map((id, i) => ({ i, weight: getDestination(id).attractions.length })).sort((a, b) => b.weight - a.weight);
  let guard = 0;
  while (remaining > 0 && guard++ < 100) {
    let placed = false;
    for (const { i } of order) {
      if (remaining <= 0) break;
      if (stayDays[i] < needs[i].ideal + 2) {
        stayDays[i] += 1;
        remaining -= 1;
        placed = true;
      }
    }
    if (!placed) {
      stayDays[order[0].i] += remaining;
      remaining = 0;
    }
  }

  return {
    stayDays,
    acclim: needs.map((n) => n.acclim),
    buffers: [...buffers],
    spare: Math.max(0, spare),
    shortfall: spare < 0 ? -spare : 0,
    acclimatizationShort: null,
  };
}

function hhmm(hours) {
  const total = Math.round(hours * 60);
  const day = Math.floor(total / (24 * 60));
  const h = Math.floor((total % (24 * 60)) / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}${day ? ` (+${day})` : ''}`;
}

function scheduleLegs(route, startHour) {
  const items = [];
  let t = startHour;
  route.legs.forEach((leg, i) => {
    if (i > 0) t += 1.5;
    items.push({ time: hhmm(t), text: `${leg.operator}: ${name(leg.from)} to ${name(leg.to)}, ${leg.hours} h` , kind: 'leg', mode: leg.mode });
    t += leg.hours;
  });
  const dest = getDestination(route.legs.at(-1).to);
  items.push({ time: hhmm(t), text: dest.base ? `Arrive in ${dest.base}, the base for ${dest.name}` : `Arrive in ${dest.name}`, kind: 'arrive' });
  return items;
}

async function buildPlanBody(ctx, stops, solution) {
  const { req, weather } = ctx;
  const days = [];
  const stopsOut = [];
  if (!solution?.journeys || solution.unreachable) {
    return { days, stops: stopsOut, budget: estimateBudget({ days, journeys: [], travellers: req.travellers, stayTier: req.stayTier }) };
  }
  const { journeys, allocation } = solution;
  const perDay = activitiesPerDay(req.pace);

  for (const j of journeys) {
    const r = j.route;
    const isFinal = j.index === journeys.length - 1 && req.returnToOrigin;
    const overnight = r.travelDays === 1 && r.legs.length === 1 && r.legs[0].overnight;

    for (let t = 0; t < r.travelDays; t++) {
      const lastTravelDay = t === r.travelDays - 1;
      const day = { type: 'travel', journeyIndex: j.index, cityId: j.to, title: `${name(j.from)} to ${name(j.to)}`, items: [] };
      if (overnight) {
        day.cityId = j.from;
        day.night = 'vehicle';
        day.items.push({ text: j.index === 0 ? `Daytime free in ${name(j.from)} before the overnight departure` : `Last day in ${name(j.from)}: ${getDestination(j.from).leisure ?? 'time to wander'}`, kind: 'note' });
        day.items.push(...scheduleLegs(r, 20));
        day.items.at(-1).text += ' next morning';
      } else if (r.travelDays > 1) {
        if (t === 0) day.items.push(...scheduleLegs(r, 6).slice(0, 1));
        day.items.push({ text: lastTravelDay ? `Continue the journey and arrive in ${getDestination(j.to).base ?? name(j.to)} by evening` : 'Overnight halt en route', kind: lastTravelDay ? 'arrive' : 'note' });
        if (!lastTravelDay) day.night = 'en-route';
        day.title = `${name(j.from)} to ${name(j.to)}${r.travelDays > 1 ? `, day ${t + 1} of ${r.travelDays}` : ''}`;
      } else {
        day.items.push(...scheduleLegs(r, r.legs[0].mode === 'flight' ? 7 : 7.5));
        if (r.hours <= 5 && !isFinal) day.items.push({ text: 'Evening: settle in and wander near your stay', kind: 'note' });
      }
      if (isFinal && lastTravelDay) day.items.push({ text: 'Trip ends. Welcome home.', kind: 'note' });
      days.push(day);
    }

    const stopIdx = j.index;
    if (stopIdx < stops.length) {
      const cityId = stops[stopIdx];
      const d = getDestination(cityId);
      const stay = allocation.stayDays[stopIdx];
      const acclim = allocation.acclim[stopIdx];
      const hasBuffer = allocation.buffers.includes(stopIdx);
      const arriveIndex = days.length;
      const layout = planStayDays(d, { stay, acclim, hasBuffer });
      layout.forEach((slot) => {
        const day = { cityId, items: [], type: slot.type, stopIndex: stopIdx };
        if (slot.type === 'acclimatize') {
          day.title = `Rest day in ${d.name}`;
          day.items.push({ text: 'Acclimatize: hydrate, no exertion, short walks only', kind: 'note' });
          if (slot === layout.filter((x) => x.type === 'acclimatize').at(-1)) day.items.push({ time: 'Evening', text: 'Gentle stroll if you feel well', kind: 'activity' });
        } else if (slot.type === 'buffer') {
          day.title = `Spare day in ${d.name}`;
          day.items.push({ text: 'Kept free in case weather delays the next journey. Use it for anything you missed.', kind: 'note' });
        } else if (slot.type === 'trek') {
          day.title = `${d.trek.name}, day ${slot.stageIndex + 1} of ${d.trek.stages.length}`;
          day.stage = slot.stage;
          day.stageIndex = slot.stageIndex;
        } else {
          day.title = d.name;
          day.gentle = !!slot.gentle;
        }
        days.push(day);
      });
      stopsOut.push({
        cityId,
        name: d.name,
        region: d.region,
        altitude: d.altitude,
        kind: d.kind,
        trek: d.trek ? { name: d.trek.name, distanceKm: d.trek.distanceKm, maxAltitude: d.trek.maxAltitude, difficulty: d.trek.difficulty, days: d.trek.stages.length } : null,
        temple: d.temple ? { name: d.temple.name } : null,
        stayDays: stay,
        arriveDayIndex: arriveIndex,
      });
    }
  }

  // Dates, night locations and weather
  await Promise.all(days.map(async (day, i) => {
    day.index = i;
    day.date = addDays(req.startDate, i);
    if (!day.nightCityId) day.nightCityId = day.cityId;
    day.weather = await weather.forDate(day.cityId, day.date);
  }));
  // Now that dates and weather are known, schedule what to do each day
  const perStop = new Map();
  for (const s of stopsOut) {
    s.arrive = days[s.arriveDayIndex]?.date ?? null;
    s.depart = addDays(s.arrive, s.stayDays);
    const d = getDestination(s.cityId);
    const stayDays = days.filter((day) => day.stopIndex === stopsOut.indexOf(s) && day.cityId === s.cityId);
    for (const day of stayDays) {
      if (day.type === 'trek') day.items.push(...trekItems(d, day.stage, day.stageIndex, day.weather));
    }
    const result = fillStay(d, stayDays, perDay);
    const firstOpen = stayDays.find((day) => day.type === 'explore' || day.type === 'trek');
    if (d.temple?.note && firstOpen) firstOpen.items.push({ text: d.temple.note, kind: 'note' });
    s.missed = result.missed;
    s.leisureDays = result.leisureDays;
    perStop.set(s.cityId, result);
  }
  for (const day of days) {
    delete day.stage;
  }

  const budget = estimateBudget({ days, journeys, travellers: req.travellers, stayTier: req.stayTier });
  return { days, stops: stopsOut, budget };
}

function logJourney(trace, j, previous, blocked) {
  if (!j.route) return;
  const prev = previous?.journeys?.find((p) => p.from === j.from && p.to === j.to);
  const rejectedIds = new Set(j.search.rejected.map((r) => r.connection.connectionId));
  const brokenLeg = prev?.route?.legs.find((l) => blocked.has(l.connectionId) || rejectedIds.has(l.connectionId));

  if (brokenLeg && prev.route.id !== j.route.id) {
    const why = blocked.get(brokenLeg.connectionId)?.reason ?? j.search.rejected.find((r) => r.connection.connectionId === brokenLeg.connectionId)?.reason;
    trace.log('replan', `${brokenLeg.operator} is unavailable`,
      `${name(brokenLeg.from)} → ${name(brokenLeg.to)}: ${why}. Investigating alternatives for ${name(j.from)} → ${name(j.to)}.`, 'fail', { tool: 'find_routes' });
    const opts = j.search.options.slice(0, 4).map((o, i) => `${i === 0 ? 'Chosen' : 'Option'}: ${describeRoute(o)}${o.risk.length ? ', weather risk' : ''}`);
    trace.log('replan', `Found ${j.search.all.length} working route${j.search.all.length === 1 ? '' : 's'}`, opts.join('. ') + '.', 'ok', {
      tool: 'find_routes',
      alternatives: j.search.options.slice(0, 4).map((o) => ({ id: o.id, label: describeRoute(o), hours: o.hours, cost: o.cost, chosen: o.id === j.route.id })),
    });
    return;
  }

  const closedDirect = j.search.rejected.filter((r) => r.connection.from === j.from && r.connection.to === j.to);
  const detail = `${j.date}: ${describeRoute(j.route)}, best of ${j.search.all.length} working option${j.search.all.length === 1 ? '' : 's'}.` +
    (closedDirect.length ? ` Ruled out ${closedDirect.map((r) => `${r.connection.operator} (${lowerFirst(r.reason)})`).join(', ')}.` : '') +
    (j.route.risk.length ? ` Caution: ${lowerFirst(j.route.risk[0].reason)}.` : '');
  trace.log('route', `Routed ${name(j.from)} → ${name(j.to)}`, detail, j.route.risk.length || closedDirect.length ? 'warn' : 'ok', { tool: 'find_routes' });
}
