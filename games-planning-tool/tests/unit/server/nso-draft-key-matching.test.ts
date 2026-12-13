// AI contribution: over 50% AI-generated
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));

import { draftKeys } from '@/lib/draft-keys';
import { isRelevantDraftKey } from '@/server/queries/participating-nsos';

const userId = '44444444-4444-4444-8444-444444444444';
const nsoId = '55555555-5555-4555-8555-555555555555';
const otherNsoId = '66666666-6666-4666-8666-666666666666';
const gameId = 8;

const scopedKey = (
  role: string,
  user: string,
  scopeNso: string,
  key: string,
) => `${role}:${user}:${scopeNso}:${key}`;

describe('NSO-scoped draft dependency matching', () => {
  it('recognizes every supported NSO planning draft type', () => {
    const keys = [
      draftKeys.nsoContacts(String(gameId), nsoId),
      draftKeys.pgtcDisciplines(String(gameId), nsoId),
      draftKeys.calculatorTravelers(
        1,
        String(gameId),
        nsoId,
      ),
      draftKeys.calculatorEstimatedCosts(
        1,
        String(gameId),
        nsoId,
      ),
      draftKeys.teamJourneyEstimate(String(gameId), nsoId),
      draftKeys.teamJourneyDisciplines(String(gameId), nsoId),
      draftKeys.teamJourneyPerformance(String(gameId), nsoId),
      draftKeys.teamJourneyMedalPotential(String(gameId), nsoId),
      draftKeys.teamJourneyEstimateNotes(String(gameId), nsoId),
      draftKeys.teamJourneyDisciplineNotes(String(gameId), nsoId),
    ];

    for (const key of keys) {
      expect(
        isRelevantDraftKey(
          scopedKey('admin', userId, 'all', key),
          gameId,
          nsoId,
        ),
      ).toBe(true);
    }
  });

  it('accepts supported role scopes and the development admin fallback', () => {
    const key = draftKeys.nsoContacts(String(gameId), nsoId);
    expect(
      isRelevantDraftKey(scopedKey('coc', userId, 'all', key), gameId, nsoId),
    ).toBe(true);
    expect(
      isRelevantDraftKey(scopedKey('nso', userId, nsoId, key), gameId, nsoId),
    ).toBe(true);
    expect(
      isRelevantDraftKey(
        scopedKey('admin', 'dev-admin', 'all', key),
        gameId,
        nsoId,
      ),
    ).toBe(true);
  });

  it('normalizes leading-zero Game IDs and uppercase NSO IDs in scoped positions', () => {
    const key = `contacts:nso:008:${nsoId.toUpperCase()}`;
    const paddedCalculatorId = '01';
    expect(
      isRelevantDraftKey(
        scopedKey('admin', userId, 'all', key),
        gameId,
        nsoId,
      ),
    ).toBe(true);
    expect(
      isRelevantDraftKey(
        scopedKey('nso', userId, nsoId.toUpperCase(), key),
        gameId,
        nsoId,
      ),
    ).toBe(true);
    expect(
      isRelevantDraftKey(
        scopedKey(
          'admin',
          userId,
          'all',
          `calculator:${paddedCalculatorId}:travelers:8:${nsoId}`,
        ),
        gameId,
        nsoId,
      ),
    ).toBe(false);
  });

  it('rejects invalid prefixes, mismatched NSO scopes, unsupported calculators and malformed keys', () => {
    const validKey = draftKeys.nsoContacts(String(gameId), nsoId);
    const invalidKeys = [
      scopedKey('admin', 'invalid', 'all', validKey),
      scopedKey('nso', userId, otherNsoId, validKey),
      scopedKey('guest', userId, 'all', validKey),
      scopedKey('admin', userId, 'all', `${validKey}:extra`),
      scopedKey(
        'admin',
        userId,
        'all',
        `calculator:2:travelers:${gameId}:${nsoId}`,
      ),
      scopedKey(
        'admin',
        userId,
        'all',
        `calculator:bad:travelers:${gameId}:${nsoId}`,
      ),
    ];
    for (const key of invalidKeys) {
      expect(isRelevantDraftKey(key, gameId, nsoId)).toBe(false);
    }
  });
});
