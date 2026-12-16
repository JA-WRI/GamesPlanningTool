// AI-usage: 50%+
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import { updateGameAccreditationTypes } from '@/server/queries/accreditation-types';

export async function saveAccreditationTypes(
  gameId: number,
  enabledTypeIds: number[],
) {
  await assertAdmin();

  const result = await updateGameAccreditationTypes(gameId, enabledTypeIds);

  if (result.ok) {
    revalidatePath('/admin/system-settings', 'layout');
  }

  return result;
}
