// AI contribution: less than 50% AI-generated
import { describe, expect, it } from 'vitest';
import { filterTeamJourneyRows } from '@/features/team-journey/components/TeamJourneyTable/teamJourneyHelpers';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';

const ROWS: TeamJourneyRow[] = [
  {
    id: '1',
    clientId: '1',
    memberType: 'staff',
    firstName: 'Alex',
    lastName: 'Martin',
    gender: 'F',
    fundedBy: 'COC',
    outfittingBag: '',
    gamesArrival: '',
    gamesDeparture: '',
    requestRoomNotes: '',
    clothing: '',
  },
  {
    id: '2',
    clientId: '2',
    memberType: 'athlete',
    firstName: 'Jordan',
    lastName: 'Smith',
    gender: 'M',
    fundedBy: 'NSO',
    outfittingBag: '',
    gamesArrival: '',
    gamesDeparture: '',
    requestRoomNotes: '',
    clothing: '',
  },
];

describe('filterTeamJourneyRows', () => {
  it('returns all rows when the search query is empty', () => {
    expect(filterTeamJourneyRows(ROWS, '')).toEqual(ROWS);
  });

  it('filters rows by first name', () => {
    expect(filterTeamJourneyRows(ROWS, 'Alex')).toEqual([ROWS[0]]);
  });

  it('filters rows by last name', () => {
    expect(filterTeamJourneyRows(ROWS, 'Smith')).toEqual([ROWS[1]]);
  });

  it('performs case-insensitive searches', () => {
    expect(filterTeamJourneyRows(ROWS, 'jOrDaN')).toEqual([ROWS[1]]);
  });

  it('ignores whitespace around the search query', () => {
    expect(filterTeamJourneyRows(ROWS, '  Alex  ')).toEqual([ROWS[0]]);
  });

  it('returns an empty array when no members match', () => {
    expect(filterTeamJourneyRows(ROWS, 'Taylor')).toEqual([]);
  });

  it('matches accented names with unaccented queries', () => {
    const accentedRows: TeamJourneyRow[] = [{ ...ROWS[0], firstName: 'Tomás' }];

    expect(filterTeamJourneyRows(accentedRows, 'Tomas')).toEqual(accentedRows);
  });

  it('matches unaccented names with accented queries', () => {
    const unaccentedRows: TeamJourneyRow[] = [
      { ...ROWS[0], firstName: 'Tomas' },
    ];

    expect(filterTeamJourneyRows(unaccentedRows, 'Tomás')).toEqual(
      unaccentedRows,
    );
  });
});
