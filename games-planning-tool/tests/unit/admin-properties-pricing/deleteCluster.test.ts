//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteCluster } from '@/features/admin-properties-pricing/actions/deleteCluster';
import { assertAdmin } from '@/server/auth/permissions';
import {
  deleteClusterById,
  findPropertiesWithAccreditations,
  getClusterPropertyIds,
} from '@/server/queries/clusters';
import { revalidatePath } from 'next/cache';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/auth/permissions', () => ({ assertAdmin: vi.fn() }));
vi.mock('@/server/queries/clusters', () => ({
  getClusterPropertyIds: vi.fn(),
  findPropertiesWithAccreditations: vi.fn(),
  deleteClusterById: vi.fn(),
}));

const mockAdmin = vi.mocked(assertAdmin);
const mockIds = vi.mocked(getClusterPropertyIds);
const mockBlocked = vi.mocked(findPropertiesWithAccreditations);
const mockDelete = vi.mocked(deleteClusterById);

beforeEach(() => {
  vi.clearAllMocks();
  mockAdmin.mockResolvedValue(undefined as never);
  mockIds.mockResolvedValue(['p1', 'p2']);
  mockBlocked.mockResolvedValue([]);
  mockDelete.mockResolvedValue(undefined as never);
});

describe('deleteCluster', () => {
  it('deletes the cluster and revalidates the page', async () => {
    expect(await deleteCluster({ gameId: 7, clusterId: 'c1' })).toEqual({
      ok: true,
    });
    expect(mockIds).toHaveBeenCalledWith('c1', 7);
    expect(mockDelete).toHaveBeenCalledWith('c1', ['p1', 'p2']);
    expect(revalidatePath).toHaveBeenCalledWith(
      '/admin/system-settings/7/properties',
    );
  });

  it('deletes an empty cluster without checking accreditations', async () => {
    mockIds.mockResolvedValue([]);
    expect(await deleteCluster({ gameId: 7, clusterId: 'c1' })).toEqual({
      ok: true,
    });
    expect(mockBlocked).not.toHaveBeenCalled();
    expect(mockDelete).toHaveBeenCalledWith('c1', []);
  });

  it.each([
    ['an invalid game id', { gameId: NaN, clusterId: 'c1' }],
    ['a missing cluster id', { gameId: 7, clusterId: '' }],
  ])('rejects %s', async (_l, input) => {
    expect(await deleteCluster(input)).toEqual({
      ok: false,
      error: 'Invalid cluster.',
    });
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('reports a cluster that does not exist', async () => {
    mockIds.mockResolvedValue(null as never);
    expect(await deleteCluster({ gameId: 7, clusterId: 'c1' })).toEqual({
      ok: false,
      error: 'Cluster not found.',
    });
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('is blocked when people are accredited at its hotels', async () => {
    mockBlocked.mockResolvedValue(['Hotel A', 'Hotel B']);
    expect(await deleteCluster({ gameId: 7, clusterId: 'c1' })).toEqual({
      ok: false,
      error:
        "Can't delete this cluster: people are accredited at Hotel A, Hotel B.",
    });
    expect(mockDelete).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('reports a foreign key conflict (P2003) from a race', async () => {
    mockDelete.mockRejectedValue({ code: 'P2003' });
    expect(await deleteCluster({ gameId: 7, clusterId: 'c1' })).toEqual({
      ok: false,
      error: "This cluster is in use and can't be deleted.",
    });
  });

  it('returns a generic error for unexpected failures', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockDelete.mockRejectedValue(new Error('db down'));
    expect(await deleteCluster({ gameId: 7, clusterId: 'c1' })).toEqual({
      ok: false,
      error: 'Could not delete the cluster. Please try again.',
    });
    spy.mockRestore();
  });

  it('does nothing for non-admins', async () => {
    mockAdmin.mockRejectedValue(new Error('Only admins'));
    await expect(deleteCluster({ gameId: 7, clusterId: 'c1' })).rejects.toThrow(
      'Only admins',
    );
    expect(mockIds).not.toHaveBeenCalled();
  });
});
