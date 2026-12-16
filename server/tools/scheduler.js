import { attraction } from '../data/destinations.js';
import { monthOf } from './dates.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SEVERE = new Set(['heavy-rain', 'heavy-snow', 'storm']);
const WET = new Set(['rain', 'snow', 'heavy-rain', 'heavy-snow', 'storm']);
const SLOT_LABEL = { morning: 'Morning', evening: 'Evening', full: 'All day' };
const SLOT_ORDER = { morning: 0, day: 1, full: 1, evening: 2 };

export function weekdayOf(iso) {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

/** Lay out the stay's day types: rest days, trek stages, sightseeing and a weather buffer. */
export function planStayDays(dest, { stay, acclim, hasBuffer }) {
  const plan = [];
  for (let s = 0; s < acclim; s++) plan.push({ type: 'acclimatize' });
  const stages = dest.trek?.stages ?? [];
  const bufferDays = hasBuffer ? 1 : 0;
  const free = Math.max(0, stay - acclim - stages.length - bufferDays);
  // High treks: spend a day at the base first when there is room, then climb.
  const baseFirst = stages.length && free > 0 && (dest.trek.maxAltitude ?? 0) >= 3000 ? 1 : 0;
  for (let s = 0; s < baseFirst; s++) plan.push({ type: 'explore', gentle: true });
  stages.forEach((stage, k) => plan.push({ type: 'trek', stage, stageIndex: k }));
  for (let s = 0; s < free - baseFirst; s++) plan.push({ type: 'explore' });
  for (let s = 0; s < bufferDays; s++) plan.push({ type: 'buffer' });
  // If the stay was squeezed below the trek length, keep what fits.
  return plan.slice(0, Math.max(stay, 0));
}

/**
 * Fill sightseeing days for one stop. Days must already carry date and weather.
 * Returns what could not be fitted, so the advisor can say what you'd miss.
 */
export function fillStay(dest, stayDays, perDay) {
  const explore = stayDays.filter((d) => d.type === 'explore');
  const firstMonth = stayDays[0] ? monthOf(stayDays[0].date) : null;
  const all = dest.attractions.map(attraction);
  const missed = [];
  const pool = [];
  for (const a of all) {
    if (a.months && firstMonth && !a.months.includes(firstMonth)) missed.push({ name: a.name, reason: 'season', key: !!a.key });
    else pool.push(a);
  }
  // Key sights first so a short stay never drops the reason you came.
  pool.sort((a, b) => Number(!!b.key) - Number(!!a.key));
  const used = new Set();
  const blockedByClosure = new Map();
  const altitudeGentle = dest.altitude >= 2500 && !dest.trek;

  explore.forEach((day, i) => {
    const wd = weekdayOf(day.date);
    const condition = day.weather?.condition ?? 'clear';
    const severe = SEVERE.has(condition) && day.weather?.source !== 'climate';
    const wet = WET.has(condition);
    const gentle = day.gentle || (altitudeGentle && i === 0 && !stayDays.some((d) => d.type === 'acclimatize'));
    const ok = (a) => {
      if (used.has(a)) return false;
      if (a.closed?.includes(wd)) {
        blockedByClosure.set(a, wd);
        return false;
      }
      if (a.strenuous && (gentle || severe)) return false;
      if (severe && !a.indoor && a.slot === 'full') return false;
      return true;
    };
    const avail = pool.filter(ok);
    const picks = [];

    const fullTrip = avail.find((a) => a.slot === 'full');
    const canFull = fullTrip && !gentle && !(wet && !fullTrip.indoor) && (i > 0 || explore.length === 1);
    if (canFull) {
      picks.push(fullTrip);
      if (perDay >= 3) {
        const eve = avail.find((a) => a.slot === 'evening' && a !== fullTrip);
        if (eve) picks.push(eve);
      }
    } else {
      const byPreference = [...avail].filter((a) => a.slot !== 'full').sort((a, b) => {
        if (wet && a.indoor !== b.indoor) return a.indoor ? -1 : 1;
        return 0;
      });
      const m = byPreference.find((a) => a.slot === 'morning');
      if (m) picks.push(m);
      for (const a of byPreference) {
        if (picks.length >= perDay) break;
        if (a.slot === 'day' && !picks.includes(a)) picks.push(a);
      }
      const e = byPreference.find((a) => a.slot === 'evening');
      if (e && picks.length < perDay + 1 && (picks.length < perDay || perDay >= 2)) picks.push(e);
      while (picks.length > Math.max(perDay, 1) + 1) picks.pop();
    }

    picks.sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]);
    for (const a of picks) {
      used.add(a);
      day.items.push({ time: SLOT_LABEL[a.slot], text: a.name, kind: 'activity' });
    }
    if (!picks.length) {
      day.items.push({ text: gentle ? 'Take it easy: short walks while you adjust to the altitude' : dest.leisure ?? 'Free time to explore at your own pace', kind: 'activity' });
      day.leisure = true;
    }
    if (gentle && picks.length) day.items.unshift({ text: 'Easy day: nothing strenuous while you adjust to the altitude', kind: 'note' });
    if (wet && picks.length) {
      const indoor = pool.find((a) => a.indoor && !used.has(a));
      day.items.push({ text: severe ? `${condition === 'heavy-snow' ? 'Heavy snow' : 'Heavy rain'} on the way: outdoor plans may need to move${indoor ? `; ${indoor.name} is a good indoor option` : ''}` : `Rain is likely, so carry a shell${indoor ? `; ${indoor.name} works if it pours` : ''}`, kind: 'note' });
    }
  });

  for (const a of pool) {
    if (used.has(a)) continue;
    if (blockedByClosure.has(a)) missed.push({ name: a.name, reason: 'closed', weekday: WEEKDAYS[blockedByClosure.get(a)], key: !!a.key });
    else missed.push({ name: a.name, reason: 'time', key: !!a.key });
  }
  return { missed, leisureDays: explore.filter((d) => d.leisure).length };
}

/** Text for a trek stage day. */
export function trekItems(dest, stage, stageIndex, weather) {
  const items = [
    { time: 'Trek', text: stage.title, kind: 'activity' },
    { text: stage.detail, kind: 'note' },
    { text: `Night: ${stage.sleep}`, kind: 'note' },
  ];
  if (weather && SEVERE.has(weather.condition) && weather.source !== 'climate') {
    items.push({ text: 'Severe weather forecast: wait at camp or turn back. The trail is not worth the risk.', kind: 'note' });
  } else if (weather && WET.has(weather.condition)) {
    items.push({ text: 'Rain is likely: start early, pack a rain shell and pole, keep electronics dry.', kind: 'note' });
  }
  if (stageIndex === 0 && dest.trek.maxAltitude >= 3500) {
    items.push({ text: `Tops out at ${dest.trek.maxAltitude.toLocaleString('en-IN')} m: walk slowly, drink 3–4 litres, descend if a headache worsens.`, kind: 'note' });
  }
  return items;
}

export function isWet(condition) {
  return WET.has(condition);
}
