// AI contribution: 50% or more AI-generated.
import {
  STATUSES,
  STATUS_LABELS,
  statusStyle,
  type TimelineType,
} from '../../lib/timelineLogic';

type TimelineLegendProps = {
  types: TimelineType[];
  styles: Record<number, { name: string; color: string }>;
};

const SWATCH = 'inline-block h-2.5 w-2.5 rounded-sm';
const GROUP_LABEL =
  'text-[10px] font-semibold uppercase tracking-wide text-muted';
const ITEM = 'flex items-center gap-1.5';

export default function TimelineLegend({ types, styles }: TimelineLegendProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className={GROUP_LABEL}>Event Type</span>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {types.map((type) => (
            <li key={type.id} className={ITEM}>
              <span
                className={SWATCH}
                style={{ backgroundColor: styles[type.id]?.color }}
              />
              {type.name}
            </li>
          ))}
        </ul>
      </div>
      <span className="h-4 border-l border-gray-300" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className={GROUP_LABEL}>Status</span>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {STATUSES.map((status) => (
            <li key={status} className={ITEM}>
              <span
                className={`${SWATCH} border border-gray-300`}
                style={statusStyle(status, '#6f666b')}
              />
              {status === 'DEVIATION' ? 'Deviations' : STATUS_LABELS[status]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
