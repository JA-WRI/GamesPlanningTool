// AI contribution: 80%

// Tests for the NSO dashboard components.
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import ActionsRequiredCard from '@/components/nso-dashboard/ActionsRequiredCard';
import DashboardPanel from '@/components/nso-dashboard/DashboardPanel';
import AnnouncementsCard from '@/components/nso-dashboard/AnnouncementsCard';
import PlanningProgressCard from '@/components/nso-dashboard/PlanningProgressCard';
import DeadlinesAheadCard from '@/components/nso-dashboard/DeadlinesAheadCard';

const { chartMock } = vi.hoisted(() => ({ chartMock: vi.fn() }));

vi.mock('@/components/commons/DonutChart', () => ({
  default: chartMock,
}));

beforeEach(() => {
  chartMock.mockReset();
  chartMock.mockReturnValue(null);
});

afterEach(() => {
  cleanup();
});

describe('DashboardPanel', () => {
  it('renders its heading and children as a named section', () => {
    render(
      <DashboardPanel id="example-heading" title="Example panel">
        <p>Panel content</p>
      </DashboardPanel>,
    );

    const section = screen.getByRole('region', { name: 'Example panel' });

    expect(within(section).getByRole('heading', { level: 2 })).toHaveAttribute(
      'id',
      'example-heading',
    );
    expect(within(section).getByText('Panel content')).toBeInTheDocument();
  });

  it('accepts an additional layout class without losing its children', () => {
    render(
      <DashboardPanel
        id="resources-heading"
        title="Resources"
        className="col-span-full"
      >
        <p>Resource content</p>
      </DashboardPanel>,
    );

    const section = screen.getByRole('region', { name: 'Resources' });
    expect(section).toHaveClass('col-span-full');
    expect(within(section).getByText('Resource content')).toBeInTheDocument();
  });
});

