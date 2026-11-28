// More than 50% AI generated code
'use client';

import { useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import { updateGameDetails } from '../actions/updateGameDetails';
import {
  gameDetailFields,
  validateGameDetails,
  type GameDetailsInput,
} from '../gameDetails';

export default function GameDetailsForm({
  gameId,
  initialValues,
}: {
  gameId: number;
  initialValues: GameDetailsInput;
}) {
  const [saved, setSaved] = useState(initialValues);
  const [values, setValues] = useState(initialValues);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    severity: 'error' | 'success';
    text: string;
  }>();
  const submitting = useRef(false);
  const isDirty =
    values.isActive !== saved.isActive ||
    gameDetailFields.some(({ name }) => values[name] !== saved[name]);
  const validation = validateGameDetails(values);
  const errors = isDirty && !validation.ok ? validation.errors : {};

  function change<K extends keyof GameDetailsInput>(
    name: K,
    value: GameDetailsInput[K],
  ) {
    setValues((current) => ({ ...current, [name]: value }));
    setMessage(undefined);
  }

  async function save() {
    if (!isDirty || !validation.ok || submitting.current) return;
    submitting.current = true;
    setIsSaving(true);
    setMessage(undefined);
    try {
      const result = await updateGameDetails(gameId, values);
      if (!result.ok) {
        setMessage({ severity: 'error', text: result.error });
        return;
      }
      setSaved(result.values);
      setValues(result.values);
      setMessage({ severity: 'success', text: 'Game details saved.' });
    } catch (error) {
      console.error('updateGameDetails failed:', error);
      setMessage({
        severity: 'error',
        text: 'Could not save game details. Please try again.',
      });
    } finally {
      submitting.current = false;
      setIsSaving(false);
    }
  }

  return (
    <SettingsSectionCard
      title="Game Details"
      isDirty={isDirty}
      errorCount={Object.keys(errors).length}
      isSaving={isSaving}
      onSave={save}
      onCancel={() => {
        setValues(saved);
        setMessage(undefined);
      }}
    >
      <form
        aria-label="Game Details"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {gameDetailFields.map(({ name, label, type }) => (
          <TextField
            key={name}
            id={`game-details-${name}`}
            className={name === 'name' ? 'sm:col-span-2' : undefined}
            label={label}
            type={type}
            value={values[name]}
            required
            disabled={isSaving}
            size="small"
            error={Boolean(errors[name])}
            helperText={errors[name]}
            onChange={(event) => change(name, event.target.value)}
            slotProps={
              type === 'date' ? { inputLabel: { shrink: true } } : undefined
            }
          />
        ))}
        <TextField
          id="game-details-status"
          label="Status"
          select
          value={values.isActive ? 'active' : 'archived'}
          size="small"
          disabled={isSaving}
          onChange={(event) =>
            change('isActive', event.target.value === 'active')
          }
        >
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="archived">Archived</MenuItem>
        </TextField>
        {message && (
          <Alert severity={message.severity} className="sm:col-span-2">
            {message.text}
          </Alert>
        )}
      </form>
    </SettingsSectionCard>
  );
}
