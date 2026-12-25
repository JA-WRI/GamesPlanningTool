// AI contribution: 50% or more AI-generated

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// a date -> its calendar day in UTC, like '2028-07-14'
export function toDayString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// '2028-07-14' -> that day at midnight UTC, null for anything else like '2028-02-30'
export function parseDayString(value: string): Date | null {
  if (!DAY_PATTERN.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || toDayString(date) !== value) return null;
  return date;
}
