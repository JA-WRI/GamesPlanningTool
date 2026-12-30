// 70% ai generated code
'use server';

import type { Prisma } from '@/generated/prisma/client';
import { savePlanningStep } from '@/server/queries/stepStatus';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type TravelerInput = {
  id: string;
  category: string;
  numberOfTeamMembers: number;
  days: number;
  travelBudget: number;
  accommodationBudget: number;
  mealsBudget: number;
  insuranceBudget: number;
};

function toCents(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error('Invalid budget amount');
  }

  const cents = Math.round(value * 100);
  if (!Number.isSafeInteger(cents) || cents > 2147483647) {
    throw new Error('Budget amount is too large');
  }

  return cents;
}

function toNonNegativeInteger(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('Invalid traveler count or days');
  }

  return value;
}

function validateTravelerRequest(
  gameId: number,
  nsoId: string,
  rows: TravelerInput[],
) {
  // keep writes local until auth is implemented
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Calculator saving is not enabled in this environment');
  }

  if (
    !Number.isSafeInteger(gameId) ||
    gameId <= 0 ||
    typeof nsoId !== 'string' ||
    !uuidPattern.test(nsoId) ||
    !Array.isArray(rows) ||
    rows.length > 100
  ) {
    throw new Error('Invalid calculator request');
  }
}

function prepareTraveler(
  row: TravelerInput,
  categoryIds: Map<string, number>,
  submittedIds: Set<string>,
) {
  if (
    !row ||
    typeof row.id !== 'string' ||
    submittedIds.has(row.id.toLowerCase())
  ) {
    throw new Error('Invalid traveler row');
  }
  submittedIds.add(row.id.toLowerCase());

  const travelerCategoryId = categoryIds.get(row.category);
  if (travelerCategoryId === undefined) {
    throw new Error('Unknown traveler category');
  }

  const days = toNonNegativeInteger(row.days);

  return {
    travelerCategoryId,
    numberOfTeamMembers: toNonNegativeInteger(row.numberOfTeamMembers),
    days,
    travelCostInCents: toCents(row.travelBudget),
    accommodationCostInCents: toCents(row.accommodationBudget),
    mealsCostInCents: toCents(row.mealsBudget),
    insuranceCostInCents: toCents(row.insuranceBudget),
  };
}

async function persistTravelers(
  tx: Prisma.TransactionClient,
  gameId: number,
  nsoId: string,
  rows: TravelerInput[],
) {
  const categories = await tx.travelerCategory.findMany();
  const categoryIds = new Map(categories.map((c) => [c.name, c.id]));

  const existing = await tx.traveler.findMany({
    where: { gameId, nsoId },
    select: { id: true },
  });

  const existingIds = new Set(existing.map((row) => row.id));
  const savedIds = new Set<number>();
  const submittedIds = new Set<string>();

  for (const row of rows) {
    const data = prepareTraveler(row, categoryIds, submittedIds);

    if (/^[1-9]\d*$/.test(row.id)) {
      const id = Number(row.id);

      if (!existingIds.has(id) || savedIds.has(id)) {
        throw new Error('Invalid or duplicate traveler ID');
      }

      await tx.traveler.update({ where: { id }, data });
      savedIds.add(id);
    } else {
      if (!uuidPattern.test(row.id)) {
        throw new Error('Invalid new traveler ID');
      }

      const created = await tx.traveler.create({
        data: { ...data, gameId, nsoId },
      });

      savedIds.add(created.id);
    }
  }

  return [...savedIds];
}

export async function saveTravelers(
  gameId: number,
  nsoId: string,
  rows: TravelerInput[],
) {
  validateTravelerRequest(gameId, nsoId, rows);

  return savePlanningStep(gameId, nsoId, 'estimatedCosts', async (tx) => {
    const savedIds = await persistTravelers(tx, gameId, nsoId, rows);
    await tx.traveler.deleteMany({
      where: {
        gameId,
        nsoId,
        id: { notIn: savedIds },
      },
    });

    return tx.traveler.findMany({
      where: { gameId, nsoId },
      include: { travelerCategory: true },
      orderBy: { id: 'asc' },
    });
  });
}

export type EstimatedCostInput = {
  id: string;
  category: string;
  amount: number;
  unitOfMeasure: string;
  notes: string;
};

function costToCents(amount: number): number {
  if (
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    !Number.isSafeInteger(Math.round(amount * 100)) ||
    Math.round(amount * 100) > 2147483647
  ) {
    throw new Error('Invalid estimated cost');
  }

  return Math.round(amount * 100);
}

export async function saveEstimatedCosts(
  gameId: number,
  nsoId: string,
  rows: EstimatedCostInput[],
) {
  // Until authorization is implemented
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Calculator saving is unavailable');
  }

  if (
    !Number.isSafeInteger(gameId) ||
    gameId <= 0 ||
    typeof nsoId !== 'string' ||
    !uuidPattern.test(nsoId) ||
    !Array.isArray(rows) ||
    rows.length > 100
  ) {
    throw new Error('Invalid calculator request');
  }

  return savePlanningStep(
    gameId,
    nsoId,
    'estimatedCosts',
    async (tx, gameNsoId) => {
      const existing = await tx.estimatedCostItem.findMany({
        where: { gameNsoId },
        select: { id: true },
      });

      const existingIds = new Set(existing.map((item) => item.id));
      const savedIds = new Set<number>();
      const submittedIds = new Set<string>();

      for (const row of rows) {
        if (
          !row ||
          typeof row.id !== 'string' ||
          submittedIds.has(row.id.toLowerCase()) ||
          typeof row.category !== 'string' ||
          !row.category.trim() ||
          row.category.length > 200 ||
          typeof row.unitOfMeasure !== 'string' ||
          !/^CAD(?:\/[a-zA-Z]+)?$/.test(row.unitOfMeasure) ||
          typeof row.notes !== 'string' ||
          row.notes.length > 2000
        ) {
          throw new Error('Invalid or duplicate cost item');
        }

        submittedIds.add(row.id.toLowerCase());

        const data = {
          name: row.category.trim(),
          costInCents: costToCents(row.amount),
          unitOfMeasure: row.unitOfMeasure,
          notes: row.notes,
        };

        if (/^[1-9]\d*$/.test(row.id)) {
          const id = Number(row.id);

          if (!Number.isSafeInteger(id) || !existingIds.has(id)) {
            throw new Error('Cost item does not belong to this calculator');
          }

          await tx.estimatedCostItem.update({
            where: { id },
            data,
          });

          savedIds.add(id);
        } else {
          if (!uuidPattern.test(row.id)) {
            throw new Error('Invalid new cost item ID');
          }

          const created = await tx.estimatedCostItem.create({
            data: {
              ...data,
              gameNsoId,
            },
          });

          savedIds.add(created.id);
        }
      }

      await tx.estimatedCostItem.deleteMany({
        where: {
          gameNsoId,
          id: { notIn: [...savedIds] },
        },
      });

      return tx.estimatedCostItem.findMany({
        where: { gameNsoId },
        orderBy: { id: 'asc' },
      });
    },
  );
}
