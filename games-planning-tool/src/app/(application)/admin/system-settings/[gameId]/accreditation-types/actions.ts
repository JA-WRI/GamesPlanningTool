// AI-usage: 50%+
'use server';

import { prisma } from '@/lib/prisma';
import { assertAdmin } from '@/server/auth/permissions';
import { revalidatePath } from 'next/cache';

export async function addAccreditationType(gameId: number, name: string) {
  await assertAdmin();

  const trimmedName = name.trim();

  if (!trimmedName) {
    throw new Error('Accreditation type name is required.');
  }

  const type = await prisma.$transaction(async (tx) => {
    const existingType = await tx.accreditationType.findFirst({
      where: {
        name: {
          equals: trimmedName,
          mode: 'insensitive',
        },
      },
    });

    if (existingType) {
      throw new Error('This accreditation type already exists.');
    }

    const newType = await tx.accreditationType.create({
      data: {
        name: trimmedName,
      },
    });

    await tx.gameAccreditationType.create({
      data: {
        gameId,
        accreditationTypeId: newType.id,
      },
    });

    return newType;
  });

  revalidatePath('/admin/system-settings', 'layout');

  return {
    id: type.id,
    name: type.name,
    isEnabled: true,
  };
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
