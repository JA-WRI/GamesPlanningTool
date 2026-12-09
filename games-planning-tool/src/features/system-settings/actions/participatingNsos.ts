// AI contribution: under 50% AI-generated
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import { prisma } from '@/lib/prisma';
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

function validateChanges(gameId: number, changes: NsoMembershipChanges) {
  if (
    !Number.isSafeInteger(gameId) ||
    gameId <= 0 ||
    gameId > 2147483647 ||
    !changes ||
    !Array.isArray(changes.originalIds) ||
    !Array.isArray(changes.existingIds) ||
    !Array.isArray(changes.newNsos)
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
  return {
    originalIds: changes.originalIds.map((id) => id.toLowerCase()),
    existingIds: changes.existingIds.map((id) => id.toLowerCase()),
    newNsos,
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
    return { ok: true as const, ...result };
  } catch (error) {
    if (error instanceof NsoMembershipError) {
      return {
        ok: false as const,
        error: error.message,
        blockedNsoId: error.blockedNsoId,
      };
    }
    throw error;
  }
}
