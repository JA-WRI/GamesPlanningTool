// AI Contribution: under 50% AI-Generated
'use client';

import { useRouter } from 'next/navigation';
import { getDraftStatusMessage } from '@/hooks/useDraftAutosave';
import { sameNsos } from '../lib/participatingNsosLogic';
import type {
  NewNso,
  NsoDraftRow,
  ParticipatingNso,
} from '../participating-nsos-types';
import {
  useNsoAutosave,
  useNsoData,
  useNsoUi,
} from './useParticipatingNsoState';
import type {
  NsoAutosave,
  NsoData,
  NsoUi,
  ParticipatingNsoOptions,
} from './useParticipatingNsoState';
import {
  addNsos,
  changeStatus,
  createNso,
  removeNso,
} from './participatingNsoDraftOperations';
import {
  reactivateCatalogNso,
  updateSeasonTags,
} from './participatingNsoCatalogOperations';
import { discardDraft, save } from './participatingNsoPersistence';

function getActions(
  gameId: number,
  data: NsoData,
  ui: NsoUi,
  autosave: NsoAutosave,
  refresh: () => void,
) {
  return {
    addNsos: (nsos: ParticipatingNso[]) => addNsos(data, ui, nsos),
    createNso: (nso: NewNso) => createNso(data, ui, nso),
    updateSeasonTags: (
      id: string,
      previous: ParticipatingNso['seasons'],
      seasons: ParticipatingNso['seasons'],
    ) => updateSeasonTags(data, id, previous, seasons),
    reactivateCatalogNso: (id: string) =>
      reactivateCatalogNso(gameId, data, ui, id),
    removeNso: (nso: NsoDraftRow) => removeNso(gameId, data, ui, nso),
    changeStatus: (nso: NsoDraftRow) => changeStatus(data, ui, nso),
    discardDraft: () => discardDraft(data, ui, autosave),
    save: () => save(gameId, data, ui, autosave, refresh),
  };
}

function getDraftSummary(data: NsoData, ui: NsoUi, { draft }: NsoAutosave) {
  const draftIds = new Set(data.draftRows.map((nso) => nso.id.toLowerCase()));
  return {
    reactivationBlockedIds: new Set(
      [...data.committedNsos, ...data.draftBaseline, ...data.draftRows].map(
        (nso) => nso.id.toLowerCase(),
      ),
    ),
    selectableNsos: data.nsoCatalog.filter(
      (nso) => nso.isActive && !draftIds.has(nso.id.toLowerCase()),
    ),
    isDirty: !sameNsos(data.draftRows, data.draftBaseline),
    hasDraft: ui.draftIssue !== null || draft.hasPersistedDraft,
    statusMessage:
      draft.status === 'error' && !ui.cleanupError
        ? 'Draft save failed'
        : getDraftStatusMessage({
            status: draft.status,
            isDraftSaving: draft.isSaving,
            isPending: draft.isPending,
            cleanupError: ui.cleanupError,
          }),
  };
}

export function useParticipatingNsos(options: ParticipatingNsoOptions) {
  const router = useRouter();
  const data = useNsoData(options);
  const ui = useNsoUi(options);
  const autosave = useNsoAutosave(options, data, ui);
  return {
    draftRows: data.draftRows,
    draftBaseline: data.draftBaseline,
    nsoCatalog: data.nsoCatalog,
    viewMode: ui.viewMode,
    setViewMode: ui.setViewMode,
    isAddOpen: ui.isAddOpen,
    setIsAddOpen: ui.setIsAddOpen,
    blockedNso: ui.blockedNso,
    closeBlockedDialog: () => ui.setBlockedNso(null),
    error: ui.error,
    isBusy: ui.isBusy,
    conflict: ui.conflict,
    requiresReload: ui.requiresReload,
    draftIssue: ui.draftIssue,
    ...getDraftSummary(data, ui, autosave),
    ...getActions(options.gameId, data, ui, autosave, () => router.refresh()),
  };
}
