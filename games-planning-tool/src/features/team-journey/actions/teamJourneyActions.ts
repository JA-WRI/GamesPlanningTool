// AI contributino: less than 50% AI-generated (refactored by AI)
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
): Promise<boolean> {
  if (!(await canEditNso(nsoId))) return false;

  const gameNso = await prisma.gameNso.findUnique({
    where: { gameId_nsoId: { gameId, nsoId } },
  });

  if (!gameNso) return false;

  const ids = rows.map((row) => row.id);

  if (ids.some((id) => !id) || new Set(ids).size !== ids.length) {
    return false;
  }

  const existing = await prisma.gameMember.findMany({
    where: {
      id: { in: ids },
      gameId,
      member: { nsoId },
    },
    select: {
      id: true,
      member: { select: { type: true } },
    },
  });

  return (
    existing.length === rows.length &&
    rows.every((row) => {
      const member = existing.find((item) => item.id === row.id);

      return (
        member?.member.type ===
        (row.memberType === 'staff' ? 'Staff' : 'Athlete')
      );
    })
  );
}

function updateMember(row: TeamJourneyRow, memberId: string) {
  return prisma.member.update({
    where: { id: memberId },
    data: {
      firstName: String(row.firstName).trim(),
      lastName: String(row.lastName).trim(),
      gender: row.gender,
      ...(row.memberType === 'staff'
        ? { discipline: toNullableString(row.roleDisciplineDetails) }
        : {}),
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
): Promise<{ ok: boolean }> {
  const parsedGameId = Number(gameId);

  if (
    !Number.isInteger(parsedGameId) ||
    !Array.isArray(rows) ||
    !hasValidNames(rows) ||
    !hasValidRanks(rows) ||
    !hasValidDates(rows) ||
    !(await canSaveMembers(parsedGameId, nsoId, rows))
  ) {
    return { ok: false };
  }

  const members = await prisma.gameMember.findMany({
    where: {
      id: { in: rows.map((row) => row.id) },
      gameId: parsedGameId,
      member: { nsoId },
    },
    select: { id: true, memberId: true },
  });

  const memberIds = new Map(
    members.map((member) => [member.id, member.memberId]),
  );

  await prisma.$transaction(
    rows.flatMap((row) => [
      updateMember(row, memberIds.get(row.id)!),
      updateGameMember(row),
    ]),
  );

  return { ok: true };
}
