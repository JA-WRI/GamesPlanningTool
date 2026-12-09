// AI contribution: under 50% AI-generated
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { Trash2 } from 'lucide-react';
import SearchBar from '@/components/commons/SearchBar';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import {
  checkNsoRemoval,
  saveParticipatingNsos,
} from '../../actions/participatingNsos';
import type { NewNso, ParticipatingNso } from '../../participating-nsos-types';
import AddNsoDialog from './AddNsoDialog';

type Nso = ParticipatingNso & { isNew?: boolean };

function copyNsos(nsos: Nso[]) {
  return nsos.map((nso) => ({ ...nso }));
}

function sameNsos(left: Nso[], right: Nso[]) {
  const savedById = new Map(right.map((nso) => [nso.id, nso]));
  return (
    left.length === right.length &&
    left.every((nso) => {
      const saved = savedById.get(nso.id);
      return (
        saved !== undefined &&
        nso.id === saved.id &&
        nso.name === saved.name &&
        nso.sport === saved.sport &&
        nso.isActive === saved.isActive
      );
    })
  );
}

export default function ParticipatingNsos({
  gameId,
  gameName,
  initialNsos,
  initialAvailableNsos,
}: {
  gameId: number;
  gameName: string;
  initialNsos: Nso[];
  initialAvailableNsos: ParticipatingNso[];
}) {
  const router = useRouter();
  const [savedNsos, setSavedNsos] = useState(initialNsos);
  const [draftNsos, setDraftNsos] = useState(() => copyNsos(initialNsos));
  const [availableNsos, setAvailableNsos] = useState(initialAvailableNsos);
  const [isEditing, setIsEditing] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [blockedNso, setBlockedNso] = useState<Nso | null>(null);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const isDirty = !sameNsos(draftNsos, savedNsos);
  const query = search.trim().toLowerCase();
  const currentNsos = isEditing ? draftNsos : savedNsos;
  const visibleNsos = currentNsos.filter(
    (nso) =>
      nso.name.toLowerCase().includes(query) ||
      nso.sport.toLowerCase().includes(query),
  );

  function discardDraft() {
    setDraftNsos(copyNsos(savedNsos));
    setIsEditing(false);
    setIsPreview(false);
    setError('');
    setAddOpen(false);
    setBlockedNso(null);
  }

  function addNso(nso: Nso) {
    setDraftNsos((previous) =>
      previous.some((item) => item.id === nso.id)
        ? previous
        : [...previous, nso],
    );
    setError('');
  }

  function createNso(nso: NewNso) {
    addNso({ ...nso, id: crypto.randomUUID(), isActive: true, isNew: true });
  }

  async function removeNso(nso: Nso) {
    setError('');
    if (savedNsos.some((saved) => saved.id === nso.id)) {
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
    setDraftNsos((previous) => previous.filter((item) => item.id !== nso.id));
  }

  async function save() {
    setIsBusy(true);
    setError('');
    try {
      const result = await saveParticipatingNsos(gameId, {
        originalIds: savedNsos.map((nso) => nso.id),
        existingIds: draftNsos.filter((nso) => !nso.isNew).map((nso) => nso.id),
        newNsos: draftNsos
          .filter((nso) => nso.isNew)
          .map(({ name, sport }) => ({ name, sport })),
      });
      if (!result.ok) {
        const blocked = savedNsos.find((nso) => nso.id === result.blockedNsoId);
        if (blocked) setBlockedNso(blocked);
        else setError(result.error);
        return;
      }
      setSavedNsos(result.nsos);
      setDraftNsos(copyNsos(result.nsos));
      setAvailableNsos(result.available);
      setIsEditing(false);
      setIsPreview(false);
      router.refresh();
    } catch (error) {
      console.error('Failed to save participating NSOs:', error);
      setError(
        'Could not save participating NSOs. Your draft has been kept; please try again.',
      );
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <SettingsSectionCard
      title="Participating NSOs"
      isDirty={isDirty}
      onCancel={discardDraft}
      showFooter={false}
      headerActions={
        <NsoActions
          isEditing={isEditing}
          isPreview={isPreview}
          onEdit={() => setIsEditing(true)}
          onPreview={setIsPreview}
          onDiscard={discardDraft}
          onSave={save}
          isDirty={isDirty}
          isBusy={isBusy}
        />
      }
    >
      <div className="space-y-4">
        <label className="block max-w-lg">
          <span className="sr-only">Search NSOs by name or sport</span>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by name or sport..."
            clearable
          />
        </label>
        {error && (
          <p role="alert" className="text-error text-sm">
            {error}
          </p>
        )}
        <NsoTable
          nsos={visibleNsos}
          hasParticipants={currentNsos.length > 0}
          canEdit={isEditing && !isPreview}
          isBusy={isBusy}
          onRemove={removeNso}
        />
        {isEditing && !isPreview && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setAddOpen(true)}
            className="rounded-md bg-burgundy px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            + Add NSO
          </button>
        )}
      </div>
      <AddNsoDialog
        open={addOpen}
        available={availableNsos}
        draft={draftNsos}
        onClose={() => setAddOpen(false)}
        onSelect={addNso}
        onCreate={createNso}
      />
      <Dialog
        open={blockedNso !== null}
        onClose={() => setBlockedNso(null)}
        aria-labelledby="cannot-remove-nso"
      >
        <DialogTitle id="cannot-remove-nso">Cannot Remove NSO</DialogTitle>
        <DialogContent>
          {blockedNso?.name} could not be removed from {gameName} because it
          already has planning data for this Game.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBlockedNso(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </SettingsSectionCard>
  );
}

function NsoActions({
  isEditing,
  isPreview,
  onEdit,
  onPreview,
  onDiscard,
  onSave,
  isDirty,
  isBusy,
}: {
  isEditing: boolean;
  isPreview: boolean;
  onEdit: () => void;
  onPreview: (preview: boolean) => void;
  onDiscard: () => void;
  onSave: () => void;
  isDirty: boolean;
  isBusy: boolean;
}) {
  const buttonClass =
    'rounded-md px-4 py-2 text-sm font-medium transition-colors';

  return isEditing ? (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onDiscard}
        disabled={isBusy}
        className={`${buttonClass} border border-gray-300 hover:bg-gray-50`}
      >
        Discard Draft
      </button>
      <div className="flex rounded-full bg-gray-100 p-1">
        {[false, true].map((preview) => (
          <button
            key={String(preview)}
            type="button"
            aria-pressed={isPreview === preview}
            onClick={() => onPreview(preview)}
            disabled={isBusy}
            className={`${buttonClass} ${isPreview === preview ? 'bg-burgundy text-white' : 'text-gray-700'}`}
          >
            {preview ? 'Preview' : 'Edit View'}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onSave}
        disabled={!isDirty || isBusy}
        className={`${buttonClass} bg-burgundy text-white disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {isBusy ? 'Please wait...' : 'Save Changes'}
      </button>
    </div>
  ) : (
    <button
      type="button"
      onClick={onEdit}
      className={`${buttonClass} bg-gray-200 text-gray-700 hover:bg-gray-300`}
    >
      Edit
    </button>
  );
}

function NsoTable({
  nsos,
  hasParticipants,
  canEdit,
  isBusy,
  onRemove,
}: {
  nsos: Nso[];
  hasParticipants: boolean;
  canEdit: boolean;
  isBusy: boolean;
  onRemove: (nso: Nso) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-black/15">
      <table className="w-full text-left text-sm">
        <thead className="bg-black/5">
          <tr>
            <th scope="col" className="px-4 py-3">
              NSO Name
            </th>
            <th scope="col" className="px-4 py-3">
              Sport
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            {canEdit && (
              <th scope="col" className="px-4 py-3">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {nsos.map((nso) => (
            <tr key={nso.id} className="border-t border-black/15">
              <td className="px-4 py-3">{nso.name}</td>
              <td className="px-4 py-3">{nso.sport}</td>
              <td className="px-4 py-3">
                <span
                  className={`inline-block rounded px-3 py-1 text-xs ${nso.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}
                >
                  {nso.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
              {canEdit && (
                <td className="px-4 py-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onRemove(nso)}
                    aria-label={`Remove ${nso.name}`}
                    className="text-error disabled:opacity-50"
                  >
                    <Trash2 size={18} aria-hidden />
                  </button>
                </td>
              )}
            </tr>
          ))}
          {nsos.length === 0 && (
            <tr>
              <td
                colSpan={canEdit ? 4 : 3}
                className="text-muted px-4 py-6 text-center"
              >
                {hasParticipants
                  ? 'No NSOs match your search.'
                  : 'No NSOs participate in this Game yet.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
