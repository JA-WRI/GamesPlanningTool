// AI contribution: 50% or more generated (extracted from TeamJourneyClient.tsx)
'use client';

import TeamSizeStep from '@/features/team-size/components/TeamSizeStep';
import type { TeamSize } from '@/features/team-size/lib/teamSizeLogic';
import type {
  DisciplineBreakdown,
  MedalRow,
  TeamSizeRow,
} from '@/features/team-size/lib/teamSizeGridLogic';
import type { DisciplineGridRow } from '@/features/team-size/lib/disciplineGridLogic';

type Props = {
  teamSize: TeamSize;
  setTeamSize: (value: TeamSize) => void;
  disciplines: DisciplineBreakdown;
  setDisciplines: (value: DisciplineBreakdown) => void;
  medalRows: MedalRow[];
  setMedalRows: (value: MedalRow[]) => void;
  saveToDb: (
    teamSize: TeamSize,
    disciplines: DisciplineBreakdown,
  ) => Promise<void>;
  saveMedals: (rows: MedalRow[]) => Promise<void>;
  draftKeys: {
    estimate: string;
    disciplines: string;
    performance: string;
    medalPotential: string;
    estimateNotes: string;
    disciplineNotes: string;
  };
  initialDrafts: {
    estimate?: TeamSizeRow[];
    disciplines?: DisciplineGridRow[];
    performance?: import('@/features/team-size/lib/teamSizeGridLogic').MedalObjectiveRow[];
    medalPotential?: MedalRow[];
    estimateNotes?: string;
    disciplineNotes?: string;
  };
};

export default function TeamSizeStepContainer(props: Props) {
  return (
    <TeamSizeStep
      teamSize={props.teamSize}
      onTeamSizeSave={async (next) => {
        await props.saveToDb(next, props.disciplines);
        props.setTeamSize(next);
      }}
      disciplines={props.disciplines}
      onDisciplinesSave={async (next) => {
        await props.saveToDb(props.teamSize, next);
        props.setDisciplines(next);
      }}
      medalRows={props.medalRows}
      onMedalRowsSave={async (next) => {
        await props.saveMedals(next);
        props.setMedalRows(next);
      }}
      draftKeys={props.draftKeys}
      initialDrafts={props.initialDrafts}
    />
  );
}
