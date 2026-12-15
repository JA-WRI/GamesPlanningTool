// AI contribution: 100% AI-generated
import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from 'vitest';
import { saveTeamSize } from '@/features/team-size/actions/teamSizeActions';
import { prisma } from '@/lib/prisma';
import { setStepStatus } from '@/server/queries/stepStatus';
import {
  createTestGameWithNso,
  deleteTestGameWithNso,
} from '../../e2e/helpers/test-data';
import {
  MOCK_DISCIPLINES,
  MOCK_TEAM_SIZE,
} from '../../unit/team-journey/fixtures';

vi.mock('server-only', () => ({}));
vi.mock('@/server/auth/session', () => ({
  getSession: async () => ({ user: { role: 'admin' } }),
}));

describe('Team Size saves in PostgreSQL', () => {
  let ids: { gameId: number; nsoId: string };
  let gameNsoId: string;

  beforeEach(async () => {
    const fixture = await createTestGameWithNso();
    ids = { gameId: Number(fixture.gameId), nsoId: fixture.nsoId };
    onTestFinished(async () => {
      await prisma.teamSizeEstimate.deleteMany({ where: ids });
      await deleteTestGameWithNso(fixture);
    });
    const pairing = await prisma.gameNso.findUniqueOrThrow({
      where: { gameId_nsoId: ids },
      select: { id: true },
    });
    gameNsoId = pairing.id;
  });

  afterAll(() => prisma.$disconnect());

  function save(notes: string) {
    return saveTeamSize(
      String(ids.gameId),
      ids.nsoId,
      { ...MOCK_TEAM_SIZE, notes },
      MOCK_DISCIPLINES,
    );
  }

  function readTasks() {
    return prisma.task.findMany({
      where: { gameNsoId },
      select: { stepKey: true, status: true, note: true },
    });
  }

  const inProgress = { stepKey: 'teamSize', status: 'IN_PROGRESS', note: null };

  it('advances a not-started task once across repeated saves', async () => {
    await setStepStatus(gameNsoId, 'teamSize', {
      status: 'NOT_STARTED',
      note: 'Waiting for the first estimate.',
    });
    await expect(save('First estimate')).resolves.toEqual({ ok: true });
    await expect(readTasks()).resolves.toEqual([inProgress]);
    await expect(save('Revised estimate')).resolves.toEqual({ ok: true });
    await expect(readTasks()).resolves.toEqual([inProgress]);
    await expect(
      prisma.teamSizeEstimate.findUnique({ where: { nsoId_gameId: ids } }),
    ).resolves.toMatchObject({ notes: 'Revised estimate' });
  });

  it('clears the previous review note when a step is resubmitted without one', async () => {
    await setStepStatus(gameNsoId, 'teamSize', {
      status: 'ACTION_REQUIRED',
      note: 'Fix roster',
    });
    await setStepStatus(gameNsoId, 'teamSize', { status: 'SUBMITTED' });
    await expect(readTasks()).resolves.toEqual([
      { stepKey: 'teamSize', status: 'SUBMITTED', note: null },
    ]);
  });

  it('commits both concurrent first saves with a single in-progress task', async () => {
    await expect(
      Promise.all([save('Estimate A'), save('Estimate B')]),
    ).resolves.toEqual([{ ok: true }, { ok: true }]);
    await expect(readTasks()).resolves.toEqual([inProgress]);
    const estimate = await prisma.teamSizeEstimate.findUniqueOrThrow({
      where: { nsoId_gameId: ids },
    });
    expect(['Estimate A', 'Estimate B']).toContain(estimate.notes);
  });

  it.each(['SUBMITTED', 'COMPLETE', 'ACTION_REQUIRED'] as const)(
    'preserves a %s review and its note when the estimate is saved',
    async (status) => {
      const note = 'Reviewer decision';
      await setStepStatus(gameNsoId, 'teamSize', { status, note });
      await expect(save('Updated estimate')).resolves.toEqual({ ok: true });
      await expect(readTasks()).resolves.toEqual([
        { stepKey: 'teamSize', status, note },
      ]);
    },
  );

  it('rolls back the status write when PostgreSQL rejects the estimate', async () => {
    // PostgreSQL text columns reject NUL, after the status write in this transaction.
    await expect(save('Invalid\u0000note')).rejects.toThrow(/0x00/);
    await expect(readTasks()).resolves.toEqual([]);
    await expect(prisma.teamSizeEstimate.count({ where: ids })).resolves.toBe(
      0,
    );
    await expect(
      prisma.disciplineBreakdown.count({ where: ids }),
    ).resolves.toBe(0);
  });
});
