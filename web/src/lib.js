export async function api(path, body) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `The planner responded with ${res.status}. Check that the API server is running.`);
  return data;
}

/** The parts of a plan the server needs to explain what changed. */
export function slimPlan(plan) {
  return {
    summary: plan.summary,
    journeys: plan.journeys.map(({ from, to, route }) => ({ from, to, route })),
    stops: plan.stops,
    budget: { total: plan.budget.total },
    feasibility: { verdict: plan.feasibility.verdict },
  };
}

export const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export function shortDate(iso, opts = {}) {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC', ...opts });
}

export function weekday(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });
}

export function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function todayISO() {
  return new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
}

export const MODE_NAMES = { flight: 'Flight', train: 'Train', bus: 'Bus', taxi: 'Road' };

export const CONDITION_NAMES = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rain',
  snow: 'Snow',
  'heavy-rain': 'Heavy rain',
  'heavy-snow': 'Heavy snow',
  storm: 'Storms',
};

export const VERDICTS = {
  feasible: { label: 'Feasible', tone: 'ok' },
  'feasible-with-cautions': { label: 'Feasible, with cautions', tone: 'warn' },
  'not-feasible': { label: 'Not feasible as planned', tone: 'fail' },
};
