// More than 50% AI generated code
'use client';

import { useState } from 'react';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import { saveAccreditationTypes, addAccreditationType } from './actions';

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
  const [newTypeName, setNewTypeName] = useState('');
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
    setNewTypeName('');
  }

  async function handleAddType() {
    const name = newTypeName.trim();

    if (!name) {
      setError('Please enter an accreditation type name.');
      return;
    }

    const alreadyExists = types.some(
      (type) => type.name.toLowerCase() === name.toLowerCase(),
    );

    if (alreadyExists) {
      setError('This accreditation type already exists.');
      return;
    }

    setIsAdding(true);
    setError('');

    try {
      const newType = await addAccreditationType(gameId, name);

      setTypes((previous) => [...previous, newType]);
      setSavedTypes((previous) => [...previous, newType]);

      setNewTypeName('');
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
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleAddType();
            }}
            className="space-y-3 rounded-md border border-black/15 p-4"
          >
            <label
              htmlFor="accreditation-name"
              className="block text-sm font-medium"
            >
              Accreditation type name
            </label>

            <input
              id="accreditation-name"
              type="text"
              value={newTypeName}
              disabled={isBusy}
              onChange={(event) => setNewTypeName(event.target.value)}
              placeholder="e.g. Performance Analyst"
              className="w-full rounded-md border border-black/20 px-3 py-2 text-sm"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setShowAddForm(false);
                  setNewTypeName('');
                  setError('');
                }}
                className="rounded border px-3 py-1.5 text-sm"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isBusy || !newTypeName.trim()}
                className="rounded bg-black/10 px-3 py-1.5 text-sm disabled:opacity-50"
              >
                {isAdding ? 'Adding…' : 'Add type'}
              </button>
            </div>
          </form>
        )}

        {/* Error message */}
        {error && (
          <p role="alert" className="text-error text-sm">
            {error}
          </p>
        )}

        {/* Accreditation types table */}
        <div className="overflow-hidden rounded-md border border-black/15">
          <table className="w-full text-left text-sm">
            <thead className="bg-black/5">
              <tr>
                <th className="w-1/2 px-4 py-3">Accreditation type</th>
                <th className="px-4 py-3">Enabled for this Game</th>
              </tr>
            </thead>

            <tbody>
              {types.map((type) => (
                <tr key={type.id} className="border-t border-black/15">
                  <td className="px-4 py-3">{type.name}</td>

                  <td className="px-4 py-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={type.isEnabled}
                      aria-label={`${type.name} accreditation`}
                      disabled={isBusy}
                      onClick={() => handleToggle(type.id)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                        type.isEnabled ? 'bg-green-600' : 'bg-gray-400'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                          type.isEnabled ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </td>
                </tr>
              ))}

              {types.length === 0 && (
                <tr>
                  <td colSpan={2} className="text-muted px-4 py-6 text-center">
                    No accreditation types have been created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="text-muted text-sm" aria-live="polite">
          {enabledCount} of {types.length} types enabled
        </p>
      </div>
    </SettingsSectionCard>
  );
}
