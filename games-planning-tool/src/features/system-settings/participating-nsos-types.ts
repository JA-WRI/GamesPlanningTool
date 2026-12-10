// No Substantial AI contribution
import { isValidNsoId } from './participating-nsos-validation';

export type ParticipatingNso = {
  id: string;
  name: string;
  sport: string;
  isActive: boolean;
};

export type NsoDraftRow = ParticipatingNso &
  ({ isNew?: false } | { isNew: true });

export type NsoViewMode = 'view' | 'edit' | 'preview';

export type ParticipatingNsosDraft = {
  savedNsos: NsoDraftRow[];
  draftNsos: NsoDraftRow[];
};

export function isParticipatingNsosDraft(
  value: unknown,
): value is ParticipatingNsosDraft {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('savedNsos' in value) ||
    !('draftNsos' in value)
  ) {
    return false;
  }
  const rows = (items: unknown): items is NsoDraftRow[] =>
    Array.isArray(items) &&
    items.length <= 2000 &&
    items.every(
      (row) =>
        typeof row === 'object' &&
        row !== null &&
        isValidNsoId(row.id) &&
        typeof row.name === 'string' &&
        typeof row.sport === 'string' &&
        typeof row.isActive === 'boolean' &&
        (row.isNew === undefined || typeof row.isNew === 'boolean'),
    ) &&
    new Set(items.map((row) => row.id.toLowerCase())).size === items.length;
  if (!rows(value.savedNsos) || !rows(value.draftNsos)) return false;
  const baselineIds = new Set(
    value.savedNsos.map((row) => row.id.toLowerCase()),
  );
  return (
    value.savedNsos.length <= 1000 &&
    value.savedNsos.every((row) => !row.isNew) &&
    value.draftNsos.filter((row) => !row.isNew).length <= 1000 &&
    value.draftNsos.filter((row) => row.isNew).length <= 1000 &&
    value.draftNsos.every(
      (row) =>
        !row.isNew ||
        (!baselineIds.has(row.id.toLowerCase()) &&
          row.name.trim().length > 0 &&
          row.name.trim().length <= 255 &&
          row.sport.trim().length > 0 &&
          row.sport.trim().length <= 255),
    )
  );
}

export function parseParticipatingNsosDraft(
  value: unknown,
): ParticipatingNsosDraft | null {
  if (value === null) return null;
  if (!isParticipatingNsosDraft(value)) {
    throw new Error('The participating NSOs draft is invalid.');
  }
  return value;
}

export type NewNso = {
  name: string;
  sport: string;
};

export type NsoStatusChange = {
  id: string;
  previousIsActive: boolean;
  isActive: boolean;
};

export type NsoMembershipChanges = {
  originalIds: string[];
  existingIds: string[];
  newNsos: NewNso[];
  statusChanges?: NsoStatusChange[];
};
