// AI Contribution: 100% AI-Generated
import { describe, expect, it } from 'vitest';
import {
  filterNsos,
  getMembershipChanges,
  hasDraftConflict,
  sameNsoIdentity,
  sameNsos,
} from '@/features/system-settings/components/participating-nsos/participatingNsoHelpers';
import { parseParticipatingNsosDraft } from '@/features/system-settings/participating-nsos-types';

const alpine = {
  id: '1',
  name: 'Alpine Canada',
  sport: 'Alpine Skiing',
  isActive: true,
};
const biathlon = {
  id: '2',
  name: 'Biathlon Canada',
  sport: 'Biathlon',
  isActive: false,
};
const curling = {
  id: '3',
  name: 'Curling Canada',
  sport: 'Curling',
  isActive: true,
};

describe('participating NSO helpers', () => {
  it('calculates membership, creation and status changes from persisted draft shapes', () => {
    const restored = parseParticipatingNsosDraft({
      savedNsos: [alpine, biathlon],
      draftNsos: [
        { ...alpine, isActive: false, isNew: false },
        curling,
        {
          id: 'new',
          name: 'New NSO',
          sport: 'Sport',
          isActive: true,
          isNew: true,
        },
      ],
    });
    expect(restored).not.toBeNull();
    expect(
      getMembershipChanges(restored!.savedNsos, restored!.draftNsos),
    ).toEqual({
      originalIds: ['1', '2'],
      existingIds: ['1', '3'],
      newNsos: [{ name: 'New NSO', sport: 'Sport' }],
      statusChanges: [{ id: '1', previousIsActive: true, isActive: false }],
    });
  });

  it('compares row values independent of ordering, including status changes', () => {
    expect(sameNsos([alpine, biathlon], [biathlon, alpine])).toBe(true);
    expect(sameNsos([alpine], [{ ...alpine, isActive: false }])).toBe(false);
    expect(sameNsos([alpine], [biathlon])).toBe(false);
  });

  it('filters by name or sport with case-insensitive, trimmed search', () => {
    expect(filterNsos([alpine, biathlon], '  SKIING ')).toEqual([alpine]);
    expect(filterNsos([alpine, biathlon], 'CANADA')).toEqual([
      alpine,
      biathlon,
    ]);
    expect(filterNsos([alpine], 'missing')).toEqual([]);
    expect(filterNsos([alpine], '  ')).toEqual([alpine]);
  });

  it('compares both name and sport after case and whitespace normalization', () => {
    expect(
      sameNsoIdentity(alpine, {
        name: ' ALPINE canada ',
        sport: 'alpine SKIING ',
      }),
    ).toBe(true);
    expect(
      sameNsoIdentity(alpine, { name: alpine.name, sport: 'Biathlon' }),
    ).toBe(false);
  });

  it('detects changed memberships and conflicting edited statuses, but not unrelated status updates', () => {
    const draft = {
      savedNsos: [alpine, biathlon],
      draftNsos: [{ ...alpine, isActive: false }, biathlon],
    };
    expect(hasDraftConflict(draft, [alpine])).toBe(true);
    expect(
      hasDraftConflict(draft, [{ ...alpine, isActive: false }, biathlon]),
    ).toBe(true);
    expect(
      hasDraftConflict(draft, [alpine, { ...biathlon, isActive: true }]),
    ).toBe(false);
    expect(hasDraftConflict(null, [alpine])).toBe(false);
  });
});
