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
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const zones = ['UTC', 'America/Toronto', 'America/Vancouver'];
const initialValues = {
  timeZone: 'America/Toronto',
  name: 'Games',
  city: 'Toronto',
  country: 'Canada',
  startDate: '2028-01-01',
  endDate: '2028-01-02',
  planningPeriodStart: '2027-01-11T00:00:00.000Z',
  planningPeriodEnd: '2027-06-16T00:00:00.000Z',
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
    <GameDetailsForm zones={zones} gameId={1} initialValues={initialValues} />,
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
  render(<GameDetailsForm zones={zones} gameId={1} initialValues={saved} />);
  expect(screen.getByLabelText(/Planning Period Start/)).toHaveValue(start);
  expect(screen.getByLabelText(/Planning Period End/)).toHaveValue(end);
});

it.each(['America/Toronto', 'America/Vancouver'])(
  'renders unzoned legacy dates in UTC on first render in %s',
  (viewer) => {
    vi.stubEnv('TZ', viewer);
    const values = { ...initialValues, timeZone: 'UTC' };
    const form = (
      <GameDetailsForm zones={zones} gameId={1} initialValues={values} />
    );
    const html = renderToString(form);
    expect(html).toContain('value="2027-01-11T00:00"');
    expect(html).toContain('value="2027-06-16T00:00"');
    render(form);
    const from = screen.getByLabelText(/Planning Period Start/);
    expect(from).toHaveValue('2027-01-11T00:00');
    const confirm = vi
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    const zone = screen.getByLabelText(/Planning time zone/);
    fireEvent.change(zone, { target: { value: 'America/Toronto' } });
    expect(confirm).toHaveBeenCalledWith(
      expect.stringContaining('2027-01-11 00:00 → 2027-01-10 19:00'),
    );
    expect(confirm).toHaveBeenCalledWith(
      expect.stringContaining('2027-06-16 00:00 → 2027-06-15 20:00'),
    );
    expect(zone).toHaveValue('UTC');
    expect(from).toHaveValue('2027-01-11T00:00');
    expect(screen.getByText('Save')).toBeDisabled();
    fireEvent.change(zone, { target: { value: 'America/Toronto' } });
    expect(from).toHaveValue('2027-01-10T19:00');
    fireEvent.click(screen.getByText('Cancel'));
    expect(from).toHaveValue('2027-01-11T00:00');
    expect(updateGameDetails).not.toHaveBeenCalled();
  },
);

it('requires a zone before entering a new period and saves it with the UTC instants', async () => {
  const values = {
    ...initialValues,
    timeZone: '',
    planningPeriodStart: '',
    planningPeriodEnd: '',
  };
  const saved = {
    ...initialValues,
    timeZone: 'America/Vancouver',
    planningPeriodStart: '2026-04-01T06:59:00.000Z',
    planningPeriodEnd: '2026-04-01T06:59:00.000Z',
  };
  vi.mocked(updateGameDetails).mockResolvedValue({ ok: true, values: saved });
  render(<GameDetailsForm zones={zones} gameId={1} initialValues={values} />);
  expect(screen.getByLabelText(/Planning Period Start/)).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Planning time zone/), {
    target: { value: 'America/Vancouver' },
  });
  for (const field of screen.getAllByLabelText(/Planning Period/)) {
    fireEvent.change(field, { target: { value: '2026-03-31T23:59' } });
  }
  fireEvent.click(screen.getByText('Save'));
  await screen.findByText('Game details saved.');
  expect(updateGameDetails).toHaveBeenCalledExactlyOnceWith(1, saved);
});

it('preserves both occurrences of a repeated hour and sub-minute precision on a city edit', async () => {
  const values = {
    ...initialValues,
    planningPeriodStart: '2027-11-07T05:30:45.123Z',
    planningPeriodEnd: '2027-11-07T06:30:10.987Z',
  };
  const saved = { ...values, city: 'Ottawa' };
  vi.mocked(updateGameDetails).mockResolvedValue({ ok: true, values: saved });
  render(<GameDetailsForm zones={zones} gameId={1} initialValues={values} />);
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

it('saves only the new zone after confirming a calendar change', async () => {
  const values = { ...initialValues, timeZone: 'UTC' };
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  vi.mocked(updateGameDetails).mockResolvedValue({
    ok: true,
    values: initialValues,
  });
  render(<GameDetailsForm zones={zones} gameId={1} initialValues={values} />);
  fireEvent.change(screen.getByLabelText(/Planning time zone/), {
    target: { value: 'America/Toronto' },
  });
  fireEvent.click(screen.getByText('Save'));
  await screen.findByText('Game details saved.');
  expect(updateGameDetails).toHaveBeenCalledExactlyOnceWith(1, initialValues);
});
