// AI contribution: 50% or more AI-generated.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AccreditationTimeline from '@/features/accreditation/components/AccreditationTimeline/AccreditationTimeline';
import type { TimelineData } from '@/features/accreditation/lib/timelineLogic';

vi.mock('@/features/accreditation/actions/accreditationPeriodActions', () => ({
  createAccreditationPeriod: vi.fn(),
  updateAccreditationPeriod: vi.fn(),
  deleteAccreditationPeriod: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const TIMELINE: TimelineData = {
  start: '2030-07-01',
  end: '2030-07-15',
  hotels: [{ id: 'hotel-1', name: 'UNA Mediterraneo' }],
  members: [
    {
      id: 'gm-1',
      name: 'Dana Kowalski',
      periods: [
        {
          id: 'period-1',
          gameMemberId: 'gm-1',
          propertyId: 'hotel-1',
          startDate: '2030-07-02',
          endDate: '2030-07-03',
          status: 'CONFIRMED',
        },
        {
          id: 'period-2',
          gameMemberId: 'gm-1',
          propertyId: 'hotel-1',
          startDate: '2030-07-04',
          endDate: '2030-07-05',
          status: 'CONFIRMED',
        },
        {
          id: 'period-3',
          gameMemberId: 'gm-1',
          propertyId: 'hotel-1',
          startDate: '2030-07-08',
          endDate: '2030-07-09',
          status: 'TENTATIVE',
        },
      ],
    },
    { id: 'gm-2', name: 'Tomás Herrera', periods: [] },
  ],
};

const bar = (name: string) => screen.getByRole('button', { name });

function renderTimeline(timeline: TimelineData = TIMELINE, canEdit = true) {
  render(
    <AccreditationTimeline
      timeline={timeline}
      gameId="1"
      nsoId="nso-1"
      canEdit={canEdit}
    />,
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AccreditationTimeline', () => {
  it('draws a column per day and the hotel legend', () => {
    renderTimeline();

    expect(screen.getByText('1-Jul')).toBeVisible();
    expect(screen.getByText('15-Jul')).toBeVisible();
    expect(screen.getAllByText('UNA Mediterraneo').length).toBeGreaterThan(0);
  });

  it('draws back-to-back periods of the same hotel as one bar', () => {
    renderTimeline();

    expect(
      bar('UNA Mediterraneo, 2030-07-02 to 2030-07-05, Confirmed'),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', {
        name: 'UNA Mediterraneo, 2030-07-02 to 2030-07-03, Confirmed',
      }),
    ).not.toBeInTheDocument();
    expect(
      bar('UNA Mediterraneo, 2030-07-08 to 2030-07-09, Tentative'),
    ).toBeVisible();
  });

  it('edits the first period when a merged bar is clicked', async () => {
    const user = renderTimeline();

    await user.click(
      bar('UNA Mediterraneo, 2030-07-02 to 2030-07-05, Confirmed'),
    );

    expect(screen.getByRole('dialog')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Edit Accreditation' }),
    ).toBeVisible();
    expect(screen.getByLabelText('Start Date')).toHaveValue('2030-07-02');
    expect(screen.getByLabelText('End Date')).toHaveValue('2030-07-03');
  });

  it('opens an empty panel from the add button', async () => {
    const user = renderTimeline();

    await user.click(
      screen.getByRole('button', { name: '+ Add Accreditation' }),
    );

    expect(
      screen.getByRole('heading', { name: '+ Add Accreditation' }),
    ).toBeVisible();
    expect(screen.getByLabelText('Start Date')).toHaveValue('2030-07-01');
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
  });

  it('hides the editing affordances when the user cannot edit this NSO', () => {
    renderTimeline(TIMELINE, false);

    expect(
      screen.queryByRole('button', { name: '+ Add Accreditation' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /UNA Mediterraneo, 2030-07-02/ }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText('UNA Mediterraneo').length).toBeGreaterThan(0);
  });

  it('adds day columns for a period outside the Games days', () => {
    renderTimeline({
      ...TIMELINE,
      members: [
        {
          id: 'gm-2',
          name: 'Tomás Herrera',
          periods: [
            {
              id: 'period-4',
              gameMemberId: 'gm-2',
              propertyId: 'hotel-1',
              startDate: '2030-06-30',
              endDate: '2030-07-01',
              status: 'CONFIRMED',
            },
          ],
        },
      ],
    });

    expect(screen.getByText('30-Jun')).toBeVisible();
    expect(screen.getByText('1-Jul')).toBeVisible();
  });

  it('keeps a member with no periods as an empty row', () => {
    renderTimeline();

    expect(screen.getByText('Tomás Herrera')).toBeVisible();
  });
});
