// AI contribution: 50% or more AI-generated.
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MIN_DAY_WIDTH,
  NAME_WIDTH,
  gameDays,
  hotelStyles,
  timelineRange,
  type TimelineData,
  type TimelinePeriod,
} from '../../lib/timelineLogic';
import AccreditationPanel from './AccreditationPanel';
import TimelineHeader from './TimelineHeader';
import TimelineLegend from './TimelineLegend';
import TimelineRow from './TimelineRow';

type AccreditationTimelineProps = {
  timeline: TimelineData | null;
  gameId: string;
  nsoId: string;
  canEdit: boolean;
};

type TimelineGridProps = {
  timeline: TimelineData;
  range: { start: string; end: string };
  days: string[];
  hotels: Record<string, { name: string; color: string }>;
  onSelect?: (period: TimelinePeriod) => void;
};

function TimelineGrid({
  timeline,
  range,
  days,
  hotels,
  onSelect,
}: TimelineGridProps) {
  return (
    <div className="overflow-x-auto">
      <div
        className="w-full"
        style={{ minWidth: NAME_WIDTH + days.length * MIN_DAY_WIDTH }}
      >
        <TimelineHeader days={days} />
        {timeline.members.map((member) => (
          <TimelineRow
            key={member.id}
            member={member}
            start={range.start}
            end={range.end}
            dayCount={days.length}
            hotels={hotels}
            onSelect={onSelect}
          />
        ))}
        {timeline.members.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">
            No team members for this NSO yet.
          </p>
        )}
      </div>
    </div>
  );
}

export default function AccreditationTimeline({
  timeline,
  gameId,
  nsoId,
  canEdit,
}: AccreditationTimelineProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<{
    memberId: string;
    period: TimelinePeriod;
  } | null>(null);

  if (!timeline) {
    return (
      <p className="py-12 text-center text-muted">
        This game has no start and end date yet.
      </p>
    );
  }

  const range = timelineRange(
    timeline.start,
    timeline.end,
    timeline.members.flatMap((member) => member.periods),
  );
  const days = gameDays(range.start, range.end);
  const hotels = hotelStyles(timeline.hotels);
  const select = (period: TimelinePeriod) => {
    setEditing({ memberId: period.gameMemberId, period });
    setOpen(true);
  };

  return (
    <section className="mt-6 rounded-xl bg-surface p-6 shadow-[0_2px_10px_rgba(15,23,42,0.12)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">
          Accreditation timeline
        </h2>
        {canEdit && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-lg bg-[#B5650D] px-4 py-2 text-sm font-semibold text-white"
          >
            + Add Accreditation
          </button>
        )}
      </div>
      <div className="mb-4">
        <TimelineLegend hotels={timeline.hotels} styles={hotels} />
      </div>
      {days.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          The game dates are not valid.
        </p>
      ) : (
        <TimelineGrid
          timeline={timeline}
          range={range}
          days={days}
          hotels={hotels}
          onSelect={canEdit ? select : undefined}
        />
      )}
      {open && canEdit && (
        <AccreditationPanel
          key={editing?.period.id ?? 'new'}
          gameId={gameId}
          nsoId={nsoId}
          timeline={timeline}
          editing={editing}
          onClose={() => setOpen(false)}
          onSaved={() => router.refresh()}
        />
      )}
    </section>
  );
}
