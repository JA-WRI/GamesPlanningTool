// No Substantial AI contribution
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

export function parseParticipatingNsosDraft(
  value: unknown,
): ParticipatingNsosDraft | null {
  if (value === null) return null;
  if (
    typeof value !== 'object' ||
    !('savedNsos' in value) ||
    !('draftNsos' in value)
  ) {
    throw new Error('The participating NSOs draft is invalid.');
  }
  const rows = (items: unknown): items is NsoDraftRow[] =>
    Array.isArray(items) &&
    items.length <= 2000 &&
    items.every(
      (row) =>
        typeof row === 'object' &&
        row !== null &&
        typeof row.id === 'string' &&
        typeof row.name === 'string' &&
        typeof row.sport === 'string' &&
        typeof row.isActive === 'boolean' &&
        (row.isNew === undefined || typeof row.isNew === 'boolean'),
    ) &&
    new Set(items.map((row) => row.id)).size === items.length;
  if (!rows(value.savedNsos) || !rows(value.draftNsos)) {
    throw new Error('The participating NSOs draft is invalid.');
  }
  return { savedNsos: value.savedNsos, draftNsos: value.draftNsos };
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
