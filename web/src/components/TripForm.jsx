import { useId, useState } from 'react';
import { MODE_NAMES } from '../lib.js';
import { ModeIcon } from './Icons.jsx';
import { PHOTOS } from '../photos.js';

const GROUPS = [
  ['trek', 'Treks'],
  ['temple', 'Temples and pilgrimage'],
  ['hills', 'Hills and mountains'],
  ['heritage', 'Heritage'],
  ['coast', 'Beaches and backwaters'],
  ['city', 'Cities'],
];

function Segmented({ label, value, options, onChange }) {
  const id = useId();
  return (
    <fieldset className="field segmented">
      <legend>{label}</legend>
      <div className="segmented-track" role="radiogroup">
        {options.map(([v, text]) => (
          <label key={v} className={value === v ? 'is-on' : ''}>
            <input type="radio" name={id} value={v} checked={value === v} onChange={() => onChange(v)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function TripForm({ destinations, request, onChange, onSubmit, presets, onPreset, busy }) {
  const [adding, setAdding] = useState('');
  const set = (patch) => onChange({ ...request, ...patch });
  const byId = Object.fromEntries(destinations.map((d) => [d.id, d]));
  const available = destinations.filter((d) => d.id !== request.origin && !request.stops.includes(d.id));

  const move = (i, dir) => {
    const stops = [...request.stops];
    const j = i + dir;
    if (j < 0 || j >= stops.length) return;
    [stops[i], stops[j]] = [stops[j], stops[i]];
    set({ stops });
  };

  const toggleMode = (m) => {
    const modes = request.modes.includes(m) ? request.modes.filter((x) => x !== m) : [...request.modes, m];
    if (modes.length) set({ modes });
  };

  return (
    <form
      className="trip-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="form-title">Your trip</h2>

      <div className="presets" aria-label="Example trips">
        {presets.map((p) => (
          <button
            type="button"
            key={p.id}
            className={`preset ${p.request.stops.join() === request.stops.join() && p.request.origin === request.origin ? 'is-on' : ''}`}
            onClick={() => onPreset(p)}
            style={{ '--thumb': `url(${p.request.stops.map((id) => PHOTOS[id]).find(Boolean) ?? ''})` }}
          >
            <span>{p.label}</span>
          </button>
        ))}
      </div>

      <label className="field">
        <span>Starting from</span>
        <select value={request.origin} onChange={(e) => set({ origin: e.target.value, stops: request.stops.filter((s) => s !== e.target.value) })}>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </label>

      <div className="field">
        <span id="stops-label">Destinations, in order</span>
        <ol className="stop-list" aria-labelledby="stops-label">
          {request.stops.map((id, i) => (
            <li key={id}>
              {PHOTOS[id] ? <img className="stop-thumb" src={PHOTOS[id]} alt="" loading="lazy" /> : <span className="stop-thumb stop-thumb-empty" aria-hidden="true" />}
              <span className="stop-name">
                {byId[id]?.name ?? id}
                <small>
                  {byId[id]?.region}
                  {byId[id]?.trek ? `, ${byId[id].trek.days}-day trek` : byId[id]?.temple ? ', temple' : ''}
                </small>
              </span>
              <span className="stop-actions">
                <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${byId[id]?.name} earlier`}>↑</button>
                <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === request.stops.length - 1} aria-label={`Move ${byId[id]?.name} later`}>↓</button>
                <button type="button" className="icon-btn" onClick={() => set({ stops: request.stops.filter((s) => s !== id) })} aria-label={`Remove ${byId[id]?.name}`}>×</button>
              </span>
            </li>
          ))}
        </ol>
        {request.stops.length < 6 && (
          <select
            className="add-stop"
            value={adding}
            aria-label="Add a destination"
            onChange={(e) => {
              if (e.target.value) set({ stops: [...request.stops, e.target.value] });
              setAdding('');
            }}
          >
            <option value="">Add a destination…</option>
            {GROUPS.map(([kind, label]) => {
              const items = available.filter((d) => (d.kind?.[0] ?? 'city') === kind);
              if (!items.length) return null;
              return (
                <optgroup key={kind} label={label}>
                  {items.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}, {d.region}{d.trek ? ` (${d.trek.days}-day trek, ${d.trek.difficulty.toLowerCase()})` : ''}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        )}
      </div>

      <label className="check">
        <input type="checkbox" checked={request.returnToOrigin} onChange={(e) => set({ returnToOrigin: e.target.checked })} />
        Return to {byId[request.origin]?.name ?? 'start'} at the end
      </label>

      <div className="field-row">
        <label className="field">
          <span>Start date</span>
          <input type="date" value={request.startDate} onChange={(e) => set({ startDate: e.target.value })} required />
        </label>
        <label className="field">
          <span>Days</span>
          <input type="number" min="2" max="45" value={request.days} onChange={(e) => set({ days: e.target.value })} required />
        </label>
      </div>

      <div className="field-row">
        <label className="field">
          <span>Travellers</span>
          <input type="number" min="1" max="12" value={request.travellers} onChange={(e) => set({ travellers: e.target.value })} required />
        </label>
        <label className="field">
          <span>Budget, total ₹</span>
          <input type="number" min="0" step="1000" inputMode="numeric" placeholder="No limit" value={request.budget || ''} onChange={(e) => set({ budget: e.target.value })} />
        </label>
      </div>

      <Segmented label="Stays" value={request.stayTier} onChange={(v) => set({ stayTier: v })} options={[['budget', 'Budget'], ['comfort', 'Comfort'], ['luxury', 'Luxury']]} />
      <Segmented label="Routes" value={request.preference} onChange={(v) => set({ preference: v })} options={[['fastest', 'Fastest'], ['balanced', 'Balanced'], ['cheapest', 'Cheapest']]} />
      <Segmented label="Pace" value={request.pace} onChange={(v) => set({ pace: v })} options={[['relaxed', 'Relaxed'], ['balanced', 'Steady'], ['packed', 'Packed']]} />

      <fieldset className="field">
        <legend>Travel by</legend>
        <div className="mode-toggles">
          {Object.entries(MODE_NAMES).map(([m, label]) => (
            <label key={m} className={request.modes.includes(m) ? 'is-on' : ''}>
              <input type="checkbox" checked={request.modes.includes(m)} onChange={() => toggleMode(m)} />
              <ModeIcon mode={m} size={16} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="check">
        <input type="checkbox" checked={request.allowDropStops} onChange={(e) => set({ allowDropStops: e.target.checked })} />
        Let TravelMind drop a stop if the dates are too tight
      </label>

      <button className="primary" type="submit" disabled={busy || !request.stops.length}>
        {busy ? 'Planning…' : 'Plan trip'}
      </button>
    </form>
  );
}
