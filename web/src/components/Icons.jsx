const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export function ModeIcon({ mode, size = 18 }) {
  const p = { ...base, width: size, height: size };
  switch (mode) {
    case 'flight':
      return (
        <svg {...p}><path d="M10.5 13.5 4 12l-1.5 1.5 6 3 3 6L13 21l-1.5-6.5L17 9c1.2-1.2 1.6-3.2.6-4.1-.9-1-2.9-.6-4.1.6Z" /></svg>
      );
    case 'train':
      return (
        <svg {...p}><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 11h14M9 21l-2-4M15 21l2-4" /><circle cx="9" cy="14" r=".6" fill="currentColor" /><circle cx="15" cy="14" r=".6" fill="currentColor" /></svg>
      );
    case 'bus':
      return (
        <svg {...p}><rect x="4" y="3" width="16" height="15" rx="2.5" /><path d="M4 10h16M7 18v2.5M17 18v2.5" /><circle cx="8" cy="14.5" r=".6" fill="currentColor" /><circle cx="16" cy="14.5" r=".6" fill="currentColor" /></svg>
      );
    default:
      return (
        <svg {...p}><path d="M5 16V11l2-5h10l2 5v5" /><path d="M3 16h18v2.5H3z" /><circle cx="7.5" cy="13" r=".6" fill="currentColor" /><circle cx="16.5" cy="13" r=".6" fill="currentColor" /></svg>
      );
  }
}

export function StatusGlyph({ status }) {
  if (status === 'ok' || status === 'pass') {
    return <svg {...base} className="glyph ok"><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.7 2.7L16 9.8" /></svg>;
  }
  if (status === 'warn') {
    return <svg {...base} className="glyph warn"><path d="M12 3.5 21.5 20h-19Z" /><path d="M12 10v4.5M12 17.2v.1" /></svg>;
  }
  if (status === 'fail') {
    return <svg {...base} className="glyph fail"><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></svg>;
  }
  return <svg {...base} className="glyph info"><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.8v.1" /></svg>;
}

export function WeatherIcon({ condition }) {
  const p = { ...base, width: 16, height: 16 };
  if (condition === 'clear') return <svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>;
  if (condition === 'snow' || condition === 'heavy-snow') return <svg {...p}><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /></svg>;
  if (condition === 'storm') return <svg {...p}><path d="M7 15a4.5 4.5 0 1 1 1-8.9A6 6 0 0 1 19 9a3.5 3.5 0 0 1-1 6.8" /><path d="m12.5 13-2.5 4h3l-2 4" /></svg>;
  if (condition === 'rain' || condition === 'heavy-rain') return <svg {...p}><path d="M7 14a4.5 4.5 0 1 1 1-8.9A6 6 0 0 1 19 8a3.5 3.5 0 0 1-1 6.8" /><path d="M9 17.5 8 20M13 17.5 12 20M17 17.5 16 20" /></svg>;
  return <svg {...p}><path d="M7 18a4.5 4.5 0 1 1 1-8.9A6 6 0 0 1 19 12a3.5 3.5 0 0 1-1 6.8H7Z" /></svg>;
}
