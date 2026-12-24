// AI contribution: less than 50% AI-generated
'use client';

import type { TeamJourneyTableProps } from './types';
import { filterTeamJourneyRows } from './teamJourneyHelpers';
import { useTeamJourneyGrid } from './useTeamJourneyGrid';
import { useTeamJourneyTableControls } from './useTeamJourneyTableControls';
import PinnedColumnsMenu from './PinnedColumnsMenu';
import TeamJourneyHeader from './TeamJourneyHeader';
import TeamJourneySections from './TeamJourneySections';
import Paper from '@mui/material/Paper';

export default function TeamJourneyTable({
  initialRows,
  onSave,
  timelineHeader,
  renderRowTimeline,
  timelineInfo,
  toolbarActions,
}: TeamJourneyTableProps) {
  const grid = useTeamJourneyGrid(initialRows, onSave);
  const controls = useTeamJourneyTableControls(grid);
  const filteredRows = filterTeamJourneyRows(grid.rows, controls.searchQuery);

  return (
    <Paper
      elevation={1}
      sx={{ width: '100%', borderRadius: 5, overflow: 'hidden' }}
    >
      <div className="p-4 space-y-4">
        <TeamJourneyHeader
          grid={grid}
          isPreview={controls.isPreview}
          setIsPreview={controls.setIsPreview}
          onEdit={controls.handleEdit}
          onCancel={controls.handleCancel}
          searchQuery={controls.searchQuery}
          onSearchChange={controls.setSearchQuery}
          columnsMenu={
            <PinnedColumnsMenu
              pinned={controls.pinnedFields}
              onToggle={controls.togglePinned}
            />
          }
          toolbarActions={toolbarActions}
        />
        {timelineInfo}
        <TeamJourneySections
          staffRows={filteredRows.filter((row) => row.memberType === 'staff')}
          athleteRows={filteredRows.filter(
            (row) => row.memberType === 'athlete',
          )}
          isEditing={grid.isEditing && !grid.isSaving && !controls.isPreview}
          onStaffRowsChange={grid.updateStaffRows}
          onAthleteRowsChange={grid.updateAthleteRows}
          onAddStaff={grid.handleAddStaff}
          onAddAthlete={grid.handleAddAthlete}
          onStaffValidationChange={grid.setStaffHasValidationError}
          onAthleteValidationChange={grid.setAthleteHasValidationError}
          onRemoveRow={(row) => grid.handleRemoveRow(row.clientId)}
          timelineHeader={timelineHeader}
          renderRowTimeline={renderRowTimeline}
          pinnedFields={controls.pinnedFields}
        />
      </div>
    </Paper>
  );
}
