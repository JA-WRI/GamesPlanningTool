// More than 50% AI generated code
'use client';

import { useState } from 'react';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import { createAccreditationType } from '@/features/system-settings/actions/createAccreditationType';
import { saveAccreditationTypes } from '@/features/system-settings/actions/saveAccreditationTypes';
import AccreditationTypesTable from './AccreditationTypesTable';
import AddAccreditationTypeForm from './AddAccreditationTypesForm';
import type { AccreditationTypeOption } from '@/lib/types';

type Props = {
  gameId: number;
  initialTypes: AccreditationTypeOption[];
};

function useAccreditationSelection(
  gameId: number,
  initialTypes: AccreditationTypeOption[],
  setError: (message: string) => void,
) {
  const [savedTypes, setSavedTypes] = useState(initialTypes);
  const [types, setTypes] = useState(initialTypes);
  const [isSaving, setIsSaving] = useState(false);
  const isDirty = types.some(
    (type) =>
      type.isEnabled !==
      savedTypes.find((saved) => saved.id === type.id)?.isEnabled,
  );
  const enabledTypes = types.filter((type) => type.isEnabled);

  function toggle(id: number) {
    setTypes((previous) =>
      previous.map((type) =>
        type.id === id ? { ...type, isEnabled: !type.isEnabled } : type,
      ),
    );
  }

  async function save() {
    setIsSaving(true);
    setError('');
    try {
      const result = await saveAccreditationTypes(
        gameId,
        enabledTypes.map((type) => type.id),
      );

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setSavedTypes(types);
    } catch {
      setError('Failed to save accreditation types. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  function acceptAddedType(type: AccreditationTypeOption) {
    setTypes((previous) => [...previous, type]);
    setSavedTypes((previous) => [...previous, type]);
  }

  return {
    types,
    isDirty,
    isSaving,
    enabledCount: enabledTypes.length,
    toggle,
    save,
    acceptAddedType,
    reset: () => setTypes(savedTypes),
  };
}

function useAddAccreditationType(
  gameId: number,
  types: AccreditationTypeOption[],
  onAdded: (type: AccreditationTypeOption) => void,
  setError: (message: string) => void,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  function open() {
    setError('');
    setIsOpen(true);
  }

  function close() {
    setError('');
    setIsOpen(false);
  }

  async function submit(inputName: string) {
    const name = inputName.trim();
    if (!name) {
      setError('Please enter an accreditation type name.');
      return;
    }
    const normalizedName = name.toLowerCase();
    if (
      types.some((type) => type.name.trim().toLowerCase() === normalizedName)
    ) {
      setError('This accreditation type already exists.');
      return;
    }

    setIsAdding(true);
    setError('');
    try {
      const result = await createAccreditationType(gameId, name);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAdded(result.type);
      close();
    } catch {
      setError('Failed to add accreditation type. Please try again.');
    } finally {
      setIsAdding(false);
    }
  }

  return { isOpen, isAdding, open, close, submit };
}

type AddTypeToolbarProps = {
  disabled: boolean;
  onAdd: () => void;
};

function AddTypeToolbar({ disabled, onAdd }: AddTypeToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted text-sm">
        Select the accreditation types available for this Game.
      </p>
      <button
        type="button"
        disabled={disabled}
        onClick={onAdd}
        className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-black/5 disabled:opacity-50"
      >
        + Add type
      </button>
    </div>
  );
}

export default function AccreditationTypesForm({
  gameId,
  initialTypes,
}: Props) {
  const [error, setError] = useState('');
  const selection = useAccreditationSelection(gameId, initialTypes, setError);
  const add = useAddAccreditationType(
    gameId,
    selection.types,
    selection.acceptAddedType,
    setError,
  );
  const isBusy = selection.isSaving || add.isAdding;

  function handleCancel() {
    selection.reset();
    add.close();
  }

  return (
    <SettingsSectionCard
      title="Accreditation Types"
      isDirty={selection.isDirty}
      isSaving={isBusy}
      onSave={selection.save}
      onCancel={handleCancel}
    >
      <div className="space-y-4">
        <AddTypeToolbar disabled={isBusy} onAdd={add.open} />
        {add.isOpen && (
          <AddAccreditationTypeForm
            isBusy={isBusy}
            isAdding={add.isAdding}
            onAdd={add.submit}
            onCancel={add.close}
          />
        )}
        {error && (
          <p role="alert" className="text-error text-sm">
            {error}
          </p>
        )}
        <AccreditationTypesTable
          types={selection.types}
          disabled={isBusy}
          onToggle={selection.toggle}
        />
        <p className="text-muted text-sm" aria-live="polite">
          {selection.enabledCount} of {selection.types.length} types enabled
        </p>
      </div>
    </SettingsSectionCard>
  );
}
