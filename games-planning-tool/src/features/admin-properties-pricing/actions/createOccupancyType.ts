//50% or more AI generated
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import {
  insertOccupancyType,
  isLabelTaken,
} from '@/server/queries/occupancy-types';

export type OccupancyTypeOption = {
  id: string;
  code: string;
  label: string;
  capacity: number;
};

export type CreateOccupancyTypeResult =
  | { ok: true; occupancyType: OccupancyTypeOption }
  | { ok: false; error: string };

export async function createOccupancyType(input: {
  label: string;
  capacity: number;
}): Promise<CreateOccupancyTypeResult> {
  await assertAdmin('Only admins can manage properties.');

  const rawLabel = String(input?.label ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  const label =
    rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1).toLowerCase();
  const capacity = Number(input?.capacity);

  if (!label) return { ok: false, error: 'Enter a name.' };
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10) {
    return {
      ok: false,
      error: 'Capacity must be a whole number from 1 to 10.',
    };
  }

  const code = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  if (!code) return { ok: false, error: 'Enter a valid name.' };

  try {
    if (await isLabelTaken(label)) {
      return { ok: false, error: 'That occupancy type already exists.' };
    }
    const occupancyType = await insertOccupancyType({ code, label, capacity });
    revalidatePath('/', 'layout');
    return { ok: true, occupancyType };
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      return { ok: false, error: 'That occupancy type already exists.' };
    }
    console.error('createOccupancyType failed:', error);
    return { ok: false, error: 'Could not add the occupancy type.' };
  }
}
