// AI contribution: under 50% AI-generated
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma/client';
import {
  hasNsoPlanningData,
  NsoMembershipError,
  saveNsoMemberships,
} from '@/server/queries/participating-nsos';
import type { NsoMembershipChanges } from '../participating-nsos-types';

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validId = (id: unknown): id is string =>
  typeof id === 'string' && uuid.test(id);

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

function validateChanges(gameId: number, changes: NsoMembershipChanges) {
  if (
    !Number.isSafeInteger(gameId) ||
    gameId <= 0 ||
    gameId > 2147483647 ||
    !changes ||
    !Array.isArray(changes.originalIds) ||
    !Array.isArray(changes.existingIds) ||
    !Array.isArray(changes.newNsos) ||
    (changes.statusChanges !== undefined &&
      !Array.isArray(changes.statusChanges))
  ) {
    throw new NsoMembershipError('Invalid NSO request.');
  }
  for (const ids of [changes.originalIds, changes.existingIds]) {
    if (
      ids.length > 1000 ||
      !ids.every(validId) ||
      new Set(ids.map((id) => id.toLowerCase())).size !== ids.length
    ) {
      throw new NsoMembershipError('Invalid or duplicate NSO IDs.');
    }
  }
  if (changes.newNsos.length > 1000)
    throw new NsoMembershipError('Too many new NSOs.');
  const names = new Set<string>();
  const newNsos = changes.newNsos.map((nso) => {
    if (!nso || typeof nso.name !== 'string' || typeof nso.sport !== 'string') {
      throw new NsoMembershipError('NSO name and sport are required.');
    }
    const name = nso.name.trim();
    const sport = nso.sport.trim();
    if (!name || !sport || name.length > 255 || sport.length > 255) {
      throw new NsoMembershipError(
        'NSO name and sport are required and must be at most 255 characters.',
      );
    }
    const key = JSON.stringify([name.toLowerCase(), sport.toLowerCase()]);
    if (names.has(key))
      throw new NsoMembershipError('Duplicate new NSO name and sport.');
    names.add(key);
    return { name, sport };
  });
  const originalIds = changes.originalIds.map((id) => id.toLowerCase());
  const existingIds = changes.existingIds.map((id) => id.toLowerCase());
  const statusIds = new Set<string>();
  const statusChanges = (changes.statusChanges ?? []).map((change) => {
    if (
      !change ||
      !validId(change.id) ||
      typeof change.previousIsActive !== 'boolean' ||
      typeof change.isActive !== 'boolean' ||
      change.isActive === change.previousIsActive
    ) {
      throw new NsoMembershipError('Invalid NSO status change.');
    }
    const id = change.id.toLowerCase();
    if (
      statusIds.has(id) ||
      !originalIds.includes(id) ||
      !existingIds.includes(id)
    ) {
      throw new NsoMembershipError(
        'Status can only be changed once for an NSO that remains in this Game.',
      );
    }
    statusIds.add(id);
    return {
      id,
      isActive: change.isActive,
      previousIsActive: change.previousIsActive,
    };
  });
  if (statusChanges.length > 1000)
    throw new NsoMembershipError('Too many NSO status changes.');
  return {
    originalIds,
    existingIds,
    newNsos,
    statusChanges,
  };
}

export async function checkNsoRemoval(gameId: number, nsoId: string) {
  await assertAdmin();
  if (
    !Number.isSafeInteger(gameId) ||
    gameId <= 0 ||
    gameId > 2147483647 ||
    !validId(nsoId)
  ) {
    return { ok: false as const, error: 'Invalid NSO request.' };
  }
  try {
    return {
      ok: true as const,
      blocked: await hasNsoPlanningData(prisma, gameId, nsoId),
    };
  } catch (error) {
    if (error instanceof NsoMembershipError)
      return { ok: false as const, error: error.message };
    throw error;
  }
}

export async function saveParticipatingNsos(
  gameId: number,
  changes: NsoMembershipChanges,
) {
  await assertAdmin();
  try {
    const valid = validateChanges(gameId, changes);
    const result = await saveNsoMemberships(gameId, valid);
    revalidatePath('/admin/system-settings', 'layout');
    revalidatePath('/', 'layout');
    return { ok: true as const, ...result };
  } catch (error) {
    if (error instanceof NsoMembershipError) {
      return {
        ok: false as const,
        error: error.message,
        blockedNsoId: error.blockedNsoId,
        ...(error.conflict ? { conflict: error.conflict } : {}),
      };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      return {
        ok: false as const,
        error:
          'Another transaction changed this data. Your draft was kept; please try saving again.',
        blockedNsoId: undefined,
      };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      isMembershipUniqueConflict(error)
    ) {
      return {
        ok: false as const,
        error: 'Participating NSOs changed elsewhere.',
        blockedNsoId: undefined,
        conflict: 'membership' as const,
      };
    }
    throw error;
  }
}
