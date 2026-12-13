// AI contribution: over 50% AI-generated
'use client';

import { useState } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import SearchBar from '@/components/commons/SearchBar';
import type {
  NewNso,
  NsoDraftRow,
  ParticipatingNso,
  Season,
} from '../../participating-nsos-types';
import {
  MAX_NSO_NAME_LENGTH,
  MAX_NSO_SPORT_LENGTH,
  PARTICIPATING_NSO_SEASONS,
} from '../../participating-nsos-constants';
import { filterNsos, sameNsoName } from '../../lib/participatingNsosLogic';
import NsoSeasonTags from './NsoSeasonTags';
import ReactivateNsoButton from './ReactivateNsoButton';

export default function AddNsoDialog({
  open,
  catalog,
  selectable,
  draft,
  reactivationBlockedIds,
  onClose,
  onSelect,
  onCreate,
  onUpdateSeasons,
  onReactivate,
}: {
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
}) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [editingNso, setEditingNso] = useState<ParticipatingNso | null>(null);
  const [name, setName] = useState('');
  const [sport, setSport] = useState('');
  const [newSeasons, setNewSeasons] = useState<Season[]>([]);
  const [editingSeasons, setEditingSeasons] = useState<Season[]>([]);
  const [isSavingSeasons, setIsSavingSeasons] = useState(false);
  const [error, setError] = useState('');
  const [seasonError, setSeasonError] = useState('');
  const draftIds = new Set(draft.map((nso) => nso.id.toLowerCase()));
  const selectableIds = new Set(selectable.map((nso) => nso.id.toLowerCase()));
  const options = filterNsos(catalog, search);

  function close() {
    setSearch('');
    setSelectedIds([]);
    setCreating(false);
    setEditingNso(null);
    setName('');
    setSport('');
    setNewSeasons([]);
    setEditingSeasons([]);
    setError('');
    setSeasonError('');
    onClose();
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedSport = sport.trim();
    if (!trimmedName || !trimmedSport) {
      setError('Enter an NSO name and sport.');
      return;
    }
    const identity = { name: trimmedName };
    const catalogMatches = catalog.filter((nso) => sameNsoName(nso, identity));
    const draftMatch = draft.some((nso) => sameNsoName(nso, identity));
    const newDraftMatch = draft.some(
      (nso) => nso.isNew && sameNsoName(nso, identity),
    );
    if (
      catalogMatches.length > 0 &&
      catalogMatches.every((nso) => !nso.isActive) &&
      !newDraftMatch
    ) {
      setError(
        'This NSO already exists but is inactive. It must be reactivated before it can be added.',
      );
      return;
    }
    if (catalogMatches.length > 0 || draftMatch) {
      setError('An NSO with this name already exists.');
      return;
    }
    onCreate({
      name: trimmedName,
      sport: trimmedSport,
      seasons: newSeasons,
    });
    setCreating(false);
    setName('');
    setSport('');
    setNewSeasons([]);
    setError('');
  }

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

  function confirmSelection() {
    const selectableById = new Map(
      selectable.map((nso) => [nso.id.toLowerCase(), nso]),
    );
    const ids = new Set<string>();
    const selected = selectedIds.flatMap((id) => {
      const normalizedId = id.toLowerCase();
      const nso = selectableById.get(normalizedId);
      if (!nso || draftIds.has(normalizedId) || ids.has(normalizedId))
        return [];
      ids.add(normalizedId);
      return [nso];
    });
    onSelect(selected);
    close();
  }

  function openSeasonEditor(nso: ParticipatingNso) {
    setEditingNso(nso);
    setEditingSeasons([...nso.seasons]);
    setSeasonError('');
  }

  function cancelSeasonEditor() {
    setEditingNso(null);
    setEditingSeasons([]);
    setSeasonError('');
  }

  async function saveSeasonEditor() {
    if (!editingNso) return;
    setIsSavingSeasons(true);
    setSeasonError('');
    try {
      const result = await onUpdateSeasons(
        editingNso.id,
        editingNso.seasons,
        editingSeasons,
      );
      if (!result.ok) {
        setSeasonError(result.error);
        return;
      }
      cancelSeasonEditor();
    } catch (saveError) {
      console.error('Failed to save NSO season tags:', saveError);
      setSeasonError('Could not save season tags. Please try again.');
    } finally {
      setIsSavingSeasons(false);
    }
  }

  function toggleSeason(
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

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="sm"
      aria-labelledby="add-nso-title"
    >
      <DialogTitle id="add-nso-title">
        {editingNso ? 'Edit NSO Season Tags' : 'Add NSO to Game'}
      </DialogTitle>
      <DialogContent>
        {editingNso ? (
          <div className="space-y-4 pt-2">
            <p className="text-sm">
              Save Season Tags immediately saves classifications for{' '}
              {editingNso.name} across all Games. Discarding the Game membership
              draft will not undo these global changes.
            </p>
            <div className="flex flex-wrap gap-4">
              {PARTICIPATING_NSO_SEASONS.map((season) => (
                <label key={season} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={editingSeasons.includes(season)}
                    onChange={(event) =>
                      setEditingSeasons((current) =>
                        toggleSeason(current, season, event.target.checked),
                      )
                    }
                    slotProps={{
                      input: { 'aria-label': `${season} season` },
                    }}
                  />
                  {season}
                </label>
              ))}
            </div>
            {seasonError && (
              <p role="alert" className="text-error text-sm">
                {seasonError}
              </p>
            )}
          </div>
        ) : creating ? (
          <form
            id="create-nso-form"
            onSubmit={submit}
            className="space-y-4 pt-2"
          >
            <label className="block text-sm">
              NSO name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={MAX_NSO_NAME_LENGTH}
                required
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              Sport
              <input
                value={sport}
                onChange={(event) => setSport(event.target.value)}
                maxLength={MAX_NSO_SPORT_LENGTH}
                required
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
              />
            </label>
            <fieldset className="space-y-1">
              <legend className="text-sm font-medium">Season tags</legend>
              <div className="flex flex-wrap gap-4">
                {PARTICIPATING_NSO_SEASONS.map((season) => (
                  <label
                    key={season}
                    className="flex items-center gap-2 text-sm"
                  >
                    <Checkbox
                      checked={newSeasons.includes(season)}
                      onChange={(event) =>
                        setNewSeasons((current) =>
                          toggleSeason(current, season, event.target.checked),
                        )
                      }
                      slotProps={{
                        input: { 'aria-label': `${season} season` },
                      }}
                    />
                    {season}
                  </label>
                ))}
              </div>
            </fieldset>
            {error && (
              <p role="alert" className="text-error text-sm">
                {error}
              </p>
            )}
            <p className="text-muted text-sm">
              The NSO and its season tags will be saved when you save your
              changes.
            </p>
          </form>
        ) : (
          <div className="space-y-4 pt-2">
            <label className="block">
              <span className="sr-only">
                Search available NSOs by name or sport
              </span>
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search by name or sport..."
                clearable
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {PARTICIPATING_NSO_SEASONS.map((season) => (
                <Button
                  key={season}
                  size="small"
                  onClick={() => selectSeason(season)}
                >
                  Select all {season}
                </Button>
              ))}
              <Button
                size="small"
                onClick={() => setSelectedIds([])}
                disabled={selectedIds.length === 0}
              >
                Clear selection
              </Button>
            </div>
            <div className="text-muted text-sm" aria-live="polite">
              {selectedIds.length} selected
            </div>
            <div className="max-h-64 overflow-auto rounded-md border border-black/15">
              {options.map((nso) => {
                const normalizedId = nso.id.toLowerCase();
                const canSelect = selectableIds.has(normalizedId);
                return (
                  <div
                    key={nso.id}
                    className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-black/10 px-4 py-3 text-sm hover:bg-black/5"
                  >
                    <Checkbox
                      checked={selectedIds.includes(nso.id)}
                      disabled={!canSelect}
                      onChange={(event) =>
                        toggleSelection(nso.id, event.target.checked)
                      }
                      slotProps={{
                        input: {
                          'aria-label': `Select ${nso.name}, ${nso.sport}`,
                        },
                      }}
                      size="small"
                    />
                    <div className="min-w-0">
                      <p>{nso.name}</p>
                      <p className="text-muted">{nso.sport}</p>
                      <div className="mt-1">
                        <NsoSeasonTags seasons={nso.seasons} />
                      </div>
                      {!nso.isActive && (
                        <p className="text-muted mt-1 text-xs">Inactive</p>
                      )}
                      {draftIds.has(normalizedId) && (
                        <p className="text-muted mt-1 text-xs">
                          Already participating
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end">
                      {!nso.isActive &&
                        !reactivationBlockedIds.has(normalizedId) && (
                          <ReactivateNsoButton
                            nso={nso}
                            onReactivate={onReactivate}
                          />
                        )}
                      <Button
                        size="small"
                        onClick={() => openSeasonEditor(nso)}
                        aria-label={`Edit season tags for ${nso.name}`}
                      >
                        Edit tags
                      </Button>
                    </div>
                  </div>
                );
              })}
              {options.length === 0 && (
                <p className="text-muted p-4 text-sm">
                  No NSOs match your search.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setCreating(true);
                setError('');
              }}
              className="text-burgundy text-sm font-medium underline"
            >
              Create new NSO
            </button>
          </div>
        )}
      </DialogContent>
      <DialogActions>
        {editingNso ? (
          <>
            <Button onClick={cancelSeasonEditor} disabled={isSavingSeasons}>
              Cancel
            </Button>
            <Button
              onClick={() => void saveSeasonEditor()}
              disabled={isSavingSeasons}
            >
              Save Season Tags
            </Button>
          </>
        ) : creating ? (
          <>
            <Button
              onClick={() => {
                setCreating(false);
                setName('');
                setSport('');
                setNewSeasons([]);
                setError('');
              }}
            >
              Back
            </Button>
            <Button type="submit" form="create-nso-form">
              Add to draft
            </Button>
          </>
        ) : (
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              onClick={confirmSelection}
              disabled={selectedIds.length === 0}
            >
              Add {selectedIds.length} to draft
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
