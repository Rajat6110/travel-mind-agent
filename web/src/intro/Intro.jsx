import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SCENES, TIMING } from './scenes.js';
import { ModeIcon } from '../components/Icons.jsx';
import './intro.css';

const N = SCENES.length;
const start = (i) => TIMING.opener + i * TIMING.scene;
const END_AT = start(N);
export const INTRO_LENGTH = END_AT + TIMING.end;
const FADE_OUT = 650;
const STREAKS = 16;

const clamp = (v) => Math.min(1, Math.max(0, v));
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
const easeOut = (x) => 1 - (1 - x) ** 3;
const easeOutQuint = (x) => 1 - (1 - x) ** 5;
const span = (t, from, dur) => clamp((t - from) / dur);
const bell = (p) => Math.sin(Math.PI * clamp(p));

/** Top-down airliner, nose pointing right. */
function Plane({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M58 45 L40 6 L31 6 L43 45 Z M58 55 L40 94 L31 94 L43 55 Z" fill="#f4f7f8" />
      <path d="M21 46 L12 29 L6 29 L13 46 Z M21 54 L12 71 L6 71 L13 54 Z" fill="#f4f7f8" />
      <rect x="45" y="23" width="10" height="5.5" rx="2.5" fill="#c9d5da" />
      <rect x="45" y="71.5" width="10" height="5.5" rx="2.5" fill="#c9d5da" />
      <path d="M6 50 C6 46.5 11 45 19 45 L83 45 C92 45 98 47.5 98 50 C98 52.5 92 55 83 55 L19 55 C11 55 6 53.5 6 50 Z" fill="#ffffff" />
      <path d="M88 47.6 C91.5 48 93.5 49 93.6 50 C93.5 51 91.5 52 88 52.4 Z" fill="#16323a" opacity="0.75" />
      <path d="M30 50 L80 50" stroke="#e9a23b" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

// Flight cut geometry, in pixels: the reveal edge leans by EDGE_LEAN * width over the full height.
const EDGE_LEAN = 0.32;
function flightGeometry(p, W, H) {
  const kW = EDGE_LEAN * W;
  const E = -kW - 0.12 * W + p * (1.24 * W + kW);
  const yAt = (q) => H * (0.8 - 0.58 * q) - H * 0.07 * Math.sin(Math.PI * q);
  const xAt = (q) => -kW - 0.12 * W + q * (1.24 * W + kW) + kW * (yAt(q) / H);
  const x = xAt(p);
  const y = yAt(p);
  const dq = 0.002;
  const angle = Math.atan2(yAt(p + dq) - y, xAt(p + dq) - x);
  const trail = [];
  for (let k = 0; k <= 28; k++) {
    const q = (p * k) / 28;
    trail.push(`${xAt(q).toFixed(1)},${yAt(q).toFixed(1)}`);
  }
  return { E, kW, x, y, angle, trail: trail.join(' ') };
}

function revealClip(type, p, W, H) {
  if (p >= 1) return 'none';
  switch (type) {
    case 'wipe': {
      const x = -30 + p * 160;
      return `polygon(0 0, ${x}% 0, ${x - 30}% 100%, 0 100%)`;
    }
    case 'flight': {
      const { E, kW } = flightGeometry(p, W, H);
      return `polygon(0 0, ${E}px 0, ${E + kW}px 100%, 0 100%)`;
    }
    case 'blinds': {
      const slices = 7;
      const pts = ['0% 0%'];
      for (let j = 0; j < slices; j++) {
        const h = easeInOut(clamp(p * 1.9 - j * 0.15)) * 100;
        pts.push(`${(j / slices) * 100}% ${h}%`, `${((j + 1) / slices) * 100}% ${h}%`);
      }
      pts.push('100% 0%');
      return `polygon(${pts.join(', ')})`;
    }
    case 'iris':
      return `circle(${p * 122}% at 62% 42%)`;
    case 'window': {
      const g = windowGeometry(p, W, H);
      return `inset(${g.top}px ${g.left}px ${g.top}px ${g.left}px round ${g.r}px)`;
    }
    case 'rail':
      return 'none';
    case 'rise':
    default:
      return `inset(${(1 - p) * 100}% 0 0 0)`;
  }
}

// Porthole: the next place appears in a plane window, then we fly through it.
function windowGeometry(p, W, H) {
  const h0 = H * 0.5;
  const w0 = h0 * 0.7;
  const appear = easeOut(span(p, 0, 0.32));
  const through = easeInOut(span(p, 0.32, 0.68));
  const scale0 = 0.55 + 0.45 * appear;
  const w = w0 * scale0 + (W * 1.25 - w0) * through;
  const h = h0 * scale0 + (H * 1.25 - h0) * through;
  const r = (Math.min(w, h) / 2) * (1 - 0.9 * through);
  return { w, h, r, left: Math.max(0, (W - w) / 2), top: Math.max(0, (H - h) / 2), appear, through };
}

const EXIT = {
  // how the outgoing scene reacts to the next cut: [push x %, extra zoom, dim]
  rail: [-34, 0.02, 0.25],
  window: [0, 0.1, 0.15],
  flight: [-6, 0.05, 0.3],
  wipe: [-5, 0.04, 0.35],
  blinds: [0, 0.06, 0.4],
  iris: [0, 0.08, 0.4],
  rise: [0, -0.04, 0.45],
};

/**
 * Pure frame renderer: given elapsed ms, set every animated property.
 * One clock drives the whole film, so it stays smooth and can be rendered frame by frame.
 */
function renderFrame(root, t) {
  const W = root.clientWidth;
  const H = root.clientHeight;
  const q = (sel) => root.querySelector(sel);
  const scenes = root.querySelectorAll('.intro-scene');

  // Opener: drifting contour lines and the title
  const opener = q('.intro-opener');
  opener.style.visibility = t > start(0) + TIMING.cut + 40 ? 'hidden' : 'visible';
  q('.intro-contours').style.transform = `translateX(${-t * 0.03}px) scale(${1.05 + t * 0.00004})`;
  root.querySelectorAll('.intro-opener-line').forEach((el, i) => {
    const a = easeOutQuint(span(t, 100 + i * 230, 700));
    el.style.opacity = a;
    el.style.transform = `translateY(${(1 - a) * 115}%)`;
  });
  const openerExit = easeInOut(span(t, start(0), TIMING.cut));
  q('.intro-opener-text').style.transform = `translateX(${-openerExit * 8}%)`;
  q('.intro-opener-text').style.opacity = 1 - openerExit * 0.6;

  let fx = null; // the transition currently running, for the shared overlays
  scenes.forEach((el, i) => {
    const s = SCENES[i];
    const u = t - start(i);
    const nextType = SCENES[i + 1]?.transition ?? 'rise';
    const visible = u >= 0 && u <= TIMING.scene + TIMING.cut + 60;
    el.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;

    const rawP = span(u, 0, TIMING.cut);
    const p = s.transition === 'flight' ? easeInOutSine(rawP) : s.transition === 'rail' ? easeInOut(rawP) : easeInOut(rawP);
    el.style.clipPath = revealClip(s.transition, p, W, H);
    el.style.transform = s.transition === 'rail' && p < 1 ? `translateX(${(1 - p) * 100}%)` : 'none';
    if (rawP > 0 && rawP < 1) fx = { type: s.transition, p, rawP };

    // Ken Burns push plus the reaction to the next cut
    const k = clamp(u / (TIMING.scene + TIMING.cut));
    const v = easeInOut(span(u, TIMING.scene, TIMING.cut));
    const [pushX, zoom, dim] = EXIT[nextType];
    const entryZoom = s.transition === 'window' ? 0.4 * (1 - p) : s.transition === 'flight' ? 0.06 * (1 - p) : 0;
    el.querySelector('.intro-move').style.transform = `translateX(${pushX * v}%)`;
    el.querySelector('.intro-photo').style.transform =
      `scale(${1.17 - 0.11 * easeOut(k) + zoom * v + entryZoom}) translate(${s.pan[0] * k}%, ${s.pan[1] * k}%)`;
    el.querySelector('.intro-dim').style.opacity = dim * v;

    // Caption choreography
    const exit = easeInOut(span(u, TIMING.scene - 120, 380));
    const capStart = TIMING.cut * 0.62;
    const leg = easeOutQuint(span(u, capStart, 600));
    const legEl = el.querySelector('.intro-leg');
    legEl.style.opacity = leg * (1 - exit);
    legEl.style.transform = `translateX(${(1 - leg) * -28}px)`;
    el.querySelectorAll('.intro-ch').forEach((ch, c) => {
      const a = easeOutQuint(span(u, capStart + 90 + c * 34, 650));
      ch.style.transform = `translateY(${(1 - a) * 108}%) rotate(${(1 - a) * 8}deg)`;
    });
    const nameEl = el.querySelector('.intro-name');
    nameEl.style.opacity = 1 - exit;
    nameEl.style.transform = `translateY(${-exit * 26}px)`;
    el.querySelector('.intro-rule').style.transform = `scaleX(${easeOutQuint(span(u, capStart + 380, 700)) * (1 - exit)})`;
    const sub = easeOutQuint(span(u, capStart + 420, 600));
    const subEl = el.querySelector('.intro-sub');
    subEl.style.opacity = sub * (1 - exit);
    subEl.style.transform = `translateY(${(1 - sub) * 14 - exit * 18}px)`;
  });

  // Closing card counts as the final cut
  const e = t - END_AT;
  if (e >= 0 && e < TIMING.cut) fx = { type: 'rise', p: easeInOut(e / TIMING.cut), rawP: e / TIMING.cut };

  // Shared transition overlays
  const edgeEl = q('.intro-edge');
  edgeEl.style.visibility = fx?.type === 'wipe' ? 'visible' : 'hidden';
  if (fx?.type === 'wipe') {
    const x = -30 + fx.p * 160;
    edgeEl.style.clipPath = `polygon(${x}% 0, ${x + 0.5}% 0, ${x - 30 + 0.5}% 100%, ${x - 30}% 100%)`;
  }

  const flying = fx?.type === 'flight';
  const plane = q('.intro-plane');
  const trail = q('.intro-trail');
  const haze = q('.intro-haze');
  plane.style.visibility = flying ? 'visible' : 'hidden';
  trail.style.visibility = flying ? 'visible' : 'hidden';
  haze.style.visibility = flying ? 'visible' : 'hidden';
  if (flying) {
    const g = flightGeometry(fx.p, W, H);
    const size = Math.max(90, Math.min(190, W * 0.11));
    plane.style.width = `${size}px`;
    plane.style.transform = `translate(${g.x - size / 2}px, ${g.y - size / 2}px) rotate(${g.angle}rad) scale(${0.85 + 0.3 * bell(fx.p)})`;
    trail.setAttribute('viewBox', `0 0 ${W} ${H}`);
    trail.querySelectorAll('polyline').forEach((pl) => pl.setAttribute('points', g.trail));
    trail.style.opacity = 1 - span(fx.rawP, 0.75, 0.25);
    const lean = Math.atan(g.kW / H);
    haze.style.transform = `translate(${g.E + g.kW / 2}px, ${H / 2}px) translate(-50%, -50%) rotate(${-lean}rad)`;
    haze.style.opacity = 0.9 * bell(fx.p);
  }

  const ring = q('.intro-ring');
  ring.style.visibility = fx?.type === 'iris' ? 'visible' : 'hidden';
  if (fx?.type === 'iris') {
    const r = (fx.p * 122 / 100) * (Math.hypot(W, H) / Math.SQRT2);
    ring.style.width = ring.style.height = `${r * 2}px`;
    ring.style.transform = `translate(${0.62 * W - r}px, ${0.42 * H - r}px)`;
    ring.style.opacity = 1 - fx.p;
  }

  const bezel = q('.intro-bezel');
  bezel.style.visibility = fx?.type === 'window' ? 'visible' : 'hidden';
  if (fx?.type === 'window') {
    const g = windowGeometry(fx.p, W, H);
    const b = Math.max(10, W * 0.022) * (1 + g.through * 2);
    bezel.style.width = `${g.w + b * 2}px`;
    bezel.style.height = `${g.h + b * 2}px`;
    bezel.style.borderWidth = `${b}px`;
    bezel.style.borderRadius = `${g.r + b}px`;
    bezel.style.transform = `translate(${(W - g.w) / 2 - b}px, ${(H - g.h) / 2 - b}px)`;
    const cabin = g.appear * (1 - g.through);
    bezel.style.opacity = Math.min(1, g.appear * 1.2) * (1 - easeInOut(span(g.through, 0.35, 0.5)));
    bezel.style.setProperty('--cabin', (0.94 * cabin).toFixed(3));
  }

  const streaks = q('.intro-streaks');
  streaks.style.visibility = fx?.type === 'rail' ? 'visible' : 'hidden';
  if (fx?.type === 'rail') {
    streaks.style.opacity = bell(fx.rawP);
    streaks.querySelectorAll('i').forEach((line, j) => {
      const speed = 1.4 + (j % 5) * 0.35;
      const x = 120 - ((fx.rawP * speed + (j * 0.137) % 1) % 1.6) * 180;
      line.style.transform = `translateX(${x}vw)`;
    });
  }

  // Journey progress in the bottom letterbox bar
  const f = clamp((t - start(0) - TIMING.cut * 0.5) / (END_AT - start(0)));
  q('.intro-route-fill').style.transform = `scaleX(${f})`;
  root.querySelectorAll('.intro-route-stop').forEach((el, j) => {
    const on = t >= start(j) + TIMING.cut * 0.5;
    el.classList.toggle('is-on', on);
    el.classList.toggle('is-now', on && (j === N - 1 ? t < END_AT : t < start(j + 1) + TIMING.cut * 0.5));
  });

  // Closing card
  const end = q('.intro-end');
  end.style.visibility = e >= 0 ? 'visible' : 'hidden';
  if (e >= 0) {
    end.style.clipPath = revealClip('rise', easeInOut(span(e, 0, TIMING.cut)), W, H);
    q('.intro-end-inner').style.transform = `translateY(${(1 - easeOutQuint(span(e, 0, TIMING.cut * 1.4))) * 60}px)`;
    const draw = easeInOut(span(e, 350, 900));
    q('.intro-mark-ridge').style.strokeDashoffset = 1 - draw;
    q('.intro-mark-fill').style.opacity = easeOut(span(e, 1000, 400));
    q('.intro-mark-sun').style.transform = `scale(${easeOutQuint(span(e, 1100, 500))})`;
    root.querySelectorAll('.intro-word span').forEach((el, i) => {
      const a = easeOutQuint(span(e, 600 + i * 50, 650));
      el.style.opacity = a;
      el.style.transform = `translateY(${(1 - a) * 70}%)`;
    });
    const tag = easeOutQuint(span(e, 1350, 650));
    const tagEl = q('.intro-tagline');
    tagEl.style.opacity = tag;
    tagEl.style.transform = `translateY(${(1 - tag) * 12}px)`;
    const fly = easeInOut(span(e, 1600, 1300));
    q('.intro-end-route path').style.strokeDashoffset = 1 - fly;
    root.querySelectorAll('.intro-end-route circle').forEach((c, j) => {
      c.style.opacity = fly * (N - 1) >= j - 0.02 ? 1 : 0;
    });
    const mini = q('.intro-end-plane');
    mini.style.left = `${(10 + fly * 680) / 7}%`;
    mini.style.opacity = bell(span(e, 1500, 1500)) > 0.02 ? Math.min(1, bell(span(e, 1500, 1500)) * 3) : 0;
  }

  // Cinematic bars retreat as the light closing card arrives
  const bars = easeInOut(span(e, 150, 700));
  q('.intro-bar-top').style.transform = `translateY(${-bars * 100}%)`;
  q('.intro-bar-bottom').style.transform = `translateY(${bars * 100}%)`;

  root.style.opacity = 1 - easeInOut(span(t, INTRO_LENGTH, FADE_OUT));
}

const WORD = 'TravelMind';

export default function Intro({ onDone, autoplay = true, loop = false }) {
  const rootRef = useRef(null);
  const [ready, setReady] = useState(false);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone?.();
  }, [onDone]);

  // Load and decode every photo up front so no cut lands on a blank frame.
  useEffect(() => {
    let cancelled = false;
    const loads = [...rootRef.current.querySelectorAll('.intro-photo')].map((img) => img.decode().catch(() => {}));
    const timeout = new Promise((r) => setTimeout(r, 6000));
    Promise.race([Promise.all(loads), timeout]).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    renderFrame(root, 0);
    window.__introSeek = (t) => renderFrame(root, t);
    window.__introLength = INTRO_LENGTH;
    window.__introReady = ready;
    if (!autoplay || !ready) return undefined;
    let raf;
    let t0 = null;
    const tick = (now) => {
      if (t0 === null) t0 = now;
      let t = now - t0;
      if (loop && t > INTRO_LENGTH + 800) {
        t0 = now;
        t = 0;
      }
      renderFrame(root, loop ? Math.min(t, INTRO_LENGTH) : t);
      if (!loop && t >= INTRO_LENGTH + FADE_OUT) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoplay, ready, loop, finish]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish]);

  return (
    <div className="intro" ref={rootRef} role="dialog" aria-label="TravelMind intro film">
      <div className="intro-opener">
        <svg className="intro-contours" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map((k) => (
            <path key={k} d={`M -100 ${520 + k * 52} C 200 ${420 + k * 40}, 420 ${640 + k * 30}, 760 ${520 + k * 44} S 1300 ${380 + k * 50}, 1800 ${470 + k * 46}`} />
          ))}
        </svg>
        <p className="intro-opener-text">
          <span className="intro-mask"><span className="intro-opener-line">Every route.</span></span>
          <span className="intro-mask"><span className="intro-opener-line">Every season.</span></span>
          <span className="intro-mask"><span className="intro-opener-line">One plan that keeps up.</span></span>
        </p>
      </div>

      {SCENES.map((s, i) => (
        <section className="intro-scene" key={s.key} aria-hidden="true">
          <div className="intro-move">
            <img className="intro-photo" src={s.image} alt="" decoding="async" />
          </div>
          <div className="intro-dim" />
          <div className="intro-shade" />
          <div className="intro-caption">
            <p className="intro-leg">
              <span className="intro-stop num">{String(i + 1).padStart(2, '0')}</span>
              <ModeIcon mode={s.mode} size={20} />
              {s.leg}
            </p>
            <h2 className="intro-name">
              {s.name.split('').map((c, k) => <span className="intro-ch" key={k}>{c}</span>)}
            </h2>
            <span className="intro-rule" />
            <p className="intro-sub">{s.sub}<span>{s.meta}</span></p>
          </div>
        </section>
      ))}

      <div className="intro-edge" />
      <div className="intro-haze" />
      <svg className="intro-trail" aria-hidden="true">
        <polyline className="trail-glow" />
        <polyline className="trail-core" />
      </svg>
      <Plane className="intro-plane" />
      <div className="intro-ring" />
      <div className="intro-bezel" />
      <div className="intro-streaks" aria-hidden="true">
        {Array.from({ length: STREAKS }, (_, j) => (
          <i key={j} style={{ top: `${8 + ((j * 37) % 84)}%`, width: `${18 + ((j * 13) % 30)}vw`, opacity: 0.35 + ((j * 7) % 6) / 10 }} />
        ))}
      </div>

      <div className="intro-end">
        <div className="intro-end-inner">
          <svg className="intro-mark" viewBox="0 0 32 32" aria-hidden="true">
            <path className="intro-mark-fill" d="M2 26 L11 12 L16 19 L21 9 L30 26 Z" />
            <path className="intro-mark-ridge" d="M2 26 L11 12 L16 19 L21 9 L30 26" pathLength="1" />
            <circle className="intro-mark-sun" cx="21" cy="5" r="3" />
          </svg>
          <p className="intro-word" aria-label={WORD}>
            {WORD.split('').map((c, i) => <span key={i}>{c}</span>)}
          </p>
          <p className="intro-tagline">Plans the trip. Replans when the road closes.</p>
          <div className="intro-end-route-wrap">
            <svg className="intro-end-route" viewBox="0 0 700 24" aria-hidden="true">
              <path d="M 10 12 L 690 12" pathLength="1" />
              {SCENES.map((s, j) => <circle key={s.key} cx={10 + (j * 680) / (N - 1)} cy="12" r="5" />)}
            </svg>
            <Plane className="intro-end-plane" />
          </div>
        </div>
      </div>

      <div className="intro-bar intro-bar-top">
        <span className="intro-brand">TravelMind</span>
        <button type="button" className="intro-skip" onClick={finish}>Skip intro</button>
      </div>
      <div className="intro-bar intro-bar-bottom">
        <div className="intro-route">
          <span className="intro-route-track"><span className="intro-route-fill" /></span>
          {SCENES.map((s, j) => (
            <span key={s.key} className="intro-route-stop" style={{ left: `${(j / (N - 1)) * 100}%` }}>
              <i />
              <em>{s.name}</em>
            </span>
          ))}
        </div>
        <span className="intro-credit">Photos: Wikimedia Commons contributors, CC BY-SA</span>
      </div>
    </div>
  );
}
