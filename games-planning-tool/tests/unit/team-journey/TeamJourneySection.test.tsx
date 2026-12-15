// AI contribution: less than 50% AI-generated
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TeamJourneySection from '@/features/team-journey/components/TeamJourneyTable/TeamJourneySection';
import { MOCK_ROWS, MOCK_COLUMNS } from './fixtures';

vi.mock('@/components/commons/Grid', () => ({
  default: vi.fn(
    ({
      columns,
      rows,
      isEditing,
      allowDelete,
      allowAddRow,
      minWidth,
      onRemoveRow,
    }) => (
      <div data-testid="team-journey-grid">
        <span>{rows.length} rows</span>
        <span>{columns.length} columns</span>
        <span>{String(isEditing)}</span>
        <span>{String(allowDelete)}</span>
        <span>{String(allowAddRow)}</span>
        <span>{minWidth}</span>
        {onRemoveRow && (
          <button onClick={() => onRemoveRow(rows[0])}>Remove row</button>
        )}
      </div>
    ),
  ),
}));

describe('TeamJourneySection', () => {
  it('renders the section title and member count', () => {
    render(
      <TeamJourneySection
        title="Staff"
        rows={MOCK_ROWS}
        columns={MOCK_COLUMNS}
        isEditing={false}
        onRowsChange={vi.fn()}
        onRemoveRow={vi.fn()}
      />,
    );

    expect(screen.getByText('Staff')).toBeInTheDocument();
    expect(screen.getByText('2 members')).toBeInTheDocument();
  });

  it('renders the Grid when the section is expanded', () => {
    render(
      <TeamJourneySection
        title="Staff"
        rows={MOCK_ROWS}
        columns={MOCK_COLUMNS}
        isEditing={false}
        onRowsChange={vi.fn()}
        onRemoveRow={vi.fn()}
      />,
    );

    expect(screen.getByTestId('team-journey-grid')).toBeInTheDocument();
  });

  it('collapses the section when its header is clicked', async () => {
    const user = userEvent.setup();

    render(
      <TeamJourneySection
        title="Staff"
        rows={MOCK_ROWS}
        columns={MOCK_COLUMNS}
        isEditing={false}
        onRowsChange={vi.fn()}
        onRemoveRow={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /staff/i }));

    expect(screen.queryByTestId('team-journey-grid')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /staff/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('expands the section again when its header is clicked', async () => {
    const user = userEvent.setup();

    render(
      <TeamJourneySection
        title="Staff"
        rows={MOCK_ROWS}
        columns={MOCK_COLUMNS}
        isEditing={false}
        onRowsChange={vi.fn()}
        onRemoveRow={vi.fn()}
      />,
    );

    const sectionButton = screen.getByRole('button', { name: /staff/i });

    await user.click(sectionButton);
    await user.click(sectionButton);

    expect(screen.getByTestId('team-journey-grid')).toBeInTheDocument();
    expect(sectionButton).toHaveAttribute('aria-expanded', 'true');
  });

  it('passes the correct configuration to the Grid', () => {
    render(
      <TeamJourneySection
        title="Athletes"
        rows={MOCK_ROWS}
        columns={MOCK_COLUMNS}
        isEditing={true}
        onRowsChange={vi.fn()}
        onRemoveRow={vi.fn()}
      />,
    );

    const grid = screen.getByTestId('team-journey-grid');

    expect(grid).toHaveTextContent('2 rows');
    expect(grid).toHaveTextContent('2 columns');
    expect(grid).toHaveTextContent('true');
    expect(grid).toHaveTextContent('false');
    expect(grid).toHaveTextContent('1800');
  });

  it('passes the remove-row callback to Grid', async () => {
    const user = userEvent.setup();
    const onRemoveRow = vi.fn();

    render(
      <TeamJourneySection
        title="Staff"
        rows={MOCK_ROWS}
        columns={MOCK_COLUMNS}
        isEditing={true}
        onRowsChange={vi.fn()}
        onRemoveRow={onRemoveRow}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Remove row' }));

    expect(onRemoveRow).toHaveBeenCalledWith(MOCK_ROWS[0]);
  });
});
