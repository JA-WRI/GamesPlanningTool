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
  useBrowserTimeZone,
  localPlanningTime,
  planningTimeInput,
  planningTimeBounds,
} from '../localPlanningTime';

type FormProps = { gameId: number; initialValues: GameDetailsInput };
type Field = (typeof gameDetailFields)[number];

function inputBounds(type: Field['type'], zone: string) {
  if (type === 'text') return undefined;
  const htmlInput =
    type === 'datetime'
      ? zone
        ? planningTimeBounds()
        : undefined
      : { min: GAME_DATE_MIN, max: GAME_DATE_MAX };
  return { inputLabel: { shrink: true }, htmlInput };
}

function planningHint(
  zone: string,
  value: string,
  error: string | undefined,
  change: (value: string) => void,
  disabled: boolean,
) {
  if (zone && error === GAME_DATE_RANGE_ERROR) {
    const { min, max } = planningTimeBounds();
    return `${zone} · Enter a time between ${min.replace('T', ' ')} and ${max.replace('T', ' ')}.`;
  }
  if (error) return [zone, error].join(' · ');
  if (!zone || !value.endsWith('T00:00:00.000Z')) return zone;
  const day = value.slice(0, 10);
  const midnight = planningTimeInput(day + 'T00:00');
  if (midnight === value) return zone;
  return (
    <>
      {zone} · {day} 00:00 UTC ·{' '}
      <button
        type="button"
        className="underline"
        disabled={disabled}
        onClick={() => change(midnight)}
      >
        Use {day} 00:00 local
      </button>
    </>
  );
}

function GameDetailsField({
  field: { name, label, type },
  form,
}: {
  field: Field;
  form: ReturnType<typeof useSettingsForm<GameDetailsInput>>;
}) {
  const zone = useBrowserTimeZone();
  const planning = type === 'datetime';
  const value = form.values[name];
  const displayed = planning && zone ? localPlanningTime(value) : value;
  return (
    <TextField
      id={`game-details-${name}`}
      className={name === 'name' ? 'sm:col-span-2' : undefined}
      label={label}
      type={planning ? 'datetime-local' : type}
      value={planning && !zone ? '' : displayed}
      required
      disabled={form.isSaving}
      size="small"
      error={Boolean(form.errors[name])}
      helperText={
        planning
          ? planningHint(
              zone,
              value,
              form.errors[name],
              (next) => form.change(name, next),
              form.isSaving,
            )
          : form.errors[name]
      }
      onChange={({ target }) =>
        form.change(
          name,
          planning ? planningTimeInput(target.value) : target.value,
        )
      }
      slotProps={inputBounds(type, zone)}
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
