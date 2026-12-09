// AI contribution: under 50% AI-generated
'use client';

import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import SearchBar from '@/components/commons/SearchBar';
import type { NewNso, ParticipatingNso } from '../../participating-nsos-types';

export default function AddNsoDialog({
  open,
  available,
  draft,
  onClose,
  onSelect,
  onCreate,
}: {
  open: boolean;
  available: ParticipatingNso[];
  draft: ParticipatingNso[];
  onClose: () => void;
  onSelect: (nso: ParticipatingNso) => void;
  onCreate: (nso: NewNso) => void;
}) {
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [sport, setSport] = useState('');
  const [error, setError] = useState('');
  const selectedIds = new Set(draft.map((nso) => nso.id));
  const query = search.trim().toLowerCase();
  const options = available.filter(
    (nso) =>
      nso.isActive &&
      !selectedIds.has(nso.id) &&
      (nso.name.toLowerCase().includes(query) ||
        nso.sport.toLowerCase().includes(query)),
  );

  function close() {
    setSearch('');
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
    if (
      [...available, ...draft].some(
        (nso) =>
          nso.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
          nso.sport.trim().toLowerCase() === trimmedSport.toLowerCase(),
      )
    ) {
      setError('An NSO with this name and sport already exists.');
      return;
    }
    onCreate({ name: trimmedName, sport: trimmedSport });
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
                <button
                  key={nso.id}
                  type="button"
                  onClick={() => {
                    onSelect(nso);
                    close();
                  }}
                  className="grid w-full grid-cols-2 gap-3 border-b border-black/10 px-4 py-3 text-left text-sm hover:bg-black/5"
                >
                  <span>{nso.name}</span>
                  <span className="text-muted">{nso.sport}</span>
                </button>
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
                maxLength={255}
                required
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              Sport
              <input
                value={sport}
                onChange={(event) => setSport(event.target.value)}
                maxLength={255}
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
        {creating && (
          <Button type="submit" form="create-nso-form">
            Add to draft
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
