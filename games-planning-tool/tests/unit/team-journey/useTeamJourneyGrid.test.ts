// AI contribution: less than 50% AI-generated
import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGrid } from '@/hooks/useGrid';
import { useTeamJourneyGrid } from '@/features/team-journey/components/TeamJourneyTable/useTeamJourneyGrid';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';

vi.mock('@/hooks/useGrid', () => ({
  useGrid: vi.fn(),
}));

const mockedUseGrid = vi.mocked(useGrid);

const staffRow: TeamJourneyRow = {
  id: 'staff-1',
  clientId: 'staff-1',
  memberType: 'staff',
  firstName: 'Alex',
  lastName: 'Smith',
  gender: 'M',
  gamesRole: 'Coach',
  fundedBy: 'COC',
  outfittingBag: '',
  gamesArrival: '',
  gamesDeparture: '',
  requestRoomNotes: '',
  clothing: '',
};

const athleteRow: TeamJourneyRow = {
  id: 'athlete-1',
  clientId: 'athlete-1',
  memberType: 'athlete',
  firstName: 'Jordan',
  lastName: 'Lee',
  gender: 'F',
  eventsDiscipline: 'Swimming',
  fundedBy: 'NSO',
  outfittingBag: '',
  gamesArrival: '',
  gamesDeparture: '',
  requestRoomNotes: '',
  clothing: '',
};

