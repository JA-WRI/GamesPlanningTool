// AI Contribution: under 50% AI-Generated
'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  getDraftStatusMessage,
  useDraftAutosave,
} from '@/hooks/useDraftAutosave';
import {
  checkNsoRemoval,
  reactivateNso,
  saveNsoSeasonTags,
  saveParticipatingNsos,
} from '../actions/participatingNsos';
import type {
  NewNso,
  NsoDraftRow,
  NsoViewMode,
  ParticipatingNso,
  ParticipatingNsosDraft,
} from '../participating-nsos-types';
import {
  copyNsos,
  getMembershipChanges,
  hasDraftConflict,
  restoreDraftSeasons,
  sameNsos,
} from '../lib/participatingNsosLogic';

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

export function useParticipatingNsos({
  gameId,
  initialNsos,
  initialNsoCatalog,
  initialDraft,
  initialDraftIssue,
  draftKey,
}: {
  gameId: number;
  initialNsos: ParticipatingNso[];
  initialNsoCatalog: ParticipatingNso[];
  initialDraft: ParticipatingNsosDraft | null;
  initialDraftIssue?: 'malformed' | 'unsupported' | null;
  draftKey: string;
}) {
  const router = useRouter();
  const restoredDraft = initialDraft
    ? restoreDraftSeasons(initialDraft, initialNsoCatalog)
    : null;
  const [committedNsos, setCommittedNsos] = useState(initialNsos);
  const [draftBaseline, setDraftBaseline] = useState(
    restoredDraft?.savedNsos ?? initialNsos,
  );
  const [draftRows, setDraftRows] = useState(() =>
    copyNsos(restoredDraft?.draftNsos ?? initialNsos),
  );
  const [nsoCatalog, setNsoCatalog] = useState(initialNsoCatalog);
  const [viewMode, setViewMode] = useState<NsoViewMode>('view');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [blockedNso, setBlockedNso] = useState<NsoDraftRow | null>(null);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [cleanupError, setCleanupError] = useState(false);
  const [conflict, setConflict] = useState(() =>
    hasDraftConflict(initialDraft, initialNsos),
  );
  const [requiresReload, setRequiresReload] = useState(false);
  const [draftIssue, setDraftIssue] = useState(initialDraftIssue ?? null);
  const draftValue = useMemo(
    () => ({ savedNsos: draftBaseline, draftNsos: draftRows }),
    [draftBaseline, draftRows],
  );
  const draft = useDraftAutosave({
    draftKey,
    value: draftValue,
    enabled: viewMode !== 'view',
    initiallyRestored: initialDraft !== null,
  });
  const statusMessage =
    draft.status === 'error' && !cleanupError
      ? 'Draft save failed'
      : getDraftStatusMessage({
          status: draft.status,
          isDraftSaving: draft.isSaving,
          isPending: draft.isPending,
          cleanupError,
        });

  async function discardDraft() {
    setIsBusy(true);
    setError('');
    setCleanupError(false);
    draft.cancelPending();
    try {
      const baseline = {
        savedNsos: committedNsos,
        draftNsos: copyNsos(committedNsos),
      };
      await draft.clear('discarded', baseline);
      setDraftBaseline(committedNsos);
      setDraftRows(baseline.draftNsos);
      setViewMode('view');
      setIsAddOpen(false);
      setBlockedNso(null);
      setDraftIssue(null);
      if (conflict) {
        setRequiresReload(true);
        setConflict(false);
        setError(
          'Draft discarded. Reload this page to load the latest participating NSOs.',
        );
      }
    } catch (error) {
      console.error('Failed to discard participating NSOs draft:', error);
      setError('Could not discard the draft. Please try again.');
    } finally {
      setIsBusy(false);
    }
  }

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

  function addNsos(nsos: ParticipatingNso[]) {
    const catalogById = new Map(
      nsoCatalog.map((nso) => [nso.id.toLowerCase(), nso]),
    );
    setDraftRows((previous) => {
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
    setError('');
  }

  function createNso(nso: NewNso) {
    const newRow = {
      ...nso,
      id: crypto.randomUUID(),
      isActive: true,
      isNew: true,
    };
    setDraftRows((previous) => appendUniqueRows(previous, [newRow]));
    setError('');
  }

  async function updateSeasonTags(
    id: string,
    previousSeasons: ParticipatingNso['seasons'],
    seasons: ParticipatingNso['seasons'],
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      const result = await saveNsoSeasonTags(id, previousSeasons, seasons);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      setNsoCatalog((previous) => replaceNsoSeasons(previous, result.nso));
      setCommittedNsos((previous) => replaceNsoSeasons(previous, result.nso));
      setDraftBaseline((previous) => replaceNsoSeasons(previous, result.nso));
      setDraftRows((previous) => replaceNsoSeasons(previous, result.nso));
      return { ok: true };
    } catch (error) {
      console.error('Failed to update NSO season tags:', error);
      const message = 'Could not save season tags. Please try again.';
      return { ok: false, error: message };
    }
  }

  async function reactivateCatalogNso(
    id: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      const result = await reactivateNso(gameId, id);
      if (!result.ok) return { ok: false, error: result.error };
      setNsoCatalog((previous) =>
        previous.map((nso) =>
          nso.id.toLowerCase() === id.toLowerCase()
            ? { ...nso, isActive: result.nso.isActive }
            : nso,
        ),
      );
      if ('revalidationFailed' in result) {
        setError(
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

  async function removeNso(nso: NsoDraftRow) {
    setError('');
    const saved = draftBaseline.find((item) => item.id === nso.id);
    if (saved && saved.isActive !== nso.isActive) {
      setError('Revert the status change before removing this NSO.');
      return;
    }
    if (saved) {
      setIsBusy(true);
      try {
        const result = await checkNsoRemoval(gameId, nso.id);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        if (result.blocked) {
          setBlockedNso(nso);
          return;
        }
      } catch (error) {
        console.error('Failed to check NSO removal:', error);
        setError(
          'Could not check whether this NSO can be removed. Please try again.',
        );
        return;
      } finally {
        setIsBusy(false);
      }
    }
    setDraftRows((previous) => previous.filter((item) => item.id !== nso.id));
  }

  function changeStatus(nso: NsoDraftRow) {
    setDraftRows((previous) =>
      previous.map((item) =>
        item.id === nso.id ? { ...item, isActive: !item.isActive } : item,
      ),
    );
    setError('');
  }

  async function save() {
    setIsBusy(true);
    setError('');
    setCleanupError(false);
    try {
      await draft.flush(draftValue);
      const result = await saveParticipatingNsos(
        gameId,
        getMembershipChanges(draftBaseline, draftRows),
      );
      if (!result.ok) {
        const blocked = draftBaseline.find(
          (nso) => nso.id === result.blockedNsoId,
        );
        if (blocked) {
          setDraftRows((previous) =>
            previous.some((nso) => nso.id === blocked.id)
              ? previous
              : [...previous, { ...blocked }],
          );
          setBlockedNso(blocked);
        } else {
          if (result.conflict) setConflict(true);
          setError(result.error);
        }
        return;
      }
      try {
        await draft.clear('committed', {
          savedNsos: result.nsos,
          draftNsos: copyNsos(result.nsos),
        });
        setViewMode('view');
      } catch (error) {
        console.error('Failed to clear participating NSOs draft:', error);
        setCleanupError(true);
        setError(
          'Changes were saved, but the draft could not be removed. Discard the draft before leaving.',
        );
        setViewMode('edit');
      }
      setCommittedNsos(result.nsos);
      setDraftBaseline(result.nsos);
      setDraftRows(copyNsos(result.nsos));
      if ('catalog' in result) {
        setNsoCatalog(result.catalog);
        router.refresh();
      } else {
        setRequiresReload(true);
        setError((current) =>
          current
            ? `${current} The NSO catalog could not be refreshed; reload this page before continuing.`
            : 'Changes were saved, but the NSO catalog could not be refreshed. Reload this page before continuing.',
        );
      }
    } catch (error) {
      console.error('Failed to save participating NSOs:', error);
      setError(
        'Could not save participating NSOs. Your edits are still on this page; please try again.',
      );
    } finally {
      setIsBusy(false);
    }
  }

  const draftIds = new Set(draftRows.map((nso) => nso.id.toLowerCase()));
  return {
    draftRows,
    draftBaseline,
    nsoCatalog,
    reactivationBlockedIds: new Set(
      [...committedNsos, ...draftBaseline, ...draftRows].map((nso) =>
        nso.id.toLowerCase(),
      ),
    ),
    selectableNsos: nsoCatalog.filter(
      (nso) => nso.isActive && !draftIds.has(nso.id.toLowerCase()),
    ),
    viewMode,
    setViewMode,
    isAddOpen,
    setIsAddOpen,
    blockedNso,
    closeBlockedDialog: () => setBlockedNso(null),
    error,
    isBusy,
    conflict,
    requiresReload,
    draftIssue,
    isDirty: !sameNsos(draftRows, draftBaseline),
    hasDraft: draftIssue !== null || draft.hasPersistedDraft,
    statusMessage,
    addNsos,
    createNso,
    updateSeasonTags,
    reactivateCatalogNso,
    removeNso,
    changeStatus,
    discardDraft,
    save,
  };
}
