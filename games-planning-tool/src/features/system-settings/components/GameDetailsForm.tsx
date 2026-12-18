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
  localPlanningTime,
  planningTimeInput,
  planningTimeBounds,
} from '../localPlanningTime';

type FormProps = {
  zones: string[];
  gameId: number;
  initialValues: GameDetailsInput;
};
type Field = (typeof gameDetailFields)[number];

function inputBounds(type: Field['type'], zone: string) {
  if (type === 'text') return undefined;
  const htmlInput =
    type === 'datetime'
      ? zone
        ? planningTimeBounds(zone)
        : undefined
      : { min: GAME_DATE_MIN, max: GAME_DATE_MAX };
  return { inputLabel: { shrink: true }, htmlInput };
}

function planningHint(zone: string, error?: string) {
  if (zone && error === GAME_DATE_RANGE_ERROR) {
    const { min, max } = planningTimeBounds(zone);
    return `${zone} · Enter a time between ${min.replace('T', ' ')} and ${max.replace('T', ' ')}.`;
  }
  return [zone, error].filter(Boolean).join(' · ');
}

type FormState = ReturnType<typeof useSettingsForm<GameDetailsInput>>;

function changePlanningZone(form: FormState, next: string) {
  const { timeZone, planningPeriodStart, planningPeriodEnd } = form.values;
  const changes: string[] = [];
  function checkDate(label: string, value: string) {
    if (!timeZone || !value.endsWith('Z')) return;
    const before = localPlanningTime(value, timeZone);
    const after = localPlanningTime(value, next);
    if (before.slice(0, 10) !== after.slice(0, 10)) {
      changes.push(
        `${label}  ${before.replace('T', ' ')} → ${after.replace('T', ' ')}`,
      );
    }
  }
  checkDate('Start', planningPeriodStart);
  checkDate('End', planningPeriodEnd);
  if (
    changes.length &&
    !window.confirm(
      [
        `Switch from ${timeZone} to ${next}?`,
        'The schedule stays fixed, but these calendar dates change.',
        ...changes,
        'To keep the original dates, cancel or edit the planning fields before saving.',
      ].join('\n'),
    )
  )
    return;
  form.change('timeZone', next);
}

function PlanningZone({ zones, form }: { zones: string[]; form: FormState }) {
  return (
    <TextField
      select
      required
      className="sm:col-span-2"
      label="Planning time zone"
      id="game-details-timeZone"
      size="small"
      value={form.values.timeZone}
      disabled={form.isSaving}
      onChange={(event) => changePlanningZone(form, event.target.value)}
      slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
      error={Boolean(form.errors.timeZone)}
      helperText={
        form.errors.timeZone ??
        'Changing the zone preserves saved instants. Repeated times use the first occurrence when entered.'
      }
    >
      <option value="" disabled>
        Choose a time zone
      </option>
      {zones.map((zone) => (
        <option key={zone} value={zone}>
          {zone}
        </option>
      ))}
    </TextField>
  );
}

function GameDetailsField({
  field: { name, label, type },
  form,
}: {
  field: Field;
  form: FormState;
}) {
  const zone = form.values.timeZone;
  const planning = type === 'datetime';
  const value = form.values[name];
  const displayed = planning && zone ? localPlanningTime(value, zone) : value;
  return (
    <TextField
      id={`game-details-${name}`}
      className={name === 'name' ? 'sm:col-span-2' : undefined}
      label={label}
      type={planning ? 'datetime-local' : type}
      value={displayed}
      required
      disabled={form.isSaving || (planning && !zone)}
      size="small"
      error={Boolean(form.errors[name])}
      helperText={
        planning ? planningHint(zone, form.errors[name]) : form.errors[name]
      }
      onChange={({ target }) =>
        form.change(
          name,
          planning ? planningTimeInput(target.value, zone) : target.value,
        )
      }
      slotProps={inputBounds(type, zone)}
    />
  );
}

export default function GameDetailsForm({
  gameId,
  initialValues,
  zones,
}: FormProps) {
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
        {gameDetailFields.map((field) =>
          field.type === 'zone' ? (
            <PlanningZone key={field.name} zones={zones} form={form} />
          ) : (
            <GameDetailsField key={field.name} field={field} form={form} />
          ),
        )}
        {form.message && (
          <Alert severity={form.message.severity} className="sm:col-span-2">
            {form.message.text}
          </Alert>
        )}
      </form>
    </SettingsSectionCard>
  );
}
