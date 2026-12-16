// @vitest-environment node
// AI usage -> 100%
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    accreditationType: {
      findMany: vi.fn(),
    },
  },
}));

import { prisma } from '@/lib/prisma';
import { getAccreditationTypes } from '@/server/queries/accreditation-types';

const findMany = vi.mocked(prisma.accreditationType.findMany);

describe('getAccreditationTypes', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns every accreditation type with its enabled status', async () => {
    findMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Athlete',
        gameAccreditationTypes: [{ gameId: 8, accreditationTypeId: 1 }],
      },
      {
        id: 2,
        name: 'Coach',
        gameAccreditationTypes: [],
      },
    ] as never);

    const result = await getAccreditationTypes(8);

    expect(result).toEqual([
      {
        id: 1,
        name: 'Athlete',
        isEnabled: true,
      },
      {
        id: 2,
        name: 'Coach',
        isEnabled: false,
      },
    ]);
  });

  it('filters enabled associations by the requested Game', async () => {
    findMany.mockResolvedValueOnce([]);

    await getAccreditationTypes(8);

    expect(findMany).toHaveBeenCalledWith({
      include: {
        gameAccreditationTypes: {
          where: { gameId: 8 },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  });

  it('returns an empty array when no types exist', async () => {
    findMany.mockResolvedValueOnce([]);

    expect(await getAccreditationTypes(8)).toEqual([]);
  });
});
