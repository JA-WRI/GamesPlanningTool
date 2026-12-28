// 50% or more AI generated code
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { fireEvent, render, screen } from '@testing-library/react';
import GameDetailsForm from '@/features/system-settings/components/GameDetailsForm';
import { updateGameDetails } from '@/features/system-settings/actions/updateGameDetails';

vi.mock('@/features/system-settings/actions/updateGameDetails', () => ({
  updateGameDetails: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('TZ', 'Asia/Tokyo');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

const initialValues = {
  name: 'Games',
  city: 'Toronto',
  country: 'Canada',
  startDate: '2028-01-01',
  endDate: '2028-01-02',
  planningPeriodStart: '2027-01-11T05:00:00.000Z',
  planningPeriodEnd: '2027-06-16T04:00:00.000Z',
};

it('edits local times, blocks reversed times and restores the last save', async () => {
  const start = '2027-01-11T09:00';
  const end = '2027-06-16T17:00';
  const saved = {
    ...initialValues,
    planningPeriodStart: '2027-01-11T14:00:00.000Z',
    planningPeriodEnd: '2027-06-16T21:00:00.000Z',
  };
  vi.mocked(updateGameDetails).mockResolvedValue({ ok: true, values: saved });
  const view = render(
    <GameDetailsForm gameId={1} initialValues={initialValues} />,
  );
  const from = screen.getByLabelText(/Planning Period Start/);
  const to = screen.getByLabelText(/Planning Period End/);
  expect(from).toHaveAttribute('min', '1999-12-31T19:00');
  expect(to).toHaveAttribute('max', '2100-12-31T18:59');
  expect(from).toHaveAttribute('type', 'datetime-local');
  expect(to).toHaveAttribute('type', 'datetime-local');
  expect(screen.getByLabelText(/Games Start Date/)).toHaveAttribute(
    'type',
    'date',
  );
  expect(screen.getByLabelText(/Games End Date/)).toHaveAttribute(
    'type',
    'date',
  );
  expect(from).toHaveAccessibleDescription(
    expect.stringContaining('America/Toronto'),
  );
  fireEvent.change(from, { target: { value: start } });
  fireEvent.change(to, { target: { value: '2027-01-11T08:59' } });
  expect(screen.getByText(/must be at or after/)).toBeInTheDocument();
  expect(screen.getByText('Save')).toBeDisabled();
  fireEvent.change(to, { target: { value: end } });
  fireEvent.click(screen.getByText('Save'));
  await screen.findByText('Game details saved.');
  expect(updateGameDetails).toHaveBeenCalledWith(1, saved);
  fireEvent.change(to, { target: { value: '2027-08-20T09:00' } });
  fireEvent.click(screen.getByText('Cancel'));
  expect(to).toHaveValue(end);
  view.unmount();
  render(<GameDetailsForm gameId={1} initialValues={saved} />);
  expect(screen.getByLabelText(/Planning Period Start/)).toHaveValue(start);
  expect(screen.getByLabelText(/Planning Period End/)).toHaveValue(end);
});

it.each(['America/Toronto', 'America/Vancouver', 'Asia/Tokyo', 'UTC'])(
  'renders Toronto midnight in Toronto immediately for a viewer in %s',
  (viewer) => {
    vi.stubEnv('TZ', viewer);
    const form = <GameDetailsForm gameId={1} initialValues={initialValues} />;
    const html = renderToString(form);
    expect(html).toContain('value="2027-01-11T00:00"');
    expect(html).toContain('value="2027-06-16T00:00"');
    render(form);
    expect(screen.getByLabelText(/Planning Period Start/)).toHaveValue(
      '2027-01-11T00:00',
    );
    expect(screen.getByLabelText(/Planning Period End/)).toHaveValue(
      '2027-06-16T00:00',
    );
    expect(screen.getAllByText('America/Toronto')).toHaveLength(2);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByText('Save')).toBeDisabled();
  },
);

it('enables new periods immediately and rejects a skipped Toronto time', () => {
  const values = {
    ...initialValues,
    planningPeriodStart: '',
    planningPeriodEnd: '',
  };
  render(<GameDetailsForm gameId={1} initialValues={values} />);
  const start = screen.getByLabelText(/Planning Period Start/);
  expect(start).toBeEnabled();
  fireEvent.change(start, { target: { value: '2027-03-14' } });
  fireEvent.change(start, { target: { value: '2027-03-14T02:30' } });
  fireEvent.change(screen.getByLabelText(/Planning Period End/), {
    target: { value: '2027-03-15' },
  });
  expect(screen.getByText(/Enter a valid date and time/)).toBeInTheDocument();
  expect(screen.getByText('Save')).toBeDisabled();
  expect(updateGameDetails).not.toHaveBeenCalled();
});

it('preserves both occurrences of a repeated hour and sub-minute precision on a city edit', async () => {
  const values = {
    ...initialValues,
    planningPeriodStart: '2027-11-07T05:30:45.123Z',
    planningPeriodEnd: '2027-11-07T06:30:10.987Z',
  };
  const saved = { ...values, city: 'Ottawa' };
  vi.mocked(updateGameDetails).mockResolvedValue({ ok: true, values: saved });
  render(<GameDetailsForm gameId={1} initialValues={values} />);
  expect(screen.getByLabelText(/Planning Period Start/)).toHaveValue(
    '2027-11-07T01:30',
  );
  expect(screen.getByLabelText(/Planning Period End/)).toHaveValue(
    '2027-11-07T01:30',
  );
  fireEvent.change(screen.getByLabelText(/City/), {
    target: { value: 'Ottawa' },
  });
  fireEvent.click(screen.getByText('Save'));
  await screen.findByText('Game details saved.');
  expect(updateGameDetails).toHaveBeenCalledExactlyOnceWith(1, saved);
});

it('defaults a new period to editable midnight and saves both UTC instants', async () => {
  const blank = {
    ...initialValues,
    planningPeriodStart: '',
    planningPeriodEnd: '',
  };
  vi.mocked(updateGameDetails).mockResolvedValue({
    ok: true,
    values: initialValues,
  });
  render(<GameDetailsForm gameId={1} initialValues={blank} />);
  const start = screen.getByLabelText(/Planning Period Start/);
  const end = screen.getByLabelText(/Planning Period End/);
  fireEvent.change(start, { target: { value: '2027-01-11' } });
  fireEvent.change(end, { target: { value: '2027-06-16' } });
  expect(start).toHaveAttribute('type', 'datetime-local');
  expect(start).toHaveValue('2027-01-11T00:00');
  expect(end).toHaveValue('2027-06-16T00:00');
  fireEvent.click(screen.getByText('Save'));
  await screen.findByText('Game details saved.');
  expect(updateGameDetails).toHaveBeenCalledExactlyOnceWith(1, initialValues);
});
