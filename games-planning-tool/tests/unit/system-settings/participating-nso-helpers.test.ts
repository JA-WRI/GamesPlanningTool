// AI Contribution: 100% AI-Generated
import { describe, expect, it } from 'vitest';
import {
  filterNsos,
  getMembershipChanges,
  hasDraftConflict,
  restoreDraftSeasons,
  sameNsoIdentity,
  sameNsos,
} from '@/features/system-settings/lib/participatingNsosLogic';
import { isParticipatingNsosDraft } from '@/features/system-settings/participating-nsos-validation';
import type { NsoDraftRow } from '@/features/system-settings/participating-nsos-types';
import {
  MAX_COMBINED_DRAFT_ROWS,
  MAX_EXISTING_MEMBERSHIP_IDS,
  MAX_NEW_NSOS,
  MAX_NSO_NAME_LENGTH,
  MAX_NSO_SPORT_LENGTH,
} from '@/features/system-settings/participating-nsos-constants';

const alpine = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Alpine Canada',
  sport: 'Alpine Skiing',
  isActive: true,
};
const biathlon = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Biathlon Canada',
  sport: 'Biathlon',
  isActive: false,
};
const curling = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Curling Canada',
  sport: 'Curling',
  isActive: true,
};

describe('participating NSO helpers', () => {
  const uuidFor = (index: number) =>
    `00000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;
  const draftRow = (
    id: string,
    isNew = false,
    name = 'NSO',
    sport = 'Sport',
  ) => ({
    id,
    name,
    sport,
    isActive: true,
    ...(isNew ? { isNew: true } : {}),
  });

  it('distinguishes valid, missing and malformed persisted drafts', () => {
    expect(isParticipatingNsosDraft(null)).toBe(false);
    expect(isParticipatingNsosDraft({ savedNsos: [] })).toBe(false);
    expect(
      isParticipatingNsosDraft({ savedNsos: [alpine], draftNsos: [alpine] }),
    ).toBe(true);
    expect(
      isParticipatingNsosDraft({
        savedNsos: [alpine],
        draftNsos: [{ ...alpine, seasons: [] }],
      }),
    ).toBe(true);
    expect(
      isParticipatingNsosDraft({
        savedNsos: [alpine],
        draftNsos: [{ ...alpine, seasons: ['Summer', 'Summer'] }],
      }),
    ).toBe(false);
    expect(
      isParticipatingNsosDraft({
        savedNsos: [alpine],
        draftNsos: [{ ...alpine, seasons: ['Fall'] }],
      }),
    ).toBe(false);
  });

  it('accepts the configured combined row and individual membership limits', () => {
    const savedNsos = Array.from(
      { length: MAX_EXISTING_MEMBERSHIP_IDS },
      (_, index) => draftRow(uuidFor(index + 1)),
    );
    const draftNsos = [
      ...savedNsos,
      ...Array.from({ length: MAX_NEW_NSOS }, (_, index) =>
        draftRow(uuidFor(index + 1001), true),
      ),
    ];
    expect(MAX_COMBINED_DRAFT_ROWS).toBe(2000);
    expect(draftNsos).toHaveLength(MAX_COMBINED_DRAFT_ROWS);
    expect(isParticipatingNsosDraft({ savedNsos, draftNsos })).toBe(true);
  });

  it.each([
    [
      'existing memberships',
      { savedCount: 1001, existingDraftCount: 1001, newCount: 0 },
    ],
    [
      'new memberships',
      { savedCount: 0, existingDraftCount: 0, newCount: 1001 },
    ],
    [
      'combined draft rows',
      { savedCount: 0, existingDraftCount: 1000, newCount: 1001 },
    ],
  ])('rejects drafts over the %s limit', (_description, counts) => {
    const savedNsos = Array.from({ length: counts.savedCount }, (_, index) =>
      draftRow(uuidFor(index + 1)),
    );
    const existingDraftNsos = savedNsos.slice(0, counts.existingDraftCount);
    const newStart = counts.savedCount + 1;
    const draftNsos = [
      ...existingDraftNsos,
      ...Array.from({ length: counts.newCount }, (_, index) =>
        draftRow(uuidFor(newStart + index), true),
      ),
    ];
    expect(isParticipatingNsosDraft({ savedNsos, draftNsos })).toBe(false);
  });

  it('enforces the configured name and sport limits for newly drafted NSOs', () => {
    const newId = uuidFor(1);
    const savedNsos: NsoDraftRow[] = [];
    expect(
      isParticipatingNsosDraft({
        savedNsos,
        draftNsos: [
          draftRow(
            newId,
            true,
            'N'.repeat(MAX_NSO_NAME_LENGTH),
            'S'.repeat(MAX_NSO_SPORT_LENGTH),
          ),
        ],
      }),
    ).toBe(true);
    expect(
      isParticipatingNsosDraft({
        savedNsos,
        draftNsos: [
          draftRow(newId, true, 'N'.repeat(MAX_NSO_NAME_LENGTH + 1), 'Sport'),
        ],
      }),
    ).toBe(false);
    expect(
      isParticipatingNsosDraft({
        savedNsos,
        draftNsos: [
          draftRow(newId, true, 'NSO', 'S'.repeat(MAX_NSO_SPORT_LENGTH + 1)),
        ],
      }),
    ).toBe(false);
  });

  it('calculates membership, creation and status changes from persisted draft shapes', () => {
    const restored = {
      savedNsos: [alpine, biathlon],
      draftNsos: [
        { ...alpine, isActive: false, isNew: false },
        curling,
        {
          id: '44444444-4444-4444-8444-444444444444',
          name: 'New NSO',
          sport: 'Sport',
          isActive: true,
          isNew: true,
        },
      ],
    };
    expect(isParticipatingNsosDraft(restored)).toBe(true);
    expect(
      getMembershipChanges(restored.savedNsos, restored.draftNsos),
    ).toEqual({
      originalIds: [alpine.id, biathlon.id],
      existingIds: [alpine.id, curling.id],
      newNsos: [{ name: 'New NSO', sport: 'Sport', seasons: [] }],
      statusChanges: [
        { id: alpine.id, previousIsActive: true, isActive: false },
      ],
    });
  });

  it('restores legacy new rows as unclassified and refreshes existing tags from the catalog', () => {
    const restored = restoreDraftSeasons(
      {
        savedNsos: [{ ...alpine, seasons: ['Winter'] }],
        draftNsos: [
          { ...alpine, seasons: ['Winter'] },
          draftRow('44444444-4444-4444-8444-444444444444', true),
        ],
      },
      [{ ...alpine, seasons: ['Summer'] }],
    );

    expect(restored.savedNsos[0].seasons).toEqual(['Summer']);
    expect(restored.draftNsos[0].seasons).toEqual(['Summer']);
    expect(restored.draftNsos[1].seasons).toEqual([]);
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
