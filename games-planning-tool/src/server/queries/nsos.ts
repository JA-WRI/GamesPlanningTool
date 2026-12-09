//no substantial AI generated code
import 'server-only';
import { cache } from 'react';
import { prisma } from '@/lib/prisma';

export const getNsoCategories = cache(async (): Promise<string[]> => {
  const rows = await prisma.nso.findMany({
    select: { name: true },
    orderBy: { name: 'asc' },
  });
  return rows.map((nso) => nso.name);
});

export async function getParticipatingNsos(gameId: number) {
  const rows = await prisma.gameNso.findMany({
    where: { gameId },
    select: {
      nso: { select: { id: true, name: true, sport: true, isActive: true } },
    },
    orderBy: { nso: { name: 'asc' } },
  });
  return rows.map(({ nso }) => nso);
}

export async function getActiveNsos() {
  return prisma.nso.findMany({
    where: { isActive: true },
    select: { id: true, name: true, sport: true, isActive: true },
    orderBy: { name: 'asc' },
  });
}
