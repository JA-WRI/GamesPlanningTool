import { describe, expect, it } from 'vitest';
import {
  athleteColumns,
  staffColumns,
} from '@/features/team-journey/components/TeamJourneyTable/teamJourneyColumns';

describe('teamJourneyColumns', () => {
  it('composes named shared column groups without duplicates', () => {
    const staffFields = staffColumns.map((column) => String(column.field));
    const athleteFields = athleteColumns.map((column) => String(column.field));

    expect(staffFields).toEqual([
      'firstName',
      'lastName',
      'gender',
      'gamesRole',
      'disciplineDetails',
      'rank',
      'fundedBy',
      'outfittingBag',
      'gamesArrival',
      'gamesDeparture',
      'requestRoomNotes',
      'clothing',
    ]);

    expect(athleteFields).toEqual([
      'firstName',
      'lastName',
      'gender',
      'eventsDiscipline',
      'disciplineDetails',
      'medal',
      'fundedBy',
      'outfittingBag',
      'gamesArrival',
      'gamesDeparture',
      'requestRoomNotes',
      'clothing',
    ]);

    expect(new Set(staffFields).size).toBe(staffFields.length);
    expect(new Set(athleteFields).size).toBe(athleteFields.length);
  });
});
