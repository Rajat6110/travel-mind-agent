# TravelMind: autonomous travel planning agent

**Live demo: [travel-mind-agent.vercel.app](https://travel-mind-agent.vercel.app)**

TravelMind plans multi-city trips across India around real constraints: your dates, budget, group size, preferred ways to travel, the season, the weather, and altitude. When something changes (a flight is cancelled, a road closes after a landslide, or heavy snow is reported), it investigates alternatives and rebuilds the itinerary, then shows you exactly what changed and why.

<p align="center">
  <img src="docs/intro.gif" alt="TravelMind intro film: an aeroplane takes off over Ladakh, a train cut to the Taj Mahal, a cabin-window view of Varanasi, and the TravelMind logo" width="720">
</p>
<p align="center"><em>The intro film that opens the app: a journey from Ladakh to Munnar, with an aeroplane, train or window cut matching each leg.</em></p>

## Screenshots

**The planner.** Your constraints on the left, the plan in the middle, and the agent's reasoning on the right. Each stop gets a photo card, and the route strip shows every leg against altitude.

![Planner showing a Delhi, Manali, Leh trip with photo cards, suggestions, route strip and the agent log](docs/screenshots/planner.jpg)

**Suggestions you can apply.** Each one is worked out from your plan, states the reason with numbers, and replans in one click.

![Two suggestions: move the trip to September when every stop is in season, or swap Manali for Srinagar](docs/screenshots/suggestions.jpg)

**Replanning when a road closes.** Reporting the Manali–Leh road as closed makes the agent compare the working alternatives, reroute through Delhi, and show what changed. The broken red line marks the route that stopped working.

![Rebuilt plan after a landslide closes the Manali to Leh road](docs/screenshots/replan.jpg)

<table>
  <tr>
    <td width="50%"><strong>Temples</strong><br>A temple trail from Khajuraho to Varanasi and Bodh Gaya.<br><br><img src="docs/screenshots/temple-trail.jpg" alt="Temple trail from Delhi through Khajuraho, Varanasi and Bodh Gaya"></td>
    <td width="50%"><strong>Treks, day by day</strong><br>Tungnath and Kedarnath as staged trek days, with each night's camp and altitude.<br><br><img src="docs/screenshots/trek-itinerary.jpg" alt="Day-by-day itinerary for the Tungnath and Kedarnath treks"></td>
  </tr>
  <tr>
    <td width="50%"><strong>Intro: aeroplane cut</strong><br>The plane takes off out of the opening title and pulls Ladakh in behind it.<br><br><img src="docs/screenshots/intro-flight.jpg" alt="Intro film: a plane with a contrail reveals Pangong Tso"></td>
    <td width="50%"><strong>Intro: window cut</strong><br>The next city appears through a cabin window before you fly through it.<br><br><img src="docs/screenshots/intro-window.jpg" alt="Intro film: Varanasi seen through an aircraft window over Udaipur"></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/mobile.jpg" alt="TravelMind on a phone" width="300"><br><em>Works on phones too.</em></p>

## What the agent does

| Capability | How |
| --- | --- |
| Researches destinations | A curated knowledge base of 33 destinations covers cities, hills, 8 treks (Triund, Kheerganga, Kedarkantha, Tungnath–Chandrashila, Kedarnath, Valley of Flowers, Sandakphu, Vaishno Devi) and temples (Golden Temple, Mahabodhi, Khajuraho, Puri–Konark, Meenakshi, Hampi). Each entry has altitude, best months, temple opening seasons, trek stages, monthly climate normals, costs by stay tier, and attractions tagged by time of day, weekly closures and effort. |
| Checks weather | Live [Open-Meteo](https://open-meteo.com) forecast for dates within 15 days. Monthly climate normals beyond that, or when the forecast is unreachable. |
| Checks transportation | 105 intercity connections (flights, trains, buses, shared taxis), each with seasonal operation and weather exposure: mountain road, hill airport, monsoon road or coastal rail. |
| Plans routes | Enumerates multi-leg paths, rules out closed connections, then ranks the rest by your preference: fastest, balanced or cheapest. |
| Estimates expenses | Transport, stays (rooms for your group), food, activities and local travel per city, plus 10% contingency. |
| Evaluates feasibility | Checks dates, budget, reachability, season, weather on travel days, altitude acclimatization and travel load, then gives a score and a verdict. |
| Adjusts itineraries | If days are short, it switches to faster routes. If over budget, it picks cheaper routes that still fit the dates. If allowed, it drops a stop. |
| **Rebuilds on disruption** | When a route becomes unavailable it records what broke, compares the working alternatives, reroutes, skips a stop that can no longer be reached, reallocates the freed days and reports the differences. |

### Intro film

The first visit opens with a 20-second intro film: a journey across eight destinations from Ladakh to Munnar. Each cut matches how you travel that leg:

- **Flights:** an aeroplane crosses the screen trailing a contrail and pulls the next place in behind it.
- **On approach:** the next place appears in a cabin window, then you fly through it.
- **Train legs:** a fast rail sweep with speed streaks.
- **Other legs:** a road wipe, lattice blinds and an iris.

The film plays once per browser session. You can skip it with the button or Esc, replay it from the header, and it never plays when reduced motion is on. It's driven by a single clock (`web/src/intro/Intro.jsx`), so it can also be rendered frame by frame. Open `/intro.html` for a looping preview, and add `?nointro` to the app URL to skip it.

Photos come from Wikimedia Commons under CC BY-SA, CC BY and CC0 licences. Credits are in [`public/intro/CREDITS.md`](public/intro/CREDITS.md) and [`public/places/CREDITS.md`](public/places/CREDITS.md).

### The advisor

After planning, an advisor works out concrete improvements from the plan itself. Each one states the reason, shows its measured effect, and has an Apply button that replans with the change:

- **Closures:** a temple or trek that is shut on your dates gets new dates or a nearby alternative of the same kind, for example Kedarkantha instead of Kedarnath in January.
- **Weekly closures:** a must-see falling on its closing day gets a one-day shift. A Friday in Agra means no Taj Mahal.
- **Order:** a better order of stops saves travel days, hours or rupees. The advisor never suggests flying straight up to altitude when the plan climbs gradually by road.
- **Time:** when days run short, it offers exact day counts or the stop that frees the most time.
- **Budget:** savings are measured by actually replanning, for example with the cheapest routes or a lower stay tier.
- **Season:** off-season warnings explain the real reason with numbers, such as monsoon rain in mm, heat or freezing nights. The advisor offers the month when every stop is in season, or an in-season swap.
- **Weather:** a spare day is suggested before roads exposed to heavy rain, snow or storms.
- **Free days:** unscheduled days become a nearby add-on that suits the trip.

Days are scheduled with the same care. Sunrise sights go in the morning and sunset sights in the evening, day trips get a full day, and no hard hikes are planned on a first day at altitude. Indoor options take over when weather is bad, and treks run stage by stage with each night's camp altitude.

Each decision is recorded in an agent log ("How TravelMind worked it out"). The log shows what was researched, which routes were ruled out and why, which alternatives were compared, and what was adjusted.

### The agent loop

```
understand brief → research stops → route each journey ⇄ allocate days → build days + weather
      → estimate budget → evaluate feasibility → adjust (faster / cheaper / drop stop) → explain
```

Routing and day allocation depend on each other. Travel dates decide which routes are open (seasons, forecasts), and the chosen routes decide how many travel days the trip needs. The planner iterates until the two agree.

### Domain rules worth knowing

- **Seasonal connections.** The Manali–Leh highway runs June to September. The Srinagar–Leh road via Zoji La runs May to October.
- **Weather closures.** A forecast or reported heavy snow, heavy rain or storm closes mountain roads, and hill-airport flights close in snow or storms. Long-run climate normals alone only raise a *risk*, never a closure.
- **Altitude.** Arriving in Leh by air schedules 2 rest days; arriving by road schedules 1.
- **Weather buffers.** When a journey carries weather risk and there are spare days, the agent keeps a buffer day before it.

## Run it

Requires Node 20 or later.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173. The API runs on port 8787, and Vite proxies `/api` to it.

For a production build served by the API server on one port:

```bash
npm start
```

Run the tests (offline, deterministic):

```bash
npm test
```

## Deploy

**Vercel.** `vercel.json` builds the frontend into `dist/`, which is served from the CDN. `api/index.js` runs the Express API as a serverless function, and every `/api/*` request is rewritten to it. Import the repo in Vercel and deploy; no environment variables are needed.

**Any Node host** (Render, Railway, a VM): use `npm ci --include=dev && npm run build` as the build command and `node server/index.js` as the start command, with `NODE_ENV=production`. That serves the API and the built site from one process on `$PORT`.

## API

`POST /api/plan`

```json
{
  "request": {
    "origin": "DEL",
    "stops": ["MNL", "LEH"],
    "returnToOrigin": true,
    "startDate": "2027-07-05",
    "days": 12,
    "travellers": 2,
    "budget": 160000,
    "stayTier": "comfort",
    "preference": "balanced",
    "pace": "balanced",
    "modes": ["flight", "train", "bus", "taxi"],
    "allowDropStops": false
  }
}
```

Returns the plan: `summary`, `journeys` (route, alternatives, ruled-out connections), `days`, `budget`, `feasibility`, `adjustments`, `suggestions`, and `trace` (the agent log).

`POST /api/replan`: send `request`, the `previous` plan, the accumulated `conditions`, and a new `event`:

```json
{ "type": "connection-unavailable", "connectionId": "MNL-LEH-bus", "scope": "corridor", "reason": "Road closed by landslide" }
{ "type": "weather", "cityId": "MNL", "from": "2027-10-08", "to": "2027-10-12", "severity": "heavy-snow" }
```

`scope: "service"` closes one service, such as a cancelled flight. `scope: "corridor"` closes every service on the same surface between the two cities, such as a road closure that stops buses and taxis alike. The response is a fresh plan plus a `diff` covering rerouted journeys, skipped stops, date shifts, and the change in cost and verdict. Send `event: null` to recheck against the latest forecast.

`GET /api/destinations` lists the destinations the agent knows.

## Project layout

```
server/
  agent/planner.js      the agent loop: research, route ⇄ allocate, adjust, explain
  agent/replan.js       disruption handling and plan diffs
  agent/request.js      input validation
  tools/routing.js      path search, availability (season / closures / weather)
  tools/weather.js      Open-Meteo forecast with climate-normal fallback
  tools/research.js     destination research
  tools/budget.js       cost estimate
  tools/feasibility.js  feasibility checks and verdict
  data/                 destinations and connections
web/src/                React UI (Vite)
test/                   node:test suite
```

Prices and climate figures are indicative planning estimates, not live fares.
