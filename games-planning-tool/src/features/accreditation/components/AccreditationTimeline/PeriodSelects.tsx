// AI contribution: 50% or more AI-generated.
import type { TimelineData } from '../../lib/timelineLogic';
import PanelField, { FIELD } from './PanelField';
import type { FormValues } from './useAccreditationForm';

type Option = { value: string; label: string };

function PanelSelect({
  label,
  value,
  placeholder,
  options,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  return (
    <PanelField label={label}>
      <select
        aria-label={label}
        className={FIELD}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </PanelField>
  );
}

type Props = {
  timeline: TimelineData;
  values: FormValues;
  setValue: <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;
};

export default function PeriodSelects({ timeline, values, setValue }: Props) {
  return (
    <>
      <PanelSelect
        label="Person"
        placeholder="Select a person"
        value={values.memberId}
        onChange={(value) => setValue('memberId', value)}
        options={timeline.members.map((row) => ({
          value: row.id,
          label: row.name,
        }))}
      />
      <PanelSelect
        label="Accreditation Type"
        placeholder="Select a type"
        value={values.accreditationTypeId}
        onChange={(value) => setValue('accreditationTypeId', value)}
        options={timeline.types.map((type) => ({
          value: String(type.id),
          label: type.name,
        }))}
      />
      <PanelSelect
        label="Hotel"
        placeholder="Select a hotel"
        value={values.propertyId}
        onChange={(value) => setValue('propertyId', value)}
        options={timeline.hotels.map((hotel) => ({
          value: hotel.id,
          label: hotel.name,
        }))}
      />
    </>
  );
}
