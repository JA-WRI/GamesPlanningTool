// AI contribution: less than 50% AI-generated
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TeamJourneyToolbar from '@/features/team-journey/components/TeamJourneyTable/TeamJourneyToolbar';
import { useState } from 'react';

function TestToolbar() {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <TeamJourneyToolbar
      searchQuery={searchQuery}
      saveError={null}
      onSearchChange={setSearchQuery}
    />
  );
}

describe('TeamJourneyToolbar', () => {
  it('updates the search query when the user types', async () => {
    const user = userEvent.setup();

    render(<TestToolbar />);

    const searchInput = screen.getByPlaceholderText(
      'Search staff and athletes...',
    );

    await user.type(searchInput, 'Alex');

    expect(searchInput).toHaveValue('Alex');
  });

  it('displays the save error when one exists', () => {
    render(
      <TeamJourneyToolbar
        searchQuery=""
        saveError="Unable to save your changes. Please try again."
        onSearchChange={vi.fn()}
      />,
    );

    expect(
      screen.getByText('Unable to save your changes. Please try again.'),
    ).toBeInTheDocument();
  });

  it('does not display an error when saveError is null', () => {
    render(
      <TeamJourneyToolbar
        searchQuery=""
        saveError={null}
        onSearchChange={vi.fn()}
      />,
    );

    expect(screen.queryByText(/unable to save/i)).not.toBeInTheDocument();
  });

  it('renders the columns menu next to the search bar', () => {
    render(
      <TeamJourneyToolbar
        searchQuery=""
        saveError={null}
        onSearchChange={vi.fn()}
        columnsMenu={<button type="button">Pinned Columns</button>}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Pinned Columns' }),
    ).toBeInTheDocument();
  });

  it('renders the toolbar actions next to the search bar', () => {
    render(
      <TeamJourneyToolbar
        searchQuery=""
        saveError={null}
        onSearchChange={vi.fn()}
        toolbarActions={<button type="button">Add Accreditation</button>}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Add Accreditation' }),
    ).toBeInTheDocument();
  });
});
