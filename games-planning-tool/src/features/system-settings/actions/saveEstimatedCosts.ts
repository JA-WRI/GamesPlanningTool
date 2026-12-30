// Above 50% AI generated
'use server';

import { revalidatePath } from 'next/cache';
import type { EstimatedCostInput } from '@/lib/types';
import { assertAdmin } from '@/server/auth/permissions';
import { updateGameEstimatedCosts } from '@/server/queries/estimated-costs';
import {
  isPositiveInt,
  validEstimatedCosts,
} from '../estimated-costs-validation';

export async function saveEstimatedCosts(
  gameId: number,
  rows: EstimatedCostInput[],
) {
  await assertAdmin();
  if (!isPositiveInt(gameId) || !validEstimatedCosts(rows)) {
    return {
      ok: false,
      error: 'Invalid Game or estimated cost details.',
    } as const;
  }

  let result;
  try {
    result = await updateGameEstimatedCosts(gameId, rows);
  } catch {
    return {
      ok: false,
      error: 'Could not save estimated costs. Please try again.',
    } as const;
  }

  if (result.ok) revalidatePath('/admin/system-settings', 'layout');
  return result;
}
