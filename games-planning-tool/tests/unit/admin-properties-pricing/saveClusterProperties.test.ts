//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveClusterProperties } from '@/features/admin-properties-pricing/actions/saveClusterProperties';
import { assertAdmin } from '@/server/auth/permissions';
import {
  findPropertiesWithAccreditations,
  getClusterForSave,
  saveClusterProperties as saveQuery,
} from '@/server/queries/clusters';
import { revalidatePath } from 'next/cache';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/auth/permissions', () => ({ assertAdmin: vi.fn() }));
vi.mock('@/server/queries/clusters', () => ({
  getClusterForSave: vi.fn(),
  findPropertiesWithAccreditations: vi.fn(),
  saveClusterProperties: vi.fn(),
}));

const mockAdmin = vi.mocked(assertAdmin);
const mockGetCluster = vi.mocked(getClusterForSave);
const mockBlocked = vi.mocked(findPropertiesWithAccreditations);
const mockSave = vi.mocked(saveQuery);

const baseInput = (rows: unknown[]) => ({
  gameId: 7,
  clusterId: 'c1',
  rows: rows as never,
});

beforeEach(() => {
  vi.clearAllMocks();
  mockAdmin.mockResolvedValue(undefined as never);
  mockGetCluster.mockResolvedValue({
    occupancyTypes: [{ occupancyTypeId: 't1' }, { occupancyTypeId: 't2' }],
    properties: [{ id: 'p1' }, { id: 'p2' }],
  } as never);
  mockBlocked.mockResolvedValue([]);
  mockSave.mockResolvedValue([{ id: 'p1', name: 'X', prices: {} }] as never);
});

