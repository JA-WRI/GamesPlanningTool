// 50% or more AI generated code
export const gameDetailFields = [
  { name: 'name', label: 'Game Name', type: 'text' },
  { name: 'country', label: 'Country', type: 'text' },
  { name: 'city', label: 'City', type: 'text' },
  { name: 'startDate', label: 'Games Start Date', type: 'date' },
  { name: 'endDate', label: 'Games End Date', type: 'date' },
  { name: 'timeZone', label: 'Planning time zone', type: 'zone' },
  {
    name: 'planningPeriodStart',
    label: 'Planning Period Start',
    type: 'datetime',
  },
  {
    name: 'planningPeriodEnd',
    label: 'Planning Period End',
    type: 'datetime',
  },
] as const;

type DetailField = (typeof gameDetailFields)[number]['name'];
type DateField = Extract<
  (typeof gameDetailFields)[number],
  { type: 'date' | 'datetime' }
>['name'];

export type GameDetailsInput = Record<DetailField, string>;

export const GAME_DATE_MIN = '2000-01-01';
export const GAME_DATE_MAX = '2100-12-31';
export const GAME_DATE_RANGE_ERROR = `Enter a date between ${GAME_DATE_MIN} and ${GAME_DATE_MAX}.`;

export function formatGameDate(date: Date | null): string {
  return date?.toISOString().split('T')[0] ?? '';
}

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && formatGameDate(date) === value
    ? date
    : null;
}

// The server accepts UTC instants and the original date-only payload.
export function parsePlanningTimestamp(value: string): Date | null {
  if (!value.includes('T')) return parseDate(value);
  if (
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\.\d{3}Z$/.test(value)
  )
    return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value
    ? date
    : null;
}

export function formatPlanningTimestamp(date: Date | null) {
  return date && Number.isFinite(date.getTime()) ? date.toISOString() : '';
}

function readValues(input: unknown): GameDetailsInput {
  const fields: Partial<Record<DetailField, unknown>> =
    input !== null && typeof input === 'object' && !Array.isArray(input)
      ? input
      : {};
  const read = (name: DetailField) => {
    const value = Object.hasOwn(fields, name) ? fields[name] : undefined;
    return typeof value === 'string' ? value : '';
  };
  return {
    name: read('name').trim(),
    country: read('country').trim(),
    city: read('city').trim(),
    timeZone: read('timeZone'),
    startDate: read('startDate'),
    endDate: read('endDate'),
    planningPeriodStart: read('planningPeriodStart'),
    planningPeriodEnd: read('planningPeriodEnd'),
  };
}

function validateDateRanges(
  dates: Partial<Record<DateField, Date>>,
  errors: Partial<Record<DetailField, string>>,
) {
  const { startDate, endDate, planningPeriodStart, planningPeriodEnd } = dates;
  if (startDate && endDate && endDate < startDate) {
    errors.endDate = 'Games End Date must be on or after Games Start Date.';
  }
  if (
    planningPeriodStart &&
    planningPeriodEnd &&
    planningPeriodEnd < planningPeriodStart
  ) {
    errors.planningPeriodEnd =
      'Planning Period End must be at or after Planning Period Start.';
  }
}

// UTC preserves the calendar day of unzoned records without guessing their origin.
export function storedPlanningZone(zone: string | null) {
  return zone ?? 'UTC';
}

function isPlanningZone(timeZone: string) {
  if (timeZone === 'UTC') return true;
  if (!/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+$/.test(timeZone)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

function validateFields(values: GameDetailsInput) {
  const errors: Partial<Record<DetailField, string>> = {};
  const dates: Partial<Record<DateField, Date>> = {};

  for (const { name, label, type } of gameDetailFields) {
    const value = values[name];
    if (!value.trim()) {
      errors[name] = `${label} is required.`;
    } else if (type === 'zone') {
      if (!isPlanningZone(value))
        errors.timeZone = 'Choose a valid IANA time zone.';
    } else if (type !== 'text') {
      const date =
        type === 'date' ? parseDate(value) : parsePlanningTimestamp(value);
      if (!date)
        errors[name] =
          type === 'date'
            ? 'Enter a valid date in YYYY-MM-DD format.'
            : 'Enter a valid date and time in the planning time zone.';
      else if (
        formatGameDate(date) < GAME_DATE_MIN ||
        formatGameDate(date) > GAME_DATE_MAX
      )
        errors[name] = GAME_DATE_RANGE_ERROR;
      else dates[name] = date;
    }
  }

  return { dates, errors };
}

export function validateGameDetails(input: unknown) {
  const values = readValues(input);
  const { dates, errors } = validateFields(values);
  validateDateRanges(dates, errors);
  const { startDate, endDate, planningPeriodStart, planningPeriodEnd } = dates;

  if (
    Object.keys(errors).length ||
    !startDate ||
    !endDate ||
    !planningPeriodStart ||
    !planningPeriodEnd
  ) {
    return { ok: false as const, errors };
  }

  return {
    ok: true as const,
    values,
    data: {
      ...values,
      startDate,
      endDate,
      planningPeriodStart,
      planningPeriodEnd,
    },
  };
}
