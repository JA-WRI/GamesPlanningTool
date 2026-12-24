// AI contribution: 50% or more AI-generated.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AccreditationPanel from '@/features/accreditation/components/AccreditationTimeline/AccreditationPanel';
import {
  createAccreditationPeriod,
  deleteAccreditationPeriod,
  updateAccreditationPeriod,
} from '@/features/accreditation/actions/accreditationPeriodActions';
import type { TimelineData } from '@/features/accreditation/lib/timelineLogic';

vi.mock('@/features/accreditation/actions/accreditationPeriodActions', () => ({
  createAccreditationPeriod: vi.fn(),
  updateAccreditationPeriod: vi.fn(),
  deleteAccreditationPeriod: vi.fn(),
}));

const PERIOD = {
  id: 'period-1',
  gameMemberId: 'member-1',
  propertyId: 'hotel-a',
  accreditationTypeId: 1,
  startDate: '2030-07-03',
  endDate: '2030-07-05',
  status: 'CONFIRMED' as const,
};

const TIMELINE: TimelineData = {
  start: '2030-07-01',
  end: '2030-07-15',
  hotels: [
    { id: 'hotel-a', name: 'UNA Mediterraneo' },
    { id: 'hotel-b', name: 'NH Milano' },
  ],
  types: [
    { id: 1, name: 'Ao' },
    { id: 2, name: 'Aa' },
  ],
  members: [
    {
      id: 'member-1',
      name: 'Dana Kowalski',
      arrival: null,
      departure: null,
      periods: [PERIOD],
    },
    {
      id: 'member-2',
      name: 'Tomás Herrera',
      arrival: null,
      departure: null,
      periods: [],
    },
    {
      id: 'member-3',
      name: 'Rafa Silva',
      arrival: '2030-06-15',
      departure: '2030-07-25',
      periods: [],
    },
    {
      id: 'member-4',
      name: 'Samir Haddad',
      arrival: '2030-07-20',
      departure: '2030-07-10',
      periods: [],
    },
  ],
};

function renderPanel(
  editing: Parameters<typeof AccreditationPanel>[0]['editing'] = null,
) {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  render(
    <AccreditationPanel
      gameId="7"
      nsoId="nso-1"
      timeline={TIMELINE}
      editing={editing}
      onClose={onClose}
      onSaved={onSaved}
    />,
  );
  return { user: userEvent.setup(), onClose, onSaved };
}

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText('Person'), 'member-2');
  await user.selectOptions(screen.getByLabelText('Accreditation Type'), '2');
  await user.selectOptions(screen.getByLabelText('Hotel'), 'hotel-b');
  const start = screen.getByLabelText('Start Date');
  const end = screen.getByLabelText('End Date');
  await user.clear(start);
  await user.type(start, '2030-07-06');
  await user.clear(end);
  await user.type(end, '2030-07-09');
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createAccreditationPeriod).mockResolvedValue({ ok: true });
  vi.mocked(updateAccreditationPeriod).mockResolvedValue({ ok: true });
  vi.mocked(deleteAccreditationPeriod).mockResolvedValue({ ok: true });
});

