// @vitest-environment jsdom
// Above 50% AI generated
import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import UnsavedChangesGuard from '@/components/system-settings/UnsavedChangesGuard';
import EstimatedCostsForm from '@/features/system-settings/components/estimated-costs/EstimatedCostsForm';
import { saveEstimatedCosts } from '@/features/system-settings/actions/saveEstimatedCosts';

vi.mock('@/features/system-settings/actions/saveEstimatedCosts', () => ({
  saveEstimatedCosts: vi.fn(),
}));
const save = vi.mocked(saveEstimatedCosts);
const meals = {
  id: 11,
  name: 'Meals',
  amountCad: 118,
  unitOfMeasure: 'meal',
  notes: null,
};
const fare = {
  id: 14,
  name: 'Fare',
  amountCad: 2400,
  unitOfMeasure: 'trip',
  notes: 'Economy',
};
const button = (name: string) => screen.getByRole('button', { name });
function change(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function setup(rows = [meals, fare]) {
  render(
    <UnsavedChangesGuard>
      <EstimatedCostsForm gameId={7} initialRows={rows} />
    </UnsavedChangesGuard>,
  );
}
afterEach(() => {
  cleanup();
  save.mockReset();
});

it('shows the four columns and one footer with no search or hidden settings', () => {
  setup();
  expect(
    screen.getAllByRole('columnheader').map((col) => col.textContent),
  ).toEqual(['Cost item', 'Amount in CAD', 'Unit of measure', 'Notes']);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  expect(button('Save')).toBeDisabled();
  fireEvent.click(button('Edit'));
  expect(screen.getAllByRole('textbox')).toHaveLength(8);
  fireEvent.click(button('Exit edit mode'));
  expect(button('Edit')).toBeEnabled();
});

it('saves edited and added costs in order and restores the last save on cancel', async () => {
  setup();
  fireEvent.click(button('Edit'));
  change('Amount in CAD 1', '119.25');
  fireEvent.click(button('Delete cost item 2'));
  fireEvent.click(button('+ Add cost item'));
  change('Cost item 2', 'Pass');
  change('Amount in CAD 2', '5.50');
  change('Unit of measure 2', 'day');
  change('Notes 2', 'Transit');
  const updated = { ...meals, amountCad: 119.25, notes: '' };
  const added = {
    name: 'Pass',
    amountCad: 5.5,
    unitOfMeasure: 'day',
    notes: 'Transit',
  };
  save.mockResolvedValueOnce({
    ok: true,
    rows: [updated, { ...added, id: 27 }],
  });
  fireEvent.click(button('Save'));
  expect(save).toHaveBeenCalledWith(7, [updated, added]);
  await screen.findByText('Pass');
  expect(screen.queryByText('Fare')).not.toBeInTheDocument();
  fireEvent.click(button('Edit'));
  change('Cost item 1', 'Changed');
  fireEvent.click(button('Delete cost item 2'));
  fireEvent.click(button('Cancel'));
  expect(screen.getByText('Meals')).toBeInTheDocument();
  expect(screen.getByText('Pass')).toBeInTheDocument();
  expect(screen.getByText(/119\.25/)).toBeInTheDocument();
  expect(save).toHaveBeenCalledTimes(1);
});

it('requires text and a positive cent amount before saving', () => {
  setup([]);
  fireEvent.click(button('Edit'));
  fireEvent.click(button('+ Add cost item'));
  change('Cost item 1', '   ');
  expect(screen.getByText('Enter a cost item.')).toBeVisible();
  expect(screen.getByText('Enter a unit of measure.')).toBeVisible();
  change('Cost item 1', 'Travel');
  change('Unit of measure 1', 'trip');
  for (const value of ['0', '-1', '1.235', 'Infinity', '21474836.48']) {
    change('Amount in CAD 1', value);
    expect(screen.getByLabelText('Amount in CAD 1')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(button('Save')).toBeDisabled();
  }
  change('Amount in CAD 1', '0.01');
  expect(button('Save')).toBeEnabled();
});

it('protects only unsaved changes and clears the warning on cancel', () => {
  setup();
  const canLeave = () =>
    window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  fireEvent.click(button('Edit'));
  expect(canLeave()).toBe(true);
  change('Notes 1', 'New');
  expect(canLeave()).toBe(false);
  change('Notes 1', '');
  expect(canLeave()).toBe(true);
  fireEvent.click(button('Delete cost item 1'));
  fireEvent.click(button('Cancel'));
  expect(canLeave()).toBe(true);
  expect(screen.getByText('Meals')).toBeVisible();
});

it('can save an empty table', async () => {
  setup([meals]);
  save.mockResolvedValueOnce({ ok: true, rows: [] });
  fireEvent.click(button('Edit'));
  fireEvent.click(button('Delete cost item 1'));
  fireEvent.click(button('Save'));
  await waitFor(() => expect(button('Edit')).toBeEnabled());
  expect(save).toHaveBeenCalledWith(7, []);
  expect(screen.getByText(/No cost items configured/)).toBeVisible();
});

it('preserves unsaved edits after rejected and thrown saves', async () => {
  setup();
  fireEvent.click(button('Edit'));
  change('Cost item 1', 'Lunch');
  save.mockResolvedValueOnce({ ok: false, error: 'Game not found.' });
  fireEvent.click(button('Save'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Game not found.');
  expect(screen.getByLabelText('Cost item 1')).toHaveValue('Lunch');
  save.mockRejectedValueOnce(new Error('internal details'));
  fireEvent.click(button('Save'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');
  expect(screen.getByLabelText('Cost item 1')).toHaveValue('Lunch');
  expect(button('Save')).toBeEnabled();
});
