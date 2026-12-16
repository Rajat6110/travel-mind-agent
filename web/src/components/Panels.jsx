import { useEffect, useState } from 'react';
import { addDays, CONDITION_NAMES, inr, shortDate, VERDICTS, weekday } from '../lib.js';
import { StatusGlyph, WeatherIcon } from './Icons.jsx';

export function Feasibility({ feasibility }) {
  return (
    <section className="panel" aria-labelledby="feas-h">
      <div className="panel-head">
        <h3 id="feas-h">Feasibility</h3>
        <p className={`score tone-${VERDICTS[feasibility.verdict].tone}`}>{feasibility.score} out of 100</p>
      </div>
      <ul className="checks">
        {feasibility.checks.map((c, i) => (
          <li key={c.id} className={`check-${c.status}`} style={{ '--i': i }}>
            <StatusGlyph status={c.status} />
            <span>
              <strong>{c.label}</strong>
              <span>{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const CATEGORY_NAMES = { transport: 'Transport', stays: 'Stays', food: 'Food', activities: 'Activities and entry', local: 'Getting around' };

export function Budget({ budget, limit, travellers }) {
  const max = Math.max(budget.total, limit || 0);
  const over = limit && budget.total > limit;
  return (
    <section className="panel" aria-labelledby="budget-h">
      <div className="panel-head">
        <h3 id="budget-h">Estimated cost</h3>
        <p className="num">{inr(budget.perPerson)} per person</p>
      </div>
      <p className="budget-total num">{inr(budget.total)}<small> for {travellers}</small></p>
      <div className="meter" role="img" aria-label={limit ? `${inr(budget.total)} of ${inr(limit)} budget` : `${inr(budget.total)} estimated`}>
        <span className={`meter-fill ${over ? 'is-over' : ''}`} style={{ width: `${(budget.total / max) * 100}%` }} />
        {limit > 0 && <span className="meter-limit" style={{ left: `${(limit / max) * 100}%` }} />}
      </div>
      {limit > 0 && (
        <p className={`meter-note ${over ? 'is-over' : ''}`}>
          {over ? `${inr(budget.total - limit)} over your ${inr(limit)} budget` : `${inr(limit - budget.total)} left of ${inr(limit)}`}
        </p>
      )}
      <dl className="breakdown">
        {Object.entries(budget.categories).map(([k, v]) => (
          <div key={k}>
            <dt>{CATEGORY_NAMES[k]}</dt>
            <dd className="num">{inr(v)}</dd>
            <span className="bar" style={{ width: `${(v / budget.subtotal) * 100}%` }} />
          </div>
        ))}
        <div>
          <dt>Contingency, 10%</dt>
          <dd className="num">{inr(budget.contingency)}</dd>
        </div>
      </dl>
    </section>
  );
}

const DAY_TYPE = { travel: 'Travel', explore: 'Explore', acclimatize: 'Rest', buffer: 'Spare', trek: 'Trek' };
const SOURCE = { forecast: 'forecast', climate: 'typical', simulated: 'reported' };

export function Itinerary({ days }) {
  return (
    <section className="panel itinerary" aria-labelledby="days-h">
      <div className="panel-head">
        <h3 id="days-h">Day by day</h3>
        <p>Weather shows the live forecast within 15 days, otherwise typical conditions for the month.</p>
      </div>
      <ol className="days">
        {days.map((d, i) => (
          <li key={d.index} className={`day day-${d.type}`} style={{ '--i': Math.min(i, 14) }}>
            <div className="day-when">
              <span className="day-num">Day {i + 1}</span>
              <span className="day-date">{weekday(d.date)} {shortDate(d.date)}</span>
            </div>
            <div className="day-body">
              <div className="day-title">
                <h4>{d.title}</h4>
                <span className={`day-tag tag-${d.type}`}>{DAY_TYPE[d.type]}</span>
              </div>
              <ul className="day-items">
                {d.items.map((it, k) => (
                  <li key={k} className={`item-${it.kind}`}>
                    {it.time && <time className="num">{it.time}</time>}
                    <span>{it.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            {d.weather && (
              <div className={`day-weather w-${d.weather.condition}`} title={`${CONDITION_NAMES[d.weather.condition]}, ${SOURCE[d.weather.source]}`}>
                <WeatherIcon condition={d.weather.condition} />
                <span className="num">{d.weather.high}° / {d.weather.low}°</span>
                <span>{CONDITION_NAMES[d.weather.condition]}</span>
                <small>{SOURCE[d.weather.source]}</small>
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

const PHASES = { understand: 'Brief', research: 'Research', route: 'Routing', adjust: 'Adjusting', replan: 'Replanning', budget: 'Budget', feasibility: 'Feasibility', advise: 'Advising' };

export function AgentLog({ steps, runId }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(reduce ? steps.length : 0);
  useEffect(() => {
    if (reduce) {
      setShown(steps.length);
      return undefined;
    }
    setShown(0);
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= steps.length) clearInterval(t);
    }, 140);
    return () => clearInterval(t);
  }, [runId, steps.length, reduce]);

  return (
    <section className="agent-log" aria-labelledby="log-h">
      <h3 id="log-h">How TravelMind worked it out</h3>
      <ol aria-live="polite">
        {steps.slice(0, shown).map((s) => (
          <li key={s.step} className={`log-step status-${s.status} phase-${s.phase}`}>
            <StatusGlyph status={s.status} />
            <div>
              <p className="log-title">
                <span className="log-phase">{PHASES[s.phase] ?? s.phase}</span>
                {s.title}
              </p>
              <p className="log-detail">{s.detail}</p>
              {s.alternatives && (
                <ul className="log-alts">
                  {s.alternatives.map((a) => (
                    <li key={a.id} className={a.chosen ? 'is-chosen' : ''}>{a.chosen ? 'Chosen: ' : ''}{a.label}</li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
      {shown < steps.length && <p className="log-working">Working…</p>}
    </section>
  );
}

export function ReplanBanner({ diff, event, names, onReset, busy }) {
  if (!diff) return null;
  // When a stop is skipped, the journeys in and out of it vanish too; the skipped stop says it all.
  const dropped = new Set(diff.droppedStops.map((s) => s.cityId));
  const routeChanges = diff.routeChanges.filter((c) => !(c.kind === 'removed' && (dropped.has(c.from) || dropped.has(c.to))));
  const nothing = !routeChanges.length && !diff.dateShifts.length && !diff.droppedStops.length;
  return (
    <section className="replan" aria-live="polite">
      <div className="replan-head">
        <h3>{event ? `Rebuilt after: ${event}` : 'Rechecked with the latest conditions'}</h3>
        <button type="button" className="ghost-btn" onClick={onReset} disabled={busy}>Clear reported problems</button>
      </div>
      {nothing ? (
        <p>Nothing needed to change. The plan still works.</p>
      ) : (
        <ul>
          {routeChanges.map((c, i) => (
            <li key={`r${i}`}>
              <strong>{names[c.from]} to {names[c.to]}</strong>
              {c.kind === 'rerouted' && <> now goes by <ins>{c.after}</ins> instead of <del>{c.before}</del></>}
              {c.kind === 'new' && <> now runs direct by <ins>{c.after}</ins></>}
              {c.kind === 'removed' && <> no longer needed</>}
            </li>
          ))}
          {diff.droppedStops.map((s) => (
            <li key={s.cityId}><strong>{s.name}</strong> skipped: it can’t be reached on those dates.</li>
          ))}
          {diff.dateShifts.map((s) => (
            <li key={s.cityId}>
              <strong>{s.name}</strong>: {s.beforeDays !== s.afterDays ? `${s.afterDays} days instead of ${s.beforeDays}` : 'same length'}
              {s.beforeArrive !== s.afterArrive && `, arriving ${shortDate(s.afterArrive)} instead of ${shortDate(s.beforeArrive)}`}
            </li>
          ))}
        </ul>
      )}
      <p className="replan-foot num">
        Cost {diff.costDelta === 0 ? 'unchanged' : diff.costDelta > 0 ? `up ${inr(diff.costDelta)}` : `down ${inr(-diff.costDelta)}`}
        {diff.daysDelta !== 0 && `, trip ${diff.daysDelta > 0 ? 'longer' : 'shorter'} by ${Math.abs(diff.daysDelta)} day${Math.abs(diff.daysDelta) > 1 ? 's' : ''}`}
        {diff.verdictBefore !== diff.verdictAfter && `, now ${VERDICTS[diff.verdictAfter].label.toLowerCase()}`}.
      </p>
    </section>
  );
}

export function WeatherReport({ plan, names, onReport, onRecheck, busy }) {
  const cities = plan.stops.map((s) => s.cityId);
  const [cityId, setCityId] = useState(cities[0] ?? '');
  const stop = plan.stops.find((s) => s.cityId === cityId);
  const [from, setFrom] = useState(stop?.arrive ?? plan.summary.startDate);
  const [lengthDays, setLengthDays] = useState(2);
  const [severity, setSeverity] = useState('heavy-snow');

  useEffect(() => {
    const s = plan.stops.find((x) => x.cityId === cityId) ?? plan.stops[0];
    if (!s) return;
    if (s.cityId !== cityId) setCityId(s.cityId);
    setFrom(s.arrive ? addDays(s.arrive, -1) : plan.summary.startDate);
  }, [cityId, plan]);

  if (!cities.length) return null;
  return (
    <section className="panel conditions" aria-labelledby="cond-h">
      <div className="panel-head">
        <h3 id="cond-h">Weather changes</h3>
        <p>Report severe weather to see how the plan adapts, or recheck the live forecast.</p>
      </div>
      <form
        className="weather-form"
        onSubmit={(e) => {
          e.preventDefault();
          onReport({ type: 'weather', cityId, from, to: addDays(from, Math.max(0, lengthDays - 1)), severity });
        }}
      >
        <label className="field">
          <span>Where</span>
          <select value={cityId} onChange={(e) => setCityId(e.target.value)}>
            {cities.map((c) => <option key={c} value={c}>{names[c]}</option>)}
          </select>
        </label>
        <label className="field">
          <span>What</span>
          <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
            <option value="heavy-snow">Heavy snow</option>
            <option value="heavy-rain">Heavy rain</option>
            <option value="storm">Thunderstorms</option>
          </select>
        </label>
        <label className="field">
          <span>From</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} required />
        </label>
        <label className="field">
          <span>For</span>
          <select value={lengthDays} onChange={(e) => setLengthDays(Number(e.target.value))}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} day{n > 1 ? 's' : ''}</option>)}
          </select>
        </label>
        <div className="weather-actions">
          <button type="submit" className="secondary" disabled={busy}>Report weather</button>
          <button type="button" className="ghost-btn" onClick={onRecheck} disabled={busy}>Recheck live forecast</button>
        </div>
      </form>
    </section>
  );
}
