//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateOccupancyType } from '@/features/admin-properties-pricing/actions/updateOccupancyType';
import { assertAdmin } from '@/server/auth/permissions';
import {
  isLabelTaken,
  updateOccupancyTypeLabel,
} from '@/server/queries/occupancy-types';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/auth/permissions', () => ({ assertAdmin: vi.fn() }));
vi.mock('@/server/queries/occupancy-types', () => ({
  isLabelTaken: vi.fn(),
  updateOccupancyTypeLabel: vi.fn(),
}));

const mockAdmin = vi.mocked(assertAdmin);
const mockTaken = vi.mocked(isLabelTaken);
const mockUpdate = vi.mocked(updateOccupancyTypeLabel);

beforeEach(() => {
  vi.clearAllMocks();
  mockAdmin.mockResolvedValue(undefined as never);
  mockTaken.mockResolvedValue(false);
  mockUpdate.mockImplementation(
    async (id, label) => ({ id, code: 'c', label, capacity: 1 }) as never,
  );
});

describe('updateOccupancyType', () => {
  it('normalizes the label, checks it is free (excluding itself) and updates it', async () => {
    const result = await updateOccupancyType({ id: 't1', label: ' sOLO ' });

    expect(mockTaken).toHaveBeenCalledWith('Solo', 't1');
    expect(mockUpdate).toHaveBeenCalledWith('t1', 'Solo');
    expect(result).toMatchObject({
      ok: true,
      occupancyType: { id: 't1', label: 'Solo' },
    });
  });

  it('rejects a missing id', async () => {
    expect(await updateOccupancyType({ id: '', label: 'Solo' })).toEqual({
      ok: false,
      error: 'Invalid occupancy type.',
    });
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('rejects an empty label', async () => {
    expect(await updateOccupancyType({ id: 't1', label: '   ' })).toEqual({
      ok: false,
      error: 'Enter a name.',
    });
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('rejects a label another type already uses', async () => {
    mockTaken.mockResolvedValue(true);

    expect(await updateOccupancyType({ id: 't1', label: 'Double' })).toEqual({
      ok: false,
      error: 'That occupancy type already exists.',
    });
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('returns a generic error for unexpected failures', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockUpdate.mockRejectedValue(new Error('db down'));

    expect(await updateOccupancyType({ id: 't1', label: 'Solo' })).toEqual({
      ok: false,
      error: 'Could not rename the occupancy type.',
    });
    spy.mockRestore();
  });

  it('does nothing for non-admins', async () => {
    mockAdmin.mockRejectedValue(new Error('Only admins'));

    await expect(
      updateOccupancyType({ id: 't1', label: 'Solo' }),
    ).rejects.toThrow('Only admins');
    expect(mockTaken).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
