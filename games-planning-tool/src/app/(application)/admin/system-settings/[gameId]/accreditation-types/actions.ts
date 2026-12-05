// AI-usage: 50%+
'use server';

import { prisma } from '@/lib/prisma';
import { assertAdmin } from '@/server/auth/permissions';
import { revalidatePath } from 'next/cache';

export async function addAccreditationType(gameId: number, name: string) {
  await assertAdmin();

  const trimmedName = name.trim();
  if (!trimmedName) {
    return {
      ok: false,
      error: 'Accreditation type name is required.',
    } as const;
  }

  const result = await prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      return { ok: false, error: 'Game not found.' } as const;
    }

    const existingType = await tx.accreditationType.findFirst({
      where: { name: { equals: trimmedName, mode: 'insensitive' } },
    });

    if (existingType) {
      return {
        ok: false,
        error: 'This accreditation type already exists.',
      } as const;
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
    } as const;
  });

  if (result.ok) {
    revalidatePath('/', 'layout');
  }

  return result;
}

export async function saveAccreditationTypes(
  gameId: number,
  enabledTypeIds: number[],
) {
  await assertAdmin();

  const uniqueIds = [...new Set(enabledTypeIds)];
  const result = await prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      return { ok: false, error: 'Game not found.' } as const;
    }

    const validTypeCount = await tx.accreditationType.count({
      where: { id: { in: uniqueIds } },
    });

    if (validTypeCount !== uniqueIds.length) {
      return { ok: false, error: 'Invalid accreditation type.' } as const;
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

    return { ok: true } as const;
  });

  if (result.ok) {
    revalidatePath('/', 'layout');
  }

  return result;
}
