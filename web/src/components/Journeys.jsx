import { useState } from 'react';
import { inr, MODE_NAMES, shortDate } from '../lib.js';
import { ModeIcon } from './Icons.jsx';

const PROBLEMS = {
  flight: [
    { scope: 'service', reason: 'Flight cancelled', label: 'Flight cancelled' },
    { scope: 'corridor', reason: 'All flights grounded', label: 'All flights on this route grounded' },
  ],
  train: [
    { scope: 'service', reason: 'Train cancelled', label: 'Train cancelled' },
    { scope: 'corridor', reason: 'Rail line suspended', label: 'Rail line suspended' },
  ],
  bus: [
    { scope: 'service', reason: 'Bus service cancelled', label: 'This bus is cancelled' },
    { scope: 'corridor', reason: 'Road closed by landslide', label: 'Road closed (landslide)' },
  ],
  taxi: [
    { scope: 'service', reason: 'No cabs available', label: 'No cabs available' },
    { scope: 'corridor', reason: 'Road closed by landslide', label: 'Road closed (landslide)' },
  ],
};

function LegRow({ leg, onReport, busy }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`leg leg-${leg.status}`}>
      <span className="leg-mode"><ModeIcon mode={leg.mode} /></span>
      <span className="leg-main">
        <strong>{leg.operator}</strong>
        <span className="leg-meta">
          {leg.fromName} to {leg.toName}, {MODE_NAMES[leg.mode].toLowerCase()}, {leg.hours} h, {inr(leg.cost)} each
        </span>
        {leg.statusReason && <span className="leg-risk">{leg.statusReason}</span>}
      </span>
      <span className="leg-report">
        <button type="button" className="ghost-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)} disabled={busy}>
          Report a problem
        </button>
        {open && (
          <span className="problem-menu" role="menu">
            {PROBLEMS[leg.mode].map((p) => (
              <button
                type="button"
                role="menuitem"
                key={p.scope}
                onClick={() => {
                  setOpen(false);
                  onReport({ type: 'connection-unavailable', connectionId: leg.connectionId, scope: p.scope, reason: p.reason });
                }}
              >
                {p.label}
              </button>
            ))}
          </span>
        )}
      </span>
    </li>
  );
}

export default function Journeys({ plan, names, onReport, busy, highlight }) {
  return (
    <section className="panel journeys" aria-labelledby="journeys-h">
      <div className="panel-head">
        <h3 id="journeys-h">Journeys</h3>
        <p>If a service is cancelled or a road closes, report it here. TravelMind will find another way and rebuild the days around it.</p>
      </div>
      <ol className="journey-list">
        {plan.journeys.map((j) => (
          <li key={j.index} id={`journey-${j.index}`} className={highlight === j.index ? 'is-highlight' : ''}>
            <div className="journey-head">
              <h4>{j.fromName} to {j.toName}</h4>
              <span className="journey-when">
                {shortDate(j.date, { weekday: 'short' })}
                {j.route && <>, {j.route.hours} h door to door, {inr(j.route.cost)} per person</>}
              </span>
            </div>
            {j.route ? (
              <ul className="legs">
                {j.route.legs.map((l) => (
                  <LegRow key={l.connectionId} leg={{ ...l, fromName: names[l.from], toName: names[l.to] }} onReport={onReport} busy={busy} />
                ))}
              </ul>
            ) : (
              <p className="empty">No open route on this date.</p>
            )}
            {j.alternatives.length > 0 && (
              <details className="alts">
                <summary>{j.alternatives.length} other option{j.alternatives.length > 1 ? 's' : ''} considered</summary>
                <ul>
                  {j.alternatives.map((a) => (
                    <li key={a.id}>
                      {a.legs.map((l) => `${MODE_NAMES[l.mode]} to ${names[l.to]}`).join(', then ')}: {a.hours} h, {inr(a.cost)}
                      {a.risk.length > 0 && <span className="leg-risk"> {a.risk[0].reason}</span>}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {j.rejected.length > 0 && (
              <p className="ruled-out">
                Ruled out: {j.rejected.slice(0, 3).map((r) => `${r.connection.operator} (${r.reason})`).join('; ')}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
