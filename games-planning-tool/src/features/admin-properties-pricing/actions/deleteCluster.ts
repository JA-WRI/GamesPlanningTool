//50% or more AI generated
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import {
  deleteClusterById,
  findPropertiesWithAccreditations,
  getClusterPropertyIds,
} from '@/server/queries/clusters';

export type DeleteClusterResult = { ok: true } | { ok: false; error: string };

export async function deleteCluster(input: {
  gameId: number;
  clusterId: string;
}): Promise<DeleteClusterResult> {
  await assertAdmin('Only admins can manage properties.');

  const gameId = Number(input?.gameId);
  const clusterId = String(input?.clusterId ?? '');
  if (!Number.isInteger(gameId) || !clusterId) {
    return { ok: false, error: 'Invalid cluster.' };
  }

  try {
    const propertyIds = await getClusterPropertyIds(clusterId, gameId);
    if (propertyIds === null) return { ok: false, error: 'Cluster not found.' };

    if (propertyIds.length > 0) {
      const blocked = await findPropertiesWithAccreditations(propertyIds);
      if (blocked.length > 0) {
        return {
          ok: false,
          error: `Can't delete this cluster: people are accredited at ${blocked.join(', ')}.`,
        };
      }
    }

    await deleteClusterById(clusterId, propertyIds);
  } catch (error) {
    if ((error as { code?: string }).code === 'P2003') {
      return {
        ok: false,
        error: "This cluster is in use and can't be deleted.",
      };
    }
    console.error('deleteCluster failed:', error);
    return {
      ok: false,
      error: 'Could not delete the cluster. Please try again.',
    };
  }

  revalidatePath(`/admin/system-settings/${gameId}/properties`);
  return { ok: true };
}
