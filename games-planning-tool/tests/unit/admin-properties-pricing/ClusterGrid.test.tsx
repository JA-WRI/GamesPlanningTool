//50% or more AI generated
import type { ComponentProps } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ClusterGrid from '@/features/admin-properties-pricing/components/ClusterGrid';
import { saveClusterProperties } from '@/features/admin-properties-pricing/actions/saveClusterProperties';
import { deleteCluster } from '@/features/admin-properties-pricing/actions/deleteCluster';

// the props ClusterGrid hands to BaseGridPage
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const captured = vi.hoisted(() => ({ props: null as any }));

vi.mock('@/components/commons/BaseGridPage', () => ({
  default: (props: unknown) => {
    captured.props = props;
    return <div data-testid="grid" />;
  },
}));
vi.mock(
  '@/features/admin-properties-pricing/actions/saveClusterProperties',
  () => ({
    saveClusterProperties: vi.fn(),
  }),
);
vi.mock('@/features/admin-properties-pricing/actions/deleteCluster', () => ({
  deleteCluster: vi.fn(),
}));

const mockSave = vi.mocked(saveClusterProperties);
const mockDelete = vi.mocked(deleteCluster);

const ui = { deleteCluster: /delete cluster/i };

type ClusterProp = ComponentProps<typeof ClusterGrid>['cluster'];

const properties: ClusterProp['properties'] = [
  {
    id: 'p1',
    name: 'UNA Mediterraneo',
    prices: { t1: 375, t2: 750, t3: 900 } as Record<string, number>,
  },
  {
    id: 'p2',
    name: 'NH Fiera',
    prices: { t1: 375, t2: 750 } as Record<string, number>,
  },
];

const cluster: ClusterProp = {
  id: 'c1',
  name: 'Milano',
  occupancyTypes: [
    { id: 't1', code: 'single', label: 'Single', capacity: 1 },
    { id: 't2', code: 'double', label: 'Double', capacity: 2 },
    { id: 't3', code: 'triple', label: 'Triple', capacity: 3 },
  ],
  properties,
};

function setup(overrides: Partial<ClusterProp> = {}) {
  render(<ClusterGrid cluster={{ ...cluster, ...overrides }} gameId={7} />);
  return { user: userEvent.setup() };
}

let confirmSpy: ReturnType<typeof vi.spyOn>;
let alertSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.clearAllMocks();
  captured.props = null;
  confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
  alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  confirmSpy.mockRestore();
  alertSpy.mockRestore();
});

describe('ClusterGrid: grid setup', () => {
  it('uses the cluster name as the title', () => {
    setup();
    expect(captured.props.title).toBe('Milano');
  });

  it('builds a Hotel column plus one column per occupancy type, in order', () => {
    setup();
    expect(
      captured.props.columns.map((c: { label: string }) => c.label),
    ).toEqual(['Hotel', 'Single', 'Double', 'Triple']);
  });

  it('makes the price columns numeric and non-negative', () => {
    setup();
    const [, ...priceColumns] = captured.props.columns;
    for (const col of priceColumns) {
      expect(col.type).toBe('number');
      expect(col.min).toBe(0);
    }
  });

  it('shows only the Hotel column for a cluster with no occupancy types', () => {
    setup({ occupancyTypes: [] });
    expect(captured.props.columns).toHaveLength(1);
  });

  it('maps hotels to rows, using empty string for a missing price', () => {
    setup();
    const [first, second] = captured.props.initialData;
    expect(first).toMatchObject({ id: 'p1', name: 'UNA Mediterraneo' });
    expect(Object.values(first)).toEqual(
      expect.arrayContaining([375, 750, 900]),
    );
    expect(second).toMatchObject({ id: 'p2', name: 'NH Fiera' });
    expect(Object.values(second)).toContain('');
  });

  it('starts with no rows for a cluster with no hotels', () => {
    setup({ properties: [] });
    expect(captured.props.initialData).toEqual([]);
  });

  it('creates new rows with a fresh id and an empty name', () => {
    setup();
    const a = captured.props.createEmptyRow();
    const b = captured.props.createEmptyRow();
    expect(a.name).toBe('');
    expect(a.id).toBeTruthy();
    expect(a.id).not.toBe(b.id);
  });
});

describe('ClusterGrid: saving', () => {
  const rowsFromGrid = () => {
    const [, single, double, triple] = captured.props.columns;
    return [
      {
        id: 'p1',
        name: 'UNA',
        [single.field]: 400,
        [double.field]: 800,
        [triple.field]: '',
      },
    ];
  };

  it('sends the game, cluster and rows keyed by occupancy type id', async () => {
    mockSave.mockResolvedValue({ ok: true, properties: [] });
    setup();
    await captured.props.onSave(rowsFromGrid());

    expect(mockSave).toHaveBeenCalledWith({
      gameId: 7,
      clusterId: 'c1',
      rows: [{ id: 'p1', name: 'UNA', prices: { t1: 400, t2: 800, t3: '' } }],
    });
  });

  it('returns the saved hotels as rows so the grid gets the real ids', async () => {
    mockSave.mockResolvedValue({
      ok: true,
      properties: [{ id: 'db-1', name: 'UNA', prices: { t1: 400, t2: 800 } }],
    });
    setup();
    const rows = await captured.props.onSave(rowsFromGrid());

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'db-1', name: 'UNA' });
    expect(Object.values(rows[0])).toEqual(
      expect.arrayContaining([400, 800, '']),
    );
  });

  it('alerts and throws on failure so the grid stays in edit mode', async () => {
    mockSave.mockResolvedValue({
      ok: false,
      error: 'Every hotel needs a name.',
    });
    setup();

    await expect(captured.props.onSave(rowsFromGrid())).rejects.toThrow(
      'Every hotel needs a name.',
    );
    expect(alertSpy).toHaveBeenCalledWith('Every hotel needs a name.');
  });
});

describe('ClusterGrid: deleting the cluster', () => {
  it('does nothing when the user declines the confirmation', async () => {
    confirmSpy.mockReturnValue(false);
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: ui.deleteCluster }));
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('deletes the cluster after confirmation', async () => {
    mockDelete.mockResolvedValue({ ok: true });
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: ui.deleteCluster }));

    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining('Milano'));
    expect(mockDelete).toHaveBeenCalledWith({ gameId: 7, clusterId: 'c1' });
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('shows the server error when the delete is blocked', async () => {
    mockDelete.mockResolvedValue({
      ok: false,
      error: "Can't delete this cluster: people are accredited at Hotel A.",
    });
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: ui.deleteCluster }));

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        "Can't delete this cluster: people are accredited at Hotel A.",
      ),
    );
  });

  it('shows a generic alert and re-enables the button when the action throws', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockDelete.mockRejectedValue(new Error('network'));
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: ui.deleteCluster }));

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        'Could not delete the cluster. Please try again.',
      ),
    );
    expect(
      screen.getByRole('button', { name: ui.deleteCluster }),
    ).toBeEnabled();
    spy.mockRestore();
  });

  it('disables the button while the delete is running', async () => {
    let resolve!: (v: { ok: true }) => void;
    mockDelete.mockReturnValue(new Promise((r) => (resolve = r)) as never);
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: ui.deleteCluster }));

    expect(
      await screen.findByRole('button', { name: /deleting/i }),
    ).toBeDisabled();
    resolve({ ok: true });
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: ui.deleteCluster }),
      ).toBeEnabled(),
    );
  });
});
