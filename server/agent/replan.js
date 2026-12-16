import { describeRoute, planTrip } from './planner.js';
import { normalizeConditions } from './request.js';
import { CONNECTIONS, getConnection } from '../data/connections.js';
import { getDestination } from '../data/destinations.js';

/**
 * Apply a new event (a connection becoming unavailable, or severe weather) on top of the
 * conditions already known, rebuild the plan, and explain what changed.
 */
export async function replanTrip({ request, previous, conditions = {}, event = null }, options = {}) {
  const merged = normalizeConditions(conditions);
  if (event) {
    if (event.type === 'connection-unavailable') {
      if (!getConnection(event.connectionId)) {
        const err = new Error('That connection is not part of this plan.');
        err.status = 400;
        throw err;
      }
      const reason = event.reason || 'Reported unavailable';
      for (const id of affectedConnections(event.connectionId, event.scope)) {
        if (!merged.blocked.some((b) => b.connectionId === id)) merged.blocked.push({ connectionId: id, reason });
      }
    } else if (event.type === 'weather') {
      merged.weather.push({ cityId: event.cityId, from: event.from, to: event.to ?? event.from, severity: event.severity });
    }
  }
  const plan = await planTrip(request, { conditions: merged, previous, ...options });
  plan.diff = previous ? diffPlans(previous, plan) : null;
  return plan;
}

const SURFACE = { bus: 'road', taxi: 'road', train: 'rail', flight: 'air' };

/**
 * scope 'service' closes one service (a cancelled flight, a sold-out train).
 * scope 'corridor' closes everything on the same surface between the two cities
 * (a landslide closes the road for buses and taxis alike; an airport closure grounds all flights).
 */
export function affectedConnections(connectionId, scope = 'service') {
  const conn = getConnection(connectionId);
  if (scope !== 'corridor') return [conn.id];
  return CONNECTIONS.filter((c) =>
    ((c.from === conn.from && c.to === conn.to) || (c.from === conn.to && c.to === conn.from))
    && SURFACE[c.mode] === SURFACE[conn.mode]).map((c) => c.id);
}

export function diffPlans(before, after) {
  const routeChanges = [];
  for (const j of after.journeys) {
    const prev = before.journeys.find((p) => p.from === j.from && p.to === j.to);
    if (!prev) {
      routeChanges.push({ from: j.from, to: j.to, kind: 'new', before: null, after: describeRoute(j.route) });
    } else if (prev.route?.id !== j.route?.id) {
      routeChanges.push({ from: j.from, to: j.to, kind: 'rerouted', before: describeRoute(prev.route), after: describeRoute(j.route) });
    }
  }
  for (const p of before.journeys) {
    if (!after.journeys.some((j) => j.from === p.from && j.to === p.to)) {
      routeChanges.push({ from: p.from, to: p.to, kind: 'removed', before: describeRoute(p.route), after: null });
    }
  }

  const dateShifts = [];
  for (const s of after.stops) {
    const prev = before.stops.find((b) => b.cityId === s.cityId);
    if (prev && (prev.arrive !== s.arrive || prev.stayDays !== s.stayDays)) {
      dateShifts.push({ cityId: s.cityId, name: s.name, beforeArrive: prev.arrive, afterArrive: s.arrive, beforeDays: prev.stayDays, afterDays: s.stayDays });
    }
  }
  const droppedStops = before.stops
    .filter((s) => !after.stops.some((a) => a.cityId === s.cityId))
    .map((s) => ({ cityId: s.cityId, name: getDestination(s.cityId).name }));

  return {
    routeChanges,
    dateShifts,
    droppedStops,
    costDelta: after.budget.total - before.budget.total,
    daysDelta: after.days.length - (before.summary?.days ?? before.days.length),
    verdictBefore: before.feasibility.verdict,
    verdictAfter: after.feasibility.verdict,
  };
}
