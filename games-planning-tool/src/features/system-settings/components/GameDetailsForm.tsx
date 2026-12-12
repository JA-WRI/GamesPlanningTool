// 50% or more AI generated code
'use client';

import Alert from '@mui/material/Alert';
import TextField from '@mui/material/TextField';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import { useSettingsForm } from '@/hooks/useSettingsForm';
import { updateGameDetails } from '../actions/updateGameDetails';
import {
  GAME_DATE_MAX,
  GAME_DATE_MIN,
  gameDetailFields,
  validateGameDetails,
  type GameDetailsInput,
} from '../gameDetails';

type FormProps = { gameId: number; initialValues: GameDetailsInput };
type Field = (typeof gameDetailFields)[number];

function GameDetailsField({
  field: { name, label, type },
  form,
}: {
  field: Field;
  form: ReturnType<typeof useSettingsForm<GameDetailsInput>>;
}) {
  return (
    <TextField
      id={`game-details-${name}`}
      className={name === 'name' ? 'sm:col-span-2' : undefined}
      label={label}
      type={type}
      value={form.values[name]}
      required
      disabled={form.isSaving}
      size="small"
      error={Boolean(form.errors[name])}
      helperText={form.errors[name]}
      onChange={(event) => form.change(name, event.target.value)}
      slotProps={
        type === 'date'
          ? {
              inputLabel: { shrink: true },
              htmlInput: { min: GAME_DATE_MIN, max: GAME_DATE_MAX },
            }
          : undefined
      }
    />
  );
}

export default function GameDetailsForm({ gameId, initialValues }: FormProps) {
  const form = useSettingsForm({
    initialValues,
    validate: validateGameDetails,
    persist: (values) => updateGameDetails(gameId, values),
    successMessage: 'Game details saved.',
    failureMessage: 'Could not save game details. Please try again.',
  });

  return (
    <SettingsSectionCard
      title="Game Details"
      isDirty={form.isDirty}
      errorCount={Object.keys(form.errors).length}
      isSaving={form.isSaving}
      onSave={form.save}
      onCancel={form.cancel}
    >
      <form
        aria-label="Game Details"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.save();
        }}
        className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2"
      >
        {gameDetailFields.map((field) => (
          <GameDetailsField key={field.name} field={field} form={form} />
        ))}
        {form.message && (
          <Alert severity={form.message.severity} className="sm:col-span-2">
            {form.message.text}
          </Alert>
        )}
      </form>
    </SettingsSectionCard>
  );
}
