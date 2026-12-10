// 50% or more AI generated code
'use server';

import { revalidatePath } from 'next/cache';
import { assertAdmin } from '@/server/auth/permissions';
import { updateGame } from '@/server/queries/games';
import { validateGameDetails } from '@/features/system-settings/gameDetails';

export async function updateGameDetails(id: number, input: unknown) {
  await assertAdmin('Only admins can manage games.');
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return { ok: false as const, error: 'Invalid game ID.' };
  }

  const result = validateGameDetails(input);
  if (!result.ok) {
    return {
      ok: false as const,
      error: 'Check the required fields and date ranges.',
      errors: result.errors,
    };
  }

  try {
    await updateGame(id, result.data);
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'P2025'
    ) {
      return { ok: false as const, error: 'This game no longer exists.' };
    }
    console.error('updateGameDetails failed:', error);
    return {
      ok: false as const,
      error: 'Could not update the game. Please try again.',
    };
  }

  revalidatePath('/', 'layout');
  return { ok: true as const, values: result.values };
}
