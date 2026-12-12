//50% or more AI generated
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import { insertCluster } from '@/server/queries/clusters';

export type CreateClusterResult = { ok: true } | { ok: false; error: string };

export async function createCluster(input: {
  gameId: number;
  name: string;
  occupancyTypeIds: string[];
}): Promise<CreateClusterResult> {
  await assertAdmin('Only admins can manage properties.');

  const gameId = Number(input?.gameId);
  const name = String(input?.name ?? '').trim();
  const occupancyTypeIds = Array.from(new Set(input?.occupancyTypeIds ?? []));

  if (!Number.isInteger(gameId)) return { ok: false, error: 'Invalid game.' };
  if (!name) return { ok: false, error: 'Enter a cluster name.' };
  if (occupancyTypeIds.length === 0) {
    return { ok: false, error: 'Select at least one occupancy type.' };
  }

  try {
    await insertCluster({ gameId, name, occupancyTypeIds });
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      return {
        ok: false,
        error: 'A cluster with this name already exists for this game.',
      };
    }
    console.error('createCluster failed:', error);
    return {
      ok: false,
      error: 'Could not create the cluster. Please try again.',
    };
  }

  revalidatePath(`/admin/system-settings/${gameId}/properties`);
  return { ok: true };
}
