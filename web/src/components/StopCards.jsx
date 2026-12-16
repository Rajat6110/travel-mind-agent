import { PHOTOS } from '../photos.js';
import { shortDate } from '../lib.js';

/** A photo card per stop: the place, when you arrive and how long you stay. */
export default function StopCards({ stops }) {
  if (!stops.length) return null;
  return (
    <ol className="stop-cards" aria-label="Stops">
      {stops.map((s, i) => (
        <li key={s.cityId} className="stop-card" style={{ '--i': i }}>
          {PHOTOS[s.cityId] ? (
            <img src={PHOTOS[s.cityId]} alt="" loading="lazy" />
          ) : (
            <svg className="stop-card-art" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((k) => (
                <path key={k} d={`M0 ${70 + k * 12} C 50 ${50 + k * 10}, 90 ${85 + k * 9}, 130 ${62 + k * 11} S 190 ${48 + k * 12}, 200 ${56 + k * 11}`} />
              ))}
            </svg>
          )}
          <div className="stop-card-text">
            <span className="stop-card-num num">{String(i + 1).padStart(2, '0')}</span>
            <strong>{s.name}</strong>
            <span className="num">
              {s.arrive ? shortDate(s.arrive) : ''}, {s.stayDays} day{s.stayDays === 1 ? '' : 's'}
              {!s.trek && s.altitude >= 1500 ? `, ${s.altitude.toLocaleString('en-IN')} m` : ''}
            </span>
            {s.trek && <span className="stop-card-tag">Trek: {s.trek.distanceKm} km, up to {s.trek.maxAltitude.toLocaleString('en-IN')} m</span>}
            {!s.trek && s.temple && <span className="stop-card-tag">{s.temple.name}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}
