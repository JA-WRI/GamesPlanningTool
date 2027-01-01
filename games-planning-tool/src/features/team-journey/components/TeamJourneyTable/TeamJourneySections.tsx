// AI contribution: less than 50% AI-generated
import type { ReactNode } from 'react';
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
  onAddStaff?: () => void;
  onAddAthlete?: () => void;
  onRemoveRow: (row: TeamJourneyRow) => void;
  timelineHeader?: ReactNode;
  renderRowTimeline?: (row: TeamJourneyRow) => ReactNode;
  pinnedFields?: string[];
}

export default function TeamJourneySections({
  staffRows,
  athleteRows,
  isEditing,
  onStaffRowsChange,
  onAthleteRowsChange,
  onStaffValidationChange,
  onAthleteValidationChange,
  onAddStaff,
  onAddAthlete,
  onRemoveRow,
  timelineHeader,
  renderRowTimeline,
  pinnedFields,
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
        onAddRow={onAddStaff}
        onRemoveRow={onRemoveRow}
        addButtonLabel="Add Staff"
        timelineHeader={staffRows.length ? timelineHeader : undefined}
        renderRowTimeline={staffRows.length ? renderRowTimeline : undefined}
        pinnedFields={pinnedFields}
      />

      <TeamJourneySection
        title="Athletes"
        rows={athleteRows}
        columns={athleteColumns}
        isEditing={isEditing}
        onRowsChange={onAthleteRowsChange}
        onValidationChange={onAthleteValidationChange}
        onAddRow={onAddAthlete}
        onRemoveRow={onRemoveRow}
        addButtonLabel="Add Athlete"
        timelineHeader={athleteRows.length ? timelineHeader : undefined}
        renderRowTimeline={athleteRows.length ? renderRowTimeline : undefined}
        pinnedFields={pinnedFields}
      />
    </>
  );
}
