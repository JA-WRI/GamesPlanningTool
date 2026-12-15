// AI contribution: 50% or more AI-generated
// @vitest-environment node
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { PlanningStepKey } from '@/generated/prisma/enums';

const { upsert } = vi.hoisted(() => ({
  upsert: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', () => ({
  prisma: { task: { upsert } },
}));
import { setStepStatus } from '@/server/queries/stepStatus';

describe('setStepStatus', () => {
  it('targets the same compound key on every status change', async () => {
    const key = { gameNsoId: 'pair-a', stepKey: 'estimatedCosts' } as const;
    for (const change of [
      { status: 'SUBMITTED' },
      { status: 'ACTION_REQUIRED', note: 'Check the airfare.' },
    ] as const) {
      await setStepStatus(key.gameNsoId, key.stepKey, change);
      expect(upsert).toHaveBeenLastCalledWith({
        where: { gameNsoId_stepKey: key },
        create: { ...key, note: null, ...change },
        update: { note: null, ...change },
      });
    }
  });

  it('requires a Prisma planning step key', () => {
    expectTypeOf(setStepStatus).parameter(1).toEqualTypeOf<PlanningStepKey>();
  });
});
