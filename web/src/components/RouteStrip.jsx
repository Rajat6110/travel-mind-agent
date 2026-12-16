import { MODE_NAMES } from '../lib.js';
import { ModeIcon } from './Icons.jsx';

const W = 1000;
const H = 280;
const BASE = 236;

function smoothPath(points) {
  // Cubic bezier through points using horizontal tangents (reads like a ridge line).
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const mx = (x0 + x1) / 2;
    d += ` C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

export default function RouteStrip({ plan, previous, onSelectJourney }) {
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const nodes = [
    { cityId: plan.request.origin, name: plan.journeys[0]?.fromName, altitude: null },
    ...plan.journeys.map((j) => ({ cityId: j.to, name: j.toName })),
  ];
  const altitudeOf = (id) => plan.stops.find((s) => s.cityId === id)?.altitude ?? plan.originAltitude ?? 200;
  const maxAlt = 3600;
  const pad = 70;
  const step = nodes.length > 1 ? (W - pad * 2) / (nodes.length - 1) : 0;
  const pts = nodes.map((n, i) => {
    const alt = n.cityId === plan.request.origin ? plan.originAltitude ?? 200 : altitudeOf(n.cityId);
    const y = BASE - 24 - Math.sqrt(Math.max(alt, 0) / maxAlt) * 132;
    return { ...n, alt, x: pad + step * i, y };
  });

  const ridge = [[0, pts[0].y + 18], ...pts.map((p) => [p.x, p.y]), [W, pts.at(-1).y + 18]];
  const ridgeD = smoothPath(ridge);
  const changed = new Set((plan.diff?.routeChanges ?? []).filter((c) => c.kind === 'rerouted').map((c) => `${c.from}-${c.to}`));

  const arcs = plan.journeys.map((j, i) => {
    const a = pts[i];
    const b = pts[i + 1];
    const lift = 46 + Math.min(j.route?.hours ?? 4, 22) * 2.2;
    const cx = (a.x + b.x) / 2;
    const cy = Math.min(a.y, b.y) - lift;
    const prev = previous?.journeys?.find((p) => p.from === j.from && p.to === j.to);
    const isChanged = changed.has(`${j.from}-${j.to}`);
    return { j, a, b, cx, cy, d: `M ${a.x} ${a.y - 9} Q ${cx} ${cy} ${b.x} ${b.y - 9}`, ghost: isChanged && prev ? `M ${a.x} ${a.y - 9} Q ${cx} ${cy + lift * 0.55} ${b.x} ${b.y - 9}` : null, ghostMid: { x: cx, y: (a.y + b.y) / 2 - 9 - lift * 0.22 } };
  });

  // One continuous path over every arc, for the plane that flies the route
  const flightPath = arcs.length
    ? `M ${arcs[0].a.x} ${arcs[0].a.y - 9} ${arcs.map(({ cx, cy, b }) => `Q ${cx} ${cy} ${b.x} ${b.y - 9}`).join(' ')}`
    : '';
  const flyDur = Math.max(2.4, arcs.length * 1.1);

  return (
    <figure className="route-strip" aria-label={`Route: ${plan.summary.title}`}>
      <div className="route-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-hidden="true">
          <defs>
            <linearGradient id="terrain" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#D5E5EC" />
              <stop offset="1" stopColor="#EEF4F7" />
            </linearGradient>
          </defs>
          <path d={`${ridgeD} L ${W} ${H} L 0 ${H} Z`} fill="url(#terrain)" />
          {[14, 30, 48, 68].map((dy, i) => (
            <path key={dy} d={ridgeD} transform={`translate(0 ${dy})`} fill="none" stroke="#B9CFD8" strokeOpacity={0.75 - i * 0.15} strokeWidth="1" />
          ))}
          <path d={ridgeD} fill="none" stroke="#9DB8C3" strokeWidth="1.3" />

          {arcs.map(({ j, d, ghost, ghostMid }, i) => (
            <g key={`${j.from}-${j.to}-${j.route?.id}`} style={{ '--i': i }}>
              {ghost && (
                <g className="ghost">
                  <path d={ghost} fill="none" stroke="#C2405A" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" />
                  <path d={`M ${ghostMid.x - 7} ${ghostMid.y - 7} l 14 14 M ${ghostMid.x + 7} ${ghostMid.y - 7} l -14 14`} stroke="#C2405A" strokeWidth="2.4" strokeLinecap="round" />
                </g>
              )}
              <path
                className={`arc ${ghost ? 'arc-new' : ''} ${j.route?.risk?.length ? 'arc-risk' : ''}`}
                d={d}
                pathLength="1"
                fill="none"
              />
            </g>
          ))}

          {flightPath && !reduceMotion && (
            <g className="route-plane" aria-hidden="true" opacity="0">
              <g transform="translate(-17 -17) scale(0.34)">
                <path d="M58 45 L40 6 L31 6 L43 45 Z M58 55 L40 94 L31 94 L43 55 Z M21 46 L12 29 L6 29 L13 46 Z M21 54 L12 71 L6 71 L13 54 Z" fill="#1F6F78" />
                <path d="M6 50 C6 46.5 11 45 19 45 L83 45 C92 45 98 47.5 98 50 C98 52.5 92 55 83 55 L19 55 C11 55 6 53.5 6 50 Z" fill="#16323A" />
              </g>
              <animateMotion dur={`${flyDur}s`} begin="0.9s" fill="freeze" rotate="auto" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.45 0 0.35 1" path={flightPath} />
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.9;1" dur={`${flyDur}s`} begin="0.9s" fill="freeze" />
            </g>
          )}

          {pts.map((p, i) => (
            <g key={`${p.cityId}-${i}`} className="route-node" style={{ '--i': i, transformOrigin: `${p.x}px ${p.y}px` }}>
              <circle cx={p.x} cy={p.y} r="9" fill="#FFFFFF" stroke="#16323A" strokeWidth="1.5" />
              <circle cx={p.x} cy={p.y} r="4.5" fill={i === 0 || i === pts.length - 1 ? '#16323A' : '#E9A23B'} />
            </g>
          ))}
        </svg>

        {pts.map((p, i) => (
          <div key={`label-${p.cityId}-${i}`} className="node-label" style={{ left: `${(p.x / W) * 100}%`, top: `${((p.y + 16) / H) * 100}%`, '--i': i }}>
            <strong>{p.name}</strong>
            <span>{Math.round(p.alt).toLocaleString('en-IN')} m</span>
          </div>
        ))}

        {arcs.map(({ j, cx, cy, a, b }) => {
          const modes = [...new Set(j.route?.legs.map((l) => l.mode) ?? [])];
          const midY = (cy + (a.y + b.y) / 2) / 2 - 6;
          return (
            <button
              type="button"
              key={`chip-${j.index}`}
              className={`leg-chip ${j.route?.risk?.length ? 'is-risk' : ''} ${changed.has(`${j.from}-${j.to}`) ? 'is-new' : ''}`}
              style={{ left: `${(cx / W) * 100}%`, top: `${(midY / H) * 100}%`, '--i': j.index }}
              onClick={() => onSelectJourney(j.index)}
              aria-label={`${j.fromName} to ${j.toName}: ${modes.map((m) => MODE_NAMES[m]).join(' and ')}, ${j.route?.hours} hours. Show details`}
            >
              {modes.map((m) => <ModeIcon key={m} mode={m} size={15} />)}
              <span>{j.route ? `${j.route.hours} h` : 'No route'}</span>
            </button>
          );
        })}
      </div>
      <figcaption>
        Height shows altitude. <span className="key key-risk">Dashed gold</span> legs carry a weather risk{plan.diff?.routeChanges?.length ? <>; <span className="key key-broken">broken red</span> marks the route that stopped working</> : null}.
      </figcaption>
    </figure>
  );
}
