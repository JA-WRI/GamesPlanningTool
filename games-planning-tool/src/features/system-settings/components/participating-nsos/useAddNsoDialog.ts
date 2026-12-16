// AI contribution: above 50% AI-generated
import { useState } from 'react';
import type {
  NewNso,
  NsoDraftRow,
  ParticipatingNso,
  Season,
} from '../../participating-nsos-types';
import { PARTICIPATING_NSO_SEASONS } from '../../participating-nsos-constants';
import { sameNsoName } from '../../lib/participatingNsosLogic';

export type AddNsoDialogProps = {
  open: boolean;
  catalog: ParticipatingNso[];
  selectable: ParticipatingNso[];
  draft: NsoDraftRow[];
  reactivationBlockedIds: Set<string>;
  onClose: () => void;
  onSelect: (nsos: ParticipatingNso[]) => void;
  onCreate: (nso: NewNso) => void;
  onReactivate: (
    nsoId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onUpdateSeasons: (
    nsoId: string,
    previousSeasons: Season[],
    seasons: Season[],
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
};

export function toggleSeason(
  current: Season[],
  season: Season,
  checked: boolean,
): Season[] {
  if (checked) {
    return PARTICIPATING_NSO_SEASONS.filter(
      (option) => option === season || current.includes(option),
    );
  }
  return current.filter((value) => value !== season);
}

function useSelection(selectable: ParticipatingNso[], draft: NsoDraftRow[]) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  function toggleSelection(id: string, checked: boolean) {
    setSelectedIds((previous) => {
      if (checked) return previous.includes(id) ? previous : [...previous, id];
      return previous.filter((selectedId) => selectedId !== id);
    });
  }
  function selectSeason(season: Season) {
    setSelectedIds((previous) => {
      const ids = new Set(previous);
      for (const nso of selectable) {
        if (nso.seasons.includes(season)) ids.add(nso.id);
      }
      return [...ids];
    });
  }
  function selectedNsos() {
    const selectableById = new Map(
      selectable.map((nso) => [nso.id.toLowerCase(), nso]),
    );
    const draftIds = new Set(draft.map((nso) => nso.id.toLowerCase()));
    const ids = new Set<string>();
    return selectedIds.flatMap((id) => {
      const normalizedId = id.toLowerCase();
      const nso = selectableById.get(normalizedId);
      if (!nso || draftIds.has(normalizedId) || ids.has(normalizedId))
        return [];
      ids.add(normalizedId);
      return [nso];
    });
  }
  return {
    search,
    setSearch,
    selectedIds,
    setSelectedIds,
    toggleSelection,
    selectSeason,
    selectedNsos,
  };
}

function getCreationError(
  name: string,
  sport: string,
  catalog: ParticipatingNso[],
  draft: NsoDraftRow[],
) {
  if (!name || !sport) return 'Enter an NSO name and sport.';
  const identity = { name };
  const matches = catalog.filter((nso) => sameNsoName(nso, identity));
  const draftMatch = draft.some((nso) => sameNsoName(nso, identity));
  const newDraftMatch = draft.some(
    (nso) => nso.isNew && sameNsoName(nso, identity),
  );
  if (
    matches.length > 0 &&
    matches.every((nso) => !nso.isActive) &&
    !newDraftMatch
  ) {
    return 'This NSO already exists but is inactive. It must be reactivated before it can be added.';
  }
  if (matches.length > 0 || draftMatch)
    return 'An NSO with this name already exists.';
  return '';
}

function useCreation({ catalog, draft, onCreate }: AddNsoDialogProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [sport, setSport] = useState('');
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [error, setError] = useState('');
  function reset() {
    setCreating(false);
    setName('');
    setSport('');
    setSeasons([]);
    setError('');
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedSport = sport.trim();
    const message = getCreationError(trimmedName, trimmedSport, catalog, draft);
    if (message) {
      setError(message);
      return;
    }
    onCreate({ name: trimmedName, sport: trimmedSport, seasons });
    reset();
  }
  return {
    creating,
    setCreating,
    name,
    setName,
    sport,
    setSport,
    seasons,
    setSeasons,
    error,
    setError,
    reset,
    submit,
  };
}

function useSeasonEditor(
  onUpdateSeasons: AddNsoDialogProps['onUpdateSeasons'],
) {
  const [editingNso, setEditingNso] = useState<ParticipatingNso | null>(null);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  function openEditor(nso: ParticipatingNso) {
    setEditingNso(nso);
    setSeasons([...nso.seasons]);
    setError('');
  }
  function cancel() {
    setEditingNso(null);
    setSeasons([]);
    setError('');
  }
  async function save() {
    if (!editingNso) return;
    setIsSaving(true);
    setError('');
    try {
      const result = await onUpdateSeasons(
        editingNso.id,
        editingNso.seasons,
        seasons,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      cancel();
    } catch (saveError) {
      console.error('Failed to save NSO season tags:', saveError);
      setError('Could not save season tags. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }
  return {
    editingNso,
    seasons,
    setSeasons,
    isSaving,
    error,
    openEditor,
    cancel,
    save,
  };
}

export function useAddNsoDialog(props: AddNsoDialogProps) {
  const selection = useSelection(props.selectable, props.draft);
  const creation = useCreation(props);
  const editor = useSeasonEditor(props.onUpdateSeasons);
  function close() {
    selection.setSearch('');
    selection.setSelectedIds([]);
    creation.reset();
    editor.cancel();
    props.onClose();
  }
  function confirmSelection() {
    props.onSelect(selection.selectedNsos());
    close();
  }
  return { selection, creation, editor, close, confirmSelection };
}

export type AddNsoDialogState = ReturnType<typeof useAddNsoDialog>;
