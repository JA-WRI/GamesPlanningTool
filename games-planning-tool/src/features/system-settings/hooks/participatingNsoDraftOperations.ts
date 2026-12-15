// AI contribution: under 50% AI-generated
import { checkNsoRemoval } from '../actions/participatingNsos';
import type {
  NewNso,
  NsoDraftRow,
  ParticipatingNso,
} from '../participating-nsos-types';
import type { NsoData, NsoUi } from './useParticipatingNsoState';

function appendUniqueRows(
  previous: NsoDraftRow[],
  incoming: NsoDraftRow[],
): NsoDraftRow[] {
  const ids = new Set(previous.map((nso) => nso.id.toLowerCase()));
  const additions: NsoDraftRow[] = [];
  for (const nso of incoming) {
    const id = nso.id.toLowerCase();
    if (ids.has(id)) continue;
    ids.add(id);
    additions.push(nso);
  }
  return additions.length ? [...previous, ...additions] : previous;
}

export function addNsos(data: NsoData, ui: NsoUi, nsos: ParticipatingNso[]) {
  const catalogById = new Map(
    data.nsoCatalog.map((nso) => [nso.id.toLowerCase(), nso]),
  );
  data.setDraftRows((previous) => {
    const existingIds = new Set(previous.map((nso) => nso.id.toLowerCase()));
    const eligible = nsos.flatMap((nso) => {
      const id = nso.id.toLowerCase();
      const catalogNso = catalogById.get(id);
      if (!catalogNso?.isActive || existingIds.has(id)) return [];
      existingIds.add(id);
      return [catalogNso];
    });
    return appendUniqueRows(previous, eligible);
  });
  ui.setError('');
}

export function createNso(data: NsoData, ui: NsoUi, nso: NewNso) {
  const newRow = {
    ...nso,
    id: crypto.randomUUID(),
    isActive: true,
    isNew: true,
  };
  data.setDraftRows((previous) => appendUniqueRows(previous, [newRow]));
  ui.setError('');
}

export async function removeNso(
  gameId: number,
  data: NsoData,
  ui: NsoUi,
  nso: NsoDraftRow,
) {
  ui.setError('');
  const saved = data.draftBaseline.find((item) => item.id === nso.id);
  if (saved && saved.isActive !== nso.isActive) {
    ui.setError('Revert the status change before removing this NSO.');
    return;
  }
  if (saved) {
    ui.setIsBusy(true);
    try {
      const result = await checkNsoRemoval(gameId, nso.id);
      if (!result.ok) {
        ui.setError(result.error);
        return;
      }
      if (result.blocked) {
        ui.setBlockedNso(nso);
        return;
      }
    } catch (error) {
      console.error('Failed to check NSO removal:', error);
      ui.setError(
        'Could not check whether this NSO can be removed. Please try again.',
      );
      return;
    } finally {
      ui.setIsBusy(false);
    }
  }
  data.setDraftRows((previous) =>
    previous.filter((item) => item.id !== nso.id),
  );
}

export function changeStatus(data: NsoData, ui: NsoUi, nso: NsoDraftRow) {
  data.setDraftRows((previous) =>
    previous.map((item) =>
      item.id === nso.id ? { ...item, isActive: !item.isActive } : item,
    ),
  );
  ui.setError('');
}
