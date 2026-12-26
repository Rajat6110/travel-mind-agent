import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addDays, api, shortDate, slimPlan, todayISO, VERDICTS } from './lib.js';
import TripForm from './components/TripForm.jsx';
import RouteStrip from './components/RouteStrip.jsx';
import Journeys from './components/Journeys.jsx';
import { AgentLog, Budget, Feasibility, Itinerary, ReplanBanner, WeatherReport } from './components/Panels.jsx';
import StopCards from './components/StopCards.jsx';
import { PHOTOS } from './photos.js';
import Suggestions from './components/Suggestions.jsx';
import { ModeIcon } from './components/Icons.jsx';
import Intro from './intro/Intro.jsx';

const INTRO_KEY = 'tm-intro-seen';
function shouldPlayIntro() {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    if (new URLSearchParams(window.location.search).has('nointro')) return false;
    return !sessionStorage.getItem(INTRO_KEY);
  } catch {
    return true;
  }
}

const ALL_MODES = ['flight', 'train', 'bus', 'taxi'];
const base = { returnToOrigin: true, travellers: 2, stayTier: 'comfort', preference: 'balanced', pace: 'balanced', modes: ALL_MODES, allowDropStops: false };

const PRESETS = [
  { id: 'ladakh', label: 'Ladakh by road, July', request: { ...base, origin: 'DEL', stops: ['MNL', 'LEH'], startDate: '2027-07-05', days: 12, budget: 160000 } },
  { id: 'rajasthan', label: 'Rajasthan next week', request: { ...base, origin: 'DEL', stops: ['AGR', 'JAI', 'UDR'], startDate: addDays(todayISO(), 7), days: 8, budget: 90000 } },
  { id: 'kerala', label: 'Kerala in the monsoon', request: { ...base, origin: 'BLR', stops: ['COK', 'MNR'], startDate: '2027-07-14', days: 6, budget: 60000, preference: 'cheapest' } },
  { id: 'sikkim', label: 'Darjeeling and Sikkim', request: { ...base, origin: 'CCU', stops: ['DJL', 'GTK'], startDate: '2027-10-10', days: 8, budget: 70000 } },
  { id: 'kedarnath', label: 'Kedarnath and Tungnath trek', request: { ...base, origin: 'DEL', stops: ['CHP', 'KED'], startDate: '2027-05-20', days: 9, budget: 60000, stayTier: 'budget' } },
  { id: 'himachal-treks', label: 'Triund and Kheerganga treks', request: { ...base, origin: 'DEL', stops: ['DHM', 'KSL'], startDate: '2027-10-08', days: 9, budget: 50000, stayTier: 'budget' } },
  { id: 'temples', label: 'Temple trail: Khajuraho to Bodh Gaya', request: { ...base, origin: 'DEL', stops: ['HJR', 'VNS', 'GAY'], startDate: '2027-11-12', days: 9, budget: 80000 } },
  { id: 'south-temples', label: 'Hampi and Madurai', request: { ...base, origin: 'BLR', stops: ['HMP', 'IXM'], startDate: '2027-12-03', days: 7, budget: 60000 } },
];

function describeEvent(event, names) {
  if (!event) return null;
  if (event.type === 'weather') {
    const what = { 'heavy-snow': 'heavy snow', 'heavy-rain': 'heavy rain', storm: 'thunderstorms' }[event.severity];
    return `${what} in ${names[event.cityId]} from ${shortDate(event.from)}`;
  }
  return event.reason.charAt(0).toLowerCase() + event.reason.slice(1);
}

