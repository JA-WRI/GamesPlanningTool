// AI contribution: 50% or more AI-generated.
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import TeamJourneyTable from '@/features/team-journey/components/TeamJourneyTable/TeamJourneyTable';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';
import {
  gameDays,
  timelineRange,
  typeStyles,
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

type TypeMap = Record<number, { name: string; color: string }>;
type HotelMap = Record<string, { name: string }>;

function makeRowRenderer(
  timeline: TimelineData,
  start: string,
  end: string,
  dayCount: number,
  hotels: HotelMap,
  types: TypeMap,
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
        types={types}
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
  const periods = timeline.members.flatMap((member) => member.periods);
  const range = timelineRange(timeline.start, timeline.end, periods);
  const days = gameDays(range.start, range.end);
  const types = typeStyles(timeline.types);
  const hotels = Object.fromEntries(
    timeline.hotels.map((hotel) => [hotel.id, { name: hotel.name }]),
  );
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
        showTimeline ? (
          <TimelineLegend types={timeline.types} styles={types} />
        ) : (
          <p className="text-sm text-muted">The game dates are not valid.</p>
        )
      }
      timelineHeader={showTimeline ? <TimelineHeader days={days} /> : undefined}
      renderRowTimeline={
        showTimeline
          ? makeRowRenderer(
              timeline,
              range.start,
              range.end,
              days.length,
              hotels,
              types,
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