describe('AccreditationPanel', () => {
  it('starts the dates on the Games days and keeps Add disabled until person, type and hotel are picked', async () => {
    const { user } = renderPanel();
    const add = screen.getByRole('button', { name: 'Add' });

    expect(screen.getByLabelText('Start Date')).toHaveValue('2030-07-01');
    expect(screen.getByLabelText('End Date')).toHaveValue('2030-07-15');
    expect(add).toBeDisabled();

    await user.selectOptions(screen.getByLabelText('Person'), 'member-2');
    expect(add).toBeDisabled();

    await user.selectOptions(screen.getByLabelText('Accreditation Type'), '1');
    expect(add).toBeDisabled();

    await user.selectOptions(screen.getByLabelText('Hotel'), 'hotel-b');
    expect(add).toBeEnabled();
  });

  it('uses the selected person travel dates, with a 30-day fallback', async () => {
    const { user } = renderPanel();
    const add = screen.getByRole('button', { name: 'Add' });
    const start = screen.getByLabelText('Start Date');
    const end = screen.getByLabelText('End Date');

    await user.selectOptions(screen.getByLabelText('Person'), 'member-2');
    expect(start).toHaveAttribute('min', '2030-06-01');
    expect(end).toHaveAttribute('max', '2030-08-14');

    await user.selectOptions(screen.getByLabelText('Person'), 'member-3');
    expect(start).toHaveAttribute('min', '2030-06-15');
    expect(end).toHaveAttribute('max', '2030-07-25');

    await user.selectOptions(screen.getByLabelText('Person'), 'member-4');
    expect(start).toHaveAttribute('min', '2030-07-20');
    expect(end).toHaveAttribute('max', '2030-07-10');
    expect(screen.getByRole('alert')).toHaveTextContent(
      "This person's arrival date must be on or before their departure date.",
    );
    expect(add).toBeDisabled();

    await user.selectOptions(screen.getByLabelText('Person'), 'member-3');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Accreditation Type'), '1');
    await user.selectOptions(screen.getByLabelText('Hotel'), 'hotel-b');
    await user.clear(start);
    await user.type(start, '2030-06-14');
    expect(add).toBeDisabled();

    await user.clear(start);
    await user.type(start, '2030-06-15');
    expect(add).toBeEnabled();

    await user.clear(end);
    await user.type(end, '2030-07-26');
    expect(add).toBeDisabled();
  });

  it('does not save an existing period outside the allowed dates', () => {
    renderPanel({
      memberId: 'member-1',
      period: {
        id: 'period-x',
        gameMemberId: 'member-1',
        propertyId: 'hotel-a',
        accreditationTypeId: 1,
        startDate: '2030-05-01',
        endDate: '2030-05-02',
        status: 'CONFIRMED',
      },
    });

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('shows the type and the inclusive duration', async () => {
    const { user } = renderPanel();

    await fillForm(user);

    expect(screen.getByText('Aa · 6 Jul to 9 Jul · 4 days')).toBeVisible();
  });

  it('creates the period and closes', async () => {
    const { user, onClose, onSaved } = renderPanel();

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(createAccreditationPeriod).toHaveBeenCalledWith('7', 'nso-1', {
      gameMemberId: 'member-2',
      propertyId: 'hotel-b',
      accreditationTypeId: 2,
      startDate: '2030-07-06',
      endDate: '2030-07-09',
      status: 'CONFIRMED',
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the error the server sends back', async () => {
    vi.mocked(createAccreditationPeriod).mockResolvedValue({
      ok: false,
      error: 'This period overlaps another period for the same person.',
    });
    const { user, onClose } = renderPanel();

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This period overlaps another period for the same person.',
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('edits an existing period', async () => {
    const { user } = renderPanel({
      memberId: 'member-1',
      period: PERIOD,
    });

    expect(screen.getByLabelText('Person')).toHaveValue('member-1');
    expect(screen.getByLabelText('Accreditation Type')).toHaveValue('1');
    expect(screen.getByLabelText('Hotel')).toHaveValue('hotel-a');
    expect(screen.getByLabelText('Start Date')).toHaveValue('2030-07-03');
    expect(screen.getByText('No periods for this person yet.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(updateAccreditationPeriod).toHaveBeenCalledWith(
        '7',
        'nso-1',
        'period-1',
        expect.objectContaining({
          propertyId: 'hotel-a',
          accreditationTypeId: 1,
        }),
      ),
    );
  });

  it('asks before deleting an existing period', async () => {
    const { user, onSaved } = renderPanel({
      memberId: 'member-1',
      period: PERIOD,
    });

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(deleteAccreditationPeriod).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog', {
      name: 'Delete this accreditation?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() =>
      expect(deleteAccreditationPeriod).toHaveBeenCalledWith(
        '7',
        'nso-1',
        'period-1',
      ),
    );
    expect(onSaved).toHaveBeenCalled();
  });

  it('keeps the period when the delete dialog is cancelled', async () => {
    const { user } = renderPanel({
      memberId: 'member-1',
      period: PERIOD,
    });

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Delete this accreditation?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Delete this accreditation?' }),
      ).not.toBeInTheDocument(),
    );
    expect(deleteAccreditationPeriod).not.toHaveBeenCalled();
  });

  it("lists the selected person's periods", async () => {
    const { user } = renderPanel();

    await user.selectOptions(screen.getByLabelText('Person'), 'member-1');
    expect(screen.getByText('3 Jul to 5 Jul')).toBeVisible();
    expect(screen.getByText('Ao · UNA Mediterraneo')).toBeVisible();
    expect(screen.getByText("Dana Kowalski's periods")).toBeVisible();

    await user.selectOptions(screen.getByLabelText('Person'), 'member-2');
    expect(screen.queryByText('3 Jul to 5 Jul')).not.toBeInTheDocument();
    expect(screen.getByText('No periods for this person yet.')).toBeVisible();
  });

  it('disables Cancel, backdrop dismissal and Escape while saving', async () => {
    vi.mocked(createAccreditationPeriod).mockReturnValue(new Promise(() => {}));
    const { user, onClose } = renderPanel();

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled(),
    );
    expect(screen.getByRole('button', { name: 'Close panel' })).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('traps focus, closes on Escape and restores focus to the trigger', async () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    const onClose = vi.fn();
    const onSaved = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(
      <AccreditationPanel
        gameId="7"
        nsoId="nso-1"
        timeline={TIMELINE}
        editing={null}
        onClose={onClose}
        onSaved={onSaved}
      />,
    );

    try {
      expect(screen.getByRole('dialog')).toHaveFocus();

      await user.tab();
      expect(screen.getByLabelText('Person')).toHaveFocus();

      await user.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

      await user.tab();
      expect(screen.getByLabelText('Person')).toHaveFocus();

      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);

      unmount();
      expect(trigger).toHaveFocus();
    } finally {
      trigger.remove();
    }
  });
});
