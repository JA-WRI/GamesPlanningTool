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
  ['America/Vancouver', '2026-03-31T23:59', '2026-04-01T06:59:00.000Z'],
  ['America/Toronto', '2027-01-11T09:00', '2027-01-11T14:00:00.000Z'],
  ['America/Toronto', '2027-06-16T17:00', '2027-06-16T21:00:00.000Z'],
  ['America/Toronto', '2027-06-16T23:00', '2027-06-17T03:00:00.000Z'],
  ['Asia/Kathmandu', '2028-02-29T01:15', '2028-02-28T19:30:00.000Z'],
  ['America/Toronto', '2027-11-07T01:30', '2027-11-07T05:30:00.000Z'],
])('round trips %s %s', (zone, local, utc) => {
  vi.stubEnv('TZ', 'Asia/Tokyo');
  expect(planningTimeInput(local, zone)).toBe(utc);
  expect(localPlanningTime(utc, zone)).toBe(local);
});
it('rejects a skipped hour', () => {
  vi.stubEnv('TZ', 'America/Toronto');
  expect(
    parsePlanningTimestamp(
      planningTimeInput('2027-03-14T02:30', 'America/Toronto'),
    ),
  ).toBeNull();
});
it('accepts a leap day and legacy midnight', () => {
  expect(
    parsePlanningTimestamp('2028-02-29T12:00:00.000Z')?.toISOString(),
  ).toBe('2028-02-29T12:00:00.000Z');
  expect(parsePlanningTimestamp('2027-01-11')?.toISOString()).toBe(
    '2027-01-11T00:00:00.000Z',
  );
});

it.each(['brokenZ', '2027-02-29T00:00:00.000Z', '2027-01-01T24:00:00.000Z'])(
  'clears malformed UTC input %s',
  (value) => {
    expect(localPlanningTime(value, 'UTC')).toBe('');
  },
);

it.each([
  [
    'America/Toronto',
    '1999-12-31T18:59',
    '1999-12-31T19:00',
    '2100-12-31T18:59',
    '2100-12-31T19:00',
  ],
  [
    'Asia/Kathmandu',
    '2000-01-01T05:44',
    '2000-01-01T05:45',
    '2101-01-01T05:44',
    '2101-01-01T05:45',
  ],
])(
  'aligns the picker and server UTC limits in %s',
  (zone, before, min, max, after) => {
    vi.stubEnv('TZ', 'Asia/Tokyo');
    expect(planningTimeBounds(zone)).toEqual({ min, max });
    const validate = (local: string) =>
      validateGameDetails({
        name: 'Games',
        timeZone: zone,
        city: 'Toronto',
        country: 'Canada',
        startDate: '2028-01-01',
        endDate: '2028-01-02',
        planningPeriodStart: planningTimeInput(local, zone),
        planningPeriodEnd: planningTimeInput(local, zone),
      }).ok;
    expect(validate(before)).toBe(false);
    expect(validate(min)).toBe(true);
    expect(validate(max)).toBe(true);
    expect(validate(after)).toBe(false);
  },
);
