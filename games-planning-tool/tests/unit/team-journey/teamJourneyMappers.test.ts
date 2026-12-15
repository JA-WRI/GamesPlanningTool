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
        disciplineDetails: 'Head Coach',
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
        disciplineDetails: 'Track',
        medal: 'MP',
        fundedBy: 'NSO',
      }),
    );
  });

  it('keeps discipline details separate when the athlete event is missing', () => {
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

    expect(result[1].eventsDiscipline).toBe('');
    expect(result[1].disciplineDetails).toBe('Track');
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
    expect(mapTeamJourneyMembers({ staff: [], athletes: [] })).toEqual([]);
  });

  it('uses empty strings for null staff-specific fields', () => {
    const members = {
      staff: [
        {
          ...MEMBERS.staff[0],
          gamesRole: null,
          rank: null,
          fundedBy: null,
          outfittingBag: null,
          gameArrival: null,
          gameDeparture: null,
          requestRoomNotes: null,
          clothing: null,
          member: {
            ...MEMBERS.staff[0].member,
            discipline: null,
          },
        },
      ],
      athletes: [],
    } as unknown as TeamJourneyMembers;

    const result = mapTeamJourneyMembers(members);

    expect(result[0]).toEqual(
      expect.objectContaining({
        gamesRole: '',
        rank: '',
        disciplineDetails: '',
        fundedBy: '',
        outfittingBag: '',
        gamesArrival: '',
        gamesDeparture: '',
        requestRoomNotes: '',
        clothing: '',
      }),
    );
  });
  it('uses the event when both event and discipline are available', () => {
    const result = mapTeamJourneyMembers(MEMBERS);

    expect(result[1].eventsDiscipline).toBe('400m');
  });

  it('uses an empty string when both event and discipline are null', () => {
    const members = {
      staff: [],
      athletes: [
        {
          ...MEMBERS.athletes[0],
          event: null,
          member: {
            ...MEMBERS.athletes[0].member,
            discipline: null,
          },
        },
      ],
    } as unknown as TeamJourneyMembers;

    const result = mapTeamJourneyMembers(members);

    expect(result[0].eventsDiscipline).toBe('');
  });

  it('preserves an empty event instead of falling back to discipline', () => {
    const members = {
      staff: [],
      athletes: [
        {
          ...MEMBERS.athletes[0],
          event: '',
        },
      ],
    } as unknown as TeamJourneyMembers;

    const result = mapTeamJourneyMembers(members);

    expect(result[0].eventsDiscipline).toBe('');
  });
  it('uses empty strings for null athlete-specific fields', () => {
    const members = {
      staff: [],
      athletes: [
        {
          ...MEMBERS.athletes[0],
          event: null,
          medal: null,
          fundedBy: null,
          outfittingBag: null,
          gameArrival: null,
          gameDeparture: null,
          requestRoomNotes: null,
          clothing: null,
          member: {
            ...MEMBERS.athletes[0].member,
            discipline: null,
          },
        },
      ],
    } as unknown as TeamJourneyMembers;

    const result = mapTeamJourneyMembers(members);

    expect(result[0]).toEqual(
      expect.objectContaining({
        eventsDiscipline: '',
        medal: '',
        fundedBy: '',
        outfittingBag: '',
        gamesArrival: '',
        gamesDeparture: '',
        requestRoomNotes: '',
        clothing: '',
      }),
    );
  });
  it('maps athletes when there are no staff members', () => {
    const members = {
      staff: [],
      athletes: MEMBERS.athletes,
    } as unknown as TeamJourneyMembers;

    const result = mapTeamJourneyMembers(members);

    expect(result).toHaveLength(1);
    expect(result[0].memberType).toBe('athlete');
  });

  it('maps staff when there are no athletes', () => {
    const members = {
      staff: MEMBERS.staff,
      athletes: [],
    } as unknown as TeamJourneyMembers;

    const result = mapTeamJourneyMembers(members);

    expect(result).toHaveLength(1);
    expect(result[0].memberType).toBe('staff');
  });
  it('places all staff rows before athlete rows', () => {
    const members = {
      staff: [
        { ...MEMBERS.staff[0], id: 'staff-1' },
        { ...MEMBERS.staff[0], id: 'staff-2' },
      ],
      athletes: [
        { ...MEMBERS.athletes[0], id: 'athlete-1' },
        { ...MEMBERS.athletes[0], id: 'athlete-2' },
      ],
    } as unknown as TeamJourneyMembers;

    const result = mapTeamJourneyMembers(members);

    expect(result.map((row) => row.id)).toEqual([
      'staff-1',
      'staff-2',
      'athlete-1',
      'athlete-2',
    ]);
  });
});
