// AI-usage: 50%+
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import { insertAccreditationType } from '@/server/queries/accreditation-types';

export async function createAccreditationType(gameId: number, name: string) {
  await assertAdmin();

  const trimmedName = name.trim();
  if (!trimmedName) {
    return {
      ok: false,
      error: 'Accreditation type name is required.',
    } as const;
  }

  const result = await insertAccreditationType(gameId, trimmedName);

  if (result.ok) {
    revalidatePath('/', 'layout');
  }

  return result;
}
