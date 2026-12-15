// AI contribution: above 50% AI-generated
import { reactivateNso, saveNsoSeasonTags } from '../actions/participatingNsos';
import type {
  NsoDraftRow,
  ParticipatingNso,
} from '../participating-nsos-types';
import type { NsoData, NsoUi } from './useParticipatingNsoState';

function replaceNsoSeasons(
  rows: ParticipatingNso[],
  updatedNso: ParticipatingNso,
): ParticipatingNso[];
function replaceNsoSeasons(
  rows: NsoDraftRow[],
  updatedNso: ParticipatingNso,
): NsoDraftRow[];
function replaceNsoSeasons(
  rows: (ParticipatingNso | NsoDraftRow)[],
  updatedNso: ParticipatingNso,
): (ParticipatingNso | NsoDraftRow)[] {
  return rows.map((row) => ({
    ...row,
    seasons:
      row.id === updatedNso.id ? updatedNso.seasons : (row.seasons ?? []),
  }));
}

export async function updateSeasonTags(
  data: NsoData,
  id: string,
  previousSeasons: ParticipatingNso['seasons'],
  seasons: ParticipatingNso['seasons'],
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const result = await saveNsoSeasonTags(id, previousSeasons, seasons);
    if (!result.ok) return { ok: false, error: result.error };
    data.setNsoCatalog((previous) => replaceNsoSeasons(previous, result.nso));
    data.setCommittedNsos((previous) =>
      replaceNsoSeasons(previous, result.nso),
    );
    data.setDraftBaseline((previous) =>
      replaceNsoSeasons(previous, result.nso),
    );
    data.setDraftRows((previous) => replaceNsoSeasons(previous, result.nso));
    return { ok: true };
  } catch (error) {
    console.error('Failed to update NSO season tags:', error);
    return {
      ok: false,
      error: 'Could not save season tags. Please try again.',
    };
  }
}

export async function reactivateCatalogNso(
  gameId: number,
  data: NsoData,
  ui: NsoUi,
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const result = await reactivateNso(gameId, id);
    if (!result.ok) return { ok: false, error: result.error };
    data.setNsoCatalog((previous) =>
      previous.map((nso) =>
        nso.id.toLowerCase() === id.toLowerCase()
          ? { ...nso, isActive: result.nso.isActive }
          : nso,
      ),
    );
    if ('revalidationFailed' in result) {
      ui.setError(
        'The NSO was reactivated, but other pages may need to be reloaded.',
      );
    }
    return { ok: true };
  } catch (error) {
    console.error('Failed to reactivate NSO:', error);
    return {
      ok: false,
      error: 'Could not reactivate this NSO. Please try again.',
    };
  }
}
