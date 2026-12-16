// The Express app, shared by the local/standalone server (server/index.js)
// and the Vercel serverless function (api/index.js).
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { planTrip } from './agent/planner.js';
import { replanTrip } from './agent/replan.js';
import { listDestinations } from './data/destinations.js';
import { CONNECTIONS } from './data/connections.js';

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/destinations', (_req, res) => {
  res.json({ destinations: listDestinations(), connections: CONNECTIONS.length });
});

app.post('/api/plan', async (req, res, next) => {
  try {
    res.json(await planTrip(req.body?.request ?? req.body, { conditions: req.body?.conditions }));
  } catch (err) {
    next(err);
  }
});

// Rebuild a plan after something changes: a route closes, or severe weather is reported.
app.post('/api/replan', async (req, res, next) => {
  try {
    const { request, previous, conditions, event } = req.body ?? {};
    if (!request || !previous) return res.status(400).json({ error: 'Send the trip request and the current plan to replan.' });
    res.json(await replanTrip({ request, previous, conditions, event }));
  } catch (err) {
    next(err);
  }
});

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
if (process.env.NODE_ENV === 'production' && existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'TravelMind hit an internal error while planning. Try again.' : err.message });
});

export default app;
