// AI contribution: 75%
import { useState, useMemo } from 'react';
import { useGrid } from '@/hooks/useGrid';
import type { TeamJourneyRow } from './types';

export function useTeamJourneyGrid(
  initialRows: TeamJourneyRow[],
  onSave: (rows: TeamJourneyRow[]) => void | Promise<unknown>,
) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [staffHasValidationError, setStaffHasValidationError] = useState(false);
  const [athleteHasValidationError, setAthleteHasValidationError] =
    useState(false);

  const rows = useMemo(
    () =>
      initialRows.map((row) => ({
        ...row,
        clientId: row.clientId || row.id || crypto.randomUUID(),
      })),
    [initialRows],
  );

  const grid = useGrid(rows, createEmptyStaffRow, onSave);

  const updateStaffRows = (updated: TeamJourneyRow[]) =>
    updateSection(grid.setRows, updated, 'staff');

  const updateAthleteRows = (updated: TeamJourneyRow[]) =>
    updateSection(grid.setRows, updated, 'athlete');

  const handleSave = () =>
    saveGrid(
      grid,
      staffHasValidationError || athleteHasValidationError,
      setIsSaving,
      setSaveError,
    );

  const handleRemoveRow = (clientId: string) =>
    grid.setRows((current) =>
      current.filter((row) => row.clientId !== clientId),
    );

  return {
    ...grid,
    isSaving,
    saveError,
    handleSave,
    handleRemoveRow,
    setStaffHasValidationError,
    setAthleteHasValidationError,
    updateStaffRows,
    updateAthleteRows,
    handleAddStaff: () =>
      grid.setRows((current) => [...current, createEmptyStaffRow()]),
    handleAddAthlete: () =>
      grid.setRows((current) => [...current, createEmptyAthleteRow()]),
  };
}

function updateSection(
  setRows: ReturnType<typeof useGrid<TeamJourneyRow>>['setRows'],
  updated: TeamJourneyRow[],
  type: TeamJourneyRow['memberType'],
) {
  const updatedById = new Map(updated.map((row) => [row.clientId, row]));

  setRows((current) =>
    current.map((row) =>
      row.memberType === type ? (updatedById.get(row.clientId) ?? row) : row,
    ),
  );
}

async function saveGrid(
  grid: ReturnType<typeof useGrid<TeamJourneyRow>>,
  hasValidationErrors: boolean,
  setIsSaving: (value: boolean) => void,
  setSaveError: (value: string | null) => void,
) {
  setSaveError(null);

  if (hasValidationErrors) {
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
}

function createEmptyStaffRow(): TeamJourneyRow {
  return {
    ...createEmptyRow(),
    memberType: 'staff',
  };
}

function createEmptyAthleteRow(): TeamJourneyRow {
  return {
    ...createEmptyRow(),
    memberType: 'athlete',
  };
}

function createEmptyRow() {
  return {
    id: '',
    clientId: crypto.randomUUID(),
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