export default function App() {
  const [destinations, setDestinations] = useState([]);
  const [request, setRequest] = useState(PRESETS[0].request);
  const [plan, setPlan] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [lastEvent, setLastEvent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [runId, setRunId] = useState(0);
  const [highlight, setHighlight] = useState(null);
  const [applied, setApplied] = useState(null);
  const [showIntro, setShowIntro] = useState(shouldPlayIntro);
  const [entered, setEntered] = useState(!showIntro);
  const resultsRef = useRef(null);

  useEffect(() => {
    document.body.style.overflow = showIntro ? 'hidden' : '';
  }, [showIntro]);

  const endIntro = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      /* private mode: replay next time */
    }
    setShowIntro(false);
    setEntered(true);
    setRunId((n) => n + 1);
  }, []);

  const names = useMemo(() => {
    const map = Object.fromEntries(destinations.map((d) => [d.id, d.name]));
    map.NJP = 'Siliguri';
    return map;
  }, [destinations]);

  const run = useCallback(async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      setRunId((n) => n + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, []);

  const planFresh = useCallback((req) => run(async () => {
    const result = await api('/api/plan', { request: req });
    setPlan(result);
    setPrevious(null);
    setLastEvent(null);
    setApplied(null);
  }), [run]);

  useEffect(() => {
    api('/api/destinations').then((d) => setDestinations(d.destinations)).catch((e) => setError(e.message));
    planFresh(PRESETS[0].request);
  }, [planFresh]);

  // Apply one of the advisor's suggestions: patch the request and plan again.
  const applySuggestion = (s) => {
    const next = { ...plan.request, ...s.action.patch };
    setRequest(next);
    run(async () => {
      const result = await api('/api/plan', { request: next });
      setPlan(result);
      setPrevious(null);
      setLastEvent(null);
      setApplied(s.title);
    });
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const replan = (event) => run(async () => {
    const result = await api('/api/replan', { request: plan.request, previous: slimPlan(plan), conditions: plan.conditions, event });
    setPrevious(plan);
    setPlan(result);
    setLastEvent(event);
    requestAnimationFrame(() => resultsRef.current?.querySelector('.replan')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  });

  const reset = () => run(async () => {
    const result = await api('/api/plan', { request: plan.request });
    setPlan(result);
    setPrevious(null);
    setLastEvent(null);
  });

  const selectJourney = (i) => {
    setHighlight(i);
    document.getElementById(`journey-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const verdict = plan ? VERDICTS[plan.feasibility.verdict] : null;
  const heroPhoto = plan ? plan.stops.map((st) => PHOTOS[st.cityId]).find(Boolean) : null;

  return (
    <div className={`shell ${entered ? 'is-entered' : ''}`}>
      {showIntro && <Intro onDone={endIntro} />}
      <header className="masthead">
        <a className="wordmark" href="/" aria-label="TravelMind home">
          <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M2 26 L11 12 L16 19 L21 9 L30 26 Z" fill="#1F6F78" /><circle cx="21" cy="5.5" r="3" fill="#E9A23B" /></svg>
          TravelMind
        </a>
        <p className="tagline">Plans trips around your dates, budget, weather and routes, then replans when a route closes.</p>
        <button type="button" className="replay" onClick={() => { setEntered(false); setShowIntro(true); }}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z" fill="currentColor" /></svg>
          Replay intro
        </button>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <TripForm
            destinations={destinations}
            request={request}
            onChange={setRequest}
            onSubmit={() => planFresh(request)}
            presets={PRESETS}
            onPreset={(p) => {
              setRequest(p.request);
              planFresh(p.request);
            }}
            busy={busy}
          />
        </aside>

        <main className="results" ref={resultsRef} aria-busy={busy}>
          {busy && (
            <div className="busy-bar" role="status">
              <span className="busy-track"><span className="busy-plane"><ModeIcon mode="flight" size={18} /></span></span>
              Planning your route…
            </div>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          {!plan && !error && <p className="loading">Planning your first trip…</p>}
          {plan && (
            <div className="results-body" key={runId}>
              <section className="trip-head">
                <div className="trip-hero" style={heroPhoto ? { '--hero': `url(${heroPhoto})` } : undefined}>
                  <div className="trip-hero-inner">
                    <p className={`verdict tone-${verdict.tone}`}>{verdict.label}</p>
                    <h1 aria-label={plan.summary.title}>
                      {plan.summary.title.split(' → ').map((w, i, all) => (
                        <span key={i} className="h1-word" style={{ '--i': i }}>{w}{i < all.length - 1 ? <span className="h1-arrow" aria-hidden="true">→</span> : null}</span>
                      ))}
                    </h1>
                    <p className="trip-meta">
                      {shortDate(plan.summary.startDate, { weekday: 'short' })} to {shortDate(plan.summary.endDate, { weekday: 'short', year: 'numeric' })}
                    </p>
                    <dl className="trip-stats">
                      <div><dt>Days</dt><dd className="num">{plan.summary.days}</dd></div>
                      <div><dt>Stops</dt><dd className="num">{plan.stops.length}</dd></div>
                      <div><dt>On the move</dt><dd className="num">{Math.round(plan.journeys.reduce((n, j) => n + (j.route?.hours ?? 0), 0))} h</dd></div>
                      <div><dt>Per person</dt><dd className="num">₹{Math.round(plan.budget.perPerson).toLocaleString('en-IN')}</dd></div>
                      <div><dt>Feasibility</dt><dd className="num">{plan.feasibility.score}/100</dd></div>
                    </dl>
                  </div>
                </div>
                {(plan.adjustments.length > 0 || applied) && (
                  <ul className="notes">
                    {applied && <li className="note-applied">Applied: {applied}</li>}
                    {plan.adjustments.map((a, i) => <li key={`a${i}`} className="note-adjust">{a.text}</li>)}
                  </ul>
                )}
                <StopCards stops={plan.stops} />
              </section>

              <Suggestions suggestions={plan.suggestions} onApply={applySuggestion} busy={busy} />

              <ReplanBanner diff={plan.diff} event={describeEvent(lastEvent, names)} names={names} onReset={reset} busy={busy} />

              <RouteStrip plan={plan} previous={previous} onSelectJourney={selectJourney} runId={runId} />

              <div className="two-up">
                <Feasibility feasibility={plan.feasibility} />
                <Budget budget={plan.budget} limit={plan.request.budget} travellers={plan.request.travellers} />
              </div>

              <Journeys plan={plan} names={names} onReport={replan} busy={busy} highlight={highlight} />
              <WeatherReport plan={plan} names={names} onReport={replan} onRecheck={() => replan(null)} busy={busy} />
              <Itinerary days={plan.days} />
            </div>
          )}
        </main>

        {plan && (
          <aside className="log-rail">
            <AgentLog steps={plan.trace} runId={runId} />
            <p className="sources">
              Weather: {plan.weatherSources.forecast} days from the live Open-Meteo forecast, {plan.weatherSources.climate} from monthly averages
              {plan.weatherSources.simulated ? `, ${plan.weatherSources.simulated} reported by you` : ''}.
            </p>
          </aside>
        )}
      </div>
    </div>
  );
}
