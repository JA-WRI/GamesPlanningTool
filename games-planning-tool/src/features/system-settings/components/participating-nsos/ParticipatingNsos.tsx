// AI contribution: under 50% AI-generated
'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { Pencil, Trash2 } from 'lucide-react';
import SearchBar from '@/components/commons/SearchBar';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import {
  getDraftStatusMessage,
  useDraftAutosave,
} from '@/hooks/useDraftAutosave';
import {
  checkNsoRemoval,
  saveParticipatingNsos,
} from '../../actions/participatingNsos';
import type {
  NewNso,
  ParticipatingNso,
  NsoDraftRow,
  ParticipatingNsosDraft,
} from '../../participating-nsos-types';
import AddNsoDialog from './AddNsoDialog';

type Nso = NsoDraftRow;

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

function hasDraftConflict(
  draft: ParticipatingNsosDraft | null,
  current: Nso[],
) {
  if (!draft) return false;
  const currentById = new Map(current.map((nso) => [nso.id, nso]));
  if (
    currentById.size !== draft.savedNsos.length ||
    draft.savedNsos.some((nso) => !currentById.has(nso.id))
  )
    return true;
  return draft.savedNsos.some((saved) => {
    const changed = draft.draftNsos.find((nso) => nso.id === saved.id);
    return (
      changed &&
      changed.isActive !== saved.isActive &&
      currentById.get(saved.id)?.isActive !== saved.isActive
    );
  });
}

