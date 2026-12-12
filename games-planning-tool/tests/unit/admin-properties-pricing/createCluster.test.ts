//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { revalidatePath } from 'next/cache';
import { createCluster } from '@/features/admin-properties-pricing/actions/createCluster';
import { assertAdmin } from '@/server/auth/permissions';
import { insertCluster } from '@/server/queries/clusters';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/auth/permissions', () => ({ assertAdmin: vi.fn() }));
vi.mock('@/server/queries/clusters', () => ({ insertCluster: vi.fn() }));

const mockAdmin = vi.mocked(assertAdmin);
const mockInsert = vi.mocked(insertCluster);

beforeEach(() => {
  vi.clearAllMocks();
  mockAdmin.mockResolvedValue(undefined as never);
  mockInsert.mockResolvedValue({} as never);
});

describe('createCluster', () => {
  it('trims the name, removes duplicate type ids, inserts and revalidates', async () => {
    const result = await createCluster({
      gameId: 7,
      name: '  Milano  ',
      occupancyTypeIds: ['a', 'b', 'a'],
    });

    expect(result).toEqual({ ok: true });
    expect(mockInsert).toHaveBeenCalledWith({
      gameId: 7,
      name: 'Milano',
      occupancyTypeIds: ['a', 'b'],
    });
    expect(revalidatePath).toHaveBeenCalledWith(
      '/admin/system-settings/7/properties',
    );
  });

  it.each([
    [
      'an invalid game id',
      { gameId: NaN, name: 'X', occupancyTypeIds: ['a'] },
      'Invalid game.',
    ],
    [
      'an empty name',
      { gameId: 1, name: '   ', occupancyTypeIds: ['a'] },
      'Enter a cluster name.',
    ],
    [
      'no occupancy types',
      { gameId: 1, name: 'X', occupancyTypeIds: [] },
      'Select at least one occupancy type.',
    ],
  ])(
    'rejects %s without touching the database',
    async (_label, input, error) => {
      expect(await createCluster(input)).toEqual({ ok: false, error });
      expect(mockInsert).not.toHaveBeenCalled();
    },
  );

  it('reports a duplicate name (P2002)', async () => {
    mockInsert.mockRejectedValue({ code: 'P2002' });

    expect(
      await createCluster({
        gameId: 1,
        name: 'Milano',
        occupancyTypeIds: ['a'],
      }),
    ).toEqual({
      ok: false,
      error: 'A cluster with this name already exists for this game.',
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('returns a generic error for unexpected failures', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockInsert.mockRejectedValue(new Error('db down'));

    expect(
      await createCluster({ gameId: 1, name: 'X', occupancyTypeIds: ['a'] }),
    ).toEqual({
      ok: false,
      error: 'Could not create the cluster. Please try again.',
    });
    spy.mockRestore();
  });

  it('does nothing for non-admins', async () => {
    mockAdmin.mockRejectedValue(
      new Error('Only admins can manage properties.'),
    );

    await expect(
      createCluster({ gameId: 1, name: 'X', occupancyTypeIds: ['a'] }),
    ).rejects.toThrow('Only admins');
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
