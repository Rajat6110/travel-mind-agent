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
  assert.ok(plan.suggestions.some((s) => /budget stays/.test(s)));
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
