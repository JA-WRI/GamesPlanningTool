// AI contribution: 50% or more AI-generated.
import {
  STATUSES,
  STATUS_LABELS,
  statusStyle,
  type TimelineHotel,
} from '../../lib/timelineLogic';

type TimelineLegendProps = {
  hotels: TimelineHotel[];
  styles: Record<string, { name: string; color: string }>;
};

const SWATCH = 'inline-block h-2.5 w-2.5 rounded-sm';

export default function TimelineLegend({
  hotels,
  styles,
}: TimelineLegendProps) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground">
      {hotels.map((hotel) => (
        <li key={hotel.id} className="flex items-center gap-1.5">
          <span
            className={SWATCH}
            style={{ backgroundColor: styles[hotel.id]?.color }}
          />
          {hotel.name}
        </li>
      ))}
      {STATUSES.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span
            className={`${SWATCH} border border-gray-300`}
            style={statusStyle(status, '#6f666b')}
          />
          {STATUS_LABELS[status]}
        </li>
      ))}
    </ul>
  );
}
