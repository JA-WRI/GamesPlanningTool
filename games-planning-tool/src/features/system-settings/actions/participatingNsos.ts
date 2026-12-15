// AI contribution: under 50% AI-generated
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma/client';
import {
  hasNsoPlanningData,
  saveNsoMemberships,
} from '@/server/queries/participating-nsos';
import {
  NsoReactivationError,
  NsoSeasonUpdateError,
  reactivateCatalogNso,
  updateNsoSeasons,
} from '@/server/queries/nsos';
import {
  NsoMembershipError,
  validateMembershipChanges,
} from '@/server/validation/nso-membership-validation';
import {
  isValidGameId,
  isValidNsoId,
  isValidSeasons,
} from '../participating-nsos-validation';
import type { NsoMembershipChanges } from '../participating-nsos-types';

function isMembershipUniqueConflict(
  error: Prisma.PrismaClientKnownRequestError,
) {
  const target = error.meta?.target;
  return (
    error.code === 'P2002' &&
    (target === 'game_nsos_game_id_nso_id_key' ||
      (Array.isArray(target) &&
        target.length === 2 &&
        ((target.includes('game_id') && target.includes('nso_id')) ||
          (target.includes('gameId') && target.includes('nsoId')))))
  );
}

async function saveWithRetry(gameId: number, changes: NsoMembershipChanges) {
  try {
    return await saveNsoMemberships(gameId, changes);
  } catch (error) {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== 'P2034'
    ) {
      throw error;
    }
    return saveNsoMemberships(gameId, changes);
  }
}

export async function checkNsoRemoval(gameId: number, nsoId: string) {
  await assertAdmin();
  if (!isValidGameId(gameId) || !isValidNsoId(nsoId)) {
    return {
      ok: false as const,
      error: 'Invalid NSO request.',
      code: 'invalid_input' as const,
    };
  }
  try {
    return {
      ok: true as const,
      blocked: await hasNsoPlanningData(prisma, gameId, nsoId),
    };
  } catch (error) {
    if (error instanceof NsoMembershipError)
      return { ok: false as const, error: error.message, code: error.code };
    throw error;
  }
}

export async function saveParticipatingNsos(
  gameId: number,
  changes: NsoMembershipChanges,
) {
  await assertAdmin();
  try {
    const valid = validateMembershipChanges(gameId, changes);
    const result = await saveWithRetry(gameId, valid);
    revalidatePath('/', 'layout');
    return { ok: true as const, ...result };
  } catch (error) {
    if (error instanceof NsoMembershipError) {
      return {
        ok: false as const,
        error: error.message,
        code: error.code,
        blockedNsoId: error.blockedNsoId,
        conflict:
          error.code === 'membership_conflict'
            ? ('membership' as const)
            : error.code === 'status_conflict'
              ? ('status' as const)
              : undefined,
      };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      return {
        ok: false as const,
        code: 'transaction_conflict' as const,
        error:
          'Another transaction changed this data. Your draft was kept; please try saving again.',
        blockedNsoId: undefined,
        conflict: undefined,
      };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      isMembershipUniqueConflict(error)
    ) {
      return {
        ok: false as const,
        code: 'membership_conflict' as const,
        error: 'Participating NSOs changed elsewhere.',
        blockedNsoId: undefined,
        conflict: 'membership' as const,
      };
    }
    throw error;
  }
}

export async function saveNsoSeasonTags(
  nsoId: unknown,
  previousSeasons: unknown,
  seasons: unknown,
) {
  await assertAdmin();
  if (
    !isValidNsoId(nsoId) ||
    !isValidSeasons(previousSeasons) ||
    !isValidSeasons(seasons)
  ) {
    return {
      ok: false as const,
      code: 'invalid_input' as const,
      error: 'Invalid NSO season tags.',
    };
  }

  try {
    const nso = await updateNsoSeasons(nsoId, previousSeasons, seasons);
    revalidatePath('/', 'layout');
    return { ok: true as const, nso };
  } catch (error) {
    if (error instanceof NsoSeasonUpdateError) {
      return {
        ok: false as const,
        code: error.code,
        error: error.message,
      };
    }
    throw error;
  }
}

export async function reactivateNso(gameId: number, nsoId: unknown) {
  await assertAdmin();
  if (!isValidGameId(gameId) || !isValidNsoId(nsoId)) {
    return {
      ok: false as const,
      code: 'invalid_input' as const,
      error: 'Invalid NSO request.',
    };
  }
  try {
    const nso = await reactivateCatalogNso(gameId, nsoId);
    try {
      revalidatePath('/', 'layout');
    } catch (error) {
      console.error('NSO reactivated, but revalidation failed:', error);
      return { ok: true as const, nso, revalidationFailed: true as const };
    }
    return { ok: true as const, nso };
  } catch (error) {
    if (error instanceof NsoReactivationError) {
      return { ok: false as const, code: error.code, error: error.message };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      return {
        ok: false as const,
        code: 'conflict' as const,
        error:
          'This NSO changed elsewhere. Reload the page before trying again.',
      };
    }
    throw error;
  }
}
