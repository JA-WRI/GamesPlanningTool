// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NewClusterModal from '@/features/admin-properties-pricing/components/AddingPropertyClusterPopup';
import { createCluster } from '@/features/admin-properties-pricing/actions/createCluster';
import { createOccupancyType } from '@/features/admin-properties-pricing/actions/createOccupancyType';
import { updateOccupancyType } from '@/features/admin-properties-pricing/actions/updateOccupancyType';

vi.mock('@/features/admin-properties-pricing/actions/createCluster', () => ({
  createCluster: vi.fn(),
}));
vi.mock(
  '@/features/admin-properties-pricing/actions/createOccupancyType',
  () => ({
    createOccupancyType: vi.fn(),
  }),
);
vi.mock(
  '@/features/admin-properties-pricing/actions/updateOccupancyType',
  () => ({
    updateOccupancyType: vi.fn(),
  }),
);

const mockCreateCluster = vi.mocked(createCluster);
const mockCreateType = vi.mocked(createOccupancyType);
const mockUpdateType = vi.mocked(updateOccupancyType);

// every label the tests rely on, in one place
const ui = {
  dialog: 'Cluster Detail',
  clusterName: 'Cluster name',
  typeName: 'Occupancy type name',
  capacity: 'Capacity',
  openAddForm: 'Add occupancy type',
  cancelAddForm: 'Cancel adding occupancy type',
  addType: 'Add',
  rename: (label: string) => `Rename ${label}`,
  saveRename: 'Save',
  create: 'Create',
  cancel: 'Cancel',
};

const types = [
  { id: 't1', code: 'single', label: 'Single', capacity: 1 },
  { id: 't2', code: 'double', label: 'Double', capacity: 2 },
  { id: 't3', code: 'triple', label: 'Triple', capacity: 3 },
];

afterEach(cleanup);

function setup() {
  const onClose = vi.fn();
  const utils = render(
    <NewClusterModal
      open
      onClose={onClose}
      gameId={7}
      occupancyTypes={types}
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

  describe('adding an occupancy type with +', () => {
    it('shows the inline form when + is clicked and hides it on cancel', async () => {
      const { user } = setup();
      expect(screen.queryByLabelText(ui.capacity)).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: ui.openAddForm }));
      expect(screen.getByLabelText(ui.typeName)).toBeInTheDocument();
      expect(screen.getByLabelText(ui.capacity)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: ui.cancelAddForm }));
      expect(screen.queryByLabelText(ui.capacity)).not.toBeInTheDocument();
    });

    it('creates the type, shows it as a selected chip and closes the inline form', async () => {
      mockCreateType.mockResolvedValue({
        ok: true,
        occupancyType: {
          id: 't9',
          code: 'quintuple',
          label: 'Quintuple',
          capacity: 5,
        },
      });
      const { user } = setup();

      await user.click(screen.getByRole('button', { name: ui.openAddForm }));
      await user.type(screen.getByLabelText(ui.typeName), 'Quintuple');
      await user.type(screen.getByLabelText(ui.capacity), '5');
      await user.click(screen.getByRole('button', { name: ui.addType }));

      expect(mockCreateType).toHaveBeenCalledWith({
        label: 'Quintuple',
        capacity: 5,
      });
      const chip = await screen.findByRole('button', { name: 'Quintuple' });
      expect(chip).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByLabelText(ui.capacity)).not.toBeInTheDocument();
    });

    it('shows the error and keeps the inline form open when creating fails', async () => {
      mockCreateType.mockResolvedValue({
        ok: false,
        error: 'That occupancy type already exists.',
      });
      const { user } = setup();

      await user.click(screen.getByRole('button', { name: ui.openAddForm }));
      await user.type(screen.getByLabelText(ui.typeName), 'Single');
      await user.type(screen.getByLabelText(ui.capacity), '1');
      await user.click(screen.getByRole('button', { name: ui.addType }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'That occupancy type already exists.',
      );
      expect(screen.getByLabelText(ui.capacity)).toBeInTheDocument();
    });

    it('pressing Enter in the inline form adds the type and does NOT submit the cluster', async () => {
      mockCreateType.mockResolvedValue({
        ok: true,
        occupancyType: { id: 't9', code: 'quad', label: 'Quad', capacity: 4 },
      });
      const { user } = setup();

      await user.type(screen.getByLabelText(ui.clusterName), 'Milano');
      await user.click(screen.getByRole('button', { name: ui.openAddForm }));
      await user.type(screen.getByLabelText(ui.typeName), 'Quad');
      await user.type(screen.getByLabelText(ui.capacity), '4{Enter}');

      await waitFor(() => expect(mockCreateType).toHaveBeenCalledTimes(1));
      expect(mockCreateCluster).not.toHaveBeenCalled();
    });
  });

  describe('renaming an occupancy type', () => {
    it('renames the chip on save', async () => {
      mockUpdateType.mockResolvedValue({
        ok: true,
        occupancyType: { id: 't1', code: 'single', label: 'Solo', capacity: 1 },
      });
      const { user } = setup();

      await user.click(
        screen.getByRole('button', { name: ui.rename('Single') }),
      );
      const input = screen.getByLabelText(ui.typeName);
      await user.clear(input);
      await user.type(input, 'Solo');
      await user.click(screen.getByRole('button', { name: ui.saveRename }));

      expect(mockUpdateType).toHaveBeenCalledWith({ id: 't1', label: 'Solo' });
      expect(
        await screen.findByRole('button', { name: 'Solo' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Single' }),
      ).not.toBeInTheDocument();
    });

    it('shows the error and keeps editing when the rename fails', async () => {
      mockUpdateType.mockResolvedValue({
        ok: false,
        error: 'That occupancy type already exists.',
      });
      const { user } = setup();

      await user.click(
        screen.getByRole('button', { name: ui.rename('Single') }),
      );
      const input = screen.getByLabelText(ui.typeName);
      await user.clear(input);
      await user.type(input, 'Double{Enter}');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'That occupancy type already exists.',
      );
      expect(screen.getByLabelText(ui.typeName)).toBeInTheDocument();
    });

    it('Escape cancels the rename without closing the modal', async () => {
      const { user, onClose } = setup();
      await user.click(
        screen.getByRole('button', { name: ui.rename('Single') }),
      );
      await user.type(screen.getByLabelText(ui.typeName), '{Escape}');

      expect(
        screen.getByRole('button', { name: 'Single' }),
      ).toBeInTheDocument();
      expect(mockUpdateType).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  it('resets the form after Cancel', async () => {
    const { user, onClose, rerender } = setup();
    await user.type(screen.getByLabelText(ui.clusterName), 'Milano');
    await user.click(screen.getByRole('button', { name: 'Single' }));
    await user.click(screen.getByRole('button', { name: ui.cancel }));
    expect(onClose).toHaveBeenCalled();

    // the parent keeps the component mounted, so close and reopen it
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
