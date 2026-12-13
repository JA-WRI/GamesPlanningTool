// AI Contribution: under 50% AI-Generated
import type {
  NewNso,
  NsoDraftRow,
  NsoMembershipChanges,
  ParticipatingNsosDraft,
  ParticipatingNso,
  Season,
} from '../participating-nsos-types';
import { nsoIdentityKey } from '../participating-nsos-validation';

export function copyNsos(nsos: NsoDraftRow[]): NsoDraftRow[] {
  return nsos.map((nso) => ({ ...nso }));
}

export function sameNsos(
  firstRows: NsoDraftRow[],
  secondRows: NsoDraftRow[],
): boolean {
  const secondRowsById = new Map(
    secondRows.map((row) => [row.id, row]),
  );
  return (
    firstRows.length === secondRows.length &&
    firstRows.every((row) => {
      const matchingRow = secondRowsById.get(row.id);
      return (
        matchingRow !== undefined &&
        row.name === matchingRow.name &&
        row.sport === matchingRow.sport &&
        row.isActive === matchingRow.isActive &&
        sameSeasons(row.seasons ?? [], matchingRow.seasons ?? [])
      );
    })
  );
}

function sameSeasons(first: Season[], second: Season[]): boolean {
  return (
    first.length === second.length &&
    first.every((season) => second.includes(season))
  );
}

export function restoreDraftSeasons(
  draft: ParticipatingNsosDraft,
  catalog: ParticipatingNso[],
): ParticipatingNsosDraft {
  const catalogById = new Map(
    catalog.map((nso) => [nso.id.toLowerCase(), nso]),
  );
  const refreshRow = (row: NsoDraftRow): NsoDraftRow => {
    if (row.isNew) return { ...row, seasons: row.seasons ?? [] };
    const persisted = catalogById.get(row.id.toLowerCase());
    return { ...row, seasons: persisted?.seasons ?? [] };
  };
  return {
    savedNsos: draft.savedNsos.map(refreshRow),
    draftNsos: draft.draftNsos.map(refreshRow),
  };
}

export function sameNsoIdentity(
  left: Pick<NewNso, 'name' | 'sport'>,
  right: Pick<NewNso, 'name' | 'sport'>,
): boolean {
  return nsoIdentityKey(left) === nsoIdentityKey(right);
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
      .map(({ name, sport, seasons }) => ({
        name,
        sport,
        seasons: seasons ?? [],
      })),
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
