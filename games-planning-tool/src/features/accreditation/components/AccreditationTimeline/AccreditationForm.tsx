// AI contribution: 50% or more AI-generated.
import { TRAVEL_DATES_ERROR } from '../../lib/accreditationPeriodLogic';
import type { TimelineData } from '../../lib/timelineLogic';
import DateRangeFields from './DateRangeFields';
import PanelActions from './PanelActions';
import PeriodSelects from './PeriodSelects';
import StatusChoice from './StatusChoice';
import type { useAccreditationActions } from './useAccreditationActions';
import type { useAccreditationForm } from './useAccreditationForm';

type Props = {
  timeline: TimelineData;
  editing: boolean;
  form: ReturnType<typeof useAccreditationForm>;
  actions: ReturnType<typeof useAccreditationActions>;
  types: Record<number, { name: string; color: string }>;
  onClose: () => void;
};

export default function AccreditationForm({
  timeline,
  editing,
  form,
  actions,
  types,
  onClose,
}: Props) {
  const type = types[Number(form.values.accreditationTypeId)];
  const dateError =
    form.member?.arrival &&
    form.member.departure &&
    form.member.arrival > form.member.departure
      ? TRAVEL_DATES_ERROR
      : null;
  const error = actions.error ?? dateError;
  return (
    <form onSubmit={actions.submit} className="flex flex-col gap-3">
      <PeriodSelects
        timeline={timeline}
        values={form.values}
        setValue={form.setValue}
      />
      <StatusChoice
        value={form.values.status}
        onChange={(status) => form.setValue('status', status)}
      />
      <DateRangeFields
        values={form.values}
        setValue={form.setValue}
        minDate={form.minDate}
        maxDate={form.maxDate}
        typeColor={type?.color}
        typeName={type?.name}
      />
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      <PanelActions
        editing={editing}
        pending={actions.pending}
        ready={form.ready}
        onDelete={() => actions.setConfirming(true)}
        onClose={onClose}
      />
    </form>
  );
}
