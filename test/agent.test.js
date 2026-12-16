import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planTrip, allocate } from '../server/agent/planner.js';
import { replanTrip, affectedConnections } from '../server/agent/replan.js';
import { normalizeRequest } from '../server/agent/request.js';
import { createWeatherService } from '../server/tools/weather.js';
import { addDays, todayISO } from '../server/tools/dates.js';

const himalaya = { origin: 'DEL', stops: ['MNL', 'LEH'], startDate: '2027-07-05', days: 12, travellers: 2, budget: 200000, stayTier: 'comfort' };
const legIds = (plan) => plan.journeys.flatMap((j) => j.route.legs.map((l) => l.connectionId));

test('plans a complete trip that fills the requested days', async () => {
  const plan = await planTrip(himalaya);
  assert.equal(plan.days.length, 12);
  assert.equal(plan.journeys.length, 3);
  assert.ok(plan.journeys.every((j) => j.route), 'every journey has a route');
  assert.equal(plan.days[0].date, '2027-07-05');
  assert.ok(plan.budget.total > 0);
  assert.notEqual(plan.feasibility.verdict, 'not-feasible');
  assert.ok(plan.trace.some((s) => s.phase === 'research'));
  assert.ok(plan.trace.some((s) => s.phase === 'feasibility'));
});

test('respects seasonal closures: no Manali–Leh highway in January', async () => {
  const plan = await planTrip({ ...himalaya, startDate: '2027-01-10' });
  assert.ok(!legIds(plan).some((id) => id.startsWith('MNL-LEH')), 'highway is closed in winter');
  const leh = plan.feasibility.checks.find((c) => c.id === 'season');
  assert.equal(leh.status, 'warn');
});

test('schedules two acclimatization days after flying into Leh', () => {
  const req = normalizeRequest({ origin: 'DEL', stops: ['LEH'], days: 8 });
  const byAir = allocate(req, ['LEH'], [1, 1], ['flight', 'flight'], [false, false]);
  const byRoad = allocate(req, ['LEH'], [2, 1], ['taxi', 'flight'], [false, false]);
  assert.equal(byAir.acclim[0], 2);
  assert.equal(byRoad.acclim[0], 1);
});

test('rebuilds the itinerary when the chosen route becomes unavailable', async () => {
  const request = { ...himalaya, budget: 0 };
  const before = await planTrip(request);
  const broken = before.journeys[1].route.legs[0].connectionId;

  const after = await replanTrip({ request, previous: before, event: { type: 'connection-unavailable', connectionId: broken, reason: 'Flight cancelled' } });

  assert.ok(!legIds(after).includes(broken), 'new plan avoids the broken connection');
  assert.ok(after.journeys.every((j) => j.route));
  assert.ok(after.diff.routeChanges.some((c) => c.kind === 'rerouted'));
  const investigation = after.trace.filter((s) => s.phase === 'replan');
  assert.ok(investigation.length >= 2, 'trace explains the investigation');
  assert.ok(investigation.at(-1).alternatives.length >= 2, 'alternatives were compared');
  assert.deepEqual(after.conditions.blocked.map((b) => b.connectionId), [broken]);
});

test('a corridor closure shuts every road service on that stretch', () => {
  const ids = affectedConnections('MNL-LEH-bus', 'corridor');
  assert.deepEqual(ids.sort(), ['MNL-LEH-bus', 'MNL-LEH-taxi']);
  assert.deepEqual(affectedConnections('MNL-LEH-bus', 'service'), ['MNL-LEH-bus']);
});

test('severe weather cutting off a stop makes the agent skip it and rebuild', async () => {
  const request = { origin: 'DEL', stops: ['SML', 'MNL'], startDate: '2027-10-05', days: 8, travellers: 2 };
  const before = await planTrip(request);
  const manali = before.stops.find((s) => s.cityId === 'MNL');
  const arrivalJourney = before.journeys.find((j) => j.to === 'MNL');
  const event = { type: 'weather', cityId: 'MNL', from: arrivalJourney.date, to: addDays(manali.depart, 1), severity: 'heavy-snow' };

  const after = await replanTrip({ request, previous: before, event });

  assert.ok(!after.stops.some((s) => s.cityId === 'MNL'), 'Manali is dropped');
  assert.equal(after.droppedStops[0].cityId, 'MNL');
  assert.ok(after.trace.some((s) => s.phase === 'adjust' && /Manali/.test(s.title)));
  assert.equal(after.days.length, 8, 'freed days are reused elsewhere');
});

test('switches to faster routes when days are short', async () => {
  const plan = await planTrip({ origin: 'DEL', stops: ['MNL', 'LEH'], startDate: '2027-07-05', days: 8, preference: 'cheapest', travellers: 1 });
  assert.ok(plan.adjustments.some((a) => a.type === 'faster-route'));
  assert.equal(plan.days.length, 8);
  assert.notEqual(plan.feasibility.verdict, 'not-feasible');
});

test('drops a stop to fit the dates only when allowed', async () => {
  const brief = { origin: 'DEL', stops: ['JAI', 'UDR', 'GOI', 'COK'], startDate: '2027-11-02', days: 6, travellers: 2 };
  const strict = await planTrip(brief);
  assert.equal(strict.feasibility.verdict, 'not-feasible');
  assert.ok(strict.suggestions.length > 0);
  const flexible = await planTrip({ ...brief, allowDropStops: true });
  assert.ok(flexible.droppedStops.length > 0);
  assert.ok(flexible.days.length <= 6);
});

