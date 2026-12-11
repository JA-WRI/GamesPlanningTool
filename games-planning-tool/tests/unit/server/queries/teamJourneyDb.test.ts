// AI contribution: less than 50% AI-generated
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTeamJourneyMembers } from '@/server/queries/teamjourneyDb';

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    gameMember: {
      findMany: mocks.findMany,
    },
  },
}));

const staffMember = {
  id: 'staff-1',
  gameId: 2028,
  memberId: 'member-1',
  member: {
    id: 'member-1',
    firstName: 'Alex',
    lastName: 'Martin',
    gender: 'F',
    type: 'Staff',
    discipline: 'Coaching',
    nsoId: 'nso-1',
  },
};

const athleteMember = {
  id: 'athlete-1',
  gameId: 2028,
  memberId: 'member-2',
  member: {
    id: 'member-2',
    firstName: 'Jordan',
    lastName: 'Smith',
    gender: 'M',
    type: 'Athlete',
    discipline: 'Swimming',
    nsoId: 'nso-1',
  },
};

describe('getTeamJourneyMembers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters members by the requested Game and NSO', async () => {
    mocks.findMany.mockResolvedValue([staffMember, athleteMember]);

    await getTeamJourneyMembers('2028', 'nso-1');

    expect(mocks.findMany).toHaveBeenCalledWith({
      where: {
        gameId: 2028,
        member: {
          nsoId: 'nso-1',
        },
      },
      include: {
        member: true,
      },
      orderBy: {
        member: {
          lastName: 'asc',
        },
      },
    });
  });

  it('splits members into Staff and Athletes', async () => {
    mocks.findMany.mockResolvedValue([staffMember, athleteMember]);

    const result = await getTeamJourneyMembers('2028', 'nso-1');

    expect(result.staff).toEqual([staffMember]);
    expect(result.athletes).toEqual([athleteMember]);
  });

  it('returns empty arrays when no members are found', async () => {
    mocks.findMany.mockResolvedValue([]);

    const result = await getTeamJourneyMembers('2028', 'nso-1');

    expect(result.staff).toEqual([]);
    expect(result.athletes).toEqual([]);
  });

  it('rejects an invalid Game ID', async () => {
    await expect(getTeamJourneyMembers('invalid', 'nso-1')).rejects.toThrow(
      'Invalid game ID.',
    );

    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it('orders members by last name in ascending order', async () => {
    mocks.findMany.mockResolvedValue([staffMember, athleteMember]);

    await getTeamJourneyMembers('2028', 'nso-1');

    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: {
          member: {
            lastName: 'asc',
          },
        },
      }),
    );
  });
});
