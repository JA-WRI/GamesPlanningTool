// AI contribution: over 50% AI-generated
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', () => ({
  prisma: { gameNso: { findMany: vi.fn() } },
}));

import { prisma } from '@/lib/prisma';
import { getParticipatingNsos } from '@/server/queries/nsos';

const findMany = vi.mocked(prisma.gameNso.findMany);

beforeEach(() => vi.resetAllMocks());

describe('getParticipatingNsos', () => {
  it('returns active and inactive NSOs belonging to the requested Game', async () => {
    const nsos = [
      {
        id: '1',
        name: 'Alpine Canada',
        sport: 'Skiing',
        isActive: true,
        seasons: ['Summer'],
      },
      {
        id: '2',
        name: 'Biathlon Canada',
        sport: 'Biathlon',
        isActive: false,
        seasons: ['Winter'],
      },
    ];
    findMany.mockResolvedValueOnce(nsos.map((nso) => ({ nso })) as never);

    expect(await getParticipatingNsos(8)).toEqual(nsos);
    expect(findMany).toHaveBeenCalledWith({
      where: { gameId: 8 },
      select: {
        nso: {
          select: {
            id: true,
            name: true,
            sport: true,
            isActive: true,
            seasons: true,
          },
        },
      },
      orderBy: { nso: { name: 'asc' } },
    });
  });

  it('propagates database failures rather than returning an empty list', async () => {
    findMany.mockRejectedValueOnce(new Error('Database unavailable'));
    await expect(getParticipatingNsos(8)).rejects.toThrow(
      'Database unavailable',
    );
  });
});
