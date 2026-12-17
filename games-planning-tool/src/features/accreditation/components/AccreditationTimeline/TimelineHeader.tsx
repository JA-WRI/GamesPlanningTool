// AI contribution: 50% or more AI-generated.
import { DAY_WIDTH, dayLabel } from '../../lib/timelineLogic';

type TimelineHeaderProps = {
  days: string[];
};

export default function TimelineHeader({ days }: TimelineHeaderProps) {
  return (
    <div
      className="grid"
      style={{
        width: days.length * DAY_WIDTH,
        gridTemplateColumns: `repeat(${days.length}, ${DAY_WIDTH}px)`,
      }}
    >
      {days.map((day) => (
        <div
          key={day}
          className="border-r border-gray-200 pb-1 text-center text-[10px] font-semibold leading-tight text-foreground"
        >
          {dayLabel(day)}
        </div>
      ))}
    </div>
  );
}
