// AI contribution: less than 50% AI-generated
import { describe, expect, it } from 'vitest';
import type { TeamJourneyMembers } from '@/server/queries/teamjourneyDb';
import { mapTeamJourneyMembers } from '@/features/team-journey/components/TeamJourneyTable/teamJourneyMappers';

const MEMBERS = {
  staff: [
    {
      id: 'staff-1',
      gamesRole: 'Coach',
      rank: '1',
      fundedBy: 'COC',
      outfittingBag: 'Bag A',
      gameArrival: new Date('2026-07-15T00:00:00.000Z'),
      gameDeparture: new Date('2026-07-30T00:00:00.000Z'),
      requestRoomNotes: 'Near elevator',
      clothing: 'Medium',
      member: {
        firstName: 'Alex',
        lastName: 'Martin',
        gender: 'F',
        discipline: 'Head Coach',
      },
    },
  ],
  athletes: [
    {
      id: 'athlete-1',
      event: '400m',
      medal: 'MP',
      fundedBy: 'NSO',
      outfittingBag: null,
      gameArrival: null,
      gameDeparture: null,
      requestRoomNotes: null,
      clothing: null,
      member: {
        firstName: 'Jordan',
        lastName: 'Smith',
        gender: 'M',
        discipline: 'Track',
      },
    },
  ],
} as unknown as TeamJourneyMembers;

describe('mapTeamJourneyMembers', () => {
  it('maps staff records to staff table rows', () => {
    const result = mapTeamJourneyMembers(MEMBERS);

    expect(result[0]).toEqual(
      expect.objectContaining({
        id: 'staff-1',
        memberType: 'staff',
        firstName: 'Alex',
        lastName: 'Martin',
        gender: 'F',
        gamesRole: 'Coach',
        roleDisciplineDetails: 'Head Coach',
        rank: '1',
        fundedBy: 'COC',
        outfittingBag: 'Bag A',
        gamesArrival: '2026-07-15',
        gamesDeparture: '2026-07-30',
        requestRoomNotes: 'Near elevator',
        clothing: 'Medium',
      }),
    );
  });

  it('maps athlete records to athlete table rows', () => {
    const result = mapTeamJourneyMembers(MEMBERS);

    expect(result[1]).toEqual(
      expect.objectContaining({
        id: 'athlete-1',
        memberType: 'athlete',
        firstName: 'Jordan',
        lastName: 'Smith',
        gender: 'M',
        eventsDiscipline: '400m',
        medal: 'MP',
        fundedBy: 'NSO',
      }),
    );
  });

  it('uses the member discipline when the athlete event is missing', () => {
    const members = {
      ...MEMBERS,
      athletes: [
        {
          ...MEMBERS.athletes[0],
          event: null,
        },
      ],
    } as unknown as TeamJourneyMembers;

    const result = mapTeamJourneyMembers(members);

    expect(result[0].eventsDiscipline).toBe('Track');
  });

  it('uses empty strings for optional fields that are missing', () => {
    const result = mapTeamJourneyMembers(MEMBERS);

    expect(result[1]).toEqual(
      expect.objectContaining({
        outfittingBag: '',
        gamesArrival: '',
        gamesDeparture: '',
        requestRoomNotes: '',
        clothing: '',
      }),
    );
  });

  it('returns an empty array when there are no members', () => {
    expect(
      mapTeamJourneyMembers({ staff: [], athletes: [] }),
    ).toEqual([]);
  });
});
