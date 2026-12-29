// AI contribution: 50% or more AI-generated
import 'server-only';
import type { Prisma } from '@/generated/prisma/client';
import type { PlanningStepKey, TaskStatus } from '@/generated/prisma/enums';
import { prisma } from '@/lib/prisma';
import { canEditNso } from '@/server/auth/permissions';

type StatusChange = 'start' | { status: TaskStatus; note?: string | null };

// Returns a Prisma operation so a caller can save the step data and its status
// in the same transaction. Callers authorize the game/NSO pairing first.
export function setStepStatus(
  gameNsoId: string,
  stepKey: PlanningStepKey,
  change: StatusChange,
  db: Prisma.TransactionClient = prisma,
) {
  if (change === 'start') {
    // A concurrent or repeated draft save must preserve a review decision.
    return db.$executeRaw`
      INSERT INTO tasks (game_nso_id, step_key, status, updated_at)
      VALUES (${gameNsoId}::uuid, ${stepKey}::"PlanningStepKey", 'IN_PROGRESS', CURRENT_TIMESTAMP)
      ON CONFLICT (game_nso_id, step_key) DO UPDATE
      SET status = EXCLUDED.status, note = NULL, updated_at = EXCLUDED.updated_at
      WHERE tasks.status = 'NOT_STARTED'
    `;
  }

  const { status, note = null } = change;
  return db.task.upsert({
    where: { gameNsoId_stepKey: { gameNsoId, stepKey } },
    create: { gameNsoId, stepKey, status, note },
    update: { status, note },
  });
}

// the user can't edit this NSO or it isn't in this Game, so callers can tell it apart from a db error
export class PlanningStepAccessError extends Error {}

export async function savePlanningStep<T>(
  gameId: number,
  nsoId: string,
  stepKey: PlanningStepKey,
  save: (tx: Prisma.TransactionClient, gameNsoId: string) => Promise<T>,
): Promise<T> {
  if (!(await canEditNso(nsoId)))
    throw new PlanningStepAccessError('Cannot edit this NSO.');
  return prisma.$transaction(async (tx) => {
    const pairing = await tx.gameNso.findUnique({
      where: { gameId_nsoId: { gameId, nsoId } },
      select: { id: true },
    });
    if (!pairing) throw new PlanningStepAccessError('Game or NSO not found');
    const result = await save(tx, pairing.id);
    await setStepStatus(pairing.id, stepKey, 'start', tx);
    return result;
  });
}
