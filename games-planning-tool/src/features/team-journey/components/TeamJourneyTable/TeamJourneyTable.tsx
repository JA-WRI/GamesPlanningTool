// AI contribution: less than 50% AI-generated
'use client';

import { useState } from 'react';
import type { TeamJourneyTableProps } from './types';
import { filterTeamJourneyRows } from './teamJourneyHelpers';
import { useTeamJourneyGrid } from './useTeamJourneyGrid';
import TeamJourneyHeader from './TeamJourneyHeader';
import TeamJourneySections from './TeamJourneySections';
import Paper from '@mui/material/Paper';

export default function TeamJourneyTable({
  initialRows,
  onSave,
  timelineHeader,
  renderRowTimeline,
  timelineToolbar,
  toolbarActions,
}: TeamJourneyTableProps) {
  const grid = useTeamJourneyGrid(initialRows, onSave);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPreview, setIsPreview] = useState(false);

  const filteredRows = filterTeamJourneyRows(grid.rows, searchQuery);
  const isTableEditing = grid.isEditing && !grid.isSaving && !isPreview;

  const handleEditToggle = () => {
    grid.setIsEditing(true);
    setIsPreview(false);
  };

  const handleCancel = () => {
    grid.handleCancel();
    setIsPreview(false);
  };

  return (
    <Paper
      elevation={1}
      sx={{ width: '100%', borderRadius: 5, overflow: 'hidden' }}
    >
      <div className="p-4 space-y-4">
        <TeamJourneyHeader
          grid={grid}
          isPreview={isPreview}
          setIsPreview={setIsPreview}
          onEdit={handleEditToggle}
          onCancel={handleCancel}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          toolbarActions={toolbarActions}
        />
        {timelineToolbar}
        <TeamJourneySections
          staffRows={filteredRows.filter((row) => row.memberType === 'staff')}
          athleteRows={filteredRows.filter(
            (row) => row.memberType === 'athlete',
          )}
          isEditing={isTableEditing}
          onStaffRowsChange={grid.updateStaffRows}
          onAthleteRowsChange={grid.updateAthleteRows}
          onAddStaff={grid.handleAddStaff}
          onAddAthlete={grid.handleAddAthlete}
          onStaffValidationChange={grid.setStaffHasValidationError}
          onAthleteValidationChange={grid.setAthleteHasValidationError}
          onRemoveRow={(row) => grid.handleRemoveRow(row.clientId)}
          timelineHeader={timelineHeader}
          renderRowTimeline={renderRowTimeline}
        />
      </div>
    </Paper>
  );
}
