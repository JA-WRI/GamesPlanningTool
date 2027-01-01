//50% or more AI generated
import { notFound, redirect } from 'next/navigation';
import { getSession, type SessionUser } from '@/server/auth/session';
import { getGamesWithNsos } from '@/server/queries/games';
import type { Role } from '@/lib/types';

const FORBIDDEN_PATH = '/forbidden';

// Lets the user through only if they have one of the given roles.
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const { user } = await getSession();
  if (!roles.includes(user.role)) redirect(FORBIDDEN_PATH);
  return user;
}

// Admin and COC can open any NSO. NSO users can only open their own.
export async function requireNsoAccess(nsoId: string): Promise<SessionUser> {
  const { user } = await getSession();
  // UUIDs in the URL may be typed in either case.
  const id = nsoId.toLowerCase();
  if (user.role === 'nso' && user.nsoId?.toLowerCase() !== id) {
    // An NSO that doesn't exist is Not Found. Checked here because pages can
    // render before their layout has looked the id up.
    const games = await getGamesWithNsos();
    if (!games.some((game) => game.nsos.some((nso) => nso.id === id)))
      notFound();
    redirect(FORBIDDEN_PATH);
  }
  return user;
}
