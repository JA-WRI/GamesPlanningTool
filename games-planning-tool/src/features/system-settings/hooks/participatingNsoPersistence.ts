// AI contribution: under 50% AI-generated
import { saveParticipatingNsos } from '../actions/participatingNsos';
import { copyNsos, getMembershipChanges } from '../lib/participatingNsosLogic';
import type { NsoAutosave, NsoData, NsoUi } from './useParticipatingNsoState';

type SaveResult = Awaited<ReturnType<typeof saveParticipatingNsos>>;

export async function discardDraft(
  data: NsoData,
  ui: NsoUi,
  { draft }: NsoAutosave,
) {
  ui.setIsBusy(true);
  ui.setError('');
  ui.setCleanupError(false);
  draft.cancelPending();
  try {
    const baseline = {
      savedNsos: data.committedNsos,
      draftNsos: copyNsos(data.committedNsos),
    };
    await draft.clear('discarded', baseline);
    data.setDraftBaseline(data.committedNsos);
    data.setDraftRows(baseline.draftNsos);
    ui.setViewMode('view');
    ui.setIsAddOpen(false);
    ui.setBlockedNso(null);
    ui.setDraftIssue(null);
    if (ui.conflict) {
      ui.setRequiresReload(true);
      ui.setConflict(false);
      ui.setError(
        'Draft discarded. Reload this page to load the latest participating NSOs.',
      );
    }
  } catch (error) {
    console.error('Failed to discard participating NSOs draft:', error);
    ui.setError('Could not discard the draft. Please try again.');
  } finally {
    ui.setIsBusy(false);
  }
}

function handleSaveFailure(
  data: NsoData,
  ui: NsoUi,
  result: Extract<SaveResult, { ok: false }>,
) {
  const blocked = data.draftBaseline.find(
    (nso) => nso.id === result.blockedNsoId,
  );
  if (blocked) {
    data.setDraftRows((previous) =>
      previous.some((nso) => nso.id === blocked.id)
        ? previous
        : [...previous, { ...blocked }],
    );
    ui.setBlockedNso(blocked);
  } else {
    if (result.conflict) ui.setConflict(true);
    ui.setError(result.error);
  }
}

function applySavedChanges(
  data: NsoData,
  ui: NsoUi,
  result: Extract<SaveResult, { ok: true }>,
  refresh: () => void,
) {
  data.setCommittedNsos(result.nsos);
  data.setDraftBaseline(result.nsos);
  data.setDraftRows(copyNsos(result.nsos));
  if ('catalog' in result) {
    data.setNsoCatalog(result.catalog);
    refresh();
  } else {
    ui.setRequiresReload(true);
    ui.setError((current) =>
      current
        ? `${current} The NSO catalog could not be refreshed; reload this page before continuing.`
        : 'Changes were saved, but the NSO catalog could not be refreshed. Reload this page before continuing.',
    );
  }
}

export async function save(
  gameId: number,
  data: NsoData,
  ui: NsoUi,
  autosave: NsoAutosave,
  refresh: () => void,
) {
  ui.setIsBusy(true);
  ui.setError('');
  ui.setCleanupError(false);
  try {
    await autosave.draft.flush(autosave.draftValue);
    const result = await saveParticipatingNsos(
      gameId,
      getMembershipChanges(data.draftBaseline, data.draftRows),
    );
    if (!result.ok) {
      handleSaveFailure(data, ui, result);
      return;
    }
    try {
      await autosave.draft.clear('committed', {
        savedNsos: result.nsos,
        draftNsos: copyNsos(result.nsos),
      });
      ui.setViewMode('view');
    } catch (error) {
      console.error('Failed to clear participating NSOs draft:', error);
      ui.setCleanupError(true);
      ui.setError(
        'Changes were saved, but the draft could not be removed. Discard the draft before leaving.',
      );
      ui.setViewMode('edit');
    }
    applySavedChanges(data, ui, result, refresh);
  } catch (error) {
    console.error('Failed to save participating NSOs:', error);
    ui.setError(
      'Could not save participating NSOs. Your edits are still on this page; please try again.',
    );
  } finally {
    ui.setIsBusy(false);
  }
}
