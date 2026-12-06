// AI-usage: 50%+
import 'server-only';
import { prisma } from '@/lib/prisma';
import type { AccreditationTypeOption } from '@/lib/types';

type AccreditationFailure = { ok: false; error: string };

type CreateAccreditationTypeResult =
  { ok: true; type: AccreditationTypeOption } | AccreditationFailure;

type SaveAccreditationTypesResult = { ok: true } | AccreditationFailure;

export async function getAccreditationTypes(
  gameId: number,
): Promise<AccreditationTypeOption[]> {
  const types = await prisma.accreditationType.findMany({
    include: {
      gameAccreditationTypes: {
        where: { gameId },
      },
    },
    orderBy: {
      name: 'asc',
    },
  });

  return types.map((type) => ({
    id: type.id,
    name: type.name,
    isEnabled: type.gameAccreditationTypes.length > 0,
  }));
}

export async function insertAccreditationType(
  gameId: number,
  trimmedName: string,
): Promise<CreateAccreditationTypeResult> {
  return prisma.$transaction<CreateAccreditationTypeResult>(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      return { ok: false, error: 'Game not found.' };
    }

    const existingType = await tx.accreditationType.findFirst({
      where: { name: { equals: trimmedName, mode: 'insensitive' } },
    });

    if (existingType) {
      return { ok: false, error: 'This accreditation type already exists.' };
    }

    const type = await tx.accreditationType.create({
      data: { name: trimmedName },
    });

    await tx.gameAccreditationType.create({
      data: { gameId, accreditationTypeId: type.id },
    });

    return {
      ok: true,
      type: { id: type.id, name: type.name, isEnabled: true },
    };
  });
}

export async function updateGameAccreditationTypes(
  gameId: number,
  enabledTypeIds: number[],
): Promise<SaveAccreditationTypesResult> {
  const uniqueIds = [...new Set(enabledTypeIds)];

  return prisma.$transaction<SaveAccreditationTypesResult>(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      return { ok: false, error: 'Game not found.' };
    }

    const validTypeCount = await tx.accreditationType.count({
      where: { id: { in: uniqueIds } },
    });

    if (validTypeCount !== uniqueIds.length) {
      return { ok: false, error: 'Invalid accreditation type.' };
    }

    await tx.gameAccreditationType.deleteMany({
      where: { gameId, accreditationTypeId: { notIn: uniqueIds } },
    });

    if (uniqueIds.length > 0) {
      await tx.gameAccreditationType.createMany({
        data: uniqueIds.map((accreditationTypeId) => ({
          gameId,
          accreditationTypeId,
        })),
        skipDuplicates: true,
      });
    }

    return { ok: true };
  });
}
