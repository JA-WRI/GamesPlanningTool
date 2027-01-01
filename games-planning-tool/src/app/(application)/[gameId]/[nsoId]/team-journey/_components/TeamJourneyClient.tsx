// AI contribution: 50% or more AI-generated
'use client';
import { Alert } from '@mui/material';
import TeamJourneyStepper from '@/features/team-journey/components/TeamJourneyStepper';
import StepNavButtons from '@/features/team-journey/components/StepNavButtons';
import { type JourneyStepStatuses } from '@/features/team-journey/lib/stepperLogic';
import type { TimelineData } from '@/features/accreditation/lib/timelineLogic';
import type {
  MedalObjectiveRow,
  MedalRow,
  TeamSizeRow,
} from '@/features/team-size/lib/teamSizeGridLogic';
import type { DisciplineGridRow } from '@/features/team-size/lib/disciplineGridLogic';
import {
  type SavedTeamJourney,
  useTeamJourneyState,
} from './useTeamJourneyState';
import type { TeamJourneyMembers } from '@/server/queries/teamjourneyDb';
import { useTeamJourneySaves } from './useTeamJourneySaves';
import { useJourneyNavigation } from './useJourneyNavigation';
import TeamSizeStepContainer from './TeamSizeStepContainer';
import TeamJourneyMembersStep from './TeamJourneyMembersStep';

type TeamJourneyClientProps = {
  gameId: string;
  nsoId: string;
  saved: SavedTeamJourney;
  stepStatuses: JourneyStepStatuses;
  timeline: TimelineData | null;
  canEdit: boolean;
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
    performance?: MedalObjectiveRow[];
    medalPotential?: MedalRow[];
    estimateNotes?: string;
    disciplineNotes?: string;
  };
  members: TeamJourneyMembers;
};

export default function TeamJourneyClient({
  gameId,
  nsoId,
  saved,
  stepStatuses,
  timeline,
  canEdit,
  draftKeys,
  initialDrafts,
  members,
}: TeamJourneyClientProps) {
  const { currentStep, goToStep } = useJourneyNavigation();
  const state = useTeamJourneyState(saved);
  const saves = useTeamJourneySaves(gameId, nsoId);

  return (
    <div className="min-h-screen bg-white px-10 py-8">
      <TeamJourneyStepper
        currentStep={currentStep}
        statuses={stepStatuses}
        onStepChange={goToStep}
      />
      {saves.saveFailed && (
        <Alert severity="error">
          Your last change was not saved. Please try again.
        </Alert>
      )}
      <div hidden={currentStep !== 1}>
        <TeamSizeStepContainer
          teamSize={state.teamSize}
          setTeamSize={state.setTeamSize}
          disciplines={state.disciplines}
          setDisciplines={state.setDisciplines}
          medalRows={state.medalRows}
          setMedalRows={state.setMedalRows}
          saveToDb={saves.saveToDb}
          saveMedals={saves.saveMedals}
          draftKeys={draftKeys}
          initialDrafts={initialDrafts}
        />
      </div>
      <div hidden={currentStep !== 2}>
        <TeamJourneyMembersStep
          members={members}
          onSave={saves.saveMembers}
          timeline={timeline}
          canEdit={canEdit}
          gameId={gameId}
          nsoId={nsoId}
        />
      </div>
      <StepNavButtons currentStep={currentStep} onStepChange={goToStep} />
    </div>
  );
}
