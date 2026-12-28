// 50% or more AI generated code
import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/queries/games', () => ({ updateGame: vi.fn() }));
vi.mock('@/server/auth/session', () => ({ getSession: vi.fn() }));

import { revalidatePath } from 'next/cache';
import { GAME_DATE_RANGE_ERROR } from '@/features/system-settings/gameDetails';
import { updateGameDetails } from '@/features/system-settings/actions/updateGameDetails';
import { getSession } from '@/server/auth/session';
import { updateGame } from '@/server/queries/games';
import type { Role } from '@/lib/types';

const input = {
  name: '  LA 2028  ',
  country: 'United States',
  city: 'Los Angeles',
  startDate: '2028-07-14',
  endDate: '2028-07-30',
  planningPeriodStart: '2027-01-11',
  planningPeriodEnd: '2028-06-16',
};

function sessionAs(role: Role) {
  vi.mocked(getSession).mockResolvedValue({
    user: { id: '1', name: 'Test User', role },
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  sessionAs('admin');
  vi.mocked(updateGame).mockResolvedValue({ id: 7 });
});

it.each([true, false])(
  'ignores legacy active status %s while saving validated details',
  async (isActive) => {
    const result = await updateGameDetails(7, { ...input, isActive });

    expect(result).toEqual({
      ok: true,
      values: { ...input, name: 'LA 2028' },
    });
    expect(updateGame).toHaveBeenCalledExactlyOnceWith(7, {
      name: 'LA 2028',
      country: 'United States',
      city: 'Los Angeles',
      startDate: new Date('2028-07-14'),
      endDate: new Date('2028-07-30'),
      planningPeriodStart: new Date('2027-01-11T05:00:00.000Z'),
      planningPeriodEnd: new Date('2028-06-16T04:00:00.000Z'),
    });
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/', 'layout');
  },
);

it('accepts same-day date ranges', async () => {
  const result = await updateGameDetails(7, {
    ...input,
    endDate: input.startDate,
    planningPeriodEnd: input.planningPeriodStart,
  });

  expect(result.ok).toBe(true);
});

it.each([
  ['name', '   ', 'Game Name is required.'],
  ['country', undefined, 'Country is required.'],
  ['city', '', 'City is required.'],
  ['startDate', '', 'Games Start Date is required.'],
  ['startDate', 'invalid', 'Enter a valid date in YYYY-MM-DD format.'],
  ['startDate', '2028-02-30', 'Enter a valid date in YYYY-MM-DD format.'],
  [
    'endDate',
    '2028-07-13',
    'Games End Date must be on or after Games Start Date.',
  ],
  [
    'planningPeriodEnd',
    '2027-01-10',
    'Planning Period End must be at or after Planning Period Start.',
  ],
  ['name', 123, 'Game Name is required.'],
  ['country', ['Canada'], 'Country is required.'],
  ['city', true, 'City is required.'],
  ['startDate', new Date('2028-07-14'), 'Games Start Date is required.'],
  ['startDate', '2028-7-14', 'Enter a valid date in YYYY-MM-DD format.'],
  ['startDate', '0028-07-14', GAME_DATE_RANGE_ERROR],
  ['startDate', '2026-02-31', 'Enter a valid date in YYYY-MM-DD format.'],
  [
    'planningPeriodStart',
    '2026-02-29',
    'Enter a valid date and time in the planning time zone.',
  ],
  ['planningPeriodStart', '1999-12-31', GAME_DATE_RANGE_ERROR],
  ['planningPeriodEnd', '2101-01-01', GAME_DATE_RANGE_ERROR],
  ['endDate', '2101-01-01', GAME_DATE_RANGE_ERROR],
])('rejects invalid %s with a field error', async (field, value, message) => {
  const result = await updateGameDetails(7, { ...input, [field]: value });

  expect(result).toMatchObject({ ok: false, errors: { [field]: message } });
  expect(updateGame).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});

it.each([null, undefined, 'LA 2028', 42, false, Object.assign([], input), {}])(
  'rejects malformed payload %# before writing',
  async (payload) => {
    const result = await updateGameDetails(7, payload);

    expect(result).toMatchObject({
      ok: false,
      errors: { name: 'Game Name is required.' },
    });
    expect(updateGame).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  },
);

it.each(['2000-01-01', '2028-02-29', '2100-12-31'])(
  'persists supported date %s in both ranges',
  async (date) => {
    const result = await updateGameDetails(7, {
      ...input,
      startDate: date,
      endDate: date,
      planningPeriodStart: date,
      planningPeriodEnd: date,
    });

    expect(result.ok).toBe(true);
    expect(updateGame).toHaveBeenCalledExactlyOnceWith(
      7,
      expect.objectContaining({
        startDate: new Date(date),
        endDate: new Date(date),
        planningPeriodStart: new Date(date + 'T05:00:00.000Z'),
        planningPeriodEnd: new Date(date + 'T05:00:00.000Z'),
      }),
    );
  },
);

it.each(['coc', 'nso'] as const)(
  'rejects %s sessions before writing',
  async (role) => {
    sessionAs(role);
    await expect(updateGameDetails(7, input)).rejects.toThrow(
      'Only admins can manage games.',
    );
    expect(updateGame).not.toHaveBeenCalled();
  },
);

it('handles a game that was deleted before saving', async () => {
  vi.mocked(updateGame).mockRejectedValue({ code: 'P2025' });
  await expect(updateGameDetails(7, input)).resolves.toEqual({
    ok: false,
    error: 'This game no longer exists.',
  });
  expect(revalidatePath).not.toHaveBeenCalled();
});

it.each(['09:00', '17:00'])('writes the exact UTC end at %s', async (time) => {
  const planningPeriodStart = '2027-01-11T09:00:00.000Z';
  const planningPeriodEnd = `2027-01-11T${time}:00.000Z`;
  const result = await updateGameDetails(7, {
    ...input,
    planningPeriodStart,
    planningPeriodEnd,
  });
  expect(result.ok).toBe(true);
  expect(updateGame).toHaveBeenCalledWith(7, {
    ...input,
    name: 'LA 2028',
    startDate: new Date(input.startDate),
    endDate: new Date(input.endDate),
    planningPeriodStart: new Date(planningPeriodStart),
    planningPeriodEnd: new Date(planningPeriodEnd),
  });
});

it.each([
  '2027-01-11T08:59:00.000Z',
  '2027-02-29T12:00:00.000Z',
  '2027-05-01T24:00:00.000Z',
  '2027-05-01T12:60:00.000Z',
  '2027-05-01T12:30',
  'bad',
  '2101-01-01T00:00:00.000Z',
])('rejects %s without writing', async (planningPeriodEnd) => {
  const result = await updateGameDetails(7, {
    ...input,
    planningPeriodStart: '2027-01-11T09:00:00.000Z',
    planningPeriodEnd,
  });
  expect(result.ok).toBe(false);
  expect(updateGame).not.toHaveBeenCalled();
});

it('writes both repeated-hour instants with their original millisecond precision', async () => {
  const planningPeriodStart = '2027-11-07T05:30:45.123Z';
  const planningPeriodEnd = '2027-11-07T06:30:10.987Z';
  const result = await updateGameDetails(7, {
    ...input,
    city: 'Ottawa',
    planningPeriodStart,
    planningPeriodEnd,
  });
  expect(result.ok).toBe(true);
  expect(updateGame).toHaveBeenCalledWith(
    7,
    expect.objectContaining({
      city: 'Ottawa',
      planningPeriodStart: new Date(planningPeriodStart),
      planningPeriodEnd: new Date(planningPeriodEnd),
    }),
  );
});

it('ignores an obsolete zone submitted by an older client', async () => {
  const result = await updateGameDetails(7, {
    ...input,
    timeZone: 'America/Vancouver',
  });
  expect(result).toEqual({ ok: true, values: { ...input, name: 'LA 2028' } });

  expect(vi.mocked(updateGame).mock.calls[0][1]).not.toHaveProperty('timeZone');
});

it('keeps explicit UTC midnight distinct from a date-only end on the same day', async () => {
  const start = '2027-01-11T00:00:00.000Z';
  await updateGameDetails(7, {
    ...input,
    planningPeriodStart: start,
    planningPeriodEnd: '2027-01-11',
  });
  expect(updateGame).toHaveBeenCalledWith(
    7,
    expect.objectContaining({
      planningPeriodStart: new Date(start),
      planningPeriodEnd: new Date('2027-01-11T05:00:00.000Z'),
    }),
  );
});

it('rejects an explicit instant before a Toronto date-only start', async () => {
  const result = await updateGameDetails(7, {
    ...input,
    planningPeriodEnd: '2027-01-11T04:59:59.999Z',
  });
  expect(result.ok).toBe(false);
  expect(updateGame).not.toHaveBeenCalled();
});