export default function ParticipatingNsos({
  gameId,
  gameName,
  initialNsos,
  initialAvailableNsos,
  initialDraft,
  draftKey,
}: {
  gameId: number;
  gameName: string;
  initialNsos: Nso[];
  initialAvailableNsos: ParticipatingNso[];
  initialDraft: ParticipatingNsosDraft | null;
  draftKey: string;
}) {
  const router = useRouter();
  const [persistedNsos, setPersistedNsos] = useState(initialNsos);
  const [savedNsos, setSavedNsos] = useState(
    initialDraft?.savedNsos ?? initialNsos,
  );
  const [draftNsos, setDraftNsos] = useState(() =>
    copyNsos(initialDraft?.draftNsos ?? initialNsos),
  );
  const [availableNsos, setAvailableNsos] = useState(initialAvailableNsos);
  const [isEditing, setIsEditing] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [blockedNso, setBlockedNso] = useState<Nso | null>(null);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [cleanupError, setCleanupError] = useState(false);
  const [conflict, setConflict] = useState(() =>
    hasDraftConflict(initialDraft, initialNsos),
  );
  const [requiresReload, setRequiresReload] = useState(false);
  const draftValue = useMemo(
    () => ({ savedNsos, draftNsos }),
    [savedNsos, draftNsos],
  );
  const draft = useDraftAutosave({
    draftKey,
    value: draftValue,
    enabled: isEditing,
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
  const isDirty = !sameNsos(draftNsos, savedNsos);
  const query = search.trim().toLowerCase();
  const currentNsos = draftNsos;
  const visibleNsos = currentNsos.filter(
    (nso) =>
      nso.name.toLowerCase().includes(query) ||
      nso.sport.toLowerCase().includes(query),
  );

  async function discardDraft() {
    setIsBusy(true);
    setError('');
    setCleanupError(false);
    draft.cancelPending();
    try {
      const baseline = {
        savedNsos: persistedNsos,
        draftNsos: copyNsos(persistedNsos),
      };
      await draft.clear('discarded', baseline);
      setSavedNsos(persistedNsos);
      setDraftNsos(baseline.draftNsos);
      setIsEditing(false);
      setIsPreview(false);
      setAddOpen(false);
      setBlockedNso(null);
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
    const saved = savedNsos.find((item) => item.id === nso.id);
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
    setDraftNsos((previous) => previous.filter((item) => item.id !== nso.id));
  }

  function changeStatus(nso: Nso) {
    setDraftNsos((previous) =>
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
      const result = await saveParticipatingNsos(gameId, {
        originalIds: savedNsos.map((nso) => nso.id),
        existingIds: draftNsos.filter((nso) => !nso.isNew).map((nso) => nso.id),
        newNsos: draftNsos
          .filter((nso) => nso.isNew)
          .map(({ name, sport }) => ({ name, sport })),
        statusChanges: savedNsos.flatMap((saved) => {
          const draft = draftNsos.find((nso) => nso.id === saved.id);
          return draft && draft.isActive !== saved.isActive
            ? [
                {
                  id: saved.id,
                  previousIsActive: saved.isActive,
                  isActive: draft.isActive,
                },
              ]
            : [];
        }),
      });
      if (!result.ok) {
        const blocked = savedNsos.find((nso) => nso.id === result.blockedNsoId);
        if (blocked) {
          setDraftNsos((previous) =>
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
        setIsEditing(false);
      } catch (error) {
        console.error('Failed to clear participating NSOs draft:', error);
        setCleanupError(true);
        setError(
          'Changes were saved, but the draft could not be removed. Discard the draft before leaving.',
        );
      }
      setPersistedNsos(result.nsos);
      setSavedNsos(result.nsos);
      setDraftNsos(copyNsos(result.nsos));
      setAvailableNsos(result.available);
      setIsPreview(false);
      router.refresh();
    } catch (error) {
      console.error('Failed to save participating NSOs:', error);
      setError(
        'Could not save participating NSOs. Your edits are still on this page; please try again.',
      );
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <SettingsSectionCard
      title="Participating NSOs"
      showFooter={false}
      headerActions={
        <NsoActions
          isEditing={isEditing}
          isPreview={isPreview}
          onEdit={() => setIsEditing(true)}
          onPreview={setIsPreview}
          onDiscard={discardDraft}
          onSave={save}
          isDirty={isDirty && !conflict}
          isBusy={isBusy || requiresReload}
          hasDraft={draft.hasPersistedDraft}
          statusMessage={statusMessage}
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
        {conflict && (
          <p role="alert" className="text-error text-sm">
            Participating NSOs or statuses changed since this draft was started.
            Your draft is preserved. To use the latest data, choose Discard
            Draft and then reload this page; this discards all pending changes.
          </p>
        )}
        {isEditing && !isPreview && (
          <p className="text-sm text-gray-600">
            NSO status changes apply across all Games. Save new memberships
            before changing their status.
          </p>
        )}
        <NsoTable
          nsos={visibleNsos}
          hasParticipants={currentNsos.length > 0}
          canEdit={isEditing && !isPreview}
          isBusy={isBusy}
          savedIds={new Set(savedNsos.map((nso) => nso.id))}
          onChangeStatus={changeStatus}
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
  hasDraft,
  statusMessage,
}: {
  isEditing: boolean;
  isPreview: boolean;
  onEdit: () => void;
  onPreview: (preview: boolean) => void;
  onDiscard: () => void;
  onSave: () => void;
  isDirty: boolean;
  isBusy: boolean;
  hasDraft: boolean;
  statusMessage?: string;
}) {
  const buttonClass =
    'rounded-md px-4 py-2 text-sm font-medium transition-colors';

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center gap-2">
        {isEditing ? (
          <>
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
          </>
        ) : (
          <>
            {hasDraft && (
              <button
                type="button"
                onClick={onDiscard}
                disabled={isBusy}
                className={`${buttonClass} inline-flex items-center gap-2 border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-70`}
              >
                <Trash2 size={16} aria-hidden />
                Discard Draft
              </button>
            )}
            <button
              type="button"
              onClick={onEdit}
              disabled={isBusy}
              className={`${buttonClass} bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-70`}
            >
              Edit
            </button>
          </>
        )}
      </div>
      {statusMessage && (
        <span
          role="status"
          aria-live="polite"
          className="text-right text-xs text-gray-600"
        >
          {statusMessage}
        </span>
      )}
    </div>
  );
}

function NsoTable({
  nsos,
  hasParticipants,
  canEdit,
  isBusy,
  savedIds,
  onChangeStatus,
  onRemove,
}: {
  nsos: Nso[];
  hasParticipants: boolean;
  canEdit: boolean;
  isBusy: boolean;
  savedIds: Set<string>;
  onChangeStatus: (nso: Nso) => void;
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
                {canEdit && (
                  <button
                    type="button"
                    disabled={isBusy || !savedIds.has(nso.id)}
                    onClick={() => onChangeStatus(nso)}
                    aria-label={`Change status of ${nso.name} (currently ${nso.isActive ? 'Active' : 'Inactive'})`}
                    title={
                      savedIds.has(nso.id)
                        ? 'Change status across all Games'
                        : 'Save this membership before changing its status'
                    }
                    className="ml-2 text-gray-600 disabled:opacity-50"
                  >
                    <Pencil size={16} aria-hidden />
                  </button>
                )}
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
