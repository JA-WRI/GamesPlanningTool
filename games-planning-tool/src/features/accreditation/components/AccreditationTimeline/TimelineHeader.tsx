// AI contribution: 50% or more AI-generated.
import { NAME_WIDTH, ROW_HEIGHT, dayLabel } from '../../lib/timelineLogic';

type TimelineHeaderProps = {
  days: string[];
};

export default function TimelineHeader({ days }: TimelineHeaderProps) {
  return (
    <div
      className="flex items-end border-b border-gray-200"
      style={{ height: ROW_HEIGHT }}
    >
      <div
        className="shrink-0 px-3 pb-1 text-xs font-semibold text-muted"
        style={{ width: NAME_WIDTH }}
      >
        Team member
      </div>
      <div
        className="grid flex-1"
        style={{
          gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
        }}
      >
        {days.map((day) => (
          <div
            key={day}
            className="pb-1 text-center text-[10px] font-semibold leading-tight text-foreground"
          >
            {dayLabel(day)}
          </div>
        ))}
      </div>
    </div>
  );
}
