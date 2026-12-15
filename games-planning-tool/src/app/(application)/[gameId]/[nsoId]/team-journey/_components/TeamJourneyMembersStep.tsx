// AI contribution: 50% or more AI-generated
'use client';

import AccreditationTimeline from '@/features/accreditation/components/AccreditationTimeline/AccreditationTimeline';
import type { TimelineData } from '@/features/accreditation/lib/timelineLogic';
import type { TeamJourneyMembers } from '@/server/queries/teamjourneyDb';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';
import { mapTeamJourneyMembers } from '@/features/team-journey/components/TeamJourneyTable/teamJourneyMappers';

type Props = {
  members: TeamJourneyMembers;
  onSave: (rows: TeamJourneyRow[]) => Promise<unknown>;
  timeline: TimelineData | null;
  canEdit: boolean;
  gameId: string;
  nsoId: string;
};

export default function TeamJourneyMembersStep({
  members,
  onSave,
  timeline,
  canEdit,
  gameId,
  nsoId,
}: Props) {
  return (
    <AccreditationTimeline
      initialRows={mapTeamJourneyMembers(members)}
      onSave={onSave}
      timeline={timeline}
      canEdit={canEdit}
      gameId={gameId}
      nsoId={nsoId}
    />
  );
}
