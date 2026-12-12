// 50% or more AI generated
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import {
  findPropertiesWithAccreditations,
  getClusterForSave,
  saveClusterProperties as saveClusterPropertiesQuery,
  type PropertySaveRow,
} from '@/server/queries/clusters';

export type SavedProperty = {
  id: string;
  name: string;
  prices: Record<string, number>;
};

export type SaveClusterPropertiesResult =
  { ok: true; properties: SavedProperty[] } | { ok: false; error: string };

const MAX_PRICE = 9_999_999_999.99;

export async function saveClusterProperties(input: {
  gameId: number;
  clusterId: string;
  rows: { id: string; name: string; prices: Record<string, unknown> }[];
}): Promise<SaveClusterPropertiesResult> {
  await assertAdmin('Only admins can manage properties.');

  const gameId = Number(input?.gameId);
  const clusterId = String(input?.clusterId ?? '');
  if (!Number.isInteger(gameId) || !clusterId) {
    return { ok: false, error: 'Invalid cluster.' };
  }

  const cluster = await getClusterForSave(clusterId, gameId);
  if (!cluster) return { ok: false, error: 'Cluster not found.' };

  const occupancyTypeIds = cluster.occupancyTypes.map((o) => o.occupancyTypeId);
  const existingIds = new Set(cluster.properties.map((p) => p.id));

  const rows: PropertySaveRow[] = [];
  const seenNames = new Set<string>();
  const seenIds = new Set<string>();

  for (const raw of input?.rows ?? []) {
    const id = String(raw?.id ?? '');
    const name = String(raw?.name ?? '')
      .trim()
      .replace(/\s+/g, ' ');

    if (!name) return { ok: false, error: 'Every hotel needs a name.' };
    if (seenIds.has(id)) return { ok: false, error: 'Invalid rows.' };
    seenIds.add(id);

    const key = name.toLowerCase();
    if (seenNames.has(key)) {
      return {
        ok: false,
        error: `"${name}" appears more than once in this cluster.`,
      };
    }
    seenNames.add(key);

    const prices: Record<string, number | null> = {};
    for (const typeId of occupancyTypeIds) {
      const value = raw?.prices?.[typeId];
      if (value === null || value === undefined || value === '') {
        prices[typeId] = null;
        continue;
      }
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE) {
        return { ok: false, error: `Invalid price for "${name}".` };
      }
      prices[typeId] = Math.round(n * 100) / 100;
    }

    rows.push({ id, name, prices });
  }

  const removedIds = [...existingIds].filter((id) => !seenIds.has(id));
  if (removedIds.length > 0) {
    const blocked = await findPropertiesWithAccreditations(removedIds);
    if (blocked.length > 0) {
      return {
        ok: false,
        error: `Can't remove ${blocked.join(', ')}: people are accredited there.`,
      };
    }
  }

  try {
    const properties = await saveClusterPropertiesQuery({
      gameId,
      clusterId,
      rows,
      existingIds,
      removedIds,
      occupancyTypeIds,
    });
    revalidatePath(`/admin/system-settings/${gameId}/properties`);
    return { ok: true, properties };
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      return {
        ok: false,
        error: 'Two hotels in this cluster have the same name.',
      };
    }
    console.error('saveClusterProperties failed:', error);
    return { ok: false, error: 'Could not save. Please try again.' };
  }
}
