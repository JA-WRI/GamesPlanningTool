//50% or more AI generated
// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NewClusterModal from '@/features/admin-properties-pricing/components/AddingPropertyClusterPopup';
import { createCluster } from '@/features/admin-properties-pricing/actions/createCluster';

vi.mock('@/features/admin-properties-pricing/actions/createCluster', () => ({
  createCluster: vi.fn(),
}));

const mockCreateCluster = vi.mocked(createCluster);

const ui = {
  dialog: 'Cluster Detail',
  clusterName: 'Cluster name',
  create: 'Create',
  cancel: 'Cancel',
};

const types = [
  { id: 't1', code: 'single', label: 'Single', capacity: 1 },
  { id: 't2', code: 'double', label: 'Double', capacity: 2 },
  { id: 't3', code: 'triple', label: 'Triple', capacity: 3 },
  { id: 't4', code: 'quad', label: 'Quadruple', capacity: 4 },
];

afterEach(cleanup);

function setup(occupancyTypes = types) {
  const onClose = vi.fn();
  const utils = render(
    <NewClusterModal
      open
      onClose={onClose}
      gameId={7}
      occupancyTypes={occupancyTypes}
    />,
  );
  return { onClose, user: userEvent.setup(), ...utils };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockCreateCluster.mockResolvedValue({ ok: true });
});

describe('NewClusterModal', () => {
  it('renders the title and one chip per occupancy type, none selected', () => {
    setup();
    expect(screen.getByRole('dialog', { name: ui.dialog })).toBeInTheDocument();
    for (const t of types) {
      expect(screen.getByRole('button', { name: t.label })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    }
  });

  it('shows only the default types, in order', () => {
    setup([
      { id: 't9', code: 'quintuple', label: 'Quintuple', capacity: 5 },
      ...[...types].reverse(),
    ]);
    expect(
      screen.queryByRole('button', { name: 'Quintuple' }),
    ).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole('button')
        .filter((b) => b.hasAttribute('aria-pressed'))
        .map((b) => b.textContent),
    ).toEqual(['Single', 'Double', 'Triple', 'Quadruple']);
  });

  it('does not offer adding or renaming occupancy types', () => {
    setup();
    expect(
      screen.queryByRole('button', { name: 'Add occupancy type' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Rename/ }),
    ).not.toBeInTheDocument();
  });

  it('toggles a chip on and off', async () => {
    const { user } = setup();
    const chip = screen.getByRole('button', { name: 'Single' });
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');
  });

  describe('creating a cluster', () => {
    it('calls createCluster with the game id, name and selected type ids', async () => {
      const { user, onClose } = setup();
      await user.type(screen.getByLabelText(ui.clusterName), 'Milano');
      await user.click(screen.getByRole('button', { name: 'Single' }));
      await user.click(screen.getByRole('button', { name: 'Triple' }));
      await user.click(screen.getByRole('button', { name: ui.create }));

      await waitFor(() =>
        expect(mockCreateCluster).toHaveBeenCalledWith({
          gameId: 7,
          name: 'Milano',
          occupancyTypeIds: ['t1', 't3'],
        }),
      );
      await waitFor(() => expect(onClose).toHaveBeenCalled());
    });

    it('shows the server error and stays open', async () => {
      mockCreateCluster.mockResolvedValue({
        ok: false,
        error: 'A cluster with this name already exists for this game.',
      });
      const { user, onClose } = setup();
      await user.type(screen.getByLabelText(ui.clusterName), 'Milano');
      await user.click(screen.getByRole('button', { name: ui.create }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'A cluster with this name already exists for this game.',
      );
      expect(onClose).not.toHaveBeenCalled();
    });

    it('does not submit when the name is empty (required field)', async () => {
      const { user } = setup();
      await user.click(screen.getByRole('button', { name: ui.create }));
      expect(mockCreateCluster).not.toHaveBeenCalled();
    });
  });

  it('resets the form after Cancel', async () => {
    const { user, onClose, rerender } = setup();
    await user.type(screen.getByLabelText(ui.clusterName), 'Milano');
    await user.click(screen.getByRole('button', { name: 'Single' }));
    await user.click(screen.getByRole('button', { name: ui.cancel }));
    expect(onClose).toHaveBeenCalled();

    rerender(
      <NewClusterModal
        open={false}
        onClose={onClose}
        gameId={7}
        occupancyTypes={types}
      />,
    );
    rerender(
      <NewClusterModal
        open
        onClose={onClose}
        gameId={7}
        occupancyTypes={types}
      />,
    );

    expect(screen.getByLabelText(ui.clusterName)).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Single' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});
