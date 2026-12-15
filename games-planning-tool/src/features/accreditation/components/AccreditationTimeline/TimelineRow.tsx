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
  hotel?: { name: string; color: string };
  style: CSSProperties;
  onSelect?: (period: TimelinePeriod) => void;
};

const BAR =
  'my-2.5 truncate rounded-sm border px-2 text-sm font-medium leading-[42px]';

function TimelineBar({
  period,
  startDate,
  endDate,
  hotel,
  style,
  onSelect,
}: TimelineBarProps) {
  if (!onSelect) {
    return (
      <div className={BAR} style={style}>
        {hotel?.name}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={`${hotel?.name ?? 'Hotel'}, ${startDate} to ${endDate}, ${STATUS_LABELS[period.status]}`}
      onClick={() => onSelect(period)}
      className={`${BAR} text-left hover:brightness-95`}
      style={style}
    >
      {hotel?.name}
    </button>
  );
}

type TimelineRowProps = {
  member: TimelineMember;
  start: string;
  end: string;
  dayCount: number;
  hotels: Record<string, { name: string; color: string }>;
  onSelect?: (period: TimelinePeriod) => void;
};

export default function TimelineRow({
  member,
  start,
  end,
  dayCount,
  hotels,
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
        const hotel = hotels[bar.period.propertyId];
        return (
          <TimelineBar
            key={bar.period.id}
            period={bar.period}
            startDate={bar.startDate}
            endDate={bar.endDate}
            hotel={hotel}
            onSelect={onSelect}
            style={{
              gridColumn: `${span.left + 1} / span ${span.width}`,
              ...statusStyle(bar.period.status, hotel?.color ?? '#6f666b'),
            }}
          />
        );
      })}
    </div>
  );
}
