// AI contribution: over 50% AI-generated
import { describe, expect, it } from 'vitest';
import { validateMembershipChanges } from '@/server/validation/nso-membership-validation';
import {
  MAX_EXISTING_MEMBERSHIP_IDS,
  MAX_NEW_NSOS,
  MAX_NSO_NAME_LENGTH,
  MAX_NSO_SPORT_LENGTH,
  MAX_STATUS_CHANGES,
} from '@/features/system-settings/participating-nsos-constants';

const uuidFor = (index: number) =>
  `00000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;

describe('NSO membership request validation limits', () => {
  it('accepts requests at all configured list limits', () => {
    const ids = Array.from({ length: MAX_EXISTING_MEMBERSHIP_IDS }, (_, i) =>
      uuidFor(i + 1),
    );
    const changes = validateMembershipChanges(8, {
      originalIds: ids,
      existingIds: ids,
      newNsos: Array.from({ length: MAX_NEW_NSOS }, (_, index) => ({
        name: `NSO ${index}`,
        sport: `Sport ${index}`,
      })),
      statusChanges: ids.map((id) => ({
        id,
        previousIsActive: true,
        isActive: false,
      })),
    });

    expect(changes.originalIds).toHaveLength(MAX_EXISTING_MEMBERSHIP_IDS);
    expect(changes.newNsos).toHaveLength(MAX_NEW_NSOS);
    expect(changes.statusChanges).toHaveLength(MAX_STATUS_CHANGES);
  });

  it('rejects membership, creation and status lists above their limits', () => {
    const ids = Array.from(
      { length: MAX_EXISTING_MEMBERSHIP_IDS + 1 },
      (_, i) => uuidFor(i + 1),
    );
    expect(() =>
      validateMembershipChanges(8, {
        originalIds: ids,
        existingIds: [],
        newNsos: [],
      }),
    ).toThrow('Invalid or duplicate NSO IDs.');

    const base = { originalIds: [], existingIds: [] };
    expect(() =>
      validateMembershipChanges(8, {
        ...base,
        newNsos: Array.from({ length: MAX_NEW_NSOS + 1 }, (_, index) => ({
          name: `NSO ${index}`,
          sport: `Sport ${index}`,
        })),
      }),
    ).toThrow('Too many new NSOs.');
    expect(() =>
      validateMembershipChanges(8, {
        originalIds: [uuidFor(1)],
        existingIds: [uuidFor(1)],
        newNsos: [],
        statusChanges: Array.from(
          { length: MAX_STATUS_CHANGES + 1 },
          () => ({
            id: uuidFor(1),
            previousIsActive: true,
            isActive: false,
          }),
        ),
      }),
    ).toThrow('Too many NSO status changes.');
  });

  it('accepts names and sports at their limits and rejects values above them', () => {
    const validBase = {
      originalIds: [],
      existingIds: [],
    };
    expect(
      validateMembershipChanges(8, {
        ...validBase,
        newNsos: [
          {
            name: 'N'.repeat(MAX_NSO_NAME_LENGTH),
            sport: 'S'.repeat(MAX_NSO_SPORT_LENGTH),
          },
        ],
      }).newNsos,
    ).toHaveLength(1);

    for (const [name, sport] of [
      ['N'.repeat(MAX_NSO_NAME_LENGTH + 1), 'Sport'],
      ['NSO', 'S'.repeat(MAX_NSO_SPORT_LENGTH + 1)],
    ]) {
      expect(() =>
        validateMembershipChanges(8, {
          ...validBase,
          newNsos: [{ name, sport }],
        }),
      ).toThrow(
        'NSO name (max 255) and sport (max 255) are required.',
      );
    }
  });

  it('accepts unclassified and valid seasonal NSOs, but rejects unsupported or duplicate seasons', () => {
    const base = { originalIds: [], existingIds: [] };
    expect(
      validateMembershipChanges(8, {
        ...base,
        newNsos: [
          { name: 'Unclassified', sport: 'Sport', seasons: [] },
          { name: 'Summer', sport: 'Sport', seasons: ['Summer'] },
          {
            name: 'Both',
            sport: 'Sport',
            seasons: ['Summer', 'Winter'],
          },
        ],
      }).newNsos.map((nso) => nso.seasons),
    ).toEqual([[], ['Summer'], ['Summer', 'Winter']]);
    expect(
      validateMembershipChanges(8, {
        ...base,
        newNsos: [{ name: 'Legacy', sport: 'Sport' }],
      }).newNsos[0].seasons,
    ).toEqual([]);

    for (const seasons of [
      ['Fall'],
      ['Summer', 'Summer'],
      'Summer',
      null,
    ]) {
      expect(() =>
        validateMembershipChanges(8, {
          ...base,
          newNsos: [{ name: 'Invalid', sport: 'Sport', seasons }],
        }),
      ).toThrow('Invalid NSO season classifications.');
    }
  });
});
