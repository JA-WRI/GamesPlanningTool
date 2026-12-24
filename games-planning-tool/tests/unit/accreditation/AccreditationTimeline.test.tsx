// AI contribution: 50% or more AI-generated.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TeamJourneyMembersStep from '@/app/(application)/[gameId]/[nsoId]/team-journey/_components/TeamJourneyMembersStep';
import type { TimelineData } from '@/features/accreditation/lib/timelineLogic';
import type { TeamJourneyMembers } from '@/server/queries/teamjourneyDb';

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
  types: [
    { id: 1, name: 'Ao' },
    { id: 2, name: 'Aa' },
  ],
  members: [
    {
      id: 'gm-1',
      name: 'Dana Kowalski',
      arrival: null,
      departure: null,
      periods: [
        {
          id: 'period-1',
          gameMemberId: 'gm-1',
          propertyId: 'hotel-1',
          accreditationTypeId: 1,
          startDate: '2030-07-02',
          endDate: '2030-07-03',
          status: 'CONFIRMED',
        },
        {
          id: 'period-2',
          gameMemberId: 'gm-1',
          propertyId: 'hotel-1',
          accreditationTypeId: 1,
          startDate: '2030-07-04',
          endDate: '2030-07-05',
          status: 'CONFIRMED',
        },
        {
          id: 'period-3',
          gameMemberId: 'gm-1',
          propertyId: 'hotel-1',
          accreditationTypeId: 1,
          startDate: '2030-07-08',
          endDate: '2030-07-09',
          status: 'TENTATIVE',
        },
      ],
    },
    {
      id: 'gm-2',
      name: 'Tomás Herrera',
      arrival: null,
      departure: null,
      periods: [],
    },
  ],
};

const MEMBERS = {
  staff: [
    {
      id: 'gm-1',
      gamesRole: null,
      rank: null,
      fundedBy: null,
      outfittingBag: null,
      gameArrival: null,
      gameDeparture: null,
      requestRoomNotes: null,
      clothing: null,
      member: {
        firstName: 'Dana',
        lastName: 'Kowalski',
        gender: 'F',
        discipline: '',
      },
    },
  ],
  athletes: [
    {
      id: 'gm-2',
      event: null,
      medal: null,
      fundedBy: null,
      outfittingBag: null,
      gameArrival: null,
      gameDeparture: null,
      requestRoomNotes: null,
      clothing: null,
      member: {
        firstName: 'Tomás',
        lastName: 'Herrera',
        gender: 'M',
        discipline: '',
      },
    },
  ],
} as unknown as TeamJourneyMembers;

const bar = (name: string) => screen.getByRole('button', { name });

function renderTimeline(
  timeline: TimelineData | null = TIMELINE,
  canEdit = true,
  members: TeamJourneyMembers = MEMBERS,
) {
  render(
    <TeamJourneyMembersStep
      members={members}
      onSave={vi.fn()}
      timeline={timeline}
      canEdit={canEdit}
      gameId="1"
      nsoId="nso-1"
    />,
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AccreditationTimeline', () => {
  it('draws a column per day and the accreditation type legend', () => {
    renderTimeline();

    expect(screen.getAllByText('1-Jul').length).toBeGreaterThan(0);
    expect(screen.getAllByText('15-Jul').length).toBeGreaterThan(0);
    expect(screen.getByText('Event Type')).toBeVisible();
    expect(screen.getByText('Aa')).toBeVisible();
  });

  it('draws back-to-back periods of the same hotel and type as one bar', () => {
    renderTimeline();

    expect(
      bar('UNA Mediterraneo, 2030-07-02 to 2030-07-05, Confirmed, Ao'),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', {
        name: 'UNA Mediterraneo, 2030-07-02 to 2030-07-03, Confirmed, Ao',
      }),
    ).not.toBeInTheDocument();
    expect(
      bar('UNA Mediterraneo, 2030-07-08 to 2030-07-09, Tentative, Ao'),
    ).toBeVisible();
  });

  it('edits the first period when a merged bar is clicked', async () => {
    const user = renderTimeline();

    await user.click(
      bar('UNA Mediterraneo, 2030-07-02 to 2030-07-05, Confirmed, Ao'),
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
    expect(screen.getAllByTitle('UNA Mediterraneo')).toHaveLength(2);
  });

  it('adds day columns for a period outside the Games days', () => {
    renderTimeline({
      ...TIMELINE,
      members: [
        {
          id: 'gm-2',
          name: 'Tomás Herrera',
          arrival: null,
          departure: null,
          periods: [
            {
              id: 'period-4',
              gameMemberId: 'gm-2',
              propertyId: 'hotel-1',
              accreditationTypeId: 1,
              startDate: '2030-06-30',
              endDate: '2030-07-01',
              status: 'CONFIRMED',
            },
          ],
        },
      ],
    });

    expect(screen.getAllByText('30-Jun').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1-Jul').length).toBeGreaterThan(0);
  });

  it('keeps a member with no periods as an empty row', () => {
    renderTimeline();

    const row = screen.getByText('Herrera').closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders a single legend above the tables', () => {
    renderTimeline();

    expect(screen.getAllByText('Event Type')).toHaveLength(1);
    expect(screen.getAllByText('Status')).toHaveLength(1);
    const confirmed = screen.getByText('Confirmed');
    expect(confirmed.closest('thead')).toBeNull();
    expect(screen.queryByText('Deviations')).toBeVisible();
  });

  it('shows a message instead of a timeline when the game has no dates', () => {
    renderTimeline(null);

    expect(
      screen.getByText('This game has no start and end date yet.'),
    ).toBeVisible();
    expect(screen.queryByText('1-Jul')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '+ Add Accreditation' }),
    ).not.toBeInTheDocument();
  });
});
