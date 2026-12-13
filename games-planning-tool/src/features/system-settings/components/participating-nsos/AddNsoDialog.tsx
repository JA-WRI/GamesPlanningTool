// AI contribution: under 50% AI-generated
'use client';

import { useEffect, useState } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import SearchBar from '@/components/commons/SearchBar';
import type { NewNso, ParticipatingNso } from '../../participating-nsos-types';
import { filterNsos, sameNsoIdentity } from '../../lib/participatingNsosLogic';
import {
  MAX_NSO_NAME_LENGTH,
  MAX_NSO_SPORT_LENGTH,
} from '../../participating-nsos-constants';

export default function AddNsoDialog({
  open,
  catalog,
  selectable,
  draft,
  onClose,
  onSelect,
  onCreate,
}: {
  open: boolean;
  catalog: ParticipatingNso[];
  selectable: ParticipatingNso[];
  draft: ParticipatingNso[];
  onClose: () => void;
  onSelect: (nsos: ParticipatingNso[]) => void;
  onCreate: (nso: NewNso) => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [sport, setSport] = useState('');
  const [error, setError] = useState('');
  const draftIds = new Set(draft.map((nso) => nso.id));
  const options = filterNsos(selectable, search);

  useEffect(() => {
    if (open) return;
    setSearch('');
    setSelectedIds([]);
    setCreating(false);
    setName('');
    setSport('');
    setError('');
  }, [open]);

  function close() {
    setSearch('');
    setSelectedIds([]);
    setCreating(false);
    setName('');
    setSport('');
    setError('');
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
    const identity = { name: trimmedName, sport: trimmedSport };
    const catalogMatches = catalog.filter((nso) =>
      sameNsoIdentity(nso, identity),
    );
    const draftMatch = draft.some((nso) => sameNsoIdentity(nso, identity));
    if (
      catalogMatches.length > 0 &&
      catalogMatches.every((nso) => !nso.isActive) &&
      !draftMatch
    ) {
      setError(
        'This NSO already exists but is inactive. It must be reactivated before it can be added.',
      );
      return;
    }
    if (catalogMatches.length > 0 || draftMatch) {
      setError('An NSO with this name and sport already exists.');
      return;
    }
    onCreate({ name: trimmedName, sport: trimmedSport });
    setCreating(false);
    setName('');
    setSport('');
    setError('');
  }

  function toggleSelection(id: string, checked: boolean) {
    setSelectedIds((previous) => {
      if (checked) return previous.includes(id) ? previous : [...previous, id];
      return previous.filter((selectedId) => selectedId !== id);
    });
  }

  function confirmSelection() {
    const selectableById = new Map(selectable.map((nso) => [nso.id, nso]));
    const ids = new Set<string>();
    const selected = selectedIds.flatMap((id) => {
      const nso = selectableById.get(id);
      if (!nso || draftIds.has(id) || ids.has(id)) return [];
      ids.add(id);
      return [nso];
    });
    onSelect(selected);
    close();
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="sm"
      aria-labelledby="add-nso-title"
    >
      <DialogTitle id="add-nso-title">Add NSO to Game</DialogTitle>
      <DialogContent>
        {!creating ? (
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
            <div className="max-h-64 overflow-auto rounded-md border border-black/15">
              {options.map((nso) => (
                <label
                  key={nso.id}
                  className="grid w-full cursor-pointer grid-cols-[auto_1fr_1fr] items-center gap-3 border-b border-black/10 px-4 py-3 text-left text-sm hover:bg-black/5"
                >
                  <Checkbox
                    checked={selectedIds.includes(nso.id)}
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
                  <span>{nso.name}</span>
                  <span className="text-muted">{nso.sport}</span>
                </label>
              ))}
              {options.length === 0 && (
                <p className="text-muted p-4 text-sm">
                  No available NSOs match your search.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="text-burgundy text-sm font-medium underline"
            >
              Create new NSO
            </button>
          </div>
        ) : (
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
            {error && (
              <p role="alert" className="text-error text-sm">
                {error}
              </p>
            )}
            <p className="text-muted text-sm">
              The NSO will be created when you save your changes.
            </p>
          </form>
        )}
      </DialogContent>
      <DialogActions>
        <Button
          onClick={
            creating
              ? () => {
                  setCreating(false);
                  setError('');
                }
              : close
          }
        >
          {creating ? 'Back' : 'Cancel'}
        </Button>
        {!creating && (
          <Button
            onClick={confirmSelection}
            disabled={selectedIds.length === 0}
          >
            Add {selectedIds.length} to draft
          </Button>
        )}
        {creating && (
          <Button type="submit" form="create-nso-form">
            Add to draft
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
