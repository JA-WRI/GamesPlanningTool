// AI contribution: 50% or more AI-generated.
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PinnedColumnsMenu from '@/features/team-journey/components/TeamJourneyTable/PinnedColumnsMenu';

describe('PinnedColumnsMenu', () => {
  it('opens the column list from the Pinned Columns button', async () => {
    const user = userEvent.setup();
    render(
      <PinnedColumnsMenu
        pinned={['firstName', 'lastName']}
        onToggle={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Pinned Columns' }));

    expect(screen.getByRole('checkbox', { name: 'First Name' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Last Name' })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Games Role' }),
    ).not.toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Events/Discipline' }),
    ).toBeInTheDocument();
  });

  it('toggles a column when its checkbox is clicked', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<PinnedColumnsMenu pinned={['firstName']} onToggle={onToggle} />);

    await user.click(screen.getByRole('button', { name: 'Pinned Columns' }));
    await user.click(screen.getByRole('checkbox', { name: 'Gender' }));

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith('gender');
  });

  it('closes when Escape is pressed', async () => {
    const user = userEvent.setup();
    render(<PinnedColumnsMenu pinned={[]} onToggle={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Pinned Columns' }));
    expect(screen.getByRole('checkbox', { name: 'Gender' })).toBeVisible();
    await user.keyboard('{Escape}');

    expect(
      screen.queryByRole('checkbox', { name: 'Gender' }),
    ).not.toBeInTheDocument();
  });

  it('closes when clicking outside', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <PinnedColumnsMenu pinned={[]} onToggle={vi.fn()} />
        <button type="button">Outside</button>
      </div>,
    );

    await user.click(screen.getByRole('button', { name: 'Pinned Columns' }));
    await user.click(screen.getByRole('button', { name: 'Outside' }));

    expect(
      screen.queryByRole('checkbox', { name: 'Gender' }),
    ).not.toBeInTheDocument();
  });
});
