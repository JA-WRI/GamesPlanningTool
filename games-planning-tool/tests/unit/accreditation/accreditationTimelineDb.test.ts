// @vitest-environment node
// AI contribution: 50% or more AI-generated.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    game: { findUnique: vi.fn() },
    gameProperty: { findMany: vi.fn() },
    gameAccreditationType: { findMany: vi.fn() },
    gameMember: { findMany: vi.fn() },
  },
}));
vi.mock('@/lib/prisma', () => ({ prisma: prismaMock }));
// server-only throws outside the server, so the tests turn it off
vi.mock('server-only', () => ({}));

import { getAccreditationTimeline } from '@/server/queries/accreditationTimelineDb';

const NSO_ID = 'b9f0193f-2e62-4141-bffb-ffa3c7f9e9d7';
const day = (value: string) => new Date(`${value}T00:00:00Z`);

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.game.findUnique.mockResolvedValue({
    startDate: day('2030-07-01'),
    endDate: day('2030-07-15'),
  });
  prismaMock.gameProperty.findMany.mockResolvedValue([
    { propertyId: 'hotel-1', property: { name: 'UNA Mediterraneo' } },
  ]);
  prismaMock.gameAccreditationType.findMany.mockResolvedValue([
    { accreditationType: { id: 1, name: 'Ao' } },
  ]);
  prismaMock.gameMember.findMany.mockResolvedValue([]);
});

describe('getAccreditationTimeline', () => {
  it('returns null for fake ids without asking the database', async () => {
    expect(await getAccreditationTimeline('game_id_1', 'nso_1')).toBeNull();
    expect(prismaMock.game.findUnique).not.toHaveBeenCalled();
  });

  it('returns null when the Game has no dates yet', async () => {
    prismaMock.game.findUnique.mockResolvedValue({
      startDate: null,
      endDate: null,
    });

    expect(await getAccreditationTimeline('1', NSO_ID)).toBeNull();
  });

  it('asks only for the hotels and members of this Game and NSO', async () => {
    await getAccreditationTimeline('1', NSO_ID);

    expect(prismaMock.gameProperty.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { gameId: 1 } }),
    );
    expect(prismaMock.gameAccreditationType.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { gameId: 1 } }),
    );
    expect(prismaMock.gameMember.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { gameId: 1, member: { nsoId: NSO_ID } },
      }),
    );
  });

  it('turns the rows into the timeline data the page uses', async () => {
    prismaMock.gameMember.findMany.mockResolvedValue([
      {
        id: 'game-member-1',
        gameArrival: day('2030-06-28'),
        gameDeparture: null,
        member: { firstName: 'Dana', lastName: 'Kowalski' },
        accreditationPeriods: [
          {
            id: 'period-1',
            startDate: day('2030-07-02'),
            endDate: day('2030-07-05'),
            status: 'CONFIRMED',
            accreditationTypeId: 1,
            gameProperty: { propertyId: 'hotel-1' },
          },
        ],
      },
    ]);

    expect(await getAccreditationTimeline('1', NSO_ID)).toEqual({
      start: '2030-07-01',
      end: '2030-07-15',
      hotels: [{ id: 'hotel-1', name: 'UNA Mediterraneo' }],
      types: [{ id: 1, name: 'Ao' }],
      members: [
        {
          id: 'game-member-1',
          name: 'Dana Kowalski',
          arrival: '2030-06-28',
          departure: null,
          periods: [
            {
              id: 'period-1',
              gameMemberId: 'game-member-1',
              propertyId: 'hotel-1',
              accreditationTypeId: 1,
              startDate: '2030-07-02',
              endDate: '2030-07-05',
              status: 'CONFIRMED',
            },
          ],
        },
      ],
    });
  });
});
