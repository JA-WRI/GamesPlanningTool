// AI contribution: less than 50% AI-generated
'use client';

import { useState } from 'react';
import type { TeamJourneyTableProps } from './types';
import { staffColumns, athleteColumns } from './teamJourneyColumns';
import { filterTeamJourneyRows } from './teamJourneyHelpers';
import { useTeamJourneyGrid } from './useTeamJourneyGrid';
import TeamJourneyToolbar from './TeamJourneyToolbar';
import TeamJourneySection from './TeamJourneySection';
import GridHeaderPage from '@/components/commons/GridHeader';

export default function TeamJourneyTable({
  initialRows,
  onSave,
}: TeamJourneyTableProps) {
  const grid = useTeamJourneyGrid(initialRows, onSave);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPreview, setIsPreview] = useState(false);

  const filteredRows = filterTeamJourneyRows(grid.rows, searchQuery);

  const handleEditToggle = () => {
    grid.setIsEditing(true);
    setIsPreview(false);
  };

  const handleCancel = () => {
    grid.handleCancel();
    setIsPreview(false);
  };

  return (
    <div className="w-full space-y-6">
      <GridHeaderPage
        title="Team Journey"
        description="Manage your staff and athletes' Games details."
        isEditing={grid.isEditing}
        isPreview={isPreview}
        isSaving={grid.isSaving}
        onEditToggle={handleEditToggle}
        onPreviewToggle={setIsPreview}
        onCancel={handleCancel}
        onSave={grid.handleSave}
      />

      <TeamJourneyToolbar
        searchQuery={searchQuery}
        saveError={grid.saveError}
        onSearchChange={setSearchQuery}
      />

      <TeamJourneySection
        title="Staff"
        rows={filteredRows.filter((row) => row.memberType === 'staff')}
        columns={staffColumns}
        isEditing={grid.isEditing && !grid.isSaving && !isPreview}
        onRowsChange={grid.updateStaffRows}
      />

      <TeamJourneySection
        title="Athletes"
        rows={filteredRows.filter((row) => row.memberType === 'athlete')}
        columns={athleteColumns}
        isEditing={grid.isEditing && !grid.isSaving && !isPreview}
        onRowsChange={grid.updateAthleteRows}
      />
    </div>
  );
}
