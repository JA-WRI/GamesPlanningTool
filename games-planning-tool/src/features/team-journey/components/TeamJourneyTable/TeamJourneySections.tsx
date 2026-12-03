// AI contribution: less than 50% AI-generated
import type { TeamJourneyRow } from './types';
import { staffColumns, athleteColumns } from './teamJourneyColumns';
import TeamJourneySection from './TeamJourneySection';

interface TeamJourneySectionsProps {
  staffRows: TeamJourneyRow[];
  athleteRows: TeamJourneyRow[];
  isEditing: boolean;
  onStaffRowsChange: (rows: TeamJourneyRow[]) => void;
  onAthleteRowsChange: (rows: TeamJourneyRow[]) => void;
}

export default function TeamJourneySections({
  staffRows,
  athleteRows,
  isEditing,
  onStaffRowsChange,
  onAthleteRowsChange,
}: TeamJourneySectionsProps) {
  return (
    <>
      <TeamJourneySection
        title="Staff"
        rows={staffRows}
        columns={staffColumns}
        isEditing={isEditing}
        onRowsChange={onStaffRowsChange}
      />

      <TeamJourneySection
        title="Athletes"
        rows={athleteRows}
        columns={athleteColumns}
        isEditing={isEditing}
        onRowsChange={onAthleteRowsChange}
      />
    </>
  );
}
