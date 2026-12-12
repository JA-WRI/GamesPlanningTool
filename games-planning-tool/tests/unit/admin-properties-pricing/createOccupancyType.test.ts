//50% or more AI generated
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createOccupancyType } from '@/features/admin-properties-pricing/actions/createOccupancyType';
import { assertAdmin } from '@/server/auth/permissions';
import {
  insertOccupancyType,
  isLabelTaken,
} from '@/server/queries/occupancy-types';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/auth/permissions', () => ({ assertAdmin: vi.fn() }));
vi.mock('@/server/queries/occupancy-types', () => ({
  insertOccupancyType: vi.fn(),
  isLabelTaken: vi.fn(),
}));

const mockAdmin = vi.mocked(assertAdmin);
const mockInsert = vi.mocked(insertOccupancyType);
const mockTaken = vi.mocked(isLabelTaken);

beforeEach(() => {
  vi.clearAllMocks();
  mockAdmin.mockResolvedValue(undefined as never);
  mockTaken.mockResolvedValue(false);
  mockInsert.mockImplementation(
    async (input) => ({ id: 'new', ...input }) as never,
  );
});

describe('createOccupancyType', () => {
  it('normalizes the label and generates the code', async () => {
    const result = await createOccupancyType({
      label: '  single   PLUS ',
      capacity: 2,
    });

    expect(mockInsert).toHaveBeenCalledWith({
      code: 'single_plus',
      label: 'Single plus',
      capacity: 2,
    });
    expect(result.ok).toBe(true);
  });

  it('returns the created type', async () => {
    const result = await createOccupancyType({
      label: 'Quintuple',
      capacity: 5,
    });

    expect(result).toMatchObject({
      ok: true,
      occupancyType: { label: 'Quintuple', capacity: 5, code: 'quintuple' },
    });
  });

  it.each([
    ['an empty name', { label: '  ', capacity: 2 }, 'Enter a name.'],
    [
      'a name with no letters or digits',
      { label: '!!!', capacity: 2 },
      'Enter a valid name.',
    ],
    [
      'a capacity of 0',
      { label: 'Solo', capacity: 0 },
      'Capacity must be a whole number from 1 to 10.',
    ],
    [
      'a capacity above 10',
      { label: 'Huge', capacity: 11 },
      'Capacity must be a whole number from 1 to 10.',
    ],
    [
      'a decimal capacity',
      { label: 'Half', capacity: 1.5 },
      'Capacity must be a whole number from 1 to 10.',
    ],
    [
      'a capacity that is not a number',
      { label: 'Odd', capacity: NaN },
      'Capacity must be a whole number from 1 to 10.',
    ],
  ])('rejects %s', async (_label, input, error) => {
    expect(await createOccupancyType(input)).toEqual({ ok: false, error });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('accepts the capacity limits 1 and 10', async () => {
    expect((await createOccupancyType({ label: 'Min', capacity: 1 })).ok).toBe(
      true,
    );
    expect((await createOccupancyType({ label: 'Max', capacity: 10 })).ok).toBe(
      true,
    );
  });

  it('rejects a label that already exists, ignoring case', async () => {
    mockTaken.mockResolvedValue(true);

    expect(await createOccupancyType({ label: 'single', capacity: 1 })).toEqual(
      {
        ok: false,
        error: 'That occupancy type already exists.',
      },
    );
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('reports a duplicate code from the database (P2002)', async () => {
    mockInsert.mockRejectedValue({ code: 'P2002' });

    expect(await createOccupancyType({ label: 'Single', capacity: 1 })).toEqual(
      {
        ok: false,
        error: 'That occupancy type already exists.',
      },
    );
  });

  it('returns a generic error for unexpected failures', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockInsert.mockRejectedValue(new Error('db down'));

    expect(await createOccupancyType({ label: 'Quad', capacity: 4 })).toEqual({
      ok: false,
      error: 'Could not add the occupancy type.',
    });
    spy.mockRestore();
  });

  it('does nothing for non-admins', async () => {
    mockAdmin.mockRejectedValue(new Error('Only admins'));

    await expect(
      createOccupancyType({ label: 'X', capacity: 1 }),
    ).rejects.toThrow('Only admins');
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
