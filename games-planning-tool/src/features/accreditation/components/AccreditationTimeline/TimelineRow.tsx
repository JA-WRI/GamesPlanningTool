// AI contribution: 50% or more AI-generated.
import type { CSSProperties } from 'react';
import {
  DAY_WIDTH,
  ROW_HEIGHT,
  STATUS_LABELS,
  mergePeriods,
  periodSpan,
  statusStyle,
  type TimelineMember,
  type TimelinePeriod,
} from '../../lib/timelineLogic';

type TimelineBarProps = {
  period: TimelinePeriod;
  startDate: string;
  endDate: string;
  label: string;
  hotelName?: string;
  style: CSSProperties;
  onSelect?: (period: TimelinePeriod) => void;
};

const BAR =
  'my-1.5 truncate rounded-sm border px-1.5 text-xs font-medium leading-[32px]';

function TimelineBar({
  period,
  startDate,
  endDate,
  label,
  hotelName,
  style,
  onSelect,
}: TimelineBarProps) {
  if (!onSelect) {
    return (
      <div className={BAR} style={style} title={hotelName}>
        {label}
      </div>
    );
  }
  return (
    <button
      type="button"
      title={hotelName}
      aria-label={`${hotelName ?? 'Hotel'}, ${startDate} to ${endDate}, ${STATUS_LABELS[period.status]}, ${label}`}
      onClick={() => onSelect(period)}
      className={`${BAR} text-left hover:brightness-95`}
      style={style}
    >
      {label}
    </button>
  );
}

type TimelineRowProps = {
  member: TimelineMember;
  start: string;
  end: string;
  dayCount: number;
  hotels: Record<string, { name: string }>;
  types: Record<number, { name: string; color: string }>;
  onSelect?: (period: TimelinePeriod) => void;
};

export default function TimelineRow({
  member,
  start,
  end,
  dayCount,
  hotels,
  types,
  onSelect,
}: TimelineRowProps) {
  return (
    <div
      className="grid"
      style={{
        width: dayCount * DAY_WIDTH,
        height: ROW_HEIGHT,
        gridTemplateColumns: `repeat(${dayCount}, ${DAY_WIDTH}px)`,
        gridTemplateRows: '1fr',
        backgroundImage:
          'linear-gradient(to right, transparent calc(100% - 1px), #e5e7eb calc(100% - 1px))',
        backgroundSize: `${DAY_WIDTH}px 100%`,
      }}
    >
      {mergePeriods(member.periods).map((bar) => {
        const span = periodSpan(bar, start, end);
        if (!span) return null;
        const type = types[bar.period.accreditationTypeId];
        return (
          <TimelineBar
            key={bar.period.id}
            period={bar.period}
            startDate={bar.startDate}
            endDate={bar.endDate}
            label={type?.name ?? 'Accreditation'}
            hotelName={hotels[bar.period.propertyId]?.name}
            onSelect={onSelect}
            style={{
              gridColumn: `${span.left + 1} / span ${span.width}`,
              ...statusStyle(bar.period.status, type?.color ?? '#6f666b'),
            }}
          />
        );
      })}
    </div>
  );
}
