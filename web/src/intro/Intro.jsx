import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SCENES, TIMING } from './scenes.js';
import { ModeIcon } from '../components/Icons.jsx';
import './intro.css';

const N = SCENES.length;
const start = (i) => TIMING.opener + i * TIMING.scene;
const END_AT = start(N);
export const INTRO_LENGTH = END_AT + TIMING.end;
const FADE_OUT = 550;

const clamp = (v) => Math.min(1, Math.max(0, v));
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const easeOut = (x) => 1 - (1 - x) ** 3;
const span = (t, from, dur) => clamp((t - from) / dur);

function revealClip(type, p) {
  if (p >= 1) return 'none';
  switch (type) {
    case 'wipe': {
      const x = -28 + p * 156;
      return `polygon(0 0, ${x}% 0, ${x - 28}% 100%, 0 100%)`;
    }
    case 'blinds': {
      const slices = 6;
      const pts = ['0% 0%'];
      for (let j = 0; j < slices; j++) {
        const h = clamp(p * 1.75 - j * 0.15) * 100;
        pts.push(`${(j / slices) * 100}% ${h}%`, `${((j + 1) / slices) * 100}% ${h}%`);
      }
      pts.push('100% 0%');
      return `polygon(${pts.join(', ')})`;
    }
    case 'iris':
      return `circle(${p * 125}% at 62% 42%)`;
    case 'rise':
    default:
      return `inset(${(1 - p) * 100}% 0 0 0)`;
  }
}

/**
 * Pure frame renderer: given elapsed ms, set every animated property.
 * Driving the whole film from one clock keeps it smooth and lets us render exact frames.
 */
