const ICONS = {
  dates: <path d="M4 7h16M8 3v4m8-4v4M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm4 9 2 2 4-4" />,
  swap: <path d="M7 7h11l-3-3m3 3-3 3M17 17H6l3 3m-3-3 3-3" />,
  time: <path d="M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />,
  order: <path d="M5 6h9M5 12h14M5 18h6m8-12-3 3m3-3 3 3m-3-3v9" />,
  budget: <path d="M4 7h16v10H4zM4 10h16M8 14h3" />,
  weather: <path d="M7 15a4.5 4.5 0 1 1 1-8.9A6 6 0 0 1 19 8a3.5 3.5 0 0 1-1 6.8M10 18l-1 2m5-2-1 2" />,
  add: <path d="M12 5v14M5 12h14" />,
};

/** The advisor's suggestions: why, what it changes, and a button that applies it. */
export default function Suggestions({ suggestions, onApply, busy }) {
  if (!suggestions?.length) return null;
  return (
    <section className="suggestions" aria-labelledby="sugg-h">
      <div className="panel-head">
        <h3 id="sugg-h">Ways to make this trip better</h3>
        <p>Each one is worked out from your plan. Apply it and TravelMind replans straight away.</p>
      </div>
      <ol className="sugg-list">
        {suggestions.map((s, i) => (
          <li key={s.id} className={`sugg sugg-${s.kind}`} style={{ '--i': i }}>
            <span className="sugg-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[s.kind] ?? ICONS.add}
              </svg>
            </span>
            <div className="sugg-body">
              <h4>{s.title}</h4>
              <p>{s.detail}</p>
              {s.impact?.length > 0 && (
                <ul className="sugg-impact">
                  {s.impact.map((x) => <li key={x}>{x}</li>)}
                </ul>
              )}
            </div>
            {s.action && (
              <button type="button" className="sugg-apply" onClick={() => onApply(s)} disabled={busy}>
                {s.action.label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
