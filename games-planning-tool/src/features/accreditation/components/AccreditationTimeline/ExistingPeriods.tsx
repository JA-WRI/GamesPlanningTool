// AI contribution: 50% or more AI-generated.
import {
  dayLabel,
  type TimelineData,
  type TimelinePeriod,
  type TypeStyleMap,
} from '../../lib/timelineLogic';

type ExistingPeriodsProps = {
  timeline: TimelineData;
  types: TypeStyleMap;
  periods: TimelinePeriod[];
  editingId?: string;
};

export default function ExistingPeriods({
  timeline,
  types,
  periods,
  editingId,
}: ExistingPeriodsProps) {
  const others = periods.filter((period) => period.id !== editingId);
  if (others.length === 0) {
    return (
      <p className="text-xs text-muted">No periods for this person yet.</p>
    );
  }
  return (
    <ul className="divide-y divide-gray-100 text-sm">
      {others.map((period) => {
        const type = types[period.accreditationTypeId]?.name;
        const hotel = timeline.hotels.find(
          (row) => row.id === period.propertyId,
        )?.name;
        return (
          <li key={period.id} className="flex justify-between gap-3 py-1.5">
            <span>
              {dayLabel(period.startDate, ' ')} to{' '}
              {dayLabel(period.endDate, ' ')}
            </span>
            <span className="truncate text-muted">
              {[type, hotel].filter(Boolean).join(' · ')}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
