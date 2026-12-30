// Above 50% AI generated
import 'server-only';
import { prisma } from '@/lib/prisma';
import type { EstimatedCostInput } from '@/lib/types';
import type { Prisma } from '@/generated/prisma/client';

export async function getGameEstimatedCosts(
  gameId: number,
  db: Prisma.TransactionClient = prisma,
) {
  const items = await db.estimatedCostItem.findMany({
    where: { gameId },
    select: {
      id: true,
      name: true,
      costInCents: true,
      unitOfMeasure: true,
      notes: true,
    },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
  return items.map(({ costInCents, ...item }) => ({
    ...item,
    amountCad: costInCents / 100,
  }));
}

async function writeCosts(
  tx: Prisma.TransactionClient,
  gameId: number,
  rows: EstimatedCostInput[],
) {
  for (const [sortOrder, row] of rows.entries()) {
    const data = {
      name: row.name.trim(),
      costInCents: Math.round(row.amountCad * 100),
      unitOfMeasure: row.unitOfMeasure.trim(),
      notes: row.notes?.trim() || null,
      sortOrder,
    };
    if (row.id === undefined) {
      await tx.estimatedCostItem.create({ data: { ...data, gameId } });
    } else {
      await tx.estimatedCostItem.update({
        where: { id: row.id, gameId },
        data,
      });
    }
  }
}

export async function updateGameEstimatedCosts(
  gameId: number,
  rows: EstimatedCostInput[],
) {
  return prisma.$transaction(
    async (tx) => {
      const game = await tx.game.findUnique({
        where: { id: gameId },
        select: { estimatedCostItems: { select: { id: true } } },
      });
      if (!game) return { ok: false, error: 'Game not found.' } as const;

      const remaining = new Set(game.estimatedCostItems.map((item) => item.id));
      for (const { id } of rows) {
        if (id !== undefined && !remaining.delete(id)) {
          return {
            ok: false,
            error: 'Invalid cost item for this Game.',
          } as const;
        }
      }

      if (remaining.size) {
        await tx.estimatedCostItem.deleteMany({
          where: { gameId, id: { in: [...remaining] } },
        });
      }
      await writeCosts(tx, gameId, rows);
      return {
        ok: true,
        rows: await getGameEstimatedCosts(gameId, tx),
      } as const;
    },
    { isolationLevel: 'Serializable' },
  );
}
