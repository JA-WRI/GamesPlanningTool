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
      'Please fix invalid rank values before saving.',
    );
  });
});
