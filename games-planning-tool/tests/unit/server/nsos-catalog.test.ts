// AI contribution: over 50% AI-generated
import { describe, expect, it, vi } from 'vitest';

const findMany = vi.hoisted(() => vi.fn());

vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', () => ({
  prisma: { nso: { findMany } },
}));

import { getNsoCatalog } from '@/server/queries/nsos';

describe('getNsoCatalog', () => {
  it('returns active and inactive NSOs with only catalog fields', async () => {
    const catalog = [
      {
        id: 'active',
        name: 'Active NSO',
        sport: 'Skiing',
        isActive: true,
        seasons: ['Summer'],
      },
      {
        id: 'inactive',
        name: 'Inactive NSO',
        sport: 'Rowing',
        isActive: false,
        seasons: [],
      },
      {
        id: 'both',
        name: 'Both Seasons NSO',
        sport: 'Skiing',
        isActive: true,
        seasons: ['Summer', 'Winter'],
      },
    ];
    findMany.mockResolvedValueOnce(catalog);

    await expect(getNsoCatalog()).resolves.toEqual(catalog);
    expect(findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        name: true,
        sport: true,
        isActive: true,
        seasons: true,
      },
      orderBy: { name: 'asc' },
    });
  });
});
