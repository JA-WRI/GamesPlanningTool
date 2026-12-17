// AI contribution: 50% or more AI-generated.
import { durationLabel, statusStyle } from '../../lib/timelineLogic';
import PanelField, { FIELD } from './PanelField';
import type { FormValues } from './useAccreditationForm';

type Props = {
  values: FormValues;
  setValue: <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;
  minDate: string;
  maxDate: string;
  typeColor?: string;
  typeName?: string;
};

function DateInput({
  label,
  value,
  minDate,
  maxDate,
  onChange,
}: {
  label: string;
  value: string;
  minDate: string;
  maxDate: string;
  onChange: (value: string) => void;
}) {
  return (
    <PanelField label={label}>
      <input
        aria-label={label}
        type="date"
        className={FIELD}
        min={minDate}
        max={maxDate}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </PanelField>
  );
}

export default function DateRangeFields({
  values,
  setValue,
  minDate,
  maxDate,
  typeColor,
  typeName,
}: Props) {
  const validDates =
    values.startDate && values.endDate && values.startDate <= values.endDate;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <DateInput
          label="Start Date"
          value={values.startDate}
          minDate={minDate}
          maxDate={maxDate}
          onChange={(value) => setValue('startDate', value)}
        />
        <DateInput
          label="End Date"
          value={values.endDate}
          minDate={minDate}
          maxDate={maxDate}
          onChange={(value) => setValue('endDate', value)}
        />
      </div>
      {validDates && (
        <div
          className="truncate rounded-sm border px-2 py-1 text-xs font-medium"
          style={statusStyle(values.status, typeColor ?? '#6f666b')}
        >
          {typeName ? `${typeName} · ` : ''}
          {durationLabel(values.startDate, values.endDate)}
        </div>
      )}
    </div>
  );
}
