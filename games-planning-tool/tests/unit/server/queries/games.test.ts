// @vitest-environment node
// 50% or more AI generated code
import { describe, it, expect, beforeEach, vi } from 'vitest';

// The real package throws outside Next's server environment.
vi.mock('server-only', () => ({}));

// connection() needs a real Next.js request scope.
vi.mock('next/server', () => ({ connection: vi.fn(async () => {}) }));

// No database connection in unit tests.
vi.mock('@/lib/prisma', () => ({
  prisma: { game: { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() } },
}));

import { Prisma } from '@/generated/prisma/browser';
import { prisma } from '@/lib/prisma';
import {
  getGameById,
  getGamesByStatus,
  getGamesWithNsos,
  updateGame,
  updateGameActive,
} from '@/server/queries/games';

const findMany = vi.mocked(prisma.game.findMany);

// Shape Prisma returns for the select in getGamesWithNsos.
type Row = {
  id: number;
  name: string;
  gameNsos: { nso: { id: string; name: string } }[];
};

function mockRows(rows: Row[]) {
  findMany.mockResolvedValue(rows as never);
}

describe('getGamesWithNsos', () => {
  beforeEach(() => {
    findMany.mockReset();
  });

  it('maps Prisma rows to games with a flat nsos list', async () => {
    mockRows([
      {
        id: 2,
        name: 'Winter Games 2030',
        gameNsos: [
          { nso: { id: 'nso-a', name: 'Alpine Canada' } },
          { nso: { id: 'nso-b', name: 'Hockey Canada' } },
        ],
      },
      {
        id: 1,
        name: 'Summer Games 2028',
        gameNsos: [{ nso: { id: 'nso-c', name: 'Swimming Canada' } }],
      },
    ]);

    const games = await getGamesWithNsos();

    expect(games).toEqual([
      {
        id: 2,
        name: 'Winter Games 2030',
        nsos: [
          { id: 'nso-a', name: 'Alpine Canada' },
          { id: 'nso-b', name: 'Hockey Canada' },
        ],
      },
      {
        id: 1,
        name: 'Summer Games 2028',
        nsos: [{ id: 'nso-c', name: 'Swimming Canada' }],
      },
    ]);
    expect(typeof games[0].id).toBe('number');
  });

  it('only requests active games and active NSOs, in the expected order', async () => {
    mockRows([]);

    await getGamesWithNsos();

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      orderBy: { startDate: 'desc' },
      select: {
        id: true,
        name: true,
        gameNsos: {
          where: { nso: { isActive: true } },
          select: { nso: { select: { id: true, name: true } } },
          orderBy: { nso: { name: 'asc' } },
        },
      },
    });
  });

  it('returns an empty nsos list for a game with no NSOs', async () => {
    mockRows([{ id: 3, name: 'Youth Games 2029', gameNsos: [] }]);

    expect(await getGamesWithNsos()).toEqual([
      { id: 3, name: 'Youth Games 2029', nsos: [] },
    ]);
  });

  it('returns an empty list when there are no active games', async () => {
    mockRows([]);

    expect(await getGamesWithNsos()).toEqual([]);
  });
});

describe('getGameById', () => {
  const findUnique = vi.mocked(prisma.game.findUnique);

  beforeEach(() => {
    findUnique.mockReset();
  });

  it('returns null without querying when the id is not a number', async () => {
    expect(await getGameById('abc')).toBeNull();
    expect(await getGameById('1.5')).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('looks the Game up by its numeric id, without filtering out archived Games', async () => {
    const game = {
      id: 8,
      name: 'Paris 2024',
      country: 'France',
      city: 'Paris',
      startDate: new Date('2024-07-26'),
      endDate: new Date('2024-08-11'),
      planningPeriodStart: null,
      planningPeriodEnd: null,
      isActive: false,
    };
    findUnique.mockResolvedValue(game as never);

    expect(await getGameById('8')).toEqual(game);
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 8 },
      select: Object.fromEntries(Object.keys(game).map((key) => [key, true])),
    });
  });

  it('returns null when no Game has the id', async () => {
    findUnique.mockResolvedValue(null);
    expect(await getGameById('99999')).toBeNull();
  });
});

it('updates Game Details without sending an active status to Prisma', async () => {
  const data = {
    name: 'Paris 2024',
    startDate: new Date('2024-07-26'),
  };
  await updateGame(8, data);

  expect(prisma.game.update).toHaveBeenLastCalledWith({
    where: { id: 8 },
    data,
    select: { id: true },
  });
});

it.each([false, true])(
  'writes only isActive for a status change to %s',
  async (isActive) => {
    await updateGameActive(8, isActive);

    expect(prisma.game.update).toHaveBeenLastCalledWith({
      where: { id: 8 },
      data: { isActive },
      select: { id: true },
    });
  },
);

it('lists games without requesting a per-game time zone', async () => {
  mockRows([]);
  await getGamesByStatus();
  expect(findMany.mock.lastCall?.[0]?.select).not.toHaveProperty('timeZone');
});

it('keeps the planning zone out of the generated Game schema', () => {
  expect(Prisma.GameScalarFieldEnum).not.toHaveProperty('timeZone');
});
