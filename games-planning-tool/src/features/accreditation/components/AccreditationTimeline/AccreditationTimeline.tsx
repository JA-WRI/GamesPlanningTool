// AI contribution: 50% or more AI-generated.
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import TeamJourneyTable from '@/features/team-journey/components/TeamJourneyTable/TeamJourneyTable';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';
import {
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
  initialRows: TeamJourneyRow[];
  onSave: (rows: TeamJourneyRow[]) => Promise<unknown>;
  timeline: TimelineData | null;
  canEdit: boolean;
  gameId: string;
  nsoId: string;
};

type TableProps = {
  initialRows: TeamJourneyRow[];
  onSave: (rows: TeamJourneyRow[]) => Promise<unknown>;
  timeline: TimelineData;
  canEdit: boolean;
  onAdd: () => void;
  onSelect: (period: TimelinePeriod) => void;
};

function makeRowRenderer(
  timeline: TimelineData,
  start: string,
  end: string,
  dayCount: number,
  hotels: Record<string, { name: string; color: string }>,
  onSelect?: (period: TimelinePeriod) => void,
) {
  const byId = new Map(timeline.members.map((member) => [member.id, member]));
  return function TeamJourneyTimelineCell(row: TeamJourneyRow) {
    const member = byId.get(row.id);
    if (!member) return null;
    return (
      <TimelineRow
        member={member}
        start={start}
        end={end}
        dayCount={dayCount}
        hotels={hotels}
        onSelect={onSelect}
      />
    );
  };
}

function TimelineTable({
  initialRows,
  onSave,
  timeline,
  canEdit,
  onAdd,
  onSelect,
}: TableProps) {
  const range = timelineRange(
    timeline.start,
    timeline.end,
    timeline.members.flatMap((member) => member.periods),
  );
  const days = gameDays(range.start, range.end);
  const hotels = hotelStyles(timeline.hotels);
  const showTimeline = days.length > 0;

  return (
    <TeamJourneyTable
      initialRows={initialRows}
      onSave={onSave}
      toolbarActions={
        canEdit ? (
          <button
            type="button"
            onClick={onAdd}
            className="h-10 shrink-0 rounded-lg bg-[#B5650D] px-4 text-sm font-semibold text-white"
          >
            + Add Accreditation
          </button>
        ) : undefined
      }
      timelineToolbar={
        showTimeline ? undefined : (
          <p className="text-sm text-muted">The game dates are not valid.</p>
        )
      }
      timelineHeader={
        showTimeline ? (
          <TimelineHeader
            days={days}
            legend={<TimelineLegend hotels={timeline.hotels} styles={hotels} />}
          />
        ) : undefined
      }
      renderRowTimeline={
        showTimeline
          ? makeRowRenderer(
              timeline,
              range.start,
              range.end,
              days.length,
              hotels,
              canEdit ? onSelect : undefined,
            )
          : undefined
      }
    />
  );
}

function NoDatesTable({
  initialRows,
  onSave,
}: Pick<AccreditationTimelineProps, 'initialRows' | 'onSave'>) {
  return (
    <TeamJourneyTable
      initialRows={initialRows}
      onSave={onSave}
      timelineToolbar={
        <p className="py-2 text-center text-muted">
          This game has no start and end date yet.
        </p>
      }
    />
  );
}

export default function AccreditationTimeline({
  initialRows,
  onSave,
  timeline,
  canEdit,
  gameId,
  nsoId,
}: AccreditationTimelineProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<{
    memberId: string;
    period: TimelinePeriod;
  } | null>(null);

  const save = async (rows: TeamJourneyRow[]) => {
    const result = await onSave(rows);
    router.refresh();
    return result;
  };

  if (!timeline) {
    return <NoDatesTable initialRows={initialRows} onSave={save} />;
  }

  const select = (period: TimelinePeriod) => {
    setEditing({ memberId: period.gameMemberId, period });
    setOpen(true);
  };

  return (
    <>
      <TimelineTable
        initialRows={initialRows}
        onSave={save}
        timeline={timeline}
        canEdit={canEdit}
        onAdd={() => {
          setEditing(null);
          setOpen(true);
        }}
        onSelect={select}
      />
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
    </>
  );
}
