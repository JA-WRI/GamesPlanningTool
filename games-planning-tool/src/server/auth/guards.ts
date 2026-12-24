//50% or more AI generated
import 'server-only';
import { redirect } from 'next/navigation';
import { getSession, type SessionUser } from '@/server/auth/session';
import type { Role } from '@/lib/types';

const UNAUTHORIZED_PATH = '/unauthorized';

// Lets the user through only if they have one of the given roles.
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const { user } = await getSession();
  if (!roles.includes(user.role)) redirect(UNAUTHORIZED_PATH);
  return user;
}

// Admin and COC can open any NSO. NSO users can only open their own.
export async function requireNsoAccess(nsoId: string): Promise<SessionUser> {
  const user = await requireRole('admin', 'coc', 'nso');
  if (user.role === 'nso' && user.nsoId !== nsoId) {
    redirect(UNAUTHORIZED_PATH);
  }
  return user;
}