describe('ActionsRequiredCard', () => {
  it('renders the supplied actions in order with their descriptions and numbering', () => {
    render(
      <ActionsRequiredCard
        actions={[
          {
            id: 'travel',
            title: 'Review travel',
            description: 'Confirm arrival details.',
          },
          {
            id: 'team',
            title: 'Confirm team',
            description: 'Review participant numbers.',
          },
        ]}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Actions Required', level: 2 }),
    ).toBeInTheDocument();

    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows).toHaveLength(2);

    expect(
      within(rows[0]).getByRole('heading', { name: 'Review travel' }),
    ).toBeInTheDocument();
    expect(
      within(rows[0]).getByText('Confirm arrival details.'),
    ).toBeInTheDocument();
    expect(within(rows[0]).getByText('1')).toBeInTheDocument();

    expect(
      within(rows[1]).getByRole('heading', { name: 'Confirm team' }),
    ).toBeInTheDocument();
    expect(
      within(rows[1]).getByText('Review participant numbers.'),
    ).toBeInTheDocument();
    expect(within(rows[1]).getByText('2')).toBeInTheDocument();
  });

  it('shows a message when no actions are required', () => {
    render(<ActionsRequiredCard actions={[]} />);

    expect(
      screen.getByRole('heading', { name: 'Actions Required' }),
    ).toBeInTheDocument();

    expect(screen.getByText('No actions required.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('does not expose the placeholder arrow as a functional button', () => {
    render(
      <ActionsRequiredCard
        actions={[
          {
            id: 'costs',
            title: 'Estimated Costs',
            description: 'Review estimates.',
          },
        ]}
      />,
    );

    expect(screen.getByText('Estimated Costs')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('AnnouncementsCard', () => {
  it('shows dates and renders a description only when one is provided', () => {
    render(
      <AnnouncementsCard
        announcements={[
          {
            id: 'venue-update',
            title: 'Training schedule released',
            body: 'Check your assigned practice time.',
            publishedAt: '2026-11-07',
          },
          {
            id: 'travel-update',
            title: 'Travel update',
            body: null,
            publishedAt: '2026-11-06',
          },
        ]}
      />,
    );

    const section = screen.getByRole('region', { name: 'Announcements' });
    const [withBody, withoutBody] = within(section).getAllByRole('listitem');

    expect(
      within(withBody).getByRole('heading', {
        name: 'Training schedule released',
      }),
    ).toBeInTheDocument();

    expect(
      within(withBody).getByText('Check your assigned practice time.'),
    ).toBeInTheDocument();

    expect(within(withBody).getByRole('time')).toHaveAttribute(
      'datetime',
      '2026-11-07',
    );

    expect(within(withBody).getByRole('time')).toHaveClass(
      'italic',
      'text-right',
    );

    expect(
      within(withoutBody).getByRole('heading', { name: 'Travel update' }),
    ).toBeInTheDocument();

    expect(within(withoutBody).getByRole('time')).toHaveAttribute(
      'datetime',
      '2026-11-06',
    );

    expect(
      within(withoutBody).queryByRole('paragraph'),
    ).not.toBeInTheDocument();
  });

  it('shows an empty message when there are no announcements', () => {
    render(<AnnouncementsCard announcements={[]} />);

    expect(screen.getByText('No announcements yet.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});

describe('PlanningProgressCard', () => {
  it('shows the legend percentages without putting them in the title', () => {
    render(
      <PlanningProgressCard
        counts={{
          COMPLETE: 1,
          SUBMITTED: 0,
          ACTION_REQUIRED: 0,
          IN_PROGRESS: 3,
          NOT_STARTED: 0,
        }}
      />,
    );

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Planning Progress',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Complete (25%)')).toBeInTheDocument();
    expect(screen.getByText('In Progress (75%)')).toBeInTheDocument();
    expect(chartMock).toHaveBeenCalled();
  });

  it('explains why an empty plan has no chart', () => {
    render(
      <PlanningProgressCard
        counts={{
          COMPLETE: 0,
          SUBMITTED: 0,
          ACTION_REQUIRED: 0,
          IN_PROGRESS: 0,
          NOT_STARTED: 0,
        }}
      />,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Planning Progress',
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        'No planning tasks yet. Your progress will appear here once tasks are added.',
      ),
    ).toBeInTheDocument();

    expect(chartMock).not.toHaveBeenCalled();
  });

  it('shows the breakdown when tasks exist but none are complete', () => {
    render(
      <PlanningProgressCard
        counts={{
          COMPLETE: 0,
          SUBMITTED: 0,
          ACTION_REQUIRED: 1,
          IN_PROGRESS: 3,
          NOT_STARTED: 0,
        }}
      />,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Planning Progress',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Complete (0%)')).toBeInTheDocument();
    expect(screen.getByText('Action Required (25%)')).toBeInTheDocument();
    expect(screen.getByText('In Progress (75%)')).toBeInTheDocument();
    expect(chartMock).toHaveBeenCalled();
  });
});

describe('DeadlinesAheadCard', () => {
  it.each([
    [-3, 'Overdue by 3 days'],
    [-1, 'Overdue by 1 day'],
    [0, 'Due today'],
    [1, 'Due in 1 day'],
    [5, 'Due in 5 days'],
  ])(
    'renders the correct label for %i days remaining',
    (daysRemaining, label) => {
      render(
        <DeadlinesAheadCard
          deadlines={[
            {
              id: 'travel',
              title: 'Review travel details',
              description: 'Confirm the delegation arrival details.',
              date: '2026-11-14',
              dateLabel: 'Nov 14, 2026',
              daysRemaining,
            },
          ]}
        />,
      );

      const row = screen.getByRole('listitem');

      expect(
        within(row).getByRole('heading', { name: 'Review travel details' }),
      ).toBeInTheDocument();

      expect(
        within(row).getByText('Confirm the delegation arrival details.'),
      ).toBeInTheDocument();

      expect(within(row).getByText(label)).toBeInTheDocument();

      const date = within(row).getByRole('time');

      expect(date).toHaveAttribute('datetime', '2026-11-14');
      expect(date).toHaveTextContent('Due Nov 14, 2026');

      expect(screen.queryByText('No deadlines ahead.')).not.toBeInTheDocument();
    },
  );
});
