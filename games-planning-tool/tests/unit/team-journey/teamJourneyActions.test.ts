// AI contribution: less than 50% AI-generated
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    gameNso: {
      findUnique: vi.fn(),
    },
    gameMember: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
    member: {
      update: vi.fn(),
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('@/features/team-size/actions/canEditNso', () => ({
  canEditNso: vi.fn(),
}));

import { prisma } from '@/lib/prisma';
import { canEditNso } from '@/features/team-size/actions/canEditNso';
import { saveTeamJourneyMembers } from '@/features/team-journey/actions/teamJourneyActions';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';

const mockCanEditNso = vi.mocked(canEditNso);
const mockGameNsoFindUnique = vi.mocked(prisma.gameNso.findUnique);
const mockGameMemberFindMany = vi.mocked(prisma.gameMember.findMany);
const mockGameMemberUpdate = vi.mocked(prisma.gameMember.update);
const mockMemberUpdate = vi.mocked(prisma.member.update);
const mockMemberCreate = vi.mocked(prisma.member.create);
const mockTransaction = vi.mocked(prisma.$transaction);

const staffRow = {
  id: 'staff-1',
  memberType: 'staff',
  firstName: 'John',
  lastName: 'Smith',
  gender: 'M',
  gamesRole: 'Coach',
  disciplineDetails: 'Swimming',
  rank: '1',
  fundedBy: 'COC',
  outfittingBag: 'Large',
  gamesArrival: '2028-07-01',
  gamesDeparture: '2028-07-20',
  requestRoomNotes: 'Near elevator',
  clothing: 'Medium',
} as TeamJourneyRow;

const athleteRow = {
  id: 'athlete-1',
  memberType: 'athlete',
  firstName: 'Jane',
  lastName: 'Doe',
  gender: 'F',
  eventsDiscipline: 'Swimming',
  medal: 'SP',
  fundedBy: 'NSO',
  outfittingBag: '',
  gamesArrival: '',
  gamesDeparture: '',
  requestRoomNotes: '',
  clothing: 'Small',
  disciplineDetails: 'Long course',
} as TeamJourneyRow;

function mockValidSave(rows: TeamJourneyRow[]) {
  mockGameNsoFindUnique.mockResolvedValue({} as never);

  mockGameMemberFindMany.mockResolvedValueOnce(
    rows.map((row, index) => ({
      id: row.id,
      memberId: `member-${index + 1}`,
      member: {
        type: row.memberType === 'staff' ? 'Staff' : 'Athlete',
      },
    })) as never,
  );

  mockMemberUpdate.mockResolvedValue({} as never);
  mockMemberCreate.mockResolvedValue({} as never);
  mockGameMemberUpdate.mockResolvedValue({} as never);
  mockTransaction.mockResolvedValue([] as never);
}

describe('saveTeamJourneyMembers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCanEditNso.mockResolvedValue(true);
  });

  describe('validation', () => {
    it('rejects an invalid Game ID', async () => {
      const result = await saveTeamJourneyMembers('invalid', 'nso-1', [
        staffRow,
      ]);

      expect(result).toEqual({ ok: false });
      expect(mockCanEditNso).not.toHaveBeenCalled();
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it('rejects a non-integer Game ID', async () => {
      const result = await saveTeamJourneyMembers('1.5', 'nso-1', [staffRow]);

      expect(result).toEqual({ ok: false });
    });

    it('rejects when the user cannot edit the NSO', async () => {
      mockCanEditNso.mockResolvedValue(false);

      const result = await saveTeamJourneyMembers('1', 'nso-1', [staffRow]);

      expect(result).toEqual({ ok: false });
      expect(mockCanEditNso).toHaveBeenCalledWith('nso-1');
      expect(mockGameNsoFindUnique).not.toHaveBeenCalled();
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it('rejects when the Game is not associated with the NSO', async () => {
      mockGameNsoFindUnique.mockResolvedValue(null);

      const result = await saveTeamJourneyMembers('1', 'nso-1', [staffRow]);

      expect(result).toEqual({ ok: false });
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it('rejects duplicate row IDs', async () => {
      mockGameNsoFindUnique.mockResolvedValue({} as never);

      const result = await saveTeamJourneyMembers('1', 'nso-1', [
        staffRow,
        { ...staffRow },
      ]);

      expect(result).toEqual({ ok: false });
      expect(mockGameMemberFindMany).not.toHaveBeenCalled();
    });

    it('rejects rows belonging to a different member type', async () => {
      mockGameNsoFindUnique.mockResolvedValue({} as never);

      mockGameMemberFindMany.mockResolvedValueOnce([
        {
          id: staffRow.id,
          memberId: 'member-1',
          member: { type: 'Athlete' },
        },
      ] as never);

      const result = await saveTeamJourneyMembers('1', 'nso-1', [staffRow]);

      expect(result).toEqual({ ok: false });
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it('rejects when not all requested rows belong to the Game and NSO', async () => {
      mockGameNsoFindUnique.mockResolvedValue({} as never);

      mockGameMemberFindMany.mockResolvedValueOnce([] as never);

      const result = await saveTeamJourneyMembers('1', 'nso-1', [staffRow]);

      expect(result).toEqual({ ok: false });
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it.each(['99', '-3', '1.5', 'not-a-rank'])(
      'rejects invalid staff rank %s',
      async (rank) => {
        const row = { ...staffRow, rank } as TeamJourneyRow;

        const result = await saveTeamJourneyMembers('1', 'nso-1', [row]);

        expect(result).toEqual({ ok: false });
        expect(mockCanEditNso).not.toHaveBeenCalled();
        expect(mockTransaction).not.toHaveBeenCalled();
      },
    );

    it.each(['$$$', 'Jo@hn', 'Smith!'])(
      'rejects names containing symbols: %s',
      async (name) => {
        const row = {
          ...staffRow,
          firstName: name,
        } as TeamJourneyRow;

        const result = await saveTeamJourneyMembers('1', 'nso-1', [row]);

        expect(result).toEqual({ ok: false });
        expect(mockCanEditNso).not.toHaveBeenCalled();
        expect(mockTransaction).not.toHaveBeenCalled();
      },
    );
  });

  describe('successful saves', () => {
    it('saves staff and athlete rows', async () => {
      mockValidSave([staffRow, athleteRow]);

      const result = await saveTeamJourneyMembers('1', 'nso-1', [
        staffRow,
        athleteRow,
      ]);

      expect(result).toMatchObject({
        ok: true,
        rows: [
          { id: 'staff-1' },
          { id: 'athlete-1' },
        ],
      });

      expect(mockTransaction).toHaveBeenCalledTimes(1);
      expect(mockMemberUpdate).toHaveBeenCalledTimes(2);
      expect(mockMemberCreate).not.toHaveBeenCalled();
      expect(mockGameMemberUpdate).toHaveBeenCalledTimes(2);
      expect(mockGameMemberFindMany).toHaveBeenCalledTimes(1);
    });

    it('updates staff-specific member details', async () => {
      mockValidSave([staffRow]);

      await saveTeamJourneyMembers('1', 'nso-1', [staffRow]);

      expect(mockMemberUpdate).toHaveBeenCalledWith({
        where: { id: 'member-1' },
        data: expect.objectContaining({
          firstName: 'John',
          lastName: 'Smith',
          discipline: 'Swimming',
        }),
      });

      expect(mockGameMemberUpdate).toHaveBeenCalledWith({
        where: { id: 'staff-1' },
        data: expect.objectContaining({
          gamesRole: 'Coach',
          rank: '1',
        }),
      });
    });

    it('updates athlete-specific details', async () => {
      mockValidSave([athleteRow]);

      await saveTeamJourneyMembers('1', 'nso-1', [athleteRow]);

      expect(mockMemberUpdate).toHaveBeenCalledWith({
        where: { id: 'member-1' },
        data: expect.objectContaining({
          firstName: 'Jane',
          lastName: 'Doe',
          discipline: 'Long course',
        }),
      });

      expect(mockGameMemberUpdate).toHaveBeenCalledWith({
        where: { id: 'athlete-1' },
        data: expect.objectContaining({
          event: 'Swimming',
          medal: 'SP',
        }),
      });
    });

    it('trims strings and converts empty optional values to null', async () => {
      const row = {
        ...staffRow,
        firstName: '  John  ',
        lastName: ' Smith ',
        disciplineDetails: '  Swimming  ',
        fundedBy: '',
        outfittingBag: '  Large  ',
        requestRoomNotes: '',
        clothing: '',
      } as TeamJourneyRow;

      mockValidSave([row]);

      await saveTeamJourneyMembers('1', 'nso-1', [row]);

      expect(mockMemberUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            firstName: 'John',
            lastName: 'Smith',
            discipline: 'Swimming',
          }),
        }),
      );

      expect(mockGameMemberUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            fundedBy: null,
            outfittingBag: 'Large',
            requestRoomNotes: null,
            clothing: null,
          }),
        }),
      );
    });

    it('converts valid date strings into UTC dates', async () => {
      mockValidSave([staffRow]);

      await saveTeamJourneyMembers('1', 'nso-1', [staffRow]);

      expect(mockGameMemberUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            gameArrival: new Date('2028-07-01T00:00:00.000Z'),
            gameDeparture: new Date('2028-07-20T00:00:00.000Z'),
          }),
        }),
      );
    });

    it('rejects invalid dates', async () => {
      const row = {
        ...staffRow,
        gamesArrival: 'not-a-date',
      } as TeamJourneyRow;

      mockValidSave([row]);

      const result = await saveTeamJourneyMembers('1', 'nso-1', [row]);

      expect(result).toEqual({ ok: false });
      expect(mockCanEditNso).not.toHaveBeenCalled();
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it.each([
      [123, 456],
      ['123', '456'],
    ])('rejects numeric first and last names', async (firstName, lastName) => {
      const row = {
        ...staffRow,
        firstName,
        lastName,
      } as unknown as TeamJourneyRow;

      const result = await saveTeamJourneyMembers('1', 'nso-1', [row]);

      expect(result).toEqual({ ok: false });
      expect(mockCanEditNso).not.toHaveBeenCalled();
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it.each([
      ['firstName', ''],
      ['firstName', '   '],
      ['lastName', ''],
      ['lastName', '   '],
    ])('rejects an empty %s value', async (field, value) => {
      const row = { ...staffRow, [field]: value } as TeamJourneyRow;

      const result = await saveTeamJourneyMembers('1', 'nso-1', [row]);

      expect(result).toEqual({ ok: false });
      expect(mockCanEditNso).not.toHaveBeenCalled();
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it('creates a new athlete member and game member', async () => {
      mockGameNsoFindUnique.mockResolvedValue({} as never);
      mockMemberCreate.mockResolvedValue({
        id: 'member-new',
        gameMembers: [{ id: 'game-member-new' }],
      } as never);
      mockTransaction.mockResolvedValue([
        { id: 'member-new', gameMembers: [{ id: 'game-member-new' }] },
      ] as never);

      const newRow = {
        ...athleteRow,
        id: '',
        firstName: 'New',
        lastName: 'Athlete',
      } as TeamJourneyRow;

      const result = await saveTeamJourneyMembers('1', 'nso-1', [newRow]);

      expect(result).toMatchObject({
        ok: true,
        rows: [
          { id: 'game-member-new' },
        ],
      });
      expect(mockMemberCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            firstName: 'New',
            lastName: 'Athlete',
            type: 'Athlete',
            nsoId: 'nso-1',
          }),
        }),
      );
      expect(mockTransaction).toHaveBeenCalledTimes(1);
      expect(result).toMatchObject({
        ok: true,
        rows: [
          {
            id: 'game-member-new',
          },
        ],
      });
    });
  });
});
