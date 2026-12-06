// AI contribution: 50% or more AI-generated
// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

const { upsert, executeRaw } = vi.hoisted(() => ({
  upsert: vi.fn(),
  executeRaw: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', () => ({
  prisma: { task: { upsert }, $executeRaw: executeRaw },
}));
import { setStepStatus } from '@/server/queries/stepStatus';

describe('setStepStatus', () => {
  it('targets the same compound key on every status change', async () => {
    const key = { gameNsoId: 'pair-a', stepKey: 'estimatedCosts' };
    for (const change of [
      { status: 'SUBMITTED' },
      { status: 'ACTION_REQUIRED', note: 'Check the airfare.' },
    ] as const) {
      await setStepStatus(key.gameNsoId, key.stepKey, change);
      expect(upsert).toHaveBeenLastCalledWith({
        where: { gameNsoId_stepKey: key },
        create: { ...key, ...change },
        update: change,
      });
    }
  });

  it('rejects unknown keys before writing', () => {
    vi.clearAllMocks();
    expect(() =>
      setStepStatus('pair-a', 'typo', { status: 'COMPLETE' }),
    ).toThrow('Unknown planning step');
    expect(() => setStepStatus('pair-a', 'typo', 'start')).toThrow(
      'Unknown planning step',
    );
    expect(upsert).not.toHaveBeenCalled();
    expect(executeRaw).not.toHaveBeenCalled();
  });
});
