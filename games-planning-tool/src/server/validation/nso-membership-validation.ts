// AI contribution: under 50% AI-Generated
import {
  isValidGameId,
  isValidNsoId,
  isValidSeasons,
  nsoIdentityKey,
} from '@/features/system-settings/participating-nsos-validation';
import {
  MAX_NEW_NSOS,
  MAX_NSO_NAME_LENGTH,
  MAX_NSO_SPORT_LENGTH,
  MAX_STATUS_CHANGES,
  MAX_EXISTING_MEMBERSHIP_IDS,
} from '@/features/system-settings/participating-nsos-constants';
import type {
  NewNso,
  NsoMembershipChanges,
  NsoStatusChange,
} from '@/features/system-settings/participating-nsos-types';

export type NsoMembershipErrorCode =
  | 'invalid_input'
  | 'not_found'
  | 'removal_blocked'
  | 'membership_conflict'
  | 'status_conflict'
  | 'duplicate_nso';

export class NsoMembershipError extends Error {
  constructor(
    public readonly code: NsoMembershipErrorCode,
    message: string,
    public readonly blockedNsoId?: string,
  ) {
    super(message);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validateIds(ids: unknown): string[] {
  if (
    !Array.isArray(ids) ||
    ids.length > MAX_EXISTING_MEMBERSHIP_IDS ||
    !ids.every(isValidNsoId) ||
    new Set(ids.map((id) => id.toLowerCase())).size !== ids.length
  ) {
    throw new NsoMembershipError(
      'invalid_input',
      'Invalid or duplicate NSO IDs.',
    );
  }
  return ids.map((id) => id.toLowerCase());
}

function validateNewNsos(items: unknown[]): NewNso[] {
  if (items.length > MAX_NEW_NSOS)
    throw new NsoMembershipError('invalid_input', 'Too many new NSOs.');
  const identities = new Set<string>();
  return items.map((nso) => {
    if (
      !isRecord(nso) ||
      typeof nso.name !== 'string' ||
      typeof nso.sport !== 'string'
    ) {
      throw new NsoMembershipError(
        'invalid_input',
        'NSO name and sport are required.',
      );
    }
    const seasons = nso.seasons === undefined ? [] : nso.seasons;
    if (!isValidSeasons(seasons)) {
      throw new NsoMembershipError(
        'invalid_input',
        'Invalid NSO season classifications.',
      );
    }
    const name = nso.name.trim();
    const sport = nso.sport.trim();
    if (
      !name ||
      !sport ||
      name.length > MAX_NSO_NAME_LENGTH ||
      sport.length > MAX_NSO_SPORT_LENGTH
    ) {
      throw new NsoMembershipError(
        'invalid_input',
        `NSO name (max ${MAX_NSO_NAME_LENGTH}) and sport ` +
          `(max ${MAX_NSO_SPORT_LENGTH}) are required.`,
      );
    }
    const key = nsoIdentityKey({ name, sport });
    if (identities.has(key))
      throw new NsoMembershipError(
        'invalid_input',
        'Duplicate new NSO name and sport.',
      );
    identities.add(key);
    return {
      name,
      sport,
      seasons,
    };
  });
}

function validateStatusChanges(
  items: unknown[],
  originalIds: string[],
  existingIds: string[],
): NsoStatusChange[] {
  if (items.length > MAX_STATUS_CHANGES)
    throw new NsoMembershipError(
      'invalid_input',
      'Too many NSO status changes.',
    );
  const original = new Set(originalIds);
  const existing = new Set(existingIds);
  const statusIds = new Set<string>();
  return items.map((change) => {
    if (
      !isRecord(change) ||
      !isValidNsoId(change.id) ||
      typeof change.previousIsActive !== 'boolean' ||
      typeof change.isActive !== 'boolean' ||
      change.isActive === change.previousIsActive
    ) {
      throw new NsoMembershipError(
        'invalid_input',
        'Invalid NSO status change.',
      );
    }
    const id = change.id.toLowerCase();
    if (statusIds.has(id) || !original.has(id) || !existing.has(id)) {
      throw new NsoMembershipError(
        'invalid_input',
        'Status can only be changed once for an NSO that remains in this Game.',
      );
    }
    statusIds.add(id);
    return {
      id,
      isActive: change.isActive,
      previousIsActive: change.previousIsActive,
    };
  });
}

export function validateMembershipChanges(
  gameId: number,
  changes: unknown,
): NsoMembershipChanges {
  if (
    !isValidGameId(gameId) ||
    !isRecord(changes) ||
    !Array.isArray(changes.originalIds) ||
    !Array.isArray(changes.existingIds) ||
    !Array.isArray(changes.newNsos) ||
    (changes.statusChanges !== undefined &&
      !Array.isArray(changes.statusChanges))
  ) {
    throw new NsoMembershipError('invalid_input', 'Invalid NSO request.');
  }
  const originalIds = validateIds(changes.originalIds);
  const existingIds = validateIds(changes.existingIds);
  return {
    originalIds,
    existingIds,
    newNsos: validateNewNsos(changes.newNsos),
    statusChanges: validateStatusChanges(
      changes.statusChanges ?? [],
      originalIds,
      existingIds,
    ),
  };
}
