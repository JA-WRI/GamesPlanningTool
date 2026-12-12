//50% or more AI generated
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import {
  isLabelTaken,
  updateOccupancyTypeLabel,
} from '@/server/queries/occupancy-types';
import { normalizeLabel } from '@/features/admin-properties-pricing/lib/normalizeLabel';
import type { CreateOccupancyTypeResult } from './createOccupancyType';

export async function updateOccupancyType(input: {
  id: string;
  label: string;
}): Promise<CreateOccupancyTypeResult> {
  await assertAdmin('Only admins can manage properties.');

  const id = String(input?.id ?? '');
  const label = normalizeLabel(input?.label);
  if (!id) return { ok: false, error: 'Invalid occupancy type.' };
  if (!label) return { ok: false, error: 'Enter a name.' };

  try {
    if (await isLabelTaken(label, id)) {
      return { ok: false, error: 'That occupancy type already exists.' };
    }
    const occupancyType = await updateOccupancyTypeLabel(id, label);
    revalidatePath('/', 'layout');
    return { ok: true, occupancyType };
  } catch (error) {
    console.error('updateOccupancyType failed:', error);
    return { ok: false, error: 'Could not rename the occupancy type.' };
  }
}
