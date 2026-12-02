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
      message: 'Accreditation type name is required.',
    } as const;
  }

  const result = await prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      return { ok: false, message: 'Game not found.' } as const;
    }

    const existingType = await tx.accreditationType.findFirst({
      where: { name: { equals: trimmedName, mode: 'insensitive' } },
    });

    if (existingType) {
      return {
        ok: false,
        message: 'This accreditation type already exists.',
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
    revalidatePath('/admin/system-settings', 'layout');
  }

  return result;
}

export async function saveAccreditationTypes(
  gameId: number,
  enabledTypeIds: number[],
) {
  await assertAdmin();

  const uniqueIds = [...new Set(enabledTypeIds)];

  await prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      throw new Error('Game not found.');
    }

    const validTypeCount = await tx.accreditationType.count({
      where: {
        id: { in: uniqueIds },
      },
    });

    if (validTypeCount !== uniqueIds.length) {
      throw new Error('Invalid accreditation type.');
    }

    await tx.gameAccreditationType.deleteMany({
      where: {
        gameId,
        accreditationTypeId: {
          notIn: uniqueIds,
        },
      },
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
  });

  revalidatePath('/admin/system-settings', 'layout');
}
