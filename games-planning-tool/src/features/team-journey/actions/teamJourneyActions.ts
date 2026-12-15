// AI contribution: less than 50% AI-generated (refactored by AI)
'use server';

import { prisma } from '@/lib/prisma';
import { canEditNso } from '@/features/team-size/actions/canEditNso';
import type { TeamJourneyRow } from '../components/TeamJourneyTable/types';

function toDate(value: string): Date | null {
  if (!value) return null;

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

function toNullableString(value: string | number | undefined): string | null {
  if (value == null || value === '') return null;

  return String(value).trim() || null;
}

async function canSaveMembers(
  gameId: number,
  nsoId: string,
  rows: TeamJourneyRow[],
): Promise<Array<{
  id: string;
  memberId: string;
  member: { type: string };
}> | null> {
  if (!(await canEditNso(nsoId))) return null;

  const gameNso = await prisma.gameNso.findUnique({
    where: { gameId_nsoId: { gameId, nsoId } },
  });

  if (!gameNso) return null;

  const existingRows = rows.filter((row) => row.id);
  const ids = existingRows.map((row) => row.id);

  if (new Set(ids).size !== ids.length) return null;
  if (ids.length === 0) return [];

  const existing = await prisma.gameMember.findMany({
    where: {
      id: { in: ids },
      gameId,
      member: { nsoId },
    },
    select: {
      id: true,
      memberId: true,
      member: { select: { type: true } },
    },
  });

  if (existing.length !== existingRows.length) return null;

  const allTypesMatch = existingRows.every((row) => {
    const member = existing.find((item) => item.id === row.id);
    return (
      member?.member.type === (row.memberType === 'staff' ? 'Staff' : 'Athlete')
    );
  });

  return allTypesMatch ? existing : null;
}

function updateMember(row: TeamJourneyRow, memberId: string) {
  return prisma.member.update({
    where: { id: memberId },
    data: {
      firstName: String(row.firstName).trim(),
      lastName: String(row.lastName).trim(),
      gender: row.gender,
      discipline: toNullableString(row.disciplineDetails),
    },
  });
}

function updateGameMember(row: TeamJourneyRow) {
  return prisma.gameMember.update({
    where: { id: row.id },
    data: {
      fundedBy: toNullableString(row.fundedBy),
      outfittingBag: toNullableString(row.outfittingBag),
      requestRoomNotes: toNullableString(row.requestRoomNotes),
      clothing: toNullableString(row.clothing),
      gameArrival: toDate(row.gamesArrival),
      gameDeparture: toDate(row.gamesDeparture),
      ...(row.memberType === 'staff'
        ? {
            gamesRole: toNullableString(row.gamesRole),
            rank: toNullableString(row.rank),
          }
        : {
            event: toNullableString(row.eventsDiscipline),
            medal: toNullableString(row.medal),
          }),
    },
  });
}

function createMember(row: TeamJourneyRow, gameId: number, nsoId: string) {
  return prisma.member.create({
    data: {
      firstName: String(row.firstName).trim(),
      lastName: String(row.lastName).trim(),
      gender: row.gender,
      type: row.memberType === 'staff' ? 'Staff' : 'Athlete',
      discipline: toNullableString(row.disciplineDetails),
      nsoId,
      gameMembers: {
        create: {
          gameId,
          fundedBy: toNullableString(row.fundedBy),
          outfittingBag: toNullableString(row.outfittingBag),
          requestRoomNotes: toNullableString(row.requestRoomNotes),
          clothing: toNullableString(row.clothing),
          gameArrival: toDate(row.gamesArrival),
          gameDeparture: toDate(row.gamesDeparture),
          ...(row.memberType === 'staff'
            ? {
                gamesRole: toNullableString(row.gamesRole),
                rank: toNullableString(row.rank),
              }
            : {
                event: toNullableString(row.eventsDiscipline),
                medal: toNullableString(row.medal),
              }),
        },
      },
    },
    include: {
      gameMembers: {
        where: { gameId },
        select: { id: true },
      },
    },
  });
}

function hasValidRanks(rows: TeamJourneyRow[]): boolean {
  return rows.every((row) => {
    if (row.memberType !== 'staff' || row.rank == null || row.rank === '') {
      return true;
    }

    const rank = Number(String(row.rank).trim());
    return Number.isInteger(rank) && rank >= 1 && rank <= 25;
  });
}

function hasValidDates(rows: TeamJourneyRow[]): boolean {
  return rows.every((row) => {
    if (row.gamesArrival && !toDate(row.gamesArrival)) return false;
    if (row.gamesDeparture && !toDate(row.gamesDeparture)) return false;
    return true;
  });
}

function hasValidNames(rows: TeamJourneyRow[]): boolean {
  return rows.every((row) => {
    if (typeof row.firstName !== 'string' || typeof row.lastName !== 'string') {
      return false;
    }

    const firstName = row.firstName.trim();
    const lastName = row.lastName.trim();

    const validName = (name: string) =>
      /^[\p{L}\p{M}][\p{L}\p{M} .,'’\-]*$/u.test(name);

    return (
      firstName !== '' &&
      lastName !== '' &&
      validName(firstName) &&
      validName(lastName)
    );
  });
}

export async function saveTeamJourneyMembers(
  gameId: string,
  nsoId: string,
  rows: TeamJourneyRow[],
): Promise<{ ok: true; rows: TeamJourneyRow[] } | { ok: false }> {
  const parsedGameId = Number(gameId);

  if (
    !Number.isInteger(parsedGameId) ||
    !Array.isArray(rows) ||
    !hasValidNames(rows) ||
    !hasValidRanks(rows) ||
    !hasValidDates(rows)
  ) {
    return { ok: false };
  }

  const members = await canSaveMembers(parsedGameId, nsoId, rows);
  if (!members) return { ok: false };

  const operations: Array<
    | ReturnType<typeof updateMember>
    | ReturnType<typeof updateGameMember>
    | ReturnType<typeof createMember>
  > = [];
  const newRowCreateIndexes = new Map<number, number>();

  rows.forEach((row, rowIndex) => {
    const member = members.find((item) => item.id === row.id);

    if (member) {
      operations.push(updateMember(row, member.memberId));
      operations.push(updateGameMember(row));
    } else {
      const operationIndex = operations.length;
      newRowCreateIndexes.set(operationIndex, rowIndex);
      operations.push(createMember(row, parsedGameId, nsoId));
    }
  });

  const results = await prisma.$transaction(operations);

  const savedRows = rows.map((row) => ({ ...row }));

  for (const [operationIndex, rowIndex] of newRowCreateIndexes) {
    const created = results[operationIndex] as {
      gameMembers: Array<{ id: string }>;
    };

    const createdGameMember = created.gameMembers[0];

    if (!createdGameMember) {
      return { ok: false };
    }

    savedRows[rowIndex] = {
      ...savedRows[rowIndex],
      id: createdGameMember.id,
    };
  }

  return { ok: true, rows: savedRows };
}
