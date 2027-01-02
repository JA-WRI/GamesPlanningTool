// 50% or more AI generated code
export const GAME_DATE_MIN = '2000-01-01';
export const GAME_DATE_MAX = '2100-12-31';
export const PLANNING_TIME_ZONE = 'America/Toronto';

const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: PLANNING_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function wallMinute(date: Date) {
  const parts = formatter.formatToParts(date);
  const { year, month, day, hour, minute } = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

function parseUtcInstant(value: string): Date | null {
  if (
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\.\d{3}Z$/.test(value)
  )
    return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value
    ? date
    : null;
}

// Only bare dates default to Toronto midnight. A Z timestamp is already an instant.
export function parsePlanningTimestamp(value: string): Date | null {
  return parseUtcInstant(
    dateOnly.test(value) ? planningTimeInput(value) : value,
  );
}

export function localPlanningTime(value: string) {
  if (!value.endsWith('Z') && !dateOnly.test(value)) return value;
  const date = parsePlanningTimestamp(value);
  return date ? wallMinute(date) : '';
}

export function planningTimeBounds() {
  return {
    min: localPlanningTime(GAME_DATE_MIN + 'T00:00:00.000Z'),
    max: localPlanningTime(GAME_DATE_MAX + 'T23:59:59.999Z'),
  };
}

// Sample the offsets on either side of a potential transition. Round-trip
// each candidate to reject gaps and choose the earlier instant in a fold.
export function planningTimeInput(input: string) {
  const value = dateOnly.test(input) ? input + 'T00:00' : input;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return value;
  const anchor = parseUtcInstant(value + ':00.000Z');
  if (!anchor) return input;
  const day = 86400000;
  const candidates: string[] = [];
  for (const delta of [-day, day]) {
    const sample = new Date(anchor.getTime() + delta);
    const offset = Date.parse(wallMinute(sample) + 'Z') - sample.getTime();
    const candidate = new Date(anchor.getTime() - offset);
    if (wallMinute(candidate) === value)
      candidates.push(candidate.toISOString());
  }
  return candidates.sort()[0] ?? input;
}
