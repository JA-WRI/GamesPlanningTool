// AI contribution: 75%
import { useState } from 'react';
import { useGrid } from '@/hooks/useGrid';
import type { TeamJourneyRow } from './types';

export function useTeamJourneyGrid(
  initialRows: TeamJourneyRow[],
  onSave: (rows: TeamJourneyRow[]) => void | Promise<unknown>,
) {
  const grid = useGrid(initialRows, () => createEmptyRow(), onSave);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [staffHasValidationError, setStaffHasValidationError] = useState(false);
  const [athleteHasValidationError, setAthleteHasValidationError] =
    useState(false);

  const updateSection = (
    updated: TeamJourneyRow[],
    type: TeamJourneyRow['memberType'],
  ) => {
    const updatedById = new Map(updated.map((row) => [row.id, row]));
    grid.setRows((current) =>
      current.map((row) =>
        row.memberType === type ? (updatedById.get(row.id) ?? row) : row,
      ),
    );
  };

  const handleSave = async () => {
    setSaveError(null);
    if (staffHasValidationError || athleteHasValidationError) {
      setSaveError('Please fix invalid values before saving.');
      return;
    }

    setIsSaving(true);
    try {
      await grid.handleSave();
    } catch {
      setSaveError('Unable to save your changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return {
    ...grid,
    isSaving,
    saveError,
    handleSave,
    setStaffHasValidationError,
    setAthleteHasValidationError,
    updateStaffRows: (rows: TeamJourneyRow[]) => updateSection(rows, 'staff'),
    updateAthleteRows: (rows: TeamJourneyRow[]) =>
      updateSection(rows, 'athlete'),
  };
}

function createEmptyRow(): TeamJourneyRow {
  return {
    id: '',
    memberType: 'staff',
    firstName: '',
    lastName: '',
    gender: '',
    fundedBy: '',
    outfittingBag: '',
    gamesArrival: '',
    gamesDeparture: '',
    requestRoomNotes: '',
    clothing: '',
  };
}