describe('saveClusterProperties', () => {
  it('cleans the rows, works out removed hotels, saves and revalidates', async () => {
    const result = await saveClusterProperties(
      baseInput([
        { id: 'p1', name: '  UNA   Med ', prices: { t1: '375', t2: 750.456 } },
        { id: 'new-1', name: 'NH', prices: { t1: '', t2: null } },
      ]),
    );

    expect(mockSave).toHaveBeenCalledWith({
      gameId: 7,
      clusterId: 'c1',
      rows: [
        { id: 'p1', name: 'UNA Med', prices: { t1: 375, t2: 750.46 } },
        { id: 'new-1', name: 'NH', prices: { t1: null, t2: null } },
      ],
      existingIds: new Set(['p1', 'p2']),
      removedIds: ['p2'],
      occupancyTypeIds: ['t1', 't2'],
    });
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
    expect(result).toEqual({
      ok: true,
      properties: [{ id: 'p1', name: 'X', prices: {} }],
    });
  });

  it('only keeps prices for occupancy types that belong to the cluster', async () => {
    await saveClusterProperties(
      baseInput([{ id: 'p1', name: 'A', prices: { t1: 1, t2: 2, other: 99 } }]),
    );
    const savedRows = mockSave.mock.calls[0][0].rows;
    expect(Object.keys(savedRows[0].prices).sort()).toEqual(['t1', 't2']);
  });

  it('accepts a table with no hotels (everything removed)', async () => {
    const result = await saveClusterProperties(baseInput([]));
    expect(result.ok).toBe(true);
    expect(mockSave.mock.calls[0][0].removedIds).toEqual(['p1', 'p2']);
  });

  describe('validation', () => {
    it.each([
      [
        'an invalid game id',
        { gameId: NaN, clusterId: 'c1', rows: [] },
        'Invalid cluster.',
      ],
      [
        'a missing cluster id',
        { gameId: 7, clusterId: '', rows: [] },
        'Invalid cluster.',
      ],
      [
        'a missing list of rows',
        { gameId: 7, clusterId: 'c1' },
        'Invalid rows.',
      ],
    ])('rejects %s', async (_l, input, error) => {
      expect(await saveClusterProperties(input as never)).toEqual({
        ok: false,
        error,
      });
      expect(mockSave).not.toHaveBeenCalled();
    });

    it('rejects a cluster that is not found for this game', async () => {
      mockGetCluster.mockResolvedValue(null);
      expect(await saveClusterProperties(baseInput([]))).toEqual({
        ok: false,
        error: 'Cluster not found.',
      });
    });

    it('rejects an empty hotel name', async () => {
      expect(
        await saveClusterProperties(
          baseInput([{ id: 'p1', name: '   ', prices: {} }]),
        ),
      ).toEqual({ ok: false, error: 'Every hotel needs a name.' });
      expect(mockSave).not.toHaveBeenCalled();
    });

    it('rejects duplicate names, ignoring case and extra spaces', async () => {
      const result = await saveClusterProperties(
        baseInput([
          { id: 'p1', name: 'Hotel  Roma', prices: {} },
          { id: 'new-1', name: 'hotel roma', prices: {} },
        ]),
      );
      expect(result).toEqual({
        ok: false,
        error: '"hotel roma" appears more than once in this cluster.',
      });
    });

    it('rejects duplicate row ids', async () => {
      expect(
        await saveClusterProperties(
          baseInput([
            { id: 'x', name: 'A', prices: {} },
            { id: 'x', name: 'B', prices: {} },
          ]),
        ),
      ).toEqual({ ok: false, error: 'Invalid rows.' });
    });

    it.each([
      ['a negative price', -1],
      ['a price of 0', 0],
      ['a price that rounds to 0', 0.004],
      ['a price that is not a number or text', true],
      ['a non-numeric price', 'abc'],
      ['a price that is too large', 1e12],
      ['Infinity', Infinity],
    ])('rejects %s', async (_l, price) => {
      expect(
        await saveClusterProperties(
          baseInput([{ id: 'p1', name: 'Roma', prices: { t1: price } }]),
        ),
      ).toEqual({
        ok: false,
        error: 'Enter a valid price greater than 0 for "Roma".',
      });
      expect(mockSave).not.toHaveBeenCalled();
    });
  });

  describe('removing hotels', () => {
    it('blocks the save when a removed hotel has accredited people', async () => {
      mockBlocked.mockResolvedValue(['Hotel Roma']);
      const result = await saveClusterProperties(
        baseInput([{ id: 'p1', name: 'Kept', prices: {} }]),
      );
      expect(mockBlocked).toHaveBeenCalledWith(['p2']);
      expect(result).toEqual({
        ok: false,
        error: "Can't remove Hotel Roma: people are accredited there.",
      });
      expect(mockSave).not.toHaveBeenCalled();
    });

    it('does not check accreditations when nothing was removed', async () => {
      await saveClusterProperties(
        baseInput([
          { id: 'p1', name: 'A', prices: {} },
          { id: 'p2', name: 'B', prices: {} },
        ]),
      );
      expect(mockBlocked).not.toHaveBeenCalled();
    });
  });

  describe('failures', () => {
    it('reports a duplicate name from the database (P2002)', async () => {
      mockSave.mockRejectedValue({ code: 'P2002' });
      expect(
        await saveClusterProperties(
          baseInput([{ id: 'p1', name: 'A', prices: {} }]),
        ),
      ).toEqual({
        ok: false,
        error: 'Two hotels in this cluster have the same name.',
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    it('returns a generic error for unexpected failures', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockSave.mockRejectedValue(new Error('db down'));
      expect(
        await saveClusterProperties(
          baseInput([{ id: 'p1', name: 'A', prices: {} }]),
        ),
      ).toEqual({ ok: false, error: 'Could not save. Please try again.' });
      spy.mockRestore();
    });

    it('returns a generic error when loading the cluster fails', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockGetCluster.mockRejectedValue(new Error('db down'));
      expect(await saveClusterProperties(baseInput([]))).toEqual({
        ok: false,
        error: 'Could not save. Please try again.',
      });
      spy.mockRestore();
    });

    it('does nothing for non-admins', async () => {
      mockAdmin.mockRejectedValue(new Error('Only admins'));
      await expect(saveClusterProperties(baseInput([]))).rejects.toThrow(
        'Only admins',
      );
      expect(mockGetCluster).not.toHaveBeenCalled();
      expect(mockSave).not.toHaveBeenCalled();
    });
  });
});
