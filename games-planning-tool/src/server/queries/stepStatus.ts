// AI contribution: 50% or more AI-generated
import 'server-only';
import type { TaskStatus } from '@/generated/prisma/enums';
import { isStepKey } from '@/lib/dashboard-data';
import { prisma } from '@/lib/prisma';

type StatusChange = 'start' | { status: TaskStatus; note?: string | null };

// Returns a Prisma operation so a caller can save the step data and its status
// in the same transaction. Callers authorize the game/NSO pairing first.
export function setStepStatus(
  gameNsoId: string,
  stepKey: string,
  change: StatusChange,
) {
  if (!isStepKey(stepKey)) throw new Error(`Unknown planning step: ${stepKey}`);

  if (change === 'start') {
    // A concurrent or repeated draft save must preserve a review decision.
    return prisma.$executeRaw`
      INSERT INTO tasks (game_nso_id, step_key, status, updated_at)
      VALUES (${gameNsoId}::uuid, ${stepKey}::"PlanningStepKey", 'IN_PROGRESS', CURRENT_TIMESTAMP)
      ON CONFLICT (game_nso_id, step_key) DO UPDATE
      SET status = EXCLUDED.status, updated_at = EXCLUDED.updated_at
      WHERE tasks.status = 'NOT_STARTED'
    `;
  }

  const { status, note } = change;
  return prisma.task.upsert({
    where: { gameNsoId_stepKey: { gameNsoId, stepKey } },
    create: { gameNsoId, stepKey, status, note },
    update: { status, note },
  });
}
