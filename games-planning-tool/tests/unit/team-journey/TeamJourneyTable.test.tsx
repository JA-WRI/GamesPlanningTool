import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import TeamJourneyTable from '@/features/team-journey/components/TeamJourneyTable/TeamJourneyTable';
import type { TeamJourneyRow } from '@/features/team-journey/components/TeamJourneyTable/types';

const mocks = vi.hoisted(() => {
  const grid = {
    rows: [] as TeamJourneyRow[],
    isEditing: false,
    isSaving: false,
    saveError: null as string | null,
    setIsEditing: vi.fn(),
    handleCancel: vi.fn(),
    handleSave: vi.fn(),
    handleRemoveRow: vi.fn(),
    handleAddStaff: vi.fn(),
    handleAddAthlete: vi.fn(),
    setStaffHasValidationError: vi.fn(),
    setAthleteHasValidationError: vi.fn(),
    updateStaffRows: vi.fn(),
    updateAthleteRows: vi.fn(),
  };

  return { grid };
});

vi.mock(
  '@/features/team-journey/components/TeamJourneyTable/useTeamJourneyGrid',
  () => ({
    useTeamJourneyGrid: () => mocks.grid,
  }),
);

vi.mock(
  '@/features/team-journey/components/TeamJourneyTable/TeamJourneyHeader',
  () => ({
    default: ({
      isPreview,
      setIsPreview,
      onEdit,
      onCancel,
      searchQuery,
      onSearchChange,
      columnsMenu,
    }: {
      isPreview: boolean;
      setIsPreview: (value: boolean) => void;
      onEdit: () => void;
      onCancel: () => void;
      searchQuery: string;
      onSearchChange: (value: string) => void;
      columnsMenu?: ReactNode;
    }) => (
      <div>
        <button onClick={onEdit}>Edit</button>
        <button onClick={() => setIsPreview(!isPreview)}>Preview</button>
        <button onClick={onCancel}>Cancel</button>
        <input
          aria-label="Search"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
        />
        {columnsMenu}
      </div>
    ),
  }),
);

vi.mock(
  '@/features/team-journey/components/TeamJourneyTable/TeamJourneySections',
  () => ({
    default: ({
      staffRows,
      athleteRows,
      isEditing,
      onStaffRowsChange,
      onAthleteRowsChange,
      onRemoveRow,
      pinnedFields,
      hiddenFields,
    }: {
      staffRows: TeamJourneyRow[];
      athleteRows: TeamJourneyRow[];
      isEditing: boolean;
      onStaffRowsChange: (rows: TeamJourneyRow[]) => void;
      onAthleteRowsChange: (rows: TeamJourneyRow[]) => void;
      onRemoveRow: (row: TeamJourneyRow) => void;
      pinnedFields?: string[];
      hiddenFields?: string[];
    }) => (
      <div>
        <div data-testid="pinned-fields">{pinnedFields?.join(',')}</div>
        <div data-testid="hidden-fields">{hiddenFields?.join(',')}</div>
        <div data-testid="staff-rows">
          {staffRows.map((row) => row.firstName).join(',')}
        </div>
        <div data-testid="athlete-rows">
          {athleteRows.map((row) => row.firstName).join(',')}
        </div>
        <div data-testid="is-editing">{String(isEditing)}</div>
        <button onClick={() => onRemoveRow(staffRow)}>Remove Staff</button>
        <button
          onClick={() =>
            onStaffRowsChange([{ ...staffRows[0], firstName: 'Updated Staff' }])
          }
        >
          Update Staff
        </button>

        <button
          onClick={() =>
            onAthleteRowsChange([
              { ...athleteRows[0], firstName: 'Updated Athlete' },
            ])
          }
        >
          Update Athlete
        </button>
      </div>
    ),
  }),
);

const staffRow: TeamJourneyRow = {
  id: '1',
  clientId: '1',
  memberType: 'staff',
  firstName: 'Alex',
  lastName: 'Martin',
  gender: 'F',
  gamesRole: 'Coach',
  fundedBy: 'COC',
  outfittingBag: '',
  gamesArrival: '',
  gamesDeparture: '',
  requestRoomNotes: '',
  clothing: '',
};

const athleteRow: TeamJourneyRow = {
  id: '2',
  clientId: '2',
  memberType: 'athlete',
  firstName: 'Jordan',
  lastName: 'Smith',
  gender: 'M',
  eventsDiscipline: '400m',
  fundedBy: 'NSO',
  outfittingBag: '',
  gamesArrival: '',
  gamesDeparture: '',
  requestRoomNotes: '',
  clothing: '',
};

const initialRows = [staffRow, athleteRow];

describe('TeamJourneyTable', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.grid.rows = initialRows;
    mocks.grid.isEditing = false;
    mocks.grid.isSaving = false;
    mocks.grid.saveError = null;
  });

  it('displays staff and athlete rows in their respective sections', () => {
    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    expect(screen.getByTestId('staff-rows')).toHaveTextContent('Alex');
    expect(screen.getByTestId('athlete-rows')).toHaveTextContent('Jordan');
  });

  it('filters rows using the search query', () => {
    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), {
      target: { value: 'Alex' },
    });

    expect(screen.getByTestId('staff-rows')).toHaveTextContent('Alex');
    expect(screen.getByTestId('athlete-rows')).toBeEmptyDOMElement();
  });

  it('enables editing when Edit is clicked', () => {
    mocks.grid.setIsEditing.mockImplementation((value) => {
      mocks.grid.isEditing = value;
    });

    const { rerender } = render(
      <TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

    rerender(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    expect(mocks.grid.setIsEditing).toHaveBeenCalledWith(true);
    expect(screen.getByTestId('is-editing')).toHaveTextContent('true');
  });

  it('disables editing when Preview is enabled', () => {
    mocks.grid.isEditing = true;

    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));

    expect(screen.getByTestId('is-editing')).toHaveTextContent('false');
  });

  it('cancels editing and exits preview when Cancel is clicked', () => {
    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mocks.grid.handleCancel).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Preview' })).toBeInTheDocument();
  });

  it('passes updated staff rows to the staff update callback', () => {
    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Update Staff' }));

    expect(mocks.grid.updateStaffRows).toHaveBeenCalledWith([
      { ...staffRow, firstName: 'Updated Staff' },
    ]);
  });

  it('passes updated athlete rows to the athlete update callback', () => {
    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Update Athlete' }));

    expect(mocks.grid.updateAthleteRows).toHaveBeenCalledWith([
      { ...athleteRow, firstName: 'Updated Athlete' },
    ]);
  });

  it('disables editing while the grid is saving', () => {
    mocks.grid.isEditing = true;
    mocks.grid.isSaving = true;

    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    expect(screen.getByTestId('is-editing')).toHaveTextContent('false');
  });

  it('pins the name columns by default', () => {
    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    expect(screen.getByTestId('pinned-fields')).toHaveTextContent(
      'firstName,lastName',
    );
  });

  it('hides selected columns and keeps the name columns unhideable', () => {
    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Hidden Columns' }));

    expect(screen.getByRole('checkbox', { name: 'First Name' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Last Name' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Gender' }));

    expect(screen.getAllByTestId('hidden-fields')[0]).toHaveTextContent(
      'gender',
    );
  });

  it('passes the selected row to the remove handler', () => {
    render(<TeamJourneyTable initialRows={initialRows} onSave={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Staff' }));

    expect(mocks.grid.handleRemoveRow).toHaveBeenCalledWith(staffRow.clientId);
  });
});
