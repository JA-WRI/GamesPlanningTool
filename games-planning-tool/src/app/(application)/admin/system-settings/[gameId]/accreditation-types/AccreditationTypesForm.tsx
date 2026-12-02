// More than 50% AI generated code
'use client';

import { useState } from 'react';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import { saveAccreditationTypes, addAccreditationType } from './actions';
import AccreditationTypesTable from './AccreditationTypesTable';
import AddTypeForm from './AddTypeForm';

type AccreditationType = {
  id: number;
  name: string;
  isEnabled: boolean;
};

type Props = {
  gameId: number;
  initialTypes: AccreditationType[];
};

export default function AccreditationTypesForm({
  gameId,
  initialTypes,
}: Props) {
  const [savedTypes, setSavedTypes] = useState(initialTypes);
  const [types, setTypes] = useState(initialTypes);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const isDirty = types.some(
    (type) =>
      type.isEnabled !==
      savedTypes.find((saved) => saved.id === type.id)?.isEnabled,
  );

  const enabledCount = types.filter((type) => type.isEnabled).length;

  function handleToggle(id: number) {
    setTypes((previousTypes) =>
      previousTypes.map((type) =>
        type.id === id ? { ...type, isEnabled: !type.isEnabled } : type,
      ),
    );
  }

  async function handleSave() {
    setIsSaving(true);
    setError('');

    try {
      const enabledTypeIds = types
        .filter((type) => type.isEnabled)
        .map((type) => type.id);

      await saveAccreditationTypes(gameId, enabledTypeIds);

      setSavedTypes(types);
    } catch {
      setError('Failed to save accreditation types. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    setTypes(savedTypes);
    setError('');
    setShowAddForm(false);
  }

  async function handleAddType(inputName: string) {
    const name = inputName.trim();

    if (!name) {
      setError('Please enter an accreditation type name.');
      return;
    }

    setIsAdding(true);
    setError('');

    try {
      const result = await addAccreditationType(gameId, name);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      const newType = result.type;
      setTypes((previous) => [...previous, newType]);
      setSavedTypes((previous) => [...previous, newType]);
      setShowAddForm(false);
    } catch {
      setError('Failed to add accreditation type. Please try again.');
    } finally {
      setIsAdding(false);
    }
  }

  const isBusy = isSaving || isAdding;

  return (
    <SettingsSectionCard
      title="Accreditation Types"
      isDirty={isDirty}
      isSaving={isBusy}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      <div className="space-y-4">
        {/* Description and add button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted text-sm">
            Select the accreditation types available for this Game.
          </p>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setShowAddForm(true);
              setError('');
            }}
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-black/5 disabled:opacity-50"
          >
            + Add type
          </button>
        </div>

        {/* Add accreditation type */}
        {showAddForm && (
          <AddTypeForm
            isBusy={isBusy}
            isAdding={isAdding}
            onAdd={handleAddType}
            onCancel={() => {
              setShowAddForm(false);
              setError('');
            }}
          />
        )}

        {/* Error message */}
        {error && (
          <p role="alert" className="text-error text-sm">
            {error}
          </p>
        )}

        {/* Accreditation types table */}
        <AccreditationTypesTable
          types={types}
          disabled={isBusy}
          onToggle={handleToggle}
        />

        <p className="text-muted text-sm" aria-live="polite">
          {enabledCount} of {types.length} types enabled
        </p>
      </div>
    </SettingsSectionCard>
  );
}
