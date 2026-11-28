// More than 50% AI generated code
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/queries/games', () => ({ updateGame: vi.fn() }));
vi.mock('@/server/auth/session', () => ({ getSession: vi.fn() }));

import { revalidatePath } from 'next/cache';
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
  isActive: true,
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

describe('updateGameDetails', () => {
  it.each([true, false])(
    'saves validated details and active status %s together',
    async (isActive) => {
      const result = await updateGameDetails(7, { ...input, isActive });

      expect(result).toEqual({
        ok: true,
        values: { ...input, name: 'LA 2028', isActive },
      });
      expect(updateGame).toHaveBeenCalledExactlyOnceWith(7, {
        name: 'LA 2028',
        country: 'United States',
        city: 'Los Angeles',
        startDate: new Date('2028-07-14'),
        endDate: new Date('2028-07-30'),
        planningPeriodStart: new Date('2027-01-11'),
        planningPeriodEnd: new Date('2028-06-16'),
        isActive,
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
    ['startDate', 'invalid', 'Enter a valid date.'],
    ['startDate', '2028-02-30', 'Enter a valid date.'],
    [
      'endDate',
      '2028-07-13',
      'Games End Date must be on or after Games Start Date.',
    ],
    [
      'planningPeriodEnd',
      '2027-01-10',
      'Planning Period End Date must be on or after Planning Period Start Date.',
    ],
    ['isActive', 'archived', 'Select a valid status.'],
  ])('rejects invalid %s with a field error', async (field, value, message) => {
    const result = await updateGameDetails(7, { ...input, [field]: value });

    expect(result).toMatchObject({ ok: false, errors: { [field]: message } });
    expect(updateGame).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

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
});