test('looks for cheaper routes when over budget', async () => {
  const plan = await planTrip({ origin: 'DEL', stops: ['JAI', 'UDR'], startDate: '2027-11-02', days: 7, travellers: 2, budget: 40000, stayTier: 'comfort', preference: 'fastest' });
  assert.ok(plan.adjustments.some((a) => a.type === 'cheaper-route'));
  assert.ok(plan.suggestions.some((s) => s.id === 'stay-tier' && s.action.patch.stayTier === 'budget'));
});

test('falls back to climate normals when the live forecast fails', async () => {
  const weather = createWeatherService({ offline: false, fetchImpl: async () => { throw new Error('network down'); } });
  const w = await weather.forDate('DEL', addDays(todayISO(), 2));
  assert.equal(w.source, 'climate');
  assert.deepEqual(weather.failedCities(), ['DEL']);
});

test('uses the live forecast when available', async () => {
  const date = addDays(todayISO(), 1);
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({ daily: { time: [date], weather_code: [71], temperature_2m_max: [2], temperature_2m_min: [-6], precipitation_sum: [20], snowfall_sum: [14] } }),
  });
  const weather = createWeatherService({ offline: false, fetchImpl });
  const w = await weather.forDate('LEH', date);
  assert.equal(w.source, 'forecast');
  assert.equal(w.condition, 'heavy-snow');
});

test('rejects unknown destinations with a clear message', () => {
  assert.throws(() => normalizeRequest({ origin: 'DEL', stops: ['XYZ'] }), /isn’t a destination/);
  assert.throws(() => normalizeRequest({ origin: 'DEL', stops: [] }), /at least one destination/);
});

test('advisor never suggests flying straight up to altitude instead of climbing by road', async () => {
  const plan = await planTrip({ origin: 'DEL', stops: ['MNL', 'LEH'], startDate: '2027-07-05', days: 12, budget: 160000 });
  const reorder = plan.suggestions.find((s) => s.id === 'reorder');
  assert.ok(!reorder || reorder.action.patch.stops[0] !== 'LEH', 'does not suggest Leh first');
  assert.ok(plan.suggestions.every((s) => s.title && s.detail && s.action?.patch), 'every suggestion is actionable');
});

test('suggests a winter alternative or new dates when a temple is closed', async () => {
  const plan = await planTrip({ origin: 'DEL', stops: ['KED'], startDate: '2027-01-10', days: 6 });
  assert.equal(plan.feasibility.verdict, 'not-feasible');
  const ids = plan.suggestions.map((s) => s.id);
  assert.ok(ids.includes('move-open'));
  const swap = plan.suggestions.find((s) => s.id === 'swap-KED');
  assert.ok(swap, 'offers a swap');
  assert.equal(swap.action.patch.stops[0], 'SKR', 'Kedarkantha is the nearby winter trek');
});

test('moves the dates when a must-see is closed that weekday', async () => {
  // 2027-11-05 is a Friday: the only Agra day would miss the Taj Mahal
  const plan = await planTrip({ origin: 'DEL', stops: ['AGR', 'JAI'], startDate: '2027-11-04', days: 6 });
  const agra = plan.stops.find((s) => s.cityId === 'AGR');
  assert.ok(agra.missed.some((m) => m.reason === 'closed' && /Taj/.test(m.name)));
  const fix = plan.suggestions.find((s) => s.id === 'weekday-AGR');
  assert.ok(fix);
  const fixed = await planTrip({ origin: 'DEL', stops: ['AGR', 'JAI'], startDate: '2027-11-04', days: 6, ...fix.action.patch });
  const days = fixed.days.filter((d) => d.cityId === 'AGR' && d.type === 'explore');
  assert.ok(days.some((d) => d.items.some((i) => /Taj/.test(i.text))), 'applying the suggestion puts the Taj back in');
});

test('treks run as day-by-day stages and closed treks fail feasibility', async () => {
  const plan = await planTrip({ origin: 'DEL', stops: ['SKR'], startDate: '2027-01-08', days: 9 });
  const stages = plan.days.filter((d) => d.type === 'trek');
  assert.equal(stages.length, 4);
  assert.match(stages[2].items[0].text, /Summit/);
  const shut = await planTrip({ origin: 'DEL', stops: ['VOF'], startDate: '2027-12-05', days: 9 });
  assert.ok(shut.feasibility.checks.some((c) => c.id === 'open' && c.status === 'fail') || shut.feasibility.checks.some((c) => c.id === 'routes' && c.status === 'fail'));
});

test('schedules sunrise sights in the morning and sunset sights in the evening', async () => {
  const plan = await planTrip({ origin: 'DEL', stops: ['VNS'], startDate: '2027-11-10', days: 5, pace: 'packed' });
  const items = plan.days.filter((d) => d.type === 'explore').flatMap((d) => d.items);
  const dawn = items.find((i) => /Dawn boat/.test(i.text));
  const aarti = items.find((i) => /aarti/.test(i.text));
  assert.equal(dawn.time, 'Morning');
  assert.equal(aarti.time, 'Evening');
});
