//no substantial AI generated code
import 'server-only';
import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@/generated/prisma/client';

type NsoReader = Pick<Prisma.TransactionClient, 'gameNso' | 'nso'>;
const nsoFields = {
  id: true,
  name: true,
  sport: true,
  isActive: true,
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
