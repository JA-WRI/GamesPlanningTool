// Made with AI agents (Antigravity)
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Page from '@/app/(application)/[gameId]/[nsoId]/dashboard/page';
import { STEPS } from '@/lib/dashboard-data';

const { findPairing } = vi.hoisted(() => ({ findPairing: vi.fn() }));

vi.mock('@/server/queries/nsos', () => ({
  getNsoCategories: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    gameNso: { findUnique: findPairing },
    resource: { findMany: vi.fn().mockResolvedValue([]) },
  },
}));

describe('NSO Dashboard Page', () => {
  it('counts every TaskStatus, shows required actions, and excludes complete tasks from deadlines', async () => {
    const deadline = new Date();
    deadline.setUTCDate(deadline.getUTCDate() + 1);

    findPairing.mockResolvedValueOnce({
      announcements: [],
      game: {
        season: 'Summer',
        stepDeadlines: STEPS.map(({ key }) => ({ stepKey: key, deadline })),
      },
      nso: { name: 'Swimming Canada' },
      tasks: [
        { stepKey: 'contactInfo', status: 'COMPLETE' },
        { stepKey: 'teamSize', status: 'SUBMITTED' },
        {
          stepKey: 'accreditation',
          status: 'ACTION_REQUIRED',
          note: 'Confirm the team roster.',
        },
        { stepKey: 'estimatedCosts', status: 'IN_PROGRESS' },
      ],
    });

    render(
      await Page({
        params: Promise.resolve({
          gameId: '1',
          nsoId: '00000000-0000-0000-0000-000000000001',
        }),
      }),
    );

    expect(
      screen.getByRole('heading', {
        name: 'Planning Progress',
        level: 2,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('img', {
        name: 'Planning status breakdown: Complete: 1, Submitted: 1, Action Required: 1, In Progress: 1, Not Started: 1',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Complete (20%)')).toBeInTheDocument();
    expect(screen.getByText('Submitted (20%)')).toBeInTheDocument();
    expect(screen.getByText('Action Required (20%)')).toBeInTheDocument();
    expect(screen.getByText('In Progress (20%)')).toBeInTheDocument();
    expect(screen.getByText('Not Started (20%)')).toBeInTheDocument();

    const actions = within(
      screen.getAllByRole('region', { name: 'Actions Required' }).at(-1)!,
    );

    expect(actions.getAllByRole('listitem')).toHaveLength(1);
    expect(actions.getByText('Accreditation')).toBeInTheDocument();
    expect(actions.getByText('Confirm the team roster.')).toBeInTheDocument();

    const deadlines = within(
      screen.getAllByRole('region', { name: 'Deadlines Ahead' }).at(-1)!,
    );

    expect(deadlines.getAllByRole('listitem')).toHaveLength(4);
    expect(deadlines.getByText('Review and Completion')).toBeInTheDocument();
    expect(deadlines.queryByText('Contact Info')).not.toBeInTheDocument();
  });

  it('orders action items by deadline, then title, with undated steps last', async () => {
    findPairing.mockResolvedValueOnce({
      announcements: [],
      nso: { name: 'Swimming Canada' },
      tasks: STEPS.map(({ key }) => ({
        stepKey: key,
        status: 'ACTION_REQUIRED',
      })),
      game: {
        season: 'Summer',
        stepDeadlines: [
          { stepKey: 'estimatedCosts', deadline: new Date('2028-01-01') },
          { stepKey: 'teamSize', deadline: new Date('2028-01-01') },
          { stepKey: 'accreditation', deadline: new Date('2028-01-02') },
        ],
      },
    });
    render(
      await Page({
        params: Promise.resolve({
          gameId: '1',
          nsoId: '00000000-0000-0000-0000-000000000001',
        }),
      }),
    );
    const actions = screen
      .getAllByRole('region', { name: 'Actions Required' })
      .at(-1)!;
    expect(
      within(actions)
        .getAllByRole('heading', { level: 3 })
        .map((item) => item.textContent),
    ).toEqual([
      'Estimated Costs',
      'Team Size',
      'Accreditation',
      'Contact Info',
      'Review and Completion',
    ]);
  });

  it.each([
    [1, 'contactInfo', 'Contact Info'],
    [2, 'teamSize', 'Team Size'],
  ] as const)(
    'loads shared deadlines for a new NSO from game %i',
    async (gameId, stepKey, title) => {
      const nsoId = '00000000-0000-0000-0000-000000000002';
      findPairing.mockResolvedValueOnce({
        nso: { name: 'New NSO' },
        tasks: [],
        announcements: [],
        game: {
          season: 'Summer',
          stepDeadlines: [{ stepKey, deadline: new Date() }],
        },
      });
      render(
        await Page({
          params: Promise.resolve({ gameId: String(gameId), nsoId }),
        }),
      );
      expect(findPairing).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { gameId_nsoId: { gameId, nsoId } },
          select: expect.objectContaining({
            game: {
              select: {
                season: true,
                stepDeadlines: { select: { stepKey: true, deadline: true } },
              },
            },
          }),
        }),
      );
      const reminders = within(
        screen.getAllByRole('region', { name: 'Deadlines Ahead' }).at(-1)!,
      );
      expect(reminders.getAllByRole('listitem')).toHaveLength(1);
      expect(reminders.getByText(title)).toBeInTheDocument();
      expect(
        screen.getByRole('img', { name: /Not Started: 5/ }),
      ).toBeInTheDocument();
    },
  );

  it('renders correctly', async () => {
    const page = await Page({
      params: Promise.resolve({
        gameId: 'game_id_1',
        nsoId: 'nso_1',
      }),
    });

    render(page);

    expect(
      screen.getByRole('heading', { name: 'NSO Dashboard', level: 1 }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Announcements', level: 2 }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Actions Required', level: 2 }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Deadlines Ahead', level: 2 }),
    ).toBeInTheDocument();
  });
});
