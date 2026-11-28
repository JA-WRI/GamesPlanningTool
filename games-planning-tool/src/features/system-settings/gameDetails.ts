// More than 50% AI generated code
export const gameDetailFields = [
  { name: 'name', label: 'Game Name', type: 'text' },
  { name: 'country', label: 'Country', type: 'text' },
  { name: 'city', label: 'City', type: 'text' },
  { name: 'startDate', label: 'Games Start Date', type: 'date' },
  { name: 'endDate', label: 'Games End Date', type: 'date' },
  {
    name: 'planningPeriodStart',
    label: 'Planning Period Start Date',
    type: 'date',
  },
  {
    name: 'planningPeriodEnd',
    label: 'Planning Period End Date',
    type: 'date',
  },
] as const;

type DetailField = (typeof gameDetailFields)[number]['name'];
type DateField = Extract<
  (typeof gameDetailFields)[number],
  { type: 'date' }
>['name'];

export type GameDetailsInput = Record<DetailField, string> & {
  isActive: boolean;
};

function parseDate(value: string): Date | null {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }
  return date;
}

export function validateGameDetails(input: GameDetailsInput) {
  const errors: Partial<Record<DetailField | 'isActive', string>> = {};
  const values = {} as Record<DetailField, string>;
  const dates: Partial<Record<DateField, Date>> = {};

  for (const { name, label, type } of gameDetailFields) {
    const raw = input?.[name];
    const value = typeof raw === 'string' ? raw.trim() : '';
    values[name] = value;
    if (!value) {
      errors[name] = `${label} is required.`;
    } else if (type === 'date') {
      const date = parseDate(value);
      if (date) dates[name] = date;
      else errors[name] = 'Enter a valid date.';
    }
  }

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
      'Planning Period End Date must be on or after Planning Period Start Date.';
  }
  const isActive = input?.isActive;
  if (typeof isActive !== 'boolean') errors.isActive = 'Select a valid status.';

  if (
    Object.keys(errors).length ||
    !startDate ||
    !endDate ||
    !planningPeriodStart ||
    !planningPeriodEnd ||
    typeof isActive !== 'boolean'
  ) {
    return { ok: false as const, errors };
  }

  return {
    ok: true as const,
    values: { ...values, isActive },
    data: {
      name: values.name,
      country: values.country,
      city: values.city,
      startDate,
      endDate,
      planningPeriodStart,
      planningPeriodEnd,
      isActive,
    },
  };
}
