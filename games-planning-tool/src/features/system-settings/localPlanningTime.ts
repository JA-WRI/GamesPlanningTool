// 50% or more AI generated code
import {
  GAME_DATE_MIN,
  GAME_DATE_MAX,
  parsePlanningTimestamp,
} from './gameDetails';

function wallMinute(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const { year, month, day, hour, minute } = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function localPlanningTime(value: string, zone: string) {
  if (!value.endsWith('Z')) return value;
  const date = parsePlanningTimestamp(value);
  return date ? wallMinute(date, zone) : '';
}

export function planningTimeBounds(zone: string) {
  return {
    min: localPlanningTime(GAME_DATE_MIN + 'T00:00:00.000Z', zone),
    max: localPlanningTime(GAME_DATE_MAX + 'T23:59:59.999Z', zone),
  };
}

// Sample the offsets on either side of a potential transition. Round-trip
// each candidate to reject gaps and choose the earlier instant in a fold.
export function planningTimeInput(value: string, zone: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return value;
  const anchor = parsePlanningTimestamp(value + ':00.000Z');
  if (!anchor) return value;
  const day = 86400000;
  const candidates: string[] = [];
  for (const delta of [-day, day]) {
    const sample = new Date(anchor.getTime() + delta);
    const offset =
      Date.parse(wallMinute(sample, zone) + 'Z') - sample.getTime();
    const candidate = new Date(anchor.getTime() - offset);
    if (wallMinute(candidate, zone) === value)
      candidates.push(candidate.toISOString());
  }
  return candidates.sort()[0] ?? value;
}
