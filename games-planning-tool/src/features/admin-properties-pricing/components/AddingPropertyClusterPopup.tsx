//50% or more AI generated
'use client';

import { useState } from 'react';
import FormModal, { inputClass } from '@/components/commons/PopForm';
import { createCluster } from '@/features/admin-properties-pricing/actions/createCluster';
import {
  createOccupancyType,
  type OccupancyTypeOption,
} from '@/features/admin-properties-pricing/actions/createOccupancyType';
import { updateOccupancyType } from '@/features/admin-properties-pricing/actions/updateOccupancyType';

// Focuses an input when it appears after a user action.
const focusOnMount = (el: HTMLInputElement | null) => {
  el?.focus();
};

export default function NewClusterModal({
  open,
  onClose,
  gameId,
  occupancyTypes,
}: {
  open: boolean;
  onClose: () => void;
  gameId: number;
  occupancyTypes: OccupancyTypeOption[];
}) {
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [created, setCreated] = useState<OccupancyTypeOption[]>([]);

  const [showAdd, setShowAdd] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newCapacity, setNewCapacity] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [labelOverrides, setLabelOverrides] = useState<Record<string, string>>(
    {},
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  const allTypes = [
    ...occupancyTypes,
    ...created.filter((c) => !occupancyTypes.some((t) => t.id === c.id)),
  ].map((t) => ({ ...t, label: labelOverrides[t.id] ?? t.label }));

  const closeAddForm = () => {
    setShowAdd(false);
    setNewLabel('');
    setNewCapacity('');
    setAddError(null);
  };

  const reset = () => {
    setName('');
    setSelectedIds([]);
    setCreated([]);
    setLabelOverrides({});
    setEditingId(null);
    closeAddForm();
  };

  const toggle = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const handleAdd = async () => {
    setAddError(null);
    setIsAdding(true);
    try {
      const result = await createOccupancyType({
        label: newLabel,
        capacity: Number(newCapacity),
      });
      if (result.ok) {
        setCreated((prev) => [...prev, result.occupancyType]);
        setSelectedIds((prev) => [...prev, result.occupancyType.id]);
        closeAddForm();
      } else {
        setAddError(result.error);
      }
    } catch (err) {
      console.error('createOccupancyType failed:', err);
      setAddError('Could not add the occupancy type.');
    } finally {
      setIsAdding(false);
    }
  };

  const onAddKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!isAdding) void handleAdd();
    }
  };

  const startEdit = (t: OccupancyTypeOption) => {
    setAddError(null);
    setEditingId(t.id);
    setEditLabel(t.label);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setAddError(null);
    setIsRenaming(true);
    try {
      const result = await updateOccupancyType({
        id: editingId,
        label: editLabel,
      });
      if (result.ok) {
        setLabelOverrides((prev) => ({
          ...prev,
          [result.occupancyType.id]: result.occupancyType.label,
        }));
        setEditingId(null);
      } else {
        setAddError(result.error);
      }
    } catch (err) {
      console.error('updateOccupancyType failed:', err);
      setAddError('Could not rename the occupancy type.');
    } finally {
      setIsRenaming(false);
    }
  };

  const onEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!isRenaming) void saveEdit();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      setEditingId(null);
    }
  };

  return (
    <FormModal
      open={open}
      onClose={onClose}
      onReset={reset}
      title="Cluster Detail"
      onSubmit={() =>
        createCluster({ gameId, name, occupancyTypeIds: selectedIds })
      }
    >
      {({ isPending }) => (
        <>
          <div>
            <label htmlFor="cluster-name" className="sr-only">
              Cluster name
            </label>
            <input
              id="cluster-name"
              required
              ref={focusOnMount}
              className={inputClass}
              placeholder="Cluster Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isPending}
            />
          </div>

          <div>
            <p className="mb-2 text-sm text-gray-900">Select Occupancy Type</p>
            <div className="flex flex-wrap items-center gap-2">
              {allTypes.map((t) => {
                if (editingId === t.id) {
                  return (
                    <span key={t.id} className="flex items-center gap-1">
                      <input
                        ref={focusOnMount}
                        aria-label="Occupancy type name"
                        className={`${inputClass} !w-32 !py-1.5`}
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        onKeyDown={onEditKeyDown}
                        disabled={isRenaming}
                      />
                      <button
                        type="button"
                        onClick={saveEdit}
                        disabled={isRenaming}
                        className="px-1 text-sm text-[#B5650D] hover:underline disabled:opacity-60"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel rename"
                        onClick={() => setEditingId(null)}
                        disabled={isRenaming}
                        className="px-1 text-gray-500 hover:text-gray-800"
                      >
                        ✕
                      </button>
                    </span>
                  );
                }

                const selected = selectedIds.includes(t.id);
                return (
                  <span key={t.id} className="flex items-center">
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggle(t.id)}
                      disabled={isPending}
                      className={`rounded-md border px-3 py-1.5 text-sm transition disabled:opacity-60 ${
                        selected
                          ? 'border-[#B5650D]/30 bg-[#B5650D]/10 text-[#7A4308]'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {t.label}
                    </button>
                    <button
                      type="button"
                      aria-label={`Rename ${t.label}`}
                      onClick={() => startEdit(t)}
                      disabled={isPending}
                      className="px-1 text-xs text-gray-400 hover:text-[#B5650D] disabled:opacity-60"
                    >
                      ✎
                    </button>
                  </span>
                );
              })}

              {!showAdd && (
                <button
                  type="button"
                  aria-label="Add occupancy type"
                  onClick={() => setShowAdd(true)}
                  disabled={isPending}
                  className="px-2 text-xl leading-none text-gray-700 hover:text-[#B5650D] disabled:opacity-60"
                >
                  +
                </button>
              )}
            </div>

            {showAdd && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  ref={focusOnMount}
                  aria-label="Occupancy type name"
                  className={inputClass}
                  placeholder="Name (e.g. Quintuple)"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  onKeyDown={onAddKeyDown}
                  disabled={isAdding || isPending}
                />
                <input
                  aria-label="Capacity"
                  type="number"
                  min={1}
                  max={10}
                  className={`${inputClass} !w-24`}
                  placeholder="Capacity"
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(e.target.value)}
                  onKeyDown={onAddKeyDown}
                  disabled={isAdding || isPending}
                />
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={isAdding || isPending}
                  className="rounded-lg bg-gray-800 px-3 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60"
                >
                  {isAdding ? '…' : 'Add'}
                </button>
                <button
                  type="button"
                  aria-label="Cancel adding occupancy type"
                  onClick={closeAddForm}
                  disabled={isAdding}
                  className="px-1 text-gray-500 hover:text-gray-800 disabled:opacity-60"
                >
                  ✕
                </button>
              </div>
            )}

            {addError && (
              <p role="alert" className="mt-2 text-xs text-red-700">
                {addError}
              </p>
            )}
          </div>
        </>
      )}
    </FormModal>
  );
}
