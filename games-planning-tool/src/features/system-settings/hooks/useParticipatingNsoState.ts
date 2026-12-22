// AI contribution: under 50% AI-generated
'use client';

import { useMemo, useState } from 'react';
import { useDraftAutosave } from '@/hooks/useDraftAutosave';
import {
  copyNsos,
  hasDraftConflict,
  restoreDraftSeasons,
} from '../lib/participatingNsosLogic';
import type {
  NsoDraftRow,
  NsoViewMode,
  ParticipatingNso,
  ParticipatingNsosDraft,
} from '../participating-nsos-types';

export type ParticipatingNsoOptions = {
  gameId: number;
  initialNsos: ParticipatingNso[];
  initialNsoCatalog: ParticipatingNso[];
  initialDraft: ParticipatingNsosDraft | null;
  initialDraftIssue?: 'malformed' | 'unsupported' | null;
  draftKey: string;
};

export function useNsoData({
  initialNsos,
  initialNsoCatalog,
  initialDraft,
}: ParticipatingNsoOptions) {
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
  return {
    committedNsos,
    setCommittedNsos,
    draftBaseline,
    setDraftBaseline,
    draftRows,
    setDraftRows,
    nsoCatalog,
    setNsoCatalog,
  };
}

export function useNsoUi({
  initialNsos,
  initialDraft,
  initialDraftIssue,
}: ParticipatingNsoOptions) {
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
  return {
    viewMode,
    setViewMode,
    isAddOpen,
    setIsAddOpen,
    blockedNso,
    setBlockedNso,
    error,
    setError,
    isBusy,
    setIsBusy,
    cleanupError,
    setCleanupError,
    conflict,
    setConflict,
    requiresReload,
    setRequiresReload,
    draftIssue,
    setDraftIssue,
  };
}

export function useNsoAutosave(
  options: ParticipatingNsoOptions,
  data: NsoData,
  ui: NsoUi,
) {
  const draftValue = useMemo(
    () => ({ savedNsos: data.draftBaseline, draftNsos: data.draftRows }),
    [data.draftBaseline, data.draftRows],
  );
  const draft = useDraftAutosave({
    draftKey: options.draftKey,
    value: draftValue,
    enabled: ui.viewMode !== 'view',
    initiallyRestored: options.initialDraft !== null,
  });
  return { draftValue, draft };
}

export type NsoData = ReturnType<typeof useNsoData>;
export type NsoUi = ReturnType<typeof useNsoUi>;
export type NsoAutosave = ReturnType<typeof useNsoAutosave>;