describe('useTeamJourneyGrid', () => {
  let mockGrid: {
    rows: TeamJourneyRow[];
    setRows: ReturnType<typeof vi.fn>;
    handleSave: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockGrid = {
      rows: [staffRow, athleteRow],
      setRows: vi.fn(),
      handleSave: vi.fn().mockResolvedValue(undefined),
    };

    mockedUseGrid.mockReturnValue(mockGrid as never);
  });

  function applyRowsUpdate(callIndex = 0) {
    const updateRows = mockGrid.setRows.mock.calls[callIndex][0] as (
      rows: TeamJourneyRow[],
    ) => TeamJourneyRow[];

    return updateRows(mockGrid.rows);
  }

  it('initializes the grid with the provided rows', () => {
    const onSave = vi.fn();

    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], onSave),
    );

    expect(mockedUseGrid).toHaveBeenCalledWith(
      [staffRow, athleteRow],
      expect.any(Function),
      onSave,
    );

    expect(result.current.isSaving).toBe(false);
    expect(result.current.saveError).toBeNull();
  });

  it('updates staff rows without changing athlete rows', () => {
    const updatedStaff = {
      ...staffRow,
      firstName: 'Updated Alex',
    };

    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    act(() => {
      result.current.updateStaffRows([updatedStaff]);
    });

    expect(mockGrid.setRows).toHaveBeenCalledWith(expect.any(Function));

    const updateRows = mockGrid.setRows.mock.calls[0][0] as (
      rows: TeamJourneyRow[],
    ) => TeamJourneyRow[];

    const updatedRows = updateRows([staffRow, athleteRow]);

    expect(updatedRows).toEqual([updatedStaff, athleteRow]);
  });

  it('updates athlete rows without changing staff rows', () => {
    const updatedAthlete = {
      ...athleteRow,
      firstName: 'Updated Jordan',
    };

    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    act(() => {
      result.current.updateAthleteRows([updatedAthlete]);
    });

    const updateRows = mockGrid.setRows.mock.calls[0][0] as (
      rows: TeamJourneyRow[],
    ) => TeamJourneyRow[];

    const updatedRows = updateRows([staffRow, athleteRow]);

    expect(updatedRows).toEqual([staffRow, updatedAthlete]);
  });

  it('does not remove existing rows when an updated section omits them', () => {
    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    act(() => {
      result.current.updateStaffRows([]);
    });

    const updateRows = mockGrid.setRows.mock.calls[0][0] as (
      rows: TeamJourneyRow[],
    ) => TeamJourneyRow[];

    const updatedRows = updateRows([staffRow, athleteRow]);

    expect(updatedRows).toEqual([staffRow, athleteRow]);
  });

  it('calls the grid save handler when saving', async () => {
    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    await act(async () => {
      await result.current.handleSave();
    });

    expect(mockGrid.handleSave).toHaveBeenCalledTimes(1);
    expect(result.current.isSaving).toBe(false);
    expect(result.current.saveError).toBeNull();
  });

  it('sets isSaving while a save is in progress', async () => {
    let resolveSave!: () => void;

    mockGrid.handleSave.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveSave = resolve;
      }),
    );

    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    let savePromise!: Promise<void>;

    act(() => {
      savePromise = result.current.handleSave();
    });

    expect(result.current.isSaving).toBe(true);

    await act(async () => {
      resolveSave();
      await savePromise;
    });

    expect(result.current.isSaving).toBe(false);
  });

  it('sets an error message when saving fails', async () => {
    mockGrid.handleSave.mockRejectedValue(new Error('Save failed'));

    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    await act(async () => {
      await result.current.handleSave();
    });

    expect(result.current.saveError).toBe(
      'Unable to save your changes. Please try again.',
    );
    expect(result.current.isSaving).toBe(false);
  });

  it('clears the previous error when another save is attempted', async () => {
    mockGrid.handleSave
      .mockRejectedValueOnce(new Error('Save failed'))
      .mockResolvedValueOnce(undefined);

    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    await act(async () => {
      await result.current.handleSave();
    });

    expect(result.current.saveError).not.toBeNull();

    await act(async () => {
      await result.current.handleSave();
    });

    expect(result.current.saveError).toBeNull();
    expect(result.current.isSaving).toBe(false);
  });

  it('blocks saving when a section has validation errors', async () => {
    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    act(() => {
      result.current.setStaffHasValidationError(true);
    });

    await act(async () => {
      await result.current.handleSave();
    });

    expect(mockGrid.handleSave).not.toHaveBeenCalled();
    expect(result.current.saveError).toBe(
      'Please fix invalid values before saving.',
    );
  });

  it('adds typed staff and athlete rows', () => {
    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    act(() => result.current.handleAddStaff());
    act(() => result.current.handleAddAthlete());

    expect(mockGrid.setRows).toHaveBeenCalledTimes(2);
  });

  it('assigns unique clientIds to multiple new staff rows', () => {
    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    act(() => {
      result.current.handleAddStaff();
      result.current.handleAddStaff();
    });

    const addFirst = mockGrid.setRows.mock.calls[0][0] as (
      rows: TeamJourneyRow[],
    ) => TeamJourneyRow[];

    const addSecond = mockGrid.setRows.mock.calls[1][0] as (
      rows: TeamJourneyRow[],
    ) => TeamJourneyRow[];

    const rowsAfterFirstAdd = addFirst(mockGrid.rows);
    const rowsAfterSecondAdd = addSecond(rowsAfterFirstAdd);

    const newStaffRows = rowsAfterSecondAdd.filter(
      (row) => row.memberType === 'staff' && row.id === '',
    );

    expect(newStaffRows).toHaveLength(2);
    expect(newStaffRows[0].clientId).toBeTruthy();
    expect(newStaffRows[1].clientId).toBeTruthy();
    expect(newStaffRows[0].clientId).not.toBe(newStaffRows[1].clientId);
  });

  it('assigns a unique clientId to a new athlete row', () => {
    const { result } = renderHook(() =>
      useTeamJourneyGrid([staffRow, athleteRow], vi.fn()),
    );

    act(() => {
      result.current.handleAddAthlete();
    });

    const addRows = mockGrid.setRows.mock.calls[0][0] as (
      rows: TeamJourneyRow[],
    ) => TeamJourneyRow[];

    const updatedRows = addRows(mockGrid.rows);
    const newAthlete = updatedRows.find(
      (row) => row.memberType === 'athlete' && row.id === '',
    );

    expect(newAthlete).toBeDefined();
    expect(newAthlete?.clientId).toBeTruthy();
    expect(newAthlete?.clientId).not.toBe(athleteRow.clientId);
  });

  it('removes only the new row with the matching clientId', () => {
    const newStaff1: TeamJourneyRow = {
      ...staffRow,
      id: '',
      clientId: 'new-staff-1',
    };

    const newStaff2: TeamJourneyRow = {
      ...staffRow,
      id: '',
      clientId: 'new-staff-2',
      firstName: 'Taylor',
    };

    mockGrid.rows = [staffRow, newStaff1, newStaff2, athleteRow];

    const { result } = renderHook(() =>
      useTeamJourneyGrid(mockGrid.rows, vi.fn()),
    );

    act(() => {
      result.current.handleRemoveRow('new-staff-1');
    });

    const updatedRows = applyRowsUpdate();

    expect(updatedRows).toEqual([staffRow, newStaff2, athleteRow]);
  });

  it('does not remove existing rows when removing a new row', () => {
    const newStaff: TeamJourneyRow = {
      ...staffRow,
      id: '',
      clientId: 'new-staff',
    };

    mockGrid.rows = [staffRow, newStaff, athleteRow];

    const { result } = renderHook(() =>
      useTeamJourneyGrid(mockGrid.rows, vi.fn()),
    );

    act(() => {
      result.current.handleRemoveRow('new-staff');
    });

    const updatedRows = applyRowsUpdate();

    expect(updatedRows).toEqual([staffRow, athleteRow]);
  });
});
