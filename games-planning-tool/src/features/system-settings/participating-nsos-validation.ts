// No Substantial AI Contribution
import type {
  NewNso,
  NsoDraftRow,
  ParticipatingNsosDraft,
  Season,
} from './participating-nsos-types';
import {
  MAX_COMBINED_DRAFT_ROWS,
  MAX_EXISTING_MEMBERSHIP_IDS,
  MAX_NEW_NSOS,
  MAX_NSO_NAME_LENGTH,
  MAX_NSO_SPORT_LENGTH,
  PARTICIPATING_NSO_SEASONS,
} from './participating-nsos-constants';

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidGameId(gameId: number): boolean {
  return Number.isSafeInteger(gameId) && gameId > 0 && gameId <= 2147483647;
}

export function isValidNsoId(id: unknown): id is string {
  return typeof id === 'string' && uuid.test(id);
}

export function isValidSeason(value: unknown): value is Season {
  return PARTICIPATING_NSO_SEASONS.some((season) => season === value);
}

export function isValidSeasons(value: unknown): value is Season[] {
  return (
    Array.isArray(value) &&
    value.every(isValidSeason) &&
    new Set(value).size === value.length
  );
}

export function nsoIdentityKey(nso: Pick<NewNso, 'name' | 'sport'>): string {
  return JSON.stringify([
    nso.name.trim().toLowerCase(),
    nso.sport.trim().toLowerCase(),
  ]);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDraftRow(value: unknown): value is NsoDraftRow {
  return (
    isRecord(value) &&
    isValidNsoId(value.id) &&
    typeof value.name === 'string' &&
    typeof value.sport === 'string' &&
    typeof value.isActive === 'boolean' &&
    (value.seasons === undefined || isValidSeasons(value.seasons)) &&
    (value.isNew === undefined || typeof value.isNew === 'boolean')
  );
}

function hasUniqueIds(rows: NsoDraftRow[]): boolean {
  return new Set(rows.map((row) => row.id.toLowerCase())).size === rows.length;
}

function isValidNewDraftRow(
  row: NsoDraftRow,
  savedIds: Set<string>,
): boolean {
  return (
    !row.isNew ||
    (!savedIds.has(row.id.toLowerCase()) &&
      row.name.trim().length > 0 &&
      row.name.trim().length <= MAX_NSO_NAME_LENGTH &&
      row.sport.trim().length > 0 &&
      row.sport.trim().length <= MAX_NSO_SPORT_LENGTH)
  );
}

export function isParticipatingNsosDraft(
  value: unknown,
): value is ParticipatingNsosDraft {
  if (
    !isRecord(value) ||
    !Array.isArray(value.savedNsos) ||
    !Array.isArray(value.draftNsos) ||
    !value.savedNsos.every(isDraftRow) ||
    !value.draftNsos.every(isDraftRow)
  ) {
    return false;
  }

  const savedNsos = value.savedNsos;
  const draftNsos = value.draftNsos;
  if (
    !hasUniqueIds(savedNsos) ||
    !hasUniqueIds(draftNsos) ||
    savedNsos.length > MAX_EXISTING_MEMBERSHIP_IDS ||
    draftNsos.length > MAX_COMBINED_DRAFT_ROWS
  ) {
    return false;
  }
  const savedIds = new Set(savedNsos.map((row) => row.id.toLowerCase()));
  return (
    savedNsos.every((row) => !row.isNew) &&
    draftNsos.filter((row) => !row.isNew).length <=
      MAX_EXISTING_MEMBERSHIP_IDS &&
    draftNsos.filter((row) => row.isNew).length <= MAX_NEW_NSOS &&
    draftNsos.every((row) => isValidNewDraftRow(row, savedIds))
  );
}
