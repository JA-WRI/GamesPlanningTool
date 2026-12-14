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
  onStaffValidationChange?: (hasError: boolean) => void;
  onAthleteValidationChange?: (hasError: boolean) => void;
}

export default function TeamJourneySections({
  staffRows,
  athleteRows,
  isEditing,
  onStaffRowsChange,
  onAthleteRowsChange,
  onStaffValidationChange,
  onAthleteValidationChange,
}: TeamJourneySectionsProps) {
  return (
    <>
      <TeamJourneySection
        title="Staff"
        rows={staffRows}
        columns={staffColumns}
        isEditing={isEditing}
        onRowsChange={onStaffRowsChange}
        onValidationChange={onStaffValidationChange}
      />

      <TeamJourneySection
        title="Athletes"
        rows={athleteRows}
        columns={athleteColumns}
        isEditing={isEditing}
        onRowsChange={onAthleteRowsChange}
        onValidationChange={onAthleteValidationChange}
      />
    </>
  );
}
