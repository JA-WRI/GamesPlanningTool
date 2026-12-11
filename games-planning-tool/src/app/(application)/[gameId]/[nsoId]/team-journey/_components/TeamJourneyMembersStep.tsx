// AI contribution: 50% or more generated (extracted from TeamJourneyClient.tsx)
'use client';

import TeamJourneyTable from '@/features/team-journey/components/TeamJourneyTable/TeamJourneyTable';
import type { TeamJourneyMembers } from '@/server/queries/teamjourneyDb';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';
import { mapTeamJourneyMembers } from '@/features/team-journey/components/TeamJourneyTable/teamJourneyMappers';

type Props = {
  members: TeamJourneyMembers;
  onSave: (rows: TeamJourneyRow[]) => Promise<unknown>;
};

export default function TeamJourneyMembersStep({ members, onSave }: Props) {
  const initialRows = mapTeamJourneyMembers(members);

  return <TeamJourneyTable initialRows={initialRows} onSave={onSave} />;
}
