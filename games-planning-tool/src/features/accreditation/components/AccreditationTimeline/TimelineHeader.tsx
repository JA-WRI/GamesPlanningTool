// AI contribution: 50% or more AI-generated.
import type { ReactNode } from 'react';
import { DAY_WIDTH, dayLabel } from '../../lib/timelineLogic';

type TimelineHeaderProps = {
  days: string[];
  legend?: ReactNode;
};

export default function TimelineHeader({ days, legend }: TimelineHeaderProps) {
  return (
    <div
      className="flex flex-col gap-2"
      style={{ width: days.length * DAY_WIDTH }}
    >
      {legend}
      <div
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${days.length}, ${DAY_WIDTH}px)`,
        }}
      >
        {days.map((day) => (
          <div
            key={day}
            className="border-r border-gray-200 pb-1 text-center text-xs font-semibold leading-tight text-foreground"
          >
            {dayLabel(day)}
          </div>
        ))}
      </div>
    </div>
  );
}
