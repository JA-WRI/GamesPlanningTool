// Less than 50% AI generated code
import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import type { GameSummary, GameWithNsos } from '@/lib/types';

// All active games with the active NSOs participating in each.
// Cached per request, so layouts, pages and the header share one query.
export const getGamesWithNsos = cache(async (): Promise<GameWithNsos[]> => {
  // Run at request time, this fixes the `next build` in CI (CI has no database then).
  // Could possibly take out once auth is implemented but would still need this in paged that don't verify sessions.
  await connection();
  const rows = await prisma.game.findMany({
    where: { isActive: true },
    orderBy: { startDate: 'desc' },
    select: {
      id: true,
      name: true,
      gameNsos: {
        where: { nso: { isActive: true } },
        select: { nso: { select: { id: true, name: true } } },
        orderBy: { nso: { name: 'asc' } },
      },
    },
  });
  return rows.map(({ id, name, gameNsos }) => ({
    id,
    name,
    nsos: gameNsos.map((gn) => gn.nso),
  }));
});

// One Game by id, active or archived (admins can open either).
export const getGameById = cache(async (gameId: string) => {
  const id = Number(gameId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
  return prisma.game.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      country: true,
      city: true,
      startDate: true,
      endDate: true,
      timeZone: true,
      planningPeriodStart: true,
      planningPeriodEnd: true,
      isActive: true,
    },
  });
});

export const getGamesByStatus = cache(
  async (): Promise<{ active: GameSummary[]; archived: GameSummary[] }> => {
    await connection();
    const rows = await prisma.game.findMany({
      orderBy: [{ startDate: { sort: 'desc', nulls: 'last' } }, { id: 'desc' }],
      select: {
        id: true,
        name: true,
        country: true,
        city: true,
        isActive: true,
        startDate: true,
        endDate: true,
        timeZone: true,
        planningPeriodStart: true,
        planningPeriodEnd: true,
      },
    });

    const games: GameSummary[] = rows.map((g) => ({
      ...g,
      startDate: g.startDate?.toISOString() ?? null,
      endDate: g.endDate?.toISOString() ?? null,
      planningPeriodStart: g.planningPeriodStart?.toISOString() ?? null,
      planningPeriodEnd: g.planningPeriodEnd?.toISOString() ?? null,
    }));

    return {
      active: games.filter((g) => g.isActive),
      archived: games.filter((g) => !g.isActive),
    };
  },
);

export async function insertGame(data: {
  name: string;
  country: string;
  city: string;
}) {
  return prisma.game.create({ data, select: { id: true } });
}

export async function removeGame(id: number) {
  return prisma.game.delete({ where: { id }, select: { id: true } });
}

export async function updateGameActive(id: number, isActive: boolean) {
  return prisma.game.update({
    where: { id },
    data: { isActive },
    select: { id: true },
  });
}

export async function updateGame(
  id: number,
  data: {
    name?: string;
    country?: string;
    city?: string;
    startDate?: Date;
    endDate?: Date;
    timeZone?: string;
    planningPeriodStart?: Date;
    planningPeriodEnd?: Date;
  },
) {
  return prisma.game.update({
    where: { id },
    data,
    select: { id: true },
  });
}
