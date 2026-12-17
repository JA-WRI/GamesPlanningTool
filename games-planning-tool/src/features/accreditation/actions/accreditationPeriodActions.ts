// AI contribution: 50% or more AI-generated
'use server';

import { prisma } from '@/lib/prisma';
import type { Prisma } from '@/generated/prisma/client';
import {
  toDbIds,
  UUID_PATTERN,
} from '@/features/team-size/lib/teamSizeDbMapping';
import { canEditNso } from '@/server/auth/permissions';
import {
  MAX_DAYS_OUTSIDE,
  allowedDays,
  findPeriodError,
  parsePeriodInput,
  shiftDays,
  type PeriodData,
} from '../lib/accreditationPeriodLogic';

export type PeriodResult = { ok: true } | { ok: false; error: string };

type DbIds = { gameId: number; nsoId: string };

const INVALID = 'Some details are missing or invalid.';
const NOT_ALLOWED = 'You are not allowed to change this NSO.';
const CLOSED = 'This Game or NSO is no longer active.';
const NOT_FOUND = 'This period was not found.';
const SAVE_FAILED = 'The period could not be saved. Please try again.';
const DELETE_FAILED = 'The period could not be deleted. Please try again.';

const fail = (error: string): PeriodResult => ({ ok: false, error });

// only periods of people in this NSO and this game
const inScope = (ids: DbIds) => ({
  gameMember: { gameId: ids.gameId, member: { nsoId: ids.nsoId } },
});

// the ids must be real, the user must be allowed to edit this NSO,
// and the NSO must take part in an active Game, like the page checks
async function checkAccess(
  gameId: string,
  nsoId: string,
): Promise<DbIds | string> {
  const ids = toDbIds(gameId, nsoId);
  if (!ids) return INVALID;
  if (!(await canEditNso(nsoId))) return NOT_ALLOWED;
  const isOpen = await prisma.gameNso.count({
    where: {
      gameId: ids.gameId,
      nsoId: ids.nsoId,
      game: { isActive: true },
      nso: { isActive: true },
    },
  });
  return isOpen ? ids : CLOSED;
}

// only the error message goes to the logs, not the whole db error
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'unknown error';

// the checks that need the database, null when the period can be saved
async function findProblem(
  tx: Prisma.TransactionClient,
  ids: DbIds,
  period: PeriodData,
  editedPeriodId?: string,
): Promise<string | null> {
  // an edited period must already belong to this NSO and this game
  if (editedPeriodId) {
    const found = await tx.accreditationPeriod.count({
      where: { id: editedPeriodId, ...inScope(ids) },
    });
    if (!found) return NOT_FOUND;
  }

  const person = await tx.gameMember.findFirst({
    where: {
      id: period.gameMemberId,
      gameId: ids.gameId,
      member: { nsoId: ids.nsoId },
    },
    select: { gameArrival: true, gameDeparture: true },
  });
  if (!person) return 'This person is not part of this NSO for this Game.';

  const game = await tx.game.findUnique({
    where: { id: ids.gameId },
    select: { startDate: true, endDate: true },
  });
  if (!game) return INVALID;
  // the Games dates can be empty until an admin sets them
  if (!game.startDate || !game.endDate)
    return 'The Game dates are not set yet.';

  // the person's other periods, without the one being edited
  const otherPeriods = await tx.accreditationPeriod.findMany({
    where: {
      gameMemberId: period.gameMemberId,
      id: editedPeriodId ? { not: editedPeriodId } : undefined,
    },
    select: { startDate: true, endDate: true },
  });

  return findPeriodError(
    period,
    allowedDays(
      {
        start: shiftDays(game.startDate, -MAX_DAYS_OUTSIDE),
        end: shiftDays(game.endDate, MAX_DAYS_OUTSIDE),
      },
      person.gameArrival,
      person.gameDeparture,
    ),
    otherPeriods.map((other) => ({
      start: other.startDate,
      end: other.endDate,
    })),
  );
}

