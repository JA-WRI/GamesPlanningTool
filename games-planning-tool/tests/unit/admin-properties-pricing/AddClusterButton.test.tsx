//50% or more AI genrated
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AddClusterButton from '@/features/admin-properties-pricing/components/AddClusterButton';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const captured = vi.hoisted(() => ({ props: null as any }));

vi.mock(
  '@/features/admin-properties-pricing/components/AddingPropertyClusterPopup',
  () => ({
    default: (props: { open: boolean; onClose: () => void }) => {
      captured.props = props;
      return props.open ? (
        <div data-testid="cluster-popup">
          <button type="button" onClick={props.onClose}>
            close popup
          </button>
        </div>
      ) : null;
    },
  }),
);

const ui = { addCluster: /add cluster/i, closePopup: 'close popup' };

const occupancyTypes = [
  { id: 't1', code: 'single', label: 'Single', capacity: 1 },
  { id: 't2', code: 'double', label: 'Double', capacity: 2 },
];

function setup() {
  render(<AddClusterButton gameId={7} occupancyTypes={occupancyTypes} />);
  return { user: userEvent.setup() };
}

beforeEach(() => {
  captured.props = null;
});
afterEach(cleanup);

describe('AddClusterButton', () => {
  it('shows the add button and keeps the popup closed initially', () => {
    setup();
    expect(
      screen.getByRole('button', { name: ui.addCluster }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('cluster-popup')).not.toBeInTheDocument();
    expect(captured.props.open).toBe(false);
  });

  it('opens the popup when the button is clicked', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: ui.addCluster }));
    expect(screen.getByTestId('cluster-popup')).toBeInTheDocument();
  });

  it('closes the popup when it asks to close', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: ui.addCluster }));
    await user.click(screen.getByRole('button', { name: ui.closePopup }));
    expect(screen.queryByTestId('cluster-popup')).not.toBeInTheDocument();
  });

  it('can be opened again after closing', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: ui.addCluster }));
    await user.click(screen.getByRole('button', { name: ui.closePopup }));
    await user.click(screen.getByRole('button', { name: ui.addCluster }));
    expect(screen.getByTestId('cluster-popup')).toBeInTheDocument();
  });

  it('passes the game id and occupancy types to the popup', () => {
    setup();
    expect(captured.props.gameId).toBe(7);
    expect(captured.props.occupancyTypes).toEqual(occupancyTypes);
  });
});
