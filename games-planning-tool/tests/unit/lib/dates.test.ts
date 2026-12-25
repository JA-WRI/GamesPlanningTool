// AI contribution: 50% or more AI-generated
import { describe, expect, it } from 'vitest';
import { parseDayString, toDayString } from '@/lib/dates';

describe('toDayString', () => {
  it('returns the UTC calendar day', () => {
    expect(toDayString(new Date('2028-07-14T00:00:00.000Z'))).toBe(
      '2028-07-14',
    );
  });

  it('uses the UTC day even late in the evening', () => {
    expect(toDayString(new Date('2028-07-14T23:59:59.999Z'))).toBe(
      '2028-07-14',
    );
  });
});

describe('parseDayString', () => {
  it('turns a day into midnight UTC', () => {
    expect(parseDayString('2028-07-14')?.toISOString()).toBe(
      '2028-07-14T00:00:00.000Z',
    );
  });

  it('accepts Feb 29 in a leap year', () => {
    expect(parseDayString('2028-02-29')).not.toBeNull();
  });

  it.each(['', '2028-02-30', '2027-02-29', '2028-13-01', '2028-7-4', 'abc'])(
    'returns null for %s',
    (value) => {
      expect(parseDayString(value)).toBeNull();
    },
  );
});
