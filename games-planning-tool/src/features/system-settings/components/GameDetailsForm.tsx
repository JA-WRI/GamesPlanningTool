// 50% or more AI generated code
'use client';

import Alert from '@mui/material/Alert';
import TextField from '@mui/material/TextField';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import { useSettingsForm } from '@/hooks/useSettingsForm';
import { updateGameDetails } from '../actions/updateGameDetails';
import {
  GAME_DATE_RANGE_ERROR,
  GAME_DATE_MAX,
  GAME_DATE_MIN,
  gameDetailFields,
  validateGameDetails,
  type GameDetailsInput,
} from '../gameDetails';

import {
  PLANNING_TIME_ZONE,
  localPlanningTime,
  planningTimeInput,
  planningTimeBounds,
} from '../localPlanningTime';

type FormProps = {
  gameId: number;
  initialValues: GameDetailsInput;
};
type Field = (typeof gameDetailFields)[number];

function inputBounds(type: Field['type'], emptyPlanning: boolean) {
  if (type === 'text') return undefined;
  const htmlInput =
    type === 'datetime'
      ? planningTimeBounds()
      : { min: GAME_DATE_MIN, max: GAME_DATE_MAX };
  if (emptyPlanning) {
    htmlInput.min = htmlInput.min.slice(0, 10);
    htmlInput.max = htmlInput.max.slice(0, 10);
  }
  return { inputLabel: { shrink: true }, htmlInput };
}

function planningHint(error?: string) {
  if (error === GAME_DATE_RANGE_ERROR) {
    const { min, max } = planningTimeBounds();
    return `${PLANNING_TIME_ZONE} · Enter a time between ${min.replace('T', ' ')} and ${max.replace('T', ' ')}.`;
  }
  return [PLANNING_TIME_ZONE, error].filter(Boolean).join(' · ');
}

type FormState = ReturnType<typeof useSettingsForm<GameDetailsInput>>;

function GameDetailsField({
  field: { name, label, type },
  form,
}: {
  field: Field;
  form: FormState;
}) {
  const planning = type === 'datetime';
  const value = form.values[name];
  // Native datetime-local emits no value until both parts are complete.
  const emptyPlanning = planning && !value;
  const displayed = planning ? localPlanningTime(value) : value;
  return (
    <TextField
      id={`game-details-${name}`}
      className={name === 'name' ? 'sm:col-span-2' : undefined}
      label={label}
      type={emptyPlanning ? 'date' : planning ? 'datetime-local' : type}
      value={displayed}
      required
      disabled={form.isSaving}
      size="small"
      error={Boolean(form.errors[name])}
      helperText={
        planning ? planningHint(form.errors[name]) : form.errors[name]
      }
      onChange={({ target }) =>
        form.change(
          name,
          planning ? planningTimeInput(target.value) : target.value,
        )
      }
      slotProps={inputBounds(type, emptyPlanning)}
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
