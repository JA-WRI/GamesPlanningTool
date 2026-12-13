//no substantial AI generated code
import 'server-only';
import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma/client';
import type { Season } from '@/generated/prisma/enums';

type NsoReader = Pick<Prisma.TransactionClient, 'gameNso' | 'nso'>;
const nsoFields = {
  id: true,
  name: true,
  sport: true,
  isActive: true,
  seasons: true,
} as const;

export const getNsoCategories = cache(async (): Promise<string[]> => {
  const rows = await prisma.nso.findMany({
    select: { name: true },
    orderBy: { name: 'asc' },
  });
  return rows.map((nso) => nso.name);
});

export async function getParticipatingNsos(
  gameId: number,
  db: NsoReader = prisma,
) {
  const rows = await db.gameNso.findMany({
    where: { gameId },
    select: {
      nso: { select: nsoFields },
    },
    orderBy: { nso: { name: 'asc' } },
  });
  return rows.map(({ nso }) => nso);
}

export async function getActiveNsos(db: NsoReader = prisma) {
  return db.nso.findMany({
    where: { isActive: true },
    select: nsoFields,
    orderBy: { name: 'asc' },
  });
}

export async function getNsoCatalog(db: NsoReader = prisma) {
  return db.nso.findMany({
    select: nsoFields,
    orderBy: { name: 'asc' },
  });
}

export class NsoReactivationError extends Error {
  constructor(
    public readonly code: 'not_found' | 'conflict',
    message: string,
  ) {
    super(message);
  }
}

export async function reactivateCatalogNso(gameId: number, id: string) {
  return prisma.$transaction(
    async (tx) => {
      const updated = await tx.nso.updateMany({
        where: { id, isActive: false, gameNsos: { none: { gameId } } },
        data: { isActive: true },
      });
      if (updated.count !== 1) {
        const current = await tx.nso.findUnique({
          where: { id },
          select: { id: true },
        });
        if (!current)
          throw new NsoReactivationError('not_found', 'NSO not found.');
        throw new NsoReactivationError(
          'conflict',
          'This NSO is already active or is a participant in this Game. Reload the page before trying again.',
        );
      }
      const nso = await tx.nso.findUnique({ where: { id }, select: nsoFields });
      if (!nso) throw new NsoReactivationError('not_found', 'NSO not found.');
      return nso;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export class NsoSeasonUpdateError extends Error {
  constructor(
    public readonly code: 'not_found' | 'conflict',
    message: string,
  ) {
    super(message);
  }
}

export async function updateNsoSeasons(
  id: string,
  previousSeasons: Season[],
  seasons: Season[],
) {
  return prisma.$transaction(async (tx) => {
    const updatedCount = await tx.nso.updateMany({
      where: { id, seasons: { equals: previousSeasons } },
      data: { seasons },
    });
    if (updatedCount.count !== 1) {
      const current = await tx.nso.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!current) {
        throw new NsoSeasonUpdateError('not_found', 'NSO not found.');
      }
      throw new NsoSeasonUpdateError(
        'conflict',
        'Season tags changed elsewhere. Reload the page before saving.',
      );
    }
    const nso = await tx.nso.findUnique({
      where: { id },
      select: nsoFields,
    });
    if (!nso) throw new NsoSeasonUpdateError('not_found', 'NSO not found.');
    return nso;
  });
}
