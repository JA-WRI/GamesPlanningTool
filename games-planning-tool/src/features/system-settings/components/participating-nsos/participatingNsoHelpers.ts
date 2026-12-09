// AI Contribution: under 50% AI-Generated
import type {
  NewNso,
  NsoDraftRow,
  NsoMembershipChanges,
  ParticipatingNsosDraft,
  ParticipatingNso,
} from '../../participating-nsos-types';

export function copyNsos(nsos: NsoDraftRow[]): NsoDraftRow[] {
  return nsos.map((nso) => ({ ...nso }));
}

export function sameNsos(left: NsoDraftRow[], right: NsoDraftRow[]): boolean {
  const savedById = new Map(right.map((nso) => [nso.id, nso]));
  return (
    left.length === right.length &&
    left.every((nso) => {
      const saved = savedById.get(nso.id);
      return (
        saved !== undefined &&
        nso.name === saved.name &&
        nso.sport === saved.sport &&
        nso.isActive === saved.isActive
      );
    })
  );
}

export function sameNsoIdentity(left: NewNso, right: NewNso): boolean {
  return (
    left.name.trim().toLowerCase() === right.name.trim().toLowerCase() &&
    left.sport.trim().toLowerCase() === right.sport.trim().toLowerCase()
  );
}

export function filterNsos<T extends Pick<ParticipatingNso, 'name' | 'sport'>>(
  nsos: T[],
  search: string,
): T[] {
  const query = search.trim().toLowerCase();
  return nsos.filter(
    (nso) =>
      nso.name.toLowerCase().includes(query) ||
      nso.sport.toLowerCase().includes(query),
  );
}

export function getMembershipChanges(
  baseline: NsoDraftRow[],
  draftRows: NsoDraftRow[],
): NsoMembershipChanges {
  const draftById = new Map(draftRows.map((nso) => [nso.id, nso]));
  return {
    originalIds: baseline.map((nso) => nso.id),
    existingIds: draftRows.filter((nso) => !nso.isNew).map((nso) => nso.id),
    newNsos: draftRows
      .filter((nso) => nso.isNew)
      .map(({ name, sport }) => ({ name, sport })),
    statusChanges: baseline.flatMap((saved) => {
      const draft = draftById.get(saved.id);
      return draft && draft.isActive !== saved.isActive
        ? [
            {
              id: saved.id,
              previousIsActive: saved.isActive,
              isActive: draft.isActive,
            },
          ]
        : [];
    }),
  };
}

export function hasDraftConflict(
  draft: ParticipatingNsosDraft | null,
  current: NsoDraftRow[],
): boolean {
  if (!draft) return false;
  const currentById = new Map(current.map((nso) => [nso.id, nso]));
  if (
    currentById.size !== draft.savedNsos.length ||
    draft.savedNsos.some((nso) => !currentById.has(nso.id))
  )
    return true;
  return draft.savedNsos.some((saved) => {
    const changed = draft.draftNsos.find((nso) => nso.id === saved.id);
    return (
      changed !== undefined &&
      changed.isActive !== saved.isActive &&
      currentById.get(saved.id)?.isActive !== saved.isActive
    );
  });
}
