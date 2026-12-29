// AI contribution: 50% or more AI-generated
import { describe, expect, it } from 'vitest';
import { MAX_DB_INT, isUuid, toDbIds, toGameId } from '@/lib/ids';

const NSO_ID = '0b6b0f6e-6d7a-4c1e-9f55-2a8f3c9d1e42';

describe('isUuid', () => {
  it('accepts a uuid in any letter case', () => {
    expect(isUuid(NSO_ID)).toBe(true);
    expect(isUuid(NSO_ID.toUpperCase())).toBe(true);
  });

  it.each(['', 'nso_1', `${NSO_ID}x`, NSO_ID.replaceAll('-', '')])(
    'rejects %s',
    (value) => {
      expect(isUuid(value)).toBe(false);
    },
  );
});

describe('toGameId', () => {
  it.each([
    ['1', 1],
    ['42', 42],
    [String(MAX_DB_INT), MAX_DB_INT],
  ])('turns %s into %s', (value, expected) => {
    expect(toGameId(value)).toBe(expected);
  });

  it.each(['', '0', '-1', '1.5', 'abc', 'game_id_1', String(MAX_DB_INT + 1)])(
    'returns null for %s',
    (value) => {
      expect(toGameId(value)).toBeNull();
    },
  );
});

describe('toDbIds', () => {
  it('returns the db ids for a real game and nso', () => {
    expect(toDbIds('7', NSO_ID)).toEqual({ gameId: 7, nsoId: NSO_ID });
  });

  it('returns null for the mock-data ids', () => {
    expect(toDbIds('game_id_1', 'nso_1')).toBeNull();
  });

  it('returns null when the game id is too big for the database', () => {
    expect(toDbIds(String(MAX_DB_INT + 1), NSO_ID)).toBeNull();
  });

  it('returns null when the nso id is not a uuid', () => {
    expect(toDbIds('7', 'nso_1')).toBeNull();
  });
});
