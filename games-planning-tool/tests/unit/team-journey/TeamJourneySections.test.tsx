// AI contribution: less than 50% AI-generated
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import TeamJourneySection from '@/features/team-journey/components/TeamJourneyTable/TeamJourneySection';
import TeamJourneySections from '@/features/team-journey/components/TeamJourneyTable/TeamJourneySections';
import {
  staffColumns,
  athleteColumns,
} from '@/features/team-journey/components/TeamJourneyTable/teamJourneyColumns';
import { MOCK_ROWS } from './fixtures';

vi.mock(
  '@/features/team-journey/components/TeamJourneyTable/TeamJourneySection',
  () => ({
    default: vi.fn(({ title, rows, isEditing }) => (
      <div data-testid={`section-${title.toLowerCase()}`}>
        <span>{title}</span>
        <span>{rows.length} members</span>
        <span>{String(isEditing)}</span>
      </div>
    )),
  }),
);

describe('TeamJourneySections', () => {
  const staffRows = [MOCK_ROWS[0]];
  const athleteRows = [MOCK_ROWS[1]];

  const onStaffRowsChange = vi.fn();
  const onAthleteRowsChange = vi.fn();

  it('renders the Staff and Athletes sections', () => {
    render(
      <TeamJourneySections
        staffRows={staffRows}
        athleteRows={athleteRows}
        isEditing={false}
        onStaffRowsChange={onStaffRowsChange}
        onAthleteRowsChange={onAthleteRowsChange}
        onRemoveRow={vi.fn()}
      />,
    );

    expect(screen.getByTestId('section-staff')).toBeInTheDocument();
    expect(screen.getByTestId('section-athletes')).toBeInTheDocument();
  });

  it('passes the correct rows and columns to each section', () => {
    render(
      <TeamJourneySections
        staffRows={staffRows}
        athleteRows={athleteRows}
        isEditing={true}
        onStaffRowsChange={onStaffRowsChange}
        onAthleteRowsChange={onAthleteRowsChange}
        onRemoveRow={vi.fn()}
      />,
    );

    const calls = vi.mocked(TeamJourneySection).mock.calls;

    expect(calls).toHaveLength(2);

    expect(calls[0][0]).toMatchObject({
      title: 'Staff',
      rows: staffRows,
      columns: staffColumns,
      isEditing: true,
      onRowsChange: onStaffRowsChange,
    });

    expect(calls[1][0]).toMatchObject({
      title: 'Athletes',
      rows: athleteRows,
      columns: athleteColumns,
      isEditing: true,
      onRowsChange: onAthleteRowsChange,
    });
  });

  it('filters hidden columns but always keeps first and last name visible', () => {
    render(
      <TeamJourneySections
        staffRows={staffRows}
        athleteRows={athleteRows}
        isEditing={false}
        onStaffRowsChange={onStaffRowsChange}
        onAthleteRowsChange={onAthleteRowsChange}
        onRemoveRow={vi.fn()}
        hiddenFields={['gender', 'firstName', 'eventsDiscipline']}
      />,
    );

    const calls = vi.mocked(TeamJourneySection).mock.calls.slice(-2);
    const staffFields = calls[0][0].columns.map((column) => column.field);
    const athleteFields = calls[1][0].columns.map((column) => column.field);

    expect(staffFields).toContain('firstName');
    expect(staffFields).toContain('lastName');
    expect(staffFields).not.toContain('gender');
    expect(athleteFields).toContain('firstName');
    expect(athleteFields).toContain('lastName');
    expect(athleteFields).not.toContain('gender');
    expect(athleteFields).not.toContain('eventsDiscipline');
  });

  it('passes the editing state to both sections', () => {
    render(
      <TeamJourneySections
        staffRows={staffRows}
        athleteRows={athleteRows}
        isEditing={false}
        onStaffRowsChange={onStaffRowsChange}
        onAthleteRowsChange={onAthleteRowsChange}
        onRemoveRow={vi.fn()}
      />,
    );

    expect(screen.getAllByText('false')).toHaveLength(2);
  });
});
