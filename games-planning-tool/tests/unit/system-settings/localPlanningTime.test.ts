// @vitest-environment node
// 50% or more AI generated code
import { afterEach, expect, it, vi } from 'vitest';
import {
  localPlanningTime,
  planningTimeInput,
  planningTimeBounds,
} from '@/features/system-settings/localPlanningTime';
import {
  parsePlanningTimestamp,
  validateGameDetails,
} from '@/features/system-settings/gameDetails';

afterEach(() => vi.unstubAllEnvs());

it.each([
  ['2027-01-11T09:00', '2027-01-11T14:00:00.000Z'],
  ['2027-06-16T17:00', '2027-06-16T21:00:00.000Z'],
  ['2027-06-16T23:00', '2027-06-17T03:00:00.000Z'],
  ['2028-02-29T01:15', '2028-02-29T06:15:00.000Z'],
  ['2027-11-07T01:30', '2027-11-07T05:30:00.000Z'],
])(
  'round trips Toronto time %s using the earlier instant in a repeated hour',
  (local, utc) => {
    vi.stubEnv('TZ', 'Asia/Tokyo');
    expect(planningTimeInput(local)).toBe(utc);
    expect(localPlanningTime(utc)).toBe(local);
  },
);
it('rejects a skipped hour', () => {
  vi.stubEnv('TZ', 'America/Toronto');
  expect(
    parsePlanningTimestamp(planningTimeInput('2027-03-14T02:30')),
  ).toBeNull();
});
it('accepts a leap day and preserves an explicit UTC midnight', () => {
  expect(
    parsePlanningTimestamp('2028-02-29T12:00:00.000Z')?.toISOString(),
  ).toBe('2028-02-29T12:00:00.000Z');
  expect(
    parsePlanningTimestamp('2027-01-11T00:00:00.000Z')?.toISOString(),
  ).toBe('2027-01-11T00:00:00.000Z');
});

it.each(['brokenZ', '2027-02-29T00:00:00.000Z', '2027-01-01T24:00:00.000Z'])(
  'clears malformed UTC input %s',
  (value) => {
    expect(localPlanningTime(value)).toBe('');
  },
);

it('aligns the Toronto picker with inclusive UTC limits', () => {
  const min = '1999-12-31T19:00';
  const max = '2100-12-31T18:59';
  expect(planningTimeBounds()).toEqual({ min, max });
  const validate = (local: string) =>
    validateGameDetails({
      name: 'Games',
      city: 'Toronto',
      country: 'Canada',
      startDate: '2028-01-01',
      endDate: '2028-01-02',
      planningPeriodStart: planningTimeInput(local),
      planningPeriodEnd: planningTimeInput(local),
    }).ok;
  expect(validate('1999-12-31T18:59')).toBe(false);
  expect(validate(min)).toBe(true);
  expect(validate(max)).toBe(true);
  expect(validate('2100-12-31T19:00')).toBe(false);
});

it.each([
  ['2027-01-11', '2027-01-11T05:00:00.000Z'],
  ['2027-06-16', '2027-06-16T04:00:00.000Z'],
  ['2027-03-14', '2027-03-14T05:00:00.000Z'],
  ['2027-11-07', '2027-11-07T04:00:00.000Z'],
])('defaults %s to Toronto midnight', (date, utc) => {
  vi.stubEnv('TZ', 'America/Vancouver');
  expect(planningTimeInput(date)).toBe(utc);
  expect(parsePlanningTimestamp(date)?.toISOString()).toBe(utc);
  expect(localPlanningTime(date)).toBe(date + 'T00:00');
  expect(localPlanningTime(utc)).toBe(date + 'T00:00');
});
it.each([
  '2027-02-29',
  '2027-13-01',
  '2027-1-11',
  '2027-01-11T',
  '2027-01-11 ',
])('rejects malformed date %s', (value) => {
  expect(parsePlanningTimestamp(value)).toBeNull();
});