// the id of the hotel linked to this Game, null when it is not linked
async function findGameHotelId(
  tx: Prisma.TransactionClient,
  gameId: number,
  propertyId: string,
): Promise<string | null> {
  const hotel = await tx.gameProperty.findUnique({
    where: { gameId_propertyId: { gameId, propertyId } },
    select: { id: true },
  });
  return hotel?.id ?? null;
}

// checks and saves in one transaction, so two saves at once can't overlap
async function checkAndSave(
  ids: DbIds,
  period: PeriodData,
  save: (tx: Prisma.TransactionClient, gameHotelId: string) => Promise<unknown>,
  editedPeriodId?: string,
): Promise<PeriodResult> {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const problem = await findProblem(tx, ids, period, editedPeriodId);
        if (problem) return fail(problem);
        const gameHotelId = await findGameHotelId(
          tx,
          ids.gameId,
          period.propertyId,
        );
        if (!gameHotelId) return fail('This hotel is not linked to this Game.');
        const typeEnabled = await tx.gameAccreditationType.findUnique({
          where: {
            gameId_accreditationTypeId: {
              gameId: ids.gameId,
              accreditationTypeId: period.accreditationTypeId,
            },
          },
          select: { accreditationTypeId: true },
        });
        if (!typeEnabled)
          return fail(
            'This accreditation type is not available for this Game.',
          );
        await save(tx, gameHotelId);
        return { ok: true } as const;
      },
      { isolationLevel: 'Serializable' },
    );
  } catch (error) {
    console.error('Saving an accreditation period failed:', errorText(error));
    return fail(SAVE_FAILED);
  }
}

// the period columns as the db wants them
const toDb = (period: PeriodData, gameHotelId: string) => ({
  gameMemberId: period.gameMemberId,
  gamePropertyId: gameHotelId,
  accreditationTypeId: period.accreditationTypeId,
  startDate: period.start,
  endDate: period.end,
  status: period.status,
});

export async function createAccreditationPeriod(
  gameId: string,
  nsoId: string,
  input: unknown,
): Promise<PeriodResult> {
  const ids = await checkAccess(gameId, nsoId);
  if (typeof ids === 'string') return fail(ids);
  const period = parsePeriodInput(input);
  if (!period) return fail(INVALID);

  return checkAndSave(ids, period, (tx, gameHotelId) =>
    tx.accreditationPeriod.create({ data: toDb(period, gameHotelId) }),
  );
}

export async function updateAccreditationPeriod(
  gameId: string,
  nsoId: string,
  periodId: string,
  input: unknown,
): Promise<PeriodResult> {
  const ids = await checkAccess(gameId, nsoId);
  if (typeof ids === 'string') return fail(ids);
  const period = parsePeriodInput(input);
  if (!period || !UUID_PATTERN.test(String(periodId))) return fail(INVALID);

  return checkAndSave(
    ids,
    period,
    (tx, gameHotelId) =>
      tx.accreditationPeriod.update({
        where: { id: periodId },
        data: toDb(period, gameHotelId),
      }),
    periodId,
  );
}

export async function deleteAccreditationPeriod(
  gameId: string,
  nsoId: string,
  periodId: string,
): Promise<PeriodResult> {
  const ids = await checkAccess(gameId, nsoId);
  if (typeof ids === 'string') return fail(ids);
  if (!UUID_PATTERN.test(String(periodId))) return fail(INVALID);

  try {
    // only deletes when the period belongs to this NSO and this game
    const { count } = await prisma.accreditationPeriod.deleteMany({
      where: { id: periodId, ...inScope(ids) },
    });
    return count ? { ok: true } : fail(NOT_FOUND);
  } catch (error) {
    console.error('Deleting an accreditation period failed:', errorText(error));
    return fail(DELETE_FAILED);
  }
}