function renderFrame(root, t) {
  const q = (sel) => root.querySelector(sel);
  const scenes = root.querySelectorAll('.intro-scene');

  // Opener title
  const opener = q('.intro-opener');
  opener.style.visibility = t > start(0) + TIMING.cut ? 'hidden' : 'visible';
  root.querySelectorAll('.intro-opener-line').forEach((el, i) => {
    const a = easeOut(span(t, 120 + i * 260, 520));
    el.style.opacity = a;
    el.style.transform = `translateY(${(1 - a) * 110}%)`;
  });

  let edge = null;
  scenes.forEach((el, i) => {
    const s = SCENES[i];
    const u = t - start(i);
    const coveredAt = i < N - 1 ? TIMING.scene + TIMING.cut : TIMING.scene + TIMING.cut;
    const visible = u >= 0 && u <= coveredAt + 40;
    el.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;

    const p = easeInOut(span(u, 0, TIMING.cut));
    el.style.clipPath = revealClip(s.transition, p);
    if (s.transition === 'wipe' && p > 0 && p < 1) edge = -28 + p * 156;

    // Slow push-in with a drift, the classic travel-film move
    const k = clamp(u / (TIMING.scene + TIMING.cut));
    const photo = el.querySelector('.intro-photo');
    photo.style.transform = `scale(${1.17 - 0.11 * easeOut(k)}) translate(${s.pan[0] * k}%, ${s.pan[1] * k}%)`;

    const exit = 1 - span(u, TIMING.scene, 260);
    const leg = easeOut(span(u, TIMING.cut * 0.55, 450));
    const name = easeOut(span(u, TIMING.cut * 0.7, 620));
    const sub = easeOut(span(u, TIMING.cut + 120, 480));
    const legEl = el.querySelector('.intro-leg');
    legEl.style.opacity = leg * exit;
    legEl.style.transform = `translateY(${(1 - leg) * 16}px)`;
    const nameEl = el.querySelector('.intro-name span');
    nameEl.style.transform = `translateY(${(1 - name) * 108}%)`;
    el.querySelector('.intro-name').style.opacity = exit;
    const subEl = el.querySelector('.intro-sub');
    subEl.style.opacity = sub * exit;
    subEl.style.transform = `translateY(${(1 - sub) * 12}px)`;
  });

  // Marigold route line riding the wipe edge
  const edgeEl = q('.intro-edge');
  if (edge === null) edgeEl.style.visibility = 'hidden';
  else {
    edgeEl.style.visibility = 'visible';
    edgeEl.style.clipPath = `polygon(${edge}% 0, ${edge + 0.55}% 0, ${edge - 28 + 0.55}% 100%, ${edge - 28}% 100%)`;
  }

  // Journey progress in the bottom letterbox bar
  const f = clamp((t - start(0)) / (END_AT - start(0)));
  q('.intro-route-fill').style.transform = `scaleX(${f})`;
  root.querySelectorAll('.intro-route-stop').forEach((el, j) => {
    el.classList.toggle('is-on', t >= start(j) + TIMING.cut * 0.5);
    el.classList.toggle('is-now', t >= start(j) + TIMING.cut * 0.5 && (j === N - 1 ? t < END_AT : t < start(j + 1) + TIMING.cut * 0.5));
  });

  // Closing card
  const end = q('.intro-end');
  const e = t - END_AT;
  end.style.visibility = e >= 0 ? 'visible' : 'hidden';
  if (e >= 0) {
    end.style.clipPath = revealClip('rise', easeInOut(span(e, 0, TIMING.cut)));
    const draw = easeInOut(span(e, 250, 900));
    q('.intro-mark-ridge').style.strokeDashoffset = 1 - draw;
    q('.intro-mark-fill').style.opacity = easeOut(span(e, 900, 400));
    const sun = easeOut(span(e, 1000, 380));
    q('.intro-mark-sun').style.transform = `scale(${sun})`;
    root.querySelectorAll('.intro-word span').forEach((el, i) => {
      const a = easeOut(span(e, 520 + i * 45, 500));
      el.style.opacity = a;
      el.style.transform = `translateY(${(1 - a) * 60}%)`;
    });
    const tag = easeOut(span(e, 1250, 550));
    const tagEl = q('.intro-tagline');
    tagEl.style.opacity = tag;
    tagEl.style.transform = `translateY(${(1 - tag) * 10}px)`;
    q('.intro-end-route path').style.strokeDashoffset = 1 - easeInOut(span(e, 1500, 1000));
    root.querySelectorAll('.intro-end-route circle').forEach((c, j) => {
      c.style.opacity = span(e, 1500 + (j / (N - 1)) * 1000, 120);
    });
  }

  // Cinematic bars retreat as the light closing card arrives
  const bars = 1 - easeInOut(span(e, 100, 600));
  q('.intro-bar-top').style.transform = `translateY(${-(1 - bars) * 100}%)`;
  q('.intro-bar-bottom').style.transform = `translateY(${(1 - bars) * 100}%)`;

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
    window.__introReady = ready;
    window.__introLength = INTRO_LENGTH;
    if (!autoplay || !ready) return undefined;
    let raf;
    let t0 = null;
    const tick = (now) => {
      if (t0 === null) t0 = now;
      let t = now - t0;
      if (loop && t > INTRO_LENGTH) {
        t0 = now;
        t = 0;
      }
      renderFrame(root, t);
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
        <p className="intro-opener-text">
          <span className="intro-mask"><span className="intro-opener-line">Every route.</span></span>
          <span className="intro-mask"><span className="intro-opener-line">Every season.</span></span>
          <span className="intro-mask"><span className="intro-opener-line">One plan that keeps up.</span></span>
        </p>
      </div>

      {SCENES.map((s, i) => (
        <section className="intro-scene" key={s.key} aria-hidden="true">
          <img className="intro-photo" src={s.image} alt="" decoding="async" />
          <div className="intro-shade" />
          <div className="intro-caption">
            <p className="intro-leg">
              <span className="intro-stop num">{String(i + 1).padStart(2, '0')}</span>
              <ModeIcon mode={s.mode} size={20} />
              {s.leg}
            </p>
            <h2 className="intro-name"><span>{s.name}</span></h2>
            <p className="intro-sub">{s.sub}<span>{s.meta}</span></p>
          </div>
        </section>
      ))}

      <div className="intro-edge" />

      <div className="intro-end">
        <svg className="intro-mark" viewBox="0 0 32 32" aria-hidden="true">
          <path className="intro-mark-fill" d="M2 26 L11 12 L16 19 L21 9 L30 26 Z" />
          <path className="intro-mark-ridge" d="M2 26 L11 12 L16 19 L21 9 L30 26" pathLength="1" />
          <circle className="intro-mark-sun" cx="21" cy="5" r="3" />
        </svg>
        <p className="intro-word" aria-label={WORD}>
          {WORD.split('').map((c, i) => <span key={i}>{c}</span>)}
        </p>
        <p className="intro-tagline">Plans the trip. Replans when the road closes.</p>
        <svg className="intro-end-route" viewBox="0 0 700 24" aria-hidden="true">
          <path d="M 10 12 L 690 12" pathLength="1" />
          {SCENES.map((s, j) => <circle key={s.key} cx={10 + (j * 680) / (N - 1)} cy="12" r="5" />)}
        </svg>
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
